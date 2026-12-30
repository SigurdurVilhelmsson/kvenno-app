import { useLayoutEffect, useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  LabAction,
  PredictionStep,
  SectionBar,
  Segments,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, useItemTop, useRevealAfterCommit } from '@shared/utils';

import {
  BOX_WORDS,
  CROWD_WORDS,
  ENERGY_IDS,
  ENERGY_WORDS,
  ICE_IDS,
  ICE_START,
  ICE_WORDS,
  PACK_WORDS,
  SORTED,
  SORT_WORDS,
  TITLE,
  outcomeOf,
  type EnergyId,
  type HeatRule,
  type IceId,
  type IceRule,
  type Sign,
} from '../data/sjalfgengi';
import { PROCESSES, balance, degrees } from '../utils/entropy-account';
import { PARTICLES, moved, withLeft, type Arrangement, type Particle } from '../utils/two-boxes';
import { CrowdPicture, PackPicture } from './SjalfgengiPictures';
import {
  Account,
  ArrangementTable,
  EnergyAccount,
  IceRoom,
  Odds,
  TwoBoxes,
} from './SjalfgengiViews';

/**
 * "Gerist það af sjálfu sér?" — where ΔG comes from.
 *
 * The menu, Kanna and every level start from ΔG = ΔH − TΔS. Here the student arrives at it: six
 * everyday processes show that heat alone does not decide what happens, four particles in two
 * boxes show what óreiða counts, and the ice in three rooms shows that it is the system and the
 * surroundings together that decide. A cold pack is then predicted from that rule, and the last
 * page multiplies the same account by −T, which is ΔG.
 *
 * A run of pages to try things on (`docs/game-ux-standard.md`). Nothing is right or wrong and
 * nothing is counted, so it ends `Lokið` on the menu.
 */

const PAGES = 6;

/** What a page came to: a paragraph for each sentence or two. */
function Paragraphs({ text }: { text: readonly string[] }) {
  return text.map((paragraph, place) => (
    <p key={place} className={place > 0 ? 'mt-1' : ''}>
      <Unbroken text={paragraph} />
    </p>
  ));
}

/** What the last choice met, under its buttons. Two lines are kept free for it until `found`. */
function Reply({ text, found }: { text: string; found: boolean }) {
  return (
    <p
      role="status"
      className={`text-sm text-warm-800 ${found && !text ? '' : 'mt-1.5'} ${found ? '' : 'min-h-10'}`}
      data-reply
    >
      <Unbroken text={text} />
    </p>
  );
}

// --- six processes ------------------------------------------------------------------------------

