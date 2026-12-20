# Changelog

## 1.1.0 — 2026-12-20

### Added
- Product research suite (`docs/research/01-product-reference.md` through `09-unknowns-and-limitations.md`) following strict legal/compliance boundaries and evidence classification.
- Expanded `@studycraft/pdf-engine` with `filters.ts` (dark-slide auto-detection, blank-page detection, invert, white-background, grayscale, B&W threshold, brightness, contrast, sharpness, background clearing), `imposition.ts` (1, 2, 4, 6, 8, 10, 12, 16 + custom rows×cols N-up vector & raster engines with binding gutter & page numbers), `editing.ts` (page numbers, crop, margins, blank page insertion), and `print.ts` (configurable Print Studio estimator & PIN validation).
- Full **FLOW Studio** (`/flow`) with drag-and-drop multi-PDF input, lazy thumbnails, drag-reorder, select/invert/rotate/delete, filter presets & sliders, before/after & side-by-side preview, sheet preview, progress bar, cancel control, and explicit rasterisation disclosure.
- **PDF Tools directory** (`/tools-pdf`) and **18 dedicated static tool pages** (`/tools-pdf/*`).
- **Print Studio** (`/print`) with separate privacy-exception notice, transparent illustrative estimator, PIN format validation, consent gate, and downloadable JSON/TXT/WhatsApp order handoff (no fake checkout).
- Informational & legal pages: `/pricing`, `/terms`, `/faq`, `/contact`, `/support`, and `/download`.
- Upgraded Android app (`apps/mobile`) with native `pdf-lib` vector FLOW (1–16 up), quick PDF tools (merge, rotate, page numbers, margins, blank page), and print estimator.
- Sample PDF fixture generator (`scripts/generate-sample-pdfs.mjs`) and comprehensive unit tests (`flow-and-tools.test.ts`).

## 1.0.0 — 2026-12-20

### Added
- Monorepo setup with npm workspaces (`apps/web`, `apps/mobile`, `packages/*`, `docs/*`, `scripts/*`).
- Shared domain models, constants, multilingual dictionary (English, Hindi, Marathi), and utilities (`@studycraft/shared`).
- Zod validation schemas, PDF magic-byte validation, and strict AI consent schema (`@studycraft/validation`).
- Platform-agnostic storage adapter, IndexedDB browser adapter with blob storage, Memory adapter, schema migrations, and JSON backup/restore (`@studycraft/storage`).
- Pure study engine: quiz scoring, weak-topic analysis, local non-AI question extraction, flashcard spaced review, real study streak & weekly progress, safe recursive-descent scientific calculator (no `eval`), percentage, configurable GPA/CGPA, unit converter, text metrics, and APA/MLA/Chicago/IEEE citation formatter (`@studycraft/study-engine`).
- Local `pdf-lib` engine: inspect, page range parser, merge, split, extract, remove, reorder, rotate, best-effort optimization, images-to-PDF, and notes-to-PDF (`@studycraft/pdf-engine`).
- Complete Next.js App Router website with all 15 navigation sections, responsive desktop sidebar, mobile bottom nav, light/dark mode, and safe XSS-free Markdown rendering.
- Optional serverless AI Tutor API route (`/api/ai`) supporting OpenAI, Gemini, Anthropic, and OpenAI-compatible endpoints with explicit consent and zero prompt logging.
- React Native + Expo Android app with AsyncStorage + `expo-file-system`, native document picker, native share sheet, Android back handling, bottom tabs, and `eas.json`.
- Automated Vitest suites, security audit script, and complete project documentation.
