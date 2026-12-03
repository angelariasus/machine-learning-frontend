'use client';

import { useEffect, useRef } from 'react';
import { Cerrar } from '@/components/icons/glifos';
import { Info } from '@/components/ui/Info';
import { cn } from '@/lib/cn';
import { formatEntero, formatNumero, formatPeriodo, formatVariacion } from '@/lib/format';
import {
  IGV,
  LIMITE_FOSE_KWH,
  PLIEGO,
  TEXTO_TRAMO,
  calcularRecibo,
  formatSoles,
} from '@/lib/recibo';

export interface MesComparado {
  /** Texto corto, p. ej. «Mismo mes de 2025». */
  etiqueta: string;
  periodo: string;
  consumo: number;
}

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  distrito: string;
  /** «Piura, Piura». */
  ubicacion: string;
  /** Mes pronosticado («AAAAMM»). */
  periodo: string;
  /** Consumo pronosticado del hogar promedio, en kWh. */
  consumo: number;
  dias: number;
  /** Meses reales con los que se compara (con los mismos cargos). */
  comparados: MesComparado[];
}

/**
 * Recibo de electricidad simulado en una ventana modal (<dialog> nativo: atrapa el foco, se
 * cierra con Esc y devuelve el foco al botón que lo abrió). Sigue la estructura de un recibo
 * residencial BT5B, pero es referencial: sin marcas de la empresa y sin valor de comprobante.
 */
