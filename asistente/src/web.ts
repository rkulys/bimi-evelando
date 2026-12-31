// Cotizador de la web (donandresrentacar.com). La reserva no pasa por acá: el cliente manda la
// cotización por WhatsApp y los documentos los manda después por ahí (no se suben a la web).
// Los llama el worker de la web por service binding: no hay clave, así que se valida todo lo
// que manda el visitante y se le devuelve solo lo que puede ver: el total y qué modelos están
// libres. Nunca ids de autos, reservas de otros ni el desglose del precio.
import { money, type Promo } from './config';
import { ahoraTxt, disponibilidad, guardarCotizacion, leerAjustes, type Env } from './db';
import { ahoraLocal, DAY, diaLocal, fmtLocal, humano, parseLocal } from './fechas';
import { cotizar, llevaExtra, noLlegamos, problemaDias, promoPara, recargoBarrio } from './precio';
import { waDe } from './mcp';

/** Texto de la casilla de la web. Si cambia, subí la versión: queda guardada con cada aceptación. */
export const CONSENTIMIENTO_VERSION = 'v1-2026-12-23';

type Resp = [Record<string, unknown>, number];
const mal = (error: string): Resp => [{ error }, 400];

interface Pedido {
  i: number; f: number; edad: number; antiguedad: number; barrio: string;
}

/** Valida fechas y datos del conductor. Las fechas son solo días: entrega 11:30, retiro a la hora de devolución. */
export function leerPedido(b: Record<string, unknown>, horaDevolucion: string, promos: Promo[] = []): Pedido | string {
  const dia = (x: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x)) ? String(x) : null);
  const d1 = dia(b.desde), d2 = dia(b.hasta);
  const edad = Number(b.edad), antiguedad = Number(b.antiguedad);
  const barrio = String(b.barrio ?? '').trim().slice(0, 60);
  if (!d1 || !d2) return 'Elegí las fechas de entrega y de devolución.';
  // La web manda una edad y una antigüedad representativas del rango elegido (18-24, 25-60, +60; menos o más de 2 años).
  if (!Number.isInteger(edad) || edad < 18 || edad > 99) return 'Elegí la edad de quien maneja.';
  if (!Number.isInteger(antiguedad) || antiguedad < 0 || antiguedad > 80) return 'Elegí la antigüedad de la libreta.';
  if (!barrio) return 'Elegí el barrio donde vivís.';
  const i = parseLocal(`${d1}T11:30`), f = parseLocal(`${d2}T${horaDevolucion || '08:00'}`);
  if (i == null || f == null) return 'Fechas inválidas.';
  const hoy = parseLocal(`${diaLocal(ahoraLocal())}T00:00`)!;
  // Entrega para hoy solo si hay una promo activa para hoy y todavía no pasó su hora límite.
  const ahora = fmtLocal(ahoraLocal());
  const promoHoy = promos.some((p) => p.activa && p.entrega === d1 && p.devolucion === d2 && d1 === ahora.slice(0, 10) && (!p.entregaHasta || ahora.slice(11, 16) < p.entregaHasta));
  if (i < hoy + DAY && !promoHoy) return 'La entrega tiene que ser desde mañana. Para antes escribinos por WhatsApp.';
  if (i > hoy + 365 * DAY) return 'Por ahora cotizamos hasta un año adelante.';
  if (f <= i) return 'La devolución tiene que ser después de la entrega.';
  if (f - i > 120 * DAY) return 'Para alquileres de más de 4 meses escribinos por WhatsApp.';
  return { i, f, edad, antiguedad, barrio };
}

