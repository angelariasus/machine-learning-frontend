'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { EASE } from '@/lib/constants';

/**
 * Dos paneles (lista a la izquierda, detalle a la derecha) con scroll independiente,
 * separados con borde y no con gap. En móvil colapsa a una columna con scroll dentro de main.
 */
export function DosPaneles({
  izquierda,
  derecha,
  etiquetaIzquierda = 'Selección',
  etiquetaDerecha = 'Detalle',
  columnas = 'lg:grid-cols-[360px_1fr]',
}: {
  izquierda: ReactNode;
  derecha: ReactNode;
  etiquetaIzquierda?: string;
  etiquetaDerecha?: string;
  /** Ancho de las columnas en escritorio (clases de Tailwind escritas completas). */
  columnas?: string;
}) {
  const reducido = useReducedMotion();
  return (
    <div className={cn('scroll-panel h-full overflow-y-auto lg:grid lg:overflow-hidden', columnas)}>
      <motion.section
        aria-label={etiquetaIzquierda}
        className="scroll-panel border-b border-border p-4 lg:h-full lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-6"
        initial={{ opacity: 0, x: reducido ? 0 : -6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: reducido ? 0.1 : 0.18, ease: EASE }}
      >
        {izquierda}
      </motion.section>
      <section
        aria-label={etiquetaDerecha}
        className="scroll-panel relative p-4 lg:h-full lg:overflow-y-auto lg:p-6"
      >
        {derecha}
      </section>
    </div>
  );
}

/** Un solo panel con scroll interno y ancho de lectura acotado (/reglas y /acerca). */
/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- región desplazable que necesita foco */
export function UnPanel({
  children,
  ancho = 'max-w-4xl',
  className,
}: {
  children: ReactNode;
  ancho?: string;
  className?: string;
}) {
  return (
    // El panel desplazable debe poder recorrerse con el teclado aunque no tenga controles
    // (WCAG 2.1.1); por eso es una región con nombre y foco.
    <div
      role="region"
      aria-label="Contenido"
      className="scroll-panel h-full overflow-y-auto"
      tabIndex={0}
    >
      <div className={cn('mx-auto p-4 lg:p-6', ancho, className)}>{children}</div>
    </div>
  );
}
/* eslint-enable jsx-a11y/no-noninteractive-tabindex */
