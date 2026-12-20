# STUDYCRAFT Architecture Overview

## Zero-Database, Local-First Design
STUDYCRAFT intentionally omits any hosted student database (no Supabase, Firebase, PostgreSQL, MySQL, or MongoDB) and requires no accounts or logins.

### Web (`apps/web`)
- **Framework**: Next.js 14 App Router, React 18, TypeScript, Tailwind CSS
- **Persistence**: Browser IndexedDB (`studycraft_local_db`) via `IndexedDBStorageAdapter`, storing structured JSON entities in dedicated object stores plus raw PDF binaries in `pdfBlobs`.
- **Document Processing**:
  - `pdfjs-dist` renders pages to `<canvas>` and extracts embedded text locally.
  - `pdf-lib` (`@studycraft/pdf-engine`) handles merge, split, extract, remove, reorder, rotate, best-effort optimization, images-to-PDF, and notes-to-PDF.
- **Serverless Layer**: Only a single optional API route exists: `apps/web/src/app/api/ai/route.ts`.

### Android (`apps/mobile`)
- **Framework**: React Native + Expo SDK 52 + TypeScript
- **Persistence**: Platform-specific adapter (`apps/mobile/src/storage.ts`) using `@react-native-async-storage/async-storage` for structured records and `expo-file-system` for PDF files and backup exports.
- **Native Capabilities**: `expo-document-picker`, `expo-sharing`, React Native `Share`, `BackHandler`, and `expo-notifications` (declared for opt-in reminders).

### Shared Packages (`packages/*`)
- `@studycraft/shared`: Types, constants, EN/HI/MR i18n dictionary, and pure utilities.
- `@studycraft/validation`: Zod schemas for every model, backup bundle, resource pack, PDF header check, and AI consent check.
- `@studycraft/storage`: Adapter contract, Memory adapter, IndexedDB adapter, schema migration, and backup/restore engine.
- `@studycraft/study-engine`: Pure algorithms for quizzes, flashcards, streaks, safe scientific calculator, GPA, unit converter, text metrics, and citations.
- `@studycraft/pdf-engine`: Platform-agnostic `pdf-lib` utilities.
- `@studycraft/ui`: Cross-platform design tokens.
