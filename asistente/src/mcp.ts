// Conector MCP de RENT098: Claude (en claude.ai o en la app) usa el sistema igual que el panel.
// Cada herramienta llama a la misma API del panel, así el comportamiento es idéntico.
// Protocolo: MCP "streamable HTTP" sin sesión (JSON-RPC por POST, respuesta en JSON).
import { sistema } from './agente';
import { type Ajustes } from './config';
import { cotizaciones, quitarAvisosDocs, guardarAjustes, leerAjustes, tocarChat, uid, ahoraTxt, type Env } from './db';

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

/** Guarda un mensaje si no está ya (mismo cliente, quién y texto). Devuelve 1 si lo guardó. */
export async function guardarMensaje(env: Env, w: string, quien: string, texto: string, ts?: string): Promise<number> {
  const t = texto.trim().slice(0, 4000);
  if (!t) return 0;
  if (await env.DB.prepare(`SELECT 1 FROM mensajes WHERE wa_id=?1 AND quien=?2 AND texto=?3 LIMIT 1`).bind(w, quien, t).first()) return 0;
  await env.DB.prepare(`INSERT INTO mensajes (wa_id, quien, texto, ts) VALUES (?1, ?2, ?3, ?4)`)
    .bind(w, quien, t, ts && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(ts) ? ts.slice(0, 16) : ahoraTxt()).run();
  return 1;
}

/** Pasa un audio a texto con Workers AI (Whisper). */
export async function transcribir(env: Env, bytes: ArrayBuffer): Promise<string> {
  if (!env.AI) throw new Error('El transcriptor no está activado en el sistema.');
  const u8 = new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', {
    audio: btoa(bin), language: 'es', vad_filter: true,
    initial_prompt: 'Audio de WhatsApp de un cliente o del dueño de una rentadora de autos en Montevideo, Uruguay. Habla de fechas, precios en pesos, barrios, la seña y los autos (Joy, Alto).',
  }) as { text?: string };
  return String(r?.text ?? '').trim();
}

