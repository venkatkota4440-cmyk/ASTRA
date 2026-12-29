# PantaMitra AI — Production Deployment Guide (Free-Tier Stack)

## Runtime Architecture Note

This project runs as a **full-stack TypeScript application**:
- **Frontend**: React 19 + Vite + Tailwind CSS v4 (`src/`)
- **Backend**: Express + TypeScript (`server.ts`, port `3000`) — replaces the template's mention of FastAPI so the app runs natively as a single deployable Node.js service
- **AI**: Google Gemini free-tier model (`gemini-helium`) via `@google/genai` Interactions API (server-side only)
- **Weather**: Open-Meteo public forecast API (free, no API key required)
- **Live Market Prices**: India Open Government Data (`data.gov.in` AGMARKNET daily mandi prices, `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070`, free API key, server-side proxy)
- **Voice (Module 08)**: Built-in browser Web Speech API (`SpeechRecognition` / `SpeechSynthesis`, `te-IN` & `en-IN`, free)
- **Database, Auth & Private Storage**: Supabase PostgreSQL + Supabase Auth + Supabase Storage (free tier)

Zero paid APIs, paid voice services, or paid AI models are used.

---

## 1. Environment Variables

Configure these values in your host's Secrets / Environment panel (see `.env.example` — never commit real keys):

| Variable | Required | Scope | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | Yes | Server only | Free-tier Gemini API key for diagnosis, recommendations, weather explanations, and assistant |
| `DATA_GOV_IN_API_KEY` | Optional | Server only | Free `data.gov.in` API key for live AGMARKNET mandi prices (`/api/v1/market/prices` and `/market`) |
| `SUPABASE_URL` | Yes | Server (public value) | Your Supabase project URL (`https://<project>.supabase.co`) |
| `SUPABASE_ANON_KEY` | Yes | Server (public anon key) | Public Supabase anon key served via `/api/auth/config` |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server only (never expose) | Reserved strictly for privileged admin scripts; standard routes use user-scoped JWT clients |
| `APP_URL` | Yes | Server | Public URL of the deployed app |
| `SUPABASE_GOOGLE_AUTH_ENABLED` | Optional | Server | Set `"true"` only if Google OAuth is enabled in Supabase Auth |
| `SUPABASE_PHONE_AUTH_ENABLED` | Optional | Server | Set `"true"` only if Phone OTP is enabled in Supabase Auth |
| `NODE_ENV` | Production | Server | Set `"production"` so Express serves the built `dist/` bundle |
| `PORT` | Optional | Server | Defaults to `3000` |

---

## 2. Supabase Production Setup

1. Open your Supabase project → **SQL Editor**.
2. Run the ordered Module 09 migrations in sequence:
   - `supabase/migrations/001_core_farmer_tables.sql`
   - `supabase/migrations/002_diagnoses_weather_recommendations.sql`
   - `supabase/migrations/003_conversations_and_messages.sql`
   - `supabase/migrations/004_storage_farmer_crop_images.sql`
   - `supabase/migrations/005_integrity_and_hardening.sql`
   *(Or execute the combined idempotent `supabase/schema.sql`.)*
3. Confirm in **Storage** that bucket `farmer-crop-images` exists with **Public = OFF**, 5 MB limit, and MIME types `image/jpeg`, `image/png`, `image/webp`.
4. Confirm in **Authentication → URL Configuration**:
   - **Site URL** matches your production `APP_URL`.
   - **Redirect URLs** include your production URL and preview URL.
5. Run `supabase/test_queries.sql` inside the SQL Editor to confirm:
   - All 9 tables exist with RLS enabled.
   - `anon` role has zero privileges on farmer tables.
   - Cross-farmer queries return zero rows.

---

## 3. Build & Run

```bash
# Type-check & lint
npm run lint

# Build production frontend bundle (outputs to dist/)
npm run build

# Start production server serving dist/ + /api/* on port 3000
NODE_ENV=production npx tsx server.ts
```

*(In AI Studio hosting, the platform builds and serves the app automatically using `package.json` scripts.)*

### Vercel

Keep `api/index.ts` and `vercel.json` in the deployment so Vercel builds the Express API as a serverless function alongside the Vite `dist/` output and rewrites `/api/*` requests to it. The function exports the Express app without starting a separate listener; without the function and rewrite, the frontend can load while API endpoints return 404. Add the required server environment variables in the Vercel project settings and redeploy after running the Supabase schema.

---

## 4. Health & Readiness Checks

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/health` | Public | Deployment health probe (`status`, `uptimeSeconds`, `checks.gemini`, `checks.supabase`, `checks.openMeteo`, `checks.marketPrices`, `freeTierOnly`) |
| `GET /api/status` | Public | Integration configuration summary (booleans only, zero secrets) |
| `GET /api/v1/market/prices` | Public (rate-limited) | Server-side proxy for live `data.gov.in` AGMARKNET mandi prices (`₹/quintal`) |
| `GET /api/v1/db/schema-status` | Bearer JWT | Checks presence of all 9 Module 09 tables scoped to the signed-in farmer |

---

## 5. Pre-Launch Verification Checklist

- [ ] Run Module 09 SQL migrations (`001`–`005`) in Supabase SQL Editor.
- [ ] Verify `GET /api/v1/db/schema-status` returns `allReady: true` when signed in.
- [ ] Verify with two real farmer accounts that farms, fields, diagnoses, weather records, crop recommendations, and conversations remain strictly isolated.
- [ ] Test leaf photo uploads (clear, blurry, non-image file rejection) inside `farmer-crop-images` private bucket.
- [ ] Test Telugu voice recognition & speech synthesis in Chrome or Edge on desktop and Android.
- [ ] Verify session expiration, password reset, and mobile layout at `375px` width.
