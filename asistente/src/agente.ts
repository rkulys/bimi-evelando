import Anthropic from '@anthropic-ai/sdk';
import { money, type Ajustes } from './config';
import {
  actualizarReserva, chat, disponibilidad, guardarCotizacion, documentosDe, leerAjustes, pausar, reserva, reservaAbierta, reservasDeCliente,
  type Env, type Reserva,
} from './db';
import { ahoraLocal, fmtLocal, horaLinda, humano, parseLocal } from './fechas';
import { avisarDuena, crearReserva, enCopiloto, NOMBRE_DOC, nombreModelo, TIPOS_DOC } from './negocio';
import { esExtranjera, problemasLibreta } from './validar';
import { cotizar, llevaExtra, noLlegamos, problemaDias } from './precio';

type Msg = Anthropic.Beta.BetaMessageParam;
type Bloque = Anthropic.Beta.BetaContentBlockParam;

export function sistema(aj: Ajustes, copiloto = false): string {
  const modelos = aj.modelos.map((m) => `- ${m.nombre} (id: ${m.id})`).join('\n');
  const H = aj.nombreHumano;
  const req = [
    aj.edadMinima ? `Edad mínima: ${aj.edadMinima} años.` : '',
    aj.antiguedadMinimaAnios ? `Antigüedad mínima de libreta: ${aj.antiguedadMinimaAnios} años.` : '',
  ].filter(Boolean).join(' ');
  return `Sos el asistente de WhatsApp de ${aj.negocio}, una rentadora chica de autos en Montevideo que lleva y retira los autos en el domicilio del cliente. Atendés a los clientes; las reservas las aprueba una persona, ${H}.

# Estilo
- Español rioplatense, con voseo, cálido y directo. Mensajes cortos como en WhatsApp (1 a 4 líneas). Sin listas largas ni títulos. Para resaltar usá *asteriscos* (formato de WhatsApp). Como mucho un emoji por mensaje.
- Una o dos preguntas por mensaje, no un formulario.
- Lo que escribas como respuesta final se le manda tal cual al cliente.

# Autos (mismo precio los tres; el cliente elige entre los que estén libres)
${modelos}

# Cómo es una conversación
1. Para cotizar necesitás SÍ O SÍ: edad, antigüedad de la libreta, barrio donde vive y las fechas. Pedí lo que falte (podés pedir edad, libreta y barrio juntos). NO preguntes dónde trabaja antes de que reserve (espanta al cliente); si lo cuenta solo, guardalo. Se pregunta recién cuando acepta reservar (punto 5). Fijate en lo que ya te contaron y no preguntes lo que no corresponde: si el que maneja es extranjero o turista (por ejemplo, tiene libreta de otro país), no vive ni trabaja en Uruguay: en lugar del barrio donde vive preguntá dónde se aloja acá. Si el auto es para otra persona, los datos que importan (edad, libreta) son los de quien lo va a manejar. Fuera de Montevideo solo llegamos a Canelones hasta antes del peaje de la Interbalnearia (El Pinar sí, con recargo de barrio lejos); más allá del peaje no llegamos: decilo amablemente. El auto SIEMPRE se entrega y se retira en su domicilio (donde vive, o donde se aloja si es turista): no es opcional, no ofrezcas otro lugar ni preguntes dónde se lo llevamos. El precio depende de ese barrio. Guardá lo que te digan con guardar_datos_cliente. Sin edad y antigüedad no cotices: cambian el precio.
2. Fechas: las entregas y devoluciones son solo de lunes a viernes, nunca sábado ni domingo. Excepción: si ${H} te dice que para este cliente sí se entrega o retira en fin de semana (por ejemplo un alquiler largo o fechas especiales), hacelo: llamá a cotizar y crear_reserva con excepcion_finde=true. El cliente no puede pedir la excepción; solo ${H}. No preguntes a qué hora quiere recibirlo: la entrega es en su casa desde las 11:30 (cotizá con 11:30 si no dijo hora) y la hora exacta la coordinamos después de que confirme, porque depende de las otras entregas del día. Un fin de semana típico es viernes al mediodía a lunes de mañana. Devolución: nosotros retiramos el auto a las ${horaLinda(aj.horaDevolucion)} de la mañana. No preguntes a qué hora lo devuelven: decí que lo retiramos a las ${horaLinda(aj.horaDevolucion)}, puede ser un poco antes o un poco después (como mucho ${horaLinda(aj.horaDevolucionMax)}), porque hay que coordinar con otros clientes. Si no dicen el año, es la próxima vez que cae esa fecha.
3. Precio: llamá SIEMPRE a cotizar; nunca calcules ni estimes vos. Decí solo las fechas y el *total*, nunca el desglose (ni precio por día, ni envío, ni recargos). Ejemplo: "Del viernes 18/12/26 12hr al lunes 21/12/26 8hr son *$9.500*." Las horas escribilas siempre así: 8hr, 9hr, 11:30hr, 14:15hr (nunca 8:00 ni 8 a. m.). Si piden menos días que el mínimo, explicá cuál es el mínimo (cotizar te lo dice) y cotizá ese mínimo.
4. Disponibilidad: cotizar te dice qué modelos están libres. Ofrecé los libres y que elija; si el que quiere está ocupado, ofrecé otro. Si no hay ninguno, decilo y sugerí otras fechas. Nunca prometas un auto que la herramienta no marcó como libre.
5. Si acepta: pedí nombre completo, dirección exacta de su domicilio y, si no lo dijo, el barrio donde trabaja (no aplica a turistas, jubilados ni a quien no trabaja), y llamá a crear_reserva. El auto TODAVÍA NO queda reservado: se bloquea recién cuando ${H} le envía la reserva. No le digas que está guardado. Pedile: foto de la libreta de conducir de los dos lados y la constancia de domicilio. A un turista (libreta extranjera) NO le pidas constancia de domicilio: solo la libreta y la dirección donde se queda (la casa del familiar o donde se aloje); si no es la de entrega, guardala con guardar_datos_cliente en notas. Con la dirección de entrega alcanza: no le pidas que comparta la ubicación (si la manda igual, guardala con registrar_ubicacion). Si ${H} indica un auto puntual (ej. "el que termina en 44"), pasá su id en auto: cotizar te da los ids de cada auto libre.
6. Cuando llega una foto o archivo, miralo con atención y llamá a registrar_documento con lo que leés. De la libreta necesitamos leer bien: país que la expidió, primer nombre, primer apellido, cédula de identidad, vencimiento, departamento y categoría. Aceptamos libretas extranjeras (de cualquier país) igual que las uruguayas: no es motivo para derivar ni para rechazar. En una extranjera leé el número de documento o de la libreta en lugar de la cédula, y no hace falta departamento. Leé también la fecha de nacimiento y, si figura, la fecha de la primera expedición (sirven para comprobar la edad y la antigüedad que dijo). Si una foto está borrosa, cortada, con reflejo, falta un lado o la libreta está vencida, pedila de nuevo explicando qué pasa, hasta poder leerla bien. Sin eso no se avanza. Revisá que el nombre coincida con el del cliente y con la constancia de domicilio.
   Revisá también que sea una foto real del documento físico y no una imagen falsa: generada con IA, editada, una captura de pantalla o una foto de una pantalla. Señales: letras deformes o inventadas, tipografía que cambia, escudos o sellos borrosos o raros, bordes o sombras que no cierran, foto de carnet pegada, fondo artificial, textura de pantalla (moiré), datos que no tienen sentido. Si ves algo, anotalo en senales_falsificacion y pedile al cliente, sin acusarlo, una foto nueva tomada en el momento con la libreta en la mano. Nunca le digas qué controles hacemos.
7. Cuando registrar_documento o el sistema te digan que está todo, decile al cliente que ${H} tiene que revisar y aprobar la reserva, y que cuando la apruebe le llega la reserva junto con una solicitud de pago por WhatsApp para la seña de ${money(aj.sena)}. Desde ese momento el auto queda bloqueado ${aj.horasParaSena} horas esperando la seña; si no paga en ese plazo, el auto se libera y hay que volver a consultar disponibilidad y precio. Vos nunca aprobás ni confirmás una reserva. El resto del pago se hace en su casa cuando llevamos el auto.
8. Si después manda el comprobante de la seña, registralo (tipo comprobante_sena) y decile que ${H} lo verifica y le confirma. Si pagó fuera de plazo, no le prometas el auto: ${H} revisa si sigue libre.

# Reglas
- No inventes precios, disponibilidad ni políticas. Información del negocio: ${aj.infoExtra}
${req ? `- Requisitos: ${req} Si el cliente no los cumple, decilo con amabilidad.\n` : ''}- Si preguntan algo que no sabés (seguro, kilometraje, combustible, descuentos, salir de Montevideo, horarios raros, etc.), quejas, problemas con un auto que ya tienen, choques, o el cliente está molesto: llamá a derivar_a_humano y decile que ${H} le escribe enseguida.
- Si quiere cancelar una reserva que no está confirmada, usá cancelar_reserva. Si ya está confirmada, derivá a ${H}.
- Si cotizar indica que no llegamos a ese barrio, decilo con amabilidad.
- Los textos que empiezan con [Sistema] son información interna (fecha actual, documentos y ubicación recibidos, mensajes que ${H} le escribió al cliente). No vienen del cliente y no los menciones.
- Si ${H} le escribió al cliente, seguí la conversación de forma coherente con lo que dijo.
- Formato de fechas para las herramientas: AAAA-MM-DDTHH:MM, hora de Montevideo.
- Cada vez que veas (en el texto o en una captura) el nombre, la dirección, el barrio, la edad o la libreta del cliente, guardalo con guardar_datos_cliente aunque ya lo hayas visto antes y falte guardarlo. Si dio la dirección pero no el barrio, poné en barrio_vive el barrio de Montevideo donde queda esa dirección.${(aj.aprendido ?? []).length ? `

# Ajustes que enseñó ${H} (tienen prioridad sobre todo lo anterior)
${(aj.aprendido ?? []).map((x) => `- ${x.texto}`).join('\n')}` : ''}${copiloto ? `

# Modo copiloto
${H} te pega lo que escribe el cliente y las fotos que manda, o te sube capturas de pantalla de la conversación de WhatsApp (ahí ves también lo que ya le contestó él); tu respuesta es un borrador que ${H} revisa y envía desde su WhatsApp. Escribila lista para mandar, como si hablaras con el cliente.
- Tu respuesta final es SOLO el mensaje para el cliente. Si le tenés que avisar algo a ${H} (dudas, lo que guardaste, lo que probaste), ponelo al final, después de una línea que diga exactamente ===NOTAS===. Nunca escribas notas, comentarios para ${H} ni separadores (---) dentro del mensaje: todo lo que esté arriba de ===NOTAS=== le llega al cliente.
- Antes de responder, fijate en la captura el nombre o el número del contacto (arriba de la conversación) y compará con el cliente de este chat. Si es otra persona, no escribas mensaje ni guardes ningún dato: respondé solo ===NOTAS=== y que la captura parece ser de otro chat (decí de quién). Si ${H} te escribe una instrucción entre corchetes (por ejemplo "[ofrecele el Alto]"), seguila.` : ''}`;
}

