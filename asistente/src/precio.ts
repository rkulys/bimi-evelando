import type { Ajustes, Promo } from './config';
import { DAY, mmdd } from './fechas';
import { BARRIOS_INE } from './barrios';

export function normalizar(s: string | null | undefined): string {
  // «El Pinar (Canelones)» cuenta como «El Pinar».
  return String(s ?? '').replace(/\(.*?\)/g, ' ').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}
const GRUPOS = BARRIOS_INE.map((g) => g.map(normalizar));
/** ¿Son el mismo barrio? Mismo nombre, o dos nombres del mismo barrio del INE (Bella Italia y Punta de Rieles). */
export function mismoBarrio(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = normalizar(a), y = normalizar(b);
  if (!x || !y) return false;
  return x === y || GRUPOS.some((g) => g.includes(x) && g.includes(y));
}
const en = (lista: string[], barrio: string | null | undefined) => {
  const b = normalizar(barrio);
  if (!b) return false;
  return lista.some((x) => normalizar(x) === b) || lista.some((x) => mismoBarrio(x, b));
};

export function recargoBarrio(aj: Ajustes, barrio: string | null | undefined): number {
  const b = normalizar(barrio);
  if (!b) return 0;
  const l = Object.entries(aj.recargoLejos);
  // Primero el nombre exacto; si no está, otro nombre del mismo barrio del INE.
  for (const [k, v] of l) if (normalizar(k) === b) return Number(v) || 0;
  for (const [k, v] of l) if (mismoBarrio(k, b)) return Number(v) || 0;
  return 0;
}
export const noLlegamos = (aj: Ajustes, barrio: string | null | undefined) => en(aj.barriosNoLlegamos, barrio);
export const esCerca = (aj: Ajustes, barrio: string | null | undefined) => en(aj.barriosCerca, barrio);

/** La promoción activa para esa entrega y devolución (mismo día de entrega, hasta su hora, y mismo día de devolución). */
export function promoPara(aj: Ajustes, inicio: number, fin: number): Promo | null {
  const d = (t: number) => new Date(t).toISOString();
  return (aj.promos ?? []).find((p) => p.activa && p.total > 0 && d(inicio).slice(0, 10) === p.entrega && d(fin).slice(0, 10) === p.devolucion
    && (!p.entregaHasta || d(inicio).slice(11, 16) <= p.entregaHasta)) ?? null;
}

/** Entregas y devoluciones solo de lunes a viernes. Devuelve el problema o null. */
export function problemaDias(aj: Ajustes, inicio: number, fin: number): string | null {
  if (promoPara(aj, inicio, fin)) return null;   // la promo vale aunque el día esté cerrado
  const cerrado = (t: number) => (aj.diasCerrados ?? []).includes(mmdd(t));
  const c = [cerrado(inicio) ? 'la entrega' : '', cerrado(fin) ? 'la devolución' : ''].filter(Boolean);
  if (c.length) return `Ese día estamos cerrados (cae ${c.join(' y ')}): no hacemos entregas ni devoluciones el ${(aj.diasCerrados ?? []).map((d) => `${+d.slice(3)}/${+d.slice(0, 2)}`).join(', ')}.`;
  if (!aj.soloDiasHabiles) return null;
  const finde = (t: number) => [0, 6].includes(new Date(t).getUTCDay());
  const malos = [finde(inicio) ? 'la entrega' : '', finde(fin) ? 'la devolución' : ''].filter(Boolean);
  return malos.length ? `No hacemos entregas ni devoluciones sábados ni domingos (cae ${malos.join(' y ')}).` : null;
}

/** ¿El período incluye alguna fecha especial (24/12, 31/12)? */
export function incluyeFiesta(aj: Ajustes, inicio: number, fin: number): boolean {
  for (let t = Math.floor(inicio / DAY) * DAY; t <= fin; t += DAY) if (aj.especiales[mmdd(t)] != null || (aj.diasCerrados ?? []).includes(mmdd(t))) return true;
  return false;
}

/** Precio de un día de alquiler (el bloque de 24 h que arranca en t): fechas especiales, después
 *  viernes/sábado/domingo/feriado al precio de fin de semana, y si no el de lunes a jueves. */
export function precioDelDia(aj: Ajustes, t: number, modeloId?: string | null): { precio: number; tipo: 'especial' | 'finde' | 'semana' } {
  const esp = aj.especiales[mmdd(t)];
  if (esp != null) return { precio: Number(esp), tipo: 'especial' };
  const m = aj.modelos.find((x) => x.id === modeloId);
  const semana = m?.precioDia ?? aj.precioDia;
  const finde = aj.precioFinde;
  const dow = new Date(t).getUTCDay();
  const feriado = (aj.feriados ?? []).some((f) => f === mmdd(t) || f === new Date(t).toISOString().slice(0, 10));
  if (finde != null && finde > 0 && (dow === 5 || dow === 6 || dow === 0 || feriado)) return { precio: finde, tipo: 'finde' };
  return { precio: semana, tipo: 'semana' };
}

