// Peajes por los que pasó un auto durante el alquiler, sacados del GPS (Wialon).
// La lista de peajes (nombre, ruta, km y ubicación) está en D1, config 'peajes', armada con la lista oficial
// y la ubicación de cada cabina en OpenStreetMap. Wialon solo da el recorrido del auto.
import type { Env } from './db';
import { RADARES, type Radar } from './radares';

const API = 'https://hst-api.wialon.com/wialon/ajax.html';

export interface Peaje { nombre: string; ruta: string; km: string; lat: number; lon: number; radio: number }
export interface Punto { t: number; lat: number; lon: number; v?: number }
export interface Pasada { peaje: string; t: number; gps: Punto & { v?: number } }

/** Distancia en metros del punto P al segmento A-B (aproximación plana, sobra para unos km). */
function distSegmento(p: { lat: number; lon: number }, a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const k = 111320, cos = Math.cos((p.lat * Math.PI) / 180);
  const ax = (a.lon - p.lon) * k * cos, ay = (a.lat - p.lat) * k, bx = (b.lon - p.lon) * k * cos, by = (b.lat - p.lat) * k;
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const u = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
  return { d: Math.hypot(ax + u * dx, ay + u * dy), u, largo: Math.sqrt(l2) };
}

/**
 * Detecta las pasadas por peajes en un recorrido. Cuenta un tramo entre dos posiciones seguidas
 * que pasa por dentro del círculo del peaje (aunque el GPS no haya mandado un punto justo ahí).
 * - Tramos de más de 8 km sin posiciones no cuentan (un salto del GPS no es una pasada).
 * - El mismo peaje dentro de 20 minutos es una sola pasada.
 * - Dos peajes distintos a menos de 3 minutos son la misma pasada (geocercas pegadas).
 */
export function detectarPasadas(puntos: Punto[], peajes: Peaje[]): Pasada[] {
  const pts = [...puntos].sort((a, b) => a.t - b.t);
  const crudas: Pasada[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[i + 1] ?? a;
    for (const pj of peajes) {
      const s = distSegmento(pj, a, b);
      if (s.largo > 8000 || s.d > pj.radio + 30) continue;
      crudas.push({ peaje: pj.nombre, t: Math.round(a.t + s.u * (b.t - a.t)), gps: s.u < 0.5 ? a : b });
    }
  }
  crudas.sort((a, b) => a.t - b.t);
  const out: Pasada[] = [];
  for (const c of crudas) {
    const ult = out[out.length - 1];
    if (ult && ((ult.peaje === c.peaje && c.t - ult.t < 20 * 60) || (ult.peaje !== c.peaje && c.t - ult.t < 3 * 60))) continue;
    out.push(c);
  }
  return out;
}

/** Solo avisa si pasó más de 10 km/h por encima de la máxima (el GPS es aproximado). */
export const MARGEN_RADAR = 10;

export interface Exceso { radar: Radar; t: number; v: number; gps: Punto }

/**
 * Pasadas por radares fijos por encima de la velocidad máxima. Usa la velocidad que marcó el GPS
 * en la posición más cercana al radar (tiene que estar a menos de 400 m; si no, no se puede saber).
 * El mismo radar dentro de 10 minutos es una sola pasada. La velocidad del GPS es aproximada.
 */
/** Saca los «radares» de 30 km/h o menos pegados a un peaje (a menos de 600 m): son la velocidad de la
 *  cabina del peaje, no un radar. */
export function sinCabinas(radares: Radar[], peajes: { lat: number; lon: number }[]): Radar[] {
  const d = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
    Math.hypot((a.lat - b.lat) * 111320, (a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180));
  return radares.filter((r) => !(r.max <= 30 && peajes.some((p) => d(r, p) < 600)));
}

