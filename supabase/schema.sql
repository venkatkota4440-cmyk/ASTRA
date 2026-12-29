-- =============================================================================
-- PantaMitra AI — Complete Supabase PostgreSQL Schema (Module 09 Consolidated)
-- Safe to re-run (idempotent). Mirrors supabase/migrations/001..005.
--
-- Tables (9 core contracts):
--   1. farmer_profiles
--   2. farms
--   3. fields
--   4. field_crops
--   5. diagnoses
--   6. weather_records
--   7. crop_recommendations
--   8. conversations
--   9. conversation_messages
--
-- Private Storage Bucket:
--   farmer-crop-images (public = false, 5 MB max, jpeg/png/webp only)
-- =============================================================================

create extension if not exists pgcrypto;

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Shared ownership immutability guard
create or replace function public.prevent_owner_reassignment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Primary key id cannot be modified';
  end if;
  if tg_table_name <> 'farmer_profiles' then
    if to_jsonb(new) -> 'farmer_id' is distinct from to_jsonb(old) -> 'farmer_id' then
      raise exception 'Ownership column farmer_id cannot be reassigned';
    end if;
  end if;
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. farmer_profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.farmer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text,
  preferred_language text not null default 'te'
    check (preferred_language in ('te', 'en')),
  village text,
  district text,
  state text,
  pin_code text check (pin_code is null or pin_code ~ '^[0-9]{6}$'),
  farming_experience_years integer
    check (farming_experience_years is null or (farming_experience_years >= 0 and farming_experience_years <= 90)),
  onboarding_completed boolean not null default false,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.farmer_profiles add column if not exists full_name text not null default '';
alter table public.farmer_profiles add column if not exists email text not null default '';
alter table public.farmer_profiles add column if not exists phone text;
alter table public.farmer_profiles add column if not exists village text;
alter table public.farmer_profiles add column if not exists district text;
alter table public.farmer_profiles add column if not exists state text;
alter table public.farmer_profiles add column if not exists pin_code text;
alter table public.farmer_profiles add column if not exists farming_experience_years integer;
alter table public.farmer_profiles add column if not exists onboarding_completed boolean not null default false;
alter table public.farmer_profiles add column if not exists onboarding_completed_at timestamptz;
alter table public.farmer_profiles add column if not exists updated_at timestamptz not null default now();
alter table public.farmer_profiles alter column preferred_language set default 'te';

create unique index if not exists idx_farmer_profiles_email_lower
  on public.farmer_profiles (lower(email)) where email <> '';
create index if not exists idx_farmer_profiles_district_state
  on public.farmer_profiles (lower(state), lower(district)) where district is not null;

drop trigger if exists trg_farmer_profiles_updated_at on public.farmer_profiles;
create trigger trg_farmer_profiles_updated_at
  before update on public.farmer_profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_farmer_profiles_immutable_id on public.farmer_profiles;
create trigger trg_farmer_profiles_immutable_id
  before update on public.farmer_profiles
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.farmer_profiles enable row level security;

drop policy if exists "Farmers can view own profile" on public.farmer_profiles;
drop policy if exists "Farmers can insert own profile" on public.farmer_profiles;
drop policy if exists "Farmers can update own profile" on public.farmer_profiles;
drop policy if exists "Farmers can delete own profile" on public.farmer_profiles;

create policy "Farmers can view own profile"
  on public.farmer_profiles for select to authenticated using (auth.uid() = id);
create policy "Farmers can insert own profile"
  on public.farmer_profiles for insert to authenticated with check (auth.uid() = id);
create policy "Farmers can update own profile"
  on public.farmer_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Farmers can delete own profile"
  on public.farmer_profiles for delete to authenticated using (auth.uid() = id);

