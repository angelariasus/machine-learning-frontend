'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Cargando } from '@/components/Cargando';
import { BarrasAgrupadas, BarrasHorizontales } from '@/components/graficos/Barras';
import { Dispersion } from '@/components/graficos/Dispersion';
import { FORMA_GRUPO, TEXTO } from '@/components/graficos/estilo';
import { Lineas, type SerieLinea } from '@/components/graficos/Lineas';
import { Marca, SelectorVista } from '@/components/graficos/piezas';
import { UnPanel } from '@/components/layout/Paneles';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Chip, Dato, Encabezado, Pie, Tabla } from '@/components/ui/Dato';
import { Detalle } from '@/components/ui/Detalle';
import { GrupoTiles } from '@/components/ui/Tile';
import { useModelos } from '@/hooks/useDatos';
import { cn } from '@/lib/cn';
import { COLOR_GRUPO, MODELOS_INGENUOS, NOMBRE_GRUPO, NOMBRE_VARIABLE } from '@/lib/constants';
import {
  formatConMenos,
  formatEntero,
  formatNumero,
  formatPct,
  formatPeriodo,
  nombrePropio,
} from '@/lib/format';
import {
  ejeLegible,
  ejeLog,
  etiquetaPotencia,
  formatCientifico,
  llegadaNormal,
  marcasPotencias,
  pisoExceso,
  TOLERANCIA_NORMAL,
  ventanaGradiente,
} from '@/lib/graficos';
import type { Corrida, Metrica, Modelos } from '@/types/api';

type Clave = '1A' | '1B' | '2A' | '2B';

const OPCIONES: { valor: Clave; titulo: string; descripcion: string }[] = [
  { valor: '2B', titulo: 'Corrida 2 · prueba 2026', descripcion: 'Variación mensual, esquema B' },
  { valor: '1B', titulo: 'Corrida 1 · prueba 2026', descripcion: 'Nivel del consumo, esquema B' },
  { valor: '2A', titulo: 'Corrida 2 · aleatoria', descripcion: 'Variación mensual, esquema A' },
  { valor: '1A', titulo: 'Corrida 1 · aleatoria', descripcion: 'Nivel del consumo, esquema A' },
];

/** «{ n_estimators: 500, max_depth: null }» → «n_estimators = 500 · max_depth = None». */
export function textoParametros(params: Metrica['params']): string {
  if (!params) return '-';
  return Object.entries(params)
    .map(
      ([k, v]) =>
        `${k} = ${v === null ? 'None' : typeof v === 'number' ? formatNumero(v, Number.isInteger(v) ? 0 : 2) : v}`,
    )
    .join(' · ');
}

function TablaMetricas({ c, adoptado }: { c: Corrida; adoptado: string }) {
  const mejorMae = Math.min(
    ...c.prueba_metricas
      .filter((m) => !MODELOS_INGENUOS.includes(m.modelo as never))
      .map((m) => m.MAE),
  );
  const ingenuo = c.prueba_metricas.find((m) => m.modelo === MODELOS_INGENUOS[0]);
  return (
    <Tabla>
      <thead>
        <tr>
          <th scope="col">Modelo</th>
          <th scope="col" className="!text-right">
            MAE (kWh)
          </th>
          <th scope="col" className="!text-right">
            RMSE (kWh)
          </th>
          <th scope="col" className="!text-right">
            R²
          </th>
        </tr>
      </thead>
      <tbody>
        {c.prueba_metricas.map((m) => {
          const esIngenuo = MODELOS_INGENUOS.includes(m.modelo as never);
          const destaca = !esIngenuo && m.MAE === mejorMae;
          return (
            <tr key={m.modelo} className={cn(esIngenuo && 'text-ink-muted')}>
              <td className="text-ink">
                <span className="flex flex-wrap items-center gap-2">
                  {m.modelo}
                  {destaca ? <Badge tono="exito">Menor MAE</Badge> : null}
                  {c.corrida === 2 && c.esquema === 'B' && m.modelo === adoptado ? (
                    <Badge tono="acento">Adoptado</Badge>
                  ) : null}
                </span>
              </td>
              <td
                className={cn(
                  'num text-right',
                  ingenuo && !esIngenuo && m.MAE > ingenuo.MAE ? 'text-danger' : 'text-ink',
                )}
              >
                {formatNumero(m.MAE, 2)}
              </td>
              <td className="num text-right text-ink">{formatNumero(m.RMSE, 2)}</td>
              <td className="num text-right text-ink">{formatNumero(m.R2, 4)}</td>
            </tr>
          );
        })}
      </tbody>
    </Tabla>
  );
}

