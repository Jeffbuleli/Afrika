#!/usr/bin/env bash
# Apply Cloudflare Free-plan hardening for Africa Insight (WAF custom + rate limit).
#
# Token scopes: Zone → WAF Edit, Zone Read for africa-insight.org
#
# Usage:
#   export CLOUDFLARE_API_TOKEN='…'
#   bash ops/vps/cf-africa-insight-security.sh
#
# Idempotent: replaces rules with matching descriptions.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TOKEN="${CLOUDFLARE_API_TOKEN:-${CF_API_TOKEN:-}}"
if [[ -z "${TOKEN}" ]] && [[ -f "${ROOT}/../McBuleliP2P/.env" ]]; then
  # shellcheck disable=SC1091
  TOKEN="$(python3 - <<'PY'
import re
from pathlib import Path
p = Path("/Users/mac/Documents/McBuleliP2P/.env")
if not p.is_file():
    raise SystemExit(0)
text = p.read_text()
for key in ("CLOUDFLARE_API_TOKEN", "CF_API_TOKEN", "Token_DNS"):
    m = re.search(rf"^{re.escape(key)}=(.+)$", text, re.M)
    if m:
        v = m.group(1).strip().strip('"').strip("'")
        if v and not v.startswith("#"):
            print(v)
            break
PY
)"
fi

if [[ -z "${TOKEN}" ]]; then
  echo "ERROR: set CLOUDFLARE_API_TOKEN (Zone WAF Edit + Zone Read on africa-insight.org)" >&2
  exit 1
fi

ZONE_NAME="${CF_ZONE_NAME:-africa-insight.org}"

cf() {
  local method="$1" path="$2"
  shift 2
  curl -sS -X "$method" "https://api.cloudflare.com/client/v4${path}" \
    -H "Authorization: Bearer ${TOKEN}" \
    -H "Content-Type: application/json" \
    "$@"
}

echo "==> Verify token"
VERIFY="$(cf GET /user/tokens/verify)"
echo "$VERIFY" | python3 -c 'import sys,json; d=json.load(sys.stdin); assert d.get("success"), d; print("token:", d["result"]["status"])'

echo "==> Resolve zone ${ZONE_NAME}"
ZONE_JSON="$(cf GET "/zones?name=${ZONE_NAME}")"
ZONE_ID="$(echo "$ZONE_JSON" | python3 -c 'import sys,json; r=json.load(sys.stdin)["result"]; assert r, "zone not found"; print(r[0]["id"])')"
echo "zone_id=${ZONE_ID}"

upsert_phase_rules() {
  local phase="$1"
  local rules_json="$2"
  local ruleset_name="$3"

  ENTRY="$(cf GET "/zones/${ZONE_ID}/rulesets/phases/${phase}/entrypoint" 2>/dev/null || true)"
  ENTRY_ID="$(echo "$ENTRY" | python3 -c 'import sys,json
try:
  d=json.load(sys.stdin)
except Exception:
  d={}
print((d.get("result") or {}).get("id") or "")' 2>/dev/null || true)"

  MERGED="$(python3 - <<PY
import json
entry_raw = '''${ENTRY}'''
rules_patch = json.loads('''${rules_json}''')
try:
  entry = json.loads(entry_raw)
except Exception:
  entry = {}
rules = list((entry.get("result") or {}).get("rules") or [])
descs = {r["description"] for r in rules_patch}
out = [r for r in rules if r.get("description") not in descs]
for r in rules_patch:
  for existing in rules:
    if existing.get("description") == r.get("description") and existing.get("id"):
      r["id"] = existing["id"]
  out.append(r)
print(json.dumps({"rules": out}))
PY
)"

  if [[ -n "${ENTRY_ID}" ]]; then
    echo "==> PUT ${phase} ruleset ${ENTRY_ID}"
    RESP="$(cf PUT "/zones/${ZONE_ID}/rulesets/${ENTRY_ID}" --data "$MERGED")"
  else
    echo "==> POST ${phase} entrypoint ruleset"
    BODY="$(python3 - <<PY
import json
body=json.loads('''${MERGED}''')
body.update({
  "name": "${ruleset_name}",
  "kind": "zone",
  "phase": "${phase}",
})
print(json.dumps(body))
PY
)"
    RESP="$(cf POST "/zones/${ZONE_ID}/rulesets" --data "$BODY")"
  fi
  echo "$RESP" | python3 -c 'import sys,json; d=json.load(sys.stdin); print(json.dumps(d, indent=2)[:2500]); assert d.get("success"), d'
}

CUSTOM_RULES="$(python3 - <<'PY'
import json
rules = [
  {
    "description": "Africa Insight — challenge rédaction /admin",
    "expression": (
      '(starts_with(http.request.uri.path, "/admin")) or '
      '(http.request.uri.path eq "/api/admin/login") or '
      '(http.request.uri.path eq "/api/admin/csrf")'
    ),
    "action": "managed_challenge",
  },
  {
    "description": "Africa Insight — block common CMS/env scans",
    "expression": (
      '(http.request.uri.path contains "/wp-admin") or '
      '(http.request.uri.path contains "/wp-login") or '
      '(http.request.uri.path contains "/.env") or '
      '(http.request.uri.path contains "/xmlrpc.php")'
    ),
    "action": "block",
  },
  {
    "description": "Africa Insight — block empty UA on admin login API",
    "expression": (
      '(http.request.uri.path eq "/api/admin/login") and '
      '(http.request.method eq "POST") and '
      '(http.user_agent eq "")'
    ),
    "action": "block",
  },
]
print(json.dumps(rules))
PY
)"

echo "==> Custom firewall rules (http_request_firewall_custom)"
upsert_phase_rules "http_request_firewall_custom" "$CUSTOM_RULES" "Africa Insight custom WAF"

# Free plan: counting period and block duration max 10s
RATELIMIT_RULES="$(python3 - <<'PY'
import json
rules = [
  {
    "description": "Africa Insight — login API burst (Free 10s window)",
    "expression": (
      '(http.request.uri.path eq "/api/admin/login") and '
      '(http.request.method eq "POST")'
    ),
    "action": "block",
    "ratelimit": {
      "characteristics": ["ip.src", "cf.colo.id"],
      "period": 10,
      "requests_per_period": 8,
      "mitigation_timeout": 10,
    },
  },
]
print(json.dumps(rules))
PY
)"

echo "==> Rate limiting (http_ratelimit) — uses 1 of 1 Free rule slot if empty"
upsert_phase_rules "http_ratelimit" "$RATELIMIT_RULES" "Africa Insight rate limits"

echo
echo "OK — verify challenge on: curl -sI https://www.africa-insight.org/admin/login | head -20"
echo "Expected: cf-mitigated or 403 challenge flow when scripted; browser passes challenge."