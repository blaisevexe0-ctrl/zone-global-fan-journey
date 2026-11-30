# Fresh-project setup and verification (owner-operated)

**Target reference:** `qooxiaargollmqtibfck`  
**Status:** review/test instructions only. Never run these against production without owner approval. No remote project was contacted in preparing this document.

## Migration order

For a newly created, confirmed-empty project only:

1. `supabase/migrations/20261126000000_zone_global_fan_journey_baseline.sql`
2. The six existing migration files in timestamp order, from `20261127075606_...sql` through `20261128011426_...sql`.

Do not apply the baseline to a project with existing objects. Do not run only the baseline and claim the application is ready: it deliberately installs no client grants/policies, and the later migrations supply much of the feature schema/security. Do not modify or skip existing migrations to force a pass.

## Safe review workflow

1. Owner verifies the target project reference in the dashboard and confirms its state. Take an approved backup/snapshot if the target has data.
2. Review this baseline and `MISSING-DEPENDENCIES.md`. Resolve whether the partial `ticketing_records` dependency is adequate and decide what to do about undeclared RPCs.
3. Test in a disposable local Supabase stack or throwaway project first. Keep service credentials local and private. Use only a local test DB for the full migration sequence; inspect failures and schema output. Do not run `db push`, `db reset`, migration repair, or deployment against production as part of this package review.
4. Validate the final state: tables/columns, foreign keys, indexes, constraints, types, function signatures/bodies/security settings, triggers, RLS enabled flags and policies, grants, Storage bucket/policies, and local migration history.
5. Obtain explicit owner approval before any target migration application. Configure Auth OAuth/email providers and redirect URLs in the dashboard; configure the `media` Storage bucket/policies after deciding visibility/limits/MIME types.
6. Keep application project URL and keys unchanged until a separate approved cutover after testing. No live data is included; plan content/user/media recreation separately.

## Static checks performed for this package

The package author inspected repository migrations and generated database types for the prerequisite columns and dependencies. A SQL parser/temporary Postgres was not available through the repository tools in this session; therefore syntax/runtime validation remains a required owner-side local test, not claimed complete.
