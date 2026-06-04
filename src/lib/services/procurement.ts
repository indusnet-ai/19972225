import { prisma } from "@/lib/prisma";
import { RfqStatus, PoStatus } from "@prisma/client";
import { sendRFQEmail } from "@/lib/email";

/**
 * Triggers automated RFQs for a medicine at the Warehouse when stock drops below 40%
 */
export async function triggerWarehouseRFQ(medicineId: string, warehouseId: string) {
  // Check if there is already an active (not DELIVERED/CLOSED/REJECTED) RFQ or PO for this medicine
  const existingActiveRFQ = await prisma.rFQ.findFirst({
    where: {
      medicineId,
      warehouseId,
      status: {
        notIn: [RfqStatus.DELIVERED, RfqStatus.REJECTED, RfqStatus.CLOSED]
      }
    }
  });

  if (existingActiveRFQ) {
    console.log(`[PROCUREMENT] Active RFQ/PO already exists for medicine ${medicineId} at warehouse ${warehouseId}. Skipping duplicate creation.`);
    return { success: false, reason: "Active procurement already exists" };
  }

  // Fetch medicine and inventory
  const inventory = await prisma.inventory.findUnique({
    where: {
      locationId_medicineId: {
        locationId: warehouseId,
        medicineId
      }
    },
    include: {
      medicine: true,
      location: true
    }
  });

  if (!inventory) {
    throw new Error("Inventory record not found for this medicine and warehouse");
  }

  const currentQty = inventory.currentQty;
  const maxCapacity = inventory.medicine.warehouseMaxCapacity;

  // Calculate replenishment qty
  const requestedQty = maxCapacity - currentQty;
  if (requestedQty <= 0) {
    return { success: false, reason: "Stock is already at or above maximum capacity" };
  }

  // Identify all vendors supplying this medicine
  const medicineVendors = await prisma.medicineVendor.findMany({
    where: {
      medicineId,
      vendor: {
        activeStatus: true
      }
    },
    include: {
      vendor: true
    }
  });

  if (medicineVendors.length === 0) {
    console.log(`[PROCUREMENT] No active vendors found for medicine ${inventory.medicine.name}. Cannot generate RFQs.`);
    return { success: false, reason: "No vendors associated with this medicine" };
  }

  console.log(`[PROCUREMENT] Found ${medicineVendors.length} vendors for ${inventory.medicine.name}. Generating RFQs for qty: ${requestedQty}`);

  const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD
  
  const createdRFQs = [];
  const emailPreviews = [];

  // Run in a sequential transaction or loop to ensure rfqNumbers are generated correctly
  for (let i = 0; i < medicineVendors.length; i++) {
    const medVendor = medicineVendors[i];
    const vendor = medVendor.vendor;

    // Count RFQs for today to generate next sequential number
    const count = await prisma.rFQ.count({
      where: {
        rfqNumber: {
          startsWith: `RFQ-${todayStr}-`
        }
      }
    });

    const suffix = String(count + 1).padStart(4, "0");
    const rfqNumber = `RFQ-${todayStr}-${suffix}`;

    // Create RFQ record
    const rfq = await prisma.rFQ.create({
      data: {
        rfqNumber,
        medicineId,
        requestedQty,
        warehouseId,
        vendorId: vendor.id,
        status: RfqStatus.PENDING_VENDOR_QUOTE,
      },
      include: {
        medicine: true,
        vendor: true,
        warehouse: true
      }
    });

    // Create audit history
    await prisma.approvalHistory.create({
      data: {
        entityType: "RFQ",
        entityId: rfq.id,
        action: "RFQ_AUTO_GENERATED",
        actionBy: "System Automation",
        remarks: `RFQ created for ${vendor.vendorName}. Required Qty: ${requestedQty}. Stock level: ${currentQty}/${maxCapacity} (under 40%).`,
      }
    });

    // Trigger email notification to the vendor
    const emailResult = await sendRFQEmail({
      vendorName: vendor.vendorName,
      vendorEmail: vendor.email,
      medicineName: inventory.medicine.name,
      requestedQty,
      rfqNumber
    });

    if (emailResult.previewUrl) {
      emailPreviews.push({
        vendor: vendor.vendorName,
        url: emailResult.previewUrl
      });
    }

    createdRFQs.push(rfq);
  }

  return {
    success: true,
    rfqs: createdRFQs,
    emailPreviews
  };
}

/**
 * Submits a quote response from a vendor
 */
