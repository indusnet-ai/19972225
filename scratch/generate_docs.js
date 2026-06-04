const { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  HeadingLevel, 
  Table, 
  TableRow, 
  TableCell, 
  WidthType, 
  BorderStyle,
  AlignmentType,
  UnderlineType
} = require("docx");
const fs = require("fs");
const path = require("path");

// Colors
const PRIMARY_TEAL = "0E7D94";
const SECONDARY_BLUE = "229EB9";
const DARK_GRAY = "292929";
const LIGHT_BG = "EDF9FA";
const BORDER_COLOR = "CCCCCC";

// Styles
const baseFont = "Arial";

function createSectionHeading(text, level = HeadingLevel.HEADING_1) {
  return new Paragraph({
    text: text,
    heading: level,
    spacing: { before: 240, after: 120 },
    keepWithNext: true,
  });
}

function createTextParagraph(runs, align = AlignmentType.LEFT) {
  return new Paragraph({
    children: runs.map(r => typeof r === "string" ? new TextRun({ text: r, font: baseFont }) : r),
    spacing: { before: 120, after: 120 },
    alignment: align,
  });
}

function createBulletedParagraph(runs) {
  return new Paragraph({
    children: runs.map(r => typeof r === "string" ? new TextRun({ text: r, font: baseFont }) : r),
    bullet: { level: 0 },
    spacing: { before: 60, after: 60 },
  });
}

function createTitlePage(title, subtitle) {
  return [
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      spacing: { before: 2400, after: 240 },
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      text: subtitle,
      spacing: { before: 120, after: 2400 },
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      text: "Document Control",
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 120 },
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Project", bold: true })])], width: { size: 30, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Pharmacy Asset Manager - Nuffield Dental Westgate Clinic"])], width: { size: 70, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Version", bold: true })])], width: { size: 30, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["1.0 (POC Release)"])], width: { size: 70, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Date", bold: true })])], width: { size: 30, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["June 4, 2026"])], width: { size: 70, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Author", bold: true })])], width: { size: 30, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Antigravity AI Coding Assistant"])], width: { size: 70, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Status", bold: true })])], width: { size: 30, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Approved"])], width: { size: 70, type: WidthType.PERCENTAGE } }),
          ],
        }),
      ],
    }),
    new Paragraph({ text: "", spacing: { before: 240, after: 240 }, pageBreakBefore: true }),
  ];
}

