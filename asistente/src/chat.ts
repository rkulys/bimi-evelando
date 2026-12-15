import { DurableObject } from 'cloudflare:workers';
import type Anthropic from '@anthropic-ai/sdk';
import { avisoSistema, responder } from './agente';
import { estaPausado, leerAjustes, log, pausar, tocarChat, uid, type Env, ahoraTxt } from './db';
import { tokenIcs } from './negocio';
import { descargarMedia, enviarTexto, marcarLeido, type Eco, type Entrante } from './whatsapp';

type Msg = Anthropic.Beta.BetaMessageParam;
type Bloque = Anthropic.Beta.BetaContentBlockParam;
const DIAS_NUEVA_CONVERSACION = 3;
const MAX_MENSAJES = 80;

/**
 * Un objeto por cliente: ordena sus mensajes, junta los que llegan seguidos (fotos de a varias)
 * y guarda el historial de la conversación con Claude.
 */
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
      // La dueña escribió desde la app: el asistente se aparta de este chat por un rato.
      const aj = await leerAjustes(env);
      await tocarChat(env, ev.waId);
      await log(env, ev.waId, 'duena', ev.texto);
      await pausar(env, ev.waId, aj.pausaHorasSiIntervengo);
      this.sql.exec(`INSERT INTO notas (texto) VALUES (?)`, `La dueña le escribió al cliente: «${ev.texto}»`);
      return;
    }
    await tocarChat(env, ev.waId, ev.nombre);
    this.sql.exec(`INSERT INTO pendientes (ev) VALUES (?)`, JSON.stringify(ev));
    // Espera unos segundos por si manda más mensajes seguidos.
    await this.ctx.storage.setAlarm(Date.now() + Number(env.DEBOUNCE_MS || 6000));
  }

  async reiniciar() {
    this.sql.exec(`DELETE FROM historial`);
    this.sql.exec(`DELETE FROM notas`);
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
          const id = uid('d');
          const key = `${waId}/${id}`;
          await env.DOCS.put(key, bytes, { httpMetadata: { contentType: mime } });
          await env.DB.prepare(`INSERT INTO documentos (id, wa_id, r2_key, mime, creado) VALUES (?1, ?2, ?3, ?4, ?5)`)
            .bind(id, waId, key, mime, ahoraTxt()).run();
          await log(env, waId, 'cliente', `[${e.kind === 'image' ? 'foto' : 'archivo'} ${id}] ${e.texto}`.trim());
          const url = `${env.PUBLIC_URL}/media/${id}/${await tokenIcs(env, id)}`;
          if (mime.startsWith('image/')) bloques.push({ type: 'image', source: { type: 'url', url } });
          else if (mime === 'application/pdf') bloques.push({ type: 'document', source: { type: 'url', url } });
          bloques.push({ type: 'text', text: `[Sistema] El cliente mandó ${mime.startsWith('image/') || mime === 'application/pdf' ? 'este archivo' : `un archivo (${mime}) que no podés ver`}: documento_id=${id}${e.texto ? `. Texto: ${e.texto}` : ''}` });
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
      // Lo atiende la dueña: se anota para que el asistente sepa qué pasó cuando vuelva.
      const resumen = bloques.filter((b): b is Anthropic.Beta.BetaTextBlockParam => b.type === 'text').map((b) => b.text).join(' / ');
      this.sql.exec(`INSERT INTO notas (texto) VALUES (?)`, `Mientras atendía la dueña, el cliente escribió: «${resumen}»`);
      return;
    }

    // 2) Historial: nueva conversación si pasó mucho tiempo o se hizo muy larga.
    const ultimo = Number(this.sql.exec<{ v: string }>(`SELECT v FROM meta WHERE k='ultimo'`).toArray()[0]?.v ?? 0);
    const cantidad = this.sql.exec<{ c: number }>(`SELECT count(*) AS c FROM historial`).one().c;
    if (Date.now() - ultimo > DIAS_NUEVA_CONVERSACION * 86_400_000 || cantidad > MAX_MENSAJES) this.sql.exec(`DELETE FROM historial`);
    const historial = this.sql.exec<{ msg: string }>(`SELECT msg FROM historial ORDER BY n`).toArray().map((r) => JSON.parse(r.msg) as Msg);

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
      return;
    }
    if (notas.length) this.sql.exec(`DELETE FROM notas WHERE n <= ?`, notas[notas.length - 1].n);
    for (const m of res.historial.slice(historial.length)) this.sql.exec(`INSERT INTO historial (msg) VALUES (?)`, JSON.stringify(m));
    this.sql.exec(`INSERT INTO meta (k, v) VALUES ('ultimo', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`, String(Date.now()));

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
