// Reglas del negocio. Se pueden cambiar desde el panel (Ajustes); estos son los valores iniciales.
export interface Modelo { id: string; nombre: string; precioDia?: number | null }

export interface Ajustes {
  negocio: string;
  botActivo: boolean;
  modelos: Modelo[];
  precioDia: number;
  especiales: Record<string, number>; // "MM-DD" → precio de ese día
  envio: number;                      // lavado + entrega + retiro
  minDias: number;
  diasEnvioGratis: number;
  toleranciaHoras: number;
  recargoLejos: Record<string, number>; // barrio → recargo
  barriosNoLlegamos: string[];
  edadMinima: number | null;
  antiguedadMinimaAnios: number | null;
  horasParaDocumentos: number;
  pausaHorasSiIntervengo: number;
  avisoMin: number;
  infoExtra: string;                  // lo que el asistente debe saber (seña, combustible, horarios…)
  plantillaReserva: string;
}

export const AJUSTES_DEFAULT: Ajustes = {
  negocio: 'Evelando',
  botActivo: true,
  modelos: [
    { id: 'joy-sedan', nombre: 'Chevrolet Joy Sedán' },
    { id: 'joy-hatch', nombre: 'Chevrolet Joy Hatch' },
    { id: 'alto', nombre: 'Suzuki Alto' },
  ],
  precioDia: 2500,
  especiales: { '12-24': 3000, '12-31': 3000 },
  envio: 2000,
  minDias: 3,
  diasEnvioGratis: 7,
  toleranciaHoras: 3,
  recargoLejos: {
    'Casabó': 1000, 'Santiago Vázquez': 1000, 'Paso de la Arena': 1000, 'Colón': 1000,
    'Lezica': 1000, 'Manga': 1000, 'Punta de Rieles': 1000, 'Bañados de Carrasco': 1000,
  },
  barriosNoLlegamos: [],
  edadMinima: null,
  antiguedadMinimaAnios: null,
  horasParaDocumentos: 24,
  pausaHorasSiIntervengo: 12,
  avisoMin: 15,
  infoExtra: 'Entregamos y retiramos el auto en el domicilio del cliente en Montevideo. El precio incluye lavado, entrega y retiro.',
  plantillaReserva: `✅ *RESERVA CONFIRMADA*

👤 Cliente: {nombre}
🚗 Auto: {modelo}

📍 Entrega: {desde}
📍 Devolución: {hasta}
🏠 Dirección: {direccion}, {barrio}

🗓️ Días: {dias}
💰 Total: {total}

Te avisamos 15 minutos antes de llegar. ¡Gracias por elegirnos!`,
};

export function mezclar(guardado: Partial<Ajustes> | null): Ajustes {
  return { ...AJUSTES_DEFAULT, ...(guardado ?? {}) };
}

export const money = (n: number) => '$' + Math.round(n).toLocaleString('es-UY').replace(/,/g, '.');
