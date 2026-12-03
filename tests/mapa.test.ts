import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import distritos from '@/e2e/fixtures/distritos.json';
import {
  COLOR_CLASE,
  CORTES_PRONOSTICO,
  altoParaAncho,
  claseDe,
  colorDeValor,
  contarClases,
  crearProyeccion,
  etiquetasClases,
  limites,
  rutaSvg,
  vecinoEnDireccion,
  type GeometriaMapa,
  type Punto,
} from '@/lib/mapa';

const geometria = JSON.parse(
  readFileSync(path.join(__dirname, '..', 'public', 'mapa', 'piura-tumbes.json'), 'utf-8'),
) as GeometriaMapa;

describe('geometría del mapa', () => {
  it('trae los 78 distritos del panel, 11 provincias y 2 departamentos', () => {
    expect(geometria.distritos).toHaveLength(78);
    expect(geometria.provincias).toHaveLength(11);
    expect(geometria.departamentos.map((d) => d.departamento)).toEqual(['PIURA', 'TUMBES']);
    const delPanel = (distritos as { ubigeo: string }[]).map((d) => d.ubigeo).sort();
    expect(geometria.distritos.map((d) => d.ubigeo).sort()).toEqual(delPanel);
  });

  it('cada distrito tiene un punto interior dentro de su rectángulo', () => {
    for (const d of geometria.distritos) {
      const l = limites(d.anillos);
      expect(d.punto[0]).toBeGreaterThanOrEqual(l.oeste);
      expect(d.punto[0]).toBeLessThanOrEqual(l.este);
      expect(d.punto[1]).toBeGreaterThanOrEqual(l.sur);
      expect(d.punto[1]).toBeLessThanOrEqual(l.norte);
    }
  });
});

describe('proyección', () => {
  const lim = { oeste: -81, este: -79, sur: -6, norte: -4 };

  it('calcula el rectángulo de unos anillos planos', () => {
    expect(limites([[-81, -4, -79, -4, -80, -6]])).toEqual(lim);
  });

  it('acorta la longitud por cos(latitud) y centra el mapa en el eje que sobra', () => {
    const p = crearProyeccion(lim, 400, 400, 0);
    const kx = Math.cos((5 * Math.PI) / 180);
    expect(p.escala).toBeCloseTo(200);
    expect(p.ancho).toBeCloseTo(400 * kx);
    expect(p.alto).toBeCloseTo(400);
    const [x0, y0] = p.proyectar(-81, -4);
    const [x1, y1] = p.proyectar(-79, -6);
    expect(y0).toBeCloseTo(0);
    expect(y1).toBeCloseTo(400);
    expect(x0).toBeCloseTo((400 - 400 * kx) / 2);
    expect(x1 - x0).toBeCloseTo(400 * kx);
  });

  it('respeta el margen y el norte queda arriba', () => {
    const p = crearProyeccion(lim, 500, 300, 10);
    const [, yNorte] = p.proyectar(-80, -4);
    const [, ySur] = p.proyectar(-80, -6);
    expect(yNorte).toBeCloseTo(10);
    expect(ySur).toBeCloseTo(290);
  });

  it('el alto para un ancho mantiene la relación de aspecto', () => {
    const alto = altoParaAncho(lim, 400, 0);
    const p = crearProyeccion(lim, 400, alto, 0);
    expect(p.ancho).toBeCloseTo(400);
    expect(p.alto).toBeCloseTo(alto);
  });

  it('arma el trazo SVG con un decimal y descarta anillos degenerados', () => {
    const p = crearProyeccion(lim, 400, 400, 0);
    const d = rutaSvg(
      [
        [-81, -4, -79, -4, -80, -6],
        [-80, -5, -80, -5],
      ],
      p.proyectar,
    );
    expect(d.startsWith('M')).toBe(true);
    expect(d.match(/Z/g)).toHaveLength(1);
    expect(d).toMatch(/^M[\d.]+,0L[\d.]+,0L200,400Z$/);
  });
});

