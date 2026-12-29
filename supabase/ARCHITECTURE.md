# PantaMitra AI — Database Architecture (Module 09)

Target database: **Supabase PostgreSQL** (Free Tier compatible, zero paid extensions).

## Entity Relationship Diagram

```text
auth.users (Supabase Auth)
   │ 1:1 (PK = FK, auto-created via handle_new_farmer_user trigger)
   ▼
public.farmer_profiles
   ├── 1:N ──► public.farms
   │              ├── 1:N ──► public.fields
   │              │              ├── 1:N ──► public.field_crops (over time / seasons)
   │              │              │              └── 0..N ──► public.diagnoses (optional link)
   │              │              ├── 0..N ──► public.diagnoses (optional link)
   │              │              ├── 0..N ──► public.crop_recommendations (optional link)
   │              │              └── 0..N ──► public.conversations (optional context)
   │              ├── 0..N ──► public.weather_records (optional farm link)
   │              └── 0..N ──► public.crop_recommendations (optional farm link)
   ├── 1:N ──► public.diagnoses
   ├── 1:N ──► public.weather_records
   ├── 1:N ──► public.crop_recommendations
   └── 1:N ──► public.conversations
                  └── 1:N ──► public.conversation_messages
```

## Core Tables (9 Required Contracts)

| # | Table | Primary Key | Key Foreign Keys | Purpose |
|---|-------|-------------|------------------|---------|
| 1 | `public.farmer_profiles` | `id` (UUID = `auth.users.id`) | `auth.users(id)` `ON DELETE CASCADE` | One profile per authenticated farmer (language, village/district/state/PIN, onboarding state). |
| 2 | `public.farms` | `id` (UUID) | `farmer_id -> farmer_profiles(id)` `CASCADE` | Farms owned by a farmer, including coordinates (`latitude`, `longitude`), `location_source`, area, soil, irrigation. |
| 3 | `public.fields` | `id` (UUID) | `farm_id -> farms(id)` `CASCADE`, `farmer_id -> farmer_profiles(id)` `CASCADE` | Sub-plots inside a farm with optional `area`, `soil_type`, `soil_ph`, and `irrigation_type`. |
| 4 | `public.field_crops` | `id` (UUID) | `field_id -> fields(id)`, `farm_id -> farms(id)`, `farmer_id -> farmer_profiles(id)` `CASCADE` | Historical & active crops per field (`season`, `sowing_date`, `expected_harvest_date`, `status`, `growth_stage`). |
| 5 | `public.diagnoses` | `id` (UUID) | `farmer_id -> farmer_profiles(id)` `CASCADE`, optional `field_id` & `field_crop_id` `SET NULL` | Gemini leaf inspection records, private `image_path`, `severity`, `confidence`, and `result_json` (`JSONB`). |
| 6 | `public.weather_records` | `id` (UUID) | `farmer_id -> farmer_profiles(id)` `CASCADE`, optional `farm_id` `SET NULL` | Open-Meteo verified weather readings, expiry/staleness flags, `current_json`, `forecast_json`, and `advisory_json`. |
| 7 | `public.crop_recommendations` | `id` (UUID) | `farmer_id -> farmer_profiles(id)` `CASCADE`, optional `farm_id` & `field_id` `SET NULL` | Smart crop recommendation outputs (`season`, `water_source`, `soil_inputs` JSONB, `weather_snapshot` JSONB, `advisory_result` JSONB). |
| 8 | `public.conversations` | `id` (UUID) | `farmer_id -> farmer_profiles(id)` `CASCADE`, optional `field_id` `SET NULL` | Conversational assistant threads per farmer (language `'en'|'te'`, title, auto-touched `updated_at`). |
| 9 | `public.conversation_messages` | `id` (UUID) | `conversation_id -> conversations(id)` `CASCADE`, `farmer_id -> farmer_profiles(id)` `CASCADE` | Ordered user/assistant messages, optional private `image_path`, and `tools_used` (`JSONB`). |

## Security & Row Level Security (RLS) Matrix

- **Anonymous role (`anon`)**: `REVOKE ALL` across all 9 farmer tables and legacy tables. Zero unauthenticated access.
- **Authenticated role (`authenticated`)**: `ENABLE ROW LEVEL SECURITY` on all 9 tables.
  - Ownership is always checked against `auth.uid()` from the verified Supabase JWT — never from client-submitted `farmer_id` / `user_id`.
  - Child tables (`fields`, `field_crops`, `diagnoses`, `weather_records`, `crop_recommendations`, `conversations`, `conversation_messages`) verify parent record ownership using `EXISTS (SELECT 1 FROM parent ... WHERE parent.farmer_id = auth.uid())`.
- **Immutability & Cross-table Triggers (`005_integrity_and_hardening.sql`)**:
  - `prevent_owner_reassignment()` blocks changing `id` or `farmer_id` on `UPDATE`.
  - Cross-table triggers guarantee `fields`, `field_crops`, `diagnoses`, and `conversation_messages` always match their parent row's `farmer_id` even under privileged backend connections.
- **Service-role key boundary**: `SUPABASE_SERVICE_ROLE_KEY` is never exposed to frontend code or responses; standard API routes execute queries using a per-request user-scoped Supabase client carrying the farmer's `Authorization: Bearer <token>`.

## Private Image Storage

- **Bucket**: `farmer-crop-images` (`public = false`)
- **Limits**: `5 MB` max file size (`5242880` bytes), MIME allowlist: `image/jpeg`, `image/png`, `image/webp`.
- **Path format**:
  - Diagnosis leaf images: `{auth.uid()}/{uuid}.{jpg|png|webp}`
  - Assistant photo attachments: `{auth.uid()}/assistant/{timestamp}-{rand}.{jpg|png|webp}`
- **Policies on `storage.objects`**: `INSERT`, `SELECT`, `UPDATE`, and `DELETE` are restricted to `authenticated` users where `(storage.foldername(name))[1] = auth.uid()::text`.
- **Image delivery**: Backend generates short-lived signed URLs (`createSignedUrl(path, 3600)`). No public URLs are ever created.

## Migration Run Order

Execute these files in order inside your Supabase **SQL Editor** (or via Supabase CLI `supabase db push`):

1. `supabase/migrations/001_core_farmer_tables.sql`
2. `supabase/migrations/002_diagnoses_weather_recommendations.sql` (safely copies existing `crop_diagnoses` and `crop_advisories` records without deleting legacy tables)
3. `supabase/migrations/003_conversations_and_messages.sql`
4. `supabase/migrations/004_storage_farmer_crop_images.sql`
5. `supabase/migrations/005_integrity_and_hardening.sql`

Alternatively, run the combined idempotent script: `supabase/schema.sql`.

## Application Contract Alignment

- Shared contract constants live in `src/lib/dbContracts.ts` (`DB_TABLES`, `STORAGE_BUCKETS`).
- Backend (`server.ts`) and frontend (`FarmerDashboard.tsx`) target the exact 9 Module 09 tables and `farmer-crop-images` private bucket as primary.
- For safe zero-downtime migration from earlier versions, read/write paths keep a guarded fallback strictly on `PGRST205` (table missing) or bucket-not-found to legacy `crop_diagnoses`, `crop_advisories`, and `crop-images` until you run the Module 09 migrations.
