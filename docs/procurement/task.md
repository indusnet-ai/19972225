# Implementation Tasks

- [x] Install dependencies (`nodemailer`, `@types/nodemailer`)
- [x] Update `prisma/schema.prisma` with procurement models
- [x] Run `npx.cmd prisma db push` to update database schema
- [x] Update `prisma/seed.ts` with vendors, medicine vendors, and sample RFQs
- [x] Run `npx.cmd prisma db seed` to seed database
- [x] Implement Nodemailer Email Service in `src/lib/email.ts`
- [x] Implement core procurement service in `src/lib/services/procurement.ts`
- [x] Update `src/app/api/inventory/dispense/route.ts` to use RFQ workflow for Warehouse
- [x] Create API: RFQ listing & quote submit in `/api/procurement/rfqs/route.ts`
- [x] Create API: Quote approval in `/api/procurement/rfqs/[id]/approve/route.ts`
- [x] Create API: Quote rejection in `/api/procurement/rfqs/[id]/reject/route.ts`
- [x] Create API: PO delivery in `/api/procurement/pos/[id]/deliver/route.ts`
- [x] Create API: AI recommendation in `/api/procurement/rfqs/[id]/recommend/route.ts`
- [x] Integrate procurement status and RFQ triggering into AI Copilot (`src/app/api/chat/route.ts`)
- [x] Update `src/app/page.tsx` to add navigation
- [x] Create Procurement Dashboard at `src/app/procurement/page.tsx`
- [x] Verify workflow by running a test script or manual simulation

## Usability & QA Phase Checklist

- [x] Add QA metrics to `PurchaseOrder` model in `schema.prisma`
- [x] Push database updates using `npx.cmd prisma db push` & regenerate client
- [x] Update `receivePODelivery` service logic in `src/lib/services/procurement.ts`
- [x] Update delivery API router in `/api/procurement/pos/[id]/deliver/route.ts`
- [x] Implement query weightings in AI recommendation API `/api/procurement/rfqs/[id]/recommend/route.ts`
- [x] Update Procurement Dashboard UI in `src/app/procurement/page.tsx`
- [x] Verify build correctness using `npm.cmd run build`
