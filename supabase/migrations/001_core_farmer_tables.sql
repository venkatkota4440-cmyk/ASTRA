-- =============================================================================
-- PantaMitra AI — Migration 001: Core Farmer, Farm, Field & Field Crop Tables
-- Target: Supabase PostgreSQL (100% Free Tier compatible)
-- Tables: farmer_profiles, farms, fields, field_crops
-- Safe to re-run (idempotent)
-- =============================================================================

-- Enable pgcrypto if not already available (used for gen_random_uuid())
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

-- Shared ownership immutability guard (prevents reassigning id / farmer_id on UPDATE)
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
-- 1. farmer_profiles (1:1 with auth.users; no Aadhaar or unnecessary PII)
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
  pin_code text
    check (pin_code is null or pin_code ~ '^[0-9]{6}$'),
  farming_experience_years integer
    check (farming_experience_years is null or (farming_experience_years >= 0 and farming_experience_years <= 90)),
  onboarding_completed boolean not null default false,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe additive upgrades for existing projects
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
  on public.farmer_profiles (lower(email))
  where email <> '';

create index if not exists idx_farmer_profiles_district_state
  on public.farmer_profiles (lower(state), lower(district))
  where district is not null;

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
  on public.farmer_profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "Farmers can insert own profile"
  on public.farmer_profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Farmers can update own profile"
  on public.farmer_profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Farmers can delete own profile"
  on public.farmer_profiles for delete
  to authenticated
  using (auth.uid() = id);

-- Idempotent auth trigger: ensures exactly one farmer_profiles row per auth.users row
create or replace function public.handle_new_farmer_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.farmer_profiles (
    id,
    full_name,
    email,
    phone,
    preferred_language
  )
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
  pin_code text
    check (pin_code is null or pin_code ~ '^[0-9]{6}$'),
  latitude double precision
    check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision
    check (longitude is null or (longitude >= -180 and longitude <= 180)),
  location_source text not null default 'manual'
    check (location_source in ('gps', 'manual')),
  total_area numeric(10, 2) not null
    check (total_area > 0),
  area_unit text not null default 'acres'
    check (area_unit in ('acres', 'hectares')),
  soil_type text not null check (char_length(trim(soil_type)) > 0),
  irrigation_type text not null check (char_length(trim(irrigation_type)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farms_farmer_created
  on public.farms (farmer_id, created_at desc);

create index if not exists idx_farms_farmer_coords
  on public.farms (farmer_id)
  where latitude is not null and longitude is not null;

drop trigger if exists trg_farms_updated_at on public.farms;
create trigger trg_farms_updated_at
  before update on public.farms
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_farms_immutable_owner on public.farms;
create trigger trg_farms_immutable_owner
  before update on public.farms
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.farms enable row level security;

drop policy if exists "Farmers can view own farms" on public.farms;
drop policy if exists "Farmers can create own farms" on public.farms;
drop policy if exists "Farmers can update own farms" on public.farms;
drop policy if exists "Farmers can delete own farms" on public.farms;

create policy "Farmers can view own farms"
  on public.farms for select
  to authenticated
  using (auth.uid() = farmer_id);

create policy "Farmers can create own farms"
  on public.farms for insert
  to authenticated
  with check (auth.uid() = farmer_id);

create policy "Farmers can update own farms"
  on public.farms for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (auth.uid() = farmer_id);

create policy "Farmers can delete own farms"
  on public.farms for delete
  to authenticated
  using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 3. fields (1:N with farms; ownership verified through farm relationship)
-- -----------------------------------------------------------------------------
create table if not exists public.fields (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  area numeric(10, 2) check (area is null or area > 0),
  area_unit text not null default 'acres'
    check (area_unit in ('acres', 'hectares')),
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
  before update on public.fields
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_fields_immutable_owner on public.fields;
create trigger trg_fields_immutable_owner
  before update on public.fields
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.fields enable row level security;

drop policy if exists "Farmers can view own fields" on public.fields;
drop policy if exists "Farmers can create own fields" on public.fields;
drop policy if exists "Farmers can update own fields" on public.fields;
drop policy if exists "Farmers can delete own fields" on public.fields;

create policy "Farmers can view own fields"
  on public.fields for select
  to authenticated
  using (auth.uid() = farmer_id);

create policy "Farmers can create own fields"
  on public.fields for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.farms f
      where f.id = farm_id
        and f.farmer_id = auth.uid()
    )
  );

create policy "Farmers can update own fields"
  on public.fields for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.farms f
      where f.id = farm_id
        and f.farmer_id = auth.uid()
    )
  );

create policy "Farmers can delete own fields"
  on public.fields for delete
  to authenticated
  using (auth.uid() = farmer_id);

-- -----------------------------------------------------------------------------
-- 4. field_crops (1:N with fields over time; tracks season & crop lifecycle)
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
  status text not null default 'active'
    check (status in ('active', 'harvested', 'fallow', 'failed')),
  cultivation_area numeric(10, 2) not null check (cultivation_area > 0),
  area_unit text not null default 'acres'
    check (area_unit in ('acres', 'hectares')),
  growth_stage text not null check (char_length(trim(growth_stage)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expected_harvest_date is null or expected_harvest_date >= sowing_date)
);

-- Safe additive upgrades for existing projects
alter table public.field_crops add column if not exists season text
  check (season is null or season in ('kharif', 'rabi', 'zaid'));
alter table public.field_crops add column if not exists expected_harvest_date date;
alter table public.field_crops add column if not exists status text not null default 'active'
  check (status in ('active', 'harvested', 'fallow', 'failed'));

create index if not exists idx_field_crops_farmer_created
  on public.field_crops (farmer_id, created_at desc);
create index if not exists idx_field_crops_field_sowing
  on public.field_crops (field_id, sowing_date desc);
create index if not exists idx_field_crops_active_status
  on public.field_crops (farmer_id, status)
  where status = 'active';

drop trigger if exists trg_field_crops_updated_at on public.field_crops;
create trigger trg_field_crops_updated_at
  before update on public.field_crops
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_field_crops_immutable_owner on public.field_crops;
create trigger trg_field_crops_immutable_owner
  before update on public.field_crops
  for each row execute procedure public.prevent_owner_reassignment();

alter table public.field_crops enable row level security;

drop policy if exists "Farmers can view own field crops" on public.field_crops;
drop policy if exists "Farmers can create own field crops" on public.field_crops;
drop policy if exists "Farmers can update own field crops" on public.field_crops;
drop policy if exists "Farmers can delete own field crops" on public.field_crops;

create policy "Farmers can view own field crops"
  on public.field_crops for select
  to authenticated
  using (auth.uid() = farmer_id);

create policy "Farmers can create own field crops"
  on public.field_crops for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.fields fld
      where fld.id = field_id
        and fld.farm_id = farm_id
        and fld.farmer_id = auth.uid()
    )
  );

create policy "Farmers can update own field crops"
  on public.field_crops for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.fields fld
      where fld.id = field_id
        and fld.farm_id = farm_id
        and fld.farmer_id = auth.uid()
    )
  );

create policy "Farmers can delete own field crops"
  on public.field_crops for delete
  to authenticated
  using (auth.uid() = farmer_id);
