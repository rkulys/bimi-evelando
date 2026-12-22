// Conector MCP de RENT098: Claude (en claude.ai o en la app) usa el sistema igual que el panel.
// Cada herramienta llama a la misma API del panel, así el comportamiento es idéntico.
// Protocolo: MCP "streamable HTTP" sin sesión (JSON-RPC por POST, respuesta en JSON).
import { sistema } from './agente';
import { type Ajustes } from './config';
import { guardarAjustes, leerAjustes, log, tocarChat, uid, ahoraTxt, type Env } from './db';

export type LlamarApi = (metodo: string, ruta: string, cuerpo?: unknown) => Promise<{ status: number; data: Record<string, unknown> }>;

interface Herramienta {
  name: string; title: string; description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint?: boolean; destructiveHint?: boolean; idempotentHint?: boolean; openWorldHint?: boolean };
  run: (a: Record<string, unknown>, env: Env, api: LlamarApi) => Promise<unknown>;
}

const s = (description: string) => ({ type: 'string', description });
const n = (description: string) => ({ type: 'number', description });
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties, required, additionalProperties: false });
const LEER = { readOnlyHint: true, openWorldHint: false };
const ESCRIBIR = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const BORRAR = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

/** Celular en el formato de WhatsApp (5989XXXXXXX). */
export function waDe(cel: unknown): string {
  let d = String(cel ?? '').replace(/\D/g, '');
  if (/^09\d{7}$/.test(d)) d = '598' + d.slice(1);
  else if (/^9\d{7}$/.test(d)) d = '598' + d;
  return d;
}

/** Lo que conviene que Claude sepa de una reserva (sin links ni datos internos de más). */
function resumenReserva(r: Record<string, unknown>) {
  const { id, nombre, wa_id, telefono, auto_id, inicio, fin, dias, total, pagado, peajes, estado, direccion, barrio, edad, antiguedad, notas, sena, pago_nota } = r as Record<string, unknown>;
  const debe = Number(total || 0) + Number(peajes || 0);
  return { id, nombre, celular: wa_id, telefonos: telefono, auto: auto_id, entrega: inicio, devolucion: fin, dias, total, peajes, pagado, falta_cobrar: Math.max(0, debe - Number(pagado || 0)), estado, direccion, barrio, edad, antiguedad_libreta: antiguedad, sena, pagos: pago_nota, notas };
}