create or replace function public.handle_new_farmer_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.farmer_profiles (id, full_name, email, phone, preferred_language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', new.phone, '')), ''),
    case
      when (new.raw_user_meta_data ->> 'preferred_language') in ('te', 'en')
        then new.raw_user_meta_data ->> 'preferred_language'
      else 'te'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_farmer on auth.users;
create trigger on_auth_user_created_farmer
  after insert on auth.users
  for each row execute procedure public.handle_new_farmer_user();

-- -----------------------------------------------------------------------------
-- 2. farms (1:N with farmer_profiles)
-- -----------------------------------------------------------------------------
create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  village text,
  district text,
  state text,
  pin_code text check (pin_code is null or pin_code ~ '^[0-9]{6}$'),
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  location_source text not null default 'manual' check (location_source in ('gps', 'manual')),
  total_area numeric(10, 2) not null check (total_area > 0),
  area_unit text not null default 'acres' check (area_unit in ('acres', 'hectares')),
  soil_type text not null check (char_length(trim(soil_type)) > 0),
  irrigation_type text not null check (char_length(trim(irrigation_type)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farms_farmer_created on public.farms (farmer_id, created_at desc);
create index if not exists idx_farms_farmer_coords
  on public.farms (farmer_id) where latitude is not null and longitude is not null;

drop trigger if exists trg_farms_updated_at on public.farms;
create trigger trg_farms_updated_at
  before update on public.farms for each row execute procedure public.set_updated_at();
drop trigger if exists trg_farms_immutable_owner on public.farms;
create trigger trg_farms_immutable_owner
  before update on public.farms for each row execute procedure public.prevent_owner_reassignment();

alter table public.farms enable row level security;

drop policy if exists "Farmers can view own farms" on public.farms;
drop policy if exists "Farmers can create own farms" on public.farms;
drop policy if exists "Farmers can update own farms" on public.farms;
drop policy if exists "Farmers can delete own farms" on public.farms;

create policy "Farmers can view own farms"
  on public.farms for select to authenticated using (auth.uid() = farmer_id);
create policy "Farmers can create own farms"
  on public.farms for insert to authenticated with check (auth.uid() = farmer_id);
create policy "Farmers can update own farms"
  on public.farms for update to authenticated using (auth.uid() = farmer_id) with check (auth.uid() = farmer_id);
create policy "Farmers can delete own farms"
  on public.farms for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 3. fields (1:N with farms)
-- -----------------------------------------------------------------------------
create table if not exists public.fields (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  area numeric(10, 2) check (area is null or area > 0),
  area_unit text not null default 'acres' check (area_unit in ('acres', 'hectares')),
  soil_type text,
  soil_ph numeric(4, 2) check (soil_ph is null or (soil_ph >= 0 and soil_ph <= 14)),
  irrigation_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fields add column if not exists soil_ph numeric(4, 2)
  check (soil_ph is null or (soil_ph >= 0 and soil_ph <= 14));

create index if not exists idx_fields_farm_id on public.fields (farm_id);
create index if not exists idx_fields_farmer_created on public.fields (farmer_id, created_at desc);

drop trigger if exists trg_fields_updated_at on public.fields;
create trigger trg_fields_updated_at
  before update on public.fields for each row execute procedure public.set_updated_at();
drop trigger if exists trg_fields_immutable_owner on public.fields;
create trigger trg_fields_immutable_owner
  before update on public.fields for each row execute procedure public.prevent_owner_reassignment();

alter table public.fields enable row level security;

drop policy if exists "Farmers can view own fields" on public.fields;
drop policy if exists "Farmers can create own fields" on public.fields;
drop policy if exists "Farmers can update own fields" on public.fields;
drop policy if exists "Farmers can delete own fields" on public.fields;

create policy "Farmers can view own fields"
  on public.fields for select to authenticated using (auth.uid() = farmer_id);
create policy "Farmers can create own fields"
  on public.fields for insert to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (select 1 from public.farms f where f.id = farm_id and f.farmer_id = auth.uid())
  );
create policy "Farmers can update own fields"
  on public.fields for update to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and exists (select 1 from public.farms f where f.id = farm_id and f.farmer_id = auth.uid())
  );
create policy "Farmers can delete own fields"
  on public.fields for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 4. field_crops (1:N with fields over time)
-- -----------------------------------------------------------------------------
create table if not exists public.field_crops (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  crop_name text not null check (char_length(trim(crop_name)) > 0),
  variety text,
  season text check (season is null or season in ('kharif', 'rabi', 'zaid')),
  sowing_date date not null,
  expected_harvest_date date,
  status text not null default 'active' check (status in ('active', 'harvested', 'fallow', 'failed')),
  cultivation_area numeric(10, 2) not null check (cultivation_area > 0),
  area_unit text not null default 'acres' check (area_unit in ('acres', 'hectares')),
  growth_stage text not null check (char_length(trim(growth_stage)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expected_harvest_date is null or expected_harvest_date >= sowing_date)
);

alter table public.field_crops add column if not exists season text
  check (season is null or season in ('kharif', 'rabi', 'zaid'));
alter table public.field_crops add column if not exists expected_harvest_date date;
alter table public.field_crops add column if not exists status text not null default 'active'
  check (status in ('active', 'harvested', 'fallow', 'failed'));

create index if not exists idx_field_crops_farmer_created on public.field_crops (farmer_id, created_at desc);
create index if not exists idx_field_crops_field_sowing on public.field_crops (field_id, sowing_date desc);
create index if not exists idx_field_crops_active_status
  on public.field_crops (farmer_id, status) where status = 'active';

drop trigger if exists trg_field_crops_updated_at on public.field_crops;
create trigger trg_field_crops_updated_at
  before update on public.field_crops for each row execute procedure public.set_updated_at();
drop trigger if exists trg_field_crops_immutable_owner on public.field_crops;
create trigger trg_field_crops_immutable_owner
  before update on public.field_crops for each row execute procedure public.prevent_owner_reassignment();

alter table public.field_crops enable row level security;

drop policy if exists "Farmers can view own field crops" on public.field_crops;
drop policy if exists "Farmers can create own field crops" on public.field_crops;
drop policy if exists "Farmers can update own field crops" on public.field_crops;
drop policy if exists "Farmers can delete own field crops" on public.field_crops;

create policy "Farmers can view own field crops"
  on public.field_crops for select to authenticated using (auth.uid() = farmer_id);
create policy "Farmers can create own field crops"
  on public.field_crops for insert to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (select 1 from public.fields fld where fld.id = field_id and fld.farm_id = farm_id and fld.farmer_id = auth.uid())
  );
create policy "Farmers can update own field crops"
  on public.field_crops for update to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and exists (select 1 from public.fields fld where fld.id = field_id and fld.farm_id = farm_id and fld.farmer_id = auth.uid())
  );
create policy "Farmers can delete own field crops"
  on public.field_crops for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 5. diagnoses
-- -----------------------------------------------------------------------------
create table if not exists public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  field_id uuid references public.fields(id) on delete set null,
  field_crop_id uuid references public.field_crops(id) on delete set null,
  crop_name text not null check (char_length(trim(crop_name)) > 0),
  image_path text,
  severity text not null default 'uncertain' check (severity in ('low', 'moderate', 'high', 'uncertain')),
  result_json jsonb not null,
  confidence double precision not null check (confidence >= 0 and confidence <= 1),
  language text not null default 'en' check (language in ('en', 'te')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_diagnoses_farmer_created on public.diagnoses (farmer_id, created_at desc);
create index if not exists idx_diagnoses_field_id on public.diagnoses (field_id) where field_id is not null;
create index if not exists idx_diagnoses_farmer_crop_severity
  on public.diagnoses (farmer_id, lower(crop_name), severity, created_at desc);
create index if not exists idx_diagnoses_result_json_gin on public.diagnoses using gin (result_json);

drop trigger if exists trg_diagnoses_updated_at on public.diagnoses;
create trigger trg_diagnoses_updated_at
  before update on public.diagnoses for each row execute procedure public.set_updated_at();
drop trigger if exists trg_diagnoses_immutable_owner on public.diagnoses;
create trigger trg_diagnoses_immutable_owner
  before update on public.diagnoses for each row execute procedure public.prevent_owner_reassignment();

alter table public.diagnoses enable row level security;

drop policy if exists "Farmers can view own diagnoses" on public.diagnoses;
drop policy if exists "Farmers can create own diagnoses" on public.diagnoses;
drop policy if exists "Farmers can update own diagnoses" on public.diagnoses;
drop policy if exists "Farmers can delete own diagnoses" on public.diagnoses;

create policy "Farmers can view own diagnoses"
  on public.diagnoses for select to authenticated using (auth.uid() = farmer_id);
create policy "Farmers can create own diagnoses"
  on public.diagnoses for insert to authenticated
  with check (
    auth.uid() = farmer_id
    and (field_id is null or exists (select 1 from public.fields fld where fld.id = field_id and fld.farmer_id = auth.uid()))
    and (field_crop_id is null or exists (select 1 from public.field_crops fc where fc.id = field_crop_id and fc.farmer_id = auth.uid()))
  );
create policy "Farmers can update own diagnoses"
  on public.diagnoses for update to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (field_id is null or exists (select 1 from public.fields fld where fld.id = field_id and fld.farmer_id = auth.uid()))
    and (field_crop_id is null or exists (select 1 from public.field_crops fc where fc.id = field_crop_id and fc.farmer_id = auth.uid()))
  );
create policy "Farmers can delete own diagnoses"
  on public.diagnoses for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 6. weather_records
-- -----------------------------------------------------------------------------
create table if not exists public.weather_records (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  source text not null default 'open-meteo' check (source in ('open-meteo')),
  latitude double precision not null check (latitude >= -90 and latitude <= 90),
  longitude double precision not null check (longitude >= -180 and longitude <= 180),
  timezone text not null default 'Asia/Kolkata',
  location_label text,
  observed_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  is_stale boolean not null default false,
  temperature_c numeric(5, 2) check (temperature_c is null or (temperature_c >= -60 and temperature_c <= 65)),
  apparent_temperature_c numeric(5, 2) check (apparent_temperature_c is null or (apparent_temperature_c >= -65 and apparent_temperature_c <= 75)),
  relative_humidity_pct numeric(5, 2) check (relative_humidity_pct is null or (relative_humidity_pct >= 0 and relative_humidity_pct <= 100)),
  rainfall_mm numeric(7, 2) check (rainfall_mm is null or rainfall_mm >= 0),
  precipitation_prob_pct numeric(5, 2) check (precipitation_prob_pct is null or (precipitation_prob_pct >= 0 and precipitation_prob_pct <= 100)),
  wind_speed_kmh numeric(6, 2) check (wind_speed_kmh is null or wind_speed_kmh >= 0),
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
  on public.weather_records (farm_id, observed_at desc) where farm_id is not null;
create index if not exists idx_weather_records_coords_expires
  on public.weather_records (farmer_id, latitude, longitude, expires_at desc);

drop trigger if exists trg_weather_records_updated_at on public.weather_records;
create trigger trg_weather_records_updated_at
  before update on public.weather_records for each row execute procedure public.set_updated_at();
drop trigger if exists trg_weather_records_immutable_owner on public.weather_records;
create trigger trg_weather_records_immutable_owner
  before update on public.weather_records for each row execute procedure public.prevent_owner_reassignment();

alter table public.weather_records enable row level security;

drop policy if exists "Farmers can view own weather records" on public.weather_records;
drop policy if exists "Farmers can create own weather records" on public.weather_records;
drop policy if exists "Farmers can update own weather records" on public.weather_records;
drop policy if exists "Farmers can delete own weather records" on public.weather_records;

create policy "Farmers can view own weather records"
  on public.weather_records for select to authenticated using (auth.uid() = farmer_id);
create policy "Farmers can create own weather records"
  on public.weather_records for insert to authenticated
  with check (
    auth.uid() = farmer_id
    and (farm_id is null or exists (select 1 from public.farms f where f.id = farm_id and f.farmer_id = auth.uid()))
  );
create policy "Farmers can update own weather records"
  on public.weather_records for update to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (farm_id is null or exists (select 1 from public.farms f where f.id = farm_id and f.farmer_id = auth.uid()))
  );
create policy "Farmers can delete own weather records"
  on public.weather_records for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 7. crop_recommendations
-- -----------------------------------------------------------------------------
create table if not exists public.crop_recommendations (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  field_id uuid references public.fields(id) on delete set null,
  district_label text not null check (char_length(trim(district_label)) > 0),
  soil_type text not null check (char_length(trim(soil_type)) > 0),
  season text not null check (season in ('kharif', 'rabi', 'zaid')),
  water_source text not null check (water_source in ('rainfed', 'canal_borewell', 'drip_limited')),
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
  before update on public.crop_recommendations for each row execute procedure public.set_updated_at();
drop trigger if exists trg_crop_recommendations_immutable_owner on public.crop_recommendations;
create trigger trg_crop_recommendations_immutable_owner
  before update on public.crop_recommendations for each row execute procedure public.prevent_owner_reassignment();

alter table public.crop_recommendations enable row level security;

drop policy if exists "Farmers can view own crop recommendations" on public.crop_recommendations;
drop policy if exists "Farmers can create own crop recommendations" on public.crop_recommendations;
drop policy if exists "Farmers can update own crop recommendations" on public.crop_recommendations;
drop policy if exists "Farmers can delete own crop recommendations" on public.crop_recommendations;

create policy "Farmers can view own crop recommendations"
  on public.crop_recommendations for select to authenticated using (auth.uid() = farmer_id);
create policy "Farmers can create own crop recommendations"
  on public.crop_recommendations for insert to authenticated
  with check (
    auth.uid() = farmer_id
    and (farm_id is null or exists (select 1 from public.farms f where f.id = farm_id and f.farmer_id = auth.uid()))
    and (field_id is null or exists (select 1 from public.fields fld where fld.id = field_id and fld.farmer_id = auth.uid()))
  );
create policy "Farmers can update own crop recommendations"
  on public.crop_recommendations for update to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (farm_id is null or exists (select 1 from public.farms f where f.id = farm_id and f.farmer_id = auth.uid()))
    and (field_id is null or exists (select 1 from public.fields fld where fld.id = field_id and fld.farmer_id = auth.uid()))
  );
create policy "Farmers can delete own crop recommendations"
  on public.crop_recommendations for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 8. conversations
-- -----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  field_id uuid references public.fields(id) on delete set null,
  title text not null default 'New conversation' check (char_length(trim(title)) > 0),
  language text not null default 'en' check (language in ('en', 'te')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.conversations add column if not exists field_id uuid
  references public.fields(id) on delete set null;

create index if not exists idx_conversations_farmer_updated
  on public.conversations (farmer_id, updated_at desc);

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations for each row execute procedure public.set_updated_at();
drop trigger if exists trg_conversations_immutable_owner on public.conversations;
create trigger trg_conversations_immutable_owner
  before update on public.conversations for each row execute procedure public.prevent_owner_reassignment();

alter table public.conversations enable row level security;

drop policy if exists "Farmers can view own conversations" on public.conversations;
drop policy if exists "Farmers can create own conversations" on public.conversations;
drop policy if exists "Farmers can update own conversations" on public.conversations;
drop policy if exists "Farmers can delete own conversations" on public.conversations;

create policy "Farmers can view own conversations"
  on public.conversations for select to authenticated using (auth.uid() = farmer_id);
create policy "Farmers can create own conversations"
  on public.conversations for insert to authenticated
  with check (
    auth.uid() = farmer_id
    and (field_id is null or exists (select 1 from public.fields fld where fld.id = field_id and fld.farmer_id = auth.uid()))
  );
create policy "Farmers can update own conversations"
  on public.conversations for update to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and (field_id is null or exists (select 1 from public.fields fld where fld.id = field_id and fld.farmer_id = auth.uid()))
  );
create policy "Farmers can delete own conversations"
  on public.conversations for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 9. conversation_messages
-- -----------------------------------------------------------------------------
create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) > 0),
  image_path text,
  tools_used jsonb,
  language text not null default 'en' check (language in ('en', 'te')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.conversation_messages add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_conversation_messages_conv_created
  on public.conversation_messages (conversation_id, created_at asc);
create index if not exists idx_conversation_messages_farmer_created
  on public.conversation_messages (farmer_id, created_at desc);

drop trigger if exists trg_conversation_messages_updated_at on public.conversation_messages;
create trigger trg_conversation_messages_updated_at
  before update on public.conversation_messages for each row execute procedure public.set_updated_at();
drop trigger if exists trg_conversation_messages_immutable_owner on public.conversation_messages;
create trigger trg_conversation_messages_immutable_owner
  before update on public.conversation_messages for each row execute procedure public.prevent_owner_reassignment();

create or replace function public.touch_conversation_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.conversations set updated_at = now()
  where id = new.conversation_id and farmer_id = new.farmer_id;
  return new;
end;
$$;

drop trigger if exists trg_touch_conversation_on_message on public.conversation_messages;
create trigger trg_touch_conversation_on_message
  after insert on public.conversation_messages for each row execute procedure public.touch_conversation_updated_at();

alter table public.conversation_messages enable row level security;

drop policy if exists "Farmers can view own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can create own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can update own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can delete own conversation messages" on public.conversation_messages;

create policy "Farmers can view own conversation messages"
  on public.conversation_messages for select to authenticated
  using (
    auth.uid() = farmer_id
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.farmer_id = auth.uid())
  );
