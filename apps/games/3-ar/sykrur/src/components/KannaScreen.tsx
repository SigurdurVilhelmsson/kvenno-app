import { useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  ResultScreen,
  SectionBar,
  useExploreOnward,
} from '@shared/components';
import { FischerView, fischerInWords } from '@shared/components/LineDrawing';
import { RuleQuestion, Words } from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { flatAngle, IN_WATER, KANNA_TITLE, NEW_GROUP, SEARCH, SHARE, SUMMARY } from '../data/kanna';
import { GLUCOSE } from '../data/sugars';
import { drawRing } from '../engine/haworth';
import { chainAtoms, closed, ringSize, type Anomer, type Ring } from '../engine/sugar';
import { RingOfSize } from './RingOfSize';
import { RingView } from './RingView';
import { ChainFigure, Figure, ONE_RING } from './tasks';
import { ringInWords } from './words';

const PAGES = 3;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: a chain of glucose that closes on itself. Whether it does, which OH closes it, and where
 * the new OH lands.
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
        {page === 0 && <InWater onDone={next} />}
        {page === 1 && <Search onDone={next} />}
        {page === 2 && <NewGroup onDone={next} />}
      </div>
    </div>
  );
}

const form = (anomer: Anomer) => closed(GLUCOSE, anomer);

function InWater({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={
        <div className="flex items-center gap-3">
          <ChainFigure name="glúkósi" chain={GLUCOSE.chain} />
          <p className="text-sm text-warm-700">{IN_WATER.setup}</p>
        </div>
      }
      question={IN_WATER.question}
      options={IN_WATER.options}
      outcome={IN_WATER.outcome}
      explanation={IN_WATER.explanation}
      onDone={onDone}
    >
      <Figure name="Sama sameindin, lokuð í hring">
        <RingView drawing={drawRing(form('β'))} label={ringInWords(form('β'))} scale={1.25} />
      </Figure>
    </PredictionStep>
  );
}

const ATOMS = chainAtoms(GLUCOSE.chain);
/** The carbons that carry an OH. */
const WITH_OH = [2, 3, 4, 5, 6];
const ENOUGH = 3;

function Search({ onDone }: { onDone: () => void }) {
  const [carbon, setCarbon] = useKept<number | null>('Search.carbon', null);
  const [tried, setTried] = useKept<readonly number[]>('Search.tried', []);
  const asked = tried.length >= ENOUGH;
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(asked, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));

  const press = (atom: number) => {
    const next = ATOMS.indexOf(atom) + 1;
    setCarbon(next);
    if (WITH_OH.includes(next) && !tried.includes(next)) setTried([...tried, next]);
  };
  const size = carbon !== null && carbon > 1 ? ringSize(GLUCOSE.chain, carbon) : null;

  return (
    <ExplorePage
      heading={SEARCH.heading}
      body={SEARCH.body}
      view={
        <div ref={viewRef}>
          <div className="mx-auto grid max-w-md grid-cols-2 items-center">
            <FischerView
              drawing={GLUCOSE.chain}
              label={`Glúkósi. ${fischerInWords(GLUCOSE.chain)}`}
              numbered
              onTap={press}
              marked={new Set(carbon === null ? [] : [ATOMS[carbon - 1]])}
            />
            <div className="text-center text-sm text-warm-800" aria-live="polite" data-finding>
              {size === null ? (
                <p className="px-2">
                  {carbon === 1
                    ? 'Kolefni 1 ber C=O og á það er ráðist. Veldu kolefni sem ber OH-hóp.'
                    : 'Hér birtist hringurinn sem OH-hópurinn myndi loka.'}
                </p>
              ) : (
                <>
                  <RingOfSize atoms={size} />
                  <p>
                    OH á kolefni {carbon} lokar {size} atóma hring.
                  </p>
                </>
              )}
            </div>
          </div>
          <table className="mx-auto mt-2 w-full max-w-md table-fixed text-center text-sm tabular-nums">
            <caption className="sr-only">Hringirnir sem þú hefur lokað</caption>
            <colgroup>
              <col className="w-28" />
            </colgroup>
            <tbody>
              {[
                { name: 'OH á kolefni', of: (each: number) => String(each), always: true },
                {
                  name: 'Atóm í hring',
                  of: (each: number) => String(ringSize(GLUCOSE.chain, each)),
                },
                {
                  name: 'Horn í hring',
                  of: (each: number) => `${Math.round(flatAngle(ringSize(GLUCOSE.chain, each)))}°`,
                },
              ].map(({ name, of, always }) => (
                <tr key={name} className="border-t border-warm-200 first:border-0">
                  <th scope="row" className="py-1 text-left font-semibold text-warm-700">
                    {name}
                  </th>
                  {WITH_OH.map((each) => (
                    <td key={each} className={`py-1 ${always ? 'font-semibold' : ''}`}>
                      {always || tried.includes(each) ? of(each) : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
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

/** The ring before the new OH is placed: nothing is drawn on carbon 1. */
const OPEN: Ring = {
  ...form('α'),
  carbons: form('α').carbons.map((carbon, index) =>
    index === 0 ? { ...carbon, up: 'H', down: 'H' } : carbon
  ),
};

function NewGroup({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">{NEW_GROUP.setup}</p>
          <div className="mt-2">
            {revealed ? (
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-2" data-forms>
                {(['α', 'β'] as const).map((anomer) => (
                  <Figure
                    key={anomer}
                    name={
                      <span className="text-sm">
                        <strong>{anomer}</strong>, um {SHARE[anomer]}&nbsp;% í vatni
                      </span>
                    }
                  >
                    <RingView
                      drawing={drawRing(form(anomer))}
                      label={ringInWords(form(anomer))}
                      scale={1.15}
                      lit={1}
                    />
                  </Figure>
                ))}
              </div>
            ) : (
              <RingView
                drawing={drawRing(OPEN)}
                label={`${ringInWords(OPEN)} Nýi OH-hópurinn á kolefni 1 er það sem spurt er um.`}
                scale={ONE_RING}
                unset={new Set([1])}
              />
            )}
          </div>
        </>
      )}
      question={NEW_GROUP.question}
      options={NEW_GROUP.options}
      outcome={NEW_GROUP.outcome}
      explanation={NEW_GROUP.explanation}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}
