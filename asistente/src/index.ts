import { money, type Ajustes } from './config';
import {
  actualizarReserva, ahoraTxt, autos, chat, cotizaciones, ocupadas, guardarCotizacion, disponibilidad, documentosDe, guardarAjustes, leerAjustes, log, pausar, reserva,
  type Env, type Reserva,
  quitarAvisosDocs,
} from './db';
import { ahoraLocal, DAY, diaLocal, fmtLocal, humano, parseLocal } from './fechas';
import { agregarPago, quitarPago, registrarPago, aprobar, asegurarAuto, avisarDuena, crearReserva, enCopiloto, guardarDocumento, icsCliente, icsDuena, linkIcs, linkWa, senaRecibida, textoReserva, tokenIcs } from './negocio';
import { PANEL_HTML } from './panel';
import { guardarTokenWialon, peajesDe, wialonConectado } from './peajes';
import { servirAudio, servirMcp, waDe, type LlamarApi } from './mcp';
import { LOGO_PNG, LOGO_192, LOGO_512 } from './logo';
import { cotizar, extension, problemaDias } from './precio';
import { barriosPublicos, cotizarPublico, eventoPublico, resumenVisitas } from './web';
import { enviarTexto, firmaValida, leerWebhook } from './whatsapp';
import { leerReservaPegada, revisarCompleta } from './agente';

export { Chat } from './chat';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
// Cabeceras para el panel y su API: no indexar, no guardar en caché, no meterlo en otra página.
const SEG: Record<string, string> = {
  'x-robots-tag': 'noindex, nofollow',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  'cache-control': 'no-store',
};
const conSeg = (r: Response) => { const h = new Headers(r.headers); for (const [k, v] of Object.entries(SEG)) if (k !== 'cache-control' || !h.has(k)) h.set(k, v); return new Response(r.body, { status: r.status, headers: h }); };
const png = (b64: string) => new Response(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
const igual = (a: string, b: string) => a.length === b.length && crypto.subtle.timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));

