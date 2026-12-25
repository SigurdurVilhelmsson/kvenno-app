import { useLayoutEffect, useRef, useState } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  LabAction,
  PredictionStep,
  SectionBar,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { focusTarget, useItemTop, useRevealAfterCommit } from '@shared/utils';

import {
  ACTION,
  COMBINE_WORDS,
  CONTROLS,
  EFFECTS,
  FREE_WORDS,
  HEAT_WORDS,
  LOG_WORDS,
  OPENING_WORDS,
  RULES_WORDS,
  ZERO_WORDS,
} from '../data/kanna';
import {
  EXPRESSIONS,
  FREE_START,
  HEAT_READINGS,
  RULE_IDS,
  START,
  TEMPERATURES,
  bothChanged,
  effectOf,
  heated,
  pairFor,
  pressureOf,
  sameFree,
  sameSetting,
  untried,
  type Effect,
  type FreeSetting,
  type RuleId,
  type Setting,
} from '../engine/kanna';
import {
  CombineReadings,
  CombineValues,
  FreeLog,
  HeatGraph,
  RuleLog,
  SetChamber,
  SyringeViews,
  readingsInWords,
} from './KannaViews';

/**
 * Kanna — find the gas laws in your own readings.
 *
 * The menu and every level start from PV = nRT. Here the student arrives at it: a syringe pushed
 * in by half (predicted first), then a chamber whose volume and amount they set, reading the
 * pressure and keeping a log. A rule can only be chosen once the log holds two readings between
 * which that quantity alone doubled, so a reading in which both changed supports nothing, and
 * the page says so. The temperature gives a straight line that does not start at 0 °C; where it
 * meets zero is where kelvin begins. The three rules then make one expression, and on the last
 * page the student tries to change its number, with any of three gases.
 *
 * A run of pages to try things on (`docs/game-ux-standard.md`). Nothing is right or wrong and
 * nothing is counted, so it ends `Lokið` on the menu.
 */

const PAGES = 6;

interface SegmentsProps<T extends string | number> {
  label: string;
  options: { value: T; text: string }[];
  value: T;
  onChoose: (value: T) => void;
  /** The label over its buttons and not beside them, for a row of five. */
  stacked?: boolean;
}

/** One of the chamber's settings: a row of buttons, the one it stands at in orange. */
function Segments<T extends string | number>({
  label,
  options,
  value,
  onChoose,
  stacked = false,
}: SegmentsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={stacked ? '' : 'grid grid-cols-[4.75rem_1fr] items-center gap-2'}
    >
      <span className="text-sm font-semibold text-warm-700" aria-hidden="true">
        {label}
      </span>
      <span className={`grid gap-1.5 ${options.length > 3 ? 'mt-1 grid-cols-5' : 'grid-cols-3'}`}>
        {options.map(({ value: own, text }) => (
          <button
            key={own}
            type="button"
            aria-pressed={own === value}
            onClick={() => onChoose(own)}
            className={`min-h-11 whitespace-nowrap rounded-lg border-2 px-0.5 text-sm font-semibold transition-colors phone-land:text-xs ${
              own === value
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
            }`}
          >
            {text}
          </button>
        ))}
      </span>
    </div>
  );
}

const statusClass = 'mt-2 min-h-5 text-sm font-semibold text-warm-800';

// --- volume and amount ------------------------------------------------------------------------

