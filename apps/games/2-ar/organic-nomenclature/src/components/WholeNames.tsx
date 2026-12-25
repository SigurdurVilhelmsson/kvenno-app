import { Fragment } from 'react';

/** A word in which a number meets a letter over a hyphen: `própan-2-ól`, `(-1-en)`. */
const NUMBERED_NAME = /\p{L}-\d|\d-\p{L}/u;

/**
 * Running text with every numbered name in it kept on one line (Siggi, 2026-12-25). A browser
 * may end a line at any hyphen, so on a phone `própan-2-ól` came out as `própan-2-` with
 * `ól` on the next line. The words and the spaces between them are the text's own.
 */
export function WholeNames({ children }: { children: string }) {
  return (
    <>
      {children.split(/(\s+)/).map((word, index) =>
        NUMBERED_NAME.test(word) ? (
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
