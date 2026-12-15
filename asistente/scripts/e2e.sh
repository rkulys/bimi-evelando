#!/bin/bash
# Prueba de punta a punta contra wrangler dev + mocks.
W=http://localhost:8787; WA=59899123456
msg() { # texto
  curl -s -X POST "$W/webhook/verif" -H 'content-type: application/json' -d "$(node -e '
    const [wa,t]=process.argv.slice(1);console.log(JSON.stringify({entry:[{changes:[{field:"messages",value:{contacts:[{wa_id:wa,profile:{name:"Juan"}}],messages:[{from:wa,id:"m"+Date.now(),type:"text",text:{body:t}}]}}]}]}))' $WA "$1")" >/dev/null
}
espera() { sleep 4; }
echo "== verificación del webhook"; curl -s "$W/webhook/verif?hub.mode=subscribe&hub.verify_token=verif&hub.challenge=123"; echo
echo "== token incorrecto"; curl -s -o /dev/null -w '%{http_code}\n' -X POST "$W/webhook/malo" -d '{}'
echo "== 1. saludo (dos mensajes seguidos se juntan)"; msg "Hola"; msg "quiero un auto"; espera
echo "== 2. cotizar"; msg '/tool cotizar {"desde":"2027-01-08T12:00","hasta":"2027-01-11T10:00","barrio":"Pocitos"}'; espera
echo "== 3. reservar"; msg '/tool crear_reserva {"desde":"2027-01-08T12:00","hasta":"2027-01-11T10:00","modelo":"joy-sedan","nombre":"Juan Pérez","direccion":"Av. Brasil 2500","barrio":"Pocitos"}'; espera
echo "== 4. foto de libreta"
curl -s -X POST "$W/webhook/verif" -H 'content-type: application/json' -d "{\"entry\":[{\"changes\":[{\"field\":\"messages\",\"value\":{\"messages\":[{\"from\":\"$WA\",\"id\":\"mimg\",\"type\":\"image\",\"image\":{\"id\":\"MEDIA1\",\"mime_type\":\"image/jpeg\",\"caption\":\"/tool registrar_documento {\\\"documento_id\\\":\\\"\$DOC\\\",\\\"tipo\\\":\\\"libreta_frente\\\",\\\"legible\\\":true,\\\"primer_nombre\\\":\\\"Juan\\\",\\\"primer_apellido\\\":\\\"Pérez\\\",\\\"cedula\\\":\\\"12345672\\\",\\\"departamento\\\":\\\"Montevideo\\\",\\\"categoria\\\":\\\"A\\\",\\\"vencimiento\\\":\\\"2030-05-01\\\"}\"}}]}}]}]}" >/dev/null; espera
for t in libreta_dorso constancia_domicilio; do
curl -s -X POST "$W/webhook/verif" -H 'content-type: application/json' -d "{\"entry\":[{\"changes\":[{\"field\":\"messages\",\"value\":{\"messages\":[{\"from\":\"$WA\",\"id\":\"mimg$t\",\"type\":\"image\",\"image\":{\"id\":\"MEDIA1\",\"mime_type\":\"image/jpeg\",\"caption\":\"/tool registrar_documento {\\\"documento_id\\\":\\\"\$DOC\\\",\\\"tipo\\\":\\\"$t\\\",\\\"legible\\\":true}\"}}]}}]}]}" >/dev/null; espera
done
echo "== 4b. ubicación"; msg '/tool registrar_ubicacion {"ubicacion":"Av. Brasil 2500"}'; espera
echo "== 5. el mismo auto ya no está libre para otro cliente"; WA=59898000000; msg '/tool cotizar {"desde":"2027-01-09T12:00","hasta":"2027-01-12T10:00"}'; espera
echo "== 6. Andrés interviene en el chat de Juan → el asistente se calla"; WA=59899123456
curl -s -X POST "$W/webhook/verif" -H 'content-type: application/json' -d "{\"entry\":[{\"changes\":[{\"field\":\"smb_message_echoes\",\"value\":{\"message_echoes\":[{\"to\":\"$WA\",\"type\":\"text\",\"text\":{\"body\":\"Hola Juan, soy Andrés\"}}]}}]}]}" >/dev/null; sleep 1
msg "gracias!"; espera
echo "== mensajes enviados por WhatsApp:"; curl -s localhost:9200/enviados | node -e 'for (const m of JSON.parse(require("fs").readFileSync(0))) console.log("→", m.to, m.type, (m.text?.body ?? m.document?.link ?? "").slice(0, 300).replace(/\n/g," | "))'
echo "== panel:"; curl -s "$W/api/resumen" -H 'authorization: Bearer panel' | node -e 'const d=JSON.parse(require("fs").readFileSync(0));for(const r of d.reservas)console.log("reserva",r.id,r.auto_id,r.estado,r.total,"docs",r.docs.length);for(const c of d.chats)console.log("chat",c.wa_id,c.nombre,"pausado:",c.pausado_hasta,"atención:",c.atencion);for(const a of d.avisos)console.log("aviso:",a.texto.slice(0,120))'
