import { Powers } from '@shared/components';

/** A number with its unit, or with its power of ten: cut at a line's end it is hard to read. */
const QUANTITY =
  /([−±]?\d[\d,]*(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?(?: (?:M|%|mL|L|mmól|mól)(?![\p{L}/])|(?<=[⁰¹²³⁴⁵⁶⁷⁸⁹])))/u;

const BASE_CONSTANT = /\bK([bw])\b/;

/**
 * A sentence of the game's data as it is printed: `Kb` and `Kw` with the letter lowered, as Kₐ
 * is (Unicode has no lowered b or w to write in the data), powers raised (`Powers`), and a
 * number on one line with its unit.
 */
export function Symbols({ text }: { text: string }) {
  // Each split leaves what it looks for at the odd places.
  return (
    <>
      {text.split(QUANTITY).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          part.split(BASE_CONSTANT).map((piece, j) =>
            j % 2 === 1 ? (
              <span key={`${i}-${j}`}>
                K<sub>{piece}</sub>
              </span>
            ) : (
              <Powers key={`${i}-${j}`} text={piece} />
            )
          )
        )
      )}
    </>
  );
}
