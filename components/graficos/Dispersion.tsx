'use client';

import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import {
  CartesianGrid,
  Customized,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatEntero } from '@/lib/format';
import { EJE, LINEA_EJE, REJILLA, TEXTO, TITULO_EJE, type Forma } from './estilo';
import { AYUDA_TECLADO, CajaTooltip, Leyenda, Marca, type ElementoLeyenda } from './piezas';

export interface PuntoDispersion {
  x: number;
  y: number;
  /** Primera línea del tooltip (p. ej. el distrito). */
  titulo: string;
  /** Segunda línea opcional (p. ej. el mes). */
  detalle?: string;
}

export interface SerieDispersion {
  clave: string;
  nombre: string;
  color: string;
  puntos: PuntoDispersion[];
  /** Radio del punto en píxeles. */
  radio?: number;
  /** Forma del punto: con el color, distingue las series aunque no se perciba el color. */
  forma?: Forma;
  opacidad?: number;
  /** Sin tooltip (p. ej. una nube de fondo muy densa). */
  silenciosa?: boolean;
}

export interface Eje {
  nombre: string;
  /** Nombre en el tooltip, si difiere del título del eje. */
  nombreTooltip?: string;
  formato: (v: number) => string;
  log?: boolean;
  ticks?: number[];
  dominio?: [number, number];
}

interface Props {
  series: SerieDispersion[];
  ejeX: Eje;
  ejeY: Eje;
  /** Formato de x e y en el tooltip. */
  formatoValor?: (v: number, eje: 'x' | 'y') => string;
  /** Dibuja la recta y = x (real frente a pronosticado). */
  diagonal?: boolean;
  /** Dibuja los ejes x = 0 e y = 0. */
  ceros?: boolean;
  alto?: number;
  leyenda?: boolean;
  /** Título para lectores de pantalla. */
  titulo: string;
}

interface Activo {
  serie: number;
  indice: number;
}

/** Lo que `Customized` recibe del gráfico (solo lo que se usa). */
interface EstadoGrafico {
  xAxisMap?: Record<string, { scale: (v: number) => number }>;
  yAxisMap?: Record<string, { scale: (v: number) => number }>;
  offset?: { left: number; top: number; width: number; height: number };
}

const COLOR_DIAGONAL = 'rgb(var(--ink-muted))';

/**
 * Puntos de una o varias series con tooltip por punto, ejes numéricos y escala log opcional.
 * Con el teclado: Tab enfoca el gráfico; las flechas izquierda y derecha recorren los puntos de
 * una serie de menor a mayor x, y las flechas arriba y abajo cambian de serie.
 */
