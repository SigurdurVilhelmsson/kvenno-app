import { CountedSection, OneTask, type SectionProps } from '@shared/components/Sections';

import { AEFING_TITLE, MIXED_ITEMS } from '../data/aefing';
import { taskOf } from './tasks';

const TASKS = MIXED_ITEMS.map(taskOf);

/** Frá amínósýru til próteins: everything the four parts teach, in mixed order. */
export function AefingScreen(props: SectionProps) {
  return (
    <CountedSection {...props} title={AEFING_TITLE} total={TASKS.length}>
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}
