/**
 * Recibo de electricidad simulado del hogar promedio de un distrito con la tarifa BT5B
 * residencial de ENOSA. Es referencial: aplica el cargo fijo, el cargo por energía, la reducción
 * del FOSE y el IGV, pero no incluye alumbrado público, aportes de ley, intereses ni redondeo.
 *
 * Fuente de los cargos (sin IGV): Osinergmin, pliego tarifario de Electronoroeste S.A. (ENOSA),
 * sistema eléctrico Piura, vigente desde el 4 de noviembre de 2026.
 * https://www.osinergmin.gob.pe/Tarifas/Electricidad/PliegoTarifario?Id=200000
 * (consultado el 3 de diciembre de 2026; sistema «PIURA», fecha «4/Nov/2026»).
 *
 *   BT5B residencial, consumos ≤ 140 kWh/mes
 *     0 - 30 kWh:   cargo fijo 3,57 S/ al mes; energía 48,27 ctm S/ por kWh
 *     31 - 140 kWh: cargo fijo 3,57 S/ al mes; primeros 30 kWh 14,48 S/ al mes;
 *                   exceso de 30 kWh 68,95 ctm S/ por kWh
 *   BT5B residencial, consumos > 140 kWh/mes (no afecto a descuento por FOSE)
 *     cargo fijo 3,65 S/ al mes; energía 70,47 ctm S/ por kWh
 *
 * FOSE: la Ley 31429 (El Peruano, 26 de febrero de 2022), que modifica el artículo 3 de la
 * Ley 27510, fija para el sector urbano del sistema interconectado una reducción del 30 % del
 * cargo de energía hasta 30 kWh/mes y de 9 kWh por el cargo de energía de 31 a 140 kWh/mes.
 * El pliego de 140 kWh o menos ya trae esa reducción: 48,27 ≈ 0,70 × 68,95 y
 * 30 × 0,6895 − 14,48 ≈ 9 × 0,6895. Por eso el recibo muestra la energía a 68,95 ctm por kWh y,
 * aparte, la reducción del FOSE calculada según la ley; el neto coincide con el pliego publicado
 * con una diferencia de a lo sumo un céntimo (por el redondeo de los cargos del pliego).
 */
import { formatNumero } from './format';

/** IGV: 16 % más 2 % del Impuesto de Promoción Municipal. */
export const IGV = 0.18;
/** Límite de consumo para recibir el FOSE (Ley 31429). */
export const LIMITE_FOSE_KWH = 140;
/** Reducción del FOSE hasta 30 kWh: proporción del cargo de energía (Ley 31429, urbano). */
export const FOSE_HASTA_30 = 0.3;
/** Reducción del FOSE de 31 a 140 kWh: kWh descontados al cargo de energía (Ley 31429, urbano). */
export const FOSE_KWH_31_A_140 = 9;

export const PLIEGO = {
  empresa: 'Electronoroeste (ENOSA)',
  sistema: 'Piura',
  vigencia: '4 de noviembre de 2026',
  url: 'https://www.osinergmin.gob.pe/Tarifas/Electricidad/PliegoTarifario?Id=200000',
  /** Consumos de 140 kWh o menos (cargos con el FOSE ya aplicado). */
  hasta140: {
    cargoFijo: 3.57,
    /** ctm S/ por kWh, tramo de 0 a 30 kWh. */
    energia0a30: 48.27,
    /** S/ al mes por los primeros 30 kWh, tramo de 31 a 140 kWh. */
    primeros30: 14.48,
    /** ctm S/ por kWh por encima de 30 kWh: es también el cargo de energía antes del FOSE. */
    exceso30: 68.95,
  },
  /** Consumos mayores a 140 kWh (sin FOSE). */
  mas140: { cargoFijo: 3.65, energia: 70.47 },
} as const;

export type Tramo = '0-30' | '31-140' | 'mas-140';

export interface Recibo {
  /** Consumo pronosticado o real, en kWh con decimales. */
  consumo: number;
  /** kWh facturados: el consumo redondeado a un entero, como en un recibo real. */
  kwh: number;
  tramo: Tramo;
  cargoFijo: number;
  /** Precio de la energía antes del FOSE, en soles por kWh. */
  precio: number;
  /** kWh × precio. */
  energia: number;
  /** Reducción del FOSE (positiva; 0 si el consumo supera 140 kWh). */
  fose: number;
  subtotal: number;
  igv: number;
  total: number;
  /** Total entre kWh facturados. */
  porKwh: number;
}

/** Redondeo a céntimos, como cada línea de un recibo. */
export const aCentimos = (soles: number): number =>
  Math.round((soles + Number.EPSILON) * 100) / 100;

export function tramoDe(kwh: number): Tramo {
  if (kwh <= 30) return '0-30';
  if (kwh <= LIMITE_FOSE_KWH) return '31-140';
  return 'mas-140';
}

/** Importe de la energía según el pliego publicado (con el FOSE ya aplicado), en soles. */
export function energiaSegunPliego(kwh: number): number {
  const p = PLIEGO.hasta140;
  switch (tramoDe(kwh)) {
    case '0-30':
      return (kwh * p.energia0a30) / 100;
    case '31-140':
      return p.primeros30 + ((kwh - 30) * p.exceso30) / 100;
    default:
      return (kwh * PLIEGO.mas140.energia) / 100;
  }
}

/** Recibo del mes para un consumo en kWh (se factura el consumo redondeado). */
export function calcularRecibo(consumo: number): Recibo {
  const kwh = Math.max(0, Math.round(consumo));
  const tramo = tramoDe(kwh);
  const conFose = tramo !== 'mas-140';
  const cargoFijo = conFose ? PLIEGO.hasta140.cargoFijo : PLIEGO.mas140.cargoFijo;
  const precio = (conFose ? PLIEGO.hasta140.exceso30 : PLIEGO.mas140.energia) / 100;
  const energia = aCentimos(kwh * precio);
  // Ley 31429, sector urbano: 30 % de la energía hasta 30 kWh; 9 kWh de 31 a 140 kWh.
  const fose =
    tramo === '0-30'
      ? aCentimos(FOSE_HASTA_30 * energia)
      : tramo === '31-140'
        ? aCentimos(FOSE_KWH_31_A_140 * precio)
        : 0;
  const subtotal = aCentimos(cargoFijo + energia - fose);
  const igv = aCentimos(subtotal * IGV);
  const total = aCentimos(subtotal + igv);
  return {
    consumo,
    kwh,
    tramo,
    cargoFijo,
    precio,
    energia,
    fose,
    subtotal,
    igv,
    total,
    porKwh: kwh > 0 ? total / kwh : 0,
  };
}

/** «S/ 162,30». */
export const formatSoles = (soles: number): string => `S/ ${formatNumero(soles, 2)}`;

/** Texto corto del tramo del FOSE. */
export const TEXTO_TRAMO: Record<Tramo, string> = {
  '0-30': 'Hasta 30 kWh: con FOSE (30 % menos en la energía)',
  '31-140': 'De 31 a 140 kWh: con FOSE (9 kWh menos en la energía)',
  'mas-140': 'Más de 140 kWh: sin FOSE',
};
