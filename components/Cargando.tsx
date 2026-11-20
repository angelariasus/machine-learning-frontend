'use client';

import type { ReactNode } from 'react';
import { EstadoError } from '@/components/EstadoError';
import { Skeleton } from '@/components/ui/Skeleton';
import { useServidorDespertando } from '@/hooks/useServidorDespertando';

interface Consulta<T> {
  data: T | undefined;
  error: unknown;
  isPending: boolean;
  refetch: () => unknown;
}

/**
 * Envoltura de una consulta: esqueleto mientras carga (con aviso si el servidor de Render está
 * despertando), error en línea con reintento y, al llegar los datos, el contenido.
 */
export function Cargando<T>({
  consulta,
  children,
  esqueleto,
}: {
  consulta: Consulta<T>;
  children: (datos: T) => ReactNode;
  esqueleto?: ReactNode;
}) {
  const lento = useServidorDespertando(consulta.isPending);
  if (consulta.data !== undefined) return <>{children(consulta.data)}</>;
  if (consulta.error) {
    return <EstadoError error={consulta.error} onReintentar={() => void consulta.refetch()} />;
  }
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-3">
      {lento ? (
        <p className="text-sm text-ink-muted">
          El servidor está despertando y entrenando el modelo; la primera carga puede tardar hasta
          un minuto.
        </p>
      ) : (
        <span className="sr-only">Cargando…</span>
      )}
      {esqueleto ?? (
        <>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </>
      )}
    </div>
  );
}
