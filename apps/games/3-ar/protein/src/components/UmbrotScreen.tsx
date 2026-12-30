import { InfoBox, PredictionStep } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import {
  EGG,
  HOLD_IDS,
  HOLDS,
  LEVEL_IDS,
  LEVELS,
  UMBROT_ITEMS,
  UMBROT_TITLE,
} from '../data/umbrot';
import { EggView, FourChains, LEVEL_PICTURES } from './pictures';
import { taskOf } from './tasks';

const TASKS = UMBROT_ITEMS.map(taskOf);

/** Umbrot og afmyndun: four levels of structure, what holds them, and what undoes them. */
export function UmbrotScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={UMBROT_TITLE}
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
      {page === 0 ? (
        <PredictionStep
          setup={(revealed) => (
            <>
              <p className="text-sm text-warm-700">{EGG.setup}</p>
              <div className="mt-2">
                <EggView boiled={revealed} />
              </div>
            </>
          )}
          question={EGG.question}
          options={EGG.options}
          outcome={EGG.outcome}
          explanation={EGG.explanation}
          onDone={() => setPage(1)}
        >
          {null}
        </PredictionStep>
      ) : (
        <Teaching onStart={onDone} />
      )}
    </div>
  );
}

const PICTURES = {
  ...LEVEL_PICTURES,
  fjorda: <FourChains label="Fjórar heilar keðjur, hver í sínum lit, sem liggja þétt saman." />,
};

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Fjögur stig byggingar"
      onStart={onStart}
      words={
        <>
          <p>
            Prótein er <strong>umbrotið</strong> þegar keðjan hefur lagst saman í þá lögun sem það
            vinnur í. Löguninni er lýst á fjórum stigum.
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {LEVEL_IDS.map((id) => (
              <div
                key={id}
                className="rounded-lg border border-warm-200 p-2 text-sm lg:grid lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-3"
              >
                {PICTURES[id]}
                <div className="mt-1 lg:mt-0">
                  <p className="font-bold text-warm-800">{LEVELS[id].name}</p>
                  <p className="text-warm-700">{LEVELS[id].words}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      }
      beside={
        <>
          <p>
            Fernt heldur hliðarkeðjum saman. Þegar það rofnar <strong>afmyndast</strong> próteinið:
            það raknar sundur og hættir að virka. Í líffræði er afmyndun líka kölluð eðlissvipting.
          </p>
          <ul className="space-y-2 text-sm">
            {HOLD_IDS.map((id) => (
              <li key={id} className="rounded-lg border border-warm-200 p-2">
                <span className="font-bold text-warm-800">{HOLDS[id].name}</span>
                <span className="block text-warm-700">{HOLDS[id].words}</span>
                <span className="block text-warm-700">
                  <span className="font-semibold">Rofnar við:</span> {HOLDS[id].breaks}
                </span>
              </li>
            ))}
          </ul>
          <InfoBox kind="remember">
            Peptíðtengin rofna ekki við afmyndun. Fyrsta stigs byggingin er því óbreytt.
          </InfoBox>
        </>
      }
    />
  );
}
