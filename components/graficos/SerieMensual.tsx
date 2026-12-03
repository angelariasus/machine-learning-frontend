'use client';

import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from '@/components/ui/Info';
import { MESES_CORTOS } from '@/lib/constants';
import { COLOR, ejeDeValores, etiquetaMes, marcasMeses } from '@/lib/graficos';
import { formatConMenos, formatNumero, formatPeriodo, formatVariacion } from '@/lib/format';
import { COLOR_ANIO, CURSOR, EJE, LINEA_EJE, PATRON, REJILLA, TEXTO, type Trazo } from './estilo';
import { CajaTooltip, Leyenda, Marca, useSalidaTeclado, type ElementoLeyenda } from './piezas';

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

const kwh = (v: number) => `${formatNumero(v, 1)} kWh`;
const PRUEBA = 'rgb(var(--accent-tint))';

/**
 * Serie mensual de consumo medio (kWh por suministro activo) en dos gráficos, cada uno con su
 * escala: la serie completa (valor real, meses atípicos de DBSCAN y pronóstico del mes siguiente)
 * y, debajo, la prueba temporal 2026 ampliada (real, modelo e ingenuo), donde las tres líneas
 * están tan cerca que en la serie completa se confunden.
 */
export function SerieMensual({ datos, nombreModelo, alto = 300, nombreReal = 'Real' }: Props) {
  const prueba = datos.filter((d) => d.pronostico != null);
  return (
    <div className="space-y-6">
      <SerieCompleta
        datos={datos}
        alto={alto}
        nombreReal={nombreReal}
        hayPrueba={prueba.length > 0}
      />
      {prueba.length > 0 ? (
        <PruebaAmpliada datos={prueba} nombreModelo={nombreModelo} nombreReal={nombreReal} />
      ) : null}
    </div>
  );
}

