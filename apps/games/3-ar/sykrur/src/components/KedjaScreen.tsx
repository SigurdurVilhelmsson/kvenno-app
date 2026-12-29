import { InfoBox } from '@shared/components';
import {
  anyTask,
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';

import { CHAIN_ITEMS, classInWords, KEDJA_TITLE, SIZE_NAMES } from '../data/kedja';
import { GLUCOSE } from '../data/sugars';
import { ChainFigure, classTask } from './tasks';

const TASKS = CHAIN_ITEMS.map((item) => anyTask(classTask(item)));

/** Sykrur í keðju: aldose or ketose, how many carbons, D or L. */
export function KedjaScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={KEDJA_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Þrennt til að lesa úr keðjunni"
      onStart={onStart}
      words={
        <>
          <InfoBox heading="Gerðin: hvar er C=O?">
            <p>
              Sé C=O á enda keðjunnar er það aldehýð og sykran er <strong>aldósi</strong>. Sé það
              inni í keðjunni er það ketón og sykran er <strong>ketósi</strong>.
            </p>
          </InfoBox>
          <InfoBox heading="Fjöldi kolefna">
            <ul className="grid grid-cols-2 gap-x-4">
              {Object.entries(SIZE_NAMES).map(([count, name]) => (
                <li key={name}>
                  {count} kolefni: <strong>{name}</strong>
                </li>
              ))}
            </ul>
          </InfoBox>
          <InfoBox heading="D-mynd eða L-mynd">
            <p>
              Skoðaðu OH-hópinn á <strong>neðsta</strong> krossinum. Sé hann til hægri er þetta
              D-sykra en L-sykra ef hann er til vinstri. Nær allar sykrur í náttúrunni eru D.
            </p>
          </InfoBox>
        </>
      }
      beside={
        <InfoBox heading="Dæmi: glúkósi">
          <ChainFigure name="glúkósi" chain={GLUCOSE.chain} />
          <p className="mt-2">
            C=O er í CHO efst, kolefnin eru sex og OH á neðsta krossinum er til hægri. Glúkósi er{' '}
            {classInWords(GLUCOSE.chain)}
          </p>
        </InfoBox>
      }
    />
  );
}
