import { NextResponse } from "next/server";
import { rejectRFQQuote } from "@/lib/services/procurement";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { rejectedBy, remarks } = body;

    if (!rejectedBy) {
      return NextResponse.json(
        { success: false, error: "rejectedBy is required" },
        { status: 400 }
      );
    }

    const rfq = await rejectRFQQuote(id, rejectedBy, remarks);
    return NextResponse.json({ success: true, rfq });
  } catch (err: any) {
    console.error("Error in reject quote endpoint:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to reject quote" },
      { status: 400 }
    );
  }
}
