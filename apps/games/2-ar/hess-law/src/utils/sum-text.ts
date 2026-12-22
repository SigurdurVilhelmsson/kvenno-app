import { formatCoefficient, formatTerms, type SumMismatch, type Term } from './equation-math';

/**
 * What Stig 2 says under a wrong verdict: the first thing in the summed equation that is
 * not as the target has it. It points at the sum, which is printed under it, and never
 * says which card to turn or scale.
 */
export function mismatchText(mismatch: SumMismatch): string {
  switch (mismatch.kind) {
    case 'wrong-side':
      return mismatch.standsOn === 'left'
        ? `${mismatch.formula} stendur vinstra megin við örina í samanlögðu jöfnunni en á að standa hægra megin.`
        : `${mismatch.formula} stendur hægra megin við örina í samanlögðu jöfnunni en á að standa vinstra megin.`;
    case 'extra':
      return `${mismatch.formula} stendur enn í samanlögðu jöfnunni en er ekki í markmiðsjöfnunni.`;
    case 'missing':
      return `${mismatch.formula} er í markmiðsjöfnunni en vantar í samanlögðu jöfnuna.`;
    case 'coefficient':
      return `Stuðullinn við ${mismatch.formula} er ${formatCoefficient(mismatch.got, true)} í samanlögðu jöfnunni en á að vera ${formatCoefficient(mismatch.want, true)}.`;
  }
}

/** „A, B og C“: a list as a sentence writes it. */
const listed = (items: string[]): string =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} og ${items[items.length - 1]}`;

/** What was struck from both sides, as a line under the summed equation. */
export function cancelledText(cancelled: Term[]): string {
  if (cancelled.length === 0) return 'Ekkert styttist út.';
  const items = cancelled.map((term) => formatTerms([term]));
  // The verb follows the number of things that cancel.
  return `${cancelled.length === 1 ? 'Styttist' : 'Styttast'} út: ${listed(items)}`;
}