/** Lee del User-Agent si es celular, tablet o PC, el navegador y el sistema. Aproximado. */
export function leerNavegador(ua: string) {
  const dispositivo = /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Celular' : ua ? 'PC' : '';
  const navegador = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook (app)' : /Instagram/.test(ua) ? 'Instagram (app)' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
    : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : ua ? 'Otro' : '';
  const v = (re: RegExp) => (ua.match(re)?.[1] ?? '').replace(/_/g, '.');
  const sistema = /iPhone|iPad|iPod/.test(ua) ? `iOS ${v(/OS (\d+[_\d]*)/)}`.trim() : /Android/.test(ua) ? `Android ${v(/Android (\d+(\.\d+)?)/)}`.trim()
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : ua ? 'Otro' : '';
  return { dispositivo, navegador, sistema };
}

export async function cotizarPublico(env: Env, b: Record<string, unknown>, req?: Request): Promise<Resp> {
  const aj = await leerAjustes(env);
  const p = leerPedido(b, aj.horaDevolucion, aj.promos);
  if (typeof p === 'string') return mal(p);
  const wa = waDe(b.whatsapp), nombre = String(b.nombre ?? '').trim().slice(0, 80);
  if (wa.length < 8 || wa.length > 15) return mal('Revisá tu número de WhatsApp.');
  if (b.acepta !== true) return mal('Para cotizar tenés que aceptar que te contactemos por WhatsApp.');
  await guardarContacto(env, wa, nombre, { barrio: p.barrio, desde: fmtLocal(p.i), hasta: fmtLocal(p.f) });
  if (noLlegamos(aj, p.barrio)) return [{ noLlegamos: true }, 200];
  const c = cotizar(aj, p.i, p.f, p.barrio, undefined, { edad: p.edad, antiguedad: p.antiguedad })!;
  // Sin promo (no aplica a este cliente) valen los días cerrados de siempre.
  const sinPromo = { ...aj, promos: [] };
  const aviso = c.promo ? null : problemaDias(sinPromo, p.i, p.f);
  if (aviso) {
    // Hay promo para esas fechas pero este cliente no entra: decirle por qué, no «estamos cerrados».
    const pr = promoPara(aj, p.i, p.f);
    if (pr) {
      const porque = recargoBarrio(aj, p.barrio) > 0 ? 'tu barrio queda fuera de la zona de la promo'
        : llevaExtra(aj, { edad: p.edad, antiguedad: p.antiguedad }) ? 'es para conductores de 25 años o más con 2 años o más de libreta' : '';
      return mal(`La promo de esas fechas no aplica${porque ? ': ' + porque : ''}. Escribinos por WhatsApp y lo vemos.`);
    }
    return mal(aviso);
  }
  const normal = c.promo ? cotizar(sinPromo, p.i, p.f, p.barrio, undefined, { edad: p.edad, antiguedad: p.antiguedad })!.total : 0;
  const disp = await disponibilidad(env, aj, fmtLocal(p.i), fmtLocal(p.f));
  await guardarCotizacion(env, { quien: `Web · ${nombre || '+' + wa}`, wa, origen: 'web',
    detalle: { nombre, ip: req?.headers.get('x-ip') ?? '', ...leerNavegador(req?.headers.get('x-ua') ?? ''), lugar: req?.headers.get('x-lugar') ?? '', red: req?.headers.get('x-red') ?? '',
      idioma: String(b.idioma ?? ''), pantalla: String(b.pantalla ?? ''), fuente: String(b.fuente ?? '') }, edad: p.edad, antiguedad: p.antiguedad, barrio: p.barrio, desde: fmtLocal(p.i), hasta: fmtLocal(p.f), dias: c.dias, total: c.total });
  return [{
    total: c.total, totalTexto: money(c.total), dias: c.dias, minimo: c.dias > c.diasReales ? c.minimo : null,
    // Solo el día: la hora la coordina Andrés (entrega entre 11 y 13hr, retiro entre 7 y 9hr).
    desdeTexto: humano(p.i).replace(/ \S+hr$/, ''), hastaTexto: humano(p.f).replace(/ \S+hr$/, ''),
    // Cartel de promo especial en la web: el precio normal tachado para que se vea que es una oferta.
    promo: c.promo ? { nombre: c.promo, normalTexto: normal > c.total ? money(normal) : null } : null,
    libres: disp.filter((x) => x.libres.length > 0).map((x) => ({ modelo: x.modelo, nombre: x.nombre })),
  }, 200];
}

