// Reglas del negocio. Se pueden cambiar desde el panel (Ajustes); estos son los valores iniciales.
export interface Modelo { id: string; nombre: string; precioDia?: number | null }

/** Promoción puntual: entrega un día (hasta cierta hora), devolución otro día, a un precio total fijo. */
export interface Promo { id: string; nombre: string; entrega: string; entregaHasta?: string; devolucion: string; total: number; activa: boolean }

export interface Ajustes {
  negocio: string;
  nombreHumano: string;                 // quien aprueba las reservas
  botActivo: boolean;
  modelos: Modelo[];
  precioDia: number;                    // de lunes a jueves
  precioFinde: number | null;
  promos: Promo[];                      // promociones puntuales (Ajustes → Promociones)           // viernes, sábado, domingo y feriados (vacío = igual que precioDia)
  feriados: string[];                   // "MM-DD" todos los años o "AAAA-MM-DD" (Carnaval, Turismo): cobran precioFinde
  precioPeaje: number;                  // lo que se cobra por cada pasada por un peaje (SUCIVE)
  especiales: Record<string, number>;   // "MM-DD" → precio de ese día
  minDias: number;
  minDiasFiestas: number;               // mínimo si el alquiler incluye una fecha especial (24/12, 31/12)
  envio: number;                        // costo fijo: lavado + entrega + retiro
  diasEnvioGratis: number;
  descuentoLargoDias: number;           // desde cuántos días se hace el descuento por alquiler largo
  descuentoLargoPct: number;            // % de descuento sobre el total (0 = sin descuento)
  barriosCerca: string[];               // cerca de Pocitos: envío gratis desde diasEnvioGratis
  recargoLejos: Record<string, number>; // barrio alejado → recargo (siempre se cobra)
  barriosNoLlegamos: string[];
  diasCerrados: string[];              // "MM-DD": no hay entregas ni devoluciones; un alquiler que los incluya lleva el mínimo de fiestas
  soloDiasHabiles: boolean;             // entregas y devoluciones solo de lunes a viernes
  toleranciaHoras: number;
  horaDevolucion: string;               // hora habitual de retiro del auto ("08:00")
  telefono: string;                    // se muestra en el calendario del cliente
  horaDevolucionMax: string;            // lo más tarde que se puede retirar ("09:00")
  sena: number;
  horasParaSena: number;                // desde que se envía la reserva: el auto queda bloqueado este tiempo esperando la seña
  extraJovenPorDia: number;             // extra por día cobrado si es menor de edadSinExtra o tiene menos de antiguedadSinExtra
  edadSinExtra: number;
  antiguedadSinExtra: number;
  edadMinima: number | null;
  antiguedadMinimaAnios: number | null;
  pausaHorasSiIntervengo: number;
  avisoMin: number;
  infoExtra: string;
  plantillaReserva: string;
  formasPago: string;                   // cuentas para transferir, una por renglón (se muestran al cobrar)
  aprendido: { id: string; texto: string; ts: string }[]; // correcciones de Andrés: reglas que pisan a las demás
}

