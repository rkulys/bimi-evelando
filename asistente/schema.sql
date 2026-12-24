CREATE TABLE IF NOT EXISTS autos (
  id TEXT PRIMARY KEY, modelo TEXT NOT NULL, nombre TEXT NOT NULL, matricula TEXT DEFAULT '', activo INTEGER DEFAULT 1
);
INSERT OR IGNORE INTO autos (id, modelo, nombre, matricula) VALUES
  ('sedan09','joy-sedan','Joy Sedán …09','…09'), ('sedan26','joy-sedan','Joy Sedán …26','…26'),
  ('hatch44','joy-hatch','Joy Hatch …44','…44'), ('hatch86','joy-hatch','Joy Hatch …86','…86'),
  ('alto42','alto','Suzuki Alto …42','…42');

CREATE TABLE IF NOT EXISTS reservas (
  id TEXT PRIMARY KEY, auto_id TEXT NOT NULL, wa_id TEXT, nombre TEXT, telefono TEXT,
  edad INTEGER, antiguedad REAL, direccion TEXT, barrio TEXT,
  inicio TEXT NOT NULL, fin TEXT NOT NULL, dias INTEGER, total INTEGER, recargo INTEGER DEFAULT 0,
  ubicacion TEXT, estado TEXT NOT NULL, notas TEXT DEFAULT '', vence TEXT, origen TEXT DEFAULT 'bot',
  creado TEXT, actualizado TEXT, pagado INTEGER DEFAULT 0, pago_nota TEXT DEFAULT '',
  libreta TEXT DEFAULT '{}', sena INTEGER, peajes INTEGER DEFAULT 0, peajes_det TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS reservas_auto ON reservas(auto_id, inicio);
CREATE INDEX IF NOT EXISTS reservas_wa ON reservas(wa_id);

-- Lo que ya se hizo con cada reserva: auto entregado o recibido (con la hora en que se marcó).
CREATE TABLE IF NOT EXISTS marcas (
  reserva_id TEXT NOT NULL, tipo TEXT NOT NULL, ts TEXT NOT NULL, PRIMARY KEY (reserva_id, tipo)
);

-- Cada cobro con su fecha, para que Cuentas muestre la plata que entró en cada período.
CREATE TABLE IF NOT EXISTS pagos (
  id TEXT PRIMARY KEY, reserva_id TEXT NOT NULL, monto INTEGER NOT NULL, fecha TEXT NOT NULL, nota TEXT DEFAULT '',
  medio TEXT DEFAULT '', recargo INTEGER DEFAULT 0   -- monto = lo que cuenta para la reserva; recargo = lo cobrado de más (comisión de Mercado Pago)
);
CREATE INDEX IF NOT EXISTS pagos_fecha ON pagos(fecha);

CREATE TABLE IF NOT EXISTS documentos (
  id TEXT PRIMARY KEY, wa_id TEXT, reserva_id TEXT, r2_key TEXT, mime TEXT,
  tipo TEXT, datos TEXT, observaciones TEXT, alertas TEXT, creado TEXT
);

CREATE TABLE IF NOT EXISTS chats (
  wa_id TEXT PRIMARY KEY, nombre TEXT, perfil TEXT DEFAULT '{}', pausado_hasta TEXT,
  atencion TEXT, ultimo TEXT
);

CREATE TABLE IF NOT EXISTS mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, wa_id TEXT, quien TEXT, texto TEXT, ts TEXT
);
CREATE INDEX IF NOT EXISTS mensajes_wa ON mensajes(wa_id, id);

CREATE TABLE IF NOT EXISTS config (clave TEXT PRIMARY KEY, valor TEXT);

-- Personas que cotizaron en la web (donandresrentacar.com) y aceptaron que las contacten por
-- WhatsApp. acepta = cuándo marcaron la casilla y con qué texto (versión). Una fila por número.
CREATE TABLE IF NOT EXISTS contactos_web (
  wa TEXT PRIMARY KEY, nombre TEXT, acepta TEXT, primera TEXT, ultima TEXT,
  consultas INTEGER DEFAULT 0, ultima_cotizacion TEXT
);
-- Contactos web que pidieron no recibir más mensajes («BAJA»). Tabla aparte para no tocar contactos_web.
CREATE TABLE IF NOT EXISTS contactos_baja (wa TEXT PRIMARY KEY, ts TEXT);
-- Visitas de donandresrentacar.com (sitio 'web') y navidad.donandresrentacar.com ('arbol').
-- Una fila por persona, día y evento: quien es un hash del IP y el navegador con sal secreta (no se
-- guarda el IP). fuente = de dónde vino (wa, ig, fb, tt, directo, otro).
CREATE TABLE IF NOT EXISTS visitas (
  dia TEXT NOT NULL, sitio TEXT NOT NULL, evento TEXT NOT NULL, quien TEXT NOT NULL, fuente TEXT,
  PRIMARY KEY (dia, sitio, evento, quien)
);
-- Todas las cotizaciones con número de cliente (web, WhatsApp con el asistente y panel), para siempre:
-- sirven para ver qué fechas, barrios y autos le interesaron a cada uno y mandarle una promo.
CREATE TABLE IF NOT EXISTS consultas (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, wa TEXT NOT NULL, origen TEXT,
  edad INTEGER, antiguedad INTEGER, barrio TEXT, desde TEXT, hasta TEXT, dias INTEGER, total INTEGER, modelo TEXT,
  -- Solo de la web: de dónde y con qué entró (lo manda el navegador y Cloudflare).
  nombre TEXT, ip TEXT, dispositivo TEXT, navegador TEXT, sistema TEXT, lugar TEXT, red TEXT, idioma TEXT, pantalla TEXT, fuente TEXT
);
CREATE INDEX IF NOT EXISTS consultas_wa ON consultas (wa, ts);
