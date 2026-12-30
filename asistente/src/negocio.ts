import { money, type Ajustes } from './config';
import {
  actualizarReserva, ahoraTxt, autos, porHueco, disponibilidad, documentosDe, insertarReserva, leerAjustes, log, ocupadas, reserva, uid,
  type Env, type Reserva,
} from './db';
import { aInstante, ahoraLocal, fmtLocal, humano, parseLocal } from './fechas';
import { cotizar, problemaDias } from './precio';
import { marcasEnArchivo } from './validar';
import { enviarDocumento, enviarTexto } from './whatsapp';

export const TIPOS_DOC = ['libreta_frente', 'libreta_dorso', 'constancia_domicilio'] as const;
export const NOMBRE_DOC: Record<string, string> = {
  libreta_frente: 'libreta (frente)', libreta_dorso: 'libreta (dorso)', constancia_domicilio: 'constancia de domicilio',
};

export function nombreModelo(aj: Ajustes, id: string) { return aj.modelos.find((m) => m.id === id)?.nombre ?? id; }

export interface NuevaReserva {
  waId: string | null; desde: string; hasta: string; modelo: string; barrio: string; direccion: string;
  nombre: string; telefono?: string | null; edad?: number | null; antiguedad?: number | null; notas?: string;
  estado?: Reserva['estado']; origen?: string; autoId?: string | null; total?: number | null;
  libreta?: Record<string, string>; sena?: number | null; excepcionFinde?: boolean;
}
/** Edad cumplida en la fecha dada (ambas YYYY-MM-DD…). */
export function edadEn(nac: string, fecha: string): number | null {
  const a = /^(\d{4})-(\d{2})-(\d{2})/.exec(nac), b = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha);
  if (!a || !b) return null;
  return +b[1] - +a[1] - (b[2] + b[3] < a[2] + a[3] ? 1 : 0);
}

/** Crea una reserva eligiendo una unidad libre del modelo. El precio lo calcula el servidor, nunca el modelo de IA. */
export async function crearReserva(env: Env, n: NuevaReserva): Promise<{ ok: true; reserva: Reserva } | { ok: false; error: string }> {
  const aj = await leerAjustes(env);
  const i = parseLocal(n.desde), f = parseLocal(n.hasta);
  if (i == null || f == null || f <= i) return { ok: false, error: 'Fechas inválidas.' };
  const dias = problemaDias(aj, i, f);
  if (dias && n.origen !== 'manual' && !n.excepcionFinde) return { ok: false, error: dias };
  const ini = fmtLocal(i), fin = fmtLocal(f);
  let autoId = n.autoId ?? null;
  if (!autoId) {
    const disp = await disponibilidad(env, aj, ini, fin);
    const d = disp.find((x) => x.modelo === n.modelo);
    if (!d) return { ok: false, error: `Modelo desconocido: ${n.modelo}` };
    if (!d.libres.length) return { ok: false, error: `No hay ${d.nombre} libre en esas fechas.` };
    autoId = d.libres[0].id;
  } else if (!(await autos(env)).some((a) => a.id === autoId)) {
    return { ok: false, error: `No existe el auto ${autoId}. Usá los ids que da cotizar.` };
  } else if ((await ocupadas(env, ini, fin)).some((r) => r.auto_id === autoId)) {
    return { ok: false, error: 'Ese auto ya está ocupado en esas fechas.' };
  }
  const auto = (await autos(env)).find((a) => a.id === autoId);
  const c = cotizar(aj, i, f, n.barrio, auto?.modelo ?? n.modelo, { edad: n.edad, antiguedad: n.antiguedad })!;
  const ahora = ahoraTxt();
  const r: Reserva = {
    id: uid('r'), auto_id: autoId, wa_id: n.waId, nombre: n.nombre, telefono: n.telefono ?? n.waId,
    edad: n.edad ?? (n.libreta?.fecha_nacimiento ? edadEn(n.libreta.fecha_nacimiento, ini) : null), antiguedad: n.antiguedad ?? null, direccion: n.direccion, barrio: n.barrio,
    libreta: JSON.stringify(n.libreta ?? {}), sena: n.sena ?? null,
    inicio: ini, fin, dias: c.dias, total: n.total ?? c.total, recargo: c.recargo, ubicacion: null,
    estado: n.estado ?? 'pendiente_docs', notas: n.notas ?? '',
    vence: null, pagado: 0, pago_nota: '', // sin plazo hasta que Andrés envía la reserva
    origen: n.origen ?? 'bot', creado: ahora, actualizado: ahora,
  };
  await insertarReserva(env, r);
  return { ok: true, reserva: r };
}

