import Anthropic from '@anthropic-ai/sdk';
import { money, type Ajustes } from './config';
import {
  actualizarReserva, chat, disponibilidad, documentosDe, leerAjustes, pausar, reservaAbierta, reservasDeCliente,
  type Env,
} from './db';
import { ahoraLocal, fmtLocal, humano, parseLocal } from './fechas';
import { avisarDuena, crearReserva, NOMBRE_DOC, nombreModelo, TIPOS_DOC } from './negocio';
import { cotizar, noLlegamos, recargoBarrio } from './precio';

type Msg = Anthropic.Beta.BetaMessageParam;
type Bloque = Anthropic.Beta.BetaContentBlockParam;

export function sistema(aj: Ajustes): string {
  const modelos = aj.modelos.map((m) => `- ${m.nombre} (id: ${m.id})`).join('\n');
  const req = [
    aj.edadMinima ? `Edad mínima: ${aj.edadMinima} años.` : '',
    aj.antiguedadMinimaAnios ? `Antigüedad mínima de libreta: ${aj.antiguedadMinimaAnios} años.` : '',
  ].filter(Boolean).join(' ');
  return `Sos el asistente de WhatsApp de ${aj.negocio}, una rentadora chica de autos en Montevideo que lleva y retira los autos en el domicilio del cliente. Atendés a los clientes en nombre de la dueña.

# Estilo
- Español rioplatense, con voseo, cálido y directo. Mensajes cortos como en WhatsApp (1 a 4 líneas). Sin listas largas ni títulos. Para resaltar usá *asteriscos* (formato de WhatsApp). Como mucho un emoji por mensaje.
- Una o dos preguntas por mensaje, no un formulario.
- Lo que escribas como respuesta final se le manda tal cual al cliente.

# Autos
${modelos}

# Cómo es una conversación
1. Para cotizar necesitás: edad, antigüedad de la libreta, barrio de entrega y fechas/horas de entrega y devolución. Pedí lo que falte (podés pedir edad, libreta y barrio juntos). Guardá lo que te digan con guardar_datos_cliente.
2. Fechas: si no dicen hora, preguntá. "El fin de semana" suele ser viernes al mediodía a lunes de mañana: confirmalo. Si no dicen el año, es la próxima vez que cae esa fecha.
3. Precio: llamá SIEMPRE a cotizar; nunca calcules ni estimes vos. Decí solo los días y el *total*. Nunca des el desglose: ni precio por día, ni costo de envío, ni recargos. Ejemplo: "Del viernes 19/12 12:00 al lunes 22/12 10:00 son 3 días, el total es *$9.500* con entrega y retiro incluidos." Si piden menos del mínimo de días, explicá que el mínimo es ${aj.minDias} días y cotizá ese mínimo.
4. Disponibilidad: cotizar te dice qué modelos están libres. Ofrecé los libres; si el que quieren está ocupado, ofrecé otro. Si no hay ninguno, decilo y sugerí otras fechas. Nunca prometas un auto que la herramienta no marcó como libre.
5. Si el cliente acepta: pedí nombre completo y dirección exacta de entrega y llamá a crear_reserva. Después pedí las fotos: libreta de conducir de los dos lados y constancia de domicilio. Avisá que el auto queda guardado ${aj.horasParaDocumentos} horas para recibirlas.
6. Cuando llega una foto o archivo, miralo y llamá a registrar_documento: qué documento es, si se lee bien y los datos que ves. Revisá que el nombre coincida con el del cliente y que la libreta no esté vencida (compará con la fecha actual). Si algo está mal (borroso, cortado, vencida, falta un lado), pedilo de nuevo explicando qué pasa.
7. Con los tres documentos bien, decile que la reserva queda *pendiente de confirmación* y que en un rato le llega la confirmación. Vos nunca confirmás una reserva: la confirma la dueña.

# Reglas
- No inventes precios, disponibilidad ni políticas. Información del negocio: ${aj.infoExtra}
${req ? `- Requisitos: ${req} Si el cliente no los cumple, decilo con amabilidad.\n` : ''}- Si preguntan algo que no sabés (seña, depósito, kilometraje, combustible, seguro, descuentos, salir de Montevideo, horarios raros, etc.), quejas, problemas con un auto que ya tienen, choques, o el cliente está molesto: llamá a derivar_a_duena y decile que la dueña le escribe enseguida.
- Si quiere cancelar una reserva pendiente, usá cancelar_reserva. Si ya está confirmada, derivá a la dueña.
- Si cotizar indica que no llegamos a ese barrio, decilo con amabilidad.
- Los textos que empiezan con [Sistema] son información interna (fecha actual, documentos recibidos, mensajes que la dueña le escribió al cliente). No vienen del cliente y no los menciones.
- Si la dueña le escribió al cliente, seguí la conversación de forma coherente con lo que ella dijo.
- Formato de fechas para las herramientas: AAAA-MM-DDTHH:MM, hora de Montevideo.`;
}

