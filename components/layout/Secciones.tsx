'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useActivaVisible } from '@/hooks/useActivaVisible';
import { cn } from '@/lib/cn';
import { NAVEGACION, esActiva } from '@/lib/constants';

/**
 * Layout de una sección con subpáginas (no supervisado, supervisado): pestañas arriba y la
 * subpágina debajo, que conserva su propio scroll.
 */
export function Secciones({ base, children }: { base: string; children: ReactNode }) {
  const ruta = usePathname();
  const nav = useActivaVisible<HTMLElement>(ruta);
  const item = NAVEGACION.find((i) => i.base === base);
  const secciones = item?.secciones ?? [];
  return (
    <div className="flex h-full flex-col">
      <nav
        ref={nav}
        aria-label={item?.texto ?? 'Secciones'}
        className="scroll-panel flex flex-shrink-0 gap-1 overflow-x-auto border-b border-border bg-surface px-4 lg:px-6"
      >
        {secciones.map((s) => {
          const activa = esActiva(ruta, s.href);
          return (
            <Link
              key={s.href}
              href={s.href}
              aria-current={activa ? 'page' : undefined}
              className={cn(
                '-mb-px inline-flex h-11 items-center whitespace-nowrap border-b-2 px-3 text-[15px] transition-colors duration-150 ease-salida',
                activa
                  ? 'border-accent font-medium text-ink'
                  : 'border-transparent text-ink-muted hover:border-border-strong hover:text-ink',
              )}
            >
              {s.texto}
            </Link>
          );
        })}
      </nav>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}
