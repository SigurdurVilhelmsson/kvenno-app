import { Fragment } from 'react';

/** SN1 and SN2 as in the class's handout, the N as a subscript. */
const named = (word: string) =>
  word.split(/(SN[12])/).map((part, index) =>
    /^SN[12]$/.test(part) ? (
      <Fragment key={index}>
        S<sub>N</sub>
        {part[2]}
      </Fragment>
    ) : (
      part
    )
  );

/**
 * The game's running text. A line never ends inside a name or a formula with a hyphen or a
 * bond in it (`própan-1-ól`, `C–Br-tenginu`, `CH₃-hópi`), nor inside braces, which keep an
 * expression whole: `{hraði = k[R–Br]}`.
 */
export function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{[^}]*\}\S*|\s+)/).map((part, index) =>
        /^\{|\S[-–=]\S|SN[12]/.test(part) ? (
          <span key={index} className="whitespace-nowrap">
            {named(part.replace(/[{}]/g, ''))}
          </span>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        )
      )}
    </>
  );
}
