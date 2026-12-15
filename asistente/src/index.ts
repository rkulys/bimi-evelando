import { money, type Ajustes } from './config';
import {
  actualizarReserva, autos, chat, disponibilidad, documentosDe, guardarAjustes, leerAjustes, log, pausar, reserva,
  type Env, type Reserva,
} from './db';
import { ahoraLocal, DAY, diaLocal, fmtLocal, humano, parseLocal } from './fechas';
import { aprobar, avisarDuena, crearReserva, icsCliente, icsDuena, textoReserva, tokenIcs } from './negocio';
import { PANEL_HTML } from './panel';
import { cotizar, recargoBarrio } from './precio';
import { enviarTexto, firmaValida, leerWebhook } from './whatsapp';
import { faltantes } from './agente';

export { Chat } from './chat';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const igual = (a: string, b: string) => a.length === b.length && crypto.subtle.timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));

function chatStub(env: Env, waId: string) {
  return env.CHAT.get(env.CHAT.idFromName(waId)) as unknown as { recibir(ev: unknown): Promise<void>; reiniciar(): Promise<void> };
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;

    // ---------- WhatsApp ----------
    if (p.startsWith('/webhook/')) {
      if (!igual(p.slice(9), env.WA_VERIFY_TOKEN)) return new Response('no', { status: 403 });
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

    // ---------- panel ----------
    if (p === '/' || p === '/panel') return new Response(PANEL_HTML, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    if (p.startsWith('/api/')) {
      const k = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? url.searchParams.get('k') ?? '';
      if (!env.PANEL_TOKEN || !igual(k, env.PANEL_TOKEN)) return json({ error: 'No autorizado' }, 401);
      try { return await api(req, env, url, ctx); }
      catch (e) { return json({ error: (e as Error).message }, 500); }
    }
    return new Response('Evelando asistente', { status: 404 });
  },

  async scheduled(ev: ScheduledController, env: Env) {
    // Reservas que no recibieron los documentos a tiempo: se liberan.
    const ahora = fmtLocal(ahoraLocal());
    const vencidas = (await env.DB.prepare(`SELECT * FROM reservas WHERE estado='pendiente_docs' AND vence IS NOT NULL AND vence < ?1`)
      .bind(ahora).all<Reserva>()).results;
    for (const r of vencidas) {
      await actualizarReserva(env, r.id, { estado: 'cancelada', notas: `${r.notas ?? ''} Vencida: no llegaron los documentos.`.trim() });
      await avisarDuena(env, `⌛ Se liberó la reserva de ${r.nombre ?? r.wa_id} (${humano(parseLocal(r.inicio)!)}): no mandó los documentos a tiempo.`);
    }
    // 20:00 de Montevideo: resumen de mañana.
    if (new Date(ev.scheduledTime).getUTCHours() === 23) {
      const man = diaLocal(ahoraLocal() + DAY);
      const lista = await autos(env);
      const rs = (await env.DB.prepare(`SELECT * FROM reservas WHERE estado IN ('confirmada','pendiente_aprobacion')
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
  const obj = await env.DOCS.get(d.r2_key);
  if (!obj) return new Response('no', { status: 404 });
  return new Response(obj.body, { headers: { 'content-type': d.mime, 'cache-control': 'private, max-age=3600' } });
}

async function api(req: Request, env: Env, url: URL, ctx: ExecutionContext): Promise<Response> {
  const p = url.pathname.slice(4); // sin "/api"
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const body: Record<string, any> = req.method === 'POST' || req.method === 'PUT' ? await req.json<Record<string, any>>().catch(() => ({})) : {};
  const aj = await leerAjustes(env);
  let m: RegExpExecArray | null;

  if (p === '/resumen') {
    const desde = fmtLocal(ahoraLocal() - DAY);
    const rs = (await env.DB.prepare(`SELECT * FROM reservas WHERE (estado IN ('pendiente_docs','pendiente_aprobacion','confirmada') AND fin >= ?1)
      OR actualizado >= ?1 ORDER BY inicio`).bind(desde).all<Reserva>()).results;
    const conDocs = await Promise.all(rs.map(async (r) => ({
      ...r,
      docs: (await documentosDe(env, '', r.id)).map((d) => ({ id: d.id, tipo: d.tipo, mime: d.mime, datos: d.datos, observaciones: d.observaciones })),
      faltan: r.estado === 'pendiente_docs' ? await faltantes(env, r.id) : [],
    })));
    const chats = (await env.DB.prepare(`SELECT * FROM chats ORDER BY ultimo DESC LIMIT 40`).all()).results;
    const avisos = (await env.DB.prepare(`SELECT texto, ts FROM mensajes WHERE wa_id='duena' ORDER BY id DESC LIMIT 20`).all()).results;
    return json({ reservas: conDocs, chats, avisos, autos: await autos(env), ajustes: aj, ahora: fmtLocal(ahoraLocal()), calUrl: `${env.PUBLIC_URL}/cal/${env.CAL_TOKEN}.ics` });
  }
  if ((m = /^\/doc\/([\w-]+)$/.exec(p))) return servirDoc(env, m[1]);

  if ((m = /^\/reservas\/([\w-]+)\/(aprobar|rechazar|cancelar|texto)$/.exec(p)) && req.method === 'POST') {
    const [, id, accion] = m;
    if (accion === 'aprobar') return json(await aprobar(env, id));
    const r = await reserva(env, id);
    if (!r) return json({ error: 'No existe' }, 404);
    if (accion === 'texto') return json({ texto: await textoReserva(env, r) });
    await actualizarReserva(env, id, { estado: accion === 'rechazar' ? 'rechazada' : 'cancelada', notas: `${r.notas ?? ''} ${body.motivo ?? ''}`.trim() });
    if (r.wa_id && body.mensaje) {
      await enviarTexto(env, r.wa_id, String(body.mensaje));
      await log(env, r.wa_id, 'duena', String(body.mensaje));
    }
    if (r.wa_id) await pausar(env, r.wa_id, aj.pausaHorasSiIntervengo);
    return json({ ok: true });
  }
  if (p === '/reservas' && req.method === 'POST') {
    const res = await crearReserva(env, {
      waId: body.telefono ? String(body.telefono).replace(/\D/g, '').replace(/^0?9/, '5989') : null,
      desde: body.desde, hasta: body.hasta, modelo: body.modelo, autoId: body.auto_id || null,
      nombre: body.nombre ?? '', telefono: body.telefono ?? null, direccion: body.direccion ?? '', barrio: body.barrio ?? '',
      notas: body.notas ?? '', estado: 'confirmada', origen: 'manual', total: body.total ? Number(body.total) : null,
    });
    return json(res, res.ok ? 200 : 400);
  }
  if (p === '/cotizar' && req.method === 'POST') {
    const i = parseLocal(body.desde), f = parseLocal(body.hasta);
    if (i == null || f == null) return json({ error: 'Fechas inválidas' }, 400);
    const c = cotizar(aj, i, f, recargoBarrio(aj, body.barrio), body.modelo);
    if (!c) return json({ error: 'La devolución tiene que ser después de la entrega' }, 400);
    const disp = await disponibilidad(env, aj, fmtLocal(i), fmtLocal(f));
    return json({ ...c, texto: `Del ${humano(i)} al ${humano(f)} son ${c.dias} días, el total es ${money(c.total)} con entrega y retiro incluidos.`, disponibilidad: disp });
  }
  if ((m = /^\/chats\/(\w+)\/mensajes$/.exec(p))) {
    const msgs = (await env.DB.prepare(`SELECT quien, texto, ts FROM mensajes WHERE wa_id=?1 ORDER BY id DESC LIMIT 100`).bind(m[1]).all()).results.reverse();
    return json({ chat: await chat(env, m[1]), mensajes: msgs });
  }
  if ((m = /^\/chats\/(\w+)\/(reanudar|pausar|enviar|reiniciar)$/.exec(p)) && req.method === 'POST') {
    const [, waId, accion] = m;
    if (accion === 'reanudar') {
      await pausar(env, waId, null);
      await env.DB.prepare(`UPDATE chats SET atencion=NULL WHERE wa_id=?1`).bind(waId).run();
    } else if (accion === 'pausar') await pausar(env, waId, Number(body.horas) || 24 * 30);
    else if (accion === 'reiniciar') await chatStub(env, waId).reiniciar();
    else {
      await enviarTexto(env, waId, String(body.texto ?? ''));
      await log(env, waId, 'duena', String(body.texto ?? ''));
      await pausar(env, waId, aj.pausaHorasSiIntervengo);
    }
    return json({ ok: true });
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
