'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Cargando } from '@/components/Cargando';
import { BarrasAgrupadas, BarrasHorizontales } from '@/components/graficos/Barras';
import { Dispersion } from '@/components/graficos/Dispersion';
import { Lineas } from '@/components/graficos/Lineas';
import { UnPanel } from '@/components/layout/Paneles';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Dato, Encabezado, Tabla } from '@/components/ui/Dato';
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
          <th scope="col">Hiperparámetros</th>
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
              <td className="text-xs text-ink-muted">{textoParametros(m.params)}</td>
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

/** Marca de un eje logarítmico: potencias de diez como «10³» y el resto como número. */
function marcaLog(v: number): string {
  if (Number.isInteger(Number(Math.log10(v).toFixed(9)))) return potenciaDeDiez(v);
  return formatNumero(v, Math.max(0, -Math.floor(Math.log10(v))));
}

/** Costo J(θ) del gradiente descendiente por iteración, para cada tasa de aprendizaje. */
function CurvaGradiente({ c }: { c: Corrida }) {
  const g = c.gradiente;
  const tasas = Object.keys(g.curvas).sort((a, b) => Number(a) - Number(b));
  const n = Math.max(...tasas.map((t) => g.curvas[t].length));
  const filas = Array.from({ length: n }, (_, i) => {
    const fila: Record<string, string | number> = { it: i * 10 };
    for (const t of tasas) {
      const v = g.curvas[t][i];
      if (v !== null && v !== undefined && v > 0) fila[`a${t}`] = v;
    }
    return fila;
  });
  // Dominio: del mínimo de la ecuación normal al costo inicial de las tasas que convergen, con
  // marcas en 1, 2 y 5 por potencia de diez (solo potencias de diez si son muchas).
  const convergen = tasas.filter((t) => g.iter_diverge[t] === null);
  const valores = convergen.flatMap((t) => g.curvas[t].filter((v): v is number => v !== null));
  const min = Math.min(g.mse_ne, ...valores) * 0.7;
  const max = Math.max(...valores) * 1.3;
  const ticks = marcasLog(min, max);
  const colores: Record<string, string> = {
    '0.01': 'rgb(var(--curva-5))',
    '0.1': 'rgb(var(--curva-1))',
    '0.5': 'rgb(var(--danger))',
  };
  return (
    <Lineas
      datos={filas}
      x="it"
      xNumerico
      ticksX={[0, 500, 1000, 1500, 2000, 2500, 3000].filter((v) => v <= n * 10)}
      formatoX={(v) => formatEntero(Number(v))}
      etiquetaTooltip={(v) => `Iteración ${formatEntero(Number(v))}`}
      escalaLog
      ticksY={ticks}
      formatoY={(v) => (v === ticks[0] || v === ticks[ticks.length - 1] ? '' : marcaLog(v))}
      decimales={c.corrida === 1 ? 2 : 6}
      marcadores={false}
      lineaY={{ y: g.mse_ne, texto: 'Ecuación normal' }}
      series={tasas.map((t) => ({
        clave: `a${t}`,
        nombre: `α = ${formatNumero(Number(t), t === '0.01' ? 2 : 1)}`,
        color: colores[t] ?? 'rgb(var(--curva-2))',
      }))}
      alto={240}
    />
  );
}

