#!/usr/bin/env bash
# Safe local preflight only. This script NEVER connects to Supabase, executes SQL,
# creates a dump, or reads credentials. Review versions against the project's
# Dashboard PostgreSQL version and current official Supabase backup docs first.
set -u

status=0

report_command() {
  local label="$1"
  shift
  printf '\n== %s ==\n' "$label"
  if command -v "$1" >/dev/null 2>&1; then
    "$@" || status=1
  else
    printf 'NOT INSTALLED: %s\n' "$1"
    status=1
  fi
}

report_command 'Supabase CLI version' supabase --version
report_command 'Supabase db dump options (help only)' supabase db dump --help
report_command 'Docker client/server versions' docker version
report_command 'PostgreSQL client version' psql --version

cat <<'EOF'

Preflight only: no project connection, credentials, SQL, or export was used.
Before dumping, verify the project PostgreSQL major version in the Dashboard,
confirm these tools/options are supported by the current official Supabase
backup/restore documentation, and obtain owner authorization. Stop if uncertain.
See database-backup/LIVE_BACKUP_CHECKLIST.md.
EOF

exit "$status"
