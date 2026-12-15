// Servidores falsos para probar sin credenciales: Claude (9100) y WhatsApp (9200).
import http from 'node:http';
const enviados = [];
const leer = (req) => new Promise((r) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => r(b)); });

http.createServer(async (req, res) => {
  const body = JSON.parse((await leer(req)) || '{}');
  const ult = body.messages.at(-1);
  const bloques = Array.isArray(ult.content) ? ult.content : [{ type: 'text', text: ult.content }];
  const tr = bloques.find((b) => b.type === 'tool_result');
  let content, stop = 'end_turn';
  if (tr) content = [{ type: 'text', text: 'RESULTADO ' + JSON.stringify(tr.content) }];
  else {
    const textos = bloques.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    const doc = /documento_id=(\w+)/.exec(textos)?.[1];
    const m = /\/tool (\w+) (\{.*\})/.exec(textos);
    if (m) { stop = 'tool_use'; content = [{ type: 'tool_use', id: 'tu' + Date.now(), name: m[1], input: JSON.parse(m[2].replace('$DOC', doc)) }]; }
    else content = [{ type: 'text', text: 'eco: ' + textos.split('\n').filter((l) => !l.startsWith('[Sistema]')).join(' ') + (bloques.some((b) => b.type === 'image') ? ' [vi imagen]' : '') }];
  }
  if (!body.system?.includes('rioplatense')) content = [{ type: 'text', text: 'SIN PROMPT' }];
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ id: 'msg', type: 'message', role: 'assistant', model: body.model, content, stop_reason: stop, usage: { input_tokens: 1, output_tokens: 1 } }));
}).listen(9100);

http.createServer(async (req, res) => {
  const b = await leer(req);
  res.setHeader('content-type', 'application/json');
  if (req.url === '/enviados') return res.end(JSON.stringify(enviados));
  if (req.url === '/MEDIA1') return res.end(JSON.stringify({ url: 'http://localhost:9200/file/MEDIA1', mime_type: 'image/jpeg' }));
  if (req.url === '/file/MEDIA1') { res.setHeader('content-type', 'image/jpeg'); return res.end(Buffer.from([0xff, 0xd8, 0xff, 0xd9])); }
  if (req.method === 'POST') { const j = JSON.parse(b); if (!j.status) enviados.push(j); return res.end('{"messages":[{"id":"wamid.x"}]}'); }
  res.end('{}');
}).listen(9200);
console.log('mocks listos');
