'use client';

import { useEffect, useState } from 'react';
import { SerieMensual, type FilaSerie } from '@/components/graficos/SerieMensual';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Dato, Tabla } from '@/components/ui/Dato';
import { Slider } from '@/components/ui/Slider';
import { usePronostico } from '@/hooks/useDatos';
import { DIAS_FACTURADOS, NOMBRE_GRUPO } from '@/lib/constants';
import { notificarError } from '@/lib/errores';
import {
  formatEntero,
  formatKwh,
  formatNumero,
  formatPct,
  formatPeriodo,
  formatVariacion,
  nombrePropio,
} from '@/lib/format';
import type { DistritoDetalle } from '@/types/api';

/** Serie del gráfico: real, prueba 2026 y un tramo punteado del último mes al pronóstico. */
export function filasSerie(d: DistritoDetalle, pronostico: number): FilaSerie[] {
  const prueba = new Map(d.prueba_2026.map((p) => [p.periodo, p]));
  const filas: FilaSerie[] = d.serie.map((p) => ({
    periodo: p.periodo,
    real: p.consumo,
    pronostico: prueba.get(p.periodo)?.pronostico ?? null,
    ingenuo: prueba.get(p.periodo)?.ingenuo ?? null,
    atipico: p.atipico,
    siguiente: p.periodo === d.ultimo_periodo ? p.consumo : null,
  }));
  filas.push({ periodo: d.pronostico.periodo, real: null, siguiente: pronostico });
  return filas;
}

function PronosticoAjustable({ d }: { d: DistritoDetalle }) {
  const base = d.pronostico;
  // undefined = días del último mes (el pronóstico que ya trae el detalle del distrito).
  const [dias, setDias] = useState<number | undefined>(undefined);
  const consulta = usePronostico(d.ubigeo, dias);
  useEffect(() => {
    if (consulta.error) notificarError(consulta.error);
  }, [consulta.error]);
  const p = dias === undefined ? base : (consulta.data ?? base);
  const mostrados = dias ?? base.dias_ultimo;
  return (
    <Card titulo={`Pronóstico de ${formatPeriodo(p.periodo, true)}`}>
      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr] md:items-center">
        <div aria-live="polite" aria-busy={consulta.isFetching || undefined}>
          <p className="num text-kpi font-semibold text-ink">{formatNumero(p.consumo, 1)}</p>
          <p className="mt-1 text-sm text-ink-muted">
            kWh por suministro activo · {formatVariacion(p.variacion)} frente a{' '}
            {formatPeriodo(p.ultimo_periodo)} ({formatNumero(p.ultimo_consumo, 1)} kWh)
          </p>
        </div>
        <div className="space-y-1">
          <div className="flex items-baseline justify-between">
            <label htmlFor="dias-facturados" className="etiqueta">
              Días facturados supuestos
            </label>
            <span className="num text-sm font-medium text-ink">
              {formatNumero(mostrados, 1)} días
            </span>
          </div>
          <Slider
            id="dias-facturados"
            value={mostrados}
            min={DIAS_FACTURADOS.min}
            max={DIAS_FACTURADOS.max}
            step={DIAS_FACTURADOS.paso}
            onChange={setDias}
            valueText={`${formatNumero(mostrados, 1)} días`}
          />
          <p className="text-xs text-ink-faint">
            En {formatPeriodo(p.ultimo_periodo)} se facturaron {formatNumero(p.dias_ultimo, 1)} días
            en promedio. La razón de días facturados es la variable más influyente del modelo.
          </p>
        </div>
      </div>
      <ul className="mt-3 list-disc space-y-0.5 pl-5 text-xs text-ink-faint">
        {p.supuestos.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </Card>
  );
}

export function DetalleDistrito({ d, modelo }: { d: DistritoDetalle; modelo: string }) {
  const atipicos = d.serie.filter((p) => p.atipico);
  const maeModelo =
    d.prueba_2026.reduce((s, p) => s + Math.abs(p.pronostico - p.real), 0) /
    Math.max(d.prueba_2026.length, 1);
  const maeIngenuo =
    d.prueba_2026.reduce((s, p) => s + Math.abs(p.ingenuo - p.real), 0) /
    Math.max(d.prueba_2026.length, 1);
  const ultimo = d.serie[d.serie.length - 1];
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">{nombrePropio(d.distrito)}</h1>
          <p className="text-sm text-ink-muted">
            {nombrePropio(d.provincia)}, {nombrePropio(d.departamento)} · ubigeo{' '}
            <span className="num">{d.ubigeo}</span>
          </p>
        </div>
        <Badge tono="acento">{NOMBRE_GRUPO[d.grupo] ?? `Grupo ${d.grupo}`}</Badge>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Dato
          etiqueta={`Consumo medio, ${formatPeriodo(d.ultimo_periodo)}`}
          valor={formatKwh(d.ultimo_consumo)}
          nota={`Mediana: ${ultimo?.mediana != null ? formatKwh(ultimo.mediana, 0) : '-'}`}
        />
        <Dato
          etiqueta="Suministros residenciales BT5B"
          valor={formatEntero(d.suministros)}
          nota={`Recibos en cero: ${ultimo ? formatPct(ultimo.proporcion_cero) : '-'}`}
        />
        <Dato
          etiqueta={`MAE del ${modelo} en 2026`}
          valor={formatKwh(maeModelo, 2)}
          nota={`Ingenuo (mes anterior): ${formatKwh(maeIngenuo, 2)}`}
        />
        <Dato
          etiqueta="Meses atípicos (DBSCAN)"
          valor={String(atipicos.length)}
          nota={
            atipicos.length
              ? atipicos.map((a) => formatPeriodo(a.periodo)).join(', ')
              : 'Ningún mes marcado como ruido'
          }
        />
      </div>

      {/* key: al cambiar de distrito se vuelve a los días del último mes. */}
      <PronosticoAjustable key={d.ubigeo} d={d} />

      <Card titulo="Consumo medio mensual">
        <SerieMensual datos={filasSerie(d, d.pronostico.consumo)} nombreModelo={modelo} />
        <p className="mt-2 text-xs text-ink-faint">
          kWh por suministro activo. Los puntos rojos son meses marcados como ruido por DBSCAN. El
          tramo punteado final usa los días facturados del último mes.
        </p>
      </Card>

      <Card titulo="Prueba temporal 2026">
        <Tabla>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col" className="!text-right">
                Real
              </th>
              <th scope="col" className="!text-right">
                {modelo}
              </th>
              <th scope="col" className="!text-right">
                Error
              </th>
              <th scope="col" className="!text-right">
                Ingenuo
              </th>
              <th scope="col" className="!text-right">
                Error
              </th>
            </tr>
          </thead>
          <tbody>
            {d.prueba_2026.map((p) => (
              <tr key={p.periodo}>
                <td>{formatPeriodo(p.periodo)}</td>
                <td className="num text-right text-ink">{formatNumero(p.real, 1)}</td>
                <td className="num text-right text-ink">{formatNumero(p.pronostico, 1)}</td>
                <td className="num text-right text-ink-muted">
                  {formatNumero(p.pronostico - p.real, 1)}
                </td>
                <td className="num text-right text-ink">{formatNumero(p.ingenuo, 1)}</td>
                <td className="num text-right text-ink-muted">
                  {formatNumero(p.ingenuo - p.real, 1)}
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <p className="mt-2 text-xs text-ink-faint">
          kWh por suministro activo. Modelo entrenado con febrero-diciembre de 2025.
        </p>
      </Card>
    </div>
  );
}
