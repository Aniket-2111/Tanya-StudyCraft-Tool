# 08 — Privacy and Data Flow

*Classification: Independently designed (`ID`).*

## Four Distinct Data Boundaries
| Boundary | What Happens | Leaves Device? | Stored by StudyCraft? |
|---|---|---|---|
| **1. App Hosting (Vercel)** | Browser downloads static HTML/JS/CSS and local `pdf.worker.min.mjs`. | Standard HTTP request metadata (IP, User-Agent, timestamp) processed by hosting provider. | No personal study content; hosting logs governed by Vercel policy. |
| **2. FLOW Studio & PDF Tools** | PDFs are read into device memory/IndexedDB, processed via `pdfjs-dist` / `pdf-lib` / Canvas, and downloaded directly. | **NO — 0 bytes uploaded.** | Stored locally only if student saves in library. |
| **3. Optional AI Tutor (`/api/ai`)** | Prompt + optional snippet sent ONLY after explicit consent confirmation modal. | Yes, only on explicit user action. | Never stored or logged by StudyCraft. |
| **4. Print Studio (`/print`)** | Physical printing requires sending PDF & address to a fulfilment vendor. | Only after explicit consent & external provider handoff. | Zero print PDFs/addresses/orders stored in StudyCraft. |

## Explicit Non-Overclaim Statement
We do **not** claim "zero network data across the entire internet" because web hosting providers maintain routine HTTP access logs. What we enforce and verify is **zero document uploads for FLOW and TOOLS**, **zero student database**, **zero tracking analytics by default**, and **zero silent third-party transmission**.
