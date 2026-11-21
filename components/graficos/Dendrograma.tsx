'use client';

import { formatNumero } from '@/lib/format';

interface Props {
  /** Coordenadas x de cada unión (4 puntos por unión), como las da SciPy: hojas en 5, 15, 25… */
  icoord: number[][];
  /** Alturas de cada unión (4 puntos por unión). */
  dcoord: number[][];
  /** Nombre de cada hoja, en orden. */
  nombres: string[];
  /** Color de cada hoja, en orden. */
  colores: string[];
  /** Altura a la que se corta el árbol. */
  corte?: { altura: number; texto: string };
  etiquetaY?: string;
}

const PASO = 14; // ancho por hoja en unidades del SVG
const ALTO = 250; // alto del área del árbol
const MARGEN = { izq: 44, der: 8, sup: 12, inf: 120 };

/** Dendrograma en SVG a partir de la salida de ``scipy.cluster.hierarchy.dendrogram``. */
export function Dendrograma({ icoord, dcoord, nombres, colores, corte, etiquetaY }: Props) {
  const n = nombres.length;
  const ancho = n * PASO;
  const maxY = Math.max(...dcoord.flat()) * 1.05;
  const x = (v: number) => MARGEN.izq + (v / (10 * n)) * ancho;
  const y = (v: number) => MARGEN.sup + ALTO - (v / maxY) * ALTO;
  const paso = maxY > 20 ? 10 : 5;
  const marcas = Array.from({ length: Math.floor(maxY / paso) + 1 }, (_, i) => i * paso);
  const anchoTotal = MARGEN.izq + ancho + MARGEN.der;
  const altoTotal = MARGEN.sup + ALTO + MARGEN.inf;

  return (
    <div className="scroll-panel overflow-x-auto">
      <svg
        viewBox={`0 0 ${anchoTotal} ${altoTotal}`}
        className="h-auto w-full min-w-[720px]"
        role="img"
        aria-label={`Dendrograma de ${n} distritos`}
      >
        {marcas.map((m) => (
          <g key={m}>
            <line
              x1={MARGEN.izq}
              x2={MARGEN.izq + ancho}
              y1={y(m)}
              y2={y(m)}
              stroke="rgb(var(--border))"
              strokeDasharray="3 3"
            />
            <text
              x={MARGEN.izq - 6}
              y={y(m)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={11}
              fill="rgb(var(--ink-muted))"
            >
              {formatNumero(m, 0)}
            </text>
          </g>
        ))}
        {etiquetaY ? (
          <text
            transform={`translate(12 ${MARGEN.sup + ALTO / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize={11}
            fill="rgb(var(--ink-muted))"
          >
            {etiquetaY}
          </text>
        ) : null}
        {icoord.map((xs, i) => (
          <polyline
            key={i}
            points={xs.map((v, j) => `${x(v)},${y(dcoord[i][j])}`).join(' ')}
            fill="none"
            stroke="rgb(var(--ink-muted))"
            strokeWidth={1.2}
          />
        ))}
        {corte ? (
          <g>
            <line
              x1={MARGEN.izq}
              x2={MARGEN.izq + ancho}
              y1={y(corte.altura)}
              y2={y(corte.altura)}
              stroke="rgb(var(--danger))"
              strokeDasharray="6 4"
              strokeWidth={1.4}
            />
            <text
              x={MARGEN.izq + 6}
              y={y(corte.altura) - 6}
              fontSize={11}
              fill="rgb(var(--danger))"
            >
              {corte.texto}
            </text>
          </g>
        ) : null}
        {nombres.map((nombre, i) => {
          const cx = x(5 + 10 * i);
          return (
            <text
              key={`${nombre}-${i}`}
              transform={`translate(${cx} ${MARGEN.sup + ALTO + 6}) rotate(-90)`}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={9.5}
              fill={colores[i]}
            >
              <title>{nombre}</title>
              {nombre}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
