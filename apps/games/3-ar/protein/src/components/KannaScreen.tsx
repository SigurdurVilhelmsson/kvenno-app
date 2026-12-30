import { useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  ResultScreen,
  SectionBar,
  useExploreOnward,
} from '@shared/components';
import { RuleQuestion, Words } from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  BEADS,
  FOLD,
  GOAL,
  KANNA_TITLE,
  MEMBRANE,
  ONE_WAY,
  PATCH,
  STUCK_AFTER,
  SUMMARY,
} from '../data/kanna';
import { bend, facingWater, straight, type Chain } from '../engine/fold';
import { FoldView } from './FoldView';
import { BEAD_KEY, InWater, MembraneView, PatchView } from './pictures';

const PAGES = 3;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: a model chain folded until its non-polar beads are out of the water, then the same chain
 * in a membrane, and one with a non-polar patch on its outside.
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [page, setPage] = useKept('KannaScreen.page', 0);
  const done = page >= PAGES;
  const cardRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen title={KANNA_TITLE} onMenu={onBack}>
        {SUMMARY}
      </ResultScreen>
    );
  }
  const next = () => {
    if (page === PAGES - 1) onComplete();
    setPage((n) => n + 1);
  };
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={KANNA_TITLE}
        onBack={onBack}
        position={{ current: page + 1, total: PAGES }}
      />
      <div ref={cardRef}>
        {page === 0 && <Fold onDone={next} />}
        {page === 1 && <Membrane onDone={next} />}
        {page === 2 && <Patch onDone={next} />}
      </div>
    </div>
  );
}

const START = straight(BEADS.length);
const OTHER =
  'inline-flex min-h-11 items-center rounded-lg border-2 border-warm-300 px-3 text-sm font-semibold text-warm-800 hover:border-kvenno-orange disabled:opacity-50';

function Fold({ onDone }: { onDone: () => void }) {
  const [chain, setChain] = useKept<Chain>('Fold.chain', START);
  const [turns, setTurns] = useKept('Fold.turns', 0);
  const facing = facingWater(chain, BEADS);
  const [reached, setReached] = useKept('Fold.reached', false);
  const [found, setFound] = useKept('Fold.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(reached, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));
  const lay = (next: Chain) => {
    setChain(next);
    if (facingWater(next, BEADS) <= GOAL) setReached(true);
  };

  return (
    <ExplorePage
      heading={FOLD.heading}
      body={FOLD.body}
      view={
        <div ref={viewRef}>
          <FoldView
            chain={chain}
            beads={BEADS}
            facing={facing}
            onBend={(bead) => {
              setTurns(turns + 1);
              lay(bend(chain, bead));
            }}
          />
          <div className="mt-1">{BEAD_KEY}</div>
          <div className="mt-2 flex min-h-11 flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <p className="text-warm-800" aria-live="polite" data-facing={facing}>
              Gular hliðar sem snúa að vatni:{' '}
              <strong className="text-lg tabular-nums">{facing}</strong>
            </p>
            <button
              type="button"
              className={OTHER}
              disabled={JSON.stringify(chain) === JSON.stringify(START)}
              onClick={() => setChain(START)}
            >
              Rétta úr keðjunni
            </button>
            {!reached && turns >= STUCK_AFTER && (
              <button
                type="button"
                className={OTHER}
                onClick={() => lay(ONE_WAY.reduce<Chain>(bend, START))}
              >
                Sýna eina leið
              </button>
            )}
          </div>
          <p className="mt-1 text-center text-xs text-warm-600">{FOLD.model}</p>
        </div>
      }
    >
      {reached && (
        <RuleQuestion
          boxRef={questionRef}
          question={FOLD.question}
          rules={FOLD.rules}
          found={found}
          onFound={() => setFound(true)}
        />
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={FOLD.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function Membrane({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">{MEMBRANE.setup}</p>
          <div className="mx-auto mt-2 grid max-w-md grid-cols-[1fr_3fr] items-end gap-2 text-center text-xs text-warm-600">
            <figure>
              <InWater />
              <figcaption>í vatni</figcaption>
            </figure>
            <figure>
              <MembraneView asked={!revealed} />
              <figcaption>í himnu</figcaption>
            </figure>
          </div>
        </>
      )}
      question={MEMBRANE.question}
      options={MEMBRANE.options}
      outcome={MEMBRANE.outcome}
      explanation={MEMBRANE.explanation}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}

function Patch({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">{PATCH.setup}</p>
          <div className="mt-2">
            <PatchView asked={!revealed} />
          </div>
        </>
      )}
      question={PATCH.question}
      options={PATCH.options}
      outcome={PATCH.outcome}
      explanation={PATCH.explanation}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}
