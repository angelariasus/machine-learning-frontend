import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Cifra destacada con su etiqueta y una nota breve (fuente o comparación). */
export function Dato({
  etiqueta,
  valor,
  nota,
  className,
}: {
  etiqueta: ReactNode;
  valor: ReactNode;
  nota?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-lg border border-border bg-surface/80 p-4', className)}>
      <p className="etiqueta">{etiqueta}</p>
      <p className="num mt-1 text-xl font-semibold text-ink">{valor}</p>
      {nota ? <p className="mt-1 text-xs text-ink-faint">{nota}</p> : null}
    </div>
  );
}

/** Título de la vista con una bajada de una o dos líneas. */
export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="mb-5">
      <h1 className="text-xl font-semibold text-ink">{titulo}</h1>
      {children ? <p className="mt-1 max-w-3xl text-sm text-ink-muted">{children}</p> : null}
    </header>
  );
}

/** Tabla con el estilo del proyecto: encabezado tenue, filas separadas por borde, cifras a la derecha. */
export function Tabla({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('scroll-panel overflow-x-auto', className)}>
      <table className="w-full border-collapse text-sm [&_td]:border-t [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:pb-2 [&_th]:text-left [&_th]:text-xs [&_th]:font-medium [&_th]:text-ink-muted">
        {children}
      </table>
    </div>
  );
}
