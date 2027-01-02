import { describe, expect, it } from 'vitest';
import { AJUSTES_DEFAULT } from '../src/config';
import { parseLocal, humano } from '../src/fechas';
import { cotizar, problemaDias, recargoBarrio } from '../src/precio';
import { leerWebhook } from '../src/whatsapp';
import { ics } from '../src/negocio';
import { cedulaValida, marcasEnArchivo, problemasLibreta } from '../src/validar';

const aj = AJUSTES_DEFAULT;
const c = (a: string, b: string, barrio = '', edad = 30, antiguedad = 5) => cotizar(aj, parseLocal(a)!, parseLocal(b)!, barrio, null, { edad, antiguedad })!;

describe('precios (reglas de Andrés)', () => {
  it('viernes 18/12 12:00 a lunes 21/12 8:00 = $9.500', () => {
    const r = c('2026-12-18T12:00', '2026-12-21T08:00', 'Pocitos');
    expect([r.dias, r.total]).toEqual([3, 9500]);
  });
  it('7 días cerca de Pocitos: sin envío, $17.500', () => {
    const r = c('2027-01-04T12:00', '2027-01-11T09:00', 'Punta Carretas');
    expect([r.dias, r.envio, r.total]).toEqual([7, 0, 17500]);
  });
  it('7 días lejos de Pocitos: se cobra envío', () => {
    expect(c('2027-01-04T12:00', '2027-01-11T09:00', 'Sayago').total).toBe(19500);
    expect(c('2027-01-04T12:00', '2027-01-11T09:00', 'Casabó').total).toBe(20500);
  });
  it('15 días o más: 5% de descuento sobre el total', () => {
    const r = c('2027-01-04T12:00', '2027-01-19T09:00', 'Punta Carretas');
    expect([r.dias, r.descuentoPct, r.descuento, r.total]).toEqual([15, 5, 1875, 35625]);
    expect(c('2027-01-04T12:00', '2027-01-18T09:00', 'Punta Carretas').descuento).toBe(0);
  });
  it('menos de 3 días cobra el mínimo', () => {
    const r = c('2027-01-07T12:00', '2027-01-08T12:00');
    expect([r.diasReales, r.dias, r.total]).toEqual([1, 3, 9500]);
  });
  it('si incluye 24/12 el mínimo es 5 días y ese día vale $3.000', () => {
    const r = c('2026-12-22T12:00', '2026-12-24T12:00');
    expect([r.minimo, r.dias, r.diasEspeciales, r.total]).toEqual([5, 5, 1, 15000]);
  });
  it('barrio lejano suma $1.000 (con o sin tildes)', () => {
    expect(recargoBarrio(aj, 'casabo')).toBe(1000);
    expect(c('2026-12-18T12:00', '2026-12-21T08:00', 'Casabó').total).toBe(10500);
  });
  it('caso Emma: 23 años, Colón, 24/12 → mínimo 5 días = $21.000', () => {
    expect(c('2026-12-24T12:00', '2026-12-29T12:00', 'Colón', 23, 4).total).toBe(21000);
    expect(c('2026-12-23T12:00', '2026-12-28T12:00', 'Colón', 23, 4).total).toBe(21000);
    expect(c('2026-12-24T12:00', '2026-12-26T12:00', 'Colón', 23, 4).dias).toBe(5);
  });
  it('extra por poca antigüedad aunque tenga 25 o más', () => {
    expect(c('2026-12-18T12:00', '2026-12-21T08:00', 'Pocitos', 40, 1).total).toBe(12500);
    expect(c('2026-12-18T12:00', '2026-12-21T08:00', 'Pocitos', 25, 2).total).toBe(9500);
  });
  it('nunca sábado ni domingo', () => {
    expect(problemaDias(aj, parseLocal('2026-12-19T12:00')!, parseLocal('2026-12-22T12:00')!)).toContain('la entrega');
    expect(problemaDias(aj, parseLocal('2026-12-18T12:00')!, parseLocal('2026-12-21T08:00')!)).toBeNull();
  });
  it('fecha legible', () => { expect(humano(parseLocal('2026-12-21T08:00')!)).toBe('lunes 21/12/26 8hr'); });
  it('fecha inválida', () => { expect(parseLocal('2026-02-31T10:00')).toBeNull(); });
});