/** Barrios con regla propia (cerca, lejos, no llegamos), para sumarlos a la lista de la web. Sin precios. */
export async function barriosPublicos(env: Env) {
  const aj = await leerAjustes(env);
  return { barrios: [...new Set([...aj.barriosCerca, ...Object.keys(aj.recargoLejos)])], noLlegamos: aj.barriosNoLlegamos };
}

/** Guarda (o actualiza) a quien cotizó en la web y aceptó que lo contacten por WhatsApp. */
async function guardarContacto(env: Env, wa: string, nombre: string, ultima: Record<string, string>) {
  const ahora = ahoraTxt();
  await env.DB.prepare(`INSERT INTO contactos_web (wa, nombre, acepta, primera, ultima, consultas, ultima_cotizacion)
    VALUES (?1, ?2, ?3, ?4, ?4, 1, ?5)
    ON CONFLICT(wa) DO UPDATE SET nombre=COALESCE(NULLIF(excluded.nombre, ''), nombre), acepta=excluded.acepta,
      ultima=excluded.ultima, consultas=consultas+1, ultima_cotizacion=excluded.ultima_cotizacion`)
    .bind(wa, nombre, `${ahora} ${CONSENTIMIENTO_VERSION}`, ahora, JSON.stringify(ultima)).run();
}

// ---------- visitas ----------
const EVENTOS: Record<string, string[]> = { web: ['visita', 'cotizo', 'whatsapp'], arbol: ['visita', 'regalo'] };
const FUENTES = ['wa', 'ig', 'fb', 'tt', 'arbol', 'web', 'directo'];

/** Anota una visita o evento (visita, cotizó, abrió WhatsApp, dejó regalo) sin guardar el IP. */
export async function eventoPublico(env: Env, req: Request, b: Record<string, unknown>): Promise<Resp> {
  const sitio = String(b.sitio ?? ''), evento = String(b.evento ?? '');
  if (!EVENTOS[sitio]?.includes(evento)) return mal('Evento desconocido.');
  const f = String(b.fuente ?? '').toLowerCase();
  const fuente = FUENTES.includes(f) ? f : f ? 'otro' : 'directo';
  // x-ip lo pone el worker de la web o del árbol (por service binding); si no viene, el IP de la conexión.
  const ip = req.headers.get('x-ip') || req.headers.get('cf-connecting-ip') || '';
  const ua = req.headers.get('x-ua') || req.headers.get('user-agent') || '';
  const dia = fmtLocal(ahoraLocal()).slice(0, 10);
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.PANEL_TOKEN}|${ip}|${ua}|${dia}`));
  const quien = [...new Uint8Array(bytes)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
  await env.DB.prepare(`INSERT OR IGNORE INTO visitas (dia, sitio, evento, quien, fuente) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(dia, sitio, evento, quien, fuente).run();
  return [{ ok: true }, 200];
}

/** Resumen para el panel: por día y por fuente, de los últimos `dias` días. */
export async function resumenVisitas(env: Env, dias: number) {
  const desde = fmtLocal(ahoraLocal() - Math.min(Math.max(dias, 1), 120) * DAY).slice(0, 10);
  const porDia = await env.DB.prepare(`SELECT dia, sitio, evento, COUNT(*) AS n FROM visitas WHERE dia > ?1 GROUP BY dia, sitio, evento ORDER BY dia DESC`).bind(desde).all();
  const porFuente = await env.DB.prepare(`SELECT sitio, fuente, COUNT(*) AS n FROM visitas WHERE dia > ?1 AND evento = 'visita' GROUP BY sitio, fuente ORDER BY n DESC`).bind(desde).all();
  return { desde, porDia: porDia.results, porFuente: porFuente.results };
}
