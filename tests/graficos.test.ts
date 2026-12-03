import { describe, expect, it } from 'vitest';
import modelos from '@/e2e/fixtures/modelos.json';
import {
  ejeDeValores,
  ejeLegible,
  ejeLog,
  etiquetaMes,
  etiquetaPotencia,
  formatCientifico,
  llegadaNormal,
  marcasLog125,
  marcasMeses,
  marcasPotencias,
  pisoExceso,
  ventanaGradiente,
} from '@/lib/graficos';
import type { Modelos } from '@/types/api';

describe('ejes legibles', () => {
  it('marcas redondas que cubren el rango', () => {
    expect(ejeLegible(0, 340)).toEqual({ ticks: [0, 100, 200, 300, 400], decimales: 0 });
    expect(ejeLegible(0.48, 0.61)).toEqual({ ticks: [0.45, 0.5, 0.55, 0.6, 0.65], decimales: 2 });
    expect(ejeLegible(0, 2.51, 6)).toEqual({
      ticks: [0, 0.5, 1, 1.5, 2, 2.5, 3],
      decimales: 1,
    });
    // Paso 2,5: un decimal más para que se lea «2,5» y no «3».
    expect(ejeLegible(0, 9.5).ticks).toEqual([0, 2.5, 5, 7.5, 10]);
    expect(ejeLegible(0, 9.5).decimales).toBe(1);
  });

  it('ejeDeValores deja margen y respeta el cero', () => {
    const eje = ejeDeValores([142, 194]);
    expect(eje.ticks[0]).toBeLessThanOrEqual(142);
    expect(eje.ticks[eje.ticks.length - 1]).toBeGreaterThanOrEqual(194);
    expect(eje.ticks).toEqual([120, 140, 160, 180, 200]);
    expect(ejeDeValores([2, 8], { desdeCero: true }).ticks[0]).toBe(0);
    expect(ejeDeValores([NaN, NaN]).ticks).toEqual([0, 1]);
    // Valores positivos cerca de 0: el margen no lleva el eje a negativos.
    expect(ejeDeValores([14.6, 330]).ticks).toEqual([0, 100, 200, 300, 400]);
  });

  it('marcas logarítmicas 1-2-5 y eje log según el rango', () => {
    expect(marcasLog125(15, 300)).toEqual([20, 50, 100, 200]);
    // Más de una década: 1, 2 y 5 que cubren los datos.
    expect(ejeLog(10.9, 7359).ticks).toEqual([10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]);
    // Rango corto (0,0056 a 0,0099): marcas equidistantes, no «10⁻²».
    const corto = ejeLog(0.005563, 0.009851);
    expect(corto.ticks).toEqual([0.005, 0.006, 0.007, 0.008, 0.009, 0.01, 0.011]);
    expect(corto.decimales).toBe(3);
  });
});

describe('ejes de meses', () => {
  const periodos = Array.from({ length: 36 }, (_, i) => {
    const a = 2024 + Math.floor(i / 12);
    return `${a}${String((i % 12) + 1).padStart(2, '0')}`;
  });

  it('una marca cada tres meses alineada con enero y los eneros como límite de año', () => {
    const { marcas, eneros } = marcasMeses(periodos);
    expect(marcas.slice(0, 5)).toEqual(['202401', '202404', '202407', '202410', '202501']);
    expect(marcas).toHaveLength(12);
    expect(eneros).toEqual(['202501', '202601']);
  });

  it('etiqueta con año en enero y en la primera marca', () => {
    expect(etiquetaMes('202501', false)).toBe('Ene 2025');
    expect(etiquetaMes('202504', false)).toBe('Abr');
    expect(etiquetaMes('202404', true)).toBe('Abr 2024');
  });
});

describe('gradiente descendiente', () => {
  const m = modelos as unknown as Modelos;
  const ventana = (clave: string) => {
    const c = m.corridas.find((x) => `${x.corrida}${x.esquema}` === clave)!;
    const g = c.gradiente;
    const convergen = Object.keys(g.curvas).filter((t) => g.iter_diverge[t] === null);
    return ventanaGradiente(
      convergen.map((t) => g.curvas[t]),
      10,
      3000,
    );
  };

  it('ajusta la ventana a las iteraciones en que las curvas todavía bajan', () => {
    // Corrida 1: α = 0,01 baja el 90 % en 40 iteraciones; corrida 2, en 360.
    expect(ventana('1B')).toBe(100);
    expect(ventana('2B')).toBe(1000);
  });

  it('nunca pasa del total y descarta curvas planas o vacías', () => {
    expect(ventanaGradiente([[5, 4, 3, 2, 1]], 1000, 3000)).toBe(3000);
    expect(ventanaGradiente([[1, 1, 1], [], [null, null]], 10, 3000)).toBe(50);
  });

  it('escribe los valores enormes o diminutos en notación científica', () => {
    expect(formatCientifico(10.903, 2)).toBe('10,90');
    expect(formatCientifico(0.005563, 6)).toBe('0,005563');
    expect(formatCientifico(9.532e11, 2)).toBe('9,5 × 10¹¹');
    expect(formatCientifico(5.2756e301, 2)).toBe('5,3 × 10³⁰¹');
    expect(formatCientifico(1.6272e-7, 4)).toBe('1,6 × 10⁻⁷');
    expect(formatCientifico(9.97e-7, 4)).toBe('10⁻⁶');
  });

  it('eje del exceso sobre la ecuación normal en potencias de diez legibles', () => {
    expect(etiquetaPotencia(10000)).toBe('10 000');
    expect(etiquetaPotencia(1)).toBe('1');
    expect(etiquetaPotencia(0.1)).toBe('0,1');
    expect(etiquetaPotencia(0.001)).toBe('0,001');
    expect(etiquetaPotencia(1e-6)).toBe('10⁻⁶');
    expect(marcasPotencias(1e-6, 7342)).toEqual([1e-6, 1e-4, 0.01, 1, 100, 10000]);
    // Más de 9 décadas: una de cada dos, con los extremos como marcas.
    expect(marcasPotencias(1e-13, 4.3e-3)).toEqual([1e-14, 1e-12, 1e-10, 1e-8, 1e-6, 1e-4, 0.01]);
    // El ruido de redondeo (diferencias de 10⁻¹⁸ o negativas) queda bajo el piso.
    expect(pisoExceso(0.005563, [4.3e-3, 1.4e-15, -3.5e-18])).toBe(1e-13);
    expect(pisoExceso(10.9, [6320, 2.8e-6])).toBe(1e-6);
  });

  it('iteración en que cada tasa alcanza la ecuación normal (mismo criterio que el backend)', () => {
    for (const clave of ['1A', '1B', '2A', '2B']) {
      const c = m.corridas.find((x) => `${x.corrida}${x.esquema}` === clave)!;
      const g = c.gradiente;
      const exacta = g['iter_converge_0.1'] as number;
      const muestreada = llegadaNormal(g.curvas['0.1'], g.mse_ne, 10)!;
      // La curva viene cada 10 iteraciones: la primera muestra dentro de la tolerancia es la
      // siguiente a la iteración exacta del backend.
      expect(muestreada).toBeGreaterThanOrEqual(exacta);
      expect(muestreada - exacta).toBeLessThan(10);
    }
    const c2b = m.corridas.find((x) => `${x.corrida}${x.esquema}` === '2B')!;
    expect(c2b.gradiente['iter_converge_0.1']).toBe(674);
    expect(llegadaNormal(c2b.gradiente.curvas['0.01'], c2b.gradiente.mse_ne, 10)).toBeNull();
  });
});
