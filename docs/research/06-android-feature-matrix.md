# 06 — Android Feature Matrix

*Classification: Independently designed (`ID`). Native platform adapters replace browser-only DOM/Canvas APIs.*

| Capability | Web (`apps/web`) | Android (`apps/mobile`) | Notes |
|---|---|---|---|
| Multi-PDF / file picking | File API + Drag/Drop | `expo-document-picker` | Copies locally via `expo-file-system` |
| Flow N-up imposition (vector) | Yes (`pdf-lib`) | Yes (`pdf-lib` pure JS) | 1, 2, 4, 6, 8, 10, 12, 16 + margins, rotation, page numbers |
| Pixel filters / dark-slide invert | Yes (Canvas + `pdfjs-dist`) | Not bundled offline (requires WebView/native rasterizer) | Documented transparently |
| Merge, Split, Extract, Delete, Rotate, Margins, Blank Pages, Page Numbers | Yes | Yes (`pdf-lib` base64 I/O) | Runs locally on device |
| Native Share Sheet & Export | Web Share API + Download | `expo-sharing` | Offline sharing to WhatsApp/Drive/etc. |
| Print Quotation Estimator | Yes (`/print`) | Yes (Print tab/panel) | Honest estimate & handoff |
| Notes, Tasks, Flashcards, Tools | Yes (IndexedDB) | Yes (AsyncStorage) | Offline-first |
| Dark Mode & EN/HI/MR i18n | Yes | Yes | Shared tokens & dictionaries |
| Hardware Back Handling | Browser history | `BackHandler` | Returns to Dashboard before exit |
