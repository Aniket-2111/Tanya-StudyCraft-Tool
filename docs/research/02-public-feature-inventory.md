# 02 — Public Feature Inventory

Every capability below is tagged with its evidence level:
- **PD** = Publicly documented product category / requirement
- **ID** = Independently designed for StudyCraft
- **UN** = Unknown / unverified third-party internal behavior

| Area | Feature | Classification | StudyCraft Implementation |
|---|---|---|---|
| Flow Studio | Multi-PDF upload & drag-drop | PD | Web File API + drag/drop zone |
| Flow Studio | Page thumbnails, select/invert/remove/reorder/rotate | PD | PDF.js lazy canvas + pdf-lib page graph |
| Flow Studio | Background invert, dark-slide cleanup, B&W, grayscale, brightness, contrast, sharpness | PD / ID | Offscreen HTML Canvas pixel pipeline with rasterisation disclosure |
| Flow Studio | N-up imposition (1, 2, 4, 6, 8, 10, 12, 16 + custom rows×cols) | PD / ID | Pure `pdf-lib` vector embedding when unfiltered; rasterised when pixel filters are applied |
| Flow Studio | Paper sizes, orientation, margins, binding gutter, page numbers | PD / ID | Exact `pdf-lib` geometry math in points (`1 pt = 1/72 in`) |
| Flow Studio | Before/after & side-by-side preview, presets, batch, progress, cancel | ID | Dual canvas preview + `AbortController` cancellation |
| PDF Tools | 18 dedicated working utility pages | PD / ID | All wired under `/tools-pdf/*` |
| Print Studio | Print specs, sheet/price estimate, PIN check, consent-gated handoff | PD / ID | Transparent configurable rate card + external-order handoff (no fake checkout) |
| Reference Internals | Proprietary server/worker implementation, exact vendor pricing, hidden limits | UN | Not inspected and never copied |
