import type { ReactNode } from 'react';

import { BLOCK_PAINT } from '@shared/components';
import { capitalName, elementAt } from '@shared/data/periodic-table';
import { BLOCKS, subshellName, subshellText, type Subshell } from '@shared/engine/electrons';

import {
  atomConfig,
  coreOf,
  isException,
  outerConfig,
  ownSubshell,
  regularForm,
} from '../engine/blokkir';

/**
 * A short form with each subshell in the colour of its block, the colours the table beside it
 * carries. `only` colours one of them: the one the last electron went into.
 */
export function PaintedForm({
  z,
  config = atomConfig(z),
  only,
}: {
  z: number;
  config?: readonly Subshell[];
  only?: string;
}) {
  const core = coreOf(z);
  return (
    <span className="whitespace-nowrap font-mono font-bold">
      {core && `[${core.symbol}] `}
      {outerConfig(z, config).map((s, i) => (
        <span key={subshellName(s)}>
          {i > 0 && ' '}
          <span
            className={
              only === undefined || only === subshellName(s)
                ? `rounded border px-0.5 ${BLOCK_PAINT[BLOCKS[s.l]]}`
                : ''
            }
          >
            {subshellText(s)}
          </span>
        </span>
      ))}
    </span>
  );
}

/** The element the walk stands on: who it is, its configuration and where its last electron went. */
export function WalkCard({ z }: { z: number }) {
  const element = elementAt(z);
  const own = ownSubshell(z);
  return (
    <div
      aria-live="polite"
      data-walk-card
      className="rounded-lg border-2 border-warm-200 bg-warm-50 px-3 py-2 text-center text-sm text-warm-700 phone:py-1"
    >
      <p>
        <strong className="text-warm-800">
          {capitalName(element)} ({element.symbol})
        </strong>
        , sætistala {z}
      </p>
      <p className="mt-0.5 text-lg text-warm-800 phone:text-base">
        <PaintedForm z={z} only={own} />
      </p>
      <p className="mt-0.5">
        {isException(z) ? (
          <>
            Undantekning: reglan gæfi{' '}
            <span className="whitespace-nowrap font-mono">{regularForm(z)}</span>
          </>
        ) : (
          <>
            Síðasta rafeindin fór í <strong>{own}</strong>.
          </>
        )}
      </p>
    </div>
  );
}

/** A small line under the table, on both opening pages. */
export function TableNote({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-center text-xs text-warm-600">{children}</p>;
}