const SUPERINDICE: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** 1000 → «10³», 0,001 → «10⁻³» (marcas de un eje logarítmico). */
export function potenciaDeDiez(v: number): string {
  const e = Math.round(Math.log10(v));
  return `10${String(e)
    .split('')
    .map((ch) => SUPERINDICE[ch] ?? ch)
    .join('')}`;
}

/** Marcas de un eje logarítmico entre `min` y `max`: 1, 2 y 5 por década, o solo potencias de 10. */
export function marcasLog(min: number, max: number): number[] {
  const todas: number[] = [];
  for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
    for (const m of [1, 2, 5]) {
      const v = Number((m * 10 ** e).toPrecision(6));
      if (v >= min && v <= max) todas.push(v);
    }
  }
  const potencias = todas.filter((v) => Number.isInteger(Math.log10(v)));
  const ticks = todas.length > 7 && potencias.length >= 2 ? potencias : todas;
  return [min, ...ticks.filter((v) => v > min && v < max), max];
}

/** Color, trazo y forma de cada tasa de aprendizaje: se distinguen aunque se superpongan. */
const ESTILO_TASA: Record<string, Pick<SerieLinea, 'color' | 'trazo' | 'forma'>> = {
  '0.01': { color: 'rgb(var(--curva-4))', trazo: 'punteada', forma: 'triangulo' },
  '0.1': { color: 'rgb(var(--curva-1))', trazo: 'continua', forma: 'circulo' },
  '0.5': { color: 'rgb(var(--warning))', trazo: 'discontinua', forma: 'cuadrado' },
};
const nombreTasa = (t: string) => `α = ${formatNumero(Number(t), t === '0.01' ? 2 : 1)}`;

/** Exceso con unas 2 cifras significativas: «7342», «12,35», «0,0043» o «1,4 × 10⁻⁶». */
function formatExceso(v: number): string {
  if (v >= 100) return formatNumero(v, 0);
  if (v >= 1) return formatNumero(v, 2);
  return formatCientifico(v, 4);
}

/** Cuándo llega cada tasa a la ecuación normal, para el gráfico y el texto bajo él. */
function llegadas(c: Corrida, tasas: string[]) {
  const g = c.gradiente;
  return tasas.map((t) => {
    const diverge = g.iter_diverge[t];
    // Para α = 0,1 el backend da la iteración exacta; para las demás, la curva viene cada 10.
    const exacta = t === '0.1' ? g['iter_converge_0.1'] : null;
    const muestreada = diverge === null ? llegadaNormal(g.curvas[t], g.mse_ne, 10) : null;
    return { t, diverge, exacta, muestreada, final: g.final[t] };
  });
}

function TextoLlegada({
  l,
  total,
  ne,
}: {
  l: ReturnType<typeof llegadas>[number];
  total: number;
  ne: number;
}) {
  const nombre = nombreTasa(l.t);
  if (l.diverge !== null) {
    return (
      <>
        {nombre}: diverge en la iteración {formatEntero(l.diverge)}
      </>
    );
  }
  if (l.exacta !== null) {
    return (
      <>
        {nombre}: llega en la iteración {formatEntero(l.exacta)}
      </>
    );
  }
  if (l.muestreada !== null) {
    return (
      <>
        {nombre}: llega entre las iteraciones {formatEntero(Math.max(0, l.muestreada - 10))} y{' '}
        {formatEntero(l.muestreada)}
      </>
    );
  }
  return (
    <>
      {nombre}: no llega en {formatEntero(total)} iteraciones
      {l.final !== null ? ` (+${formatPct(l.final / ne - 1, 2)})` : ''}
    </>
  );
}

/**
 * Gradiente descendiente por iteración, para cada tasa de aprendizaje. Por defecto se dibuja el
 * exceso de costo sobre la ecuación normal, J(θ) − J normal, en escala logarítmica: así cada tasa
 * baja hacia cero a su ritmo y ninguna se confunde con la línea de la ecuación normal. Un selector
 * muestra el costo J(θ) tal cual, ajustado a las primeras iteraciones.
 */
