'use client';

import {
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { colorEje, colorRejilla, estiloLeyenda, estiloTick, estiloTooltip } from '@/lib/graficos';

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
  /** `cruz` dibuja una X (p. ej. los centroides de k-means). */
  forma?: 'circulo' | 'cruz' | 'anillo';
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
}

interface FormaProps {
  cx?: number;
  cy?: number;
  fill?: string;
}

function forma(radio: number, tipo: 'circulo' | 'cruz' | 'anillo', opacidad: number) {
  function Forma({ cx = 0, cy = 0, fill }: FormaProps) {
    if (tipo === 'anillo') {
      return <circle cx={cx} cy={cy} r={radio} fill="none" stroke={fill} strokeWidth={1.6} />;
    }
    if (tipo === 'cruz') {
      const r = radio;
      return (
        <path
          d={`M${cx - r},${cy - r}L${cx + r},${cy + r}M${cx - r},${cy + r}L${cx + r},${cy - r}`}
          stroke={fill}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      );
    }
    return <circle cx={cx} cy={cy} r={radio} fill={fill} fillOpacity={opacidad} />;
  }
  return Forma;
}

interface ContenidoTooltip {
  active?: boolean;
  payload?: { payload: PuntoDispersion & { _serie?: string; _silenciosa?: boolean } }[];
}

/** Puntos de una o varias series con tooltip por punto, ejes numéricos y escala log opcional. */
export function Dispersion({
  series,
  ejeX,
  ejeY,
  formatoValor,
  diagonal = false,
  ceros = false,
  alto = 320,
  leyenda = true,
}: Props) {
  const todos = series.flatMap((s) => s.puntos);
  const min = Math.min(...todos.map((p) => Math.min(p.x, p.y)));
  const max = Math.max(...todos.map((p) => Math.max(p.x, p.y)));

  function TooltipPunto({ active, payload }: ContenidoTooltip) {
    const p = payload?.[0]?.payload;
    if (!active || !p || p._silenciosa) return null;
    const fx = formatoValor ? formatoValor(p.x, 'x') : ejeX.formato(p.x);
    const fy = formatoValor ? formatoValor(p.y, 'y') : ejeY.formato(p.y);
    return (
      <div style={{ ...estiloTooltip, padding: '6px 10px' }}>
        <p className="font-medium">{p.titulo}</p>
        {p.detalle ? <p className="text-ink-muted">{p.detalle}</p> : null}
        <p className="num mt-1 text-ink-muted">
          {ejeX.nombreTooltip ?? ejeX.nombre}: <span className="text-ink">{fx}</span>
        </p>
        <p className="num text-ink-muted">
          {ejeY.nombreTooltip ?? ejeY.nombre}: <span className="text-ink">{fy}</span>
        </p>
      </div>
    );
  }

  return (
    <div style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 8, right: 16, bottom: 22, left: 8 }}>
          <CartesianGrid stroke={colorRejilla} strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="x"
            name={ejeX.nombre}
            scale={ejeX.log ? 'log' : 'auto'}
            domain={ejeX.dominio ?? ['auto', 'auto']}
            ticks={ejeX.ticks}
            allowDataOverflow={Boolean(ejeX.dominio)}
            tickFormatter={ejeX.formato}
            tick={estiloTick}
            tickLine={false}
            axisLine={{ stroke: colorEje }}
            label={{
              value: ejeX.nombre,
              position: 'insideBottom',
              offset: -14,
              style: { ...estiloTick, fontSize: 12 },
            }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={ejeY.nombre}
            width={56}
            scale={ejeY.log ? 'log' : 'auto'}
            domain={ejeY.dominio ?? ['auto', 'auto']}
            ticks={ejeY.ticks}
            allowDataOverflow={Boolean(ejeY.dominio)}
            tickFormatter={ejeY.formato}
            tick={estiloTick}
            tickLine={false}
            axisLine={false}
            label={{
              value: ejeY.nombre,
              angle: -90,
              position: 'insideLeft',
              offset: 0,
              style: { ...estiloTick, fontSize: 12, textAnchor: 'middle' },
            }}
          />
          {/* recharts no busca hijos dentro de fragmentos: una línea por condición */}
          {ceros ? <ReferenceLine x={0} stroke="rgb(var(--border-strong))" /> : null}
          {ceros ? <ReferenceLine y={0} stroke="rgb(var(--border-strong))" /> : null}
          {diagonal ? (
            <ReferenceLine
              segment={[
                { x: min, y: min },
                { x: max, y: max },
              ]}
              stroke="rgb(var(--ink-muted))"
              ifOverflow="extendDomain"
            />
          ) : null}
          {series.map((s) => (
            <Scatter
              key={s.clave}
              name={s.nombre}
              data={s.puntos.map((p) => ({ ...p, _serie: s.nombre, _silenciosa: s.silenciosa }))}
              fill={s.color}
              shape={forma(s.radio ?? 3, s.forma ?? 'circulo', s.opacidad ?? 0.75)}
              isAnimationActive={false}
              legendType={s.forma === 'cruz' ? 'cross' : 'circle'}
            />
          ))}
          <Tooltip content={<TooltipPunto />} cursor={{ strokeDasharray: '3 3' }} />
          {leyenda ? (
            <Legend verticalAlign="top" height={28} iconSize={10} wrapperStyle={estiloLeyenda} />
          ) : null}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