function SerieCompleta({
  datos,
  alto,
  nombreReal,
  hayPrueba,
}: {
  datos: FilaSerie[];
  alto: number;
  nombreReal: string;
  hayPrueba: boolean;
}) {
  const salida = useSalidaTeclado();
  const haySiguiente = datos.some((d) => d.siguiente != null);
  const hayAtipicos = datos.some((d) => d.atipico);
  const periodos = datos.map((d) => d.periodo);
  const { marcas, eneros } = marcasMeses(periodos);
  const eje = ejeDeValores(datos.flatMap((d) => [d.real ?? NaN, d.siguiente ?? NaN]));
  const conPrueba = datos.filter((d) => d.pronostico != null);
  const anterior = new Map(datos.map((d, i) => [d.periodo, i > 0 ? datos[i - 1].real : null]));

  const reales = datos.filter((d) => d.real != null) as (FilaSerie & { real: number })[];
  const max = reales.reduce((a, b) => (b.real > a.real ? b : a), reales[0]);
  const min = reales.reduce((a, b) => (b.real < a.real ? b : a), reales[0]);
  const final = datos[datos.length - 1];
  const descripcion = reales.length
    ? `${nombreReal} de ${formatPeriodo(reales[0].periodo, true)} a ${formatPeriodo(reales[reales.length - 1].periodo, true)}: ` +
      `máximo de ${kwh(max.real)} en ${formatPeriodo(max.periodo, true)} y mínimo de ${kwh(min.real)} en ${formatPeriodo(min.periodo, true)}.` +
      (haySiguiente && final.real == null && final.siguiente != null
        ? ` Pronóstico de ${formatPeriodo(final.periodo, true)}: ${kwh(final.siguiente)}.`
        : '')
    : '';

  const leyenda: ElementoLeyenda[] = [
    { tipo: 'linea', nombre: nombreReal, color: COLOR.real },
    ...(hayAtipicos
      ? [
          {
            tipo: 'punto' as const,
            nombre: 'Mes atípico (DBSCAN)',
            color: COLOR.atipico,
            forma: 'rombo' as const,
          },
        ]
      : []),
    ...(haySiguiente
      ? [
          {
            tipo: 'linea' as const,
            nombre: 'Pronóstico del mes siguiente',
            color: COLOR.siguiente,
            trazo: 'punteada' as const,
            forma: 'circulo' as const,
          },
        ]
      : []),
    ...(hayPrueba
      ? [{ tipo: 'zona' as const, nombre: 'Prueba 2026 (ampliada abajo)', color: PRUEBA }]
      : []),
  ];

  return (
    <div>
      <Leyenda elementos={leyenda} />
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div style={{ height: alto }} className="w-full" {...salida.contenedor}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={datos}
            margin={{ top: 8, right: 20, bottom: 4, left: 4 }}
            accessibilityLayer
            title={`${nombreReal}: consumo medio mensual`}
            desc={descripcion}
          >
            {hayPrueba ? (
              <ReferenceArea
                x1={conPrueba[0].periodo}
                x2={conPrueba[conPrueba.length - 1].periodo}
                fill={PRUEBA}
                fillOpacity={0.45}
                stroke="none"
              />
            ) : null}
            <CartesianGrid stroke={REJILLA} strokeDasharray="3 3" />
            <Tooltip
              isAnimationActive={false}
              cursor={CURSOR}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const f = payload[0].payload as FilaSerie;
                const previo = anterior.get(f.periodo);
                const esPronostico = f.real == null && f.siguiente != null;
                const notas: string[] = [];
                if (f.real != null && previo != null) {
                  notas.push(`Frente al mes anterior: ${formatVariacion(f.real / previo - 1)}`);
                }
                if (f.atipico) notas.push('Mes atípico según DBSCAN');
                if (f.pronostico != null) notas.push('Mes de la prueba 2026 (detalle abajo)');
                return (
                  <CajaTooltip
                    titulo={formatPeriodo(f.periodo, true)}
                    filas={
                      esPronostico
                        ? [
                            {
                              nombre: 'Pronóstico',
                              valor: kwh(f.siguiente as number),
                              color: COLOR.siguiente,
                              trazo: 'punteada',
                            },
                          ]
                        : f.real != null
                          ? [
                              {
                                nombre: nombreReal,
                                valor: kwh(f.real),
                                color: COLOR.real,
                                trazo: 'continua',
                              },
                            ]
                          : []
                    }
                    notas={notas}
                  />
                );
              }}
            />
            {eneros.map((p) => (
              <ReferenceLine key={p} x={p} stroke={COLOR_ANIO} strokeWidth={2} />
            ))}
            <XAxis
              dataKey="periodo"
              ticks={marcas}
              interval={0}
              tickFormatter={(p: string) => etiquetaMes(p, p === marcas[0])}
              tick={EJE}
              tickLine={false}
              tickMargin={8}
              axisLine={LINEA_EJE}
              padding={{ left: 4, right: 10 }}
              height={36}
            />
            <YAxis
              width={56}
              domain={[eje.ticks[0], eje.ticks[eje.ticks.length - 1]]}
              ticks={eje.ticks}
              interval={0}
              allowDataOverflow
              tickFormatter={(v: number) => formatNumero(v, eje.decimales)}
              tick={EJE}
              tickLine={false}
              axisLine={false}
            />
            <Line
              type="monotone"
              dataKey="real"
              name={nombreReal}
              stroke={COLOR.real}
              strokeWidth={3}
              strokeLinecap="round"
              dot={(p: { cx?: number; cy?: number; index?: number; payload?: FilaSerie }) =>
                p.cx === undefined || p.cy === undefined || p.payload?.real == null ? (
                  <g key={p.index} />
                ) : p.payload.atipico ? (
                  <Marca
                    key={p.index}
                    forma="rombo"
                    cx={p.cx}
                    cy={p.cy}
                    r={6.5}
                    color={COLOR.atipico}
                    borde
                  />
                ) : (
                  <Marca
                    key={p.index}
                    forma="circulo"
                    cx={p.cx}
                    cy={p.cy}
                    r={3}
                    color={COLOR.real}
                  />
                )
              }
              activeDot={{ r: 7, fill: COLOR.real, stroke: 'rgb(var(--surface))', strokeWidth: 2 }}
              isAnimationActive={false}
              connectNulls
            />
            {haySiguiente ? (
              <Line
                type="linear"
                dataKey="siguiente"
                name="Pronóstico del mes siguiente"
                stroke={COLOR.siguiente}
                strokeWidth={3}
                strokeDasharray={PATRON.punteada}
                dot={(p: { cx?: number; cy?: number; index?: number; payload?: FilaSerie }) =>
                  p.cx === undefined || p.cy === undefined || p.payload?.real != null ? (
                    <g key={p.index} />
                  ) : (
                    <Marca
                      key={p.index}
                      forma="circulo"
                      cx={p.cx}
                      cy={p.cy}
                      r={6.5}
                      color={COLOR.siguiente}
                      borde
                    />
                  )
                }
                activeDot={false}
                isAnimationActive={false}
                connectNulls
              />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface SerieDePrueba {
  clave: 'real' | 'pronostico' | 'ingenuo';
  nombre: string;
  color: string;
  trazo: Trazo;
  forma: 'circulo' | 'cuadrado' | 'triangulo';
}

function PruebaAmpliada({
  datos,
  nombreModelo,
  nombreReal,
}: {
  datos: FilaSerie[];
  nombreModelo: string;
  nombreReal: string;
}) {
  const salida = useSalidaTeclado();
  const series: SerieDePrueba[] = [
    { clave: 'real', nombre: nombreReal, color: COLOR.real, trazo: 'continua', forma: 'circulo' },
    {
      clave: 'pronostico',
      nombre: nombreModelo,
      color: COLOR.modelo,
      trazo: 'discontinua',
      forma: 'cuadrado',
    },
    {
      clave: 'ingenuo',
      nombre: 'Ingenuo (mes anterior)',
      color: COLOR.ingenuo,
      trazo: 'punteada',
      forma: 'triangulo',
    },
  ];
  const eje = ejeDeValores(
    datos.flatMap((d) => [d.real ?? NaN, d.pronostico ?? NaN, d.ingenuo ?? NaN]),
  );
  const mae = (clave: 'pronostico' | 'ingenuo') => {
    const v = datos.filter((d) => d.real != null && d[clave] != null);
    return (
      v.reduce((s, d) => s + Math.abs((d[clave] as number) - (d.real as number)), 0) /
      Math.max(v.length, 1)
    );
  };
  const anio = datos[0].periodo.slice(0, 4);
  const descripcion =
    `Prueba ${anio}, de ${formatPeriodo(datos[0].periodo, true)} a ${formatPeriodo(datos[datos.length - 1].periodo, true)}. ` +
    `Error absoluto medio del ${nombreModelo}: ${kwh(mae('pronostico'))}; del ingenuo: ${kwh(mae('ingenuo'))}.`;
  const error = (v: number | null | undefined, real: number | null) =>
    v == null || real == null ? '-' : `${formatConMenos(v - real, 1).replace(/^(?!−)/, '+')} kWh`;

  return (
    <div>
      <h3 className="mb-1 text-[15px] font-semibold text-ink">
        Prueba {anio} ampliada: real frente a pronosticado
      </h3>
      <Leyenda
        elementos={series.map((s) => ({
          tipo: 'linea',
          nombre: s.nombre,
          color: s.color,
          trazo: s.trazo,
          forma: s.forma,
        }))}
      />
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div style={{ height: 280 }} className="w-full" {...salida.contenedor}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={datos}
            margin={{ top: 8, right: 20, bottom: 4, left: 4 }}
            accessibilityLayer
            title={`Prueba ${anio}: real frente a pronosticado`}
            desc={descripcion}
          >
            <CartesianGrid stroke={REJILLA} strokeDasharray="3 3" />
            <Tooltip
              isAnimationActive={false}
              cursor={CURSOR}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const f = payload[0].payload as FilaSerie;
                return (
                  <CajaTooltip
                    titulo={formatPeriodo(f.periodo, true)}
                    filas={series
                      .filter((s) => f[s.clave] != null)
                      .map((s) => ({
                        nombre: s.nombre,
                        valor: kwh(f[s.clave] as number),
                        color: s.color,
                        trazo: s.trazo,
                      }))}
                    notas={[
                      `Error del ${nombreModelo}: ${error(f.pronostico, f.real)}`,
                      `Error del ingenuo: ${error(f.ingenuo, f.real)}`,
                    ]}
                  />
                );
              }}
            />
            <XAxis
              dataKey="periodo"
              interval={0}
              tickFormatter={(p: string) => MESES_CORTOS[Number(p.slice(4, 6)) - 1] ?? p}
              tick={EJE}
              tickLine={false}
              tickMargin={8}
              axisLine={LINEA_EJE}
              padding={{ left: 16, right: 16 }}
              height={36}
            />
            <YAxis
              width={56}
              domain={[eje.ticks[0], eje.ticks[eje.ticks.length - 1]]}
              ticks={eje.ticks}
              interval={0}
              allowDataOverflow
              tickFormatter={(v: number) => formatNumero(v, eje.decimales)}
              tick={EJE}
              tickLine={false}
              axisLine={false}
            />
            {series.map((s) => (
              <Line
                key={s.clave}
                type="linear"
                dataKey={s.clave}
                name={s.nombre}
                stroke={s.color}
                strokeWidth={s.trazo === 'continua' ? 3.5 : 3}
                strokeDasharray={PATRON[s.trazo]}
                strokeLinecap="round"
                dot={(p: { cx?: number; cy?: number; index?: number; value?: unknown }) =>
                  p.cx === undefined || p.cy === undefined || p.value == null ? (
                    <g key={p.index} />
                  ) : (
                    <Marca
                      key={p.index}
                      forma={s.forma}
                      cx={p.cx}
                      cy={p.cy}
                      r={5}
                      color={s.color}
                      borde
                    />
                  )
                }
                activeDot={{ r: 7, fill: s.color, stroke: 'rgb(var(--surface))', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p
        className="mt-1 flex items-center gap-1 text-sm text-ink-muted"
        style={{ color: TEXTO.suave }}
      >
        Eje ampliado
        <Info etiqueta="Más información: eje ampliado">
          Eje vertical ajustado a estos meses: las diferencias se ven más grandes que en la serie
          completa.
        </Info>
      </p>
    </div>
  );
}
