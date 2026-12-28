-- PantaMitra AI — Supabase PostgreSQL Schema & Row Level Security
-- Modules 01 & 02: Farmer Authentication, Profiles, Farms, Fields & Field Crops
-- Run this SQL script in your Supabase SQL Editor. Safe to re-run (idempotent).

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Farmer profiles table (exclusively for farmers; no Aadhaar collected)
create table if not exists public.farmer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text,
  preferred_language text not null default 'te' check (preferred_language in ('te', 'en')),
  village text,
  district text,
  state text,
  pin_code text check (pin_code is null or pin_code ~ '^[0-9]{6}$'),
  farming_experience_years integer check (
    farming_experience_years is null
    or (farming_experience_years >= 0 and farming_experience_years <= 90)
  ),
  onboarding_completed boolean not null default false,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe column upgrades for existing projects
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

drop trigger if exists trg_farmer_profiles_updated_at on public.farmer_profiles;
create trigger trg_farmer_profiles_updated_at
  before update on public.farmer_profiles
  for each row execute procedure public.set_updated_at();

alter table public.farmer_profiles enable row level security;

drop policy if exists "Farmers can view own profile" on public.farmer_profiles;
drop policy if exists "Farmers can insert own profile" on public.farmer_profiles;
drop policy if exists "Farmers can update own profile" on public.farmer_profiles;

create policy "Farmers can view own profile"
  on public.farmer_profiles for select
  using (auth.uid() = id);

create policy "Farmers can insert own profile"
  on public.farmer_profiles for insert
  with check (auth.uid() = id);

create policy "Farmers can update own profile"
  on public.farmer_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Idempotent auth trigger: creates exactly one farmer profile per auth.users row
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

-- 2. Farms (a farmer can own multiple farms)
create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  name text not null,
  village text,
  district text,
  state text,
  pin_code text check (pin_code is null or pin_code ~ '^[0-9]{6}$'),
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  location_source text not null default 'manual' check (location_source in ('gps', 'manual')),
  total_area numeric(10, 2) not null check (total_area > 0),
  area_unit text not null default 'acres' check (area_unit in ('acres', 'hectares')),
  soil_type text not null,
  irrigation_type text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farms_farmer_id on public.farms(farmer_id, created_at desc);

drop trigger if exists trg_farms_updated_at on public.farms;
create trigger trg_farms_updated_at
  before update on public.farms
  for each row execute procedure public.set_updated_at();

alter table public.farms enable row level security;

drop policy if exists "Farmers can view own farms" on public.farms;
drop policy if exists "Farmers can create own farms" on public.farms;
drop policy if exists "Farmers can update own farms" on public.farms;
drop policy if exists "Farmers can delete own farms" on public.farms;

create policy "Farmers can view own farms"
  on public.farms for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own farms"
  on public.farms for insert
  with check (auth.uid() = farmer_id);

create policy "Farmers can update own farms"
  on public.farms for update
  using (auth.uid() = farmer_id)
  with check (auth.uid() = farmer_id);

create policy "Farmers can delete own farms"
  on public.farms for delete
  using (auth.uid() = farmer_id);

-- 3. Fields (each farm can have multiple fields)
create table if not exists public.fields (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  name text not null,
  area numeric(10, 2) check (area is null or area > 0),
  area_unit text not null default 'acres' check (area_unit in ('acres', 'hectares')),
  soil_type text,
  irrigation_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fields_farm_id on public.fields(farm_id);
create index if not exists idx_fields_farmer_id on public.fields(farmer_id);

drop trigger if exists trg_fields_updated_at on public.fields;
create trigger trg_fields_updated_at
  before update on public.fields
  for each row execute procedure public.set_updated_at();

alter table public.fields enable row level security;

drop policy if exists "Farmers can view own fields" on public.fields;
drop policy if exists "Farmers can create own fields" on public.fields;
drop policy if exists "Farmers can update own fields" on public.fields;
drop policy if exists "Farmers can delete own fields" on public.fields;

create policy "Farmers can view own fields"
  on public.fields for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own fields"
  on public.fields for insert
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.farms f
      where f.id = farm_id and f.farmer_id = auth.uid()
    )
  );