/** Atiende POST /mcp/<token>/audio: transcribe y, si viene el celular, lo guarda en el historial. */
export async function servirAudio(req: Request, env: Env, url: URL): Promise<Response> {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'cache-control': 'no-store' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405, headers: cors });
  const bytes = await req.arrayBuffer();
  if (bytes.byteLength < 200) return Response.json({ error: 'El audio llegó vacío.' }, { status: 400, headers: cors });
  if (bytes.byteLength > 20_000_000) return Response.json({ error: 'El audio es muy largo.' }, { status: 400, headers: cors });
  try {
    const texto = await transcribir(env, bytes);
    let guardado = 0;
    const w = waDe(url.searchParams.get('wa'));
    if (w.length >= 8 && texto) {
      const quien = url.searchParams.get('de') === 'andres' ? 'duena' : 'cliente';
      await tocarChat(env, w, url.searchParams.get('nombre'));
      guardado = await guardarMensaje(env, w, quien, `🎤 ${texto}`, url.searchParams.get('fecha') ?? undefined);
      if (url.searchParams.get('fecha')) await env.DB.prepare(`UPDATE chats SET ultimo=COALESCE((SELECT MAX(ts) FROM mensajes WHERE wa_id=?1), ultimo) WHERE wa_id=?1`).bind(w).run();
    }
    return Response.json({ ok: true, texto: texto || '(no se entiende nada en el audio)', guardado }, { headers: cors });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500, headers: cors });
  }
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
      celular: s('Celular del cliente: pasalo siempre que lo sepas, así la cotización queda a su nombre'), nombre: s('Nombre del cliente, si se sabe'),
    }, ['desde', 'hasta', 'edad', 'antiguedad_libreta']),
    annotations: LEER,
    run: async (a, _e, api) => (await api('POST', '/cotizar', { desde: a.desde, hasta: a.hasta, edad: a.edad, antiguedad: a.antiguedad_libreta, barrio: a.barrio ?? '', modelo: a.modelo, celular: a.celular, nombre: a.nombre })).data,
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
    name: 'anotar_conversacion', title: 'Guardar mensajes en el sistema',
    description: 'Guarda en el sistema (Clientes del panel) lo que escribió el cliente y la respuesta. Usala SIEMPRE, sin preguntar, cada vez que pegás un borrador en WhatsApp: celular, nombre, los mensajes nuevos del cliente y el borrador como enviado (si el usuario después lo cambia, volvé a llamarla con el texto final). Para pasar al sistema charlas viejas de WhatsApp usá importar, con la fecha y hora de cada mensaje tal como se ven en WhatsApp. No duplica: un mensaje igual que ya está se saltea.',
    inputSchema: obj({
      celular: s('Celular del cliente'), nombre: s('Nombre del cliente, si se sabe'),
      del_cliente: s('Mensajes nuevos del cliente (texto)'), enviado: s('Lo que se le mandó o se pegó (texto final)'),
      importar: { type: 'array', description: 'Charla vieja, en orden: cada mensaje con quién lo escribió, el texto y la fecha', items: obj({ de: { type: 'string', enum: ['cliente', 'andres'] }, texto: s('Texto (un audio: «[audio]»; una foto: «[foto]» y lo que se ve)'), fecha: s('AAAA-MM-DDTHH:MM, hora de Montevideo') }, ['de', 'texto']) },
    }, ['celular']), annotations: ESCRIBIR,
    run: async (a, env) => {
      const w = waDe(a.celular);
      if (w.length < 8) return { error: 'Celular inválido' };
      const meter = (quien: string, texto: string, ts?: string) => guardarMensaje(env, w, quien, texto, ts);
      const imp = Array.isArray(a.importar) ? (a.importar as { de: string; texto: string; fecha?: string }[]) : [];
      await tocarChat(env, w, a.nombre ? String(a.nombre) : null);
      let n = 0;
      for (const m of imp) n += await meter(m.de === 'cliente' ? 'cliente' : 'duena', String(m.texto ?? ''), m.fecha);
      if (a.del_cliente) n += await meter('cliente', String(a.del_cliente));
      if (a.enviado) n += await meter('duena', String(a.enviado));
      if (a.nombre) await env.DB.prepare(`UPDATE chats SET nombre=COALESCE(nombre, ?2) WHERE wa_id=?1`).bind(w, String(a.nombre)).run();
      // Una charla vieja importada no aparece como reciente: queda con la fecha de su último mensaje.
      if (imp.length && !a.del_cliente && !a.enviado) await env.DB.prepare(`UPDATE chats SET ultimo=COALESCE((SELECT MAX(ts) FROM mensajes WHERE wa_id=?1), ultimo) WHERE wa_id=?1`).bind(w).run();
      return { ok: true, guardados: n };
    },
  },
  {
    name: 'audios_whatsapp', title: 'Pasar audios de WhatsApp a texto',
    description: 'Da los dos scripts para pasar a texto los audios de WhatsApp Web y guardarlos en el historial. Pasos: 1) ejecutá el script «preparar» una vez en la pestaña de WhatsApp Web; 2) tocá play en el audio (y pausalo); 3) ejecutá «enviar» cambiando CELULAR, DE (cliente o andres) y FECHA (AAAA-MM-DDTHH:MM, la hora del audio): devuelve el texto y lo guarda. Repetí 2 y 3 por cada audio. Si «enviar» da error, contale al usuario el mensaje exacto.',
    inputSchema: obj({}), annotations: LEER,
    run: async (_a, env) => {
      const tok = (await env.DB.prepare(`SELECT valor FROM config WHERE clave='mcp_token'`).first<{ valor: string }>())?.valor;
      const u = `${env.PUBLIC_URL}/mcp/${tok}/audio`;
      return {
        preparar: `(()=>{if(window.__r098)return 'ya estaba listo';window.__r098={srcs:[]};const P=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){try{const s=this.currentSrc||this.src;if(s&&!window.__r098.srcs.includes(s))window.__r098.srcs.push(s)}catch(e){}return P.apply(this,arguments)};return 'listo: ahora tocá play en el audio'})()`,
        enviar: `(async()=>{const s=(window.__r098||{srcs:[]}).srcs.slice(-1)[0];if(!s)return 'No vi ningún audio: tocá play en el audio primero';const b=await (await fetch(s)).blob();const q=new URLSearchParams({wa:'CELULAR',de:'DE',fecha:'FECHA'});const r=await fetch('${u}?'+q,{method:'POST',body:b,headers:{'content-type':b.type||'audio/ogg'}});return await r.text()})()`,
      };
    },
  },
  {
    name: 'quitar_aviso_documentos', title: 'Quitar el aviso de los documentos',
    description: 'Cuando el usuario revisó los documentos de una reserva y están bien, saca los avisos (rojos o amarillos) de esos documentos.',
    inputSchema: obj({ id: s('id de la reserva') }, ['id']), annotations: ESCRIBIR,
    run: async (a, env) => ({ ok: true, quitados: await quitarAvisosDocs(env, String(a.id)) }),
  },
  {
    name: 'corregir_cliente', title: 'Corregir datos mezclados de un cliente',
    description: 'Arregla un chat que quedó con datos de otro cliente: cambia el nombre, reemplaza o borra los datos guardados (edad, barrio, notas…), borra los mensajes guardados desde una fecha y hace que el copiloto del panel olvide la charla. Mostrale al usuario qué vas a cambiar y hacelo solo con su OK.',
    inputSchema: obj({
      celular: s('Celular del chat a corregir'), nombre: s('Nombre correcto'),
      datos: { type: 'object', description: 'Datos correctos del cliente (reemplazan a los guardados): nombre, edad, antiguedad_libreta_anios, barrio_vive, direccion, notas', additionalProperties: true },
      borrar_datos: { type: 'boolean', description: 'Borrar todos los datos guardados (si no pasás datos)' },
      borrar_mensajes_desde: s('Borrar los mensajes guardados de este chat desde esta fecha y hora AAAA-MM-DDTHH:MM'),
      olvidar_memoria: { type: 'boolean', description: 'Que el copiloto del panel olvide lo hablado en este chat' },
    }, ['celular']), annotations: BORRAR,
    run: async (a, env) => {
      const w = waDe(a.celular);
      if (!(await env.DB.prepare(`SELECT 1 FROM chats WHERE wa_id=?1`).bind(w).first())) return { error: 'No existe ese chat.' };
      const hecho: string[] = [];
      if (a.nombre) { await env.DB.prepare(`UPDATE chats SET nombre=?2 WHERE wa_id=?1`).bind(w, String(a.nombre)).run(); hecho.push('nombre'); }
      if (a.datos && typeof a.datos === 'object') { await env.DB.prepare(`UPDATE chats SET perfil=?2 WHERE wa_id=?1`).bind(w, JSON.stringify(a.datos)).run(); hecho.push('datos reemplazados'); }
      else if (a.borrar_datos) { await env.DB.prepare(`UPDATE chats SET perfil='{}' WHERE wa_id=?1`).bind(w).run(); hecho.push('datos borrados'); }
      if (a.borrar_mensajes_desde) {
        const r = await env.DB.prepare(`DELETE FROM mensajes WHERE wa_id=?1 AND ts >= ?2`).bind(w, String(a.borrar_mensajes_desde).slice(0, 16)).run();
        hecho.push(`${r.meta?.changes ?? '?'} mensajes borrados`);
      }
      if (a.olvidar_memoria) { await (env.CHAT.get(env.CHAT.idFromName(w)) as unknown as { reiniciar(): Promise<void> }).reiniciar(); hecho.push('memoria del copiloto borrada'); }
      return { ok: true, hecho };
    },
  },
  {
    name: 'historial', title: 'Buscar en todo el historial',
    description: 'Busca en lo guardado en el sistema, sin abrir WhatsApp: mensajes de todos los clientes (por texto) y cotizaciones (por días, fechas o cliente). Usala ANTES de recorrer chats de WhatsApp para preguntas como «quién consultó por 15 días o más», «a quién le coticé enero», «qué le dije a Juan del precio». Si algo no aparece, puede ser una charla que todavía no se guardó.',
    inputSchema: obj({
      texto: s('Palabras a buscar en los mensajes (ej. «15 días», «enero», «Alto»). Vacío = no busca en mensajes'),
      desde: s('Solo desde esta fecha AAAA-MM-DD'), hasta: s('Solo hasta esta fecha AAAA-MM-DD'),
      dias_min: n('Cotizaciones de al menos estos días'), celular: s('Solo este cliente'),
    }), annotations: LEER,
    run: async (a, env) => {
      const d = String(a.desde ?? '0000'), h = String(a.hasta ?? '9999') + 'T99';
      const w = a.celular ? waDe(a.celular) : '';
      let msgs: unknown[] = [];
      if (a.texto && String(a.texto).trim().length >= 2) {
        msgs = (await env.DB.prepare(`SELECT m.wa_id AS celular, c.nombre, m.quien, m.texto, m.ts FROM mensajes m LEFT JOIN chats c ON c.wa_id=m.wa_id
          WHERE m.texto LIKE ?1 AND m.ts BETWEEN ?2 AND ?3 AND m.wa_id<>'duena' AND (?4='' OR m.wa_id=?4) ORDER BY m.ts DESC LIMIT 80`).bind(`%${String(a.texto).trim()}%`, d, h, w).all()).results
          .map((m) => ({ ...(m as Record<string, unknown>), quien: (m as { quien: string }).quien === 'cliente' ? 'cliente' : 'andres', texto: String((m as { texto: string }).texto).slice(0, 500) }));
      }
      const cots = (await cotizaciones(env)).filter((c) => c.ts >= d && c.ts <= h && (!a.dias_min || c.dias >= Number(a.dias_min)) && (!w || c.wa === w))
        .slice(0, 80).map((c) => ({ cuando: c.ts, cliente: c.quien, celular: c.wa ?? null, desde: c.desde, hasta: c.hasta, dias: c.dias, total: c.total, barrio: c.barrio }));
      const total = (await env.DB.prepare(`SELECT COUNT(DISTINCT wa_id) AS n FROM mensajes WHERE wa_id<>'duena'`).first<{ n: number }>())?.n ?? 0;
      return { mensajes: msgs, cotizaciones: cots, clientes_con_historial: total };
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

const INSTRUCCIONES = 'RENT098 es el sistema de reservas de Don Andrés Rent a Car (Montevideo). Al empezar llamá a instrucciones y seguí esas reglas y los ajustes aprendidos. Precios y disponibilidad siempre con cotizar (pasale el celular del cliente). Para preguntas sobre clientes o consultas pasadas usá primero historial, antes de recorrer WhatsApp. No crees, edites ni anotes pagos sin que el usuario lo pida. Cuando el usuario corrija una respuesta, proponé guardar la corrección con guardar_ajuste. Cada vez que pegues un borrador en WhatsApp, guardá el intercambio con anotar_conversacion (sin preguntar) para que quede en el panel.';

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