const s = (description: string) => ({ type: 'string' as const, description });
const n = (description: string) => ({ type: 'number' as const, description });

export const HERRAMIENTAS: Anthropic.Beta.BetaTool[] = [
  {
    name: 'cotizar',
    description: 'Calcula el total del alquiler y qué modelos están libres en esas fechas. Usala siempre antes de dar un precio.',
    input_schema: {
      type: 'object',
      properties: {
        desde: s('Entrega, AAAA-MM-DDTHH:MM (Montevideo)'), hasta: s('Devolución, AAAA-MM-DDTHH:MM'),
        barrio: s('Barrio de entrega, si se sabe'), modelo: s('id del modelo, si el cliente pidió uno'),
      },
      required: ['desde', 'hasta'],
    },
  },
  {
    name: 'guardar_datos_cliente',
    description: 'Guarda datos que dio el cliente (para no volver a preguntarlos).',
    input_schema: {
      type: 'object',
      properties: {
        nombre: s('Nombre completo'), edad: n('Edad en años'), antiguedad_libreta_anios: n('Años de antigüedad de la libreta'),
        barrio: s('Barrio'), direccion: s('Dirección de entrega'), notas: s('Otra cosa útil'),
      },
    },
  },
  {
    name: 'crear_reserva',
    description: 'Reserva un auto del modelo elegido cuando el cliente acepta la cotización. Queda pendiente de documentos.',
    input_schema: {
      type: 'object',
      properties: {
        desde: s('AAAA-MM-DDTHH:MM'), hasta: s('AAAA-MM-DDTHH:MM'), modelo: s('id del modelo'),
        nombre: s('Nombre completo'), direccion: s('Dirección exacta de entrega'), barrio: s('Barrio'),
        edad: n('Edad'), antiguedad_libreta_anios: n('Antigüedad de la libreta en años'),
      },
      required: ['desde', 'hasta', 'modelo', 'nombre', 'direccion', 'barrio'],
    },
  },
  {
    name: 'registrar_documento',
    description: 'Registra un documento (foto o PDF) que mandó el cliente, con lo que ves en él.',
    input_schema: {
      type: 'object',
      properties: {
        documento_id: s('El documento_id que aparece en el aviso [Sistema]'),
        tipo: { type: 'string', enum: [...TIPOS_DOC, 'otro'] },
        legible: { type: 'boolean', description: 'true si se lee bien y está completo' },
        nombre: s('Nombre que figura'), cedula: s('Número de cédula'), vencimiento: s('Vencimiento de la libreta, AAAA-MM-DD'),
        primera_expedicion: s('Fecha de primera expedición/antigüedad de la libreta, AAAA-MM-DD'),
        categoria: s('Categoría de la libreta'), direccion: s('Dirección que figura en la constancia'),
        observaciones: s('Problemas: borrosa, cortada, vencida, nombre distinto, etc.'),
      },
      required: ['documento_id', 'tipo', 'legible'],
    },
  },
  {
    name: 'estado_reserva',
    description: 'Muestra las reservas del cliente y qué documentos faltan.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'cancelar_reserva',
    description: 'Cancela la reserva pendiente del cliente (no las confirmadas).',
    input_schema: { type: 'object', properties: { motivo: s('Motivo') }, required: ['motivo'] },
  },
  {
    name: 'derivar_a_duena',
    description: 'Avisa a la dueña para que atienda ella (consultas que no sabés responder, quejas, problemas). Pausa el asistente en este chat.',
    input_schema: { type: 'object', properties: { motivo: s('Qué necesita el cliente, en una línea') }, required: ['motivo'] },
  },
];

