// RENT098: panel de Don Andrés Rent a Car (se abre en el iPhone y se puede agregar a la pantalla de inicio).
export const PANEL_HTML = /* html */ `<!DOCTYPE html>
<html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no"><meta name="apple-mobile-web-app-title" content="RENT098">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#ffffff"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<title>RENT098</title><link rel="icon" href="logo.png"><link rel="apple-touch-icon" href="logo.png"><link rel="manifest" href="manifest.webmanifest">
<style>
:root{--bg:#f4f4f2;--line:#e2e2de;--muted:#6b6b6b;--ok:#1f8a4c;--okbg:#e6f4ec;--warn:#b26a00;--warnbg:#fff3df;--bad:#c0392b;--badbg:#fdecea}
*{box-sizing:border-box}html,body{overflow-x:clip}body{margin:0;background:var(--bg);font:16px/1.4 -apple-system,system-ui,sans-serif;color:#111;padding-bottom:calc(70px + env(safe-area-inset-bottom))}
header{position:sticky;top:0;background:#fff;border-bottom:1px solid var(--line);padding:calc(10px + env(safe-area-inset-top)) 14px 10px;display:flex;justify-content:space-between;align-items:center;z-index:5}
.chead{position:sticky;top:var(--hh,46px);z-index:4;box-shadow:0 4px 10px rgba(0,0,0,.06)}header b{font-size:18px}main{max-width:680px;margin:0 auto;padding:12px}
nav{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid var(--line);display:flex;padding-bottom:env(safe-area-inset-bottom);z-index:5}
nav button{flex:1;border:0;background:none;padding:10px 0;font:inherit;font-size:12px;color:var(--muted)}nav button.on{color:#111;font-weight:700}
nav .n{display:block;font-size:20px}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:10px}
.card h3{margin:0 0 6px;font-size:16px}.qrw{text-align:center;margin:10px 0}.qrw img{max-width:240px;width:70%;border-radius:12px;cursor:zoom-in}.qrfull{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:50;display:flex;align-items:center;justify-content:center}.qrfull img{max-width:96vw;max-height:96vh;border-radius:14px}.btn.mini{padding:4px 10px;font-size:13px;margin:0;flex:none}.dsgw{margin:8px 0 4px;border-top:1px solid var(--line);padding-top:6px}.dsg{display:flex;justify-content:space-between;gap:10px;font-size:14px;padding:2px 0}.dsg span{color:var(--muted)}.muted{color:var(--muted);font-size:14px}
.badge{display:inline-block;font-size:12px;font-weight:600;padding:2px 8px;border-radius:99px;background:#eee}
.ok{background:var(--okbg);color:var(--ok)}.warn{background:var(--warnbg);color:var(--warn)}.bad{background:var(--badbg);color:var(--bad)}
.btn{border:1px solid #111;background:#111;color:#fff;font:inherit;font-weight:600;padding:10px 14px;border-radius:11px}
.btn.s{background:#fff;color:#111}.btn.r{background:#fff;color:var(--bad);border-color:var(--bad)}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.row>*{flex:1;min-width:0}.row>.btn{flex:1 1 130px}.row>.i,.row>.badge{flex:0 0 auto;align-self:center;margin:0}.row>.hint{flex:1 0 100%;order:99;margin:2px 0 0}
input,select,textarea{width:100%;min-width:0;font:inherit;font-size:16px;padding:10px;border:1px solid var(--line);border-radius:10px;background:#fafaf8;color:#111}
input[type=date],input[type=time],input[type=datetime-local]{-webkit-appearance:none;appearance:none;display:block;min-height:44px;text-align:left}
input::-webkit-date-and-time-value{text-align:left}
label{display:block;font-size:13px;color:var(--muted);margin:8px 0 3px}
.docs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.docs a{display:block;position:relative}
.docs img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px;border:1px solid var(--line)}
.docs span{position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:2px 4px;border-radius:0 0 8px 8px}
.msg{overflow-wrap:anywhere;padding:8px 10px;border-radius:12px;margin:4px 0;max-width:85%;white-space:pre-wrap;font-size:15px}
.msg.cliente{background:#fff;border:1px solid var(--line)}.msg.bot{background:#dcf8c6;margin-left:auto}.msg.duena{background:#c6e3f8;margin-left:auto}
.msg.sistema{background:#fff3df;font-size:13px;margin:4px auto}.msg small{display:block;color:var(--muted);font-size:11px}
.pre{white-space:pre-wrap;background:#f0fdf4;border:1px solid #cdeed8;border-radius:10px;padding:10px;font-size:15px}
.hidden{display:none}#modal{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9;display:flex;align-items:flex-end;justify-content:center}#modal>.card{width:100%;max-width:680px;max-height:90vh;overflow:auto;margin:0;border-radius:16px 16px 0 0;padding-bottom:calc(14px + env(safe-area-inset-bottom))}a.btn{display:inline-block;text-align:center;text-decoration:none}.alerta{background:var(--badbg);color:var(--bad);border-radius:10px;padding:8px 10px;margin-top:8px;font-size:14px}h2{font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);margin:18px 4px 8px}
.i{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;background:#e8e8e4;color:#555;font:600 11px/1 Georgia,serif;font-style:italic;cursor:pointer;margin-left:4px;vertical-align:1px}
.hint{background:#f3f6ff;border:1px solid #dfe6fb;color:#334;border-radius:9px;padding:7px 9px;font-size:13px;margin:2px 0 6px}
h2.sec{display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;-webkit-user-select:none;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:#777;margin:16px 4px 8px}
h2.sec .tg{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:7px;background:#fff;border:1px solid var(--line);font-size:16px;font-weight:500;color:#555}
.tag{display:inline-block;font-size:11px;font-weight:700;padding:1px 7px;border-radius:99px;margin-right:4px;vertical-align:1px}.tag.e{background:#e6f4ec;color:#1f8a4c}.tag.d{background:#e8f0fd;color:#2457b5}
.cal{display:grid;overflow-x:auto;font-size:11px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:6px 6px 8px;row-gap:3px}
.cal>div{min-height:22px;display:flex;align-items:center;justify-content:center;white-space:nowrap}
.cal .cl{justify-content:flex-start;font-weight:600;color:#555;position:sticky;left:0;background:#fff;z-index:3;padding-right:4px;overflow:hidden;text-overflow:ellipsis}
.cal .ch{flex-direction:column;line-height:1.15;color:#888;border-radius:6px}.cal .ch b{font-size:13px;color:#222}
.cal .hoy{background:#e8f1ff}.cal .ch.hoy b{color:#1a63d6}.cal .fin{background:#f4f4f1}.cal .hoy.fin{background:#e8f1ff}
.cal .n0{color:#c0392b;font-weight:700}.cal .nn{font-weight:600}.cal .nz{color:#ccc}
.cal .bg{border-left:1px solid #eee}
.cal i{display:flex;align-items:center;font-style:normal;z-index:2;height:20px;border-radius:5px;color:#fff;font-size:11px;padding:0 4px;overflow:hidden;text-overflow:ellipsis;justify-content:flex-start;cursor:pointer;margin:0 1px}
.cal i.c{background:#2fa463}.cal i.p{background:#f0a531}.cal i.f{background:#4a8fd6}.cal i.t{background:#b9bdc2;color:#333}.tira i.f{background:#4a8fd6}.tira i.t{background:#b9bdc2}
.cal .cm{justify-content:flex-start;font-weight:700;font-size:12px;color:#1a63d6;text-transform:uppercase;letter-spacing:.04em;border-left:2px solid #1a63d6;padding-left:5px;overflow:hidden}
.pgc{border-bottom:1px solid #f0f0ec}.pgc:last-child{border-bottom:0}.pgc summary{display:flex;gap:10px;align-items:center;padding:10px 0;cursor:pointer;list-style:none}.pgc summary::-webkit-details-marker{display:none}.pgc summary::after{content:'▾';color:#999;font-size:14px}.pgc[open] summary::after{content:'▴'}.pgc[open]{padding-bottom:6px}
.calnav{display:flex;gap:6px;align-items:center;margin:0 0 8px}
#calfull{position:fixed;inset:0;z-index:50;background:var(--bg,#f4f4f2);padding:14px 18px;overflow:auto}#calfull .cal{font-size:13px;row-gap:5px}#calfull .cal i{height:26px;font-size:13px}#calfull .cal .cl{font-size:13px}.calnav .btn{padding:6px 12px}
.libres{display:flex;flex-wrap:wrap;gap:6px}.libres span{background:#f7f7f4;border:1px solid var(--line);border-radius:99px;padding:5px 10px;font-size:13px}
.barra{display:flex;gap:8px;align-items:center;margin:2px 0 4px}.barra>*{white-space:nowrap}.barra select{font-size:15px;min-height:40px}.barra select{width:auto;padding:7px 9px}.barra .btn{margin-left:auto;padding:8px 12px;font-size:15px}
.fila{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #f0f0ec;cursor:pointer}.fila:last-child{border-bottom:0}
.fila .hora{font-weight:700;min-width:46px;font-variant-numeric:tabular-nums;align-self:flex-start;padding-top:1px}.dia{font-size:12px;font-weight:700;color:#888;text-transform:uppercase;margin:10px 0 0;letter-spacing:.04em}
.tira{position:relative;height:16px;border-radius:6px;margin:8px 0 2px;background:#f4f4f1 repeating-linear-gradient(90deg,transparent 0,transparent calc(23.33% - 1px),#ddd calc(23.33% - 1px),#ddd 23.33%)}
.tira i{position:absolute;top:2px;bottom:2px;border-radius:4px;cursor:pointer}.tira i.c{background:#2fa463}.tira i.p{background:#f0a531}
.kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}.kpi div{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px}.kpi small{display:block;color:var(--muted);font-size:12px}.kpi b{font-size:17px}
.barc{height:8px;border-radius:4px;background:#f0f0ec;margin:3px 0 9px;overflow:hidden}.barc i{display:block;height:100%;background:#111;border-radius:4px}
.per{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px}.per button{padding:9px 6px;font-size:14px;white-space:nowrap}.per button.on{background:#111;color:#fff}
.tiraeje{display:flex;justify-content:space-between;font-size:11px;color:#999}.ley{font-size:12px;color:#888}.ley b{display:inline-block;width:10px;height:10px;border-radius:3px;vertical-align:-1px;margin:0 3px 0 8px}
nav button{position:relative}nav .cnt{position:absolute;top:4px;left:calc(50% + 8px)}
.cnt{display:inline-block;min-width:18px;padding:0 5px;border-radius:99px;background:var(--bad);color:#fff;font-size:11px;font-weight:700;font-style:normal;line-height:18px;text-align:center}.cnt.hidden{display:none}
.subnav{display:flex;gap:4px;margin:0 0 12px;background:#e9e9e5;padding:4px;border-radius:12px}.subnav button{flex:1;border:0;background:none;font:inherit;font-size:15px;font-weight:600;color:#555;padding:9px 6px;border-radius:9px}.subnav button.on{background:#fff;color:#111;box-shadow:0 1px 3px rgba(0,0,0,.12)}
#toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(78px + env(safe-area-inset-bottom));background:#111;color:#fff;border-radius:12px;padding:11px 16px;display:flex;gap:16px;align-items:center;z-index:60;font-size:15px;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:92vw}#toast button{background:none;border:0;color:#8fd0ff;font:inherit;font-weight:700;padding:0;white-space:nowrap}
.tarea{display:flex;gap:10px;align-items:center;padding:11px 0;border-bottom:1px solid #f0f0ec}.tarea:last-child{border-bottom:0}.tarea .ic{font-size:22px;width:30px;text-align:center;flex:none}.tarea .tx{flex:1;min-width:0}.tarea .btn{padding:8px 12px;font-size:14px;white-space:nowrap;flex:none}
.acc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:6px}.acc button{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 4px;font:inherit;font-size:13px;font-weight:600;color:#111}.acc .n{display:block;font-size:22px;margin-bottom:2px}
.apr{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee}.apr span{flex:1}.paso{border:2px solid #111}.paso h3{font-size:17px}.btn.big{width:100%;padding:14px;font-size:17px;margin-top:10px}
.pasos{margin-top:8px}.pasos>div{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #f0f0ec}
.vacio{text-align:center;color:var(--muted);padding:18px 12px;font-size:15px}.vacio b{display:block;color:#111;font-size:16px;margin-bottom:4px}
.hbtn{border:1px solid var(--line);background:#fafaf8;border-radius:10px;padding:7px 11px;font:inherit;font-size:14px;color:#333;margin-left:8px;white-space:nowrap}#estado:empty{display:none}#estado{margin-left:6px}
body.nolog nav,body.nolog .hbtn{display:none}.salir{display:none}
@media (min-width:1000px){
 body{padding:0 0 0 190px}
 header{padding-left:20px;padding-right:20px}
 nav{top:0;bottom:0;right:auto;width:190px;flex-direction:column;border-top:0;border-right:1px solid var(--line);padding:12px 10px;gap:2px;z-index:6}
 nav::before{content:"";display:block;height:var(--hh,46px)}
 nav button{flex:none;display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:10px;font-size:15px;text-align:left}
 nav button .n{font-size:18px;display:inline}nav button.on{background:#f0f0ec}nav button:hover{background:#f6f6f3}
 nav .salir{display:flex;margin-top:auto;color:var(--bad)}
 main{max-width:1000px;padding:18px 24px}
 #modal{align-items:center}#modal>.card{max-width:720px;border-radius:16px;max-height:88vh}
 .docs{grid-template-columns:repeat(5,1fr)}
 nav .cnt{position:static;margin-left:auto}
 #toast{bottom:24px;margin-left:95px}
}
</style></head><body>
<header><b style="display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:16px;min-width:0;overflow:hidden;flex:1"><img src="logo.png" alt="" width="22" height="22"><span>RENT098</span> <span id="neg" style="font-weight:400;color:#666;font-size:13px;overflow:hidden;text-overflow:ellipsis">Don Andrés Rent a Car</span></b><button class="hbtn" onclick="buscar()">🔎 Buscar</button><span id="estado" class="badge"></span></header>
<main id="main"><div class="card">Cargando…</div></main>
<nav>
 <button data-v="hoy" class="on"><span class="n">🏠</span>Hoy</button>
 <button data-v="cli"><span class="n">💬</span>Clientes<i class="cnt hidden" id="nb_cli"></i></button>
 <button data-v="res"><span class="n">📅</span>Reservas</button>
 <button data-v="mas"><span class="n">☰</span>Más</button>
 <button class="salir" onclick="salir()"><span class="n">🚪</span>Salir</button>
</nav>
<script>
const B="";const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>(n<0?'-':'')+'$'+Math.abs(Math.round(n||0)).toLocaleString('es-UY').replace(/,/g,'.');
const pj=(s,o)=>{if(!s)return o;try{return JSON.parse(s)??o}catch(e){return o}};
const DIAS=['dom','lun','mar','mié','jue','vie','sáb'];const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const fMes=d=>{const x=new Date(d+'T00:00:00Z');return DIAS[x.getUTCDay()]+' '+x.getUTCDate()+' '+MESES[x.getUTCMonth()].slice(0,3).toLowerCase()};
const f=s=>{if(!s)return'';const d=new Date(s.slice(0,16)+':00Z');return DIAS[d.getUTCDay()]+' '+d.getUTCDate()+'/'+(d.getUTCMonth()+1)+' '+s.slice(11,16)};
// Vuelta de Wialon después de conectar: trae el token en la dirección; se guarda y se borra de la barra.
window._wtok=new URLSearchParams(location.search).get('access_token');if(window._wtok)history.replaceState(null,'',B+'/panel');
let K=new URLSearchParams(location.search).get('k')||localStorage.getItem('k');
if(K){localStorage.setItem('k',K);history.replaceState(null,'',B+'/panel')}
let D=null,V='hoy',chatAbierto=null,subidos=[],capturas=[];
// Filtro de días (lo elige Andrés; queda guardado en este navegador). 0 = todos.
let DV=+(localStorage.getItem('dv')??7);
function reciente(t){if(!DV||!t)return true;return (new Date(D.ahora+'Z')-new Date(String(t).slice(0,16)+'Z'))/864e5<=DV}
function selDias(){return '<select onchange="cambiarDias(this.value)" style="width:auto;margin:0 0 10px">'+[[3,'Últimos 3 días'],[7,'Últimos 7 días'],[15,'Últimos 15 días'],[30,'Últimos 30 días'],[0,'Todos']].map(([v,t])=>'<option value="'+v+'"'+(v===DV?' selected':'')+'>'+t+'</option>').join('')+'</select>'}
function cambiarDias(v){DV=+v;localStorage.setItem('dv',DV);ver(V)}
function tg(e){(e.closest('label')||e).nextElementSibling.classList.toggle('hidden')}
function I(h){return '<span class="i" onclick="tg(this)" style="margin-left:6px">i</span><div class="hint hidden">'+h+'</div>'}
function L(t,h){return '<label>'+t+(h?'<span class="i" onclick="tg(this)">i</span>':'')+'</label>'+(h?'<div class="hint hidden">'+h+'</div>':'')}
function sec(id,t,body,abierto){const g=localStorage.getItem('sec_'+id);const on=g===null?abierto!==false:g==='1';
 return '<h2 class="sec" data-s="'+id+'" onclick="plegar(this)"><span>'+t+'</span><span class="tg">'+(on?'−':'+')+'</span></h2><div id="s_'+id+'"'+(on?'':' class="hidden"')+'>'+body+'</div>'}
function plegar(h){const id=h.dataset.s,d=document.getElementById('s_'+id),cerrado=d.classList.toggle('hidden');localStorage.setItem('sec_'+id,cerrado?'0':'1');h.querySelector('.tg').textContent=cerrado?'+':'−'}
const ms=s=>new Date(String(s).slice(0,16)+':00Z').getTime();
function nomDia(d){const h=D.ahora.slice(0,10);if(d===h)return 'Hoy';if(ms(d+'T00:00')-ms(h+'T00:00')===864e5)return 'Mañana';const x=new Date(d+'T00:00:00Z');return DIAS[x.getUTCDay()]+' '+x.getUTCDate()+'/'+(x.getUTCMonth()+1)}
function ocultos(n){return n?'<div class="muted">'+n+' más antiguos ocultos por el filtro de días.</div>':''}
async function api(p,o={}){const r=await fetch(B+'/api'+p,{...o,headers:{authorization:'Bearer '+K,'content-type':'application/json'},body:o.body?JSON.stringify(o.body):undefined});
 const j=await r.json().catch(()=>({}));if(r.status===401||r.status===429){if(r.status===401){localStorage.removeItem('k');K=null}pedirClave(r.status===429?j.error:(o.body||p!=='/resumen'?'':'La clave no es correcta.'));throw new Error('clave')}if(!r.ok&&j.error)alert(j.error);return j}
function pedirClave(msg){document.body.classList.add('nolog');$('#estado').textContent='';$('#estado').className='badge';$('#main').innerHTML='<form class="card" onsubmit="entrar(event)"><h3>Ingresá la clave del panel</h3>'+(msg?'<div class="alerta">'+esc(msg)+'</div>':'')+'<input type="text" name="username" value="Don Andrés" autocomplete="username" hidden><input id="k" name="password" type="password" autocomplete="current-password" autofocus required><div class="row"><button class="btn" type="submit">Entrar</button></div></form>'}
function entrar(e){e.preventDefault();K=document.getElementById('k').value.trim();if(!K)return;localStorage.setItem('k',K);cargar()}
function salir(){if(!confirm('¿Salir del panel en este dispositivo? Para volver a entrar vas a necesitar la clave.'))return;localStorage.removeItem('k');K=null;D=null;pedirClave()}
async function cargar(){if(!K)return pedirClave();D=await api('/resumen');document.body.classList.remove('nolog');if(window._wtok){const t=window._wtok;window._wtok=null;const j=await api('/wialon/token',{method:'POST',body:{token:t}});if(j.ok){D.wialon=j.usuario||true;toast('✓ GPS conectado ('+j.usuario+')')}}if(D.ajustes.negocio)$('#neg').textContent=D.ajustes.negocio;$('#estado').textContent=D.copiloto?'':(D.ajustes.botActivo?'Asistente activo':'Asistente apagado');$('#estado').className='badge '+(D.copiloto||D.ajustes.botActivo?'ok':'bad');ver(V)}
const HI={auto:'El auto exacto. Los números del final son los de la matrícula. Si está ocupado en esas fechas no te deja guardar.',
 desde:'Día y hora en que le llevamos el auto al cliente. Solo de lunes a viernes.',
 hasta:'Día y hora en que retiramos el auto. Lo normal es a las 8:00 (como mucho a las 9:00). Solo de lunes a viernes.',
 nombre:'Nombre y apellido de quien maneja. Si alquila para otra persona, los datos del conductor.',
 tel:'Uno por renglón, con quién es: ej. 091 623 937 José y abajo 099 123 456 Marta (esposa). Cada uno abre su WhatsApp desde la reserva.',
 edad:'Edad del conductor. Si es menor de la edad de Ajustes, paga un extra por día.',
 lib:'Años que tiene la libreta. Si tiene menos que lo de Ajustes, paga un extra por día.',
 dir:'Dónde le llevamos el auto: calle, número y esquina. Si es turista, donde se queda.',
 barrio:'Con el barrio se calcula el envío: recargo si es lejos, y gratis desde 7 días en barrios cerca de Pocitos.',
 total:'Dejalo vacío y se calcula solo con los precios de Ajustes. Poné un número solo si acordaste otro precio.',
 notas:'Lo que quieras recordar (acuerdos, horario especial, sillita…). El cliente no lo ve.',
 cobrado:'Todo lo que ya pagó, sumado (seña + resto). Si la reserva estaba pendiente y ponés un monto, queda confirmada. Al cliente no se le manda nada.',
 como:'Cómo y cuándo pagó, ej. Stripe 15/12 13:45, efectivo, transferencia BROU.'};
function barrioDe(c){let b='';try{b=JSON.parse(c.perfil||'{}').barrio_vive||''}catch(e){}
 if(!b){const r=(D.reservas||[]).filter(x=>x.wa_id===c.wa_id&&x.barrio).sort((a,z)=>z.inicio.localeCompare(a.inicio))[0];b=r?r.barrio:''}return String(b).trim()}
function nomC(c,w){const n=String(c.nombre||'').trim()||'+'+(c.wa_id||w),b=barrioDe(c);return b&&!n.toLowerCase().includes(b.toLowerCase())?n+' | '+b:n}
const auto=id=>D.autos.find(a=>a.id===id)?.nombre||id;
const EST={pendiente_docs:['warn','Faltan documentos'],pendiente_aprobacion:['warn','Para aprobar'],pendiente_sena:['warn','Esperando seña'],vencida:['bad','Seña vencida'],confirmada:['ok','Confirmada'],cancelada:['','Cancelada'],rechazada:['bad','Rechazada']};
const TIPO={libreta_frente:'Libreta frente',libreta_dorso:'Libreta dorso',constancia_domicilio:'Domicilio',comprobante_sena:'Seña',adicional_frente:'Adicional frente',adicional_dorso:'Adicional dorso'};
const CAMPO={primer_nombre:'Nombre',primer_apellido:'Apellido',cedula:'Cédula',fecha_nacimiento:'Nac.',departamento:'Depto.',categoria:'Cat.',vencimiento:'Vence'};
function libMan(r){try{return JSON.parse(r&&r.libreta||'{}')||{}}catch(e){return {}}}
function libTodo(r){const d={};((r&&r.docs)||[]).forEach(x=>{if(x.tipo&&x.tipo.startsWith('libreta')&&x.datos){try{Object.entries(JSON.parse(x.datos)).forEach(([k,v])=>{if(v)d[k]=v})}catch(e){}}});Object.entries(libMan(r)).forEach(([k,v])=>{if(v)d[k]=v});return d}
function libCampos(p,r){const l=libTodo(r),v=k=>esc(l[k]||'');
 return '<div class="row" style="margin:0;gap:8px"><div style="flex:1">'+L('Cédula','Cédula o documento del conductor.')+'<input id="'+p+'ced" value="'+v('cedula')+'"></div><div style="flex:1">'+L('Nacimiento')+'<input id="'+p+'nac" type="date" value="'+v('fecha_nacimiento')+'"></div></div>'+
 '<div class="row" style="margin:0;gap:8px"><div style="flex:2">'+L('Libreta: depto. o país','Ej. Montevideo, Canelones, o el país si es extranjera.')+'<input id="'+p+'dep" value="'+v('departamento')+'"></div><div style="flex:1">'+L('Categoría')+'<input id="'+p+'cat" value="'+v('categoria')+'"></div></div>'+
 '<div class="row" style="margin:0;gap:8px"><div style="flex:1">'+L('Vence libreta')+'<input id="'+p+'ven" type="date" value="'+v('vencimiento')+'"></div><div style="flex:1">'+L('Seña pagada','Lo que ya pagó de seña; se descuenta de lo que falta cobrar. Vacío = la seña de Ajustes, sin pagar.')+'<input id="'+p+'sen" type="number" value="'+(r&&r.sena!=null?r.sena:'')+'"></div></div>'}
function adicCampos(p,r){window._adic=(libMan(r).adicionales||[]).map(a=>({...a}));return '<div id="'+p+'adic">'+adicHTML(p)+'</div>'}
function adicHTML(p){const A=window._adic||[],v=(i,k)=>esc(A[i][k]||''),inp=(i,k,t,ph)=>'<input'+(t?' type="'+t+'"':'')+' placeholder="'+(ph||'')+'" value="'+v(i,k)+'" oninput="window._adic['+i+'].'+k+'=this.value">';
 return A.map((a,i)=>'<div class="card" style="margin:8px 0;padding:10px"><b>👥 Conductor adicional '+(i+1)+'</b>'+L('Nombre completo')+inp(i,'nombre','','Juan Pérez')+'<div class="row" style="margin:0;gap:8px"><div style="flex:1">'+L('Cédula')+inp(i,'cedula','','1.234.567-8')+'</div><div style="flex:1">'+L('Nacimiento')+inp(i,'fecha_nacimiento','date')+'</div></div><div class="row" style="margin:0;gap:8px"><div style="flex:2">'+L('Libreta: depto. o país')+inp(i,'departamento')+'</div><div style="flex:1">'+L('Categoría')+inp(i,'categoria')+'</div></div>'+L('Vence libreta')+inp(i,'vencimiento','date')+'<div class="row"><button class="btn s r" onclick="window._adic.splice('+i+',1);$(\\'#'+p+'adic\\').innerHTML=adicHTML(\\''+p+'\\')">Quitar</button></div></div>').join('')+
 '<div class="row"><button class="btn s" onclick="(window._adic=window._adic||[]).push({});$(\\'#'+p+'adic\\').innerHTML=adicHTML(\\''+p+'\\')">➕ Conductor adicional</button></div>'}
function libData(p){const g=i=>document.getElementById(p+i).value.trim();return {adicionales:(window._adic||[]).filter(a=>a.nombre||a.cedula),cedula:g('ced'),fecha_nacimiento:g('nac'),departamento:g('dep'),categoria:g('cat'),vencimiento:g('ven')}}
function libreta(r){const d={};(r.docs||[]).forEach(x=>{if(x.tipo&&x.tipo.startsWith('libreta')&&x.datos)Object.assign(d,pj(x.datos,{}))});Object.entries(libMan(r)).forEach(([k,v])=>{if(v)d[k]=v});
 const k=Object.keys(CAMPO).filter(c=>d[c]);const ad=(libMan(r).adicionales||[]).map(a=>'<div class="muted">👥 Adicional: <b>'+esc(a.nombre||'')+'</b>'+['cedula','fecha_nacimiento','categoria','vencimiento'].filter(c=>a[c]).map(c=>' · '+CAMPO[c]+': <b>'+esc(a[c])+'</b>').join('')+'</div>').join('');return (k.length?'<div class="muted">🪪 '+k.map(c=>CAMPO[c]+': <b>'+esc(d[c])+'</b>').join(' · ')+'</div>':'')+ad}
function alertas(r){const a=[...new Set((r.docs||[]).flatMap(d=>{const a=pj(d.alertas,[]);return Array.isArray(a)?a:[]}))];if(!a.length)return '';const leve=x=>/editor de fotos/.test(x);const g=a.filter(x=>!leve(x)),l=a.filter(leve);
 return (g.length?'<div class="alerta">⚠️ <b>Revisá los documentos:</b> '+g.map(esc).join(' · ')+'</div>':'')+(l.length?'<div class="muted" style="background:#fff7e0;border-radius:10px;padding:8px 10px;margin-top:8px">ℹ️ '+l.map(esc).join(' · ')+'. Si se ve bien, no pasa nada.</div>':'')+'<div class="row"><button class="btn s" onclick="revisado(\\''+r.id+'\\')">✓ Los revisé, están bien</button></div>'}
async function revisado(id){await api('/reservas/'+id+'/revisado',{method:'POST',body:{}});await cargar();ver(V)}
function modal(h){cerrar();const m=document.createElement('div');m.id='modal';m.innerHTML='<div class="card">'+h+'<div class="row"><button class="btn s" onclick="cerrar()">Cerrar</button></div></div>';let ab=null,ed=false;m.oninput=()=>{ed=true};m.onmousedown=e=>{ab=e.target};m.onclick=e=>{if(e.target===m&&ab===m&&!ed)cerrar()};document.body.appendChild(m)}
function cerrar(){const e=window._env,t=document.getElementById('envtx');if(e&&t&&!e.ok&&e.w&&t.value.trim()&&t.value!==e.orig){window._env=null;if(confirm('Cambiaste el texto. ¿Lo guardo como lo que le mandaste al cliente?'))anotarEnviado(e.w,t.value).then(()=>{if(V==='atender'&&chatAbierto)abrirChat(chatAbierto)})}window._env=null;document.getElementById('modal')?.remove()}
function mostrarEnvio(titulo,texto,wa,w){const ww=w||chatAbierto||'';modal('<h3>'+esc(titulo)+'</h3>'+(window._notas?'<div class="alerta" style="white-space:pre-wrap;background:#fff7e0;color:#6b4e00"><b>📝 Solo para vos (no se manda):</b>\\n'+esc(window._notas)+'</div>':'')+'<textarea id="envtx" rows="10">'+esc(texto)+'</textarea><div class="muted" style="font-size:13px">✏️ Hacé los cambios acá, antes de enviar: lo que cambies después en WhatsApp no queda guardado en el chat.</div><div class="row">'+
 (wa?'<button class="btn" onclick="abrirWa(\\''+(w||'')+'\\')">Enviar por WhatsApp</button>':'')+'<button class="btn s" onclick="copiarEnv(\\''+(w||'')+'\\')">Copiar</button></div>'+(ww?'<div class="row"><button class="btn s" onclick="guardarEnv(\\''+ww+'\\')">💾 Guardar (ya se lo mandé)</button></div>':''));window._env={w:ww,orig:texto,ok:false}}
async function guardarEnv(w){const t=$('#envtx').value;if(window._env)window._env.ok=true;await anotarEnviado(w,t);cerrar();if(V==='atender'&&chatAbierto)abrirChat(chatAbierto)}
function waLink(w,t){return 'https://wa.me/'+w+'?text='+encodeURIComponent(t)}
async function anotarEnviado(w,t){if(w)await api('/chats/'+w+'/enviar',{method:'POST',body:{texto:t}}).catch(()=>{})}
async function abrirWa(w){const t=$('#envtx').value;if(window._env)window._env.ok=true;const num=w||(chatAbierto||'');window.open(waLink(num,t),'_blank');await anotarEnviado(num,t);cerrar();if(V==='atender'&&chatAbierto)abrirChat(chatAbierto)}
async function copiarEnv(w){const t=$('#envtx').value;if(window._env)window._env.ok=true;await navigator.clipboard.writeText(t).catch(()=>{});await anotarEnviado(w||chatAbierto,t);toast('Copiado ✓ Pegalo en el chat de WhatsApp')}
function ctasPago(){return String(D.ajustes.formasPago||'').split('\\n').map(x=>x.trim()).filter(Boolean)}
function numCuenta(l){const m=l.match(/\\d[\\d\\s-]{4,}\\d/g);return m?m.sort((a,b)=>b.length-a.length)[0].replace(/\\s/g,''):l}
const debe=r=>(r.total||0)+(r.peajes||0);
function cobrar(r){const falta=Math.max(0,debe(r)-(r.pagado||0));
 return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="muted">Falta cobrar</span><b style="font-size:20px">'+money(falta)+'</b></div>'+
 '<div class="qrw"><img id="qrimg" alt="" onclick="qrGrande()"><div id="qrno" class="muted" style="display:none">Cargá el QR en Más → Ajustes → Formas de pago.</div></div>'+
 '<div class="dsgw">'+ctasPago().map((l,i)=>'<div class="dsg"><span style="color:#111">'+esc(l)+'</span><button class="btn s mini" onclick="copiarCuenta('+i+',this)">Copiar n°</button></div>').join('')+
 '<div class="dsg"><span style="color:#111">💵 Efectivo al entregar el auto</span></div></div>'+
 '<div class="row"><button class="btn s" onclick="copiarPago('+falta+')">Copiar datos para mandar</button><button class="btn s" onclick="qrGrande()">Mostrar QR</button></div></div>'}
async function cargarQR(){const im=$('#qrimg');if(!im)return;if(!window._qr){const r=await fetch(B+'/api/pago/qr',{headers:{authorization:'Bearer '+K}});window._qr=r.ok?URL.createObjectURL(await r.blob()):'no'}
 if(window._qr==='no'){im.style.display='none';$('#qrno').style.display='block'}else im.src=window._qr}
function qrGrande(){if(!window._qr||window._qr==='no')return;const d=document.createElement('div');d.className='qrfull';d.innerHTML='<img src="'+window._qr+'">';d.onclick=()=>d.remove();document.body.appendChild(d)}
function copiarCuenta(i,b){navigator.clipboard.writeText(numCuenta(ctasPago()[i]));b.textContent='Copiado ✓';setTimeout(()=>b.textContent='Copiar n°',1500)}
function copiarPago(falta){navigator.clipboard.writeText('Total a pagar: '+money(falta)+'\\nPodés pagar en efectivo, con el QR de Mercado Pago o por transferencia a:\\n'+ctasPago().map(l=>'• '+l).join('\\n'));toast('Copiado ✓ Pegalo en WhatsApp')}
function pago(r){const p=r.pagado||0;if(!p)return '';const n=r.pago_nota?' · '+esc(r.pago_nota):'';return '<div class="muted">💵 '+(p>=debe(r)?'<b>Pagado todo</b> ('+money(p)+')':'Pagó '+money(p)+' · falta '+money(debe(r)-p))+n+'</div>'}
function waNum(s){let d=String(s).replace(/\\D/g,'');if(/^09\\d{7}$/.test(d))d='598'+d.slice(1);else if(/^9\\d{7}$/.test(d))d='598'+d;return d}
function telefonos(r){const ls=String(r.telefono||'').split('\\n').map(x=>x.trim()).filter(Boolean);const vistos=[];
 const h=ls.map(l=>{const m=/^([+\\d][\\d\\s().-]{6,})(.*)$/.exec(l);if(!m)return '<div class="muted">📞 '+esc(l)+'</div>';const n=waNum(m[1]);vistos.push(n);const q=m[2].replace(/^[\\s\\-–—:,.]+/,'');
  return '<div class="muted">📞 <a href="https://wa.me/'+n+'">'+esc(m[1].trim())+'</a>'+(q?' · '+esc(q):'')+'</div>'}).join('');
 return h+(r.wa_id&&!vistos.includes(r.wa_id)?'<div class="muted">💬 Chat: <a href="https://wa.me/'+esc(r.wa_id)+'">+'+esc(r.wa_id)+'</a></div>':'')}
function tarjeta(r,acciones){const [c,t]=EST[r.estado]||['',r.estado];
 return '<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><h3>'+esc(r.nombre||r.wa_id)+'</h3><b>'+money(r.total)+'</b></div>'+
 '<div class="muted">'+esc(auto(r.auto_id))+' · '+f(r.inicio)+' → '+f(r.fin)+' · '+r.dias+' días</div>'+
 '<div class="muted">'+esc([r.direccion,r.barrio].filter(Boolean).join(', '))+(r.edad?' · '+r.edad+' años':'')+(r.antiguedad!=null?' · libreta '+r.antiguedad+' años':'')+'</div>'+
 telefonos(r)+
 (r.ubicacion?'<div class="muted">📍 '+(/^https?:/.test(r.ubicacion)?'<a target="_blank" href="'+esc(r.ubicacion)+'">ubicación</a>':'<a target="_blank" href="https://maps.google.com/?q='+encodeURIComponent(r.ubicacion)+'">'+esc(r.ubicacion)+'</a>')+'</div>':'')+libreta(r)+
 pago(r)+'<div style="margin-top:6px"><span class="badge '+c+'">'+t+'</span>'+(r.faltan?.length?' <span class="muted">Falta: '+r.faltan.map(esc).join('; ')+'</span>':'')+'</div>'+
 (r.docs?.length?'<div class="docs">'+r.docs.map(d=>{const dt=pj(d.datos,{});return '<a href="'+B+d.u+'" target="_blank" rel="noopener">'+((d.mime||'').startsWith('image/')?'<img loading="lazy" src="'+B+d.u+'">':'<div class="card">📄 PDF</div>')+'<span>'+(d.alertas?'⚠️ ':'')+(TIPO[d.tipo]||'No válido')+(dt.vencimiento?' · vence '+esc(dt.vencimiento):'')+'</span></a>'}).join('')+'</div>':'')+
 (r.autoOcupado?'<div class="alerta">🚫 El auto de esta reserva ya no está libre en esas fechas (se reservó para otro cliente).</div>':'')+alertas(r)+(r.docs?.some(d=>d.observaciones)?'<div class="muted">⚠️ '+r.docs.filter(d=>d.observaciones).map(d=>esc(d.observaciones)).join(' · ')+'</div>':'')+
 (acciones?'<div class="row">'+acciones+'</div>':'')+'</div>'}
const TABS={hoy:['hoy'],cli:['aprobar','atender'],res:['reservas','cotizar'],mas:['cuentas','ajustes']};
const SUBN={aprobar:'Para aprobar',atender:'Conversaciones',reservas:'Reservas',cotizar:'Cotizar',cuentas:'Cuentas',ajustes:'Ajustes'};
const tabDe=v=>Object.keys(TABS).find(t=>TABS[t].includes(v))||'hoy';
function subDe(t){const s=localStorage.getItem('sub_'+t);return TABS[t].includes(s)?s:TABS[t][0]}
function marcarNav(t){document.querySelectorAll('nav button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===t))}
function nPend(){return D.chats.filter(c=>c.atencion).length+D.reservas.filter(r=>['pendiente_aprobacion','pendiente_sena','vencida'].includes(r.estado)).length}
function contadores(){if(!D)return;const n=nPend(),e=document.getElementById('nb_cli');if(e){e.textContent=n;e.classList.toggle('hidden',!n)}}
function subnav(v){const t=tabDe(v);if(TABS[t].length<2)return '';const n=nPend();return '<div class="subnav">'+TABS[t].map(x=>'<button class="'+(x===v?'on':'')+'" onclick="ver(\\''+x+'\\')">'+SUBN[x]+(x==='aprobar'&&n?' <i class="cnt">'+n+'</i>':'')+'</button>').join('')+'</div>'}
function ver(v){if(v!=='hoy'&&TABS[v])v=subDe(v);V=v;window._enChat=false;window._sucio=false;const t=tabDe(v);if(TABS[t].length>1)localStorage.setItem('sub_'+t,v);marcarNav(t);({hoy,atender,aprobar,reservas,chats,cotizar,cuentas,ajustes})[v]();$('#main').insertAdjacentHTML('afterbegin',subnav(v));scrollTo(0,0);contadores()}
function rerender(){const y=scrollY;ver(V);scrollTo(0,y)}
function toast(t,undo){document.getElementById('toast')?.remove();clearTimeout(window._tt);const d=document.createElement('div');d.id='toast';d.innerHTML='<span>'+esc(t)+'</span>'+(undo?'<button>Deshacer</button>':'');
 if(undo)d.querySelector('button').onclick=async()=>{d.remove();await undo();toast('Deshecho ✓')};document.body.appendChild(d);window._tt=setTimeout(()=>d.remove(),undo?8000:2500)}
function vacio(t,s){return '<div class="card vacio"><b>'+t+'</b>'+(s||'')+'</div>'}
// Pantalla de inicio: lo que hay que hacer hoy, cada cosa con su botón.
// Color de la barra: gris si ya devolvió (marcado o ya pasó la fecha), verde si tiene el auto, azul si falta entregar.
function claseR(r){if(r.estado!=='confirmada')return 'p';if(r.recibido||r.fin<D.ahora)return 't';return r.entregado||r.inicio<=D.ahora?'c':'f'}
function hoyTareas(){const hoy=D.ahora.slice(0,10),man=iso(new Date(ms(hoy+'T00:00')+864e5)),T=[],M=[],act=D.reservas.filter(r=>ACT.includes(r.estado));
 const nm=r=>esc(r.nombre||'+'+r.wa_id),dir=r=>esc(auto(r.auto_id))+(r.direccion?' · '+esc([r.direccion,r.barrio].filter(Boolean).join(', ')):''),q=r=>"'"+r.id+"'",fal=r=>Math.max(0,debe(r)-(r.pagado||0));
 const fh=s=>f(s).slice(0,-5)+hr(s.slice(11,16)),add=(L,ic,t,s,btn,fn)=>L.push({ic,t,s,btn,fn});
 // Devoluciones de hoy y las atrasadas (las marcas existen desde el 23/12/26: antes no se marcaba nada).
 act.filter(r=>r.estado==='confirmada'&&!r.recibido&&r.fin.slice(0,10)<hoy&&r.fin>='2026-12-23').sort((a,b)=>a.fin.localeCompare(b.fin)).forEach(r=>add(T,'⚠️','Recibir el auto de '+nm(r)+' · atrasado','Tenía que devolverlo el '+fh(r.fin)+' · '+dir(r),'Ver','verReserva('+q(r)+')'));
 act.filter(r=>r.fin.slice(0,10)===hoy&&!r.recibido).sort((a,b)=>a.fin.localeCompare(b.fin)).forEach(r=>add(T,'🔑','Recibir el auto de '+nm(r)+' · '+hr(r.fin.slice(11,16)),dir(r),'Recibir auto','verReserva('+q(r)+')'));
 act.filter(r=>r.inicio.slice(0,10)===hoy&&!r.entregado).sort((a,b)=>a.inicio.localeCompare(b.inicio)).forEach(r=>add(T,'🚗','Entregar a '+nm(r)+' · '+hr(r.inicio.slice(11,16)),dir(r),'Entregar auto','verReserva('+q(r)+')'));
 D.chats.filter(c=>c.atencion).forEach(c=>add(T,'🙋','Te necesita '+esc(nomC(c)),esc(c.atencion),'Abrir chat',"abrirChat('"+c.wa_id+"')"));
 D.reservas.filter(r=>r.estado==='pendiente_aprobacion').forEach(r=>add(T,'✅','Aprobar la reserva de '+nm(r),esc(auto(r.auto_id))+' · '+fh(r.inicio),'Ver y aprobar','verReserva('+q(r)+')'));
 D.reservas.filter(r=>r.estado==='vencida').forEach(r=>add(T,'⌛','Se venció la seña de '+nm(r),'El auto se liberó. Si pagó igual, se vuelve a reservar.','Ver','verReserva('+q(r)+')'));
 act.filter(r=>r.estado==='confirmada'&&fal(r)&&r.inicio.slice(0,10)<=man&&r.inicio.slice(0,10)!==hoy&&r.fin.slice(0,10)!==hoy).forEach(r=>add(T,'💵','Cobrar '+money(fal(r))+' a '+nm(r),r.inicio.slice(0,10)===man?'Se entrega mañana':(r.fin<D.ahora?'Ya devolvió el auto':'Tiene el auto ahora'),'Cobrar','verReserva('+q(r)+');irCobrar()'));
 D.reservas.filter(r=>r.estado==='pendiente_sena').forEach(r=>add(T,'⏳','Esperando la seña de '+nm(r),esc(auto(r.auto_id))+' · '+fh(r.inicio),'Ver','verReserva('+q(r)+')'));
 const pd=D.reservas.filter(r=>r.estado==='pendiente_docs'&&reciente(r.actualizado)).length;if(pd)add(T,'📄',pd+' esperando documentos','Cuando los manden, aprobás desde Clientes.','Ver',"ver('aprobar')");
 act.filter(r=>r.fin.slice(0,10)===man).forEach(r=>add(M,'🔑','Recibir de '+nm(r)+' · '+hr(r.fin.slice(11,16)),dir(r),'Ver','verReserva('+q(r)+')'));
 act.filter(r=>r.inicio.slice(0,10)===man).forEach(r=>add(M,'🚗','Entregar a '+nm(r)+' · '+hr(r.inicio.slice(11,16)),dir(r),'Ver','verReserva('+q(r)+')'));
 return [T,M]}
function tareaHTML(t){return '<div class="tarea"><span class="ic">'+t.ic+'</span><span class="tx"><b>'+t.t+'</b>'+(t.s?'<br><span class="muted">'+t.s+'</span>':'')+'</span><button class="btn" onclick="'+t.fn+'">'+t.btn+'</button></div>'}
function hoy(){const [T,M]=hoyTareas(),x=new Date(D.ahora.slice(0,10)+'T00:00:00Z');
 $('#main').innerHTML='<div class="acc"><button onclick="ver(\\'atender\\')"><span class="n">💬</span>Atender cliente</button><button onclick="ver(\\'cotizar\\')"><span class="n">💲</span>Cotizar</button><button onclick="abrirNueva()"><span class="n">＋</span>Nueva reserva</button></div>'+
 '<h2>Hoy · '+DIAS[x.getUTCDay()]+' '+x.getUTCDate()+'/'+(x.getUTCMonth()+1)+'</h2>'+(T.length?'<div class="card" style="padding:2px 14px">'+T.map(tareaHTML).join('')+'</div>':vacio('Todo al día ✓','No hay nada pendiente para hoy. Cuando haya que aprobar, entregar, recibir o cobrar, aparece acá.'))+
 (M.length?'<h2>Mañana</h2><div class="card" style="padding:2px 14px">'+M.map(tareaHTML).join('')+'</div>':'')+
 sec('hagenda','Próximos 14 días',agenda(D.reservas.filter(r=>ACT.includes(r.estado)&&r.fin>=D.ahora)),false)}
// Buscador de arriba: reservas y conversaciones por nombre, celular o matrícula.
function buscar(){if(!D)return;modal('<h3>🔎 Buscar</h3><input id="bq" type="search" placeholder="Nombre, celular o matrícula (ej. 44)" oninput="buscarEn(this.value)" autocomplete="off"><div id="bres" style="margin-top:8px"><div class="muted">Busca en todas las reservas y conversaciones.</div></div>');setTimeout(()=>{const e=$('#bq');if(e)e.focus()},60)}
const sinAc=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
function buscarEn(q0){const q=sinAc(q0).trim(),dg=q.replace(/\\D/g,'').replace(/^598/,'').replace(/^0/,''),el=$('#bres');if(q.length<2){el.innerHTML='<div class="muted">Escribí al menos 2 letras o números.</div>';return}
 const okR=r=>sinAc([r.nombre,auto(r.auto_id),r.direccion,r.barrio].join(' ')).includes(q)||(dg.length>=4&&(String(r.telefono||'').replace(/\\D/g,'')+' '+String(r.wa_id||'')).includes(dg));
 const R=D.reservas.filter(okR).sort((a,b)=>b.inicio.localeCompare(a.inicio)).slice(0,15),C=D.chats.filter(c=>sinAc(nomC(c)).includes(q)||(dg.length>=4&&String(c.wa_id).includes(dg))).slice(0,10);
 el.innerHTML=((R.length?'<h2>Reservas</h2><div class="card" style="padding:2px 14px">'+R.map(r=>filaR(r).replace('onclick="','onclick="cerrar();')).join('')+'</div>':'')+
  (C.length?'<h2>Conversaciones</h2><div class="card" style="padding:2px 14px">'+C.map(c=>'<div class="fila" onclick="cerrar();abrirChat(\\''+c.wa_id+'\\')"><span style="flex:1;min-width:0"><b>'+esc(nomC(c))+'</b><br><span class="muted">+'+esc(c.wa_id)+(c.ultimo?' · '+f(c.ultimo):'')+'</span></span></div>').join('')+'</div>':''))||vacio('No encontré nada','Probá con otra parte del nombre o con los últimos números del celular.')}
function aprobar(){const pa=D.reservas.filter(r=>r.estado==='pendiente_aprobacion'),pdTodas=D.reservas.filter(r=>r.estado==='pendiente_docs'),pd=pdTodas.filter(r=>reciente(r.actualizado)),ps=D.reservas.filter(r=>r.estado==='pendiente_sena'),pv=D.reservas.filter(r=>r.estado==='vencida');
 const atencion=D.chats.filter(c=>c.atencion);
 $('#main').innerHTML=(atencion.length?sec('nec','🙋 Te necesitan ('+atencion.length+')',atencion.map(c=>'<div class="card" onclick="abrirChat(\\''+c.wa_id+'\\')"><h3>🙋 '+esc(nomC(c))+'</h3><div class="muted">'+esc(c.atencion)+'</div></div>').join('')):'')+
 sec('pa','Para aprobar ('+pa.length+')',pa.map(r=>tarjeta(r,'<button class="btn" onclick="ap(\\''+r.id+'\\')">✅ Aprobar y enviar</button><button class="btn r" onclick="rech(\\''+r.id+'\\')">Rechazar</button>')).join('')||vacio('Nada para aprobar ✓','Cuando un cliente complete sus datos y documentos, aparece acá.'))+
 sec('ps','Esperando seña ('+ps.length+')',ps.map(r=>tarjeta(r,'<button class="btn" onclick="sena(\\''+r.id+'\\')">💵 Llegó la seña</button><button class="btn s" onclick="verReserva(\\''+r.id+'\\')">Registrar pago</button><button class="btn s" onclick="sinSena(\\''+r.id+'\\')">Confirmar sin seña</button><button class="btn s" onclick="cancelar(\\''+r.id+'\\')">Liberar auto</button>')).join('')||vacio('Ninguna esperando seña','Después de aprobar, la reserva espera acá hasta que llegue la seña.'))+
 (pv.length?sec('pv','Seña vencida, auto liberado ('+pv.length+')',pv.map(r=>tarjeta(r,'<button class="btn s" onclick="sena(\\''+r.id+'\\')">Pagó igual</button><button class="btn r" onclick="cancelar(\\''+r.id+'\\')">Descartar</button>')).join('')):'')+
 sec('pd','Esperando documentos ('+pd.length+')',selDias()+ocultos(pdTodas.length-pd.length)+(pd.map(r=>tarjeta(r,'<button class="btn" onclick="ap(\\''+r.id+'\\',1)">Aprobar igual</button><button class="btn s" onclick="cancelar(\\''+r.id+'\\')">Descartar</button>')).join('')||vacio('Ninguna esperando documentos')))+
 sec('av','Avisos ('+D.avisos.length+')',D.avisos.map(a=>'<div class="card muted"><small>'+f(a.ts)+'</small><br>'+esc(a.texto)+'</div>').join('')||'<div class="muted">Sin avisos.</div>',false)+(atencion.length||pa.length||ps.length||pv.length?'':'<div class="row"><button class="btn s" onclick="ver(\\'atender\\')">💬 Ir a Conversaciones</button></div>')}
async function ap(id,igual){if(!confirm(igual?'Todavía le faltan cosas (mirá la tarjeta). ¿Aprobar igual?':'¿Aprobar? El cliente recibe la reserva y los datos para la seña.'))return;const r=await api('/reservas/'+id+'/aprobar'+(igual?'?igual=1':''),{method:'POST'});
 const w=D.reservas.find(x=>x.id===id)?.wa_id;if(r.texto&&(r.wa||r.error))mostrarEnvio('Mandale la reserva y después la SOLICITUD DE PAGO de la seña (📎 → Pago en WhatsApp). Desde ahora corren las '+D.ajustes.horasParaSena+' horas.',r.texto,r.wa,w);else if(r.ok)toast('Aprobada y enviada ✓');cargar()}
async function sinSena(id){if(!confirm('¿Confirmar la reserva sin seña? El auto queda reservado y no se libera solo.'))return;const r=await api('/reservas/'+id+'/sena?sin=1',{method:'POST'});if(!r.ok)alert(r.error||'No se pudo');await cargar();ver(V)}
async function sena(id){if(!confirm('¿Ya verificaste la transferencia de la seña?'))return;const r=await api('/reservas/'+id+'/sena',{method:'POST'});
 const w=D.reservas.find(x=>x.id===id)?.wa_id;if(r.texto)mostrarEnvio('Avisale que quedó confirmada',r.texto,r.wa,w);else if(r.ok)toast('Confirmada ✓');cargar()}
async function rech(id){const msg=prompt('Mensaje para el cliente (vacío para no mandar nada; podés escribirle vos desde WhatsApp):','');if(msg===null)return;
 const r=await api('/reservas/'+id+'/rechazar',{method:'POST',body:{mensaje:msg||undefined}});if(r.wa)mostrarEnvio('Mandale el mensaje',msg,r.wa,D.reservas.find(x=>x.id===id)?.wa_id);cargar()}
async function cancelar(id){if(!confirm('¿Cancelar esta reserva y liberar el auto?'))return;await api('/reservas/'+id+'/cancelar',{method:'POST',body:{}});cargar()}
async function copiarTexto(id){const r=await api('/reservas/'+id+'/texto',{method:'POST'});const rv=D.reservas.find(x=>x.id===id)||{};const w=String(rv.wa_id||'').replace(/\\D/g,'');window._txr=r.texto||'';
 modal('<h3>Reserva para el cliente</h3><textarea id="txr" rows="14" style="width:100%">'+esc(window._txr)+'</textarea><div class="row"><button class="btn s" onclick="copiarTxr()">📋 Copiar</button>'+(w?'<a class="btn" style="text-align:center;text-decoration:none" target="_blank" href="https://wa.me/'+w+'?text='+encodeURIComponent(window._txr)+'">💬 Abrir WhatsApp</a>':'')+'</div>')}
function copiarTxr(){const t=$('#txr');t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>toast('Copiado ✓'),()=>{document.execCommand('copy');toast('Copiado ✓')})}
let ORD=localStorage.getItem('ord')||'inicio';
function cambiarOrden(v){ORD=v;localStorage.setItem('ord',v);rerender()}
const ACT=['confirmada','pendiente_sena','pendiente_aprobacion','pendiente_docs'];
function badgeR(r){const [c,t]=EST[r.estado]||['',r.estado];return '<span class="badge '+c+'">'+t+'</span>'}
function pagoCorto(r){const p=r.pagado||0;return p?(p>=debe(r)?' · pagado ✓':' · pagó '+money(p)):''}
function filaR(r){return '<div class="fila" onclick="verReserva(\\''+r.id+'\\')"><span style="flex:1;min-width:0"><b>'+esc(r.nombre||r.wa_id)+'</b> '+badgeR(r)+'<br><span class="muted">'+esc(auto(r.auto_id))+' · '+f(r.inicio)+' → '+f(r.fin)+pagoCorto(r)+'</span></span><b>'+money(r.total)+'</b></div>'}
function agenda(act){const hoy=D.ahora.slice(0,10),lim=ms(hoy+'T00:00')+14*864e5,ev=[];
 act.forEach(r=>{if(!r.entregado&&r.inicio.slice(0,10)>=hoy&&ms(r.inicio)<lim)ev.push({t:r.inicio,tipo:'Entrega',c:'e',r});if(!r.recibido&&r.fin.slice(0,10)>=hoy&&ms(r.fin)<lim)ev.push({t:r.fin,tipo:'Devolución',c:'d',r})});
 ev.sort((a,b)=>a.t.localeCompare(b.t));if(!ev.length)return '<div class="muted">Nada en los próximos 14 días.</div>';
 let dia='',h='';ev.forEach(e=>{const d=e.t.slice(0,10);if(d!==dia){dia=d;h+='<div class="dia">'+nomDia(d)+'</div>'}
  h+='<div class="fila" onclick="verReserva(\\''+e.r.id+'\\')"><span class="hora">'+e.t.slice(11,16)+'</span><span style="flex:1;min-width:0"><span class="tag '+e.c+'">'+e.tipo+'</span><b>'+esc(e.r.nombre||e.r.wa_id)+'</b><br><span class="muted">'+esc(auto(e.r.auto_id))+(e.r.direccion?' · '+esc([e.r.direccion,e.r.barrio].filter(Boolean).join(', ')):'')+'</span>'+(e.r.estado==='confirmada'?'':'<div style="margin-top:3px">'+badgeR(e.r)+'</div>')+'</span></div>'});
 return '<div class="card" style="padding:4px 14px 8px">'+h+'</div>'}
function tira(rs){const t0=ms(D.ahora.slice(0,10)+'T00:00'),span=30*864e5;
 return '<div class="tira">'+rs.map(r=>{const a=Math.max(0,(ms(r.inicio)-t0)/span*100),b=Math.min(100,(ms(r.fin)-t0)/span*100);if(b<=0||a>=100)return '';
  return '<i class="'+claseR(r)+'" style="left:'+a.toFixed(2)+'%;width:'+Math.max(1.5,b-a).toFixed(2)+'%" title="'+esc(r.nombre||'')+'" onclick="verReserva(\\''+r.id+'\\')"></i>'}).join('')+'</div><div class="tiraeje"><span>hoy</span><span>1 sem</span><span>2 sem</span><span>3 sem</span><span>30 días</span></div>'}
let CALD=+(localStorage.getItem('cald')||14),CALO=0,CALG=false;
function calMover(n){CALO=n?CALO+n:0;rerender();if(CALG)calAmpliar(true)}
function calDias(n){CALD=+n;localStorage.setItem('cald',n);rerender();if(CALG)calAmpliar(true)}
function calAmpliar(on){CALG=on;document.getElementById('calfull')?.remove();if(on){const d=document.createElement('div');d.id='calfull';d.innerHTML=calendario();document.body.appendChild(d)}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&CALG)calAmpliar(false)});
function calendario(){const hoy=D.ahora.slice(0,10),t0=ms(hoy+'T00:00')+CALO*864e5,N=CALD,dias=[];
 for(let i=0;i<N;i++)dias.push(new Date(t0+i*864e5).toISOString().slice(0,10));
 const rs=D.reservas.filter(r=>ACT.includes(r.estado)),ultimo=dias[N-1];
 const ocupa=(r,d)=>r.inicio.slice(0,10)<=d&&d<r.fin.slice(0,10);
 const col=(t,fin)=>{const d=t.slice(0,10),i=dias.indexOf(d);if(d<dias[0])return 2;if(d>ultimo)return 2+2*N;const tarde=+t.slice(11,13)>=10;return 2+2*i+(fin?(tarde?2:1):(tarde?1:0))};
 const cls=d=>{const w=new Date(d+'T00:00:00Z').getUTCDay();return (d===hoy?' hoy':'')+(w%6===0?' fin':'')};
 const fila=(row,lab,f)=>'<div class="cl" style="grid-row:'+row+';grid-column:1">'+lab+'</div>'+dias.map((d,i)=>'<div class="'+cls(d).trim()+'" style="grid-row:'+row+';grid-column:'+(2+2*i)+' / span 2">'+f(d)+'</div>').join('');
 const num=n=>'<span class="'+(n?'nn':'nz')+'">'+(n||'·')+'</span>';
 let h='<div class="cl" style="grid-row:1;grid-column:1"></div><div class="cl" style="grid-row:2;grid-column:1"></div>';
 for(let i=0;i<N;){const m=dias[i].slice(0,7);let j=i;while(j<N&&dias[j].slice(0,7)===m)j++;h+='<div class="cm" style="grid-row:1;grid-column:'+(2+2*i)+' / '+(2+2*j)+'">'+(j-i>=3?MESES[+m.slice(5,7)-1]+' '+m.slice(0,4):MESES[+m.slice(5,7)-1].slice(0,3))+'</div>';i=j}
 h+=dias.map((d,i)=>{const x=new Date(d+'T00:00:00Z');return '<div class="ch'+cls(d)+'" style="grid-row:2;grid-column:'+(2+2*i)+' / span 2">'+DIAS[x.getUTCDay()]+'<b>'+x.getUTCDate()+'</b></div>'}).join('');
 h+=fila(3,'Libres',d=>{const n=D.autos.filter(a=>!rs.some(r=>r.auto_id===a.id&&ocupa(r,d))).length;return '<span class="'+(n?'nn':'n0')+'">'+n+'</span>'});
 h+=fila(4,'🚗 Entregas',d=>num(rs.filter(r=>r.inicio.slice(0,10)===d).length));
 h+=fila(5,'🔑 Devol.',d=>num(rs.filter(r=>r.fin.slice(0,10)===d).length));
 D.autos.forEach((a,k)=>{const row=6+k;h+=fila(row,esc(a.nombre),()=>'');
  rs.filter(r=>r.auto_id===a.id&&r.inicio.slice(0,10)<=ultimo&&r.fin.slice(0,10)>=dias[0]).forEach(r=>{const c1=col(r.inicio,false),c2=Math.max(c1+1,col(r.fin,true));
   h+='<i class="'+claseR(r)+'" style="grid-row:'+row+';grid-column:'+c1+' / '+c2+'" title="'+esc((r.nombre||r.wa_id)+' · '+f(r.inicio)+' → '+f(r.fin))+'" onclick="verReserva(\\''+r.id+'\\')">'+esc((r.nombre||r.wa_id||'').split(' ')[0])+'</i>'})});
 const desde=new Date(t0).toISOString().slice(0,10);
 return '<div class="calnav"><button class="btn s" onclick="calMover(-7)">◀</button><button class="btn s" onclick="calMover(0)">Hoy</button><button class="btn s" onclick="calMover(7)">▶</button><span class="muted" style="flex:1">'+fMes(desde)+' → '+fMes(ultimo)+'</span><select onchange="calDias(this.value)" style="width:auto"><option value="14"'+(N===14?' selected':'')+'>14 días</option><option value="30"'+(N===30?' selected':'')+'>30 días</option><option value="60"'+(N===60?' selected':'')+'>60 días</option></select>'+(CALG?'<button class="btn" onclick="calAmpliar(false)">✕ Cerrar</button>':'<button class="btn s" title="Ver el calendario en toda la pantalla" onclick="calAmpliar(true)">⛶ Ampliar</button>')+'</div>'+
  '<div class="cal" style="grid-template-columns:'+(CALG?140:88)+'px repeat('+(2*N)+',minmax(17px,1fr))">'+h+'</div>'+
  '<div class="ley" style="margin:6px 4px 0"><b style="background:#2fa463;margin-left:0"></b>en curso<b style="background:#4a8fd6"></b>confirmada, por entregar<b style="background:#b9bdc2"></b>ya devuelta<b style="background:#f0a531"></b>pendiente · Libres = autos sin alquiler ese día (el de devolución cuenta libre) · tocá una barra para abrirla</div>'}
function reservas(){const cmp=(a,b)=>a[ORD].localeCompare(b[ORD]);
 const act=D.reservas.filter(r=>ACT.includes(r.estado)&&r.fin>=D.ahora).sort(cmp);
 const otras=D.reservas.filter(r=>!act.includes(r)).sort((a,b)=>b.inicio.localeCompare(a.inicio));
 const ocup=D.autos.filter(a=>act.some(r=>r.auto_id===a.id)),lib=D.autos.filter(a=>!ocup.includes(a));
 const porAuto=(ocup.length?'<div class="ley" style="margin:0 4px 6px"><b style="background:#2fa463;margin-left:0"></b>en curso<b style="background:#4a8fd6"></b>confirmada, por entregar<b style="background:#b9bdc2"></b>ya devuelta<b style="background:#f0a531"></b>pendiente · próximos 30 días</div>':'')+ocup.map(a=>{const rs=act.filter(r=>r.auto_id===a.id);
  return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3>'+esc(a.nombre)+'</h3><span class="muted">'+rs.length+' reserva'+(rs.length>1?'s':'')+'</span></div>'+tira(rs)+
  rs.map(filaR).join('')+'</div>'}).join('')+(lib.length?'<div class="card"><div class="muted" style="margin-bottom:8px">Sin reservas</div><div class="libres">'+lib.map(a=>'<span>'+esc(a.nombre)+'</span>').join('')+'</div></div>':'');
 $('#main').innerHTML='<div class="barra"><span class="muted">Ordenar por</span><select onchange="cambiarOrden(this.value)"><option value="inicio"'+(ORD==='inicio'?' selected':'')+'>Fecha de entrega</option><option value="fin"'+(ORD==='fin'?' selected':'')+'>Fecha de devolución</option></select><button class="btn" onclick="abrirNueva()">＋ Nueva</button></div>'+
  sec('cal','📆 Calendario',calendario())+
  sec('agenda','Próximos 14 días',agenda(act))+
  sec('autos','Por auto',porAuto)+
  sec('lista','Reservas activas ('+act.length+')',act.length?'<div class="card" style="padding:4px 14px">'+act.map(filaR).join('')+'</div>':vacio('No hay reservas activas','Tocá ＋ Nueva para cargar una.'))+
  (otras.length?sec('otras','Pasadas y canceladas ('+otras.length+')','<div class="card" style="padding:4px 14px">'+otras.map(filaR).join('')+'</div>',false):'')+
  sec('nueva','＋ Nueva reserva manual','<div class="card">'+L('Pegar reserva de WhatsApp','Pegá el texto de una reserva que ya mandaste y tocá Armar: completa los campos de abajo. Revisalos antes de guardar.')+'<textarea id="npeg" rows="4" placeholder="Vie.8/1/27 12h a Lun.11/1/27 9h&#10;Joy $9500 (seña $2000)&#10;Juan Pérez 099 123 456&#10;…"></textarea><div class="row" style="margin-top:6px"><button class="btn s" id="narm" onclick="armarPegada()">✨ Armar</button></div><hr style="border:0;border-top:1px solid var(--line);margin:14px 0">'+L('Auto',HI.auto)+'<select id="na">'+D.autos.map(a=>'<option value="'+a.id+'">'+esc(a.nombre)+'</option>').join('')+'</select><div id="nsug" class="muted" style="font-size:12px;margin-top:4px"></div>'+
  L('Desde',HI.desde)+'<input id="nd" type="datetime-local" onchange="sugerirAuto()">'+L('Hasta',HI.hasta)+'<input id="nh" type="datetime-local" onchange="sugerirAuto()">'+L('Nombre',HI.nombre)+'<input id="nn">'+L('Teléfonos',HI.tel)+'<textarea id="nt" rows="2" placeholder="091 623 937 José&#10;099 123 456 Marta (esposa)"></textarea>'+
  L('Edad',HI.edad)+'<input id="ne" type="number">'+libCampos('n',null)+adicCampos('n',null)+
  L('Dirección',HI.dir)+'<input id="ndir">'+L('Barrio',HI.barrio)+'<input id="nb">'+L('Total (vacío = calcular)',HI.total)+'<input id="ntot" type="number">'+L('Notas',HI.notas)+'<textarea id="nno" rows="3"></textarea>'+
  '<div class="row"><button class="btn" onclick="nueva()">Guardar reserva</button></div></div>',false);nuevaFechas()}
function mejorAuto(c,d,h){const t=x=>Date.parse(x+'Z'),L=60*864e5,rs=D.reservas.filter(r=>ACT.includes(r.estado));
 const hue=id=>{let an=L,de=L;rs.forEach(r=>{if(r.auto_id!==id)return;if(r.fin<=d)an=Math.min(an,t(d)-t(r.fin));if(r.inicio>=h)de=Math.min(de,t(r.inicio)-t(h))});return an+de};
 return c.filter(z=>libreEn(z.id,d,h)).map((a,k)=>({a,k,v:hue(a.id)})).sort((x,y)=>x.v-y.v||x.k-y.k).map(x=>x.a)[0]}
function sugerirAuto(){const d=$('#nd').value,h=$('#nh').value,sel=$('#na'),n=$('#nsug');if(!d||!h||!sel||h<=d){if(n)n.textContent='';return}
 const act=D.autos.find(a=>a.id===sel.value),m=act&&act.modelo,b=mejorAuto(D.autos.filter(a=>!m||a.modelo===m),d,h);
 if(!b){n.textContent='⚠️ No hay ese modelo libre en esas fechas.';return}
 if(b.id!==sel.value){sel.value=b.id;n.textContent='💡 Elegí el '+b.nombre+': es el que encaja mejor en su hueco y deja los otros libres.'}else n.textContent='✓ '+b.nombre+' es el que mejor encaja en esas fechas.'}
function libreEn(id,d,h){return !D.reservas.some(r=>r.auto_id===id&&ACT.includes(r.estado)&&r.inicio<h&&r.fin>d)}
async function armarPegada(){const t=$('#npeg').value.trim();if(!t)return alert('Pegá primero el texto de la reserva.');const b=$('#narm');b.disabled=true;b.textContent='Leyendo…';
 try{const r=await api('/reservas/leer',{method:'POST',body:{texto:t}});if(!r.ok)return;const x=r.reserva,put=(i,v)=>{if(v!=null&&v!=='')$('#'+i).value=v};
  put('nd',x.desde);put('nh',x.hasta);put('nn',x.nombre);put('nt',x.telefonos);put('ne',x.edad);put('nced',x.cedula);put('nnac',x.fecha_nacimiento);put('ndep',x.departamento);put('ncat',x.categoria);put('nven',x.vencimiento);put('nsen',x.sena);put('ndir',x.direccion);put('nb',x.barrio);put('ntot',x.total);put('nno',x.notas);
  let a=x.auto_id;if(!a&&x.modelo){const m=x.modelo.toLowerCase(),c=D.autos.filter(z=>{const n=z.nombre.toLowerCase();return n.includes(m.split(' ')[0])&&(m.includes('sed')===n.includes('sed'))});a=(mejorAuto(c,$('#nd').value,$('#nh').value)||c[0]||{}).id}
  if(a)$('#na').value=a;const falta=[!x.desde&&'desde',!x.hasta&&'hasta',!a&&'auto',x.edad==null&&'edad',!x.barrio&&'barrio'].filter(Boolean);
  alert('Listo. Revisá los datos'+(x.barrio&&x.barrio_deducido?' (el barrio '+x.barrio+' lo saqué de la dirección)':'')+(falta.length?' y completá: '+falta.join(', '):'')+'.')}finally{b.disabled=false;b.textContent='✨ Armar'}}
function nuevaFechas(){const t0=ms(D.ahora.slice(0,10)+'T00:00'),nd=$('#nd'),nh=$('#nh');if(nd&&!nd.value)nd.value=iso(new Date(t0+864e5))+'T11:30';if(nh&&!nh.value)nh.value=iso(new Date(t0+4*864e5))+'T'+(D.ajustes.horaDevolucion||'08:00')}
function abrirNueva(){localStorage.setItem('sec_nueva','1');ver('reservas');document.getElementById('s_nueva').scrollIntoView({behavior:'smooth'})}
async function nueva(){const g=i=>document.getElementById(i).value;const r=await api('/reservas',{method:'POST',body:{auto_id:g('na'),modelo:D.autos.find(a=>a.id===g('na')).modelo,desde:g('nd'),hasta:g('nh'),nombre:g('nn'),telefono:g('nt'),edad:g('ne'),libreta:libData('n'),sena:g('nsen'),direccion:g('ndir'),barrio:g('nb'),total:g('ntot')||undefined,notas:g('nno')}});
 if(r.ok){toast('Reserva guardada ✓ '+money(r.reserva.total));localStorage.setItem('sec_nueva','0');cargar()}}
function tel(s){let d=String(s||'').replace(/\\D/g,'');if(/^09\\d{7}$/.test(d))d='598'+d.slice(1);else if(/^9\\d{7}$/.test(d))d='598'+d;return d}
function atender(){$('#main').innerHTML='<div class="card"><h3>Atender un cliente</h3>'+L('Celular del cliente','El número del cliente, como aparece en WhatsApp. Puede ser 099… o +598…. Si ya existe, se abre su conversación.')+'<input id="at" type="tel" placeholder="099 123 456">'+
 L('Nombre (opcional)','Para reconocerlo en la lista de Recientes.')+'<input id="an"><div class="row"><button class="btn" onclick="nuevoChat()">Abrir conversación</button></div></div>'+
 '<h2 class="sec" style="cursor:default"><span>Recientes</span></h2>'+selDias()+'<input id="busca" placeholder="Buscar por nombre o número" oninput="filtrarChats(this.value)" style="margin-bottom:10px">'+ocultos(D.chats.filter(c=>!reciente(c.ultimo)).length)+D.chats.filter(c=>reciente(c.ultimo)).map(c=>'<div class="card chat" data-q="'+esc((nomC(c)+' '+c.wa_id).toLowerCase())+'" onclick="abrirChat(\\''+c.wa_id+'\\')"><div style="display:flex;justify-content:space-between"><h3>'+esc(nomC(c))+'</h3><span class="muted">'+f(c.ultimo)+'</span></div>'+(c.atencion?'<span class="badge bad">'+esc(c.atencion)+'</span>':'')+'</div>').join('')+(D.chats.length?'':vacio('Todavía no hay conversaciones','Escribí el celular del cliente arriba y tocá Abrir conversación.'))}
function filtrarChats(q){q=q.toLowerCase().replace(/^0/,'').replace(/\\s/g,'');document.querySelectorAll('.card.chat').forEach(e=>{e.style.display=!q||e.dataset.q.replace(/\\s/g,'').includes(q)?'':'none'})}
async function nuevoChat(){const w=tel($('#at').value);if(w.length<8)return alert('Revisá el número');chatAbierto=w;const n=$('#an').value.trim();window._nombre=n;
 if(n){const c=D.chats.find(x=>x.wa_id===w);if(!c||!c.nombre)await api('/chats/'+w+'/nombre',{method:'POST',body:{nombre:n}})}abrirChat(w)}
async function subir(input){await subirDocs([...input.files]);input.value=''}
let subiendo=Promise.resolve();
function subirDocs(files){const p=subiendo.then(()=>subirDocs0(files)).catch(e=>{alert('No se pudo subir el archivo: '+(e.message||e)+'. Probá de nuevo.');$('#subs').lastElementChild?.remove()});subiendo=p.catch(()=>{});return p}
async function subirDocs0(files){const w=chatAbierto;for(const file of files){$('#subs').insertAdjacentHTML('beforeend','<div class="muted">Subiendo '+esc(file.name)+'…</div>');
 const r=await fetch(B+'/api/copiloto/'+w+'/subir',{method:'POST',headers:{authorization:'Bearer '+K,'x-mime':file.type||'image/jpeg'},body:file}).then(x=>x.json());
 if(r.error){alert(r.error);$('#subs').lastElementChild.remove();continue}subidos.push(r);$('#subs').lastElementChild.innerHTML='📎 '+esc(file.name)+' lista'+(r.alertas?.length?' <span class="alerta">⚠️ '+r.alertas.map(esc).join(' · ')+'</span>':'')}}
function pegarDoc(e){const f=[...((e.clipboardData&&e.clipboardData.items)||[])].filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean);e.preventDefault();if(f.length)subirDocs(f);else alert('No hay ninguna imagen copiada. En WhatsApp: clic derecho en la foto → Copiar imagen.')}
async function achicar(file){const u=URL.createObjectURL(file);try{const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});
 const s=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',0.85))}finally{URL.revokeObjectURL(u)}}
async function capArchivos(files){const w=chatAbierto;const box=$('#caps');if(capturas.length===0)box.innerHTML='';
 for(const file of files){if(!file||!file.type.startsWith('image/'))continue;box.insertAdjacentHTML('beforeend','<div>Subiendo captura…</div>');const el=box.lastElementChild;
  try{const blob=await achicar(file);const r=await fetch(B+'/api/copiloto/'+w+'/captura',{method:'POST',headers:{authorization:'Bearer '+K,'x-mime':'image/jpeg'},body:blob}).then(x=>x.json());
   if(r.error)throw new Error(r.error);capturas.push(r);el.textContent='📷 Captura '+capturas.length+' lista'}catch(e){el.remove();alert('No se pudo subir la captura: '+(e.message||e))}}}
async function subirCap(input){await capArchivos([...input.files]);input.value=''}
function pegarCap(e){const f=[...((e.clipboardData&&e.clipboardData.items)||[])].filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean);if(f.length){e.preventDefault();subirDocs(f)}}
async function generar(){const b=$('#gen');b.disabled=true;b.textContent='Esperando que terminen de subir los archivos…';await subiendo;if(!subidos.length&&!$('#tx').value.trim()&&!confirm('No subiste capturas ni escribiste lo que dijo el cliente. ¿Generar igual?')){b.disabled=false;b.textContent='Generar respuesta';return}b.textContent='Pensando…';
 try{const r=await api('/copiloto/'+chatAbierto+'/borrador',{method:'POST',body:{texto:$('#tx').value,docs:subidos,capturas,nombre:window._nombre||undefined}});
  subidos=[];capturas=[];window._nombre='';window._notas=r.notas||'';await abrirChat(chatAbierto);if(r.texto){mostrarEnvio(r.derivado?'Esto lo decidís vos':'Respuesta sugerida (podés editarla)',r.texto,r.wa,chatAbierto)}else if(r.notas){modal('<h3>📝 El asistente te avisa</h3><div class="pre">'+esc(r.notas)+'</div><div class="row"><button class="btn" onclick="cerrar()">Entendido</button></div>')}window._notas=''}
 finally{b.disabled=false;b.textContent='Generar respuesta'}}
function chats(){$('#main').innerHTML='<h2>Conversaciones</h2>'+D.chats.map(c=>{const p=c.pausado_hasta&&c.pausado_hasta>D.ahora;
 return '<div class="card" onclick="abrirChat(\\''+c.wa_id+'\\')"><div style="display:flex;justify-content:space-between"><h3>'+esc(nomC(c))+'</h3><span class="muted">'+f(c.ultimo)+'</span></div>'+
 (p?'<span class="badge warn">Atendés vos</span> ':'<span class="badge ok">Asistente</span> ')+(c.atencion?'<span class="badge bad">'+esc(c.atencion)+'</span>':'')+'</div>'}).join('')}
async function abrirChat(w){chatAbierto=w;V='atender';marcarNav('cli');window._enChat=true;subidos=[];capturas=[];const r=await api('/chats/'+w+'/mensajes');const c=r.chat||{};const p=c.pausado_hasta&&c.pausado_hasta>D.ahora;
 window._cn=c.nombre||'';window._perf=c.perfil;$('#main').innerHTML='<div class="card chead"><button class="btn s mini" style="margin-bottom:6px" onclick="ver(\\'atender\\')">← Conversaciones</button><h3>'+esc(nomC(c,w))+'</h3><div class="muted">+'+esc(w)+' · <a href="https://wa.me/'+w+'">Abrir en WhatsApp</a> · <a href="#" onclick="renombrar();return false">✏️ Cambiar nombre</a> · <a href="#" onclick="renumerar();return false">📱 Cambiar número</a></div>'+
 (D.copiloto?(c.atencion?'<div class="row"><button class="btn s" onclick="chatAccion(\\'reanudar\\')">Marcar resuelto</button></div>':''):'<div class="row">'+(p?'<button class="btn" onclick="chatAccion(\\'reanudar\\')">Que siga el asistente</button>':'<button class="btn s" onclick="chatAccion(\\'pausar\\')">Lo atiendo yo</button>')+'</div>')+'</div>'+
 r.mensajes.map(m=>'<div class="msg '+m.quien+'"><small>'+({cliente:'Cliente',bot:'Asistente',duena:'Enviado',sistema:'Aviso'}[m.quien])+' · '+f(m.ts)+'</small>'+esc(m.texto)+'</div>').join('')+
 ((r.cotizaciones||[]).length?'<div class="card" style="margin-top:10px;border:1px dashed #bbb"><div class="muted" style="font-size:12px">🔒 Solo para vos · desglose de lo cotizado (no se manda al cliente)</div>'+r.cotizaciones.map((c,i)=>'<div style="margin-top:8px'+(i?';opacity:.65':'')+'"><div style="display:flex;justify-content:space-between"><b>'+f(c.desde)+' → '+f(c.hasta)+'</b><b>'+money(c.total)+'</b></div><div class="muted" style="font-size:13px">'+c.dias+' días · '+esc(c.barrio||'sin barrio')+(c.edad!=null?' · '+c.edad+' años':'')+(c.antiguedad!=null?' · libreta '+c.antiguedad:'')+' · '+f(c.ts)+'</div>'+desglose(c.desglose)+'</div>').join('')+'</div>':'')+
 (D.copiloto?'<div class="card" style="margin-top:10px"><label>📎 Capturas de la charla, fotos o PDF del cliente</label><input type="file" accept="image/*,application/pdf" multiple onchange="subir(this)"><div class="muted" style="font-size:13px">Subí todo junto: el asistente reconoce qué es charla y qué es libreta, constancia o comprobante. En la compu también podés pegar con Ctrl+V en el cuadro de abajo.</div><div id="subs"></div>'+
 '<label>Lo que te escribió el cliente (opcional si subiste capturas). Podés agregar una indicación entre corchetes, ej. [ofrecele el Alto]</label><textarea id="tx" rows="4" onpaste="pegarCap(event)"></textarea>'+
 
 '<div class="row"><button class="btn" id="gen" onclick="generar()">Generar respuesta</button></div></div>':
 '<div class="card" style="margin-top:10px"><textarea id="tx" rows="3" placeholder="Escribir como el negocio…"></textarea><div class="row"><button class="btn" onclick="enviar()">Enviar</button></div></div>');scrollTo(0,document.body.scrollHeight)}
async function renumerar(){const n=prompt('Número correcto de WhatsApp (ej. 091 623 937). Se mueve todo el chat, sus reservas y documentos.','');if(!n)return;
 const r=await api('/chats/'+chatAbierto+'/numero',{method:'POST',body:{numero:n}});if(r.error)return;await cargar();abrirChat(r.wa)}
async function renombrar(){const c0=D.chats.find(x=>x.wa_id===chatAbierto)||{wa_id:chatAbierto,nombre:window._cn,perfil:window._perf};const b0=barrioDe(c0);const n=prompt('Nombre | Barrio (ej. Juan Pérez | Pocitos)',(window._cn||'')+(b0?' | '+b0:''));if(n==null)return;
 const r=await api('/chats/'+chatAbierto+'/nombre',{method:'POST',body:{nombre:n}});if(!r.ok)return;
 // Solo cambia el título: lo escrito y los adjuntos quedan como estaban.
 const h=document.querySelector('#main .card h3');let p={};try{p=JSON.parse(window._perf||'{}')}catch(e){}if(r.barrio!=null)p.barrio_vive=r.barrio;window._perf=JSON.stringify(p);window._cn=r.nombre;
 const c=D.chats.find(x=>x.wa_id===chatAbierto);if(c){c.nombre=r.nombre;c.perfil=window._perf}if(h)h.textContent=nomC(c||{wa_id:chatAbierto,nombre:r.nombre,perfil:window._perf})}
async function chatAccion(a){await api('/chats/'+chatAbierto+'/'+a,{method:'POST',body:{}});await cargar();abrirChat(chatAbierto)}
async function enviar(){const t=$('#tx').value.trim();if(!t)return;await api('/chats/'+chatAbierto+'/enviar',{method:'POST',body:{texto:t}});abrirChat(chatAbierto)}
function cotizar(){$('#main').innerHTML='<div class="card">'+L('Edad','Edad del conductor. Hace falta: si es joven paga un extra por día.')+'<input id="ce" type="number">'+L('Años de libreta','Antigüedad de la libreta. Hace falta: si es nueva paga un extra por día.')+'<input id="ca" type="number">'+L('Barrio de entrega',HI.barrio)+'<input id="cb">'+
 L('Desde','Día y hora de entrega. Por defecto 11:30.')+'<div class="row" style="margin:0"><input id="cd" type="date" style="flex:2"><input id="cdh" type="time" value="11:30" style="flex:1"></div>'+
 L('Hasta','Día y hora de devolución. Por defecto '+esc(D.ajustes.horaDevolucion||'08:00')+'.')+'<div class="row" style="margin:0"><input id="ch" type="date" style="flex:2"><input id="chh" type="time" value="'+esc(D.ajustes.horaDevolucion||'08:00')+'" style="flex:1"></div>'+
 '<div class="row"><button class="btn" onclick="cot()">Calcular precio</button></div></div><div id="cr"></div>'+sec('hist','Últimas cotizaciones','<div id="hist" class="muted">Cargando…</div>')+sec('cweb','Contactos web','<div id="cweb" class="muted">Cargando…</div>',false)+sec('visitas','Visitas a la web y al arbolito','<div id="visitas" class="muted">Cargando…</div>',false);
 const t0=ms(D.ahora.slice(0,10)+'T00:00');$('#cd').value=iso(new Date(t0+864e5));$('#ch').value=iso(new Date(t0+4*864e5));historial();contactosWeb();visitas()}
function desglose(c){if(!c)return '';if(c.promo)return '<div class="dsgw"><div class="dsg"><span>🎉 Promo '+esc(c.promo)+' (precio total, incluye envío)</span><b>'+money(c.alquiler)+'</b></div>'+(c.extraJoven?'<div class="dsg"><span>Extra edad / libreta nueva</span><b>'+money(c.extraJoven)+'</b></div>':'')+'</div>';const esp=c.diasEspeciales||0,fin=c.diasFinde||0,norm=c.dias-esp-fin,pf=c.precioFinde||0;const fila=(a,b)=>'<div class="dsg"><span>'+a+'</span><b>'+b+'</b></div>';
 const dd=n=>n+' día'+(n>1?'s':'');const partes=[norm?dd(norm)+(fin?' lun-jue':'')+' × '+money(c.precioDia):'',fin?dd(fin)+' vie-dom/feriado × '+money(pf):'',esp?dd(esp)+' de fiesta × '+money((c.alquiler-norm*c.precioDia-fin*pf)/esp):''].filter(Boolean);
 return '<div class="dsgw">'+fila('Alquiler: '+partes.join(' + '),money(c.alquiler))+
 fila('Envío'+(c.envio?(c.envioGratisPosible?' (7+ días, pero el barrio no está en la lista de cerca: Más → Ajustes → Barrios cerca de Pocitos)':''):' (gratis)'),money(c.envio))+(c.recargo?fila('Barrio lejos',money(c.recargo)):'')+
 (c.extraJoven?fila('Extra edad / libreta nueva: '+c.dias+' × '+money(c.extraJoven/c.dias),money(c.extraJoven)):'')+(c.descuento?fila('Descuento alquiler largo ('+c.descuentoPct+'%)','−'+money(c.descuento)):'')+
 (c.diasReales<c.dias?'<div class="muted" style="font-size:13px">Usa '+c.diasReales+' día'+(c.diasReales>1?'s':'')+'; se cobra el mínimo de '+c.dias+'.</div>':'')+'</div>'}
async function visitas(){const r=await api('/visitas?dias=30');const d={};(r.porDia||[]).forEach(x=>{(d[x.dia]=d[x.dia]||{})[x.sitio+'_'+x.evento]=x.n});
 const dias=Object.keys(d).sort().reverse();const tot=k=>dias.reduce((a,x)=>a+(d[x][k]||0),0);const n=v=>v||0;
 const FU={wa:'WhatsApp',ig:'Instagram',fb:'Facebook',tt:'TikTok',arbol:'Desde el arbolito',web:'Desde la web',directo:'Directo / sin marca',otro:'Otro'};
 const fu=s=>(r.porFuente||[]).filter(x=>x.sitio===s).map(x=>esc(FU[x.fuente]||x.fuente)+' '+x.n).join(' · ')||'—';
 const th='style="text-align:right;padding:4px 6px"';
 $('#visitas').innerHTML=dias.length?'<div class="muted" style="font-size:13px">Personas distintas por día (una persona que entra varias veces el mismo día cuenta una vez). Últimos 30 días.</div>'+
 '<div class="card"><b>Web</b>: '+tot('web_visita')+' visitas · '+tot('web_cotizo')+' cotizaron · '+tot('web_whatsapp')+' mandaron WhatsApp<div class="muted" style="font-size:13px">De dónde: '+fu('web')+'</div></div>'+
 '<div class="card"><b>Arbolito</b>: '+tot('arbol_visita')+' visitas · '+tot('arbol_regalo')+' dejaron regalo<div class="muted" style="font-size:13px">De dónde: '+fu('arbol')+'</div></div>'+
 '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th style="text-align:left;padding:4px 6px">Día</th><th '+th+'>Web</th><th '+th+'>Cotizaron</th><th '+th+'>WhatsApp</th><th '+th+'>Arbolito</th><th '+th+'>Regalos</th></tr>'+
 dias.map(x=>'<tr style="border-top:1px solid #eee"><td style="padding:4px 6px">'+f(x+'T12:00').split(' ').slice(0,2).join(' ')+'</td><td '+th+'>'+n(d[x].web_visita)+'</td><td '+th+'>'+n(d[x].web_cotizo)+'</td><td '+th+'>'+n(d[x].web_whatsapp)+'</td><td '+th+'>'+n(d[x].arbol_visita)+'</td><td '+th+'>'+n(d[x].arbol_regalo)+'</td></tr>').join('')+'</table></div>'+
 '<div class="muted" style="font-size:12px;margin-top:6px">Para saber de dónde vienen, compartí los links con una marca: ?de=wa (WhatsApp), ?de=ig (Instagram), ?de=fb (Facebook), ?de=tt (TikTok). Ej.: navidad.donandresrentacar.com/?de=wa</div>'
 :'Todavía no hay visitas anotadas.'}
const AYUDA_CWEB='Cada persona que pidió precio en la web aparece una sola vez, con su WhatsApp. Abajo, en «Todo lo que consultó», está cada consulta con la fecha y hora, las fechas que pidió, edad, libreta, barrio, el precio que le salió, y desde qué equipo y zona entró.';
const AYUDA_BOTONES='<b>Reservó / No reservó</b>: si ese número tiene alguna reserva (que no esté cancelada).<br><b>Marcar BAJA</b>: usalo cuando el cliente te pide que no le escribas más. Queda en gris y no sale en la planilla para promos. No borra nada.<br><b>Quitar baja</b>: deshace la BAJA; vuelve a salir en la planilla.<br><b>Borrar</b>: lo saca de esta lista para siempre (las reservas y cotizaciones no se borran).';
async function contactosWeb(){const r=await api('/contactos-web');const l=r.contactos||[];window._cweb=l;
 const pend=l.filter(c=>!c.reservas&&!c.baja).length;
 $('#cweb').innerHTML=l.length?'<div class="muted" style="font-size:13px">Cotizaron en donandresrentacar.com y aceptaron que les escribamos por WhatsApp. '+l.length+' en total · '+pend+' sin reservar y sin baja.'+I(AYUDA_CWEB)+'</div><div class="row"><button class="btn" onclick="bajarContactos()">Descargar planilla de los que no reservaron</button></div>'+I('Baja una planilla (se abre con Excel) con los que cotizaron y <b>no</b> reservaron, sin los que tienen BAJA. Sirve para mandarles una promo por WhatsApp. Trae el número, el nombre, todo lo que consultaron, el equipo y la zona.')+
 l.map((c,k)=>{let u={};try{u=JSON.parse(c.ultima_cotizacion||'{}')}catch(e){}
  return '<div class="card"'+(c.baja?' style="opacity:.55"':'')+'><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(c.nombre||'Sin nombre')+'</b><a href="https://wa.me/'+esc(c.wa)+'" target="_blank" rel="noopener">+'+esc(c.wa)+'</a></div>'+
  '<div class="muted" style="font-size:13px">'+c.consultas+' consulta'+(c.consultas>1?'s':'')+' · última '+f(c.ultima)+(u.desde?' · cotizó '+f(u.desde)+' → '+f(u.hasta)+(u.barrio?' en '+esc(u.barrio):''):'')+'</div>'+
  ((c.historial||[]).length?'<details style="margin-top:4px"'+((c.historial||[]).length<=6?' open':'')+'><summary class="muted" style="font-size:13px;cursor:pointer">Todo lo que consultó ('+c.historial.length+')</summary><div style="font-size:13px;margin-top:4px">'+
   c.historial.map(h=>'<div style="border-top:1px solid #eee;padding:3px 0">'+f(h.desde)+' → '+f(h.hasta)+' · '+h.dias+' días · '+esc(h.barrio||'sin barrio')+' · '+(h.edad??'?')+' años · libreta '+(h.antiguedad??'?')+(h.nombre?' · puso «'+esc(h.nombre)+'»':'')+(h.modelo?' · '+esc(h.modelo):'')+' · <b>'+money(h.total)+'</b> <span class="muted">· '+({web:'web',whatsapp:'WhatsApp',panel:'panel'}[h.origen]||'')+' '+f(h.ts)+'</span>'+
   (h.ip||h.dispositivo?'<div class="muted" style="font-size:12px">'+esc([h.dispositivo,[h.navegador,h.sistema].filter(Boolean).join(' en '),h.pantalla?'pantalla '+h.pantalla:'',h.lugar,h.red,h.ip?'IP '+h.ip:'',h.idioma,h.fuente&&h.fuente!=='directo'?'vino de '+h.fuente:''].filter(Boolean).join(' · '))+'</div>':'')+'</div>').join('')+'</div></details>':'')+
  '<div class="row" style="margin-top:6px">'+(c.reservas?'<span class="badge ok">Reservó</span>':'<span class="badge">No reservó</span>')+(c.baja?' <span class="badge bad">BAJA '+f(c.baja)+'</span>':'')+
  ' <button class="btn s" onclick="accionContacto('+k+','+(c.baja?1:0)+')">'+(c.baja?'Quitar baja':'Marcar BAJA')+'</button>'+
  ' <button class="btn s" onclick="accionContacto('+k+',2)">Borrar</button>'+I(AYUDA_BOTONES)+'</div></div>'}).join(''):'Todavía nadie cotizó en la web.'}
async function accionContacto(k,n){const c=window._cweb[k],a=['baja','alta','borrar'][n];if(n===2&&!confirm('¿Borrar a '+(c.nombre||'+'+c.wa)+' de la lista?'))return;await api('/contactos-web/'+c.wa+'/'+a,{method:'POST',body:{}});contactosWeb()}
function bajarContactos(){const l=(window._cweb||[]).filter(c=>!c.reservas&&!c.baja);const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
 const filas=[['WhatsApp','Nombre','Consultas','Primera','Última','Barrio','Desde','Hasta','Aceptó','Todo lo que consultó','Dispositivo','Navegador','IP','Lugar']].concat(l.map(c=>{let u={};try{u=JSON.parse(c.ultima_cotizacion||'{}')}catch(e){}return ['+'+c.wa,c.nombre,c.consultas,c.primera,c.ultima,u.barrio,u.desde,u.hasta,c.acepta,(c.historial||[]).map(h=>(h.desde||'').slice(0,10)+' a '+(h.hasta||'').slice(0,10)+' '+(h.barrio||'')+(h.modelo?' '+h.modelo:'')+' $'+h.total).join(' | '),...['dispositivo','navegador','ip','lugar'].map(k=>((c.historial||[]).find(h=>h[k])||{})[k])]}));
 const b=new Blob(['\\ufeff'+filas.map(r=>r.map(q).join(';')).join('\\r\\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='contactos-web-'+D.ahora.slice(0,10)+'.csv';a.click()}
async function historial(){const r=await api('/cotizaciones');const l=r.cotizaciones||[];
 $('#hist').innerHTML=l.length?l.map((c,i)=>'<div class="card" style="cursor:pointer" onclick="repetir('+i+')"><div style="display:flex;justify-content:space-between"><b>'+f(c.desde)+' → '+f(c.hasta)+'</b><b>'+money(c.total)+'</b></div><div class="muted">'+c.dias+' días · '+esc(c.barrio||'sin barrio')+' · '+(c.edad??'?')+' años · libreta '+(c.antiguedad??'?')+' · '+esc(c.quien)+' · '+f(c.ts)+'</div>'+desglose(c.desglose)+'</div>').join(''):'Todavía no hay cotizaciones. Completá los datos de arriba y tocá Cotizar.';window._hist=l}
function repetir(i){const c=window._hist[i];$('#ce').value=c.edad??'';$('#ca').value=c.antiguedad??'';$('#cb').value=c.barrio||'';$('#cd').value=c.desde.slice(0,10);$('#cdh').value=c.desde.slice(11,16);$('#ch').value=c.hasta.slice(0,10);$('#chh').value=c.hasta.slice(11,16);scrollTo(0,0)}
async function cot(){if(!$('#cd').value||!$('#ch').value)return alert('Elegí las dos fechas');
 const r=await api('/cotizar',{method:'POST',body:{edad:$('#ce').value,antiguedad:$('#ca').value,barrio:$('#cb').value,desde:$('#cd').value+'T'+($('#cdh').value||'11:30'),hasta:$('#ch').value+'T'+($('#chh').value||'08:00')}});if(r.error)return;
 $('#cr').innerHTML='<div class="card"><h3>'+money(r.total)+' · '+r.dias+' días</h3>'+(r.aviso?'<div class="alerta">'+esc(r.aviso)+'</div>':'')+desglose(r)+'<div class="pre">'+esc(r.texto)+'</div><div class="row"><button class="btn s" onclick="navigator.clipboard.writeText('+esc(JSON.stringify(r.texto))+')">Copiar</button></div>'+
 r.disponibilidad.map(d=>'<div class="muted">'+esc(d.nombre)+': '+(d.libres.length?'<span class="badge ok">'+d.libres.length+' libre(s)</span>':'<span class="badge bad">ocupado</span>')+'</div>').join('')+'</div>';historial()}
function verReserva(id){if(CALG)calAmpliar(false);const r=D.reservas.find(x=>x.id===id);if(!r)return alert('No la encuentro; recargá la página.');
 const v=(k)=>esc(r[k]??'');
 $('#main').innerHTML='<div class="barra"><button class="btn s" style="margin-left:0" onclick="ver(V)">← Volver</button><button class="btn s" onclick="copiarTexto(window._rid)">📋 Reserva para el cliente</button></div>'+pasoHTML(r)+tarjeta(r,'')+
 sec('cobrar','💳 Cobrar',cobrar(r),false)+sec('rpeajes','🛣️ Peajes, km y radares (GPS)',peajesHTML(r),false)+sec('rpago','💵 Pagos',pagosHTML(r),false)+
 sec('reditar','✏️ Editar','<div class="card">'+L('Auto',HI.auto)+'<select id="ea">'+D.autos.map(a=>'<option value="'+a.id+'"'+(a.id===r.auto_id?' selected':'')+'>'+esc(a.nombre)+'</option>').join('')+'</select>'+
 L('Desde',HI.desde)+'<input id="ed" type="datetime-local" value="'+v('inicio')+'">'+L('Hasta',HI.hasta)+'<input id="eh" type="datetime-local" value="'+v('fin')+'">'+
 L('Nombre',HI.nombre)+'<input id="en" value="'+v('nombre')+'">'+L('Teléfonos',HI.tel)+'<textarea id="et" rows="3" placeholder="091 623 937 José&#10;099 123 456 Marta (esposa)">'+esc(r.telefono||r.wa_id||'')+'</textarea>'+
 L('Edad',HI.edad)+'<input id="eed" type="number" value="'+v('edad')+'">'+libCampos('e',r)+adicCampos('e',r)+L('Dirección',HI.dir)+'<input id="edir" value="'+v('direccion')+'">'+L('Barrio',HI.barrio)+'<input id="eb" value="'+v('barrio')+'">'+
 L('Total (vacío = recalcular)',HI.total)+'<input id="etot" type="number" value="'+v('total')+'">'+L('Notas',HI.notas)+'<textarea id="eno" rows="3">'+v('notas')+'</textarea>'+
 '<div class="row"><button class="btn" onclick="guardarReserva(window._rid)">Guardar cambios</button><button class="btn s" onclick="copiarTexto(window._rid)">Copiar texto</button></div></div>',false)+
 (ACT.includes(r.estado)?'<div class="row" style="margin:14px 0"><button class="btn r" onclick="cancelarVer(window._rid)">Cancelar reserva</button></div>':'');window._rid=id;window._enChat=true;scrollTo(0,0);cargarQR()}
async function cancelarVer(id){if(!confirm('¿Cancelar esta reserva y liberar el auto?'))return;await api('/reservas/'+id+'/cancelar',{method:'POST',body:{}});await cargar();ver('reservas')}
const hr=s=>String(+s.slice(0,2))+(s.slice(3,5)==='00'?'':':'+s.slice(3,5))+'hr';
// El paso en que está la reserva, con un solo botón grande para lo que hay que hacer ahora.
function pasoHTML(r){const q="'"+r.id+"'",fal=Math.max(0,debe(r)-(r.pagado||0)),fh=s=>f(s).slice(0,-5)+hr(s.slice(11,16));
 const B=(t,fn,c)=>'<button class="btn '+(c||'s')+'" onclick="'+fn+'">'+t+'</button>',big=(t,fn)=>'<button class="btn big" onclick="'+fn+'">'+t+'</button>';
 const card=(tit,sub,lin,main,extra)=>'<div class="card paso"><h3>'+tit+'</h3>'+(sub?'<div class="muted">'+sub+'</div>':'')+(lin?'<div class="pasos">'+lin+'</div>':'')+main+(extra?'<div class="row">'+extra+'</div>':'')+'</div>';
 const e=r.estado,lado=(a,b)=>'<div><span>'+a+'</span>'+(b||'')+'</div>';
 if(e==='pendiente_aprobacion')return card('Paso: aprobar la reserva','Revisá los datos y los documentos de abajo.','',big('✅ Aprobar y enviar al cliente','ap('+q+')'),B('Rechazar','rech('+q+')','r'));
 if(e==='pendiente_docs')return card('Paso: esperando documentos','Falta: '+esc((r.faltan||[]).join('; ')||'documentos'),'',big('✅ Aprobar igual','ap('+q+',1)'),B('Descartar','cancelar('+q+')'));
 if(e==='pendiente_sena')return card('Paso: esperando la seña','Cuando veas la transferencia, tocá el botón.','',big('💵 Llegó la seña','sena('+q+')'),B('Confirmar sin seña','sinSena('+q+')')+B('Liberar auto','cancelar('+q+')'));
 if(e==='vencida')return card('La seña venció y el auto se liberó','Si pagó igual, se vuelve a reservar (si el auto sigue libre).','',big('💵 Pagó igual','sena('+q+')'),B('Descartar','cancelar('+q+')'));
 if(e!=='confirmada')return '';
 const cob=fal?lado('Falta cobrar <b>'+money(fal)+'</b>',B('💳 Cobrar','irCobrar()','s mini')):lado('✓ Pagó todo');
 const diaIni=r.inicio.slice(0,10)===D.ahora.slice(0,10);
 if(!r.entregado&&(D.ahora<r.inicio||diaIni)){const docs=/class="alerta"/.test(alertas(r))||(r.faltan&&r.faltan.length)?'⚠️ Revisá los documentos':'✓ Documentos';
  const yaEnt=diaIni||D.ahora>=r.inicio;
  return card('🚗 Entregar el auto · '+fh(r.inicio),esc([auto(r.auto_id),r.direccion,r.barrio].filter(Boolean).join(' · ')),lado(docs)+cob+lado('Reserva para el cliente',B('📋 Ver','copiarTexto('+q+')','s mini')),fal?big('💳 Cobrar '+money(fal),'irCobrar()'):yaEnt?big('✓ Ya lo entregué','marca('+q+',\\'entregado\\')'):big('📋 Mandar la reserva al cliente','copiarTexto('+q+')'),fal&&yaEnt?B('✓ Ya lo entregué','marca('+q+',\\'entregado\\')'):'')}
 const pj=r.peajes_det?lado('✓ Peajes y km: '+(r.peajes?money(r.peajes):'sin peajes'),B('Ver','abrirSec(\\'rpeajes\\')','s mini')):lado('Peajes y km',D.wialon?B('🔎 Buscar','recibir('+q+')','s mini'):'<span class="muted">Conectá el GPS en Más → Ajustes</span>');
 const lin=pj+cob+lado('Mensaje de gracias',B('💬 Mandar','gracias('+q+')','s mini')),termino=D.ahora>=r.fin||r.fin.slice(0,10)===D.ahora.slice(0,10);
 const main=!r.peajes_det&&D.wialon?big('🔑 Recibir auto: buscar peajes, km y radares','recibir('+q+')'):fal?big('💳 Cobrar '+money(fal),'irCobrar()'):big('💬 Mandar gracias','gracias('+q+')');
 const ent=r.entregado?lado('✓ Entregado · '+fh(r.entregado),B('Deshacer','marca('+q+',\\'entregado\\',1)','s mini')):'';
 const rec=r.recibido?lado('✓ Auto recibido · '+fh(r.recibido),B('Deshacer','marca('+q+',\\'recibido\\',1)','s mini')):'';
 const atr=!r.recibido&&D.ahora.slice(0,10)>r.fin.slice(0,10);
 const tit=r.recibido?(r.peajes_det&&!fal?'✓ Alquiler terminado':'✓ Auto recibido · '+fh(r.recibido)):'🔑 '+(atr?'Atrasado: no devolvió el auto':termino?'Recibir el auto':'En alquiler')+' · devuelve '+fh(r.fin);
 return card(tit,esc([auto(r.auto_id),r.direccion,r.barrio].filter(Boolean).join(' · ')),ent+rec+lin,main,(r.recibido?'':B('➕ Extender','extender('+q+')'))+(termino&&!r.recibido?B('✓ Ya lo recibí','marca('+q+',\\'recibido\\')'):''))}
function extender(id){const r=D.reservas.find(x=>x.id===id)||{};window._ext={id,dias:0};
 modal('<h3>➕ Extender el alquiler</h3><div class="muted">Hoy devuelve el '+f(r.fin)+'. ¿Cuántos días más?</div><div class="row">'+[1,2,3].map(n=>'<button class="btn s" id="ext'+n+'" onclick="extDias('+n+')">'+n+' día'+(n>1?'s':'')+'</button>').join('')+
  '<input id="extn" type="number" min="1" max="60" placeholder="Otro" oninput="this.value&&extDias(+this.value,1)" style="margin:0"></div><div id="extres"></div><div class="row"><button class="btn" id="extok" onclick="extGuardar()" disabled>Extender</button><button class="btn s" onclick="cerrar()">Cancelar</button></div>')}
async function extDias(n,otro){if(!(n>=1))return;window._ext.dias=n;[1,2,3].forEach(k=>{const b=$('#ext'+k);if(b)b.className='btn '+(k===n&&!otro?'':'s')});if(!otro)$('#extn').value='';
 const x=await api('/reservas/'+window._ext.id+'/extender',{method:'POST',body:{dias:n,preview:true}});if(x.error){$('#extres').innerHTML='<div class="alerta">'+esc(x.error)+'</div>';return}
 $('#extres').innerHTML='<div class="pasos"><div class="dsg"><span>Nueva devolución</span><b>'+f(x.nuevoFin)+'</b></div><div class="dsg"><span>'+n+' día'+(n>1?'s':'')+' de alquiler</span><b>'+money(x.alquiler)+'</b></div>'+(x.extraJoven?'<div class="dsg"><span>Extra conductor joven o libreta nueva</span><b>'+money(x.extraJoven)+'</b></div>':'')+'<div class="dsg"><span>Total de la reserva ahora</span><b>'+money(x.totalActual)+'</b></div></div>'+
  (x.problema?'<div class="alerta">⚠️ '+esc(x.problema)+'</div>':'')+(x.choca?'<div class="alerta">⛔ '+esc(x.choca)+'</div>':'')+
  L('A cobrar por la extensión','Lo que calcula el sistema. Podés cambiarlo si le ofreciste otro precio: se suma al total y a lo que falta cobrar.')+'<input id="extm" type="number" value="'+x.sugerido+'" oninput="extTot()"><div class="muted" id="exttot"></div>';
 window._ext.tot=x.totalActual;extTot();$('#extok').disabled=!!x.choca}
function extTot(){const m=+$('#extm').value||0;$('#exttot').textContent='El total queda en '+money(window._ext.tot+m)+'.'}
async function extGuardar(){const e=window._ext;if(!e.dias)return;const m=$('#extm').value;const r=await api('/reservas/'+e.id+'/extender',{method:'POST',body:{dias:e.dias,monto:m===''?'':+m}});if(r.error)return alert(r.error);
 cerrar();await cargar();verReserva(e.id);toast('Extendido '+e.dias+' día'+(e.dias>1?'s':'')+' ✓')}
async function marca(id,tipo,deshacer){const r=await api('/reservas/'+id+'/marca',{method:'POST',body:{tipo,deshacer:!!deshacer}});if(r.error)return alert(r.error);
 await cargar();verReserva(id);if(!deshacer)toast(tipo==='entregado'?'Marcado como entregado ✓':'Marcado como recibido ✓',async()=>{await api('/reservas/'+id+'/marca',{method:'POST',body:{tipo,deshacer:true}});await cargar();verReserva(id)})}
function gracias(id){const r=D.reservas.find(x=>x.id===id)||{},n=(r.nombre||'').trim().split(' ')[0];
 mostrarEnvio('Mensaje de gracias (podés cambiarlo)','Hola'+(n?' '+n:'')+', gracias por alquilar con '+(D.ajustes.negocio||'Don Andrés Rent a Car')+'. Esperamos que haya andado todo bien. Cuando necesites un auto de nuevo, escribinos a este número '+(D.ajustes.telefono||'098 098 098')+'. Andrés',true,r.wa_id)}
function peajesHTML(r){return '<div class="card">'+(r.peajes?'<div style="display:flex;justify-content:space-between;align-items:center"><span>Peajes sumados a <b>Falta cobrar</b></span><b>'+money(r.peajes)+'</b></div>'+(r.peajes_det?'<div class="pre" style="margin-top:6px;font-size:13px">'+esc(r.peajes_det)+'</div>':'')+'<div class="row"><button class="btn s" onclick="irCobrar()">💳 Ir a cobrar</button><button class="btn r" onclick="quitarPeajes(window._rid)">Quitar de lo que falta cobrar</button></div>':'<div class="muted">Busca en el GPS del auto los km recorridos y todas las pasadas por peajes entre el inicio y el fin del contrato, con día, hora, ruta y km, y si pasó por un radar fijo más rápido de lo permitido.</div>')+
 (D.wialon?'<div class="row"><button class="btn s" onclick="buscarPeajes(window._rid)">🔎 Buscar peajes, km y radares en el GPS</button></div>':'<div class="hint">Para buscar peajes, conectá el GPS en Más → Ajustes → GPS (una sola vez).</div>')+'<div id="pjres"></div></div>'}
async function buscarPeajes(id){const el=$('#pjres');el.innerHTML='<div class="muted" style="margin-top:8px">Buscando en el GPS… puede tardar unos segundos.</div>';
 let j;try{j=await api('/reservas/'+id+'/peajes')}catch(e){el.innerHTML='';return}if(j.error){el.innerHTML='<div class="alerta">'+esc(j.error)+'</div>';return}
 const P=j.pasadas||[],pr=D.ajustes.precioPeaje||0,tot=P.length*pr;window._pj={id,P,tot,km:j.km,desde:j.desde,hasta:j.hasta};
 el.innerHTML='<div class="kpi" style="grid-template-columns:1fr 1fr;margin-top:10px"><div><small>Km recorridos</small><b>'+(j.km!=null?j.km.toLocaleString('es-UY')+' km':'sin datos')+'</b></div><div><small>Peajes</small><b>'+P.length+'</b></div></div><div class="muted">Contrato: '+f(j.desde).slice(0,-5)+hr(j.desde.slice(11,16))+' → '+f(j.hasta).slice(0,-5)+hr(j.hasta.slice(11,16))+(j.hastaAhora?' (todavía en curso: cuenta hasta ahora)':'')+'</div>'+'<h3 style="margin-top:12px">'+(P.length?P.length+' pasada'+(P.length>1?'s':'')+' · '+money(tot):'No pasó por ningún peaje')+'</h3>'+P.map((x,i)=>'<div class="fila" style="cursor:default"><span class="hora">'+(i+1)+'</span><span style="flex:1;min-width:0"><b>'+esc(x.peaje)+'</b> · Ruta '+esc(x.ruta)+' km '+esc(x.km)+'<br><span class="muted">'+f(x.ts).slice(0,-5)+hr(x.ts.slice(11,16))+' · <a target="_blank" rel="noopener" href="https://www.google.com/maps?q='+x.gps.lat+','+x.gps.lon+'">📍 punto del GPS</a> '+esc(x.gps.ts.slice(11))+(x.gps.v!=null?' a '+x.gps.v+' km/h':'')+'</span></span></div>').join('')+
 radaresHTML(j)+'<div class="muted" style="margin-top:6px">'+(j.gps&&j.gps.total>1?'GPS leídos: '+j.gps.leidos+' de '+j.gps.total+(j.gps.leidos<j.gps.total?' (uno no respondió)':' (se juntan las pasadas de los dos)')+' · ':'')+'Revisados '+j.peajesConocidos+' peajes de todo el país · '+money(pr)+' cada pasada.</div>'+
 '<div class="hint">El botón de abajo <b>no cobra</b>: suma los peajes a lo que el cliente tiene que pagar (lo ves en Cobrar). El pago lo anotás en Pagos cuando te paga.</div><div class="row"><button class="btn" onclick="guardarPeajes()">'+(P.length?'➕ Sumar '+money(tot)+' a lo que falta cobrar':'💾 Guardar: sin peajes')+'</button>'+(P.length?'<button class="btn s" onclick="textoPeajes()">📋 Detalle para el cliente</button>':'')+'</div>'}
function radaresHTML(j){const R=j.radares||[];return '<h3 style="margin-top:12px">📸 '+(R.length?R.length+' radar'+(R.length>1?'es':'')+' por encima de la máxima · posible multa':'Radares: no pasó más de 10 km/h por encima de la máxima en ninguno')+'</h3>'+R.map(x=>'<div class="fila" style="cursor:default"><span class="hora">⚠️</span><span style="flex:1;min-width:0"><b>'+x.v+' km/h</b> donde la máxima es '+x.max+(x.origen==='calle'?' (límite de la calle)':x.origen==='general'?' (límite general)':'')+'<br>'+esc(x.lugar)+'<br><span class="muted">'+f(x.ts).slice(0,-5)+hr(x.ts.slice(11,16))+' · <a target="_blank" rel="noopener" href="https://www.google.com/maps?q='+x.gps.lat+','+x.gps.lon+'">📍 punto del GPS</a></span></span></div>').join('')+'<div class="muted">Revisados '+(j.radaresConocidos||0)+' radares fijos. Avisa solo si pasó a más de la máxima +10 km/h. La velocidad del GPS es aproximada y los radares móviles no se pueden saber: es un aviso, la multa la confirma la intendencia o el MTOP.</div>'}
function detPeajes(){return window._pj.P.map((x,i)=>(i+1)+'. '+f(x.ts).slice(0,-5)+hr(x.ts.slice(11,16))+' – Peaje '+x.peaje+' (Ruta '+x.ruta+' km '+x.km+')').join('\\n')}
async function guardarPeajes(){const p=window._pj,r0=D.reservas.find(x=>x.id===p.id)||{},prev={monto:r0.peajes||0,det:r0.peajes_det||''};await api('/reservas/'+p.id+'/peajes',{method:'POST',body:{monto:p.tot,det:detPeajes()+'\\n\\nKm recorridos: '+(p.km!=null?p.km:'-')}});await cargar();verReserva(p.id);if(p.tot)irCobrar();
 toast(p.tot?'Peajes sumados a lo que falta cobrar ✓':'Guardado: sin peajes ✓',async()=>{await api('/reservas/'+p.id+'/peajes',{method:'POST',body:prev});await cargar();verReserva(p.id)})}
function abrirSec(s){const h=document.querySelector('h2[data-s='+s+']'),d=document.getElementById('s_'+s);if(!h)return;if(d&&d.classList.contains('hidden'))plegar(h);h.scrollIntoView({behavior:'smooth'})}
function irCobrar(){abrirSec('cobrar')}
function irPagos(){abrirSec('rpago')}
function recibir(id){abrirSec('rpeajes');buscarPeajes(id)}
async function quitarPeajes(id){const r0=D.reservas.find(x=>x.id===id)||{},prev={monto:r0.peajes||0,det:r0.peajes_det||''};await api('/reservas/'+id+'/peajes',{method:'POST',body:{monto:0,det:''}});await cargar();verReserva(id);toast('Peajes quitados',async()=>{await api('/reservas/'+id+'/peajes',{method:'POST',body:prev});await cargar();verReserva(id)})}
function textoPeajes(){const p=window._pj,r=D.reservas.find(x=>x.id===p.id)||{},w=String(r.wa_id||'').replace(/\\D/g,''),pr=D.ajustes.precioPeaje||0;
 window._txr='Hola'+(r.nombre?' '+r.nombre.split(' ')[0]:'')+', estos son los peajes que registró el GPS del auto durante el alquiler:\\n\\n'+detPeajes()+'\\n\\nKm recorridos: '+(p.km!=null?p.km.toLocaleString('es-UY'):'-')+' (del '+f(p.desde).slice(0,-5)+hr(p.desde.slice(11,16))+' al '+f(p.hasta).slice(0,-5)+hr(p.hasta.slice(11,16))+')\\nTotal peajes: '+p.P.length+' pasada'+(p.P.length>1?'s':'')+' × '+money(pr)+' = *'+money(p.tot)+'*\\nSe pagan con la devolución, en efectivo o por transferencia.';
 modal('<h3>Peajes para el cliente</h3><textarea id="txr" rows="14" style="width:100%">'+esc(window._txr)+'</textarea><div class="row"><button class="btn s" onclick="copiarTxr()">📋 Copiar</button>'+(w?'<a class="btn" style="text-align:center;text-decoration:none" target="_blank" href="https://wa.me/'+w+'?text='+encodeURIComponent(window._txr)+'">💬 Abrir WhatsApp</a>':'')+'</div>')}
function conectarWialon(){location.href='https://hosting.wialon.com/login.html?client_id='+encodeURIComponent('Panel Don Andrés')+'&access_type=-1&activation_time=0&duration=0&flags=1&response_type=token&lang=es&redirect_uri='+encodeURIComponent(location.origin+B+'/panel')}
const MEDIOS=['Efectivo','Transferencia','Mercado Pago','Stripe','Otro'];
function pagosHTML(r){const P=r.pagos||[],falta=Math.max(0,debe(r)-(r.pagado||0));
 return '<div class="card">'+(P.length?P.map(p=>'<div class="fila"><span style="flex:1;min-width:0"><b>'+esc(p.medio||'Pago')+'</b> '+money(p.monto+(p.recargo||0))+(p.recargo?' <span class="muted">(recargo '+money(p.recargo)+')</span>':'')+'<br><span class="muted">'+f(p.fecha)+(p.nota?' · '+esc(p.nota):'')+'</span></span><button class="btn s" style="width:auto" onclick="quitarPago(\\''+p.id+'\\')">Quitar</button></div>').join(''):'')+
 '<div style="display:flex;justify-content:space-between;margin:6px 0"><span>Cobrado para la reserva</span><b>'+money(r.pagado||0)+' de '+money(debe(r))+'</b></div>'+(r.peajes?'<div class="muted" style="margin:-4px 0 6px">Incluye '+money(r.peajes)+' de peajes</div>':'')+(falta?'<div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>Falta</span><b style="color:var(--warn)">'+money(falta)+'</b></div>':'<div class="muted">✓ Pagó todo</div>')+
 '<h3 style="margin-top:12px">Agregar pago</h3><div class="row" style="margin:0;gap:8px"><div style="flex:1">'+L('Pagó','Lo que te dio el cliente por este medio, con el recargo incluido.')+'<input id="pgm" type="number" placeholder="'+(falta||'')+'" oninput="sugerirRecargo(1)"></div><div style="flex:1">'+L('Medio')+'<select id="pgmed" onchange="sugerirRecargo(1)">'+MEDIOS.map(x=>'<option>'+x+'</option>').join('')+'</select></div></div>'+
 L('Recargo incluido','Lo que le cobraste de más (comisión y cuotas de Mercado Pago). No cuenta para el precio de la reserva; en Cuentas va aparte. Con Mercado Pago se calcula solo (10%); cambialo si cobraste otro.')+'<input id="pgr" type="number" placeholder="0" oninput="this.dataset.mano=1">'+L('Nota')+'<input id="pgn" placeholder="Ej: seña, en la entrega, 3 cuotas">'+
 '<div class="row"><button class="btn" onclick="agregarPago(window._rid)">Agregar pago</button>'+(falta?'<button class="btn s" onclick="$(\\'#pgm\\').value='+falta+';sugerirRecargo(1)">Lo que falta ('+money(falta)+')</button>':'')+'</div></div>'}
function sugerirRecargo(){const e=$('#pgr');if(e.dataset.mano)return;const m=+$('#pgm').value||0;e.value=$('#pgmed').value==='Mercado Pago'&&m?Math.round(m-m/1.1):''}
async function agregarPago(id){const r=await api('/reservas/'+id+'/pagos',{method:'POST',body:{monto:$('#pgm').value,medio:$('#pgmed').value,recargo:$('#pgr').value||0,nota:$('#pgn').value}});if(r.ok){await cargar();verReserva(id);toast('Pago guardado ✓',r.id?async()=>{await api('/pagos/'+r.id,{method:'DELETE'});await cargar();verReserva(id)}:null)}else alert(r.error||'No se pudo guardar')}
async function quitarPago(pid){if(!confirm('¿Quitar este pago?'))return;const r=await api('/pagos/'+pid,{method:'DELETE'});if(r.ok){await cargar();verReserva(window._rid);toast('Pago quitado')}else alert(r.error||'No se pudo')}
function pagoTodo(id){const r=D.reservas.find(x=>x.id===id);$('#pm').value=r.total;guardarPago(id)}
async function guardarPago(id){const r=await api('/reservas/'+id+'/pago',{method:'POST',body:{monto:$('#pm').value||0,nota:$('#pn').value}});if(r.ok){await cargar();verReserva(id)}else alert(r.error||'No se pudo guardar')}
async function guardarReserva(id){const g=i=>$('#'+i).value;const r=await api('/reservas/'+id,{method:'PUT',body:{auto_id:g('ea'),inicio:g('ed'),fin:g('eh'),nombre:g('en'),telefono:g('et'),direccion:g('edir'),barrio:g('eb'),total:g('etot'),notas:g('eno'),edad:g('eed'),libreta:libData('e'),sena:g('esen')}});
 if(r.ok){toast('Cambios guardados ✓ '+money(r.reserva.total));await cargar();verReserva(id)}}
function ajustes(){const a=D.ajustes;$('#main').innerHTML=(D.copiloto?'':'<div class="card"><h3>Asistente</h3><div class="row"><button class="btn '+(a.botActivo?'r':'')+'" onclick="guardar({botActivo:'+(!a.botActivo)+'})">'+(a.botActivo?'Apagar asistente':'Encender asistente')+'</button></div></div>')+
 sec('aj1','Seña, extras y horarios','<div class="card">'+L('Monto de la seña','Lo que se pide para confirmar la reserva, con la solicitud de pago de WhatsApp.')+'<input id="b1" type="number" value="'+a.sena+'">'+L('Horas para pagar la seña','Cuentan desde que enviás la reserva. Si no paga en ese plazo, el auto se libera solo.')+'<input id="b4" type="number" value="'+a.horasParaSena+'">'+
 L('Extra por día (joven o libreta nueva)','Se suma por cada día cobrado si el conductor es menor de la edad de abajo o tiene menos años de libreta.')+'<input id="b2" type="number" value="'+a.extraJovenPorDia+'">'+L('Edad desde la que no se cobra el extra')+'<input id="b3" type="number" value="'+a.edadSinExtra+'">'+L('Años de libreta desde los que no se cobra el extra')+'<input id="b8" type="number" value="'+a.antiguedadSinExtra+'">'+
 L('Barrios cerca de Pocitos','Separados por coma. En estos barrios el envío es gratis desde 7 días.')+'<textarea id="b5" rows="4">'+esc(a.barriosCerca.join(', '))+'</textarea>'+
 L('Mínimo de días si incluye una fiesta','Se aplica si el alquiler incluye un día con precio especial o un día cerrado.')+'<input id="b6" type="number" value="'+a.minDiasFiestas+'">'+L('Días cerrados (DD/MM, separados por coma)','Esos días no hay entregas ni devoluciones, y un alquiler que los incluya lleva el mínimo de fiestas.')+'<input id="b11" value="'+esc((a.diasCerrados||[]).map(d=>(+d.slice(3))+'/'+(+d.slice(0,2))).join(', '))+'">'+L('Hora habitual de devolución','La que propone el asistente y la que sale por defecto en Cotizar.')+'<input id="b9" type="time" value="'+esc(a.horaDevolucion)+'">'+L('Devolución lo más tarde','Después de esta hora no se acepta la devolución.')+'<input id="b10" type="time" value="'+esc(a.horaDevolucionMax)+'">'+
 L('Quién aprueba')+'<input id="b7" value="'+esc(a.nombreHumano)+'">'+L('Teléfono','Sale arriba en el panel y en el calendario del cliente.')+'<input id="b12" value="'+esc(/\\d{3}.*\\d{3}/.test(a.telefono||'')&&!/\\d\\/\\d/.test(a.telefono||'')?a.telefono:'098 098 098')+'">'+
 '<div class="row"><button class="btn" onclick="guardarSena()">Guardar</button></div></div>',false)+
 sec('ajpago','Formas de pago','<div class="card">'+L('Cuentas para transferir','Una por renglón, ej. Banco · Cuenta 123456 · Titular. Se muestran en cada reserva para cobrar, con botón para copiar el número.')+'<textarea id="fp" rows="5">'+esc(a.formasPago||'')+'</textarea>'+
 L('QR de cobro','Foto o captura del QR de Mercado Pago. Se muestra en la reserva para que el cliente lo escanee.')+'<input type="file" accept="image/*" onchange="subirQR(this)"><div class="row"><button class="btn" onclick="guardar({formasPago:$(\\'#fp\\').value})">Guardar cuentas</button></div></div>')+
 sec('aj2','Calendario del iPhone','<div class="card"><div class="muted"><b>Más fácil:</b> tocá <b>Ver</b> desde el iPhone (o la Mac): se abre el Calendario y tocás «Suscribirse».<br><br><b>A mano:</b> tocá <b>Copiar</b> y en el iPhone andá a Ajustes → Apps → Calendario → Cuentas de calendario → Añadir cuenta → Otra → Añadir calendario suscrito. Pegá el link, Siguiente y Guardar. (En iOS más viejo: Ajustes → Calendario → Cuentas.)</div><div class="pre" style="word-break:break-all">'+esc(D.calUrl)+'</div><div class="row"><button class="btn s" onclick="copiarCal()">Copiar</button><a class="btn" style="text-align:center;text-decoration:none" href="'+esc(D.calUrl.replace(/^https?:/,'webcal:'))+'">📅 Ver</a></div></div>',false)+
 sec('aj0','🎉 Promociones',promosHTML(a))+
 sec('aj3','Precios y textos','<div class="card">'+L('Precio por día: lunes a jueves')+'<input id="a1" type="number" value="'+a.precioDia+'">'+L('Precio por día: viernes, sábado, domingo y feriados','Se cobra por cada día de alquiler que cae viernes, sábado, domingo o feriado. Vacío = el mismo precio todos los días. El 24/12 y 31/12 tienen su propio precio (Avanzado).')+'<input id="a1f" type="number" value="'+(a.precioFinde??'')+'">'+L('Feriados (DD/MM, separados por coma)','Feriados de todos los años. Carnaval y Turismo cambian de fecha: agregalos con el año, por ejemplo 15/02/2027.')+'<input id="a1h" value="'+esc((a.feriados||[]).map(x=>x.length>5?x.slice(8)+'/'+x.slice(5,7)+'/'+x.slice(0,4):x.slice(3)+'/'+x.slice(0,2)).join(', '))+'">'+L('Peaje (cada pasada)','Lo que se le cobra al cliente por cada pasada por un peaje que registra el GPS.')+'<input id="a1p" type="number" value="'+(a.precioPeaje??'')+'">'+L('Lavado + entrega + retiro','Monto fijo que se suma a cada alquiler.')+'<input id="a2" type="number" value="'+a.envio+'">'+
 L('Mínimo de días')+'<input id="a3" type="number" value="'+a.minDias+'">'+L('Envío gratis desde (días)')+'<input id="a4" type="number" value="'+a.diasEnvioGratis+'">'+L('Descuento por alquiler largo: desde (días)')+'<input id="a4d" type="number" value="'+(a.descuentoLargoDias??15)+'">'+L('Descuento por alquiler largo (%) · 0 = sin descuento')+'<input id="a4p" type="number" value="'+(a.descuentoLargoPct??5)+'">'+
 L('Edad mínima','Vacío = sin mínimo.')+'<input id="a5" type="number" value="'+(a.edadMinima??'')+'">'+L('Antigüedad mínima de libreta (años)','Vacío = sin mínimo.')+'<input id="a6" type="number" value="'+(a.antiguedadMinimaAnios??'')+'">'+
 L('Lo que el asistente tiene que saber','Todo lo que querés que el asistente le cuente a los clientes: forma de pago, nafta, peajes, horarios…')+'<textarea id="a7" rows="4">'+esc(a.infoExtra)+'</textarea>'+
 L('Texto de la reserva','Campos: {fechas} {nombre} {telefono} {modelo} {total} {direccion} {barrio} {documento} {categoria} {vencimiento} {departamento} {libreta} {nacimiento} {desde} {hasta} {dias} {sena} {resto} {horasSena}. Una línea con todos sus campos vacíos no se manda.')+'<textarea id="a8" rows="10">'+esc(a.plantillaReserva)+'</textarea>'+
 '<div class="row"><button class="btn" onclick="guardarForm()">Guardar</button></div></div>',false)+
 sec('aj4','Avanzado','<div class="card"><div class="muted">Fechas especiales, barrios con recargo, modelos (JSON). Tocá solo si sabés lo que hacés.</div><textarea id="aj" rows="12" style="font-family:monospace;font-size:12px">'+esc(JSON.stringify({especiales:a.especiales,recargoLejos:a.recargoLejos,barriosNoLlegamos:a.barriosNoLlegamos,modelos:a.modelos,pausaHorasSiIntervengo:a.pausaHorasSiIntervengo,toleranciaHoras:a.toleranciaHoras},null,1))+'</textarea>'+
 '<div class="row"><button class="btn s" onclick="guardarJson()">Guardar avanzado</button></div></div>',false)+
 '<div class="card"><h3>🛰️ GPS (Wialon)</h3><div class="muted">'+(D.wialon?'✓ Conectado'+(D.wialon!=='conectado'?' con el usuario <b>'+esc(D.wialon)+'</b>':'')+'. Se usa solo para leer los recorridos y contar los peajes.':'Sin conectar. Al tocar el botón entrás con tu usuario de Wialon y volvés acá.')+'</div><div class="row"><button class="btn '+(D.wialon?'s':'')+'" onclick="conectarWialon()">'+(D.wialon?'Volver a conectar':'Conectar GPS')+'</button></div></div>'+
 sec('ajc','🤖 Conectar con Claude',claudeHTML(a),false)+
 '<div class="card"><h3>Este dispositivo</h3><div class="muted">Cierra el panel acá. Los datos no se borran.</div><div class="row"><button class="btn r" onclick="salir()">🚪 Salir del panel</button></div></div>'}
const iso=d=>d.toISOString().slice(0,10);
function periodo(t){localStorage.setItem('per',t);document.querySelectorAll('.per button').forEach(b=>b.classList.toggle('on',b.dataset.p===t));const h=new Date(D.ahora.slice(0,10)+'T00:00:00Z'),y=h.getUTCFullYear(),m=h.getUTCMonth();let a,b;
 if(t==='semana'){const dw=(h.getUTCDay()+6)%7;a=new Date(h-dw*864e5);b=new Date(+a+6*864e5)}
 else if(t==='mes'){a=new Date(Date.UTC(y,m,1));b=new Date(Date.UTC(y,m+1,0))}
 else if(t==='mesant'){a=new Date(Date.UTC(y,m-1,1));b=new Date(Date.UTC(y,m,0))}
 else{const ty=m>=6?y:y-1;a=new Date(Date.UTC(ty,11,1));b=new Date(Date.UTC(ty+1,2,31))}
 $('#cd1').value=iso(a);$('#cd2').value=iso(b);calcCuentas()}
function marcarPer(){document.querySelectorAll('.per button').forEach(b=>b.classList.remove('on'))}
function cuentas(){const per=localStorage.getItem('per')||'mes';
 $('#main').innerHTML='<div class="card"><div class="per"><button class="btn s" data-p="semana" onclick="periodo(this.dataset.p)">Esta semana</button><button class="btn s" data-p="mes" onclick="periodo(this.dataset.p)">Este mes</button><button class="btn s" data-p="mesant" onclick="periodo(this.dataset.p)">Mes pasado</button><button class="btn s" data-p="temp" onclick="periodo(this.dataset.p)">Temporada</button></div>'+
 '<div class="row" style="margin:0"><div>'+L('Desde','Se cuentan las reservas cuya entrega cae entre estas dos fechas. Temporada = 1/12 al 31/3.')+'<input id="cd1" type="date" onchange="marcarPer();calcCuentas()"></div><div><label>Hasta</label><input id="cd2" type="date" onchange="marcarPer();calcCuentas()"></div></div></div><div id="cres"></div>';periodo(per)}
const CONC=[['alquiler','Alquiler (días)','Lo cobrado por los días: el total de cada reserva menos envío y extras. Si acordaste otro precio, se refleja acá.'],['envio','Lavado, entrega y retiro','El monto fijo. Es $0 cuando el envío es gratis (7 días o más cerca de Pocitos).'],['lejos','Envío a barrio lejos','Recargo por barrios lejos.'],['extra','Extra joven / libreta nueva','Extra por día a conductores jóvenes o con poca antigüedad de libreta.'],['ajustes','Descuentos','Cuando el total que pusiste a mano no alcanza ni para cubrir el envío y los extras.']];
async function calcCuentas(){const d1=$('#cd1').value,d2=$('#cd2').value;if(!d1||!d2)return;
 const r=await api('/cuentas?desde='+d1+'&hasta='+d2);const t=r.totales;window._cu=r;
 const max=Math.max(1,...CONC.map(c=>Math.abs(t[c[0]])));
 $('#cres').innerHTML='<div class="kpi"><div><small>Facturado</small><b>'+money(t.total)+'</b></div><div><small>Cobrado</small><b style="color:var(--ok)">'+money(t.cobrado)+'</b></div><div><small>Falta cobrar</small><b style="color:'+(t.falta>0?'var(--warn)':'inherit')+'">'+money(t.falta)+'</b></div></div>'+(t.recargos?'<div class="muted" style="margin:-4px 4px 8px">Además entraron <b>'+money(t.recargos)+'</b> de recargo (comisión de Mercado Pago), que no cuentan en lo cobrado.</div>':'')+'<div class="muted" style="font-size:12px;margin:-4px 4px 10px">Facturado y Falta cobrar: reservas que se entregan en el período. Cobrado: la plata que entró en el período (señas de reservas futuras incluidas).</div>'+
 '<div class="card"><h3>Por concepto<span class="i" onclick="this.parentNode.nextElementSibling.classList.toggle(\\'hidden\\')">i</span></h3><div class="hint hidden">Lo facturado, separado por concepto. '+t.reservas+' reservas, '+t.dias+' días alquilados. Cuentan las reservas confirmadas o con algún pago.</div>'+
 CONC.filter(([k])=>k!=='ajustes'||t.ajustes).map(([k,n,h])=>'<div style="display:flex;justify-content:space-between"><span>'+n+'<span class="i" onclick="this.parentNode.parentNode.nextElementSibling.classList.toggle(\\'hidden\\')">i</span></span><b>'+money(t[k])+'</b></div><div class="hint hidden">'+h+'</div><div class="barc"><i style="width:'+(Math.abs(t[k])/max*100).toFixed(1)+'%'+(t[k]<0?';background:var(--bad)':'')+'"></i></div>').join('')+
 '<div class="row"><button class="btn" onclick="copiarCuentas()">Copiar resumen</button><button class="btn s" onclick="csvCuentas()">Descargar Excel</button></div></div>'+
 sec('cdet','Reservas del período ('+r.filas.length+')',r.filas.length?'<div class="card" style="padding:4px 14px">'+r.filas.map(x=>'<div class="fila" onclick="verReserva(\\''+x.id+'\\')"><span style="flex:1;min-width:0"><b>'+esc(x.nombre||'')+'</b><br><span class="muted">'+esc(x.auto)+' · '+f(x.inicio)+' · '+x.dias+' días'+(x.pago_nota?' · '+esc(x.pago_nota):'')+'</span></span><span style="text-align:right"><b>'+money(x.total)+'</b><br><span class="muted">'+(x.pagado>=x.total?'pagado':'cobrado '+money(x.pagado))+'</span></span></div>').join('')+'</div>':'<div class="muted">No hay reservas en estas fechas.</div>',false)+
 sec('cpag','Pagos recibidos ('+(r.pagos||[]).length+')',(r.pagos||[]).length?'<div class="card" style="padding:4px 14px">'+pagosPorCliente(r.pagos)+'</div>':'<div class="muted">No entró plata en estas fechas.</div>',false)}
// Pagos agrupados por cliente (cada reserva): total y medios; al tocar se ve cada pago.
function pagosPorCliente(P){const G={};P.forEach(x=>{const k=x.reserva_id||x.nombre;(G[k]=G[k]||{id:x.reserva_id,nombre:x.nombre,inicio:x.inicio,l:[]}).l.push(x)});
 return Object.values(G).sort((a,b)=>b.l.reduce((s,x)=>s+x.monto,0)-a.l.reduce((s,x)=>s+x.monto,0)).map(g=>{const tot=g.l.reduce((s,x)=>s+x.monto,0),med=[...new Set(g.l.map(x=>x.medio||'Pago'))].join(', ');
  return '<details class="pgc"><summary><span style="flex:1;min-width:0"><b>'+esc(g.nombre||'')+'</b><br><span class="muted">'+g.l.length+' pago'+(g.l.length>1?'s':'')+' · '+esc(med)+(g.inicio?' · entrega '+f(g.inicio):'')+'</span></span><b style="color:'+(tot<0?'var(--warn)':'var(--ok)')+'">'+money(tot)+'</b></summary>'+
  g.l.map(x=>'<div class="dsg" style="padding:5px 0 5px 12px"><span>'+f(x.fecha)+' · '+esc(x.medio||'Pago')+(x.nota?' · '+esc(x.nota):'')+(x.recargo?' · recargo '+money(x.recargo):'')+'</span><b>'+money(x.monto)+'</b></div>').join('')+
  (g.id?'<div class="row" style="margin:6px 0 4px"><button class="btn s mini" onclick="verReserva(\\''+g.id+'\\')">Ver reserva</button></div>':'')+'</details>'}).join('')}
function copiarCuentas(){const r=window._cu,t=r.totales;const tx='Cuentas '+r.desde+' a '+r.hasta+'\\n'+t.reservas+' reservas · '+t.dias+' días\\nFacturado: '+money(t.total)+'\\nCobrado: '+money(t.cobrado)+'\\nFalta cobrar: '+money(t.falta)+'\\n\\n'+CONC.filter(c=>c[0]!=='ajustes'||t.ajustes).map(c=>c[1]+': '+money(t[c[0]])).join('\\n');
 navigator.clipboard.writeText(tx).then(()=>toast('Copiado ✓'),()=>prompt('Resumen:',tx))}
function csvCuentas(){const r=window._cu;const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const filas=[['Cliente','Auto','Entrega','Devolución','Días','Barrio','Alquiler','Envío','Envío lejos','Extra joven/libreta','Ajuste','Total','Cobrado','Pago','Estado']].concat(r.filas.map(x=>[x.nombre,x.auto,x.inicio.replace('T',' '),x.fin.replace('T',' '),x.dias,x.barrio,x.alquiler,x.envio,x.lejos,x.extra,x.ajuste,x.total,x.pagado,x.pago_nota,x.estado]));
 const csv='\\ufeff'+filas.map(l=>l.map(q).join(';')).join('\\r\\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='cuentas_'+r.desde+'_'+r.hasta+'.csv';a.click()}
function claudeHTML(a){const l=a.aprendido||[];return '<div class="card"><div class="muted">Con este link, Claude (en claude.ai o en la app) puede cotizar, ver disponibilidad, buscar clientes, crear reservas y anotar pagos con las mismas reglas del panel. Siempre te muestra lo que va a guardar antes. En Claude: Ajustes → Conectores → Agregar conector personalizado → pegá el link.<br><b>Es como una clave: no lo compartas.</b></div><div id="mcpl" class="row"><button class="btn s" onclick="verMcp(false)">Ver link</button></div></div>'+
 '<div class="card"><h3>Lo que fue aprendiendo ('+l.length+')</h3><div class="muted">Cada vez que corregís una respuesta, Claude te propone guardarla acá como regla. Valen para Claude y para el copiloto del panel, y pisan a las demás reglas.</div>'+
 (l.length?l.map(x=>'<div class="apr"><span>'+esc(x.texto)+' <span class="muted">· '+esc(String(x.ts||'').slice(8,10)+'/'+String(x.ts||'').slice(5,7))+'</span></span><button class="btn r mini" onclick="borrarAprendido(\\''+x.id+'\\')">Borrar</button></div>').join(''):'<div class="muted"><i>Todavía nada.</i></div>')+
 '<div class="row"><input id="apn" placeholder="Ej.: nunca digas «estimado»"><button class="btn s" onclick="sumarAprendido()">Agregar</button></div></div>'}
async function verMcp(nuevo){if(nuevo&&!confirm('El link viejo deja de andar y vas a tener que pegar el nuevo en Claude. ¿Seguro?'))return;const j=await api('/mcp/link',{method:nuevo?'POST':'GET'});if(!j.url&&!nuevo)return verMcp(true);$('#mcpl').innerHTML='<input readonly value="'+esc(j.url)+'" onclick="this.select()" style="flex:1"><button class="btn s mini" onclick="navigator.clipboard.writeText(\\''+esc(j.url)+'\\');toast(\\'Copiado ✓\\')">Copiar</button><button class="btn r mini" onclick="verMcp(true)">Cambiar link</button>'}
function sumarAprendido(){const t=$('#apn').value.trim();if(t.length<5)return toast('Escribí la regla');const l=(D.ajustes.aprendido||[]).concat([{id:'a'+Date.now().toString(36),texto:t,ts:D.ahora}]);guardar({aprendido:l})}
function borrarAprendido(id){guardar({aprendido:(D.ajustes.aprendido||[]).filter(x=>x.id!==id)})}
function copiarCal(){navigator.clipboard.writeText(D.calUrl);toast('Copiado ✓')}
async function subirQR(input){const f=input.files[0];if(!f)return;const r=await fetch(B+'/api/pago/qr',{method:'POST',headers:{authorization:'Bearer '+K,'x-mime':f.type||'image/jpeg'},body:f}).then(x=>x.json());if(r.error)return alert(r.error);window._qr=null;toast('QR guardado ✓');input.value=''}
function promosHTML(a){const P=a.promos||[],fd=x=>x?x.slice(8)+'/'+x.slice(5,7):'';
 return '<div class="card"><div class="muted">Precio total fijo para una entrega y devolución puntual. Vale aunque el día esté cerrado o sea fin de semana, y lo usan el panel, la web y el asistente. Incluye envío. Vale solo para barrio cercano y conductor de 25 años o más con 2 años o más de libreta; si no, se cotiza el precio normal. En la web sale con un cartel de promo y el precio normal tachado.</div>'+
 (P.length?P.map(p=>'<div class="fila" style="cursor:default"><span style="flex:1;min-width:0"><b>'+esc(p.nombre)+'</b> · '+money(p.total)+'<br><span class="muted">Entrega '+fd(p.entrega)+(p.entregaHasta?' hasta '+esc(p.entregaHasta)+'hr':'')+' → devolución '+fd(p.devolucion)+(p.activa?'':' · <b>pausada</b>')+'</span></span><button class="btn s mini" onclick="promoPausar(\\''+p.id+'\\')">'+(p.activa?'Pausar':'Activar')+'</button><button class="btn r mini" onclick="promoQuitar(\\''+p.id+'\\')">Borrar</button></div>').join(''):'<div class="muted" style="margin-top:8px">No hay promociones.</div>')+
 '<h3 style="margin-top:12px">Nueva promoción</h3>'+L('Nombre','Para vos, ej. Fin de año. Al cliente se le dice solo el total.')+'<input id="pn" placeholder="Fin de año">'+
 L('Entrega: día y hasta qué hora','Vacía la hora = cualquier hora ese día.')+'<div class="row" style="margin:0"><input id="pe" type="date" style="flex:2"><input id="peh" type="time" style="flex:1"></div>'+
 L('Devolución: día')+'<input id="pd" type="date">'+L('Precio total por auto')+'<input id="pt" type="number" placeholder="10500">'+
 '<div class="row"><button class="btn" onclick="promoAgregar()">➕ Agregar promoción</button></div></div>'}
function promoAgregar(){const n=$('#pn').value.trim()||'Promo',e=$('#pe').value,d=$('#pd').value,t=Number($('#pt').value);if(!e||!d||!(t>0))return alert('Completá entrega, devolución y precio');if(d<=e)return alert('La devolución tiene que ser después de la entrega');
 guardar({promos:[...(D.ajustes.promos||[]),{id:'p'+Date.now().toString(36),nombre:n,entrega:e,entregaHasta:$('#peh').value||'',devolucion:d,total:t,activa:true}]})}
function promoQuitar(id){if(!confirm('¿Borrar la promoción?'))return;guardar({promos:(D.ajustes.promos||[]).filter(p=>p.id!==id)})}
function promoPausar(id){guardar({promos:(D.ajustes.promos||[]).map(p=>p.id===id?{...p,activa:!p.activa}:p)})}
async function guardar(o){const prev={};Object.keys(o).forEach(k=>prev[k]=D.ajustes[k]??null);const y=scrollY;await api('/ajustes',{method:'PUT',body:o});await cargar();ver('ajustes');scrollTo(0,y);
 toast('Guardado ✓',async()=>{await api('/ajustes',{method:'PUT',body:prev});await cargar();ver('ajustes')})}
function guardarForm(){const n=i=>{const v=document.getElementById(i).value;return v===''?null:Number(v)};
 guardar({precioDia:n('a1'),precioFinde:n('a1f')||null,feriados:$('#a1h').value.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const p=x.split('/').map(y=>y.padStart(2,'0'));return p.length>2?(p[2].length===2?'20'+p[2]:p[2])+'-'+p[1]+'-'+p[0]:p[1]+'-'+p[0]}).filter(x=>/^(\\d{4}-)?\\d{2}-\\d{2}$/.test(x)),precioPeaje:n('a1p'),envio:n('a2'),minDias:n('a3'),diasEnvioGratis:n('a4'),descuentoLargoDias:n('a4d')||0,descuentoLargoPct:n('a4p')||0,edadMinima:n('a5'),antiguedadMinimaAnios:n('a6'),infoExtra:$('#a7').value,plantillaReserva:$('#a8').value})}
function guardarSena(){const n=i=>Number(document.getElementById(i).value);
 guardar({diasCerrados:$('#b11').value.split(',').map(x=>x.trim().match(/^(\\d{1,2})\\/(\\d{1,2})$/)).filter(Boolean).map(m=>m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')),horaDevolucion:$('#b9').value||'08:00',horaDevolucionMax:$('#b10').value||'09:00',sena:n('b1'),extraJovenPorDia:n('b2'),edadSinExtra:n('b3'),antiguedadSinExtra:n('b8'),horasParaSena:n('b4'),barriosCerca:$('#b5').value.split(',').map(x=>x.trim()).filter(Boolean),minDiasFiestas:n('b6'),nombreHumano:$('#b7').value.trim()||'Andrés',telefono:$('#b12').value.trim()})}
function guardarJson(){try{guardar(JSON.parse($('#aj').value))}catch(e){alert('JSON inválido: '+e.message)}}
const altoHead=()=>{const h=document.querySelector('header');if(h)document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')};altoHead();addEventListener('resize',altoHead);
document.querySelectorAll('nav button[data-v]').forEach(b=>b.onclick=()=>{V=subDe(b.dataset.v);window._enChat=false;cargar()});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#main'))window._sucio=true});
const refrescar=async()=>{if(window._sucio||window._enChat||!['hoy','aprobar','reservas','atender'].includes(V))return;
 // Lo escrito en los campos y la posición de la pantalla se conservan al refrescar.
 const campos=[...document.querySelectorAll('#main input[id],#main textarea[id],#main select[id]')].filter(e=>e.type!=='file').map(e=>[e.id,e.value]),y=scrollY;
 await cargar();for(const [id,v] of campos){const e=document.getElementById(id);if(e&&v!=='')e.value=v}scrollTo(0,y)};
cargar();setInterval(refrescar,60000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refrescar()});
</script></body></html>`;
