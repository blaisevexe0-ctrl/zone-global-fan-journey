# Baseline review and validation status

## Scope

Reviewed committed repository state for PR #2 on `new-supabase-baseline`. This review is repository-only: no database was contacted, no SQL was run against a remote project, production configuration was not changed, and no merge/deployment occurred.

## Resolved in the current branch

- Duplicate `zone_post_source` index definition was removed from the baseline. Existing migration `20261128010107_765f1a26-ef55-4f05-a248-d9749a8defc9.sql` remains the only creator; original migration files are unchanged.
- The baseline announcement SELECT policy permits only rows with `Status = 'Published'` and no future `published_at`, matching the public query filter.
- A new migration, `20261126000001_zone_customer_ownership_policies.sql`, grants owner-only authenticated SELECT policies on `ticket_orders`, `reservation_holds`, `notifications`, and `memberships`. It uses `user_id = auth.uid()` and does not introduce admin-helper dependencies before `is_admin()` exists.
- No public policy was added for tours or ticket types. Their current client query selects entire rows and event `payload` carries sales/presale configuration that may include codes. Safe public tour/ticket reading remains unresolved rather than risking disclosure.
- Auth and Storage setup remains manual as requested; no missing RPC implementation was fabricated.

## Remaining compatibility/security blockers

1. Public tour/event/ticket browsing is not available through RLS. The present select-all client query is incompatible with exposing rows containing sensitive payloads. Design a restricted projection or safe RPC and corresponding client change in separately reviewed work.
2. Owner reads for four account tables are now represented, but complete ticket wallet/checkout behavior depends on missing ticketing RPCs and the undocumented full `ticketing_records` shape. Nullable ticket-order `user_id` rows have no owner read path.
3. Admin access/read paths for ticketing records and customer records are not fully established by generated types or current query code. Do not broaden RLS to fix these unknowns.
4. The six types-only RPCs and their database signatures/security/behavior remain unknown: `is_super_admin`, `ticketing_action`, `ticketing_admin`, `ticketing_notify`, `ticketing_snapshot`, `ticketing_staff`.
5. Generated types list tour geography, but no public policies or confirmed application query contract for those tables exists; event rows use free-text location and lack geography FKs.
6. Existing chain-wide RLS still needs review, including broad authenticated profile reads, anonymous comment/like reads, membership application UPDATE privileges, and all `SECURITY DEFINER` function grants/search paths.
7. `media` bucket configuration and Auth providers/redirects require dashboard work; their settings are not created by this branch.

## Validation actually performed

- Inspected latest branch baseline, all relevant legacy migration code, generated type evidence, RPC declarations, query references, notification/account wrappers, and prior review reports.
- Verified in the diff that the baseline index definition is absent and that the new ownership migration is timestamped after the baseline and before the six legacy migrations.
- No local working tree, shell, PostgreSQL, Supabase local stack, SQL parser, TypeScript build, lint, or test runner is available through the current tools. Therefore syntax/runtime/full-chain validation and `npm run lint`, `npm test`, `npm run build` were **not run** and are not claimed to pass.

## Required before apply

Apply nothing to production until a disposable local Supabase/Postgres environment has run the full ordered migration chain and verified RLS with synthetic anon, owner, non-owner, and admin identities. Resolve the public tour data contract and missing RPC definitions first. Then complete dashboard Auth/Storage configuration in an approved test project. The target's state remains unverified; this package must only be treated as a fresh-project draft, not an already configured database.