describe('documentos', () => {
  it('dígito verificador de la cédula', () => {
    expect(cedulaValida('1.234.567-2')).toBe(true);
    expect(cedulaValida('1.234.567-3')).toBe(false);
    expect(cedulaValida('987.654-4')).toBe(cedulaValida('0.987.654-4'));
  });
  it('libreta vencida', () => {
    expect(problemasLibreta({ cedula: '12345672', vencimiento: '2026-01-10' }, '2026-12-15')[0]).toContain('venció');
    expect(problemasLibreta({ cedula: '12345672', vencimiento: '2030-01-10' }, '2026-12-15')).toEqual([]);
    // Libreta española: el DNI no es una cédula uruguaya y no se rechaza.
    expect(problemasLibreta({ pais: 'España', cedula: '12345678-Z', vencimiento: '2028-10-21' }, '2026-12-15')).toEqual([]);
    expect(problemasLibreta({ pais: 'Uruguay', cedula: '12345678-Z', vencimiento: '2028-10-21' }, '2026-12-15')[0]).toContain('cédula');
    expect(problemasLibreta({ pais: 'España', cedula: 'X1', vencimiento: '2020-01-01' }, '2026-12-15')[0]).toContain('venció');
  });
  it('detecta marcas de IA en los metadatos', () => {
    const img = new TextEncoder().encode('\xff\xd8 ... <Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</...>');
    expect(marcasEnArchivo(img.buffer as ArrayBuffer).length).toBeGreaterThan(0);
    expect(marcasEnArchivo(new TextEncoder().encode('foto normal de camara').buffer as ArrayBuffer)).toEqual([]);
  });
});

describe('webhook', () => {
  it('lee mensajes de texto, fotos y ecos de Andrés', () => {
    const ev = leerWebhook({ entry: [{ changes: [
      { field: 'messages', value: { contacts: [{ wa_id: '59899123456', profile: { name: 'Juan' } }], messages: [
        { from: '59899123456', id: 'm1', type: 'text', text: { body: 'Hola' } },
        { from: '59899123456', id: 'm2', type: 'image', image: { id: 'MEDIA1', mime_type: 'image/jpeg' } },
      ] } },
      { field: 'smb_message_echoes', value: { message_echoes: [{ from: '598', to: '59899123456', type: 'text', text: { body: 'Te escribo yo' } }] } },
    ] }] });
    expect(ev).toEqual([
      { tipo: 'mensaje', waId: '59899123456', nombre: 'Juan', msgId: 'm1', kind: 'text', texto: 'Hola' },
      { tipo: 'mensaje', waId: '59899123456', nombre: 'Juan', msgId: 'm2', kind: 'image', texto: '', mediaId: 'MEDIA1', mime: 'image/jpeg' },
      { tipo: 'eco', waId: '59899123456', texto: 'Te escribo yo' },
    ]);
  });
});

describe('calendario', () => {
  it('convierte hora de Montevideo a UTC y pone aviso', () => {
    const t = ics([{ uid: 'x', inicio: parseLocal('2026-12-18T12:00')!, fin: parseLocal('2026-12-18T12:30')!, titulo: 'Entrega', avisoMin: 15 }]);
    expect(t).toContain('DTSTART:20261218T150000Z');
    expect(t).toContain('TRIGGER:-PT15M');
  });
});

import { AJUSTES_DEFAULT as DEFAULTS } from '../src/config';
import { cedulaLinda, datosPlantilla, fechaCorta, render } from '../src/negocio';
describe('texto de la reserva', () => {
  it('llena documento, categoría, vencimiento y nacimiento de la libreta', () => {
    const r = { id: 'r1', auto_id: 'sedan09', nombre: 'Joanna Gaba', direccion: 'General Antonio Diaz 4476', barrio: 'Cordón',
      inicio: '2026-12-18T12:30', fin: '2026-12-21T09:00', dias: 3, total: 9500 } as any;
    const t = render(DEFAULTS.plantillaReserva, datosPlantilla(DEFAULTS, r, 'joy-sedan',
      { cedula: '19301706', departamento: 'Canelones', categoria: 'A', vencimiento: '2032-11-10', fecha_nacimiento: '1976-12-15' }));
    expect(t).toContain('Documento: 1.930.170-6\nLibreta de: Canelones\nCategoría y Vto.: A 10/11/32\nFecha Nac.: 15/12/76');
    expect(t).toContain('💰 Total: $9.500');
    expect(t).toContain('seña de *$2.000*');
    expect(fechaCorta(Date.UTC(2026, 11, 18, 12, 30))).toBe('Vie.18/12/26 12:30');
  });
  it('libreta extranjera y datos que faltan', () => {
    expect(cedulaLinda('12345678-Z')).toBe('12345678-Z');
    const r = { nombre: 'X', direccion: 'Y', barrio: 'Z', inicio: '2026-12-15T21:00', fin: '2026-12-18T09:00', dias: 3, total: 9500 } as any;
    const t = render(DEFAULTS.plantillaReserva, datosPlantilla(DEFAULTS, r, 'alto', { pais: 'España', categoria: 'B', vencimiento: '2028-10-21' }));
    expect(t).toContain('Libreta de: España\nCategoría y Vto.: B 21/10/28');
    expect(t).not.toContain('Fecha Nac.');
    expect(t).not.toContain('Documento:');
    expect(t).not.toMatch(/\{\w+\}/);
  });
});

