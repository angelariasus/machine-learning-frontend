'use client';

import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type DotProps,
} from 'recharts';
import {
  COLOR,
  colorEje,
  colorRejilla,
  estiloLeyenda,
  estiloTick,
  estiloTooltip,
} from '@/lib/graficos';
import { formatNumero, formatPeriodo } from '@/lib/format';

export interface FilaSerie {
  periodo: string;
  real: number | null;
  pronostico?: number | null;
  ingenuo?: number | null;
  /** Pronóstico del mes siguiente (solo el último tramo). */
  siguiente?: number | null;
  atipico?: boolean;
}

interface Props {
  datos: FilaSerie[];
  nombreModelo: string;
  alto?: number;
  /** Etiqueta de la serie real. */
  nombreReal?: string;
}

function PuntoReal(props: DotProps & { payload?: FilaSerie }) {
  const { cx, cy, payload } = props;
  if (cx === undefined || cy === undefined || !payload?.atipico) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill={COLOR.atipico}
      stroke="rgb(var(--surface-raised))"
      strokeWidth={1.5}
    />
  );
}

/**
 * Serie mensual de consumo medio (kWh por suministro activo): valor real, pronóstico del modelo y
 * del ingenuo en la prueba temporal 2026, pronóstico del mes siguiente y meses atípicos (DBSCAN).
 */
export function SerieMensual({ datos, nombreModelo, alto = 280, nombreReal = 'Real' }: Props) {
  const hayPrueba = datos.some((d) => d.pronostico != null);
  const haySiguiente = datos.some((d) => d.siguiente != null);
  const hayAtipicos = datos.some((d) => d.atipico);
  return (
    <div style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={datos} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={colorRejilla} strokeDasharray="3 3" />
          <XAxis
            dataKey="periodo"
            tickFormatter={(p: string) => formatPeriodo(p)}
            interval="preserveStartEnd"
            minTickGap={24}
            tick={estiloTick}
            tickLine={false}
            axisLine={{ stroke: colorEje }}
          />
          <YAxis
            width={48}
            domain={['auto', 'auto']}
            tickFormatter={(v: number) => formatNumero(v, 0)}
            tick={estiloTick}
            tickLine={false}
            axisLine={false}
          />
          <Line
            type="monotone"
            dataKey="real"
            name={nombreReal}
            stroke={COLOR.real}
            strokeWidth={2}
            dot={hayAtipicos ? <PuntoReal /> : false}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
            connectNulls
          />
          {hayPrueba ? (
            <Line
              type="monotone"
              dataKey="pronostico"
              name={`${nombreModelo} (prueba 2026)`}
              stroke={COLOR.modelo}
              strokeWidth={1.75}
              dot={{ r: 2.5 }}
              isAnimationActive={false}
            />
          ) : null}
          {hayPrueba ? (
            <Line
              type="monotone"
              dataKey="ingenuo"
              name="Ingenuo (mes anterior)"
              stroke={COLOR.ingenuo}
              strokeWidth={1.25}
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
          ) : null}
          {haySiguiente ? (
            <Line
              type="linear"
              dataKey="siguiente"
              name="Pronóstico del mes siguiente"
              stroke={COLOR.modelo}
              strokeWidth={1.75}
              strokeDasharray="2 3"
              dot={{ r: 4, fill: 'rgb(var(--accent-tint))', stroke: COLOR.modelo }}
              isAnimationActive={false}
              connectNulls
            />
          ) : null}
          <Tooltip
            isAnimationActive={false}
            contentStyle={estiloTooltip}
            labelFormatter={(p: string) => formatPeriodo(p, true)}
            formatter={(v: number, nombre: string) => [`${formatNumero(v, 1)} kWh`, nombre]}
          />
          <Legend iconType="plainline" wrapperStyle={estiloLeyenda} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
