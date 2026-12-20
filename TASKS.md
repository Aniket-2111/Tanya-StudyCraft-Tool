# TASKS.md — STUDYCRAFT Implementation Checklist

- [x] Initialize git repository and npm workspace monorepo
- [x] Build `@studycraft/shared` (types, constants, EN/HI/MR i18n, utils)
- [x] Build `@studycraft/validation` (Zod schemas, PDF validation, AI consent)
- [x] Build `@studycraft/storage` (StorageAdapter, IndexedDB, Memory, migrations, backup/restore)
- [x] Build `@studycraft/study-engine` (quiz, flashcards, streaks, safe scientific calc, GPA, units, citations)
- [x] Build `@studycraft/pdf-engine` (`pdf-lib` operations & notes-to-PDF)
- [x] Build `@studycraft/ui` (design tokens & light/dark theme palettes)
- [x] Implement Next.js web app shell (sidebar, mobile nav, theme/language switchers, ErrorBoundary, SafeMarkdown, QR modal)
- [x] Implement `/api/ai` optional serverless gateway (OpenAI/Gemini/Anthropic/compatible + consent + rate limit)
- [x] Implement all 15 web pages (Home, Dashboard, AI Tutor, My Notes, PDF Studio, My Subjects, Study Planner, Quizzes, Flashcards, Study Rooms, Shared Resources, Student Tools, Settings, Privacy & Data, About)
- [x] Implement React Native + Expo Android app (`apps/mobile`) with native adapters & `eas.json`
- [x] Add automated unit tests & security audit script
- [x] Add architecture, privacy, development, deployment, and testing documentation
- [ ] Configure Vercel project & optional AI credentials (owner action)
- [ ] Build Android APK/AAB via Expo EAS (`eas build -p android`) (owner action)
