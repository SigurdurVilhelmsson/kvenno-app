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
  ALIKE,
  ATOMS,
  KANNA_TITLE,
  SEARCH,
  SUMMARY,
  UNLIKE,
  type PairPrediction,
} from '../data/kanna';
import { bestPosition, formula, matches, matching, mirrored, type Groups } from '../engine/tetra';
import { PLAIN_BUTTON, TetraPair, TurnButtons, useTurning } from './TetraPair';

const PAGES = 3;
const CAPTIONS = ['Sameindin', 'Spegilmyndin'] as const;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: whether a molecule can be turned until it lies on its mirror image, predicted for one
 * that can and one that cannot, and then the search for what sets them apart.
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
        {page === 0 && <Predict key={ALIKE.id} card={ALIKE} onDone={next} />}
        {page === 1 && <Predict key={UNLIKE.id} card={UNLIKE} onDone={next} />}
        {page === 2 && <Search onDone={next} />}
      </div>
    </div>
  );
}

function Predict({ card, onDone }: { card: PairPrediction; onDone: () => void }) {
  const image = mirrored(card.groups);
  const best = bestPosition(card.groups, image);
  return (
    <PredictionStep
      setup={
        <>
          <p className="text-sm text-warm-700">{card.setup}</p>
          <div className="mt-3">
            <TetraPair one={card.groups} other={image} captions={CAPTIONS} mirror />
          </div>
        </>
      }
      question={card.question}
      options={card.options}
      outcome={card.outcome}
      explanation={card.explanation}
      onDone={onDone}
    >
      <TetraPair
        one={card.groups}
        other={best}
        captions={['Sameindin', 'Spegilmyndin snúin']}
        matched={matching(card.groups, best)}
      />
    </PredictionStep>
  );
}

/** What came of turning a molecule's mirror image. */
type Tried = Readonly<Record<string, 'saman' | 'aldrei'>>;
const SEEN: Tried = {
  [formula(ALIKE.groups)]: 'saman',
  [formula(UNLIKE.groups)]: 'aldrei',
};
const OWN = 2;

const onSamePlace = (count: number) =>
  count === 0
    ? 'Engin kúla er á sama stað.'
    : count === 1
      ? 'Ein kúla af fjórum er á sama stað.'
      : `${count} kúlur af 4 eru á sama stað.`;

function Search({ onDone }: { onDone: () => void }) {
  const [groups, setGroups] = useKept<Groups>('Search.groups', ALIKE.groups);
  const image = useTurning(mirrored(ALIKE.groups));
  const [tried, setTried] = useKept<Tried>('Search.tried', SEEN);
  const [allTried, setAllTried] = useKept('Search.allTried', false);

  const name = formula(groups);
  const count = matches(groups, image.groups);
  const together = count === groups.length;
  // Lying on each other is a finding however it came about, so it is written down at once.
  if (together && tried[name] === undefined) setTried({ ...tried, [name]: 'saman' });

  const enough = Object.keys(tried).length >= Object.keys(SEEN).length + OWN;
  const [asked, setAsked] = useKept('Search.asked', false);
  if (enough && !asked) setAsked(true);
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(asked, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));

  const change = (place: number) => {
    const at = ATOMS.indexOf(groups[place] as (typeof ATOMS)[number]);
    const next = groups.map((group, index) =>
      index === place ? ATOMS[(at + 1) % ATOMS.length] : group
    );
    setGroups(next);
    image.put(mirrored(next));
    setAllTried(false);
  };
  const tryAll = () => {
    const best = bestPosition(groups, image.groups);
    image.put(best);
    setAllTried(true);
    if (matches(groups, best) < groups.length) setTried({ ...tried, [name]: 'aldrei' });
  };
  const listed = (result: 'saman' | 'aldrei') =>
    Object.keys(tried)
      .filter((each) => tried[each] === result)
      .join(', ');

  return (
    <ExplorePage
      heading={SEARCH.heading}
      body={SEARCH.body}
      view={
        <div ref={viewRef}>
          <p className="text-center font-bold text-warm-800" data-formula>
            {name}
          </p>
          <TetraPair
            one={groups}
            other={image}
            captions={CAPTIONS}
            mirror
            matched={matching(groups, image.groups)}
            onBall={change}
            below={[
              <p key="press" className="mt-auto text-center text-xs text-warm-600">
                Ýttu á kúlu til að skipta um atóm.
              </p>,
              <TurnButtons key="turn" turning={image} onTurn={() => setAllTried(false)} />,
            ]}
          />
          <button type="button" className={`${PLAIN_BUTTON} mt-2 w-full`} onClick={tryAll}>
            Prófa allar 12 stöðurnar
          </button>
          <p className="mt-2 min-h-10 text-sm text-warm-800" aria-live="polite" data-finding>
            {together
              ? 'Allar kúlurnar eru á sama stað. Myndirnar falla saman.'
              : allTried
                ? `Engin af stöðunum 12 passar. Þegar best lætur: ${onSamePlace(count).toLowerCase()}`
                : onSamePlace(count)}
          </p>
          <table className="mt-1 w-full table-fixed text-left text-sm">
            <caption className="sr-only">Sameindir sem þú hefur prófað</caption>
            <thead>
              <tr className="text-xs text-warm-700">
                <th scope="col" className="pb-1 pr-2 font-semibold">
                  Falla saman
                </th>
                <th scope="col" className="pb-1 font-semibold">
                  Falla aldrei saman
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="h-11 border-t border-warm-200 align-top font-semibold text-warm-800">
                <td className="py-1.5 pr-2" data-result="saman">
                  {listed('saman')}
                </td>
                <td className="py-1.5" data-result="aldrei">
                  {listed('aldrei')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      }
    >
      {asked && (
        <RuleQuestion
          boxRef={questionRef}
          question={SEARCH.question}
          rules={SEARCH.options}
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
