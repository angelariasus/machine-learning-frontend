'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  obtenerAtipicos,
  obtenerDistrito,
  obtenerDistritos,
  obtenerGrupos,
  obtenerModelos,
  obtenerPredicciones,
  obtenerPronostico,
  obtenerPronosticos,
  obtenerRegional,
  obtenerResumen,
} from '@/lib/api';
import type { GeometriaMapa } from '@/lib/mapa';

/**
 * Los resultados del backend son fijos (salen de las corridas del informe): se piden una vez por
 * sesión y no se vuelven a pedir. Solo el pronóstico con días supuestos cambia con la entrada.
 */
const FIJO = { staleTime: Infinity, gcTime: Infinity, retry: 1 } as const;

export const useResumen = () =>
  useQuery({ queryKey: ['resumen'], queryFn: ({ signal }) => obtenerResumen(signal), ...FIJO });

export const useDistritos = () =>
  useQuery({ queryKey: ['distritos'], queryFn: ({ signal }) => obtenerDistritos(signal), ...FIJO });

export const useDistrito = (ubigeo: string | null) =>
  useQuery({
    queryKey: ['distrito', ubigeo],
    queryFn: ({ signal }) => obtenerDistrito(ubigeo as string, signal),
    enabled: ubigeo !== null,
    ...FIJO,
  });

export const useGrupos = () =>
  useQuery({ queryKey: ['grupos'], queryFn: ({ signal }) => obtenerGrupos(signal), ...FIJO });

export const useAtipicos = () =>
  useQuery({ queryKey: ['atipicos'], queryFn: ({ signal }) => obtenerAtipicos(signal), ...FIJO });

export const useModelos = () =>
  useQuery({ queryKey: ['modelos'], queryFn: ({ signal }) => obtenerModelos(signal), ...FIJO });

export const usePredicciones = () =>
  useQuery({
    queryKey: ['predicciones'],
    queryFn: ({ signal }) => obtenerPredicciones(signal),
    ...FIJO,
  });

export const useRegional = () =>
  useQuery({ queryKey: ['regional'], queryFn: ({ signal }) => obtenerRegional(signal), ...FIJO });

export const usePronosticos = () =>
  useQuery({
    queryKey: ['pronosticos'],
    queryFn: ({ signal }) => obtenerPronosticos(signal),
    ...FIJO,
  });

/** Pronóstico con días facturados supuestos; conserva el valor anterior mientras llega el nuevo. */
export const usePronostico = (ubigeo: string | null, dias: number | undefined) =>
  useQuery({
    queryKey: ['pronostico', ubigeo, dias ?? null],
    queryFn: ({ signal }) => obtenerPronostico(ubigeo as string, dias, signal),
    enabled: ubigeo !== null,
    placeholderData: keepPreviousData,
    ...FIJO,
  });

/** Límites de los distritos (archivo estático de public/mapa, no del backend). */
export const useGeometriaMapa = () =>
  useQuery({
    queryKey: ['geometria-mapa'],
    queryFn: async ({ signal }): Promise<GeometriaMapa> => {
      const r = await fetch('/mapa/piura-tumbes.json', { signal });
      if (!r.ok) throw new Error(`No se pudo cargar el mapa (error ${r.status})`);
      return (await r.json()) as GeometriaMapa;
    },
    ...FIJO,
  });
