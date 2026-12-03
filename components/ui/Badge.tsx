import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Tono = 'exito' | 'aviso' | 'peligro' | 'acento' | 'neutro';

const FONDO: Record<Tono, string> = {
  exito: 'bg-success/15',
  aviso: 'bg-warning/15',
  peligro: 'bg-danger/15',
  acento: 'bg-accent-tint/50',
  neutro: 'bg-surface-sunken',
};
const PUNTO: Record<Tono, string> = {
  exito: 'bg-success',
  aviso: 'bg-warning',
  peligro: 'bg-danger',
  acento: 'bg-accent',
  neutro: 'bg-ink-faint',
};

/** Badge con fondo suave, texto ink y un punto de color. El estado nunca se comunica solo con color. */
export function Badge({
  tono = 'neutro',
  grande = false,
  punto = true,
  children,
  className,
}: {
  tono?: Tono;
  /** Letra de 15 px para estados que deben leerse desde lejos. */
  grande?: boolean;
  /** Sin punto de color cuando el badge ya lleva una ilustración. */
  punto?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-border font-medium text-ink',
        grande ? 'px-3 py-1 text-[15px]' : 'px-2.5 py-0.5 text-xs',
        FONDO[tono],
        className,
      )}
    >
      {punto ? (
        <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', PUNTO[tono])} />
      ) : null}
      {children}
    </span>
  );
}
