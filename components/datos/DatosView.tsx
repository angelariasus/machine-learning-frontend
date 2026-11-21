'use client';

import { Cargando } from '@/components/Cargando';
import { UnPanel } from '@/components/layout/Paneles';
import { Card } from '@/components/ui/Card';
import { Dato, Encabezado, Tabla } from '@/components/ui/Dato';
import { Meter } from '@/components/ui/Meter';
import { useResumen } from '@/hooks/useDatos';
import { formatEntero, formatNumero, formatPct, formatPeriodo } from '@/lib/format';
import type { Resumen } from '@/types/api';

/** Variables del panel distrito-mes en la corrida 2 (la del modelo adoptado). */
const VARIABLES: [string, string, string][] = [
  [
    'Variación del consumo (objetivo)',
    'ln(yₜ / yₜ₋₁): cambio logarítmico del consumo medio respecto del mes anterior; el pronóstico en kWh es yₜ₋₁ · exp(predicción)',
    'Objetivo',
  ],
  ['Razón de días facturados', 'Días facturados del mes / días del mes anterior', 'Numérica'],
  ['Variación del mes anterior', 'ln(yₜ₋₁ / yₜ₋₂)', 'Numérica'],
  ['Variación del mismo mes, año anterior', 'ln(yₜ₋₁₂ / yₜ₋₁₃)', 'Numérica'],
  [
    'Número de suministros (log)',
    'Logaritmo de los suministros residenciales del distrito',
    'Numérica',
  ],
  [
    'Recibos en cero (mes anterior)',
    'Proporción de recibos con 0 kWh en el mes anterior',
    'Numérica',
  ],
  ['Mes del año', 'De enero a diciembre', 'Categórica'],
  ['Provincia', 'Provincia del distrito', 'Categórica'],
  ['Grupo k-means', 'Grupo del distrito según su perfil de consumo', 'Categórica'],
];

function Contenido({ r }: { r: Resumen }) {
  const total = r.registros_descargados;
  const primero = r.periodos[0];
  const ultimo = r.periodos[r.periodos.length - 1];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Dato
          etiqueta="Recibos descargados"
          valor={formatEntero(total)}
          nota={`${r.periodos.length} archivos mensuales, ${formatPeriodo(primero, true)} a ${formatPeriodo(ultimo, true)}`}
        />
        <Dato
          etiqueta="Recibos activos limpios"
          valor={formatEntero(r.recibos_activos_limpios)}
          nota="Hogares BT5B con consumo mayor que 0, sin atípicos extremos"
        />
        <Dato
          etiqueta="Recibos en cero"
          valor={formatPct(r.proporcion_recibos_cero)}
          nota="De los recibos residenciales BT5B"
        />
        <Dato
          etiqueta="Panel distrito-mes"
          valor={`${r.distritos} × ${r.periodos.length}`}
          nota={`${formatEntero(r.celdas)} filas, sin meses faltantes`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card titulo="Fuente y privacidad" aparecer>
          <div className="space-y-2 text-sm text-ink-muted">
            <p>
              Conjunto de datos <i>{r.fuente.conjunto}</i>, publicado por la {r.fuente.publicador}{' '}
              en la Plataforma Nacional de Datos Abiertos, bajo la licencia {r.fuente.licencia}.{' '}
              <a
                href={r.fuente.url}
                target="_blank"
                rel="noreferrer"
                className="text-accent underline-offset-2 hover:underline"
              >
                Ver el conjunto de datos
              </a>
              .
            </p>
            <p>
              Seis meses se publicaron sin anonimizar. El proyecto usa solo las columnas no
              personales: el número de servicio, el nombre, la dirección y el documento de identidad
              se descartan al leer cada línea y nunca se guardan, en línea con la Ley N.° 29733 de
              Protección de Datos Personales. Esta aplicación solo recibe cifras agregadas por
              distrito.
            </p>
            <p>
              Los nombres de los distritos llegan normalizados en mayúsculas y sin tildes; la
              aplicación solo cambia la caja.
            </p>
          </div>
        </Card>

        <Card titulo="Del recibo al panel" aparecer retraso={0.05}>
          <ul className="space-y-3">
            {r.filtrado.map((p, i) => (
              <li key={p.paso}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-ink-muted">{p.paso}</span>
                  <span className="num font-medium text-ink">{formatEntero(p.registros)}</span>
                </div>
                <Meter
                  valor={p.registros}
                  max={total}
                  retraso={i * 0.03}
                  etiqueta={p.paso}
                  className="mt-1"
                />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-faint">
            Los atípicos se detectan con las cercas de Tukey (3 RIC) sobre el logaritmo del consumo:
            fuera de {formatNumero(r.limites_tukey_kwh.inferior, 2)} a{' '}
            {formatEntero(r.limites_tukey_kwh.superior)} kWh. Los recibos en cero cuentan para la
            proporción de recibos en cero, no para el consumo medio. Después, los recibos se agregan
            por distrito y mes: el consumo medio de los suministros activos es la variable que se
            pronostica.
          </p>
        </Card>
      </div>

      <Card titulo="Variables del modelo (corrida 2)" aparecer retraso={0.1}>
        <Tabla>
          <thead>
            <tr>
              <th scope="col">Variable</th>
              <th scope="col">Definición</th>
              <th scope="col">Tipo</th>
            </tr>
          </thead>
          <tbody>
            {VARIABLES.map(([v, d, tipo]) => (
              <tr key={v}>
                <td className="font-medium text-ink">{v}</td>
                <td className="text-ink-muted">{d}</td>
                <td className="text-ink-muted">{tipo}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <p className="mt-2 text-xs text-ink-faint">
          yₜ es el consumo medio por suministro activo del distrito en el mes t. Las numéricas se
          estandarizan y las categóricas se codifican con One-Hot dentro del pipeline. La corrida 1
          pronostica en cambio el nivel del consumo, con sus rezagos de 1, 2 y 12 meses y los días
          facturados.
        </p>
      </Card>
    </div>
  );
}

export function DatosView() {
  const resumen = useResumen();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Datos y preprocesamiento">
        De los recibos mensuales que ENOSA publica como datos abiertos al panel de consumo medio por
        distrito y mes con el que se entrenan los modelos.
      </Encabezado>
      <Cargando consulta={resumen}>{(r) => <Contenido r={r} />}</Cargando>
    </UnPanel>
  );
}
