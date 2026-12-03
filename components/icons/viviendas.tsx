import type { CSSProperties, ReactNode } from 'react';
import { COLOR_GRUPO } from '@/lib/constants';

/*
 * Ilustraciones de los grupos k-means: una vivienda dibujada a color en una rejilla de 48 px, con
 * el color del grupo como tono principal y grises neutros para el resto. El tamaño de la casa y
 * la barra de tres segmentos bajo ella indican el nivel de consumo (bajo, medio o alto), así que
 * el grupo no se comunica solo con el color.
 */

const TRAZO = '#2c3e4c';
const CUERPO = '#f4f7fa';
const METAL = '#cfd9e1';
const GRIS = '#8fa3b3';
const LUZ = '#ffd66b';
const SOL = '#f2a93b';

interface DibujoProps {
  color: string;
}

/** Barra de consumo: tantos segmentos llenos como el nivel del grupo. */
function Nivel({ color, llenos }: DibujoProps & { llenos: number }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={13 + i * 8}
          y={42.5}
          width={6.5}
          height={3.2}
          rx={1.2}
          style={{ fill: i < llenos ? color : METAL }}
          stroke={TRAZO}
          strokeWidth={0.8}
        />
      ))}
    </>
  );
}

/** Grupo 1, consumo bajo: casa pequeña de un piso con techo a dos aguas, al pie de un cerro. */
function CasaPequena({ color }: DibujoProps) {
  return (
    <>
      <path d="M1 39c5-9 11-13 17-10 4-6 11-9 17-5 5-2 9 0 12 4v11H1z" fill={GRIS} opacity="0.35" />
      <rect x="13" y="24" width="22" height="15" fill={CUERPO} stroke={TRAZO} strokeWidth="1.6" />
      <path
        d="M10 25.2L24 13.5l14 11.7z"
        style={{ fill: color }}
        stroke={TRAZO}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <rect x="17" y="30" width="6" height="9" rx="0.8" fill={TRAZO} />
      <rect x="27" y="28" width="5" height="5" fill={LUZ} stroke={TRAZO} strokeWidth="1.2" />
      <path d="M3 39h42" stroke={TRAZO} strokeWidth="1.6" strokeLinecap="round" />
      <Nivel color={color} llenos={1} />
    </>
  );
}

/** Grupo 2, consumo medio: casa de un piso más ancha, dos ventanas iluminadas y antena. */
function CasaMediana({ color }: DibujoProps) {
  return (
    <>
      <path d="M34 13.5V5.5M31 7h6" stroke={TRAZO} strokeWidth="1.4" strokeLinecap="round" />
      <rect x="7" y="21" width="34" height="18" fill={CUERPO} stroke={TRAZO} strokeWidth="1.6" />
      <path
        d="M4 22.2L24 9l20 13.2z"
        style={{ fill: color }}
        stroke={TRAZO}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <rect x="21" y="29" width="6" height="10" rx="0.8" fill={TRAZO} />
      <rect x="10.5" y="25.5" width="7" height="6" fill={LUZ} stroke={TRAZO} strokeWidth="1.2" />
      <rect x="30.5" y="25.5" width="7" height="6" fill={LUZ} stroke={TRAZO} strokeWidth="1.2" />
      <path d="M14 25.5v6M34 25.5v6" stroke={TRAZO} strokeWidth="0.9" />
      <path d="M2 39h44" stroke={TRAZO} strokeWidth="1.6" strokeLinecap="round" />
      <Nivel color={color} llenos={2} />
    </>
  );
}

/** Grupo 3, consumo alto: casa de dos pisos en la costa, con sol, aire acondicionado y luces. */
function CasaGrande({ color }: DibujoProps) {
  return (
    <>
      <circle cx="7" cy="7.5" r="3.6" fill={SOL} />
      <path
        d="M7 1.2v1.6M7 12.2v1.6M.7 7.5h1.6M11.7 7.5h1.6M2.6 3.1l1.1 1.1M10.3 10.8l1.1 1.1M11.4 3.1l-1.1 1.1"
        stroke={SOL}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <rect x="11" y="14" width="27" height="25" fill={CUERPO} stroke={TRAZO} strokeWidth="1.6" />
      <rect
        x="9"
        y="10.5"
        width="31"
        height="4.5"
        rx="1"
        style={{ fill: color }}
        stroke={TRAZO}
        strokeWidth="1.6"
      />
      <path d="M11.8 26.5h25.4" stroke={TRAZO} strokeWidth="1.2" />
      <rect x="14.5" y="17.5" width="7" height="6" fill={LUZ} stroke={TRAZO} strokeWidth="1.2" />
      <rect x="27.5" y="17.5" width="7" height="6" fill={LUZ} stroke={TRAZO} strokeWidth="1.2" />
      <rect x="14.5" y="29.5" width="7" height="6" fill={LUZ} stroke={TRAZO} strokeWidth="1.2" />
      <rect x="27.5" y="30" width="6" height="9" rx="0.8" fill={TRAZO} />
      <rect
        x="38.5"
        y="17"
        width="8"
        height="7"
        rx="1"
        fill={METAL}
        stroke={TRAZO}
        strokeWidth="1.3"
      />
      <path d="M40.3 19.3h4.4M40.3 21.7h4.4" stroke={TRAZO} strokeWidth="0.9" />
      <path d="M2 39h44" stroke={TRAZO} strokeWidth="1.6" strokeLinecap="round" />
      <Nivel color={color} llenos={3} />
    </>
  );
}

const DIBUJO: Record<number, (p: DibujoProps) => ReactNode> = {
  1: CasaPequena,
  2: CasaMediana,
  3: CasaGrande,
};

interface Props {
  grupo: number;
  size?: number;
  className?: string;
  style?: CSSProperties;
}

/** Ilustración de un grupo k-means en su color. Decorativa: el nombre del grupo va al lado. */
export function IlustracionGrupo({ grupo, size = 32, className, style }: Props) {
  const Dibujo = DIBUJO[grupo];
  if (!Dibujo) return null;
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flexShrink: 0, overflow: 'visible', ...style }}
    >
      <Dibujo color={COLOR_GRUPO[grupo] ?? GRIS} />
    </svg>
  );
}
