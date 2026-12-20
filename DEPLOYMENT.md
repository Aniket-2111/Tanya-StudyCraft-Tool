# DEPLOYMENT.md

See full deployment guide in [docs/deployment/DEPLOYMENT.md](docs/deployment/DEPLOYMENT.md).

## Website (Vercel)
1. Push repository to GitHub.
2. Import into Vercel (`vercel.json` is pre-configured).
3. No database or login env vars needed.
4. Optional env vars:
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` — business WhatsApp destination digits (no `+` or spaces) for Print Studio handoff.
   - `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` — server-side only for optional AI Tutor.

## Android (Expo EAS)
Vercel hosts the **website only**. Build the Android APK/AAB separately:
```bash
cd apps/mobile
npx eas-cli login
npx eas-cli build -p android --profile preview
```
