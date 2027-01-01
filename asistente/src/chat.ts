import { DurableObject } from 'cloudflare:workers';
import type Anthropic from '@anthropic-ai/sdk';
import { avisoSistema, responder } from './agente';
import { chat, estaPausado, leerAjustes, log, pausar, tocarChat, type Env } from './db';
import { guardarDocumento } from './negocio';
import { descargarMedia, enviarTexto, marcarLeido, type Eco, type Entrante } from './whatsapp';

type Msg = Anthropic.Beta.BetaMessageParam;
type Bloque = Anthropic.Beta.BetaContentBlockParam;
const DIAS_NUEVA_CONVERSACION = 3;
const MAX_MENSAJES = 80;

/**
 * Un objeto por cliente: ordena sus mensajes, junta los que llegan seguidos (fotos de a varias)
 * y guarda el historial de la conversación con Claude.
 */
/** Las capturas se borran a los 4 días: pasados 3, en el historial se cambian por un texto (si no, la API falla al buscarlas). */
function sinCapturasViejas(m: Msg): Msg {
  if (!Array.isArray(m.content)) return m;
  const content = (m.content as Bloque[]).map((b) => {
    const url = b.type === 'image' && b.source?.type === 'url' ? b.source.url : '';
    const x = /\/cap\/c([0-9a-z]{8})/.exec(url); // id = 'c' + Date.now() en base 36 (8 letras) + azar
    if (x && Date.now() - parseInt(x[1], 36) > 3 * 86_400_000) return { type: 'text', text: '[captura de la conversación, ya borrada]' } as Bloque;
    return b;
  });
  return { ...m, content } as Msg;
}

function bloquesDoc(id: string, url: string, mime: string, texto: string): Bloque[] {
  const b: Bloque[] = [];
  if (mime.startsWith('image/')) b.push({ type: 'image', source: { type: 'url', url } });
  else if (mime === 'application/pdf') b.push({ type: 'document', source: { type: 'url', url } });
  const visible = mime.startsWith('image/') || mime === 'application/pdf';
  b.push({ type: 'text', text: `[Sistema] El cliente mandó ${visible ? 'este archivo' : `un archivo (${mime}) que no podés ver`}: documento_id=${id}${texto ? `. Texto: ${texto}` : ''}` });
  return b;
}

