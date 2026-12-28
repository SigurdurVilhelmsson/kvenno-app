import { useRef, useState } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  PracticeFrame,
  PredictionStep,
  Segments,
  Unbroken,
  type PracticeRun,
} from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { useItemTop } from '@shared/utils';

import {
  bondRight,
  PATTERNS,
  productOf,
  rightSwap,
  SKIPTI_TITLE,
  SWAP_HINT,
  SWAP_ITEMS,
  swapRight,
  swapSlip,
  whyOf,
  WHOSE_WATER,
} from '../data/skipti';
import type { Product, Reactant, Swap } from '../engine/substitute';
import { ReactionView, type MarkMode } from './ReactionView';
import {
  CountedSection,
  TeachingPage,
  usePerItem,
  verdictLines,
  type SectionProps,
} from './Section';
import { Words } from './Words';

/** Kjarnsækin skiptihvörf: which bond breaks, which atom comes instead, and what that makes. */
export function SkiptiScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={SKIPTI_TITLE}
      total={SWAP_ITEMS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneSwap run={run} />}
    </CountedSection>
  );
}

const ESTER: readonly [Reactant, Reactant] = [{ smiles: 'CC(=O)O' }, { smiles: 'OCCC' }];

function Opening({ onDone }: { onDone: () => void }) {
  const [predicted, setPredicted] = useState(false);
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
                fer með sitt par. Hann er kallaður <strong>farhópur</strong>. Góðir farhópar eru Cl,
                Br og I, og líka OH-hópur sýru þegar H⁺ eða hiti hjálpar til.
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

function ProductView({ product, compact }: { product: Product; compact?: boolean }) {
  return (
    <div data-product>
      <p className="text-center text-xs font-semibold text-warm-600">Myndefnin</p>
      <div className="flex flex-wrap items-center justify-center gap-x-2">
        <figure>
          <LineView mol={product.mol} label={product.name} dots={false} compact={compact} />
          <figcaption className="text-center text-sm font-semibold text-warm-800">
            {product.name}
          </figcaption>
        </figure>
        <span className="text-lg font-bold text-warm-700">
          + <span className="ml-1">{product.rest}</span>
        </span>
      </div>
    </div>
  );
}

const EMPTY: { mode: MarkMode; marks: Partial<Swap>; hint: boolean } = {
  mode: 'bond',
  marks: {},
  hint: false,
};

function OneSwap({ run }: { run: PracticeRun }) {
  const item = SWAP_ITEMS[run.index];
  const [{ mode, marks, hint }, change] = usePerItem(run.index, EMPTY);
  const [retries, setRetries] = useState(0);
  const viewRef = useRef<HTMLDivElement>(null);
  const { answered } = run;
  /** The answer may be shown: after a right one, or a second wrong one. */
  const out = answered && (run.isRight || run.showAnswer);
  const product = productOf(item);
  const both = marks.breaks !== undefined && marks.attacks !== undefined;

  return (
    <PracticeFrame
      itemKey={String(run.index)}
      answered={answered}
      retries={retries}
      retryFocus={() => viewRef.current}
      prompt={
        <div data-item={item.id}>
          <p className="text-lg font-bold leading-snug text-warm-800 phone:text-base phone:leading-snug">
            Hvaða tengi rofnar og hvaða atóm kemur í staðinn?
          </p>
          <p className="mt-1 text-sm text-warm-700">
            Merktu eitt tengi og eitt atóm. Myndefnið er {item.makes}.
          </p>
          {hint && !out && (
            <p
              className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
              data-hint
            >
              <Words text={SWAP_HINT} />
            </p>
          )}
        </div>
      }
      control={
        <div>
          {!answered && (
            <Segments
              label="Merktu"
              stacked
              columns={2}
              options={[
                { value: 'bond', text: `Tengi${marks.breaks ? ' ✓' : ''}` },
                { value: 'atom', text: `Atóm${marks.attacks ? ' ✓' : ''}` },
              ]}
              value={mode}
              onChoose={(next) => change({ mode: next })}
            />
          )}
          <div className="mt-2 flex min-h-32 items-center justify-center">
            <ReactionView
              rootRef={viewRef}
              reactants={item.reactants}
              marks={out ? rightSwap(item) : marks}
              mode={answered ? undefined : mode}
              onBond={(side, bond) =>
                change({
                  marks: { ...marks, breaks: { side, bond } },
                  mode: marks.attacks ? mode : 'atom',
                })
              }
              onAtom={(side, atom) => change({ marks: { ...marks, attacks: { side, atom } } })}
            />
          </div>
          {out && (
            <div className="mt-2 border-t border-warm-200 pt-2">
              <ProductView product={product} />
            </div>
          )}
        </div>
      }
      verdict={
        answered ? (
          <FeedbackPanel
            key={run.attempts}
            feedback={{
              isCorrect: run.isRight,
              explanation: (
                <Words
                  text={
                    out
                      ? verdictLines(!run.isRight && 'Rétt svar: merkt á myndinni.', whyOf(item))
                      : swapSlip(item, marks as Swap)
                  }
                />
              ),
            }}
            config={{ showExplanation: true }}
          />
        ) : null
      }
      actions={
        <PracticeActions
          run={run}
          onCheck={() => run.check(swapRight(item, marks as Swap))}
          onRetry={() => {
            // Back to the mark that has to change.
            change({ mode: bondRight(item, marks as Swap) ? 'atom' : 'bond' });
            run.retry();
            setRetries((n) => n + 1);
          }}
          onNext={run.next}
          canCheck={both}
          secondary={hint ? undefined : <HintButton onClick={() => change({ hint: true })} />}
        />
      }
    />
  );
}
