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

export const NAVEGACION = [
  { href: '/', texto: 'Panorama' },
  { href: '/distritos', texto: 'Distritos' },
  { href: '/grupos', texto: 'Grupos (k-means)' },
  { href: '/atipicos', texto: 'Atípicos (DBSCAN)' },
  { href: '/modelos', texto: 'Modelos' },
  { href: '/acerca', texto: 'Acerca del método' },
] as const;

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
