/**
 * Cálculos puros del mapa de distritos: proyección, trazos SVG, clases de color y navegación con
 * el teclado. La geometría (public/mapa/piura-tumbes.json) sale de scripts/mapa/preparar_mapa.mjs.
 */

/** Anillo como lista plana [lon, lat, lon, lat, …] (sin repetir el primer punto). */
export type Anillo = number[];
export type Punto = [number, number];

export interface DistritoMapa {
  ubigeo: string;
  distrito: string;
  provincia: string;
  departamento: string;
  /** Punto interior (lon, lat): ancla del recuadro emergente con el teclado. */
  punto: Punto;
  anillos: Anillo[];
}

export interface ProvinciaMapa {
  /** ccdd + ccpp, p. ej. «2001». */
  clave: string;
  provincia: string;
  departamento: string;
  punto: Punto;
  anillos: Anillo[];
}

export interface DepartamentoMapa {
  clave: string;
  departamento: string;
  anillos: Anillo[];
}

export interface GeometriaMapa {
  fuente: string;
  url: string;
  preparado: string;
  proceso: string;
  distritos: DistritoMapa[];
  provincias: ProvinciaMapa[];
  departamentos: DepartamentoMapa[];
}

export interface Limites {
  oeste: number;
  este: number;
  sur: number;
  norte: number;
}

/** Rectángulo (lon, lat) que contiene todos los anillos. */
export function limites(anillos: Anillo[]): Limites {
  let oeste = Infinity;
  let este = -Infinity;
  let sur = Infinity;
  let norte = -Infinity;
  for (const a of anillos) {
    for (let i = 0; i < a.length; i += 2) {
      oeste = Math.min(oeste, a[i]);
      este = Math.max(este, a[i]);
      sur = Math.min(sur, a[i + 1]);
      norte = Math.max(norte, a[i + 1]);
    }
  }
  return { oeste, este, sur, norte };
}

export interface Proyeccion {
  /** (lon, lat) → (x, y) en píxeles, con y hacia abajo. */
  proyectar: (lon: number, lat: number) => Punto;
  /** Píxeles por grado de latitud. */
  escala: number;
  /** Tamaño ocupado por el mapa (sin contar el margen sobrante en el eje holgado). */
  ancho: number;
  alto: number;
}

/**
 * Proyección equirectangular con la longitud acortada por cos(latitud media): a 5° S la
 * deformación es despreciable. El mapa se ajusta al rectángulo `ancho` × `alto` (menos el
 * `margen`) y se centra en el eje que sobra.
 */
export function crearProyeccion(lim: Limites, ancho: number, alto: number, margen = 0): Proyeccion {
  const latMedia = ((lim.norte + lim.sur) / 2) * (Math.PI / 180);
  const kx = Math.cos(latMedia);
  const anchoGeo = Math.max((lim.este - lim.oeste) * kx, 1e-9);
  const altoGeo = Math.max(lim.norte - lim.sur, 1e-9);
  const escala = Math.min((ancho - 2 * margen) / anchoGeo, (alto - 2 * margen) / altoGeo);
  const x0 = (ancho - anchoGeo * escala) / 2;
  const y0 = (alto - altoGeo * escala) / 2;
  return {
    proyectar: (lon, lat) => [
      x0 + (lon - lim.oeste) * kx * escala,
      y0 + (lim.norte - lat) * escala,
    ],
    escala,
    ancho: anchoGeo * escala,
    alto: altoGeo * escala,
  };
}

/** Alto que necesita el mapa para un ancho dado (más el margen), sin espacio sobrante. */
export function altoParaAncho(lim: Limites, ancho: number, margen = 0): number {
  const kx = Math.cos(((lim.norte + lim.sur) / 2) * (Math.PI / 180));
  const relacion = (lim.norte - lim.sur) / ((lim.este - lim.oeste) * kx);
  return (ancho - 2 * margen) * relacion + 2 * margen;
}