/** Datos de libreta cargados a mano: solo estos campos, como texto. */
function libretaDe(x: unknown): Record<string, string> {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, r: Record<string, string> = {};
  for (const k of ['cedula', 'departamento', 'pais', 'categoria', 'vencimiento', 'fecha_nacimiento']) if (o[k]) r[k] = String(o[k]).trim().slice(0, 60);
  // Conductores adicionales: nombre + los mismos datos de libreta.
  if (Array.isArray(o.adicionales)) {
    const ad = (o.adicionales as unknown[]).slice(0, 4).map((x) => {
      const a = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, s: Record<string, string> = {};
      for (const k of ['nombre', 'cedula', 'departamento', 'pais', 'categoria', 'vencimiento', 'fecha_nacimiento']) if (a[k]) s[k] = String(a[k]).trim().slice(0, 80);
      return s;
    }).filter((a) => a.nombre || a.cedula);
    if (ad.length) (r as Record<string, unknown>).adicionales = ad;
  }
  return r;
}
function chatStub(env: Env, waId: string) {
  return env.CHAT.get(env.CHAT.idFromName(waId)) as unknown as {
    recibir(ev: unknown): Promise<void>; reiniciar(): Promise<void>;
    exportar(): Promise<{ historial: string[]; notas: string[]; meta: [string, string][] }>; importar(d: { historial: string[]; notas: string[]; meta: [string, string][] }): Promise<void>; enviado(waId: string, texto: string): Promise<void>;
    borrador(waId: string, texto: string, docs: { id: string; url: string; mime: string }[], capturas?: string[]): Promise<{ texto?: string; notas?: string; derivado?: boolean; error?: string }>;
  };
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const base = (env.BASE_PATH || '').replace(/\/$/, '');
    if (base && !url.pathname.startsWith(base)) return new Response('no', { status: 404 });
    const p = url.pathname.slice(base.length) || '/';
    if (base) url.pathname = p;

    // ---------- WhatsApp ----------
    if (p.startsWith('/webhook/')) {
      if (!env.WA_VERIFY_TOKEN || !igual(p.slice(9), env.WA_VERIFY_TOKEN)) return new Response('no', { status: 403 });
      if (req.method === 'GET') {
        if (url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === env.WA_VERIFY_TOKEN)
          return new Response(url.searchParams.get('hub.challenge') ?? '');
        return new Response('ok');
      }
      const cuerpo = await req.text();
      if (!(await firmaValida(env, cuerpo, req.headers.get('x-hub-signature-256')))) return new Response('firma', { status: 401 });
      let payload;
      try { payload = JSON.parse(cuerpo); } catch { return new Response('json', { status: 400 }); }
      for (const ev of leerWebhook(payload)) ctx.waitUntil(chatStub(env, ev.waId).recibir(ev));
      return new Response('ok');
    }

    // ---------- archivos públicos con firma ----------
    let m = /^\/media\/([\w-]+)\/([0-9a-f]+)$/.exec(p);
    if (m) {
      if (!igual(m[2], await tokenIcs(env, m[1]))) return new Response('no', { status: 403 });
      return servirDoc(env, m[1]);
    }
    // Capturas de la conversación (copiloto): viven 4 días en el KV y se borran solas.
    m = /^\/cap\/(c[\w]+)\/([0-9a-f]+)$/.exec(p);
    if (m) {
      if (!igual(m[2], await tokenIcs(env, m[1]))) return new Response('no', { status: 403 });
      const o = await env.DOCS.getWithMetadata<{ mime: string }>(`cap/${m[1]}`, 'arrayBuffer');
      if (!o.value) return new Response('no', { status: 404 });
      return new Response(o.value, { headers: { 'content-type': o.metadata?.mime || 'image/jpeg', 'cache-control': 'private, max-age=3600' } });
    }
    m = /^\/ics\/([\w-]+)\/([0-9a-f]+)\.ics$/.exec(p);
    if (m) {
      if (!igual(m[2], await tokenIcs(env, m[1]))) return new Response('no', { status: 403 });
      const r = await reserva(env, m[1]);
      if (!r) return new Response('no', { status: 404 });
      return new Response(await icsCliente(env, r), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="Reserva.ics"' } });
    }
    m = /^\/cal\/([\w-]+)\.ics$/.exec(p);
    if (m) {
      if (!igual(m[1], env.CAL_TOKEN)) return new Response('no', { status: 403 });
      return new Response(await icsDuena(env), { headers: { 'content-type': 'text/calendar; charset=utf-8' } });
    }

    // ---------- cotizador público (donandresrentacar.com) ----------
    // Lo llama el worker de la web por service binding: no tiene clave. Solo da el total y qué
    // modelos están libres (nunca ids de autos, reservas ni datos de clientes). Queda en Cotizaciones
    // del panel como «Web». Ver src/web.ts.
    if (p === '/publico/cotizar' && req.method === 'POST') return json(...(await cotizarPublico(env, await req.json<Record<string, unknown>>().catch(() => ({})), req)));
    if (p === '/publico/barrios') return json(await barriosPublicos(env));
    if (p === '/publico/evento' && req.method === 'POST') return json(...(await eventoPublico(env, req, await req.json<Record<string, unknown>>().catch(() => ({})))));

    // ---------- panel ----------
    if (p === '/logo.png') return png(LOGO_PNG);
    if (p === '/icono-192.png') return png(LOGO_192);
    if (p === '/icono-512.png') return png(LOGO_512);
    if (p === '/manifest.webmanifest') return conSeg(new Response(JSON.stringify({
      name: 'RENT098', short_name: 'RENT098', start_url: `${base}/panel`, scope: `${base}/`, display: 'standalone',
      background_color: '#f4f4f2', theme_color: '#ffffff', lang: 'es',
      icons: [{ src: `${base}/icono-192.png`, sizes: '192x192', type: 'image/png' }, { src: `${base}/icono-512.png`, sizes: '512x512', type: 'image/png' }],
    }), { headers: { 'content-type': 'application/manifest+json' } }));
    if (p === '/panel/' || p === '/panel/index.html') return Response.redirect(`${url.origin}${base}/panel`, 301);
    if (p === '/' || p === '/panel') return conSeg(new Response(PANEL_HTML.replace('const B=""', `const B=${JSON.stringify(base)}`), { headers: { 'content-type': 'text/html; charset=utf-8' } }));
    // Foto o PDF de un documento: link firmado que vence en 12 horas (la clave del panel nunca va en el link).
    m = /^\/vdoc\/([\w-]+)\/(\d+)\/([0-9a-f]+)$/.exec(p);
    if (m) {
      if (+m[2] < Date.now() / 1000 || !igual(m[3], await tokenIcs(env, `doc:${m[1]}:${m[2]}`))) return conSeg(new Response('El link venció: volvé a abrir la reserva en el panel.', { status: 403 }));
      const r = await servirDoc(env, m[1]);
      const h = new Headers(r.headers); h.set('cache-control', 'private, max-age=3600');
      return conSeg(new Response(r.body, { status: r.status, headers: h }));
    }
    // Conector MCP para Claude: /mcp/<token>. El token se crea en el panel y se puede cambiar (el viejo deja de andar).
    m = /^\/mcp\/([0-9a-f]{40,})(\/audio)?$/.exec(p);
    if (m) {
      const tok = (await env.DB.prepare(`SELECT valor FROM config WHERE clave='mcp_token'`).first<{ valor: string }>())?.valor;
      if (!tok || !igual(m[1], tok)) return new Response('no', { status: 403 });
      const llamar: LlamarApi = async (metodo, ruta, cuerpo) => {
        const u = new URL(`${url.origin}/api${ruta}`);
        const r = await api(new Request(u, { method: metodo, headers: { 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env, u, ctx);
        return { status: r.status, data: await r.json<Record<string, unknown>>().catch(() => ({})) };
      };
      if (m[2]) return servirAudio(req, env, url);
      return servirMcp(req, env, llamar);
    }
    if (p.startsWith('/api/')) {
      const k = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
      if (!env.PANEL_TOKEN || !igual(k, env.PANEL_TOKEN)) {
        // Freno a quien prueba claves: más de 10 errores en 15 minutos desde la misma IP lo bloquea un rato.
        const ip = req.headers.get('cf-connecting-ip') || 'x', rk = `rl:${ip}`;
        const n = +((await env.DOCS.get(rk)) || 0);
        if (n >= 10) return conSeg(json({ error: 'Demasiados intentos. Probá de nuevo en 15 minutos.' }, 429));
        if (k) ctx.waitUntil(env.DOCS.put(rk, String(n + 1), { expirationTtl: 900 }));
        return conSeg(json({ error: 'No autorizado' }, 401));
      }
      try { return conSeg(await api(req, env, url, ctx)); }
      catch (e) { return conSeg(json({ error: (e as Error).message }, 500)); }
    }
    return new Response('Don Andrés Rent a Car', { status: 404 });
  },

  async scheduled(ev: ScheduledController, env: Env) {
    // Seña que no llegó en el plazo: la reserva cae y el auto se libera.
    const ahora = fmtLocal(ahoraLocal());
    const sinSena = (await env.DB.prepare(`SELECT * FROM reservas WHERE estado='pendiente_sena' AND vence IS NOT NULL AND vence < ?1`)
      .bind(ahora).all<Reserva>()).results;
    for (const r of sinSena) {
      await actualizarReserva(env, r.id, { estado: 'vencida', vence: null });
      await avisarDuena(env, `⌛ ${r.nombre ?? r.wa_id} no pagó la seña a tiempo (${humano(parseLocal(r.inicio)!)}): el auto quedó libre. Si paga igual, marcá "Seña recibida" en el panel y se le asigna si sigue libre.`);
    }
    // 20:00 de Montevideo: resumen de mañana.
    const t = new Date(ev.scheduledTime);
    if (t.getUTCHours() === 23 && t.getUTCMinutes() < 5) {
      const man = diaLocal(ahoraLocal() + DAY);
      const lista = await autos(env);
      const rs = (await env.DB.prepare(`SELECT * FROM reservas WHERE estado IN ('confirmada','pendiente_aprobacion','pendiente_sena')
        AND (substr(inicio,1,10)=?1 OR substr(fin,1,10)=?1) ORDER BY inicio`).bind(man).all<Reserva>()).results;
      if (rs.length) {
        const lineas = rs.flatMap((r) => {
          const a = lista.find((x) => x.id === r.auto_id)?.nombre ?? '';
          const out: string[] = [];
          if (r.inicio.startsWith(man)) out.push(`🔑 ${r.inicio.slice(11)} entregar ${a} a ${r.nombre} – ${r.direccion}, ${r.barrio}`);
          if (r.fin.startsWith(man)) out.push(`↩️ ${r.fin.slice(11)} retirar ${a} de ${r.nombre} – ${r.direccion}, ${r.barrio}`);
          return out;
        });
        await avisarDuena(env, `📅 Mañana:\n${lineas.join('\n')}`);
      }
    }
  },
};

async function servirDoc(env: Env, id: string) {
  const d = await env.DB.prepare(`SELECT r2_key, mime FROM documentos WHERE id=?1`).bind(id).first<{ r2_key: string; mime: string }>();
  if (!d) return new Response('no', { status: 404 });
  const obj = await env.DOCS.get(d.r2_key, 'arrayBuffer');
  if (!obj) return new Response('no', { status: 404 });
  return new Response(obj, { headers: { 'content-type': d.mime, 'cache-control': 'private, max-age=3600' } });
}

async function api(req: Request, env: Env, url: URL, ctx: ExecutionContext): Promise<Response> {
  const p = url.pathname.slice(4); // sin "/api"
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const body: Record<string, any> = (req.method === 'POST' || req.method === 'PUT') && !/\/(subir|captura|pago\/qr)$/.test(p) ? await req.json<Record<string, any>>().catch(() => ({})) : {};
  const aj = await leerAjustes(env);
  let m: RegExpExecArray | null;

  if (p === '/resumen') {
    const vence = (Math.ceil(Date.now() / 21600000) + 1) * 21600; // mismo link por 6 h (las fotos quedan en caché), vale de 6 a 12 h
    const desde = fmtLocal(ahoraLocal() - DAY);
    const rs = (await env.DB.prepare(`SELECT * FROM reservas WHERE (estado IN ('pendiente_docs','pendiente_aprobacion','pendiente_sena','vencida','confirmada') AND fin >= ?1)
      OR actualizado >= ?1 ORDER BY inicio`).bind(desde).all<Reserva>()).results;
    const conDocs = await Promise.all(rs.map(async (r) => ({
      ...r,
      docs: await Promise.all((await documentosDe(env, '', r.id)).map(async (d) => ({ u: `/vdoc/${d.id}/${vence}/${await tokenIcs(env, `doc:${d.id}:${vence}`)}`, id: d.id, tipo: d.tipo, mime: d.mime, datos: d.datos, observaciones: d.observaciones, alertas: d.alertas }))),
      autoOcupado: ['pendiente_docs', 'pendiente_aprobacion', 'vencida'].includes(r.estado) ? !(await asegurarAuto(env, r)).ok : false,
      faltan: r.estado === 'pendiente_docs' && r.wa_id ? (await revisarCompleta(env, r.wa_id, r.id, false)).falta : [],
      pagos: (await env.DB.prepare(`SELECT id, monto, fecha, nota, medio, recargo FROM pagos WHERE reserva_id=?1 ORDER BY fecha`).bind(r.id).all()).results,
      ...Object.fromEntries((await env.DB.prepare(`SELECT tipo, ts FROM marcas WHERE reserva_id=?1`).bind(r.id).all<{ tipo: string; ts: string }>()).results.map((x) => [x.tipo, x.ts])),
    })));
    const chats = (await env.DB.prepare(`SELECT * FROM chats ORDER BY ultimo DESC LIMIT 300`).all()).results;
    // El aviso «📅 Mañana» de un día anterior ya habla de hoy (está en Hoy): no se muestra más.
    const hoyTxt = fmtLocal(ahoraLocal()).slice(0, 10);
    const avisos = ((await env.DB.prepare(`SELECT texto, ts FROM mensajes WHERE wa_id='duena' AND ts >= ?1 ORDER BY id DESC LIMIT 20`).bind(fmtLocal(ahoraLocal() - DAY)).all()).results as { texto: string; ts: string }[])
      .filter((a) => !(a.texto.startsWith('📅 Mañana') && a.ts.slice(0, 10) < hoyTxt));
    return json({ reservas: conDocs, chats, avisos, autos: await autos(env), ajustes: aj, ahora: fmtLocal(ahoraLocal()), calUrl: `${env.PUBLIC_URL}/cal/${env.CAL_TOKEN}.ics`, copiloto: enCopiloto(env), wialon: await wialonConectado(env) });
  }
  if ((m = /^\/doc\/([\w-]+)$/.exec(p))) return servirDoc(env, m[1]);

  // Peajes del GPS: GET los busca en Wialon; POST guarda lo que se le cobra al cliente.
  if ((m = /^\/reservas\/([\w-]+)\/peajes$/.exec(p))) {
    const r = await env.DB.prepare(`SELECT * FROM reservas WHERE id=?1`).bind(m[1]).first<Reserva>();
    if (!r) return json({ error: 'No existe la reserva' }, 404);
    if (req.method === 'POST') {
      const monto = Math.max(0, Math.round(Number(body.monto) || 0));
      await env.DB.prepare(`UPDATE reservas SET peajes=?2, peajes_det=?3, actualizado=?4 WHERE id=?1`).bind(r.id, monto, String(body.det ?? '').slice(0, 4000), fmtLocal(ahoraLocal())).run();
      return json({ ok: true });
    }
    try { return json(await peajesDe(env, r.auto_id, r.inicio, r.fin)); }
    catch (e) { return json({ error: (e as Error).message }, 400); }
  }
  if (p === '/wialon/token' && req.method === 'POST') {
    try { return json({ ok: true, usuario: await guardarTokenWialon(env, String(body.token ?? '').trim()) }); }
    catch { return json({ error: 'Wialon no aceptó la conexión. Probá de nuevo.' }, 400); }
  }
  // Auto entregado o recibido: lo saca de las tareas de Hoy. deshacer=true lo vuelve atrás.
  if ((m = /^\/reservas\/([\w-]+)\/revisado$/.exec(p)) && req.method === 'POST') return json({ ok: true, quitados: await quitarAvisosDocs(env, m[1]) });
  if ((m = /^\/reservas\/([\w-]+)\/marca$/.exec(p)) && req.method === 'POST') {
    const tipo = String(body.tipo ?? '');
    if (!['entregado', 'recibido'].includes(tipo)) return json({ error: 'Marca desconocida' }, 400);
    if (!(await reserva(env, m[1]))) return json({ error: 'No existe' }, 404);
    if (body.deshacer) await env.DB.prepare(`DELETE FROM marcas WHERE reserva_id=?1 AND tipo=?2`).bind(m[1], tipo).run();
    else await env.DB.prepare(`INSERT INTO marcas (reserva_id, tipo, ts) VALUES (?1, ?2, ?3) ON CONFLICT(reserva_id, tipo) DO UPDATE SET ts=excluded.ts`).bind(m[1], tipo, fmtLocal(ahoraLocal())).run();
    return json({ ok: true });
  }
  if ((m = /^\/reservas\/([\w-]+)\/pagos$/.exec(p)) && req.method === 'POST') return json(await agregarPago(env, m[1], Number(body.monto), String(body.medio ?? ''), Number(body.recargo ?? 0), String(body.nota ?? '')));
  if ((m = /^\/pagos\/([\w-]+)$/.exec(p)) && req.method === 'DELETE') return json(await quitarPago(env, m[1]));
  if ((m = /^\/reservas\/([\w-]+)\/pago$/.exec(p)) && req.method === 'POST') return json(await registrarPago(env, m[1], Number(body.monto), String(body.nota ?? '')));
  if ((m = /^\/reservas\/([\w-]+)\/(aprobar|rechazar|cancelar|texto|sena)$/.exec(p)) && req.method === 'POST') {
    const [, id, accion] = m;
    if (accion === 'aprobar') return json(await aprobar(env, id, url.searchParams.get('igual') === '1'));
    if (accion === 'sena') return json(await senaRecibida(env, id, url.searchParams.get('sin') === '1'));
    const r = await reserva(env, id);
    if (!r) return json({ error: 'No existe' }, 404);
    if (accion === 'texto') return json({ texto: `${await textoReserva(env, r)}\n\n📅 Agregá la entrega y la devolución a tu calendario: ${await linkIcs(env, r.id)}` });
    await actualizarReserva(env, id, { estado: accion === 'rechazar' ? 'rechazada' : 'cancelada', notas: `${r.notas ?? ''} ${body.motivo ?? ''}`.trim() });
    if (r.wa_id && body.mensaje) {
      if (enCopiloto(env)) return json({ ok: true, wa: linkWa(r.wa_id, String(body.mensaje)) });
      await enviarTexto(env, r.wa_id, String(body.mensaje));
      await log(env, r.wa_id, 'duena', String(body.mensaje));
    }
    if (r.wa_id) await pausar(env, r.wa_id, aj.pausaHorasSiIntervengo);
    return json({ ok: true });
  }
  if (p === '/pago/qr') {
    // Imagen del QR de cobro (Mercado Pago u otro). Solo desde el panel.
    if (req.method === 'POST') {
      const mime = (req.headers.get('x-mime') || 'image/jpeg').split(';')[0];
      if (!/^image\/(jpeg|png|webp)$/.test(mime)) return json({ error: 'Tiene que ser una imagen (JPG o PNG).' }, 400);
      const bytes = await req.arrayBuffer();
      if (bytes.byteLength > 5_000_000) return json({ error: 'La imagen es muy grande' }, 400);
      await env.DOCS.put('pago/qr', bytes, { metadata: { mime } });
      return json({ ok: true });
    }
    if (req.method === 'DELETE') { await env.DOCS.delete('pago/qr'); return json({ ok: true }); }
    const o = await env.DOCS.getWithMetadata<{ mime: string }>('pago/qr', 'arrayBuffer');
    if (!o.value) return new Response('', { status: 404 });
    return new Response(o.value, { headers: { 'content-type': o.metadata?.mime || 'image/jpeg', 'cache-control': 'private, max-age=300' } });
  }
  if (p === '/reservas/leer' && req.method === 'POST') {
    const texto = String(body.texto ?? '').trim();
    if (texto.length < 10) return json({ error: 'Pegá el texto de la reserva.' }, 400);
    const lista = (await autos(env)).map((a) => ({ id: a.id, nombre: a.nombre }));
    let r = null, fallo = '';
    try { r = await leerReservaPegada(env, texto, lista, fmtLocal(ahoraLocal()).slice(0, 10)); } catch (e) { fallo = (e as Error).message; console.log('leer reserva', fallo); }
    if (!r) return json({ error: 'No pude leer la reserva; completala a mano.', detalle: fallo.slice(0, 300) }, 500);
    if (r.auto_id && !lista.some((a) => a.id === r.auto_id)) r.auto_id = null;
    return json({ ok: true, reserva: r });
  }
  if (p === '/reservas' && req.method === 'POST') {
    const res = await crearReserva(env, {
      waId: body.telefono ? String(body.telefono).split('\n')[0].replace(/\D/g, '').replace(/^0?9/, '5989') : null,
      desde: body.desde, hasta: body.hasta, modelo: body.modelo, autoId: body.auto_id || null,
      nombre: body.nombre ?? '', telefono: body.telefono ?? null, edad: body.edad ? Number(body.edad) : null, antiguedad: body.antiguedad ? Number(body.antiguedad) : null, direccion: body.direccion ?? '', barrio: body.barrio ?? '',
      notas: body.notas ?? '', estado: 'confirmada', origen: 'manual', total: body.total ? Number(body.total) : null,
      libreta: libretaDe(body.libreta), sena: body.sena === '' || body.sena == null ? null : Number(body.sena),
    });
    // Una reserva cargada a mano con seña es porque ya la pagó.
    if (res.ok && res.reserva && Number(body.sena) > 0) {
      await actualizarReserva(env, res.reserva.id, { pagado: Number(body.sena), pago_nota: 'Seña' });
      res.reserva.pagado = Number(body.sena); res.reserva.pago_nota = 'Seña';
    }
    return json(res, res.ok ? 200 : 400);
  }
  // Extender un alquiler: preview=true solo calcula; si no, mueve la devolución y suma lo cobrado de más.
  if ((m = /^\/reservas\/([\w-]+)\/extender$/.exec(p)) && req.method === 'POST') {
    const r = await reserva(env, m[1]);
    if (!r) return json({ error: 'No existe' }, 404);
    const dias = Math.round(Number(body.dias));
    if (!(dias >= 1 && dias <= 60)) return json({ error: 'Poné cuántos días (1 a 60).' }, 400);
    const f = parseLocal(r.fin)!;
    const a = (await autos(env)).find((x) => x.id === r.auto_id);
    const e = extension(aj, f, dias, a?.modelo, { edad: r.edad, antiguedad: r.antiguedad });
    const choca = (await ocupadas(env, r.fin, fmtLocal(e.nuevoFin), r.id)).find((x) => x.auto_id === r.auto_id);
    const info = { nuevoFin: fmtLocal(e.nuevoFin), sugerido: e.sugerido, alquiler: e.alquiler, extraJoven: e.extraJoven, problema: e.problema,
      choca: choca ? `Ese auto ya está reservado desde ${choca.inicio.replace('T', ' ')} (${choca.nombre ?? ''}).` : null, totalActual: r.total ?? 0 };
    if (body.preview) return json(info);
    if (choca) return json({ error: info.choca }, 400);
    const monto = body.monto === '' || body.monto == null ? e.sugerido : Math.round(Number(body.monto));
    if (!(monto >= 0)) return json({ error: 'Monto inválido' }, 400);
    const nota = `Extendido ${dias} día${dias > 1 ? 's' : ''} hasta ${humano(e.nuevoFin)} (+${money(monto)}) el ${fmtLocal(ahoraLocal()).replace('T', ' ')}.`;
    await actualizarReserva(env, r.id, { fin: fmtLocal(e.nuevoFin), dias: (r.dias ?? 0) + dias, total: (r.total ?? 0) + monto, notas: [r.notas, nota].filter(Boolean).join('\n') });
    return json({ ok: true, reserva: await reserva(env, r.id) });
  }
  if ((m = /^\/reservas\/([\w-]+)$/.exec(p)) && req.method === 'PUT') {
    const r = await reserva(env, m[1]);
    if (!r) return json({ error: 'No existe' }, 404);
    const i = parseLocal(body.inicio ?? r.inicio), f = parseLocal(body.fin ?? r.fin);
    if (i == null || f == null || f <= i) return json({ error: 'Fechas inválidas' }, 400);
    const autoId = String(body.auto_id || r.auto_id);
    const a = (await autos(env)).find((x) => x.id === autoId);
    if (!a) return json({ error: 'Auto desconocido' }, 400);
    const choca = (await ocupadas(env, fmtLocal(i), fmtLocal(f), r.id)).find((x) => x.auto_id === autoId);
    if (choca) return json({ error: `Ese auto ya está ocupado en esas fechas (${choca.nombre ?? ''}).` }, 400);
    const barrio = String(body.barrio ?? r.barrio ?? '');
    const edad = body.edad === undefined ? r.edad : body.edad === '' || body.edad == null ? null : Number(body.edad);
    const c = cotizar(aj, i, f, barrio, a.modelo, { edad, antiguedad: r.antiguedad })!;
    // Una reserva hecha conserva su total: solo se recalcula si cambia algo que cambia el precio
    // (fechas, auto, barrio o edad) o si se borra el total a propósito.
    const cambiaPrecio = fmtLocal(i) !== r.inicio || fmtLocal(f) !== r.fin || autoId !== r.auto_id || barrio !== (r.barrio ?? '') || edad !== r.edad;
    const total = body.total === '' ? c.total : body.total != null ? Number(body.total) : cambiaPrecio || r.total == null ? c.total : r.total;
    await actualizarReserva(env, r.id, {
      auto_id: autoId, inicio: fmtLocal(i), fin: fmtLocal(f), dias: c.dias, total, barrio,
      nombre: String(body.nombre ?? r.nombre ?? ''), telefono: String(body.telefono ?? r.telefono ?? '') || null,
      direccion: String(body.direccion ?? r.direccion ?? ''), notas: String(body.notas ?? r.notas ?? ''), edad,
      ...(body.libreta ? { libreta: JSON.stringify(libretaDe(body.libreta)) } : {}),
      ...(body.sena !== undefined ? { sena: body.sena === '' || body.sena == null ? null : Number(body.sena) } : {}),
      ...(Number(body.sena) > 0 && !r.pagado ? { pagado: Number(body.sena), pago_nota: 'Seña' } : {}),
    });
    return json({ ok: true, reserva: await reserva(env, r.id) });
  }
  if (p === '/cotizar' && req.method === 'POST') {
    const i = parseLocal(body.desde), f = parseLocal(body.hasta);
    if (i == null || f == null) return json({ error: 'Fechas inválidas' }, 400);
    const conductor = { edad: body.edad === '' || body.edad == null ? null : Number(body.edad), antiguedad: body.antiguedad === '' || body.antiguedad == null ? null : Number(body.antiguedad) };
    if (conductor.edad == null || conductor.antiguedad == null) return json({ error: 'Poné la edad y la antigüedad de la libreta: cambian el precio.' }, 400);
    const c = cotizar(aj, i, f, body.barrio ?? '', body.modelo, conductor);
    if (!c) return json({ error: 'La devolución tiene que ser después de la entrega' }, 400);
    const aviso = problemaDias(aj, i, f);
    const disp = await disponibilidad(env, aj, fmtLocal(i), fmtLocal(f));
    const waC = body.celular ? waDe(body.celular) : '';
    await guardarCotizacion(env, { ...(waC.length >= 8 ? { wa: waC, origen: 'panel' as const } : {}), quien: body.nombre ? String(body.nombre) : waC.length >= 8 ? `+${waC}` : 'Panel', edad: conductor.edad, antiguedad: conductor.antiguedad, barrio: body.barrio ?? '',
      desde: fmtLocal(i), hasta: fmtLocal(f), dias: c.dias, total: c.total });
    return json({ ...c, aviso, texto: `Del ${humano(i)} al ${humano(f)} son *${money(c.total)}*.`, disponibilidad: disp });
  }
  if (p === '/visitas') return json(await resumenVisitas(env, Number(url.searchParams.get('dias')) || 30));
  if (p === '/contactos-web') {
    // Quienes cotizaron en la web y aceptaron que les escriban, con cuántas reservas tienen (por número)
    // y si pidieron la baja.
    const r = await env.DB.prepare(`SELECT c.*, b.ts AS baja,
        (SELECT COUNT(*) FROM reservas r WHERE (r.wa_id = c.wa OR r.telefono = c.wa) AND r.estado NOT IN ('cancelada', 'vencida')) AS reservas
      FROM contactos_web c LEFT JOIN contactos_baja b ON b.wa = c.wa ORDER BY c.ultima DESC`).all();
    // Todas sus cotizaciones (web, WhatsApp y panel). Las anteriores a la tabla «consultas» salen de la
    // lista de las últimas 500, sin repetir.
    const tabla = (await env.DB.prepare(`SELECT * FROM consultas ORDER BY ts DESC LIMIT 5000`).all()).results as Record<string, unknown>[];
    const vistas = new Set(tabla.map((x) => `${x.wa}|${x.ts}`));
    const viejas = (await cotizaciones(env)).filter((x) => x.wa && !vistas.has(`${x.wa}|${x.ts}`))
      .map((x) => ({ ...x, origen: x.origen ?? (x.quien.startsWith('Web ·') ? 'web' : 'whatsapp') }));
    const por: Record<string, unknown[]> = {};
    for (const x of [...tabla, ...viejas] as { wa: string; ts: string }[]) (por[x.wa] ??= []).push(x);
    for (const l of Object.values(por)) (l as { ts: string }[]).sort((a, b) => b.ts.localeCompare(a.ts));
    return json({ contactos: (r.results as { wa: string }[]).map((c) => ({ ...c, historial: por[c.wa] ?? [] })) });
  }
  const mc = p.match(/^\/contactos-web\/(\d{8,15})\/(baja|alta|borrar)$/);
  if (mc && req.method === 'POST') {
    const [, wa, accion] = mc;
    if (accion === 'baja') await env.DB.prepare(`INSERT OR IGNORE INTO contactos_baja (wa, ts) VALUES (?1, ?2)`).bind(wa, ahoraTxt()).run();
    else if (accion === 'alta') await env.DB.prepare(`DELETE FROM contactos_baja WHERE wa = ?1`).bind(wa).run();
    else await env.DB.batch([env.DB.prepare(`DELETE FROM contactos_web WHERE wa = ?1`).bind(wa), env.DB.prepare(`DELETE FROM contactos_baja WHERE wa = ?1`).bind(wa)]);
    return json({ ok: true });
  }
  if (p === '/cotizaciones') {
    // Se recalcula el desglose de cada una para mostrar de qué se compone el total.
    const l = (await cotizaciones(env)).slice(0, 30).map((c) => {
      const i = parseLocal(c.desde), f = parseLocal(c.hasta);
      return { ...c, desglose: i == null || f == null ? null : cotizar(aj, i, f, c.barrio, undefined, { edad: c.edad, antiguedad: c.antiguedad }) };
    });
    return json({ cotizaciones: l });
  }
  if (p === '/cuentas') {
    // Resumen de lo facturado y cobrado, por fecha de entrega. Envío y extras se recalculan con los
    // precios actuales; el alquiler es el resto del total guardado.
    const desde = url.searchParams.get('desde') || '0000-00-00', hasta = url.searchParams.get('hasta') || '9999-99-99';
    const aj = await leerAjustes(env), lista = await autos(env);
    const rs = (await env.DB.prepare(`SELECT * FROM reservas WHERE substr(inicio,1,10) BETWEEN ?1 AND ?2
      AND (estado='confirmada' OR COALESCE(pagado,0)>0) ORDER BY inicio`).bind(desde, hasta).all<Reserva>()).results;
    const tot = { reservas: 0, dias: 0, total: 0, cobrado: 0, alquiler: 0, envio: 0, lejos: 0, extra: 0, ajustes: 0, peajes: 0 };
    const filas = rs.map((r) => {
      const modelo = lista.find((a) => a.id === r.auto_id)?.modelo;
      const c = cotizar(aj, parseLocal(r.inicio)!, parseLocal(r.fin)!, r.barrio, modelo, { edad: r.edad, antiguedad: r.antiguedad });
      // El alquiler es lo que realmente se cobró por los días: el total menos envío y extras
      // (si se acordó otro precio, queda reflejado acá). Solo si no alcanza, el resto va a «ajuste».
      const d = { alquiler: 0, envio: c?.envio ?? 0, lejos: c?.recargo ?? 0, extra: c?.extraJoven ?? 0 };
      d.alquiler = Math.max(0, (r.total ?? 0) - d.envio - d.lejos - d.extra);
      const ajuste = (r.total ?? 0) - (d.alquiler + d.envio + d.lejos + d.extra);
      tot.reservas++; tot.dias += r.dias ?? 0; tot.total += r.total ?? 0; tot.cobrado += r.pagado ?? 0;
      tot.alquiler += d.alquiler; tot.envio += d.envio; tot.lejos += d.lejos; tot.extra += d.extra; tot.ajustes += ajuste; tot.peajes += r.peajes ?? 0;
      return { id: r.id, nombre: r.nombre, auto: lista.find((a) => a.id === r.auto_id)?.nombre ?? r.auto_id, inicio: r.inicio, fin: r.fin, dias: r.dias,
        barrio: r.barrio, total: r.total, pagado: r.pagado ?? 0, pago_nota: r.pago_nota ?? '', estado: r.estado, ...d, ajuste, peajes: r.peajes ?? 0 };
    });
    // Cobrado = la plata que entró en el período, sea de la reserva que sea (una seña de enero cobrada en diciembre cuenta en diciembre).
    const pagos = (await env.DB.prepare(`SELECT p.*, r.nombre, r.inicio FROM pagos p LEFT JOIN reservas r ON r.id=p.reserva_id
      WHERE substr(p.fecha,1,10) BETWEEN ?1 AND ?2 ORDER BY p.fecha`).bind(desde, hasta).all<{ monto: number }>()).results;
    const falta = rs.reduce((s, r) => s + Math.max(0, (r.total ?? 0) - (r.pagado ?? 0)), 0);
    return json({ desde, hasta, totales: { ...tot, cobrado: pagos.reduce((s, x) => s + x.monto, 0), recargos: pagos.reduce((s, x) => s + (Number((x as { recargo?: number }).recargo) || 0), 0), falta }, filas, pagos });
  }
  if ((m = /^\/chats\/(\w+)\/numero$/.exec(p)) && req.method === 'POST') {
    // Muda el chat (mensajes, reservas, documentos y memoria del asistente) a otro número.
    const viejo = m[1];
    let nuevo = String(body.numero ?? '').replace(/\D/g, '');
    if (/^09\d{7}$/.test(nuevo)) nuevo = '598' + nuevo.slice(1); else if (/^9\d{7}$/.test(nuevo)) nuevo = '598' + nuevo;
    if (!/^\d{8,15}$/.test(nuevo)) return json({ error: 'Número inválido. Ej: 099 123 456 o +34 600 123 456' }, 400);
    if (nuevo === viejo) return json({ ok: true, wa: nuevo });
    if (await chat(env, nuevo)) return json({ error: 'Ya hay un chat con ese número.' }, 409);
    await env.DB.batch([
      env.DB.prepare(`UPDATE chats SET wa_id=?2 WHERE wa_id=?1`).bind(viejo, nuevo),
      env.DB.prepare(`UPDATE mensajes SET wa_id=?2 WHERE wa_id=?1`).bind(viejo, nuevo),
      env.DB.prepare(`UPDATE reservas SET telefono=?2 WHERE wa_id=?1 AND (telefono IS NULL OR telefono=?1)`).bind(viejo, nuevo),
      env.DB.prepare(`UPDATE reservas SET wa_id=?2 WHERE wa_id=?1`).bind(viejo, nuevo),
      env.DB.prepare(`UPDATE documentos SET wa_id=?2 WHERE wa_id=?1`).bind(viejo, nuevo),
    ]);
    const datos = await chatStub(env, viejo).exportar();
    await chatStub(env, nuevo).importar(datos);
    await chatStub(env, viejo).reiniciar();
    return json({ ok: true, wa: nuevo });
  }
  if ((m = /^\/chats\/(\w+)\/nombre$/.exec(p)) && req.method === 'POST') {
    // «Nombre | Barrio»: lo de después de la barra es el barrio donde vive.
    const [n, b] = String(body.nombre ?? '').split('|').map((x) => x.trim());
    const nombre = (n ?? '').slice(0, 120), barrio = (b ?? '').slice(0, 60);
    await env.DB.prepare(`INSERT INTO chats (wa_id, nombre, ultimo) VALUES (?1, ?2, datetime('now'))
      ON CONFLICT(wa_id) DO UPDATE SET nombre=excluded.nombre`).bind(m[1], nombre || null).run();
    if (b !== undefined) await env.DB.prepare(`UPDATE chats SET perfil=json_set(COALESCE(NULLIF(perfil,''),'{}'),'$.barrio_vive',?2) WHERE wa_id=?1`).bind(m[1], barrio).run();
    return json({ ok: true, nombre, barrio: b === undefined ? null : barrio });
  }
  if ((m = /^\/chats\/(\w+)\/mensajes$/.exec(p))) {
    const msgs = (await env.DB.prepare(`SELECT quien, texto, ts FROM mensajes WHERE wa_id=?1 ORDER BY id DESC LIMIT 100`).bind(m[1]).all()).results.reverse();
    const ch = await chat(env, m[1]);
    // Cotizaciones de este cliente con su desglose: solo se muestran en el panel, nunca al cliente.
    const cots = (await cotizaciones(env)).filter((c) => c.wa ? c.wa === m![1] : c.quien === `+${m![1]}` || (!!ch?.nombre && c.quien === ch.nombre)).slice(0, 3).map((c) => {
      const i = parseLocal(c.desde), f = parseLocal(c.hasta);
      return { ...c, desglose: i == null || f == null ? null : cotizar(aj, i, f, c.barrio, undefined, { edad: c.edad, antiguedad: c.antiguedad }) };
    });
    return json({ chat: ch, mensajes: msgs, cotizaciones: cots });
  }
  if ((m = /^\/chats\/(\w+)\/(reanudar|pausar|enviar|reiniciar)$/.exec(p)) && req.method === 'POST') {
    const [, waId, accion] = m;
    if (accion === 'reanudar') {
      await pausar(env, waId, null);
      await env.DB.prepare(`UPDATE chats SET atencion=NULL WHERE wa_id=?1`).bind(waId).run();
    } else if (accion === 'pausar') await pausar(env, waId, Number(body.horas) || 24 * 30);
    else if (accion === 'reiniciar') await chatStub(env, waId).reiniciar();
    else if (enCopiloto(env)) await chatStub(env, waId).enviado(waId, String(body.texto ?? ''));
    else {
      await enviarTexto(env, waId, String(body.texto ?? ''));
      await log(env, waId, 'duena', String(body.texto ?? ''));
      await pausar(env, waId, aj.pausaHorasSiIntervengo);
    }
    return json({ ok: true });
  }
  // ---------- copiloto: Andrés pega lo que escribió el cliente y sube sus fotos ----------
  if ((m = /^\/copiloto\/(\d{8,15})\/captura$/.exec(p)) && req.method === 'POST') {
    const mime = (req.headers.get('x-mime') || 'image/jpeg').split(';')[0];
    if (!/^image\/(jpeg|png|webp)$/.test(mime)) return json({ error: 'La captura tiene que ser una imagen (JPG o PNG).' }, 400);
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength > 5_000_000) return json({ error: 'La captura es muy grande' }, 400);
    const id = 'c' + Date.now().toString(36) + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
    await env.DOCS.put(`cap/${id}`, bytes, { expirationTtl: 4 * 86_400, metadata: { mime } });
    return json({ id, url: `${env.PUBLIC_URL}/cap/${id}/${await tokenIcs(env, id)}` });
  }
  if ((m = /^\/copiloto\/(\d{8,15})\/subir$/.exec(p)) && req.method === 'POST') {
    const mime = (req.headers.get('x-mime') || 'image/jpeg').split(';')[0];
    if (!/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(mime)) return json({ error: 'Solo fotos (JPG, PNG, WEBP) o PDF. Si es HEIC, mandala desde Fotos como JPG.' }, 400);
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength > 15_000_000) return json({ error: 'El archivo es muy grande' }, 400);
    const d = await guardarDocumento(env, m[1], bytes, mime);
    return json({ id: d.id, url: d.url, mime, alertas: d.alertas });
  }
  if ((m = /^\/copiloto\/(\d{8,15})\/borrador$/.exec(p)) && req.method === 'POST') {
    const waId = m[1];
    if (body.nombre) await env.DB.prepare(`INSERT INTO chats (wa_id, nombre, ultimo) VALUES (?1, ?2, datetime('now'))
      ON CONFLICT(wa_id) DO UPDATE SET nombre=COALESCE(chats.nombre, excluded.nombre)`).bind(waId, String(body.nombre)).run();
    const docs = Array.isArray(body.docs) ? body.docs.map((d: { id: string; url: string; mime: string }) => ({ id: String(d.id), url: String(d.url), mime: String(d.mime) })) : [];
    const caps = Array.isArray(body.capturas) ? body.capturas.slice(0, 10).map((c: { url: string }) => String(c.url)).filter((u: string) => u.startsWith(`${env.PUBLIC_URL}/cap/`)) : [];
    const r = await chatStub(env, waId).borrador(waId, String(body.texto ?? ''), docs, caps);
    return json({ ...r, wa: r.texto ? linkWa(waId, r.texto) : null }, r.error ? 500 : 200);
  }
  // Link del conector para Claude: se crea (o se cambia) desde Ajustes.
  if (p === '/mcp/link') {
    let tok = (await env.DB.prepare(`SELECT valor FROM config WHERE clave='mcp_token'`).first<{ valor: string }>())?.valor ?? '';
    if (req.method === 'POST') {
      tok = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
      await env.DB.prepare(`INSERT INTO config (clave, valor) VALUES ('mcp_token', ?1) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor`).bind(tok).run();
    }
    return json({ url: tok ? `${env.PUBLIC_URL}/mcp/${tok}` : '' });
  }
  if (p === '/ajustes' && req.method === 'PUT') {
    const nuevo = { ...aj, ...body } as Ajustes;
    await guardarAjustes(env, nuevo);
    return json({ ok: true, ajustes: nuevo });
  }
  if (p === '/autos' && req.method === 'PUT') {
    for (const a of body.autos ?? []) {
      await env.DB.prepare(`INSERT INTO autos (id, modelo, nombre, matricula, activo) VALUES (?1,?2,?3,?4,?5)
        ON CONFLICT(id) DO UPDATE SET modelo=excluded.modelo, nombre=excluded.nombre, matricula=excluded.matricula, activo=excluded.activo`)
        .bind(a.id, a.modelo, a.nombre, a.matricula ?? '', a.activo ? 1 : 0).run();
    }
    return json({ ok: true });
  }
  void ctx;
  return json({ error: 'No encontrado' }, 404);
}