import { porHueco } from '../src/db';
describe('porHueco', () => {
  it('elige el auto que encaja justo en el hueco', () => {
    const autos = [{ id: 'j44' }, { id: 'j86' }];
    const rs = [
      { auto_id: 'j44', inicio: '2026-12-15T14:00', fin: '2027-01-04T09:00' },
      { auto_id: 'j44', inicio: '2027-01-08T12:00', fin: '2027-01-11T09:00' },
    ];
    expect(porHueco(autos, rs, '2027-01-04T11:30', '2027-01-08T08:00')[0].id).toBe('j44');
    expect(porHueco(autos, [], '2027-01-04T11:30', '2027-01-08T08:00')[0].id).toBe('j44');
  });
});

describe('barrio con departamento', () => {
  it('El Pinar (Canelones) cobra recargo de lejos', () => {
    const aj = { ...AJUSTES_DEFAULT, recargoLejos: { 'El Pinar': 1000 } };
    expect(recargoBarrio(aj, 'El Pinar (Canelones)')).toBe(1000);
  });
});

import { textoAdicionales } from '../src/negocio';
describe('conductor adicional', () => {
  it('arma el bloque', () => {
    const t = textoAdicionales([{ nombre: 'Juan Pérez', cedula: '12345678', categoria: 'A', vencimiento: '2030-01-26', fecha_nacimiento: '1990-01-03' }]);
    expect(t).toContain('👥 Conductor adicional: Juan Pérez');
    expect(t).toContain('Categoría y Vto.: A 26/01/30');
    expect(textoAdicionales(undefined)).toBe('');
  });
});

describe('texto con seña pagada', () => {
  it('no pide la seña si ya pagó', () => {
    const r = { nombre: 'Juan Pérez', inicio: '2027-01-04T11:30', fin: '2027-01-08T08:00', dias: 4, total: 12000, pagado: 2000 } as never;
    const t = render(AJUSTES_DEFAULT.plantillaReserva, datosPlantilla(AJUSTES_DEFAULT, r, 'alto'));
    expect(t).toContain('$12.000 (señado con $2.000)');
    expect(t).not.toContain('solicitud de pago');
    expect(t).toContain('El resto ($10.000)');
    expect(t).not.toMatch(/\n\n\n/);
  });
});

import { detectarPasadas } from '../src/peajes';
describe('peajes por GPS', () => {
  const P = [{ nombre: 'Pando', ruta: 'Interbalnearia', km: '45', lat: -34.78482, lon: -55.88853, radio: 150 },
    { nombre: 'Soca', ruta: 'Interbalnearia', km: '50,5', lat: -34.67226, lon: -55.76555, radio: 150 }];
  // Ida hacia el este por la Interbalnearia a ~100 km/h, un punto por minuto, y vuelta 3 horas después.
  const ida = Array.from({ length: 12 }, (_, i) => ({ t: 1000 + i * 60, lat: -34.7849, lon: -55.95 + i * 0.011 }));
  const vuelta = ida.map((p, i) => ({ ...p, t: 1000 + 3 * 3600 + i * 60, lon: -55.829 - i * 0.011 }));
  it('cuenta la pasada aunque el GPS no mande un punto justo en la cabina', () => {
    const r = detectarPasadas(ida, P);
    expect(r.map((x) => x.peaje)).toEqual(['Pando']);
  });
  it('ida y vuelta son dos pasadas; puntos repetidos no duplican', () => {
    expect(detectarPasadas([...ida, ...vuelta, ...ida], P)).toHaveLength(2);
  });
  it('un salto largo del GPS no inventa una pasada', () => {
    expect(detectarPasadas([{ t: 0, lat: -34.7849, lon: -56.1 }, { t: 600, lat: -34.7849, lon: -55.6 }], P)).toHaveLength(0);
  });
  it('lejos de los peajes no cuenta nada', () => {
    expect(detectarPasadas(ida.map((p) => ({ ...p, lat: -34.9 })), P)).toHaveLength(0);
  });
});

