import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { formatNumero } from '@/lib/format';
import { Info } from './Info';

/**
 * Cifra clave con su etiqueta y una nota breve. La cifra mide 40 px para leerse desde lejos; las
 * más importantes van en el color de acento. Cada salto de línea («\n») de la nota se respeta,
 * para que cada detalle quede en su propia línea.
 */
export function Dato({
  etiqueta,
  valor,
  unidad,
  nota,
  info,
  destacado = false,
  className,
}: {
  etiqueta: ReactNode;
  valor: ReactNode;
  /** Unidad junto a la cifra, en un tamaño menor (p. ej. «kWh»). */
  unidad?: string;
  nota?: ReactNode;
  /** Detalle para preguntas, detrás de un botón «ⓘ» junto a la etiqueta. */
  info?: ReactNode;
  /** Cifra en el color de acento: el resultado principal de la vista. */
  destacado?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('min-w-0 rounded-lg border border-border bg-surface/80 p-4', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[15px] font-semibold leading-snug text-ink-muted">{etiqueta}</p>
        {info ? (
          <Info
            etiqueta={`Más información: ${typeof etiqueta === 'string' ? etiqueta : 'dato'}`}
            className="-mr-1.5 -mt-1"
          >
            {info}
          </Info>
        ) : null}
      </div>
      <p
        className={cn(
          'num mt-1.5 text-cifra font-semibold',
          destacado ? 'text-accent' : 'text-ink',
        )}
      >
        {valor}
        {unidad ? <span className="text-lg font-medium"> {unidad}</span> : null}
      </p>
      {nota ? (
        <p className="num mt-1 whitespace-pre-line text-[15px] leading-snug text-ink-muted">
          {nota}
        </p>
      ) : null}
    </div>
  );
}

/** Etiqueta pequeña de comparación junto a una cifra («Ingenuo 2,68»). */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'num inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface-sunken px-2.5 py-0.5 text-sm font-medium text-ink-muted',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Cambio con flecha («▲ 10,4 %»); la flecha se anuncia como «sube» o «baja». */
export function Cambio({ v, decimales = 1 }: { v: number; decimales?: number }) {
  const texto = `${formatNumero(Math.abs(v) * 100, decimales)} %`;
  const cero = Math.abs(v) < 0.5 * 10 ** -(decimales + 2);
  return (
    <span className="num whitespace-nowrap">
      {cero ? null : (
        <>
          <span aria-hidden="true" className="text-[0.8em]">
            {v > 0 ? '▲' : '▼'}
          </span>
          <span className="sr-only">{v > 0 ? 'sube' : 'baja'}</span>{' '}
        </>
      )}
      {texto}
    </span>
  );
}

/** Título de la vista con una bajada de una línea como máximo. */
export function Encabezado({
  titulo,
  children,
  info,
}: {
  titulo: string;
  children?: ReactNode;
  /** Detalle de la bajada, detrás de un «ⓘ». */
  info?: ReactNode;
}) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl font-semibold text-ink">{titulo}</h1>
      {children ? (
        <p className="mt-1 flex max-w-3xl items-center gap-1 text-base text-ink-muted">
          <span>{children}</span>
          {info ? <Info etiqueta={`Más información: ${titulo}`}>{info}</Info> : null}
        </p>
      ) : null}
    </header>
  );
}

/** Pie de gráfico o tabla: una línea corta y, si hace falta, el detalle detrás de un «ⓘ». */
export function Pie({
  children,
  info,
  etiqueta = 'Más información',
  className,
}: {
  children?: ReactNode;
  info?: ReactNode;
  /** Nombre accesible del botón «ⓘ». */
  etiqueta?: string;
  className?: string;
}) {
  return (
    <p className={cn('mt-2 flex items-center gap-1 text-sm text-ink-muted', className)}>
      {children ? <span>{children}</span> : null}
      {info ? <Info etiqueta={etiqueta}>{info}</Info> : null}
    </p>
  );
}

/** Tabla con el estilo del proyecto: encabezado tenue, filas separadas por borde, cifras a la derecha. */
export function Tabla({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('scroll-panel overflow-x-auto', className)}>
      <table className="w-full border-collapse text-[15px] [&_td]:border-t [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:pb-2 [&_th]:text-left [&_th]:text-sm [&_th]:font-medium [&_th]:text-ink-muted">
        {children}
      </table>
    </div>
  );
}
