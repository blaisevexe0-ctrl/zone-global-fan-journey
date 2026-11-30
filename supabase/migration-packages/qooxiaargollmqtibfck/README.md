# Target migration package — review only

**Target:** `zone-global-fan-journey` (`qooxiaargollmqtibfck`)

**Status: NOT READY TO APPLY.** This folder is a manifest and preparation checklist, not executable SQL and not evidence that the target schema has been verified. No live Supabase project was contacted and no SQL was executed.

## Why no new SQL files are included

The six checked-in migrations in `supabase/migrations/` are incremental changes against pre-existing database objects. The initial migration alters/grants on core tables, roles, and functions that are not created by any earlier checked-in migration. Generated client types are not a complete schema dump: they cannot establish all constraints, policies, triggers, grants, or existing database state. Creating a “complete” baseline from those incomplete sources would require guessing, which is expressly out of scope.

Do not apply these migrations to a blank or unknown target. Do not copy the existing migrations into a second tracked migration directory: that would create a duplicate migration history and still would not supply the missing baseline.

## Existing repository migration order

The authoritative files remain in `supabase/migrations/`; see `manifest.json` for their exact order and file hashes. Do not rename, edit, delete, or overwrite them as part of this preparation.

## Required before SQL can be assembled

1. An authorized owner must obtain a schema-only export from the original project and inspect the target project's current schema and migration history. This can be done without exposing credentials or putting private data in the repository.
2. Compare tables/columns, keys and relationships, enum/types, indexes, constraints/defaults, sequences, functions, triggers, grants, RLS state/policies, and Storage configuration against the six repository migrations.
3. Resolve missing dependencies and existing-object conflicts, then establish an explicit baseline/reconciliation approach. Review changed function definitions and permissions across the ordered migrations.
4. Review the separate `docs/supabase-super-admin-trigger.sql` manually. It is not in the ordered migration sequence and changes auth triggers and role assignments.
5. Only after schema evidence and owner approval, create and review a target-specific SQL package, test against a disposable project matching the target starting state, and obtain separate approval before applying to the target.

## Data migration is separate

Migrations describe database structure and selected static defaults; they do not contain the original database's live rows or Storage objects. Accounts/auth identities, roles, announcements, artist and release records, products/stock, orders, memberships, events/tickets/reservations, homepage settings, and user-generated content require a separate owner-approved export/import plan. No live data has been migrated.

Further repository-grounded findings and a verification checklist are in `docs/supabase-migration-package-qooxiaargollmqtibfck.md`.
