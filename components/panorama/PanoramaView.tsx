'use client';

import Link from 'next/link';
import { Cargando } from '@/components/Cargando';
import { UnPanel } from '@/components/layout/Paneles';
import { SerieMensual } from '@/components/graficos/SerieMensual';
import { Card } from '@/components/ui/Card';
import { Cambio, Chip, Dato, Encabezado, Tabla } from '@/components/ui/Dato';
import { Info } from '@/components/ui/Info';
import { usePronosticos, useRegional, useResumen } from '@/hooks/useDatos';
import {
  formatEntero,
  formatKwh,
  formatNumero,
  formatPct,
  formatPeriodo,
  nombrePropio,
} from '@/lib/format';
import type { Pronostico, Regional, Resumen } from '@/types/api';

function Indicadores({ r }: { r: Resumen }) {
  const primero = r.periodos[0];
  const ultimo = r.periodos[r.periodos.length - 1];
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Dato
        etiqueta="Recibos analizados"
        valor={formatEntero(r.registros_descargados)}
        nota={`${formatPeriodo(primero)} a ${formatPeriodo(ultimo)}`}
        info={`${r.periodos.length} meses, de ${formatPeriodo(primero, true)} a ${formatPeriodo(ultimo, true)}.`}
      />
      <Dato
        etiqueta="Distritos × meses"
        valor={`${r.distritos} × ${r.periodos.length}`}
        nota="Piura y Tumbes"
        info={`${formatEntero(r.celdas)} distrito-meses de hogares con tarifa BT5B.`}
      />
      <Dato
        etiqueta={`Error del ${r.modelo_adoptado}, 2026`}
        valor={formatNumero(r.mae_modelo, 2)}
        unidad="kWh"
        destacado
        nota={<Chip>Ingenuo {formatNumero(r.mae_ingenuo, 2)}</Chip>}
        info={`Error absoluto medio (MAE) de enero a octubre de 2026. Ingenuo: repetir el consumo del mes anterior (${formatKwh(r.mae_ingenuo, 2)}).`}
      />
      <Dato
        etiqueta="Frente al ingenuo"
        valor={`−${formatPct(r.mejora_frente_ingenuo)}`}
        destacado
        nota="menos error"
        info={`El ${r.modelo_adoptado} se equivoca menos que repetir el mes anterior.`}
      />
    </div>
  );
}

function SerieRegional({ datos, modelo }: { datos: Regional; modelo: string }) {
  const filas = datos.serie.map((p) => ({
    periodo: p.periodo,
    real: p.media,
    pronostico: p.pronostico,
    ingenuo: p.ingenuo,
  }));
  return (
    <Card
      titulo="Consumo medio regional por hogar"
      aparecer
      retraso={0.05}
      acciones={
        <Info etiqueta="Más información: consumo regional">
          kWh por suministro activo. En 2026, el pronóstico regional es el promedio de los
          pronósticos de cada distrito ponderado por sus suministros activos. Fuente: elaboración
          propia con datos de ENOSA.
        </Info>
      }
    >
      <SerieMensual datos={filas} nombreModelo={modelo} nombreReal="Real (media regional)" />
    </Card>
  );
}

const RECORRIDO = [
  {
    href: '/datos',
    titulo: 'Datos',
    texto: '19,7 millones de recibos, un panel por distrito',
  },
  {
    href: '/no-supervisado/grupos',
    titulo: 'No supervisado',
    texto: 'Grupos de distritos y meses atípicos',
  },
  {
    href: '/supervisado/comparacion',
    titulo: 'Supervisado',
    texto: '11 modelos frente al ingenuo',
  },
  {
    href: '/distritos',
    titulo: 'Pronóstico',
    texto: 'El mes siguiente, distrito por distrito',
  },
] as const;

/** Las partes del proyecto, en el orden en que se hicieron. */
function Recorrido() {
  return (
    <Card titulo="Cómo se hizo" aparecer retraso={0.1}>
      <ol className="space-y-2">
        {RECORRIDO.map((r, i) => (
          <li key={r.href}>
            <Link
              href={r.href}
              className="group flex gap-3 rounded-md border border-border p-3 transition-colors duration-150 ease-salida hover:border-border-strong hover:bg-surface-sunken"
            >
              <span className="num flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-accent-tint/60 text-sm font-semibold text-ink">
                {i + 1}
              </span>
              <span>
                <span className="block text-base font-medium text-ink group-hover:underline">
                  {r.titulo}
                </span>
                <span className="block text-sm text-ink-muted">{r.texto}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function ProximoMes({ datos }: { datos: Pronostico[] }) {
  const orden = [...datos].sort((a, b) => b.variacion - a.variacion);
  const extremos = [...orden.slice(0, 5), ...orden.slice(-5)];
  const periodo = datos[0]?.periodo ?? '';
  return (
    <Card
      titulo={`Mayores alzas y bajas, ${formatPeriodo(periodo, true)}`}
      aparecer
      retraso={0.15}
      acciones={
        <Link
          href="/distritos"
          className="whitespace-nowrap text-[15px] font-medium text-accent underline"
        >
          Ver todos
        </Link>
      }
    >
      <Tabla>
        <thead>
          <tr>
            <th scope="col">Distrito</th>
            <th scope="col" className="!text-right">
              {formatPeriodo(datos[0]?.ultimo_periodo ?? '')}
            </th>
            <th scope="col" className="!text-right">
              Pronóstico
            </th>
            <th scope="col" className="!text-right">
              Cambio
            </th>
          </tr>
        </thead>
        <tbody>
          {extremos.map((p) => (
            <tr key={p.ubigeo}>
              <td>
                <Link
                  href={`/distritos?ubigeo=${p.ubigeo}`}
                  className="text-ink underline-offset-2 hover:underline"
                >
                  {nombrePropio(p.distrito)}
                </Link>
              </td>
              <td className="num text-right text-ink-muted">{formatNumero(p.ultimo_consumo, 1)}</td>
              <td className="num text-right text-ink">{formatNumero(p.consumo, 1)}</td>
              <td className="num text-right text-ink">
                <Cambio v={p.variacion} />
              </td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <p className="mt-2 flex items-center gap-1 text-sm text-ink-muted">
        kWh por hogar
        <Info etiqueta="Más información: alzas y bajas">
          kWh por suministro activo. Supone los días facturados y los suministros del último mes.
        </Info>
      </p>
    </Card>
  );
}

export function PanoramaView() {
  const resumen = useResumen();
  const regional = useRegional();
  const pronosticos = usePronosticos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Consumo eléctrico de los hogares de Piura y Tumbes">
        Pronóstico mensual por distrito con aprendizaje automático (ODS 7)
      </Encabezado>
      <div className="space-y-4">
        <Cargando consulta={resumen}>{(r) => <Indicadores r={r} />}</Cargando>
        <Cargando consulta={regional}>
          {(d) => <SerieRegional datos={d} modelo={resumen.data?.modelo_adoptado ?? 'Modelo'} />}
        </Cargando>
        <div className="grid gap-4 lg:grid-cols-2">
          <Recorrido />
          <Cargando consulta={pronosticos}>{(p) => <ProximoMes datos={p} />}</Cargando>
        </div>
      </div>
    </UnPanel>
  );
}