export interface Cotizacion {
  diasReales: number; dias: number; minimo: number;
  alquiler: number; envio: number; recargo: number; total: number;
  diasEspeciales: number; diasFinde: number; precioFinde: number | null; envioGratisPosible: boolean; extraJoven: number; precioDia: number; descuento: number; descuentoPct: number; promo?: string | null;
}
export interface Conductor { edad?: number | null; antiguedad?: number | null }

/** ¿Corresponde el extra por conductor joven o con poca antigüedad? null si falta el dato. */
export function llevaExtra(aj: Ajustes, c: Conductor): boolean | null {
  if (c.edad == null || c.antiguedad == null) return null;
  return c.edad < aj.edadSinExtra || c.antiguedad < aj.antiguedadSinExtra;
}

/** inicio/fin en hora local (ms "UTC ingenuo"). El barrio es el de entrega. */
export function cotizar(aj: Ajustes, inicio: number, fin: number, barrio?: string | null, modeloId?: string | null, conductor: Conductor = {}): Cotizacion | null {
  if (!(fin > inicio)) return null;
  const horas = (fin - inicio) / 3_600_000;
  const diasReales = Math.max(1, Math.ceil((horas - (aj.toleranciaHoras || 0)) / 24 - 1e-9));
  const minimo = incluyeFiesta(aj, inicio, fin) ? Math.max(aj.minDias, aj.minDiasFiestas) : aj.minDias;
  const dias = Math.max(diasReales, minimo || 1);
  const base = aj.modelos.find((m) => m.id === modeloId)?.precioDia ?? aj.precioDia;
  let alquiler = 0, diasEspeciales = 0, diasFinde = 0;
  for (let i = 0; i < dias; i++) {
    const d = precioDelDia(aj, inicio + i * DAY, modeloId);
    alquiler += d.precio;
    if (d.tipo === 'especial') diasEspeciales++; else if (d.tipo === 'finde') diasFinde++;
  }
  const envioGratisPosible = dias >= aj.diasEnvioGratis;
  const envio = envioGratisPosible && esCerca(aj, barrio) ? 0 : aj.envio;
  const recargo = recargoBarrio(aj, barrio);
  const extraJoven = llevaExtra(aj, conductor) ? aj.extraJovenPorDia * dias : 0;
  const bruto = alquiler + envio + recargo + extraJoven;
  // Alquiler largo: un % de descuento sobre el total desde descuentoLargoDias días.
  const descuentoPct = aj.descuentoLargoPct > 0 && aj.descuentoLargoDias > 0 && dias >= aj.descuentoLargoDias ? aj.descuentoLargoPct : 0;
  const descuento = Math.round((bruto * descuentoPct) / 100);
  const pr = promoPara(aj, inicio, fin);
  if (pr) {
    // Promo: precio total fijo (incluye envío y barrio); el extra por conductor joven se suma igual.
    const ej = llevaExtra(aj, conductor) ? aj.extraJovenPorDia * diasReales : 0;
    return { diasReales, dias: diasReales, minimo: diasReales, alquiler: pr.total, envio: 0, recargo: 0, total: pr.total + ej, diasEspeciales: 0, diasFinde: 0, precioFinde: null,
      envioGratisPosible: false, extraJoven: ej, precioDia: base, descuento: 0, descuentoPct: 0, promo: pr.nombre };
  }
  return { diasReales, dias, minimo, alquiler, envio, recargo, total: bruto - descuento, diasEspeciales, diasFinde, precioFinde: diasFinde ? aj.precioFinde : null, envioGratisPosible, extraJoven, precioDia: base, descuento, descuentoPct };
}

/** Extender un alquiler N días desde su devolución: lo que corresponde cobrar de más (días al precio de cada
 *  día: semana, fin de semana/feriado y fechas especiales; y extra por conductor joven; sin envío) y si la nueva devolución cae en un día
 *  sin devoluciones. */
export function extension(aj: Ajustes, fin: number, dias: number, modeloId?: string | null, conductor: Conductor = {}) {
  let alquiler = 0;
  for (let i = 0; i < dias; i++) alquiler += precioDelDia(aj, fin + i * DAY, modeloId).precio;
  const extraJoven = llevaExtra(aj, conductor) ? aj.extraJovenPorDia * dias : 0;
  const nuevoFin = fin + dias * DAY;
  const dow = new Date(nuevoFin).getUTCDay();
  const problema = (aj.diasCerrados ?? []).includes(mmdd(nuevoFin)) ? 'Ese día estamos cerrados: no hay devoluciones.'
    : aj.soloDiasHabiles && (dow === 0 || dow === 6) ? 'La devolución caería sábado o domingo.' : null;
  return { nuevoFin, alquiler, extraJoven, sugerido: alquiler + extraJoven, problema };
}