describe('clases del pronóstico', () => {
  it('cortes redondos que incluyen el umbral del FOSE', () => {
    expect(CORTES_PRONOSTICO).toEqual([40, 70, 100, 140]);
  });

  it('cada clase incluye su límite inferior', () => {
    expect(claseDe(23, CORTES_PRONOSTICO)).toBe(0);
    expect(claseDe(39.99, CORTES_PRONOSTICO)).toBe(0);
    expect(claseDe(40, CORTES_PRONOSTICO)).toBe(1);
    expect(claseDe(139.9, CORTES_PRONOSTICO)).toBe(3);
    expect(claseDe(140, CORTES_PRONOSTICO)).toBe(4);
    expect(claseDe(252.1, CORTES_PRONOSTICO)).toBe(4);
  });

  it('etiquetas legibles', () => {
    expect(etiquetasClases(CORTES_PRONOSTICO, 'kWh')).toEqual([
      'Menos de 40 kWh',
      'De 40 a 70 kWh',
      'De 70 a 100 kWh',
      'De 100 a 140 kWh',
      '140 o más kWh',
    ]);
    expect(etiquetasClases([0.5, 1])).toEqual(['Menos de 0,5', 'De 0,5 a 1', '1 o más']);
  });

  it('cuenta los distritos de cada clase', () => {
    expect(contarClases([10, 40, 41, 99, 100, 140, 300], CORTES_PRONOSTICO)).toEqual([
      1, 2, 1, 1, 2,
    ]);
  });

  it('asigna el color de la clase y gris si no hay dato', () => {
    expect(COLOR_CLASE).toHaveLength(CORTES_PRONOSTICO.length + 1);
    expect(colorDeValor(30, CORTES_PRONOSTICO)).toBe('rgb(var(--mapa-1))');
    expect(colorDeValor(140, CORTES_PRONOSTICO)).toBe('rgb(var(--mapa-5))');
    expect(colorDeValor(null, CORTES_PRONOSTICO)).toBe('rgb(var(--surface-sunken))');
    expect(colorDeValor(Number.NaN, CORTES_PRONOSTICO)).toBe('rgb(var(--surface-sunken))');
  });
});

describe('teclado: vecino en una dirección', () => {
  //   0 (0,0)    1 (10,1)
  //   2 (1,10)   3 (10,10)        4 (30,-20)
  const puntos: Punto[] = [
    [0, 0],
    [10, 1],
    [1, 10],
    [10, 10],
    [30, -20],
  ];

  it('va al más cercano del lado pedido', () => {
    expect(vecinoEnDireccion(puntos, 0, 'derecha')).toBe(1);
    expect(vecinoEnDireccion(puntos, 0, 'abajo')).toBe(2);
    expect(vecinoEnDireccion(puntos, 3, 'izquierda')).toBe(2);
    expect(vecinoEnDireccion(puntos, 3, 'arriba')).toBe(1);
  });

  it('ignora los puntos fuera del cono de ±60°', () => {
    // Desde 1, el 4 está arriba a la derecha (avance 21, desvío 20): cuenta para «arriba».
    expect(vecinoEnDireccion(puntos, 1, 'arriba')).toBe(4);
    // Desde 2, el 1 queda demasiado arriba para «derecha»; gana el 3.
    expect(vecinoEnDireccion(puntos, 2, 'derecha')).toBe(3);
  });

  it('se queda donde está si no hay vecino en esa dirección', () => {
    expect(vecinoEnDireccion(puntos, 0, 'izquierda')).toBe(0);
    expect(vecinoEnDireccion(puntos, 4, 'derecha')).toBe(4);
  });

  it('desde cualquier distrito del mapa se llega a otro con alguna flecha', () => {
    const p = crearProyeccion(
      limites(geometria.departamentos.flatMap((d) => d.anillos)),
      470,
      620,
      10,
    );
    const pts = geometria.distritos.map((d) => p.proyectar(d.punto[0], d.punto[1]));
    pts.forEach((_, i) => {
      const destinos = (['derecha', 'izquierda', 'arriba', 'abajo'] as const).map((dir) =>
        vecinoEnDireccion(pts, i, dir),
      );
      expect(destinos.some((j) => j !== i)).toBe(true);
    });
  });
});
