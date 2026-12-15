'use strict';
/* Evelando – app interna de reservas de autos.
   Todo se guarda en el teléfono (IndexedDB): reservas, ajustes y fotos de documentos. */

// ---------- utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('es-UY');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = (n) => String(n).padStart(2, '0');
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DAY = 86400000;

function parseLocal(s) {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
}
function toLocalInput(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fmtHora(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function fmtFecha(d) { return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} ${fmtHora(d)}`; }
function fmtFechaCorta(d) { return `${DIAS[d.getDay()].slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1} ${fmtHora(d)}`; }
function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add('hidden'), 2200);
}

async function copiar(text) {
  try { await navigator.clipboard.writeText(text); toast('Copiado ✓'); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove(); toast('Copiado ✓');
  }
}

// Teléfono uruguayo → formato internacional para wa.me
function telWa(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('598')) return d;
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 8 && d.startsWith('9')) return '598' + d;
  return d;
}
function waLink(tel, text) {
  const t = telWa(tel);
  return `https://wa.me/${t}?text=${encodeURIComponent(text)}`;
}

// ---------- base de datos ----------
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('evelando-reservas', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('kv');
        d.createObjectStore('reservas', { keyPath: 'id' });
        d.createObjectStore('fotos');
      };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  _tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error);
    });
  },
  get(store, key) { return this._tx(store, 'readonly', (s) => s.get(key)); },
  put(store, val, key) { return this._tx(store, 'readwrite', (s) => (key === undefined ? s.put(val) : s.put(val, key))); },
  del(store, key) { return this._tx(store, 'readwrite', (s) => s.delete(key)); },
  all(store) { return this._tx(store, 'readonly', (s) => s.getAll()); },
  keys(store) { return this._tx(store, 'readonly', (s) => s.getAllKeys()); },
  clear(store) { return this._tx(store, 'readwrite', (s) => s.clear()); },
};

// ---------- ajustes ----------
const PLANTILLA_RESERVA = `✅ *RESERVA CONFIRMADA*

👤 Cliente: {nombre}
🚗 Auto: {auto} {matricula}

📍 Entrega: {desde}
📍 Devolución: {hasta}
🏠 Dirección: {direccion}, {barrio}

🗓️ Días: {dias}
💰 Total: {total}

Te avisamos 15 minutos antes de llegar. ¡Gracias por elegirnos!`;

const PLANTILLA_COTIZACION = `Del {desde} al {hasta} son {dias} días, el total es {total} con entrega y retiro a domicilio incluidos.`;

const AJUSTES_DEFAULT = {
  precioDia: 2500,
  especiales: [{ fecha: '12-24', precio: 3000 }, { fecha: '12-31', precio: 3000 }],
  envio: 2000,
  minDias: 3,
  diasEnvioGratis: 7,
  toleranciaHoras: 3,
  avisoMin: 15,
  recargoDefault: 1000,
  barriosRecargo: [
    { barrio: 'Casabó', monto: 1000 },
    { barrio: 'Santiago Vázquez', monto: 1000 },
    { barrio: 'Paso de la Arena', monto: 1000 },
    { barrio: 'Colón', monto: 1000 },
    { barrio: 'Lezica', monto: 1000 },
    { barrio: 'Manga', monto: 1000 },
    { barrio: 'Punta de Rieles', monto: 1000 },
    { barrio: 'Bañados de Carrasco', monto: 1000 },
  ],
  autos: [{ id: 'a1', nombre: 'Auto 1', matricula: '' }],
  plantillaReserva: PLANTILLA_RESERVA,
  plantillaCotizacion: PLANTILLA_COTIZACION,
  direccionNegocio: 'Montevideo',
};

const BARRIOS_MVD = ['Aguada', 'Aires Puros', 'Atahualpa', 'Bañados de Carrasco', 'Barrio Sur', 'Belvedere', 'Brazo Oriental',
  'Buceo', 'Capurro', 'Carrasco', 'Carrasco Norte', 'Casabó', 'Casavalle', 'Centro', 'Cerrito', 'Cerro', 'Cerro Norte',
  'Ciudad Vieja', 'Colón', 'Conciliación', 'Cordón', 'Flor de Maroñas', 'Ituzaingó', 'Jacinto Vera', 'Jardines del Hipódromo',
  'La Blanqueada', 'La Comercial', 'La Figurita', 'La Teja', 'Larrañaga', 'Las Acacias', 'Las Canteras', 'Lezica', 'Malvín',
  'Malvín Norte', 'Manga', 'Maroñas', 'Mercado Modelo', 'Nuevo París', 'Palermo', 'Parque Batlle', 'Parque Rodó', 'Paso de la Arena',
  'Paso de las Duranas', 'Peñarol', 'Piedras Blancas', 'Pocitos', 'Pocitos Nuevo', 'Prado', 'Punta Carretas', 'Punta Gorda',
  'Punta de Rieles', 'Reducto', 'Santiago Vázquez', 'Sayago', 'Tres Cruces', 'Tres Ombúes', 'Unión', 'Villa Dolores',
  'Villa Española', 'Villa Muñoz', 'Villa García'];

let S = null;          // ajustes
let RESERVAS = [];     // en memoria

async function guardarAjustes() { await DB.put('kv', S, 'ajustes'); }
async function guardarReserva(r) {
  await DB.put('reservas', r);
  const i = RESERVAS.findIndex((x) => x.id === r.id);
  if (i >= 0) RESERVAS[i] = r; else RESERVAS.push(r);
}
function autoById(id) { return S.autos.find((a) => a.id === id) || { id, nombre: '(auto eliminado)', matricula: '' }; }

// ---------- precio ----------
function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); }
function recargoBarrio(barrio) {
  const b = S.barriosRecargo.find((x) => norm(x.barrio) === norm(barrio));
  return b ? Number(b.monto) || 0 : 0;
}

function cotizar(inicio, fin, recargo = 0) {
  if (!inicio || !fin || fin <= inicio) return null;
  const horas = (fin - inicio) / 3600000;
  const diasReales = Math.max(1, Math.ceil((horas - (Number(S.toleranciaHoras) || 0)) / 24 - 1e-9));
  const dias = Math.max(diasReales, Number(S.minDias) || 1);
  const esp = Object.fromEntries(S.especiales.map((e) => [e.fecha, Number(e.precio)]));
  let alquiler = 0;
  const especialesUsados = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date(inicio.getTime() + i * DAY);
    const key = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    if (esp[key] != null) { alquiler += esp[key]; especialesUsados.push(`${d.getDate()}/${d.getMonth() + 1}`); }
    else alquiler += Number(S.precioDia);
  }
  const envio = dias >= Number(S.diasEnvioGratis) ? 0 : Number(S.envio);
  const rec = Number(recargo) || 0;
  return { diasReales, dias, alquiler, envio, recargo: rec, total: alquiler + envio + rec, especialesUsados };
}

