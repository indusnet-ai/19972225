const fs = require("fs");
const path = require("path");

// ==========================================
// CONTENT DEFINITIONS
// ==========================================

const brdMarkdown = `# Business Requirements Document (BRD)

**Project:** Pharmacy Asset Manager (POC)  
**Client:** Nuffield Dental Westgate Clinic (Jurong)  
**Version:** 1.0 (POC Release)  
**Date:** June 4, 2026  
**Author:** Antigravity AI Coding Assistant  
**Status:** Approved  

---

## 1. Executive Summary
The Pharmacy Asset Manager is an automated inventory management platform. This Business Requirements Document (BRD) defines the core operational and business requirements for the Nuffield Dental Jurong (Westgate) Clinic deployment. The system coordinates inventory logistics between a central distribution warehouse (Warehouse A), six regional branches (Branch A1 to A6), and an External Supplier (Vendor). This Proof of Concept (POC) validates real-time matrix tracking, dynamic stock threshold rules, automated replenishment systems, and an advanced multilingual conversational AI assistant (Copilot) supporting English, Tamil, and Singapore Mandarin with hands-free continuous voice commands.

---

## 2. Business Objectives & Goals
The primary objectives of implementing this system are:
1. **Rebranding to Nuffield Dental Visual Identity**: Align the user interface colors and assets to Nuffield Dental's branding guidelines to create a high-quality clinical SaaS presentation.
2. **Automate Restocking Workflows**: Eliminate manual inventory replenishment forms by triggering automated purchase orders when branch or central depot stock drops below calculated safety thresholds.
3. **Continuous Hands-free Voice Commands**: Allow clinic operators to query stock levels and perform transactions completely using voice commands in three local languages (English, Tamil, and Singapore Mandarin), remaining open continuously without cut-off.
4. **Provide Dynamic Stock Calculations**: Set Warehouse stock thresholds dynamically at 20% of medicine capacity to remove static placeholders, providing clear "Critical" or "Healthy" indicators in the UI.

---

## 3. Inventory & Logistics Rules
The system enforces strict operational inventory boundaries across three location models:

| Entity | Restocking Threshold Rule | Replenishment Action |
| :--- | :--- | :--- |
| **Branch (A1 - A6)** | Triggered immediately when Branch Stock is strictly below its static \`branchReorderThreshold\`. | Creates a pending restock order from Warehouse A. Restock quantity = 2x the threshold. |
| **Central Depot (Warehouse A)** | Calculated dynamically as 20% of \`warehouseMaxCapacity\`. Triggered if stock is strictly below this threshold. | Creates an automated purchase request to External Supplier (Vendor) to refill back to 100% capacity. |
| **External Supplier (Vendor)** | Infinite stock availability. No restocking threshold. | Fulfills requests instantly upon click. Does not decrement external vendor stock. |

---

## 4. Conversational Voice Chat & Language Requirements
To maximize operator efficiency, the system must support full multilingual voice operations in the local languages:
*   **English (Singapore - en-SG)**: Default language for UI translation, speech-to-text, and audio feedback.
*   **Tamil (Singapore - ta-SG)**: Full localization of headings, alerts, queues, chatbot welcome templates, and verbal synthesis.
*   **Mandarin Chinese (Singapore - zh-SG)**: Full localization of all UI strings, chatbot tools, and vocal speech synthesis.

### Technical Interaction Parameters:
*   **Continuous Hands-Free Listening**: The system's voice input must keep the microphone active indefinitely. The browser speech recognition engine must not automatically close after 5 seconds of silence. The session must remain open until the user clicks the microphone button a second time to close the hearing session, at which point the compiled text is automatically sent to the AI Copilot.
*   **Text-to-Speech (TTS) Voice Responses**: The assistant must synthesize spoken audio responses in the active language. A Speaker button must allow toggling this feature, which is auto-enabled when voice commands are initiated.

---

## 5. Rebranding & UI Aesthetics
The visual theme must be updated to Nuffield Dental corporate colors:
*   **Primary Teal (#0E7D94)**: Employed for primary headers, user chat bubbles, active states, and buttons.
*   **Secondary Turquoise (#229EB9)**: Used for hover highlights, link styling, secondary tags, and metric titles.
*   **Mint/Accents (#EDF9FA & #D4F1F3)**: Soft page background gradient, card borders, and assistant backgrounds.
*   **Text Color (#292929)**: Dark gray typography to ensure premium look and accessible color contrast.
`;

