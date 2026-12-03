'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Informacion } from '@/components/icons/glifos';
import { cn } from '@/lib/cn';

const ANCHO = 320;
const MARGEN = 8;

/**
 * Botón «ⓘ» con una nota breve. El detalle que no hace falta para entender la cifra vive aquí y
 * no en la tarjeta. Se abre con clic, Enter o Espacio y al pasar el cursor; se cierra con Escape,
 * con un clic fuera o al quitar el cursor. La nota está siempre en el DOM (oculta) y el botón la
 * enlaza con aria-describedby, así el lector de pantalla la lee completa sin abrirla.
 * Se dibuja en un portal con posición fija para que ninguna tabla con scroll la recorte.
 */
export function Info({
  children,
  etiqueta = 'Más información',
  className,
}: {
  children: ReactNode;
  /** Nombre accesible del botón («Más información sobre los días facturados»). */
  etiqueta?: string;
  className?: string;
}) {
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const nota = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [fijado, setFijado] = useState(false);
  // Dentro de un <dialog> modal, la nota va en el propio diálogo (capa superior); si no, en body.
  const [destino, setDestino] = useState<HTMLElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const cierre = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => setDestino(boton.current?.closest('dialog') ?? document.body), []);

  const colocar = useCallback(() => {
    const b = boton.current?.getBoundingClientRect();
    if (!b) return;
    const ancho = Math.min(ANCHO, window.innerWidth - 2 * MARGEN);
    const alto = nota.current?.offsetHeight ?? 120;
    const left = Math.max(
      MARGEN,
      Math.min(b.left + b.width / 2 - ancho / 2, window.innerWidth - ancho - MARGEN),
    );
    const abajo = b.bottom + 6 + alto <= window.innerHeight - MARGEN;
    setPos({ left, top: abajo ? b.bottom + 6 : Math.max(MARGEN, b.top - 6 - alto) });
  }, []);

  useLayoutEffect(() => {
    if (abierto) colocar();
  }, [abierto, colocar]);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAbierto(false);
        setFijado(false);
      }
    };
    const alPulsar = (e: PointerEvent) => {
      const t = e.target as Node;
      if (boton.current?.contains(t) || nota.current?.contains(t)) return;
      setAbierto(false);
      setFijado(false);
    };
    window.addEventListener('keydown', alTeclear);
    window.addEventListener('pointerdown', alPulsar);
    window.addEventListener('scroll', colocar, true);
    window.addEventListener('resize', colocar);
    return () => {
      window.removeEventListener('keydown', alTeclear);
      window.removeEventListener('pointerdown', alPulsar);
      window.removeEventListener('scroll', colocar, true);
      window.removeEventListener('resize', colocar);
    };
  }, [abierto, colocar]);

  const entrar = () => {
    clearTimeout(cierre.current);
    setAbierto(true);
  };
  const salir = () => {
    if (fijado) return;
    cierre.current = setTimeout(() => setAbierto(false), 150);
  };

  return (
    <>
      <button
        ref={boton}
        type="button"
        aria-label={etiqueta}
        aria-describedby={id}
        aria-expanded={abierto}
        onClick={() => {
          const fijar = !(abierto && fijado);
          setFijado(fijar);
          setAbierto(fijar);
        }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && entrar()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && salir()}
        className={cn(
          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full align-middle text-ink-muted',
          'transition-colors duration-150 hover:bg-accent-tint/50 hover:text-ink',
          abierto && 'bg-accent-tint/50 text-ink',
          className,
        )}
      >
        <Informacion size={20} />
      </button>
      {destino
        ? createPortal(
            <div
              ref={nota}
              id={id}
              role="tooltip"
              hidden={!abierto}
              onPointerEnter={entrar}
              onPointerLeave={salir}
              style={{
                position: 'fixed',
                width: `min(${ANCHO}px, calc(100vw - ${2 * MARGEN}px))`,
                left: pos?.left ?? 0,
                top: pos?.top ?? 0,
                visibility: pos ? undefined : 'hidden',
              }}
              className="z-50 rounded-lg border border-border-strong bg-surface-raised px-3.5 py-2.5 text-[15px] leading-snug text-ink shadow-popover [&_li+li]:mt-1"
            >
              {children}
            </div>,
            destino,
          )
        : null}
    </>
  );
}
