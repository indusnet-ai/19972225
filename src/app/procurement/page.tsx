"use client";

import { useEffect, useState } from "react";

interface Medicine {
  id: string;
  name: string;
  warehouseMaxCapacity: number;
}

interface Location {
  id: string;
  name: string;
  type: string;
}

interface InventoryItem {
  id: string;
  locationId: string;
  medicineId: string;
  currentQty: number;
  location: Location;
  medicine: Medicine;
}

interface Vendor {
  id: string;
  vendorCode: string;
  vendorName: string;
  email: string;
  contactPerson: string;
  phone: string;
  slaDays: number;
  reliabilityScore: number;
}

interface RFQ {
  id: string;
  rfqNumber: string;
  medicineId: string;
  requestedQty: number;
  warehouseId: string;
  vendorId: string;
  status: "PENDING_VENDOR_QUOTE" | "QUOTE_RECEIVED" | "WAITING_APPROVAL" | "APPROVED" | "PO_CREATED" | "IN_TRANSIT" | "DELIVERED" | "REJECTED" | "CLOSED";
  createdAt: string;
  quotePrice: number | null;
  quotedSlaDays: number | null;
  quoteReceivedDate: string | null;
  medicine: Medicine;
  vendor: Vendor;
  warehouse: Location;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  rfqId: string;
  vendorId: string;
  medicineId: string;
  orderedQty: number;
  approvedBy: string;
  approvedDate: string;
  expectedDeliveryDate: string | null;
  status: "PENDING" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";
  medicine: Medicine;
  vendor: Vendor;
}

interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actionBy: string;
  actionDate: string;
  remarks: string | null;
}

interface AIRecommendation {
  recommendedRfqId: string | null;
  recommendedVendor: string;
  reason: string;
  score: number;
  scores: Record<string, number>;
}

