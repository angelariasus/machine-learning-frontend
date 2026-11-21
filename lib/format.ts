import { MESES_CORTOS, MESES_LARGOS } from '@/lib/constants';

/**
 * Formato numérico con coma decimal (como en el informe). Se arma a mano en lugar de usar
 * Intl para que el resultado no dependa del locale del navegador.
 */
export function formatNumero(valor: number, decimales = 2): string {
  if (!Number.isFinite(valor)) return '-';
  const texto = valor.toFixed(decimales);
  const normalizado = /^-0(\.0+)?$/.test(texto) ? texto.slice(1) : texto;
  const [entero, decimal] = normalizado.split('.');
  return conMiles(entero) + (decimal !== undefined ? `,${decimal}` : '');
}

/** Separador de miles con espacio solo desde 10 000 (criterio del informe: 2652, 19 713 482). */
function conMiles(entero: string): string {
  const signo = entero.startsWith('-') ? '-' : '';
  const digitos = signo ? entero.slice(1) : entero;
  if (digitos.length <= 4) return entero;
  return signo + digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export const formatEntero = (valor: number): string => formatNumero(valor, 0);
/** Como formatNumero, con el signo menos tipográfico («−0,2») para ejes con negativos. */
export const formatConMenos = (valor: number, decimales = 1): string =>
  formatNumero(valor, decimales).replace('-', '−');
export const formatKwh = (valor: number, decimales = 1): string =>
  `${formatNumero(valor, decimales)} kWh`;
/** Proporción (0,256) como porcentaje («25,6 %»). */
export const formatPct = (proporcion: number, decimales = 1): string =>
  `${formatNumero(proporcion * 100, decimales)} %`;
/** Variación con signo («+1,4 %», «−3,0 %»). */
export function formatVariacion(proporcion: number, decimales = 1): string {
  const texto = formatPct(Math.abs(proporcion), decimales);
  if (Math.abs(proporcion) < 0.5 * 10 ** -(decimales + 2)) return texto;
  return `${proporcion > 0 ? '+' : '−'}${texto}`;
}

/** «202611» → «Nov 2026» (corto) o «noviembre de 2026» (largo). */
export function formatPeriodo(periodo: string, largo = false): string {
  const anio = periodo.slice(0, 4);
  const mes = Number(periodo.slice(4, 6)) - 1;
  if (!/^\d{6}$/.test(periodo) || mes < 0 || mes > 11) return periodo;
  return largo ? `${MESES_LARGOS[mes]} de ${anio}` : `${MESES_CORTOS[mes]} ${anio}`;
}

const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y']);

/**
 * «SAN JUAN DE BIGOTE» → «San Juan de Bigote». El conjunto de datos normaliza los nombres en
 * mayúsculas sin tildes; aquí solo se cambia la caja, no se agregan tildes.
 */
export function nombrePropio(texto: string): string {
  return texto
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((palabra, i) =>
      i > 0 && PARTICULAS.has(palabra)
        ? palabra
        : palabra.charAt(0).toUpperCase() + palabra.slice(1),
    )
    .join(' ');
}

/** Convierte «0,8» o «0.8» en número; NaN si no es válido. */
export function parseNumeroLocal(texto: string): number {
  const limpio = texto.trim().replace(',', '.');
  if (limpio === '' || !/^[-+]?(\d+(\.\d*)?|\.\d+)$/.test(limpio)) return Number.NaN;
  return Number(limpio);
}

/** Quita tildes y pasa a minúsculas (búsqueda de distritos). */
export function sinTildes(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
