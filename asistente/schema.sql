CREATE TABLE IF NOT EXISTS autos (
  id TEXT PRIMARY KEY, modelo TEXT NOT NULL, nombre TEXT NOT NULL, matricula TEXT DEFAULT '', activo INTEGER DEFAULT 1
);
INSERT OR IGNORE INTO autos (id, modelo, nombre) VALUES
  ('sedan1','joy-sedan','Joy Sedán 1'), ('sedan2','joy-sedan','Joy Sedán 2'),
  ('hatch1','joy-hatch','Joy Hatch 1'), ('hatch2','joy-hatch','Joy Hatch 2'),
  ('alto1','alto','Suzuki Alto');

CREATE TABLE IF NOT EXISTS reservas (
  id TEXT PRIMARY KEY, auto_id TEXT NOT NULL, wa_id TEXT, nombre TEXT, telefono TEXT,
  edad INTEGER, antiguedad REAL, direccion TEXT, barrio TEXT,
  inicio TEXT NOT NULL, fin TEXT NOT NULL, dias INTEGER, total INTEGER, recargo INTEGER DEFAULT 0,
  estado TEXT NOT NULL, notas TEXT DEFAULT '', vence TEXT, origen TEXT DEFAULT 'bot',
  creado TEXT, actualizado TEXT
);
CREATE INDEX IF NOT EXISTS reservas_auto ON reservas(auto_id, inicio);
CREATE INDEX IF NOT EXISTS reservas_wa ON reservas(wa_id);

CREATE TABLE IF NOT EXISTS documentos (
  id TEXT PRIMARY KEY, wa_id TEXT, reserva_id TEXT, r2_key TEXT, mime TEXT,
  tipo TEXT, datos TEXT, observaciones TEXT, creado TEXT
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
