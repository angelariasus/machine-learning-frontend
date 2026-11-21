'use client';

import { useMemo, useState } from 'react';
import { Cargando } from '@/components/Cargando';
import { BarrasAgrupadas } from '@/components/graficos/Barras';
import { Dispersion } from '@/components/graficos/Dispersion';
import { UnPanel } from '@/components/layout/Paneles';
import { Card } from '@/components/ui/Card';
import { Dato, Encabezado } from '@/components/ui/Dato';
import { usePredicciones } from '@/hooks/useDatos';
import { cn } from '@/lib/cn';
import { COLOR_GRUPO, NOMBRE_GRUPO } from '@/lib/constants';
import { formatNumero, formatPeriodo, formatVariacion, nombrePropio } from '@/lib/format';
import { maePor, metricas } from '@/lib/metricas';
import type { Predicciones } from '@/types/api';

export const INGENUO = 'Ingenuo (mes anterior)';

/** Pronósticos del modelo elegido (o del ingenuo) en el orden de las filas. */
export function pronosticosDe(p: Predicciones, modelo: string): number[] {
  return modelo === INGENUO ? p.filas.map((f) => f.ingenuo) : (p.predicciones[modelo] ?? []);
}

function Contenido({ p }: { p: Predicciones }) {
  const opciones = [...p.modelos, INGENUO];
  const [modelo, setModelo] = useState(p.modelos[0]);
  const real = useMemo(() => p.filas.map((f) => f.real), [p]);
  const pred = pronosticosDe(p, modelo);
  const ing = useMemo(() => p.filas.map((f) => f.ingenuo), [p]);
  const m = metricas(real, pred);
  const mi = metricas(real, ing);
  const maeOpcion = (o: string) => metricas(real, pronosticosDe(p, o)).MAE;

  const porMes = maePor(
    p.filas,
    (f) => f.real,
    pred,
    (f) => f.periodo,
  );
  const porMesIng = maePor(
    p.filas,
    (f) => f.real,
    ing,
    (f) => f.periodo,
  );
  const porGrupo = maePor(
    p.filas,
    (f) => f.real,
    pred,
    (f) => String(f.grupo),
  );
  const porGrupoIng = maePor(
    p.filas,
    (f) => f.real,
    ing,
    (f) => String(f.grupo),
  );
  const esIngenuo = modelo === INGENUO;
  const series = [
    { clave: 'modelo', nombre: modelo, color: 'rgb(var(--curva-1))' },
    ...(esIngenuo ? [] : [{ clave: 'ingenuo', nombre: INGENUO, color: 'rgb(var(--danger))' }]),
  ];
  const grupos = [...new Set(p.filas.map((f) => f.grupo))].sort((a, b) => a - b);
  const ticks = [20, 30, 50, 80, 120, 200, 300];
  const eje = (nombre: string) => ({
    nombre,
    log: true,
    ticks,
    dominio: [15, 300] as [number, number],
    formato: (v: number) => formatNumero(v, 0),
  });

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Modelo" className="flex flex-wrap gap-1.5">
        {opciones.map((o, i) => (
          <button
            key={o}
            type="button"
            aria-pressed={modelo === o}
            onClick={() => setModelo(o)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-150 ease-salida',
              modelo === o
                ? 'border-accent bg-accent-tint/40 text-ink'
                : 'border-border text-ink-muted hover:border-border-strong hover:text-ink',
            )}
          >
            {o === INGENUO ? o : `${i + 1}. ${o}`}
            <span className="num text-ink-faint">{formatNumero(maeOpcion(o), 2)}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Dato etiqueta="MAE (prueba 2026)" valor={`${formatNumero(m.MAE, 2)} kWh`} />
        <Dato etiqueta="RMSE" valor={`${formatNumero(m.RMSE, 2)} kWh`} />
        <Dato etiqueta="R²" valor={formatNumero(m.R2, 4)} />
        <Dato
          etiqueta="Frente al ingenuo"
          valor={esIngenuo ? '—' : formatVariacion(m.MAE / mi.MAE - 1)}
          nota={
            esIngenuo
              ? 'Es la referencia'
              : `Cambio del MAE frente al ingenuo (${formatNumero(mi.MAE, 2)} kWh)`
          }
        />
      </div>

      <Card titulo={`Consumo real frente a pronosticado: ${modelo}`}>
        <Dispersion
          alto={380}
          diagonal
          ejeX={eje('Real (kWh)')}
          ejeY={eje('Pronosticado (kWh)')}
          formatoValor={(v) => `${formatNumero(v, 1)} kWh`}
          series={grupos.map((g) => ({
            clave: `g${g}`,
            nombre: NOMBRE_GRUPO[g] ?? `Grupo ${g}`,
            color: COLOR_GRUPO[g],
            radio: 3,
            opacidad: 0.7,
            puntos: p.filas
              .map((f, i) => ({ f, i }))
              .filter(({ f }) => f.grupo === g)
              .map(({ f, i }) => ({
                x: f.real,
                y: pred[i],
                titulo: nombrePropio(f.distrito),
                detalle: formatPeriodo(f.periodo, true),
              })),
          }))}
        />
        <p className="mt-2 text-xs text-ink-faint">
          Los 780 distrito-meses de enero a octubre de 2026 (corrida 2, sin haber visto 2026 al
          entrenar). Cuanto más cerca de la diagonal, mejor. Ambos ejes en escala logarítmica.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card titulo="MAE por mes (prueba 2026)">
          <BarrasAgrupadas
            datos={Object.keys(porMes).map((k) => ({
              etiqueta: formatPeriodo(k).slice(0, 3),
              modelo: porMes[k],
              ingenuo: porMesIng[k],
            }))}
            series={series}
            alto={260}
          />
        </Card>
        <Card titulo="MAE por grupo k-means (prueba 2026)">
          <BarrasAgrupadas
            datos={Object.keys(porGrupo).map((k) => ({
              etiqueta: `Grupo ${k}`,
              modelo: porGrupo[k],
              ingenuo: porGrupoIng[k],
            }))}
            series={series}
            valores
            alto={260}
          />
        </Card>
      </div>
    </div>
  );
}

export function PorModeloView() {
  const predicciones = usePredicciones();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Modelo por modelo">
        Elige uno de los once modelos (ordenados de menor a mayor error) o el pronóstico ingenuo
        para ver cómo pronosticó cada distrito y mes de 2026 en la corrida 2.
      </Encabezado>
      <Cargando consulta={predicciones}>{(p) => <Contenido p={p} />}</Cargando>
    </UnPanel>
  );
}