describe('cotizador de la web', () => {
  it('rechaza datos que no tienen sentido', async () => {
    const { leerPedido } = await import('../src/web');
    const base = { desde: '2099-01-02', hasta: '2099-01-05', edad: 30, antiguedad: 5, barrio: 'Pocitos' };
    expect(typeof leerPedido({ ...base, edad: 15 }, '08:00')).toBe('string');
    expect(typeof leerPedido({ ...base, barrio: '' }, '08:00')).toBe('string');
    expect(typeof leerPedido({ ...base, desde: '2026-01-02' }, '08:00')).toBe('string'); // en el pasado
  });
});

describe('radares', () => {
  const rd = { lat: -34.9, lon: -56.15, max: 60, lugar: 'Av. Ejemplo', origen: 'radar' as const, gestion: '' };
  // Puntos cada ~220 m hacia el este, pasando por el radar.
  const pista = (v: number) => [0, 1, 2, 3, 4].map((i) => ({ t: 1000 + i * 10, lat: -34.9, lon: -56.1544 + i * 0.0022, v }));
  it('avisa si pasó más rápido que la máxima', async () => {
    const { detectarExcesos } = await import('../src/peajes');
    const r = detectarExcesos(pista(82), [rd]);
    expect(r.length).toBe(1);
    expect(r[0].v).toBe(82);
  });
  it('no avisa si iba dentro del límite o lejos del radar', async () => {
    const { detectarExcesos } = await import('../src/peajes');
    expect(detectarExcesos(pista(55), [rd]).length).toBe(0);
    expect(detectarExcesos(pista(68), [rd]).length).toBe(0);
    expect(detectarExcesos(pista(90).map((p) => ({ ...p, lat: -34.91 })), [rd]).length).toBe(0);
  });
});

describe('precio lunes a jueves / fin de semana', () => {
  const aj = { ...AJUSTES_DEFAULT, precioDia: 2200, precioFinde: 2800, especiales: {}, diasCerrados: [], feriados: ['07-18'] };
  const t = (s: string) => Date.parse(s + ':00Z');
  it('cobra cada día a su precio', () => {
    // Jue 14/1 11:30 → dom 17/1 → lun 18/1 8:00: jue (2200) + vie, sáb, dom (2800)
    const c = cotizar(aj, t('2027-01-14T11:30'), t('2027-01-18T08:00'), null)!;
    expect(c.dias).toBe(4);
    expect(c.alquiler).toBe(2200 + 3 * 2800);
    expect(c.diasFinde).toBe(3);
  });
  it('lunes a jueves al precio de semana', () => {
    const c = cotizar(aj, t('2027-01-11T11:30'), t('2027-01-14T08:00'), null)!;
    expect(c.alquiler).toBe(3 * 2200);
  });
  it('feriado al precio de fin de semana; sin precio de finde, todo igual', () => {
    expect(cotizar(aj, t('2027-07-19T11:30'), t('2027-07-22T08:00'), null)!.alquiler).toBe(3 * 2200);
    expect(cotizar(aj, t('2027-07-18T11:30'), t('2027-07-21T08:00'), null)!.alquiler).toBe(2800 + 2 * 2200);
    expect(cotizar({ ...aj, precioFinde: null }, t('2027-01-14T11:30'), t('2027-01-18T08:00'), null)!.alquiler).toBe(4 * 2200);
  });
});

describe('barrios del INE', () => {
  it('un nombre del mismo barrio paga el mismo recargo', () => {
    for (const b of ['Bella Italia', 'Pajas Blancas', 'Abayubá', 'Melilla', 'Toledo Chico', 'Villa García']) expect(recargoBarrio(AJUSTES_DEFAULT, b)).toBe(1000);
    expect(recargoBarrio(AJUSTES_DEFAULT, 'Pocitos')).toBe(0);
    expect(recargoBarrio(AJUSTES_DEFAULT, 'Malvín Norte')).toBe(0);
    expect(recargoBarrio(AJUSTES_DEFAULT, 'Cerro')).toBe(0);
  });
});

