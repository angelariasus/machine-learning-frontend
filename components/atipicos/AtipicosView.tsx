'use client';

import Link from 'next/link';
import { Cargando } from '@/components/Cargando';
import { BarrasAgrupadas } from '@/components/graficos/Barras';
import { UnPanel } from '@/components/layout/Paneles';
import { Card } from '@/components/ui/Card';
import { Dato, Encabezado, Tabla } from '@/components/ui/Dato';
import { useAtipicos } from '@/hooks/useDatos';
import { COLOR_GRUPO, MESES_CORTOS } from '@/lib/constants';
import {
  formatEntero,
  formatNumero,
  formatPct,
  formatPeriodo,
  formatVariacion,
  nombrePropio,
} from '@/lib/format';
import type { Atipicos } from '@/types/api';

/** Todos los meses evaluados (enero de 2025 a octubre de 2026), con 0 donde no hubo ruido. */
export function conteoMensual(a: Atipicos, desde = '202501', hasta = '202610') {
  const filas: { etiqueta: string; periodo: string; atipicos: number }[] = [];
  let anio = Number(desde.slice(0, 4));
  let mes = Number(desde.slice(4));
  for (;;) {
    const periodo = `${anio}${String(mes).padStart(2, '0')}`;
    if (periodo > hasta) break;
    filas.push({
      etiqueta: `${MESES_CORTOS[mes - 1]} ${String(anio).slice(2)}`,
      periodo,
      atipicos: a.por_periodo[periodo] ?? 0,
    });
    mes += 1;
    if (mes > 12) {
      mes = 1;
      anio += 1;
    }
  }
  return filas;
}

function Contenido({ a }: { a: Atipicos }) {
  const ruido = a.atipicos.length;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Dato
          etiqueta="Distrito-meses evaluados"
          valor={formatEntero(a.evaluados)}
          nota="Con rezago de 1 y de 12 meses (ene. 2025 a oct. 2026)"
        />
        <Dato
          etiqueta="Atípicos (ruido)"
          valor={String(ruido)}
          nota={`${formatPct(ruido / a.evaluados)} de los evaluados; ${a.clusters} grupo denso`}
        />
        <Dato
          etiqueta="Radio ε"
          valor={formatNumero(a.eps, 3)}
          nota="Rodilla de la curva de distancias al vecino k-ésimo"
        />
        <Dato
          etiqueta="min_samples"
          valor={String(a.min_samples)}
          nota="Dos veces el número de variables (3)"
        />
      </div>

      <Card titulo="Atípicos por mes" aparecer>
        <BarrasAgrupadas
          datos={conteoMensual(a)}
          series={[
            { clave: 'atipicos', nombre: 'Distrito-meses atípicos', color: 'rgb(var(--danger))' },
          ]}
          unidad=""
          decimales={0}
          alto={220}
        />
      </Card>

      <Card titulo="Distrito-meses marcados como ruido" aparecer retraso={0.05}>
        <Tabla>
          <thead>
            <tr>
              <th scope="col">Distrito</th>
              <th scope="col">Mes</th>
              <th scope="col" className="!text-right">
                Consumo
              </th>
              <th scope="col" className="!text-right">
                Mes anterior
              </th>
              <th scope="col" className="!text-right">
                Variación mensual
              </th>
              <th scope="col" className="!text-right">
                Variación interanual
              </th>
              <th scope="col" className="!text-right">
                Suministros activos
              </th>
            </tr>
          </thead>
          <tbody>
            {a.atipicos.map((x) => (
              <tr key={`${x.ubigeo}-${x.periodo}`}>
                <td>
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 flex-shrink-0 rounded-full"
                      style={{ background: COLOR_GRUPO[x.grupo] }}
                    />
                    <Link
                      href={`/distritos?ubigeo=${x.ubigeo}`}
                      className="text-ink underline-offset-2 hover:underline"
                    >
                      {nombrePropio(x.distrito)}
                    </Link>
                    <span className="text-xs text-ink-faint">{nombrePropio(x.provincia)}</span>
                  </span>
                </td>
                <td>{formatPeriodo(x.periodo)}</td>
                <td className="num text-right text-ink">{formatNumero(x.y, 1)}</td>
                <td className="num text-right text-ink-muted">{formatNumero(x.lag1, 1)}</td>
                <td className="num text-right text-ink">{formatVariacion(x.var_mes)}</td>
                <td className="num text-right text-ink">{formatVariacion(x.var_anio)}</td>
                <td className="num text-right text-ink-muted">{formatEntero(x.n_act)}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <p className="mt-2 text-xs text-ink-faint">
          kWh por suministro activo, ordenados por la magnitud de la variación mensual. El punto
          indica el grupo k-means del distrito. Los atípicos se conservan en el panel: DBSCAN sirve
          para explicar dónde se equivoca más el modelo, no para borrar datos.
        </p>
      </Card>
    </div>
  );
}

export function AtipicosView() {
  const atipicos = useAtipicos();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Meses atípicos con DBSCAN">
        Cada distrito-mes se describe con el logaritmo de su consumo medio y sus variaciones frente
        al mes anterior y al mismo mes del año anterior, estandarizados. DBSCAN marca como ruido los
        puntos que quedan en zonas de baja densidad.
      </Encabezado>
      <Cargando consulta={atipicos}>{(a) => <Contenido a={a} />}</Cargando>
    </UnPanel>
  );
}
