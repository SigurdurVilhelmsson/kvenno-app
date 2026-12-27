/**
 * A sentence as it is printed. The data holds plain strings, with two marks in them:
 *
 *  - `{√(1,3 × 10⁻⁵ · 0,25)}` is kept on one line: a written root or fraction;
 *  - `^{−2,18}` is an exponent. Superscript digits cannot write one with a decimal comma, and the
 *    sentences said `10 í veldinu −2,18` until 2026-12-27.
 *
 * A number and its unit, or its power of ten, stay on one line without a mark: on a phone
 * `3,0 × 10⁻⁴ M` was cut after the `3,0`, and `7,9 %` after the number.
 */
const PARTS =
  /(\^?\{[^}]*\}|[−+]?\d[\d,]*(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?(?: (?:M|%|mL|°C|mól)(?![\p{L}/])|(?<=[⁰¹²³⁴⁵⁶⁷⁸⁹])))/u;

export function Prose({ text }: { text: string }) {
  return (
    <>
      {text.split(PARTS).map((part, index) => {
        // The split leaves the parts it matched at the odd places.
        if (index % 2 === 0) return part;
        if (part.startsWith('^{')) return <sup key={index}>{part.slice(2, -1)}</sup>;
        return (
          <span key={index} className="whitespace-nowrap">
            {part.startsWith('{') ? part.slice(1, -1) : part}
          </span>
        );
      })}
    </>
  );
}

/** The same sentence as a screen reader or a test reads it: the marks taken out. */
export const proseText = (text: string) => text.replace(/\^?\{([^}]*)\}/g, '$1');