export function detectarExcesos(puntos: Punto[], radares: Radar[] = RADARES): Exceso[] {
  const pts = [...puntos].sort((a, b) => a.t - b.t);
  const crudas: Exceso[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[i + 1] ?? a;
    for (const rd of radares) {
      const s = distSegmento(rd, a, b);
      if (s.largo > 3000 || s.d > 50) continue;
      const cerca = s.u < 0.5 ? a : b, dCerca = s.largo * (s.u < 0.5 ? s.u : 1 - s.u);
      if (dCerca > 400 || cerca.v == null) continue;
      if (cerca.v > rd.max + MARGEN_RADAR) crudas.push({ radar: rd, t: Math.round(a.t + s.u * (b.t - a.t)), v: cerca.v, gps: cerca });
    }
  }
  crudas.sort((a, b) => a.t - b.t);
  return crudas.filter((c, i) => !crudas.slice(0, i).some((q) => q.radar === c.radar && c.t - q.t < 10 * 60));
}

async function llamar<T>(svc: string, params: unknown, sid?: string): Promise<T> {
  const body = new URLSearchParams({ svc, params: JSON.stringify(params) });
  if (sid) body.set('sid', sid);
  const r = await fetch(API, { method: 'POST', body });
  const j = (await r.json()) as T & { error?: number };
  if (j && typeof j === 'object' && 'error' in j && j.error) {
    if (j.error === 7) throw new Error('Wialon no deja leer el recorrido de este auto con el usuario conectado (acceso denegado).');
    if (j.error === 1 || j.error === 4) throw new Error('La conexión con Wialon venció. Volvé a conectar el GPS en Más → Ajustes.');
    throw new Error(`Wialon ${svc}: error ${j.error}`);
  }
  return j;
}

async function cfg(env: Env, clave: string) {
  return (await env.DB.prepare(`SELECT valor FROM config WHERE clave=?1`).bind(clave).first<{ valor: string }>())?.valor ?? '';
}

/** Km recorridos según las posiciones del GPS. No suma el "temblor" del GPS con el auto quieto. */
export function kmRecorridos(puntos: Punto[]) {
  const pts = [...puntos].sort((a, b) => a.t - b.t);
  let m = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], cos = Math.cos((a.lat * Math.PI) / 180);
    const d = Math.hypot((b.lon - a.lon) * 111320 * cos, (b.lat - a.lat) * 111320);
    if ((b.v ?? 0) > 3 || (a.v ?? 0) > 3 || d > 300) m += d;
  }
  return Math.round(m / 100) / 10;
}

export async function wialonConectado(env: Env) { return (await cfg(env, 'wialon_token')) ? (await cfg(env, 'wialon_usuario')) || 'conectado' : ''; }

/** Comprueba el token y lo guarda. Devuelve el usuario de Wialon. */
export async function guardarTokenWialon(env: Env, token: string) {
  const r = await llamar<{ eid: string; au: string }>('token/login', { token, fl: 1 });
  await llamar('core/logout', {}, r.eid).catch(() => {});
  await env.DB.prepare(`INSERT INTO config (clave, valor) VALUES ('wialon_token', ?1) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor`).bind(token).run();
  await env.DB.prepare(`INSERT INTO config (clave, valor) VALUES ('wialon_usuario', ?1) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor`).bind(r.au ?? '').run();
  return r.au;
}

