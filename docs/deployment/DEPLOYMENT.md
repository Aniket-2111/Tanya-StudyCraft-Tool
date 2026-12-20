# Deployment Guide

## 1. Website Deployment on Vercel (`apps/web`)
Vercel hosts the **Next.js website** and its optional `/api/ai` serverless function — **NOT** the Android APK.

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository into Vercel.
3. The root `vercel.json` is preconfigured with:
   - `installCommand`: `npm install`
   - `buildCommand`: `npm run build --workspace=@studycraft/web`
   - `outputDirectory`: `apps/web/.next`
4. **No database environment variables are required.**
5. *(Optional)* To enable the AI Tutor, add these server-side environment variables in **Vercel → Project Settings → Environment Variables**:
   - `AI_PROVIDER` = `openai` | `gemini` | `anthropic` | `openai-compatible`
   - `AI_API_KEY` = your secret key (do **not** prefix with `NEXT_PUBLIC_`)
   - `AI_MODEL` = optional model name
   - `AI_BASE_URL` = optional custom gateway URL
   - `AI_RATE_LIMIT_PER_MINUTE` = optional (default `15`)
6. Note on serverless rate limiting: the built-in limiter in `/api/ai` is best-effort per warm serverless instance. For strict distributed rate limiting at high public traffic, place a WAF/rate-limit rule at the edge (e.g., Vercel Firewall).

## 2. Android APK / AAB Build via Expo EAS (`apps/mobile`)
1. Install EAS CLI: `npm install -g eas-cli`
2. Sign in: `eas login`
3. From `apps/mobile`:
   - Preview APK (direct sideload install for sister & friends):
     ```bash
     eas build -p android --profile preview
     ```
   - Production Play Store AAB:
     ```bash
     eas build -p android --profile production
     ```
4. *(Optional)* Set `EXPO_PUBLIC_AI_ENDPOINT` to `https://<your-vercel-domain>/api/ai` if you want the Android app pre-filled with your optional AI gateway URL.