export async function submitVendorQuote(rfqId: string, price: number, slaDays: number, remarks?: string) {
  const rfq = await prisma.rFQ.findUnique({
    where: { id: rfqId },
    include: { vendor: true, medicine: true }
  });

  if (!rfq) {
    throw new Error("RFQ not found");
  }

  if (rfq.status !== RfqStatus.PENDING_VENDOR_QUOTE) {
    throw new Error(`Cannot submit quote for RFQ in status: ${rfq.status}`);
  }

  // Update RFQ with quote info
  const updatedRfq = await prisma.rFQ.update({
    where: { id: rfqId },
    data: {
      status: RfqStatus.WAITING_APPROVAL,
      quotePrice: price,
      quotedSlaDays: slaDays,
      quoteReceivedDate: new Date()
    },
    include: {
      vendor: true,
      medicine: true
    }
  });

  // Log to history
  await prisma.approvalHistory.create({
    data: {
      entityType: "RFQ",
      entityId: rfqId,
      action: "QUOTE_RECEIVED",
      actionBy: rfq.vendor.vendorName,
      remarks: remarks || `Submitted quote: Price $${price.toFixed(2)}, SLA: ${slaDays} days.`,
    }
  });

  // Update lastQuotedPrice in MedicineVendor link table
  await prisma.medicineVendor.updateMany({
    where: {
      medicineId: rfq.medicineId,
      vendorId: rfq.vendorId
    },
    data: {
      lastQuotedPrice: price
    }
  });

  return updatedRfq;
}

/**
 * Approves a specific RFQ quote and spawns a Purchase Order
 */
export async function approveRFQQuote(rfqId: string, approvedBy: string, remarks?: string) {
  const targetRfq = await prisma.rFQ.findUnique({
    where: { id: rfqId },
    include: { vendor: true, medicine: true }
  });

  if (!targetRfq) {
    throw new Error("RFQ not found");
  }

  if (targetRfq.status !== RfqStatus.WAITING_APPROVAL) {
    throw new Error(`Only RFQs in WAITING_APPROVAL status can be approved. Current: ${targetRfq.status}`);
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Approve target RFQ
    const approvedRfq = await tx.rFQ.update({
      where: { id: rfqId },
      data: {
        status: RfqStatus.PO_CREATED
      }
    });

    // 2. Reject/Close other RFQs generated for the same medicine in this run (i.e. same quantity, same warehouse, pending or waiting approval)
    const otherRFQs = await tx.rFQ.findMany({
      where: {
        medicineId: targetRfq.medicineId,
        warehouseId: targetRfq.warehouseId,
        requestedQty: targetRfq.requestedQty,
        id: { not: rfqId },
        status: {
          in: [RfqStatus.PENDING_VENDOR_QUOTE, RfqStatus.WAITING_APPROVAL]
        }
      },
      include: {
        vendor: true
      }
    });

    for (const r of otherRFQs) {
      await tx.rFQ.update({
        where: { id: r.id },
        data: { status: RfqStatus.CLOSED }
      });

      await tx.approvalHistory.create({
        data: {
          entityType: "RFQ",
          entityId: r.id,
          action: "CLOSED",
          actionBy: approvedBy,
          remarks: `RFQ closed. Bid from ${targetRfq.vendor.vendorName} was approved instead.`,
        }
      });
    }

    // 3. Generate PO Number PO-YYYYMMDD-XXXX
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD
    const count = await tx.purchaseOrder.count({
      where: {
        poNumber: {
          startsWith: `PO-${todayStr}-`
        }
      }
    });

    const suffix = String(count + 1).padStart(4, "0");
    const poNumber = `PO-${todayStr}-${suffix}`;

    // Calculate expected delivery date
    const expectedDelivery = new Date();
    expectedDelivery.setDate(expectedDelivery.getDate() + (targetRfq.quotedSlaDays || targetRfq.vendor.slaDays));

    // Create Purchase Order
    const po = await tx.purchaseOrder.create({
      data: {
        poNumber,
        rfqId: targetRfq.id,
        vendorId: targetRfq.vendorId,
        medicineId: targetRfq.medicineId,
        orderedQty: targetRfq.requestedQty,
        approvedBy,
        expectedDeliveryDate: expectedDelivery,
        status: PoStatus.IN_TRANSIT // Marks active delivery transit
      },
      include: {
        vendor: true,
        medicine: true
      }
    });

    // 4. Create history logs
    await tx.approvalHistory.create({
      data: {
        entityType: "RFQ",
        entityId: rfqId,
        action: "APPROVED",
        actionBy: approvedBy,
        remarks: remarks || `Approved bid from ${targetRfq.vendor.vendorName}. Created Purchase Order ${poNumber}.`,
      }
    });

    await tx.approvalHistory.create({
      data: {
        entityType: "PO",
        entityId: po.id,
        action: "PO_CREATED",
        actionBy: approvedBy,
        remarks: `Purchase Order PO-20260604-XXXX generated automatically upon RFQ approval.`,
      }
    });

    return po;
  });
}