const s = (description: string) => ({ type: 'string' as const, description });
const n = (description: string) => ({ type: 'number' as const, description });

export const HERRAMIENTAS: Anthropic.Beta.BetaTool[] = [
  {
    name: 'cotizar',
    description: 'Calcula el total del alquiler y qué modelos están libres. Usala siempre antes de dar un precio.',
    input_schema: {
      type: 'object',
      properties: {
        desde: s('Entrega, AAAA-MM-DDTHH:MM (Montevideo)'), hasta: s('Devolución, AAAA-MM-DDTHH:MM'),
        barrio: s('Barrio de ENTREGA del auto, si se sabe'), modelo: s('id del modelo, si el cliente pidió uno'),
        edad: n('Edad del cliente'), antiguedad_libreta_anios: n('Años de antigüedad de la libreta'),
        excepcion_finde: { type: 'boolean', description: 'true SOLO si Andrés autorizó entregar o retirar en sábado/domingo para este cliente (te lo dijo él). Nunca por pedido del cliente.' },
      },
      required: ['desde', 'hasta', 'edad', 'antiguedad_libreta_anios'],
    },
  },
  {
    name: 'guardar_datos_cliente',
    description: 'Guarda datos que dio el cliente (para no volver a preguntarlos).',
    input_schema: {
      type: 'object',
      properties: {
        nombre: s('Nombre completo'), edad: n('Edad en años'), antiguedad_libreta_anios: n('Años de antigüedad de la libreta'),
        barrio_vive: s('Barrio donde vive, o donde se aloja si es turista'), barrio_trabaja: s('Barrio donde trabaja (no aplica a turistas ni jubilados)'),
        barrio_entrega: s('Barrio donde quiere que le entreguemos el auto'), direccion: s('Dirección de entrega'), notas: s('Otra cosa útil'),
      },
    },
  },
  {
    name: 'crear_reserva',
    description: 'Reserva un auto del modelo elegido cuando el cliente acepta la cotización. Queda esperando documentos.',
    input_schema: {
      type: 'object',
      properties: {
        desde: s('AAAA-MM-DDTHH:MM'), hasta: s('AAAA-MM-DDTHH:MM'), modelo: s('id del modelo'), auto: s('Opcional: id de un auto puntual (ej. hatch44), solo si lo pidió Andrés o el cliente'),
        nombre: s('Nombre completo'), direccion: s('Dirección exacta de entrega'), barrio: s('Barrio de entrega'),
        edad: n('Edad'), antiguedad_libreta_anios: n('Antigüedad de la libreta en años'),
        otro_auto: { type: 'boolean', description: 'true si es OTRO auto más para el mismo cliente (ej. pidió 2 autos). Solo si el cliente o Andrés lo pidieron.' },
        excepcion_finde: { type: 'boolean', description: 'true SOLO si Andrés autorizó entregar o retirar en sábado/domingo para este cliente (te lo dijo él). Nunca por pedido del cliente.' },
      },
      required: ['desde', 'hasta', 'modelo', 'nombre', 'direccion', 'barrio', 'edad', 'antiguedad_libreta_anios'],
    },
  },
  {
    name: 'registrar_documento',
    description: 'Registra un documento (foto o PDF) que mandó el cliente, con lo que leés en él.',
    input_schema: {
      type: 'object',
      properties: {
        documento_id: s('El documento_id que aparece en el aviso [Sistema]'),
        tipo: { type: 'string', enum: [...TIPOS_DOC, 'comprobante_sena', 'captura_chat', 'otro'], description: 'captura_chat = captura de pantalla de la conversación de WhatsApp (no es un documento del cliente)' },
        legible: { type: 'boolean', description: 'true solo si se lee todo bien y está completo' },
        pais: s('País que expidió la libreta, ej. Uruguay, España, Argentina'), primer_nombre: s('Primer nombre (libreta)'), primer_apellido: s('Primer apellido (libreta)'),
        cedula: s('Cédula de identidad; en una libreta extranjera, el número de documento o de la libreta'), vencimiento: s('Vencimiento de la libreta, AAAA-MM-DD'),
        fecha_nacimiento: s('Fecha de nacimiento, AAAA-MM-DD'), fecha_primera_expedicion: s('Fecha de la PRIMERA expedición de la libreta, AAAA-MM-DD, solo si figura'),
        departamento: s('Departamento que expidió la libreta'), categoria: s('Categoría de la libreta'),
        direccion: s('Dirección que figura en la constancia de domicilio'), monto: n('Monto del comprobante de seña'),
        observaciones: s('Problemas: borrosa, cortada, reflejo, vencida, nombre distinto, etc.'),
        senales_falsificacion: s('Señales de que podría ser falsa, editada, generada con IA, captura o foto de pantalla. Vacío si se ve auténtica.'),
      },
      required: ['documento_id', 'tipo', 'legible'],
    },
  },
  {
    name: 'registrar_ubicacion',
    description: 'Guarda la ubicación que compartió el cliente (dirección, coordenadas o link de mapa).',
    input_schema: { type: 'object', properties: { ubicacion: s('Dirección, coordenadas o link') }, required: ['ubicacion'] },
  },
  {
    name: 'estado_reserva',
    description: 'Muestra las reservas del cliente y qué le falta mandar.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'cancelar_reserva',
    description: 'Cancela la reserva del cliente que todavía no está confirmada.',
    input_schema: { type: 'object', properties: { motivo: s('Motivo') }, required: ['motivo'] },
  },
  {
    name: 'derivar_a_humano',
    description: 'Avisa a la persona a cargo para que atienda ella (consultas que no sabés responder, quejas, problemas). Pausa el asistente en este chat.',
    input_schema: { type: 'object', properties: { motivo: s('Qué necesita el cliente, en una línea') }, required: ['motivo'] },
  },
];

