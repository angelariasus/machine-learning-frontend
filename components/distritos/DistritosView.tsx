'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { Cargando } from '@/components/Cargando';
import { EstadoVacio } from '@/components/EstadoVacio';
import { DosPaneles } from '@/components/layout/Paneles';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDistrito, useDistritos, useResumen } from '@/hooks/useDatos';
import { DetalleDistrito } from './DetalleDistrito';
import { ListaDistritos } from './ListaDistritos';

/** Distrito por defecto: la capital regional (el de más suministros del panel). */
const UBIGEO_INICIAL = '200101';

export function DistritosView() {
  const parametros = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();
  const ubigeo = parametros.get('ubigeo') ?? UBIGEO_INICIAL;
  const distritos = useDistritos();
  const detalle = useDistrito(ubigeo);
  const resumen = useResumen();

  const seleccionar = useCallback(
    (u: string) => {
      router.replace(`${ruta}?ubigeo=${u}`, { scroll: false });
      // En móvil el detalle está debajo de la lista: se lleva a la vista.
      if (!window.matchMedia('(min-width: 1024px)').matches) {
        document
          .querySelector('[aria-label="Detalle del distrito"]')
          ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    },
    [router, ruta],
  );

  return (
    <DosPaneles
      etiquetaIzquierda="Lista de distritos"
      etiquetaDerecha="Detalle del distrito"
      izquierda={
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
            <ListaDistritos distritos={lista} seleccionado={ubigeo} onSeleccionar={seleccionar} />
          )}
        </Cargando>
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