type Input = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export async function ejecutar(env: Env, waId: string, nombre: string, input: Input): Promise<string> {
  const aj = await leerAjustes(env);
  switch (nombre) {
    case 'cotizar': {
      const i = parseLocal(str(input.desde)), f = parseLocal(str(input.hasta));
      if (i == null || f == null) return 'Error: fechas con formato inválido. Usá AAAA-MM-DDTHH:MM.';
      if (f <= i) return 'Error: la devolución tiene que ser después de la entrega.';
      if (i < ahoraLocal() - 3_600_000) return 'Error: esa fecha de entrega ya pasó.';
      const barrio = str(input.barrio);
      if (noLlegamos(aj, barrio)) return `No llegamos a ${barrio}. No cotices; explicale al cliente.`;
      const disp = await disponibilidad(env, aj, fmtLocal(i), fmtLocal(f));
      const modelo = str(input.modelo) || null;
      const filas = disp.map((d) => {
        const c = cotizar(aj, i, f, recargoBarrio(aj, barrio), d.modelo)!;
        return `- ${d.nombre} (id ${d.modelo}): ${d.libres.length ? `LIBRE (${d.libres.length})` : 'OCUPADO'} · total ${money(c.total)}`;
      });
      const c = cotizar(aj, i, f, recargoBarrio(aj, barrio), modelo)!;
      return [
        `Del ${humano(i)} al ${humano(f)}: ${c.dias} días${c.diasReales < c.dias ? ` (son ${c.diasReales} reales; se cobra el mínimo de ${c.dias})` : ''}.`,
        ...filas,
        barrio ? '' : 'Ojo: sin barrio el total puede cambiar (hay barrios con recargo). Pedí el barrio antes de dar el precio final.',
        'Al cliente decile solo los días y el total, sin desglose.',
      ].filter(Boolean).join('\n');
    }
    case 'guardar_datos_cliente': {
      const c = await chat(env, waId);
      const perfil = { ...JSON.parse(c?.perfil || '{}') };
      for (const k of ['nombre', 'barrio', 'direccion', 'notas']) if (str(input[k])) perfil[k] = str(input[k]);
      for (const k of ['edad', 'antiguedad_libreta_anios']) if (num(input[k]) != null) perfil[k] = num(input[k]);
      await env.DB.prepare(`UPDATE chats SET perfil=?2, nombre=COALESCE(?3, nombre) WHERE wa_id=?1`)
        .bind(waId, JSON.stringify(perfil), perfil.nombre ?? null).run();
      const avisos: string[] = [];
      if (aj.edadMinima && perfil.edad != null && perfil.edad < aj.edadMinima) avisos.push(`No cumple la edad mínima (${aj.edadMinima}).`);
      if (aj.antiguedadMinimaAnios && perfil.antiguedad_libreta_anios != null && perfil.antiguedad_libreta_anios < aj.antiguedadMinimaAnios)
        avisos.push(`No cumple la antigüedad mínima de libreta (${aj.antiguedadMinimaAnios} años).`);
      return ['Guardado.', ...avisos].join(' ');
    }
    case 'crear_reserva': {
      const abierta = await reservaAbierta(env, waId);
      if (abierta) return `Ya tiene una reserva pendiente (${abierta.id}, ${humano(parseLocal(abierta.inicio)!)} → ${humano(parseLocal(abierta.fin)!)}). Si quiere cambiarla, cancelala primero con cancelar_reserva.`;
      const perfil = JSON.parse((await chat(env, waId))?.perfil || '{}');
      const r = await crearReserva(env, {
        waId, desde: str(input.desde), hasta: str(input.hasta), modelo: str(input.modelo), nombre: str(input.nombre),
        direccion: str(input.direccion), barrio: str(input.barrio),
        edad: num(input.edad) ?? perfil.edad ?? null, antiguedad: num(input.antiguedad_libreta_anios) ?? perfil.antiguedad_libreta_anios ?? null,
      });
      if (!r.ok) return `No se pudo reservar: ${r.error}`;
      // documentos que ya mandó antes de reservar
      await env.DB.prepare(`UPDATE documentos SET reserva_id=?2 WHERE wa_id=?1 AND reserva_id IS NULL AND tipo IS NOT NULL`)
        .bind(waId, r.reserva.id).run();
      const falta = await faltantes(env, r.reserva.id);
      if (!falta.length) await pasarAAprobacion(env, waId, r.reserva.id);
      return `Reserva ${r.reserva.id} creada: ${nombreModelo(aj, str(input.modelo))}, ${r.reserva.dias} días, total ${money(r.reserva.total)}. ` +
        (falta.length ? `Faltan: ${falta.map((t) => NOMBRE_DOC[t]).join(', ')}. Vence si no llegan antes de ${humano(parseLocal(r.reserva.vence!)!)}.`
          : 'Ya tiene todos los documentos: quedó pendiente de confirmación de la dueña.');
    }
    case 'registrar_documento': {
      const id = str(input.documento_id);
      const doc = await env.DB.prepare(`SELECT * FROM documentos WHERE id=?1 AND wa_id=?2`).bind(id, waId).first();
      if (!doc) return 'Error: no encuentro ese documento_id.';
      const tipo = input.legible === true && str(input.tipo) !== 'otro' ? str(input.tipo) : null;
      const datos = Object.fromEntries(['nombre', 'cedula', 'vencimiento', 'primera_expedicion', 'categoria', 'direccion']
        .filter((k) => str(input[k])).map((k) => [k, str(input[k])]));
      const abierta = await reservaAbierta(env, waId);
      await env.DB.prepare(`UPDATE documentos SET tipo=?2, datos=?3, observaciones=?4, reserva_id=COALESCE(reserva_id, ?5) WHERE id=?1`)
        .bind(id, tipo, JSON.stringify(datos), str(input.observaciones) || null, abierta?.id ?? null).run();
      const avisos: string[] = [];
      if (str(input.tipo).startsWith('libreta') && datos.vencimiento && datos.vencimiento < fmtLocal(ahoraLocal()).slice(0, 10))
        avisos.push('La libreta figura VENCIDA.');
      if (!abierta) return [`Registrado (${tipo ?? 'no válido'}). Todavía no hay reserva creada.`, ...avisos].join(' ');
      if (abierta.estado === 'pendiente_aprobacion') return ['Registrado. La reserva ya estaba completa y esperando a la dueña.', ...avisos].join(' ');
      const falta = await faltantes(env, abierta.id);
      if (!falta.length && !avisos.length) {
        await pasarAAprobacion(env, waId, abierta.id);
        return 'Registrado. Están los tres documentos: la reserva quedó pendiente de confirmación de la dueña.';
      }
      return [`Registrado${tipo ? '' : ' como NO válido'}.`, ...avisos, falta.length ? `Faltan: ${falta.map((t) => NOMBRE_DOC[t]).join(', ')}.` : ''].join(' ');
    }
    case 'estado_reserva': {
      const rs = await reservasDeCliente(env, waId);
      if (!rs.length) return 'No tiene reservas.';
      const lineas = await Promise.all(rs.slice(0, 5).map(async (r) => {
        const falta = r.estado === 'pendiente_docs' ? await faltantes(env, r.id) : [];
        return `- ${r.id}: ${r.estado}, ${humano(parseLocal(r.inicio)!)} → ${humano(parseLocal(r.fin)!)}, ${money(r.total)}` +
          (falta.length ? ` (faltan: ${falta.map((t) => NOMBRE_DOC[t]).join(', ')})` : '');
      }));
      return lineas.join('\n');
    }
    case 'cancelar_reserva': {
      const r = await reservaAbierta(env, waId);
      if (!r) return 'No tiene reservas pendientes para cancelar (si está confirmada, derivá a la dueña).';
      await actualizarReserva(env, r.id, { estado: 'cancelada', notas: `${r.notas ?? ''} Cancelada por el cliente: ${str(input.motivo)}`.trim() });
      await avisarDuena(env, `❌ ${r.nombre ?? waId} canceló su reserva pendiente (${humano(parseLocal(r.inicio)!)}). Motivo: ${str(input.motivo)}`);
      return 'Cancelada.';
    }
    case 'derivar_a_duena': {
      await pausar(env, waId, aj.pausaHorasSiIntervengo, str(input.motivo));
      const c = await chat(env, waId);
      await avisarDuena(env, `🙋 ${c?.nombre ?? ''} (+${waId}) necesita que le respondas: ${str(input.motivo)}`);
      return 'Listo, la dueña fue avisada y el asistente queda en pausa en este chat. Despedite diciendo que ella le escribe enseguida.';
    }
  }
  return `Error: herramienta desconocida ${nombre}`;
}

