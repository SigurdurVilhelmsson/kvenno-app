import { Fragment } from 'react';
import type { ReactNode } from 'react';

/**
 * A power written as `^(…)` or `^m` in the data, raised. A student does not read a caret, and
 * Unicode has no raised `Ea/RT`, so the data keeps the plain form and the screen raises it.
 */
export function withPowers(text: string): ReactNode[] {
  return text
    .split(/(\^\([^)]*\)|\^[a-z])/)
    .map((part, i) =>
      part.startsWith('^') ? (
        <sup key={i}>{part.replace(/^\^\(?|\)$/g, '')}</sup>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      )
    );
}

/**
 * Wrap every space-separated token that carries a square bracket in a no-wrap span, and raise
 * its powers.
 *
 * Unicode allows a line break between a closing and an opening bracket, so on a phone a rate
 * law such as `k[NO][Br₂]` was split as `k[NO]` / `[Br₂]` — one formula across two lines.
 * Holding each bracketed token together fixes that; everything else, including the spaces
 * around `=` and `→`, still wraps as before. A power with spaces in it (`e^(−k × t)`) is one
 * token.
 */
export function keepFormulasWhole(text: string): ReactNode[] {
  return text.split(/((?:\^\([^)]*\)|\S)+)/).map((part, i) =>
    /[[\]^]/.test(part) ? (
      <span key={i} className="whitespace-nowrap">
        {withPowers(part)}
      </span>
    ) : (
      part
    )
  );
}
