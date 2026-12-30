import { type ReactNode } from 'react';

import { SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { SHEET } from '../data/reglublad';
import { Reglublad, ReglubladTafla } from './Reglublad';
import { LADDER_STEPS, SkiljaLadder } from './SkiljaLadder';

/**
 * Part 1: from what the bench showed, to the rule, to the equation.
 *
 *  1. **Reglublaðið** (`Reglublad.tsx`): the student writes the solubility
 *     rules from the salts of the bench's glasses, one family at a time.
 *  2. The sheet is set beside the book's table, which says the same and more.
 *  3. **Þrjár jöfnur, ein saga** (`SkiljaLadder.tsx`): one reaction written as
 *     a molecular, a complete ionic and a net ionic equation.
 *
 * Kanna ends on a glass whose outcome could not be called from the glasses
 * before it; the rules are what answers it, so they come first here and the
 * student builds them before reading them. Nothing in part 1 is counted: a
 * rule is committed only when it is right, so the phase ends `Lokið`.
 *
 * One `SectionBar` runs over all three parts: this file holds it, and each part
 * places it at the top of its own frame, at the page it is on.
 */

/** How many pages part 1 is: the rules, the table beside them, the three equations. */
export const SKILJA_PAGES = SHEET.length + 1 + LADDER_STEPS;

/** Part 1's bar at one of its pages, counted from 1. */
export const skiljaBar =
  (onBack: () => void) =>
  (page: number): ReactNode => (
    <SectionBar
      title="1. Leysnireglur og jónajöfnur"
      onBack={onBack}
      position={{ current: page, total: SKILJA_PAGES }}
    />
  );

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

type Part = 'reglur' | 'tafla' | 'jofnur';

export function SkiljaScreen({ onComplete, onBack }: Props) {
  const [part, setPart] = useKept<Part>('SkiljaScreen.part', 'reglur');
  // Each part replaces the page: it opens at its top, with focus on its heading.
  useScreenTop(part, { anyWidth: true });

  const bar = skiljaBar(onBack);

  if (part === 'reglur') {
    return <Reglublad bar={bar} first={1} onDone={() => setPart('tafla')} />;
  }
  if (part === 'tafla') {
    return <ReglubladTafla bar={bar} first={SHEET.length + 1} onNext={() => setPart('jofnur')} />;
  }
  return <SkiljaLadder bar={bar} first={SHEET.length + 2} onComplete={onComplete} />;
}
