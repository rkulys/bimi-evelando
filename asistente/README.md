# Asistente de WhatsApp – Evelando

Atiende a los clientes en el mismo número de WhatsApp Business que ya usás, mientras vos seguís usando la app normalmente.

## Qué hace
- Pregunta edad, antigüedad de libreta, barrio y fechas; cotiza (solo el total) y muestra qué modelos están libres.
- Reserva una unidad libre (2 Joy Sedán, 2 Joy Hatch, 1 Alto) y la guarda 24 h para recibir los documentos.
- Lee las fotos de la libreta (frente y dorso) y de la constancia de domicilio. Si algo está mal (borroso, vencida, falta un lado), lo vuelve a pedir.
- Te avisa cuando una reserva está lista. **Vos aprobás en el panel** y el cliente recibe la reserva con tu formato y un evento de calendario (aviso 15 min antes).
- Tu calendario del iPhone se actualiza solo (suscripción).
- Si le escribís vos a un cliente desde WhatsApp, el asistente se calla en ese chat 12 h. Desde el panel lo reactivás.
- Lo que no sabe responder (seña, seguro, quejas…) te lo pasa a vos.
- 20:00: resumen de las entregas y retiros de mañana (si configurás `OWNER_WA`).

## Piezas
- **Cloudflare Workers** (plan gratis): servidor, base de datos (D1), fotos (R2) y una conversación por cliente (Durable Objects).
- **Claude** (`claude-opus-5-5`) para conversar y leer documentos. Precios y disponibilidad los calcula el servidor, nunca la IA.
- **WhatsApp Cloud API con coexistencia**: el mismo número funciona en la app y en el asistente.

## Puesta en marcha

### 1. WhatsApp (coexistencia)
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
npx wrangler secret put WA_TOKEN
npx wrangler secret put WA_PHONE_NUMBER_ID
npx wrangler secret put WA_VERIFY_TOKEN   # una clave inventada, larga
npx wrangler secret put WA_APP_SECRET     # solo Meta directo
npx wrangler secret put PANEL_TOKEN       # clave del panel
npx wrangler secret put CAL_TOKEN         # clave del calendario
npx wrangler secret put OWNER_WA          # opcional: tu número personal para avisos (ej. 59899123456)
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