function RulesPage({ onNext }: { onNext: () => void }) {
  const [setting, setSetting] = useState<Setting>(START);
  const [log, setLog] = useState<Setting[]>([START]);
  const [line, setLine] = useState('');
  const [chosen, setChosen] = useState<Partial<Record<RuleId, Effect>>>({});
  // Once both rules have been found the way on stays, whatever is pressed after it.
  const [found, setFound] = useState(false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const pairs = { V: pairFor('V', log), n: pairFor('n', log) };
  const marked = new Set(RULE_IDS.flatMap((rule) => pairs[rule] ?? []));

  // The question of a rule opens under the log when its pair is there: bring it on screen, and
  // leave focus on the button that took the reading.
  useRevealAfterCommit(pairs.V !== null, () => ({
    bottom: document.querySelector('[data-rule="V"]'),
    tops: [document.querySelector('[data-log]')],
    focus: null,
  }));
  useRevealAfterCommit(pairs.n !== null, () => ({
    bottom: document.querySelector('[data-rule="n"]'),
    tops: [document.querySelector('[data-log]')],
    focus: null,
  }));

  const set = (change: Partial<Setting>) => {
    setSetting((s) => ({ ...s, ...change }));
    setLine('');
  };

  const read = () => {
    if (log.some((row) => sameSetting(row, setting))) {
      setLine(LOG_WORDS.repeat);
      return;
    }
    const next = [...log, setting];
    setLog(next);
    const completed = RULE_IDS.find((rule) => pairs[rule] === null && pairFor(rule, next));
    const reading = LOG_WORDS.reading(next.length, pressureOf(setting));
    if (completed) {
      setLine(`${reading} ${RULES_WORDS.compare(completed, pairFor(completed, next)!)}`);
    } else if (bothChanged(log[log.length - 1], setting)) {
      setLine(`${reading} ${RULES_WORDS.both}`);
    } else setLine(reading);
  };

  const choose = (rule: RuleId, effect: Effect) => {
    const next = { ...chosen, [rule]: effect };
    setChosen(next);
    if (RULE_IDS.every((id) => next[id] === effectOf(id))) setFound(true);
  };

  return (
    <ExplorePage
      heading={RULES_WORDS.heading}
      body={RULES_WORDS.body}
      view={
        <div ref={viewRef}>
          <SetChamber setting={setting} read={log.some((row) => sameSetting(row, setting))} />
          <div className="mt-2 grid gap-1.5">
            <Segments {...CONTROLS.V} value={setting.V} onChoose={(V) => set({ V })} />
            <Segments {...CONTROLS.n} value={setting.n} onChoose={(n) => set({ n })} />
          </div>
          <LabAction className="mt-2" onClick={read}>
            {ACTION}
          </LabAction>
          <p role="status" className={statusClass} data-reading-line>
            <Unbroken text={line} />
          </p>
          <RuleLog log={log} marked={marked} />
        </div>
      }
    >
      <div className="mt-2 grid gap-2">
        {RULE_IDS.map((rule) => {
          const pair = pairs[rule];
          const pick = chosen[rule];
          const [from, to] = pair ? pair.map((place) => pressureOf(log[place])) : [0, 0];
          return (
            <div key={rule} className="rounded-xl border-2 border-warm-200 p-2" data-rule={rule}>
              <p className="text-sm font-semibold text-warm-800">{RULES_WORDS.question(rule)}</p>
              {pair ? (
                <>
                  <div
                    role="group"
                    aria-label={RULES_WORDS.question(rule)}
                    className="mt-1.5 grid grid-cols-[1fr_1fr_1.15fr] gap-1.5"
                  >
                    {EFFECTS.map((effect) => (
                      <button
                        key={effect.id}
                        type="button"
                        aria-pressed={pick === effect.id}
                        data-effect={effect.id}
                        onClick={() => choose(rule, effect.id)}
                        className={`min-h-11 whitespace-nowrap rounded-lg border-2 px-0.5 text-xs font-semibold transition-colors ${
                          pick === effect.id
                            ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                            : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                        }`}
                      >
                        {effect.label}
                      </button>
                    ))}
                  </div>
                  {/* One line is kept free, so the first answer does not push the other rule down. */}
                  <p role="status" className="mt-1.5 min-h-5 text-sm text-warm-800" data-rule-line>
                    {pick && (
                      <Unbroken
                        text={
                          pick === effectOf(rule)
                            ? RULES_WORDS.held(pair)
                            : RULES_WORDS.contradicted(pair, from, to)
                        }
                      />
                    )}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-warm-600">{RULES_WORDS.missing(rule)}</p>
              )}
            </div>
          );
        })}
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>
            <Unbroken text={RULES_WORDS.found} />
          </p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

// --- the temperature ----------------------------------------------------------------------------

function HeatPage({ onNext }: { onNext: () => void }) {
  const [T, setT] = useState(START.T);
  const [read, setRead] = useState<number[]>([START.T]);
  const [line, setLine] = useState('');
  const own = read.length - 1;
  const done = own >= HEAT_READINGS;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);

  const take = () => {
    if (read.includes(T)) {
      setLine(LOG_WORDS.repeat);
      return;
    }
    setRead([...read, T]);
    setLine(LOG_WORDS.reading(read.length + 1, pressureOf(heated(T))));
  };

  return (
    <ExplorePage
      heading={HEAT_WORDS.heading}
      body={HEAT_WORDS.body}
      view={
        <div ref={viewRef}>
          <SetChamber setting={heated(T)} read={read.includes(T)} flame={T > START.T} />
          <div className="mt-2">
            <Segments
              {...CONTROLS.heat}
              stacked
              value={T}
              onChoose={(value) => {
                setT(value);
                setLine('');
              }}
            />
          </div>
          <LabAction className="mt-2" onClick={take}>
            {ACTION}
          </LabAction>
          <p role="status" className={statusClass} data-reading-line>
            <Unbroken text={line} />
          </p>
        </div>
      }
    >
      <HeatGraph read={read} line={done} label={`${HEAT_WORDS.graph}. ${readingsInWords(read)}`} />
      {done ? (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>{HEAT_WORDS.done}</p>
        </ExploreOnward>
      ) : (
        <p className="mt-2 text-sm text-warm-600" data-left>
          {HEAT_WORDS.left(own)}
        </p>
      )}
    </ExplorePage>
  );
}

// --- every setting free -------------------------------------------------------------------------

function FreePage({ onDone }: { onDone: () => void }) {
  const [setting, setSetting] = useState<FreeSetting>(FREE_START);
  const [log, setLog] = useState<FreeSetting[]>([FREE_START]);
  const [line, setLine] = useState('');
  const rest = untried(log);
  const done = rest.length === 0;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);

  const set = (change: Partial<FreeSetting>) => {
    setSetting((s) => ({ ...s, ...change }));
    setLine('');
  };
  const read = () => {
    if (log.some((row) => sameFree(row, setting))) {
      setLine(LOG_WORDS.repeat);
      return;
    }
    setLog([...log, setting]);
    setLine(LOG_WORDS.reading(log.length + 1, pressureOf(setting)));
  };

  return (
    <ExplorePage
      heading={FREE_WORDS.heading}
      body={FREE_WORDS.body}
      view={
        <div ref={viewRef}>
          <SetChamber
            setting={setting}
            read={log.some((row) => sameFree(row, setting))}
            flame={setting.T > START.T}
          />
          <div className="mt-2 grid gap-1.5">
            <Segments {...CONTROLS.gas} value={setting.gas} onChoose={(gas) => set({ gas })} />
            <Segments {...CONTROLS.V} value={setting.V} onChoose={(V) => set({ V })} />
            <Segments {...CONTROLS.n} value={setting.n} onChoose={(n) => set({ n })} />
            <Segments {...CONTROLS.T} value={setting.T} onChoose={(T) => set({ T })} />
          </div>
          <LabAction className="mt-2" onClick={read}>
            {ACTION}
          </LabAction>
          <p role="status" className={statusClass} data-reading-line>
            <Unbroken text={line} />
          </p>
        </div>
      }
    >
      <div className="mt-2">
        <FreeLog log={log} />
      </div>
      {done ? (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <p className="font-semibold">
            <Unbroken text={FREE_WORDS.found} />
          </p>
          <p className="mt-1">
            <Unbroken text={FREE_WORDS.named} />
          </p>
          <p className="mt-1 text-xs">{FREE_WORDS.real}</p>
        </ExploreOnward>
      ) : (
        <p className="mt-2 text-sm text-warm-600" data-left>
          {FREE_WORDS.left(rest)}
        </p>
      )}
    </ExplorePage>
  );
}

// --- the run ------------------------------------------------------------------------------------

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function KannaScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => setIndex((n) => n + 1);
  // The card that opened the section has gone with the menu, so the section's name takes focus.
  const mainRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    focusTarget(mainRef.current?.querySelector('h1') ?? null);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      <main ref={mainRef} className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
        <SectionBar title="Kanna" onBack={onBack} position={{ current: index + 1, total: PAGES }} />
        <div ref={pageRef}>
          {index === 0 && (
            <PredictionStep
              key="opening"
              setup={(revealed) => (
                <>
                  <p className="mb-2 text-sm text-warm-700">{OPENING_WORDS.setup}</p>
                  <SyringeViews revealed={revealed} />
                </>
              )}
              question={OPENING_WORDS.question}
              options={OPENING_WORDS.options}
              outcome={OPENING_WORDS.outcome}
              explanation={<Unbroken text={OPENING_WORDS.explanation} />}
              onDone={next}
            >
              {null}
            </PredictionStep>
          )}
          {index === 1 && <RulesPage onNext={next} />}
          {index === 2 && <HeatPage onNext={next} />}
          {index === 3 && (
            <PredictionStep
              key="zero"
              setup={(revealed) => (
                <>
                  <p className="mb-2 text-sm text-warm-700">{ZERO_WORDS.setup}</p>
                  <HeatGraph
                    read={TEMPERATURES}
                    line
                    extended={revealed}
                    label={`${HEAT_WORDS.graph}. ${readingsInWords(TEMPERATURES)}`}
                  />
                </>
              )}
              question={ZERO_WORDS.question}
              options={ZERO_WORDS.options.map(({ id, label }) => ({
                id,
                label: <Unbroken text={label} />,
              }))}
              outcome={ZERO_WORDS.outcome}
              explanation={ZERO_WORDS.explanation.map((sentence, place) => (
                <p key={place} className={place > 0 ? 'mt-1' : ''}>
                  <Unbroken text={sentence} />
                </p>
              ))}
              onDone={next}
            >
              {null}
            </PredictionStep>
          )}
          {index === 4 && (
            <PredictionStep
              key="combine"
              setup={
                <>
                  <p className="text-sm text-warm-700">{COMBINE_WORDS.setup}</p>
                  <CombineReadings />
                </>
              }
              question={COMBINE_WORDS.question}
              options={EXPRESSIONS.map(({ id, label }) => ({
                id,
                label: <span className="whitespace-nowrap font-mono">{label}</span>,
              }))}
              outcome={COMBINE_WORDS.outcome}
              explanation={COMBINE_WORDS.explanation}
              onDone={next}
            >
              <CombineValues />
            </PredictionStep>
          )}
          {index === 5 && <FreePage onDone={onComplete} />}
        </div>
      </main>
    </div>
  );
}
