# Development Setup

## Prerequisites
- Node.js >= 20
- npm >= 10 (workspaces built in)
- Git

## Install & Run Locally
```bash
npm install
npm run dev:web
```
Open `http://localhost:3000`.

## Adding a New Language
1. Add the locale code to `LanguageCode` in `packages/shared/src/types.ts`.
2. Add it to `SUPPORTED_LANGUAGES` in `packages/shared/src/constants.ts`.
3. Register a complete `TranslationDictionary` via `registerLanguage(code, dict)` in `packages/shared/src/i18n.ts`.

## Running Checks
```bash
npm run typecheck
npm run test
npm run audit:security
npm run build:web
```
