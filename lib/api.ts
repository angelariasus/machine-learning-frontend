import { TIMEOUT_API_MS } from '@/lib/constants';
import type {
  Atipicos,
  DistritoDetalle,
  Distrito,
  ErrorResponse,
  Grupos,
  HealthResponse,
  Modelos,
  Predicciones,
  Pronostico,
  Regional,
  Resumen,
  ValidationErrorItem,
  ValidationErrorResponse,
} from '@/types/api';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(
  /\/+$/,
  '',
);

/* ------------------------------ Errores tipados ------------------------------ */

/** Backend caído, sin red o bloqueado por CORS. */
export class ApiNetworkError extends Error {
  constructor(message = 'No se pudo conectar con el backend') {
    super(message);
    this.name = 'ApiNetworkError';
  }
}

export class ApiTimeoutError extends Error {
  constructor(message = 'El backend no respondió a tiempo') {
    super(message);
    this.name = 'ApiTimeoutError';
  }
}

/** 422. `fieldErrors` mapea el nombre del campo del backend a su mensaje. */
export class ApiValidationError extends Error {
  readonly fieldErrors: Record<string, string>;
  readonly items: ValidationErrorItem[];

  constructor(items: ValidationErrorItem[]) {
    super('Entradas inválidas según el backend');
    this.name = 'ApiValidationError';
    this.items = items;
    this.fieldErrors = {};
    for (const item of items) {
      const campo = [...item.loc]
        .reverse()
        .find((parte): parte is string => typeof parte === 'string');
      if (campo && campo !== 'body' && !(campo in this.fieldErrors)) {
        this.fieldErrors[campo] = item.msg;
      }
    }
  }
}

/** 500 (o cualquier otro estado de error que no sea 422). */
export class ApiServerError extends Error {
  readonly status: number;
  readonly errorCode?: string;

  constructor(status: number, detail: string, errorCode?: string) {
    super(detail);
    this.name = 'ApiServerError';
    this.status = status;
    this.errorCode = errorCode;
  }
}

/* ------------------------------ Núcleo HTTP ------------------------------ */

interface OpcionesPeticion {
  metodo?: 'GET' | 'POST';
  cuerpo?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
}

async function peticion<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const { metodo = 'GET', cuerpo, signal, timeoutMs = TIMEOUT_API_MS } = opciones;
  const controlador = new AbortController();
  let vencido = false;
  const temporizador = setTimeout(() => {
    vencido = true;
    controlador.abort();
  }, timeoutMs);

  // Une la señal de React Query (cancelación de peticiones obsoletas) con el timeout propio.
  const alAbortar = () => controlador.abort();
  if (signal) {
    if (signal.aborted) controlador.abort();
    else signal.addEventListener('abort', alAbortar, { once: true });
  }

  try {
    const respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: cuerpo !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      signal: controlador.signal,
    });

    if (respuesta.ok) return (await respuesta.json()) as T;

    let cuerpoError: unknown = null;
    try {
      cuerpoError = await respuesta.json();
    } catch {
      cuerpoError = null;
    }
    if (respuesta.status === 422) {
      const detalle = (cuerpoError as ValidationErrorResponse | null)?.detail;
      const errores = (
        cuerpoError as { errors?: { campo: string; mensaje: string; tipo: string }[] } | null
      )?.errors;
      const items = Array.isArray(detalle)
        ? detalle
        : (errores ?? []).map((error) => ({
            loc: campoBackendALoc(error.campo),
            msg: error.mensaje,
            type: error.tipo,
          }));
      throw new ApiValidationError(items);
    }
    const err = cuerpoError as Partial<ErrorResponse> | null;
    throw new ApiServerError(
      respuesta.status,
      typeof err?.detail === 'string' ? err.detail : `Error ${respuesta.status} del backend`,
      err?.error_code,
    );
  } catch (error) {
    if (
      error instanceof ApiValidationError ||
      error instanceof ApiServerError ||
      error instanceof ApiTimeoutError ||
      error instanceof ApiNetworkError
    ) {
      throw error;
    }
    // Cancelada por el consumidor (React Query la ignora): se propaga como AbortError.
    if (signal?.aborted && !vencido) throw error;
    if (vencido) throw new ApiTimeoutError();
    // Nunca se deja salir un TypeError crudo de fetch.
    throw new ApiNetworkError();
  } finally {
    clearTimeout(temporizador);
    signal?.removeEventListener('abort', alAbortar);
  }
}

/** «config.poblacion» o «cromosoma[3]» → ['body', 'config', 'poblacion'] / ['body', 'cromosoma', 3]. */
function campoBackendALoc(campo: string): (string | number)[] {
  const loc: (string | number)[] = ['body'];
  for (const parte of campo.split('.')) {
    const coincidencia = /^(\w+)\[(\d+)]$/.exec(parte);
    if (coincidencia) loc.push(coincidencia[1], Number(coincidencia[2]));
    else loc.push(parte);
  }
  return loc;
}

/* ------------------------------ Endpoints ------------------------------ */

export const healthCheck = (signal?: AbortSignal) =>
  peticion<HealthResponse>('/health', { signal });

export const obtenerResumen = (signal?: AbortSignal) =>
  peticion<Resumen>('/api/resumen', { signal });

export const obtenerDistritos = (signal?: AbortSignal) =>
  peticion<Distrito[]>('/api/distritos', { signal });

export const obtenerDistrito = (ubigeo: string, signal?: AbortSignal) =>
  peticion<DistritoDetalle>(`/api/distritos/${encodeURIComponent(ubigeo)}`, { signal });

export const obtenerGrupos = (signal?: AbortSignal) => peticion<Grupos>('/api/grupos', { signal });

export const obtenerAtipicos = (signal?: AbortSignal) =>
  peticion<Atipicos>('/api/atipicos', { signal });

export const obtenerModelos = (signal?: AbortSignal) =>
  peticion<Modelos>('/api/modelos', { signal });

export const obtenerPredicciones = (signal?: AbortSignal) =>
  peticion<Predicciones>('/api/predicciones', { signal });

export const obtenerRegional = (signal?: AbortSignal) =>
  peticion<Regional>('/api/regional', { signal });

export const obtenerPronosticos = (signal?: AbortSignal) =>
  peticion<Pronostico[]>('/api/pronostico', { signal });

/** Pronóstico de un distrito; `dias` = días facturados supuestos del mes (20 a 40). */
export function obtenerPronostico(ubigeo: string, dias?: number, signal?: AbortSignal) {
  const q = dias === undefined ? '' : `?dias=${encodeURIComponent(String(dias))}`;
  return peticion<Pronostico>(`/api/pronostico/${encodeURIComponent(ubigeo)}${q}`, { signal });
}
