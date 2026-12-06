export const CONTENIDO_INICIO_DEFAULTS = [
  {
    clave: 'hero', nombre: 'Portada principal', etiqueta: 'El más rico,', titulo: 'el más sabroso',
    subtitulo: 'DICENSO POLLO ✦ RESTAURANTE CRIOLLO VENEZOLANO ✦ MÁS RICO ✦ MÁS SABROSO ✦',
    texto: 'Seleccionamos el mejor pollo y lo preparamos con recetas que resaltan su sabor: doradito, jugosito y delicioso, con papas crujientes y ensalada fresca.',
    imagen: '/marca/pollo-fuego.webp', alt: 'Pollo asado dorado con papas', orden: 1,
  },
  {
    clave: 'ticker', nombre: 'Cinta de especialidades', etiqueta: '', titulo: '', subtitulo: '',
    texto: 'Pollos asados\nPapas fritas\nEmpanadas\nArepas\nCachapas\nCompletos\nColaciones\nSopaipillas\nDelivery', imagen: '', alt: '', orden: 2,
  },
  {
    clave: 'favoritos', nombre: 'Favoritos', etiqueta: 'Los que más salen', titulo: 'Los favoritos de la casa', subtitulo: '', texto: '', imagen: '', alt: '', orden: 3,
  },
  {
    clave: 'carta', nombre: 'Carta', etiqueta: 'Elige, agrega y envía', titulo: 'La carta', subtitulo: '', texto: '', imagen: '', alt: '', orden: 4,
  },
  {
    clave: 'pasos', nombre: 'Cómo pedir', etiqueta: 'Así de fácil', titulo: 'Cómo pedir', subtitulo: '', texto: '', imagen: '', alt: '', orden: 5,
  },
  {
    clave: 'paso-1', nombre: 'Paso 1', etiqueta: '', titulo: 'Arma tu comanda', subtitulo: '',
    texto: 'Elige el tamaño o el relleno en cada plato y agrégalo. Tu comanda se guarda mientras navegas.', imagen: '', alt: '', orden: 6,
  },
  {
    clave: 'paso-2', nombre: 'Paso 2', etiqueta: '', titulo: 'Envíala por WhatsApp', subtitulo: '',
    texto: 'Completa tus datos y la comanda llega a la cocina con el detalle y el total.', imagen: '', alt: '', orden: 7,
  },
  {
    clave: 'paso-3', nombre: 'Paso 3', etiqueta: '', titulo: 'Recibe o retira', subtitulo: '',
    texto: 'Te confirmamos por WhatsApp. Delivery a tu puerta o retiro en Av. Aviador Bleriot 2241.', imagen: '', alt: '', orden: 8,
  },
  {
    clave: 'local', nombre: 'El local', etiqueta: 'Ubícanos', titulo: 'Te esperamos en {sucursal}', subtitulo: '',
    texto: '¿Listo para probar el mejor pollo? Calidad y sabor en cada bocado. Visítanos o pide por WhatsApp.',
    imagen: '/marca/local.webp', alt: 'Fachada de Dicenso Pollo', orden: 9,
  },
  {
    clave: 'marca', nombre: 'Logo del sitio', etiqueta: '', titulo: '', subtitulo: '', texto: '',
    imagen: '/marca/logo-dicenso.webp', alt: 'Dicenso Pollo', orden: 10,
  },
  {
    clave: 'pie', nombre: 'Pie de página', etiqueta: '', titulo: '', subtitulo: '', texto: 'El más rico, el más sabroso', imagen: '', alt: '', orden: 11,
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
  texto: string;
  imagen: string;
  alt: string;
  orden: number;
};

export const contenidoInicioPorClave = (lista: ContenidoInicio[]) =>
  Object.fromEntries(lista.map((seccion) => [seccion.clave, seccion])) as Record<ClaveInicio, ContenidoInicio>;