/**
 * Rejects an RFQ quote bid
 */
export async function rejectRFQQuote(rfqId: string, rejectedBy: string, remarks?: string) {
  const rfq = await prisma.rFQ.findUnique({
    where: { id: rfqId },
    include: { vendor: true }
  });

  if (!rfq) {
    throw new Error("RFQ not found");
  }

  const updatedRfq = await prisma.rFQ.update({
    where: { id: rfqId },
    data: {
      status: RfqStatus.REJECTED
    }
  });

  await prisma.approvalHistory.create({
    data: {
      entityType: "RFQ",
      entityId: rfqId,
      action: "REJECTED",
      actionBy: rejectedBy,
      remarks: remarks || `Rejected bid from ${rfq.vendor.vendorName}.`,
    }
  });

  return updatedRfq;
}

/**
 * Receives delivery of a Purchase Order, adding stock to the warehouse and closing out the documents
 */
export async function receivePODelivery(
  poId: string,
  receivedBy: string,
  receivedQty: number,
  packagingPassed: boolean,
  coldChainPassed: boolean,
  remarks?: string
) {
  const po = await prisma.purchaseOrder.findUnique({
    where: { id: poId },
    include: { rfq: true, medicine: true, vendor: true }
  });

  if (!po) {
    throw new Error("Purchase Order not found");
  }

  if (po.status === PoStatus.DELIVERED) {
    throw new Error("Purchase Order has already been marked as DELIVERED");
  }

  if (receivedQty < 0) {
    throw new Error("Received quantity cannot be negative");
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Update PO Status and QA metrics
    const updatedPo = await tx.purchaseOrder.update({
      where: { id: poId },
      data: {
        status: PoStatus.DELIVERED,
        receivedQty,
        packagingPassed,
        coldChainPassed
      }
    });

    // 2. Update RFQ Status
    await tx.rFQ.update({
      where: { id: po.rfqId },
      data: {
        status: RfqStatus.DELIVERED
      }
    });

    // 3. Find and increment Warehouse inventory
    const inventory = await tx.inventory.findFirst({
      where: {
        locationId: po.rfq.warehouseId,
        medicineId: po.medicineId
      }
    });

    if (!inventory) {
      throw new Error(`Inventory record not found at warehouse ${po.rfq.warehouseId} for medicine ${po.medicineId}`);
    }

    const newQty = inventory.currentQty + receivedQty;

    await tx.inventory.update({
      where: { id: inventory.id },
      data: {
        currentQty: newQty
      }
    });

    // 4. Formulate audit log remarks including QA checks and discrepancies
    const hasDiscrepancy = receivedQty !== po.orderedQty;
    const discrepancyText = hasDiscrepancy 
      ? `Discrepancy detected: Ordered ${po.orderedQty}, Received ${receivedQty} (Difference: ${receivedQty - po.orderedQty}).`
      : `Complete shipment received (Qty: ${receivedQty}).`;
      
    const qaText = `QA Compliance: Packaging ${packagingPassed ? "PASSED" : "FAILED"}, Cold Chain Temperature ${coldChainPassed ? "PASSED" : "FAILED"}.`;
    
    const finalRemarks = remarks 
      ? `${remarks} | ${discrepancyText} ${qaText}`
      : `${discrepancyText} ${qaText}`;

    // 5. Create history logs
    await tx.approvalHistory.create({
      data: {
        entityType: "PO",
        entityId: poId,
        action: "DELIVERED",
        actionBy: receivedBy,
        remarks: `Marked delivered by ${receivedBy}. ${finalRemarks} Warehouse stock level updated from ${inventory.currentQty} to ${newQty}.`,
      }
    });

    await tx.approvalHistory.create({
      data: {
        entityType: "RFQ",
        entityId: po.rfqId,
        action: "DELIVERED",
        actionBy: receivedBy,
        remarks: `Procurement workflow completed. Qty ${receivedQty} received. Packaging: ${packagingPassed ? "OK" : "FAIL"}, Cold Chain: ${coldChainPassed ? "OK" : "FAIL"}.`,
      }
    });

    return { po: updatedPo, newQty };
  });
}
