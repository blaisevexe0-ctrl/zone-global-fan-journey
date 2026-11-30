# Live Supabase backup checklist (operator-run; no export has been performed)

## Status and scope

This is an instruction/checklist, not a backup artifact. No connection to Supabase has been made, and this repository contains no live schema dump, data dump, database credentials, Storage object bytes, or Auth export. Complete this checklist with the project owner/authorized administrator before any repair or migration. Keep generated dumps outside Git and in encrypted, access-controlled storage.

Repository project reference: `hrvgebrtwfuhshdrlalf`. Confirm it in the Dashboard before connecting. Repository migrations are not evidence of current production schema.

## Authorization and access needed

- **Project owner or suitably privileged Dashboard administrator:** confirm project identity, access Project Settings / database connection details and backup/PITR page, inspect Authentication and Storage settings, and authorize any download/export. Owner must decide whether user/Auth and private Storage files may be exported and where backups may be retained.
- **Database dump operator:** an authorized database connection credential with sufficient read/catalog privileges to run supported Supabase CLI dumps. Use a protected local environment. Do not paste the connection string, password, CLI access token, API key, or service-role key into this repository, chat, logs, command history, or a committed script.
- **Auth and project resources:** Dashboard owner/authorized administrator access is required for Auth provider configuration, project-level settings, backups/PITR, Edge Function settings/secrets, and integrations. Do not treat database credentials as permission to export or disclose these resources.
- **Storage:** owner/administrator or an authorized Storage operator must list buckets and download objects using an approved Dashboard or Storage API workflow. Do not make private buckets public to export them.

If access, approval, retention destination, or version compatibility is missing, stop. Do not connect or attempt an export.

## Compatibility gate (required before any dump)

1. Run `./database-backup/backup-preflight.sh` locally. It only reports locally installed tool versions/help and does not connect to Supabase, run SQL, or export data.
2. In Dashboard, record the project's PostgreSQL major version and connection type, without recording a password in this repository.
3. Compare the installed Supabase CLI, Docker, and PostgreSQL client versions with the current official Supabase CLI backup/restore documentation and the project's PostgreSQL version. Review the installed CLI's `db dump --help`. The repository does not pin a Supabase CLI or PostgreSQL version, so this package cannot certify a dump command's compatibility.
4. If the combination is not explicitly supported, or the CLI syntax/options differ from current official documentation, stop and get a compatible toolchain confirmed by the project owner. **No production-export command is supplied here**, because the required version compatibility was not verifiable from repository files.
5. Use Supabase's official CLI backup/restore documentation: <https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore>. Re-check the documentation and local help at execution time. Do not rely on old copied command examples.

## Export coverage checklist

Use official CLI/database dump procedures only after the compatibility gate and authorization above. Save actual outputs in a private, encrypted backup location outside this repository. Name files with UTC timestamp, project ref, tool versions, and clearly mark status; do not commit them.

- [ ] **Platform backup/PITR:** owner confirms Dashboard > Project Settings / Database > Backups or current equivalent; record retention window and last successful backup. Treat platform backup as a recovery facility, not a downloadable SQL export. Confirm a restore drill path.
- [ ] **Roles and grants:** export role definitions supported by Supabase's CLI role-only mode. Review for project-specific role/grant dependencies. Supabase-managed/reserved roles may be intentionally filtered by CLI. Never copy secrets or role passwords into Git.
- [ ] **Schema:** export the live database schema using the documented CLI dump procedure. Include and verify public application schema, extensions and required dependencies. Confirm whether Supabase-managed schemas are excluded by the supported tool; do not assume public-only is sufficient for a full project recovery.
- [ ] **Data:** export live database data using the documented CLI data-only procedure. Check table inclusion/exclusion, row counts, sequences/identity values, and any large-object or extension requirements. Data dumps contain personal/customer/order information: store under restricted access and encrypt at rest.
- [ ] **RLS/policies:** ensure live schema export captures policy definitions, grants, RLS enabled/forced flags, and table ownership. Independently compare live catalog inventory using authorized read-only queries where needed. Do not disable RLS for export.
- [ ] **Functions/triggers:** ensure schema export includes exact routine definitions, trigger attachments, owners, `SECURITY DEFINER` settings, `search_path`, and execute grants. Validate against live catalogs, not migrations alone.
- [ ] **Indexes/constraints/enums:** ensure schema export includes indexes, PK/FK/unique/check constraints, sequences, enum/domain/composite types, views/materialized views, and extensions. Record inventory and compare counts/definitions.
- [ ] **Auth:** owner records Authentication providers, URL/redirect settings, email/SMS settings and related project configuration through Dashboard. Use only a current official Supabase procedure for Auth user export/recovery. Do not query or export password hashes, access/refresh tokens, MFA secrets, or credentials into this package. A normal public-schema data dump is not proof of Auth backup.
- [ ] **Storage:** owner records every bucket's name, public/private status, limits/MIME restrictions, and policies. Download object bytes separately using the approved official Dashboard/Storage workflow; preserve object paths and relevant metadata in a protected manifest. Check object counts, byte totals, and checksums. A SQL dump or `storage.objects` listing does not back up object bytes.
- [ ] **Other project resources:** inventory Edge Functions and deployment artifacts, secrets, Auth hooks, webhooks, scheduled jobs, Realtime settings, logs/analytics retention, payment-provider settings, domains, and project configuration. Export/record each by its official facility; do not place secrets in the manifest.
- [ ] **Evidence manifest:** store privately: project ref, UTC timestamps, operator, tool versions, export names/sizes/SHA-256 hashes, table and object counts, exclusions, and verification results. Do not add raw data or credentials to this repository.

Dashboard Table Editor/SQL Editor CSV downloads can be useful for selected tables but are not a full backup: RLS may hide rows, export limits may apply, and CSVs omit schema/roles/functions/triggers/Storage bytes and project configuration.

## Restore and validation gate

Restore only to an approved recovery destination after the owner approves. Follow `RESTORE_INSTRUCTIONS.md`, validate target PostgreSQL/Supabase compatibility, and use the exact official CLI restore procedure for the dump format/version. Never run a restore against production as part of this preparation. Verify schema/catalog inventory, table row counts and sequences, FK consistency, grants/RLS behavior with test identities, function/trigger behavior, Auth sign-in/provider settings, and Storage object counts/checksums/privacy. Retain the source backup unchanged until the recovery test passes.

## Current completion state

All checkboxes above are **pending**. This branch contains repository-derived notes and a local preflight script only. No live database, Auth, Storage, Dashboard backup, or PITR export has been completed.
