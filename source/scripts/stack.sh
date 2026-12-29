#!/usr/bin/env bash
# Backend de test local : vrai Postgres + vrai GoTrue (Auth Supabase) + vrai PostgREST derrière une passerelle.
# STACK doit contenir les binaires `postgrest` et `auth/gotrue` (voir docs/TESTS.md).
set -euo pipefail
STACK=${STACK:-/home/claude/stack}; ROOT=$(cd "$(dirname "$0")/.." && pwd); PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}
D=/tmp/dearme-pg; SECRET=dear-me-secret-de-test-uniquement-32c; export PGHOST=/tmp PGPORT=55432 PGUSER=postgres
pkill -f 'dearme-gateway' 2>/dev/null || true; pkill -x gotrue 2>/dev/null || true; pkill -x postgrest 2>/dev/null || true
id pgtest >/dev/null 2>&1 || useradd -m pgtest
[ -d $D ] && su pgtest -c "$PGBIN/pg_ctl -D $D stop -m immediate" >/dev/null 2>&1 || true
rm -rf $D; install -d -o pgtest $D
su pgtest -c "$PGBIN/initdb -D $D -U postgres -A trust >/dev/null && $PGBIN/pg_ctl -D $D -o '-p 55432 -k /tmp' -l /tmp/dearme-pg.log -w start >/dev/null"
psql -q -v ON_ERROR_STOP=1 <<'SQL'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;
create role supabase_auth_admin login createrole; create schema auth authorization supabase_auth_admin; grant usage on schema auth to anon, authenticated, service_role;
alter role supabase_auth_admin set search_path = auth; grant all on database postgres to supabase_auth_admin;
create schema extensions; grant usage on schema public to anon, authenticated, service_role;
create schema storage; grant usage on schema storage to authenticated;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(bucket_id text, name text); alter table storage.objects enable row level security; grant all on storage.objects to authenticated;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$;
SQL
cd "$STACK/auth"
export GOTRUE_DB_DRIVER=postgres DATABASE_URL="postgres://supabase_auth_admin@localhost:55432/postgres?sslmode=disable" GOTRUE_DB_MIGRATIONS_PATH=$STACK/auth/migrations
export GOTRUE_SITE_URL=http://localhost:4173 API_EXTERNAL_URL=http://localhost:54321/auth/v1 GOTRUE_API_HOST=127.0.0.1 PORT=9999 GOTRUE_JWT_SECRET=$SECRET GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated GOTRUE_JWT_ADMIN_ROLES=service_role
export GOTRUE_DISABLE_SIGNUP=true GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_MAILER_AUTOCONFIRM=true GOTRUE_SMTP_HOST=127.0.0.1 GOTRUE_SMTP_PORT=2525 GOTRUE_SMTP_ADMIN_EMAIL=dearme@test.local GOTRUE_SMTP_MAX_FREQUENCY=1s GOTRUE_URI_ALLOW_LIST='http://localhost:4173/**' GOTRUE_LOG_LEVEL=warn
./gotrue migrate >/tmp/dearme-auth.log 2>&1
cd "$ROOT"; for f in supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -f "$f"; done
(cd "$STACK/auth"; nohup ./gotrue >>/tmp/dearme-auth.log 2>&1 &)
PGRST_DB_URI="postgres://authenticator@localhost:55432/postgres" PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon PGRST_JWT_SECRET=$SECRET PGRST_SERVER_PORT=3000 nohup "$STACK/postgrest" >/tmp/dearme-rest.log 2>&1 &
STACK_SECRET=$SECRET nohup node "$ROOT/scripts/gateway.mjs" dearme-gateway >/tmp/dearme-gw.log 2>&1 &
sleep 2; curl -sf http://127.0.0.1:54321/auth/v1/health && echo " stack prête"