export class Chat extends DurableObject<Env> {
  sql: SqlStorage;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS pendientes (n INTEGER PRIMARY KEY AUTOINCREMENT, ev TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS historial (n INTEGER PRIMARY KEY AUTOINCREMENT, msg TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS notas (n INTEGER PRIMARY KEY AUTOINCREMENT, texto TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`);
  }

  async recibir(ev: Entrante | Eco) {
    const env = this.env;
    if (ev.tipo === 'eco') {
      // Andrés escribió desde la app: el asistente se aparta de este chat por un rato.
      const aj = await leerAjustes(env);
      await tocarChat(env, ev.waId);
      await log(env, ev.waId, 'duena', ev.texto);
      await pausar(env, ev.waId, aj.pausaHorasSiIntervengo);
      this.sql.exec(`INSERT INTO notas (texto) VALUES (?)`, `Andrés le escribió al cliente: «${ev.texto}»`);
      return;
    }
    await tocarChat(env, ev.waId, ev.nombre);
    this.sql.exec(`INSERT INTO pendientes (ev) VALUES (?)`, JSON.stringify(ev));
    // Espera unos segundos por si manda más mensajes seguidos.
    await this.ctx.storage.setAlarm(Date.now() + Number(env.DEBOUNCE_MS || 6000));
  }

  /** Para mudar el chat a otro número: se lleva la memoria del asistente. */
  async exportar() {
    return {
      historial: this.sql.exec(`SELECT msg FROM historial ORDER BY n`).toArray().map((r) => String(r.msg)),
      notas: this.sql.exec(`SELECT texto FROM notas ORDER BY n`).toArray().map((r) => String(r.texto)),
      meta: this.sql.exec(`SELECT k, v FROM meta`).toArray().map((r) => [String(r.k), String(r.v)] as [string, string]),
    };
  }
  async importar(d: { historial: string[]; notas: string[]; meta: [string, string][] }) {
    for (const m of d.historial) this.sql.exec(`INSERT INTO historial (msg) VALUES (?)`, m);
    for (const t of d.notas) this.sql.exec(`INSERT INTO notas (texto) VALUES (?)`, t);
    for (const [k, v] of d.meta) this.sql.exec(`INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)`, k, v);
  }

  async reiniciar() {
    this.sql.exec(`DELETE FROM historial`);
    this.sql.exec(`DELETE FROM notas`);
  }

  /** Le pasa a Claude lo nuevo con el historial y guarda la conversación. */
  async conversar(waId: string, bloques: Bloque[]) {
    const env = this.env;
    // 2) Historial: nueva conversación si pasó mucho tiempo o se hizo muy larga.
    const ultimo = Number(this.sql.exec<{ v: string }>(`SELECT v FROM meta WHERE k='ultimo'`).toArray()[0]?.v ?? 0);
    const cantidad = this.sql.exec<{ c: number }>(`SELECT count(*) AS c FROM historial`).one().c;
    if (Date.now() - ultimo > DIAS_NUEVA_CONVERSACION * 86_400_000 || cantidad > MAX_MENSAJES) this.sql.exec(`DELETE FROM historial`);
    const historial = this.sql.exec<{ msg: string }>(`SELECT msg FROM historial ORDER BY n`).toArray().map((r) => sinCapturasViejas(JSON.parse(r.msg) as Msg));

    const notas = this.sql.exec<{ n: number; texto: string }>(`SELECT n, texto FROM notas ORDER BY n`).toArray();
    const perfil = (await env.DB.prepare(`SELECT perfil FROM chats WHERE wa_id=?1`).bind(waId).first<{ perfil: string }>())?.perfil;
    const extra = notas.map((x) => x.texto);
    if (!historial.length && perfil && perfil !== '{}') extra.push(`Datos que ya conocemos de este cliente: ${perfil}`);
    const nuevo: Bloque[] = [avisoSistema(extra), ...bloques];

    // 3) Claude responde.
    let res;
    try {
      res = await responder(env, waId, historial, nuevo);
    } catch (err) {
      console.log('claude', (err as Error).message);
      await log(env, waId, 'sistema', `El asistente falló: ${(err as Error).message}`);
      // Se reintenta con el próximo mensaje: devolver lo pendiente a la cola no hace falta, queda en notas.
      this.sql.exec(`INSERT INTO notas (texto) VALUES (?)`, `Mensajes sin responder por un error: «${bloques.map((b) => (b.type === 'text' ? b.text : `[${b.type}]`)).join(' / ')}»`);
      return null;
    }
    if (notas.length) this.sql.exec(`DELETE FROM notas WHERE n <= ?`, notas[notas.length - 1].n);
    for (const m of res.historial.slice(historial.length)) this.sql.exec(`INSERT INTO historial (msg) VALUES (?)`, JSON.stringify(m));
    this.sql.exec(`INSERT INTO meta (k, v) VALUES ('ultimo', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`, String(Date.now()));

    return res;
  }

  /** Modo copiloto: Andrés pega lo que escribió el cliente (y sube sus fotos); devuelve el borrador de respuesta. */
  async borrador(waId: string, texto: string, docs: { id: string; url: string; mime: string }[], capturas: string[] = []) {
    const env = this.env;
    await tocarChat(env, waId);
    const bloques: Bloque[] = [];
    if (capturas.length) {
      await log(env, waId, 'sistema', `📷 ${capturas.length} captura${capturas.length > 1 ? 's' : ''} de la conversación`);
      for (const url of capturas) bloques.push({ type: 'image', source: { type: 'url', url } });
      const yo = await chat(env, waId);
      bloques.push({ type: 'text', text: `[Sistema] Este chat es del cliente ${yo?.nombre ? `«${yo.nombre}», ` : ''}celular +${waId}. Si la captura muestra otro contacto (otro nombre u otro número arriba de la conversación), no respondas: avisale a Andrés en las notas.` });
      bloques.push({ type: 'text', text: `[Sistema] ${capturas.length > 1 ? 'Estas son capturas' : 'Esta es una captura'} de pantalla de la conversación de WhatsApp con este cliente. Las burbujas verdes a la derecha son lo que ya le mandó el negocio; las de la izquierda, lo que escribió el cliente. Leela para saber en qué quedó la charla (incluido lo último que le dijimos) y respondé al último mensaje del cliente sin repetir lo que ya se le dijo. No es un documento del cliente: no la registres como documento.` });
    }
    if (docs.length) {
      const yo = await chat(env, waId);
      bloques.push({ type: 'text', text: `[Sistema] Andrés sube todo en un solo lugar: cada archivo puede ser una captura de pantalla de la conversación de WhatsApp o un documento del cliente (libreta, constancia de domicilio, comprobante). Miralos todos. Los que sean captura de la charla: registrar_documento con tipo captura_chat y usalos como conversación; los demás, registralos como siempre. Este chat es del cliente ${yo?.nombre ? `«${yo.nombre}», ` : ''}celular +${waId}: si una captura muestra otro contacto arriba, no respondas y avisale a Andrés en las notas. Una foto de un documento que el cliente mandó por WhatsApp es un documento, aunque se vea dentro del chat.` });
    }
    for (const d of docs) {
      await log(env, waId, 'cliente', `[archivo ${d.id}]`);
      bloques.push(...bloquesDoc(d.id, d.url, d.mime, ''));
    }
    if (texto.trim()) {
      await log(env, waId, 'cliente', texto.trim());
      bloques.push({ type: 'text', text: texto.trim() });
    }
    if (!bloques.length) bloques.push({ type: 'text', text: '[Sistema] Sin mensaje nuevo: sugerí cómo seguir la conversación.' });
    const res = await this.conversar(waId, bloques);
    if (!res) return { error: 'El asistente falló; probá de nuevo en un momento.' };
    const { cliente, notas } = separarNotas(res.texto ?? '');
    if (cliente) await log(env, waId, 'bot', `(borrador) ${cliente}`);
    if (notas) await log(env, waId, 'sistema', `📝 Nota del asistente (no se manda): ${notas}`);
    return { texto: cliente, notas, derivado: res.derivado };
  }

  /** Lo que Andrés terminó mandando (si cambió el borrador, el asistente lo tiene en cuenta). */
  async enviado(waId: string, texto: string) {
    await log(this.env, waId, 'duena', texto);
    this.sql.exec(`INSERT INTO notas (texto) VALUES (?)`, `Lo que finalmente se le mandó al cliente fue: «${texto}»`);
  }

  async alarm() {
    const env = this.env;
    const filas = this.sql.exec<{ n: number; ev: string }>(`SELECT n, ev FROM pendientes ORDER BY n`).toArray();
    if (!filas.length) return;
    this.sql.exec(`DELETE FROM pendientes WHERE n <= ?`, filas[filas.length - 1].n);
    const evs = filas.map((f) => JSON.parse(f.ev) as Entrante);
    const waId = evs[0].waId;

    // 1) Guardar todo (texto y documentos), esté o no activo el asistente.
    const bloques: Bloque[] = [];
    for (const e of evs) {
      if (e.msgId) await marcarLeido(env, e.msgId);
      if ((e.kind === 'image' || e.kind === 'document') && e.mediaId) {
        try {
          const { bytes, mime } = await descargarMedia(env, e.mediaId);
          const d = await guardarDocumento(env, waId, bytes, mime);
          await log(env, waId, 'cliente', `[${e.kind === 'image' ? 'foto' : 'archivo'} ${d.id}] ${e.texto}`.trim());
          bloques.push(...bloquesDoc(d.id, d.url, mime, e.texto));
        } catch (err) {
          bloques.push({ type: 'text', text: `[Sistema] El cliente mandó un archivo pero no se pudo descargar. Pedile que lo reenvíe.` });
          console.log('media', (err as Error).message);
        }
      } else if (e.kind === 'audio') {
        await log(env, waId, 'cliente', '[audio]');
        bloques.push({ type: 'text', text: '[Sistema] El cliente mandó un audio, que no podés escuchar. Pedile con amabilidad que lo escriba.' });
      } else {
        await log(env, waId, 'cliente', e.texto);
        bloques.push({ type: 'text', text: e.texto || '[mensaje vacío]' });
      }
    }

    const aj = await leerAjustes(env);
    if (!aj.botActivo || (await estaPausado(env, waId))) {
      // Lo atiende Andrés: se anota para que el asistente sepa qué pasó cuando vuelva.
      const resumen = bloques.filter((b): b is Anthropic.Beta.BetaTextBlockParam => b.type === 'text').map((b) => b.text).join(' / ');
      this.sql.exec(`INSERT INTO notas (texto) VALUES (?)`, `Mientras atendía Andrés, el cliente escribió: «${resumen}»`);
      return;
    }

    const res = await this.conversar(waId, bloques);
    if (!res) return;
    if (res.texto) {
      try {
        await enviarTexto(env, waId, res.texto);
        await log(env, waId, 'bot', res.texto);
      } catch (err) {
        await log(env, waId, 'sistema', `No se pudo enviar: ${(err as Error).message}\n${res.texto}`);
      }
    }
  }
}

/** Separa el mensaje para el cliente de las notas para Andrés (lo que va después de ===NOTAS===,
 *  o de un «---» seguido de algo dirigido a Andrés). Las notas nunca van al cliente. */
export function separarNotas(t: string): { cliente: string; notas: string } {
  let i = t.indexOf('===NOTAS===');
  let corte = i >= 0 ? i + '===NOTAS==='.length : -1;
  if (i < 0) {
    const m = /\n\s*(?:-{3,}|\*{3,}|_{3,}|<br>)\s*\n|\n\s*\**\s*(?:notas? (?:para vos|internas?)|andr[eé]s,|para vos,? andr[eé]s|\(esto no va al cliente\))/i.exec(t);
    if (m && /andr[eé]s|no van? al cliente|notas? (?:para vos|internas?)/i.test(t.slice(m.index))) { i = m.index; corte = m.index; }
  }
  if (i < 0) return { cliente: t.trim(), notas: '' };
  return { cliente: t.slice(0, i).replace(/\s*(?:-{3,}|<br>)\s*$/, '').trim(), notas: t.slice(corte).replace(/^\s*(?:-{3,}|<br>)\s*/, '').trim() };
}
