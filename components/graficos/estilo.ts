/**
 * Estilo común de los gráficos. Los tamaños están pensados para leerse proyectados o desde lejos:
 * ejes de 14 px, leyendas de 15 px y recuadro emergente de 15 px. Los colores salen de las
 * variables CSS del tema activo, así que cambian solos entre claro y oscuro.
 */
import type { CSSProperties } from 'react';

/** Marcas de los ejes. */
export const EJE = { fontSize: 14, fill: 'rgb(var(--ink-muted))' };
/** Título de un eje (p. ej. «Real (kWh)»). */
export const TITULO_EJE = { fontSize: 14, fill: 'rgb(var(--ink-muted))', fontWeight: 500 };
export const LINEA_EJE = { stroke: 'rgb(var(--border-strong))' };
export const REJILLA = 'rgb(var(--border))';
/** Línea vertical que marca el cambio de año en los ejes de meses. */
export const COLOR_ANIO = 'rgb(var(--border-strong))';

export const TOOLTIP: CSSProperties = {
  background: 'rgb(var(--surface-raised))',
  border: '1px solid rgb(var(--border-strong))',
  borderRadius: 8,
  boxShadow: '0 6px 20px rgb(0 0 0 / 0.14)',
  fontSize: 15,
  lineHeight: '22px',
  color: 'rgb(var(--ink))',
  padding: '10px 14px',
  minWidth: 220,
};

/** Cursor vertical del recuadro emergente en gráficos de líneas. */
export const CURSOR = {
  stroke: 'rgb(var(--ink-faint))',
  strokeWidth: 1.5,
  strokeDasharray: '4 4',
};
/** Fondo de la categoría activa en gráficos de barras. */
export const CURSOR_BARRAS = { fill: 'rgb(var(--surface-sunken))', fillOpacity: 0.8 };

/** Trazo de una serie: además del color, el patrón la distingue (impresión, daltonismo, proyector). */
export type Trazo = 'continua' | 'discontinua' | 'punteada' | 'mixta';

export const PATRON: Record<Trazo, string | undefined> = {
  continua: undefined,
  discontinua: '10 6',
  punteada: '2 6',
  mixta: '14 5 3 5',
};
/** Los mismos patrones, más cortos, para la muestra de la leyenda. */
export const PATRON_MUESTRA: Record<Trazo, string | undefined> = {
  continua: undefined,
  discontinua: '7 4',
  punteada: '1.5 4.5',
  mixta: '9 3 2 3',
};

/** Forma de un punto: con el color, distingue los grupos aunque no se perciba el color. */
export type Forma = 'circulo' | 'cuadrado' | 'triangulo' | 'rombo' | 'cruz' | 'anillo';

/** Forma y trazo de cada grupo k-means, en todos los gráficos. */
export const FORMA_GRUPO: Record<number, Forma> = { 1: 'circulo', 2: 'cuadrado', 3: 'triangulo' };
export const TRAZO_GRUPO: Record<number, Trazo> = {
  1: 'punteada',
  2: 'discontinua',
  3: 'continua',
};

/**
 * Colores de texto dentro de los gráficos. Los tonos de las series no siempre llegan a 4,5:1 sobre
 * la superficie (curva-1 y curva-3 en el tema claro); los textos usan tinta, y los avisos el rojo
 * de peligro, que sí llega en ambos temas.
 */
export const TEXTO = {
  tinta: 'rgb(var(--ink))',
  suave: 'rgb(var(--ink-muted))',
  peligro: 'rgb(var(--danger))',
  exito: 'rgb(var(--success))',
} as const;

/**
 * Versión de un color de serie apta para texto: se mezcla un 20 % con la tinta (oscura en el tema
 * claro, clara en el oscuro), así gana contraste en ambos temas (≥ 5,3:1 con los tonos de grupo).
 */
export const textoSeguro = (color: string) => `color-mix(in srgb, ${color} 80%, rgb(var(--ink)))`;