create policy "Farmers can create own conversation messages"
  on public.conversation_messages for insert to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.farmer_id = auth.uid())
  );
create policy "Farmers can update own conversation messages"
  on public.conversation_messages for update to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.farmer_id = auth.uid())
  );
create policy "Farmers can delete own conversation messages"
  on public.conversation_messages for delete to authenticated using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- Safe backfill from legacy tables if present
-- -----------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.crop_diagnoses') is not null then
    insert into public.diagnoses (
      id, farmer_id, field_id, crop_name, image_path, severity, result_json, confidence, language, created_at, updated_at
    )
    select
      cd.id, cd.farmer_id, cd.field_id, cd.crop_name, cd.image_path,
      case when lower(coalesce(cd.result_json ->> 'severity', '')) in ('low', 'moderate', 'high', 'uncertain')
        then lower(cd.result_json ->> 'severity') else 'uncertain' end,
      cd.result_json, cd.confidence, cd.language, cd.created_at, cd.created_at
    from public.crop_diagnoses cd
    where exists (select 1 from public.farmer_profiles fp where fp.id = cd.farmer_id)
    on conflict (id) do nothing;
  end if;

  if to_regclass('public.crop_advisories') is not null then
    insert into public.crop_recommendations (
      id, farmer_id, district_label, soil_type, season, water_source, language, weather_snapshot, advisory_result, created_at, updated_at
    )
    select
      ca.id, ca.farmer_id, ca.district_label, ca.soil_type, ca.season, ca.water_source, ca.language, ca.weather_snapshot, ca.advisory_result, ca.created_at, ca.created_at
    from public.crop_advisories ca
    where exists (select 1 from public.farmer_profiles fp where fp.id = ca.farmer_id)
    on conflict (id) do nothing;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Private Storage Bucket: farmer-crop-images
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('farmer-crop-images', 'farmer-crop-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Farmers can upload own farmer crop images" on storage.objects;
drop policy if exists "Farmers can view own farmer crop images" on storage.objects;
drop policy if exists "Farmers can update own farmer crop images" on storage.objects;
drop policy if exists "Farmers can delete own farmer crop images" on storage.objects;

create policy "Farmers can upload own farmer crop images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'farmer-crop-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Farmers can view own farmer crop images"
  on storage.objects for select to authenticated
  using (bucket_id = 'farmer-crop-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Farmers can update own farmer crop images"
  on storage.objects for update to authenticated
  using (bucket_id = 'farmer-crop-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'farmer-crop-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Farmers can delete own farmer crop images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'farmer-crop-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- -----------------------------------------------------------------------------
-- Cross-table parent-ownership validation triggers
-- -----------------------------------------------------------------------------
create or replace function public.assert_field_matches_farm_owner()
returns trigger language plpgsql set search_path = public as $$
declare v_farm_owner uuid;
begin
  select farmer_id into v_farm_owner from public.farms where id = new.farm_id;
  if v_farm_owner is null or v_farm_owner <> new.farmer_id then
    raise exception 'Field farmer_id does not match parent farm owner';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_fields_assert_owner on public.fields;
create trigger trg_fields_assert_owner before insert or update on public.fields
  for each row execute procedure public.assert_field_matches_farm_owner();

create or replace function public.assert_field_crop_matches_parents()
returns trigger language plpgsql set search_path = public as $$
declare v_field_farm uuid; v_field_owner uuid;
begin
  select farm_id, farmer_id into v_field_farm, v_field_owner from public.fields where id = new.field_id;
  if v_field_owner is null or v_field_owner <> new.farmer_id or v_field_farm <> new.farm_id then
    raise exception 'field_crops ownership mismatch with parent field/farm';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_field_crops_assert_owner on public.field_crops;
create trigger trg_field_crops_assert_owner before insert or update on public.field_crops
  for each row execute procedure public.assert_field_crop_matches_parents();

create or replace function public.assert_message_matches_conversation_owner()
returns trigger language plpgsql set search_path = public as $$
declare v_conv_owner uuid;
begin
  select farmer_id into v_conv_owner from public.conversations where id = new.conversation_id;
  if v_conv_owner is null or v_conv_owner <> new.farmer_id then
    raise exception 'conversation_messages farmer_id does not match parent conversation owner';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_conversation_messages_assert_owner on public.conversation_messages;
create trigger trg_conversation_messages_assert_owner before insert or update on public.conversation_messages
  for each row execute procedure public.assert_message_matches_conversation_owner();

create or replace function public.assert_diagnosis_matches_optional_links()
returns trigger language plpgsql set search_path = public as $$
declare v_owner uuid;
begin
  if new.field_id is not null then
    select farmer_id into v_owner from public.fields where id = new.field_id;
    if v_owner is null or v_owner <> new.farmer_id then
      raise exception 'diagnoses field_id does not belong to farmer_id';
    end if;
  end if;
  if new.field_crop_id is not null then
    select farmer_id into v_owner from public.field_crops where id = new.field_crop_id;
    if v_owner is null or v_owner <> new.farmer_id then
      raise exception 'diagnoses field_crop_id does not belong to farmer_id';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_diagnoses_assert_owner on public.diagnoses;
create trigger trg_diagnoses_assert_owner before insert or update on public.diagnoses
  for each row execute procedure public.assert_diagnosis_matches_optional_links();

-- -----------------------------------------------------------------------------
-- Strict least-privilege grants (zero anon access)
-- -----------------------------------------------------------------------------
revoke all on table
  public.farmer_profiles, public.farms, public.fields, public.field_crops,
  public.diagnoses, public.weather_records, public.crop_recommendations,
  public.conversations, public.conversation_messages
from anon;

grant select, insert, update, delete on table
  public.farmer_profiles, public.farms, public.fields, public.field_crops,
  public.diagnoses, public.weather_records, public.crop_recommendations,
  public.conversations, public.conversation_messages
to authenticated;

revoke execute on function public.set_updated_at() from anon, public;
revoke execute on function public.prevent_owner_reassignment() from anon, public;
revoke execute on function public.touch_conversation_updated_at() from anon, public;
revoke execute on function public.handle_new_farmer_user() from anon, public;
revoke execute on function public.assert_field_matches_farm_owner() from anon, public;
revoke execute on function public.assert_field_crop_matches_parents() from anon, public;
revoke execute on function public.assert_message_matches_conversation_owner() from anon, public;
revoke execute on function public.assert_diagnosis_matches_optional_links() from anon, public;
