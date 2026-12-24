#!/usr/bin/env bash
# Rebuilds a throwaway local database and applies the repository SQL in order.
# Usage: tests/db/run.sh   (needs a local Postgres; PGHOST/PGPORT/PGUSER env respected)
# First the feature checks (test-*.sql) on apply-order.txt, then the checks of the database as it
# is today (latest/*.sql) on a second copy that also has apply-order-latest.txt.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=${TEST_DB:-souq_test}
export PGHOST=${PGHOST:-/tmp} PGPORT=${PGPORT:-5433} PGUSER=${PGUSER:-postgres}
run(){ echo "== $1"; psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$1" >/dev/null; }
check(){ echo "== TEST $1"; psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$1"; }
build(){
 psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
 run tests/db/00-supabase-stub.sql
 run tests/db/01-core-schema.sql
 for f in $(cat tests/db/apply-order.txt); do run "$f"; done
}
build
for f in tests/db/test-*.sql; do [ -e "$f" ] && check "$f"; done
DB=${DB}_latest
build
# A migration is applied in one piece, exactly as on the live database.
for f in $(cat tests/db/apply-order-latest.txt); do echo "== $f"; psql -q -1 -v ON_ERROR_STOP=1 -d "$DB" -f "$f" >/dev/null; done
# The checks create small helper functions; on the site a new function starts closed.
psql -q -d "$DB" -c "alter default privileges grant execute on functions to public"
for f in tests/db/latest/*.sql; do [ -e "$f" ] && check "$f"; done
echo "ALL DATABASE CHECKS PASSED"
