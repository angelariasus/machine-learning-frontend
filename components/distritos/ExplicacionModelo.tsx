import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Chip, Tabla } from '@/components/ui/Dato';
import { Detalle } from '@/components/ui/Detalle';
import { Info } from '@/components/ui/Info';
import { cn } from '@/lib/cn';
import {
  anchoImportancia,
  conSigno,
  filasEntradas,
  nombreMes,
  textoHiperparametros,
  textoModeloCorto,
} from '@/lib/explicacion';
import {
  formatConMenos,
  formatKwh,
  formatNumero,
  formatPeriodo,
  formatVariacion,
} from '@/lib/format';
import type { Pronostico } from '@/types/api';

const NOMBRE_MODELO: Record<string, string> = {
  SVR: 'máquina de vectores de soporte para regresión',
};

/**
 * «Cómo llegó el modelo a este número», legible en unos segundos: la cuenta en una línea
 * (último mes × factor = pronóstico), las entradas con su valor y su importancia, y el modelo en
 * tres datos. Las fórmulas y fuentes quedan en «Ver de dónde sale cada valor» y en los «ⓘ».
 */
export function ExplicacionModelo({
  p,
  base,
  distrito,
  recalculando,
}: {
  /** Pronóstico mostrado (con los días supuestos elegidos). */
  p: Pronostico;
  /** Pronóstico con los días del último mes, para comparar. */
  base: Pronostico;
  distrito: string;
  recalculando: boolean;
}) {
  const x = p.explicacion;
  if (!x) return null;
  const filas = filasEntradas(x);
  const maximo = Math.max(...filas.map((f) => f.importancia ?? 0));
  const cambiado = Math.abs(p.dias_supuestos - base.dias_supuestos) > 1e-9;
  const pr = x.prueba;
  const mes = formatPeriodo(p.periodo);
  const ultimo = formatPeriodo(p.ultimo_periodo);
  const delDistrito = pr.mae_distrito !== null && pr.mae_ingenuo_distrito !== null;
  return (
    <Card
      titulo="Cómo llegó el modelo a este número"
      acciones={
        <Badge tono="acento" grande>
          {recalculando ? 'Recalculando…' : `${x.modelo} ejecutado en vivo`}
        </Badge>
      }
      aria-busy={recalculando || undefined}
    >
      <p className="-mt-1 flex items-center gap-1 text-base text-ink-muted">
        El {x.modelo} calcula el cambio frente a {nombreMes(p.ultimo_periodo)} y lo pasa a kWh
        <Info etiqueta="Más información: qué predice el modelo">
          Predice Δ = ln({mes} ÷ {ultimo}), el cambio en escala logarítmica. Al mover los días
          facturados, el backend vuelve a ejecutar el modelo.
        </Info>
      </p>

      {/* La cuenta, de un vistazo. */}
      <div
        className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-border bg-surface-sunken/60 px-4 py-3"
        aria-live="polite"
      >
        <p className="num flex flex-wrap items-start gap-x-4 gap-y-1 text-ink">
          <Termino valor={formatKwh(p.ultimo_consumo)} pie={nombreMes(p.ultimo_periodo)} />
          <Operador>×</Operador>
          <Termino valor={formatNumero(x.factor, 3)} pie={formatVariacion(x.factor - 1)} />
          <Operador>=</Operador>
          <Termino valor={formatKwh(p.consumo)} pie={nombreMes(p.periodo)} destacado />
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Chip>Δ = {conSigno(x.salida, 3)}</Chip>
          {cambiado && base.explicacion ? (
            <Chip>
              Con {formatNumero(base.dias_supuestos, 1)} días: {formatKwh(base.consumo)}
            </Chip>
          ) : null}
          <Info etiqueta="Más información: la cuenta">
            <ol className="num list-decimal pl-4">
              <li>
                El {x.modelo} predice Δ = {conSigno(x.salida, 4)}.
              </li>
              <li>
                e<sup>Δ</sup> = {formatNumero(x.factor, 4)} ({formatVariacion(x.factor - 1)}).
              </li>
              <li>
                {formatKwh(p.ultimo_consumo)} × {formatNumero(x.factor, 4)} = {formatKwh(p.consumo)}
                .
              </li>
            </ol>
            {cambiado && base.explicacion ? (
              <p className="num mt-1.5">
                Con {formatNumero(base.dias_supuestos, 1)} días ({ultimo}) daba Δ ={' '}
                {conSigno(base.explicacion.salida, 4)}.
              </p>
            ) : null}
          </Info>
        </div>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-label={`Entradas del modelo para ${distrito}`}>
          <Tabla>
            <caption className="sr-only">
              Entradas del modelo para {distrito}, de la más a la menos influyente
            </caption>
            <thead>
              <tr>
                <th scope="col">Entrada</th>
                <th scope="col" className="!text-right">
                  Valor
                </th>
                <th scope="col">
                  <span className="inline-flex items-center gap-0.5">
                    Importancia
                    <Info etiqueta="Más información: importancia" className="-my-1">
                      Cuánto sube el error medio (MAE, kWh) en la prueba 2026 si se desordena esa
                      entrada. Es la misma para todos los distritos.
                    </Info>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr
                  key={f.variable}
                  className={cn(f.cambiaConDias && cambiado && 'bg-accent-tint/40')}
                >
                  <td className="font-medium text-ink">{f.corto}</td>
                  <td className="num whitespace-nowrap text-right font-semibold text-ink">
                    {f.legible}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div
                        aria-hidden="true"
                        className="h-2.5 w-24 shrink-0 overflow-hidden rounded-full border border-border bg-surface-sunken"
                      >
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${anchoImportancia(f.importancia, maximo)}%` }}
                        />
                      </div>
                      <span className="num text-sm text-ink-muted">
                        {f.importancia === null ? '-' : formatConMenos(f.importancia, 2)}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <Detalle etiqueta="Ver de dónde sale cada valor" className="mt-1">
            <ul className="num space-y-1.5 text-[15px] text-ink-muted">
              {filas.map((f) => (
                <li key={f.variable}>
                  <span className="font-medium text-ink">{f.nombre}</span>: {f.dato}
                  {f.detalle ? ` · ${f.detalle}` : ''} · en el modelo {f.valor}
                  {/[÷(]/.test(f.calculo) ? ` = ${f.calculo}` : f.calculo ? ` (${f.calculo})` : ''}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-ink-muted">
              Antes de entrar al {x.modelo}, las entradas numéricas se estandarizan y las
              categóricas se codifican one-hot.
            </p>
          </Detalle>
        </section>

        <section aria-labelledby="explicacion-modelo">
          <h3
            id="explicacion-modelo"
            className="flex items-center gap-1 text-base font-semibold text-ink"
          >
            El modelo
            <Info etiqueta="Más información: el modelo">
              <ul>
                <li>
                  {x.modelo}
                  {NOMBRE_MODELO[x.modelo] ? `: ${NOMBRE_MODELO[x.modelo]}` : ''}.{' '}
                  {textoHiperparametros(x.hiperparametros)}, elegidos con validación cruzada de 5
                  pliegues.
                </li>
                <li>
                  {x.entrenamiento.distritos} distritos, {formatPeriodo(x.entrenamiento.desde)} a{' '}
                  {formatPeriodo(x.entrenamiento.hasta)}. Se reentrena con todos los meses para
                  pronosticar el siguiente.
                </li>
                <li>
                  Error medio (MAE) de la prueba: entrenado con {pr.entrenamiento_filas}{' '}
                  distrito-meses ({formatPeriodo(pr.entrenamiento_desde)} a{' '}
                  {formatPeriodo(pr.entrenamiento_hasta)}), evaluado en {pr.filas} (
                  {formatPeriodo(pr.desde)} a {formatPeriodo(pr.hasta)}). Todos los distritos:{' '}
                  {formatKwh(pr.mae_modelo, 2)} (ingenuo {formatKwh(pr.mae_ingenuo, 2)}).
                </li>
                <li>Ingenuo: repetir el consumo del mes anterior.</li>
              </ul>
            </Info>
          </h3>
          <ul className="mt-2 space-y-2">
            <ChipModelo>{textoModeloCorto(x.modelo, x.hiperparametros)}</ChipModelo>
            <ChipModelo>
              Entrenado con {formatNumero(x.entrenamiento.filas, 0)} distrito-meses
            </ChipModelo>
            <ChipModelo>
              Error 2026:{' '}
              <strong className="font-semibold text-ink">
                {formatKwh(delDistrito ? pr.mae_distrito! : pr.mae_modelo, 2)}
              </strong>{' '}
              (ingenuo {formatNumero(delDistrito ? pr.mae_ingenuo_distrito! : pr.mae_ingenuo, 2)})
            </ChipModelo>
          </ul>
        </section>
      </div>
    </Card>
  );
}

function Termino({
  valor,
  pie,
  destacado = false,
}: {
  valor: string;
  pie: string;
  destacado?: boolean;
}) {
  return (
    <span className="flex flex-col items-center">
      <span
        className={cn(
          'text-2xl font-semibold leading-tight',
          destacado ? 'text-accent' : 'text-ink',
        )}
      >
        {valor}
      </span>
      <span className="text-sm text-ink-muted">{pie}</span>
    </span>
  );
}

function Operador({ children }: { children: ReactNode }) {
  return <span className="pt-0.5 text-2xl leading-tight text-ink-muted">{children}</span>;
}

function ChipModelo({ children }: { children: ReactNode }) {
  return (
    <li className="num rounded-md border border-border bg-surface-sunken/60 px-3 py-2 text-[15px] text-ink">
      {children}
    </li>
  );
}
