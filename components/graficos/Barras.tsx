'use client';

import { useId } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ejeLegible } from '@/lib/graficos';
import { formatNumero, formatVariacion } from '@/lib/format';
import { CURSOR_BARRAS, EJE, LINEA_EJE, REJILLA, TEXTO } from './estilo';
import {
  CajaTooltip,
  idSvg,
  Leyenda,
  PatronRayas,
  useSalidaTeclado,
  useTecladoCategorias,
} from './piezas';

export interface SerieBarra {
  clave: string;
  nombre: string;
  color: string;
  /** Relleno rayado: distingue la serie sin depender del color (p. ej. el ingenuo). */
  rayada?: boolean;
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
  /** Barras horizontales (útil con muchas categorías de nombre largo). */
  horizontal?: boolean;
  anchoEtiquetas?: number;
  /** Línea de referencia sobre el eje de valores (p. ej. el MAE del ingenuo). */
  referencia?: { valor: number; texto: string };
  /** Etiqueta de dos líneas de cada categoría (p. ej. mes y, en enero, el año). */
  etiquetaDoble?: (fila: Record<string, string | number>, i: number) => [string, string?];
  /** Categorías tras las que se dibuja una línea divisoria (p. ej. el cambio de año). */
  divisiones?: string[];
  /** En el recuadro emergente, la diferencia de la primera serie frente a la segunda. */
  comparar?: boolean;
  /** Título para lectores de pantalla. */
  titulo: string;
}