export const AJUSTES_DEFAULT: Ajustes = {
  negocio: 'Don Andrés Rent a Car',
  nombreHumano: 'Andrés',
  botActivo: true,
  modelos: [
    { id: 'joy-sedan', nombre: 'Chevrolet Joy Sedán' },
    { id: 'joy-hatch', nombre: 'Chevrolet Joy Hatch' },
    { id: 'alto', nombre: 'Suzuki Alto' },
  ],
  precioDia: 2500,
  precioFinde: null,
  promos: [],
  feriados: ['01-01', '01-06', '05-01', '06-19', '07-18', '08-25', '10-12', '11-02', '12-25'],
  precioPeaje: 232,
  especiales: { '12-24': 3000, '12-31': 3000 },
  minDias: 3,
  minDiasFiestas: 5,
  envio: 2000,
  diasEnvioGratis: 7,
  descuentoLargoDias: 15,
  descuentoLargoPct: 5,
  barriosCerca: [
    'Pocitos', 'Pocitos Nuevo', 'Punta Carretas', 'Parque Rodó', 'Cordón', 'Tres Cruces', 'Parque Batlle',
    'Villa Dolores', 'Buceo', 'La Blanqueada', 'Malvín', 'Palermo', 'Centro', 'Barrio Sur', 'Larrañaga',
  ],
  recargoLejos: {
    'Casabó': 1000, 'Santiago Vázquez': 1000, 'Paso de la Arena': 1000, 'Colón': 1000,
    'Lezica': 1000, 'Manga': 1000, 'Punta de Rieles': 1000, 'Bañados de Carrasco': 1000, 'Paso Carrasco': 1000,
  },
  barriosNoLlegamos: [],
  diasCerrados: ['12-24', '12-25', '12-31', '01-01'],
  soloDiasHabiles: true,
  toleranciaHoras: 3,
  horaDevolucion: '08:00',
  telefono: '098 098 098',
  horaDevolucionMax: '09:00',
  sena: 2000,
  horasParaSena: 2,
  extraJovenPorDia: 1000,
  edadSinExtra: 25,
  antiguedadSinExtra: 2,
  edadMinima: null,
  antiguedadMinimaAnios: null,
  pausaHorasSiIntervengo: 12,
  avisoMin: 15,
  formasPago: '',
  aprendido: [],
  infoExtra: 'Entregamos y retiramos el auto en el domicilio del cliente en Montevideo. El precio incluye lavado, entrega y retiro. Se reserva con una seña que se paga con la solicitud de pago de WhatsApp; el resto se paga en efectivo o transferencia cuando llevamos el auto. Alquilamos sin depósito: se firma un contrato y un vale al entregar el auto; sin eso el alquiler no se concreta. Los peajes ($232 cada pasada) se pagan el día de la devolución, en efectivo o por transferencia. La nafta se devuelve en la misma medida aproximada en que se entregó.',
  plantillaReserva: `✅ *RESERVA APROBADA*

👤 Cliente: {nombre}
📱 Celular: {telefono}
🚗 Auto: {modelo}
💰 Total: {total}{senado}

📍 Entrega: {desde}
📍 Devolución: {hasta}
🏠 Dirección: {direccion}, {barrio}

Documento: {documento}
Libreta de: {departamento}
Categoría y Vto.: {categoria} {vencimiento}
Fecha Nac.: {nacimiento}
{adicional}

Envío y retiro a domicilio
> Los peajes se pagan el mismo día de devolución, efectivo o por transferencia a $232 cada pasada y nos manda el comprobante por acá.

Para confirmarla te mando ahora una *solicitud de pago* por WhatsApp para la seña de *{sena}*. Tenés *{horasSena} horas* para pagarla; después el auto se libera.

El resto ({resto}) lo pagás cuando te llevamos el auto.
Te avisamos 15 minutos antes de llegar. ¡Gracias por elegirnos!

Andrés
Don Andrés Rent a Car
098 098 098
http://instagram.com/donandresrentacar`,
};

export function mezclar(guardado: Partial<Ajustes> | null): Ajustes {
  const aj = { ...AJUSTES_DEFAULT, ...(guardado ?? {}) };
  // Primera promo, pedida el 31/12/26: entrega hoy hasta las 13hr, devolución el lunes 4/1, $10.500.
  if (guardado && (guardado as Partial<Ajustes>).promos === undefined)
    aj.promos = [{ id: 'fin2026', nombre: 'Fin de año', entrega: '2026-12-31', entregaHasta: '13:00', devolucion: '2027-01-04', total: 10500, activa: true }];
  // Un error del panel guardó los días cerrados («24/12, 25/12…») en el teléfono: se vuelve al de siempre.
  if (/\d\/\d/.test(aj.telefono ?? '')) aj.telefono = AJUSTES_DEFAULT.telefono;
  // Paso Carrasco es Canelones: paga recargo (pedido 2/1/27). Para no cobrarlo, poné 0 en vez de borrarlo.
  if (aj.recargoLejos && !Object.keys(aj.recargoLejos).some((k) => k.toLowerCase() === 'paso carrasco')) aj.recargoLejos = { ...aj.recargoLejos, 'Paso Carrasco': 1000 };
  // La reserva dice de qué departamento (o país) es la libreta.
  if (aj.plantillaReserva && !aj.plantillaReserva.includes('{departamento}') && aj.plantillaReserva.includes('Categoría y Vto.: {categoria}'))
    aj.plantillaReserva = aj.plantillaReserva.replace('Categoría y Vto.: {categoria}', 'Libreta de: {departamento}\nCategoría y Vto.: {categoria}');
  return aj;
}

export const money = (n: number) => '$' + Math.round(n).toLocaleString('es-UY').replace(/,/g, '.');
