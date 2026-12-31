import { formatDecimal } from '../../utils';
import { rounded, tableMolarMass } from '../../utils/labNumbers';

/** A number as the model answer prints it. The next step is worked out from `value`, never more. */
export interface PrintedNumber {
  value: number;
  text: string;
}

/** To a number of decimals. */
export const toDecimals = (value: number, decimals: number): PrintedNumber => {
  const kept = rounded(value, decimals);
  return { value: kept, text: formatDecimal(kept, decimals) };
};

/** To three significant figures (or another number of them), a trailing zero kept. */
export const toFigures = (value: number, figures = 3): PrintedNumber => {
  // The exponent is read off the rounded number: 9,996 is 10,0, not 10,00.
  const size = Math.floor(Math.log10(Math.abs(Number(value.toPrecision(figures)))));
  return toDecimals(value, Math.max(0, figures - 1 - size));
};

/** A molar mass added up from the class's table, in g/mól. */
export const molarMass = (formula: string): PrintedNumber => toDecimals(tableMolarMass(formula), 2);
