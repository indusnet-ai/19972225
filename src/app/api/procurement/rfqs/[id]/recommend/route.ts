import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const focus = searchParams.get("focus") || "balanced";

    // Fetch the target RFQ
    const targetRfq = await prisma.rFQ.findUnique({
      where: { id },
      include: {
        medicine: true,
        vendor: true,
      },
    });

    if (!targetRfq) {
      return NextResponse.json({ success: false, error: "RFQ not found" }, { status: 404 });
    }

    // Find all RFQs for the same replenishment batch (matched by medicine, warehouse, and requestedQty)
    const siblingRfqs = await prisma.rFQ.findMany({
      where: {
        medicineId: targetRfq.medicineId,
        warehouseId: targetRfq.warehouseId,
        requestedQty: targetRfq.requestedQty,
        status: {
          in: ["WAITING_APPROVAL", "QUOTE_RECEIVED", "PENDING_VENDOR_QUOTE", "PO_CREATED", "APPROVED"]
        }
      },
      include: {
        vendor: true,
        medicine: true,
      },
    });

    // Map the bids to structured fields for the LLM
    const bids = siblingRfqs.map((rfq) => ({
      rfqId: rfq.id,
      rfqNumber: rfq.rfqNumber,
      vendorName: rfq.vendor.vendorName,
      reliabilityScore: rfq.vendor.reliabilityScore,
      defaultSlaDays: rfq.vendor.slaDays,
      quotedPrice: rfq.quotePrice ?? null,
      quotedSlaDays: rfq.quotedSlaDays ?? null,
      isPreferred: rfq.vendorId === targetRfq.vendorId,
      status: rfq.status,
    }));

    // Filter to bids that have a quote price submitted
    const activeBids = bids.filter((b) => b.quotedPrice !== null);

    if (activeBids.length === 0) {
      return NextResponse.json({
        success: true,
        recommendation: {
          recommendedRfqId: null,
          recommendedVendor: "No quotes received yet",
          reason: "No vendor has submitted a quote price for this RFQ batch yet.",
          score: 0,
          scores: {}
        }
      });
    }

    // Custom weight instructions based on user focus selection
    let focusInstructions = "";
    if (focus === "price") {
      focusInstructions = "IMPORTANT: The Pharma Officer has requested to prioritize cost-efficiency. Heavily weight lower unit price over SLA speed or reliability in your scoring and selection.";
    } else if (focus === "sla") {
      focusInstructions = "IMPORTANT: The Pharma Officer has requested to prioritize speed of delivery (drug shortage mitigation). Heavily weight shorter delivery SLA days over unit cost or reliability in your scoring and selection.";
    } else if (focus === "reliability") {
      focusInstructions = "IMPORTANT: The Pharma Officer has requested to prioritize supplier quality and reliability. Heavily weight vendor reliabilityScore and preferred vendor status over minor cost or SLA differences in your scoring and selection.";
    } else {
      focusInstructions = "Evaluate the bids with a balanced approach: equal weighting for unit price, delivery SLA speed, and supplier reliabilityScore.";
    }

    // Call OpenAI to compute recommendation
    const response = await generateText({
      model: openai("gpt-4o-mini"),
      system: `You are an expert enterprise procurement AI assistant. Evaluate the list of vendor bids and select the best one based on price, delivery SLA, vendor reliability, and preferred status. Calculate a recommendation score from 0-100 for each vendor. Provide the recommendation in clean JSON format.

${focusInstructions}`,
      prompt: `Please evaluate these bids for restocking ${targetRfq.medicine.name} (Quantity: ${targetRfq.requestedQty} units) focusing on "${focus}":
      
${JSON.stringify(activeBids, null, 2)}

Return a JSON object with:
- "recommendedRfqId": The ID of the best RFQ bid
- "recommendedVendor": The name of the recommended vendor
- "reason": A detailed, professional explanation summarizing why they were selected (mention price, SLA, reliability, and cost-benefit trade-offs aligned to the focus: ${focus})
- "score": A recommendation score (0-100) for the best bid
- "scores": An object mapping rfqId to their respective calculated score (0-100)`,
    });

    let recommendation;
    try {
      const text = response.text.trim();
      const cleanText = text.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      recommendation = JSON.parse(cleanText);
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", response.text);
      // Fallback logic
      const bestBid = activeBids.reduce((best, current) => {
        const currentScore = (current.reliabilityScore ?? 80) * 0.5 + (100 / (current.quotedPrice ?? 1)) * 10 - (current.quotedSlaDays ?? 5) * 2;
        const bestScore = (best.reliabilityScore ?? 80) * 0.5 + (100 / (best.quotedPrice ?? 1)) * 10 - (best.quotedSlaDays ?? 5) * 2;
        return currentScore > bestScore ? current : best;
      }, activeBids[0]);

      recommendation = {
        recommendedRfqId: bestBid.rfqId,
        recommendedVendor: bestBid.vendorName,
        reason: "Fallback Recommendation: Selected based on weighted score of pricing efficiency, delivery SLA, and historical reliability.",
        score: 85,
        scores: activeBids.reduce((acc, b) => ({ ...acc, [b.rfqId]: 80 }), {}),
      };
    }

    return NextResponse.json({ success: true, recommendation });
  } catch (err: any) {
    console.error("Error in AI recommendation API:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to generate recommendation" }, { status: 500 });
  }
}