function CurvaGradiente({ c }: { c: Corrida }) {
  const [vista, setVista] = useState<'exceso' | 'costo'>('exceso');
  const g = c.gradiente;
  const ne = g.mse_ne;
  const tasas = Object.keys(g.curvas).sort((a, b) => Number(a) - Number(b));
  const n = Math.max(...tasas.map((t) => g.curvas[t].length));
  const total = n * 10;
  const convergen = tasas.filter((t) => g.iter_diverge[t] === null);
  const ventana = ventanaGradiente(
    convergen.map((t) => g.curvas[t]),
    10,
    total,
  );
  const decimales = c.corrida === 1 ? 2 : 6;
  const llegan = llegadas(c, tasas);
  const series = tasas.map((t) => ({
    clave: `a${t}`,
    nombre: `${nombreTasa(t)}${g.iter_diverge[t] !== null ? ' (diverge)' : ''}`,
    color: ESTILO_TASA[t]?.color ?? 'rgb(var(--curva-2))',
    trazo: ESTILO_TASA[t]?.trazo,
    forma: ESTILO_TASA[t]?.forma,
  }));
  const costo = (i: number, t: string) => {
    const v = g.curvas[t][i];
    return v !== null && v !== undefined && v > 0 ? v : undefined;
  };
  const descripcion =
    llegan
      .map((l) =>
        l.diverge !== null
          ? `${nombreTasa(l.t)}: diverge en la iteración ${formatEntero(l.diverge)}.`
          : `${nombreTasa(l.t)}: costo final ${formatNumero(l.final ?? NaN, decimales)}` +
            ((l.exacta ?? l.muestreada) !== null
              ? `, alcanza la ecuación normal hacia la iteración ${formatEntero((l.exacta ?? l.muestreada) as number)}.`
              : ', no alcanza la ecuación normal.'),
      )
      .join(' ') + ` Ecuación normal: ${formatNumero(ne, decimales)}.`;

  // Vista del exceso: J(θ) − J normal, con piso en el ruido de redondeo.
  const excesos = convergen.flatMap((t) =>
    g.curvas[t].filter((v): v is number => v !== null).map((v) => v - ne),
  );
  const piso = pisoExceso(ne, excesos);
  const ticksExceso = marcasPotencias(piso, Math.max(...excesos));
  const tolerancia = ne * TOLERANCIA_NORMAL;
  const hayRecortes = excesos.some((e) => e < piso);
  const filasExceso = Array.from({ length: n }, (_, i) => {
    const fila: Record<string, string | number> = { it: i * 10 };
    for (const t of tasas) {
      const v = costo(i, t);
      if (v !== undefined) {
        fila[`a${t}`] = Math.max(v - ne, piso);
        fila[`j${t}`] = v;
      }
    }
    return fila;
  });

  // Vista del costo: J(θ) tal cual, en las primeras iteraciones.
  const filasCosto = Array.from({ length: n }, (_, i) => {
    const fila: Record<string, string | number> = { it: i * 10 };
    for (const t of tasas) {
      const v = costo(i, t);
      if (v !== undefined) fila[`a${t}`] = v;
    }
    return fila;
  }).filter((f) => Number(f.it) <= ventana);
  const visibles = convergen.flatMap((t) =>
    filasCosto.map((f) => Number(f[`a${t}`])).filter((v) => Number.isFinite(v)),
  );
  const ejeCosto = ejeLog(Math.min(ne, ...visibles), Math.max(...visibles));

  const comunes = {
    x: 'it',
    xNumerico: true,
    formatoX: (v: string | number) => formatEntero(Number(v)),
    etiquetaTooltip: (v: string | number) => `Iteración ${formatEntero(Number(v))}`,
    escalaLog: true,
    rejillaVertical: true,
    series,
    descripcion,
    alto: 320,
  };

  return (
    <div>
      <SelectorVista
        etiqueta="Qué se grafica"
        valor={vista}
        onChange={setVista}
        opciones={[
          { valor: 'exceso', texto: 'Diferencia con la ecuación normal' },
          { valor: 'costo', texto: `Costo J(θ), primeras ${formatEntero(ventana)} iteraciones` },
        ]}
      />
      {vista === 'exceso' ? (
        <Lineas
          {...comunes}
          datos={filasExceso}
          dominioX={[0, total]}
          ticksX={ejeLegible(0, total, 6).ticks}
          ticksY={ticksExceso}
          formatoY={etiquetaPotencia}
          formatoValor={(v) =>
            v <= piso * 1.000001 ? `menos de ${etiquetaPotencia(piso)}` : formatExceso(v)
          }
          notasTooltip={(f) =>
            tasas
              .filter((t) => f[`j${t}`] !== undefined)
              .map(
                (t) =>
                  `${nombreTasa(t)}: J(θ) = ${formatCientifico(Number(f[`j${t}`]), decimales)}`,
              )
          }
          titulo={`Diferencia entre el costo J(θ) del gradiente descendiente y el de la ecuación normal (corrida ${c.corrida}, esquema ${c.esquema})`}
          lineaY={{ y: tolerancia, texto: '', color: TEXTO.exito }}
          leyendaExtra={[
            {
              tipo: 'linea',
              nombre: 'Llega a la ecuación normal (diferencia < 0,01 %)',
              color: TEXTO.exito,
              trazo: 'discontinua',
            },
          ]}
          marcas={llegan.flatMap((l) => {
            const x = l.exacta ?? l.muestreada;
            return x === null || l.diverge !== null
              ? []
              : [
                  {
                    x,
                    y: tolerancia,
                    color: ESTILO_TASA[l.t]?.color ?? 'rgb(var(--curva-2))',
                    forma: ESTILO_TASA[l.t]?.forma,
                  },
                ];
          })}
        />
      ) : (
        <Lineas
          {...comunes}
          datos={filasCosto}
          dominioX={[0, ventana]}
          ticksX={ejeLegible(0, ventana, 5).ticks.filter((v) => v <= ventana)}
          ticksY={ejeCosto.ticks}
          formatoY={(v) => formatNumero(v, ejeCosto.decimales)}
          formatoValor={(v) => formatCientifico(v, decimales)}
          titulo={`Costo J(θ) del gradiente descendiente por iteración (corrida ${c.corrida}, esquema ${c.esquema})`}
          lineaY={{ y: ne, texto: '', color: TEXTO.exito }}
          leyendaExtra={[
            {
              tipo: 'linea',
              nombre: `Ecuación normal: ${formatNumero(ne, decimales)}`,
              color: TEXTO.exito,
              trazo: 'discontinua',
            },
          ]}
        />
      )}
      <ul className="mt-2 space-y-1 text-[15px] text-ink">
        {llegan.map((l) => (
          <li key={l.t} className="flex items-center gap-2">
            <svg aria-hidden="true" width={18} height={16} className="shrink-0">
              <Marca
                forma={ESTILO_TASA[l.t]?.forma ?? 'circulo'}
                cx={9}
                cy={8}
                r={5}
                color={ESTILO_TASA[l.t]?.color ?? 'rgb(var(--curva-2))'}
              />
            </svg>
            <span>
              <TextoLlegada l={l} total={total} ne={ne} />
            </span>
          </li>
        ))}
      </ul>
      <Pie
        className="mb-3"
        etiqueta="Más información: curva del gradiente"
        info={
          vista === 'exceso'
            ? `Diferencia entre el costo J(θ) (error cuadrático medio) de cada iteración y el de la ecuación normal, en escala logarítmica: cada tasa baja hacia cero a su propio ritmo. Se considera que una tasa llega a la ecuación normal cuando la diferencia es menor que el 0,01 % de J normal (línea verde).${hayRecortes ? ` Las diferencias menores que ${etiquetaPotencia(piso)} son solo redondeo y se dibujan en el borde inferior.` : ''}`
            : 'Costo J(θ) (error cuadrático medio) en cada iteración, en escala logarítmica, en las primeras iteraciones: después las curvas que convergen se confunden con la ecuación normal. Una curva que sale por arriba indica que el algoritmo divergió.'
        }
      >
        {vista === 'exceso'
          ? 'Escala logarítmica · verde: llega a la ecuación normal'
          : 'Escala logarítmica · primeras iteraciones'}
      </Pie>
    </div>
  );
}

