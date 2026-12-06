import { autorizar, error, json, manejar, readJson } from '@/lib/api';
import { SOLO_GERENTE } from '@/lib/auth';
import { actualizarContenidoInicio } from '@/lib/inicio';
import { CONTENIDO_INICIO_DEFAULTS, type ClaveInicio } from '@/lib/inicio-tipos';

const MAXIMOS = { etiqueta: 120, titulo: 240, subtitulo: 240, texto: 2000, imagen: 500, alt: 255, colorFondo: 7 } as const;
const CAMPOS = Object.keys(MAXIMOS) as (keyof typeof MAXIMOS)[];
const TAMANO_ARO_MIN = 14;
const TAMANO_ARO_MAX = 26;

/** PATCH /api/admin/inicio — actualiza los textos o la imagen de una sección de la portada. */
export async function PATCH(req: Request) {
  const auth = await autorizar(req, SOLO_GERENTE);
  if (auth.denegado) return auth.denegado;
  const body = await readJson(req);
  if (!body || typeof body.clave !== 'string') return error('Cuerpo JSON inválido.');

  const clave = CONTENIDO_INICIO_DEFAULTS.find((seccion) => seccion.clave === body.clave)?.clave;
  if (!clave) return error('La sección no existe.', 404);
  const tamanoTextoAro = body.tamanoTextoAro;
  if (typeof tamanoTextoAro !== 'number' || !Number.isInteger(tamanoTextoAro) || tamanoTextoAro < TAMANO_ARO_MIN || tamanoTextoAro > TAMANO_ARO_MAX) {
    return error(`El tamaño del texto circular debe estar entre ${TAMANO_ARO_MIN} y ${TAMANO_ARO_MAX} px.`);
  }

  const campos = {} as Record<(typeof CAMPOS)[number], string>;
  for (const campo of CAMPOS) {
    const valor = body[campo];
    if (typeof valor !== 'string') return error(`El campo "${campo}" debe ser texto.`);
    if (valor.length > MAXIMOS[campo]) return error(`El campo "${campo}" supera el máximo de ${MAXIMOS[campo]} caracteres.`);
    campos[campo] = valor.trim();
  }
  if (campos.imagen && (!campos.imagen.startsWith('/') || campos.imagen.startsWith('//'))) {
    return error('La imagen debe ser una ruta local del sitio.');
  }
  if (!/^#[0-9a-f]{6}$/i.test(campos.colorFondo)) return error('El color de fondo debe ser un hexadecimal válido.');

  return manejar(async () => json(await actualizarContenidoInicio(clave as ClaveInicio, { ...campos, tamanoTextoAro })));
}