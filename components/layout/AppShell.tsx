import type { ReactNode } from 'react';
import { Header } from './Header';

/** Layout de alto fijo: la app ocupa el viewport y el scroll vive dentro de cada panel, nunca en el body. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Primer elemento con Tab: salta la navegación (WCAG 2.4.1). */}
      <a
        href="#contenido"
        className="fixed left-4 top-2 z-50 -translate-y-[150%] rounded-md bg-accent px-4 py-2.5 text-base font-medium text-accent-on shadow-popover focus:translate-y-0"
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" tabIndex={-1} className="min-h-0 flex-1 overflow-hidden outline-none">
        {children}
      </main>
    </div>
  );
}
