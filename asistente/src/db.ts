import { mezclar, type Ajustes } from './config';
import { ahoraLocal, fmtLocal, parseLocal } from './fechas';

export interface Env {
  DB: D1Database;
  DOCS: KVNamespace; // fotos y PDF de los clientes
  AI?: Ai;           // Workers AI: transcribe los audios de WhatsApp
  CHAT: DurableObjectNamespace;
  ANTHROPIC_API_KEY: string;
  ANTHROPIC_BASE_URL?: string;
  MODEL: string;
  WA_PROVIDER: string;
  WA_MODE?: string;
  BASE_PATH?: string;
  WA_API_BASE?: string;
  GRAPH_VERSION: string;
  WA_TOKEN?: string;
  WA_PHONE_NUMBER_ID?: string;
  WA_VERIFY_TOKEN?: string;
  WA_APP_SECRET?: string;
  PANEL_TOKEN: string;
  CAL_TOKEN: string;
  OWNER_WA?: string;
  PUBLIC_URL: string;
  DEBOUNCE_MS?: string;
}

export interface Auto { id: string; modelo: string; nombre: string; matricula: string; activo: number }
export interface Reserva {
  id: string; auto_id: string; wa_id: string | null; nombre: string | null; telefono: string | null;
  edad: number | null; antiguedad: number | null; direccion: string | null; barrio: string | null;
  inicio: string; fin: string; dias: number; total: number; recargo: number; ubicacion: string | null;
  estado: 'pendiente_docs' | 'pendiente_aprobacion' | 'pendiente_sena' | 'confirmada' | 'vencida' | 'cancelada' | 'rechazada';
  notas: string; vence: string | null; origen: string; creado: string; actualizado: string;
  pagado: number | null; pago_nota: string | null;
  libreta?: string | null; sena?: number | null; peajes?: number | null; peajes_det?: string | null;   // datos de libreta cargados a mano (JSON) y seña propia de la reserva
}
export interface Documento {
  id: string; wa_id: string; reserva_id: string | null; r2_key: string; mime: string;
  tipo: string | null; datos: string | null; observaciones: string | null; alertas: string | null; creado: string;
}

// Solo bloquean el auto las reservas enviadas (esperando seña, con plazo) y las confirmadas.
export const ACTIVAS = `('pendiente_sena','confirmada')`;
export const ABIERTAS = `('pendiente_docs','pendiente_aprobacion','pendiente_sena')`;
export const uid = (p = '') => p + Date.now().toString(36) + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
export const ahoraTxt = () => fmtLocal(ahoraLocal());

export async function leerAjustes(env: Env): Promise<Ajustes> {
  const r = await env.DB.prepare(`SELECT valor FROM config WHERE clave='ajustes'`).first<{ valor: string }>();
  return mezclar(r ? JSON.parse(r.valor) : null);
}
export async function guardarAjustes(env: Env, aj: Ajustes) {
  await env.DB.prepare(`INSERT INTO config (clave, valor) VALUES ('ajustes', ?1)
    ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor`).bind(JSON.stringify(aj)).run();
}

export async function autos(env: Env): Promise<Auto[]> {
  return (await env.DB.prepare(`SELECT * FROM autos WHERE activo=1 ORDER BY modelo, nombre`).all<Auto>()).results;
}

/** Reservas activas que se superponen con [inicio, fin). */
export async function ocupadas(env: Env, inicio: string, fin: string, excepto = ''): Promise<Reserva[]> {
  return (await env.DB.prepare(
    `SELECT * FROM reservas WHERE estado IN ${ACTIVAS} AND inicio < ?2 AND fin > ?1 AND id != ?3`,
  ).bind(inicio, fin, excepto).all<Reserva>()).results;
}

async function activas(env: Env, excepto = ''): Promise<Reserva[]> {
  return (await env.DB.prepare(`SELECT * FROM reservas WHERE estado IN ${ACTIVAS} AND id != ?1`).bind(excepto).all<Reserva>()).results;
}

/** Ordena los autos libres por el hueco que dejan: primero el que encaja más justo entre sus reservas,
 *  así los autos con más días libres quedan para alquileres largos. */
