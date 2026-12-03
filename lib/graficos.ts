/** Colores y cálculos puros de los gráficos (recharts lee las variables CSS del tema activo). */
import { MESES_CORTOS } from '@/lib/constants';
import { formatNumero } from '@/lib/format';

/** Colores de las series: real (tinta), modelo (azul), ingenuo (rojo) y atípicos (rojo). */
export const COLOR = {
  real: 'rgb(var(--ink))',
  modelo: 'rgb(var(--curva-1))',
  ingenuo: 'rgb(var(--danger))',
  atipico: 'rgb(var(--danger))',
  neutro: 'rgb(var(--curva-5))',
  /** Pronóstico del mes siguiente: morado, distinto del azul del modelo en la prueba. */
  siguiente: 'rgb(var(--curva-4))',
} as const;

/** Dominio y marcas redondas (múltiplos de `paso`) que cubren todos los valores. */
export function escalaRedonda(valores: number[], paso: number) {
  const lo = Math.floor(Math.min(...valores) / paso) * paso;
  const hi = Math.ceil(Math.max(...valores) / paso) * paso;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + paso / 2; v += paso) ticks.push(Number(v.toFixed(6)));
  return { dominio: [lo, hi] as [number, number], ticks };
}

/**
 * Eje con marcas redondas (paso 1, 2, 2,5 o 5 por una potencia de 10) que cubren
 * [mínimo, máximo] con unas `divisiones` divisiones. Devuelve también los decimales que
 * necesitan las marcas para leerse sin ceros de más.
 */
export function ejeLegible(
  minimo: number,
  maximo: number,
  divisiones = 4,
): { ticks: number[]; decimales: number } {
  const crudo = Math.max(maximo - minimo, 1e-9) / divisiones;
  const magnitud = 10 ** Math.floor(Math.log10(crudo));
  const multiplo = [1, 2, 2.5, 5, 10].find((m) => m * magnitud >= crudo * (1 - 1e-9)) ?? 10;
  const paso = multiplo * magnitud;
  const decimales = Math.max(0, -Math.floor(Math.log10(paso) + 1e-9) + (multiplo === 2.5 ? 1 : 0));
  const redondear = (v: number) => Number(v.toFixed(decimales + 2));
  const inicio = Math.floor(minimo / paso + 1e-9);
  const ticks = [redondear(inicio * paso)];
  while (ticks[ticks.length - 1] < maximo - paso * 1e-9) {
    ticks.push(redondear((inicio + ticks.length) * paso));
  }
  return { ticks, decimales };
}

/** Eje legible de unos valores con un margen del 5 % (o desde 0 si `desdeCero`). */
export function ejeDeValores(
  valores: number[],
  { desdeCero = false, divisiones = 4 }: { desdeCero?: boolean; divisiones?: number } = {},
) {
  const finitos = valores.filter((v) => Number.isFinite(v));
  if (finitos.length === 0) return { ticks: [0, 1], decimales: 0 };
  let lo = Math.min(...finitos);
  let hi = Math.max(...finitos);
  const margen = (hi - lo) * 0.05 || Math.abs(hi) * 0.05 || 1;
  // El margen no lleva el eje a negativos si ningún valor lo es (p. ej. la SSE del codo).
  lo = desdeCero ? Math.min(0, lo) : lo >= 0 ? Math.max(0, lo - margen) : lo - margen;
  hi = hi + margen;
  if (desdeCero && lo === 0 && hi > 0) return ejeLegible(0, hi, divisiones);
  return ejeLegible(lo, hi, divisiones);
}

/** Marcas de un eje logarítmico: 1, 2 y 5 por década entre `min` y `max` (incluidos). */
export function marcasLog125(min: number, max: number): number[] {
  const marcas: number[] = [];
  for (let e = Math.floor(Math.log10(min)) - 1; e <= Math.ceil(Math.log10(max)); e++) {
    for (const m of [1, 2, 5]) {
      const v = Number((m * 10 ** e).toPrecision(6));
      if (v >= min * (1 - 1e-9) && v <= max * (1 + 1e-9)) marcas.push(v);
    }
  }
  return marcas;
}

/**
 * Marcas de un eje de meses («202401», «202402»…): una cada `cada` meses, alineadas con enero
 * para que cada año empiece en una marca. También devuelve los eneros (límite entre años).
 */
export function marcasMeses(periodos: string[], cada = 3): { marcas: string[]; eneros: string[] } {
  const marcas = periodos.filter((p) => (Number(p.slice(4, 6)) - 1) % cada === 0);
  const eneros = periodos.filter((p, i) => i > 0 && p.slice(4, 6) === '01');
  return { marcas, eneros };
}

/** «202501» → «Ene 2025» en enero (o en la primera marca), y solo «Abr» en los demás meses. */
export function etiquetaMes(periodo: string, conAnio: boolean): string {
  const mes = MESES_CORTOS[Number(periodo.slice(4, 6)) - 1] ?? periodo;
  return conAnio || periodo.slice(4, 6) === '01' ? `${mes} ${periodo.slice(0, 4)}` : mes;
}

/** Tamaños de ventana que se ofrecen en los ejes de iteraciones. */
const VENTANAS = [50, 100, 200, 300, 500, 1000, 1500, 2000, 3000];

/**
 * Iteraciones a mostrar por defecto en las curvas del gradiente descendiente: el doble de la
 * iteración en que la curva más lenta ya bajó el 90 % de lo que baja en total, redondeado hacia
 * arriba a una ventana redonda y sin pasar del total. Las curvas que divergen no cuentan.
 */
