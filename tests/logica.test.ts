import { describe, expect, it } from 'vitest';
import { conteoMensual } from '@/components/atipicos/AtipicosView';
import { filasSerie } from '@/components/distritos/DetalleDistrito';
import { textoParametros } from '@/components/modelos/Supervisado';
import {
  formatConMenos,
  formatEntero,
  formatKwh,
  formatNumero,
  formatPct,
  formatPeriodo,
  formatVariacion,
  nombrePropio,
  sinTildes,
} from '@/lib/format';
import atipicos from '@/e2e/fixtures/atipicos.json';
import distrito from '@/e2e/fixtures/distrito-200101.json';
import type { Atipicos, DistritoDetalle } from '@/types/api';

describe('formato', () => {
  it('usa coma decimal y espacio de miles desde 10 000', () => {
    expect(formatNumero(3.1946, 2)).toBe('3,19');
    expect(formatEntero(2652)).toBe('2652');
    expect(formatEntero(19713482)).toBe('19 713 482');
    expect(formatNumero(-0.0001, 2)).toBe('0,00');
    expect(formatNumero(Number.NaN)).toBe('-');
    expect(formatKwh(189.29)).toBe('189,3 kWh');
  });

  it('porcentajes y variaciones con signo', () => {
    expect(formatPct(0.256)).toBe('25,6 %');
    expect(formatVariacion(0.0143)).toBe('+1,4 %');
    expect(formatVariacion(-0.03)).toBe('−3,0 %');
    expect(formatVariacion(0)).toBe('0,0 %');
  });

  it('periodos AAAAMM', () => {
    expect(formatPeriodo('202611')).toBe('Nov 2026');
    expect(formatPeriodo('202609', true)).toBe('setiembre de 2026');
    expect(formatPeriodo('2026')).toBe('2026');
  });

  it('nombres propios sin agregar tildes y búsqueda sin tildes', () => {
    expect(nombrePropio('SAN JUAN DE BIGOTE')).toBe('San Juan de Bigote');
    expect(nombrePropio('LAS LOMAS')).toBe('Las Lomas');
    expect(nombrePropio('26 DE OCTUBRE')).toBe('26 de Octubre');
    expect(sinTildes('Máncora')).toBe('mancora');
  });
});

describe('ejes con negativos', () => {
  it('usa el signo menos tipográfico y coma decimal', () => {
    expect(formatConMenos(-0.2, 1)).toBe('−0,2');
    expect(formatConMenos(4, 0)).toBe('4');
    expect(formatConMenos(-0.04, 1)).toBe('0,0');
  });
});

describe('puntos de DBSCAN', () => {
  it('cada atípico de la tabla está entre los puntos marcados como ruido', () => {
    const a = atipicos as Atipicos;
    const ruido = new Set(a.puntos.filter((p) => p.ruido).map((p) => `${p.ubigeo}-${p.periodo}`));
    expect(ruido.size).toBe(a.atipicos.length);
    for (const x of a.atipicos) expect(ruido.has(`${x.ubigeo}-${x.periodo}`)).toBe(true);
    expect(a.kdist).toHaveLength(a.evaluados);
  });
});

describe('atípicos por mes', () => {
  it('cubre enero de 2025 a octubre de 2026 y suma los 30 atípicos', () => {
    const filas = conteoMensual(atipicos as Atipicos);
    expect(filas).toHaveLength(22);
    expect(filas[0].periodo).toBe('202501');
    expect(filas[filas.length - 1].periodo).toBe('202610');
    expect(filas.reduce((s, f) => s + f.atipicos, 0)).toBe(30);
  });
});

describe('serie del distrito', () => {
  it('une la serie real, la prueba 2026 y el tramo al pronóstico', () => {
    const d = distrito as DistritoDetalle;
    const filas = filasSerie(d, d.pronostico.consumo);
    expect(filas).toHaveLength(d.serie.length + 1);
    const ultima = filas[filas.length - 1];
    expect(ultima.periodo).toBe(d.pronostico.periodo);
    expect(ultima.real).toBeNull();
    expect(ultima.siguiente).toBeCloseTo(d.pronostico.consumo);
    expect(filas.find((f) => f.periodo === d.ultimo_periodo)?.siguiente).toBeCloseTo(
      d.ultimo_consumo,
    );
    expect(filas.filter((f) => f.pronostico != null)).toHaveLength(d.prueba_2026.length);
    expect(filas.find((f) => f.periodo === '202501')?.pronostico).toBeNull();
  });
});

describe('hiperparámetros', () => {
  it('muestra None, enteros y decimales', () => {
    expect(textoParametros(null)).toBe('-');
    expect(textoParametros({ max_depth: null, min_samples_leaf: 3, n_estimators: 500 })).toBe(
      'max_depth = None · min_samples_leaf = 3 · n_estimators = 500',
    );
    expect(textoParametros({ learning_rate: 0.03 })).toBe('learning_rate = 0,03');
  });
});
