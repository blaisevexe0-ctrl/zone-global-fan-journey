# Baseline review and validation status

## Branch snapshot

Reviewed branch: `new-supabase-baseline`, based on commit `2da55f3d51e462d1131a2e66e538dfc03d3421a4`. The GitHub tools expose committed repository contents, not a local working tree/index, so this is not a claim about uncommitted local changes. No remote Supabase project was contacted and no SQL was executed.

## Files already present before this review

- `supabase/migrations/20261126000000_zone_global_fan_journey_baseline.sql`
- `supabase/migration-packages/qooxiaargollmqtibfck/MISSING-DEPENDENCIES.md`
- `supabase/migration-packages/qooxiaargollmqtibfck/SETUP-AND-VERIFICATION.md`

This review adds findings only; it does not overwrite the baseline or any existing migration.

## Repository-level checks performed

- Confirmed the branch tree contains the new baseline followed by all six original migration files in timestamp order.
- Read the full baseline migration and the current missing-dependencies and setup notes.
- Compared baseline object definitions and RLS setup against previously inspected migration SQL, generated database types, and query/RPC references.
- No PostgreSQL server, SQL parser, Supabase local stack, shell, or test runner is exposed by the available repository tools. Therefore SQL syntax/runtime, `npm test`, `npm run lint`, type generation, and full migration-chain execution were **not run**. No passing result is claimed.

## Findings requiring changes or explicit owner acceptance before any apply

### 1. Duplicate index creation

The baseline creates `public.zone_post_source` on `posts(source_kind, source_id)` with the partial predicate `source_kind IS NOT NULL`. Existing migration `20261128010107_765f1a26-ef55-4f05-a248-d9749a8defc9.sql` creates the same index with `CREATE UNIQUE INDEX IF NOT EXISTS`. The later statement should skip because the baseline already created that name, but it is redundant and obscures which migration owns the index. Prefer removing the baseline copy and let the existing incremental migration create it; do not edit the existing migration.

### 2. Public content policies do not currently match application queries

The first existing migration grants `SELECT` to `anon`/`authenticated` for `"Announcement"`, `tour_events`, and `ticket_types`, but creates only an admin `FOR ALL` policy on announcements and admin `FOR ALL` policies on tours and ticket types. Since the baseline enables RLS, those grants alone do not enable anonymous/customer reads. The website queries published announcements and loads event/ticket-type rows, so these query paths will return no rows under the combined migration chain unless suitable read policies/grants are added.

Do **not** solve this by blindly exposing all tour rows: the reservation code stores schedule and presale data (including access-code values) in `tour_events.payload`, while client queries select `*`. A policy that allows reading the whole row could expose secrets. Resolve with an owner-reviewed decision such as separating secret scheduling data or serving a restricted projection through a carefully designed RPC. No such schema/RPC is evidenced sufficiently here, so no permissive policy was invented.

The `tour_countries`, `tour_cities`, and `tour_venues` tables are in generated types, but the existing migrations do not grant access or define policies for them. RLS is enabled in the baseline, so API access is denied by default. Decide whether these are actually queried by the deployed feature set and define access narrowly if needed.

### 3. Protected customer records are not fully wired for owner reads

The baseline enables RLS for `ticket_orders`, `reservation_holds`, `notifications`, and `ticketing_records`. Existing migrations grant authenticated SELECT to some of these but do not provide clear owner-scoped SELECT policies for all. The generated RPC API includes ticketing functions whose definitions are missing, so do not weaken table RLS to compensate. Check exact customer-account calls and add verified owner-only access only after their intended query paths are established.

`product_orders` has an existing owner/admin read policy from migration 1. `memberships` likewise has sensitive user ownership but the shown policy is admin update-only; verify how the application expects members to read their own membership before launch.

### 4. Baseline is not the full application schema

The existing migrations create some feature tables later (`releases`, membership plan/application tables, community extension tables, `site_settings`, etc.) and remain part of the ordered chain. The baseline intentionally creates only tables required as earlier dependencies. It is not independently sufficient to run the full app.

The baseline represents `ticketing_records` with only the three columns seen in one SQL predicate and no primary key because no stronger evidence was found. This is intentionally incomplete and may not satisfy generated types or the missing ticketing RPC implementations. Owner evidence or an explicit design decision is required.

Generated types declare RPCs not implemented in the checked-in migrations: `is_super_admin`, `ticketing_action`, `ticketing_admin`, `ticketing_notify`, `ticketing_snapshot`, and `ticketing_staff`. Their behavior, exact PostgreSQL signatures, security modes, and grants remain unresolved. Do not create placeholder functions that appear successful.

### 5. Auth and storage remain dashboard/dependency work

- The baseline relies on Supabase `auth.uid()`/`auth` schema provided by the Supabase project. Email/password and Google OAuth provider setup, redirect URLs, confirmation behavior, and identity state are not migration evidence.
- The client uploads to Storage bucket `media`. The checked-in migration adds a Storage admin policy but does not create/configure the bucket or define public-read behavior. Bucket visibility, limits, MIME restrictions, and policies need owner configuration and review.
- `docs/supabase-super-admin-trigger.sql` remains separate/manual-review-only. Do not install its `auth.users` trigger or perform its role backfill without inspecting target triggers and obtaining explicit approval.

## Security posture of the proposed chain

The baseline starts with RLS enabled and grants no client privileges itself. This is fail-closed in isolation, but final access is the composition of all subsequent grants and policies. Existing policy definitions must be assessed as a whole; PostgreSQL permissive policies combine with OR. In particular, anonymous reads of comments/likes, broad authenticated profile reads, and future-public event projections deserve explicit owner/security review. `SECURITY DEFINER` procedures must retain fixed `search_path`, explicit grants/revokes, and ownership checks. Never add blanket `USING (true)` policies to customer/order/role/ticket data.

## Validation that remains to be done

Before a migration package can be called validated, an owner/operator must, on a disposable local Supabase/Postgres environment (not production):

1. Run a PostgreSQL parser or initialize a disposable Supabase stack and apply the baseline plus all six existing migrations in timestamp order.
2. Record the exact tool versions and complete SQL errors; inspect final catalog for all tables/columns, foreign keys, indexes, constraints/types, function signatures/security, triggers, RLS states/policies, and grants.
3. Run application static checks (`npm ci`, `npm run lint`, `npm test`, and `npm run build`) if the project environment is available; none were run via GitHub tools here.
4. Exercise queries using anon/authenticated test identities and verify only public published content and a user’s own protected rows are readable. Use synthetic data only.
5. Resolve public event/ticket reads without exposing `payload` access codes, recover or specify the missing ticketing RPC contracts, and decide structured geography access.
6. Configure Auth and Storage manually in a disposable project and verify redirects, media upload, access restrictions, and admin role bootstrap. Do not use real users or credentials in test fixtures.

## Conclusion

The branch contains a repository-grounded draft foundation and reports, but the baseline has not been executed or parser-validated. The access gaps and sensitive event payload concern above are blockers for calling the full application schema compatible or safe to deploy. No remote migration, deployment, URL/key change, data migration, or merge occurred.
