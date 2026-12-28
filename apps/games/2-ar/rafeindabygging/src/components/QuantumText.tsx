import { Fragment, type ReactNode } from 'react';

/**
 * The aukaskammtatala's letter, in a serif italic as the book prints it. In the page's own
 * letters it cannot be told from a capital i or the number one, and `l = 1` is what part 1 is
 * about (clarity review, 2026-12-26).
 */
export function L() {
  return <i className="font-serif">l</i>;
}

/** An l that stands alone is the quantum number: no Icelandic word is one letter l. */
const ALONE = /(?<![\p{L}\d])l(?![\p{L}\d])/u;

/** A sentence with every such l set in italic. */
export function quantumText(text: string): ReactNode {
  return text.split(ALONE).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <L />}
      {part}
    </Fragment>
  ));
}

/** A configuration or a sum inside a sentence, which a line may not break: `[Ar] 4s² 3d⁷`. */
export function Config({ children }: { children: string }) {
  return <span className="whitespace-nowrap">{children}</span>;
}
