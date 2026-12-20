# DEPLOYMENT.md

See full deployment guide in [docs/deployment/DEPLOYMENT.md](docs/deployment/DEPLOYMENT.md).

## Website (Netlify — GitHub)
1. Open [https://app.netlify.com/start/repos](https://app.netlify.com/start/repos) and sign in with GitHub.
2. Select **`Aniket-2111/Tanya-StudyCraft-Tool`**.
3. Netlify automatically detects `netlify.toml`:
   - **Base directory**: *(leave blank — repo root)*
   - **Build command**: `npm run build --workspace=@studycraft/web`
   - **Publish directory**: `apps/web/.next`
   - **Node version**: `20`
4. No database or login env vars needed.
5. Click **Deploy**!
6. Optional environment variables (Site configuration → Environment variables):
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` — business WhatsApp digits (no `+` or spaces) for Print Studio handoff.
   - `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` — server-side only for optional AI Tutor.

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
