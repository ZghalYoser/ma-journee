#!/usr/bin/env bash
# Lance les deux fonctions Edge avec Deno contre la pile de test.
set -e; cd "$(dirname "$0")/.."; DENO=${DENO:-/home/claude/npmx/node_modules/.bin/deno}
pkill -f 'deno.*functions/' 2>/dev/null || true
export SUPABASE_URL=http://localhost:54321 SUPABASE_ANON_KEY=anon-test DENO_TLS_CA_STORE=system NODE_EXTRA_CA_CERTS=${NODE_EXTRA_CA_CERTS:-}
export SUPABASE_SERVICE_ROLE_KEY=$(node -e "console.log(require('jsonwebtoken').sign({role:'service_role',iss:'test'},'dear-me-secret-de-test-uniquement-32c',{expiresIn:'10y'}))")
mkdir -p /tmp/fn && cp -r supabase/functions /tmp/fn/
export NO_PROXY=localhost,127.0.0.1 TEST_MODE=1
LOCAL_PORT=8001 WEATHER_BASE_URL=http://localhost:8099 nohup $DENO run -A --no-config --node-modules-dir=none /tmp/fn/functions/weather/index.ts >/tmp/fn-weather.log 2>&1 &
NODE_TLS_REJECT_UNAUTHORIZED=0 LOCAL_PORT=8002 nohup $DENO run -A --unsafely-ignore-certificate-errors=localhost --no-config --node-modules-dir=none /tmp/fn/functions/send-reminders/index.ts >/tmp/fn-rem.log 2>&1 &
for i in $(seq 40); do curl -s -o /dev/null http://localhost:8001 && curl -s -o /dev/null http://localhost:8002 && echo "fonctions prêtes" && exit 0; sleep 1; done; tail -5 /tmp/fn-weather.log /tmp/fn-rem.log; exit 1
