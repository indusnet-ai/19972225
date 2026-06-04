import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const pos = await prisma.purchaseOrder.findMany({
      include: {
        medicine: true,
        vendor: true,
        rfq: true
      },
      orderBy: {
        approvedDate: "desc"
      }
    });
    return NextResponse.json({ success: true, pos });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Failed to fetch POs" }, { status: 500 });
  }
}