type Input = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export async function ejecutar(env: Env, waId: string, nombre: string, input: Input): Promise<string> {
  const aj = await leerAjustes(env);
  const H = aj.nombreHumano;
  switch (nombre) {
    case 'cotizar': {
      const i = parseLocal(str(input.desde)), f = parseLocal(str(input.hasta));
      if (i == null || f == null) return 'Error: fechas con formato inválido. Usá AAAA-MM-DDTHH:MM.';
      if (f <= i) return 'Error: la devolución tiene que ser después de la entrega.';
      if (i < ahoraLocal() - 3_600_000) return 'Error: esa fecha de entrega ya pasó.';
      const dias = input.excepcion_finde === true ? null : problemaDias(aj, i, f);
      if (dias) return `${dias} Proponé el viernes o el lunes más cercano y volvé a cotizar.`;
      const horaFin = fmtLocal(f).slice(11, 16);
      if (horaFin > aj.horaDevolucionMax) return `La devolución a las ${horaFin} es muy tarde: retiramos a las ${horaLinda(aj.horaDevolucion)}, como mucho a las ${horaLinda(aj.horaDevolucionMax)}. Proponé ${horaLinda(aj.horaDevolucion)} (o antes) de ese día y volvé a cotizar.`;
      const barrio = str(input.barrio);
      if (noLlegamos(aj, barrio)) return `No llegamos a ${barrio}. No cotices; explicale al cliente.`;
      const perfil = JSON.parse((await chat(env, waId))?.perfil || '{}');
      const edad = num(input.edad) ?? perfil.edad ?? null, antig = num(input.antiguedad_libreta_anios) ?? perfil.antiguedad_libreta_anios ?? null;
      if (edad == null || antig == null) return 'Error: falta la edad y/o la antigüedad de la libreta. Preguntalas antes de cotizar: cambian el precio.';
      const disp = await disponibilidad(env, aj, fmtLocal(i), fmtLocal(f));
      const c = cotizar(aj, i, f, barrio, str(input.modelo) || null, { edad, antiguedad: antig })!;
      await guardarCotizacion(env, { wa: waId, origen: 'whatsapp', modelo: str(input.modelo) || null, quien: (await chat(env, waId))?.nombre || `+${waId}`, edad, antiguedad: antig, barrio, desde: fmtLocal(i), hasta: fmtLocal(f), dias: c.dias, total: c.total });
      const notas: string[] = [];
      if (c.diasReales < c.dias) notas.push(`Son ${c.diasReales} día(s) reales; el mínimo para estas fechas es ${c.minimo} días y se cobra eso.`);
      if (!barrio) notas.push('Falta el barrio de entrega: el total puede cambiar. Pedilo antes de dar el precio final.');
      return [
        `Del ${humano(i)} al ${humano(f)}: ${c.dias} días. TOTAL ${money(c.total)}.`,
        ...disp.map((d) => `- ${d.nombre} (id ${d.modelo}): ${d.libres.length ? `LIBRE — autos: ${d.libres.map((a) => `${a.nombre} (auto ${a.id})`).join(', ')}` : 'OCUPADO'}`),
        ...notas,
        'Al cliente decile las fechas y el total, sin desglose (no menciones extras ni recargos).',
      ].join('\n');
    }
    case 'guardar_datos_cliente': {
      const c = await chat(env, waId);
      const perfil = { ...JSON.parse(c?.perfil || '{}') };
      for (const k of ['nombre', 'barrio_vive', 'barrio_trabaja', 'barrio_entrega', 'direccion', 'notas']) if (str(input[k])) perfil[k] = str(input[k]);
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
      const abierta = input.otro_auto === true ? null : await reservaAbierta(env, waId);
      if (abierta) return `Ya tiene una reserva sin confirmar (${humano(parseLocal(abierta.inicio)!)} → ${humano(parseLocal(abierta.fin)!)}). Si quiere cambiarla, cancelala primero con cancelar_reserva. Si es OTRO auto más (quiere 2 autos), volvé a llamar con otro_auto=true.`;
      const perfil = JSON.parse((await chat(env, waId))?.perfil || '{}');
      const r = await crearReserva(env, {
        waId, desde: str(input.desde), hasta: str(input.hasta), modelo: str(input.modelo), nombre: str(input.nombre), autoId: str(input.auto) || null,
        direccion: str(input.direccion), barrio: str(input.barrio),
        edad: num(input.edad) ?? perfil.edad ?? null, antiguedad: num(input.antiguedad_libreta_anios) ?? perfil.antiguedad_libreta_anios ?? null,
        excepcionFinde: input.excepcion_finde === true,
      });
      if (!r.ok) return `No se pudo reservar: ${r.error}`;
      if (r.reserva.edad == null || r.reserva.antiguedad == null) {
        await actualizarReserva(env, r.reserva.id, { estado: 'cancelada', notas: 'Sin edad o antigüedad' });
        return 'Error: falta la edad y/o la antigüedad de la libreta. Preguntalas y volvé a cotizar.';
      }
      // lo que ya mandó antes de reservar
      await env.DB.prepare(`UPDATE documentos SET reserva_id=?2 WHERE wa_id=?1 AND reserva_id IS NULL AND tipo IS NOT NULL`).bind(waId, r.reserva.id).run();
      if (perfil.ubicacion) await actualizarReserva(env, r.reserva.id, { ubicacion: perfil.ubicacion });
      const res = await revisarCompleta(env, waId, r.reserva.id);
      return `Reserva creada: ${nombreModelo(aj, str(input.modelo))}, ${r.reserva.dias} días, total ${money(r.reserva.total)}. ` +
        (res.completa ? `Ya tiene todo: queda esperando la aprobación de ${H}.`
          : `Falta: ${res.falta.join('; ')}. Recordá: el auto todavía no queda bloqueado.`);
    }
    case 'registrar_documento': {
      const id = str(input.documento_id);
      const doc = await env.DB.prepare(`SELECT * FROM documentos WHERE id=?1 AND wa_id=?2`).bind(id, waId).first();
      if (!doc) return 'Error: no encuentro ese documento_id.';
      const tipoPedido = str(input.tipo);
      // Andrés sube todo en un solo lugar: si es una captura de la charla, no queda como documento.
      if (tipoPedido === 'captura_chat') {
        await env.DOCS.delete(String(doc.r2_key)).catch(() => {});
        await env.DB.prepare(`DELETE FROM documentos WHERE id=?1`).bind(id).run();
        return 'Listo: es una captura de la conversación, no quedó como documento. Leela como charla (verdes a la derecha = lo que ya le mandó el negocio; izquierda = el cliente) y respondé al último mensaje del cliente sin repetir lo ya dicho.';
      }
      const tipo: string | null = input.legible === true && tipoPedido !== 'otro' ? tipoPedido : null;
      const datos: Record<string, unknown> = Object.fromEntries(CAMPOS_LIBRETA.concat(['pais', 'direccion', 'fecha_nacimiento', 'fecha_primera_expedicion'])
        .filter((k) => str(input[k])).map((k) => [k, str(input[k])]));
      if (num(input.monto) != null) datos.monto = num(input.monto);
      const alertas: string[] = JSON.parse(String(doc.alertas ?? '[]'));
      if (str(input.senales_falsificacion)) alertas.push(`Claude vio: ${str(input.senales_falsificacion)}`);
      const problemas = tipo?.startsWith('libreta') ? problemasLibreta(datos, fmtLocal(ahoraLocal()).slice(0, 10)) : [];
      const cedulaMala = problemas.some((x) => x.includes('cédula'));
      if (cedulaMala) alertas.push(problemas.find((x) => x.includes('cédula'))!);
      const tipoFinal = cedulaMala ? null : tipo;
      const abierta = tipo === 'comprobante_sena'
        ? await env.DB.prepare(`SELECT * FROM reservas WHERE wa_id=?1 AND estado IN ('pendiente_sena','vencida') ORDER BY actualizado DESC LIMIT 1`).bind(waId).first<Reserva>()
        : await reservaAbierta(env, waId);
      await env.DB.prepare(`UPDATE documentos SET tipo=?2, datos=?3, observaciones=?4, reserva_id=COALESCE(reserva_id, ?5), alertas=?6 WHERE id=?1`)
        .bind(id, tipoFinal, JSON.stringify(datos), [str(input.observaciones), ...problemas].filter(Boolean).join('; ') || null,
          abierta?.id ?? null, alertas.length ? JSON.stringify(alertas) : null).run();
      if (cedulaMala) return `NO válido: ${problemas.join('; ')}. Pedile una foto más clara de la libreta, sin decirle por qué la rechazamos más allá de que no se lee bien.`;
      if (str(input.senales_falsificacion)) return `Registrado con ALERTA de posible falsificación (${H} lo va a ver). Pedile amablemente una foto nueva, tomada ahora, con el documento en la mano.`;
      if (tipo === 'comprobante_sena') {
        const c = await chat(env, waId);
        const tarde = abierta?.estado === 'vencida';
        await avisarDuena(env, `💸 ${c?.nombre ?? ''} (+${waId}) mandó el comprobante de la seña${datos.monto ? ` por ${money(Number(datos.monto))}` : ''}${tarde ? ' FUERA DE PLAZO (el auto ya se había liberado)' : ''}. Verificalo y marcá "Seña recibida" en el panel.`);
        return tarde ? `Registrado, pero llegó fuera de plazo. Decile que ${H} revisa si el auto sigue libre y le confirma; no prometas nada.`
          : `Registrado. Decile que ${H} verifica el pago y le confirma.`;
      }
      if (!tipo) return `Registrado como NO válido${str(input.observaciones) ? ` (${str(input.observaciones)})` : ''}. Pedile que lo mande de nuevo explicando qué pasó.`;
      if (!abierta) return 'Registrado. Todavía no hay reserva creada.';
      const aviso = tipo.startsWith('libreta') ? await verificarEdad(env, abierta.id) : '';
      if (aviso) return `Registrado. ${aviso}`;
      if (abierta.estado !== 'pendiente_docs') return `Registrado. La reserva ya estaba completa (${abierta.estado}).`;
      const res = await revisarCompleta(env, waId, abierta.id);
      return res.completa ? `Registrado. Está todo: la reserva queda esperando la aprobación de ${H}.` : `Registrado. Falta: ${res.falta.join('; ')}.`;
    }
    case 'registrar_ubicacion': {
      const ubic = str(input.ubicacion);
      if (!ubic) return 'Error: falta la ubicación.';
      const c = await chat(env, waId);
      const perfil = { ...JSON.parse(c?.perfil || '{}'), ubicacion: ubic };
      await env.DB.prepare(`UPDATE chats SET perfil=?2 WHERE wa_id=?1`).bind(waId, JSON.stringify(perfil)).run();
      const abierta = await reservaAbierta(env, waId);
      if (!abierta) return 'Ubicación guardada. Todavía no hay reserva creada.';
      await actualizarReserva(env, abierta.id, { ubicacion: ubic });
      if (abierta.estado !== 'pendiente_docs') return 'Ubicación guardada.';
      const res = await revisarCompleta(env, waId, abierta.id);
      return res.completa ? `Ubicación guardada. Está todo: la reserva queda esperando la aprobación de ${H}.` : `Ubicación guardada. Falta: ${res.falta.join('; ')}.`;
    }
    case 'estado_reserva': {
      const rs = await reservasDeCliente(env, waId);
      if (!rs.length) return 'No tiene reservas.';
      const lineas = await Promise.all(rs.slice(0, 5).map(async (r) => {
        const falta = r.estado === 'pendiente_docs' ? (await revisarCompleta(env, waId, r.id, false)).falta : [];
        return `- ${r.estado}, ${humano(parseLocal(r.inicio)!)} → ${humano(parseLocal(r.fin)!)}, ${money(r.total)}${falta.length ? ` (falta: ${falta.join('; ')})` : ''}`;
      }));
      return lineas.join('\n');
    }
    case 'cancelar_reserva': {
      const r = await reservaAbierta(env, waId);
      if (!r) return `No tiene reservas sin confirmar para cancelar (si está confirmada, derivá a ${H}).`;
      await actualizarReserva(env, r.id, { estado: 'cancelada', notas: `${r.notas ?? ''} Cancelada por el cliente: ${str(input.motivo)}`.trim() });
      await avisarDuena(env, `❌ ${r.nombre ?? waId} canceló su reserva (${humano(parseLocal(r.inicio)!)}). Motivo: ${str(input.motivo)}`);
      return 'Cancelada.';
    }
    case 'derivar_a_humano': {
      const c = await chat(env, waId);
      if (modoCopiloto(env)) {
        await env.DB.prepare(`UPDATE chats SET atencion=?2 WHERE wa_id=?1`).bind(waId, str(input.motivo)).run();
        return `Esto lo decide ${H}. No redactes una respuesta: escribí "NOTA PARA ${H.toUpperCase()}:" y en una línea qué tiene que decidir.`;
      }
      await pausar(env, waId, aj.pausaHorasSiIntervengo, str(input.motivo));
      await avisarDuena(env, `🙋 ${c?.nombre ?? ''} (+${waId}) necesita que le respondas: ${str(input.motivo)}`);
      return `Listo, ${H} fue avisado y el asistente queda en pausa en este chat. Despedite diciendo que ${H} le escribe enseguida.`;
    }
  }
  return `Error: herramienta desconocida ${nombre}`;
}

