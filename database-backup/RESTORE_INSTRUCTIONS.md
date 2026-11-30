# CM ENTERTAINMENT — Database backup preparation and restore guide

## Scope and status

This package is **repository-derived preparation, not a live Supabase backup**. It was prepared from repository migrations and generated client types, which may be stale or diverge from production. No live Supabase database was queried, no SQL was executed, no data or Storage object was exported, and no production setting was changed. Do not represent these files as a complete backup or use them alone for disaster recovery.

The repository identifies project reference `hrvgebrtwfuhshdrlalf`. Confirm the project in Dashboard before any authorized backup operation. Do not commit credentials, connection strings, customer data, Auth credentials, or private Storage content.

## Package contents

- `01_schema_backup.sql` — repository relation/schema evidence; not an executable or live schema dump.
- `02_rls_policies_backup.sql` — migration-evidenced policy notes and commented read-only catalog query; not a live policy export.
- `03_functions_triggers_backup.sql` — migration-evidenced routine/trigger inventory; not complete executable definitions.
- `04_indexes_constraints_backup.sql` — migration-evidenced indexes/constraints; not a complete live inventory.
- `05_data_backup.sql` — explicitly no data exported; no fabricated `INSERT` statements.
- `06_storage_backup.sql` — migration policy evidence and Storage guidance; no bucket/object export.
- `LIVE_BACKUP_CHECKLIST.md` — authorization, compatibility, export, and verification checklist.
- `backup-preflight.sh` — local tool version/help check only; it does not connect, execute SQL, or export.

The SQL inventories are documentation/comment material, not restore input. The six migrations remain in `supabase/migrations/`; their presence does not establish production state.

## Authorization and before-you-start

A project owner/authorized administrator must confirm project identity, approve backup scope and retention, provide authorized Dashboard access, and authorize the operator to use a protected database connection credential where a CLI dump is approved. The operator must keep credentials local and out of Git/chat/logs/history. Owner/administrator access is also required for Dashboard backup/PITR, Auth configuration, project settings, and Storage inventory/export. Database credentials alone do not authorize copying/disclosing those resources.

Read `LIVE_BACKUP_CHECKLIST.md` completely. If owner approval, secure storage, or compatible tool versions are unavailable, stop without connecting.

## CLI/version compatibility — currently not verified

`package.json` does not pin Supabase CLI, Docker, or PostgreSQL client versions, and `supabase/config.toml` identifies only the project ref. The deployed PostgreSQL major version was not inspected. Therefore this repository does **not** certify any live dump/restore command syntax or toolchain compatibility.

Run `./database-backup/backup-preflight.sh` locally to inspect installed CLI/Docker/psql versions and installed CLI help. This script is preflight only. Compare the output with the source project's PostgreSQL version in Dashboard and the current official Supabase CLI backup/restore documentation: <https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore>. Follow the command options and prerequisites documented for the confirmed toolchain at execution time. No production-export command is included until these compatibility details are verified. Do not infer CLI/Postgres compatibility from the repository migrations or frontend dependencies.

## Owner/authorized operator export sequence

After compatibility is confirmed and the owner approves, use the official Supabase backup/restore CLI procedure for the supported toolchain. Generate separate protected outputs for role definitions, live schema, and live data when the current documented CLI supports those modes. Use the documented connection method; do not put a raw URI or password in files, shell history, chat, or logs. Store exports outside Git in encrypted, access-controlled storage.

At minimum, capture and verify:

1. PostgreSQL schema, extensions and required dependencies.
2. Data and sequence/identity state for all intended application tables, with a record of exclusions.
3. Roles and grants, while respecting the CLI's reserved/Supabase-managed role filtering.
4. RLS enabled/forced flags, policies, ownership and grants.
5. Function definitions/security attributes and trigger attachments.
6. Indexes, primary/foreign/unique/check constraints, types/enums, views and sequences.
7. Auth provider/project configuration through owner Dashboard access; follow current official guidance for Auth users. Never export password hashes, access/refresh tokens, MFA secrets, or credentials into this repository.
8. Storage bucket configuration/policies and object bytes. Storage objects are separate from ordinary SQL data export. Keep private buckets private and preserve paths/metadata; validate counts and checksums.
9. Other project resources: Edge Functions/artifacts, secrets (record existence/location only, not values), webhooks, scheduled jobs, Realtime settings, domains, payment-provider configuration and project-level settings through their official facilities.
10. A private evidence manifest with timestamp, operator, project ref, CLI/Postgres versions, file names/sizes/hashes, table/object counts, exclusions and verification results. Keep sensitive data and credentials out of Git.

Dashboard CSV exports are only suitable for scoped table data; RLS can hide rows and CSV does not supply schema, grants, functions, triggers, roles, Storage bytes or project configuration. Dashboard automated backups/PITR are recovery mechanisms; they are not a substitute for the protected logical exports and separate Storage/project-resource records required by this checklist. Confirm plan-specific retention and restore capabilities in the project Dashboard.

## Restore order

Restore only to an approved recovery project/environment, after reviewing the matching official restore procedure for the exported format and versions. Do not run restore commands against production as part of this preparation.

1. Confirm destination, versions, extensions, secure access, and recovery approval.
2. Restore roles/dependencies according to Supabase's supported order; do not recreate managed/reserved roles blindly.
3. Restore verified live schema and extensions.
4. Restore functions and triggers with exact owners, `SECURITY DEFINER` settings, `search_path`, and grants reviewed.
5. Restore/verify indexes, constraints, enum/types, views, and sequence state.
6. Restore RLS state, policies, grants, and ownership. Never disable RLS as a workaround.
7. Restore data respecting foreign-key dependencies and sequence state. Restore Auth users only via a current official authorized procedure.
8. Recreate Storage bucket configuration/policies, then upload object bytes and preserve paths/metadata. Verify object counts/checksums and private access.
9. Reconfigure/restore other project resources separately using owner-approved official Dashboard/CLI facilities. Do not expose secrets in the repository.

## Verification

- Compare live source and recovery schema/catalog inventories, including tables/columns/types, extensions/enums, constraints, indexes, policies/RLS, functions, triggers, ownership and grants.
- Compare table row counts and sequence values, documenting intentionally excluded or changing records.
- Verify foreign-key integrity and representative application data without exposing it.
- Test RLS with safe test identities for anonymous, customer, and authorized administrator roles; confirm no broader access than intended.
- Test Auth provider settings and safe test sign-in flows.
- Compare Storage bucket settings, policies, file counts, sizes and checksums; confirm private objects remain private.
- Perform a recovery drill in the approved destination and record results before relying on the backup.

## What this repository does not currently contain

- No live SQL schema/roles/data dump, live catalog results, or table row counts.
- No exported application rows (announcements, artists, music releases, products, tours, memberships, tickets, profiles, roles, homepage/site settings, orders, community records, or other live data).
- No Auth user export or provider/project configuration export.
- No Storage bucket inventory/configuration verified against production and no Storage object bytes.
- No Edge Functions, secrets, webhook/scheduled-job setup, payment-provider settings, Realtime settings, or other project-level backup.
- No verified Supabase CLI, Docker, or PostgreSQL versions and no certified live dump/restore command.

The repository package is not a complete backup. A complete recovery set remains pending owner authorization, version compatibility verification, live exports, protected storage, and a successful recovery validation.
