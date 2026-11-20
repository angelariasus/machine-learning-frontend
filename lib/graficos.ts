/** Estilos compartidos de los gráficos (recharts lee las variables CSS del tema activo). */

export const estiloTooltip = {
  background: 'rgb(var(--surface-raised))',
  border: '1px solid rgb(var(--border-strong))',
  borderRadius: 6,
  fontSize: 12,
  color: 'rgb(var(--ink))',
};

export const estiloTick = { fontSize: 12, fill: 'rgb(var(--ink-muted))' };
export const estiloLeyenda = { fontSize: 12, color: 'rgb(var(--ink-muted))' };
export const colorRejilla = 'rgb(var(--border))';
export const colorEje = 'rgb(var(--border))';

/** Colores de las series: real (tinta), modelo (acento) e ingenuo (peligro). */
export const COLOR = {
  real: 'rgb(var(--ink))',
  modelo: 'rgb(var(--curva-1))',
  ingenuo: 'rgb(var(--danger))',
  atipico: 'rgb(var(--danger))',
  neutro: 'rgb(var(--curva-5))',
} as const;
