'use client';

import { Cargando } from '@/components/Cargando';
import { UnPanel } from '@/components/layout/Paneles';
import { Card } from '@/components/ui/Card';
import { Chip, Dato, Encabezado, Tabla } from '@/components/ui/Dato';
import { Info } from '@/components/ui/Info';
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
          nota={`${formatPeriodo(primero)} a ${formatPeriodo(ultimo)}`}
          info={`${r.periodos.length} archivos mensuales, de ${formatPeriodo(primero, true)} a ${formatPeriodo(ultimo, true)}.`}
        />
        <Dato
          etiqueta="Recibos activos limpios"
          valor={formatEntero(r.recibos_activos_limpios)}
          destacado
          nota="Consumo mayor que 0"
          info="Hogares BT5B con consumo mayor que 0 y sin atípicos extremos.\"
        />
        <Dato
          etiqueta="Recibos en cero"
          valor={formatPct(r.proporcion_recibos_cero)}
          nota="de los recibos BT5B"
        />
        <Dato
          etiqueta="Distritos × meses"
          valor={`${r.distritos} × ${r.periodos.length}`}
          nota="Sin meses faltantes"
          info={`${formatEntero(r.celdas)} filas, una por distrito y mes.`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Card titulo="Fuente y privacidad" aparecer>
          <ul className="space-y-3 text-[15px] text-ink">
            <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium">ENOSA · datos abiertos · ODbL</span>
              <Info etiqueta="Más información: fuente">
                Conjunto de datos <i>{r.fuente.conjunto}</i>, publicado por la {r.fuente.publicador}{' '}
                en la Plataforma Nacional de Datos Abiertos, bajo la licencia {r.fuente.licencia}.
              </Info>
              <a
                href={r.fuente.url}
                target="_blank"
                rel="noreferrer"
                className="text-accent underline underline-offset-2"
              >
                Ver el conjunto de datos
              </a>
            </li>
            <li className="flex items-center gap-1">
              <span className="font-medium">Sin datos personales: solo cifras por distrito</span>
              <Info etiqueta="Más información: privacidad">
                <ul>
                  <li>
                    Seis meses se publicaron sin anonimizar. El número de servicio, el nombre, la
                    dirección y el documento se descartan al leer cada línea y nunca se guardan (Ley
                    N.° 29733).
                  </li>
                  <li>
                    Los nombres de los distritos llegan en mayúsculas y sin tildes; la aplicación
                    solo cambia la caja.
                  </li>
                </ul>
              </Info>
            </li>
          </ul>
        </Card>

        <Card titulo="Del recibo al panel" aparecer retraso={0.05}>
          <ul className="space-y-3">
            {r.filtrado.map((p, i) => (
              <li key={p.paso}>
                <div className="flex items-baseline justify-between gap-3 text-[15px]">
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
          <p className="mt-3 flex items-center gap-1 text-sm text-ink-muted">
            Atípicos: cercas de Tukey (3 RIC)
            <Info etiqueta="Más información: del recibo al panel">
              Sobre el logaritmo del consumo: fuera de{' '}
              {formatNumero(r.limites_tukey_kwh.inferior, 2)} a{' '}
              {formatEntero(r.limites_tukey_kwh.superior)} kWh. Los recibos en cero cuentan para la
              proporción de recibos en cero, no para el consumo medio. Después se agregan por
              distrito y mes: el consumo medio de los suministros activos es lo que se pronostica.
            </Info>
          </p>
        </Card>
      </div>

      <Card
        titulo="Variables del modelo (corrida 2)"
        aparecer
        retraso={0.1}
        acciones={
          <Info etiqueta="Más información: variables del modelo">
            yₜ es el consumo medio por suministro activo del distrito en el mes t. Las numéricas se
            estandarizan y las categóricas se codifican con One-Hot dentro del pipeline. La corrida
            1 pronostica en cambio el nivel del consumo, con sus rezagos de 1, 2 y 12 meses y los
            días facturados.
          </Info>
        }
      >
        <Tabla>
          <thead>
            <tr>
              <th scope="col">Variable</th>
              <th scope="col">Tipo</th>
            </tr>
          </thead>
          <tbody>
            {VARIABLES.map(([v, d, tipo]) => (
              <tr key={v}>
                <td className="text-ink">
                  <span className="inline-flex items-center gap-1 font-medium">
                    {v}
                    <Info etiqueta={`Definición: ${v}`} className="-my-1">
                      {d}
                    </Info>
                  </span>
                </td>
                <td>
                  <Chip>{tipo}</Chip>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </Card>
    </div>
  );
}

export function DatosView() {
  const resumen = useResumen();
  return (
    <UnPanel ancho="max-w-6xl">
      <Encabezado titulo="Datos y preprocesamiento">
        De los recibos de ENOSA al panel por distrito y mes
      </Encabezado>
      <Cargando consulta={resumen}>{(r) => <Contenido r={r} />}</Cargando>
    </UnPanel>
  );
}
