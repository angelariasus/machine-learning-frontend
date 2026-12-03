/**
 * Contrato del backend (machine-learning-backend, schemas/ml.py). Todas las cifras de consumo
 * están en kWh por suministro activo y mes; los periodos son «AAAAMM».
 */

export interface HealthResponse {
  status: 'ok' | 'degraded';
  version: string;
}

export interface ErrorResponse {
  detail: string;
  error_code: string;
  errors?: { campo: string; mensaje: string; tipo: string }[];
}

export interface ValidationErrorItem {
  loc: (string | number)[];
  msg: string;
  type: string;
}

export interface ValidationErrorResponse {
  detail: ValidationErrorItem[];
}

export interface Fuente {
  conjunto: string;
  publicador: string;
  licencia: string;
  url: string;
}

export interface PasoFiltrado {
  paso: string;
  registros: number;
}

export interface Resumen {
  fuente: Fuente;
  periodos: string[];
  registros_descargados: number;
  filtrado: PasoFiltrado[];
  recibos_activos_limpios: number;
  proporcion_recibos_cero: number;
  limites_tukey_kwh: { inferior: number; superior: number };
  distritos: number;
  celdas: number;
  modelo_adoptado: string;
  mae_modelo: number;
  mae_ingenuo: number;
  mejora_frente_ingenuo: number;
}

export interface Distrito {
  ubigeo: string;
  distrito: string;
  provincia: string;
  departamento: string;
  /** Grupo k-means: 1 = menor consumo, 3 = mayor consumo. */
  grupo: number;
  ultimo_periodo: string;
  ultimo_consumo: number;
  suministros: number;
}

export interface PuntoSerie {
  periodo: string;
  consumo: number | null;
  mediana: number | null;
  suministros: number;
  activos: number | null;
  proporcion_cero: number;
  dias: number;
  /** Ruido según DBSCAN. */
  atipico: boolean;
}

export interface PuntoPrueba {
  periodo: string;
  real: number;
  pronostico: number;
  ingenuo: number;
}

/** Dato del distrito del que sale una entrada del modelo (kWh, días, suministros o proporción). */
export interface ValorOrigen {
  periodo: string;
  valor: number;
}

export interface EntradaModelo {
  /** Nombre de la variable en el modelo (dl_prev, dias_ratio, mes…). */
  variable: string;
  categorica: boolean;
  /** Valor que recibe el modelo, antes de estandarizar o codificar one-hot. */
  valor: number | string;
  /** Datos del distrito de los que se calcula (vacío en las categóricas). */
  origen: ValorOrigen[];
  /** Aumento del MAE (kWh) al permutar la variable en la prueba 2026. */
  importancia: number | null;
}

/** Cómo obtiene el modelo el pronóstico de un distrito. */
export interface Explicacion {
  modelo: string;
  hiperparametros: Record<string, number | string>;
  objetivo: string;
  entradas: EntradaModelo[];
  /** Salida del modelo: ln(consumo del mes / consumo del último mes). */
  salida: number;
  /** exp(salida): consumo = último consumo × factor. */
  factor: number;
  entrenamiento: { filas: number; distritos: number; desde: string; hasta: string };
  /** Prueba temporal 2026: entrenado hasta 2025, evaluado en 2026. */
  prueba: {
    entrenamiento_filas: number;
    entrenamiento_desde: string;
    entrenamiento_hasta: string;
    filas: number;
    desde: string;
    hasta: string;
    mae_modelo: number;
    mae_ingenuo: number;
    mae_distrito: number | null;
    mae_ingenuo_distrito: number | null;
    meses_distrito: number;
  };
}

export interface Pronostico {
  ubigeo: string;
  distrito: string;
  periodo: string;
  ultimo_periodo: string;
  ultimo_consumo: number;
  consumo: number;
  /** Variación relativa frente al último mes (0,014 = +1,4 %). */
  variacion: number;
  dias_ultimo: number;
  dias_supuestos: number;
  supuestos: string[];
  /** Solo en el pronóstico de un distrito (null en la lista de todos o en un backend anterior). */
  explicacion?: Explicacion | null;
}

export interface DistritoDetalle extends Distrito {
  serie: PuntoSerie[];
  prueba_2026: PuntoPrueba[];
  pronostico: Pronostico;
}

export interface Grupo {
  grupo: number;
  n_distritos: number;
  consumo_medio: number;
  /** kWh medios de enero a diciembre (2024-2025). */
  perfil: number[];
  max_mes: number;
  min_mes: number;
  amplitud: number;
  suministros_dic2025: number;
  distritos: string[];
  provincias: Record<string, number>;
}

export interface PuntoPCA {
  ubigeo: string;
  distrito: string;
  provincia: string;
  grupo: number;
  /** Componente principal 1. */
  x: number;
  /** Componente principal 2. */
  y: number;
}