export function ventanaGradiente(curvas: (number | null)[][], paso: number, total: number): number {
  let ultima = 0;
  for (const curva of curvas) {
    const v = curva.filter((x): x is number => x !== null && Number.isFinite(x));
    if (v.length < 2) continue;
    const inicio = v[0];
    const minimo = Math.min(...v);
    const caida = inicio - minimo;
    if (caida <= 0) continue;
    const i = v.findIndex((x) => inicio - x >= 0.9 * caida);
    ultima = Math.max(ultima, i * paso);
  }
  const objetivo = Math.max(2 * ultima, paso * 5);
  return Math.min(total, VENTANAS.find((w) => w >= objetivo) ?? total);
}

const SUPERINDICE: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

const exponente = (e: number) =>
  String(e)
    .split('')
    .map((c) => SUPERINDICE[c] ?? c)
    .join('');

/**
 * Número con coma decimal; si es enorme (curvas que divergen) o diminuto (diferencias de 10⁻⁶),
 * se escribe en notación científica, «9,5 × 10¹¹» o «1,4 × 10⁻⁶», en lugar de una ristra de
 * dígitos o de «0,0000».
 */
export function formatCientifico(valor: number, decimales: number): string {
  const abs = Math.abs(valor);
  if (!Number.isFinite(valor) || valor === 0 || (abs < 1e6 && abs >= 1e-3)) {
    return formatNumero(valor, decimales);
  }
  let e = Math.floor(Math.log10(abs));
  let mantisa = Number((valor / 10 ** e).toFixed(1));
  if (Math.abs(mantisa) >= 10) {
    e += 1;
    mantisa /= 10;
  }
  const m = mantisa === 1 ? '' : `${formatNumero(mantisa, 1)} × `;
  return `${valor < 0 && mantisa === -1 ? '−' : ''}${m}10${exponente(e)}`;
}

/** Marca de un eje de potencias de diez: «10 000», «1», «0,1», «0,001», «10⁻⁶». */
export function etiquetaPotencia(v: number): string {
  const e = Math.round(Math.log10(v));
  if (e >= 0) return formatNumero(10 ** e, 0);
  if (e >= -3) return formatNumero(10 ** e, -e);
  return `10${exponente(e)}`;
}

/**
 * Potencias de diez que cubren [mínimo, máximo]. Con más de 9 décadas se deja una de cada dos
 * (los extremos se ajustan para que sigan siendo marcas).
 */
export function marcasPotencias(minimo: number, maximo: number): number[] {
  let desde = Math.floor(Math.log10(minimo) + 1e-9);
  const hasta = Math.ceil(Math.log10(maximo) - 1e-9);
  const paso = hasta - desde > 9 ? 2 : 1;
  if (paso === 2 && (hasta - desde) % 2 !== 0) desde -= 1;
  const marcas: number[] = [];
  for (let e = desde; e <= hasta; e += paso) marcas.push(Number((10 ** e).toPrecision(6)));
  return marcas;
}

/**
 * Tolerancia con que se considera que el gradiente descendiente llegó a la ecuación normal:
 * J(θ) ≤ J normal · (1 + 0,0001), el mismo criterio con que el backend calcula la iteración de
 * convergencia de α = 0,1.
 */
export const TOLERANCIA_NORMAL = 1e-4;

/**
 * Primera iteración muestreada (cada `paso`) en que la curva queda dentro de la tolerancia de la
 * ecuación normal; null si no llega o si diverge. Como la curva viene cada `paso` iteraciones, la
 * llegada real está entre esta iteración menos `paso` y esta.
 */
export function llegadaNormal(
  curva: (number | null)[],
  jNormal: number,
  paso: number,
  tolerancia = TOLERANCIA_NORMAL,
): number | null {
  const i = curva.findIndex((v) => v !== null && v <= jNormal * (1 + tolerancia));
  return i < 0 ? null : i * paso;
}

/**
 * Piso del eje del exceso J(θ) − J normal: por debajo de 10⁻¹⁰ veces J normal la diferencia es
 * ruido de redondeo (llega a ser negativa). Si las curvas no bajan tanto, el piso es la potencia
 * de diez bajo la menor diferencia.
 */
export function pisoExceso(jNormal: number, excesos: number[]): number {
  const positivos = excesos.filter((e) => e > 0 && Number.isFinite(e));
  const menor = positivos.length ? Math.min(...positivos) : jNormal * 1e-10;
  return 10 ** Math.floor(Math.log10(Math.max(menor, jNormal * 1e-10)) + 1e-9);
}

/**
 * Marcas de un eje logarítmico que cubren [mínimo, máximo]. Si los datos abarcan más de una década
 * (máximo/mínimo ≥ 20) se usan 1, 2 y 5 por década; si no, en un rango tan corto la escala log se
 * ve casi lineal y se usan marcas redondas equidistantes, que se leen mejor que «10⁻²».
 */
export function ejeLog(minimo: number, maximo: number): { ticks: number[]; decimales: number } {
  if (maximo / minimo < 20) return ejeLegible(minimo * 0.97, maximo * 1.03, 5);
  const todas = marcasLog125(minimo / 10, maximo * 10);
  const desde = [...todas].reverse().find((v) => v <= minimo) ?? todas[0];
  const hasta = todas.find((v) => v >= maximo) ?? todas[todas.length - 1];
  let ticks = todas.filter((v) => v >= desde && v <= hasta);
  // Con muchas décadas, solo 1 y 5 por década (y los extremos).
  if (ticks.length > 10) {
    ticks = ticks.filter(
      (v, i) => i === 0 || i === ticks.length - 1 || /^[15]/.test(v.toExponential()),
    );
  }
  const decimales = Math.max(0, -Math.floor(Math.log10(ticks[0]) + 1e-9));
  return { ticks, decimales };
}