/** Diferencia entre parámetros: las diminutas se escriben como «menor que 0,0001 (1,6 × 10⁻⁷)». */
function textoDiferencia(v: number): string {
  return v < 1e-4 ? `menor que 0,0001 (${formatCientifico(v, 4)})` : formatNumero(v, 4);
}

function Gradiente({ c }: { c: Corrida }) {
  const g = c.gradiente;
  const tasas = Object.keys(g.final).sort((a, b) => Number(a) - Number(b));
  return (
    <Card titulo="Gradiente descendiente frente a la ecuación normal">
      <CurvaGradiente c={c} />
      <Tabla>
        <thead>
          <tr>
            <th scope="col">Tasa de aprendizaje α</th>
            <th scope="col" className="!text-right">
              Costo final J(θ)
            </th>
            <th scope="col">Resultado (3000 iteraciones)</th>
          </tr>
        </thead>
        <tbody>
          {tasas.map((t) => {
            const diverge = g.iter_diverge[t];
            const final = g.final[t];
            return (
              <tr key={t}>
                <td className="num text-ink">{formatNumero(Number(t), t === '0.01' ? 2 : 1)}</td>
                <td className="num text-right text-ink">
                  {final === null ? '-' : formatNumero(final, c.corrida === 1 ? 3 : 6)}
                </td>
                <td className={diverge ? 'text-danger' : 'text-ink-muted'}>
                  {diverge ? `Diverge en la iteración ${formatEntero(diverge)}` : 'Converge'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Tabla>
      <Pie
        etiqueta="Más información: gradiente frente a ecuación normal"
        info={
          <>
            Con α = 0,1 el costo llega a ese valor en la iteración{' '}
            {g['iter_converge_0.1'] === null ? '-' : formatEntero(g['iter_converge_0.1'])}; la mayor
            diferencia entre los parámetros de ambos métodos es {textoDiferencia(g.dif_max_theta)}.
          </>
        }
      >
        Ecuación normal: J(θ) = {formatNumero(g.mse_ne, c.corrida === 1 ? 3 : 6)}, {g.n_parametros}{' '}
        parámetros
      </Pie>
    </Card>
  );
}

/** Real frente a pronosticado en la prueba 2026: cuanto más cerca de la diagonal, mejor. */
function RealPronostico({ m, metrica }: { m: Modelos; metrica?: Metrica }) {
  const grupos = [...new Set(m.real_vs_pronostico.map((p) => p.grupo))].sort((a, b) => a - b);
  const ticks = [20, 30, 50, 80, 120, 200, 300];
  return (
    <Card titulo={`Consumo real frente a pronosticado (${m.adoptado}, prueba 2026)`}>
      <Dispersion
        alto={420}
        diagonal
        titulo={`Consumo real frente a pronosticado por el ${m.adoptado} en la prueba 2026`}
        ejeX={{
          nombre: 'Real (kWh)',
          log: true,
          ticks,
          dominio: [15, 300],
          formato: (v) => formatNumero(v, 0),
        }}
        ejeY={{
          nombre: 'Pronosticado (kWh)',
          log: true,
          ticks,
          dominio: [15, 300],
          formato: (v) => formatNumero(v, 0),
        }}
        formatoValor={(v) => `${formatNumero(v, 1)} kWh`}
        series={grupos.map((g) => ({
          clave: `g${g}`,
          nombre: NOMBRE_GRUPO[g] ?? `Grupo ${g}`,
          color: COLOR_GRUPO[g],
          forma: FORMA_GRUPO[g],
          radio: 4,
          opacidad: 0.75,
          puntos: m.real_vs_pronostico
            .filter((p) => p.grupo === g)
            .map((p) => ({
              x: p.real,
              y: p.pronostico,
              titulo: nombrePropio(p.distrito),
              detalle: formatPeriodo(p.periodo, true),
            })),
        }))}
      />
      <Pie
        etiqueta="Más información: real frente a pronosticado"
        info={
          <>
            Cada punto es un distrito en un mes de enero a octubre de 2026 (
            {formatEntero(m.real_vs_pronostico.length)} puntos), pronosticado sin haber visto 2026.
            {metrica
              ? ` MAE ${formatNumero(metrica.MAE, 2)} kWh; R² ${formatNumero(metrica.R2, 3)}.`
              : ''}{' '}
            Ambos ejes en escala logarítmica.
          </>
        }
      >
        Cerca de la diagonal = buen pronóstico
      </Pie>
    </Card>
  );
}

/** ¿El adoptado gana de verdad? Bootstrap por distrito de la diferencia de MAE en 2026. */
function Bootstrap({ m }: { m: Modelos }) {
  return (
    <Card titulo={`¿El ${m.adoptado} es realmente mejor? Bootstrap por distrito`}>
      <Tabla>
        <thead>
          <tr>
            <th scope="col">Frente a</th>
            <th scope="col" className="!text-right">
              Diferencia de MAE
            </th>
            <th scope="col" className="!text-right">
              Intervalo del 95 %
            </th>
            <th scope="col">Conclusión</th>
          </tr>
        </thead>
        <tbody>
          {m.comparacion_adoptado.map((c) => {
            const empate = c.ic_inferior < 0 && c.ic_superior > 0;
            return (
              <tr key={c.modelo}>
                <td className="text-ink">{c.modelo}</td>
                <td className="num text-right text-ink">{formatConMenos(c.diferencia, 2)}</td>
                <td className="num text-right text-ink-muted">
                  {formatConMenos(c.ic_inferior, 2)} a {formatConMenos(c.ic_superior, 2)}
                </td>
                <td>
                  {empate ? (
                    <Badge tono="neutro">Empate</Badge>
                  ) : c.diferencia < 0 ? (
                    <Badge tono="exito">{m.adoptado} mejor</Badge>
                  ) : (
                    <Badge tono="peligro">{m.adoptado} peor</Badge>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Tabla>
      <Pie
        etiqueta="Más información: bootstrap"
        info={`MAE del ${m.adoptado} menos MAE de cada modelo, en kWh. Se remuestrean 2000 veces los 78 distritos con sus diez meses de 2026. Si el intervalo incluye el 0, la diferencia puede deberse al azar: el ${m.adoptado} se adoptó por tener el menor MAE, pero empata con los modelos marcados como empate.`}
      >
        Negativo: el {m.adoptado} se equivoca menos
      </Pie>
    </Card>
  );
}

const corridaDe = (m: Modelos, k: Clave) =>
  m.corridas.find((c) => `${c.corrida}${c.esquema}` === k) as Corrida;
const maeDe = (co: Corrida, n: string) => co.prueba_metricas.find((x) => x.modelo === n)?.MAE ?? 0;

/** Cifras del modelo adoptado frente a los ingenuos (corrida 2, prueba 2026). */
function Indicadores({ m }: { m: Modelos }) {
  const c2b = corridaDe(m, '2B');
  const maeAdoptado = maeDe(c2b, m.adoptado);
  const maeIngenuo = maeDe(c2b, MODELOS_INGENUOS[0]);
  const maeAjustado = maeDe(c2b, 'Ingenuo estacional ajustado');
  const adoptado = c2b.prueba_metricas.find((x) => x.modelo === m.adoptado);
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Dato
        etiqueta={`MAE del ${m.adoptado} (prueba 2026)`}
        valor={formatNumero(maeAdoptado, 2)}
        unidad="kWh"
        destacado
        nota={`RMSE ${formatNumero(adoptado?.RMSE ?? 0, 2)} · R² ${formatNumero(adoptado?.R2 ?? 0, 3)}`}
        info="Error absoluto medio en la prueba temporal 2026. RMSE en kWh.\"
      />
      <Dato
        etiqueta="Frente al ingenuo"
        valor={`−${formatPct(1 - maeAdoptado / maeIngenuo)}`}
        destacado
        nota={<Chip>Ingenuo {formatNumero(maeIngenuo, 2)} kWh</Chip>}
        info="Ingenuo: repetir el consumo del mes anterior."
      />
      <Dato
        etiqueta="Frente al estacional ajustado"
        valor={`−${formatPct(1 - maeAdoptado / maeAjustado)}`}
        nota={<Chip>Ajustado {formatNumero(maeAjustado, 2)} kWh</Chip>}
        info="MAE del ingenuo estacional ajustado."
      />
      <Dato
        etiqueta="Error porcentual (MAPE)"
        valor={formatPct(m.mape.modelo, 2)}
        nota={<Chip>Ingenuo {formatPct(m.mape.ingenuo, 2)}</Chip>}
      />
    </div>
  );
}

/** Comparación de los once modelos en la prueba 2026 y bootstrap del adoptado. */
function Comparacion({ m }: { m: Modelos }) {
  const c1b = corridaDe(m, '1B');
  const c2b = corridaDe(m, '2B');
  const maeIngenuo = maeDe(c2b, MODELOS_INGENUOS[0]);
  // Todos los modelos menos el ingenuo estacional simple (MAE 9) y la ecuación normal, que da lo
  // mismo que el gradiente descendiente; ordenados de menor a mayor MAE en la corrida 2.
  const omitidos = [
    'Ingenuo estacional (mismo mes del año anterior)',
    'Regresión lineal (ecuación normal)',
  ];
  const corto: Record<string, string> = {
    'Ingenuo (mes anterior)': 'Ingenuo (mes anterior)',
    'Ingenuo estacional ajustado': 'Ingenuo estac. ajustado',
    'Regresión lineal (gradiente descendiente)': 'Regresión lineal (GD)',
  };
  const comparacion = c2b.prueba_metricas
    .map((x) => x.modelo)
    .filter((n) => !omitidos.includes(n))
    .sort((a, b) => maeDe(c2b, a) - maeDe(c2b, b))
    .map((n) => ({
      etiqueta: `${corto[n] ?? n}${n === m.adoptado ? ' ★' : ''}`,
      c1: maeDe(c1b, n),
      c2: maeDe(c2b, n),
    }));
  return (
    <div className="space-y-4">
      <Indicadores m={m} />
      <Card titulo="MAE en la prueba temporal 2026: nivel frente a variación mensual" aparecer>
        <BarrasAgrupadas
          datos={comparacion}
          horizontal
          anchoEtiquetas={200}
          titulo="MAE de cada modelo en la prueba 2026, corrida 1 frente a corrida 2"
          series={[
            {
              clave: 'c1',
              nombre: 'Corrida 1: nivel',
              color: 'rgb(var(--curva-5))',
              rayada: true,
            },
            { clave: 'c2', nombre: 'Corrida 2: variación mensual', color: 'rgb(var(--curva-1))' },
          ]}
          referencia={{ valor: maeIngenuo, texto: 'MAE del ingenuo' }}
          valores
          alto={comparacion.length * 54 + 50}
        />
        <Pie
          etiqueta="Más información: MAE por corrida"
          info="Ordenados por el MAE de la corrida 2. Al pronosticar el nivel, ningún modelo supera al ingenuo en 2026 porque el consumo de 2026 subió frente a 2025. Al pronosticar la variación respecto del mes anterior, todos lo superan."
        >
          ★ adoptado · línea roja: ingenuo ·{' '}
          <Link href="/supervisado/corridas" className="text-accent underline">
            Ver corridas
          </Link>
        </Pie>
      </Card>
      <Bootstrap m={m} />
    </div>
  );
}

/** Tablas de las cuatro combinaciones de corrida y esquema, validación cruzada y gradiente. */
function Corridas({ m }: { m: Modelos }) {
  const [clave, setClave] = useState<Clave>('2B');
  const c = corridaDe(m, clave);
  return (
    <section className="space-y-3">
      <GrupoTiles
        etiqueta="Corrida y esquema de validación"
        opciones={OPCIONES}
        valor={clave}
        onChange={setClave}
        className="sm:grid-cols-2 xl:grid-cols-4"
      />
      <Card titulo={`${c.descripcion}`}>
        <p className="mb-3 text-sm text-ink-muted">
          {formatEntero(c.entrenamiento)} para entrenar · {formatEntero(c.prueba)} de prueba · en
          rojo, peor que el ingenuo
        </p>
        <TablaMetricas c={c} adoptado={m.adoptado} />
        <Detalle
          etiqueta="Ver hiperparámetros"
          etiquetaAbierto="Ocultar hiperparámetros"
          className="mt-1"
        >
          <dl className="num grid gap-x-4 gap-y-1 text-[15px] sm:grid-cols-[auto_1fr]">
            {c.prueba_metricas
              .filter((x) => x.params && Object.keys(x.params).length > 0)
              .map((x) => (
                <div key={x.modelo} className="contents">
                  <dt className="font-medium text-ink">{x.modelo}</dt>
                  <dd className="text-ink-muted">{textoParametros(x.params)}</dd>
                </div>
              ))}
          </dl>
        </Detalle>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card titulo="Validación cruzada k = 5 (entrenamiento)">
          <Tabla>
            <thead>
              <tr>
                <th scope="col">Modelo</th>
                <th scope="col" className="!text-right">
                  MAE
                </th>
                <th scope="col" className="!text-right">
                  RMSE
                </th>
                <th scope="col" className="!text-right">
                  R²
                </th>
              </tr>
            </thead>
            <tbody>
              {c.validacion_cruzada.map((x) => (
                <tr key={x.modelo}>
                  <td className="text-ink">{x.modelo}</td>
                  <td className="num text-right text-ink">{formatNumero(x.MAE, 2)}</td>
                  <td className="num text-right text-ink">{formatNumero(x.RMSE, 2)}</td>
                  <td className="num text-right text-ink">{formatNumero(x.R2, 4)}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <Pie
            etiqueta="Más información: validación cruzada"
            info="Promedio de las 5 particiones, con los hiperparámetros por defecto (Ridge y Lasso con el α elegido). Métricas en kWh."
          >
            Promedio de 5 particiones, en kWh
          </Pie>
        </Card>
        <Gradiente c={c} />
      </div>
    </section>
  );
}

/** Análisis del modelo adoptado en la prueba 2026. */
function Adoptado({ m }: { m: Modelos }) {
  const c2b = corridaDe(m, '2B');
  const porMes = Object.entries(m.mae_por_periodo)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([p, v]) => ({
      etiqueta: formatPeriodo(p).slice(0, 3),
      modelo: v.modelo,
      ingenuo: v.ingenuo,
    }));
  const porGrupo = Object.entries(m.mae_por_grupo).map(([g, v]) => ({
    etiqueta: `Grupo ${g}`,
    modelo: v.modelo,
    ingenuo: v.ingenuo,
  }));
  const colores = [
    { clave: 'modelo', nombre: m.adoptado, color: 'rgb(var(--curva-1))' },
    {
      clave: 'ingenuo',
      nombre: 'Ingenuo (mes anterior)',
      color: 'rgb(var(--danger))',
      rayada: true,
    },
  ];
  return (
    <div className="space-y-4">
      <Indicadores m={m} />
      <RealPronostico m={m} metrica={c2b.prueba_metricas.find((x) => x.modelo === m.adoptado)} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card titulo={`Importancia por permutación (${m.adoptado}, corrida 2)`}>
          <BarrasHorizontales
            datos={m.importancia.map((v) => ({
              etiqueta: NOMBRE_VARIABLE[v.variable] ?? v.variable,
              valor: v.media,
              error: v.sd,
            }))}
            color="rgb(var(--curva-1))"
            titulo={`Importancia por permutación de cada variable (${m.adoptado})`}
            alto={340}
          />
          <Pie
            etiqueta="Más información: importancia por permutación"
            info="Aumento del MAE en la prueba 2026 al permutar al azar cada variable (20 repeticiones; la barra fina es la desviación estándar)."
          >
            Cuánto sube el error al desordenar cada variable
          </Pie>
        </Card>
        <Card titulo="MAE por grupo k-means (prueba 2026)">
          <BarrasAgrupadas
            datos={porGrupo}
            series={colores}
            valores
            comparar
            titulo="MAE por grupo k-means en la prueba 2026"
            alto={340}
          />
        </Card>
      </div>
      <Card titulo="MAE por mes (prueba 2026)">
        <BarrasAgrupadas
          datos={porMes}
          series={colores}
          valores
          comparar
          titulo="MAE por mes en la prueba 2026"
          alto={300}
        />
      </Card>
    </div>
  );
}

export function ComparacionView() {
  const modelos = useModelos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado
        titulo="Comparación de modelos supervisados"
        info="Regresión lineal por ecuación normal y por gradiente descendiente, Ridge, Lasso, árbol de decisión, KNN, SVR, red neuronal, Random Forest, Gradient Boosting y XGBoost, frente a pronósticos ingenuos en la prueba temporal de 2026, y si la ventaja del modelo adoptado es significativa."
      >
        11 modelos frente al pronóstico ingenuo, prueba 2026
      </Encabezado>
      <Cargando consulta={modelos}>{(m) => <Comparacion m={m} />}</Cargando>
    </UnPanel>
  );
}

export function CorridasView() {
  const modelos = useModelos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado
        titulo="Corridas y validación"
        info="Corrida 1: nivel del consumo; corrida 2: su variación mensual. Esquema A: división aleatoria 80/20 con validación cruzada; esquema B: prueba temporal con 2026. Más el estudio del gradiente descendiente."
      >
        Dos objetivos × dos formas de validar
      </Encabezado>
      <Cargando consulta={modelos}>{(m) => <Corridas m={m} />}</Cargando>
    </UnPanel>
  );
}

export function AdoptadoView() {
  const modelos = useModelos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado
        titulo="Modelo adoptado"
        info="El modelo de la corrida 2 con menor MAE en los diez meses de 2026, que no vio al entrenar: real frente a pronosticado, variables más influyentes y error por grupo de distritos y por mes."
      >
        El mejor modelo, en los 10 meses de 2026 que no vio
      </Encabezado>
      <Cargando consulta={modelos}>{(m) => <Adoptado m={m} />}</Cargando>
    </UnPanel>
  );
}