export interface ProyeccionPCA {
  /** Proporción de la varianza de cada componente. */
  varianza: number[];
  puntos: PuntoPCA[];
  centroides: { grupo: number; x: number; y: number }[];
}

export interface Jerarquico {
  k: number;
  silueta: Record<string, number>;
  /** k con la mayor silueta media. */
  k_silueta: number;
  /** Índice de Rand ajustado frente a k-means. */
  ari: number;
  /** Distritos por grupo de k-means (fila) y grupo jerárquico (columna). */
  coincidencias: Record<string, Record<string, number>>;
  grupo: Record<string, number>;
  altura_corte: number;
  dendrograma: {
    icoord: number[][];
    dcoord: number[][];
    hojas: string[];
    nombres: string[];
  };
}

export interface Grupos {
  k: number;
  silueta: Record<string, number>;
  codo: Record<string, number>;
  grupos: Grupo[];
  pca: ProyeccionPCA;
  jerarquico: Jerarquico;
}

export interface Atipico {
  ubigeo: string;
  distrito: string;
  provincia: string;
  periodo: string;
  y: number;
  lag1: number;
  lag12: number;
  var_mes: number;
  var_anio: number;
  n_act: number;
  grupo: number;
}

export interface PuntoDBSCAN {
  ubigeo: string;
  distrito: string;
  periodo: string;
  /** ln(y / y del mes anterior). */
  log_mes: number;
  /** ln(y / y del mismo mes del año anterior). */
  log_anio: number;
  ruido: boolean;
}

export interface Atipicos {
  eps: number;
  min_samples: number;
  evaluados: number;
  clusters: number;
  atipicos: Atipico[];
  por_periodo: Record<string, number>;
  /** Distancia de cada punto a su vecino min_samples-ésimo, ordenada. */
  kdist: number[];
  puntos: PuntoDBSCAN[];
}

export interface Metrica {
  modelo: string;
  MAE: number;
  RMSE: number;
  R2: number;
  params: Record<string, string | number | null> | null;
}

export interface Gradiente {
  /** Costo J(θ) cada 10 iteraciones para cada tasa de aprendizaje (null tras divergir). */
  curvas: Record<string, (number | null)[]>;
  final: Record<string, number | null>;
  iter_diverge: Record<string, number | null>;
  mse_ne: number;
  dif_max_theta: number;
  'iter_converge_0.1': number | null;
  n_parametros: number;
}

export interface Corrida {
  corrida: 1 | 2;
  esquema: 'A' | 'B';
  descripcion: string;
  entrenamiento: number;
  prueba: number;
  prueba_metricas: Metrica[];
  validacion_cruzada: Metrica[];
  gradiente: Gradiente;
}

export interface Importancia {
  variable: string;
  media: number;
  sd: number;
}

export interface Modelos {
  corridas: Corrida[];
  adoptado: string;
  importancia: Importancia[];
  mae_por_grupo: Record<string, { modelo: number; ingenuo: number }>;
  mae_por_periodo: Record<string, { modelo: number; ingenuo: number }>;
  mape: { modelo: number; ingenuo: number };
  /** Prueba temporal 2026 del modelo adoptado. */
  real_vs_pronostico: PuntoRealPronostico[];
  /** Bootstrap por distrito de la diferencia de MAE del adoptado frente a cada modelo. */
  comparacion_adoptado: ComparacionAdoptado[];
}

export interface FilaPrediccion {
  ubigeo: string;
  distrito: string;
  periodo: string;
  grupo: number;
  real: number;
  /** Pronóstico ingenuo: consumo del mes anterior. */
  ingenuo: number;
}

/** Pronósticos de la prueba temporal 2026 (corrida 2) de todos los modelos. */
export interface Predicciones {
  /** De menor a mayor MAE. */
  modelos: string[];
  filas: FilaPrediccion[];
  /** Pronóstico de cada modelo, en el orden de `filas`. */
  predicciones: Record<string, number[]>;
}

export interface ComparacionAdoptado {
  modelo: string;
  /** MAE del adoptado menos MAE del modelo (kWh). */
  diferencia: number;
  ic_inferior: number;
  ic_superior: number;
  /** Proporción de réplicas en que el adoptado tiene menor MAE. */
  p_menor: number;
}

export interface PuntoRealPronostico {
  ubigeo: string;
  distrito: string;
  periodo: string;
  grupo: number;
  real: number;
  pronostico: number;
}

export interface PuntoRegional {
  periodo: string;
  media: number;
  mediana: number;
  recibos_activos: number;
  gwh: number;
  pronostico: number | null;
  ingenuo: number | null;
}

export interface Regional {
  serie: PuntoRegional[];
}
