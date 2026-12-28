#!/usr/bin/env bash
# Runs the migrations and the access tests on an empty Postgres database.
# Usage: PGHOST=... PGUSER=... PGDATABASE=... supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
sql() { psql --no-psqlrc --quiet --tuples-only --set ON_ERROR_STOP=1 --output /dev/null --file "$1"; }
sql tests/supabase_stub.sql
for migration in migrations/*.sql; do sql "$migration"; done
sql seed.sql
sql tests/access_rules.sql
echo "All access rules hold."