/** Peajes de una reserva: pasadas de todos los GPS del auto entre la entrega y la devolución. */
export async function peajesDe(env: Env, autoId: string, inicio: string, fin: string) {
  const token = await cfg(env, 'wialon_token');
  if (!token) throw new Error('Falta conectar el GPS en Más → Ajustes.');
  const unidades: number[] = [...((JSON.parse((await cfg(env, 'wialon_unidades')) || '{}') as Record<string, number[]>)[autoId] ?? [])];
  const peajes: Peaje[] = JSON.parse((await cfg(env, 'peajes')) || '[]');
  if (!peajes.length) throw new Error('Falta la lista de peajes.');
  // Horas de la reserva: hora de Montevideo (UTC-3, sin horario de verano).
  const aUnix = (s: string) => Math.floor(new Date(`${s.slice(0, 16)}:00-03:00`).getTime() / 1000);
  const desde = aUnix(inicio), hasta = Math.min(aUnix(fin), Math.floor(Date.now() / 1000));
  const { eid } = await llamar<{ eid: string }>('token/login', { token });
  try {
    // GPS nuevos: en Wialon cada equipo se llama "0.<últimos 2 de la matrícula> …" (ej. 0.09 scv1109FMC880).
    // Se suman solos los que el usuario conectado ve, sin tener que cargarlos a mano.
    const suf = autoId.match(/(\d{2})$/)?.[1];
    if (suf) {
      const r = await llamar<{ items?: { id: number; nm: string }[] }>('core/search_items', { spec: { itemsType: 'avl_unit', propName: 'sys_name', propValueMask: `0.${suf}*`, sortType: 'sys_name' }, force: 1, flags: 1, from: 0, to: 0 }, eid).catch(() => ({ items: [] }));
      for (const it of r.items ?? []) if (new RegExp(`^0\\.${suf}(\\D|$)`).test(it.nm) && !unidades.includes(it.id)) unidades.push(it.id);
    }
    if (!unidades.length) throw new Error('No encontré el GPS de este auto en Wialon.');
    const todas: Pasada[] = [];
    const radaresOk = sinCabinas(RADARES, peajes);
    const excesos: Exceso[] = [];
    let km: number | null = null;
    let leidos = 0, ultimoError: Error | null = null;
    for (const u of unidades) {
      let m: { messages: { t: number; pos?: { x: number; y: number; s?: number } | null }[] };
      // Si el usuario conectado no ve uno de los GPS del auto, se sigue con el otro.
      try { m = await llamar('messages/load_interval', { itemId: u, timeFrom: desde, timeTo: hasta, flags: 1, flagsMask: 0xff01, loadCount: 0xffffffff }, eid); }
      catch (e) { ultimoError = e as Error; continue; }
      leidos++;
      const pts = m.messages.filter((x) => x.pos).map((x) => ({ t: x.t, lat: x.pos!.y, lon: x.pos!.x, v: x.pos!.s }));
      todas.push(...detectarPasadas(pts, peajes));
      excesos.push(...detectarExcesos(pts, radaresOk));
      // Km: si el auto tiene dos GPS, se queda con el que marcó más (son aproximados, no se cobran).
      if (pts.length > 1) km = Math.max(km ?? 0, kmRecorridos(pts));
      await llamar('messages/unload', {}, eid).catch(() => {});
    }
    if (!leidos && ultimoError) throw ultimoError;
    // Si el auto tiene dos GPS, la misma pasada aparece dos veces: se junta.
    todas.sort((a, b) => a.t - b.t);
    const pasadas = todas.filter((p, i) => !todas.slice(0, i).some((q) => q.peaje === p.peaje && Math.abs(q.t - p.t) < 20 * 60));
    excesos.sort((a, b) => a.t - b.t);
    const radares = excesos.filter((p, i) => !excesos.slice(0, i).some((q) => q.radar === p.radar && Math.abs(q.t - p.t) < 10 * 60));
    const local = (t: number) => new Date((t - 3 * 3600) * 1000).toISOString().slice(0, 16);
    const de = (n: string) => peajes.find((x) => x.nombre === n)!;
    return {
      pasadas: pasadas.map((p) => ({ peaje: p.peaje, ruta: de(p.peaje).ruta, km: de(p.peaje).km, ts: local(p.t),
        // El punto real que mandó el GPS más cerca de la cabina: sirve de prueba (se abre en el mapa).
        gps: { ts: local(p.gps.t).replace('T', ' ') + ':' + new Date(p.gps.t * 1000).toISOString().slice(17, 19), lat: +p.gps.lat.toFixed(6), lon: +p.gps.lon.toFixed(6), v: p.gps.v ?? null } })),
      radares: radares.map((x) => ({ lugar: x.radar.lugar, max: x.radar.max, origen: x.radar.origen, v: Math.round(x.v), ts: local(x.t), gps: { lat: +x.gps.lat.toFixed(6), lon: +x.gps.lon.toFixed(6) } })),
      radaresConocidos: radaresOk.length,
      gps: { leidos, total: unidades.length },
      peajesConocidos: new Set(peajes.map((x) => x.nombre.replace(/\s*\(.*\)$/, ''))).size, km,
      desde: inicio.slice(0, 16), hasta: fin.slice(0, 16), hastaAhora: aUnix(fin) > Math.floor(Date.now() / 1000),
    };
  } finally {
    await llamar('core/logout', {}, eid).catch(() => {});
  }
}
