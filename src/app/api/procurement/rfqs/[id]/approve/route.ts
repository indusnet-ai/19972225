import { NextResponse } from "next/server";
import { approveRFQQuote } from "@/lib/services/procurement";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { approvedBy, remarks } = body;

    if (!approvedBy) {
      return NextResponse.json(
        { success: false, error: "approvedBy is required" },
        { status: 400 }
      );
    }

    const po = await approveRFQQuote(id, approvedBy, remarks);
    return NextResponse.json({ success: true, po });
  } catch (err: any) {
    console.error("Error in approve quote endpoint:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to approve quote" },
      { status: 400 }
    );
  }
}