const DIA_CORTO = ['D.', 'L.', 'Ma.', 'Mi.', 'J.', 'Vie.', 'S.'];
/** "Vie.18/12/26 12:30" o "L.21/12/26 9h", como escribe Andrés. */
export function fechaCorta(t: number): string {
  const d = new Date(t);
  const hora = d.getUTCMinutes() ? `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}` : `${d.getUTCHours()}h`;
  return `${DIA_CORTO[d.getUTCDay()]}${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCFullYear()).slice(2)} ${hora}`;
}
/** "AAAA-MM-DD" → "dd/mm/aa". */
const fechaDoc = (s?: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? ''); return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : (s ?? ''); };
/** Cédula uruguaya con puntos y guion (1.930.170-6); cualquier otro documento queda como está. */
export function cedulaLinda(ci?: string): string {
  const d = String(ci ?? '').replace(/\D/g, '');
  if (!/^\d{7,8}$/.test(d) || /[a-z]/i.test(String(ci))) return String(ci ?? '');
  const cuerpo = d.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpo}-${d.slice(-1)}`;
}

/** 59899123456 → 099 123 456 (celulares de Uruguay); lo demás queda como está. */
export function telLindo(t: string) {
  const m = /^\+?598\s?(9\d)\s?(\d{3})\s?(\d{3})(.*)$/.exec(t);
  return m ? `0${m[1]} ${m[2]} ${m[3]}${m[4]}` : t;
}
export function datosPlantilla(aj: Ajustes, r: Reserva, modeloId: string, lib: Record<string, string> = {}) {
  const ini = parseLocal(r.inicio)!, fin = parseLocal(r.fin)!;
  const extranjera = lib.pais && !/^(uruguay|uy)$/i.test(lib.pais.trim());
  const libreta = [extranjera ? lib.pais : lib.departamento, lib.categoria, fechaDoc(lib.vencimiento)].filter(Boolean).join(' ');
  // Si ya pagó algo (la seña), el texto lo dice y no le pide la seña de nuevo.
  const pagado = Number(r.pagado) || 0, resto = r.total - (pagado || (r.sena ?? aj.sena));
  return {
    nombre: r.nombre ?? '', telefono: (r.telefono ?? '').split('\n').map((x) => telLindo(x.trim())).filter(Boolean).join(' / '), modelo: nombreModelo(aj, modeloId),
    desde: humano(ini), hasta: humano(fin), fechas: `${fechaCorta(ini)} a ${fechaCorta(fin)}`,
    direccion: r.direccion ?? '', barrio: r.barrio ?? '', dias: String(r.dias), total: money(r.total), notas: r.notas ?? '',
    senado: pagado >= r.total ? ' (pagado)' : pagado > 0 ? ` (señado con ${money(pagado)})` : '',
    sena: pagado ? '' : money(r.sena ?? aj.sena), resto: resto > 0 ? money(resto) : '', horasSena: pagado ? '' : String(aj.horasParaSena),
    cedula: cedulaLinda(lib.cedula), documento: cedulaLinda(lib.cedula), libreta, nacimiento: fechaDoc(lib.fecha_nacimiento),
    categoria: lib.categoria ?? '', vencimiento: fechaDoc(lib.vencimiento),
    departamento: (extranjera ? lib.pais : lib.departamento) ?? '', adicional: '',
  };
}
/** Reemplaza {campos}. Una línea con campos que quedan todos vacíos se saca (ej. falta leer la libreta). */
export function render(tpl: string, d: Record<string, string>) {
  return tpl.split('\n').flatMap((linea) => {
    const campos = [...linea.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => k in d);
    if (campos.length && campos.every((k) => !d[k])) return [];
    return [linea.replace(/\{(\w+)\}/g, (m, k) => (k in d ? d[k] : m))];
  }).join('\n').replace(/\n{3,}/g, '\n\n');
}
export async function textoReserva(env: Env, r: Reserva) {
  const aj = await leerAjustes(env);
  const a = (await autos(env)).find((x) => x.id === r.auto_id);
  const lib: Record<string, string> = {};
  for (const d of await documentosDe(env, '', r.id)) if (d.tipo?.startsWith('libreta') && d.datos) Object.assign(lib, JSON.parse(d.datos));
  // Lo cargado a mano en la reserva manda sobre lo leído de las fotos.
  const man = JSON.parse(r.libreta || '{}') as Record<string, unknown>;
  for (const [k, v] of Object.entries(man)) if (v && typeof v === 'string') lib[k] = v;
  const adicional = textoAdicionales(man.adicionales);
  let tpl = aj.plantillaReserva;
  if (adicional && !tpl.includes('{adicional}')) tpl = /\{nacimiento\}.*\n/.test(tpl) ? tpl.replace(/(\{nacimiento\}.*\n)/, '$1{adicional}\n') : tpl + '\n\n{adicional}';
  return render(tpl, { ...datosPlantilla(aj, r, a?.modelo ?? '', lib), adicional });
}
/** Bloque de conductores adicionales para el texto de la reserva. */
export function textoAdicionales(x: unknown) {
  if (!Array.isArray(x)) return '';
  return (x as Record<string, string>[]).map((a) => ['', `👥 Conductor adicional: ${a.nombre ?? ''}`,
    a.cedula ? `Documento: ${cedulaLinda(a.cedula)}` : '',
    a.departamento || a.pais ? `Libreta de: ${a.pais && !/^(uruguay|uy)$/i.test(a.pais.trim()) ? a.pais : a.departamento || a.pais}` : '',
    a.categoria || a.vencimiento ? `Categoría y Vto.: ${[a.categoria, fechaDoc(a.vencimiento)].filter(Boolean).join(' ')}` : '',
    a.fecha_nacimiento ? `Fecha Nac.: ${fechaDoc(a.fecha_nacimiento)}` : ''].filter((l, i) => i === 0 || l).join('\n')).join('\n').replace(/^\n/, '');
}

// ---------- calendario ----------
const pad = (n: number) => String(n).padStart(2, '0');
function icsFecha(d: Date) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}
const icsEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function plegar(l: string) {
  const out: string[] = [];
  while (l.length > 73) { out.push(l.slice(0, 73)); l = ' ' + l.slice(73); }
  out.push(l);
  return out.join('\r\n');
}
export interface Evento { uid: string; inicio: number; fin: number; titulo: string; lugar?: string; desc?: string; avisoMin?: number }
export function ics(eventos: Evento[], nombreCal?: string) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Don Andres Rent a Car//Panel//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  if (nombreCal) L.push(`X-WR-CALNAME:${icsEsc(nombreCal)}`, 'X-WR-TIMEZONE:America/Montevideo', 'REFRESH-INTERVAL;VALUE=DURATION:PT15M');
  const stamp = icsFecha(new Date());
  for (const e of eventos) {
    L.push('BEGIN:VEVENT', `UID:${e.uid}@donandresrentacar`, `DTSTAMP:${stamp}`,
      `DTSTART:${icsFecha(aInstante(e.inicio))}`, `DTEND:${icsFecha(aInstante(e.fin))}`, `SUMMARY:${icsEsc(e.titulo)}`);
    if (e.lugar) L.push(`LOCATION:${icsEsc(e.lugar)}`);
    if (e.desc) L.push(`DESCRIPTION:${icsEsc(e.desc)}`);
    if (e.avisoMin) L.push('BEGIN:VALARM', `TRIGGER:-PT${e.avisoMin}M`, 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.titulo)}`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(plegar).join('\r\n') + '\r\n';
}

