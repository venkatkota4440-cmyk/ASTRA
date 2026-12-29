-- =============================================================================
-- PantaMitra AI — Migration 004: Private Crop Image Storage Bucket & Policies
-- Target: Supabase Storage (100% Free Tier compatible)
-- Bucket: farmer-crop-images (strictly PRIVATE; signed URLs only)
-- Object path convention: {auth.uid()}/{uuid}.{jpg|png|webp}
--                         or {auth.uid()}/assistant/{timestamp}-{rand}.{jpg|png|webp}
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'farmer-crop-images',
  'farmer-crop-images',
  false,
  5242880, -- 5 MB hard limit
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Remove any prior policies for idempotent re-runs
drop policy if exists "Farmers can upload own farmer crop images" on storage.objects;
drop policy if exists "Farmers can view own farmer crop images" on storage.objects;
drop policy if exists "Farmers can update own farmer crop images" on storage.objects;
drop policy if exists "Farmers can delete own farmer crop images" on storage.objects;

-- INSERT: authenticated owner can upload only inside their own {auth.uid()}/ folder
create policy "Farmers can upload own farmer crop images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'farmer-crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- SELECT: authenticated owner can read / create signed URLs only for their own objects
create policy "Farmers can view own farmer crop images"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'farmer-crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- UPDATE: authenticated owner cannot move objects out of their folder
create policy "Farmers can update own farmer crop images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'farmer-crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'farmer-crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE: authenticated owner can delete only their own objects
create policy "Farmers can delete own farmer crop images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'farmer-crop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Note: If your existing project still holds earlier uploads inside legacy bucket
-- 'crop-images', keep its existing private policies intact until objects are copied
-- into 'farmer-crop-images'. The backend falls back to 'crop-images' automatically
-- for reading legacy image_path records and never makes either bucket public.
