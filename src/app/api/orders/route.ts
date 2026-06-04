import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { OrderStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");

    let statusFilter: OrderStatus = OrderStatus.PENDING;
    if (statusParam) {
      const upperStatus = statusParam.toUpperCase();
      if (Object.values(OrderStatus).includes(upperStatus as OrderStatus)) {
        statusFilter = upperStatus as OrderStatus;
      } else {
        return NextResponse.json(
          { success: false, error: `Invalid status parameter. Must be one of: ${Object.values(OrderStatus).join(", ")}` },
          { status: 400 }
        );
      }
    }

    const orders = await prisma.order.findMany({
      where: {
        status: statusFilter,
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

    return NextResponse.json({ success: true, orders }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
