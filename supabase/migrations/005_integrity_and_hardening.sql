-- =============================================================================
-- PantaMitra AI — Migration 005: Relational Ownership Integrity & Least Privilege
-- Target: Supabase PostgreSQL (100% Free Tier compatible)
-- Purpose:
--   1. Guarantee cross-table farmer_id/farm_id/field_id consistency even for
--      server-side privileged writes (belt-and-suspenders alongside RLS).
--   2. Explicitly revoke all access from the anonymous (anon) role on all
--      farmer-owned tables so unauthenticated requests can never access rows.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Cross-table parent-ownership validation triggers
-- -----------------------------------------------------------------------------
create or replace function public.assert_field_matches_farm_owner()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_farm_owner uuid;
begin
  select farmer_id into v_farm_owner
  from public.farms
  where id = new.farm_id;

  if v_farm_owner is null or v_farm_owner <> new.farmer_id then
    raise exception 'Field farmer_id does not match parent farm owner';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_fields_assert_owner on public.fields;
create trigger trg_fields_assert_owner
  before insert or update on public.fields
  for each row execute procedure public.assert_field_matches_farm_owner();

create or replace function public.assert_field_crop_matches_parents()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_field_farm uuid;
  v_field_owner uuid;
begin
  select farm_id, farmer_id into v_field_farm, v_field_owner
  from public.fields
  where id = new.field_id;

  if v_field_owner is null or v_field_owner <> new.farmer_id or v_field_farm <> new.farm_id then
    raise exception 'field_crops ownership mismatch with parent field/farm';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_field_crops_assert_owner on public.field_crops;
create trigger trg_field_crops_assert_owner
  before insert or update on public.field_crops
  for each row execute procedure public.assert_field_crop_matches_parents();

create or replace function public.assert_message_matches_conversation_owner()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_conv_owner uuid;
begin
  select farmer_id into v_conv_owner
  from public.conversations
  where id = new.conversation_id;

  if v_conv_owner is null or v_conv_owner <> new.farmer_id then
    raise exception 'conversation_messages farmer_id does not match parent conversation owner';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_conversation_messages_assert_owner on public.conversation_messages;
create trigger trg_conversation_messages_assert_owner
  before insert or update on public.conversation_messages
  for each row execute procedure public.assert_message_matches_conversation_owner();

create or replace function public.assert_diagnosis_matches_optional_links()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_owner uuid;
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
create trigger trg_diagnoses_assert_owner
  before insert or update on public.diagnoses
  for each row execute procedure public.assert_diagnosis_matches_optional_links();

-- -----------------------------------------------------------------------------
-- 2. Strict least-privilege table grants (no anon access on farmer data)
-- -----------------------------------------------------------------------------
revoke all on table
  public.farmer_profiles,
  public.farms,
  public.fields,
  public.field_crops,
  public.diagnoses,
  public.weather_records,
  public.crop_recommendations,
  public.conversations,
  public.conversation_messages
from anon;

grant select, insert, update, delete on table
  public.farmer_profiles,
  public.farms,
  public.fields,
  public.field_crops,
  public.diagnoses,
  public.weather_records,
  public.crop_recommendations,
  public.conversations,
  public.conversation_messages
to authenticated;

-- Also lock down legacy tables if present in the project
do $$
declare
  t text;
begin
  foreach t in array array['crop_diagnoses', 'crop_advisories', 'crop_inspections']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on table public.%I from anon', t);
    end if;
  end loop;
end;
$$;

-- Restrict helper trigger functions from direct RPC execution by anon/public
revoke execute on function public.set_updated_at() from anon, public;
revoke execute on function public.prevent_owner_reassignment() from anon, public;
revoke execute on function public.touch_conversation_updated_at() from anon, public;
revoke execute on function public.handle_new_farmer_user() from anon, public;
revoke execute on function public.assert_field_matches_farm_owner() from anon, public;
revoke execute on function public.assert_field_crop_matches_parents() from anon, public;
revoke execute on function public.assert_message_matches_conversation_owner() from anon, public;
revoke execute on function public.assert_diagnosis_matches_optional_links() from anon, public;
