-- Repository-derived storage evidence only; this is NOT a storage object dump.
-- Migration 20261127075834... defines policy media_admin_all on storage.objects
-- for bucket_id='media' and public.is_admin(). The migrations do not establish
-- a verified complete bucket inventory, object listing, or file backup.
-- No storage objects were accessed, downloaded, or embedded here.

-- Protect private files. Do not store signed URLs, access tokens, or credentials
-- in this repository. Storage object data is outside a normal SQL table dump.

-- Authorized official export procedure:
-- 1) Supabase Dashboard -> Storage: record each bucket's name, public/private
--    status, limits/MIME restrictions, and policies.
-- 2) Download required objects with the Dashboard or authenticated Storage API
--    using a locally held authorized credential; never commit that credential.
-- 3) Preserve bucket paths and object metadata in a protected manifest.
-- 4) Verify file counts/sizes and checksums locally. Keep private assets private.
-- 5) On restore, create buckets/configuration and policies first, then upload
--    objects while preserving paths/metadata. Test access using intended roles.

-- Optional read-only bucket metadata query (requires permitted SQL access):
-- SELECT id,name,public,file_size_limit,allowed_mime_types,created_at,updated_at
-- FROM storage.buckets ORDER BY name;
-- storage.objects metadata listing is not a substitute for downloading bytes.
-- Storage policies are included in the live pg_dump policy/schema export too;
-- compare against Dashboard configuration. Do not make a bucket public to ease
-- export or restoration.
