'use client';

import { useId, useState, type ReactNode } from 'react';
import { Chevron } from '@/components/icons/glifos';
import { cn } from '@/lib/cn';

/**
 * Detalle plegable, cerrado por defecto («Ver detalle»). A diferencia de Colapsable, el contenido
 * cerrado no se ve ni se puede recorrer con Tab (atributo hidden).
 */
export function Detalle({
  children,
  etiqueta = 'Ver detalle',
  etiquetaAbierto = 'Ocultar detalle',
  className,
}: {
  children: ReactNode;
  etiqueta?: string;
  etiquetaAbierto?: string;
  className?: string;
}) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={id}
        onClick={() => setAbierto((v) => !v)}
        className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-accent transition-colors duration-150 hover:bg-accent-tint/50"
      >
        {abierto ? etiquetaAbierto : etiqueta}
        <Chevron
          size={16}
          className={cn('transition-transform duration-300 ease-salida', abierto && 'rotate-180')}
        />
      </button>
      <div id={id} hidden={!abierto} className="mt-2">
        {children}
      </div>
    </div>
  );
}
