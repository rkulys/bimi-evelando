import type { Env } from './db';

// Funciona con la Cloud API de Meta directa o con 360dialog (mismo formato de mensajes).
function base(env: Env) {
  if (env.WA_API_BASE) return env.WA_API_BASE.replace(/\/$/, '');
  return env.WA_PROVIDER === '360dialog' ? 'https://waba-v2.360dialog.io' : `https://graph.facebook.com/${env.GRAPH_VERSION || 'v23.0'}`;
}
function headers(env: Env): Record<string, string> {
  return env.WA_PROVIDER === '360dialog'
    ? { 'D360-API-KEY': env.WA_TOKEN ?? '', 'Content-Type': 'application/json' }
    : { Authorization: `Bearer ${env.WA_TOKEN}`, 'Content-Type': 'application/json' };
}
function urlMensajes(env: Env) {
  return env.WA_PROVIDER === '360dialog' ? `${base(env)}/messages` : `${base(env)}/${env.WA_PHONE_NUMBER_ID}/messages`;
}

async function enviar(env: Env, body: Record<string, unknown>) {
  const r = await fetch(urlMensajes(env), {
    method: 'POST', headers: headers(env),
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', ...body }),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`WhatsApp ${r.status}: ${txt.slice(0, 500)}`);
  return JSON.parse(txt || '{}');
}

export async function enviarTexto(env: Env, to: string, texto: string) {
  // WhatsApp corta en 4096 caracteres: partir si hace falta.
  const partes: string[] = [];
  let t = texto.trim();
  while (t.length > 4000) { const i = t.lastIndexOf('\n', 4000); partes.push(t.slice(0, i > 0 ? i : 4000)); t = t.slice(i > 0 ? i : 4000).trim(); }
  partes.push(t);
  for (const p of partes) if (p) await enviar(env, { to, type: 'text', text: { body: p, preview_url: false } });
}
export async function enviarDocumento(env: Env, to: string, link: string, filename: string, caption?: string) {
  await enviar(env, { to, type: 'document', document: { link, filename, ...(caption ? { caption } : {}) } });
}
export async function marcarLeido(env: Env, messageId: string) {
  try { await enviar(env, { status: 'read', message_id: messageId }); } catch { /* no importa */ }
}

export async function descargarMedia(env: Env, mediaId: string): Promise<{ bytes: ArrayBuffer; mime: string }> {
  const h = headers(env);
  delete h['Content-Type'];
  const info = await fetch(`${base(env)}/${mediaId}`, { headers: h });
  if (!info.ok) throw new Error(`media info ${info.status}`);
  const { url, mime_type } = await info.json<{ url: string; mime_type: string }>();
  let destino = url;
  if (env.WA_PROVIDER === '360dialog') { const u = new URL(url); destino = `${base(env)}${u.pathname}${u.search}`; }
  const r = await fetch(destino, { headers: h });
  if (!r.ok) throw new Error(`media ${r.status}`);
  return { bytes: await r.arrayBuffer(), mime: mime_type || r.headers.get('content-type') || 'application/octet-stream' };
}

// ---------- webhook ----------
export interface Entrante {
  tipo: 'mensaje';
  waId: string; nombre: string | null; msgId: string;
  kind: 'text' | 'image' | 'document' | 'audio' | 'otro';
  texto: string; mediaId?: string; mime?: string; filename?: string;
}
export interface Eco { tipo: 'eco'; waId: string; texto: string }

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export function leerWebhook(payload: Json): (Entrante | Eco)[] {
  const out: (Entrante | Eco)[] = [];
  for (const entry of payload?.entry ?? []) {
    for (const ch of entry?.changes ?? []) {
      const v = ch?.value ?? {};
      if (ch.field === 'messages') {
        const nombres = new Map<string, string>();
        for (const c of v.contacts ?? []) nombres.set(c.wa_id ?? c.user_id, c.profile?.name ?? null);
        for (const m of v.messages ?? []) {
          const waId = m.from ?? m.from_user_id;
          if (!waId) continue;
          const e: Entrante = { tipo: 'mensaje', waId, nombre: nombres.get(waId) ?? null, msgId: m.id, kind: 'otro', texto: '' };
          if (m.type === 'text') { e.kind = 'text'; e.texto = m.text?.body ?? ''; }
          else if (m.type === 'image') { e.kind = 'image'; e.mediaId = m.image?.id; e.mime = m.image?.mime_type; e.texto = m.image?.caption ?? ''; }
          else if (m.type === 'document') {
            e.kind = 'document'; e.mediaId = m.document?.id; e.mime = m.document?.mime_type;
            e.filename = m.document?.filename; e.texto = m.document?.caption ?? '';
          }
          else if (m.type === 'audio') { e.kind = 'audio'; }
          else if (m.type === 'button') { e.kind = 'text'; e.texto = m.button?.text ?? ''; }
          else if (m.type === 'interactive') { e.kind = 'text'; e.texto = m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? ''; }
          else if (m.type === 'location') { e.kind = 'text'; e.texto = `[Ubicación] ${m.location?.name ?? ''} ${m.location?.address ?? ''} (${m.location?.latitude}, ${m.location?.longitude})`; }
          else { e.texto = `[mensaje de tipo ${m.type}]`; }
          out.push(e);
        }
      } else if (ch.field === 'smb_message_echoes') {
        for (const m of v.message_echoes ?? []) {
          const waId = m.to ?? m.to_user_id;
          if (!waId) continue;
          const texto = m.type === 'text' ? m.text?.body ?? '' : `[${m.type}]`;
          out.push({ tipo: 'eco', waId, texto });
        }
      }
    }
  }
  return out;
}

export async function firmaValida(env: Env, cuerpo: string, firma: string | null): Promise<boolean> {
  if (!env.WA_APP_SECRET) return true; // 360dialog no firma: se protege con el token en la URL
  if (!firma?.startsWith('sha256=')) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.WA_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(cuerpo)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  const esperado = firma.slice(7);
  if (hex.length !== esperado.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ esperado.charCodeAt(i);
  return diff === 0;
}