export function porHueco<T extends { id: string }>(libres: T[], rs: Pick<Reserva, 'auto_id' | 'inicio' | 'fin'>[], inicio: string, fin: string): T[] {
  const t = (x: string) => Date.parse(x + 'Z'), LEJOS = 60 * 864e5, i = t(inicio), f = t(fin);
  const hueco = (id: string) => {
    let antes = LEJOS, despues = LEJOS;
    for (const r of rs) if (r.auto_id === id) {
      if (r.fin <= inicio) antes = Math.min(antes, i - t(r.fin));
      if (r.inicio >= fin) despues = Math.min(despues, t(r.inicio) - f);
    }
    return Math.min(antes, LEJOS) + Math.min(despues, LEJOS);
  };
  return libres.map((a, k) => ({ a, k, h: hueco(a.id) })).sort((x, y) => x.h - y.h || x.k - y.k).map((x) => x.a);
}

export interface Disponibilidad { modelo: string; nombre: string; libres: Auto[]; total: number }
export async function disponibilidad(env: Env, aj: Ajustes, inicio: string, fin: string, excepto = ''): Promise<Disponibilidad[]> {
  const [lista, occ, todas] = await Promise.all([autos(env), ocupadas(env, inicio, fin, excepto), activas(env, excepto)]);
  const ocupados = new Set(occ.map((r) => r.auto_id));
  return aj.modelos.map((m) => {
    const delModelo = lista.filter((a) => a.modelo === m.id);
    return { modelo: m.id, nombre: m.nombre, total: delModelo.length, libres: porHueco(delModelo.filter((a) => !ocupados.has(a.id)), todas, inicio, fin) };
  });
}

export async function reserva(env: Env, id: string) {
  return env.DB.prepare(`SELECT * FROM reservas WHERE id=?1`).bind(id).first<Reserva>();
}
export async function reservasDeCliente(env: Env, waId: string) {
  return (await env.DB.prepare(`SELECT * FROM reservas WHERE wa_id=?1 ORDER BY inicio DESC LIMIT 10`).bind(waId).all<Reserva>()).results;
}
export async function reservaAbierta(env: Env, waId: string) {
  return env.DB.prepare(`SELECT * FROM reservas WHERE wa_id=?1 AND estado IN ${ABIERTAS}
    ORDER BY creado DESC LIMIT 1`).bind(waId).first<Reserva>();
}

export async function insertarReserva(env: Env, r: Reserva) {
  await env.DB.prepare(`INSERT INTO reservas (id, auto_id, wa_id, nombre, telefono, edad, antiguedad, direccion, barrio,
    inicio, fin, dias, total, recargo, estado, notas, vence, origen, creado, actualizado, ubicacion, libreta, sena)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23)`).bind(
    r.id, r.auto_id, r.wa_id, r.nombre, r.telefono, r.edad, r.antiguedad, r.direccion, r.barrio,
    r.inicio, r.fin, r.dias, r.total, r.recargo, r.estado, r.notas, r.vence, r.origen, r.creado, r.actualizado, r.ubicacion, r.libreta ?? '{}', r.sena ?? null,
  ).run();
}
const CAMPOS = ['auto_id', 'nombre', 'telefono', 'edad', 'antiguedad', 'direccion', 'barrio', 'inicio', 'fin', 'dias',
  'total', 'recargo', 'estado', 'notas', 'vence', 'ubicacion', 'pagado', 'pago_nota', 'libreta', 'sena'] as const;
export async function actualizarReserva(env: Env, id: string, cambios: Partial<Reserva>) {
  const keys = CAMPOS.filter((k) => k in cambios);
  if (!keys.length) return;
  const sets = keys.map((k, i) => `${k}=?${i + 2}`).join(', ');
  if (cambios.pagado != null) {
    // Lo que cambió el monto cobrado queda anotado con la fecha de hoy (puede ser negativo si se corrige).
    const antes = await env.DB.prepare(`SELECT COALESCE(pagado,0) AS p FROM reservas WHERE id=?1`).bind(id).first<{ p: number }>();
    const dif = Math.round(cambios.pagado) - (antes?.p ?? 0);
    if (antes && dif) await env.DB.prepare(`INSERT INTO pagos (id, reserva_id, monto, fecha, nota) VALUES (?1,?2,?3,?4,?5)`)
      .bind(uid('p'), id, dif, ahoraTxt(), cambios.pago_nota ?? '').run();
  }
  await env.DB.prepare(`UPDATE reservas SET ${sets}, actualizado=?${keys.length + 2} WHERE id=?1`)
    .bind(id, ...keys.map((k) => (cambios as Record<string, unknown>)[k] ?? null), ahoraTxt()).run();
}

