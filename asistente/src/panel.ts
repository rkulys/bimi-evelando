// Panel de Andrés (se abre en el iPhone y se puede agregar a la pantalla de inicio).
export const PANEL_HTML = /* html */ `<!DOCTYPE html>
<html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Don Andrés">
<title>Don Andrés Rent a Car</title><link rel="icon" href="logo.png"><link rel="apple-touch-icon" href="logo.png">
<style>
:root{--bg:#f4f4f2;--line:#e2e2de;--muted:#6b6b6b;--ok:#1f8a4c;--okbg:#e6f4ec;--warn:#b26a00;--warnbg:#fff3df;--bad:#c0392b;--badbg:#fdecea}
*{box-sizing:border-box}html,body{overflow-x:hidden}body{margin:0;background:var(--bg);font:16px/1.4 -apple-system,system-ui,sans-serif;color:#111;padding-bottom:calc(70px + env(safe-area-inset-bottom))}
header{position:sticky;top:0;background:#fff;border-bottom:1px solid var(--line);padding:calc(10px + env(safe-area-inset-top)) 14px 10px;display:flex;justify-content:space-between;align-items:center;z-index:5}
header b{font-size:18px}main{max-width:680px;margin:0 auto;padding:12px}
nav{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid var(--line);display:flex;padding-bottom:env(safe-area-inset-bottom);z-index:5}
nav button{flex:1;border:0;background:none;padding:10px 0;font:inherit;font-size:12px;color:var(--muted)}nav button.on{color:#111;font-weight:700}
nav .n{display:block;font-size:20px}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:10px}
.card h3{margin:0 0 6px;font-size:16px}.muted{color:var(--muted);font-size:14px}
.badge{display:inline-block;font-size:12px;font-weight:600;padding:2px 8px;border-radius:99px;background:#eee}
.ok{background:var(--okbg);color:var(--ok)}.warn{background:var(--warnbg);color:var(--warn)}.bad{background:var(--badbg);color:var(--bad)}
.btn{border:1px solid #111;background:#111;color:#fff;font:inherit;font-weight:600;padding:10px 14px;border-radius:11px}
.btn.s{background:#fff;color:#111}.btn.r{background:#fff;color:var(--bad);border-color:var(--bad)}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.row>*{flex:1}
input,select,textarea{width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px;background:#fafaf8}
label{display:block;font-size:13px;color:var(--muted);margin:8px 0 3px}
.docs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.docs a{display:block;position:relative}
.docs img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px;border:1px solid var(--line)}
.docs span{position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:2px 4px;border-radius:0 0 8px 8px}
.msg{overflow-wrap:anywhere;padding:8px 10px;border-radius:12px;margin:4px 0;max-width:85%;white-space:pre-wrap;font-size:15px}
.msg.cliente{background:#fff;border:1px solid var(--line)}.msg.bot{background:#dcf8c6;margin-left:auto}.msg.duena{background:#c6e3f8;margin-left:auto}
.msg.sistema{background:#fff3df;font-size:13px;margin:4px auto}.msg small{display:block;color:var(--muted);font-size:11px}
.pre{white-space:pre-wrap;background:#f0fdf4;border:1px solid #cdeed8;border-radius:10px;padding:10px;font-size:15px}
.hidden{display:none}#modal{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9;display:flex;align-items:flex-end;justify-content:center}#modal>.card{width:100%;max-width:680px;max-height:90vh;overflow:auto;margin:0;border-radius:16px 16px 0 0;padding-bottom:calc(14px + env(safe-area-inset-bottom))}a.btn{display:inline-block;text-align:center;text-decoration:none}.alerta{background:var(--badbg);color:var(--bad);border-radius:10px;padding:8px 10px;margin-top:8px;font-size:14px}h2{font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);margin:18px 4px 8px}
</style></head><body>
<header><b style="display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:15px;min-width:0;overflow:hidden;flex:1"><img src="logo.png" alt="" width="22" height="22">Don Andrés Rent a Car <span id="tel" style="font-weight:400;color:#666;font-size:13px">098 098 098</span></b><span id="estado" class="badge"></span></header>
<main id="main"><div class="card">Cargando…</div></main>
<nav>
 <button data-v="atender" class="on"><span class="n">💬</span>Atender</button>
 <button data-v="aprobar"><span class="n">✅</span>Aprobar</button>
 <button data-v="reservas"><span class="n">📅</span>Reservas</button>
 <button data-v="cotizar"><span class="n">💲</span>Cotizar</button>
 <button data-v="ajustes"><span class="n">⚙️</span>Ajustes</button>
</nav>
<script>
const B="";const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Math.round(n||0).toLocaleString('es-UY').replace(/,/g,'.');
const DIAS=['dom','lun','mar','mié','jue','vie','sáb'];
const f=s=>{if(!s)return'';const d=new Date(s.slice(0,16)+':00Z');return DIAS[d.getUTCDay()]+' '+d.getUTCDate()+'/'+(d.getUTCMonth()+1)+' '+s.slice(11,16)};
let K=new URLSearchParams(location.search).get('k')||localStorage.getItem('k');
if(K){localStorage.setItem('k',K);history.replaceState(null,'',B+'/panel')}
let D=null,V='atender',chatAbierto=null,subidos=[];
// Filtro de días (lo elige Andrés; queda guardado en este navegador). 0 = todos.
let DV=+(localStorage.getItem('dv')??7);
function reciente(t){if(!DV||!t)return true;return (new Date(D.ahora+'Z')-new Date(String(t).slice(0,16)+'Z'))/864e5<=DV}
function selDias(){return '<select onchange="cambiarDias(this.value)" style="width:auto;margin:0 0 10px">'+[[3,'Últimos 3 días'],[7,'Últimos 7 días'],[15,'Últimos 15 días'],[30,'Últimos 30 días'],[0,'Todos']].map(([v,t])=>'<option value="'+v+'"'+(v===DV?' selected':'')+'>'+t+'</option>').join('')+'</select>'}
function cambiarDias(v){DV=+v;localStorage.setItem('dv',DV);ver(V)}
function ocultos(n){return n?'<div class="muted">'+n+' más antiguos ocultos por el filtro de días.</div>':''}
async function api(p,o={}){const r=await fetch(B+'/api'+p,{...o,headers:{authorization:'Bearer '+K,'content-type':'application/json'},body:o.body?JSON.stringify(o.body):undefined});
 const j=await r.json().catch(()=>({}));if(r.status===401){pedirClave();throw new Error('clave')}if(!r.ok&&j.error)alert(j.error);return j}
function pedirClave(){$('#main').innerHTML='<div class="card"><h3>Ingresá la clave del panel</h3><input id="k" type="password"><div class="row"><button class="btn" onclick="K=document.getElementById(\\'k\\').value;localStorage.setItem(\\'k\\',K);cargar()">Entrar</button></div></div>'}
async function cargar(){if(!K)return pedirClave();D=await api('/resumen');$('#tel').textContent=D.ajustes.telefono||'';$('#estado').textContent=D.copiloto?'Copiloto':(D.ajustes.botActivo?'Asistente activo':'Asistente apagado');$('#estado').className='badge '+(D.copiloto||D.ajustes.botActivo?'ok':'bad');ver(V)}
const auto=id=>D.autos.find(a=>a.id===id)?.nombre||id;
const EST={pendiente_docs:['warn','Faltan documentos'],pendiente_aprobacion:['warn','Para aprobar'],pendiente_sena:['warn','Esperando seña'],vencida:['bad','Seña vencida'],confirmada:['ok','Confirmada'],cancelada:['','Cancelada'],rechazada:['bad','Rechazada']};
const TIPO={libreta_frente:'Libreta frente',libreta_dorso:'Libreta dorso',constancia_domicilio:'Domicilio',comprobante_sena:'Seña'};
const CAMPO={primer_nombre:'Nombre',primer_apellido:'Apellido',cedula:'Cédula',vencimiento:'Vence',departamento:'Depto.',categoria:'Cat.'};
function libreta(r){const d={};(r.docs||[]).forEach(x=>{if(x.tipo&&x.tipo.startsWith('libreta')&&x.datos)Object.assign(d,JSON.parse(x.datos))});
 const k=Object.keys(CAMPO).filter(c=>d[c]);return k.length?'<div class="muted">🪪 '+k.map(c=>CAMPO[c]+': <b>'+esc(d[c])+'</b>').join(' · ')+'</div>':''}
function alertas(r){const a=(r.docs||[]).flatMap(d=>d.alertas?JSON.parse(d.alertas):[]);return a.length?'<div class="alerta">⚠️ <b>Revisá los documentos:</b> '+a.map(esc).join(' · ')+'</div>':''}
function modal(h){cerrar();const m=document.createElement('div');m.id='modal';m.innerHTML='<div class="card">'+h+'<div class="row"><button class="btn s" onclick="cerrar()">Cerrar</button></div></div>';m.onclick=e=>{if(e.target===m)cerrar()};document.body.appendChild(m)}
function cerrar(){document.getElementById('modal')?.remove()}
function mostrarEnvio(titulo,texto,wa,w){modal('<h3>'+esc(titulo)+'</h3><textarea id="envtx" rows="10">'+esc(texto)+'</textarea><div class="row">'+
 (wa?'<button class="btn" onclick="abrirWa(\\''+(w||'')+'\\')">Enviar por WhatsApp</button>':'')+'<button class="btn s" onclick="copiarEnv(\\''+(w||'')+'\\')">Copiar</button></div>')}
function waLink(w,t){return 'https://wa.me/'+w+'?text='+encodeURIComponent(t)}
async function anotarEnviado(w,t){if(w)await api('/chats/'+w+'/enviar',{method:'POST',body:{texto:t}}).catch(()=>{})}
async function abrirWa(w){const t=$('#envtx').value;const num=w||(chatAbierto||'');window.open(waLink(num,t),'_blank');await anotarEnviado(num,t);cerrar();if(V==='atender'&&chatAbierto)abrirChat(chatAbierto)}
async function copiarEnv(w){const t=$('#envtx').value;await navigator.clipboard.writeText(t).catch(()=>{});await anotarEnviado(w||chatAbierto,t);alert('Copiado. Pegalo en el chat de WhatsApp.')}
function pago(r){const p=r.pagado||0;if(!p)return '';const n=r.pago_nota?' · '+esc(r.pago_nota):'';return '<div class="muted">💵 '+(p>=r.total?'<b>Pagado todo</b> ('+money(p)+')':'Pagó '+money(p)+' · falta '+money(r.total-p))+n+'</div>'}
function tarjeta(r,acciones){const [c,t]=EST[r.estado]||['',r.estado];
 return '<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><h3>'+esc(r.nombre||r.wa_id)+'</h3><b>'+money(r.total)+'</b></div>'+
 '<div class="muted">'+esc(auto(r.auto_id))+' · '+f(r.inicio)+' → '+f(r.fin)+' · '+r.dias+' días</div>'+
 '<div class="muted">'+esc([r.direccion,r.barrio].filter(Boolean).join(', '))+(r.edad?' · '+r.edad+' años':'')+(r.antiguedad!=null?' · libreta '+r.antiguedad+' años':'')+'</div>'+
 ((r.wa_id||r.telefono)?'<div class="muted"><a href="https://wa.me/'+esc(r.wa_id||r.telefono)+'">+'+esc(r.wa_id||r.telefono)+'</a></div>':'')+
 (r.ubicacion?'<div class="muted">📍 '+(/^https?:/.test(r.ubicacion)?'<a target="_blank" href="'+esc(r.ubicacion)+'">ubicación</a>':'<a target="_blank" href="https://maps.google.com/?q='+encodeURIComponent(r.ubicacion)+'">'+esc(r.ubicacion)+'</a>')+'</div>':'')+libreta(r)+
 pago(r)+'<div style="margin-top:6px"><span class="badge '+c+'">'+t+'</span>'+(r.faltan?.length?' <span class="muted">Falta: '+r.faltan.map(esc).join('; ')+'</span>':'')+'</div>'+
 (r.docs?.length?'<div class="docs">'+r.docs.map(d=>{const dt=d.datos?JSON.parse(d.datos):{};return '<a href="'+B+'/api/doc/'+d.id+'?k='+K+'" target="_blank">'+(d.mime.startsWith('image/')?'<img src="'+B+'/api/doc/'+d.id+'?k='+K+'">':'<div class="card">📄 PDF</div>')+'<span>'+(d.alertas?'⚠️ ':'')+(TIPO[d.tipo]||'No válido')+(dt.vencimiento?' · vence '+esc(dt.vencimiento):'')+'</span></a>'}).join('')+'</div>':'')+
 (r.autoOcupado?'<div class="alerta">🚫 El auto de esta reserva ya no está libre en esas fechas (se reservó para otro cliente).</div>':'')+alertas(r)+(r.docs?.some(d=>d.observaciones)?'<div class="muted">⚠️ '+r.docs.filter(d=>d.observaciones).map(d=>esc(d.observaciones)).join(' · ')+'</div>':'')+
 (acciones?'<div class="row">'+acciones+'</div>':'')+'</div>'}
function ver(v){V=v;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));({atender,aprobar,reservas,chats,cotizar,ajustes})[v]();scrollTo(0,0)}
function aprobar(){const pa=D.reservas.filter(r=>r.estado==='pendiente_aprobacion'),pdTodas=D.reservas.filter(r=>r.estado==='pendiente_docs'),pd=pdTodas.filter(r=>reciente(r.actualizado)),ps=D.reservas.filter(r=>r.estado==='pendiente_sena'),pv=D.reservas.filter(r=>r.estado==='vencida');
 const atencion=D.chats.filter(c=>c.atencion);
 $('#main').innerHTML=(atencion.length?'<h2>Te necesitan</h2>'+atencion.map(c=>'<div class="card" onclick="abrirChat(\\''+c.wa_id+'\\')"><h3>🙋 '+esc(c.nombre||c.wa_id)+'</h3><div class="muted">'+esc(c.atencion)+'</div></div>').join(''):'')+
 '<h2>Para aprobar</h2>'+(pa.map(r=>tarjeta(r,'<button class="btn" onclick="ap(\\''+r.id+'\\')">Aprobar y enviar</button><button class="btn r" onclick="rech(\\''+r.id+'\\')">Rechazar</button>')).join('')||'<div class="muted">Nada para aprobar.</div>')+
 '<h2>Esperando seña</h2>'+(ps.map(r=>tarjeta(r,'<button class="btn" onclick="sena(\\''+r.id+'\\')">Seña recibida</button><button class="btn s" onclick="cancelar(\\''+r.id+'\\')">Liberar auto</button>')).join('')||'<div class="muted">Ninguna.</div>')+
 (pv.length?'<h2>Seña vencida (auto liberado)</h2>'+pv.map(r=>tarjeta(r,'<button class="btn s" onclick="sena(\\''+r.id+'\\')">Pagó igual</button><button class="btn r" onclick="cancelar(\\''+r.id+'\\')">Descartar</button>')).join(''):'')+
 '<h2>Esperando documentos</h2>'+selDias()+ocultos(pdTodas.length-pd.length)+(pd.map(r=>tarjeta(r,'<button class="btn" onclick="ap(\\''+r.id+'\\',1)">Aprobar igual</button><button class="btn s" onclick="cancelar(\\''+r.id+'\\')">Descartar</button>')).join('')||'<div class="muted">Ninguna.</div>')+
 '<h2>Avisos</h2>'+(D.avisos.map(a=>'<div class="card muted"><small>'+f(a.ts)+'</small><br>'+esc(a.texto)+'</div>').join('')||'<div class="muted">Sin avisos.</div>')}
async function ap(id,igual){if(!confirm(igual?'Todavía le faltan cosas (mirá la tarjeta). ¿Aprobar igual?':'¿Aprobar? El cliente recibe la reserva y los datos para la seña.'))return;const r=await api('/reservas/'+id+'/aprobar'+(igual?'?igual=1':''),{method:'POST'});
 const w=D.reservas.find(x=>x.id===id)?.wa_id;if(r.texto&&(r.wa||r.error))mostrarEnvio('Mandale la reserva y después la SOLICITUD DE PAGO de la seña (📎 → Pago en WhatsApp). Desde ahora corren las '+D.ajustes.horasParaSena+' horas.',r.texto,r.wa,w);else if(r.ok)alert('Aprobada y enviada ✓');cargar()}
async function sena(id){if(!confirm('¿Ya verificaste la transferencia de la seña?'))return;const r=await api('/reservas/'+id+'/sena',{method:'POST'});
 const w=D.reservas.find(x=>x.id===id)?.wa_id;if(r.texto)mostrarEnvio('Avisale que quedó confirmada',r.texto,r.wa,w);else if(r.ok)alert('Confirmada ✓');cargar()}
async function rech(id){const msg=prompt('Mensaje para el cliente (vacío para no mandar nada; podés escribirle vos desde WhatsApp):','');if(msg===null)return;
 const r=await api('/reservas/'+id+'/rechazar',{method:'POST',body:{mensaje:msg||undefined}});if(r.wa)mostrarEnvio('Mandale el mensaje',msg,r.wa,D.reservas.find(x=>x.id===id)?.wa_id);cargar()}
async function cancelar(id){if(!confirm('¿Cancelar esta reserva y liberar el auto?'))return;await api('/reservas/'+id+'/cancelar',{method:'POST',body:{}});cargar()}
async function copiarTexto(id){const r=await api('/reservas/'+id+'/texto',{method:'POST'});await navigator.clipboard.writeText(r.texto).catch(()=>prompt('Texto:',r.texto));alert('Copiado')}
function reservas(){const act=D.reservas.filter(r=>r.estado==='confirmada').sort((a,b)=>a.inicio.localeCompare(b.inicio));
 const hoy=D.ahora.slice(0,10);
 const porAuto=D.autos.map(a=>{const rs=D.reservas.filter(r=>r.auto_id===a.id&&['confirmada','pendiente_sena','pendiente_aprobacion','pendiente_docs'].includes(r.estado)&&r.fin>=D.ahora);
  return '<div class="card"><h3>'+esc(a.nombre)+'</h3>'+(rs.map(r=>'<div class="muted" style="cursor:pointer;text-decoration:underline" onclick="verReserva(\\''+r.id+'\\')">'+(r.estado==='confirmada'?'●':'○')+' '+f(r.inicio)+' → '+f(r.fin)+' · '+esc(r.nombre)+'</div>').join('')||'<div class="muted">Libre</div>')+'</div>'}).join('');
 $('#main').innerHTML='<h2>Por auto</h2>'+porAuto+'<h2>Confirmadas</h2>'+(act.map(r=>tarjeta(r,'<button class="btn" onclick="verReserva(\\''+r.id+'\\')">Ver / editar</button><button class="btn s" onclick="copiarTexto(\\''+r.id+'\\')">Copiar texto</button><button class="btn r" onclick="cancelar(\\''+r.id+'\\')">Cancelar</button>')).join('')||'<div class="muted">Ninguna.</div>')+
 '<h2>Nueva reserva manual</h2><div class="card"><label>Auto</label><select id="na">'+D.autos.map(a=>'<option value="'+a.id+'">'+esc(a.nombre)+'</option>').join('')+'</select>'+
 '<label>Desde</label><input id="nd" type="datetime-local"><label>Hasta</label><input id="nh" type="datetime-local"><label>Nombre</label><input id="nn"><label>Teléfono</label><input id="nt" type="tel"><label>Edad</label><input id="ne" type="number"><label>Años de libreta</label><input id="nl" type="number">'+
 '<label>Dirección</label><input id="ndir"><label>Barrio</label><input id="nb"><label>Total (vacío = calcular)</label><input id="ntot" type="number">'+
 '<div class="row"><button class="btn" onclick="nueva()">Guardar</button></div></div>'}
async function nueva(){const g=i=>document.getElementById(i).value;const r=await api('/reservas',{method:'POST',body:{auto_id:g('na'),modelo:D.autos.find(a=>a.id===g('na')).modelo,desde:g('nd'),hasta:g('nh'),nombre:g('nn'),telefono:g('nt'),edad:g('ne'),antiguedad:g('nl'),direccion:g('ndir'),barrio:g('nb'),total:g('ntot')||undefined}});
 if(r.ok){alert('Guardada: '+money(r.reserva.total));cargar()}}
function tel(s){let d=String(s||'').replace(/\\D/g,'');if(/^09\\d{7}$/.test(d))d='598'+d.slice(1);else if(/^9\\d{7}$/.test(d))d='598'+d;return d}
function atender(){$('#main').innerHTML='<div class="card"><h3>Atender un cliente</h3><label>Celular del cliente</label><input id="at" type="tel" placeholder="099 123 456">'+
 '<label>Nombre (opcional)</label><input id="an"><div class="row"><button class="btn" onclick="nuevoChat()">Abrir</button></div></div>'+
 '<h2>Recientes</h2>'+selDias()+'<input id="busca" placeholder="Buscar por nombre o número" oninput="filtrarChats(this.value)" style="margin-bottom:10px">'+ocultos(D.chats.filter(c=>!reciente(c.ultimo)).length)+D.chats.filter(c=>reciente(c.ultimo)).map(c=>'<div class="card chat" data-q="'+esc(((c.nombre||'')+' '+c.wa_id).toLowerCase())+'" onclick="abrirChat(\\''+c.wa_id+'\\')"><div style="display:flex;justify-content:space-between"><h3>'+esc(c.nombre||('+'+c.wa_id))+'</h3><span class="muted">'+f(c.ultimo)+'</span></div>'+(c.atencion?'<span class="badge bad">'+esc(c.atencion)+'</span>':'')+'</div>').join('')}
function filtrarChats(q){q=q.toLowerCase().replace(/^0/,'').replace(/\\s/g,'');document.querySelectorAll('.card.chat').forEach(e=>{e.style.display=!q||e.dataset.q.replace(/\\s/g,'').includes(q)?'':'none'})}
function nuevoChat(){const w=tel($('#at').value);if(w.length<8)return alert('Revisá el número');chatAbierto=w;window._nombre=$('#an').value;abrirChat(w)}
async function subir(input){const w=chatAbierto;for(const file of input.files){$('#subs').insertAdjacentHTML('beforeend','<div class="muted">Subiendo '+esc(file.name)+'…</div>');
 const r=await fetch(B+'/api/copiloto/'+w+'/subir',{method:'POST',headers:{authorization:'Bearer '+K,'x-mime':file.type||'image/jpeg'},body:file}).then(x=>x.json());
 if(r.error){alert(r.error);$('#subs').lastElementChild.remove();continue}subidos.push(r);$('#subs').lastElementChild.innerHTML='📎 '+esc(file.name)+' lista'+(r.alertas?.length?' <span class="alerta">⚠️ '+r.alertas.map(esc).join(' · ')+'</span>':'')}input.value=''}
async function generar(){const b=$('#gen');b.disabled=true;b.textContent='Pensando…';
 try{const r=await api('/copiloto/'+chatAbierto+'/borrador',{method:'POST',body:{texto:$('#tx').value,docs:subidos,nombre:window._nombre||undefined}});
  subidos=[];window._nombre='';if(r.texto){await abrirChat(chatAbierto);mostrarEnvio(r.derivado?'Esto lo decidís vos':'Respuesta sugerida (podés editarla)',r.texto,r.wa,chatAbierto)}}
 finally{b.disabled=false;b.textContent='Generar respuesta'}}
function chats(){$('#main').innerHTML='<h2>Conversaciones</h2>'+D.chats.map(c=>{const p=c.pausado_hasta&&c.pausado_hasta>D.ahora;
 return '<div class="card" onclick="abrirChat(\\''+c.wa_id+'\\')"><div style="display:flex;justify-content:space-between"><h3>'+esc(c.nombre||('+'+c.wa_id))+'</h3><span class="muted">'+f(c.ultimo)+'</span></div>'+
 (p?'<span class="badge warn">Atendés vos</span> ':'<span class="badge ok">Asistente</span> ')+(c.atencion?'<span class="badge bad">'+esc(c.atencion)+'</span>':'')+'</div>'}).join('')}
async function abrirChat(w){chatAbierto=w;V='atender';subidos=[];const r=await api('/chats/'+w+'/mensajes');const c=r.chat||{};const p=c.pausado_hasta&&c.pausado_hasta>D.ahora;
 $('#main').innerHTML='<div class="card"><h3>'+esc(c.nombre||'+'+w)+'</h3><div class="muted"><a href="https://wa.me/'+w+'">Abrir en WhatsApp</a></div>'+
 (D.copiloto?(c.atencion?'<div class="row"><button class="btn s" onclick="chatAccion(\\'reanudar\\')">Marcar resuelto</button></div>':''):'<div class="row">'+(p?'<button class="btn" onclick="chatAccion(\\'reanudar\\')">Que siga el asistente</button>':'<button class="btn s" onclick="chatAccion(\\'pausar\\')">Lo atiendo yo</button>')+'</div>')+'</div>'+
 r.mensajes.map(m=>'<div class="msg '+m.quien+'"><small>'+({cliente:'Cliente',bot:'Asistente',duena:'Enviado',sistema:'Aviso'}[m.quien])+' · '+f(m.ts)+'</small>'+esc(m.texto)+'</div>').join('')+
 (D.copiloto?'<div class="card" style="margin-top:10px"><label>Lo que te escribió el cliente (copialo de WhatsApp y pegalo). Podés agregar una indicación entre corchetes, ej. [ofrecele el Alto]</label><textarea id="tx" rows="4"></textarea>'+
 '<label>Fotos o PDF que mandó (libreta, constancia, comprobante)</label><input type="file" accept="image/*,application/pdf" multiple onchange="subir(this)"><div id="subs"></div>'+
 '<div class="row"><button class="btn" id="gen" onclick="generar()">Generar respuesta</button></div></div>':
 '<div class="card" style="margin-top:10px"><textarea id="tx" rows="3" placeholder="Escribir como el negocio…"></textarea><div class="row"><button class="btn" onclick="enviar()">Enviar</button></div></div>');scrollTo(0,document.body.scrollHeight)}
async function chatAccion(a){await api('/chats/'+chatAbierto+'/'+a,{method:'POST',body:{}});await cargar();abrirChat(chatAbierto)}
async function enviar(){const t=$('#tx').value.trim();if(!t)return;await api('/chats/'+chatAbierto+'/enviar',{method:'POST',body:{texto:t}});abrirChat(chatAbierto)}
function cotizar(){$('#main').innerHTML='<div class="card"><label>Edad</label><input id="ce" type="number"><label>Años de libreta</label><input id="ca" type="number"><label>Barrio de entrega</label><input id="cb">'+
 '<label>Desde</label><div class="row" style="margin:0"><input id="cd" type="date" style="flex:2"><input id="cdh" type="time" value="11:30" style="flex:1"></div>'+
 '<label>Hasta</label><div class="row" style="margin:0"><input id="ch" type="date" style="flex:2"><input id="chh" type="time" value="'+esc(D.ajustes.horaDevolucion||'08:00')+'" style="flex:1"></div>'+
 '<div class="row"><button class="btn" onclick="cot()">Cotizar</button></div></div><div id="cr"></div><h2>Últimas cotizaciones</h2><div id="hist" class="muted">Cargando…</div>';historial()}
async function historial(){const r=await api('/cotizaciones');const l=r.cotizaciones||[];
 $('#hist').innerHTML=l.length?l.map((c,i)=>'<div class="card" style="cursor:pointer" onclick="repetir('+i+')"><div style="display:flex;justify-content:space-between"><b>'+f(c.desde)+' → '+f(c.hasta)+'</b><b>'+money(c.total)+'</b></div><div class="muted">'+c.dias+' días · '+esc(c.barrio||'sin barrio')+' · '+(c.edad??'?')+' años · libreta '+(c.antiguedad??'?')+' · '+esc(c.quien)+' · '+f(c.ts)+'</div></div>').join(''):'Todavía no hay.';window._hist=l}
function repetir(i){const c=window._hist[i];$('#ce').value=c.edad??'';$('#ca').value=c.antiguedad??'';$('#cb').value=c.barrio||'';$('#cd').value=c.desde.slice(0,10);$('#cdh').value=c.desde.slice(11,16);$('#ch').value=c.hasta.slice(0,10);$('#chh').value=c.hasta.slice(11,16);scrollTo(0,0)}
async function cot(){if(!$('#cd').value||!$('#ch').value)return alert('Elegí las dos fechas');
 const r=await api('/cotizar',{method:'POST',body:{edad:$('#ce').value,antiguedad:$('#ca').value,barrio:$('#cb').value,desde:$('#cd').value+'T'+($('#cdh').value||'11:30'),hasta:$('#ch').value+'T'+($('#chh').value||'08:00')}});if(r.error)return;
 $('#cr').innerHTML='<div class="card"><h3>'+money(r.total)+' · '+r.dias+' días</h3>'+(r.aviso?'<div class="alerta">'+esc(r.aviso)+'</div>':'')+(r.diasReales<r.dias?'<div class="muted">Se cobra el mínimo de '+r.minimo+' días.</div>':'')+'<div class="pre">'+esc(r.texto)+'</div><div class="row"><button class="btn s" onclick="navigator.clipboard.writeText('+esc(JSON.stringify(r.texto))+')">Copiar</button></div>'+
 r.disponibilidad.map(d=>'<div class="muted">'+esc(d.nombre)+': '+(d.libres.length?'<span class="badge ok">'+d.libres.length+' libre(s)</span>':'<span class="badge bad">ocupado</span>')+'</div>').join('')+'</div>';historial()}
function verReserva(id){const r=D.reservas.find(x=>x.id===id);if(!r)return alert('No la encuentro; recargá la página.');V='reservas';
 const v=(k)=>esc(r[k]??'');
 $('#main').innerHTML=tarjeta(r,'')+'<div class="card"><h3>Pago</h3><label>Cobrado hasta ahora</label><input id="pm" type="number" value="'+(r.pagado||'')+'" placeholder="0"><label>Cómo y cuándo</label><input id="pn" value="'+v('pago_nota')+'" placeholder="Ej: Stripe 15/12 13:45">'+
 '<div class="row"><button class="btn" onclick="pagoTodo(window._rid)">Pagó todo</button><button class="btn s" onclick="guardarPago(window._rid)">Guardar pago</button></div></div>'+'<div class="card"><h3>Editar</h3><label>Auto</label><select id="ea">'+D.autos.map(a=>'<option value="'+a.id+'"'+(a.id===r.auto_id?' selected':'')+'>'+esc(a.nombre)+'</option>').join('')+'</select>'+
 '<label>Desde</label><input id="ed" type="datetime-local" value="'+v('inicio')+'"><label>Hasta</label><input id="eh" type="datetime-local" value="'+v('fin')+'">'+
 '<label>Nombre</label><input id="en" value="'+v('nombre')+'"><label>Teléfono</label><input id="et" type="tel" value="'+esc(r.telefono||r.wa_id||'')+'">'+
 '<label>Dirección</label><input id="edir" value="'+v('direccion')+'"><label>Barrio</label><input id="eb" value="'+v('barrio')+'">'+
 '<label>Total (vacío = recalcular)</label><input id="etot" type="number" value="'+v('total')+'"><label>Notas</label><textarea id="eno" rows="3">'+v('notas')+'</textarea>'+
 '<div class="row"><button class="btn" onclick="guardarReserva(window._rid)">Guardar cambios</button><button class="btn s" onclick="copiarTexto(window._rid)">Copiar texto</button><button class="btn s" onclick="ver(V)">Volver</button></div></div>';window._rid=id;scrollTo(0,0)}
function pagoTodo(id){const r=D.reservas.find(x=>x.id===id);$('#pm').value=r.total;guardarPago(id)}
async function guardarPago(id){const r=await api('/reservas/'+id+'/pago',{method:'POST',body:{monto:$('#pm').value||0,nota:$('#pn').value}});if(r.ok){await cargar();verReserva(id)}else alert(r.error||'No se pudo guardar')}
async function guardarReserva(id){const g=i=>$('#'+i).value;const r=await api('/reservas/'+id,{method:'PUT',body:{auto_id:g('ea'),inicio:g('ed'),fin:g('eh'),nombre:g('en'),telefono:g('et'),direccion:g('edir'),barrio:g('eb'),total:g('etot'),notas:g('eno')}});
 if(r.ok){alert('Guardado: '+money(r.reserva.total));await cargar();verReserva(id)}}
function ajustes(){const a=D.ajustes;$('#main').innerHTML=(D.copiloto?'':'<div class="card"><h3>Asistente</h3><div class="row"><button class="btn '+(a.botActivo?'r':'')+'" onclick="guardar({botActivo:'+(!a.botActivo)+'})">'+(a.botActivo?'Apagar asistente':'Encender asistente')+'</button></div></div>')+
 '<div class="card"><h3>Seña</h3><label>Monto de la seña</label><input id="b1" type="number" value="'+a.sena+'"><label>Horas para pagar la seña (desde que enviás la reserva)</label><input id="b4" type="number" value="'+a.horasParaSena+'">'+
 '<label>Extra por día si es joven o con poca antigüedad</label><input id="b2" type="number" value="'+a.extraJovenPorDia+'"><label>Edad desde la que no se cobra el extra</label><input id="b3" type="number" value="'+a.edadSinExtra+'"><label>Años de libreta desde los que no se cobra el extra</label><input id="b8" type="number" value="'+a.antiguedadSinExtra+'">'+
 '<label>Barrios cerca de Pocitos (envío gratis desde 7 días), separados por coma</label><textarea id="b5" rows="4">'+esc(a.barriosCerca.join(', '))+'</textarea>'+
 '<label>Mínimo de días si incluye 24/12 o 31/12</label><input id="b6" type="number" value="'+a.minDiasFiestas+'"><label>Hora habitual de devolución</label><input id="b9" type="time" value="'+esc(a.horaDevolucion)+'"><label>Devolución lo más tarde</label><input id="b10" type="time" value="'+esc(a.horaDevolucionMax)+'"><label>Quién aprueba</label><input id="b7" value="'+esc(a.nombreHumano)+'"><label>Teléfono (sale en el calendario del cliente)</label><input id="b11" value="'+esc(a.telefono||'')+'">'+
 '<div class="row"><button class="btn" onclick="guardarSena()">Guardar</button></div></div>'+
 '<div class="card"><h3>Calendario del iPhone</h3><div class="muted">Ajustes → Calendario → Cuentas → Agregar cuenta → Otra → Agregar calendario suscrito, y pegá este link:</div><div class="pre" style="word-break:break-all">'+esc(D.calUrl)+'</div><div class="row"><button class="btn s" onclick="navigator.clipboard.writeText(D.calUrl);alert(\\'Copiado\\')">Copiar link</button></div></div>'+
 '<div class="card"><h3>Precios y reglas</h3><label>Precio por día</label><input id="a1" type="number" value="'+a.precioDia+'"><label>Lavado + entrega + retiro</label><input id="a2" type="number" value="'+a.envio+'">'+
 '<label>Mínimo de días</label><input id="a3" type="number" value="'+a.minDias+'"><label>Envío gratis desde (días)</label><input id="a4" type="number" value="'+a.diasEnvioGratis+'">'+
 '<label>Edad mínima (vacío = sin mínimo)</label><input id="a5" type="number" value="'+(a.edadMinima??'')+'"><label>Antigüedad mínima de libreta en años (vacío = sin mínimo)</label><input id="a6" type="number" value="'+(a.antiguedadMinimaAnios??'')+'">'+
 '<label>Lo que el asistente tiene que saber (seña, combustible, horarios…)</label><textarea id="a7" rows="4">'+esc(a.infoExtra)+'</textarea>'+
 '<label>Texto de la reserva</label><textarea id="a8" rows="10">'+esc(a.plantillaReserva)+'</textarea><div class="muted">Campos: {fechas} {nombre} {modelo} {total} {direccion} {barrio} {documento} {categoria} {vencimiento} {departamento} {libreta} {nacimiento} {desde} {hasta} {dias} {sena} {resto} {horasSena}. Una línea cuyos campos estén vacíos no se manda.</div>'+
 '<div class="row"><button class="btn" onclick="guardarForm()">Guardar</button></div></div>'+
 '<div class="card"><h3>Avanzado</h3><div class="muted">Fechas especiales, barrios con recargo, modelos (JSON)</div><textarea id="aj" rows="12" style="font-family:monospace;font-size:12px">'+esc(JSON.stringify({especiales:a.especiales,recargoLejos:a.recargoLejos,barriosNoLlegamos:a.barriosNoLlegamos,modelos:a.modelos,pausaHorasSiIntervengo:a.pausaHorasSiIntervengo,toleranciaHoras:a.toleranciaHoras},null,1))+'</textarea>'+
 '<div class="row"><button class="btn s" onclick="guardarJson()">Guardar avanzado</button></div></div>'}
async function guardar(o){await api('/ajustes',{method:'PUT',body:o});await cargar();ver('ajustes')}
function guardarForm(){const n=i=>{const v=document.getElementById(i).value;return v===''?null:Number(v)};
 guardar({precioDia:n('a1'),envio:n('a2'),minDias:n('a3'),diasEnvioGratis:n('a4'),edadMinima:n('a5'),antiguedadMinimaAnios:n('a6'),infoExtra:$('#a7').value,plantillaReserva:$('#a8').value})}
function guardarSena(){const n=i=>Number(document.getElementById(i).value);
 guardar({horaDevolucion:$('#b9').value||'08:00',horaDevolucionMax:$('#b10').value||'09:00',sena:n('b1'),extraJovenPorDia:n('b2'),edadSinExtra:n('b3'),antiguedadSinExtra:n('b8'),horasParaSena:n('b4'),barriosCerca:$('#b5').value.split(',').map(x=>x.trim()).filter(Boolean),minDiasFiestas:n('b6'),nombreHumano:$('#b7').value.trim()||'Andrés',telefono:$('#b11').value.trim()})}
function guardarJson(){try{guardar(JSON.parse($('#aj').value))}catch(e){alert('JSON inválido: '+e.message)}}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>ver(b.dataset.v));
cargar();setInterval(()=>{if(V==='aprobar'||V==='reservas')cargar()},60000);
</script></body></html>`;
