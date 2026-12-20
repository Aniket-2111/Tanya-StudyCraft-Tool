# 07 — Technical Architecture

*Classification: Independently designed (`ID`).*

- **Monorepo**: npm workspaces (`apps/web`, `apps/mobile`, `packages/{shared,validation,storage,study-engine,pdf-engine,ui,config}`).
- **Web Stack**: Next.js 14.2.35 (App Router), React 18, TypeScript, Tailwind CSS, `pdf-lib`, `pdfjs-dist` (local worker copied via `scripts/copy-pdf-worker.mjs`), `qrcode`, `lucide-react`, `zod`.
- **Android Stack**: Expo SDK 52, React Native 0.76, TypeScript, `AsyncStorage`, `expo-file-system`, `expo-document-picker`, `expo-sharing`, `expo-notifications`, `pdf-lib` (pure JS vector operations).
- **No Database**: Strictly excludes Supabase, Firebase, PostgreSQL, MySQL, MongoDB, hosted student file buckets, and auth servers.
- **Imposition & Filter Architecture**:
  - `@studycraft/pdf-engine` houses pure JS `pdf-lib` vector engines (`imposePdfNUp`, `addPageNumbers`, `cropPdfPages`, `addPdfMargins`, `insertBlankPages`, `mergePdfs`, `extractPdfPages`, `removePdfPages`, `reorderPdfPages`, `rotatePdfPages`, `splitPdfIntoSinglePages`, `optimizePdfLocally`, `imagesToPdf`, `exportNoteToPdf`) plus pure pixel-array filter functions (`applyImageFiltersToRgba`, `detectDarkSlideFromRgba`, `detectBlankPageFromRgba`) and Print Studio calculation math (`calculatePrintQuote`, `validatePinCode`).
  - Browser canvas adapter (`apps/web/src/lib/pdf-browser.ts`) bridges `pdfjs-dist` rendering + pixel filters + cancellation (`AbortController`) + memory cleanup.
- **Security**: CSP-friendly headers, no `dangerouslySetInnerHTML`, no `eval()`, no `NEXT_PUBLIC_*` secrets, server-side-only optional AI gateway (`/api/ai`).