describe('cabinas de peaje', () => {
  it('saca los radares de 30 o menos pegados a un peaje', async () => {
    const { sinCabinas } = await import('../src/peajes');
    const r = (lat: number, max: number) => ({ lat, lon: -55.88, max, lugar: '', origen: 'radar' as const, gestion: '' });
    const out = sinCabinas([r(-34.785, 20), r(-34.785, 60), r(-34.70, 30)], [{ lat: -34.7852, lon: -55.8801 }]);
    expect(out.map((x) => x.max)).toEqual([60, 30]);
  });
});

describe('teléfono en ajustes', () => {
  it('si quedaron fechas en el teléfono vuelve al de siempre', async () => {
    const m = await import('../src/config');
    const f = Object.values(m).find((x) => typeof x === 'function' && x.length <= 1 && String(x).includes('AJUSTES_DEFAULT')) as (g: unknown) => { telefono: string };
    expect(f({ telefono: '24/12, 25/12, 31/12, 1/1' }).telefono).toBe('098 098 098');
    expect(f({ telefono: '099 111 222' }).telefono).toBe('099 111 222');
  });
});

describe('departamento de la libreta en la reserva', () => {
  it('la plantilla guardada sin departamento lo agrega', async () => {
    const f = (Object.values(await import('../src/config')) as unknown[]).find((x) => typeof x === 'function' && String(x).includes('AJUSTES_DEFAULT')) as (g: unknown) => { plantillaReserva: string };
    const p = f({ plantillaReserva: 'Documento: {documento}\nCategoría y Vto.: {categoria} {vencimiento}' }).plantillaReserva;
    expect(p).toBe('Documento: {documento}\nLibreta de: {departamento}\nCategoría y Vto.: {categoria} {vencimiento}');
    expect(AJUSTES_DEFAULT.plantillaReserva).toContain('Libreta de: {departamento}');
  });
});

describe('promociones', () => {
  const t = (s: string) => Date.parse(s + ':00Z');
  const aj = { ...AJUSTES_DEFAULT, promos: [{ id: 'x', nombre: 'Fin de año', entrega: '2026-12-31', entregaHasta: '13:00', devolucion: '2027-01-04', total: 10500, activa: true }] };
  it('precio fijo y vale aunque el día esté cerrado', () => {
    const c = cotizar(aj, t('2026-12-31T11:30'), t('2027-01-04T08:00'), 'Cordón', null, { edad: 40, antiguedad: 10 })!;
    expect(c.total).toBe(10500);
    expect(c.promo).toBe('Fin de año');
    expect(problemaDias(aj, t('2026-12-31T11:30'), t('2027-01-04T08:00'))).toBeNull();
  });
  it('no vale después de la hora, otro día o pausada', () => {
    expect(cotizar(aj, t('2026-12-31T14:00'), t('2027-01-04T08:00'), 'Cordón')!.promo).toBeFalsy();
    expect(cotizar(aj, t('2026-12-31T11:30'), t('2027-01-05T08:00'), 'Cordón')!.promo).toBeFalsy();
    expect(cotizar({ ...aj, promos: [{ ...aj.promos[0], activa: false }] }, t('2026-12-31T11:30'), t('2027-01-04T08:00'), 'Cordón')!.promo).toBeFalsy();
    // Joven, libreta nueva o barrio lejano: precio normal.
    expect(cotizar(aj, t('2026-12-31T11:30'), t('2027-01-04T08:00'), 'Cordón', null, { edad: 22, antiguedad: 5 })!.promo).toBeFalsy();
    expect(cotizar(aj, t('2026-12-31T11:30'), t('2027-01-04T08:00'), 'Cordón', null, { edad: 40, antiguedad: 1 })!.promo).toBeFalsy();
    expect(cotizar(aj, t('2026-12-31T11:30'), t('2027-01-04T08:00'), 'Bella Italia', null, { edad: 40, antiguedad: 10 })!.promo).toBeFalsy();
  });
});

describe('Paso Carrasco', () => {
  it('paga recargo aunque el ajuste guardado no lo tenga', async () => {
    const m = await import('../src/config');
    const aj = m.mezclar({ recargoLejos: { Casabó: 1000 } } as never);
    expect(recargoBarrio(aj, 'paso carrasco')).toBe(1000);
  });
});
