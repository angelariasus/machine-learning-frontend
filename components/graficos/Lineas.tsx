'use client';

import type { ReactNode } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ejeDeValores } from '@/lib/graficos';
import { formatNumero } from '@/lib/format';
import { CURSOR, EJE, LINEA_EJE, PATRON, REJILLA, TEXTO, type Forma, type Trazo } from './estilo';
import { CajaTooltip, Leyenda, Marca, useSalidaTeclado, type ElementoLeyenda } from './piezas';

export interface SerieLinea {
  clave: string;
  nombre: string;
  color: string;
  /** Patrón del trazo (además del color). */
  trazo?: Trazo;
  /** Forma de los puntos (además del color). */
  forma?: Forma;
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
  /** Dominio del eje X numérico (por defecto, de los datos). */
  dominioX?: [number, number];
  /** Formato de las marcas del eje Y (por defecto, según las marcas redondas). */
  formatoY?: (v: number) => string;
  /** Decimales de los valores en el recuadro emergente. */
  decimales?: number;
  unidad?: string;
  /** Formato de un valor en el recuadro emergente (sustituye a `decimales` y `unidad`). */
  formatoValor?: (v: number, clave: string) => string;
  /** Líneas extra del recuadro emergente para la fila activa. */
  notasTooltip?: (fila: Record<string, string | number>) => ReactNode[];
  escalaLog?: boolean;
  alto?: number;
  /** Punto resaltado (p. ej. el k elegido). */
  destacado?: { x: string | number; y: number; texto: string };
  leyenda?: boolean;
  /** Elementos extra de la leyenda (p. ej. una línea de referencia). */
  leyendaExtra?: ElementoLeyenda[];
  /** Marcas y dominio fijos del eje Y (p. ej. en escala logarítmica). */
  ticksY?: number[];
  /** Dibuja un punto en cada dato; `auto`, solo si hay pocos datos (40 o menos). */
  marcadores?: boolean | 'auto';
  /** Línea horizontal de referencia (p. ej. el ε elegido); sin `texto`, solo en la leyenda. */
  lineaY?: { y: number; texto: string; color?: string };
  /** Línea vertical de referencia. */
  lineaX?: { x: number | string; texto: string };
  /** Puntos marcados sobre el gráfico (p. ej. dónde cada curva alcanza un valor). */
  marcas?: { x: number | string; y: number; color: string; forma?: Forma }[];
  /** Marcas del eje X (por defecto, las que elija recharts). */
  ticksX?: (string | number)[];
  /** Interpolación: `linear` para ejes discretos (k), `monotone` para series suaves. */
  tipo?: 'linear' | 'monotone';
  /** Líneas verticales de la rejilla en cada marca del eje X. */
  rejillaVertical?: boolean;
  /** Título y resumen para lectores de pantalla. */
  titulo: string;
  descripcion?: string;
}

const MAX_PUNTOS = 40;