/** Trazo SVG («M…L…Z») de unos anillos, con un decimal (de sobra para la pantalla). */
export function rutaSvg(anillos: Anillo[], proyectar: Proyeccion['proyectar']): string {
  const r = (v: number) => Math.round(v * 10) / 10;
  return anillos
    .filter((a) => a.length >= 6)
    .map((a) => {
      let d = '';
      for (let i = 0; i < a.length; i += 2) {
        const [x, y] = proyectar(a[i], a[i + 1]);
        d += `${i === 0 ? 'M' : 'L'}${r(x)},${r(y)}`;
      }
      return `${d}Z`;
    })
    .join('');
}

/* ------------------------------ Clases de color ------------------------------ */

/**
 * Cortes del pronóstico (kWh por hogar y mes): números redondos que separan los distritos de la
 * costa y la sierra, y 140 kWh, el umbral hasta el que un hogar recibe el descuento del FOSE.
 */
export const CORTES_PRONOSTICO = [40, 70, 100, 140] as const;

/** Clase (0 … cortes.length) de un valor: cada clase incluye su límite inferior. */
export function claseDe(valor: number, cortes: readonly number[]): number {
  let c = 0;
  while (c < cortes.length && valor >= cortes[c]) c++;
  return c;
}

/** Etiquetas de las clases: «Menos de 40», «De 40 a 70», …, «140 o más». */
export function etiquetasClases(cortes: readonly number[], unidad = ''): string[] {
  const u = unidad ? ` ${unidad}` : '';
  const n = (v: number) => String(v).replace('.', ',');
  return [
    `Menos de ${n(cortes[0])}${u}`,
    ...cortes.slice(1).map((c, i) => `De ${n(cortes[i])} a ${n(c)}${u}`),
    `${n(cortes[cortes.length - 1])} o más${u}`,
  ];
}

/** Cuántos valores caen en cada clase. */
export function contarClases(valores: number[], cortes: readonly number[]): number[] {
  const cuenta = Array.from({ length: cortes.length + 1 }, () => 0);
  for (const v of valores) cuenta[claseDe(v, cortes)] += 1;
  return cuenta;
}

/** Color de relleno de cada clase del pronóstico (variables CSS de globals.css, claro y oscuro). */
export const COLOR_CLASE = [1, 2, 3, 4, 5].map((n) => `rgb(var(--mapa-${n}))`);

/** Color de la clase de un valor; gris neutro si el distrito no tiene dato. */
export function colorDeValor(valor: number | null | undefined, cortes: readonly number[]): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) {
    return 'rgb(var(--surface-sunken))';
  }
  return COLOR_CLASE[Math.min(claseDe(valor, cortes), COLOR_CLASE.length - 1)];
}

/* ------------------------------ Teclado ------------------------------ */

export type Direccion = 'derecha' | 'izquierda' | 'arriba' | 'abajo';

/**
 * Vecino más cercano en una dirección (coordenadas de pantalla, y hacia abajo). Solo cuentan los
 * puntos que quedan de ese lado dentro de un cono de ±60°; entre ellos gana el de menor distancia,
 * penalizando el desvío lateral para que «derecha» vaya de verdad a la derecha. Si no hay ninguno,
 * devuelve el mismo índice.
 */
export function vecinoEnDireccion(puntos: Punto[], actual: number, direccion: Direccion): number {
  const [x0, y0] = puntos[actual];
  let mejor = actual;
  let mejorCosto = Infinity;
  puntos.forEach(([x, y], i) => {
    if (i === actual) return;
    const dx = x - x0;
    const dy = y - y0;
    const [avance, lateral] =
      direccion === 'derecha'
        ? [dx, dy]
        : direccion === 'izquierda'
          ? [-dx, dy]
          : direccion === 'abajo'
            ? [dy, dx]
            : [-dy, dx];
    if (avance <= 0 || Math.abs(lateral) > avance * Math.tan(Math.PI / 3)) return;
    const costo = Math.hypot(avance, lateral) + Math.abs(lateral);
    if (costo < mejorCosto) {
      mejorCosto = costo;
      mejor = i;
    }
  });
  return mejor;
}

/** Tecla de flecha → dirección. */
export const DIRECCION_TECLA: Record<string, Direccion> = {
  ArrowRight: 'derecha',
  ArrowLeft: 'izquierda',
  ArrowUp: 'arriba',
  ArrowDown: 'abajo',
};
