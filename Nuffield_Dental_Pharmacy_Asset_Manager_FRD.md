# Functional Requirements Document (FRD)

**Project:** Pharmacy Asset Manager (POC)  
**Client:** Nuffield Dental Westgate Clinic (Jurong)  
**Version:** 1.0 (POC Release)  
**Date:** June 4, 2026  
**Author:** Antigravity AI Coding Assistant  
**Status:** Approved  

---

## 1. System Architecture & Technology Stack
The application is developed as a modern clinical SaaS portal using the following technologies:
*   **Framework**: Next.js App Router (React) for structured server-side loading and client rendering.
*   **Database**: PostgreSQL hosted on Supabase, synchronized via Prisma ORM v7.
*   **AI Layer**: Vercel AI SDK 5.0+ with OpenAI's GPT-4o-mini for streaming chat and functional tool execution.
*   **Speech Engine**: Browser native HTML5 Web Speech API (SpeechRecognition for voice input, SpeechSynthesis for voice responses).

---

## 2. UI Component Specifications

### 2.1 Header & Language Controls
The header must display Nuffield Dental's logo served locally from static assets on a dark backdrop capsule. A language dropdown selection enables switching the locale instantly. The active language changes all UI translations and updates the Chat Copilot's locale config.

### 2.2 Metric KPI Panels
Three metrics are displayed at the top of the interface:
*   **Warehouse A Stock**: Displays cumulative stock unit counts across all medicines at Warehouse A.
*   **Low Stock Alerts**: Displays the number of branch inventory records that are strictly below their threshold limits. Styled in rose-red when alerts exist, emerald-green when healthy.
*   **Pending Orders**: Shows the count of active reorder requests awaiting fulfillment. Styled in amber.

### 2.3 Stock Matrix Grid
The matrix displays inventory grouped by location. For each location, it lists the medicines, current stock level, calculated or static threshold, and status badge. For Warehouse A, the threshold column must display the dynamically calculated 20% limit (`warehouseMaxCapacity * 0.2`). If Warehouse stock falls below this 20% threshold, it displays a red "Critical" badge. Otherwise, it displays a green "Healthy" badge.

### 2.4 Manual Dispensing Simulator
An interactive form with Select Location, Select Medicine, and Quantity inputs. Dispensing triggers stock decrement and checks auto-reorder rules under a database transaction.

### 2.5 Pending Reorders Queue
A table showing active pending orders. Displays the source, target branch, medicine, and quantity. Clicking "Fulfill & Restock" triggers a background API call that moves stock from Warehouse to Branch and completes the order.

---

## 3. AI Copilot Tool Specifications
The chatbot integrates GPT-4o-mini with real-time tool bindings:

| Tool Name | Input Schema | Description |
| :--- | :--- | :--- |
| **getInventory** | locationName (optional string), medicineName (optional string) | Queries active stock levels. Resolves localized branch names to database records. |
| **getPendingOrders** | (none) | Queries all pending reorder records from the Database. |
| **dispenseMedicine** | locationName (string), medicineName (string), quantity (int) | Executes database transaction to dispense medicine and evaluates threshold reorders. |

---

## 4. Continuous Speech & TTS System Specifications

### 4.1 SpeechRecognition Configuration
Voice commands utilize Web Speech API SpeechRecognition:
*   **continuous**: Set to `true` to prevent auto-closure during pauses or quiet gaps (e.g. 5-second silence limits).
*   **interimResults**: Set to `true` to feed partial speech results into the text box in real-time as the user speaks.
*   **Language Mapping**: Mapped to `en-SG` (English Selection), `ta-SG` (Tamil Selection), or `zh-SG` (Mandarin Selection).
*   **Submission**: Once the user clicks the microphone button a second time to close the microphone session, the compiled transcript in the ref is immediately submitted via the chat SDK.

### 4.2 SpeechSynthesis (TTS) Specs
TTS translates assistant responses to speech:
*   **Engine**: `window.speechSynthesis` utilizing native system voices matching the locale.
*   **Normalization**: Prior to feeding text into the SpeechSynthesisUtterance, markdown characters (*, #, _, `), links [label](url), and syntax formatting are replaced with clean text blocks.

---

## 5. Database Schema (Prisma Models)
The database contains the following relational models:
*   **Location**: Stores ID, Name, and LocationType enum (WAREHOUSE, BRANCH, VENDOR).
*   **Medicine**: Stores ID, Name, and warehouseMaxCapacity integer value.
*   **Inventory**: Stores Location/Medicine relationship IDs, currentQty, and branchReorderThreshold. Unique compound index on locationId_medicineId.
*   **Order**: Stores reorder shipment details, tracking source, destination, medicine, qty, status enum (PENDING, SHIPPED, COMPLETED, CANCELLED), and timestamps.
