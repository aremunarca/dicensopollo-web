export const CONTENIDO_INICIO_DEFAULTS = [
  {
    clave: 'hero', nombre: 'Portada principal', etiqueta: 'Dicensopollo', titulo: 'El más rico, el más sabroso',
    subtitulo: 'DICENSO POLLO ✦ RESTAURANTE CRIOLLO VENEZOLANO ✦ MÁS RICO ✦ MÁS SABROSO ✦',
    texto: 'Seleccionamos el mejor pollo y lo preparamos con recetas que resaltan su sabor: doradito, jugosito y delicioso, con papas crujientes y ensalada fresca.',
    imagen: '/marca/pollo-fuego.webp', alt: 'Pollo asado dorado con papas', colorFondo: '#51241e', orden: 1,
  },
  {
    clave: 'ticker', nombre: 'Cinta de especialidades', etiqueta: '', titulo: '', subtitulo: '',
    texto: 'Pollos asados\nPapas fritas\nEmpanadas\nArepas\nCachapas\nCompletos\nColaciones\nSopaipillas\nDelivery', imagen: '', alt: '', colorFondo: '#b92e20', orden: 2,
  },
  {
    clave: 'favoritos', nombre: 'Favoritos', etiqueta: 'Los que más salen', titulo: 'Los favoritos de la casa', subtitulo: '', texto: '', imagen: '', alt: '', colorFondo: '#f2dfc5', orden: 3,
  },
  {
    clave: 'carta', nombre: 'Carta', etiqueta: 'Elige, agrega y envía', titulo: 'La carta', subtitulo: '', texto: '', imagen: '', alt: '', colorFondo: '#eaf0eb', orden: 4,
  },
  {
    clave: 'pasos', nombre: 'Cómo pedir', etiqueta: 'Así de fácil', titulo: 'Cómo pedir', subtitulo: '', texto: '', imagen: '', alt: '', colorFondo: '#285849', orden: 5,
  },
  {
    clave: 'paso-1', nombre: 'Paso 1', etiqueta: '', titulo: 'Arma tu comanda', subtitulo: '',
    texto: 'Elige el tamaño o el relleno en cada plato y agrégalo. Tu comanda se guarda mientras navegas.', imagen: '', alt: '', colorFondo: '#f0dfc7', orden: 6,
  },
  {
    clave: 'paso-2', nombre: 'Paso 2', etiqueta: '', titulo: 'Envíala por WhatsApp', subtitulo: '',
    texto: 'Completa tus datos y la comanda llega a la cocina con el detalle y el total.', imagen: '', alt: '', colorFondo: '#e3eee8', orden: 7,
  },
  {
    clave: 'paso-3', nombre: 'Paso 3', etiqueta: '', titulo: 'Recibe o retira', subtitulo: '',
    texto: 'Te confirmamos por WhatsApp. Delivery a tu puerta o retiro en Av. Aviador Bleriot 2241.', imagen: '', alt: '', colorFondo: '#f5e9d1', orden: 8,
  },
  {
    clave: 'local', nombre: 'El local', etiqueta: 'Ubícanos', titulo: 'Te esperamos en {sucursal}', subtitulo: '',
    texto: '¿Listo para probar el mejor pollo? Calidad y sabor en cada bocado. Visítanos o pide por WhatsApp.',
    imagen: '/marca/local.webp', alt: 'Fachada de Dicenso Pollo', colorFondo: '#e1ece6', orden: 9,
  },
  {
    clave: 'marca', nombre: 'Logo del sitio', etiqueta: '', titulo: '', subtitulo: '', texto: '',
    imagen: '/marca/logo-dicenso.webp', alt: 'Dicenso Pollo', colorFondo: '#f2dfc5', orden: 10,
  },
  {
    clave: 'pie', nombre: 'Pie de página', etiqueta: '', titulo: '', subtitulo: '', texto: 'El más rico, el más sabroso', imagen: '', alt: '', colorFondo: '#5c3229', orden: 11,
  },
] as const;

export type ClaveInicio = (typeof CONTENIDO_INICIO_DEFAULTS)[number]['clave'];
export type ContenidoInicio = {
  clave: ClaveInicio;
  nombre: string;
  etiqueta: string;
  titulo: string;
  subtitulo: string;
  tamanoTextoAro: number;
  colorFondo: string;
  texto: string;
  imagen: string;
  alt: string;
  orden: number;
};

export const contenidoInicioPorClave = (lista: ContenidoInicio[]) =>
  Object.fromEntries(lista.map((seccion) => [seccion.clave, seccion])) as Record<ClaveInicio, ContenidoInicio>;

const luminancia = (hex: string) => {
  const canales = hex.slice(1).match(/.{2}/g)?.map((canal) => parseInt(canal, 16) / 255) ?? [0, 0, 0];
  const lineales = canales.map((canal) => canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4);
  return lineales[0] * 0.2126 + lineales[1] * 0.7152 + lineales[2] * 0.0722;
};

export function estiloColorFondo(hex: string) {
  const l = luminancia(hex);
  const contraste = (fondo: number) => (Math.max(l, fondo) + 0.05) / (Math.min(l, fondo) + 0.05);
  const usarTinta = contraste(0.012) >= contraste(0.92);
  return {
    '--fondo-seccion': hex,
    '--texto-seccion': usarTinta ? '#2a1d18' : '#fff4e2',
    '--texto-secundario': usarTinta ? '#5d4a3e' : 'rgba(255, 244, 226, .78)',
    '--acento-seccion': usarTinta ? '#a31f17' : '#ffd447',
    '--borde-seccion': usarTinta ? 'rgba(42, 29, 24, .18)' : 'rgba(255, 244, 226, .2)',
  } as React.CSSProperties;
}