/** Evento para el cliente: entrega y devolución, con aviso. */
export async function icsCliente(env: Env, r: Reserva) {
  const aj = await leerAjustes(env);
  const lugar = [r.direccion, r.barrio].filter(Boolean).join(', ');
  const i = parseLocal(r.inicio)!, f = parseLocal(r.fin)!;
  return ics([
    { uid: `${r.id}-e`, inicio: i, fin: i + 30 * 60_000, titulo: `Entrega del auto – ${aj.negocio}`, lugar, avisoMin: aj.avisoMin },
    { uid: `${r.id}-d`, inicio: f, fin: f + 30 * 60_000, titulo: `Devolución del auto – ${aj.negocio}`, lugar, avisoMin: aj.avisoMin },
  ], `${aj.negocio}${aj.telefono ? ' – ' + aj.telefono : ''}`);
}

/** Calendario de la dueña (suscripción desde el iPhone). */
export async function icsDuena(env: Env) {
  const aj = await leerAjustes(env);
  const lista = await autos(env);
  const rs = (await env.DB.prepare(`SELECT * FROM reservas WHERE estado IN ('pendiente_docs','pendiente_aprobacion','pendiente_sena','confirmada')
    AND fin >= ?1 ORDER BY inicio`).bind(fmtLocal(ahoraLocal() - 60 * 86_400_000)).all<Reserva>()).results;
  const ev: Evento[] = [];
  for (const r of rs) {
    const a = lista.find((x) => x.id === r.auto_id);
    const pref = r.estado === 'confirmada' ? '' : r.estado === 'pendiente_sena' ? '💸 ' : '⏳ ';
    const lugar = [r.direccion, r.barrio].filter(Boolean).join(', ');
    const desc = `${r.nombre ?? ''} ${(r.telefono ?? '').split('\n').map((x) => x.trim()).filter(Boolean).join(' / ')}\n${a?.nombre ?? r.auto_id} · ${r.dias} días · ${money(r.total)}\nEstado: ${r.estado}`;
    const i = parseLocal(r.inicio)!, f = parseLocal(r.fin)!;
    ev.push({ uid: `${r.id}-e`, inicio: i, fin: i + 30 * 60_000, titulo: `${pref}🔑 Entregar ${a?.nombre ?? ''} – ${r.nombre ?? ''}`, lugar, desc, avisoMin: aj.avisoMin });
    ev.push({ uid: `${r.id}-d`, inicio: f, fin: f + 30 * 60_000, titulo: `${pref}↩️ Retirar ${a?.nombre ?? ''} – ${r.nombre ?? ''}`, lugar, desc, avisoMin: aj.avisoMin });
  }
  return ics(ev, `${aj.negocio} – Reservas`);
}

