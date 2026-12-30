import { InfoBox } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import { capital, GLU, LYS, pIOf, SER } from '../data/aminos';
import { HLEDSLA_ITEMS, HLEDSLA_TITLE, one, TEACH } from '../data/hledsla';
import { ChargeSearch } from './ChargeSearch';
import { StripView } from './pictures';
import { PkTable, spotsAt, taskOf } from './tasks';

const TASKS = HLEDSLA_ITEMS.map(taskOf);

/** Hleðsla og pH: how an amino acid's charge follows pH, and what is sorted by it. */
export function HledslaScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={HLEDSLA_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

function Opening({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useKept('Opening.page', 0);
  const topRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  return (
    <div ref={topRef}>
      {page === 0 ? <ChargeSearch onDone={() => setPage(1)} /> : <Teaching onStart={onDone} />}
    </div>
  );
}

const TAUGHT = [GLU, SER, LYS];
const TAUGHT_PH = 7;

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading={TEACH.heading}
      onStart={onStart}
      words={
        <>
          <p>{TEACH.pK}</p>
          <PkTable amino={GLU} />
          <p>
            Við pH 3 heldur amínhópur glútamínsýru H⁺ og hliðarkeðjan líka, en karboxýlhópurinn á
            stofninum hefur misst sitt.
          </p>
          <InfoBox kind="remember">{TEACH.pI}</InfoBox>
        </>
      }
      beside={
        <>
          <p>{TEACH.strip}</p>
          <div className="rounded-lg border border-warm-200 p-2">
            <p className="text-center text-sm font-bold text-warm-800">Rafdráttur við pH 7</p>
            <StripView spots={spotsAt(TAUGHT, TAUGHT_PH)} run />
            <ul className="text-center text-sm text-warm-700">
              {TAUGHT.map((amino) => (
                <li key={amino.id}>
                  {capital(amino.name)} ({amino.short}): pI {one(pIOf(amino))}
                </li>
              ))}
            </ul>
          </div>
          <p>
            Súrar amínósýrur hafa lágt pI, þær óhlöðnu pI á milli 5 og 6,3 og þær basísku hátt pI.
            Prótein hafa líka pI, sem fer eftir hliðarkeðjunum í þeim.
          </p>
        </>
      }
    />
  );
}