const HERRAMIENTAS: Herramienta[] = [
  {
    name: 'instrucciones', title: 'Reglas del negocio',
    description: 'Llamala SIEMPRE al empezar a atender. Devuelve cómo hay que responder a los clientes de Don Andrés Rent a Car (estilo, pasos, reglas, precios), los ajustes que Andrés fue enseñando (tienen prioridad sobre todo lo demás), la plantilla de la reserva, las formas de pago y los autos.',
    inputSchema: obj({}), annotations: LEER,
    run: async (_a, env, api) => {
      const aj = await leerAjustes(env);
      const res = await api('GET', '/resumen');
      return {
        reglas: sistema(aj, true),
        historial: 'Cada vez que pegues un borrador en WhatsApp, llamá a anotar_conversacion (sin preguntar) con el celular, el nombre, los mensajes nuevos del cliente y el borrador, así queda en Clientes del panel.',
        ojo: 'Estas reglas son también las del copiloto del panel. Acá NO existen guardar_datos_cliente, registrar_documento, registrar_ubicacion, derivar_a_humano ni cancelar_reserva: los datos del cliente van en crear_reserva o editar_reserva (con su OK); los documentos los mirás vos en el chat (con el mismo cuidado: legibles, vigentes y que no sean falsos ni hechos con IA); y lo que habría que derivar o cancelar, se lo decís al usuario y no respondés vos.',
        ajustes_aprendidos: (aj.aprendido ?? []).map((x) => ({ id: x.id, regla: x.texto, desde: x.ts })),
        plantilla_reserva: aj.plantillaReserva,
        formas_de_pago: aj.formasPago,
        telefono: aj.telefono,
        autos: res.data.autos,
        ahora: res.data.ahora,
      };
    },
  },
  {
    name: 'cotizar', title: 'Cotizar y ver disponibilidad',
    description: 'Calcula el total del alquiler con las reglas del sistema y dice qué autos están libres. Usala SIEMPRE antes de dar un precio: nunca calcules vos. Al cliente se le dice solo el total, sin desglose.',
    inputSchema: obj({
      desde: s('Entrega, AAAA-MM-DDTHH:MM, hora de Montevideo (si no dijo hora, 11:30)'),
      hasta: s('Devolución, AAAA-MM-DDTHH:MM (lo normal 08:00)'),
      edad: n('Edad de quien maneja'), antiguedad_libreta: n('Años de libreta'),
      barrio: s('Barrio donde vive (o donde se aloja si es turista)'), modelo: s('id del modelo, si pidió uno'),
    }, ['desde', 'hasta', 'edad', 'antiguedad_libreta']),
    annotations: LEER,
    run: async (a, _e, api) => (await api('POST', '/cotizar', { desde: a.desde, hasta: a.hasta, edad: a.edad, antiguedad: a.antiguedad_libreta, barrio: a.barrio ?? '', modelo: a.modelo })).data,
  },
  {
    name: 'buscar', title: 'Buscar cliente o reserva',
    description: 'Busca reservas y conversaciones por nombre, celular o número del auto (ej. 44). Sirve para saber si el que escribe ya alquiló o tiene una reserva.',
    inputSchema: obj({ texto: s('Nombre, parte del nombre, celular o número del auto') }, ['texto']), annotations: LEER,
    run: async (a, env) => {
      const q = String(a.texto ?? '').trim();
      if (q.length < 2) return { error: 'Escribí al menos 2 letras o números.' };
      const dg = q.replace(/\D/g, '').replace(/^598/, '').replace(/^0/, '');
      const like = `%${q}%`, likeD = dg.length >= 4 ? `%${dg}%` : '%__nada__%';
      const rs = (await env.DB.prepare(`SELECT * FROM reservas WHERE nombre LIKE ?1 OR auto_id LIKE ?1 OR direccion LIKE ?1 OR telefono LIKE ?2 OR wa_id LIKE ?2
        OR replace(replace(telefono,' ',''),'-','') LIKE ?2 ORDER BY inicio DESC LIMIT 20`).bind(like, likeD).all()).results;
      const cs = (await env.DB.prepare(`SELECT wa_id, nombre, ultimo, atencion FROM chats WHERE nombre LIKE ?1 OR wa_id LIKE ?2 ORDER BY ultimo DESC LIMIT 10`).bind(like, likeD).all()).results;
      return { reservas: rs.map(resumenReserva), conversaciones: cs };
    },
  },
  {
    name: 'agenda', title: 'Agenda y pendientes',
    description: 'Reservas activas y pendientes: para aprobar, esperando seña, esperando documentos, entregas y devoluciones próximas, y cuánto falta cobrar de cada una.',
    inputSchema: obj({}), annotations: LEER,
    run: async (_a, _e, api) => {
      const d = (await api('GET', '/resumen')).data as { reservas: Record<string, unknown>[]; ahora: string; chats: { wa_id: string; nombre: string; atencion: string | null }[] };
      return { ahora: d.ahora, reservas: d.reservas.filter((r) => !['cancelada', 'rechazada'].includes(String(r.estado))).map(resumenReserva), te_necesitan: d.chats.filter((c) => c.atencion).map((c) => ({ celular: c.wa_id, nombre: c.nombre, motivo: c.atencion })) };
    },
  },
  {
    name: 'ver_reserva', title: 'Ver una reserva',
    description: 'Todos los datos de una reserva, con sus pagos.',
    inputSchema: obj({ id: s('id de la reserva') }, ['id']), annotations: LEER,
    run: async (a, env) => {
      const r = await env.DB.prepare(`SELECT * FROM reservas WHERE id=?1`).bind(String(a.id)).first();
      if (!r) return { error: 'No existe esa reserva.' };
      const pagos = (await env.DB.prepare(`SELECT monto, fecha, medio, nota, recargo FROM pagos WHERE reserva_id=?1 ORDER BY fecha`).bind(String(a.id)).all()).results;
      return { ...resumenReserva(r), detalle_pagos: pagos };
    },
  },
  {
    name: 'conversacion', title: 'Historial guardado de un cliente',
    description: 'Lo que quedó guardado en el sistema de la conversación con un cliente (mensajes anotados y lo que se le cotizó). WhatsApp Web sigue siendo la fuente principal: esto completa.',
    inputSchema: obj({ celular: s('Celular del cliente (099… o 598…)') }, ['celular']), annotations: LEER,
    run: async (a, _e, api) => (await api('GET', `/chats/${waDe(a.celular)}/mensajes`)).data,
  },
  {
    name: 'anotar_conversacion', title: 'Anotar mensajes en el sistema',
    description: 'Guarda en el sistema (Clientes del panel) lo que escribió el cliente y la respuesta. Usala SIEMPRE, sin preguntar, cada vez que pegás un borrador en WhatsApp: celular, nombre, los mensajes nuevos del cliente (solo los que todavía no están: fijate con conversacion) y el borrador pegado como enviado. Si el usuario después lo cambia, volvé a llamarla con el texto final.',
    inputSchema: obj({
      celular: s('Celular del cliente'), nombre: s('Nombre del cliente, si se sabe'),
      del_cliente: s('Lo que escribió el cliente (texto)'), enviado: s('Lo que se le mandó (texto final, tal cual se envió)'),
    }, ['celular']), annotations: ESCRIBIR,
    run: async (a, env, api) => {
      const w = waDe(a.celular);
      if (w.length < 8) return { error: 'Celular inválido' };
      await tocarChat(env, w, a.nombre ? String(a.nombre) : null);
      if (a.del_cliente) await log(env, w, 'cliente', String(a.del_cliente));
      if (a.enviado) await api('POST', `/chats/${w}/enviar`, { texto: String(a.enviado) });
      return { ok: true };
    },
  },
  {
    name: 'leer_reserva_de_texto', title: 'Armar reserva desde un texto',
    description: 'Lee un texto de reserva (por ejemplo uno ya mandado por WhatsApp) y devuelve los campos para crear_reserva. No guarda nada.',
    inputSchema: obj({ texto: s('Texto de la reserva') }, ['texto']), annotations: LEER,
    run: async (a, _e, api) => (await api('POST', '/reservas/leer', { texto: a.texto })).data,
  },
  {
    name: 'crear_reserva', title: 'Crear reserva',
    description: 'Crea una reserva CONFIRMADA en el sistema (igual que "Nueva reserva" en el panel). Usala SOLO cuando el usuario lo pidió o aprobó explicitamente, después de mostrarle los datos. Si no pasás total, se calcula con los precios del sistema.',
    inputSchema: obj({
      auto_id: s('id del auto (de instrucciones o cotizar)'), desde: s('Entrega AAAA-MM-DDTHH:MM'), hasta: s('Devolución AAAA-MM-DDTHH:MM'),
      nombre: s('Nombre y apellido de quien maneja'), telefonos: s('Uno por renglón, con quién es (ej. 099 123 456 Juan)'),
      edad: n('Edad'), direccion: s('Dirección de entrega'), barrio: s('Barrio'), total: n('Solo si se acordó otro precio'),
      sena: n('Seña ya pagada (0 si no pagó)'), notas: s('Notas internas'),
      cedula: s('Cédula'), fecha_nacimiento: s('AAAA-MM-DD'), departamento: s('Depto. o país de la libreta'), categoria: s('Categoría'), vencimiento: s('Vencimiento libreta AAAA-MM-DD'),
    }, ['auto_id', 'desde', 'hasta', 'nombre']), annotations: ESCRIBIR,
    run: async (a, _e, api) => {
      const r = await api('POST', '/reservas', {
        auto_id: a.auto_id, desde: a.desde, hasta: a.hasta, nombre: a.nombre, telefono: a.telefonos ?? '', edad: a.edad ?? '', direccion: a.direccion ?? '', barrio: a.barrio ?? '',
        total: a.total, sena: a.sena ?? '', notas: a.notas ?? '',
        libreta: { cedula: a.cedula ?? '', fecha_nacimiento: a.fecha_nacimiento ?? '', departamento: a.departamento ?? '', categoria: a.categoria ?? '', vencimiento: a.vencimiento ?? '', adicionales: [] },
      });
      const d = r.data as { ok?: boolean; reserva?: Record<string, unknown>; error?: string };
      return d.ok && d.reserva ? { ok: true, reserva: resumenReserva(d.reserva) } : d;
    },
  },
  {
    name: 'editar_reserva', title: 'Editar reserva',
    description: 'Cambia datos de una reserva (fechas, auto, dirección, total, notas…). Solo lo que pases cambia. Pedí confirmación al usuario antes.',
    inputSchema: obj({
      id: s('id de la reserva'), auto_id: s('Otro auto'), desde: s('Nueva entrega AAAA-MM-DDTHH:MM'), hasta: s('Nueva devolución'),
      nombre: s('Nombre'), telefonos: s('Teléfonos'), edad: n('Edad'), direccion: s('Dirección'), barrio: s('Barrio'), total: n('Total acordado'), notas: s('Notas'),
    }, ['id']), annotations: ESCRIBIR,
    run: async (a, _e, api) => {
      const b: Record<string, unknown> = {};
      for (const [k, v] of Object.entries({ auto_id: a.auto_id, inicio: a.desde, fin: a.hasta, nombre: a.nombre, telefono: a.telefonos, edad: a.edad, direccion: a.direccion, barrio: a.barrio, total: a.total, notas: a.notas })) if (v !== undefined) b[k] = v;
      const r = await api('PUT', `/reservas/${encodeURIComponent(String(a.id))}`, b);
      const d = r.data as { ok?: boolean; reserva?: Record<string, unknown>; error?: string };
      return d.ok && d.reserva ? { ok: true, reserva: resumenReserva(d.reserva) } : d;
    },
  },
  {
    name: 'texto_reserva', title: 'Texto de la reserva para el cliente',
    description: 'El texto de la reserva para mandarle al cliente, armado con la plantilla del sistema (fechas, auto, total, seña, firma).',
    inputSchema: obj({ id: s('id de la reserva') }, ['id']), annotations: LEER,
    run: async (a, _e, api) => (await api('POST', `/reservas/${encodeURIComponent(String(a.id))}/texto`)).data,
  },
  {
    name: 'registrar_pago', title: 'Anotar un pago',
    description: 'Anota un pago de una reserva (seña, resto, peajes). El usuario chequea a mano que la plata entró: usala solo cuando él lo confirme.',
    inputSchema: obj({ id: s('id de la reserva'), monto: n('Lo que pagó el cliente, con recargo incluido'), medio: { type: 'string', enum: ['Efectivo', 'Transferencia', 'Mercado Pago', 'Stripe', 'Otro'] }, recargo: n('Recargo incluido (Mercado Pago con tarjeta: 10%)'), nota: s('Ej. seña, en la entrega') }, ['id', 'monto', 'medio']),
    annotations: ESCRIBIR,
    run: async (a, _e, api) => (await api('POST', `/reservas/${encodeURIComponent(String(a.id))}/pagos`, { monto: a.monto, medio: a.medio, recargo: a.recargo ?? 0, nota: a.nota ?? '' })).data,
  },
  {
    name: 'peajes_y_km', title: 'Peajes y km del GPS',
    description: 'Busca en los GPS del auto las pasadas por peajes (día, hora, peaje, ruta, km) y los km recorridos entre la entrega y la devolución de la reserva. No cobra nada.',
    inputSchema: obj({ id: s('id de la reserva') }, ['id']), annotations: { readOnlyHint: true, openWorldHint: true },
    run: async (a, _e, api) => (await api('GET', `/reservas/${encodeURIComponent(String(a.id))}/peajes`)).data,
  },
  {
    name: 'guardar_ajuste', title: 'Aprender un ajuste',
    description: 'Guarda una corrección del usuario como regla permanente (ej. "A los turistas no les pidas constancia de domicilio", "Nunca digas «estimado»"). Escribila general y corta, en una sola idea. Mostrale al usuario cómo quedó escrita antes de guardarla. Se aplica desde ya acá y en el copiloto del panel.',
    inputSchema: obj({ regla: s('La regla, en una o dos frases') }, ['regla']), annotations: ESCRIBIR,
    run: async (a, env) => {
      const t = String(a.regla ?? '').trim();
      if (t.length < 5) return { error: 'La regla está vacía.' };
      const aj = await leerAjustes(env);
      const nuevo = { id: uid('a'), texto: t.slice(0, 600), ts: ahoraTxt() };
      await guardarAjustes(env, { ...aj, aprendido: [...(aj.aprendido ?? []), nuevo] } as Ajustes);
      return { ok: true, ajuste: nuevo, total: (aj.aprendido ?? []).length + 1 };
    },
  },
  {
    name: 'borrar_ajuste', title: 'Borrar un ajuste aprendido',
    description: 'Borra una regla aprendida que ya no va (por id, de instrucciones). Pedí confirmación antes.',
    inputSchema: obj({ id: s('id del ajuste') }, ['id']), annotations: BORRAR,
    run: async (a, env) => {
      const aj = await leerAjustes(env);
      const l = aj.aprendido ?? [];
      if (!l.some((x) => x.id === a.id)) return { error: 'No existe ese ajuste.' };
      await guardarAjustes(env, { ...aj, aprendido: l.filter((x) => x.id !== a.id) });
      return { ok: true };
    },
  },
];

