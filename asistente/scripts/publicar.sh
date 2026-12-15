#!/bin/bash
# Publica el panel en Cloudflare. Lo corre el workflow de rkulys/unicogps-web (que tiene el token).
# Necesita: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, PANEL_TOKEN, CAL_TOKEN y, si está, ANTHROPIC_API_KEY.
# Se puede correr muchas veces: crea la base y el KV solo la primera vez.
set -euo pipefail
cd "$(dirname "$0")/.."
export CI=true
DB=donandres-rentacar
KVN=donandres-documentos

# Wrangler puede imprimir un encabezado antes del JSON: se descarta todo lo anterior al "[".
solo_json() { sed -n '/^\[/,$p'; }
id_db() { npx wrangler d1 list --json | solo_json | jq -r --arg n "$DB" '.[] | select(.name == $n) | .uuid'; }
id_kv() { npx wrangler kv namespace list | solo_json | jq -r --arg n "$KVN" '.[] | select(.title == $n or (.title | endswith("-" + $n))) | .id' | head -1; }

ID=$(id_db); [ -n "$ID" ] || { npx wrangler d1 create "$DB"; ID=$(id_db); }
KV=$(id_kv); [ -n "$KV" ] || { npx wrangler kv namespace create "$KVN"; KV=$(id_kv); }
[ -n "$ID" ] && [ -n "$KV" ] || { echo "No se pudo crear la base o el KV"; exit 1; }
sed -i "s/REEMPLAZAR_CON_ID_DE_D1/$ID/; s/REEMPLAZAR_CON_ID_DE_KV/$KV/" wrangler.toml

npx wrangler d1 execute "$DB" --remote --yes --file schema.sql
npx wrangler deploy
jq -n --arg p "$PANEL_TOKEN" --arg c "$CAL_TOKEN" --arg a "${ANTHROPIC_API_KEY:-}" \
  '{PANEL_TOKEN: $p, CAL_TOKEN: $c} + (if $a == "" then {} else {ANTHROPIC_API_KEY: $a} end)' | npx wrangler secret bulk
[ -n "${ANTHROPIC_API_KEY:-}" ] || echo "::warning::Falta el secreto ANTHROPIC_API_KEY en GitHub: el panel anda, pero 'Generar respuesta' no."
