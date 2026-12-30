import { InfoBox, PredictionStep, Unbroken } from '@shared/components';
import {
  anyTask,
  CountedSection,
  OneTask,
  type SectionProps,
  TeachingPage,
  Words,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import { PATTERNS, productOf, SKIPTI_TITLE, SWAP_ITEMS, WHOSE_WATER } from '../data/skipti';
import type { Reactant } from '../engine/substitute';
import { ReactionView } from './ReactionView';
import { ProductView, swapTask } from './swapTask';

const TASKS = SWAP_ITEMS.map((item) => anyTask(swapTask(item)));

/** Kjarnsækin skiptihvörf: which bond breaks, which atom comes instead, and what that makes. */
export function SkiptiScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={SKIPTI_TITLE}
      total={SWAP_ITEMS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

const ESTER: readonly [Reactant, Reactant] = [{ smiles: 'CC(=O)O' }, { smiles: 'OCCC' }];

function Opening({ onDone }: { onDone: () => void }) {
  const [predicted, setPredicted] = useKept('Opening.predicted', false);
  const topRef = useItemTop<HTMLDivElement>(predicted, { gap: 0 });
  return (
    <div ref={topRef}>
      {predicted ? (
        <TeachingPage
          heading="Einn hópur fer, annar kemur"
          onStart={onDone}
          words={
            <>
              <p>
                Kjarnsækið efni gefur par í nýtt tengi við δ+ kolefni. Hópurinn sem var þar fyrir
                fer með parið úr tenginu. Hann er kallaður <strong>farhópur</strong>. Góðir farhópar
                eru Cl, Br og I, og líka OH-hópur sýru þegar H⁺ eða hiti hjálpar til.
              </p>
              <InfoBox kind="remember">
                Eitt tengi rofnar og eitt myndast á sama kolefni. Kolefniskeðjan sjálf breytist
                ekki.
              </InfoBox>
            </>
          }
          beside={
            <InfoBox heading="Fimm hvörf, sama mynstur">
              <ul className="divide-y divide-warm-200">
                {PATTERNS.map(({ equation, note }) => (
                  <li key={equation} className="py-1.5">
                    <span className="font-semibold text-warm-800">
                      <Unbroken text={equation} />
                    </span>
                    <span className="block text-xs text-warm-600">{note}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-warm-600">
                R og R′ standa fyrir kolefniskeðjur. CO er kolefni með tvítengi við súrefni.
              </p>
            </InfoBox>
          }
        />
      ) : (
        <PredictionStep
          setup={(revealed) => (
            <>
              <p className="text-sm text-warm-700">
                <Words text={WHOSE_WATER.setup} />
              </p>
              <div className="mt-2">
                <ReactionView
                  compact
                  reactants={ESTER}
                  marks={
                    revealed ? { breaks: { side: 0, bond: 2 }, attacks: { side: 1, atom: 0 } } : {}
                  }
                />
              </div>
            </>
          )}
          question={WHOSE_WATER.question}
          options={WHOSE_WATER.options.map(({ id, label }) => ({
            id,
            label: <Words text={label} />,
          }))}
          outcome={WHOSE_WATER.outcome}
          explanation={<Words text={WHOSE_WATER.explanation} />}
          onDone={() => setPredicted(true)}
        >
          <ProductView
            compact
            product={productOf(SWAP_ITEMS.find(({ id }) => id === 'etansyra')!)}
          />
        </PredictionStep>
      )}
    </div>
  );
}
