# STUDYCRAFT

A **free, privacy-first, local-first student learning platform** built for school, college, university, and competitive exam students — with **no mandatory login, no ads, and no student database**.

Includes a responsive **Next.js web application** (deployable on Vercel) and a companion **React Native + Expo Android application** (buildable via Expo EAS).

## Core Principles

- **Zero Student Database**: No Supabase, Firebase, PostgreSQL, MySQL, MongoDB, or hosted user accounts.
- **Local-First Storage**: Browser IndexedDB (with PDF binary blobs) on Web; AsyncStorage + `expo-file-system` on Android.
- **Optional AI Tutor**: Provider-independent serverless gateway (`/api/ai`) with explicit consent before every request. All offline features work completely without AI credentials.
- **Multilingual**: Ships with English (`en`), Hindi (`hi`), and Marathi (`mr`), extensible via `registerLanguage()`.
- **Honest Collaboration**: Share notes, PDFs, quizzes, flashcard decks, study schedules, and `.studycraft-pack.json` bundles via files, WhatsApp, native share sheet, and QR codes — without pretending local-only groups have cloud sync.

## Monorepo Structure

```text
apps/
  web/        Next.js App Router + Tailwind CSS + PDF.js + pdf-lib + /api/ai
  mobile/     React Native + Expo + TypeScript Android application
packages/
  shared/     Domain types, constants, i18n (EN/HI/MR), utilities
  validation/ Zod schemas, PDF file & magic-byte validation, AI consent schema
  storage/    StorageAdapter interface, IndexedDB adapter, Memory adapter, backup/restore
  study-engine/ Quiz scoring, local note-to-quiz extraction, flashcards, streaks, safe scientific calc, GPA, units, citations
  pdf-engine/ pdf-lib merge, split, extract, remove, reorder, rotate, optimize, images-to-PDF, notes-to-PDF
  ui/         Cross-platform design tokens and theme palettes
  config/     Shared TypeScript presets
docs/
  architecture/
  privacy/
  development/
  deployment/
  testing/
scripts/
  security-audit.mjs
```

## Quick Start

```bash
# Install dependencies across all workspaces
npm install

# Run web development server
npm run dev:web

# Run automated tests, typechecks, security audit, and production build
npm run verify
```

### Android App (Expo)

```bash
npm run dev:mobile
```

> **Note**: Vercel hosts the **website** (`apps/web`). The **Android APK/AAB** must be built separately using Expo EAS (`apps/mobile/eas.json`).

## Optional Environment Variables (AI Tutor Only)

No environment variables are required to run or build StudyCraft. To enable the optional AI Tutor on Vercel or locally, copy `.env.example` to `apps/web/.env.local` and configure:

- `AI_PROVIDER` (`openai`, `gemini`, `anthropic`, or `openai-compatible`)
- `AI_API_KEY` (server-side only — **never** prefix with `NEXT_PUBLIC_`)
- `AI_MODEL` (optional override)
- `AI_BASE_URL` (optional for OpenAI-compatible gateways)
- `AI_RATE_LIMIT_PER_MINUTE` (default `15`, best-effort in serverless memory)

## Documentation

- [Architecture Guide](docs/architecture/OVERVIEW.md)
- [Privacy & Local Data Policy](docs/privacy/PRIVACY_POLICY.md)
- [Development Guide](docs/development/SETUP.md)
- [Deployment Guide (Vercel + Expo EAS)](docs/deployment/DEPLOYMENT.md)
- [Testing Guide](docs/testing/TESTING.md)
- [Tasks Checklist](TASKS.md)
- [Implementation Status](IMPLEMENTATION_STATUS.md)
- [Changelog](CHANGELOG.md)
