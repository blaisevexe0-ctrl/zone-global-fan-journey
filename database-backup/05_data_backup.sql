-- NO DATA EXPORTED. This file intentionally contains no INSERT statements.
-- GitHub migrations/generated types do not provide live production rows.
-- Application data (including profiles, roles, membership/ticket/order records)
-- may be personal or commercially sensitive; export and store it securely.
-- Never export auth passwords, password hashes, access/refresh tokens, API keys,
-- service-role keys, or payment card data into this repository.

-- Repository-visible application tables include announcements/Announcement,
-- artists, releases, products, tour_events, ticket_types, reservation_holds,
-- ticket_orders, ticketing_records, memberships, membership_applications,
-- profiles, user_roles, site_settings/platform_config, posts, comments, likes,
-- notifications, product_orders, and other tables inventoried in 01.
-- This is not a claim that every named table exists in production.

-- Recommended authorized export to a protected local file (not committed):
--   supabase db dump --linked --data-only --schema public --file live_data.sql
-- Review the dump for sensitive columns before any transfer or restore. If
-- using pg_dump directly, use a protected local environment, verify table
-- inclusion/exclusion, and never put connection strings in shell history/logs.
-- Supabase CLI login/database access is required. Check official documentation
-- for the current CLI options and project-specific export guidance.

-- For browser-accessible public data only, use Dashboard Table Editor export or
-- authenticated read-only SELECT per table. RLS may hide rows; successful query
-- results are not proof that all records were exported. Record table row counts
-- and export timestamp in a separate secure manifest. Avoid public-facing SQL
-- clients for private memberships, orders, profiles, roles, or ticket records.

-- Auth users and credentials: do not treat auth.users as ordinary app data.
-- Use Supabase Dashboard official backup/export procedures or a database-level
-- backup with authorized access, following Supabase guidance. Never export
-- password hashes/tokens into this repository. Preserve auth configuration and
-- provider setup separately through the Dashboard.
