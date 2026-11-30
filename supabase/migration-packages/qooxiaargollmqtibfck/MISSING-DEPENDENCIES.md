# Missing dependencies and security review

## Scope and status

This report reflects repository evidence only. The original project is treated as inaccessible; no live schema or records are assumed. No migration was executed, no remote database was accessed, and application connection configuration was not changed.

The new baseline migration is timestamped before the existing six incremental migrations. It creates prerequisite tables/columns and enables RLS with no client grants/policies, so access remains denied until the following checked-in migrations create their policies and grants. This branch is a fresh-project preparation; it is not evidence that the remote target is empty or compatible.

## Unresolved / unsupported details

- `ticketing_records` is only used by a migration to inspect `kind`, `event_id`, and `payload`. No primary key, other columns, ownership model, or write behavior is established. The baseline intentionally creates only these observed columns, with RLS enabled and no client permissions. Confirm this is adequate before enabling ticketing.
- `tour_events` generated types and admin code show text `country`, `city`, and `venue`; structured geography tables/types separately show `tour_countries -> tour_cities -> tour_venues`. No event foreign keys to those tables are declared by generated types, so none were added.
- Many user UUID fields have no declared auth.users relationship in generated types. The baseline does not invent those foreign keys.
- `releases.artist_id` is a bigint in migrations, but the original migration omitted an FK; none is added.
- Generated types declare `is_super_admin`, `ticketing_action`, `ticketing_admin`, `ticketing_notify`, `ticketing_snapshot`, and `ticketing_staff`; their implementations are absent from checked-in migrations and cannot be reconstructed from type signatures alone.
- The separate `docs/supabase-super-admin-trigger.sql` is manual-review-only. It alters `auth.users` triggers and backfills allowlisted roles. It is not automatically included.
- Supabase Auth provider and redirect configuration is dashboard-managed. Google OAuth credentials/provider state are unknown.
- Storage `media` bucket setup (visibility, limits, allowed MIME types) is absent. Existing migration adds an admin policy on `storage.objects` only; bucket contents are not recovered.
- No payment provider/webhook configuration or complete payment workflow is defined by this schema package.
- No original data, auth users, role assignments, content, inventory, ticketing records, or Storage objects are included.

## Security review findings

- Baseline tables start with RLS enabled and no grants. Existing migrations later add access. Review the final combined policy behavior before use; PostgreSQL permissive policies combine with OR.
- Existing migration grants/policies include broad authenticated profile reads and anonymous comment/like reads. Confirm these are intended and do not expose private profile or community data.
- Existing migration allows authenticated membership applicants to update their row according to an admin-only UPDATE policy in RLS, but grants UPDATE to authenticated; inspect exact composed policies and column grants for privilege leaks.
- Existing app RPCs use SECURITY DEFINER for privileged workflows. Preserve fixed `search_path`, explicit EXECUTE grants/revokes, and authenticated/administrator checks; review all functions before application.
- Do not install the manual auth trigger without owner review of existing target auth.users triggers and role records. Do not store service-role credentials in client code.

## Required owner decisions

1. Confirm the target project is a fresh project or provide a schema-only target inventory before applying anything.
2. Confirm ticketing-record shape and remaining RPC definitions from a trusted source, or explicitly approve ticketing as unavailable until specified.
3. Configure Auth providers/redirect URLs and Storage bucket through dashboard procedures after schema review.
4. Review final RLS/grants across the baseline plus all six existing migrations. Do not assume the baseline’s initial deny state remains the final state.
5. Plan any data recreation/import separately; the original project is inaccessible and repository files cannot restore its rows or media.