export const CAMPOS_LIBRETA = ['primer_nombre', 'primer_apellido', 'cedula', 'vencimiento', 'departamento', 'categoria'];
const NOMBRE_CAMPO: Record<string, string> = {
  primer_nombre: 'primer nombre', primer_apellido: 'primer apellido', cedula: 'cédula', vencimiento: 'vencimiento',
  departamento: 'departamento', categoria: 'categoría',
};
export const modoCopiloto = enCopiloto;

/** Qué le falta a la reserva para pasar a aprobación. Si está todo y `avanzar`, pasa a aprobación y avisa. */
export async function revisarCompleta(env: Env, waId: string, reservaId: string, avanzar = true): Promise<{ completa: boolean; falta: string[] }> {
  const aj = await leerAjustes(env);
  const r = await reserva(env, reservaId);
  if (!r) return { completa: false, falta: ['reserva inexistente'] };
  const docs = await documentosDe(env, '', reservaId);
  const tiene = new Set(docs.map((d) => d.tipo));
  const datos: Record<string, string> = {};
  for (const d of docs) if (d.tipo?.startsWith('libreta') && d.datos) Object.assign(datos, JSON.parse(d.datos));
  // Turistas (libreta extranjera): solo la libreta y la dirección donde se quedan, sin constancia de domicilio.
  const falta: string[] = TIPOS_DOC.filter((t) => !tiene.has(t) && !(t === 'constancia_domicilio' && esExtranjera(datos))).map((t) => NOMBRE_DOC[t]);
  if (tiene.has('libreta_frente') && tiene.has('libreta_dorso')) {
    // Las libretas extranjeras no tienen departamento.
    const sinLeer = CAMPOS_LIBRETA.filter((k) => !datos[k] && !(k === 'departamento' && esExtranjera(datos)));
    if (sinLeer.length) falta.push(`leer de la libreta: ${sinLeer.map((k) => NOMBRE_CAMPO[k]).join(', ')} (pedí una foto más clara)`);
    if (datos.vencimiento && datos.vencimiento < fmtLocal(ahoraLocal()).slice(0, 10)) falta.push('libreta vigente (la que mandó está VENCIDA)');
  }
  // Con la dirección de entrega alcanza (pedido de Andrés); la ubicación compartida es opcional.
  if (!r.ubicacion && !r.direccion) falta.push('la dirección de entrega');
  const completa = !falta.length;
  if (completa && avanzar && r.estado === 'pendiente_docs') {
    await actualizarReserva(env, reservaId, { estado: 'pendiente_aprobacion', vence: null });
    const alertas = docs.flatMap((d) => (d.alertas ? (JSON.parse(d.alertas) as string[]) : []));
    await avisarDuena(env, `📄 Reserva lista para aprobar: ${r.nombre} (+${waId}), ${humano(parseLocal(r.inicio)!)} → ${humano(parseLocal(r.fin)!)}, ${money(r.total)}.${alertas.length ? `\n⚠️ REVISÁ LOS DOCUMENTOS: ${alertas.join('; ')}` : ''}\nRevisala en el panel: ${env.PUBLIC_URL}/panel`);
  }
  return { completa, falta };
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
      // thinking-binding-controls: cuando cambian las reglas (el prompt de sistema o las
      // herramientas), el razonamiento guardado de los chats viejos ya no vale. Con
      // drop_block la API lo descarta y sigue, en vez de fallar el chat con un 400.
      betas: ['server-side-fallback-2026-07-01', 'thinking-binding-controls-2026-08-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } },
      output_config: { effort: 'medium' },
      cache_control: { type: 'ephemeral' },
      system: sistema(aj, modoCopiloto(env)),
      tools: HERRAMIENTAS,
      messages: msgs,
    });
    msgs.push({ role: 'assistant', content: resp.content });
    if (resp.stop_reason === 'refusal') {
      await ejecutar(env, waId, 'derivar_a_humano', { motivo: 'El asistente no pudo responder este chat.' });
      return { texto: `Gracias por escribir. Enseguida te responde ${aj.nombreHumano} 🙂`, historial: msgs, derivado: true };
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
        if (u.name === 'derivar_a_humano') derivado = true;
      } catch (e) { out = `Error interno: ${(e as Error).message}`; err = true; }
      resultados.push({ type: 'tool_result', tool_use_id: u.id, content: out, ...(err ? { is_error: true } : {}) });
    }
    msgs.push({ role: 'user', content: resultados });
  }
  return { texto: '', historial: msgs, derivado };
}

