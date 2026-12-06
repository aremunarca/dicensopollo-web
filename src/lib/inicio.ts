import 'server-only';
import { prisma } from './prisma';
import { CONTENIDO_INICIO_DEFAULTS, type ClaveInicio, type ContenidoInicio } from './inicio-tipos';

export async function listarContenidoInicio(): Promise<ContenidoInicio[]> {
  const filas = await prisma.contenidoInicio.findMany({ orderBy: { orden: 'asc' } });
  const guardadas = new Map(filas.map((fila) => [fila.clave, fila]));
  return CONTENIDO_INICIO_DEFAULTS.map((base) => {
    const fila = guardadas.get(base.clave);
    return { ...base, ...fila, tamanoTextoAro: fila?.tamanoTextoAro ?? 21 };
  }) as ContenidoInicio[];
}

export async function actualizarContenidoInicio(clave: ClaveInicio, campos: Pick<ContenidoInicio, 'etiqueta' | 'titulo' | 'subtitulo' | 'tamanoTextoAro' | 'colorFondo' | 'texto' | 'imagen' | 'alt'>) {
  const base = CONTENIDO_INICIO_DEFAULTS.find((seccion) => seccion.clave === clave)!;
  return prisma.contenidoInicio.upsert({
    where: { clave },
    create: { ...base, ...campos },
    update: campos,
  });
}