export default function ProcurementDashboard() {
  const [warehouseStock, setWarehouseStock] = useState<InventoryItem[]>([]);
  const [rfqs, setRfqs] = useState<RFQ[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Testing & workflow interaction state
  const [selectedRfqForQuote, setSelectedRfqForQuote] = useState<RFQ | null>(null);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteSla, setQuoteSla] = useState("");
  const [quoteRemarks, setQuoteRemarks] = useState("");
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Approval flow state
  const [selectedRfqForApproval, setSelectedRfqForApproval] = useState<RFQ | null>(null);
  const [approvedBy, setApprovedBy] = useState("Director of Procurement");
  const [approvalRemarks, setApprovalRemarks] = useState("");
  const [submittingApproval, setSubmittingApproval] = useState(false);

  // Delivery receiving state
  const [selectedPoForDelivery, setSelectedPoForDelivery] = useState<PurchaseOrder | null>(null);
  const [receivedBy, setReceivedBy] = useState("Warehouse Supervisor");
  const [deliveryRemarks, setDeliveryRemarks] = useState("");
  const [submittingDelivery, setSubmittingDelivery] = useState(false);
  const [receivedQty, setReceivedQty] = useState<number>(0);
  const [packagingPassed, setPackagingPassed] = useState<boolean>(true);
  const [coldChainPassed, setColdChainPassed] = useState<boolean>(true);

  // AI Recommendation state
  const [analyzingRfqGroupId, setAnalyzingRfqGroupId] = useState<string | null>(null);
  const [aiRecommendation, setAiRecommendation] = useState<AIRecommendation | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFocus, setAiFocus] = useState<"balanced" | "price" | "sla" | "reliability">("balanced");

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invRes, rfqRes, poRes, auditRes] = await Promise.all([
        fetch("/api/inventory"),
        fetch("/api/procurement/rfqs"),
        fetch("/api/procurement/pos"),
        fetch("/api/procurement/history"),
      ]);

      const invData = await invRes.json();
      const rfqData = await rfqRes.json();
      const poData = await poRes.json();
      const auditData = await auditRes.json();

      if (!invData.success) throw new Error(invData.error || "Failed to load inventory");
      if (!rfqData.success) throw new Error(rfqData.error || "Failed to load RFQs");
      if (!poData.success) throw new Error(poData.error || "Failed to load POs");
      if (!auditData.success) throw new Error(auditData.error || "Failed to load audit logs");

      // Filter to only Warehouse items
      const whStock = invData.inventory.filter(
        (item: InventoryItem) => item.location.type === "WAREHOUSE"
      );
      setWarehouseStock(whStock);
      setRfqs(rfqData.rfqs);
      setPurchaseOrders(poData.pos);
      setAuditLogs(auditData.history);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while loading dashboard records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Submit quote mock form on behalf of a vendor
  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRfqForQuote || !quotePrice || !quoteSla) return;
    setSubmittingQuote(true);

    try {
      const response = await fetch("/api/procurement/rfqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rfqId: selectedRfqForQuote.id,
          price: parseFloat(quotePrice),
          slaDays: parseInt(quoteSla),
          remarks: quoteRemarks,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Failed to submit quote");

      setSelectedRfqForQuote(null);
      setQuotePrice("");
      setQuoteSla("");
      setQuoteRemarks("");
      await fetchData();
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSubmittingQuote(false);
    }
  };

  // Approve quote to spawn Purchase Order
  const handleApprovalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRfqForApproval) return;
    setSubmittingApproval(true);

    try {
      const response = await fetch(`/api/procurement/rfqs/${selectedRfqForApproval.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approvedBy,
          remarks: approvalRemarks,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Failed to approve quote");

      setSelectedRfqForApproval(null);
      setApprovalRemarks("");
      setAiRecommendation(null);
      await fetchData();
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSubmittingApproval(false);
    }
  };

  // Reject a quotation bid
  const handleRejectQuote = async (rfqId: string) => {
    if (!confirm("Are you sure you want to reject this quotation?")) return;
    try {
      const response = await fetch(`/api/procurement/rfqs/${rfqId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rejectedBy: "Procurement Admin",
          remarks: "Manual rejection from dashboard comparison.",
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Failed to reject quote");

      await fetchData();
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  // Mark Purchase Order as Delivered
  const handleDeliverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPoForDelivery) return;
    setSubmittingDelivery(true);

    try {
      const response = await fetch(`/api/procurement/pos/${selectedPoForDelivery.id}/deliver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receivedBy,
          receivedQty: Number(receivedQty),
          packagingPassed,
          coldChainPassed,
          remarks: deliveryRemarks,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Failed to record delivery");

      setSelectedPoForDelivery(null);
      setDeliveryRemarks("");
      await fetchData();
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSubmittingDelivery(false);
    }
  };

  // Run AI Recommendation Engine for a group of sibling bids
  const runAiRecommendation = async (rfq: RFQ, focusOverride?: string) => {
    setAiLoading(true);
    setAnalyzingRfqGroupId(rfq.id);
    setAiRecommendation(null);

    const currentFocus = focusOverride || aiFocus;
    try {
      const res = await fetch(`/api/procurement/rfqs/${rfq.id}/recommend?focus=${currentFocus}`);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "AI Engine failed to compute");

      setAiRecommendation(data.recommendation);
    } catch (err: any) {
      alert("AI recommendation error: " + err.message);
    } finally {
      setAiLoading(false);
    }
  };

  // Group bids that are part of the same replenishment event
  const getQuotesComparisonList = (medicineId: string, requestedQty: number) => {
    return rfqs.filter(
      (r) => r.medicineId === medicineId && r.requestedQty === requestedQty
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#edf9fa] via-white to-[#d4f1f3]/50 text-[#292929] font-sans p-6 sm:p-10 relative overflow-x-hidden selection:bg-[#0e7d94] selection:text-white">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-[#0e7d94]/15 pb-6 mb-8 gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <img 
            src="/nuffield_logo.png" 
            alt="Nuffield Dental" 
            className="h-12 object-contain bg-[#151718] px-4 py-2 rounded-2xl border border-[#0e7d94]/20 shadow-md shrink-0 self-start"
          />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0e7d94] to-[#229eb9] bg-clip-text text-transparent">
              Procurement Control Center
            </h1>
            <p className="text-[#292929]/70 text-sm mt-1">
              Automated RFQs, vendor bid evaluations, dynamic AI scoring, and purchase order tracking
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="bg-white border border-[#0e7d94]/20 hover:border-[#0e7d94]/50 hover:bg-[#edf9fa]/30 text-[#0e7d94] font-semibold px-5 py-2 rounded-full text-sm transition-all duration-150 flex items-center gap-2 cursor-pointer shadow-sm shadow-[#0e7d94]/2"
          >
            <svg className="w-4 h-4 text-[#0e7d94]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Inventory Panel
          </a>
          <button
            onClick={fetchData}
            disabled={loading}
            className="bg-[#0e7d94] hover:bg-[#229db9] text-white font-semibold px-5 py-2 rounded-full text-sm transition-all duration-150 flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-md shadow-[#0e7d94]/15"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3m0 0l3 3m-3-3v12" />
              </svg>
            )}
            Refresh
          </button>
        </div>
      </header>

      {/* Error Message */}
      {error && (
        <div className="mb-8 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start gap-3 shadow-sm">
          <svg className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <h4 className="font-bold text-rose-900">System Error</h4>
            <p className="text-rose-700 text-sm mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Grid Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Warehouse Stock & PO List */}
        <div className="lg:col-span-1 space-y-8">
          {/* Warehouse Stock alerts */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/3">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">
              Warehouse Central Stock
            </h2>
            <div className="space-y-4">
              {warehouseStock.length === 0 ? (
                <p className="text-[#292929]/50 text-sm py-4 text-center">Loading Warehouse levels...</p>
              ) : (
                warehouseStock.map((item) => {
                  const percentage = Math.round((item.currentQty / item.medicine.warehouseMaxCapacity) * 100);
                  const isCritical = percentage < 40;
                  return (
                    <div key={item.id} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-[#292929]">{item.medicine.name}</span>
                        <span className={isCritical ? "text-rose-600 font-extrabold" : "text-[#0e7d94] font-extrabold"}>
                          {item.currentQty} / {item.medicine.warehouseMaxCapacity} ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isCritical ? "bg-rose-500" : "bg-[#0e7d94]"
                          }`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                      {isCritical && (
                        <div className="text-[10px] text-rose-600 font-extrabold flex items-center gap-1 mt-0.5">
                          ⚠️ Under 40% Capacity (Procurement Triggered)
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Purchase Orders */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/3">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">
              Purchase Orders Tracking
            </h2>
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {purchaseOrders.length === 0 ? (
                <p className="text-[#292929]/50 text-sm py-4 text-center">No purchase orders created yet.</p>
              ) : (
                purchaseOrders.map((po) => {
                  const isDelivered = po.status === "DELIVERED";
                  return (
                    <div key={po.id} className="p-3.5 bg-white border border-[#0e7d94]/10 rounded-xl space-y-2 shadow-sm hover:border-[#0e7d94]/30 transition-all">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-extrabold text-[#292929] text-sm">{po.poNumber}</div>
                          <div className="text-xs text-[#292929]/60">{po.vendor.vendorName}</div>
                        </div>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          isDelivered ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}>
                          {po.status}
                        </span>
                      </div>
                      <div className="text-xs flex justify-between pt-1 border-t border-[#0e7d94]/5">
                        <span className="text-[#292929]/60">Medicine:</span>
                        <span className="font-bold">{po.medicine.name} (Qty: {po.orderedQty})</span>
                      </div>
                      <div className="text-[11px] text-[#292929]/60 flex justify-between">
                        <span>Expected Delivery:</span>
                        <span className="font-semibold text-slate-700">
                          {po.expectedDeliveryDate ? new Date(po.expectedDeliveryDate).toLocaleDateString() : "N/A"}
                        </span>
                      </div>
                      {!isDelivered && (
                        <button
                          onClick={() => {
                            setSelectedPoForDelivery(po);
                            setReceivedQty(po.orderedQty);
                            setPackagingPassed(true);
                            setColdChainPassed(true);
                          }}
                          className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 rounded-lg text-xs transition-all cursor-pointer shadow-sm"
                        >
                          Mark as Delivered
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Center & Right Column: Bids, RFQs, Comparison & Approvals */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Active RFQs list */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/3">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">
              Active RFQs & Vendor Responses
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#0e7d94]/15 text-[#292929]/65 text-[10px] font-bold uppercase tracking-wider bg-[#edf9fa]/30">
                    <th className="py-2.5 px-3">RFQ Number</th>
                    <th className="py-2.5 px-3">Medicine</th>
                    <th className="py-2.5 px-3">Qty</th>
                    <th className="py-2.5 px-3">Vendor</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rfqs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-sm text-[#292929]/50">No RFQs generated in the system.</td>
                    </tr>
                  ) : (
                    rfqs.map((rfq) => {
                      const isPendingQuote = rfq.status === "PENDING_VENDOR_QUOTE";
                      return (
                        <tr key={rfq.id} className="border-b border-[#0e7d94]/5 hover:bg-[#edf9fa]/5 transition-all text-xs">
                          <td className="py-3 px-3 font-bold text-[#292929]">{rfq.rfqNumber}</td>
                          <td className="py-3 px-3">{rfq.medicine.name}</td>
                          <td className="py-3 px-3 font-mono font-bold text-[#0e7d94]">{rfq.requestedQty}</td>
                          <td className="py-3 px-3">{rfq.vendor.vendorName}</td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              rfq.status === "PENDING_VENDOR_QUOTE" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                              rfq.status === "WAITING_APPROVAL" ? "bg-blue-50 text-blue-700 border border-blue-200" :
                              rfq.status === "PO_CREATED" || rfq.status === "DELIVERED" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                              "bg-slate-100 text-slate-700"
                            }`}>
                              {rfq.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right space-x-1">
                            {isPendingQuote ? (
                              <button
                                onClick={() => setSelectedRfqForQuote(rfq)}
                                className="bg-[#0e7d94] hover:bg-[#229db9] text-white font-bold px-2.5 py-1 rounded text-[10px] transition-all cursor-pointer shadow-sm"
                              >
                                Submit Bid
                              </button>
                            ) : (
                              <button
                                onClick={() => setSelectedRfqForApproval(rfq)}
                                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-2.5 py-1 rounded text-[10px] transition-all cursor-pointer shadow-sm"
                              >
                                View / Approve
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quote Comparison Panel & AI recommendation engine */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/3">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">
              Multi-Vendor Quote Comparison
            </h2>

            {/* List distinct groups of RFQs */}
            {Array.from(new Set(rfqs.map(r => `${r.medicineId}_${r.requestedQty}`))).length === 0 ? (
              <p className="text-[#292929]/50 text-sm py-4 text-center">No bids to compare.</p>
            ) : (
              <div className="space-y-6">
                {Array.from(new Set(rfqs.map(r => `${r.medicineId}_${r.requestedQty}`))).map((groupKey) => {
                  const [medId, qty] = groupKey.split("_");
                  const bidsList = getQuotesComparisonList(medId, parseInt(qty));
                  const firstBid = bidsList[0];
                  
                  return (
                    <div key={groupKey} className="border border-[#0e7d94]/10 rounded-2xl p-4 bg-slate-50/50 space-y-4">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-3 border-b border-[#0e7d94]/10 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <div>
                            <span className="font-extrabold text-sm text-[#0e7d94]">Replenishment Batch: {firstBid?.medicine?.name}</span>
                            <span className="text-xs text-[#292929]/60 block">Requested Qty: {qty} units (Warehouse Central depot)</span>
                          </div>
                          {/* AI Weighting Focus Toggles */}
                          <div className="flex flex-wrap gap-1.5 items-center mt-1">
                            <span className="text-[10px] text-slate-500 font-bold uppercase mr-1">AI Focus:</span>
                            {([
                              { id: "balanced", label: "Balanced", color: "bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200" },
                              { id: "price", label: "💰 Price", color: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200" },
                              { id: "sla", label: "⚡ Speed", color: "bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200" },
                              { id: "reliability", label: "🛡️ Reliable", color: "bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200" }
                            ] as const).map(pill => (
                              <button
                                key={pill.id}
                                onClick={() => {
                                  setAiFocus(pill.id);
                                  runAiRecommendation(firstBid, pill.id);
                                }}
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                                  aiFocus === pill.id 
                                    ? "bg-purple-600 text-white border-purple-600 shadow-sm" 
                                    : `${pill.color}`
                                }`}
                              >
                                {pill.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => runAiRecommendation(firstBid)}
                          disabled={aiLoading && analyzingRfqGroupId === firstBid.id}
                          className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer transition-all"
                        >
                          <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                          </svg>
                          {aiLoading && analyzingRfqGroupId === firstBid.id ? "Analyzing..." : "Ask AI Assistant"}
                        </button>
                      </div>

                      {/* Display bids side by side */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {bidsList.map((bid) => {
                          const hasQuote = bid.quotePrice !== null;
                          const calculatedScore = aiRecommendation?.scores?.[bid.id];
                          const isRecommended = aiRecommendation?.recommendedRfqId === bid.id;
                          return (
                            <div key={bid.id} className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 bg-white shadow-sm relative transition-all ${
                              isRecommended ? "border-purple-500 ring-2 ring-purple-500/20" : "border-slate-200"
                            }`}>
                              {isRecommended && (
                                <span className="absolute top-2 right-2 bg-purple-100 text-purple-700 font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-full">
                                  AI Recommend
                                </span>
                              )}
                              <div className="space-y-1">
                                <div className="font-extrabold text-xs text-slate-800">{bid.vendor.vendorName}</div>
                                <div className="text-[10px] text-slate-500">SLA Days: {bid.vendor.slaDays} | Reliability: {bid.vendor.reliabilityScore}%</div>
                              </div>
                              
                              <div className="py-2 border-t border-b border-slate-100 flex justify-between items-center">
                                <span className="text-[11px] text-slate-500">Quoted Price:</span>
                                <span className="font-extrabold text-[#0e7d94] text-sm">
                                  {hasQuote ? `$${bid.quotePrice?.toFixed(2)}` : "Pending Quote"}
                                </span>
                              </div>

                              <div className="text-[10px] text-slate-500 flex justify-between">
                                <span>Quoted SLA:</span>
                                <span className="font-bold">{hasQuote ? `${bid.quotedSlaDays} days` : "—"}</span>
                              </div>

                              {calculatedScore !== undefined && (
                                <div className="text-[11px] font-bold text-purple-700 flex justify-between pt-1 border-t border-purple-100">
                                  <span>AI Score:</span>
                                  <span>{calculatedScore}/100</span>
                                </div>
                              )}

                              {bid.status === "WAITING_APPROVAL" && (
                                <div className="flex gap-1.5 pt-2">
                                  <button
                                    onClick={() => setSelectedRfqForApproval(bid)}
                                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] py-1 rounded"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleRejectQuote(bid.id)}
                                    className="px-2 border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-[10px] py-1 rounded"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Display AI Reason */}
                      {aiRecommendation && bidsList.some(b => b.id === aiRecommendation.recommendedRfqId) && (
                        <div className="bg-purple-50/70 border border-purple-200 rounded-xl p-3.5 text-xs text-purple-950 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-inner">
                          <div className="flex gap-3">
                            <span className="text-xl">🤖</span>
                            <div>
                              <div className="font-extrabold text-purple-900">AI Analysis Report (Score: {aiRecommendation.score}/100)</div>
                              <p className="mt-1 leading-relaxed text-purple-800">{aiRecommendation.reason}</p>
                            </div>
                          </div>
                          {bidsList.find(b => b.id === aiRecommendation.recommendedRfqId)?.status === "WAITING_APPROVAL" && (
                            <button
                              onClick={() => {
                                const recommendedBid = bidsList.find(b => b.id === aiRecommendation.recommendedRfqId);
                                if (recommendedBid) {
                                  setSelectedRfqForApproval(recommendedBid);
                                  setApprovalRemarks(`Approved based on AI analysis recommendation (${aiRecommendation.score}/100) focusing on ${aiFocus}.`);
                                }
                              }}
                              className="bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-[11px] px-4 py-2 rounded-full shadow-md hover:scale-[1.02] active:scale-95 transition-all shrink-0 cursor-pointer"
                            >
                              Approve Recommended Bid
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Audit History Log */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/3">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">
              Procurement Audit Feed
            </h2>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {auditLogs.length === 0 ? (
                <p className="text-[#292929]/50 text-sm py-4 text-center">No logs generated yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="text-xs border-l-2 border-[#0e7d94]/35 pl-3 py-0.5 space-y-1">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-extrabold text-[#0e7d94]">{log.action}</span>
                      <span className="text-[#292929]/40">{new Date(log.actionDate).toLocaleString()}</span>
                    </div>
                    <p className="text-[#292929] leading-relaxed">{log.remarks}</p>
                    <div className="text-[10px] text-[#292929]/50">Action By: {log.actionBy} | Entity: {log.entityType}</div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>

      {/* MODAL / BOTTOM SHEET: SUBMIT VENDOR QUOTE */}
      {selectedRfqForQuote && (
        <div className="fixed inset-0 bg-[#292929]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#0e7d94]/20 rounded-2xl p-6 max-w-md w-full shadow-2xl relative">
            <h3 className="text-lg font-bold text-[#0e7d94] mb-4">Submit Vendor Quotation</h3>
            <p className="text-xs text-[#292929]/70 mb-4">
              Providing Quote for <strong>{selectedRfqForQuote.medicine.name}</strong> on behalf of <strong>{selectedRfqForQuote.vendor.vendorName}</strong>.
            </p>
            <form onSubmit={handleQuoteSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Quote Price ($ per unit)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all"
                  placeholder="e.g. 11.50"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Delivery SLA (Days)</label>
                <input
                  type="number"
                  min="1"
                  value={quoteSla}
                  onChange={(e) => setQuoteSla(e.target.value)}
                  className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all"
                  placeholder="e.g. 3"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Remarks (Optional)</label>
                <textarea
                  value={quoteRemarks}
                  onChange={(e) => setQuoteRemarks(e.target.value)}
                  className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all"
                  placeholder="Additional terms..."
                  rows={2}
                />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRfqForQuote(null)}
                  className="px-4 py-2 border border-slate-200 rounded-full text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="px-5 py-2 bg-[#0e7d94] hover:bg-[#229db9] text-white rounded-full text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submittingQuote ? "Submitting..." : "Submit Quote"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL / BOTTOM SHEET: APPROVE QUOTE & GENERATE PO */}
      {selectedRfqForApproval && (
        <div className="fixed inset-0 bg-[#292929]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#0e7d94]/20 rounded-2xl p-6 max-w-md w-full shadow-2xl relative">
            <h3 className="text-lg font-bold text-[#0e7d94] mb-4 font-sans">Approve Bid & Create Purchase Order</h3>
            
            <div className="bg-[#edf9fa] rounded-xl p-4 mb-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Vendor:</span>
                <span className="font-bold text-slate-800">{selectedRfqForApproval.vendor.vendorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Medicine:</span>
                <span className="font-bold text-slate-800">{selectedRfqForApproval.medicine.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order Quantity:</span>
                <span className="font-extrabold text-[#0e7d94]">{selectedRfqForApproval.requestedQty} units</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200">
                <span className="text-slate-500">Quote Price:</span>
                <span className="font-extrabold text-[#0e7d94]">${selectedRfqForApproval.quotePrice?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery SLA:</span>
                <span className="font-bold text-slate-800">{selectedRfqForApproval.quotedSlaDays} Days</span>
              </div>
            </div>

            <form onSubmit={handleApprovalSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Approved By (Operator)</label>
                <input
                  type="text"
                  value={approvedBy}
                  onChange={(e) => setApprovedBy(e.target.value)}
                  className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Approval Remarks</label>
                <textarea
                  value={approvalRemarks}
                  onChange={(e) => setApprovalRemarks(e.target.value)}
                  className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all"
                  placeholder="Justification for approving this bid..."
                  rows={2}
                />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRfqForApproval(null)}
                  className="px-4 py-2 border border-slate-200 rounded-full text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingApproval}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submittingApproval ? "Approving..." : "Approve & Generate PO"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL / BOTTOM SHEET: RECEIVE DELIVERY PO */}
      {selectedPoForDelivery && (
        <div className="fixed inset-0 bg-[#292929]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#0e7d94]/20 rounded-2xl p-6 max-w-md w-full shadow-2xl relative">
            <h3 className="text-lg font-bold text-[#0e7d94] mb-4">Record Delivery Shipment</h3>
            
            <div className="bg-[#edf9fa] rounded-xl p-4 mb-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">PO Number:</span>
                <span className="font-extrabold text-slate-800">{selectedPoForDelivery.poNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vendor:</span>
                <span className="font-bold text-slate-800">{selectedPoForDelivery.vendor.vendorName}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200">
                <span className="text-slate-500">Deliver To:</span>
                <span className="font-bold text-slate-800">Warehouse A</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Restock Quantity:</span>
                <span className="font-extrabold text-[#0e7d94]">{selectedPoForDelivery.orderedQty} units of {selectedPoForDelivery.medicine.name}</span>
              </div>
            </div>

            {(() => {
              const currentStockItem = warehouseStock.find(item => item.medicineId === selectedPoForDelivery.medicineId);
              const currentWarehouseQty = currentStockItem ? currentStockItem.currentQty : 0;
              const warehouseMax = selectedPoForDelivery.medicine.warehouseMaxCapacity;
              const availableHeadroom = warehouseMax - currentWarehouseQty;
              const isOverCapacity = receivedQty > availableHeadroom;

              return (
                <form onSubmit={handleDeliverySubmit} className="space-y-4">
                  {/* Capacity Headroom Warning */}
                  {isOverCapacity && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-[11px] rounded-xl font-medium flex items-start gap-2 shadow-sm animate-pulse">
                      <span className="text-sm shrink-0">⚠️</span>
                      <div>
                        <strong>Warehouse Over-Capacity Alert</strong>
                        <p className="mt-0.5 text-rose-700">Incoming stock of {receivedQty} units exceeds the remaining headroom of {availableHeadroom} units (Max Capacity: {warehouseMax}). Proceeding will overstock the warehouse.</p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Ordered Quantity</label>
                      <div className="bg-[#edf9fa]/30 border border-[#0e7d94]/15 rounded-xl p-2.5 text-sm font-mono font-bold text-slate-500">
                        {selectedPoForDelivery.orderedQty}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Received Quantity</label>
                      <input
                        type="number"
                        min="0"
                        value={receivedQty}
                        onChange={(e) => setReceivedQty(parseInt(e.target.value) || 0)}
                        className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all font-mono font-bold text-[#0e7d94]"
                        required
                      />
                    </div>
                  </div>

                  {/* Quality Assurance Checklist */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                    <span className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Quality Assurance Checklist</span>
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packagingPassed}
                        onChange={(e) => setPackagingPassed(e.target.checked)}
                        className="w-4 h-4 text-[#0e7d94] focus:ring-[#0e7d94]/30 border-slate-300 rounded"
                      />
                      Packaging Integrity Inspected & Passed
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={coldChainPassed}
                        onChange={(e) => setColdChainPassed(e.target.checked)}
                        className="w-4 h-4 text-[#0e7d94] focus:ring-[#0e7d94]/30 border-slate-300 rounded"
                      />
                      Cold Chain Temperature verified (&lt; 8°C)
                    </label>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Received By (Receiver Name)</label>
                    <input
                      type="text"
                      value={receivedBy}
                      onChange={(e) => setReceivedBy(e.target.value)}
                      className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#292929]/65 mb-1">Receipt Remarks / Discrepancy details</label>
                    <textarea
                      value={deliveryRemarks}
                      onChange={(e) => setDeliveryRemarks(e.target.value)}
                      className="w-full border border-[#0e7d94]/25 hover:border-[#0e7d94]/50 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all"
                      placeholder="e.g. Received intact, matching all logs."
                      rows={2}
                    />
                  </div>
                  <div className="flex gap-2 justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPoForDelivery(null)}
                      className="px-4 py-2 border border-slate-200 rounded-full text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingDelivery}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
                    >
                      {submittingDelivery ? "Recording..." : "Record Delivery & Restock"}
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
