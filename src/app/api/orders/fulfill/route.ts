import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { OrderStatus, LocationType } from "@prisma/client";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "Missing orderId in request body" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch the order details
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          fromLocation: true,
          toLocation: true,
          medicine: true,
        },
      });

      if (!order) {
        throw new Error("Order not found");
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new Error(`Order cannot be fulfilled because its status is: ${order.status}`);
      }

      const isFromVendor = order.fromLocation.type === LocationType.VENDOR;
      let warehouseAutoReorderTriggered = false;
      let warehouseAutoOrder = null;

      if (!isFromVendor) {
        // 2. Fetch the Warehouse (fromLocation) inventory for this medicine
        const warehouseInventory = await tx.inventory.findUnique({
          where: {
            locationId_medicineId: {
              locationId: order.fromLocationId,
              medicineId: order.medicineId,
            },
          },
          include: {
            location: true,
            medicine: true,
          },
        });

        if (!warehouseInventory) {
          throw new Error(`Inventory for medicine '${order.medicine.name}' not found at Warehouse.`);
        }

        if (warehouseInventory.currentQty < order.orderQty) {
          throw new Error(
            `Insufficient stock at central Warehouse. Available: ${warehouseInventory.currentQty}, Required: ${order.orderQty}`
          );
        }

        // 3. Decrement stock from Warehouse
        const updatedWarehouseQty = warehouseInventory.currentQty - order.orderQty;
        await tx.inventory.update({
          where: { id: warehouseInventory.id },
          data: {
            currentQty: updatedWarehouseQty,
          },
        });

        // 3.1 Check if Warehouse stock level falls below 20% of max capacity
        const warehouseThreshold = warehouseInventory.medicine.warehouseMaxCapacity * 0.2;
        if (updatedWarehouseQty < warehouseThreshold) {
          // Check if there is already an existing pending order to the Warehouse to prevent duplicates
          const existingWarehouseOrder = await tx.order.findFirst({
            where: {
              toLocationId: order.fromLocationId,
              medicineId: order.medicineId,
              status: OrderStatus.PENDING,
            },
          });

          if (!existingWarehouseOrder) {
            const vendor = await tx.location.findFirst({
              where: { type: LocationType.VENDOR },
            });

            if (!vendor) {
              throw new Error("External Supplier (VENDOR) location not found in the database. Cannot place auto-reorder.");
            }

            // Calculate reorder quantity to refill back to 100% capacity
            const refillQty = warehouseInventory.medicine.warehouseMaxCapacity - updatedWarehouseQty;

            warehouseAutoOrder = await tx.order.create({
              data: {
                fromLocationId: vendor.id,
                toLocationId: order.fromLocationId,
                medicineId: order.medicineId,
                orderQty: refillQty,
                status: OrderStatus.PENDING,
              },
              include: {
                fromLocation: true,
                toLocation: true,
                medicine: true,
              },
            });

            warehouseAutoReorderTriggered = true;
          }
        }
      }

      // 4. Increment stock at Destination (toLocation)
      const toInventory = await tx.inventory.findUnique({
        where: {
          locationId_medicineId: {
            locationId: order.toLocationId,
            medicineId: order.medicineId,
          },
        },
      });

      if (!toInventory) {
        await tx.inventory.create({
          data: {
            locationId: order.toLocationId,
            medicineId: order.medicineId,
            currentQty: order.orderQty,
            branchReorderThreshold: 100, // default fallback threshold
          },
        });
      } else {
        await tx.inventory.update({
          where: { id: toInventory.id },
          data: {
            currentQty: toInventory.currentQty + order.orderQty,
          },
        });
      }

      // 5. Mark order as COMPLETED
      const completedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.COMPLETED,
        },
        include: {
          fromLocation: true,
          toLocation: true,
          medicine: true,
        },
      });

      return {
        completedOrder,
        warehouseAutoReorderTriggered,
        warehouseAutoOrder,
      };
    });

    return NextResponse.json({
      success: true,
      message: "Order fulfilled successfully and stock restocked",
      order: result.completedOrder,
      warehouseAutoReorderTriggered: result.warehouseAutoReorderTriggered,
      warehouseAutoOrder: result.warehouseAutoOrder,
    }, { status: 200 });

  } catch (error: any) {
    console.error("Error fulfilling order:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fulfill order" },
      { status: 400 }
    );
  }
}
