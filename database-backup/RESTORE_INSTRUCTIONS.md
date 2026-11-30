# CM ENTERTAINMENT — Database backup preparation and restore guide

## Scope and status

This package was prepared on branch `database-backup-preparation` from the six repository migrations and generated Supabase client type declarations. It is **repository-derived preparation, not a live database backup**. No live Supabase database was queried, no SQL was executed, no data or storage object was exported, and no production setting was changed. Do not represent these files as a complete backup or use them alone for disaster recovery.

The repository identifies Supabase project `hrvgebrtwfuhshdrlalf`. Do not add credentials to this repository. The files distinguish migration evidence from unverified live state. Migrations can be stale or may not match the deployed project.

## Files

- `01_schema_backup.sql` — relation inventory and schema evidence; not a full executable schema dump.
- `02_rls_policies_backup.sql` — migration-evidenced policies plus read-only catalog query.
- `03_functions_triggers_backup.sql` — routine/trigger inventory plus read-only catalog queries.
- `04_indexes_constraints_backup.sql` — migration-evidenced indexes/constraints plus read-only catalog queries.
- `05_data_backup.sql` — no fabricated rows; safe export guidance.
- `06_storage_backup.sql` — policy evidence and storage export/restore guidance; no object bytes.

## Before taking a live backup

1. Have the Supabase project owner/authorized administrator confirm the project and maintenance window. Use the official Dashboard backup/PITR facilities available for the plan, and retain an independent protected export.
2. Install/use the current Supabase CLI and authenticate locally through official procedures. Do not expose access tokens, database passwords, API keys, service-role keys, or connection strings in command output, source files, commits, tickets, or shell history.
3. Record UTC timestamp, project reference, CLI version, export method, and schema/table counts in a private backup manifest outside this repository.
4. Obtain an authorized schema-only dump (`supabase db dump --linked --schema public --file live_schema.sql`, subject to current CLI syntax). Include required extensions and Supabase-managed schemas only as directed by official Supabase guidance. Check the command against the installed CLI help before use.
5. Obtain data-only export to a protected local path (e.g. `supabase db dump --linked --data-only --schema public --file live_data.sql`, verify current CLI syntax and exclusions). Review sensitive columns; do not commit raw customer data. Database-only exports may not include Auth credentials/configuration, storage object bytes, Edge Function secrets, or external provider state.
6. In Dashboard, record Storage bucket configuration/policies and download each required bucket's objects through official Dashboard/Storage procedures. Keep private files private.
7. Use official Supabase backup/export procedures for Auth users, Auth provider configuration, and project-level resources. Do not assume browser queries can export `auth.users` or credentials.

## Restore order (restore only into an approved new/recovery project)

1. **Prepare destination:** confirm the target project, region, PostgreSQL/Supabase versions, extensions, and a rollback plan. Do not restore into production without explicit change approval and a tested recovery plan.
2. **Restore schema:** apply the verified live schema dump to the destination using the documented Supabase/PostgreSQL restore procedure. If instead recreating from repository migrations, apply the six existing migrations in chronological filename order and only on a clean compatible destination; they are not guaranteed to reproduce production. Do not overwrite or rewrite existing migrations.
3. **Restore routines and triggers:** verify function definitions, ownership/security attributes, grants, trigger definitions, and dependencies from the live dump. Confirm `search_path` and `SECURITY DEFINER` routines carefully. Do not grant broad access or disable RLS to work around restore errors.
4. **Restore indexes/constraints:** restore/verify primary and foreign keys, unique/check constraints, indexes, sequences/identity state, and extensions. The live schema dump normally includes these; compare catalog counts and definitions.
5. **Restore RLS and grants:** restore row-level-security flags, policies, role grants, and storage policies from the verified live dump. Test anon/authenticated/admin behavior using non-production test identities. Never leave RLS disabled.
6. **Restore application data:** restore the protected data export after schema exists, respecting foreign-key ordering and sequence state. Restore Auth users only via the official authorized procedure; do not insert password/token material from this package. Verify counts and representative relationships.
7. **Restore Storage:** recreate bucket configuration/policies, then upload files preserving bucket/path and metadata. Compare object counts and checksums. Do not turn private buckets public.
8. **Restore external resources separately:** Edge Functions, secrets, Auth provider configuration, webhooks, payment-provider settings, scheduled jobs and other project configuration must be handled through official Dashboard/CLI procedures; none is included in these files.

## Verification checklist

- Compare schema/table/column/type inventories against the source project's live catalog and the generated `types.ts` (which can be stale).
- Compare table row counts before/after, accounting for intentionally excluded or changing records.
- Verify all FK targets and constraints; test representative joins and referential integrity.
- Compare RLS-enabled/forced flags, policies, function bodies/security, triggers, grants, and indexes with source export.
- Test authentication and authorization with safe test accounts; ensure customer rows remain isolated and admin-only actions stay restricted.
- Compare Storage bucket settings, object counts, paths, and checksums; confirm private access behavior.
- Run application smoke tests against the recovery environment and document exceptions before considering restoration successful.

## Known limitations and unavailable items

- Live database state has not been inspected: actual table list, all columns/types, constraints, indexes, enums, policies, functions, triggers, grants, RLS status, and row counts remain unverified.
- Migration-derived SQL may not match production; some application relations existed before inspected migrations and their complete DDL is unavailable here.
- No application data has been exported. Announcements, artists, music releases, products, tours, memberships, tickets, profiles, roles, homepage settings, and other rows require authorized live export.
- No Auth users/configuration or password-related material has been exported.
- No Storage objects/bytes, complete bucket configuration, or live policies have been verified.
- No Edge Functions, secrets, scheduled jobs, external integrations, payment systems, or project settings are included.

This package makes no claim of completeness. Keep an official Supabase backup/PITR snapshot and verified live exports in protected storage before any repair or migration.
