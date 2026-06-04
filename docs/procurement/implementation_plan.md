# Implementation Plan - Usability & QA Procurement Upgrades

We will enhance the enterprise procurement workflow by adding features focused on the operational needs of the Pharma Officer and the Warehouse Manager.

## User Review Required

> [!IMPORTANT]
> - We will update the `PurchaseOrder` table in `schema.prisma` to store QA compliance metrics: `receivedQty`, `packagingPassed`, and `coldChainPassed` as optional fields.
> - We will run `npx.cmd prisma db push` and `npx.cmd prisma generate` to apply these fields.

## Proposed Changes

### 1. Database Configuration

#### [MODIFY] [schema.prisma](file:///d:/Projects/8%20Asset%20manager/prisma/schema.prisma)
Add optional QA checklist and actual receipt tracking fields to `PurchaseOrder`:
- `receivedQty        Int?`
- `packagingPassed    Boolean?`
- `coldChainPassed    Boolean?`

---

### 2. Core Service Layer & API Upgrades

#### [MODIFY] [procurement.ts](file:///d:/Projects/8%20Asset%20manager/src/lib/services/procurement.ts)
Update `receivePODelivery` parameter signature to handle QA checklists and partial delivery quantities:
- Record actual `receivedQty` in the `PurchaseOrder` table.
- Record `packagingPassed` and `coldChainPassed` statuses.
- Log discrepancies in the `ApprovalHistory` audit trail if `receivedQty !== orderedQty`.
- Increment the Warehouse inventory by the *actually received* stock rather than the original ordered quantity.

#### [MODIFY] [pos/[id]/deliver/route.ts](file:///d:/Projects/8%20Asset%20manager/src/app/api/procurement/pos/[id]/deliver/route.ts)
- Read `receivedQty`, `packagingPassed`, and `coldChainPassed` from the POST request body and pass them to the service layer.

#### [MODIFY] [rfqs/[id]/recommend/route.ts](file:///d:/Projects/8%20Asset%20manager/src/app/api/procurement/rfqs/[id]/recommend/route.ts)
- Read an optional `focus` query parameter (`price`, `sla`, or `reliability`) to tailor the system prompt weighting.

---

### 3. Front-End UI Upgrades

#### [MODIFY] [page.tsx](file:///d:/Projects/8%20Asset%20manager/src/app/procurement/page.tsx)
- **AI Recommendation Engine**: Add interactive focus selector pill tags: `[💰 Cost-Efficient]`, `[⚡ High Speed]`, `[🛡️ High Reliability]`.
- **Auto-Approval Shortcut**: Place a button inside the AI Analysis block to approve the recommended vendor with one click.
- **Fulfillment Receiving Modal**:
  - Add numerical inputs for `Received Qty` (pre-filled with the original order quantity).
  - Add QA checkboxes: `[ ] Packaging intact` and `[ ] Cold chain verified`.
  - Display a warning banner if the incoming quantity exceeds the maximum storage capacity headroom of the warehouse for that medicine.