export function ReciboModal({
  abierto,
  onCerrar,
  distrito,
  ubicacion,
  periodo,
  consumo,
  dias,
  comparados,
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrarBoton = useRef<HTMLButtonElement>(null);
  const origen = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) {
      origen.current = document.activeElement as HTMLElement | null;
      d.showModal();
      cerrarBoton.current?.focus();
    } else if (!abierto && d.open) {
      d.close();
    }
  }, [abierto]);

  // Clic en el fondo oscuro (fuera de la hoja) cierra el recibo; Esc lo cierra de forma nativa.
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    const alClic = (ev: MouseEvent) => {
      if (ev.target === d) onCerrar();
    };
    d.addEventListener('click', alClic);
    return () => d.removeEventListener('click', alClic);
  }, [onCerrar]);

  const alCerrar = () => {
    onCerrar();
    origen.current?.focus();
  };

  const r = calcularRecibo(consumo);
  const filas = [
    ...comparados.map((c) => ({ ...c, recibo: calcularRecibo(c.consumo), pronostico: false })),
    { etiqueta: 'Pronóstico', periodo, consumo, recibo: r, pronostico: true },
  ];
  const mismoMes = comparados[0];
  const dif = mismoMes ? r.total - calcularRecibo(mismoMes.consumo).total : null;

  return (
    <dialog
      ref={dialogo}
      onClose={alCerrar}
      aria-labelledby="recibo-titulo"
      aria-describedby="recibo-aviso"
      className="!m-auto max-h-none w-[min(1120px,calc(100vw-2rem))] max-w-none overflow-visible rounded-[16px] bg-transparent p-0 backdrop:bg-black/55"
    >
      {/* El contenido solo existe con el recibo abierto: no duplica cifras en la página. */}
      {abierto ? (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-[16px] bg-surface-raised text-ink shadow-[0_24px_60px_rgb(0_0_0/0.35)]">
          <article className="num scroll-panel min-h-0 flex-1 overflow-y-auto px-7 pb-5 pt-5 text-base">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
                  Recibo de electricidad · simulación
                </p>
                <h2 id="recibo-titulo" className="mt-0.5 text-2xl font-semibold">
                  Hogar promedio de {distrito}
                </h2>
                <p className="text-ink-muted">
                  {formatPeriodo(periodo, true).replace(/^./, (c) => c.toUpperCase())} · pronóstico
                  del modelo
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-accent px-5 py-2 text-right text-accent-on">
                  <p className="text-sm font-semibold uppercase tracking-wide opacity-90">
                    Total estimado
                  </p>
                  <p className="text-cifra font-semibold">{formatSoles(r.total)}</p>
                </div>
                <button
                  ref={cerrarBoton}
                  type="button"
                  onClick={onCerrar}
                  aria-label="Cerrar recibo"
                  className="rounded-md p-2 text-ink-muted hover:bg-surface-sunken hover:text-ink"
                >
                  <Cerrar size={20} className="h-6 w-6" />
                </button>
              </div>
            </header>

            <div className="mt-4 grid gap-x-10 gap-y-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div className="space-y-5">
                <section aria-labelledby="recibo-suministro">
                  <h3 id="recibo-suministro" className={TITULO}>
                    Datos del suministro
                  </h3>
                  <dl className="space-y-1">
                    <Fila nombre="Distrito" valor={distrito} />
                    <Fila nombre="Ubicación" valor={ubicacion} />
                    <Fila nombre="Tarifa" valor="BT5B residencial" />
                    <Fila nombre="Mes" valor={formatPeriodo(periodo, true)} />
                    <Fila nombre="Días facturados" valor={`${formatNumero(dias, 1)} días`} />
                    <Fila
                      nombre="Consumo"
                      valor={`${formatEntero(r.kwh)} kWh (pronóstico ${formatNumero(consumo, 1)})`}
                    />
                  </dl>
                </section>

                <section aria-labelledby="recibo-fose">
                  <h3 id="recibo-fose" className={TITULO}>
                    FOSE
                  </h3>
                  <p
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-lg px-4 py-2.5',
                      r.fose > 0 ? 'bg-success/15' : 'bg-surface-sunken',
                    )}
                  >
                    <strong className="font-semibold">{TEXTO_TRAMO[r.tramo]}</strong>
                    <Info etiqueta="Más información: FOSE">
                      Solo reciben la reducción los hogares que consumen {LIMITE_FOSE_KWH} kWh o
                      menos al mes (Ley 31429).
                    </Info>
                  </p>
                </section>
              </div>

              <div className="space-y-5">
                <section aria-labelledby="recibo-importes">
                  <h3 id="recibo-importes" className={TITULO}>
                    Detalle de importes
                  </h3>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border text-left text-sm text-ink-muted">
                        <th scope="col" className="py-1 font-medium">
                          Concepto
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Cantidad
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Precio
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Importe
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-border">
                        <td className="py-1.5">Cargo fijo mensual</td>
                        <td className="py-1.5 text-right">1</td>
                        <td className="whitespace-nowrap py-1.5 text-right">
                          {formatSoles(r.cargoFijo)}
                        </td>
                        <td className="whitespace-nowrap py-1.5 text-right">
                          {formatSoles(r.cargoFijo)}
                        </td>
                      </tr>
                      <tr className="border-b border-border">
                        <td className="py-1.5">Energía activa</td>
                        <td className="whitespace-nowrap py-1.5 text-right">
                          {formatEntero(r.kwh)} kWh
                        </td>
                        <td className="whitespace-nowrap py-1.5 text-right">
                          S/ {formatNumero(r.precio, 4)}
                        </td>
                        <td className="whitespace-nowrap py-1.5 text-right">
                          {formatSoles(r.energia)}
                        </td>
                      </tr>
                      {r.fose > 0 ? (
                        <tr className="border-b border-border">
                          <td className="py-1.5">Reducción FOSE</td>
                          <td className="whitespace-nowrap py-1.5 text-right">
                            {r.tramo === '0-30' ? '30 %' : '9 kWh'}
                          </td>
                          <td className="whitespace-nowrap py-1.5 text-right">
                            {r.tramo === '0-30'
                              ? formatSoles(r.energia)
                              : `S/ ${formatNumero(r.precio, 4)}`}
                          </td>
                          <td className="whitespace-nowrap py-1.5 text-right">
                            −{formatSoles(r.fose)}
                          </td>
                        </tr>
                      ) : null}
                      <tr>
                        <td colSpan={3} className="pt-2 text-right text-ink-muted">
                          Subtotal
                        </td>
                        <td className="whitespace-nowrap pt-2 text-right">
                          {formatSoles(r.subtotal)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={3} className="py-0.5 text-right text-ink-muted">
                          IGV ({formatEntero(IGV * 100)} %)
                        </td>
                        <td className="whitespace-nowrap py-0.5 text-right">
                          {formatSoles(r.igv)}
                        </td>
                      </tr>
                      <tr className="border-t-2 border-ink text-xl font-semibold">
                        <td colSpan={3} className="pt-1.5 text-right">
                          Total estimado
                        </td>
                        <td className="whitespace-nowrap pt-1.5 text-right text-accent">
                          {formatSoles(r.total)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </section>

                <section aria-labelledby="recibo-comparacion">
                  <h3 id="recibo-comparacion" className={TITULO}>
                    Comparación con los mismos cargos
                  </h3>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border text-left text-sm text-ink-muted">
                        <th scope="col" className="py-1 font-medium">
                          Mes
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Consumo
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.map((f) => (
                        <tr
                          key={f.periodo}
                          className={cn('border-b border-border', f.pronostico && 'font-semibold')}
                        >
                          <td className="py-1.5">
                            {formatPeriodo(f.periodo, true)}{' '}
                            <span className="text-sm font-normal text-ink-muted">
                              ({f.etiqueta.toLowerCase()})
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-1.5 text-right">
                            {formatNumero(f.consumo, 1)} kWh
                          </td>
                          <td className="whitespace-nowrap py-1.5 text-right">
                            {formatSoles(f.recibo.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {mismoMes && dif !== null ? (
                    <p className="mt-2 text-ink-muted">
                      {Math.abs(dif) < 0.005 ? (
                        <strong className="font-semibold text-ink">Igual</strong>
                      ) : (
                        <strong className="font-semibold text-ink">
                          <span aria-hidden="true" className="text-[0.8em]">
                            {dif > 0 ? '▲' : '▼'}
                          </span>{' '}
                          {formatSoles(Math.abs(dif))}
                          <span className="sr-only">{dif > 0 ? ' más' : ' menos'}</span> (
                          {formatVariacion(dif / calcularRecibo(mismoMes.consumo).total)})
                        </strong>
                      )}{' '}
                      vs. {formatPeriodo(mismoMes.periodo, true)}
                    </p>
                  ) : null}
                </section>
              </div>
            </div>

            <footer className="mt-4 flex items-center gap-1 border-t border-border pt-2.5 text-sm leading-snug text-ink-muted">
              <span id="recibo-aviso">
                Recibo simulado; no es un comprobante de pago.
                <span className="sr-only">
                  {' '}
                  Usa los cargos sin IGV del pliego de Osinergmin para {PLIEGO.empresa}, sistema{' '}
                  {PLIEGO.sistema}, vigente desde el {PLIEGO.vigencia}, en todos los distritos; el
                  FOSE sigue la Ley 31429. No incluye alumbrado público, aportes de ley, intereses
                  ni redondeo, por eso un recibo real es algo mayor.
                </span>
              </span>
              <Info etiqueta="Más información: cómo se calcula el recibo">
                Cargos sin IGV del pliego de Osinergmin para {PLIEGO.empresa}, sistema{' '}
                {PLIEGO.sistema}, vigente desde el {PLIEGO.vigencia}, en todos los distritos; el
                FOSE sigue la Ley 31429. No incluye alumbrado público, aportes de ley, intereses ni
                redondeo, por eso un recibo real es algo mayor.
              </Info>
              <a
                href={PLIEGO.url}
                target="_blank"
                rel="noreferrer"
                className="ml-auto whitespace-nowrap underline"
              >
                Ver pliego
              </a>
            </footer>
          </article>
        </div>
      ) : null}
    </dialog>
  );
}

const TITULO = 'mb-1.5 text-sm font-semibold uppercase tracking-wide text-ink-muted';

function Fila({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-2">
      <dt className="text-ink-muted">{nombre}</dt>
      <dd className="font-medium">{valor}</dd>
    </div>
  );
}
