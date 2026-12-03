import { MESES_LARGOS, NOMBRE_GRUPO, NOMBRE_VARIABLE } from '@/lib/constants';
import {
  formatConMenos,
  formatEntero,
  formatNumero,
  formatPct,
  formatPeriodo,
  formatVariacion,
  nombrePropio,
} from '@/lib/format';
import type { EntradaModelo, Explicacion } from '@/types/api';

/**
 * Textos del panel «Cómo llegó el modelo a este número»: cada entrada del modelo con el dato del
 * distrito del que sale (en kWh, días, suministros o %) y el valor exacto que recibe el SVR.
 */
export interface FilaEntrada {
  variable: string;
  nombre: string;
  /** Nombre corto para la tabla («Días facturados»). */
  corto: string;
  /** Valor legible de un vistazo («31,0 días», «−0,2 %», «Grupo 2»). */
  legible: string;
  /** Dato del distrito, como lo leería una persona («174,0 → 189,3 kWh»). */
  dato: string;
  /** Periodos y cambio («Sep 2026 → Oct 2026 · +8,8 %»). */
  detalle: string;
  /** Valor que recibe el modelo («+0,084»). */
  valor: string;
  /** Cómo se calcula ese valor a partir del dato («ln(189,3 ÷ 174,0)»). */
  calculo: string;
  importancia: number | null;
  /** La razón de días cambia con el control de días facturados. */
  cambiaConDias: boolean;
}

const dec = (v: number) => formatNumero(v, 1);
/** Valor con signo explícito («+0,084», «−0,013»). */
export const conSigno = (v: number, decimales: number) =>
  `${v > 0 ? '+' : ''}${formatConMenos(v, decimales)}`;
const tramo = (a: string, b: string) => `${formatPeriodo(a)} → ${formatPeriodo(b)}`;

/** Nombres cortos de las entradas para la tabla del panel. */
const NOMBRE_CORTO: Record<string, string> = {
  dias_ratio: 'Días facturados',
  dl_seas: 'Cambio hace un año',
  dl_prev: 'Cambio del último mes',
  mes: 'Mes',
  p_cero_lag1: 'Recibos en cero',
  grupo: 'Grupo k-means',
  log_n: 'Hogares',
  PROV_N: 'Provincia',
};

export function filaEntrada(e: EntradaModelo): FilaEntrada {
  const base = {
    variable: e.variable,
    nombre: NOMBRE_VARIABLE[e.variable] ?? e.variable,
    corto: NOMBRE_CORTO[e.variable] ?? NOMBRE_VARIABLE[e.variable] ?? e.variable,
    importancia: e.importancia,
    cambiaConDias: e.variable === 'dias_ratio',
  };
  const v = typeof e.valor === 'number' ? e.valor : NaN;
  const [o1, o2] = e.origen;
  switch (e.variable) {
    case 'dl_prev':
    case 'dl_seas':
      if (!o1 || !o2) break;
      return {
        ...base,
        dato: `${dec(o1.valor)} → ${dec(o2.valor)} kWh`,
        legible: formatVariacion(o2.valor / o1.valor - 1),
        detalle: `${tramo(o1.periodo, o2.periodo)} · ${formatVariacion(o2.valor / o1.valor - 1)}`,
        valor: conSigno(v, 3),
        calculo: `ln(${dec(o2.valor)} ÷ ${dec(o1.valor)})`,
      };
    case 'dias_ratio':
      if (!o1 || !o2) break;
      return {
        ...base,
        dato: `${dec(o1.valor)} → ${dec(o2.valor)} días`,
        legible: `${dec(o2.valor)} días`,
        detalle: `${tramo(o1.periodo, o2.periodo)} (supuesto)`,
        valor: formatNumero(v, 3),
        calculo: `${dec(o2.valor)} ÷ ${dec(o1.valor)}`,
      };
    case 'log_n':
      if (!o1) break;
      return {
        ...base,
        nombre: 'Número de suministros',
        dato: `${formatEntero(o1.valor)} suministros`,
        legible: formatEntero(o1.valor),
        detalle: formatPeriodo(o1.periodo),
        valor: formatNumero(v, 2),
        calculo: `ln(${formatEntero(o1.valor)})`,
      };
    case 'p_cero_lag1':
      if (!o1) break;
      return {
        ...base,
        dato: `${formatPct(o1.valor)} de los recibos`,
        legible: formatPct(o1.valor),
        detalle: formatPeriodo(o1.periodo),
        valor: formatNumero(v, 3),
        calculo: 'proporción',
      };
    case 'mes': {
      const m = MESES_LARGOS[Number(e.valor) - 1];
      const dato = m ? m[0].toUpperCase() + m.slice(1) : String(e.valor);
      return {
        ...base,
        dato,
        legible: dato,
        detalle: '',
        valor: String(e.valor),
        calculo: 'categoría',
      };
    }
    case 'PROV_N':
      return {
        ...base,
        dato: nombrePropio(String(e.valor)),
        legible: nombrePropio(String(e.valor)),
        detalle: '',
        valor: String(e.valor),
        calculo: 'categoría',
      };
    case 'grupo':
      return {
        ...base,
        dato: NOMBRE_GRUPO[Number(e.valor)] ?? `Grupo ${e.valor}`,
        legible: `Grupo ${e.valor}`,
        detalle: 'Asignado por k-means',
        valor: String(e.valor),
        calculo: 'categoría',
      };
  }
  // Variable sin texto propio: se muestra tal cual la entrega el backend.
  const tal = typeof e.valor === 'number' ? formatNumero(e.valor, 3) : e.valor;
  return {
    ...base,
    dato: tal,
    legible: tal,
    detalle: '',
    valor: typeof e.valor === 'number' ? formatNumero(e.valor, 3) : e.valor,
    calculo: e.categorica ? 'categoría' : '',
  };
}

/** Entradas ordenadas de la más a la menos influyente (importancia por permutación). */
export function filasEntradas(x: Explicacion): FilaEntrada[] {
  return x.entradas
    .map(filaEntrada)
    .sort((a, b) => (b.importancia ?? -Infinity) - (a.importancia ?? -Infinity));
}

/** Ancho de la barra de importancia (0 a 100 %); las importancias negativas no tienen barra. */
export function anchoImportancia(v: number | null, maximo: number): number {
  if (v === null || !(maximo > 0)) return 0;
  return Math.max(0, Math.min(100, (v / maximo) * 100));
}

/** «SVR · RBF · C=1 · ε=0,1»: el modelo y sus hiperparámetros en una línea. */
export function textoModeloCorto(modelo: string, h: Record<string, number | string>): string {
  const partes = Object.entries(h).map(([k, v]) => {
    if (k === 'kernel') return String(v).toUpperCase();
    return `${k === 'epsilon' ? 'ε' : k}=${String(v).replace('.', ',')}`;
  });
  return [modelo, ...partes].join(' · ');
}

/** Nombre del mes de un periodo («202610» → «octubre»). */
export function nombreMes(periodo: string): string {
  return MESES_LARGOS[Number(periodo.slice(4, 6)) - 1] ?? formatPeriodo(periodo);
}

/** «kernel rbf, C = 1, ε = 0,1». */
export function textoHiperparametros(h: Record<string, number | string>): string {
  return Object.entries(h)
    .map(([k, v]) => {
      if (k === 'kernel') return `kernel ${String(v).toUpperCase()}`;
      const nombre = k === 'epsilon' ? 'ε' : k;
      return `${nombre} = ${String(v).replace('.', ',')}`;
    })
    .join(', ');
}
