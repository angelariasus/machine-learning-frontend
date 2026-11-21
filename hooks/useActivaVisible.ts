'use client';

import { useEffect, useRef } from 'react';

/**
 * En barras de navegación con desplazamiento horizontal (móvil), mantiene visible el enlace activo
 * (`aria-current="page"`) cada vez que cambia la ruta.
 */
export function useActivaVisible<T extends HTMLElement>(ruta: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const activo = ref.current?.querySelector<HTMLElement>('[aria-current="page"]');
    activo?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [ruta]);
  return ref;
}
