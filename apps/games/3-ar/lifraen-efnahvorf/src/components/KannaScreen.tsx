import { useRef } from 'react';

import {
  EquationText,
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  ResultScreen,
  SectionBar,
  useExploreOnward,
} from '@shared/components';
import { RuleQuestion, Words } from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useIsPhone, useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import {
  bothNames,
  HYDROXIDE_MEETS_BROMOMETHANE,
  KANNA_SUMMARY,
  KANNA_TITLE,
  meet,
  PROTON_MEETS_ETHENE,
  SEARCH_PAGE,
  substance,
  SUBSTANCES,
  WHERE_PROTON,
  WHICH_ATOM,
  type Prediction,
  type Shown,
} from '../data/kanna';
import { moved } from '../data/scenes';
import { push } from '../engine/push';
import { boundsOf } from '../engine/sceneLayout';
import { sceneInWords } from '../engine/sceneWords';
import { ElectronScene } from './ElectronScene';

const PAGES = 3;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: where OH⁻ and H⁺ go in, two predictions, and then a search. Six substances meet two at a
 * time, and once each has reacted with some other the student says what it takes. Kjarnsækið and
 * rafsækið are named only then.
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [page, setPage] = useKept('KannaScreen.page', 0);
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
          <Predict
            key="kolefni"
            card={WHICH_ATOM}
            shown={HYDROXIDE_MEETS_BROMOMETHANE}
            onDone={next}
          />
        )}
        {page === 1 && (
          <Predict key="tvitengi" card={WHERE_PROTON} shown={PROTON_MEETS_ETHENE} onDone={next} />
        )}
        {page === 2 && <Search onDone={next} />}
      </div>
    </div>
  );
}

function Predict({ card, shown, onDone }: { card: Prediction; shown: Shown; onDone: () => void }) {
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
function Outcome({ of }: { of: Shown }) {
  const after = moved(push(of.scene, of.arrows), of.after);
  return (
    <div>
      <p className="mb-1 text-center text-xs font-semibold text-warm-600">Eftir hvarfið</p>
      <ElectronScene scene={after} label={sceneInWords(after)} />
    </div>
  );
}

/** A picture no wider than the narrowest phone's page. */
const NARROW = 300;

function Search({ onDone }: { onDone: () => void }) {
  const [picked, setPicked] = useKept<readonly string[]>('Search.picked', []);
  /** Every two that have met, each under the names of both. */
  const [tried, setTried] = useKept<readonly (readonly [string, string])[]>('Search.tried', []);
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const pictureRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const phone = useIsPhone();

  const reacts = ([one, other]: readonly [string, string]) =>
    meet(one, other).equation !== undefined;
  const hasReacted = (id: string) => tried.some((pair) => pair.includes(id) && reacts(pair));
  const all = SUBSTANCES.every(({ id }) => hasReacted(id));
  useRevealAfterCommit(all, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, pictureRef.current, questionRef.current],
    focus: null,
  }));

  const press = (id: string) => {
    // With two on screen any button begins the next two, one of theirs as well.
    if (picked.length !== 1) return setPicked([id]);
    const [first] = picked;
    if (first === id) return setPicked([]);
    setPicked([first, id]);
    if (!tried.some((pair) => pair.includes(first) && pair.includes(id)))
      setTried([...tried, [first, id]]);
  };

  const meeting = picked.length === 2 ? meet(picked[0], picked[1]) : null;
  const alone = picked.length === 1 ? substance(picked[0]) : null;
  const scene = meeting?.scene ?? alone?.scene;
  return (
    <ExplorePage
      heading={SEARCH_PAGE.heading}
      body={SEARCH_PAGE.body}
      view={
        <div ref={viewRef}>
          <div role="group" aria-label="Efnin sex" className="grid grid-cols-3 gap-1.5">
            {SUBSTANCES.map(({ id, text }) => (
              <button
                key={id}
                type="button"
                aria-pressed={picked.includes(id)}
                onClick={() => press(id)}
                className={`min-h-11 whitespace-nowrap rounded-lg border-2 px-0.5 text-sm font-semibold transition-colors ${
                  picked.includes(id)
                    ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                    : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                }`}
              >
                {text}
                {hasReacted(id) && (
                  <>
                    <span aria-hidden="true"> ✓</span>
                    <span className="sr-only">, hefur hvarfast</span>
                  </>
                )}
              </button>
            ))}
          </div>
          <div
            ref={pictureRef}
            className="mt-2 flex h-48 items-center justify-center"
            data-meeting={picked.join(' ')}
          >
            {scene ? (
              <ElectronScene
                key={picked.join(' ')}
                scene={scene}
                arrows={meeting?.arrows}
                partial={meeting?.partial ?? alone?.partial}
                label={sceneInWords(scene)}
                scale={phone ? Math.min(1, NARROW / boundsOf(scene).width) : 1}
              />
            ) : (
              <p className="text-sm text-warm-600">Veldu fyrra efnið.</p>
            )}
          </div>
          <p className="min-h-10 text-center text-sm text-warm-800" aria-live="polite" data-finding>
            {alone && 'Veldu hitt efnið.'}
            {meeting?.finding}
            {meeting?.equation && (
              <span className="block font-semibold">
                <EquationText equation={meeting.equation} />
              </span>
            )}
          </p>
          <table className="mt-2 w-full table-fixed text-left text-sm">
            <caption className="sr-only">Efni sem þú hefur látið mætast</caption>
            <thead>
              <tr className="text-xs text-warm-700">
                <th scope="col" className="pb-1 font-semibold">
                  Hvarfast saman
                </th>
                <th scope="col" className="pb-1 font-semibold">
                  Hvarfast ekki
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="h-11 border-t border-warm-200 align-top text-warm-800">
                {[true, false].map((which) => (
                  <td key={String(which)} className="pt-1.5" data-met={which ? 'hvarf' : 'ekkert'}>
                    {tried
                      .filter((pair) => reacts(pair) === which)
                      .map((pair) => (
                        <span key={pair.join(' ')} className="block">
                          {bothNames(...pair)}
                        </span>
                      ))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      }
    >
      {all && (
        <RuleQuestion
          boxRef={questionRef}
          question={SEARCH_PAGE.question}
          rules={SEARCH_PAGE.rules}
          found={found}
          onFound={() => setFound(true)}
        />
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={SEARCH_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
