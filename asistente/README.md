# Evelando – copiloto de reservas

**Modo copiloto (el que usamos ahora):** no se conecta a WhatsApp ni usa proveedor. Vos seguís respondiendo desde tu WhatsApp. El panel web (sirve en el iPhone y en la compu) te arma cada respuesta.

## Cómo se usa (iPhone o compu)
1. **Atender** → poné el celular del cliente → pegá lo que te escribió (y subí las fotos que te mandó) → **Generar respuesta**.
2. Revisás y editás el texto → **Enviar por WhatsApp** (abre el chat con el texto listo; vos tocás enviar) o **Copiar**.
3. El asistente cotiza (solo el total), muestra qué autos están libres, reserva y guarda el auto 2 horas, y lee la libreta y la constancia.
4. Con todo completo (libreta de los dos lados, constancia y ubicación), la reserva aparece en **Aprobar**. Aprobás y el panel te da el texto de la reserva con los datos de la seña y el link al calendario, listo para mandar.
5. Cuando verificás la transferencia, tocás **Seña recibida** y te da el mensaje de confirmación.

## Control de documentos
- Lee primer nombre, primer apellido, cédula, vencimiento, departamento y categoría. Si algo no se lee, la pide de nuevo; sin eso no avanza.
- **Cédula:** controla el dígito verificador. Si no cierra, la foto se rechaza (o se leyó mal o es falsa).
- **Vencida:** no avanza.
- **IA o edición:** busca en el archivo marcas de IA (C2PA, "trainedAlgorithmicMedia", nombres de generadores) o de editores (Photoshop, Canva…). Claude además mira señales visuales: letras deformes, sellos raros, captura de pantalla, foto de una pantalla. Si ve algo, pide una foto nueva y te muestra **⚠️ Revisá los documentos** al aprobar.
- **Límite honesto:** WhatsApp borra los metadatos de las fotos y no hay detector de IA 100% confiable. La verificación final es mirar la libreta física cuando entregás el auto.

## Para más adelante: modo automático
Si un día hay volumen, el mismo sistema puede responder solo por la API oficial de WhatsApp. Todo lo de abajo es para eso; hoy no hace falta.

## Qué hace (modo automático)
- Pregunta edad, antigüedad de libreta, barrio y fechas; cotiza y muestra qué modelos están libres.
- Reserva una unidad libre y la guarda para recibir los documentos.
- Si le escribís vos a un cliente desde WhatsApp, el asistente se calla en ese chat 12 h.
- 20:00: resumen de las entregas y retiros de mañana (si configurás `OWNER_WA`).

## Piezas
- **Cloudflare Workers** (plan gratis): servidor, base de datos (D1), fotos (R2) y una conversación por cliente (Durable Objects).
- **Claude** (`claude-opus-5-5`) para conversar y leer documentos. Precios y disponibilidad los calcula el servidor, nunca la IA.
- **WhatsApp Cloud API con coexistencia**: el mismo número funciona en la app y en el asistente.

## Puesta en marcha

### 1. WhatsApp (solo modo automático; en copiloto se saltea)
La coexistencia se activa con un proveedor oficial (por ejemplo **360dialog**) o con Meta directo vía *Embedded Signup*:
1. Elegí el proveedor y escaneá el QR desde la app WhatsApp Business (Ajustes → Herramientas para la empresa) cuando te lo pida.
2. Guardá: token de API, *phone number id* y, si es Meta directo, el *app secret*.
3. Webhook: `https://TU-WORKER.workers.dev/webhook/TU_TOKEN_DE_VERIFICACION`, suscripto a `messages` y `smb_message_echoes`.

### 2. Claude
Creá una API key en console.anthropic.com.

### 3. Cloudflare
```bash
cd asistente
npm install
npx wrangler login
npx wrangler d1 create evelando          # copiar el database_id a wrangler.toml
npx wrangler r2 bucket create evelando-documentos
npm run db:remote
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put PANEL_TOKEN       # clave del panel
npx wrangler secret put CAL_TOKEN         # clave del calendario
# Solo modo automático (sin estos, funciona en copiloto):
# npx wrangler secret put WA_TOKEN / WA_PHONE_NUMBER_ID / WA_VERIFY_TOKEN / WA_APP_SECRET / OWNER_WA
npm run deploy
```
En `wrangler.toml` poné `WA_PROVIDER` (`meta` o `360dialog`) y `PUBLIC_URL`.

### 4. En el iPhone
- Panel: abrí `https://TU-WORKER.workers.dev/panel?k=TU_PANEL_TOKEN` en Safari → Compartir → Agregar a inicio.
- Calendario: en el panel, Ajustes → copiá el link y agregalo como *calendario suscrito*.
- Revisá Ajustes del panel: requisitos de edad/libreta, información para el asistente (seña, combustible, horarios) y el texto de la reserva.

## Desarrollo
```bash
npm test          # precios, fechas, webhook, calendario
npm run typecheck
# Prueba completa sin credenciales (WhatsApp y Claude simulados):
npm run db:local && node scripts/mocks.mjs & npm run dev   # con un .dev.vars de prueba
npm run e2e
```

## Costos aproximados
- Cloudflare: gratis para este volumen.
- Claude: unos centavos de dólar por conversación.
- WhatsApp: responder dentro de las 24 h de que el cliente escribió no se cobra.
