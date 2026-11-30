# Supabase migration package review: `qooxiaargollmqtibfck`

## Status: audit package prepared; **not safe to apply yet**

This review is based only on files committed in this repository. No Supabase project was contacted, no SQL was run, no application code or existing migration was changed, and no live data was migrated. The target identified by the owner is `qooxiaargollmqtibfck` (`https://qooxiaargollmqtibfck.supabase.co`). The website remains configured for the original project.

## Repository evidence and migration order

The repository contains six migrations. Preserve their current names and contents; the order is timestamp order:

1. `supabase/migrations/20261127075606_619d8d6d-8894-4142-ba89-d10e35441250.sql`
2. `supabase/migrations/20261127075651_92ffadcf-f2d9-413e-8e1b-4b254a37860e.sql`
3. `supabase/migrations/20261127075834_900d93d1-7737-43d7-add4-59911a290b13.sql`
4. `supabase/migrations/20261128010107_765f1a26-ef55-4f05-a248-d9749a8defc9.sql`
5. `supabase/migrations/20261128010240_adce8ebc-2a5f-46ec-b82d-1a8591104907.sql`
6. `supabase/migrations/20261128011426_bdeb630b-984e-4212-8f96-87550c5c1fb0.sql`

These are incremental changes, **not a self-contained baseline schema**. The first migration immediately alters or grants on tables such as `profiles`, `user_roles`, `Announcement`, `artists`, `tour_events`, `ticket_types`, `reservation_holds`, `ticket_orders`, `memberships`, `notifications`, `ticketing_records`, `products`, `product_orders`, `posts`, `comments`, `likes`, and `platform_config`, none of which is created by an earlier checked-in migration. Several later migrations similarly rely on tables/functions created earlier or by an untracked baseline. The generated `src/integrations/supabase/types.ts` describes columns and some relationships, but is not a DDL export and does not establish all constraints, policies, triggers, indexes, defaults, or sequence definitions.

Repository code and migrations provide evidence for features including announcements, artists, releases, products and product orders, profiles and roles, memberships and applications, tours and ticketing, community, and `site_settings` (including a homepage default). Do not infer that the repository fully represents the live schema. The generated types declare no public enums, and the checked-in migrations contain no enum-creation DDL; this does not prove that the original database has no additional types.

## Dependencies and conflicts to resolve before applying

- Obtain and review a **schema-only export** from the original project, including all relevant schemas, table definitions, foreign keys, types/enums, indexes, constraints, functions, triggers, grants, RLS enablement and policies, and storage bucket/policies. No such complete export is in this repository.
- The earliest checked-in migration assumes a pre-existing schema and auth objects. Applying it to a genuinely empty project is expected to fail. The project may also already have Supabase-managed objects or migrations, which must be inspected before any apply.
- Some migrations use plain `CREATE TABLE`, `CREATE POLICY`, and `CREATE TRIGGER` rather than consistently guarding against existing objects. They are not generally safe to replay against a partially initialized target. Do not use `IF NOT EXISTS` or other broad rewrites as a shortcut; those can mask schema drift.
- `zone_create_product_order` is defined in the first migration and replaced in the last migration with different validation/locking behavior. `zone_poll_results` is also redefined in a later migration with a different security mode. Preserve the timestamp order and review the final definitions and effective permissions as a unit.
- `supabase/migrations/20261127075834_900d93d1-7737-43d7-add4-59911a290b13.sql` assumes the Storage `media` bucket and `storage.objects` are available. Confirm intended bucket configuration and policies on the new project; the migration only adds an admin policy, not the bucket or its data.
- A separate `docs/supabase-super-admin-trigger.sql` is explicitly marked **manual review only**. It replaces a trigger function, revokes client role writes, and backfills allowlisted user roles. It is not part of the six-file ordered migration sequence and must not be applied without reviewing target auth triggers, role records, and owner approval.
- Existing migration content contains static default inserts (membership plans and homepage settings), but it does not contain the original database's live content or customer records. Review those defaults against target data before choosing a migration strategy.

## Safe application and verification plan (owner action required)

1. In the Supabase dashboard, verify the target project reference is `qooxiaargollmqtibfck`; verify it is the intended project and take an approved backup/snapshot before changes.
2. Have an authorized owner export the original project's schema only and securely compare it with the target project's current schema. Do not put credentials, auth exports, or private user data in this repository.
3. Reconcile the original schema with these six migrations and any target-project objects. Decide how to establish a correct migration history/baseline and resolve every dependency/conflict first. Do **not** apply the six incremental files to an empty target as-is.
4. Have the database owner review the final ordered SQL and any data-transfer plan. Test the reviewed package against a disposable project matching the target's starting state; inspect the dry run and results before approving an apply to the target.
5. After owner approval, apply only the reviewed package to the target using the team's approved Supabase CLI or dashboard workflow. Keep the website URL unchanged until a separate, approved cutover and application verification.
6. Verify migration history and compare target catalog state to the approved source schema: tables/columns, foreign keys, types, indexes, constraints, functions and signatures, triggers, grants, RLS flags/policies, and the `media` storage bucket/policies. Run application smoke tests against the target only after it is approved and configured. This review has performed none of these live checks.

## Data and owner-only work

A schema package cannot recover original rows or files. Moving profiles/auth users, role assignments, announcements, artist and release content, products/stock, orders, memberships, ticket events/categories/holds/orders/records, homepage settings, community content, storage objects, or any other live state requires an owner-approved export/import plan. Auth identities and storage assets need their own deliberate handling. No user data, original database dump, storage files, payment-provider setup, or live project state is present here; no live data has been migrated.

**Ready:** a repository-grounded inventory, the existing migration order, identified prerequisites/conflicts, and this safe handoff/checklist.

**Not ready:** a complete deployable baseline or an approved target apply. Owner must provide/inspect the original schema export and target starting state, decide migration history/reconciliation, approve any data transfer, and authorize testing/application. Do not switch the website to the new project based on this package alone.
