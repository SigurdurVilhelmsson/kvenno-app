import { type ReactNode } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  ResultScreen,
  SectionBar,
  Segments,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop, useScreenTop } from '@shared/utils';

import {
  FOUND,
  KANNA_SUMMARY,
  KANNA_TITLE,
  LARGER,
  PERIOD_3,
  QUANTITIES,
  SEARCH,
  SEARCH_PAGE,
  SMALLER,
  symbolAt,
  type Quantity,
} from '../data/kanna';
import { COVALENT } from '../data/radii';
import { ATOM_COLOR, AtomRow, type RowBall } from './AtomRow';

const METALS = new Set(['Na', 'Mg', 'Al', 'K', 'Ca']);
/** One scale for all three pages, so that a natríum atom is the same size on each. */
const SCALE = 0.125;

const colorOf = (symbol: string) =>
  METALS.has(symbol) ? ATOM_COLOR.metal : symbol === 'Ar' ? ATOM_COLOR.gas : ATOM_COLOR.nonmetal;

const row = (zs: readonly number[], asked: (z: number) => boolean = () => false): RowBall[] =>
  zs.map((z) => {
    const name = symbolAt(z);
    return { name, pm: COVALENT[name], color: colorOf(name), asked: asked(z) };
  });

const PAGES = 3;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: two predictions on the size of atoms, and then the search for the one number that
 * follows it. Virk kjarnhleðsla is named when the student has found it.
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
          <Prediction
            key="minna"
            card={SMALLER}
            onDone={next}
            picture={(revealed) => (
              <AtomRow
                scale={SCALE * 1.4}
                label={
                  revealed
                    ? 'Atómin minnka í hverju skrefi frá natríum til klórs.'
                    : 'Natríumatóm og klóratóm sem spurt er um.'
                }
                balls={revealed ? row(PERIOD_3) : row([11, 17], (z) => z === 17)}
              />
            )}
          />
        )}
        {page === 1 && (
          <Prediction
            key="staerra"
            card={LARGER}
            onDone={next}
            picture={(revealed) => (
              <AtomRow
                scale={SCALE * 1.4}
                label={
                  revealed
                    ? 'Kalíumatóm er miklu breiðara en atómin fimm á undan.'
                    : 'Atómin frá kísli til argons og kalíumatóm sem spurt er um.'
                }
                balls={row([14, 15, 16, 17, 18, 19], (z) => z === 19 && !revealed)}
              />
            )}
          />
        )}
        {page === 2 && <Search onDone={next} />}
      </div>
    </div>
  );
}

function Prediction({
  card,
  picture,
  onDone,
}: {
  card: typeof SMALLER;
  picture: (revealed: boolean) => ReactNode;
  onDone: () => void;
}) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">{card.setup}</p>
          <div className="mt-2">{picture(revealed)}</div>
        </>
      )}
      question={card.question}
      options={card.options}
      outcome={card.outcome}
      explanation={card.explanation}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const [shown, setShown] = useKept<Quantity>('Search.shown', 'rafeindir');
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const quantity = QUANTITIES.find((q) => q.id === shown)!;
  const balls = row(SEARCH).map((b, i) => ({ ...b, value: String(quantity.of(SEARCH[i])) }));
  return (
    <ExplorePage
      heading={SEARCH_PAGE.heading}
      body={SEARCH_PAGE.body}
      view={
        <div ref={viewRef}>
          <AtomRow
            scale={SCALE}
            label={`${quantity.text}: ${balls.map((b) => `${b.name} ${b.value}`).join(', ')}. Atómin minnka frá Na til Ar, K er miklu stærra og Ca örlítið minna en K.`}
            balls={balls}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Talan undir atómunum"
          stacked
          columns={2}
          options={QUANTITIES.map((q) => ({ value: q.id, text: <TwoLines text={q.text} /> }))}
          value={shown}
          onChoose={(id) => {
            setShown(id);
            if (id === FOUND) setFound(true);
          }}
        />
        <p className="min-h-16 text-sm text-warm-700" aria-live="polite" data-finding>
          {quantity.finding}
        </p>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          {SEARCH_PAGE.found}
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** `Róteindir − kjarnarafeindir` is too long for one line of its button, so it breaks at the minus. */
function TwoLines({ text }: { text: string }) {
  const [first, second] = text.split(' − ');
  if (!second) return text;
  return (
    <span className="block leading-tight">
      {first} −<br />
      {second}
    </span>
  );
}
