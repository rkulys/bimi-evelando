#!/bin/bash
# Prueba del modo copiloto (sin WhatsApp API) contra wrangler dev + mocks.
W=http://localhost:8787; A="authorization: Bearer panel"; WA=59899123456
j() { node -e 'const d=JSON.parse(require("fs").readFileSync(0));console.log(process.argv[1].split(",").map(k=>k+": "+JSON.stringify(d[k])).join("\n"))' "$1"; }
borr() { curl -s -X POST "$W/api/copiloto/$WA/borrador" -H "$A" -H 'content-type: application/json' -d "$1"; }
sube() { printf "$1" > /tmp/claude-0/s/432675045579/scratchpad/f.jpg; curl -s -X POST "$W/api/copiloto/$WA/subir" -H "$A" -H 'x-mime: image/jpeg' --data-binary @/tmp/claude-0/s/432675045579/scratchpad/f.jpg; }
echo "== webhook apagado en copiloto"; curl -s -o /dev/null -w '%{http_code}\n' "$W/webhook/verif?hub.mode=subscribe&hub.verify_token=verif&hub.challenge=1"
echo "== 1. borrador simple"; borr '{"texto":"Hola, quiero alquilar un auto","nombre":"Juan"}' | j texto,wa
echo "== 2. cotizar sábado (debe rechazar)"; borr '{"texto":"/tool cotizar {\"desde\":\"2027-01-09T12:00\",\"hasta\":\"2027-01-12T10:00\",\"barrio\":\"Pocitos\"}"}' | j texto
echo "== 3. cotizar viernes a lunes"; borr '{"texto":"/tool cotizar {\"desde\":\"2027-01-08T12:00\",\"hasta\":\"2027-01-11T08:00\",\"barrio\":\"Pocitos\"}"}' | j texto
echo "== 4. reservar"; borr '{"texto":"/tool crear_reserva {\"desde\":\"2027-01-08T12:00\",\"hasta\":\"2027-01-11T08:00\",\"modelo\":\"joy-sedan\",\"nombre\":\"Juan Pérez\",\"direccion\":\"Av. Brasil 2500\",\"barrio\":\"Pocitos\"}"}' | j texto
echo "== 5. libreta con cédula inválida"; D=$(sube 'JPEG'); echo "$D"; ID=$(echo "$D" | node -e 'console.log(JSON.parse(require("fs").readFileSync(0)).id)')
borr "{\"texto\":\"/tool registrar_documento {\\\"documento_id\\\":\\\"\$DOC\\\",\\\"tipo\\\":\\\"libreta_frente\\\",\\\"legible\\\":true,\\\"primer_nombre\\\":\\\"Juan\\\",\\\"primer_apellido\\\":\\\"Pérez\\\",\\\"cedula\\\":\\\"1.234.567-3\\\",\\\"vencimiento\\\":\\\"2030-05-01\\\",\\\"departamento\\\":\\\"Montevideo\\\",\\\"categoria\\\":\\\"A\\\"}\",\"docs\":[$D]}" | j texto
echo "== 6. imagen con marca de IA en metadatos"; D=$(sube 'JPEG trainedAlgorithmicMedia'); echo "$D"
borr "{\"texto\":\"/tool registrar_documento {\\\"documento_id\\\":\\\"\$DOC\\\",\\\"tipo\\\":\\\"libreta_frente\\\",\\\"legible\\\":true,\\\"primer_nombre\\\":\\\"Juan\\\",\\\"primer_apellido\\\":\\\"Pérez\\\",\\\"cedula\\\":\\\"1.234.567-2\\\",\\\"vencimiento\\\":\\\"2030-05-01\\\",\\\"departamento\\\":\\\"Montevideo\\\",\\\"categoria\\\":\\\"A\\\"}\",\"docs\":[$D]}" | j texto
for t in libreta_dorso constancia_domicilio; do D=$(sube 'JPEG ok')
borr "{\"texto\":\"/tool registrar_documento {\\\"documento_id\\\":\\\"\$DOC\\\",\\\"tipo\\\":\\\"$t\\\",\\\"legible\\\":true}\",\"docs\":[$D]}" | j texto; done
echo "== 7. ubicación"; borr '{"texto":"/tool registrar_ubicacion {\"ubicacion\":\"https://maps.app.goo.gl/abc\"}"}' | j texto
RID=$(curl -s "$W/api/resumen" -H "$A" | node -e 'const d=JSON.parse(require("fs").readFileSync(0));const r=d.reservas.find(r=>r.wa_id==="'$WA'");console.log(r.id);console.error("estado:",r.estado,"| faltan:",r.faltan,"| alertas:",r.docs.map(x=>x.alertas).filter(Boolean).join(" "))')
echo "== 8. aprobar sin datos de transferencia"; curl -s -X POST "$W/api/reservas/$RID/aprobar" -H "$A" | j error
curl -s -X PUT "$W/api/ajustes" -H "$A" -H 'content-type: application/json' -d '{"datosTransferencia":"BROU caja de ahorro 001234567-00001, Andrés X"}' >/dev/null
echo "== 9. aprobar"; curl -s -X POST "$W/api/reservas/$RID/aprobar" -H "$A" | j texto,wa
echo "== 10. seña recibida"; curl -s -X POST "$W/api/reservas/$RID/sena" -H "$A" | j texto
echo "== 11. registrar lo enviado"; curl -s -X POST "$W/api/chats/$WA/enviar" -H "$A" -H 'content-type: application/json' -d '{"texto":"Listo Juan!"}'; echo
echo "== WhatsApp API usada:"; curl -s localhost:9200/enviados
echo; curl -s "$W/api/resumen" -H "$A" | node -e 'const d=JSON.parse(require("fs").readFileSync(0));for(const r of d.reservas)console.log("reserva",r.estado,r.total,r.ubicacion);for(const a of d.avisos)console.log("aviso:",a.texto.slice(0,200).replace(/\n/g," | "))'
