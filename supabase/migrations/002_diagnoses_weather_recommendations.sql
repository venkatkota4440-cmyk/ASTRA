-- =============================================================================
-- PantaMitra AI — Migration 002: Diagnoses, Weather Records & Crop Recommendations
-- Target: Supabase PostgreSQL (100% Free Tier compatible)
-- Tables: diagnoses, weather_records, crop_recommendations
-- Includes safe, idempotent backfill from legacy crop_diagnoses & crop_advisories
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 5. diagnoses (1:N with farmer_profiles; optional 1:N with fields & field_crops)
-- -----------------------------------------------------------------------------
create table if not exists public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  field_id uuid references public.fields(id) on delete set null,
  field_crop_id uuid references public.field_crops(id) on delete set null,
  crop_name text not null check (char_length(trim(crop_name)) > 0),
  image_path text,
  severity text not null default 'uncertain'
    check (severity in ('low', 'moderate', 'high', 'uncertain')),
  result_json jsonb not null,
  confidence double precision not null
    check (confidence >= 0 and confidence <= 1),
  language text not null default 'en'
    check (language in ('en', 'te')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_diagnoses_farmer_created
  on public.diagnoses (farmer_id, created_at desc);
create index if not exists idx_diagnoses_field_id
  on public.diagnoses (field_id)
  where field_id is not null;
create index if not exists idx_diagnoses_farmer_crop_severity
  on public.diagnoses (farmer_id, lower(crop_name), severity, created_at desc);
create index if not exists idx_diagnoses_result_json_gin
  on public.diagnoses using gin (result_json);

drop trigger if exists trg_diagnoses_updated_at on public.diagnoses;
create trigger trg_diagnoses_updated_at
  before update on public.diagnoses
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_diagnoses_immutable_owner on public.diagnoses;
create trigger trg_diagnoses_immutable_owner
  before update on public.diagnoses
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.diagnoses enable row level security;

drop policy if exists "Farmers can view own diagnoses" on public.diagnoses;
drop policy if exists "Farmers can create own diagnoses" on public.diagnoses;
drop policy if exists "Farmers can update own diagnoses" on public.diagnoses;
drop policy if exists "Farmers can delete own diagnoses" on public.diagnoses;

create policy "Farmers can view own diagnoses"
  on public.diagnoses for select
  to authenticated
  using (auth.uid() = farmer_id);

create policy "Farmers can create own diagnoses"
  on public.diagnoses for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and (
      field_id is null
      or exists (
        select 1 from public.fields fld
        where fld.id = field_id
          and fld.farmer_id = auth.uid()
      )
    )
    and (
      field_crop_id is null
      or exists (
        select 1 from public.field_crops fc
        where fc.id = field_crop_id
          and fc.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can update own diagnoses"
  on public.diagnoses for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (
      field_id is null
      or exists (
        select 1 from public.fields fld
        where fld.id = field_id
          and fld.farmer_id = auth.uid()
      )
    )
    and (
      field_crop_id is null
      or exists (
        select 1 from public.field_crops fc
        where fc.id = field_crop_id
          and fc.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can delete own diagnoses"
  on public.diagnoses for delete
  to authenticated
  using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 6. weather_records (Open-Meteo verified snapshots per farmer / optional farm)
-- -----------------------------------------------------------------------------
create table if not exists public.weather_records (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  source text not null default 'open-meteo'
    check (source in ('open-meteo')),
  latitude double precision not null
    check (latitude >= -90 and latitude <= 90),
  longitude double precision not null
    check (longitude >= -180 and longitude <= 180),
  timezone text not null default 'Asia/Kolkata',
  location_label text,
  observed_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  is_stale boolean not null default false,
  temperature_c numeric(5, 2)
    check (temperature_c is null or (temperature_c >= -60 and temperature_c <= 65)),
  apparent_temperature_c numeric(5, 2)
    check (apparent_temperature_c is null or (apparent_temperature_c >= -65 and apparent_temperature_c <= 75)),
  relative_humidity_pct numeric(5, 2)
    check (relative_humidity_pct is null or (relative_humidity_pct >= 0 and relative_humidity_pct <= 100)),
  rainfall_mm numeric(7, 2)
    check (rainfall_mm is null or rainfall_mm >= 0),
  precipitation_prob_pct numeric(5, 2)
    check (precipitation_prob_pct is null or (precipitation_prob_pct >= 0 and precipitation_prob_pct <= 100)),
  wind_speed_kmh numeric(6, 2)
    check (wind_speed_kmh is null or wind_speed_kmh >= 0),
  weather_code integer,
  current_json jsonb,
  forecast_json jsonb,
  advisory_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_weather_records_farmer_observed
  on public.weather_records (farmer_id, observed_at desc);
create index if not exists idx_weather_records_farm_observed
  on public.weather_records (farm_id, observed_at desc)
  where farm_id is not null;
create index if not exists idx_weather_records_coords_expires
  on public.weather_records (farmer_id, latitude, longitude, expires_at desc);

drop trigger if exists trg_weather_records_updated_at on public.weather_records;
create trigger trg_weather_records_updated_at
  before update on public.weather_records
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_weather_records_immutable_owner on public.weather_records;
create trigger trg_weather_records_immutable_owner
  before update on public.weather_records
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.weather_records enable row level security;

drop policy if exists "Farmers can view own weather records" on public.weather_records;
drop policy if exists "Farmers can create own weather records" on public.weather_records;
drop policy if exists "Farmers can update own weather records" on public.weather_records;
drop policy if exists "Farmers can delete own weather records" on public.weather_records;

create policy "Farmers can view own weather records"
  on public.weather_records for select
  to authenticated
  using (auth.uid() = farmer_id);

create policy "Farmers can create own weather records"
  on public.weather_records for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and (
      farm_id is null
      or exists (
        select 1 from public.farms f
        where f.id = farm_id
          and f.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can update own weather records"
  on public.weather_records for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (
      farm_id is null
      or exists (
        select 1 from public.farms f
        where f.id = farm_id
          and f.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can delete own weather records"
  on public.weather_records for delete
  to authenticated
  using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 7. crop_recommendations (1:N with farmer_profiles; optional farm/field links)
-- -----------------------------------------------------------------------------
create table if not exists public.crop_recommendations (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  field_id uuid references public.fields(id) on delete set null,
  district_label text not null check (char_length(trim(district_label)) > 0),
  soil_type text not null check (char_length(trim(soil_type)) > 0),
  season text not null check (season in ('kharif', 'rabi', 'zaid')),
  water_source text not null
    check (water_source in ('rainfed', 'canal_borewell', 'drip_limited')),
  soil_inputs jsonb,
  language text not null default 'en' check (language in ('en', 'te')),
  weather_snapshot jsonb,
  advisory_result jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_crop_recommendations_farmer_created
  on public.crop_recommendations (farmer_id, created_at desc);
create index if not exists idx_crop_recommendations_farmer_season
  on public.crop_recommendations (farmer_id, season, created_at desc);
create index if not exists idx_crop_recommendations_advisory_gin
  on public.crop_recommendations using gin (advisory_result);

drop trigger if exists trg_crop_recommendations_updated_at on public.crop_recommendations;
create trigger trg_crop_recommendations_updated_at
  before update on public.crop_recommendations
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_crop_recommendations_immutable_owner on public.crop_recommendations;
create trigger trg_crop_recommendations_immutable_owner
  before update on public.crop_recommendations
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.crop_recommendations enable row level security;

drop policy if exists "Farmers can view own crop recommendations" on public.crop_recommendations;
drop policy if exists "Farmers can create own crop recommendations" on public.crop_recommendations;
drop policy if exists "Farmers can update own crop recommendations" on public.crop_recommendations;
drop policy if exists "Farmers can delete own crop recommendations" on public.crop_recommendations;

create policy "Farmers can view own crop recommendations"
  on public.crop_recommendations for select
  to authenticated
  using (auth.uid() = farmer_id);

create policy "Farmers can create own crop recommendations"
  on public.crop_recommendations for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and (
      farm_id is null
      or exists (
        select 1 from public.farms f
        where f.id = farm_id
          and f.farmer_id = auth.uid()
      )
    )
    and (
      field_id is null
      or exists (
        select 1 from public.fields fld
        where fld.id = field_id
          and fld.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can update own crop recommendations"
  on public.crop_recommendations for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (
      farm_id is null
      or exists (
        select 1 from public.farms f
        where f.id = farm_id
          and f.farmer_id = auth.uid()
      )
    )
    and (
      field_id is null
      or exists (
        select 1 from public.fields fld
        where fld.id = field_id
          and fld.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can delete own crop recommendations"
  on public.crop_recommendations for delete
  to authenticated
  using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- Safe, idempotent backfill from legacy table names (crop_diagnoses -> diagnoses,
-- crop_advisories -> crop_recommendations) when those legacy tables exist.
-- Preserves original UUIDs, timestamps, JSON results, and farmer ownership.
-- -----------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.crop_diagnoses') is not null then
    insert into public.diagnoses (
      id,
      farmer_id,
      field_id,
      crop_name,
      image_path,
      severity,
      result_json,
      confidence,
      language,
      created_at,
      updated_at
    )
    select
      cd.id,
      cd.farmer_id,
      cd.field_id,
      cd.crop_name,
      cd.image_path,
      case
        when lower(coalesce(cd.result_json ->> 'severity', '')) in ('low', 'moderate', 'high', 'uncertain')
          then lower(cd.result_json ->> 'severity')
        else 'uncertain'
      end,
      cd.result_json,
      cd.confidence,
      cd.language,
      cd.created_at,
      cd.created_at
    from public.crop_diagnoses cd
    where exists (
      select 1 from public.farmer_profiles fp where fp.id = cd.farmer_id
    )
    on conflict (id) do nothing;
  end if;

  if to_regclass('public.crop_advisories') is not null then
    insert into public.crop_recommendations (
      id,
      farmer_id,
      district_label,
      soil_type,
      season,
      water_source,
      language,
      weather_snapshot,
      advisory_result,
      created_at,
      updated_at
    )
    select
      ca.id,
      ca.farmer_id,
      ca.district_label,
      ca.soil_type,
      ca.season,
      ca.water_source,
      ca.language,
      ca.weather_snapshot,
      ca.advisory_result,
      ca.created_at,
      ca.created_at
    from public.crop_advisories ca
    where exists (
      select 1 from public.farmer_profiles fp where fp.id = ca.farmer_id
    )
    on conflict (id) do nothing;
  end if;
end;
$$;
