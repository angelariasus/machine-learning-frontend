'use client';

/**
 * Piezas comunes de los gráficos: formas de los puntos, leyenda (encima del gráfico, con texto en
 * tinta y muestra del trazo o la forma), recuadro emergente y selector de vista.
 */
import { useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { PATRON_MUESTRA, TOOLTIP, type Forma, type Trazo } from './estilo';

interface PropsMarca {
  forma: Forma;
  cx: number;
  cy: number;
  /** Radio aproximado (mitad del ancho) en píxeles. */
  r: number;
  color: string;
  opacidad?: number;
  /** Borde del color de la superficie: separa los puntos superpuestos. */
  borde?: boolean;
}

/** Punto de una serie con la forma indicada. */
export function Marca({ forma, cx, cy, r, color, opacidad = 1, borde = false }: PropsMarca) {
  const contorno = borde
    ? { stroke: 'rgb(var(--surface))', strokeWidth: 1, strokeOpacity: 0.9 }
    : { stroke: 'none' };
  switch (forma) {
    case 'cuadrado': {
      const l = r * 0.9;
      return (
        <rect
          x={cx - l}
          y={cy - l}
          width={2 * l}
          height={2 * l}
          fill={color}
          fillOpacity={opacidad}
          {...contorno}
        />
      );
    }
    case 'triangulo': {
      const h = r * 1.2;
      return (
        <path
          d={`M${cx},${cy - h}L${cx + h},${cy + h * 0.8}L${cx - h},${cy + h * 0.8}Z`}
          fill={color}
          fillOpacity={opacidad}
          {...contorno}
        />
      );
    }
    case 'rombo': {
      const h = r * 1.3;
      return (
        <path
          d={`M${cx},${cy - h}L${cx + h},${cy}L${cx},${cy + h}L${cx - h},${cy}Z`}
          fill={color}
          fillOpacity={opacidad}
          {...contorno}
        />
      );
    }
    case 'cruz':
      return (
        <path
          d={`M${cx - r},${cy - r}L${cx + r},${cy + r}M${cx - r},${cy + r}L${cx + r},${cy - r}`}
          stroke={color}
          strokeWidth={Math.max(2.5, r / 2)}
          strokeLinecap="round"
        />
      );
    case 'anillo':
      return <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={2.5} />;
    default:
      return <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity={opacidad} {...contorno} />;
  }
}

/** Identificador válido para `url(#…)` a partir de `useId` (que trae dos puntos). */
export const idSvg = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '');

/** Relleno rayado de una barra: la distingue de la otra serie sin depender del color. */
export function PatronRayas({ id, color }: { id: string; color: string }) {
  return (
    <pattern
      id={id}
      patternUnits="userSpaceOnUse"
      width={8}
      height={8}
      patternTransform="rotate(45)"
    >
      <rect width={8} height={8} fill={color} fillOpacity={0.22} />
      <line x1={2} y1={0} x2={2} y2={8} stroke={color} strokeWidth={3.5} />
    </pattern>
  );
}

export type ElementoLeyenda =
  | { tipo: 'linea'; nombre: string; color: string; trazo?: Trazo; forma?: Forma }
  | { tipo: 'barra'; nombre: string; color: string; rayada?: boolean }
  | { tipo: 'punto'; nombre: string; color: string; forma: Forma }
  | { tipo: 'zona'; nombre: string; color: string };

