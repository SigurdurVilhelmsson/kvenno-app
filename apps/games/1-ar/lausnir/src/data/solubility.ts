import { formatDecimal } from '@shared/utils';

/**
 * Solubility in g per 100 g of water, at 0, 20, 40, 60, 80 and 100 °C.
 *
 * The two gases are quoted for the pure gas over the water at a total pressure of 1 atm, the water's
 * own vapour included, which is why both curves end at 0 where the water boils: gas solubility depends on the
 * pressure (Henry's law), so the figure is meaningless without that condition. They used to be
 * stored in g/L, the unit gas solubility is usually tabulated in, under a g/100 g axis label, and
 * every gas curve read ten times too high. A litre of water is 1000 g, so g/L ÷ 10 = g/100 g.
 */
export interface SolubilityData {
  compound: string;
  formula: string;
  type: 'solid' | 'gas';
  solubility: [number, number, number, number, number, number];
  /** Its curve, and its particles in Stig 2's beakers. */
  color: string;
}

export const SOLUBILITY_DATA: SolubilityData[] = [
  {
    compound: 'Kalíumnítrat',
    formula: 'KNO₃',
    type: 'solid',
    solubility: [13, 32, 64, 110, 169, 246],
    color: '#8b5cf6', // purple
  },
  {
    compound: 'Natríumklóríð',
    formula: 'NaCl',
    type: 'solid',
    solubility: [35.7, 36.0, 36.4, 37.1, 38.0, 39.2],
    color: '#3b82f6', // blue
  },
  {
    compound: 'Sykur',
    formula: 'C₁₂H₂₂O₁₁',
    type: 'solid',
    solubility: [179, 204, 238, 287, 362, 487],
    color: '#f59e0b', // amber
  },
  {
    compound: 'Kalsíumsúlfat',
    formula: 'CaSO₄',
    type: 'solid',
    solubility: [0.176, 0.209, 0.21, 0.193, 0.162, 0.114],
    color: '#64748b', // slate
  },
  {
    compound: 'Súrefni',
    formula: 'O₂',
    type: 'gas',
    solubility: [0.0069, 0.0044, 0.0031, 0.0023, 0.0018, 0.0],
    color: '#22c55e', // green
  },
  {
    compound: 'Koldíoxíð',
    formula: 'CO₂',
    type: 'gas',
    solubility: [0.335, 0.169, 0.097, 0.058, 0.036, 0.0],
    color: '#6b7280', // gray
  },
];

export const TEMPERATURES = [0, 20, 40, 60, 80, 100];

/**
 * Render a solubility figure with enough digits to be readable at both ends of
 * the range: sucrose reaches 487 g/100 g, oxygen sits at 0.0069. One decimal
 * throughout prints the gases as "0,0". Written with the decimal comma.
 */
export function formatSolubility(value: number): string {
  if (value === 0) return '0';
  if (value < 0.1) return formatDecimal(value, 4).replace(/0+$/, '');
  if (value < 10) return formatDecimal(value, 2).replace(/,?0+$/, '');
  if (value < 100) return formatDecimal(value, 1);
  return formatDecimal(value, 0);
}

/** The solubility at any temperature, on a straight line between the two figures around it. */
export function interpolateSolubility(data: SolubilityData, temp: number): number {
  if (temp <= 0) return data.solubility[0];
  if (temp >= 100) return data.solubility[5];
  const above = TEMPERATURES.findIndex((t) => t > temp);
  const [t1, t2] = [TEMPERATURES[above - 1], TEMPERATURES[above]];
  const [s1, s2] = [data.solubility[above - 1], data.solubility[above]];
  return s1 + ((s2 - s1) * (temp - t1)) / (t2 - t1);
}
