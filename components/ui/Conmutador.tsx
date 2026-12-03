'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface OpcionConmutador<T extends string> {
  valor: T;
  texto: ReactNode;
  /** Descripción completa si el texto visible es corto. */
  titulo?: string;
}

/**
 * Botones segmentados de selección exclusiva (como los filtros de grupo de la lista y el selector
 * del PCA): un grupo con nombre y botones con aria-pressed, de 40 px de alto y texto de 15 px.
 */
export function Conmutador<T extends string>({
  etiqueta,
  opciones,
  valor,
  onChange,
  className,
}: {
  etiqueta: string;
  opciones: OpcionConmutador<T>[];
  valor: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={etiqueta} className={cn('flex flex-wrap gap-1.5', className)}>
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          title={o.titulo}
          onClick={() => onChange(o.valor)}
          className={cn(
            'inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-medium transition-colors duration-150 ease-salida',
            valor === o.valor
              ? 'border-accent bg-accent-tint/40 text-ink ring-1 ring-accent'
              : 'border-border-control text-ink-muted hover:border-ink-faint hover:text-ink',
          )}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}