/** Barras agrupadas (p. ej. MAE del modelo frente al ingenuo por mes). */
export function BarrasAgrupadas({
  datos,
  series,
  unidad = 'kWh',
  decimales = 2,
  alto = 280,
  valores = false,
  horizontal = false,
  anchoEtiquetas = 200,
  referencia,
  etiquetaDoble,
  divisiones = [],
  comparar = false,
  titulo,
}: Props) {
  const id = idSvg(useId());
  const teclado = useTecladoCategorias(datos.length);
  const salida = useSalidaTeclado();
  const todos = datos.flatMap((d) => series.map((s) => Number(d[s.clave])));
  const eje = ejeLegible(
    0,
    Math.max(...todos, referencia?.valor ?? 0, 1e-9) * (valores ? 1.06 : 1.02),
    5,
  );
  const fmtEje = (v: number) => formatNumero(v, eje.decimales);
  const fmtValor = (v: number) => `${formatNumero(v, decimales)} ${unidad}`.trim();
  const ejeValores = {
    type: 'number' as const,
    domain: [0, eje.ticks[eje.ticks.length - 1]] as [number, number],
    ticks: eje.ticks,
    interval: 0 as const,
    tickFormatter: fmtEje,
    tick: EJE,
    tickLine: false,
  };
  const ejeCategorias = {
    type: 'category' as const,
    dataKey: 'etiqueta',
    tick: etiquetaDoble
      ? (p: { x: number; y: number; payload: { value: string; index: number } }) => {
          const [a, b] = etiquetaDoble(datos[p.payload.index], p.payload.index);
          return (
            <text x={p.x} y={p.y + 14} textAnchor="middle" {...EJE}>
              <tspan x={p.x}>{a}</tspan>
              {b ? (
                <tspan x={p.x} dy={18} fontWeight={600} fill={TEXTO.tinta}>
                  {b}
                </tspan>
              ) : null}
            </text>
          );
        }
      : EJE,
    tickLine: false,
    interval: 0 as const,
  };
  const resumen = datos
    .map(
      (d) =>
        `${d.etiqueta}: ${series.map((s) => `${s.nombre} ${fmtValor(Number(d[s.clave]))}`).join(', ')}`,
    )
    .join('. ');

  return (
    <div className="w-full">
      {series.length > 1 || referencia ? (
        <Leyenda
          elementos={[
            ...series.map((s) => ({
              tipo: 'barra' as const,
              nombre: s.nombre,
              color: s.color,
              rayada: s.rayada,
            })),
            ...(referencia
              ? [
                  {
                    tipo: 'linea' as const,
                    nombre: `${referencia.texto}: ${fmtValor(referencia.valor)}`,
                    color: TEXTO.peligro,
                    trazo: 'discontinua' as const,
                  },
                ]
              : []),
          ]}
        />
      ) : null}
      {/* Con barras horizontales, el teclado lo maneja el contenedor (ver useTecladoCategorias). */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        style={{ height: alto }}
        className="w-full rounded-md"
        {...(horizontal
          ? {
              ...teclado.contenedor,
              'aria-label': titulo,
              'aria-roledescription': 'gráfico de barras',
            }
          : salida.contenedor)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={datos}
            layout={horizontal ? 'vertical' : 'horizontal'}
            barGap={3}
            margin={
              horizontal
                ? { top: 4, right: valores ? 56 : 20, bottom: 4, left: 0 }
                : { top: valores ? 26 : 10, right: 12, bottom: 4, left: 0 }
            }
            accessibilityLayer={!horizontal}
            title={titulo}
            desc={resumen}
          >
            <defs>
              {series.map((s) =>
                s.rayada ? (
                  <PatronRayas key={s.clave} id={`${id}-${s.clave}`} color={s.color} />
                ) : null,
              )}
            </defs>
            <CartesianGrid
              vertical={horizontal}
              horizontal={!horizontal}
              stroke={REJILLA}
              strokeDasharray="3 3"
            />
            <Tooltip
              {...(horizontal ? teclado.tooltip : {})}
              isAnimationActive={false}
              cursor={CURSOR_BARRAS}
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const fila = payload[0].payload as Record<string, string | number>;
                const notas = referencia
                  ? [`${referencia.texto}: ${fmtValor(referencia.valor)}`]
                  : [];
                const [a, b] = series.map((s) => Number(fila[s.clave]));
                if (comparar && series.length === 2 && b > 0) {
                  notas.push(
                    `${series[0].nombre} frente al ${series[1].nombre.split(' ')[0].toLowerCase()}: ${formatVariacion(a / b - 1)}`,
                  );
                }
                return (
                  <CajaTooltip
                    titulo={String(label)}
                    filas={series.map((s) => ({
                      nombre: s.nombre,
                      valor: fmtValor(Number(fila[s.clave])),
                      color: s.color,
                      rayada: Boolean(s.rayada),
                    }))}
                    notas={notas}
                  />
                );
              }}
            />
            <XAxis
              {...(horizontal ? ejeValores : ejeCategorias)}
              axisLine={LINEA_EJE}
              tickMargin={6}
              height={etiquetaDoble ? 50 : 34}
            />
            <YAxis
              {...(horizontal ? ejeCategorias : ejeValores)}
              width={horizontal ? anchoEtiquetas : 52}
              axisLine={false}
            />
            {divisiones.map((c) => (
              <ReferenceLine
                key={c}
                {...(horizontal ? { y: c } : { x: c })}
                stroke="rgb(var(--border-strong))"
                strokeWidth={2}
                position="start"
              />
            ))}
            {series.map((s) => (
              <Bar
                key={s.clave}
                dataKey={s.clave}
                name={s.nombre}
                fill={s.rayada ? `url(#${id}-${s.clave})` : s.color}
                stroke={s.rayada ? s.color : undefined}
                strokeWidth={s.rayada ? 1.5 : 0}
                radius={horizontal ? [0, 3, 3, 0] : [3, 3, 0, 0]}
                isAnimationActive={false}
              >
                {valores ? (
                  <LabelList
                    dataKey={s.clave}
                    position={horizontal ? 'right' : 'top'}
                    formatter={(v: number) => formatNumero(v, decimales)}
                    style={{ fontSize: 14, fill: TEXTO.tinta }}
                  />
                ) : null}
              </Bar>
            ))}
            {referencia ? (
              <ReferenceLine
                {...(horizontal ? { x: referencia.valor } : { y: referencia.valor })}
                stroke={TEXTO.peligro}
                strokeWidth={2.5}
                strokeDasharray="8 5"
              />
            ) : null}
          </BarChart>
        </ResponsiveContainer>
      </div>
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
  titulo: string;
}

/** Barras horizontales con barra de error opcional (importancia por permutación). */
export function BarrasHorizontales({
  datos,
  color,
  unidad = 'kWh',
  decimales = 2,
  alto = 300,
  anchoEtiquetas = 250,
  titulo,
}: PropsHorizontal) {
  // Eje desde 0 (o algo menos si una barra de error cruza el 0) con marcas redondas.
  const max = Math.max(...datos.map((d) => d.valor + (d.error ?? 0)));
  const min = Math.min(0, ...datos.map((d) => d.valor - (d.error ?? 0)));
  const eje = ejeLegible(0, max * 1.02, 5);
  const inferior = min < 0 ? -Math.ceil((-min * 1.2) / (eje.ticks[1] / 5)) * (eje.ticks[1] / 5) : 0;
  const teclado = useTecladoCategorias(datos.length);
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      style={{ height: alto }}
      className="w-full rounded-md"
      {...teclado.contenedor}
      aria-label={titulo}
      aria-roledescription="gráfico de barras"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={datos}
          layout="vertical"
          margin={{ top: 4, right: 24, bottom: 4, left: 0 }}
          title={titulo}
          desc={datos
            .map((d) => `${d.etiqueta}: ${formatNumero(d.valor, decimales)} ${unidad}`)
            .join('. ')}
        >
          <CartesianGrid horizontal={false} stroke={REJILLA} strokeDasharray="3 3" />
          <Tooltip
            {...teclado.tooltip}
            isAnimationActive={false}
            cursor={CURSOR_BARRAS}
            content={({ active, payload, label }) => {
              if (!active || !payload || payload.length === 0) return null;
              const d = payload[0].payload as PropsHorizontal['datos'][number];
              return (
                <CajaTooltip
                  titulo={String(label)}
                  filas={[
                    {
                      nombre: 'Aumento del MAE',
                      valor: `${formatNumero(d.valor, decimales)} ${unidad}`,
                      color,
                      rayada: false,
                    },
                  ]}
                  notas={
                    d.error !== undefined
                      ? [`Desviación estándar: ${formatNumero(d.error, decimales)} ${unidad}`]
                      : []
                  }
                />
              );
            }}
          />
          <XAxis
            type="number"
            domain={[inferior, eje.ticks[eje.ticks.length - 1]]}
            ticks={eje.ticks}
            interval={0}
            allowDataOverflow
            tickFormatter={(v: number) => formatNumero(v, eje.decimales)}
            tick={EJE}
            tickLine={false}
            tickMargin={6}
            axisLine={LINEA_EJE}
          />
          <YAxis
            type="category"
            dataKey="etiqueta"
            width={anchoEtiquetas}
            tick={EJE}
            tickLine={false}
            axisLine={false}
            interval={0}
          />
          <ReferenceLine x={0} stroke="rgb(var(--border-strong))" strokeWidth={1.5} />
          <Bar dataKey="valor" fill={color} radius={[0, 3, 3, 0]} isAnimationActive={false}>
            <ErrorBar
              dataKey="error"
              width={6}
              strokeWidth={2}
              stroke={TEXTO.tinta}
              direction="x"
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
