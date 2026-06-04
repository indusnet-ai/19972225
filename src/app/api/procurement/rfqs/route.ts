import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { submitVendorQuote } from "@/lib/services/procurement";

export async function GET() {
  try {
    const rfqs = await prisma.rFQ.findMany({
      include: {
        medicine: true,
        vendor: true,
        warehouse: true
      },
      orderBy: {
        createdAt: "desc"
      }
    });
    return NextResponse.json({ success: true, rfqs });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { rfqId, price, slaDays, remarks } = body;

    if (!rfqId || typeof price !== "number" || price <= 0 || typeof slaDays !== "number" || slaDays <= 0) {
      return NextResponse.json(
        { success: false, error: "Missing or invalid fields. Need rfqId, positive price, and positive slaDays." },
        { status: 400 }
      );
    }

    const rfq = await submitVendorQuote(rfqId, price, slaDays, remarks);
    return NextResponse.json({ success: true, rfq });
  } catch (err: any) {
    console.error("Error in submit quote endpoint:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to submit quote" }, { status: 400 });
  }
}
