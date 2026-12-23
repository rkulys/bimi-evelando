// Cotizador de la web (donandresrentacar.com). La reserva no pasa por acá: el cliente manda la
// cotización por WhatsApp y los documentos los manda después por ahí (no se suben a la web).
// Los llama el worker de la web por service binding: no hay clave, así que se valida todo lo
// que manda el visitante y se le devuelve solo lo que puede ver: el total y qué modelos están
// libres. Nunca ids de autos, reservas de otros ni el desglose del precio.
import { money } from './config';
import { ahoraTxt, disponibilidad, guardarCotizacion, leerAjustes, type Env } from './db';
import { ahoraLocal, DAY, diaLocal, fmtLocal, humano, parseLocal } from './fechas';
import { cotizar, noLlegamos, problemaDias } from './precio';
import { waDe } from './mcp';

/** Texto de la casilla de la web. Si cambia, subí la versión: queda guardada con cada aceptación. */
export const CONSENTIMIENTO_VERSION = 'v1-2026-12-23';

type Resp = [Record<string, unknown>, number];
const mal = (error: string): Resp => [{ error }, 400];

interface Pedido {
  i: number; f: number; edad: number; antiguedad: number; barrio: string;
}

/** Valida fechas y datos del conductor. Las fechas son solo días: entrega 11:30, retiro a la hora de devolución. */
export function leerPedido(b: Record<string, unknown>, horaDevolucion: string): Pedido | string {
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
  if (i < hoy + DAY) return 'La entrega tiene que ser desde mañana. Para antes escribinos por WhatsApp.';
  if (i > hoy + 365 * DAY) return 'Por ahora cotizamos hasta un año adelante.';
  if (f <= i) return 'La devolución tiene que ser después de la entrega.';
  if (f - i > 120 * DAY) return 'Para alquileres de más de 4 meses escribinos por WhatsApp.';
  return { i, f, edad, antiguedad, barrio };
}

export async function cotizarPublico(env: Env, b: Record<string, unknown>): Promise<Resp> {
  const aj = await leerAjustes(env);
  const p = leerPedido(b, aj.horaDevolucion);
  if (typeof p === 'string') return mal(p);
  const wa = waDe(b.whatsapp), nombre = String(b.nombre ?? '').trim().slice(0, 80);
  if (wa.length < 8 || wa.length > 15) return mal('Revisá tu número de WhatsApp.');
  if (b.acepta !== true) return mal('Para cotizar tenés que aceptar que te contactemos por WhatsApp.');
  await guardarContacto(env, wa, nombre, { barrio: p.barrio, desde: fmtLocal(p.i), hasta: fmtLocal(p.f) });
  if (noLlegamos(aj, p.barrio)) return [{ noLlegamos: true }, 200];
  const aviso = problemaDias(aj, p.i, p.f);
  if (aviso) return mal(aviso);
  const c = cotizar(aj, p.i, p.f, p.barrio, undefined, { edad: p.edad, antiguedad: p.antiguedad })!;
  const disp = await disponibilidad(env, aj, fmtLocal(p.i), fmtLocal(p.f));
  await guardarCotizacion(env, { quien: `Web · ${nombre || '+' + wa}`, wa, edad: p.edad, antiguedad: p.antiguedad, barrio: p.barrio, desde: fmtLocal(p.i), hasta: fmtLocal(p.f), dias: c.dias, total: c.total });
  return [{
    total: c.total, totalTexto: money(c.total), dias: c.dias, minimo: c.dias > c.diasReales ? c.minimo : null,
    // Solo el día: la hora la coordina Andrés (entrega entre 11 y 13hr, retiro entre 7 y 9hr).
    desdeTexto: humano(p.i).replace(/ \S+hr$/, ''), hastaTexto: humano(p.f).replace(/ \S+hr$/, ''),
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
