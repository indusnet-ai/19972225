import { openai } from "@ai-sdk/openai";
import { streamText, tool, convertToModelMessages, stepCountIs } from "ai";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { LocationType, OrderStatus } from "@prisma/client";
import { triggerWarehouseRFQ } from "@/lib/services/procurement";

// Maximum execution duration in seconds for serverless platforms
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages, language } = await req.json();

    let langInstructions = "";
    if (language === "ta") {
      langInstructions = `
IMPORTANT: Respond in Tamil (தமிழ்). Translate all tool results, stock quantities, and branch names to Tamil in your response.
Also, the user might input commands or queries in Tamil. You must map Tamil names to their database equivalents for tool calls:
- "மத்திய கிடங்கு A" / "கிடங்கு A" / "மத்திய கிடங்கு" maps to "Warehouse A".
- "கிளை A1" to "கிளை A6" maps to "Branch A1" to "Branch A6" (e.g. "கிளை A2" maps to "Branch A2").
- "வெளிப்புற சப்ளையர்" / "விற்பனையாளர்" maps to "External Supplier".
- "மருந்து a" to "மருந்து d" maps to "Medicine a" to "Medicine d" (e.g. "மருந்து c" maps to "Medicine c").
`;
    } else if (language === "zh") {
      langInstructions = `
IMPORTANT: Respond in Singapore Mandarin Chinese (简体中文). Translate all tool results, stock quantities, and branch names to Chinese in your response.
Also, the user might input commands or queries in Chinese. You must map Chinese names to their database equivalents for tool calls:
- "中央仓库 A" / "中央仓库A" / "中央仓库" maps to "Warehouse A".
- "分店 A1" to "分店 A6" (or "分店A1" to "分店A6") maps to "Branch A1" to "Branch A6".
- "外部供应商" / "供应商" maps to "External Supplier".
- "药品 a" to "药品 d" (or "药品a" to "药品d") maps to "Medicine a" to "Medicine d".
`;
    }

    const result = streamText({
      model: openai("gpt-4o-mini"),
      system: `You are the Nuffield Dental Pharmacy Assistant, a helpful AI chatbot integrated directly into the Nuffield Dental Asset Management system for the Westgate clinic in Jurong.
You help operators monitor stock levels, view pending restock orders, dispense medicine, and oversee the procurement pipeline.

You have access to real-time database tools:
1. "getInventory" - Retrieve stock levels of medicines across locations. You can filter by location or medicine.
2. "getPendingOrders" - Retrieve all active pending reorder requests.
3. "dispenseMedicine" - Simulates dispensing a specific quantity of a medicine at a location. This is a database write operation and will trigger automatic reordering if a branch falls below its reorder threshold, or the RFQ procurement process if the Warehouse falls below 40%.
4. "getProcurementStatus" - Returns active RFQs, received quotes, pending approvals, and active POs in the procurement pipeline.
5. "triggerManualRFQ" - Manually starts the RFQ procurement process for a medicine at the Warehouse.

Be professional, concise, and accurate. When executing actions (like dispensing), clearly state the outcome (e.g. quantity dispensed, remaining quantity, and whether an automatic reorder or RFQ workflow was triggered).${langInstructions}`,
      messages: await convertToModelMessages(messages),
      stopWhen: stepCountIs(5),
      tools: {
        getInventory: tool({
          description: "Get the current stock levels of medicines across locations. Optional filters for location name and medicine name are supported.",
          inputSchema: z.object({
            locationName: z.string().optional().describe("Optional filter by location name (e.g., 'Branch A1', 'Warehouse A')"),
            medicineName: z.string().optional().describe("Optional filter by medicine name (e.g., 'Medicine a', 'Medicine b')"),
          }),
          execute: async ({ locationName, medicineName }) => {
            try {
              const whereClause: any = {};
              if (locationName) {
                whereClause.location = { name: { contains: locationName, mode: "insensitive" } };
              }
              if (medicineName) {
                whereClause.medicine = { name: { contains: medicineName, mode: "insensitive" } };
              }

              const items = await prisma.inventory.findMany({
                where: whereClause,
                include: {
                  location: true,
                  medicine: true,
                },
                orderBy: [
                  { location: { name: "asc" } },
                  { medicine: { name: "asc" } },
                ],
              });

              if (items.length === 0) {
                return { message: "No inventory items found matching the filters." };
              }

              return items.map((item) => ({
                location: item.location.name,
                locationType: item.location.type,
                medicine: item.medicine.name,
                currentQty: item.currentQty,
                reorderThreshold: item.location.type === "WAREHOUSE"
                  ? Math.round(item.medicine.warehouseMaxCapacity * 0.2)
                  : item.branchReorderThreshold,
                status: item.currentQty < (item.location.type === "WAREHOUSE" ? (item.medicine.warehouseMaxCapacity * 0.2) : item.branchReorderThreshold)
                  ? "CRITICAL (Below Threshold)"
                  : "HEALTHY",
              }));
            } catch (err: any) {
              console.error("Tool Error (getInventory):", err);
              return { error: err.message || "Failed to query inventory" };
            }
          },
        }),

        getPendingOrders: tool({
          description: "Retrieve all active pending reorder requests in the system.",
          inputSchema: z.object({}),
          execute: async () => {
            try {
              const orders = await prisma.order.findMany({
                where: {
                  status: OrderStatus.PENDING,
                },
                include: {
                  fromLocation: true,
                  toLocation: true,
                  medicine: true,
                },
                orderBy: {
                  createdAt: "desc",
                },
              });

              if (orders.length === 0) {
                return { message: "There are currently no pending orders in the system." };
              }

              return orders.map((o) => ({
                orderId: o.id,
                from: o.fromLocation.name,
                to: o.toLocation.name,
                medicine: o.medicine.name,
                orderQty: o.orderQty,
                status: o.status,
                createdAt: o.createdAt,
              }));
            } catch (err: any) {
              console.error("Tool Error (getPendingOrders):", err);
              return { error: err.message || "Failed to query pending orders" };
            }
          },
        }),

        dispenseMedicine: tool({
          description: "Dispenses a specific quantity of a medicine at a location. This modifies the database and will trigger auto-reorders for branches if stock falls below threshold.",
          inputSchema: z.object({
            locationName: z.string().describe("Name of the location to dispense from (e.g. 'Branch A1', 'Warehouse A')"),
            medicineName: z.string().describe("Name of the medicine to dispense (e.g. 'Medicine a', 'Medicine b')"),
            quantity: z.number().positive().int().describe("Quantity of medicine to dispense (must be a positive integer)"),
          }),
          execute: async ({ locationName, medicineName, quantity }) => {
            try {
              const location = await prisma.location.findFirst({
                where: { name: { contains: locationName, mode: "insensitive" } },
              });
              if (!location) {
                return { error: `Location matching name '${locationName}' not found.` };
              }

              const medicine = await prisma.medicine.findFirst({
                where: { name: { contains: medicineName, mode: "insensitive" } },
              });
              if (!medicine) {
                return { error: `Medicine matching name '${medicineName}' not found.` };
              }

              const result = await prisma.$transaction(async (tx) => {
                const inventory = await tx.inventory.findUnique({
                  where: {
                    locationId_medicineId: {
                      locationId: location.id,
                      medicineId: medicine.id,
                    },
                  },
                  include: {
                    location: true,
                    medicine: true,
                  },
                });

                if (!inventory) {
                  throw new Error(`No inventory record found for '${medicine.name}' at '${location.name}'.`);
                }

                if (inventory.currentQty < quantity) {
                  throw new Error(`Insufficient stock. Current: ${inventory.currentQty}, requested: ${quantity}`);
                }

                const newQty = inventory.currentQty - quantity;

                // Update inventory
                const updatedInventory = await tx.inventory.update({
                  where: { id: inventory.id },
                  data: { currentQty: newQty },
                });

                let reorderTriggered = false;
                let createdOrder = null;

                // Check auto-reorder thresholds (only for branches)
                if (inventory.location.type === LocationType.BRANCH && newQty < inventory.branchReorderThreshold) {
                  const existingOrder = await tx.order.findFirst({
                    where: {
                      toLocationId: location.id,
                      medicineId: medicine.id,
                      status: OrderStatus.PENDING,
                    },
                  });

                  if (!existingOrder) {
                    const warehouse = await tx.location.findFirst({
                      where: { type: LocationType.WAREHOUSE },
                    });

                    if (!warehouse) {
                      throw new Error("Central Warehouse not found. Cannot place automated reorder.");
                    }

                    const reorderQty = inventory.branchReorderThreshold * 2;

                    createdOrder = await tx.order.create({
                      data: {
                        fromLocationId: warehouse.id,
                        toLocationId: location.id,
                        medicineId: medicine.id,
                        orderQty: reorderQty,
                        status: OrderStatus.PENDING,
                      },
                    });

                    reorderTriggered = true;
                  }
                }

                return {
                  location: location.name,
                  medicine: medicine.name,
                  dispensedQuantity: quantity,
                  remainingQuantity: newQty,
                  reorderThreshold: inventory.branchReorderThreshold,
                  reorderTriggered,
                  createdOrderId: createdOrder ? createdOrder.id : null,
                  reorderQty: createdOrder ? createdOrder.orderQty : 0,
                };
              });

              return {
                success: true,
                message: `Successfully dispensed ${result.dispensedQuantity} units of ${result.medicine} at ${result.location}.`,
                details: result,
              };
            } catch (err: any) {
              console.error("Tool Error (dispenseMedicine):", err);
              return { error: err.message || "Failed to execute dispense transaction" };
            }
          },
        }),

        getProcurementStatus: tool({
          description: "Get the current status of the procurement pipeline, including active RFQs, received quotes, pending approvals, and active Purchase Orders (PO).",
          inputSchema: z.object({}),
          execute: async () => {
            try {
              const rfqs = await prisma.rFQ.findMany({
                include: { medicine: true, vendor: true, warehouse: true },
                orderBy: { createdAt: "desc" }
              });
              const pos = await prisma.purchaseOrder.findMany({
                include: { medicine: true, vendor: true, rfq: true },
                orderBy: { approvedDate: "desc" }
              });
              const auditLogs = await prisma.approvalHistory.findMany({
                orderBy: { actionDate: "desc" },
                take: 5
              });

              return {
                rfqsCount: rfqs.length,
                rfqsByStatus: {
                  PENDING_VENDOR_QUOTE: rfqs.filter(r => r.status === "PENDING_VENDOR_QUOTE").length,
                  WAITING_APPROVAL: rfqs.filter(r => r.status === "WAITING_APPROVAL").length,
                  PO_CREATED: rfqs.filter(r => r.status === "PO_CREATED").length,
                  DELIVERED: rfqs.filter(r => r.status === "DELIVERED").length,
                  REJECTED: rfqs.filter(r => r.status === "REJECTED").length,
                },
                activePurchaseOrders: pos.filter(p => p.status === "IN_TRANSIT").map(p => ({
                  poNumber: p.poNumber,
                  vendor: p.vendor.vendorName,
                  medicine: p.medicine.name,
                  orderedQty: p.orderedQty,
                  expectedDeliveryDate: p.expectedDeliveryDate,
                })),
                recentRFQs: rfqs.slice(0, 5).map(r => ({
                  rfqNumber: r.rfqNumber,
                  medicine: r.medicine.name,
                  vendor: r.vendor.vendorName,
                  requestedQty: r.requestedQty,
                  status: r.status,
                  quotePrice: r.quotePrice,
                })),
                recentAuditLogs: auditLogs.map(l => ({
                  action: l.action,
                  actionBy: l.actionBy,
                  date: l.actionDate,
                  remarks: l.remarks
                }))
              };
            } catch (err: any) {
              console.error("Tool Error (getProcurementStatus):", err);
              return { error: err.message || "Failed to query procurement pipeline" };
            }
          }
        }),

        triggerManualRFQ: tool({
          description: "Manually trigger the RFQ procurement process for a specific medicine at the Warehouse when stock is low.",
          inputSchema: z.object({
            medicineName: z.string().describe("The name of the medicine to create RFQs for (e.g. 'Medicine a')"),
          }),
          execute: async ({ medicineName }) => {
            try {
              const medicine = await prisma.medicine.findFirst({
                where: { name: { contains: medicineName, mode: "insensitive" } }
              });

              if (!medicine) {
                return { error: `Medicine matching name '${medicineName}' not found.` };
              }

              const warehouse = await prisma.location.findFirst({
                where: { type: LocationType.WAREHOUSE }
              });

              if (!warehouse) {
                return { error: "Warehouse location not found. Cannot trigger RFQ." };
              }

              const result = await triggerWarehouseRFQ(medicine.id, warehouse.id);
              if (!result.success) {
                return { message: `RFQ trigger skipped. Reason: ${result.reason}` };
              }

              return {
                success: true,
                message: `Successfully initiated RFQ workflow for ${medicine.name}. Generated RFQs for ${result.rfqs?.length} vendors.`,
                rfqNumbers: result.rfqs?.map(r => r.rfqNumber),
                emailPreviews: result.emailPreviews
              };
            } catch (err: any) {
              console.error("Tool Error (triggerManualRFQ):", err);
              return { error: err.message || "Failed to trigger manual RFQ" };
            }
          }
        }),
      },
    });

    return (result as any).toUIMessageStreamResponse();
  } catch (error: any) {
    console.error("Chat API Error:", error);
    return new Response(JSON.stringify({ error: error.message || "Internal Server Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