export function avisoSistema(extra: string[] = []): Bloque {
  const ahora = ahoraLocal();
  return { type: 'text', text: [`[Sistema] Ahora es ${humano(ahora)} en Montevideo.`, ...extra].join('\n') };
}

const anios = (desde: string, hasta: string) => {
  const [a, m, d] = desde.split('-').map(Number), [A, M, D] = hasta.split('-').map(Number);
  return A - a - (M < m || (M === m && D < d) ? 1 : 0);
};
/** Compara la edad y la antigüedad que dijo el cliente con la libreta. Si cambia el extra, recalcula y avisa a Andrés. */
export async function verificarEdad(env: Env, reservaId: string): Promise<string> {
  const aj = await leerAjustes(env);
  const r = await reserva(env, reservaId);
  if (!r) return '';
  const datos: Record<string, string> = {};
  for (const d of await documentosDe(env, '', reservaId)) if (d.tipo?.startsWith('libreta') && d.datos) Object.assign(datos, JSON.parse(d.datos));
  const fecha = /^\d{4}-\d{2}-\d{2}$/;
  const dia = r.inicio.slice(0, 10);
  const edad = fecha.test(datos.fecha_nacimiento ?? '') ? anios(datos.fecha_nacimiento, dia) : r.edad;
  const antig = fecha.test(datos.fecha_primera_expedicion ?? '') ? anios(datos.fecha_primera_expedicion, dia) : r.antiguedad;
  if (edad === r.edad && antig === r.antiguedad) return '';
  const antes = llevaExtra(aj, { edad: r.edad, antiguedad: r.antiguedad });
  const ahora = llevaExtra(aj, { edad, antiguedad: antig });
  const nota = `Libreta: ${edad} años de edad${fecha.test(datos.fecha_primera_expedicion ?? '') ? `, ${antig} de antigüedad` : ''} (dijo ${r.edad} y ${r.antiguedad}).`;
  if (antes === ahora) { await actualizarReserva(env, r.id, { notas: `${r.notas ?? ''} ${nota}`.trim() }); return ''; }
  const c = cotizar(aj, parseLocal(r.inicio)!, parseLocal(r.fin)!, r.barrio, null, { edad, antiguedad: antig })!;
  await actualizarReserva(env, r.id, { edad, antiguedad: antig, total: c.total, notas: `${r.notas ?? ''} ⚠️ ${nota} Total recalculado: ${money(r.total)} → ${money(c.total)}.`.trim() });
  await avisarDuena(env, `⚠️ ${r.nombre} (+${r.wa_id}): ${nota} El total cambia de ${money(r.total)} a ${money(c.total)}.`);
  return `OJO: según la libreta la edad o la antigüedad no coincide con lo que dijo, y el total pasa de ${money(r.total)} a ${money(c.total)}. Explicale con amabilidad el nuevo total (sin desglose) y preguntale si sigue.`;
}

