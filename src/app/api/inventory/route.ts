import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const inventory = await prisma.inventory.findMany({
      include: {
        location: true,
        medicine: true,
      },
      orderBy: [
        { location: { name: "asc" } },
        { medicine: { name: "asc" } },
      ],
    });

    return NextResponse.json({ success: true, inventory }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching inventory:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch inventory data" },
      { status: 500 }
    );
  }
}
