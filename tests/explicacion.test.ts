import { describe, expect, it } from 'vitest';
import {
  anchoImportancia,
  conSigno,
  filaEntrada,
  filasEntradas,
  nombreMes,
  textoHiperparametros,
  textoModeloCorto,
} from '@/lib/explicacion';
import type { EntradaModelo, Explicacion } from '@/types/api';

// Valores reales de Piura (200101) con 33 días supuestos, del backend.
const entradas: EntradaModelo[] = [
  {
    variable: 'dl_prev',
    categorica: false,
    valor: 0.08409401983311346,
    origen: [
      { periodo: '202609', valor: 174.02530879382704 },
      { periodo: '202610', valor: 189.29275053436223 },
    ],
    importancia: 0.1906219724338953,
  },
  {
    variable: 'dl_seas',
    categorica: false,
    valor: -0.01273409321115617,
    origen: [
      { periodo: '202510', valor: 153.33298468488593 },
      { periodo: '202511', valor: 151.39280758133026 },
    ],
    importancia: 0.38633664589678796,
  },
  {
    variable: 'dias_ratio',
    categorica: false,
    valor: 1.0856832658818838,
    origen: [
      { periodo: '202610', valor: 30.395605271851185 },
      { periodo: '202611', valor: 33 },
    ],
    importancia: 1.4084694839682426,
  },
  {
    variable: 'log_n',
    categorica: false,
    valor: 11.382668704879363,
    origen: [{ periodo: '202610', valor: 87787 }],
    importancia: 0.057914524299691975,
  },
  {
    variable: 'p_cero_lag1',
    categorica: false,
    valor: 0.056489001788419695,
    origen: [{ periodo: '202610', valor: 0.056489001788419695 }],
    importancia: 0.026494756046908718,
  },
  { variable: 'mes', categorica: true, valor: 11, origen: [], importancia: 0.26668435674845886 },
  {
    variable: 'PROV_N',
    categorica: true,
    valor: 'PIURA',
    origen: [],
    importancia: -0.005395304241049925,
  },
  { variable: 'grupo', categorica: true, valor: 3, origen: [], importancia: 0.044908670591710796 },
];

const porVariable = (v: string) => filaEntrada(entradas.find((e) => e.variable === v)!);

describe('explicación del pronóstico', () => {
  it('muestra los rezagos en kWh y el valor logarítmico que recibe el modelo', () => {
    const f = porVariable('dl_prev');
    expect(f.dato).toBe('174,0 → 189,3 kWh');
    expect(f.detalle).toBe('Set 2026 → Oct 2026 · +8,8 %');
    expect(f.valor).toBe('+0,084');
    expect(f.calculo).toBe('ln(189,3 ÷ 174,0)');
    const s = porVariable('dl_seas');
    expect(s.valor).toBe('−0,013');
    expect(s.detalle).toBe('Oct 2025 → Nov 2025 · −1,3 %');
  });

  it('la razón de días sale de los días supuestos y es la que cambia con el control', () => {
    const f = porVariable('dias_ratio');
    expect(f.dato).toBe('30,4 → 33,0 días');
    expect(f.valor).toBe('1,086');
    expect(f.calculo).toBe('33,0 ÷ 30,4');
    expect(f.cambiaConDias).toBe(true);
    expect(porVariable('dl_prev').cambiaConDias).toBe(false);
  });

  it('suministros, recibos en cero y categóricas en lenguaje llano', () => {
    expect(porVariable('log_n')).toMatchObject({
      nombre: 'Número de suministros',
      dato: '87 787 suministros',
      valor: '11,38',
      calculo: 'ln(87 787)',
    });
    expect(porVariable('p_cero_lag1').dato).toBe('5,6 % de los recibos');
    expect(porVariable('mes')).toMatchObject({ dato: 'Noviembre', valor: '11' });
    expect(porVariable('PROV_N')).toMatchObject({ dato: 'Piura', valor: 'PIURA' });
    expect(porVariable('grupo').dato).toBe('Grupo 3 · consumo alto');
  });

  it('nombre corto y valor legible de un vistazo para la tabla', () => {
    expect(porVariable('dias_ratio')).toMatchObject({
      corto: 'Días facturados',
      legible: '33,0 días',
    });
    expect(porVariable('dl_prev')).toMatchObject({
      corto: 'Cambio del último mes',
      legible: '+8,8 %',
    });
    expect(porVariable('dl_seas').legible).toBe('−1,3 %');
    expect(porVariable('log_n')).toMatchObject({ corto: 'Hogares', legible: '87 787' });
    expect(porVariable('p_cero_lag1').legible).toBe('5,6 %');
    expect(porVariable('mes').legible).toBe('Noviembre');
    expect(porVariable('grupo').legible).toBe('Grupo 3');
    expect(porVariable('PROV_N').legible).toBe('Piura');
  });

  it('una variable desconocida se muestra tal cual', () => {
    const f = filaEntrada({
      variable: 'nueva',
      categorica: false,
      valor: 0.5,
      origen: [],
      importancia: null,
    });
    expect(f).toMatchObject({
      nombre: 'nueva',
      corto: 'nueva',
      legible: '0,500',
      valor: '0,500',
      importancia: null,
    });
  });

  it('ordena las entradas de la más a la menos influyente', () => {
    const x = { entradas } as Explicacion;
    expect(filasEntradas(x).map((f) => f.variable)).toEqual([
      'dias_ratio',
      'dl_seas',
      'mes',
      'dl_prev',
      'log_n',
      'grupo',
      'p_cero_lag1',
      'PROV_N',
    ]);
  });

  it('barras de importancia, signos e hiperparámetros', () => {
    expect(anchoImportancia(1.4, 1.4)).toBe(100);
    expect(anchoImportancia(0.7, 1.4)).toBe(50);
    expect(anchoImportancia(-0.01, 1.4)).toBe(0);
    expect(anchoImportancia(null, 1.4)).toBe(0);
    expect(anchoImportancia(1, 0)).toBe(0);
    expect(conSigno(0.0029183, 4)).toBe('+0,0029');
    expect(conSigno(-0.0127, 3)).toBe('−0,013');
    expect(textoHiperparametros({ kernel: 'rbf', C: 1, epsilon: 0.1 })).toBe(
      'kernel RBF, C = 1, ε = 0,1',
    );
    expect(textoModeloCorto('SVR', { kernel: 'rbf', C: 1, epsilon: 0.1 })).toBe(
      'SVR · RBF · C=1 · ε=0,1',
    );
    expect(nombreMes('202610')).toBe('octubre');
  });
});
