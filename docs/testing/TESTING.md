# Testing & Known Limitations

## Automated Tests (`npm test`)
Vitest covers:
- `@studycraft/validation`: PDF file/size/extension validation, `%PDF-` magic bytes, AI consent enforcement, safe URL checks.
- `@studycraft/storage`: CRUD, binary PDF blob storage, usage summaries, `clearAll`, backup/restore round-trip with blobs, legacy schema v0 → v1 migration, malformed JSON error recovery.
- `@studycraft/study-engine`: Quiz scoring, weak-topic detection, revision recommendations, offline note-to-quiz generation, flashcard spaced intervals & mastery stats, study streak & weekly progress math, safe scientific calculator (verifying no `eval` / code execution), percentage, Indian 10-point GPA, unit conversions, citations.
- `@studycraft/pdf-engine`: Page range parsing, merge, extract, remove, reorder, rotate, split, local optimize, notes-to-PDF export & Unicode fallback flag.
- `apps/web/__tests__/ai-api.test.ts`: `/api/ai` GET unconfigured safety, POST 503 when unconfigured, POST 400 when consent is false.

## Security Audit (`npm run audit:security`)
Scans `apps/` and `packages/` for `dangerouslySetInnerHTML`, `eval()`, `new Function()`, exposed `NEXT_PUBLIC_*` secrets, forbidden database imports, and common API key prefixes.

## Known Limitations
1. **Scanned PDFs**: Browser text search works only on embedded selectable PDF text. OCR is not bundled offline.
2. **PDF Compression**: `pdf-lib` object stream packing optimizes PDF structure and strips redundant metadata; it does not re-encode high-resolution raster images inside PDFs.
3. **Notes-to-PDF Non-Latin Fonts**: Built-in `pdf-lib` Helvetica supports WinAnsi characters. Hindi/Marathi notes export safely with a fallback flag; embedding full Devanagari `.ttf` fonts can be added in a future enhancement.
4. **Local-Only Collaboration**: No central server means Study Rooms and Shared Resources do not provide real-time cloud chat or live synchronized timers.
5. **Android Binary Build**: Compiling an installable APK requires Expo EAS credentials or a local Android SDK environment.