const frdMarkdown = `# Functional Requirements Document (FRD)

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
The matrix displays inventory grouped by location. For each location, it lists the medicines, current stock level, calculated or static threshold, and status badge. For Warehouse A, the threshold column must display the dynamically calculated 20% limit (\`warehouseMaxCapacity * 0.2\`). If Warehouse stock falls below this 20% threshold, it displays a red "Critical" badge. Otherwise, it displays a green "Healthy" badge.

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
*   **continuous**: Set to \`true\` to prevent auto-closure during pauses or quiet gaps (e.g. 5-second silence limits).
*   **interimResults**: Set to \`true\` to feed partial speech results into the text box in real-time as the user speaks.
*   **Language Mapping**: Mapped to \`en-SG\` (English Selection), \`ta-SG\` (Tamil Selection), or \`zh-SG\` (Mandarin Selection).
*   **Submission**: Once the user clicks the microphone button a second time to close the microphone session, the compiled transcript in the ref is immediately submitted via the chat SDK.

### 4.2 SpeechSynthesis (TTS) Specs
TTS translates assistant responses to speech:
*   **Engine**: \`window.speechSynthesis\` utilizing native system voices matching the locale.
*   **Normalization**: Prior to feeding text into the SpeechSynthesisUtterance, markdown characters (*, #, _, \`), links [label](url), and syntax formatting are replaced with clean text blocks.

---

## 5. Database Schema (Prisma Models)
The database contains the following relational models:
*   **Location**: Stores ID, Name, and LocationType enum (WAREHOUSE, BRANCH, VENDOR).
*   **Medicine**: Stores ID, Name, and warehouseMaxCapacity integer value.
*   **Inventory**: Stores Location/Medicine relationship IDs, currentQty, and branchReorderThreshold. Unique compound index on locationId_medicineId.
*   **Order**: Stores reorder shipment details, tracking source, destination, medicine, qty, status enum (PENDING, SHIPPED, COMPLETED, CANCELLED), and timestamps.
`;

// Helper to convert Markdown text into standard styled HTML
function markdownToHtml(title, mdText) {
  const htmlContent = mdText
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/^## (.*$)/gim, '<h2>$2</h2>')
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^\* (.*$)/gim, '<li>$1</li>')
    .replace(/^\- (.*$)/gim, '<li>$1</li>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n\n/g, '<br/><br/>');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #292929;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
      background-color: #fcfefe;
    }
    h1 {
      color: #0E7D94;
      border-bottom: 2px solid #0E7D94;
      padding-bottom: 10px;
      font-size: 2.2em;
    }
    h2 {
      color: #229EB9;
      margin-top: 30px;
      border-bottom: 1px solid #edf9fa;
      padding-bottom: 5px;
    }
    h3 {
      color: #292929;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }
    th, td {
      border: 1px solid #CCCCCC;
      padding: 12px;
      text-align: left;
    }
    th {
      background-color: #EDF9FA;
      color: #0E7D94;
      font-weight: bold;
      }
    tr:nth-child(even) {
      background-color: #f9fdfd;
    }
    code {
      background-color: #f4f4f4;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: Courier, monospace;
      font-size: 0.9em;
    }
    strong {
      color: #0E7D94;
    }
    li {
      margin-bottom: 8px;
    }
  </style>
</head>
<body>
  ${htmlContent}
</body>
</html>`;
}

// ==========================================
// GENERATION PROCESS
// ==========================================
function main() {
  const rootDir = path.resolve(__dirname, "..");
  
  // Write Markdowns
  const brdMdPath = path.join(rootDir, "Nuffield_Dental_Pharmacy_Asset_Manager_BRD.md");
  const frdMdPath = path.join(rootDir, "Nuffield_Dental_Pharmacy_Asset_Manager_FRD.md");
  fs.writeFileSync(brdMdPath, brdMarkdown);
  fs.writeFileSync(frdMdPath, frdMarkdown);
  console.log(`Saved Markdown BRD to: ${brdMdPath}`);
  console.log(`Saved Markdown FRD to: ${frdMdPath}`);

  // Write HTMLs
  const brdHtmlPath = path.join(rootDir, "Nuffield_Dental_Pharmacy_Asset_Manager_BRD.html");
  const frdHtmlPath = path.join(rootDir, "Nuffield_Dental_Pharmacy_Asset_Manager_FRD.html");
  fs.writeFileSync(brdHtmlPath, markdownToHtml("Business Requirements Document (BRD)", brdMarkdown));
  fs.writeFileSync(frdHtmlPath, markdownToHtml("Functional Requirements Document (FRD)", frdMarkdown));
  console.log(`Saved HTML BRD to: ${brdHtmlPath}`);
  console.log(`Saved HTML FRD to: ${frdHtmlPath}`);

  console.log("Markdown and HTML documents successfully generated!");
}

main();
