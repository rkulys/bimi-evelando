import { describe, expect, it } from 'vitest';
import { AJUSTES_DEFAULT } from '../src/config';
import { parseLocal, humano } from '../src/fechas';
import { cotizar, recargoBarrio } from '../src/precio';
import { leerWebhook } from '../src/whatsapp';
import { ics } from '../src/negocio';

const aj = AJUSTES_DEFAULT;
const c = (a: string, b: string, rec = 0) => cotizar(aj, parseLocal(a)!, parseLocal(b)!, rec)!;

describe('precios (ejemplos de la dueña)', () => {
  it('viernes 12:00 a lunes 10:00 = 3 días, $9.500', () => {
    const r = c('2026-12-18T12:00', '2026-12-21T10:00');
    expect([r.dias, r.total]).toEqual([3, 9500]);
  });
  it('lunes 12:00 a lunes 09:00 = 7 días sin envío, $17.500', () => {
    const r = c('2027-01-04T12:00', '2027-01-11T09:00');
    expect([r.dias, r.envio, r.total]).toEqual([7, 0, 17500]);
  });
  it('menos de 3 días cobra el mínimo', () => {
    const r = c('2027-01-08T12:00', '2027-01-09T12:00');
    expect([r.diasReales, r.dias, r.total]).toEqual([1, 3, 9500]);
  });
  it('24/12 a $3.000', () => {
    const r = c('2026-12-23T12:00', '2026-12-26T10:00');
    expect([r.diasEspeciales, r.total]).toEqual([1, 10000]);
  });
  it('barrio lejano suma recargo (con o sin tildes)', () => {
    expect(recargoBarrio(aj, 'casabo')).toBe(1000);
    expect(c('2026-12-18T12:00', '2026-12-21T10:00', recargoBarrio(aj, 'Casabó')).total).toBe(10500);
    expect(recargoBarrio(aj, 'Pocitos')).toBe(0);
  });
  it('fecha legible', () => { expect(humano(parseLocal('2026-12-18T12:00')!)).toBe('viernes 18/12 12:00'); });
  it('fecha inválida', () => { expect(parseLocal('2026-02-31T10:00')).toBeNull(); });
});

describe('webhook', () => {
  it('lee mensajes de texto, fotos y ecos de la dueña', () => {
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
