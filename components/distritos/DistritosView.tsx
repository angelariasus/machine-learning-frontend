'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { Cargando } from '@/components/Cargando';
import { EstadoVacio } from '@/components/EstadoVacio';
import { DosPaneles } from '@/components/layout/Paneles';
import { Conmutador } from '@/components/ui/Conmutador';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useDistrito,
  useDistritos,
  useGeometriaMapa,
  usePronosticos,
  useResumen,
} from '@/hooks/useDatos';
import { DetalleDistrito } from './DetalleDistrito';
import { ListaDistritos } from './ListaDistritos';
import { MapaDistritos } from './MapaDistritos';

/** Distrito por defecto: la capital regional (el de más suministros del panel). */
const UBIGEO_INICIAL = '200101';

type Vista = 'mapa' | 'lista';

/** Une varias consultas en una para <Cargando>: datos cuando llegan todas; el primer error. */
function todas<A, B, C>(
  a: { data: A | undefined; error: unknown; isPending: boolean; refetch: () => unknown },
  b: { data: B | undefined; error: unknown; isPending: boolean; refetch: () => unknown },
  c: { data: C | undefined; error: unknown; isPending: boolean; refetch: () => unknown },
) {
  return {
    data:
      a.data !== undefined && b.data !== undefined && c.data !== undefined
        ? ([a.data, b.data, c.data] as const)
        : undefined,
    error: a.error ?? b.error ?? c.error,
    isPending: a.isPending || b.isPending || c.isPending,
    refetch: () => {
      if (a.error) a.refetch();
      if (b.error) b.refetch();
      if (c.error) c.refetch();
    },
  };
}

export function DistritosView() {
  const parametros = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();
  const ubigeo = parametros.get('ubigeo') ?? UBIGEO_INICIAL;
  const vista: Vista = parametros.get('vista') === 'lista' ? 'lista' : 'mapa';
  const distritos = useDistritos();
  const detalle = useDistrito(ubigeo);
  const resumen = useResumen();
  const geometria = useGeometriaMapa();
  const pronosticos = usePronosticos();

  const irA = useCallback(
    (u: string, v: Vista) => {
      const q = new URLSearchParams({ ubigeo: u });
      if (v === 'lista') q.set('vista', 'lista');
      router.replace(`${ruta}?${q.toString()}`, { scroll: false });
    },
    [router, ruta],
  );

  const seleccionar = useCallback(
    (u: string) => {
      irA(u, vista);
      // En móvil el detalle está debajo de la lista: se lleva a la vista.
      if (!window.matchMedia('(min-width: 1024px)').matches) {
        document
          .querySelector('[aria-label="Detalle del distrito"]')
          ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    },
    [irA, vista],
  );

  return (
    <DosPaneles
      etiquetaIzquierda={vista === 'mapa' ? 'Mapa de distritos' : 'Lista de distritos'}
      etiquetaDerecha="Detalle del distrito"
      columnas={
        vista === 'mapa'
          ? 'lg:grid-cols-[440px_1fr] xl:grid-cols-[520px_1fr] 2xl:grid-cols-[600px_1fr]'
          : 'lg:grid-cols-[360px_1fr]'
      }
      izquierda={
        <div className="space-y-3">
          <Conmutador
            etiqueta="Ver los distritos en"
            valor={vista}
            onChange={(v) => irA(ubigeo, v)}
            opciones={[
              { valor: 'mapa', texto: 'Mapa' },
              { valor: 'lista', texto: 'Lista' },
            ]}
          />
          {vista === 'mapa' ? (
            <Cargando
              consulta={todas(geometria, distritos, pronosticos)}
              esqueleto={<Skeleton className="h-[560px] w-full" />}
            >
              {([g, lista, pron]) => (
                <MapaDistritos
                  geometria={g}
                  distritos={lista}
                  pronosticos={pron}
                  seleccionado={ubigeo}
                  onSeleccionar={seleccionar}
                />
              )}
            </Cargando>
          ) : (
            <Cargando
              consulta={distritos}
              esqueleto={
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  {Array.from({ length: 8 }, (_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              }
            >
              {(lista) => (
                <ListaDistritos
                  distritos={lista}
                  seleccionado={ubigeo}
                  onSeleccionar={seleccionar}
                />
              )}
            </Cargando>
          )}
        </div>
      }
      derecha={
        <Cargando consulta={detalle}>
          {(d) =>
            d ? (
              <DetalleDistrito d={d} modelo={resumen.data?.modelo_adoptado ?? 'Modelo'} />
            ) : (
              <EstadoVacio titulo="Elige un distrito" />
            )
          }
        </Cargando>
      }
    />
  );
}