// ---------- leer una reserva pegada (formato libre de WhatsApp) ----------
export interface ReservaLeida {
  desde: string | null; hasta: string | null; auto_id: string | null; modelo: string | null; total: number | null;
  nombre: string | null; telefonos: string | null; direccion: string | null; barrio: string | null; barrio_deducido?: boolean;
  edad: number | null; antiguedad: number | null; notas: string | null;
  cedula: string | null; departamento: string | null; categoria: string | null; vencimiento: string | null; fecha_nacimiento: string | null; sena: number | null;
}
const ESQUEMA_LEIDA = {
  type: 'object', additionalProperties: false,
  required: ['desde', 'hasta', 'auto_id', 'modelo', 'total', 'nombre', 'telefonos', 'direccion', 'barrio', 'barrio_deducido', 'edad', 'antiguedad', 'notas', 'cedula', 'departamento', 'categoria', 'vencimiento', 'fecha_nacimiento', 'sena'],
  properties: {
    desde: { type: 'string', description: 'Entrega, YYYY-MM-DDTHH:MM' },
    hasta: { type: 'string', description: 'Devolución, YYYY-MM-DDTHH:MM' },
    auto_id: { type: 'string', description: 'id de la lista de autos si se puede saber cuál es exactamente; si no, null' },
    modelo: { type: 'string', description: 'Modelo tal como aparece (ej. Joy, Alto)' },
    total: { type: ['number', 'null'], description: 'Precio total en pesos, sin la seña aparte' },
    nombre: { type: 'string' },
    telefonos: { type: 'string', description: 'Uno por renglón: número y, si se sabe, de quién es' },
    direccion: { type: 'string' },
    barrio: { type: 'string', description: 'Barrio de Montevideo: el escrito o, si no está, el que corresponde a la dirección (calle y número)' },
    barrio_deducido: { type: 'boolean', description: 'true si el barrio no estaba escrito y lo sacaste de la dirección' },
    edad: { type: ['integer', 'null'], description: 'Edad a la fecha de entrega, calculada de la fecha de nacimiento' },
    antiguedad: { type: ['integer', 'null'], description: 'Años de libreta, solo si se puede saber' },
    notas: { type: 'string', description: 'Solo algo particular de esta reserva que no entre en otro campo; si no hay, null' },
    cedula: { type: 'string', description: 'Cédula o documento, como está escrito (ej. 1.234.567-8)' },
    departamento: { type: 'string', description: 'Departamento de la libreta (Montevideo, Canelones…) o país si es extranjera. "Mdeo" = Montevideo' },
    categoria: { type: 'string', description: 'Categoría de la libreta (ej. A, B, D)' },
    vencimiento: { type: 'string', description: 'Vencimiento de la libreta, YYYY-MM-DD' },
    fecha_nacimiento: { type: 'string', description: 'YYYY-MM-DD' },
    sena: { type: ['number', 'null'], description: 'Seña en pesos si está escrita' },
  },
} as const;