/** Líneas genéricas: perfiles mensuales de k-means, codo, silueta, k-distancia y costo J(θ). */
export function Lineas({
  datos,
  series,
  x,
  formatoX = (v) => String(v),
  formatoY,
  decimales = 1,
  unidad = '',
  formatoValor,
  notasTooltip,
  escalaLog = false,
  alto = 260,
  destacado,
  leyenda = true,
  leyendaExtra = [],
  ticksY,
  marcadores = 'auto',
  lineaY,
  lineaX,
  ticksX,
  marcas = [],
  etiquetaTooltip,
  xNumerico = false,
  dominioX,
  tipo = 'monotone',
  rejillaVertical = false,
  titulo,
  descripcion,
}: Props) {
  const salida = useSalidaTeclado();
  const conPuntos = marcadores === 'auto' ? datos.length <= MAX_PUNTOS : marcadores;
  const valores = datos.flatMap((f) => series.map((s) => Number(f[s.clave])));
  const eje = ticksY ? null : ejeDeValores([...valores, ...(lineaY ? [lineaY.y] : [])]);
  const marcasY = ticksY ?? eje?.ticks ?? [];
  const fmtY = formatoY ?? ((v: number) => formatNumero(v, eje?.decimales ?? decimales));
  const fmtValor =
    formatoValor ?? ((v: number) => `${formatNumero(v, decimales)} ${unidad}`.trim());

  const resumen =
    descripcion ??
    series
      .map((s) => {
        const con = datos.filter((f) => Number.isFinite(Number(f[s.clave])));
        if (con.length === 0) return '';
        const a = con[0];
        const b = con[con.length - 1];
        return `${s.nombre}: ${fmtValor(Number(a[s.clave]), s.clave)} en ${formatoX(a[x])} y ${fmtValor(Number(b[s.clave]), s.clave)} en ${formatoX(b[x])}.`;
      })
      .join(' ');

  return (
    <div className="w-full">
      {leyenda ? (
        <Leyenda
          elementos={[
            ...series.map(
              (s): ElementoLeyenda => ({
                tipo: 'linea',
                nombre: s.nombre,
                color: s.color,
                trazo: s.trazo,
                forma: conPuntos ? (s.forma ?? 'circulo') : undefined,
              }),
            ),
            ...leyendaExtra,
          ]}
        />
      ) : null}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div style={{ height: alto }} className="w-full" {...salida.contenedor}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={datos}
            margin={{ top: destacado ? 28 : 12, right: 16, bottom: 4, left: 4 }}
            accessibilityLayer
            title={titulo}
            desc={resumen}
          >
            <CartesianGrid vertical={rejillaVertical} stroke={REJILLA} strokeDasharray="3 3" />
            <Tooltip
              isAnimationActive={false}
              cursor={CURSOR}
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const fila = payload[0].payload as Record<string, string | number>;
                return (
                  <CajaTooltip
                    titulo={(etiquetaTooltip ?? formatoX)(label as string | number)}
                    filas={payload
                      .filter((p) => p.value != null)
                      .map((p) => {
                        const s = series.find((z) => z.clave === p.dataKey);
                        return {
                          nombre: String(p.name),
                          valor: fmtValor(Number(p.value), String(p.dataKey)),
                          color: s?.color,
                          trazo: s?.trazo ?? 'continua',
                        };
                      })}
                    notas={notasTooltip?.(fila)}
                  />
                );
              }}
            />
            <XAxis
              dataKey={x}
              type={xNumerico ? 'number' : 'category'}
              domain={xNumerico ? (dominioX ?? ['dataMin', 'dataMax']) : undefined}
              allowDataOverflow={Boolean(dominioX)}
              tickFormatter={formatoX}
              ticks={ticksX}
              tick={EJE}
              tickLine={false}
              tickMargin={8}
              axisLine={LINEA_EJE}
              height={36}
            />
            <YAxis
              width={64}
              scale={escalaLog ? 'log' : 'auto'}
              domain={[marcasY[0], marcasY[marcasY.length - 1]]}
              ticks={marcasY}
              allowDataOverflow
              interval={0}
              tickFormatter={fmtY}
              tick={EJE}
              tickLine={false}
              axisLine={false}
            />
            {lineaY ? (
              <ReferenceLine
                y={lineaY.y}
                stroke={lineaY.color ?? TEXTO.peligro}
                strokeWidth={2.5}
                strokeDasharray="8 5"
                label={
                  lineaY.texto
                    ? {
                        value: lineaY.texto,
                        position: 'insideBottomLeft',
                        offset: 8,
                        fontSize: 14,
                        fontWeight: 600,
                        fill: lineaY.color ?? TEXTO.peligro,
                      }
                    : undefined
                }
              />
            ) : null}
            {lineaX ? (
              <ReferenceLine
                x={lineaX.x}
                stroke={TEXTO.suave}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                label={{
                  value: lineaX.texto,
                  position: 'insideTopRight',
                  fontSize: 14,
                  fill: TEXTO.suave,
                }}
              />
            ) : null}
            {series.map((s, i) => {
              const principal = (s.trazo ?? 'continua') === 'continua';
              return (
                <Line
                  key={s.clave}
                  type={tipo}
                  dataKey={s.clave}
                  name={s.nombre}
                  stroke={s.color}
                  strokeWidth={principal ? 3.5 : 3}
                  strokeDasharray={PATRON[s.trazo ?? 'continua']}
                  strokeLinecap="round"
                  dot={
                    conPuntos
                      ? (p: { cx?: number; cy?: number; index?: number; value?: unknown }) =>
                          p.cx === undefined || p.cy === undefined || p.value == null ? (
                            <g key={`${i}-${p.index}`} />
                          ) : (
                            <Marca
                              key={`${i}-${p.index}`}
                              forma={s.forma ?? 'circulo'}
                              cx={p.cx}
                              cy={p.cy}
                              r={4.5}
                              color={s.color}
                              borde
                            />
                          )
                      : false
                  }
                  activeDot={{ r: 7, fill: s.color, stroke: 'rgb(var(--surface))', strokeWidth: 2 }}
                  isAnimationActive={false}
                  connectNulls
                />
              );
            })}
            {destacado ? (
              <ReferenceDot
                x={destacado.x}
                y={destacado.y}
                r={8}
                fill="none"
                stroke={TEXTO.peligro}
                strokeWidth={3}
                label={{
                  value: destacado.texto,
                  position: 'top',
                  offset: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  fill: TEXTO.peligro,
                }}
              />
            ) : null}
            {marcas.map((m, i) => (
              <ReferenceDot
                key={`marca-${i}`}
                x={m.x}
                y={m.y}
                r={9}
                shape={(p: { cx?: number; cy?: number }) => (
                  <g>
                    <circle
                      cx={p.cx}
                      cy={p.cy}
                      r={11}
                      fill="rgb(var(--surface))"
                      stroke={m.color}
                      strokeWidth={2.5}
                    />
                    <Marca
                      forma={m.forma ?? 'circulo'}
                      cx={p.cx ?? 0}
                      cy={p.cy ?? 0}
                      r={5}
                      color={m.color}
                    />
                  </g>
                )}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
