import { Fragment } from 'react';

/**
 * A word that a line may not end inside: one where a number meets a letter over a hyphen
 * (`própan-2-ól`, `(-1-en)`), an ending on its own (`-ól`), and a formula with a bond in it
 * (`(–COOH)`, `C–CO–C`), which came out as `(–` with `COOH)` under it on a phone.
 */
const WHOLE = /\p{L}-\d|\d-\p{L}|^\(?-\p{L}|–\p{L}/u;

/**
 * Running text with every such word in it kept on one line (Siggi, 2026-12-25). A browser
 * may end a line at any hyphen, so on a phone `própan-2-ól` came out as `própan-2-` with
 * `ól` on the next line. The words and the spaces between them are the text's own.
 */
export function WholeNames({ children }: { children: string }) {
  return (
    <>
      {children.split(/(\s+)/).map((word, index) =>
        WHOLE.test(word) ? (
          <span key={index} className="whitespace-nowrap">
            {word}
          </span>
        ) : (
          <Fragment key={index}>{word}</Fragment>
        )
      )}
    </>
  );
}