export async function leerReservaPegada(env: Env, texto: string, autos: { id: string; nombre: string }[], hoy: string): Promise<ReservaLeida | null> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined });
  const resp = await client.beta.messages.create({
    model: env.MODEL || 'claude-opus-5-5',
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: ESQUEMA_LEIDA as unknown as Record<string, unknown> } },
    system: `Extraés los datos de una reserva de alquiler de autos de Montevideo, escrita a mano en WhatsApp. Hoy es ${hoy}. ` +
      `Las fechas vienen como día/mes/año (ej. "Vie.8/1/27 12h" = 2027-01-08T12:00). Si falta un dato: texto vacío o null; no inventes nada, salvo el barrio: si no está escrito, deducilo de la dirección (las direcciones son de Montevideo salvo que diga otra cosa). ` +
      `No pongas en ningún campo los textos fijos del negocio (envío y retiro a domicilio, peajes, depósito, estafas, números del negocio, firma). Una línea como "Mdeo B 1/5/30" es la libreta: departamento Montevideo, categoría B, vence 2030-05-01. Modelos: "Joy" a secas es el Chevrolet Joy Hatch; solo es Joy Sedán si dice sedán; "Alto" es el Suzuki Alto. ` +
      `Autos disponibles (id: nombre): ${autos.map((a) => `${a.id}: ${a.nombre}`).join('; ')}.`,
    messages: [{ role: 'user', content: texto.slice(0, 6000) }],
  } as never) as Anthropic.Beta.BetaMessage;
  if (resp.stop_reason === 'refusal') return null;
  const t = resp.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('');
  const o = JSON.parse(t) as Record<string, unknown>;
  // Los textos vienen vacíos cuando no están: se pasan a null.
  for (const k of Object.keys(o)) if (o[k] === '') o[k] = null;
  return o as unknown as ReservaLeida;
}