// ---------- disponibilidad ----------
function activas() { return RESERVAS.filter((r) => r.estado !== 'cancelada'); }
function choques(autoId, inicio, fin, exceptoId) {
  return activas().filter((r) => r.autoId === autoId && r.id !== exceptoId &&
    parseLocal(r.inicio) < fin && parseLocal(r.fin) > inicio);
}

// ---------- plantillas ----------
function datosReserva(r) {
  const a = autoById(r.autoId);
  const i = parseLocal(r.inicio), f = parseLocal(r.fin);
  return {
    nombre: r.cliente.nombre || '', telefono: r.cliente.telefono || '', edad: r.cliente.edad || '',
    libreta: r.cliente.libreta || '', direccion: r.cliente.direccion || '', barrio: r.cliente.barrio || '',
    auto: a.nombre, matricula: a.matricula ? `(${a.matricula})` : '',
    desde: i ? fmtFecha(i) : '', hasta: f ? fmtFecha(f) : '', dias: r.dias, total: money(r.total), notas: r.notas || '',
  };
}
function render(tpl, data) {
  return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in data ? data[k] : m)).replace(/[ \t]+\n/g, '\n').replace(/ \(\)/g, '');
}

// ---------- calendario (.ics) ----------
function icsDate(d) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}
function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function icsFold(line) {
  const out = []; let l = line;
  while (l.length > 73) { out.push(l.slice(0, 73)); l = ' ' + l.slice(73); }
  out.push(l); return out.join('\r\n');
}
function buildIcs(events) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Evelando//Reservas//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    L.push('BEGIN:VEVENT', `UID:${e.uid}@evelando`, `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(e.start)}`, `DTEND:${icsDate(e.end)}`, `SUMMARY:${icsEsc(e.title)}`);
    if (e.location) L.push(`LOCATION:${icsEsc(e.location)}`);
    if (e.desc) L.push(`DESCRIPTION:${icsEsc(e.desc)}`);
    L.push('BEGIN:VALARM', `TRIGGER:-PT${Number(S.avisoMin) || 15}M`, 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.title)}`, 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n');
}
function icsMio(r) {
  const d = datosReserva(r);
  return buildIcs([{ uid: r.id, start: parseLocal(r.inicio), end: parseLocal(r.fin),
    title: `🚗 ${d.auto} – ${d.nombre}`, location: `${d.direccion}, ${d.barrio}`,
    desc: `${d.nombre} ${d.telefono}\n${d.dias} días – ${d.total}\n${d.notas}` }]);
}
function icsCliente(r) {
  const d = datosReserva(r);
  const i = parseLocal(r.inicio), f = parseLocal(r.fin);
  const texto = render(S.plantillaReserva, d);
  return buildIcs([
    { uid: r.id + '-e', start: i, end: new Date(i.getTime() + 30 * 60000), title: 'Entrega del auto – Evelando',
      location: `${d.direccion}, ${d.barrio}`, desc: texto },
    { uid: r.id + '-d', start: f, end: new Date(f.getTime() + 30 * 60000), title: 'Devolución del auto – Evelando',
      location: `${d.direccion}, ${d.barrio}`, desc: texto },
  ]);
}
function googleCalLink(r) {
  const d = datosReserva(r);
  const p = new URLSearchParams({
    action: 'TEMPLATE', text: `🚗 ${d.auto} – ${d.nombre}`,
    dates: `${icsDate(parseLocal(r.inicio))}/${icsDate(parseLocal(r.fin))}`,
    details: `${d.nombre} ${d.telefono}\n${d.dias} días – ${d.total}\n${d.notas}`,
    location: `${d.direccion}, ${d.barrio}`,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
function nombreArchivo(r, suf) {
  return `${(r.cliente.nombre || 'reserva').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_')}_${r.inicio.slice(0, 10)}${suf}`;
}
async function compartirArchivo(contenido, nombre, tipo, texto) {
  const file = new File([contenido], nombre, { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: texto }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  descargar(contenido, nombre, tipo);
}
function descargar(contenido, nombre, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------- fotos ----------
async function comprimir(file, max = 1600, q = 0.8) {
  const img = await new Promise((res, rej) => {
    const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file);
  });
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', q));
}
const FOTOS = [
  { key: 'libretaFrente', label: 'Libreta frente' },
  { key: 'libretaDorso', label: 'Libreta dorso' },
  { key: 'domicilio', label: 'Constancia domicilio' },
];
function docsCompletos(r) { return FOTOS.every((f) => r.fotos && r.fotos[f.key]); }
function verFoto(blob) {
  const url = URL.createObjectURL(blob);
  const v = document.createElement('div');
  v.className = 'viewer';
  v.innerHTML = `<img src="${url}"><button class="btn secondary small">Cerrar</button>`;
  v.onclick = () => { v.remove(); URL.revokeObjectURL(url); };
  document.body.appendChild(v);
}

// ---------- navegación ----------
let TAB = 'cotizar';
const TITULOS = { cotizar: 'Cotizar', agenda: 'Reservas', dispo: 'Disponibilidad', ajustes: 'Ajustes' };
function irA(tab) {
  TAB = tab;
  $$('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  $('#top-title').textContent = TITULOS[tab];
  ({ cotizar: vistaCotizar, agenda: vistaAgenda, dispo: vistaDispo, ajustes: vistaAjustes })[tab]();
  window.scrollTo(0, 0);
}
function abrirSheet(titulo, el) {
  $('#sheet-title').textContent = titulo;
  const body = $('#sheet-body');
  body.innerHTML = ''; body.appendChild(el); body.scrollTop = 0;
  $('#sheet').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function cerrarSheet() {
  $('#sheet').classList.add('hidden');
  document.body.style.overflow = '';
}
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

// ---------- vista: COTIZAR ----------
const Q = { inicio: '', fin: '', barrio: '', recargo: '', recargoManual: false };
function proximoViernes() {
  const d = startOfDay(new Date());
  let add = (5 - d.getDay() + 7) % 7; if (add === 0) add = 7;
  return new Date(d.getTime() + add * DAY);
}
function initQ() {
  if (Q.inicio) return;
  const v = proximoViernes();
  Q.inicio = toLocalInput(new Date(v.getFullYear(), v.getMonth(), v.getDate(), 12, 0));
  Q.fin = toLocalInput(new Date(v.getFullYear(), v.getMonth(), v.getDate() + 3, 10, 0));
}

function vistaCotizar() {
  initQ();
  const m = $('#main');
  m.innerHTML = `
    <div class="card">
      <h3>Consulta</h3>
      <label>Barrio de entrega</label>
      <input id="q-barrio" list="barrios" placeholder="Ej: Pocitos" value="${esc(Q.barrio)}" autocomplete="off">
      <datalist id="barrios">${BARRIOS_MVD.map((b) => `<option value="${esc(b)}">`).join('')}</datalist>
      <div class="row">
        <div><label>Desde (entrega)</label><input type="datetime-local" id="q-ini" value="${Q.inicio}" step="900"></div>
      </div>
      <div class="row">
        <div><label>Hasta (devolución)</label><input type="datetime-local" id="q-fin" value="${Q.fin}" step="900"></div>
      </div>
      <div class="chips">
        <button class="chip" data-p="finde">Fin de semana</button>
        <button class="chip" data-p="3">3 días</button>
        <button class="chip" data-p="7">1 semana</button>
        <button class="chip" data-p="14">2 semanas</button>
      </div>
      <label>Recargo por distancia</label>
      <input id="q-rec" type="number" inputmode="numeric" placeholder="0" value="${esc(Q.recargo)}">
      <div class="sub" id="q-rec-hint"></div>
    </div>
    <div id="q-res"></div>`;

  const upd = () => {
    Q.inicio = $('#q-ini').value; Q.fin = $('#q-fin').value; Q.barrio = $('#q-barrio').value;
    if (!Q.recargoManual) {
      const r = recargoBarrio(Q.barrio);
      Q.recargo = r ? String(r) : '';
      $('#q-rec').value = Q.recargo;
    } else Q.recargo = $('#q-rec').value;
    $('#q-rec-hint').textContent = recargoBarrio(Q.barrio) ? `${Q.barrio} está marcado como zona lejana.` : '';
    resultadoCotizacion();
  };
  $('#q-ini').addEventListener('change', () => {
    // al cambiar el inicio, mantener la misma duración
    const prevI = parseLocal(Q.inicio), prevF = parseLocal(Q.fin), ni = parseLocal($('#q-ini').value);
    if (prevI && prevF && ni && prevF > prevI) $('#q-fin').value = toLocalInput(new Date(ni.getTime() + (prevF - prevI)));
    upd();
  });
  $('#q-fin').addEventListener('change', upd);
  $('#q-barrio').addEventListener('input', upd);
  $('#q-rec').addEventListener('input', () => { Q.recargoManual = $('#q-rec').value !== ''; upd(); });
  $$('[data-p]').forEach((b) => b.addEventListener('click', () => {
    const p = b.dataset.p;
    let i = parseLocal($('#q-ini').value) || new Date();
    let f;
    if (p === 'finde') {
      const v = (i.getDay() === 5) ? startOfDay(i) : proximoViernes();
      i = new Date(v.getFullYear(), v.getMonth(), v.getDate(), 12, 0);
      f = new Date(v.getFullYear(), v.getMonth(), v.getDate() + 3, 10, 0);
      $('#q-ini').value = toLocalInput(i);
    } else {
      f = new Date(i.getFullYear(), i.getMonth(), i.getDate() + Number(p), 10, 0);
    }
    $('#q-fin').value = toLocalInput(f);
    upd();
  }));
  upd();
}

function resultadoCotizacion() {
  const box = $('#q-res');
  const i = parseLocal(Q.inicio), f = parseLocal(Q.fin);
  const c = cotizar(i, f, Q.recargo);
  if (!c) { box.innerHTML = `<div class="card"><div class="notice bad">La devolución tiene que ser después de la entrega.</div></div>`; return; }
  const partes = [];
  const esp = c.especialesUsados.length;
  if (esp) partes.push(`${c.dias - esp}×${money(S.precioDia)} + ${esp}×día especial`);
  else partes.push(`${c.dias}×${money(S.precioDia)}`);
  partes.push(c.envio ? `envío ${money(c.envio)}` : 'envío sin cargo');
  if (c.recargo) partes.push(`recargo ${money(c.recargo)}`);
  const msg = render(S.plantillaCotizacion, { desde: fmtFecha(i), hasta: fmtFecha(f), dias: c.dias, total: money(c.total), barrio: Q.barrio });

  const autos = S.autos.map((a) => {
    const ch = choques(a.id, i, f);
    const estado = ch.length
      ? `<span class="badge bad">Ocupado</span><div class="sub">${ch.map((r) => `${esc(r.cliente.nombre || 'Sin nombre')}: ${fmtFechaCorta(parseLocal(r.inicio))} → ${fmtFechaCorta(parseLocal(r.fin))}`).join('<br>')}</div>`
      : '<span class="badge ok">Libre</span>';
    return `<div class="car"><div><div class="name">${esc(a.nombre)} <span class="muted">${esc(a.matricula)}</span></div>${estado}</div>
      <button class="btn small ${ch.length ? 'secondary' : ''}" data-reservar="${a.id}">Reservar</button></div>`;
  }).join('');

  box.innerHTML = `
    <div class="card">
      <h3>Precio</h3>
      <div class="total">${money(c.total)}</div>
      <div class="sub">${c.dias} días · ${fmtFechaCorta(i)} → ${fmtFechaCorta(f)}</div>
      <div class="breakdown">Solo para vos: ${partes.join(' + ')}</div>
      ${c.diasReales < c.dias ? `<div class="notice warn">Son ${c.diasReales} día(s) reales; se cobra el mínimo de ${c.dias}.</div>` : ''}
      ${esp ? `<div class="notice warn">Incluye fecha especial: ${c.especialesUsados.join(', ')}</div>` : ''}
    </div>
    <div class="card">
      <h3>Respuesta para el cliente</h3>
      <div class="preview" id="q-msg">${esc(msg)}</div>
      <div class="btns"><button class="btn full" id="q-copy">Copiar respuesta</button></div>
    </div>
    <div class="card">
      <h3>Disponibilidad</h3>
      ${autos || '<div class="muted">Agregá tus autos en Ajustes.</div>'}
    </div>`;
  $('#q-copy').onclick = () => copiar(msg);
  $$('[data-reservar]', box).forEach((b) => b.onclick = () => formReserva({
    id: null, autoId: b.dataset.reservar, inicio: Q.inicio, fin: Q.fin, dias: c.dias, total: c.total,
    recargo: c.recargo, estado: 'pendiente', notas: '',
    cliente: { nombre: '', telefono: '', edad: '', libreta: '', direccion: '', barrio: Q.barrio }, fotos: {},
  }));
}

// ---------- formulario de reserva ----------
function formReserva(r0) {
  const r = JSON.parse(JSON.stringify(r0));
  const nuevas = {}; // fotos nuevas (Blob) en esta edición
  const borradas = new Set();
  const f = el(`<div>
    <div class="card">
      <h3>Auto y fechas</h3>
      <label>Auto</label>
      <select id="r-auto">${S.autos.map((a) => `<option value="${a.id}" ${a.id === r.autoId ? 'selected' : ''}>${esc(a.nombre)} ${esc(a.matricula)}</option>`).join('')}</select>
      <label>Desde (entrega)</label><input type="datetime-local" id="r-ini" value="${r.inicio}" step="900">
      <label>Hasta (devolución)</label><input type="datetime-local" id="r-fin" value="${r.fin}" step="900">
      <div id="r-aviso"></div>
      <div class="row">
        <div><label>Días</label><input id="r-dias" type="number" inputmode="numeric" value="${r.dias}"></div>
        <div><label>Total ($)</label><input id="r-total" type="number" inputmode="numeric" value="${r.total}"></div>
      </div>
      <button class="link" id="r-recalc">Recalcular precio</button>
    </div>
    <div class="card">
      <h3>Cliente</h3>
      <label>Nombre</label><input id="r-nombre" value="${esc(r.cliente.nombre)}" autocomplete="off">
      <label>Teléfono (WhatsApp)</label><input id="r-tel" type="tel" value="${esc(r.cliente.telefono)}" placeholder="09X XXX XXX">
      <div class="row">
        <div><label>Edad</label><input id="r-edad" type="number" inputmode="numeric" value="${esc(r.cliente.edad)}"></div>
        <div><label>Antigüedad libreta (años)</label><input id="r-lib" type="number" inputmode="decimal" value="${esc(r.cliente.libreta)}"></div>
      </div>
      <label>Dirección de entrega</label><input id="r-dir" value="${esc(r.cliente.direccion)}">
      <label>Barrio</label><input id="r-barrio" list="barrios2" value="${esc(r.cliente.barrio)}" autocomplete="off">
      <datalist id="barrios2">${BARRIOS_MVD.map((b) => `<option value="${esc(b)}">`).join('')}</datalist>
      <label>Notas</label><textarea id="r-notas" style="min-height:70px">${esc(r.notas)}</textarea>
    </div>
    <div class="card">
      <h3>Documentos</h3>
      <div class="photos" id="r-fotos"></div>
      <div class="sub mt">Tocá cada cuadro para elegir la foto (de la galería o la cámara).</div>
    </div>
    <div class="card">
      <h3>Estado</h3>
      <select id="r-estado">
        <option value="pendiente" ${r.estado === 'pendiente' ? 'selected' : ''}>Pendiente (falta documentación / confirmar)</option>
        <option value="confirmada" ${r.estado === 'confirmada' ? 'selected' : ''}>Confirmada</option>
        <option value="cancelada" ${r.estado === 'cancelada' ? 'selected' : ''}>Cancelada</option>
      </select>
    </div>
    <button class="btn block" id="r-save">Guardar reserva</button>
  </div>`);

  const fotosBox = $('#r-fotos', f);
  const pintarFotos = async () => {
    fotosBox.innerHTML = '';
    for (const ft of FOTOS) {
      const blob = nuevas[ft.key] || (!borradas.has(ft.key) && r.fotos[ft.key] ? await DB.get('fotos', r.fotos[ft.key]) : null);
      const slot = el(`<div class="photo ${blob ? 'has' : ''}">${blob ? '' : `<span>＋<br>${ft.label}</span>`}
        <input type="file" accept="image/*"></div>`);
      if (blob) {
        const img = document.createElement('img'); img.src = URL.createObjectURL(blob);
        slot.prepend(img);
        slot.appendChild(el(`<div class="cap">${ft.label} ✓</div>`));
      }
      $('input', slot).addEventListener('change', async (e) => {
        const file = e.target.files[0]; if (!file) return;
        toast('Procesando foto…');
        nuevas[ft.key] = await comprimir(file);
        borradas.delete(ft.key);
        pintarFotos();
      });
      fotosBox.appendChild(slot);
    }
  };
  pintarFotos();

  const chequear = () => {
    const i = parseLocal($('#r-ini', f).value), fi = parseLocal($('#r-fin', f).value);
    const av = $('#r-aviso', f);
    if (!i || !fi || fi <= i) { av.innerHTML = '<div class="notice bad">Fechas inválidas.</div>'; return; }
    const ch = choques($('#r-auto', f).value, i, fi, r.id);
    av.innerHTML = ch.length
      ? `<div class="notice bad">⚠️ Se superpone con: ${ch.map((x) => esc(x.cliente.nombre || 'otra reserva')).join(', ')}</div>`
      : '<div class="notice ok">Auto libre en esas fechas.</div>';
  };
  const recalc = () => {
    const i = parseLocal($('#r-ini', f).value), fi = parseLocal($('#r-fin', f).value);
    const rec = recargoBarrio($('#r-barrio', f).value) || r.recargo || 0;
    const c = cotizar(i, fi, rec);
    if (c) { $('#r-dias', f).value = c.dias; $('#r-total', f).value = c.total; r.recargo = c.recargo; }
  };
  ['#r-ini', '#r-fin'].forEach((s) => $(s, f).addEventListener('change', () => { recalc(); chequear(); }));
  $('#r-auto', f).addEventListener('change', chequear);
  $('#r-recalc', f).onclick = () => { recalc(); toast('Precio recalculado'); };
  chequear();

  $('#r-save', f).onclick = async () => {
    const i = parseLocal($('#r-ini', f).value), fi = parseLocal($('#r-fin', f).value);
    if (!i || !fi || fi <= i) return toast('Revisá las fechas');
    const autoId = $('#r-auto', f).value;
    const ch = choques(autoId, i, fi, r.id);
    if (ch.length && !confirm('Ese auto ya está reservado en parte de esas fechas. ¿Guardar igual?')) return;
    r.autoId = autoId;
    r.inicio = $('#r-ini', f).value; r.fin = $('#r-fin', f).value;
    r.dias = Number($('#r-dias', f).value) || 0; r.total = Number($('#r-total', f).value) || 0;
    r.cliente = {
      nombre: $('#r-nombre', f).value.trim(), telefono: $('#r-tel', f).value.trim(),
      edad: $('#r-edad', f).value, libreta: $('#r-lib', f).value,
      direccion: $('#r-dir', f).value.trim(), barrio: $('#r-barrio', f).value.trim(),
    };
    r.notas = $('#r-notas', f).value;
    r.estado = $('#r-estado', f).value;
    if (!r.id) { r.id = uid(); r.creado = new Date().toISOString(); }
    r.actualizado = new Date().toISOString();
    for (const [k, blob] of Object.entries(nuevas)) {
      if (r.fotos[k]) await DB.del('fotos', r.fotos[k]);
      const fid = `${r.id}-${k}-${uid()}`;
      await DB.put('fotos', blob, fid);
      r.fotos[k] = fid;
    }
    if (r.estado === 'pendiente' && docsCompletos(r) && r.cliente.nombre &&
        confirm('Ya están los 3 documentos. ¿Marcar la reserva como confirmada?')) r.estado = 'confirmada';
    await guardarReserva(r);
    toast('Reserva guardada ✓');
    detalleReserva(r.id);
    if (TAB !== 'cotizar') irA(TAB); else resultadoCotizacion();
  };

  abrirSheet(r0.id ? 'Editar reserva' : 'Nueva reserva', f);
}

// ---------- detalle de reserva ----------
async function detalleReserva(id) {
  const r = RESERVAS.find((x) => x.id === id);
  if (!r) return cerrarSheet();
  const d = datosReserva(r);
  const texto = render(S.plantillaReserva, d);
  const faltan = FOTOS.filter((ft) => !r.fotos[ft.key]).map((ft) => ft.label);
  const estadoBadge = { confirmada: '<span class="badge ok">Confirmada</span>', pendiente: '<span class="badge warn">Pendiente</span>', cancelada: '<span class="badge gray">Cancelada</span>' }[r.estado];

  const v = el(`<div>
    <div class="card">
      <div class="row" style="align-items:center"><div class="total" style="font-size:30px">${money(r.total)}</div><div style="text-align:right">${estadoBadge}</div></div>
      <dl class="kv mt">
        <dt>Cliente</dt><dd>${esc(d.nombre) || '—'}</dd>
        <dt>Teléfono</dt><dd>${r.cliente.telefono ? `<a href="tel:${esc(r.cliente.telefono)}">${esc(r.cliente.telefono)}</a>` : '—'}</dd>
        <dt>Edad / libreta</dt><dd>${esc(d.edad) || '—'} años / ${esc(d.libreta) || '—'} años</dd>
        <dt>Auto</dt><dd>${esc(d.auto)} ${esc(d.matricula)}</dd>
        <dt>Entrega</dt><dd>${esc(cap(d.desde))}</dd>
        <dt>Devolución</dt><dd>${esc(cap(d.hasta))}</dd>
        <dt>Días</dt><dd>${d.dias}</dd>
        <dt>Dirección</dt><dd>${esc(d.direccion)}${d.barrio ? ', ' + esc(d.barrio) : ''}</dd>
        ${r.notas ? `<dt>Notas</dt><dd>${esc(r.notas)}</dd>` : ''}
      </dl>
      ${faltan.length ? `<div class="notice warn">Falta: ${faltan.join(', ')}</div>` : '<div class="notice ok">Documentación completa ✓</div>'}
    </div>
    <div class="card">
      <h3>Mensaje de reserva</h3>
      <div class="preview">${esc(texto)}</div>
      <div class="btns">
        <a class="btn green full" href="${waLink(r.cliente.telefono, texto)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
        <button class="btn secondary" id="d-copy">Copiar texto</button>
        <button class="btn secondary" id="d-ics-cli">Evento al cliente</button>
      </div>
      <div class="sub mt">“Evento al cliente” comparte un archivo de calendario (entrega y devolución, aviso ${S.avisoMin} min antes) que podés mandar por WhatsApp.</div>
    </div>
    <div class="card">
      <h3>Mi calendario</h3>
      <div class="btns">
        <button class="btn secondary" id="d-ics-mio">Calendario iPhone</button>
        <a class="btn secondary" href="${googleCalLink(r)}" target="_blank" rel="noopener">Google Calendar</a>
      </div>
    </div>
    <div class="card">
      <h3>Documentos</h3>
      <div class="photos" id="d-fotos"></div>
      <div class="btns"><button class="btn secondary full" id="d-share-docs">Compartir documentos</button></div>
    </div>
    <div class="btns">
      <button class="btn secondary" id="d-edit">Editar</button>
      ${r.estado !== 'cancelada' ? '<button class="btn danger" id="d-cancel">Cancelar reserva</button>' : '<button class="btn secondary" id="d-react">Reactivar</button>'}
      <button class="link full" id="d-del" style="color:var(--bad)">Eliminar definitivamente</button>
    </div>
  </div>`);

  const fotosBox = $('#d-fotos', v);
  const blobs = {};
  for (const ft of FOTOS) {
    const blob = r.fotos[ft.key] ? await DB.get('fotos', r.fotos[ft.key]) : null;
    const slot = el(`<div class="photo ${blob ? 'has' : ''}">${blob ? '' : `<span>Sin ${ft.label.toLowerCase()}</span>`}</div>`);
    if (blob) {
      blobs[ft.key] = blob;
      const img = document.createElement('img'); img.src = URL.createObjectURL(blob);
      slot.appendChild(img); slot.appendChild(el(`<div class="cap">${ft.label}</div>`));
      slot.onclick = () => verFoto(blob);
    }
    fotosBox.appendChild(slot);
  }

  $('#d-copy', v).onclick = () => copiar(texto);
  $('#d-ics-cli', v).onclick = () => compartirArchivo(icsCliente(r), nombreArchivo(r, '_reserva.ics'), 'text/calendar', texto);
  $('#d-ics-mio', v).onclick = () => descargar(icsMio(r), nombreArchivo(r, '.ics'), 'text/calendar');
  $('#d-share-docs', v).onclick = async () => {
    const files = FOTOS.filter((ft) => blobs[ft.key]).map((ft) => new File([blobs[ft.key]], nombreArchivo(r, `_${ft.key}.jpg`), { type: 'image/jpeg' }));
    if (!files.length) return toast('No hay documentos');
    if (navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files, text: `${d.nombre} – ${d.desde}` }); } catch {}
    } else toast('Tu navegador no permite compartir archivos');
  };
  $('#d-edit', v).onclick = () => formReserva(r);
  const cambiarEstado = async (e) => { r.estado = e; await guardarReserva(r); detalleReserva(r.id); refrescar(); };
  if ($('#d-cancel', v)) $('#d-cancel', v).onclick = () => confirm('¿Cancelar esta reserva? Se libera el auto.') && cambiarEstado('cancelada');
  if ($('#d-react', v)) $('#d-react', v).onclick = () => cambiarEstado('pendiente');
  $('#d-del', v).onclick = async () => {
    if (!confirm('¿Eliminar la reserva y sus fotos? No se puede deshacer.')) return;
    for (const k of Object.values(r.fotos)) await DB.del('fotos', k);
    await DB.del('reservas', r.id);
    RESERVAS = RESERVAS.filter((x) => x.id !== r.id);
    cerrarSheet(); refrescar(); toast('Eliminada');
  };

  abrirSheet(d.nombre || 'Reserva', v);
}
function refrescar() { if (TAB === 'cotizar') resultadoCotizacion(); else irA(TAB); }

