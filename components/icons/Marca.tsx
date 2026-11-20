/**
 * Marca gráfica: tres barras de consumo mensual y una línea de pronóstico que termina en un
 * punto con el tinte del acento (el mes siguiente). En monocromo se lee igual por el contorno.
 */
export function Marca({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M4 20v-6M9 20v-9M14 20v-7" />
      <path d="M3 10.5l6-4 5 2.5 4.5-3.5" />
      <circle cx="19.5" cy="5.5" r="2" fill="rgb(var(--accent-tint))" />
    </svg>
  );
}
