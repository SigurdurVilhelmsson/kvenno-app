import { printDecimal } from '@shared/utils';

/**
 * A ΔH for a diagram label, with its sign and one decimal: `−787,0`, `+277,6`. The cards print
 * one decimal too, so a number on a drawing is written as it is on the card it stands for.
 *
 * The diagrams once printed `toFixed(0)`, so a staircase showed −858 and a total of −1367
 * beside a card that said −1366,8 (year-2 audit, 2026-11-15).
 */
export function kjLabel(value: number): string {
  return `${value > 0 ? '+' : ''}${printDecimal(value, 1)}`;
}
