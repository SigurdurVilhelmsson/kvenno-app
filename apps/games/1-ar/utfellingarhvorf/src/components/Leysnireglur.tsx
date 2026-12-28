import { SOLUBILITY_RULES } from '../data/ions';

/** Hg₂²⁺ is in the book's exceptions and in no glass of this game, so nothing else says what it is. */
export const MERCURY_ION =
  'Hg₂²⁺ er kvikasilfur(I)jón: tvö kvikasilfursatóm saman með hleðsluna 2+.';

/**
 * The book's solubility table, closed until it is wanted. It stands under every screen that asks
 * the student to use the rules (part 1's equations, part 3, Hvað er í glösunum?), under one name and
 * in one form. Part 2 has none: there the rules are the answers.
 */
export function Leysnireglur({ className = '' }: { className?: string }) {
  return (
    <details
      className={`rounded-lg border border-warm-200 bg-white p-4 phone:p-3 ${className}`}
      data-leysnireglur
    >
      <summary className="cursor-pointer font-semibold text-warm-800 pointer-coarse:-my-2.5 pointer-coarse:py-2.5">
        Leysnireglurnar
      </summary>
      <ul className="mt-3 space-y-2 text-sm text-warm-700">
        {SOLUBILITY_RULES.map((rule) => (
          <li key={rule.id} className="border-l-4 border-warm-200 pl-3">
            <span className={rule.soluble ? 'text-sky-800' : 'text-amber-800'}>{rule.text}</span>{' '}
            <span className="text-warm-600">{rule.exceptionText}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-warm-600">{MERCURY_ION}</p>
    </details>
  );
}
