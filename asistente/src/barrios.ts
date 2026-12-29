// Los 62 barrios de Montevideo según el INE (mapa de la Intendencia, «Barrios según INE»).
// Cada grupo es un barrio del INE con los nombres que incluye. Sirve para que un nombre dentro del
// mismo barrio (Bella Italia → Punta de Rieles) tenga el mismo envío, recargo o «no llegamos».
export const BARRIOS_INE: string[][] = [
  ['Ciudad Vieja'], ['Centro'], ['Barrio Sur'], ['Cordón'], ['Palermo'], ['Parque Rodó'], ['Punta Carretas'], ['Pocitos'],
  ['Buceo'], ['Parque Batlle', 'Villa Dolores'], ['Malvín'], ['Malvín Norte'], ['Punta Gorda'], ['Carrasco'], ['Carrasco Norte'],
  ['Bañados de Carrasco'], ['Maroñas', 'Parque Guaraní'], ['Flor de Maroñas'], ['Las Canteras'], ['Punta de Rieles', 'Bella Italia'],
  ['Jardines del Hipódromo'], ['Ituzaingó'], ['Unión'], ['Villa Española'], ['Mercado Modelo', 'Bolívar'], ['Castro', 'Pérez Castellanos'],
  ['Cerrito'], ['Las Acacias'], ['Aires Puros'], ['Casavalle'], ['Piedras Blancas'], ['Manga', 'Toledo Chico'], ['Paso de las Duranas'],
  ['Peñarol', 'Lavalleja'], ['Cerro'], ['Casabó', 'Pajas Blancas'], ['La Paloma', 'Tomkinson'], ['La Teja'], ['Prado', 'Nueva Savona'],
  ['Capurro', 'Bella Vista'], ['Aguada'], ['Reducto'], ['Atahualpa'], ['Jacinto Vera'], ['La Figurita'], ['Larrañaga'], ['La Blanqueada'],
  ['Villa Muñoz', 'Retiro'], ['La Comercial'], ['Tres Cruces'], ['Brazo Oriental'], ['Sayago'], ['Conciliación'], ['Belvedere'],
  ['Nuevo París'], ['Tres Ombúes', 'Victoria'], ['Paso de la Arena'], ['Colón Sureste', 'Abayubá', 'Colón'], ['Colón Centro y Noroeste', 'Colón'],
  ['Lezica', 'Melilla'], ['Villa García', 'Manga rural', 'Manga'], ['Manga'],
];
