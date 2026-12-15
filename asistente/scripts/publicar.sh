#!/bin/bash
# Publica el panel en Cloudflare. Lo corre el workflow de rkulys/unicogps-web (que tiene el token).
# Necesita: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID y, si está, ANTHROPIC_API_KEY.
# Se puede correr muchas veces: crea la base, el KV y las claves del panel y del calendario solo la primera vez.
# Las claves quedan en la base (tabla config), no en ningún repositorio; el link del panel se ve en el
# resumen de la ejecución en GitHub Actions (repositorio privado).
set -euo pipefail
cd "$(dirname "$0")/.."
export CI=true
# Corre wrangler; si falla, deja el error como anotación del job (se ve sin abrir el log).
w() {
  local out
  if ! out=$(npx wrangler "$@" 2>&1); then
    echo "$out" >&2
    echo "::error title=Falló: wrangler $1 $2::$(echo "$out" | grep -iv 'proxy' | grep -v '^\s*$' | tail -20 | sed 's/%/%25/g' | sed ':a;N;$!ba;s/\n/%0A/g')" >&2
    exit 1
  fi
  echo "$out"
}
DB=donandres-rentacar
KVN=donandres-documentos

# Wrangler puede imprimir un encabezado antes del JSON: se descarta todo lo anterior al "[".
solo_json() { sed -n '/^\[/,$p'; }
id_db() { w d1 list --json | solo_json | jq -r --arg n "$DB" '.[] | select(.name == $n) | .uuid'; }
id_kv() { w kv namespace list | solo_json | jq -r --arg n "$KVN" '.[] | select(.title == $n or (.title | endswith("-" + $n))) | .id' | head -1; }

ID=$(id_db); [ -n "$ID" ] || { w d1 create "$DB"; ID=$(id_db); }
KV=$(id_kv); [ -n "$KV" ] || { w kv namespace create "$KVN"; KV=$(id_kv); }
[ -n "$ID" ] && [ -n "$KV" ] || { echo "No se pudo crear la base o el KV"; exit 1; }
sed -i "s/REEMPLAZAR_CON_ID_DE_D1/$ID/; s/REEMPLAZAR_CON_ID_DE_KV/$KV/" wrangler.toml

w d1 execute "$DB" --remote --yes --file schema.sql
# Claves: se crean una sola vez y se guardan en la base.
clave() {
  local v
  v=$(w d1 execute "$DB" --remote --json --command "SELECT valor FROM config WHERE clave='$1'" | solo_json | jq -r '.[0].results[0].valor // empty')
  if [ -z "$v" ]; then
    v=$(openssl rand -hex 24)
    w d1 execute "$DB" --remote --yes --command "INSERT OR IGNORE INTO config (clave, valor) VALUES ('$1', '$v')" >/dev/null
  fi
  echo "::add-mask::$v" >&2
  echo "$v"
}
PANEL_TOKEN=$(clave panel_token)
CAL_TOKEN=$(clave cal_token)

w deploy
jq -n --arg p "$PANEL_TOKEN" --arg c "$CAL_TOKEN" --arg a "${ANTHROPIC_API_KEY:-}" \
  '{PANEL_TOKEN: $p, CAL_TOKEN: $c} + (if $a == "" then {} else {ANTHROPIC_API_KEY: $a} end)' | w secret bulk
[ -n "${ANTHROPIC_API_KEY:-}" ] || echo "::warning::Falta el secreto ANTHROPIC_API_KEY en GitHub: el panel anda, pero 'Generar respuesta' no."

URL=$(sed -n 's/^PUBLIC_URL = "\(.*\)"/\1/p' wrangler.toml)
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    echo "### Panel de Don Andrés Rent a Car"
    echo "- Panel (guardalo, entra sin pedir clave): $URL/panel?k=$PANEL_TOKEN"
    echo "- Calendario para suscribirse en el iPhone: $URL/cal/$CAL_TOKEN.ics"
  } >> "$GITHUB_STEP_SUMMARY"
fi
