/**
 * A calculator for the lines the game prints, so a test can work a printed sum out again from
 * the numbers a student sees, not from the ones the code holds.
 */

const DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** `4,1 × 10⁻⁴ · (0,10 − x)²` as something JavaScript works out, with `x` given. */
function toCode(text: string): string {
  return text
    .replace(/[{}]/g, '')
    .replace(/,/g, '.')
    .replace(/−/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/√([\d.]+)/g, 'Math.sqrt($1)')
    .replace(/√\(/g, 'Math.sqrt(')
    .replace(/(\d)x/g, '$1*x')
    .replace(
      /(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,
      (_, minus: string, digits: string) =>
        `**(${minus ? '-' : ''}${[...digits].map((d) => DIGITS.indexOf(d)).join('')})`
    );
}

/** What a printed expression comes to. */
export function workOut(text: string, x = 0): number {
  const code = toCode(text);
  if (!/^[\d\s.()*/+\-x]*$/.test(code.replace(/Math\.sqrt/g, '')))
    throw new Error(`Not a sum: ${text}`);
  return new Function('x', `return ${code}`)(x) as number;
}

/** Half a unit in the last printed place, which is as close as a printed number is. */
export function halfUnit(text: string): number {
  const [mantissa, power] = text.replace(/[{}]/g, '').split('×');
  const decimals = mantissa.trim().split(',')[1]?.length ?? 0;
  return 0.5 * 10 ** -decimals * (power ? workOut(power) : 1);
}

/** The pieces of a line between its equals signs, without a leading name (`Q`, `Kp`, `Δn`, `T`). */
export function sides(line: string): string[] {
  return line
    .replace(/[{}]/g, '')
    .split('=')
    .map((part) => part.trim())
    .filter((part, i) => i > 0 || !/^(Q|K|Kc|Kp|Δn|T|x)$/.test(part));
}
