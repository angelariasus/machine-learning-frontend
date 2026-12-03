'use client';

import { useEffect, useRef, useState } from 'react';
import { ejeLegible } from '@/lib/graficos';
import { formatNumero } from '@/lib/format';
import { EJE, TEXTO, textoSeguro, TITULO_EJE, type Forma } from './estilo';
import { Leyenda, Marca, type ElementoLeyenda } from './piezas';

interface Props {
  /** Coordenadas x de cada unión (4 puntos por unión), como las da SciPy: hojas en 5, 15, 25… */
  icoord: number[][];
  /** Alturas de cada unión (4 puntos por unión). */
  dcoord: number[][];
  /** Nombre de cada hoja, en orden. */
  nombres: string[];
  /** Color de cada hoja, en orden (el nombre se escribe en una versión más contrastada). */
  colores: string[];
  /** Forma de la marca de cada hoja, en orden (con el color, indica el grupo). */
  formas?: Forma[];
  /** Leyenda de las marcas de las hojas. */
  leyenda?: ElementoLeyenda[];
  /** Altura a la que se corta el árbol. */
  corte?: { altura: number; texto: string };
  etiquetaY?: string;
}

const ALTO = 280; // alto del área del árbol, en píxeles
const MARGEN = { izq: 58, der: 6, sup: 16 };
/**
 * Ancho mínimo por hoja: con menos, los nombres se pisarían y el árbol se desplaza en horizontal.
 * Con 78 distritos en una tarjeta de unos 1000 px cabe sin desplazarse.
 */
const PASO_MIN = 11.5;
/** Nombres de 12 a 14 px, según el ancho de cada hoja. */
const fuenteHoja = (paso: number) => Math.min(14, Math.max(12, paso * 1.05));

/**
 * Dendrograma en SVG a partir de la salida de ``scipy.cluster.hierarchy.dendrogram``. Se dibuja
 * a tamaño real (sin escalar el SVG), para que los textos tengan siempre el tamaño indicado.
 */
export function Dendrograma({
  icoord,
  dcoord,
  nombres,
  colores,
  formas,
  leyenda,
  corte,
  etiquetaY,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [anchoCaja, setAnchoCaja] = useState(1000);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setAnchoCaja(el.clientWidth || 1000);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const n = nombres.length;
  const paso = Math.max(PASO_MIN, (anchoCaja - MARGEN.izq - MARGEN.der) / n);
  const ancho = n * paso;
  const fuente = fuenteHoja(paso);
  const largoNombre = Math.max(...nombres.map((s) => s.length));
  const inf = 26 + largoNombre * fuente * 0.56;
  const eje = ejeLegible(0, Math.max(...dcoord.flat()) * 1.04);
  const maxY = eje.ticks[eje.ticks.length - 1];
  const x = (v: number) => MARGEN.izq + (v / (10 * n)) * ancho;
  const y = (v: number) => MARGEN.sup + ALTO - (v / maxY) * ALTO;
  const anchoTotal = MARGEN.izq + ancho + MARGEN.der;
  const altoTotal = MARGEN.sup + ALTO + inf;
  const uniones = dcoord.map((d) => d[1]).sort((a, b) => b - a);

  return (
    <div>
      {leyenda ? <Leyenda elementos={leyenda} /> : null}
      <div ref={ref} className="scroll-panel overflow-x-auto">
        <svg
          width={anchoTotal}
          height={altoTotal}
          viewBox={`0 0 ${anchoTotal} ${altoTotal}`}
          role="img"
          aria-label={
            `Dendrograma de ${n} distritos. Las dos últimas uniones están a ${formatNumero(uniones[0] ?? 0, 1)} y ${formatNumero(uniones[1] ?? 0, 1)} de distancia.` +
            (corte ? ` ${corte.texto}, a la altura ${formatNumero(corte.altura, 1)}.` : '')
          }
        >
          {eje.ticks.map((m) => (
            <g key={m}>
              <line
                x1={MARGEN.izq}
                x2={MARGEN.izq + ancho}
                y1={y(m)}
                y2={y(m)}
                stroke="rgb(var(--border))"
                strokeDasharray="3 3"
              />
              <text x={MARGEN.izq - 8} y={y(m)} textAnchor="end" dominantBaseline="middle" {...EJE}>
                {formatNumero(m, eje.decimales)}
              </text>
            </g>
          ))}
          {etiquetaY ? (
            <text
              transform={`translate(16 ${MARGEN.sup + ALTO / 2}) rotate(-90)`}
              textAnchor="middle"
              {...TITULO_EJE}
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
              strokeWidth={2}
            />
          ))}
          {corte ? (
            <g>
              <line
                x1={MARGEN.izq}
                x2={MARGEN.izq + ancho}
                y1={y(corte.altura)}
                y2={y(corte.altura)}
                stroke={TEXTO.peligro}
                strokeDasharray="10 6"
                strokeWidth={2.5}
              />
              <text
                x={MARGEN.izq + 8}
                y={y(corte.altura) - 8}
                fontSize={15}
                fontWeight={600}
                fill={TEXTO.peligro}
                paintOrder="stroke"
                stroke="rgb(var(--surface))"
                strokeWidth={4}
              >
                {corte.texto}
              </text>
            </g>
          ) : null}
          {nombres.map((nombre, i) => {
            const cx = x(5 + 10 * i);
            const base = MARGEN.sup + ALTO;
            return (
              <g key={`${nombre}-${i}`}>
                <Marca
                  forma={formas?.[i] ?? 'circulo'}
                  cx={cx}
                  cy={base + 10}
                  r={Math.min(5, paso / 2.6)}
                  color={colores[i]}
                />
                <text
                  transform={`translate(${cx} ${base + 22}) rotate(-90)`}
                  textAnchor="end"
                  dominantBaseline="central"
                  fontSize={fuente}
                  style={{ fill: textoSeguro(colores[i]) }}
                >
                  <title>{nombre}</title>
                  {nombre}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
