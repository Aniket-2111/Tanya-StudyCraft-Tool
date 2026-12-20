# ARCHITECTURE.md

See detailed architecture guide in [docs/architecture/OVERVIEW.md](docs/architecture/OVERVIEW.md).

## Core Flow
`RAW STUDY MATERIAL → FLOW PROCESSING → PDF PREVIEW → VERIFIED DOWNLOAD → OPTIONAL PRINT HANDOFF`

- **Top Sidebar Priority**: `FLOW Studio` → `PDF Tools (18)` → `Print Studio` → `My Documents` → `Notebook Cover` → `My Notes` → `Dashboard` → `Home`
- **Local-First, Zero Database**: IndexedDB on Web (`apps/web`), AsyncStorage + `expo-file-system` on Android (`apps/mobile`).
- **No Accounts**: Optional local student profile (`displayName`, `institution`, `course`, `defaultSubject`) stored solely on the device.
- **UI System**: Clean monochrome Black & White light/dark theme (`packages/ui/src/index.ts`, `apps/web/src/app/globals.css`).
