'use client';

import Link from 'next/link';
import { Cargando } from '@/components/Cargando';
import { UnPanel } from '@/components/layout/Paneles';
import { SerieMensual } from '@/components/graficos/SerieMensual';
import { Card } from '@/components/ui/Card';
import { Dato, Encabezado, Tabla } from '@/components/ui/Dato';
import { usePronosticos, useRegional, useResumen } from '@/hooks/useDatos';
import {
  formatEntero,
  formatKwh,
  formatNumero,
  formatPct,
  formatPeriodo,
  formatVariacion,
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
        nota={`${r.periodos.length} meses, de ${formatPeriodo(primero, true)} a ${formatPeriodo(ultimo, true)}`}
      />
      <Dato
        etiqueta="Panel distrito-mes"
        valor={`${r.distritos} × ${r.periodos.length}`}
        nota={`${formatEntero(r.celdas)} distrito-meses de Piura y Tumbes (BT5B residencial)`}
      />
      <Dato
        etiqueta={`Error del ${r.modelo_adoptado} (prueba 2026)`}
        valor={`MAE ${formatKwh(r.mae_modelo, 2)}`}
        nota={`Ingenuo (mes anterior): ${formatKwh(r.mae_ingenuo, 2)}`}
      />
      <Dato
        etiqueta="Mejora frente al ingenuo"
        valor={formatPct(r.mejora_frente_ingenuo)}
        nota="Menos error absoluto medio en enero-octubre de 2026"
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
    <Card titulo="Consumo medio regional por suministro activo" aparecer retraso={0.05}>
      <SerieMensual datos={filas} nombreModelo={modelo} nombreReal="Real (media regional)" />
      <p className="mt-2 text-xs text-ink-faint">
        En 2026, el pronóstico regional es el promedio de los pronósticos de cada distrito ponderado
        por sus suministros activos. Fuente: elaboración propia con datos de ENOSA.
      </p>
    </Card>
  );
}

const RECORRIDO = [
  {
    href: '/datos',
    titulo: 'Datos',
    texto: 'De 19,7 millones de recibos al panel de consumo medio por distrito y mes.',
  },
  {
    href: '/no-supervisado/grupos',
    titulo: 'No supervisado',
    texto: 'Grupos de distritos (k-means, jerárquico y PCA) y meses atípicos (DBSCAN).',
  },
  {
    href: '/supervisado/comparacion',
    titulo: 'Supervisado',
    texto: 'Once modelos de regresión frente al pronóstico ingenuo y el modelo adoptado.',
  },
  {
    href: '/distritos',
    titulo: 'Pronóstico',
    texto: 'El pronóstico del mes siguiente de cada distrito, con días facturados ajustables.',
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
              <span className="num flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-accent-tint/60 text-xs font-semibold text-ink">
                {i + 1}
              </span>
              <span>
                <span className="block text-sm font-medium text-ink group-hover:underline">
                  {r.titulo}
                </span>
                <span className="block text-xs text-ink-muted">{r.texto}</span>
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
      titulo={`Pronóstico de ${formatPeriodo(periodo, true)}: mayores alzas y bajas`}
      aparecer
      retraso={0.15}
      acciones={
        <Link href="/distritos" className="text-sm font-medium text-accent hover:underline">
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
              Variación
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
              <td className="num text-right text-ink">{formatVariacion(p.variacion)}</td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <p className="mt-2 text-xs text-ink-faint">
        kWh por suministro activo. Supone los días facturados y los suministros del último mes.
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
        Pronóstico del consumo medio mensual de los hogares (tarifa BT5B) de cada distrito, con los
        datos abiertos de ENOSA y aprendizaje automático supervisado y no supervisado (ODS 7).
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
