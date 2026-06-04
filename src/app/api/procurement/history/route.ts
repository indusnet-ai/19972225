import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const history = await prisma.approvalHistory.findMany({
      orderBy: {
        actionDate: "desc"
      },
      take: 50 // Limit to last 50 entries
    });
    return NextResponse.json({ success: true, history });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Failed to fetch logs" }, { status: 500 });
  }
}