export async function tokenIcs(env: Env, id: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.CAL_TOKEN), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(id)));
  return [...mac.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Confirma que la unidad de la reserva sigue libre; si no, busca otra del mismo modelo. */
export async function asegurarAuto(env: Env, r: Reserva): Promise<{ ok: true; autoId: string } | { ok: false; error: string }> {
  const aj = await leerAjustes(env);
  const occ = new Set((await ocupadas(env, r.inicio, r.fin, r.id)).map((x) => x.auto_id));
  if (r.auto_id && !occ.has(r.auto_id)) return { ok: true, autoId: r.auto_id };
  const lista = await autos(env);
  const modelo = lista.find((x) => x.id === r.auto_id)?.modelo;
  const otro = porHueco(lista.filter((x) => x.modelo === modelo && !occ.has(x.id)),
    (await env.DB.prepare(`SELECT auto_id, inicio, fin FROM reservas WHERE estado IN ('pendiente_sena','confirmada') AND id != ?1`).bind(r.id).all<Reserva>()).results, r.inicio, r.fin)[0];
  if (otro) return { ok: true, autoId: otro.id };
  const libres = aj.modelos.filter((m) => lista.some((x) => x.modelo === m.id && !occ.has(x.id))).map((m) => m.nombre);
  return { ok: false, error: `Ya no hay ${nombreModelo(aj, modelo ?? '')} libre en esas fechas.${libres.length ? ` Libres: ${libres.join(', ')}.` : ' No hay ningún auto libre.'}` };
}

export const enCopiloto = (env: Env) => !env.WA_TOKEN || env.WA_MODE === 'copiloto';
export const linkIcs = async (env: Env, id: string) => `${env.PUBLIC_URL}/ics/${id}/${await tokenIcs(env, id)}.ics`;
export const linkWa = (waId: string | null, texto: string) => (waId ? `https://wa.me/${waId}?text=${encodeURIComponent(texto)}` : null);

/** Guarda un archivo del cliente (foto o PDF) y revisa sus metadatos. */
export async function guardarDocumento(env: Env, waId: string, bytes: ArrayBuffer, mime: string) {
  const id = uid('d');
  const key = `${waId}/${id}`;
  await env.DOCS.put(key, bytes, { metadata: { mime } });
  const alertas = marcasEnArchivo(bytes);
  await env.DB.prepare(`INSERT INTO documentos (id, wa_id, r2_key, mime, alertas, creado) VALUES (?1, ?2, ?3, ?4, ?5, ?6)`)
    .bind(id, waId, key, mime, alertas.length ? JSON.stringify(alertas) : null, ahoraTxt()).run();
  const url = `${env.PUBLIC_URL}/media/${id}/${await tokenIcs(env, id)}`;
  return { id, url, alertas };
}

/** Andrés aprueba: el cliente recibe la reserva, los datos para la seña y el evento de calendario. */
export async function aprobar(env: Env, id: string, igual = false): Promise<{ ok: boolean; error?: string; texto: string; wa?: string | null }> {
  const aj = await leerAjustes(env);
  const r = await reserva(env, id);
  if (!r) return { ok: false, error: 'No existe', texto: '' };
  // "Aprobar igual": Andrés decide aprobar aunque falten documentos o la ubicación.
  if (r.estado !== 'pendiente_aprobacion' && !(igual && r.estado === 'pendiente_docs')) return { ok: false, error: `No se puede aprobar: la reserva está en estado ${r.estado}.`, texto: '' };
  const a = await asegurarAuto(env, r);
  if (!a.ok) return { ok: false, error: a.error, texto: '' };
  r.auto_id = a.autoId;
  await actualizarReserva(env, id, { auto_id: a.autoId, estado: 'pendiente_sena', vence: fmtLocal(ahoraLocal() + aj.horasParaSena * 3_600_000) });
  const link = await linkIcs(env, r.id);
  let texto = await textoReserva(env, r);
  if (enCopiloto(env) || !r.wa_id) {
    texto += `\n\n📅 Agregá la entrega y la devolución a tu calendario: ${link}`;
    if (r.wa_id) await log(env, r.wa_id, 'sistema', 'Reserva aprobada; texto listo para enviar.');
    return { ok: true, texto, wa: linkWa(r.wa_id, texto) };
  }
  try {
    await enviarTexto(env, r.wa_id, texto);
    await enviarDocumento(env, r.wa_id, link, 'Reserva.ics', 'Tocá el archivo para agregar la entrega y la devolución a tu calendario 📅');
    await log(env, r.wa_id, 'bot', texto);
    return { ok: true, texto };
  } catch (e) {
    await log(env, r.wa_id, 'sistema', `No se pudo enviar: ${(e as Error).message}`);
    return { ok: false, error: `Quedó aprobada pero no se pudo enviar por WhatsApp (${(e as Error).message}). Copiá el texto y mandáselo vos.`, texto, wa: linkWa(r.wa_id, texto) };
  }
}

/** Andrés verificó la transferencia de la seña: la reserva queda confirmada. */
/** Registra lo cobrado. Si estaba pendiente y pagó algo, queda confirmada (sin mensaje al cliente). */
/** Un pago puntual: lo que pagó el cliente por un medio, con el recargo (comisión) aparte. */
export async function agregarPago(env: Env, id: string, pagoCliente: number, medio: string, recargo: number, nota: string): Promise<{ ok: boolean; error?: string; id?: string }> {
  const r = await reserva(env, id);
  if (!r) return { ok: false, error: 'No existe' };
  recargo = Math.round(Number(recargo) || 0); pagoCliente = Math.round(Number(pagoCliente));
  if (!Number.isFinite(pagoCliente) || pagoCliente <= 0) return { ok: false, error: 'Poné cuánto pagó.' };
  if (recargo < 0 || recargo >= pagoCliente) return { ok: false, error: 'El recargo tiene que ser menor que lo que pagó.' };
  const neto = pagoCliente - recargo;
  const cambios: Partial<Reserva> = {};
  if (['pendiente_docs', 'pendiente_aprobacion', 'pendiente_sena', 'vencida'].includes(r.estado)) {
    if (r.estado === 'vencida') {
      const a = await asegurarAuto(env, r);
      if (!a.ok) return { ok: false, error: a.error };
      cambios.auto_id = a.autoId;
    }
    cambios.estado = 'confirmada'; cambios.vence = null;
  }
  const pid = uid('p');
  const resumen = [r.pago_nota, `${medio || 'Pago'} ${money(pagoCliente)}${recargo ? ` (recargo ${money(recargo)})` : ''}`].filter(Boolean).join(' + ');
  await env.DB.prepare(`INSERT INTO pagos (id, reserva_id, monto, fecha, nota, medio, recargo) VALUES (?1,?2,?3,?4,?5,?6,?7)`)
    .bind(pid, id, neto, ahoraTxt(), nota.trim(), medio.trim(), recargo).run();
  await env.DB.prepare(`UPDATE reservas SET pagado=COALESCE(pagado,0)+?2, pago_nota=?3, actualizado=?4 WHERE id=?1`).bind(id, neto, resumen.slice(0, 300), ahoraTxt()).run();
  if (Object.keys(cambios).length) await actualizarReserva(env, id, cambios);
  return { ok: true, id: pid };
}
/** Borra un pago cargado por error y lo descuenta de lo cobrado. */
export async function quitarPago(env: Env, pagoId: string): Promise<{ ok: boolean; error?: string }> {
  const p = await env.DB.prepare(`SELECT reserva_id, monto FROM pagos WHERE id=?1`).bind(pagoId).first<{ reserva_id: string; monto: number }>();
  if (!p) return { ok: false, error: 'No existe' };
  await env.DB.batch([env.DB.prepare(`DELETE FROM pagos WHERE id=?1`).bind(pagoId),
    env.DB.prepare(`UPDATE reservas SET pagado=MAX(0,COALESCE(pagado,0)-?2), actualizado=?3 WHERE id=?1`).bind(p.reserva_id, p.monto, ahoraTxt())]);
  return { ok: true };
}
export async function registrarPago(env: Env, id: string, monto: number, nota: string): Promise<{ ok: boolean; error?: string }> {
  const r = await reserva(env, id);
  if (!r) return { ok: false, error: 'No existe' };
  if (!Number.isFinite(monto) || monto < 0) return { ok: false, error: 'Monto inválido' };
  const cambios: Partial<Reserva> = { pagado: Math.round(monto), pago_nota: nota.trim() };
  if (monto > 0 && ['pendiente_docs', 'pendiente_aprobacion', 'pendiente_sena', 'vencida'].includes(r.estado)) {
    if (r.estado === 'vencida') {
      const a = await asegurarAuto(env, r);
      if (!a.ok) return { ok: false, error: a.error };
      cambios.auto_id = a.autoId;
    }
    cambios.estado = 'confirmada'; cambios.vence = null;
  }
  await actualizarReserva(env, id, cambios);
  return { ok: true };
}

export async function senaRecibida(env: Env, id: string, sinSena = false): Promise<{ ok: boolean; error?: string; texto?: string; wa?: string | null }> {
  const r = await reserva(env, id);
  if (!r) return { ok: false, error: 'No existe' };
  if (r.estado !== 'pendiente_sena' && r.estado !== 'vencida') return { ok: false, error: `La reserva está en estado ${r.estado}.` };
  if (r.estado === 'vencida') {
    // Pagó tarde: se le asigna si el auto (u otro igual) sigue libre.
    const a = await asegurarAuto(env, r);
    if (!a.ok) return { ok: false, error: `${a.error} Ofrecele otro auto o cambiar la reserva; si no acepta, se le devuelve la seña.` };
    r.auto_id = a.autoId;
  }
  const aj = await leerAjustes(env);
  // «Confirmar sin seña»: Andrés la confirma igual (ej. cliente de confianza); no se anota ningún pago.
  if (sinSena) { await actualizarReserva(env, id, { auto_id: r.auto_id, estado: 'confirmada', vence: null }); return { ok: true }; }
  await actualizarReserva(env, id, { auto_id: r.auto_id, estado: 'confirmada', vence: null, pagado: Math.max(r.pagado ?? 0, r.sena ?? aj.sena), pago_nota: r.pago_nota || 'Seña' });
  const texto = `¡Recibimos la seña! 🙌 Tu reserva quedó *confirmada*: ${humano(parseLocal(r.inicio)!)} en ${[r.direccion, r.barrio].filter(Boolean).join(', ')}. Te avisamos 15 minutos antes de llegar.`;
  if (enCopiloto(env) || !r.wa_id) return { ok: true, texto, wa: linkWa(r.wa_id, texto) };
  try { await enviarTexto(env, r.wa_id, texto); await log(env, r.wa_id, 'bot', texto); return { ok: true }; }
  catch (e) { return { ok: false, error: `Quedó confirmada pero no se pudo avisar por WhatsApp: ${(e as Error).message}`, texto, wa: linkWa(r.wa_id, texto) }; }
}

export async function avisarDuena(env: Env, texto: string) {
  await log(env, 'duena', 'sistema', texto);
  if (!env.OWNER_WA || enCopiloto(env)) return;
  try { await enviarTexto(env, env.OWNER_WA, texto); } catch (e) { console.log('aviso a la dueña falló', (e as Error).message); }
}