function SortPage({ onNext }: { onNext: () => void }) {
  const [marked, setMarked] = useKept<ReadonlySet<string>>('SortPage.marked', new Set());
  const [shown, setShown] = useKept('SortPage.shown', false);
  const [pick, setPick] = useKept<HeatRule | null>('SortPage.pick', null);
  const [found, setFound] = useKept('SortPage.found', false);
  const questionRef = useRef<HTMLDivElement>(null);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  // The button that showed the outcomes is gone, so focus goes to the question they lead to.
  useRevealAfterCommit(shown, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: questionRef.current,
  }));

  const toggle = (id: string) =>
    setMarked((before) => {
      const after = new Set(before);
      if (!after.delete(id)) after.add(id);
      return after;
    });

  const card =
    'flex min-h-14 w-full items-center gap-2 rounded-lg border-2 px-2 py-1 text-left text-sm phone:gap-1.5 phone:px-1.5';

  return (
    <ExplorePage
      heading={SORT_WORDS.heading}
      body={SORT_WORDS.body}
      view={
        <div ref={viewRef}>
          <ul aria-label={SORT_WORDS.group} className="grid grid-cols-2 gap-1.5">
            {SORTED.map((process) => {
              const { id, icon, name, happens } = process;
              const isMarked = marked.has(id);
              const face = (
                <>
                  <span aria-hidden="true" className="text-lg">
                    {icon}
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block font-semibold">
                      <Unbroken text={name} />
                    </span>
                    {shown && (
                      <span className="mt-0.5 block text-xs" data-outcome>
                        {outcomeOf(process)}
                      </span>
                    )}
                  </span>
                </>
              );
              return (
                <li key={id} data-process={id}>
                  {shown ? (
                    <div
                      className={`${card} h-full ${happens ? 'border-teal-300 bg-teal-50 text-teal-900' : 'border-warm-200 bg-warm-50 text-warm-700'}`}
                    >
                      {face}
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={isMarked}
                      onClick={() => toggle(id)}
                      className={`${card} h-full transition-colors ${
                        isMarked
                          ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                          : 'border-warm-200 bg-white text-warm-800 hover:border-warm-400'
                      }`}
                    >
                      {face}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      }
    >
      {shown ? (
        <div
          ref={questionRef}
          role="group"
          tabIndex={-1}
          aria-label={SORT_WORDS.outcomes}
          className="mt-3 outline-none phone:mt-2"
          data-question
        >
          <Segments
            label={SORT_WORDS.question}
            options={SORT_WORDS.options.map(({ id, label }) => ({ value: id, text: label }))}
            value={pick}
            onChoose={(rule) => {
              setPick(rule);
              if (rule === 'neither') setFound(true);
            }}
            stacked
            columns={1}
          />
          <Reply text={pick ? SORT_WORDS.reply[pick] : ''} found={found} />
        </div>
      ) : (
        <LabAction className="mt-3 phone:mt-2" onClick={() => setShown(true)}>
          {SORT_WORDS.action}
        </LabAction>
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <Paragraphs text={SORT_WORDS.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

// --- four particles -----------------------------------------------------------------------------

const EVEN = withLeft(PARTICLES.length / 2);

function BoxesPage({ onNext }: { onNext: () => void }) {
  const [arrangement, setArrangement] = useKept<Arrangement>(
    'BoxesPage.arrangement',
    PARTICLES.join('')
  );
  const [found, setFound] = useKept<Arrangement[]>('BoxesPage.found', [PARTICLES.join('')]);
  const [line, setLine] = useKept('BoxesPage.line', BOX_WORDS.start);
  const evenFound = EVEN.filter((a) => found.includes(a)).length;
  const done = evenFound === EVEN.length;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);

  const move = (particle: Particle) => {
    const next = moved(arrangement, particle);
    setArrangement(next);
    setLine(found.includes(next) ? BOX_WORDS.repeat : BOX_WORDS.fresh);
    if (!found.includes(next)) setFound([...found, next]);
  };

  return (
    <ExplorePage
      heading={BOX_WORDS.heading}
      body={BOX_WORDS.body}
      view={
        <div ref={viewRef}>
          <TwoBoxes arrangement={arrangement} onMove={move} />
          <p role="status" className="mt-2 min-h-5 text-sm font-semibold text-warm-800" data-line>
            {line}
          </p>
          <ArrangementTable found={found} all={done} />
        </div>
      }
    >
      {done ? (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <Paragraphs text={BOX_WORDS.found} />
        </ExploreOnward>
      ) : (
        <p className="mt-2 text-sm text-warm-600" data-left>
          {BOX_WORDS.left(evenFound)}
        </p>
      )}
    </ExplorePage>
  );
}

// --- the ice in three rooms ---------------------------------------------------------------------

function IcePage({ onNext }: { onNext: () => void }) {
  const [id, setId] = useKept<IceId>('IcePage.id', ICE_START);
  const [seen, setSeen] = useKept<IceId[]>('IcePage.seen', [ICE_START]);
  const [pick, setPick] = useKept<IceRule | null>('IcePage.pick', null);
  const [found, setFound] = useKept('IcePage.found', false);
  const rest = ICE_IDS.filter((ice) => !seen.includes(ice));
  const questionRef = useRef<HTMLDivElement>(null);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  useRevealAfterCommit(rest.length === 0, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));

  return (
    <ExplorePage
      heading={ICE_WORDS.heading}
      body={ICE_WORDS.body}
      view={
        <div ref={viewRef}>
          <Segments
            label={ICE_WORDS.control}
            options={ICE_IDS.map((ice) => ({ value: ice, text: ICE_WORDS.temperature[ice] }))}
            value={id}
            onChoose={(ice) => {
              setId(ice);
              if (!seen.includes(ice)) setSeen([...seen, ice]);
            }}
            stacked
            columns={3}
          />
          <div className="mt-2 grid gap-2">
            <IceRoom
              process={PROCESSES[id]}
              temperature={ICE_WORDS.temperature[id]}
              state={ICE_WORDS.state[id]}
            />
            <Account process={PROCESSES[id]} names={ICE_WORDS.rows} />
          </div>
        </div>
      }
    >
      {rest.length > 0 ? (
        <p className="mt-2 text-sm text-warm-600" data-left>
          {ICE_WORDS.left(rest.map((ice) => ICE_WORDS.temperature[ice]))}
        </p>
      ) : (
        <div ref={questionRef} className="mt-3 phone:mt-2" data-question>
          <Segments
            label={ICE_WORDS.question}
            options={ICE_WORDS.options.map(({ id: rule, label }) => ({ value: rule, text: label }))}
            value={pick}
            onChoose={(rule) => {
              setPick(rule);
              if (rule === 'total') setFound(true);
            }}
            stacked
            columns={1}
          />
          <Reply text={pick === 'system' ? ICE_WORDS.reply : ''} found={found} />
        </div>
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <Paragraphs text={ICE_WORDS.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

// --- one number ---------------------------------------------------------------------------------

function EnergyPage({ onDone }: { onDone: () => void }) {
  const [id, setId] = useKept<EnergyId>('EnergyPage.id', ENERGY_IDS[0]);
  const [seen, setSeen] = useKept<EnergyId[]>('EnergyPage.seen', [ENERGY_IDS[0]]);
  const [pick, setPick] = useKept<Sign | null>('EnergyPage.pick', null);
  const [found, setFound] = useKept('EnergyPage.found', false);
  const rest = ENERGY_IDS.length - seen.length;
  const questionRef = useRef<HTMLDivElement>(null);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  useRevealAfterCommit(rest === 0, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));

  return (
    <ExplorePage
      heading={ENERGY_WORDS.heading}
      body={ENERGY_WORDS.body}
      view={
        <div ref={viewRef}>
          <Segments
            label={ENERGY_WORDS.control}
            options={ENERGY_IDS.map((process) => ({
              value: process,
              text: ENERGY_WORDS.names[process],
            }))}
            value={id}
            onChoose={(process) => {
              setId(process);
              if (!seen.includes(process)) setSeen([...seen, process]);
            }}
            stacked
            columns={3}
          />
          <p role="status" className="mt-2 text-sm text-warm-800" data-verdict>
            <span className="block font-mono text-xs phone-land:text-[0.65rem]">
              {ENERGY_WORDS.equation[id]}
            </span>
            <span className="font-bold">{ENERGY_WORDS.verdict[balance(PROCESSES[id])]}</span>{' '}
            {ENERGY_WORDS.at(degrees(PROCESSES[id]))}
          </p>
          <div className="mt-1">
            <EnergyAccount process={PROCESSES[id]} />
          </div>
        </div>
      }
    >
      {rest > 0 ? (
        <p className="mt-2 text-sm text-warm-600" data-left>
          {ENERGY_WORDS.left(rest)}
        </p>
      ) : (
        <div ref={questionRef} className="mt-3 phone:mt-2" data-question>
          <Segments
            label={ENERGY_WORDS.question}
            options={ENERGY_WORDS.options.map(({ id: sign, label }) => ({
              value: sign,
              text: label,
            }))}
            value={pick}
            onChoose={(sign) => {
              setPick(sign);
              if (sign === 'minus') setFound(true);
            }}
            stacked
            columns={2}
          />
          <Reply text={pick === 'plus' ? ENERGY_WORDS.reply : ''} found={found} />
        </div>
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Paragraphs text={ENERGY_WORDS.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

// --- the run ------------------------------------------------------------------------------------

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function SjalfgengiScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('SjalfgengiScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => setIndex((n) => n + 1);
  // The card that opened the section has gone with the menu, so the section's name takes focus.
  const mainRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    focusTarget(mainRef.current?.querySelector('h1') ?? null);
  }, []);

  return (
    <div ref={mainRef} className="mx-auto max-w-4xl">
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total: PAGES }} />
      <div ref={pageRef}>
        {index === 0 && <SortPage onNext={next} />}
        {index === 1 && <BoxesPage onNext={next} />}
        {index === 2 && (
          <PredictionStep
            key="crowd"
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700">{CROWD_WORDS.setup}</p>
                <CrowdPicture revealed={revealed} />
              </>
            )}
            question={CROWD_WORDS.question}
            options={CROWD_WORDS.options}
            outcome={CROWD_WORDS.outcome}
            explanation={<Paragraphs text={CROWD_WORDS.explanation} />}
            onDone={next}
          >
            <Odds />
          </PredictionStep>
        )}
        {index === 3 && <IcePage onNext={next} />}
        {index === 4 && (
          <PredictionStep
            key="pack"
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700">
                  <Unbroken text={PACK_WORDS.setup} />
                </p>
                <div className="mx-auto max-w-sm phone:max-w-none">
                  <PackPicture revealed={revealed} />
                </div>
              </>
            )}
            question={PACK_WORDS.question}
            options={PACK_WORDS.options.map(({ id, label }) => ({
              id,
              label: <Unbroken text={label} />,
            }))}
            outcome={PACK_WORDS.outcome}
            explanation={<Paragraphs text={PACK_WORDS.explanation} />}
            onDone={next}
          >
            <Account process={PROCESSES.coldpack} names={PACK_WORDS.rows} />
          </PredictionStep>
        )}
        {index === 5 && <EnergyPage onDone={onComplete} />}
      </div>
    </div>
  );
}
