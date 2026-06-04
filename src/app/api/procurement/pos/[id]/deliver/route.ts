import { NextResponse } from "next/server";
import { receivePODelivery } from "@/lib/services/procurement";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { receivedBy, receivedQty, packagingPassed, coldChainPassed, remarks } = body;

    if (!receivedBy) {
      return NextResponse.json(
        { success: false, error: "receivedBy is required" },
        { status: 400 }
      );
    }

    if (typeof receivedQty !== "number" || receivedQty < 0) {
      return NextResponse.json(
        { success: false, error: "receivedQty must be a non-negative number" },
        { status: 400 }
      );
    }

    const result = await receivePODelivery(
      id,
      receivedBy,
      receivedQty,
      !!packagingPassed,
      !!coldChainPassed,
      remarks
    );
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    console.error("Error in receive PO delivery endpoint:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to receive PO delivery" },
      { status: 400 }
    );
  }
}
