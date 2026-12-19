// Montevideo es UTC-3 todo el año (sin horario de verano).
// Las fechas locales se guardan como texto "YYYY-MM-DDTHH:mm" y se calculan como "UTC ingenuo".
export const OFFSET_H = -3;
export const DAY = 86_400_000;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const pad = (n: number) => String(n).padStart(2, '0');

export function parseLocal(s: string | null | undefined): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(s ?? ''));
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const d = new Date(t);
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null; // 31/02, etc.
  return t;
}
export function fmtLocal(t: number): string {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
export function ahoraLocal(now = Date.now()): number { return now + OFFSET_H * 3_600_000; }
export function humano(t: number): string {
  const d = new Date(t);
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}/${String(d.getUTCFullYear()).slice(2)} ${horaLinda(`${d.getUTCHours()}:${pad(d.getUTCMinutes())}`)}`;
}
/** Hora como la escribe Andrés: "08:00" → "8hr", "11:30" → "11:30hr". */
export function horaLinda(hhmm: string): string {
  const [h, m] = String(hhmm).split(':');
  return `${Number(h)}${m && m !== '00' ? ':' + m : ''}hr`;
}
export function mmdd(t: number): string { const d = new Date(t); return `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; }
export function diaLocal(t: number): string { return fmtLocal(t).slice(0, 10); }
/** Hora local → instante real (para calendarios). */
export function aInstante(t: number): Date { return new Date(t - OFFSET_H * 3_600_000); }