function Muestra({ e }: { e: ElementoLeyenda }) {
  if (e.tipo === 'linea') {
    return (
      <svg aria-hidden="true" width={34} height={14} className="shrink-0">
        <line
          x1={2}
          x2={32}
          y1={7}
          y2={7}
          stroke={e.color}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray={PATRON_MUESTRA[e.trazo ?? 'continua']}
        />
        {e.forma ? <Marca forma={e.forma} cx={17} cy={7} r={4.5} color={e.color} /> : null}
      </svg>
    );
  }
  if (e.tipo === 'barra') {
    return (
      <svg aria-hidden="true" width={26} height={16} className="shrink-0">
        {e.rayada ? (
          <>
            <defs>
              <PatronRayas id={`muestra-${idSvg(e.nombre)}`} color={e.color} />
            </defs>
            <rect
              x={1}
              y={1}
              width={24}
              height={14}
              rx={2}
              fill={`url(#muestra-${idSvg(e.nombre)})`}
              stroke={e.color}
              strokeWidth={1.5}
            />
          </>
        ) : (
          <rect x={1} y={1} width={24} height={14} rx={2} fill={e.color} />
        )}
      </svg>
    );
  }
  if (e.tipo === 'zona') {
    return (
      <svg aria-hidden="true" width={26} height={16} className="shrink-0">
        <rect x={1} y={1} width={24} height={14} rx={2} fill={e.color} />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width={20} height={18} className="shrink-0">
      <Marca forma={e.forma} cx={10} cy={9} r={5.5} color={e.color} />
    </svg>
  );
}

/** Leyenda encima del gráfico: texto en tinta (contraste AA) y muestra del trazo o de la forma. */
export function Leyenda({
  elementos,
  className,
}: {
  elementos: ElementoLeyenda[];
  className?: string;
}) {
  if (elementos.length === 0) return null;
  return (
    <ul
      className={cn(
        'mb-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[15px] leading-6 text-ink',
        className,
      )}
    >
      {elementos.map((e) => (
        <li key={e.nombre} className="inline-flex items-center gap-2">
          <Muestra e={e} />
          {e.nombre}
        </li>
      ))}
    </ul>
  );
}

export interface FilaTooltip {
  nombre: string;
  valor: string;
  color?: string;
  trazo?: Trazo;
  forma?: Forma;
  rayada?: boolean;
}

/** Recuadro emergente: título, una fila por serie (con su muestra) y notas opcionales. */
export function CajaTooltip({
  titulo,
  filas,
  notas = [],
}: {
  titulo: ReactNode;
  filas: FilaTooltip[];
  notas?: ReactNode[];
}) {
  return (
    <div style={TOOLTIP} className="num space-y-1">
      <p className="font-semibold">{titulo}</p>
      {filas.map((f) => (
        <p key={f.nombre} className="flex items-center gap-2">
          {f.color ? (
            <Muestra
              e={
                f.rayada !== undefined
                  ? { tipo: 'barra', nombre: f.nombre, color: f.color, rayada: f.rayada }
                  : f.trazo === undefined && f.forma
                    ? { tipo: 'punto', nombre: f.nombre, color: f.color, forma: f.forma }
                    : { tipo: 'linea', nombre: f.nombre, color: f.color, trazo: f.trazo }
              }
            />
          ) : null}
          <span>{f.nombre}</span>
          <span className="ml-auto pl-3 font-semibold">{f.valor}</span>
        </p>
      ))}
      {notas.map((n, i) => (
        <p key={i} className="pt-0.5 text-ink-muted">
          {n}
        </p>
      ))}
    </div>
  );
}

/** Selector de vista del gráfico (p. ej. ventana ajustada o eje completo). */
export function SelectorVista<T extends string>({
  etiqueta,
  opciones,
  valor,
  onChange,
}: {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={etiqueta} className="mb-2 flex flex-wrap gap-1.5">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => onChange(o.valor)}
          className={cn(
            'inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors duration-150 ease-salida',
            valor === o.valor
              ? 'border-accent bg-accent-tint/40 text-ink'
              : 'border-border-strong text-ink-muted hover:text-ink',
          )}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

/**
 * Al salir con Tab de un gráfico recorrido con las flechas, recharts deja abierto el recuadro y
 * los puntos activos (solo los cierra cuando sale el ratón). Se le avisa como si el ratón saliera.
 */
function cerrarRecharts(contenedor: Element) {
  contenedor
    .querySelector('.recharts-wrapper')
    ?.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
}

/** Cierra el recuadro emergente de recharts cuando el foco sale del gráfico. */
export function useSalidaTeclado() {
  return {
    contenedor: {
      onBlur: (e: FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          cerrarRecharts(e.currentTarget);
        }
      },
    },
  };
}

/** Indicación de uso con el teclado, visible solo para lectores de pantalla. */
export const AYUDA_TECLADO =
  'Use las flechas izquierda y derecha para recorrer los valores; se muestran en el recuadro emergente.';

/**
 * Teclado para gráficos de barras horizontales: el «accessibilityLayer» de recharts solo recorre
 * gráficos con el eje de categorías abajo. Aquí el contenedor se enfoca con Tab y las flechas
 * mueven la categoría activa, que se muestra con el mismo recuadro emergente que el ratón.
 */
export function useTecladoCategorias(n: number) {
  const [indice, setIndice] = useState<number | null>(null);
  const [oculto, setOculto] = useState(false);
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const actual = indice ?? -1;
    let siguiente: number | null;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        siguiente = Math.min(n - 1, actual + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        siguiente = Math.max(0, actual - 1);
        break;
      case 'Home':
        siguiente = 0;
        break;
      case 'End':
        siguiente = n - 1;
        break;
      case 'Escape':
        siguiente = null;
        break;
      default:
        return;
    }
    e.preventDefault();
    setIndice(siguiente);
    setOculto(siguiente === null);
  }
  return {
    contenedor: {
      tabIndex: 0,
      role: 'application' as const,
      onKeyDown,
      onFocus: () => {
        setIndice(0);
        setOculto(false);
      },
      onBlur: (e: FocusEvent<HTMLDivElement>) => {
        setIndice(null);
        setOculto(true);
        cerrarRecharts(e.currentTarget);
      },
      onMouseEnter: () => setOculto(false),
    },
    tooltip:
      indice !== null ? { defaultIndex: indice, active: true } : oculto ? { active: false } : {},
  };
}
