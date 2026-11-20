'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { colorEje, colorRejilla, estiloLeyenda, estiloTick, estiloTooltip } from '@/lib/graficos';
import { formatNumero } from '@/lib/format';

export interface SerieBarra {
  clave: string;
  nombre: string;
  color: string;
}

interface Props {
  /** Filas con `etiqueta` y una columna numérica por serie. */
  datos: Record<string, string | number>[];
  series: SerieBarra[];
  unidad?: string;
  decimales?: number;
  alto?: number;
  /** Muestra el valor sobre cada barra. */
  valores?: boolean;
}

/** Barras agrupadas verticales (p. ej. MAE del modelo frente al ingenuo por mes). */
export function BarrasAgrupadas({
  datos,
  series,
  unidad = 'kWh',
  decimales = 2,
  alto = 260,
  valores = false,
}: Props) {
  return (
    <div style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} margin={{ top: valores ? 18 : 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={colorRejilla} strokeDasharray="3 3" />
          <XAxis
            dataKey="etiqueta"
            tick={estiloTick}
            tickLine={false}
            axisLine={{ stroke: colorEje }}
            interval={0}
          />
          <YAxis
            width={44}
            allowDecimals={decimales > 0}
            tickFormatter={(v: number) => formatNumero(v, decimales > 0 && v < 10 ? 1 : 0)}
            tick={estiloTick}
            tickLine={false}
            axisLine={false}
          />
          {series.map((s) => (
            <Bar
              key={s.clave}
              dataKey={s.clave}
              name={s.nombre}
              fill={s.color}
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            >
              {valores ? (
                <LabelList
                  dataKey={s.clave}
                  position="top"
                  formatter={(v: number) => formatNumero(v, decimales)}
                  style={{ fontSize: 11, fill: 'rgb(var(--ink-muted))' }}
                />
              ) : null}
            </Bar>
          ))}
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: 'rgb(var(--surface-sunken))' }}
            contentStyle={estiloTooltip}
            formatter={(v: number, nombre: string) => [
              `${formatNumero(v, decimales)} ${unidad}`.trim(),
              nombre,
            ]}
          />
          <Legend iconType="square" wrapperStyle={estiloLeyenda} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface PropsHorizontal {
  datos: { etiqueta: string; valor: number; error?: number }[];
  color: string;
  unidad?: string;
  decimales?: number;
  alto?: number;
  anchoEtiquetas?: number;
}

/** Barras horizontales con barra de error opcional (importancia por permutación). */
export function BarrasHorizontales({
  datos,
  color,
  unidad = 'kWh',
  decimales = 2,
  alto = 280,
  anchoEtiquetas = 230,
}: PropsHorizontal) {
  return (
    <div style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid horizontal={false} stroke={colorRejilla} strokeDasharray="3 3" />
          <XAxis
            type="number"
            tickFormatter={(v: number) => formatNumero(v, 1)}
            tick={estiloTick}
            tickLine={false}
            axisLine={{ stroke: colorEje }}
          />
          <YAxis
            type="category"
            dataKey="etiqueta"
            width={anchoEtiquetas}
            tick={estiloTick}
            tickLine={false}
            axisLine={false}
          />
          <Bar dataKey="valor" fill={color} radius={[0, 3, 3, 0]} isAnimationActive={false}>
            <ErrorBar dataKey="error" width={4} stroke="rgb(var(--ink-muted))" direction="x" />
          </Bar>
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: 'rgb(var(--surface-sunken))' }}
            contentStyle={estiloTooltip}
            formatter={(v: number) => [
              `${formatNumero(v, decimales)} ${unidad}`,
              'Aumento del MAE',
            ]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
