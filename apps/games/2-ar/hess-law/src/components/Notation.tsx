import { Fragment } from 'react';

/**
 * A text of the game's with its `ΔH°f` printed as the book prints it, the f lowered. The data
 * is plain strings, and Unicode has no lowered f, so the texts carry the letter on the line;
 * beside a formula that lowers it the two read as different symbols.
 */
export function Notation({ children }: { children: string }) {
  const parts = children.split('ΔH°f');
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <>
              ΔH°<sub>f</sub>
            </>
          )}
          {part}
        </Fragment>
      ))}
    </>
  );
}