const INSTRUCCIONES = 'RENT098 es el sistema de reservas de Don Andrés Rent a Car (Montevideo). Al empezar llamá a instrucciones y seguí esas reglas y los ajustes aprendidos. Precios y disponibilidad siempre con cotizar. No crees, edites ni anotes pagos sin que el usuario lo pida. Cuando el usuario corrija una respuesta, proponé guardar la corrección con guardar_ajuste. Cada vez que pegues un borrador en WhatsApp, guardá el intercambio con anotar_conversacion (sin preguntar) para que quede en el panel.';

function rpc(id: unknown, result: unknown) { return { jsonrpc: '2.0', id, result }; }
function rpcError(id: unknown, code: number, message: string) { return { jsonrpc: '2.0', id: id ?? null, error: { code, message } }; }

async function atender(msg: { id?: unknown; method?: string; params?: Record<string, unknown> }, env: Env, api: LlamarApi) {
  const { id, method, params } = msg;
  if (method === 'initialize') {
    const pedida = String(params?.protocolVersion ?? '');
    const version = ['2025-06-18', '2025-03-26', '2024-11-05'].includes(pedida) ? pedida : '2025-06-18';
    return rpc(id, { protocolVersion: version, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'rent098', title: 'RENT098 · Don Andrés Rent a Car', version: '1.0.0' }, instructions: INSTRUCCIONES });
  }
  if (method === 'ping') return rpc(id, {});
  if (method === 'tools/list') return rpc(id, { tools: HERRAMIENTAS.map(({ run: _r, ...t }) => t) });
  if (method === 'tools/call') {
    const h = HERRAMIENTAS.find((x) => x.name === params?.name);
    if (!h) return rpcError(id, -32602, `Herramienta desconocida: ${String(params?.name)}`);
    try {
      const out = await h.run((params?.arguments as Record<string, unknown>) ?? {}, env, api);
      const err = out && typeof out === 'object' && 'error' in out && (out as { error?: unknown }).error;
      return rpc(id, { content: [{ type: 'text', text: JSON.stringify(out, null, 1) }], isError: !!err });
    } catch (e) {
      return rpc(id, { content: [{ type: 'text', text: `Error: ${(e as Error).message}` }], isError: true });
    }
  }
  if (method === 'resources/list') return rpc(id, { resources: [] });
  if (method === 'prompts/list') return rpc(id, { prompts: [] });
  return rpcError(id, -32601, `Método no soportado: ${String(method)}`);
}

/** Atiende /mcp/<token>. El token se genera desde el panel (Más → Ajustes → Conectar con Claude). */
export async function servirMcp(req: Request, env: Env, api: LlamarApi): Promise<Response> {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, mcp-protocol-version, mcp-session-id, authorization', 'access-control-allow-methods': 'POST, GET, OPTIONS', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405, headers: { ...cors, allow: 'POST' } });
  let cuerpo: unknown;
  try { cuerpo = await req.json(); } catch { return Response.json(rpcError(null, -32700, 'JSON inválido'), { status: 400, headers: cors }); }
  const lista = Array.isArray(cuerpo) ? cuerpo : [cuerpo];
  const out = [];
  for (const m of lista as { id?: unknown; method?: string }[]) {
    if (m && m.id === undefined) continue; // notificaciones (ej. notifications/initialized): no llevan respuesta
    out.push(await atender(m, env, api));
  }
  if (!out.length) return new Response(null, { status: 202, headers: cors });
  return Response.json(Array.isArray(cuerpo) ? out : out[0], { headers: cors });
}