/** Andrés revisó los documentos de la reserva y estaban bien: se sacan los avisos. */
export async function quitarAvisosDocs(env: Env, reservaId: string): Promise<number> {
  const r = await env.DB.prepare(`UPDATE documentos SET alertas=NULL WHERE alertas IS NOT NULL AND reserva_id=?1`).bind(reservaId).run();
  return r.meta.changes ?? 0;
}
export async function documentosDe(env: Env, waId: string, reservaId?: string | null) {
  const q = reservaId
    ? env.DB.prepare(`SELECT * FROM documentos WHERE reserva_id=?1 ORDER BY creado`).bind(reservaId)
    : env.DB.prepare(`SELECT * FROM documentos WHERE wa_id=?1 ORDER BY creado DESC LIMIT 20`).bind(waId);
  return (await q.all<Documento>()).results;
}

export async function chat(env: Env, waId: string) {
  return env.DB.prepare(`SELECT * FROM chats WHERE wa_id=?1`).bind(waId)
    .first<{ wa_id: string; nombre: string | null; perfil: string; pausado_hasta: string | null; atencion: string | null; ultimo: string }>();
}
export async function tocarChat(env: Env, waId: string, nombre?: string | null) {
  await env.DB.prepare(`INSERT INTO chats (wa_id, nombre, ultimo) VALUES (?1, ?2, ?3)
    ON CONFLICT(wa_id) DO UPDATE SET ultimo=excluded.ultimo, nombre=COALESCE(chats.nombre, excluded.nombre)`)
    .bind(waId, nombre ?? null, ahoraTxt()).run();
}
export async function pausar(env: Env, waId: string, horas: number | null, atencion?: string | null) {
  const hasta = horas == null ? null : fmtLocal(ahoraLocal() + horas * 3_600_000);
  await env.DB.prepare(`UPDATE chats SET pausado_hasta=?2, atencion=COALESCE(?3, atencion) WHERE wa_id=?1`)
    .bind(waId, hasta, atencion ?? null).run();
}
export async function estaPausado(env: Env, waId: string): Promise<boolean> {
  const c = await chat(env, waId);
  if (!c?.pausado_hasta) return false;
  const t = parseLocal(c.pausado_hasta);
  return t != null && t > ahoraLocal();
}
export async function log(env: Env, waId: string, quien: 'cliente' | 'bot' | 'duena' | 'sistema', texto: string) {
  await env.DB.prepare(`INSERT INTO mensajes (wa_id, quien, texto, ts) VALUES (?1, ?2, ?3, ?4)`)
    .bind(waId, quien, texto.slice(0, 4000), ahoraTxt()).run();
}

// ---------- historial de cotizaciones (las últimas 30, del panel y del asistente) ----------
export interface CotizacionGuardada {
  ts: string; quien: string; edad: number | null; antiguedad: number | null; barrio: string;
  desde: string; hasta: string; dias: number; total: number; wa?: string;
  origen?: 'web' | 'whatsapp' | 'panel'; modelo?: string | null;
  /** Solo web: IP, dispositivo, navegador, etc. Va a la tabla «consultas», no a la lista. */
  detalle?: Record<string, string>;
}
export async function guardarCotizacion(env: Env, c: Omit<CotizacionGuardada, 'ts'>) {
  const lista = await cotizaciones(env);
  const ts = ahoraTxt();
  const { detalle, ...sinDetalle } = c;
  const d = detalle ?? {};
  lista.unshift({ ts, ...sinDetalle });
  // Con número de cliente, además queda para siempre en «consultas» (la lista de arriba guarda solo las últimas 500).
  if (c.wa) await env.DB.prepare(`INSERT INTO consultas (ts, wa, origen, edad, antiguedad, barrio, desde, hasta, dias, total, modelo,
      nombre, ip, dispositivo, navegador, sistema, lugar, red, idioma, pantalla, fuente)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21)`)
    .bind(ts, c.wa, c.origen ?? null, c.edad, c.antiguedad, c.barrio || null, c.desde, c.hasta, c.dias, c.total, c.modelo || null,
      ...['nombre', 'ip', 'dispositivo', 'navegador', 'sistema', 'lugar', 'red', 'idioma', 'pantalla', 'fuente'].map((k) => d[k] ? String(d[k]).slice(0, 200) : null)).run();
  await env.DB.prepare(`INSERT INTO config (clave, valor) VALUES ('cotizaciones', ?1)
    ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor`).bind(JSON.stringify(lista.slice(0, 500))).run();
}
export async function cotizaciones(env: Env): Promise<CotizacionGuardada[]> {
  const r = await env.DB.prepare(`SELECT valor FROM config WHERE clave='cotizaciones'`).first<{ valor: string }>();
  return r ? JSON.parse(r.valor) : [];
}
