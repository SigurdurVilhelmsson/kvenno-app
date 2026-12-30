import { useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  ResultScreen,
  SectionBar,
  Segments,
  useExploreOnward,
} from '@shared/components';
import { RuleQuestion, Words } from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { degrees, OLEIC, STEARIC } from '../data/acids';
import {
  BUTTER,
  CARBONS,
  comparedBoth,
  FIRST,
  FRIDGE,
  KANNA_TITLE,
  OLIVE,
  ROOM,
  SEARCH,
  SUMMARY,
  withCarbons,
} from '../data/kanna';
import type { FattyAcid } from '../engine/fat';
import { MeltChart } from './MeltChart';
import { PackedView, ShareBars } from './pictures';
import { AcidFigure } from './tasks';

const PAGES = 3;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: which of two acids of the same length melts first, then what steers the melting point, and
 * what that makes of butter and olive oil.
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
        {page === 0 && <First onDone={next} />}
        {page === 1 && <Search onDone={next} />}
        {page === 2 && <Fridge onDone={next} />}
      </div>
    </div>
  );
}

const packedInWords = ({ name, double, melts }: FattyAcid) =>
  `${name}: ${double.length === 0 ? 'beinar keðjur þétt saman' : 'beygðar keðjur með bili á milli'}. Bræðslumark ${degrees(melts!)}.`;

function First({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">{FIRST.setup}</p>
          <div className="mx-auto mt-2 grid max-w-md grid-cols-2 gap-x-3">
            {[STEARIC, OLEIC].map((acid) =>
              revealed ? (
                <figure key={acid.id}>
                  <PackedView acid={acid} label={packedInWords(acid)} />
                  <figcaption className="text-center text-sm font-semibold text-warm-800">
                    {acid.name}, {degrees(acid.melts!)}
                  </figcaption>
                </figure>
              ) : (
                <AcidFigure key={acid.id} acid={acid} step={11} />
              )
            )}
          </div>
        </>
      )}
      question={FIRST.question}
      options={FIRST.options}
      outcome={FIRST.outcome}
      explanation={FIRST.explanation}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const [acid, setAcid] = useKept<FattyAcid | null>('Search.acid', null);
  const [seen, setSeen] = useKept<readonly FattyAcid[]>('Search.seen', []);
  const asked = comparedBoth(seen);
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(asked, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));
  const show = (next: FattyAcid) => {
    setAcid(next);
    if (!seen.some(({ id }) => id === next.id)) setSeen([...seen, next]);
  };
  const offered = acid ? withCarbons(acid.carbons) : [];

  return (
    <ExplorePage
      heading={SEARCH.heading}
      body={SEARCH.body}
      view={
        <div ref={viewRef}>
          <div>
            <div className="mx-auto flex max-w-md items-center gap-2">
              <div className="w-2/5 shrink-0">
                {acid ? (
                  <PackedView acid={acid} label={packedInWords(acid)} />
                ) : (
                  <p className="px-2 py-6 text-center text-sm text-warm-600">
                    Veldu fjölda kolefna.
                  </p>
                )}
              </div>
              <p className="min-h-16 text-sm text-warm-800" aria-live="polite" data-finding>
                {acid && (
                  <>
                    <strong className="block">
                      {acid.name[0].toUpperCase() + acid.name.slice(1)}
                    </strong>
                    Bræðslumark: <span className="whitespace-nowrap">{degrees(acid.melts!)}</span>
                    <br />
                    {acid.melts! > ROOM ? 'Föst við stofuhita' : 'Fljótandi við stofuhita'}
                  </>
                )}
              </p>
            </div>
            <div className="mx-auto mt-2 max-w-md space-y-2">
              <Segments
                label="Kolefni"
                options={CARBONS.map((value) => ({ value, text: value }))}
                columns={5}
                value={acid?.carbons ?? null}
                onChoose={(carbons) => show(withCarbons(carbons)[0])}
              />
              <Segments
                label="Tvítengi"
                options={[0, 1, 2, 3, 4].map((value) => ({
                  value,
                  text: value,
                  disabled: !offered.some(({ double }) => double.length === value),
                }))}
                columns={5}
                value={acid?.double.length ?? null}
                onChoose={(count) => show(offered.find(({ double }) => double.length === count)!)}
              />
            </div>
          </div>
          <div className="mt-2">
            <MeltChart seen={seen} current={acid} />
            <p className="text-center text-xs text-warm-600">
              Talan í punktinum er fjöldi tvítengja.
            </p>
          </div>
        </div>
      }
    >
      {asked && (
        <RuleQuestion
          boxRef={questionRef}
          question={SEARCH.question}
          rules={SEARCH.rules}
          found={found}
          onFound={() => setFound(true)}
        />
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={SEARCH.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function Fridge({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={<p className="text-sm text-warm-700">{FRIDGE.setup}</p>}
      question={FRIDGE.question}
      options={FRIDGE.options}
      outcome={FRIDGE.outcome}
      explanation={FRIDGE.explanation}
      onDone={onDone}
    >
      <ShareBars fats={[BUTTER, OLIVE]} />
    </PredictionStep>
  );
}
