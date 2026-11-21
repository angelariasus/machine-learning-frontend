/** Nombre de la app en un solo lugar. */
export const APP_NOMBRE = 'Pulso';
export const APP_SUBTITULO = 'Aprendizaje automático · Grupo 6 · UNMSM';
export const REPO_URL = 'https://github.com/angelariasus/machine-learning-frontend';
export const REPO_BACKEND_URL = 'https://github.com/engiegarcia/machine-learning-backend';

/** Curva de easing única de todo el proyecto. */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const EASE_CSS = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Al iniciar, el backend entrena el modelo: en Render gratuito el primer pedido puede tardar. */
export const TIMEOUT_API_MS = 60_000;
/** Si una carga tarda más que esto, se avisa que el servidor puede estar despertando (Render). */
export const AVISO_DESPERTAR_MS = 3_000;

export interface Seccion {
  href: string;
  texto: string;
}

export interface ItemNavegacion {
  /** Prefijo de la ruta: marca el ítem como activo en todas sus subpáginas. */
  base: string;
  /** Destino del enlace (la primera subpágina, si las hay). */
  href: string;
  texto: string;
  secciones?: readonly Seccion[];
}

/**
 * Navegación por tipo de aprendizaje: lo que usa una persona (inicio y pronóstico) primero; luego
 * los datos, el aprendizaje no supervisado, el supervisado y el método.
 */
export const NAVEGACION: readonly ItemNavegacion[] = [
  { base: '/', href: '/', texto: 'Inicio' },
  { base: '/distritos', href: '/distritos', texto: 'Pronóstico' },
  { base: '/datos', href: '/datos', texto: 'Datos' },
  {
    base: '/no-supervisado',
    href: '/no-supervisado/grupos',
    texto: 'No supervisado',
    secciones: [
      { href: '/no-supervisado/grupos', texto: 'Grupos de distritos' },
      { href: '/no-supervisado/atipicos', texto: 'Meses atípicos' },
    ],
  },
  {
    base: '/supervisado',
    href: '/supervisado/comparacion',
    texto: 'Supervisado',
    secciones: [
      { href: '/supervisado/comparacion', texto: 'Comparación de modelos' },
      { href: '/supervisado/cada-modelo', texto: 'Modelo por modelo' },
      { href: '/supervisado/corridas', texto: 'Corridas y validación' },
      { href: '/supervisado/modelo', texto: 'Modelo adoptado' },
    ],
  },
  { base: '/metodo', href: '/metodo', texto: 'Método' },
];

/** ¿La ruta actual pertenece al ítem? («/» solo coincide consigo misma). */
export const esActiva = (ruta: string, base: string) =>
  base === '/' ? ruta === '/' : ruta === base || ruta.startsWith(`${base}/`);

export const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Oct',
  'Nov',
  'Dic',
] as const;
export const MESES_LARGOS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'setiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** Color de cada grupo k-means (mismos tonos que las figuras del informe). */
export const COLOR_GRUPO: Record<number, string> = {
  1: 'rgb(var(--curva-3))',
  2: 'rgb(var(--curva-1))',
  3: 'rgb(var(--nivel-4))',
};
export const NOMBRE_GRUPO: Record<number, string> = {
  1: 'Grupo 1 · consumo bajo',
  2: 'Grupo 2 · consumo medio',
  3: 'Grupo 3 · consumo alto',
};

/** Nombres legibles de las variables de la corrida 2 (importancia por permutación). */
export const NOMBRE_VARIABLE: Record<string, string> = {
  dias_ratio: 'Razón de días facturados',
  dl_seas: 'Variación del mismo mes, año anterior',
  dl_prev: 'Variación del mes anterior',
  mes: 'Mes del año',
  p_cero_lag1: 'Recibos en cero (mes anterior)',
  grupo: 'Grupo k-means',
  log_n: 'Número de suministros (log)',
  PROV_N: 'Provincia',
};

export const MODELOS_INGENUOS = [
  'Ingenuo (mes anterior)',
  'Ingenuo estacional (mismo mes del año anterior)',
  'Ingenuo estacional ajustado',
] as const;

/** Rango del control de días facturados (los periodos del panel duran de 27 a 32 días). */
export const DIAS_FACTURADOS = { min: 25, max: 35, paso: 0.5 } as const;