function Gradiente({ c }: { c: Corrida }) {
  const g = c.gradiente;
  const tasas = Object.keys(g.final).sort((a, b) => Number(a) - Number(b));
  return (
    <Card titulo="Gradiente descendiente frente a la ecuación normal">
      <CurvaGradiente c={c} />
      <p className="mb-3 mt-1 text-xs text-ink-faint">
        Costo J(θ) (error cuadrático medio) en cada iteración, en escala logarítmica. Una curva que
        se corta indica que el algoritmo divergió.
      </p>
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
      <p className="mt-2 text-xs text-ink-faint">
        Ecuación normal: J(θ) = {formatNumero(g.mse_ne, c.corrida === 1 ? 3 : 6)} con{' '}
        {g.n_parametros} parámetros. Con α = 0,1 el costo llega a ese valor en la iteración{' '}
        {g['iter_converge_0.1'] === null ? '-' : formatEntero(g['iter_converge_0.1'])}; la mayor
        diferencia entre los parámetros de ambos métodos es {formatNumero(g.dif_max_theta, 4)}.
      </p>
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
        alto={380}
        diagonal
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
          radio: 3,
          opacidad: 0.7,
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
      <p className="mt-2 text-xs text-ink-faint">
        Cada punto es un distrito en un mes de enero a octubre de 2026 (
        {formatEntero(m.real_vs_pronostico.length)} puntos), pronosticado sin haber visto 2026. Si
        el pronóstico fuera perfecto, todos caerían sobre la diagonal.
        {metrica
          ? ` MAE ${formatNumero(metrica.MAE, 2)} kWh; R² ${formatNumero(metrica.R2, 3)}.`
          : ''}{' '}
        Ambos ejes en escala logarítmica.
      </p>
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
      <p className="mt-2 text-xs text-ink-faint">
        MAE del {m.adoptado} menos MAE de cada modelo, en kWh (negativo: el {m.adoptado} se equivoca
        menos). Se remuestrean 2000 veces los 78 distritos con sus diez meses de 2026. Si el
        intervalo incluye el 0, la diferencia puede deberse al azar: el {m.adoptado} se adoptó por
        tener el menor MAE, pero empata con los modelos marcados como empate.
      </p>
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
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Dato
        etiqueta={`MAE del ${m.adoptado} (corrida 2, 2026)`}
        valor={`${formatNumero(maeAdoptado, 2)} kWh`}
        nota={`RMSE ${formatNumero(c2b.prueba_metricas.find((x) => x.modelo === m.adoptado)?.RMSE ?? 0, 2)} kWh`}
      />
      <Dato
        etiqueta="Frente al ingenuo (mes anterior)"
        valor={`−${formatPct(1 - maeAdoptado / maeIngenuo)}`}
        nota={`MAE del ingenuo: ${formatNumero(maeIngenuo, 2)} kWh`}
      />
      <Dato
        etiqueta="Frente al ingenuo estacional ajustado"
        valor={`−${formatPct(1 - maeAdoptado / maeAjustado)}`}
        nota={`MAE: ${formatNumero(maeAjustado, 2)} kWh`}
      />
      <Dato
        etiqueta="Error porcentual absoluto medio"
        valor={formatPct(m.mape.modelo, 2)}
        nota={`Ingenuo: ${formatPct(m.mape.ingenuo, 2)}`}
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
          anchoEtiquetas={180}
          series={[
            { clave: 'c1', nombre: 'Corrida 1: nivel', color: 'rgb(var(--curva-5))' },
            { clave: 'c2', nombre: 'Corrida 2: variación mensual', color: 'rgb(var(--curva-1))' },
          ]}
          referencia={{ valor: maeIngenuo, texto: 'Ingenuo' }}
          valores
          alto={comparacion.length * 46 + 60}
        />
        <p className="mt-2 text-xs text-ink-faint">
          Ordenados por el MAE de la corrida 2; ★ marca el modelo adoptado y la línea roja, el MAE
          del ingenuo. Al pronosticar el nivel, ningún modelo supera al ingenuo en 2026 porque el
          consumo de 2026 subió frente a 2025. Al pronosticar la variación respecto del mes
          anterior, todos lo superan. El detalle de cada corrida está en{' '}
          <Link href="/supervisado/corridas" className="text-accent hover:underline">
            Corridas y validación
          </Link>
          .
        </p>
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
        <p className="mb-3 text-xs text-ink-faint">
          {formatEntero(c.entrenamiento)} distrito-meses de entrenamiento y {formatEntero(c.prueba)}{' '}
          de prueba. En rojo, los MAE peores que el ingenuo.
        </p>
        <TablaMetricas c={c} adoptado={m.adoptado} />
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
          <p className="mt-2 text-xs text-ink-faint">
            Promedio de las 5 particiones, con los hiperparámetros por defecto (Ridge y Lasso con el
            α elegido). Métricas en kWh.
          </p>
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
    { clave: 'ingenuo', nombre: 'Ingenuo (mes anterior)', color: 'rgb(var(--danger))' },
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
            alto={300}
          />
          <p className="mt-2 text-xs text-ink-faint">
            Aumento del MAE en la prueba 2026 al permutar al azar cada variable (20 repeticiones; la
            barra fina es la desviación estándar).
          </p>
        </Card>
        <Card titulo="MAE por grupo k-means (prueba 2026)">
          <BarrasAgrupadas datos={porGrupo} series={colores} valores alto={300} />
        </Card>
      </div>
      <Card titulo="MAE por mes (prueba 2026)">
        <BarrasAgrupadas datos={porMes} series={colores} alto={260} />
      </Card>
    </div>
  );
}

export function ComparacionView() {
  const modelos = useModelos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Comparación de modelos supervisados">
        Once modelos de regresión (regresión lineal por ecuación normal y por gradiente
        descendiente, Ridge, Lasso, árbol de decisión, KNN, SVR, red neuronal, Random Forest,
        Gradient Boosting y XGBoost) frente a pronósticos ingenuos en la prueba temporal de 2026, y
        si la ventaja del modelo adoptado es significativa.
      </Encabezado>
      <Cargando consulta={modelos}>{(m) => <Comparacion m={m} />}</Cargando>
    </UnPanel>
  );
}

export function CorridasView() {
  const modelos = useModelos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Corridas y validación">
        Dos formulaciones del objetivo (corrida 1: nivel del consumo; corrida 2: su variación
        mensual), cada una validada de dos maneras (esquema A: división aleatoria 80/20 con
        validación cruzada; esquema B: prueba temporal con 2026), y el estudio del gradiente
        descendiente.
      </Encabezado>
      <Cargando consulta={modelos}>{(m) => <Corridas m={m} />}</Cargando>
    </UnPanel>
  );
}

export function AdoptadoView() {
  const modelos = useModelos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Modelo adoptado">
        Cómo se comporta el modelo de la corrida 2 con menor MAE en los diez meses de 2026, que no
        vio al entrenar: real frente a pronosticado, variables más influyentes y error por grupo de
        distritos y por mes.
      </Encabezado>
      <Cargando consulta={modelos}>{(m) => <Adoptado m={m} />}</Cargando>
    </UnPanel>
  );
}
