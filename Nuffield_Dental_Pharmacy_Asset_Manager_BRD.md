# Business Requirements Document (BRD)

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
| **Branch (A1 - A6)** | Triggered immediately when Branch Stock is strictly below its static `branchReorderThreshold`. | Creates a pending restock order from Warehouse A. Restock quantity = 2x the threshold. |
| **Central Depot (Warehouse A)** | Calculated dynamically as 20% of `warehouseMaxCapacity`. Triggered if stock is strictly below this threshold. | Creates an automated purchase request to External Supplier (Vendor) to refill back to 100% capacity. |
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