// ---------- vista: RESERVAS ----------
let filtroAgenda = 'proximas', busqueda = '';
function tarjeta(r) {
  const a = autoById(r.autoId);
  const i = parseLocal(r.inicio), f = parseLocal(r.fin);
  const docs = FOTOS.map((ft) => (r.fotos[ft.key] ? '✅' : '⬜️') + ' ' + ft.label.replace('Constancia ', '')).join('  ');
  const badge = { confirmada: '<span class="badge ok">Confirmada</span>', pendiente: '<span class="badge warn">Pendiente</span>', cancelada: '<span class="badge gray">Cancelada</span>' }[r.estado];
  return `<button class="res ${r.estado}" data-id="${r.id}">
    <div class="l1"><span>${esc(r.cliente.nombre || 'Sin nombre')}</span><span>${money(r.total)}</span></div>
    <div class="l2">${esc(a.nombre)} · ${fmtFechaCorta(i)} → ${fmtFechaCorta(f)} · ${r.dias} d</div>
    <div class="l2">${esc(r.cliente.barrio || '')} ${badge}</div>
    <div class="docs muted">${docs}</div>
  </button>`;
}
function vistaAgenda() {
  const ahora = new Date(), hoy = startOfDay(ahora), man = new Date(hoy.getTime() + DAY);
  const act = activas();
  const entregasHoy = act.filter((r) => sameDay(parseLocal(r.inicio), ahora));
  const retirosHoy = act.filter((r) => sameDay(parseLocal(r.fin), ahora));
  const entregasMan = act.filter((r) => sameDay(parseLocal(r.inicio), man));
  const retirosMan = act.filter((r) => sameDay(parseLocal(r.fin), man));
  const q = norm(busqueda);
  let lista = RESERVAS.filter((r) => !q || norm(`${r.cliente.nombre} ${r.cliente.telefono} ${r.cliente.barrio} ${autoById(r.autoId).nombre}`).includes(q));
  if (filtroAgenda === 'proximas') lista = lista.filter((r) => r.estado !== 'cancelada' && parseLocal(r.fin) >= ahora);
  if (filtroAgenda === 'pendientes') lista = lista.filter((r) => r.estado === 'pendiente' && parseLocal(r.fin) >= ahora);
  if (filtroAgenda === 'pasadas') lista = lista.filter((r) => r.estado !== 'cancelada' && parseLocal(r.fin) < ahora);
  if (filtroAgenda === 'canceladas') lista = lista.filter((r) => r.estado === 'cancelada');
  lista.sort((a, b) => (filtroAgenda === 'pasadas' || filtroAgenda === 'canceladas' ? -1 : 1) * a.inicio.localeCompare(b.inicio));
  const enCurso = lista.filter((r) => parseLocal(r.inicio) <= ahora && parseLocal(r.fin) >= ahora && r.estado !== 'cancelada');

  const linea = (arr, tipo) => arr.map((r) => `<div>• ${fmtHora(parseLocal(tipo === 'e' ? r.inicio : r.fin))} ${esc(r.cliente.nombre)} – ${esc(autoById(r.autoId).nombre)} (${esc(r.cliente.barrio)})</div>`).join('');
  const hayMov = entregasHoy.length + retirosHoy.length + entregasMan.length + retirosMan.length;
  const totalMes = act.filter((r) => { const i = parseLocal(r.inicio); return i.getMonth() === ahora.getMonth() && i.getFullYear() === ahora.getFullYear(); })
    .reduce((s, r) => s + (Number(r.total) || 0), 0);

  $('#main').innerHTML = `
    <div class="card">
      <h3>Movimientos</h3>
      ${hayMov ? `
        ${entregasHoy.length ? `<strong>Hoy entregás</strong>${linea(entregasHoy, 'e')}` : ''}
        ${retirosHoy.length ? `<strong>Hoy retirás</strong>${linea(retirosHoy, 'r')}` : ''}
        ${entregasMan.length ? `<div class="mt"><strong>Mañana entregás</strong>${linea(entregasMan, 'e')}</div>` : ''}
        ${retirosMan.length ? `<div class="mt"><strong>Mañana retirás</strong>${linea(retirosMan, 'r')}</div>` : ''}`
      : '<div class="muted">Nada para hoy ni mañana.</div>'}
      <div class="sub mt">Reservado este mes: <strong>${money(totalMes)}</strong></div>
    </div>
    <input id="a-busq" placeholder="Buscar por nombre, teléfono, barrio…" value="${esc(busqueda)}">
    <div class="chips">
      ${[['proximas', 'Próximas'], ['pendientes', 'Pendientes'], ['pasadas', 'Pasadas'], ['canceladas', 'Canceladas']]
        .map(([k, l]) => `<button class="chip ${filtroAgenda === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}
    </div>
    ${filtroAgenda === 'proximas' && enCurso.length ? `<div class="group-title">En curso</div>${enCurso.map(tarjeta).join('')}` : ''}
    <div class="group-title">${{ proximas: 'Próximas', pendientes: 'Pendientes', pasadas: 'Pasadas', canceladas: 'Canceladas' }[filtroAgenda]}</div>
    ${(filtroAgenda === 'proximas' ? lista.filter((r) => !enCurso.includes(r)) : lista).map(tarjeta).join('') || '<div class="muted">No hay reservas.</div>'}
    <button class="btn secondary block mt" id="a-nueva">＋ Nueva reserva manual</button>`;

  $('#a-busq').addEventListener('input', (e) => {
    busqueda = e.target.value;
    const pos = e.target.selectionStart;
    vistaAgenda();
    const inp = $('#a-busq'); inp.focus(); inp.setSelectionRange(pos, pos);
  });
  $$('[data-f]').forEach((b) => b.onclick = () => { filtroAgenda = b.dataset.f; vistaAgenda(); });
  $$('.res').forEach((b) => b.onclick = () => detalleReserva(b.dataset.id));
  $('#a-nueva').onclick = () => {
    initQ();
    const c = cotizar(parseLocal(Q.inicio), parseLocal(Q.fin), 0);
    formReserva({ id: null, autoId: S.autos[0]?.id, inicio: Q.inicio, fin: Q.fin, dias: c.dias, total: c.total, recargo: 0,
      estado: 'pendiente', notas: '', cliente: { nombre: '', telefono: '', edad: '', libreta: '', direccion: '', barrio: '' }, fotos: {} });
  };
}

// ---------- vista: DISPONIBILIDAD ----------
let mesVista = null;
function vistaDispo() {
  if (!mesVista) { const n = new Date(); mesVista = new Date(n.getFullYear(), n.getMonth(), 1); }
  const y = mesVista.getFullYear(), mo = mesVista.getMonth();
  const diasMes = new Date(y, mo + 1, 0).getDate();
  const offset = (new Date(y, mo, 1).getDay() + 6) % 7; // lunes primero
  const hoy = startOfDay(new Date());

  const calendario = (auto) => {
    const rs = activas().filter((r) => r.autoId === auto.id);
    let cells = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => `<div class="dow">${d}</div>`).join('');
    for (let k = 0; k < offset; k++) cells += '<div class="d empty"></div>';
    for (let day = 1; day <= diasMes; day++) {
      const d0 = new Date(y, mo, day), d1 = new Date(y, mo, day + 1);
      const en = rs.filter((r) => parseLocal(r.inicio) < d1 && parseLocal(r.fin) > d0);
      let cls = '';
      if (en.length) {
        const full = en.some((r) => parseLocal(r.inicio) <= d0 && parseLocal(r.fin) >= d1);
        const pend = en.every((r) => r.estado === 'pendiente');
        if (full) cls = pend ? 'pend' : 'full';
        else {
          const empieza = en.some((r) => parseLocal(r.inicio) >= d0);
          const termina = en.some((r) => parseLocal(r.fin) < d1);
          cls = 'partial ' + (empieza && termina ? 'both' : termina ? 'end' : '');
          if (pend) cls = 'pend';
        }
      }
      if (d0 < hoy) cls += ' past';
      if (sameDay(d0, hoy)) cls += ' today';
      cells += `<button class="d ${cls}" data-auto="${auto.id}" data-day="${day}">${day}</button>`;
    }
    return `<div class="card"><h3>${esc(auto.nombre)} <span style="text-transform:none">${esc(auto.matricula)}</span></h3><div class="cal">${cells}</div></div>`;
  };

  $('#main').innerHTML = `
    <div class="month-nav">
      <button class="btn secondary small" id="m-prev">‹</button>
      <strong>${MESES[mo]} ${y}</strong>
      <button class="btn secondary small" id="m-next">›</button>
    </div>
    ${S.autos.map(calendario).join('') || '<div class="muted">Agregá autos en Ajustes.</div>'}
    <div class="legend">
      <span><i style="background:var(--busy)"></i>Ocupado todo el día</span>
      <span><i style="background:var(--partial)"></i>Entrega o devolución ese día</span>
      <span><i style="background:repeating-linear-gradient(45deg,#ddd,#ddd 3px,#f6f6f3 3px,#f6f6f3 6px)"></i>Pendiente</span>
    </div>
    <div class="sub mt">Tocá un día para ver quién lo tiene o cotizar desde esa fecha.</div>`;

  $('#m-prev').onclick = () => { mesVista = new Date(y, mo - 1, 1); vistaDispo(); };
  $('#m-next').onclick = () => { mesVista = new Date(y, mo + 1, 1); vistaDispo(); };
  $$('.cal .d[data-day]').forEach((b) => b.onclick = () => diaDetalle(b.dataset.auto, new Date(y, mo, Number(b.dataset.day))));
}
function diaDetalle(autoId, dia) {
  const d1 = new Date(dia.getTime() + DAY);
  const rs = activas().filter((r) => r.autoId === autoId && parseLocal(r.inicio) < d1 && parseLocal(r.fin) > dia);
  const v = el(`<div>
    <div class="card"><h3>${esc(autoById(autoId).nombre)} · ${cap(DIAS[dia.getDay()])} ${dia.getDate()}/${dia.getMonth() + 1}</h3>
      ${rs.length ? rs.map(tarjeta).join('') : '<div class="notice ok">Libre todo el día.</div>'}
    </div>
    <button class="btn block" id="dd-cot">Cotizar desde este día</button>
  </div>`);
  $$('.res', v).forEach((b) => b.onclick = () => detalleReserva(b.dataset.id));
  $('#dd-cot', v).onclick = () => {
    const i = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 12, 0);
    Q.inicio = toLocalInput(i);
    Q.fin = toLocalInput(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + Number(S.minDias || 3), 10, 0));
    cerrarSheet(); irA('cotizar');
  };
  abrirSheet('Día', v);
}

// ---------- vista: AJUSTES ----------
function vistaAjustes() {
  const m = $('#main');
  m.innerHTML = `
    <div class="card">
      <h3>Precios</h3>
      <div class="row">
        <div><label>Precio por día</label><input type="number" inputmode="numeric" data-s="precioDia" value="${S.precioDia}"></div>
        <div><label>Lavado + entrega + retiro</label><input type="number" inputmode="numeric" data-s="envio" value="${S.envio}"></div>
      </div>
      <div class="row">
        <div><label>Mínimo de días</label><input type="number" inputmode="numeric" data-s="minDias" value="${S.minDias}"></div>
        <div><label>Envío gratis desde (días)</label><input type="number" inputmode="numeric" data-s="diasEnvioGratis" value="${S.diasEnvioGratis}"></div>
      </div>
      <div class="row">
        <div><label>Tolerancia (horas)</label><input type="number" inputmode="numeric" data-s="toleranciaHoras" value="${S.toleranciaHoras}"></div>
        <div><label>Aviso antes (min)</label><input type="number" inputmode="numeric" data-s="avisoMin" value="${S.avisoMin}"></div>
      </div>
      <div class="sub mt">Tolerancia: horas de más que no suman un día (ej. viernes 12:00 → lunes 10:00 = 3 días).</div>
    </div>

    <div class="card list-edit">
      <h3>Fechas especiales</h3>
      <div id="esp"></div>
      <button class="link" id="esp-add">＋ Agregar fecha</button>
      <div class="sub">Formato día/mes. Ese día se cobra el precio especial.</div>
    </div>

    <div class="card list-edit">
      <h3>Autos</h3>
      <div id="autos"></div>
      <button class="link" id="auto-add">＋ Agregar auto</button>
    </div>

    <div class="card list-edit">
      <h3>Barrios lejanos (recargo)</h3>
      <div id="barr"></div>
      <button class="link" id="barr-add">＋ Agregar barrio</button>
      <div class="sub">Se suma automáticamente al cotizar ese barrio (además del envío).</div>
    </div>

    <div class="card">
      <h3>Texto de cotización</h3>
      <textarea data-s="plantillaCotizacion" style="min-height:90px">${esc(S.plantillaCotizacion)}</textarea>
      <h3 class="mt">Texto de reserva</h3>
      <textarea data-s="plantillaReserva" style="min-height:260px">${esc(S.plantillaReserva)}</textarea>
      <div class="sub">Campos: {nombre} {telefono} {edad} {libreta} {auto} {matricula} {desde} {hasta} {dias} {total} {direccion} {barrio} {notas}</div>
      <button class="link" id="tpl-reset">Restaurar textos originales</button>
    </div>

    <div class="card">
      <h3>Copia de seguridad</h3>
      <div class="sub">Los datos se guardan solo en este teléfono. Hacé una copia de vez en cuando (incluye fotos).</div>
      <div class="btns">
        <button class="btn secondary" id="bk-exp">Exportar</button>
        <label class="btn secondary" style="margin:0;color:var(--ink);font-size:16px">Importar<input type="file" id="bk-imp" accept=".json,application/json" class="hidden"></label>
      </div>
      <div class="sub mt" id="persist"></div>
    </div>`;

  $$('[data-s]', m).forEach((inp) => inp.addEventListener('change', async () => {
    const k = inp.dataset.s;
    S[k] = inp.type === 'number' ? Number(inp.value) : inp.value;
    await guardarAjustes(); toast('Guardado');
  }));

  const lista = (box, arr, campos, onChange) => {
    const pintar = () => {
      box.innerHTML = '';
      arr.forEach((it, idx) => {
        const row = el(`<div class="item">${campos.map((c) => `<input data-c="${c.k}" placeholder="${c.ph}" ${c.num ? 'type="number" inputmode="numeric" style="max-width:110px"' : ''} value="${esc(c.get ? c.get(it) : it[c.k])}">`).join('')}<button class="x">×</button></div>`);
        $$('input', row).forEach((inp) => inp.addEventListener('change', async () => {
          const c = campos.find((x) => x.k === inp.dataset.c);
          if (c.set) { if (!c.set(it, inp.value)) { toast('Formato inválido'); inp.value = c.get(it); return; } }
          else it[c.k] = c.num ? Number(inp.value) : inp.value.trim();
          await guardarAjustes(); onChange && onChange(); toast('Guardado');
        }));
        $('.x', row).onclick = async () => {
          if (!confirm('¿Eliminar?')) return;
          arr.splice(idx, 1); await guardarAjustes(); pintar(); onChange && onChange();
        };
        box.appendChild(row);
      });
    };
    pintar();
    return pintar;
  };

  const pEsp = lista($('#esp'), S.especiales, [
    { k: 'fecha', ph: 'dd/mm', get: (it) => it.fecha ? `${Number(it.fecha.slice(3))}/${Number(it.fecha.slice(0, 2))}` : '',
      set: (it, v) => { const mm = /^(\d{1,2})\/(\d{1,2})$/.exec(v.trim()); if (!mm) return false; it.fecha = `${pad(mm[2])}-${pad(mm[1])}`; return true; } },
    { k: 'precio', ph: 'Precio', num: true },
  ]);
  $('#esp-add').onclick = async () => { S.especiales.push({ fecha: '', precio: 3000 }); await guardarAjustes(); pEsp(); };

  const pAutos = lista($('#autos'), S.autos, [{ k: 'nombre', ph: 'Nombre / modelo' }, { k: 'matricula', ph: 'Matrícula' }]);
  $('#auto-add').onclick = async () => { S.autos.push({ id: uid(), nombre: `Auto ${S.autos.length + 1}`, matricula: '' }); await guardarAjustes(); pAutos(); };

  const pBarr = lista($('#barr'), S.barriosRecargo, [{ k: 'barrio', ph: 'Barrio' }, { k: 'monto', ph: 'Recargo', num: true }]);
  $('#barr-add').onclick = async () => { S.barriosRecargo.push({ barrio: '', monto: Number(S.recargoDefault) || 1000 }); await guardarAjustes(); pBarr(); };

  $('#tpl-reset').onclick = async () => {
    if (!confirm('¿Volver a los textos originales?')) return;
    S.plantillaReserva = PLANTILLA_RESERVA; S.plantillaCotizacion = PLANTILLA_COTIZACION;
    await guardarAjustes(); vistaAjustes();
  };

  $('#bk-exp').onclick = exportar;
  $('#bk-imp').onchange = (e) => e.target.files[0] && importar(e.target.files[0]);

  if (navigator.storage && navigator.storage.persisted) {
    navigator.storage.persisted().then((p) => {
      $('#persist').textContent = p ? 'Almacenamiento protegido ✓' : 'Consejo: instalá la app en la pantalla de inicio para que el iPhone no borre los datos.';
    });
  }
}

// ---------- copia de seguridad ----------
function blobToDataURL(b) { return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); }); }
async function exportar() {
  toast('Preparando copia…');
  const fotos = {};
  for (const k of await DB.keys('fotos')) fotos[k] = await blobToDataURL(await DB.get('fotos', k));
  const data = JSON.stringify({ app: 'evelando-reservas', version: 1, fecha: new Date().toISOString(), ajustes: S, reservas: RESERVAS, fotos });
  const nombre = `evelando-copia-${new Date().toISOString().slice(0, 10)}.json`;
  await compartirArchivo(data, nombre, 'application/json', 'Copia de seguridad Evelando');
}
async function importar(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'evelando-reservas') throw new Error('Archivo no válido');
    if (!confirm(`Esto reemplaza todo lo actual con la copia del ${data.fecha.slice(0, 10)} (${data.reservas.length} reservas). ¿Continuar?`)) return;
    await DB.clear('reservas'); await DB.clear('fotos');
    for (const [k, url] of Object.entries(data.fotos || {})) await DB.put('fotos', await (await fetch(url)).blob(), k);
    for (const r of data.reservas) await DB.put('reservas', r);
    S = Object.assign({}, AJUSTES_DEFAULT, data.ajustes);
    await guardarAjustes();
    RESERVAS = await DB.all('reservas');
    toast('Copia restaurada ✓'); vistaAjustes();
  } catch (e) { alert('No se pudo importar: ' + e.message); }
}

// ---------- inicio ----------
async function iniciar() {
  await DB.open();
  S = Object.assign({}, AJUSTES_DEFAULT, (await DB.get('kv', 'ajustes')) || {});
  RESERVAS = await DB.all('reservas');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => irA(b.dataset.tab)));
  $('#sheet-close').onclick = cerrarSheet;
  $('.sheet-backdrop').onclick = cerrarSheet;
  irA('cotizar');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
iniciar().catch((e) => { document.body.innerHTML = `<p style="padding:20px">Error al iniciar: ${esc(e.message)}</p>`; });
