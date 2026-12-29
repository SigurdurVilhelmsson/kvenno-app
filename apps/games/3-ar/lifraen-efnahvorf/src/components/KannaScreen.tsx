import { useState } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  ResultScreen,
  SectionBar,
  Segments,
  useExploreOnward,
} from '@shared/components';
import { Words } from '@shared/components/Sections';
import { useItemTop, useScreenTop } from '@shared/utils';

import {
  KANNA_SUMMARY,
  KANNA_TITLE,
  MEETINGS,
  notHere,
  SEARCH_PAGE,
  WHERE_PROTON,
  WHICH_ATOM,
  type Meeting,
  type Prediction,
} from '../data/kanna';
import { moved } from '../data/scenes';
import { push, type Source } from '../engine/push';
import { sceneInWords } from '../engine/sceneWords';
import { ElectronScene } from './ElectronScene';

const PAGES = 3;
const meeting = (id: string) => MEETINGS.find((each) => each.id === id)!;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: where OH⁻ and H⁺ go in, two predictions, and then the search for the pair that makes
 * the new bond in four meetings. Kjarnsækinn and rafsækinn are named once all four are found.
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [page, setPage] = useState(0);
  const done = page >= PAGES;
  const cardRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen title={KANNA_TITLE} onMenu={onBack}>
        {KANNA_SUMMARY}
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
        {page === 0 && (
          <Predict key="kolefni" card={WHICH_ATOM} shown={meeting('brommetan')} onDone={next} />
        )}
        {page === 1 && (
          <Predict key="tvitengi" card={WHERE_PROTON} shown={meeting('eten')} onDone={next} />
        )}
        {page === 2 && <Search onDone={next} />}
      </div>
    </div>
  );
}

function Predict({
  card,
  shown,
  onDone,
}: {
  card: Prediction;
  shown: Meeting;
  onDone: () => void;
}) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">
            <Words text={card.setup} />
          </p>
          <div className="mt-3">
            <ElectronScene
              scene={shown.scene}
              arrows={revealed ? shown.arrows : []}
              label={sceneInWords(shown.scene)}
            />
          </div>
        </>
      )}
      question={card.question}
      options={card.options}
      outcome={card.outcome}
      explanation={<Words text={card.explanation} />}
      onDone={onDone}
    >
      <Outcome of={shown} />
    </PredictionStep>
  );
}

/** What the arrows made: the scene after them, under a word that says so. */
function Outcome({ of }: { of: Meeting }) {
  const after = moved(push(of.scene, of.arrows), of.after);
  return (
    <div>
      <p className="mb-1 text-center text-xs font-semibold text-warm-600">Eftir hvarfið</p>
      <ElectronScene scene={after} label={sceneInWords(after)} />
    </div>
  );
}

const sameSource = (one: Source, other: Source) => JSON.stringify(one) === JSON.stringify(other);

function Search({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useState(MEETINGS[0].id);
  const [pressed, setPressed] = useState<Readonly<Record<string, Source>>>({});
  const found = (one: Meeting) =>
    pressed[one.id] !== undefined && sameSource(pressed[one.id], one.from);
  const all = MEETINGS.every(found);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(all, false);

  const shown = meeting(at);
  const isFound = found(shown);
  const last = pressed[at];
  const press = (source: Source) => {
    if (!isFound) setPressed((now) => ({ ...now, [at]: source }));
  };
  return (
    <ExplorePage
      heading={SEARCH_PAGE.heading}
      body={SEARCH_PAGE.body}
      view={
        <div ref={viewRef}>
          <Segments
            label="Efnin sem mætast"
            stacked
            columns={2}
            options={MEETINGS.map((each) => ({
              value: each.id,
              text: found(each) ? `${each.text} ✓` : each.text,
            }))}
            value={at}
            onChoose={setAt}
          />
          <div className="mt-3 flex min-h-48 items-center justify-center" data-meeting={at}>
            <ElectronScene
              key={at}
              scene={shown.scene}
              label={isFound ? sceneInWords(shown.scene) : 'Ýttu á staðinn sem gefur parið'}
              arrows={isFound ? shown.arrows : []}
              picked={isFound ? null : last}
              onAtom={(atom) => press({ atom })}
              onBond={(bond) => press({ bond })}
            />
          </div>
        </div>
      }
    >
      <p className="mt-3 min-h-10 text-sm text-warm-800 phone:mt-2" aria-live="polite" data-finding>
        <Words text={isFound ? shown.finding : last ? notHere(shown.scene, last) : ''} />
      </p>
      {all && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={SEARCH_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
