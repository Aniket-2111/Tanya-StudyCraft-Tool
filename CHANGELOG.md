# Changelog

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
