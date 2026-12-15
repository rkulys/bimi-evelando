import type { Ajustes } from './config';
import { DAY, mmdd } from './fechas';

export function normalizar(s: string | null | undefined): string {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

export function recargoBarrio(aj: Ajustes, barrio: string | null | undefined): number {
  const b = normalizar(barrio);
  if (!b) return 0;
  for (const [k, v] of Object.entries(aj.recargoLejos)) if (normalizar(k) === b) return Number(v) || 0;
  return 0;
}
export function noLlegamos(aj: Ajustes, barrio: string | null | undefined): boolean {
  const b = normalizar(barrio);
  return !!b && aj.barriosNoLlegamos.some((x) => normalizar(x) === b);
}

export interface Cotizacion {
  diasReales: number;
  dias: number;
  alquiler: number;
  envio: number;
  recargo: number;
  total: number;
  diasEspeciales: number;
}

/** inicio/fin en hora local (ms "UTC ingenuo"). */
export function cotizar(aj: Ajustes, inicio: number, fin: number, recargo = 0, modeloId?: string | null): Cotizacion | null {
  if (!(fin > inicio)) return null;
  const horas = (fin - inicio) / 3_600_000;
  const diasReales = Math.max(1, Math.ceil((horas - (aj.toleranciaHoras || 0)) / 24 - 1e-9));
  const dias = Math.max(diasReales, aj.minDias || 1);
  const modelo = aj.modelos.find((m) => m.id === modeloId);
  const base = modelo?.precioDia ?? aj.precioDia;
  let alquiler = 0, diasEspeciales = 0;
  for (let i = 0; i < dias; i++) {
    const esp = aj.especiales[mmdd(inicio + i * DAY)];
    if (esp != null) { alquiler += Number(esp); diasEspeciales++; } else alquiler += base;
  }
  const envio = dias >= aj.diasEnvioGratis ? 0 : aj.envio;
  return { diasReales, dias, alquiler, envio, recargo, total: alquiler + envio + recargo, diasEspeciales };
}