// ==========================================
// 1. GENERATE BRD (Business Requirements Document)
// ==========================================
function buildBRD() {
  const children = [
    ...createTitlePage("BUSINESS REQUIREMENTS DOCUMENT (BRD)", "Pharmacy Asset Manager POC - Rebranded & AI Voice Enabled"),
    
    createSectionHeading("1. Executive Summary"),
    createTextParagraph([
      "The Pharmacy Asset Manager is an automated inventory management platform. This Business Requirements Document (BRD) defines the core operational and business requirements for the Nuffield Dental Jurong (Westgate) Clinic deployment. The system coordinates inventory logistics between a central distribution warehouse (Warehouse A), six regional branches (Branch A1 to A6), and an External Supplier (Vendor). This Proof of Concept (POC) validates real-time matrix tracking, dynamic stock threshold rules, automated replenishment systems, and an advanced multilingual conversational AI assistant (Copilot) supporting English, Tamil, and Singapore Mandarin with hands-free continuous voice commands."
    ]),

    createSectionHeading("2. Business Objectives & Goals"),
    createTextParagraph([
      "The primary objectives of implementing this system are:"
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Rebranding to Nuffield Dental Visual Identity: ", bold: true }),
      "Align the user interface colors and assets to Nuffield Dental's branding guidelines to create a high-quality clinical SaaS presentation."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Automate Restocking Workflows: ", bold: true }),
      "Eliminate manual inventory replenishment forms by triggering automated purchase orders when branch or central depot stock drops below calculated safety thresholds."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Continuous Hands-free Voice Commands: ", bold: true }),
      "Allow clinic operators to query stock levels and perform transactions completely using voice commands in three local languages (English, Tamil, and Singapore Mandarin), remaining open continuously without cut-off."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Provide Dynamic Stock Calculations: ", bold: true }),
      "Set Warehouse stock thresholds dynamically at 20% of medicine capacity to remove static placeholders, providing clear 'Critical' or 'Healthy' indicators in the UI."
    ]),

    createSectionHeading("3. Inventory & Logistics Rules"),
    createTextParagraph([
      "The system enforces strict operational inventory boundaries across three location models:"
    ]),
    
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Entity", bold: true })])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Restocking Threshold Rule", bold: true })])], width: { size: 45, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Replenishment Action", bold: true })])], width: { size: 30, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Branch (A1 - A6)" })])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Triggered immediately when Branch Stock is strictly below its static `branchReorderThreshold`."])], width: { size: 45, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Creates a pending restock order from Warehouse A. Restock quantity = 2x the threshold."])], width: { size: 30, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Central Depot (Warehouse A)" })])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Calculated dynamically as 20% of `warehouseMaxCapacity`. Triggered if stock is strictly below this threshold."])], width: { size: 45, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Creates an automated purchase request to External Supplier (Vendor) to refill back to 100% capacity."])], width: { size: 30, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "External Supplier (Vendor)" })])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Infinite stock availability. No restocking threshold."])], width: { size: 45, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Fulfills requests instantly upon click. Does not decrement external vendor stock."])], width: { size: 30, type: WidthType.PERCENTAGE } }),
          ],
        }),
      ],
    }),

    createSectionHeading("4. Conversational Voice Chat & Language Requirements"),
    createTextParagraph([
      "To maximize operator efficiency, the system must support full multilingual voice operations in the local languages:"
    ]),
    createBulletedParagraph([
      new TextRun({ text: "English (Singapore - en-SG): ", bold: true }),
      "Default language for UI translation, speech-to-text, and audio feedback."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Tamil (Singapore - ta-SG): ", bold: true }),
      "Full localization of headings, alerts, queues, chatbot welcome templates, and verbal synthesis."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Mandarin Chinese (Singapore - zh-SG): ", bold: true }),
      "Full localization of all UI strings, chatbot tools, and vocal speech synthesis."
    ]),
    createTextParagraph([
      new TextRun({ text: "Continuous Hands-Free Listening: ", bold: true }),
      "The system's voice input mode must keep the microphone active indefinitely. The browser speech recognition engine must not automatically close after 5 seconds of silence. The session must remain open until the user clicks the microphone button a second time to close the hearing session, at which point the compiled text is automatically sent to the AI Copilot."
    ]),
    createTextParagraph([
      new TextRun({ text: "Text-to-Speech (TTS) Voice Responses: ", bold: true }),
      "The assistant must synthesize spoken audio responses in the active language. A Speaker button must allow toggling this feature, which is auto-enabled when voice commands are initiated."
    ]),

    createSectionHeading("5. Rebranding & UI Aesthetics"),
    createTextParagraph([
      "The visual theme must be updated to Nuffield Dental corporate colors:"
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Primary Teal (#0E7D94): ", bold: true }),
      "Employed for primary headers, user chat bubbles, active states, and buttons."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Secondary Turquoise (#229EB9): ", bold: true }),
      "Used for hover highlights, link styling, secondary tags, and metric titles."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Mint/Accents (#EDF9FA & #D4F1F3): ", bold: true }),
      "Soft page background gradient, card borders, and assistant backgrounds."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Text Color (#292929): ", bold: true }),
      "Dark gray typography to ensure premium look and accessible color contrast."
    ]),
  ];

  return new Document({
    sections: [{
      properties: {},
      children: children,
    }],
  });
}

// ==========================================
// 2. GENERATE FRD (Functional Requirements Document)
// ==========================================
function buildFRD() {
  const children = [
    ...createTitlePage("FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)", "System Specifications for Nuffield Dental Pharmacy Asset Manager"),
    
    createSectionHeading("1. System Architecture & Technology Stack"),
    createTextParagraph([
      "The application is developed as a modern clinical SaaS portal using the following technologies:"
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Framework: ", bold: true }),
      "Next.js App Router (React) for structured server-side loading and client rendering."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Database: ", bold: true }),
      "PostgreSQL hosted on Supabase, synchronized via Prisma ORM v7."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "AI Layer: ", bold: true }),
      "Vercel AI SDK 5.0+ with OpenAI's GPT-4o-mini for streaming chat and functional tool execution."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Speech Engine: ", bold: true }),
      "Browser native HTML5 Web Speech API (SpeechRecognition for voice input, SpeechSynthesis for voice responses)."
    ]),

    createSectionHeading("2. UI Component Specifications"),
    
    createSectionHeading("2.1 Header & Language Controls", HeadingLevel.HEADING_2),
    createTextParagraph([
      "The header must display Nuffield Dental's logo served locally from static assets on a dark backdrop capsule. A language dropdown selection enables switching the locale instantly. The active language changes all UI translations and updates the Chat Copilot's locale config."
    ]),

    createSectionHeading("2.2 Metric KPI Panels", HeadingLevel.HEADING_2),
    createTextParagraph([
      "Three metrics are displayed at the top of the interface:"
    ]),
    createBulletedParagraph([
      "Warehouse A Stock: Displays cumulative stock unit counts across all medicines at Warehouse A."
    ]),
    createBulletedParagraph([
      "Low Stock Alerts: Displays the number of branch inventory records that are strictly below their threshold limits. Styled in rose-red when alerts exist, emerald-green when healthy."
    ]),
    createBulletedParagraph([
      "Pending Orders: Shows the count of active reorder requests awaiting fulfillment. Styled in amber."
    ]),

    createSectionHeading("2.3 Stock Matrix Grid", HeadingLevel.HEADING_2),
    createTextParagraph([
      "The matrix displays inventory grouped by location. For each location, it lists the medicines, current stock level, calculated or static threshold, and status badge. For Warehouse A, the threshold column must display the dynamically calculated 20% limit (`warehouseMaxCapacity * 0.2`). If Warehouse stock falls below this 20% threshold, it displays a red 'Critical' badge. Otherwise, it displays a green 'Healthy' badge."
    ]),

    createSectionHeading("2.4 Manual Dispensing Simulator", HeadingLevel.HEADING_2),
    createTextParagraph([
      "An interactive form with Select Location, Select Medicine, and Quantity inputs. Dispensing triggers stock decrement and checks auto-reorder rules under a database transaction."
    ]),

    createSectionHeading("2.5 Pending Reorders Queue", HeadingLevel.HEADING_2),
    createTextParagraph([
      "A table showing active pending orders. Displays the source, target branch, medicine, and quantity. Clicking 'Fulfill & Restock' triggers a background API call that moves stock from Warehouse to Branch and completes the order."
    ]),

    createSectionHeading("3. AI Copilot Tool Specifications"),
    createTextParagraph([
      "The chatbot integrates GPT-4o-mini with real-time tool bindings:"
    ]),
    
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Tool Name", bold: true })])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Input Schema", bold: true })])], width: { size: 35, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph([new TextRun({ text: "Description", bold: true })])], width: { size: 40, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph(["getInventory"])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["locationName (optional string), medicineName (optional string)"])], width: { size: 35, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Queries active stock levels. Resolves localized branch names to database records."])], width: { size: 40, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph(["getPendingOrders"])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["(none)"])], width: { size: 35, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Queries all pending reorder records from the Database."])], width: { size: 40, type: WidthType.PERCENTAGE } }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({ children: [createTextParagraph(["dispenseMedicine"])], width: { size: 25, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["locationName (string), medicineName (string), quantity (int)"])], width: { size: 35, type: WidthType.PERCENTAGE } }),
            new TableCell({ children: [createTextParagraph(["Executes database transaction to dispense medicine and evaluates threshold reorders."])], width: { size: 40, type: WidthType.PERCENTAGE } }),
          ],
        }),
      ],
    }),

    createSectionHeading("4. Continuous Speech & TTS System Specifications"),
    
    createSectionHeading("4.1 SpeechRecognition Configuration", HeadingLevel.HEADING_2),
    createTextParagraph([
      "Voice commands utilize Web Speech API SpeechRecognition:"
    ]),
    createBulletedParagraph([
      "continuous: Set to `true` to prevent auto-closure during pauses or quiet gaps (e.g. 5-second silence limits)."
    ]),
    createBulletedParagraph([
      "interimResults: Set to `true` to feed partial speech results into the text box in real-time as the user speaks."
    ]),
    createBulletedParagraph([
      "Language Mapping: Mapped to `en-SG` (English Selection), `ta-SG` (Tamil Selection), or `zh-SG` (Mandarin Selection)."
    ]),
    createBulletedParagraph([
      "Submission: Once the user clicks the microphone button a second time to close the microphone session, the compiled transcript in the ref is immediately submitted via the chat SDK."
    ]),

    createSectionHeading("4.2 SpeechSynthesis (TTS) Specs", HeadingLevel.HEADING_2),
    createTextParagraph([
      "TTS translates assistant responses to speech:"
    ]),
    createBulletedParagraph([
      "Engine: window.speechSynthesis utilizing native system voices matching the locale."
    ]),
    createBulletedParagraph([
      "Normalization: Prior to feeding text into the SpeechSynthesisUtterance, markdown characters (*, #, _, `), links [label](url), and syntax formatting are replaced with clean text blocks."
    ]),

    createSectionHeading("5. Database Schema (Prisma Models)"),
    createTextParagraph([
      "The database contains the following relational models:"
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Location: ", bold: true }),
      "Stores ID, Name, and LocationType enum (WAREHOUSE, BRANCH, VENDOR)."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Medicine: ", bold: true }),
      "Stores ID, Name, and warehouseMaxCapacity integer value."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Inventory: ", bold: true }),
      "Stores Location/Medicine relationship IDs, currentQty, and branchReorderThreshold. Unique compound index on locationId_medicineId."
    ]),
    createBulletedParagraph([
      new TextRun({ text: "Order: ", bold: true }),
      "Stores reorder shipment details, tracking source, destination, medicine, qty, status enum (PENDING, SHIPPED, COMPLETED, CANCELLED), and timestamps."
    ]),
  ];

  return new Document({
    sections: [{
      properties: {},
      children: children,
    }],
  });
}

// ==========================================
// RUN PACKER
// ==========================================
async function main() {
  try {
    console.log("Generating Word Documents...");

    const brdDoc = buildBRD();
    const frdDoc = buildFRD();

    const rootDir = path.resolve(__dirname, "..");
    const brdPath = path.join(rootDir, "Nuffield_Dental_Pharmacy_Asset_Manager_BRD.docx");
    const frdPath = path.join(rootDir, "Nuffield_Dental_Pharmacy_Asset_Manager_FRD.docx");

    console.log(`Writing BRD to: ${brdPath}`);
    const brdBuffer = await Packer.toBuffer(brdDoc);
    fs.writeFileSync(brdPath, brdBuffer);

    console.log(`Writing FRD to: ${frdPath}`);
    const frdBuffer = await Packer.toBuffer(frdDoc);
    fs.writeFileSync(frdPath, frdBuffer);

    console.log("Word Documents generated successfully!");
  } catch (error) {
    console.error("Failed to generate Word documents:", error);
    process.exit(1);
  }
}

main();
