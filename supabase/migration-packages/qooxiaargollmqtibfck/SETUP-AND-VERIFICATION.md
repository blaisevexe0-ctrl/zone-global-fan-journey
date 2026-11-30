# Fresh-project setup and verification (owner-operated)

**Target reference:** `qooxiaargollmqtibfck`  
**Status:** review/test instructions only. No live project was contacted or modified.

## Migration order

For a newly created, confirmed-empty project only:

1. `supabase/migrations/20261126000000_zone_global_fan_journey_baseline.sql`
2. `supabase/migrations/20261126000001_zone_customer_ownership_policies.sql`
3. The six existing migrations in timestamp order, from `20261127075606_...sql` through `20261128011426_...sql`.

Do not apply these to an existing or unknown schema. The baseline intentionally creates no client grants and most tables have no client policies until later migrations. The owner policy migration adds own-row SELECT for ticket orders, reservation holds, notifications, and memberships. The chain is not a claim that every website feature is complete.

## Security behavior to verify

- Published/live announcement rows have a narrow public SELECT policy.
- There is **no public SELECT policy** for `tour_events` or `ticket_types`; event payload may contain presale/access-code configuration, and the current client query selects all columns. Tour/ticket browsing remains unavailable until a safe projection/RPC and compatible client query are separately designed and reviewed.
- The owner policy migration restricts four personal record tables to `user_id = auth.uid()`. It does not expose rows to anon. It does not establish admin ticketing-record reads or access for nullable-user ticket orders.
- `ticketing_records` has no owner policy and only the limited columns evidenced in existing SQL; do not enable its client access until its full contract is known.

## Safe review workflow

1. Owner confirms target project identity/state in the dashboard and takes an approved backup if it contains data. Do not assume it is empty.
2. Review `MISSING-DEPENDENCIES.md` and `BASELINE-REVIEW.md`, especially public tour data and undocumented RPCs.
3. In a disposable local Supabase/Postgres environment only, parse/apply the full migration sequence in order. Never use `db push`, `db reset`, migration repair, or deployment against production as part of this review.
4. Inspect the final catalog and run synthetic authorization checks as anon, row owner, non-owner, and admin. Test that payload codes, other customers' orders, holds, notifications, and memberships are not readable. Verify expected owner read paths actually work.
5. Resolve failures and review every combined policy/grant, particularly `SECURITY DEFINER` functions, membership application updates, profile reads, and community reads.
6. Configure Auth provider/email confirmation/OAuth redirect allowlists and the `media` bucket (visibility, size/MIME limits, upload/read policies) manually in an approved test project. Never add private credentials to frontend code or repository files.
7. Obtain explicit owner approval before any target application. Keep website URL/keys unchanged until a separate approved cutover.

No local SQL parser/Postgres runtime, Supabase stack, shell, or app test runner is available to this session. Runtime validation, `npm run lint`, `npm test`, and `npm run build` have not been run.
