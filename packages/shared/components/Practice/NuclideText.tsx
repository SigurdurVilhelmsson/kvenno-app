import { Fragment } from 'react';

/** `²³⁸₉₂U` or `⁰₋₁e`: raised digits, lowered ones, and the symbol they belong to. */
const NUCLIDE = '[⁰¹²³⁴⁵⁶⁷⁸⁹]+[₋₊]?[₀-₉]+\\p{L}+';
/** `úran-238`, but not the locant of an organic name, `própan-2-ól`. */
const NAME = '\\p{L}{3,}-\\d+(?![-\\d])';
const EITHER = new RegExp(`(${NUCLIDE}|${NAME})`, 'u');
const PARTS = /^([^₋₊₀-₉]+)([₋₊₀-₉]+)(.+)$/;

/** There is a nuclide in it, written with its two numbers. */
export const hasNuclide = (text: string): boolean => new RegExp(NUCLIDE, 'u').test(text);

/**
 * A sentence with nuclides in it, printed as a book prints them: the mass number over the atomic
 * number, both before the symbol. They are the raised and lowered digits of Unicode, laid over
 * each other and moved a little apart, so a screen reader or a test reads the characters as they
 * are written. A name, `úran-238`, is not broken at its hyphen. Other text comes back as it is.
 */
export function NuclideText({ text }: { text: string }) {
  const parts = text.split(EITHER);
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) => {
        // The split leaves the nuclides and the names at the odd places.
        if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
        const nuclide = PARTS.exec(part);
        if (!nuclide) {
          return (
            <span key={index} className="whitespace-nowrap">
              {part}
            </span>
          );
        }
        const [, mass, charge, symbol] = nuclide;
        return (
          <span key={index} className="whitespace-nowrap" data-nuclide>
            <span className="inline-grid justify-items-end">
              <span className="col-start-1 row-start-1 -translate-y-[0.2em]">{mass}</span>
              <span className="col-start-1 row-start-1 translate-y-[0.17em]">{charge}</span>
            </span>
            {symbol}
          </span>
        );
      })}
    </>
  );
}
