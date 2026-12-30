import { useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  Segments,
  useExploreOnward,
} from '@shared/components';
import {
  anyTask,
  choiceTask,
  CountedSection,
  OneTask,
  RuleQuestion,
  TeachingPage,
  Words,
  type SectionProps,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop, useRevealAfterCommit } from '@shared/utils';

import {
  CHAIN_BONDS,
  FJOLSYKRUR_TITLE,
  KINDS,
  LENGTHS,
  POLYMER_ITEMS,
  SEARCH,
  SHAPE_PREDICTION,
  shapeInWords,
  SHOWS_SHAPE,
  type PolymerItem,
  type Shape,
} from '../data/fjolsykrur';
import type { Anomer } from '../engine/sugar';
import { BranchPicture } from './BranchPicture';
import { Branched, OneChain, Sheet } from './ChainPictures';

const LONG = 12;

/** The four shapes a chain of glucose has in this part. */
export function ShapePicture({ shape }: { shape: Shape }) {
  if (shape === 'gormur')
    return <OneChain bond="α" length={LONG} label="Ógreinótt keðja af hringjum, undin í gorm." />;
  if (shape === 'beinar')
    return <Sheet label="Þrjár beinar keðjur hlið við hlið, með strikalínum á milli þeirra." />;
  return shape === 'greinar' ? (
    <Branched every={11} label="Keðja með tveimur greinum og löngu bili á milli þeirra." />
  ) : (
    <Branched every={5} label="Keðja með mörgum greinum og á þeim eru aftur greinar." />
  );
}

const pictureOf = ({ picture }: PolymerItem) =>
  picture && (
    <div className="mx-auto mt-2 max-w-xs">
      {picture === 'greining' ? <BranchPicture /> : <ShapePicture shape={picture} />}
    </div>
  );
const TASKS = POLYMER_ITEMS.map((item) => anyTask(choiceTask(item.choice, pictureOf(item))));

/** Fjölsykrur: how the bond decides the shape of a long chain, and what the shape is good for. */
export function FjolsykrurScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={FJOLSYKRUR_TITLE}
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
      {page === 0 && (
        <PredictionStep
          setup={(revealed) => (
            <>
              <p className="text-sm text-warm-700">{SHAPE_PREDICTION.setup}</p>
              <div className="mx-auto mt-2 grid max-w-md grid-cols-2 gap-x-3">
                {(['α', 'β'] as const).map((bond) => (
                  <figure key={bond} className="min-w-0">
                    <OneChain
                      bond={bond}
                      length={revealed ? LONG : 2}
                      asked={!revealed}
                      label={
                        revealed
                          ? `Löng keðja með ${CHAIN_BONDS[bond]} tengjum: ${shapeInWords(bond, LONG)}`
                          : `Upphaf keðju með ${CHAIN_BONDS[bond]} tengi. Framhaldið er það sem spurt er um.`
                      }
                    />
                    <figcaption className="text-center text-sm font-semibold text-warm-700">
                      {CHAIN_BONDS[bond]}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </>
          )}
          question={SHAPE_PREDICTION.question}
          options={SHAPE_PREDICTION.options}
          outcome={SHAPE_PREDICTION.outcome}
          explanation={SHAPE_PREDICTION.explanation}
          onDone={() => setPage(1)}
        >
          {null}
        </PredictionStep>
      )}
      {page === 1 && <Search onDone={() => setPage(2)} />}
      {page === 2 && <Teaching onStart={onDone} />}
    </div>
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const [bond, setBond] = useKept<Anomer>('Search.bond', 'α');
  const [length, setLength] = useKept<number>('Search.length', LENGTHS[0]);
  const [seen, setSeen] = useKept<readonly Anomer[]>('Search.seen', []);
  if (length >= SHOWS_SHAPE && !seen.includes(bond)) setSeen([...seen, bond]);
  const asked = seen.length === 2;
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(asked, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));

  return (
    <ExplorePage
      heading={SEARCH.heading}
      body={SEARCH.body}
      view={
        <div ref={viewRef}>
          <div className="mx-auto max-w-md">
            <OneChain
              bond={bond}
              length={length}
              label={`${length} glúkósar með ${CHAIN_BONDS[bond]} tengjum. ${shapeInWords(bond, length)}`}
            />
          </div>
          <p
            className="mt-1 min-h-5 text-center text-sm font-semibold text-warm-800"
            aria-live="polite"
            data-finding
          >
            {shapeInWords(bond, length)}
          </p>
          <div className="mx-auto mt-2 max-w-md space-y-2">
            <Segments
              label="Tengi"
              options={[
                { value: 'α' as Anomer, text: CHAIN_BONDS.α },
                { value: 'β' as Anomer, text: CHAIN_BONDS.β },
              ]}
              columns={2}
              value={bond}
              onChoose={setBond}
            />
            <Segments
              label="Hringir"
              options={LENGTHS.map((value) => ({ value: value as number, text: value }))}
              columns={4}
              value={length}
              onChoose={setLength}
            />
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

function Teaching({ onStart }: { onStart: () => void }) {
  const card = ({ name, bonds, shape, words, where }: (typeof KINDS)[number]) => (
    <div key={name} className="rounded-lg border border-warm-200 p-3 phone:p-2" data-kind={name}>
      <div className="flex items-center gap-3">
        <div className="w-32 shrink-0 phone:w-28">
          <ShapePicture shape={shape} />
        </div>
        <div className="min-w-0 text-sm">
          <p className="font-bold text-warm-800">{name}</p>
          <p>
            <Words text={bonds} />
          </p>
          <p>{words}</p>
          <p className="text-warm-600">
            <Words text={where} />
          </p>
        </div>
      </div>
    </div>
  );
  return (
    <TeachingPage
      heading="Fjórar fjölsykrur úr glúkósa"
      onStart={onStart}
      words={
        <>
          <p>
            Sterkja er blanda af amýlósa og amýlópektíni. Í amýlópektíni og glýkógeni greinast
            keðjurnar. Greinarnar byrja á kolefni 6, með{' '}
            <span className="whitespace-nowrap">α-1,6-tengjum</span> og þau eru appelsínugul á
            myndunum. Keðjurnar eru miklu lengri en hér sést.
          </p>
          {KINDS.slice(0, 2).map(card)}
        </>
      }
      beside={KINDS.slice(2).map(card)}
    />
  );
}
