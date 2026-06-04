import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LocationType, OrderStatus } from "@prisma/client";
import { triggerWarehouseRFQ } from "@/lib/services/procurement";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { locationId, medicineId, qty } = body;

    // Validation
    if (!locationId || !medicineId || typeof qty !== "number" || qty <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid request parameters. Need locationId, medicineId, and a positive qty." },
        { status: 400 }
      );
    }

    // Run within a database transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch current inventory and related location/medicine details
      const inventory = await tx.inventory.findUnique({
        where: {
          locationId_medicineId: {
            locationId,
            medicineId,
          },
        },
        include: {
          location: true,
          medicine: true,
        },
      });

      if (!inventory) {
        throw new Error("Inventory record not found for this location and medicine.");
      }

      if (inventory.currentQty < qty) {
        throw new Error(`Insufficient stock. Current quantity: ${inventory.currentQty}, requested: ${qty}`);
      }

      // 2. Decrement currentQty
      const newQty = inventory.currentQty - qty;
      const updatedInventory = await tx.inventory.update({
        where: {
          id: inventory.id,
        },
        data: {
          currentQty: newQty,
        },
      });

      let reorderTriggered = false;
      let createdOrder = null;
      let isWarehouseRFQ = false;

      // 3. Check business rules for auto-reordering
      if (inventory.location.type === LocationType.BRANCH && newQty < inventory.branchReorderThreshold) {
        // Check if there is already an existing pending order to prevent duplicates
        const existingOrder = await tx.order.findFirst({
          where: {
            toLocationId: locationId,
            medicineId: medicineId,
            status: OrderStatus.PENDING,
          },
        });

        if (!existingOrder) {
          // Fetch the central Warehouse location
          const warehouse = await tx.location.findFirst({
            where: {
              type: LocationType.WAREHOUSE,
            },
          });

          if (!warehouse) {
            throw new Error("Central Warehouse location not found in the database. Cannot place auto-reorder.");
          }

          // Calculate reorder quantity: default to twice the threshold
          const reorderQty = inventory.branchReorderThreshold * 2;

          createdOrder = await tx.order.create({
            data: {
              fromLocationId: warehouse.id,
              toLocationId: locationId,
              medicineId: medicineId,
              orderQty: reorderQty,
              status: OrderStatus.PENDING,
            },
            include: {
              fromLocation: true,
              toLocation: true,
              medicine: true,
            },
          });

          reorderTriggered = true;
        }
      } else if (inventory.location.type === LocationType.WAREHOUSE && newQty < (inventory.medicine.warehouseMaxCapacity * 0.4)) {
        // Warehouse stock dropped below 40% threshold -> triggers RFQ workflow
        const existingActiveRFQ = await tx.rFQ.findFirst({
          where: {
            medicineId,
            warehouseId: locationId,
            status: {
              notIn: ["DELIVERED", "REJECTED", "CLOSED"]
            }
          }
        });

        if (!existingActiveRFQ) {
          reorderTriggered = true;
          isWarehouseRFQ = true;
        }
      }

      return {
        updatedInventory,
        reorderTriggered,
        createdOrder,
        isWarehouseRFQ,
        locationId,
        medicineId
      };
    });

    // 4. If Warehouse RFQ was triggered, execute it asynchronously (outside of transaction)
    let rfqDetails = null;
    if (result.reorderTriggered && result.isWarehouseRFQ) {
      console.log(`[DISPENSE API] Warehouse stock below 40% for medicine ${medicineId}. Initiating RFQ workflow.`);
      rfqDetails = await triggerWarehouseRFQ(result.medicineId, result.locationId);
    }

    return NextResponse.json({
      success: true,
      message: "Dispensed successfully",
      inventory: result.updatedInventory,
      reorderTriggered: result.reorderTriggered,
      order: result.createdOrder,
      rfqTriggered: result.isWarehouseRFQ,
      rfqs: rfqDetails?.rfqs || null,
      emailPreviews: rfqDetails?.emailPreviews || null
    }, { status: 200 });

  } catch (error: any) {
    console.error("Error in dispensing medicine:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process dispense request" },
      { status: 400 }
    );
  }
}
