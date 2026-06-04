import "dotenv/config";
import { PrismaClient, LocationType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Starting database seed...");

  // 1. Clear existing data to allow re-runs of the seed script safely
  console.log("Clearing existing tables...");
  await prisma.approvalHistory.deleteMany({});
  await prisma.purchaseOrder.deleteMany({});
  await prisma.rFQ.deleteMany({});
  await prisma.medicineVendor.deleteMany({});
  await prisma.vendor.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.inventory.deleteMany({});
  await prisma.medicine.deleteMany({});
  await prisma.location.deleteMany({});

  // 2. Create Locations
  console.log("Creating locations...");
  const warehouse = await prisma.location.create({
    data: {
      name: "Warehouse A",
      type: LocationType.WAREHOUSE,
    },
  });

  const branches: any[] = [];
  for (let i = 1; i <= 6; i++) {
    const branch = await prisma.location.create({
      data: {
        name: `Branch A${i}`,
        type: LocationType.BRANCH,
      },
    });
    branches.push(branch);
  }

  // Create External Supplier location with VENDOR type
  const vendorLocation = await prisma.location.create({
    data: {
      name: "External Supplier",
      type: LocationType.VENDOR,
    },
  });

  // 3. Create Medicines
  console.log("Creating medicines...");
  const medicineA = await prisma.medicine.create({
    data: { name: "Medicine a", warehouseMaxCapacity: 1000 },
  });
  const medicineB = await prisma.medicine.create({
    data: { name: "Medicine b", warehouseMaxCapacity: 1200 },
  });
  const medicineC = await prisma.medicine.create({
    data: { name: "Medicine c", warehouseMaxCapacity: 800 },
  });
  const medicineD = await prisma.medicine.create({
    data: { name: "Medicine d", warehouseMaxCapacity: 1500 },
  });

  const medicines = [medicineA, medicineB, medicineC, medicineD];

  // 4. Create Inventories
  console.log("Creating inventory levels...");

  // Seeding Warehouse inventory (highly stocked, close to capacity, default reorder threshold is 0 since it is not a branch)
  const warehouseStock = [800, 950, 640, 1200]; // 80% capacity for each
  for (let i = 0; i < medicines.length; i++) {
    await prisma.inventory.create({
      data: {
        locationId: warehouse.id,
        medicineId: medicines[i].id,
        currentQty: warehouseStock[i],
        branchReorderThreshold: 0, // Warehouse doesn't reorder from branches
      },
    });
  }

  // Seeding branch inventories with a mix of above and below reorder thresholds
  const branchInventoryData = [
    // Branch 1: Medicine a & c are low
    { qty: [40, 150, 20, 200], thresholds: [100, 100, 50, 150] },
    // Branch 2: Medicine b & d are low
    { qty: [120, 50, 70, 80], thresholds: [100, 100, 50, 150] },
    // Branch 3: All OK
    { qty: [150, 180, 90, 220], thresholds: [100, 100, 50, 150] },
    // Branch 4: All low
    { qty: [30, 20, 15, 40], thresholds: [100, 100, 50, 150] },
    // Branch 5: Medicine c low
    { qty: [110, 130, 10, 180], thresholds: [100, 100, 50, 150] },
    // Branch 6: Medicine a low
    { qty: [80, 110, 60, 160], thresholds: [100, 100, 50, 150] },
  ];

  for (let bIndex = 0; bIndex < branches.length; bIndex++) {
    const branch = branches[bIndex];
    const data = branchInventoryData[bIndex];

    for (let mIndex = 0; mIndex < medicines.length; mIndex++) {
      await prisma.inventory.create({
        data: {
          locationId: branch.id,
          medicineId: medicines[mIndex].id,
          currentQty: data.qty[mIndex],
          branchReorderThreshold: data.thresholds[mIndex],
        },
      });
    }
  }

  // 5. Create Vendors
  console.log("Creating vendors...");
  const vendorA = await prisma.vendor.create({
    data: {
      vendorCode: "VND-PHARMA-01",
      vendorName: "PharmaCorp Industries",
      email: "contact@pharmacorp.example.com",
      contactPerson: "Dr. Elizabeth Vance",
      phone: "+65 6789 0123",
      slaDays: 3,
      reliabilityScore: 95.5,
      activeStatus: true,
    },
  });

  const vendorB = await prisma.vendor.create({
    data: {
      vendorCode: "VND-MEDDIST-02",
      vendorName: "MedDistributors SG",
      email: "sales@meddistributors.example.com",
      contactPerson: "John Carter",
      phone: "+65 6543 2109",
      slaDays: 5,
      reliabilityScore: 88.0,
      activeStatus: true,
    },
  });

  const vendorC = await prisma.vendor.create({
    data: {
      vendorCode: "VND-GLOBAL-03",
      vendorName: "GlobalBio Supply",
      email: "support@globalbio.example.com",
      contactPerson: "Sarah Connor",
      phone: "+65 6234 5678",
      slaDays: 2,
      reliabilityScore: 92.0,
      activeStatus: true,
    },
  });

  // 6. Map Medicines to Vendors (MedicineVendor)
  console.log("Mapping medicines to vendors...");
  // Medicine a mappings
  await prisma.medicineVendor.create({
    data: { medicineId: medicineA.id, vendorId: vendorA.id, preferredVendor: true, lastQuotedPrice: 12.50 }
  });
  await prisma.medicineVendor.create({
    data: { medicineId: medicineA.id, vendorId: vendorB.id, preferredVendor: false, lastQuotedPrice: 13.00 }
  });
  await prisma.medicineVendor.create({
    data: { medicineId: medicineA.id, vendorId: vendorC.id, preferredVendor: false, lastQuotedPrice: 14.20 }
  });

  // Medicine b mappings
  await prisma.medicineVendor.create({
    data: { medicineId: medicineB.id, vendorId: vendorB.id, preferredVendor: true, lastQuotedPrice: 8.90 }
  });
  await prisma.medicineVendor.create({
    data: { medicineId: medicineB.id, vendorId: vendorA.id, preferredVendor: false, lastQuotedPrice: 9.50 }
  });

  // Medicine c mappings
  await prisma.medicineVendor.create({
    data: { medicineId: medicineC.id, vendorId: vendorC.id, preferredVendor: true, lastQuotedPrice: 22.00 }
  });
  await prisma.medicineVendor.create({
    data: { medicineId: medicineC.id, vendorId: vendorA.id, preferredVendor: false, lastQuotedPrice: 24.50 }
  });

  // Medicine d mappings
  await prisma.medicineVendor.create({
    data: { medicineId: medicineD.id, vendorId: vendorA.id, preferredVendor: true, lastQuotedPrice: 5.40 }
  });
  await prisma.medicineVendor.create({
    data: { medicineId: medicineD.id, vendorId: vendorB.id, preferredVendor: false, lastQuotedPrice: 5.10 }
  });

  // 7. Seed Sample RFQs and POs
  console.log("Seeding sample RFQs and POs...");
  
  // RFQ 1: Pending vendor quote
  const rfqPending = await prisma.rFQ.create({
    data: {
      rfqNumber: "RFQ-20260604-0001",
      medicineId: medicineA.id,
      requestedQty: 600,
      warehouseId: warehouse.id,
      vendorId: vendorB.id,
      status: "PENDING_VENDOR_QUOTE",
    },
  });

  // RFQ 2: Received quotes awaiting approval (two vendors bid on same request)
  const rfqReceived1 = await prisma.rFQ.create({
    data: {
      rfqNumber: "RFQ-20260604-0002",
      medicineId: medicineC.id,
      requestedQty: 400,
      warehouseId: warehouse.id,
      vendorId: vendorC.id,
      status: "WAITING_APPROVAL",
      quotePrice: 21.50,
      quotedSlaDays: 2,
      quoteReceivedDate: new Date(Date.now() - 3600000), // 1 hour ago
    },
  });

  const rfqReceived2 = await prisma.rFQ.create({
    data: {
      rfqNumber: "RFQ-20260604-0003",
      medicineId: medicineC.id,
      requestedQty: 400,
      warehouseId: warehouse.id,
      vendorId: vendorA.id,
      status: "WAITING_APPROVAL",
      quotePrice: 23.00,
      quotedSlaDays: 3,
      quoteReceivedDate: new Date(Date.now() - 1800000), // 30 mins ago
    },
  });

  // RFQ 3 & PO 1: Approved and In Transit
  const rfqPO = await prisma.rFQ.create({
    data: {
      rfqNumber: "RFQ-20260604-0004",
      medicineId: medicineD.id,
      requestedQty: 300,
      warehouseId: warehouse.id,
      vendorId: vendorA.id,
      status: "PO_CREATED",
      quotePrice: 5.40,
      quotedSlaDays: 3,
      quoteReceivedDate: new Date(Date.now() - 86400000), // 1 day ago
    },
  });

  const po = await prisma.purchaseOrder.create({
    data: {
      poNumber: "PO-20260604-0001",
      rfqId: rfqPO.id,
      vendorId: vendorA.id,
      medicineId: medicineD.id,
      orderedQty: 300,
      approvedBy: "Procurement Admin",
      approvedDate: new Date(Date.now() - 86400000),
      expectedDeliveryDate: new Date(Date.now() + 172800000), // 2 days from now
      status: "IN_TRANSIT",
    },
  });

  // 8. Create Approval History Records
  console.log("Seeding approval logs...");
  await prisma.approvalHistory.create({
    data: {
      entityType: "RFQ",
      entityId: rfqReceived1.id,
      action: "QUOTE_SUBMISSION",
      actionBy: "GlobalBio Vendor Portal",
      remarks: "Submitted unit price of $21.50 with a 2-day delivery SLA.",
    },
  });

  await prisma.approvalHistory.create({
    data: {
      entityType: "RFQ",
      entityId: rfqReceived2.id,
      action: "QUOTE_SUBMISSION",
      actionBy: "PharmaCorp Vendor Portal",
      remarks: "Submitted unit price of $23.00 with a 3-day delivery SLA.",
    },
  });

  await prisma.approvalHistory.create({
    data: {
      entityType: "RFQ",
      entityId: rfqPO.id,
      action: "APPROVAL",
      actionBy: "Procurement Admin",
      remarks: "Approved PharmaCorp quote ($5.40/unit, 3-day SLA). Matches preferred vendor preference.",
    },
  });

  await prisma.approvalHistory.create({
    data: {
      entityType: "PO",
      entityId: po.id,
      action: "PO_CREATED",
      actionBy: "Procurement Admin",
      remarks: "Purchase Order PO-20260604-0001 created automatically.",
    },
  });

  console.log("Database seed successfully completed!");
}

main()
  .catch((e) => {
    console.error("Error during database seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end(); // close pg pool to allow process to exit clean
  });
