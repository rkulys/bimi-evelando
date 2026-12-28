import type { Ajustes } from './config';
import { DAY, mmdd } from './fechas';

export function normalizar(s: string | null | undefined): string {
  // «El Pinar (Canelones)» cuenta como «El Pinar».
  return String(s ?? '').replace(/\(.*?\)/g, ' ').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}
const en = (lista: string[], barrio: string | null | undefined) => {
  const b = normalizar(barrio);
  return !!b && lista.some((x) => normalizar(x) === b);
};

export function recargoBarrio(aj: Ajustes, barrio: string | null | undefined): number {
  const b = normalizar(barrio);
  if (!b) return 0;
  for (const [k, v] of Object.entries(aj.recargoLejos)) if (normalizar(k) === b) return Number(v) || 0;
  return 0;
}
export const noLlegamos = (aj: Ajustes, barrio: string | null | undefined) => en(aj.barriosNoLlegamos, barrio);
export const esCerca = (aj: Ajustes, barrio: string | null | undefined) => en(aj.barriosCerca, barrio);

/** Entregas y devoluciones solo de lunes a viernes. Devuelve el problema o null. */
export function problemaDias(aj: Ajustes, inicio: number, fin: number): string | null {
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

export interface Cotizacion {
  diasReales: number; dias: number; minimo: number;
  alquiler: number; envio: number; recargo: number; total: number;
  diasEspeciales: number; envioGratisPosible: boolean; extraJoven: number; precioDia: number; descuento: number; descuentoPct: number;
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
  let alquiler = 0, diasEspeciales = 0;
  for (let i = 0; i < dias; i++) {
    const esp = aj.especiales[mmdd(inicio + i * DAY)];
    if (esp != null) { alquiler += Number(esp); diasEspeciales++; } else alquiler += base;
  }
  const envioGratisPosible = dias >= aj.diasEnvioGratis;
  const envio = envioGratisPosible && esCerca(aj, barrio) ? 0 : aj.envio;
  const recargo = recargoBarrio(aj, barrio);
  const extraJoven = llevaExtra(aj, conductor) ? aj.extraJovenPorDia * dias : 0;
  const bruto = alquiler + envio + recargo + extraJoven;
  // Alquiler largo: un % de descuento sobre el total desde descuentoLargoDias días.
  const descuentoPct = aj.descuentoLargoPct > 0 && aj.descuentoLargoDias > 0 && dias >= aj.descuentoLargoDias ? aj.descuentoLargoPct : 0;
  const descuento = Math.round((bruto * descuentoPct) / 100);
  return { diasReales, dias, minimo, alquiler, envio, recargo, total: bruto - descuento, diasEspeciales, envioGratisPosible, extraJoven, precioDia: base, descuento, descuentoPct };
}

/** Extender un alquiler N días desde su devolución: lo que corresponde cobrar de más (días al precio de cada
 *  día, con fechas especiales y extra por conductor joven; sin envío) y si la nueva devolución cae en un día
 *  sin devoluciones. */
export function extension(aj: Ajustes, fin: number, dias: number, modeloId?: string | null, conductor: Conductor = {}) {
  const base = aj.modelos.find((m) => m.id === modeloId)?.precioDia ?? aj.precioDia;
  let alquiler = 0;
  for (let i = 0; i < dias; i++) { const esp = aj.especiales[mmdd(fin + i * DAY)]; alquiler += esp != null ? Number(esp) : base; }
  const extraJoven = llevaExtra(aj, conductor) ? aj.extraJovenPorDia * dias : 0;
  const nuevoFin = fin + dias * DAY;
  const dow = new Date(nuevoFin).getUTCDay();
  const problema = (aj.diasCerrados ?? []).includes(mmdd(nuevoFin)) ? 'Ese día estamos cerrados: no hay devoluciones.'
    : aj.soloDiasHabiles && (dow === 0 || dow === 6) ? 'La devolución caería sábado o domingo.' : null;
  return { nuevoFin, alquiler, extraJoven, sugerido: alquiler + extraJoven, problema };
}
