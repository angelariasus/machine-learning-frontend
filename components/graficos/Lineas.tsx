'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { colorEje, colorRejilla, estiloLeyenda, estiloTick, estiloTooltip } from '@/lib/graficos';
import { formatNumero } from '@/lib/format';

export interface SerieLinea {
  clave: string;
  nombre: string;
  color: string;
}

interface Props {
  datos: Record<string, string | number>[];
  series: SerieLinea[];
  /** Columna del eje X. */
  x: string;
  formatoX?: (v: string | number) => string;
  /** Etiqueta del tooltip (por defecto, `formatoX`). */
  etiquetaTooltip?: (v: string | number) => string;
  /** Eje X numérico (marcas en `ticksX` sin depender del número de datos). */
  xNumerico?: boolean;
  /** Formato de las marcas del eje Y (por defecto, según `decimales`). */
  formatoY?: (v: number) => string;
  decimales?: number;
  unidad?: string;
  escalaLog?: boolean;
  alto?: number;
  /** Punto resaltado (p. ej. el k elegido). */
  destacado?: { x: string | number; y: number; texto: string };
  leyenda?: boolean;
  /** Marcas y dominio fijos del eje Y (p. ej. en escala logarítmica). */
  ticksY?: number[];
  /** Dibuja un círculo en cada dato (desactivar en series largas). */
  marcadores?: boolean;
  /** Línea horizontal de referencia (p. ej. el ε elegido). */
  lineaY?: { y: number; texto: string };
  /** Marcas del eje X (por defecto, las que elija recharts). */
  ticksX?: (string | number)[];
}

/** Líneas genéricas: perfiles mensuales de k-means, codo y silueta. */
export function Lineas({
  datos,
  series,
  x,
  formatoX = (v) => String(v),
  formatoY,
  decimales = 1,
  unidad = '',
  escalaLog = false,
  alto = 240,
  destacado,
  leyenda = true,
  ticksY,
  marcadores = true,
  lineaY,
  ticksX,
  etiquetaTooltip,
  xNumerico = false,
}: Props) {
  return (
    <div style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={datos} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={colorRejilla} strokeDasharray="3 3" />
          <XAxis
            dataKey={x}
            type={xNumerico ? 'number' : 'category'}
            domain={xNumerico ? ['dataMin', 'dataMax'] : undefined}
            tickFormatter={formatoX}
            ticks={ticksX}
            tick={estiloTick}
            tickLine={false}
            axisLine={{ stroke: colorEje }}
          />
          <YAxis
            width={52}
            scale={escalaLog ? 'log' : 'auto'}
            domain={ticksY ? [ticksY[0], ticksY[ticksY.length - 1]] : ['auto', 'auto']}
            ticks={ticksY}
            allowDataOverflow={Boolean(ticksY)}
            tickFormatter={formatoY ?? ((v: number) => formatNumero(v, v < 10 ? decimales : 0))}
            tick={estiloTick}
            tickLine={false}
            axisLine={false}
          />
          {series.map((s) => (
            <Line
              key={s.clave}
              type="monotone"
              dataKey={s.clave}
              name={s.nombre}
              stroke={s.color}
              strokeWidth={2}
              dot={marcadores ? { r: 2.5 } : false}
              isAnimationActive={false}
            />
          ))}
          {lineaY ? (
            <ReferenceLine
              y={lineaY.y}
              stroke="rgb(var(--danger))"
              strokeDasharray="5 4"
              label={{
                value: lineaY.texto,
                position: 'insideTopLeft',
                fontSize: 11,
                fill: 'rgb(var(--danger))',
              }}
            />
          ) : null}
          {destacado ? (
            <ReferenceDot
              x={destacado.x}
              y={destacado.y}
              r={6}
              fill="rgb(var(--danger))"
              stroke="rgb(var(--surface-raised))"
              label={{
                value: destacado.texto,
                position: 'top',
                fontSize: 11,
                fill: 'rgb(var(--danger))',
              }}
            />
          ) : null}
          <Tooltip
            isAnimationActive={false}
            contentStyle={estiloTooltip}
            labelFormatter={etiquetaTooltip ?? formatoX}
            formatter={(v: number, nombre: string) => [
              `${formatNumero(v, decimales)} ${unidad}`.trim(),
              nombre,
            ]}
          />
          {leyenda ? <Legend iconType="plainline" wrapperStyle={estiloLeyenda} /> : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