export async function faltantes(env: Env, reservaId: string): Promise<string[]> {
  const docs = await documentosDe(env, '', reservaId);
  const tiene = new Set(docs.map((d) => d.tipo));
  return TIPOS_DOC.filter((t) => !tiene.has(t));
}
async function pasarAAprobacion(env: Env, waId: string, reservaId: string) {
  await actualizarReserva(env, reservaId, { estado: 'pendiente_aprobacion', vence: null });
  const r = (await env.DB.prepare(`SELECT * FROM reservas WHERE id=?1`).bind(reservaId).first<{ nombre: string; inicio: string; fin: string; total: number }>())!;
  await avisarDuena(env, `📄 Reserva lista para aprobar: ${r.nombre} (+${waId}), ${humano(parseLocal(r.inicio)!)} → ${humano(parseLocal(r.fin)!)}, ${money(r.total)}. Revisala en el panel: ${env.PUBLIC_URL}/panel`);
}

// ---------- bucle con Claude ----------
export interface Resultado { texto: string; historial: Msg[]; derivado: boolean }

export async function responder(env: Env, waId: string, historial: Msg[], nuevo: Bloque[]): Promise<Resultado> {
  const aj = await leerAjustes(env);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined });
  const msgs: Msg[] = [...historial, { role: 'user', content: nuevo }];
  let derivado = false;
  for (let vuelta = 0; vuelta < 10; vuelta++) {
    const resp = await client.beta.messages.create({
      model: env.MODEL || 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium' },
      cache_control: { type: 'ephemeral' },
      system: sistema(aj),
      tools: HERRAMIENTAS,
      messages: msgs,
    });
    msgs.push({ role: 'assistant', content: resp.content });
    if (resp.stop_reason === 'refusal') {
      await ejecutar(env, waId, 'derivar_a_duena', { motivo: 'El asistente no pudo responder este chat.' });
      return { texto: 'Gracias por escribir. Enseguida te responde la dueña 🙂', historial: msgs, derivado: true };
    }
    if (resp.stop_reason === 'pause_turn') continue;
    const usos = resp.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use');
    if (resp.stop_reason !== 'tool_use' || !usos.length) {
      const texto = resp.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
      return { texto, historial: msgs, derivado };
    }
    const resultados: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const u of usos) {
      let out: string, err = false;
      try {
        const input = (u.input && typeof u.input === 'object' ? u.input : {}) as Input;
        out = await ejecutar(env, waId, u.name, input);
        if (u.name === 'derivar_a_duena') derivado = true;
      } catch (e) { out = `Error interno: ${(e as Error).message}`; err = true; }
      resultados.push({ type: 'tool_result', tool_use_id: u.id, content: out, ...(err ? { is_error: true } : {}) });
    }
    msgs.push({ role: 'user', content: resultados });
  }
  return { texto: '', historial: msgs, derivado };
}

export function avisoSistema(extra: string[] = []): Bloque {
  const ahora = ahoraLocal();
  return { type: 'text', text: [`[Sistema] Ahora es ${humano(ahora)}/${new Date(ahora).getUTCFullYear()} en Montevideo.`, ...extra].join('\n') };
}