export function Dispersion({
  series,
  ejeX,
  ejeY,
  formatoValor,
  diagonal = false,
  ceros = false,
  alto = 340,
  leyenda = true,
  titulo,
}: Props) {
  const idDesc = useId();
  const [activo, setActivo] = useState<Activo | null>(null);
  const todos = series.flatMap((s) => s.puntos);
  const min = Math.min(...todos.map((p) => Math.min(p.x, p.y)));
  const max = Math.max(...todos.map((p) => Math.max(p.x, p.y)));
  const fx = (v: number) => (formatoValor ? formatoValor(v, 'x') : ejeX.formato(v));
  const fy = (v: number) => (formatoValor ? formatoValor(v, 'y') : ejeY.formato(v));

  // Puntos recorribles con el teclado: cada serie con tooltip, ordenada por x.
  const recorrido = useMemo(
    () =>
      series.map((s) => (s.silenciosa ? [] : [...s.puntos].sort((a, b) => a.x - b.x || a.y - b.y))),
    [series],
  );
  const navegables = recorrido.map((r, i) => (r.length > 0 ? i : -1)).filter((i) => i >= 0);
  const puntoActivo = activo ? recorrido[activo.serie]?.[activo.indice] : undefined;

  function teclado(e: KeyboardEvent<HTMLDivElement>) {
    if (navegables.length === 0) return;
    const actual = activo ?? { serie: navegables[0], indice: -1 };
    const lista = recorrido[actual.serie];
    let siguiente: Activo | null = actual;
    switch (e.key) {
      case 'ArrowRight':
        siguiente = { ...actual, indice: Math.min(lista.length - 1, actual.indice + 1) };
        break;
      case 'ArrowLeft':
        siguiente = { ...actual, indice: Math.max(0, actual.indice - 1) };
        break;
      case 'Home':
        siguiente = { ...actual, indice: 0 };
        break;
      case 'End':
        siguiente = { ...actual, indice: lista.length - 1 };
        break;
      case 'ArrowUp':
      case 'ArrowDown': {
        const pos = navegables.indexOf(actual.serie);
        const salto = e.key === 'ArrowDown' ? 1 : -1;
        const serie = navegables[(pos + salto + navegables.length) % navegables.length];
        // En la otra serie, el punto de x más cercana.
        const x = lista[Math.max(0, actual.indice)]?.x ?? 0;
        const otra = recorrido[serie];
        let indice = 0;
        otra.forEach((p, i) => {
          if (Math.abs(p.x - x) < Math.abs(otra[indice].x - x)) indice = i;
        });
        siguiente = { serie, indice };
        break;
      }
      case 'Escape':
        siguiente = null;
        break;
      default:
        return;
    }
    e.preventDefault();
    setActivo(siguiente && siguiente.indice >= 0 ? siguiente : null);
  }

  function TooltipPunto({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: { payload: PuntoDispersion & { _serie?: number } }[];
  }) {
    const p = payload?.[0]?.payload;
    if (!active || !p || p._serie === undefined || series[p._serie]?.silenciosa) return null;
    return <Contenido p={p} s={series[p._serie]} />;
  }

  function Contenido({ p, s }: { p: PuntoDispersion; s: SerieDispersion }) {
    return (
      <CajaTooltip
        titulo={p.titulo}
        filas={[
          { nombre: ejeX.nombreTooltip ?? ejeX.nombre, valor: fx(p.x) },
          { nombre: ejeY.nombreTooltip ?? ejeY.nombre, valor: fy(p.y) },
        ]}
        notas={[
          ...(p.detalle ? [p.detalle] : []),
          <span key="serie" className="inline-flex items-center gap-2">
            <svg aria-hidden="true" width={18} height={16}>
              <Marca forma={s.forma ?? 'circulo'} cx={9} cy={8} r={5} color={s.color} />
            </svg>
            {s.nombre}
          </span>,
        ]}
      />
    );
  }

  /** Anillo y recuadro del punto elegido con el teclado. */
  function Seleccion(props: unknown) {
    const { xAxisMap, yAxisMap, offset } = props as EstadoGrafico;
    if (!activo || !puntoActivo || !xAxisMap || !yAxisMap || !offset) return null;
    const ex = Object.values(xAxisMap)[0];
    const ey = Object.values(yAxisMap)[0];
    const cx = ex.scale(puntoActivo.x);
    const cy = ey.scale(puntoActivo.y);
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
    const ancho = 300;
    const alto = 190;
    const izquierda = cx + 16 + ancho > offset.left + offset.width ? cx - 16 - ancho : cx + 16;
    const arriba = Math.min(Math.max(offset.top, cy - alto / 2), offset.top + offset.height - alto);
    return (
      <g>
        <circle cx={cx} cy={cy} r={11} fill="none" stroke={TEXTO.tinta} strokeWidth={3} />
        <foreignObject x={izquierda} y={arriba} width={ancho} height={alto}>
          <div className={cx + 16 + ancho > offset.left + offset.width ? 'flex justify-end' : ''}>
            <Contenido p={puntoActivo} s={series[activo.serie]} />
          </div>
        </foreignObject>
      </g>
    );
  }

  const elementos: ElementoLeyenda[] = [
    ...series.map((s) => ({
      tipo: 'punto' as const,
      nombre: s.nombre,
      color: s.color,
      forma: s.forma ?? 'circulo',
    })),
    ...(diagonal
      ? [
          {
            tipo: 'linea' as const,
            nombre: 'Pronóstico perfecto (pronosticado = real)',
            color: COLOR_DIAGONAL,
          },
        ]
      : []),
  ];
  const resumen =
    `${titulo}. ` +
    series.map((s) => `${s.nombre}: ${formatEntero(s.puntos.length)} puntos`).join('; ') +
    `. Eje horizontal: ${ejeX.nombre}; eje vertical: ${ejeY.nombre}.`;
  const anuncio = puntoActivo
    ? `${puntoActivo.titulo}${puntoActivo.detalle ? `, ${puntoActivo.detalle}` : ''}. ${ejeX.nombreTooltip ?? ejeX.nombre}: ${fx(puntoActivo.x)}; ${ejeY.nombreTooltip ?? ejeY.nombre}: ${fy(puntoActivo.y)}.`
    : '';

  return (
    <div className="w-full">
      {leyenda ? <Leyenda elementos={elementos} /> : null}
      {/* Como el contenedor de recharts con accessibilityLayer: el gráfico se enfoca con Tab y
          se recorre con las flechas. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        style={{ height: alto }}
        className="w-full rounded-md"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="application"
        aria-roledescription="gráfico de dispersión"
        aria-label={titulo}
        aria-describedby={idDesc}
        onKeyDown={teclado}
        onBlur={() => setActivo(null)}
      >
        <p id={idDesc} className="sr-only">
          {resumen} {AYUDA_TECLADO} Las flechas arriba y abajo cambian de serie.
        </p>
        <p className="sr-only" aria-live="polite">
          {anuncio}
        </p>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 20, bottom: 26, left: 12 }}>
            <CartesianGrid stroke={REJILLA} strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="x"
              name={ejeX.nombre}
              scale={ejeX.log ? 'log' : 'auto'}
              domain={ejeX.dominio ?? ['auto', 'auto']}
              ticks={ejeX.ticks}
              interval={0}
              allowDataOverflow={Boolean(ejeX.dominio)}
              tickFormatter={ejeX.formato}
              tick={EJE}
              tickLine={false}
              tickMargin={6}
              axisLine={LINEA_EJE}
              label={{
                value: ejeX.nombre,
                position: 'insideBottom',
                offset: -18,
                style: TITULO_EJE,
              }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name={ejeY.nombre}
              width={62}
              scale={ejeY.log ? 'log' : 'auto'}
              domain={ejeY.dominio ?? ['auto', 'auto']}
              ticks={ejeY.ticks}
              interval={0}
              allowDataOverflow={Boolean(ejeY.dominio)}
              tickFormatter={ejeY.formato}
              tick={EJE}
              tickLine={false}
              axisLine={false}
              label={{
                value: ejeY.nombre,
                angle: -90,
                position: 'insideLeft',
                offset: -4,
                style: { ...TITULO_EJE, textAnchor: 'middle' },
              }}
            />
            {/* recharts no busca hijos dentro de fragmentos: una línea por condición */}
            {ceros ? (
              <ReferenceLine x={0} stroke="rgb(var(--border-strong))" strokeWidth={2} />
            ) : null}
            {ceros ? (
              <ReferenceLine y={0} stroke="rgb(var(--border-strong))" strokeWidth={2} />
            ) : null}
            {diagonal ? (
              <ReferenceLine
                segment={[
                  { x: min, y: min },
                  { x: max, y: max },
                ]}
                stroke={COLOR_DIAGONAL}
                strokeWidth={2.5}
                ifOverflow="extendDomain"
              />
            ) : null}
            {series.map((s, i) => (
              <Scatter
                key={s.clave}
                name={s.nombre}
                data={s.puntos.map((p) => ({ ...p, _serie: i }))}
                fill={s.color}
                shape={(p: { cx?: number; cy?: number }) => (
                  <Marca
                    forma={s.forma ?? 'circulo'}
                    cx={p.cx ?? 0}
                    cy={p.cy ?? 0}
                    r={s.radio ?? 4}
                    color={s.color}
                    opacidad={s.opacidad ?? 0.8}
                    borde={
                      (s.opacidad ?? 0.8) >= 0.75 && s.forma !== 'anillo' && s.forma !== 'cruz'
                    }
                  />
                )}
                isAnimationActive={false}
              />
            ))}
            <Tooltip
              content={<TooltipPunto />}
              cursor={{ strokeDasharray: '3 3', stroke: 'rgb(var(--ink-faint))' }}
              isAnimationActive={false}
            />
            <Customized component={Seleccion} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
