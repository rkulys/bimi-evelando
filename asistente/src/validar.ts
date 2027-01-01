// Controles objetivos sobre los documentos, además de lo que mira Claude en la foto.

/** Dígito verificador de la cédula uruguaya (ej. 1.234.567-2). */
export function cedulaValida(ci: string): boolean {
  const d = ci.replace(/\D/g, '');
  if (d.length < 7 || d.length > 8) return false;
  const base = d.slice(0, -1).padStart(7, '0');
  const suma = [...'2987634'].reduce((s, p, i) => s + Number(p) * Number(base[i]), 0);
  return (10 - (suma % 10)) % 10 === Number(d.at(-1));
}

const MARCAS: [RegExp, string][] = [
  [/trainedAlgorithmicMedia|compositeSynthetic|algorithmicMedia/i, 'la imagen dice en sus datos internos que fue generada con IA'],
  [/c2pa|jumbf/i, 'la imagen tiene credenciales de contenido (C2PA): suele indicar IA o edición'],
  [/midjourney|dall[·\-\s]?e|stable ?diffusion|openai|chatgpt|firefly|imagen ?[34]|gemini|grok|flux|leonardo\.ai|ideogram/i, 'la imagen menciona una herramienta de IA en sus datos internos'],
  [/\b(photoshop|lightroom|gimp|snapseed|picsart|canva|pixlr|facetune)\b/i, 'la imagen pasó por un editor de fotos (puede ser solo un recorte)'],
];

/** Busca en los metadatos del archivo marcas de IA o de edición. WhatsApp suele borrar metadatos: no encontrar nada no prueba que sea real. */
export function marcasEnArchivo(bytes: ArrayBuffer): string[] {
  const u = new Uint8Array(bytes);
  const trozo = (a: number, b: number) => new TextDecoder('latin1').decode(u.subarray(a, b));
  const texto = trozo(0, Math.min(u.length, 262_144)) + trozo(Math.max(0, u.length - 65_536), u.length);
  return [...new Set(MARCAS.filter(([re]) => re.test(texto)).map(([, m]) => m))];
}

/** ¿La libreta es de otro país? Se aceptan; solo cambia qué se controla. */
export function esExtranjera(datos: Record<string, unknown>): boolean {
  const pais = String(datos.pais ?? '').trim().toLowerCase();
  return !!pais && !/^(uruguay|uy|rou|república oriental del uruguay)$/.test(pais);
}

/** Problemas objetivos en los datos leídos de la libreta. */
export function problemasLibreta(datos: Record<string, unknown>, hoy: string): string[] {
  const p: string[] = [];
  const ci = String(datos.cedula ?? '');
  // El dígito verificador es solo de la cédula uruguaya: en una libreta extranjera el número es otro documento.
  if (ci && !esExtranjera(datos) && !cedulaValida(ci)) p.push(`la cédula ${ci} no es válida (no cierra el dígito verificador): o se leyó mal o el documento es falso`);
  const v = String(datos.vencimiento ?? '');
  if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) p.push(`no se entiende el vencimiento "${v}"`);
  else if (v && v < hoy) p.push(`la libreta venció el ${v.split('-').reverse().join('/')}`);
  return p;
}
