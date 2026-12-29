-- =============================================================================
-- PantaMitra AI — Module 09 Verification & RLS Isolation Test Queries
-- Run inside Supabase SQL Editor (after executing migrations 001..005).
-- Do NOT leave temporary test rows committed — wrapped in ROLLBACK where mutating.
-- =============================================================================

-- 1. Confirm all 9 required tables exist in public schema and have RLS enabled
select
  t.tablename,
  t.rowsecurity as rls_enabled,
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename) as policy_count
from pg_tables t
where t.schemaname = 'public'
  and t.tablename in (
    'farmer_profiles',
    'farms',
    'fields',
    'field_crops',
    'diagnoses',
    'weather_records',
    'crop_recommendations',
    'conversations',
    'conversation_messages'
  )
order by t.tablename;

-- 2. Confirm private storage bucket 'farmer-crop-images' exists and is NOT public
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'farmer-crop-images';

-- 3. Confirm storage RLS policies for 'farmer-crop-images'
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and policyname ilike '%farmer crop images%'
order by cmd;

-- 4. Confirm key indexes exist across Module 09 tables
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in (
    'farmer_profiles',
    'farms',
    'fields',
    'field_crops',
    'diagnoses',
    'weather_records',
    'crop_recommendations',
    'conversations',
    'conversation_messages'
  )
order by tablename, indexname;

-- 5. Confirm anon role has NO privileges on farmer tables
select table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee = 'anon'
  and table_name in (
    'farmer_profiles',
    'farms',
    'fields',
    'field_crops',
    'diagnoses',
    'weather_records',
    'crop_recommendations',
    'conversations',
    'conversation_messages'
  );
-- Expected: 0 rows.

-- 6. Simulate Farmer A & Farmer B RLS isolation (replace UUIDs with real test users)
-- Execute each block inside a transaction that rolls back cleanly.
/*
begin;
  -- Act as authenticated Farmer A
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

  -- Should succeed: reading own profile, farms, diagnoses, weather, recommendations, chats
  select id, full_name from public.farmer_profiles;
  select id, name from public.farms;
  select id, crop_name, severity from public.diagnoses;
  select id, observed_at, temperature_c from public.weather_records;
  select id, season, district_label from public.crop_recommendations;
  select id, title from public.conversations;

  -- Should return 0 rows: attempting to query Farmer B's UUID explicitly
  select * from public.farms where farmer_id = '22222222-2222-2222-2222-222222222222';
  select * from public.diagnoses where farmer_id = '22222222-2222-2222-2222-222222222222';

  -- Should FAIL (RLS violation): attempting to insert a farm owned by Farmer B
  insert into public.farms (farmer_id, name, total_area, soil_type, irrigation_type)
  values ('22222222-2222-2222-2222-222222222222', 'Spoofed Farm', 2.0, 'Red', 'Borewell');
rollback;
*/

-- 7. CHECK constraint sanity examples (each should FAIL when run individually)
/*
-- Invalid PIN code (must be 6 digits)
insert into public.farms (farmer_id, name, pin_code, total_area, soil_type, irrigation_type)
values ('11111111-1111-1111-1111-111111111111', 'Test', '12AB', 1, 'Red', 'Rainfed');

-- Invalid diagnosis confidence (> 1)
insert into public.diagnoses (farmer_id, crop_name, result_json, confidence, language)
values ('11111111-1111-1111-1111-111111111111', 'Chilli', '{}'::jsonb, 1.5, 'en');

-- Invalid weather humidity (> 100%)
insert into public.weather_records (farmer_id, latitude, longitude, relative_humidity_pct)
values ('11111111-1111-1111-1111-111111111111', 16.5, 80.6, 120);

-- Invalid crop recommendation season
insert into public.crop_recommendations (farmer_id, district_label, soil_type, season, water_source, advisory_result)
values ('11111111-1111-1111-1111-111111111111', 'Guntur', 'Black', 'monsoon', 'rainfed', '{}'::jsonb);
*/

-- 8. Row count comparison between legacy tables (if present) and Module 09 tables
select
  'diagnoses' as table_name, count(*) as row_count from public.diagnoses
union all
select
  'weather_records', count(*) from public.weather_records
union all
select
  'crop_recommendations', count(*) from public.crop_recommendations
union all
select
  'conversations', count(*) from public.conversations
union all
select
  'conversation_messages', count(*) from public.conversation_messages;
