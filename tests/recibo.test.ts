import { describe, expect, it } from 'vitest';
import {
  PLIEGO,
  aCentimos,
  calcularRecibo,
  energiaSegunPliego,
  formatSoles,
  tramoDe,
} from '@/lib/recibo';

describe('recibo BT5B residencial (ENOSA, sistema Piura)', () => {
  it('clasifica el consumo en los tramos del pliego', () => {
    expect(tramoDe(0)).toBe('0-30');
    expect(tramoDe(30)).toBe('0-30');
    expect(tramoDe(31)).toBe('31-140');
    expect(tramoDe(140)).toBe('31-140');
    expect(tramoDe(141)).toBe('mas-140');
  });

  it('el pliego de 140 kWh o menos ya incluye la reducción del FOSE urbano (Ley 31429)', () => {
    const { energia0a30, primeros30, exceso30 } = PLIEGO.hasta140;
    // 30 % menos hasta 30 kWh.
    expect(energia0a30).toBeCloseTo(0.7 * exceso30, 1);
    // 9 kWh menos de 31 a 140 kWh.
    expect(30 * exceso30 - primeros30 * 100).toBeCloseTo(9 * exceso30, 0);
    expect(primeros30 * 100).toBeCloseTo(30 * energia0a30, 0);
  });

  it('más de 140 kWh: cargo fijo y energía sin FOSE (Piura, 189,8 kWh)', () => {
    const r = calcularRecibo(189.85);
    expect(r.kwh).toBe(190);
    expect(r.tramo).toBe('mas-140');
    expect(r.cargoFijo).toBe(3.65);
    expect(r.energia).toBe(133.89); // 190 × 0,7047
    expect(r.fose).toBe(0);
    expect(r.subtotal).toBe(137.54);
    expect(r.igv).toBe(24.76);
    expect(r.total).toBe(162.3);
    expect(r.porKwh).toBeCloseTo(0.854, 3);
  });

  it('de 31 a 140 kWh: el neto de energía coincide con el pliego publicado', () => {
    const r = calcularRecibo(96.4);
    expect(r.kwh).toBe(96);
    expect(r.tramo).toBe('31-140');
    expect(r.cargoFijo).toBe(3.57);
    expect(r.energia).toBe(66.19); // 96 × 0,6895
    expect(r.fose).toBe(6.21); // 9 kWh × 0,6895
    // 14,48 + 66 × 0,6895 = 59,99 según el pliego: la diferencia es de un céntimo como máximo.
    expect(Math.abs(r.energia - r.fose - energiaSegunPliego(96))).toBeLessThanOrEqual(0.01);
    expect(r.subtotal).toBe(63.55);
    expect(r.igv).toBe(11.44);
    expect(r.total).toBe(74.99);
  });

  it('hasta 30 kWh: la reducción es el 30 % de la energía', () => {
    const r = calcularRecibo(25);
    expect(r.tramo).toBe('0-30');
    expect(r.energia).toBe(17.24); // 25 × 0,6895
    expect(r.fose).toBe(5.17); // 30 % de 17,24
    // 25 × 0,4827 = 12,07 según el pliego.
    expect(Math.abs(r.energia - r.fose - energiaSegunPliego(25))).toBeLessThanOrEqual(0.01);
    expect(r.total).toBe(aCentimos(r.subtotal * 1.18));
  });

  it('el total no salta hacia abajo al pasar de 140 a 141 kWh', () => {
    expect(calcularRecibo(141).total).toBeGreaterThan(calcularRecibo(140).total);
  });

  it('el neto de energía coincide con el pliego en todos los consumos hasta 400 kWh', () => {
    for (let kwh = 0; kwh <= 400; kwh += 1) {
      const r = calcularRecibo(kwh);
      expect(Math.abs(r.energia - r.fose - energiaSegunPliego(kwh))).toBeLessThanOrEqual(0.0101);
    }
  });

  it('las líneas suman el total', () => {
    for (const kwh of [0, 12, 30, 31, 75.5, 140, 141, 252.1]) {
      const r = calcularRecibo(kwh);
      expect(aCentimos(r.cargoFijo + r.energia - r.fose)).toBe(r.subtotal);
      expect(aCentimos(r.subtotal + r.igv)).toBe(r.total);
      expect(r.fose).toBeGreaterThanOrEqual(0);
    }
  });

  it('formatea soles con coma decimal', () => {
    expect(formatSoles(162.3)).toBe('S/ 162,30');
  });
});
