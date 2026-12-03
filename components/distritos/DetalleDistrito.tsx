'use client';

import { useEffect, useState } from 'react';
import { SerieMensual, type FilaSerie } from '@/components/graficos/SerieMensual';
import { IlustracionGrupo } from '@/components/icons/viviendas';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Cambio, Chip, Dato, Tabla } from '@/components/ui/Dato';
import { Info } from '@/components/ui/Info';
import { Slider } from '@/components/ui/Slider';
import { usePronostico } from '@/hooks/useDatos';
import { DIAS_FACTURADOS, NOMBRE_GRUPO } from '@/lib/constants';
import { nombreMes } from '@/lib/explicacion';
import { notificarError } from '@/lib/errores';
import {
  formatEntero,
  formatKwh,
  formatNumero,
  formatPct,
  formatPeriodo,
  nombrePropio,
} from '@/lib/format';
import type { DistritoDetalle } from '@/types/api';
import { ExplicacionModelo } from './ExplicacionModelo';
import { ReciboModal, type MesComparado } from './Recibo';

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

/** Meses reales para comparar el recibo: el mismo mes del año anterior y el último mes. */
export function mesesComparados(d: DistritoDetalle, periodo: string): MesComparado[] {
  const anterior = `${Number(periodo.slice(0, 4)) - 1}${periodo.slice(4)}`;
  const consumoDe = (p: string) => d.serie.find((x) => x.periodo === p)?.consumo ?? null;
  const meses: MesComparado[] = [];
  const c1 = consumoDe(anterior);
  if (c1 !== null)
    meses.push({ etiqueta: 'Mismo mes, año anterior', periodo: anterior, consumo: c1 });
  const c2 = consumoDe(d.ultimo_periodo);
  if (c2 !== null && d.ultimo_periodo !== anterior)
    meses.push({ etiqueta: 'Último mes real', periodo: d.ultimo_periodo, consumo: c2 });
  return meses;
}

function PronosticoAjustable({ d }: { d: DistritoDetalle }) {
  const base = d.pronostico;
  const [verRecibo, setVerRecibo] = useState(false);
  // undefined = días del último mes (el pronóstico que ya trae el detalle del distrito).
  const [dias, setDias] = useState<number | undefined>(undefined);
  const consulta = usePronostico(d.ubigeo, dias);
  useEffect(() => {
    if (consulta.error) notificarError(consulta.error);
  }, [consulta.error]);
  const p = dias === undefined ? base : (consulta.data ?? base);
  const mostrados = dias ?? base.dias_ultimo;
  return (
    <>
      <Card titulo={`Pronóstico por hogar, ${formatPeriodo(p.periodo, true)}`}>
        <div className="grid gap-4 md:grid-cols-[1fr_1.2fr] md:items-center">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div aria-live="polite" aria-busy={consulta.isFetching || undefined}>
              <p className="num font-semibold text-accent">
                <span className="text-kpi">{formatNumero(p.consumo, 1)}</span>
                <span className="text-xl font-medium"> kWh</span>
              </p>
              <p className="num mt-1.5 text-base text-ink-muted">
                <Cambio v={p.variacion} /> vs. {nombreMes(p.ultimo_periodo)}
                <span className="sr-only">
                  {' '}
                  de {formatPeriodo(p.ultimo_periodo, true)}, {formatNumero(p.ultimo_consumo, 1)}{' '}
                  kWh
                </span>
              </p>
            </div>
            <Button
              variante="primario"
              className="h-11 px-5 text-base"
              aria-haspopup="dialog"
              onClick={() => setVerRecibo(true)}
            >
              Ver recibo
            </Button>
            <ReciboModal
              abierto={verRecibo}
              onCerrar={() => setVerRecibo(false)}
              distrito={nombrePropio(d.distrito)}
              ubicacion={`${nombrePropio(d.provincia)}, ${nombrePropio(d.departamento)}`}
              periodo={p.periodo}
              consumo={p.consumo}
              dias={mostrados}
              comparados={mesesComparados(d, p.periodo)}
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <label htmlFor="dias-facturados" className="text-[15px] font-medium text-ink-muted">
                  Días facturados supuestos
                </label>
                <Info etiqueta="Más información: días facturados supuestos">
                  <ul>
                    <li>
                      En {formatPeriodo(p.ultimo_periodo)} se facturaron{' '}
                      {formatNumero(p.dias_ultimo, 1)} días en promedio. Es la entrada más
                      influyente del modelo.
                    </li>
                    {p.supuestos.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </Info>
              </div>
              <span className="num text-base font-medium text-ink">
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
          </div>
        </div>
      </Card>
      <ExplicacionModelo
        p={p}
        base={base}
        distrito={nombrePropio(d.distrito)}
        recalculando={dias !== undefined && consulta.isFetching}
      />
    </>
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
          <h1 className="text-2xl font-semibold text-ink">{nombrePropio(d.distrito)}</h1>
          <p className="text-base text-ink-muted">
            {nombrePropio(d.provincia)}, {nombrePropio(d.departamento)} · ubigeo{' '}
            <span className="num">{d.ubigeo}</span>
          </p>
        </div>
        <Badge tono="acento" grande punto={false} className="py-1.5 pl-2">
          <IlustracionGrupo grupo={d.grupo} size={30} />
          {NOMBRE_GRUPO[d.grupo] ?? `Grupo ${d.grupo}`}
        </Badge>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Dato
          etiqueta={`Consumo medio, ${formatPeriodo(d.ultimo_periodo)}`}
          valor={formatNumero(d.ultimo_consumo, 1)}
          unidad="kWh"
          nota={`Mediana ${ultimo?.mediana != null ? formatKwh(ultimo.mediana, 0) : '-'}`}
        />
        <Dato
          etiqueta="Hogares BT5B"
          valor={formatEntero(d.suministros)}
          nota={`${ultimo ? formatPct(ultimo.proporcion_cero) : '-'} recibos en cero`}
        />
        <Dato
          etiqueta={`Error del ${modelo}, 2026`}
          valor={formatNumero(maeModelo, 2)}
          unidad="kWh"
          destacado
          nota={<Chip>Ingenuo {formatNumero(maeIngenuo, 2)}</Chip>}
          info="Error absoluto medio (MAE) de enero a octubre de 2026. Ingenuo: repetir el consumo del mes anterior."
        />
        <Dato
          etiqueta="Meses atípicos"
          valor={String(atipicos.length)}
          nota={atipicos.length ? atipicos.map((a) => formatPeriodo(a.periodo)).join(', ') : null}
          info="Meses marcados como ruido por DBSCAN."
        />
      </div>

      {/* key: al cambiar de distrito se vuelve a los días del último mes. */}
      <PronosticoAjustable key={d.ubigeo} d={d} />

      <Card
        titulo="Consumo medio mensual (kWh por hogar)"
        acciones={
          <Info etiqueta="Más información: consumo medio mensual">
            kWh por suministro activo. Los puntos rojos son meses marcados como ruido por DBSCAN. El
            tramo punteado final usa los días facturados del último mes.
          </Info>
        }
      >
        <SerieMensual datos={filasSerie(d, d.pronostico.consumo)} nombreModelo={modelo} />
      </Card>

      <Card
        titulo="Prueba temporal 2026 (kWh por hogar)"
        acciones={
          <Info etiqueta="Más información: prueba temporal 2026">
            kWh por suministro activo. Modelo entrenado con febrero-diciembre de 2025.
          </Info>
        }
      >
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
      </Card>
    </div>
  );
}