create policy "Farmers can update own fields"
  on public.fields for update
  using (auth.uid() = farmer_id)
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.farms f
      where f.id = farm_id and f.farmer_id = auth.uid()
    )
  );

create policy "Farmers can delete own fields"
  on public.fields for delete
  using (auth.uid() = farmer_id);

-- 4. Field crops (each field can have multiple crops)
create table if not exists public.field_crops (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.farmer_profiles(id) on delete cascade,
  crop_name text not null,
  variety text,
  sowing_date date not null,
  cultivation_area numeric(10, 2) not null check (cultivation_area > 0),
  area_unit text not null default 'acres' check (area_unit in ('acres', 'hectares')),
  growth_stage text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_field_crops_farmer_id on public.field_crops(farmer_id, created_at desc);
create index if not exists idx_field_crops_field_id on public.field_crops(field_id);

drop trigger if exists trg_field_crops_updated_at on public.field_crops;
create trigger trg_field_crops_updated_at
  before update on public.field_crops
  for each row execute procedure public.set_updated_at();

alter table public.field_crops enable row level security;

drop policy if exists "Farmers can view own field crops" on public.field_crops;
drop policy if exists "Farmers can create own field crops" on public.field_crops;
drop policy if exists "Farmers can update own field crops" on public.field_crops;
drop policy if exists "Farmers can delete own field crops" on public.field_crops;

create policy "Farmers can view own field crops"
  on public.field_crops for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own field crops"
  on public.field_crops for insert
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
  using (auth.uid() = farmer_id);

-- 5. Crop leaf inspections table (used by advisory modules)
create table if not exists public.crop_inspections (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  image_path text,
  crop_name text,
  location_label text,
  soil_type text,
  growth_stage text,
  farmer_notes text,
  language text not null check (language in ('en', 'te')),
  weather_snapshot jsonb,
  ai_result jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_crop_inspections_farmer_created
  on public.crop_inspections(farmer_id, created_at desc);

alter table public.crop_inspections enable row level security;

drop policy if exists "Farmers can view own inspections" on public.crop_inspections;
drop policy if exists "Farmers can create own inspections" on public.crop_inspections;
drop policy if exists "Farmers can delete own inspections" on public.crop_inspections;

create policy "Farmers can view own inspections"
  on public.crop_inspections for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own inspections"
  on public.crop_inspections for insert
  with check (auth.uid() = farmer_id);

create policy "Farmers can delete own inspections"
  on public.crop_inspections for delete
  using (auth.uid() = farmer_id);

-- 6. Seasonal crop advisories table (used by advisory modules)
create table if not exists public.crop_advisories (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  district_label text not null,
  soil_type text not null,
  season text not null check (season in ('kharif', 'rabi', 'zaid')),
  water_source text not null check (water_source in ('rainfed', 'canal_borewell', 'drip_limited')),
  language text not null check (language in ('en', 'te')),
  weather_snapshot jsonb,
  advisory_result jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_crop_advisories_farmer_created
  on public.crop_advisories(farmer_id, created_at desc);

alter table public.crop_advisories enable row level security;

drop policy if exists "Farmers can view own advisories" on public.crop_advisories;
drop policy if exists "Farmers can create own advisories" on public.crop_advisories;
drop policy if exists "Farmers can delete own advisories" on public.crop_advisories;

create policy "Farmers can view own advisories"
  on public.crop_advisories for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own advisories"
  on public.crop_advisories for insert
  with check (auth.uid() = farmer_id);

create policy "Farmers can delete own advisories"
  on public.crop_advisories for delete
  using (auth.uid() = farmer_id);

-- 7. Private Storage Bucket for crop photos
insert into storage.buckets (id, name, public)
values ('crop-images', 'crop-images', false)
on conflict (id) do nothing;

drop policy if exists "Farmers can upload own crop images" on storage.objects;
drop policy if exists "Farmers can view own crop images" on storage.objects;
drop policy if exists "Farmers can delete own crop images" on storage.objects;

create policy "Farmers can upload own crop images"
  on storage.objects for insert
  with check (
    bucket_id = 'crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Farmers can view own crop images"
  on storage.objects for select
  using (
    bucket_id = 'crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Farmers can delete own crop images"
  on storage.objects for delete
  using (
    bucket_id = 'crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 8. Module 04: Gemini AI Crop Disease Diagnoses (private image paths + structured JSON)
create table if not exists public.crop_diagnoses (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  field_id uuid references public.fields(id) on delete set null,
  crop_name text not null,
  image_path text,
  result_json jsonb not null,
  confidence double precision not null check (confidence >= 0 and confidence <= 1),
  language text not null check (language in ('en', 'te')),
  created_at timestamptz not null default now()
);

create index if not exists idx_crop_diagnoses_farmer_created
  on public.crop_diagnoses(farmer_id, created_at desc);

create index if not exists idx_crop_diagnoses_field_id
  on public.crop_diagnoses(field_id);

alter table public.crop_diagnoses enable row level security;

drop policy if exists "Farmers can view own diagnoses" on public.crop_diagnoses;
drop policy if exists "Farmers can create own diagnoses" on public.crop_diagnoses;
drop policy if exists "Farmers can delete own diagnoses" on public.crop_diagnoses;

create policy "Farmers can view own diagnoses"
  on public.crop_diagnoses for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own diagnoses"
  on public.crop_diagnoses for insert
  with check (
    auth.uid() = farmer_id
    and (
      field_id is null
      or exists (
        select 1 from public.fields fld
        where fld.id = field_id and fld.farmer_id = auth.uid()
      )
    )
  );

create policy "Farmers can delete own diagnoses"
  on public.crop_diagnoses for delete
  using (auth.uid() = farmer_id);

-- 9. Module 07: PantaMitra AI Agricultural Assistant conversations & messages
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  language text not null default 'en' check (language in ('en', 'te')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_farmer_updated
  on public.conversations(farmer_id, updated_at desc);

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute procedure public.set_updated_at();

alter table public.conversations enable row level security;

drop policy if exists "Farmers can view own conversations" on public.conversations;
drop policy if exists "Farmers can create own conversations" on public.conversations;
drop policy if exists "Farmers can update own conversations" on public.conversations;
drop policy if exists "Farmers can delete own conversations" on public.conversations;

create policy "Farmers can view own conversations"
  on public.conversations for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own conversations"
  on public.conversations for insert
  with check (auth.uid() = farmer_id);

create policy "Farmers can update own conversations"
  on public.conversations for update
  using (auth.uid() = farmer_id)
  with check (auth.uid() = farmer_id);

create policy "Farmers can delete own conversations"
  on public.conversations for delete
  using (auth.uid() = farmer_id);

create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  farmer_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  image_path text,
  tools_used jsonb,
  language text not null default 'en' check (language in ('en', 'te')),
  created_at timestamptz not null default now()
);

create index if not exists idx_conversation_messages_conv_created
  on public.conversation_messages(conversation_id, created_at asc);

create index if not exists idx_conversation_messages_farmer_id
  on public.conversation_messages(farmer_id);

alter table public.conversation_messages enable row level security;

drop policy if exists "Farmers can view own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can create own conversation messages" on public.conversation_messages;
drop policy if exists "Farmers can delete own conversation messages" on public.conversation_messages;

create policy "Farmers can view own conversation messages"
  on public.conversation_messages for select
  using (auth.uid() = farmer_id);

create policy "Farmers can create own conversation messages"
  on public.conversation_messages for insert
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.farmer_id = auth.uid()
    )
  );

create policy "Farmers can delete own conversation messages"
  on public.conversation_messages for delete
  using (auth.uid() = farmer_id);

