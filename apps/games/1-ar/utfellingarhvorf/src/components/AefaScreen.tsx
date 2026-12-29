import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
  FeedbackPanel,
  PinnedActions,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  focusTarget,
  revealSpan,
  useArmedAfter,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { SOLUBILITY_RULES, optionText } from '../data/ions';
import { DRILL_ITEMS } from '../data/problems';
import { SALTS_OF } from '../data/reglublad';
import { decidingRules } from '../engine/precipitation';

/**
 * Part 2 — the solubility drill: is this compound auðleyst, and by which rule?
 *
 * **Two answers are required, not one**, and that is the design. "Auðleyst"
 * alone is a coin flip a student can win half the time; naming the rule is what
 * shows they read the anion and checked the exception list. The feedback
 * therefore names the rule whether they got the verdict right or wrong.
 *
 * Some compounds are settled by two rows at once — NaNO₃ by the group-1 row
 * and by the nitrate row — and either is a right answer; `decidingRules` says
 * which, and the feedback prints every one of them.
 *
 * The order is shuffled once per run rather than fixed, so it is stable within
 * a run and different between runs.
 *
 * The exception items are the point of the drill and a test asserts they are
 * still in it. A drill of only general cases teaches "look at the anion" and
 * stops there, which is exactly the habit the exceptions exist to break.
 *
 * One practice loop, as `docs/game-ux-standard.md` sets it: `Athuga`, a wrong
 * first try gets `Reyna aftur` and `Næsta` and is told which of the two
 * answers to look at again, a right second try counts, and a second wrong try
 * prints the answer. The run ends in the shared result screen.
 *
 * **The first question has two options, so it has one try** (Siggi,
 * 2026-12-24, by his rule for every game): a second try at it can only pick
 * the other option. So a compound whose first try had that answer wrong is not
 * counted. `Reyna aftur` still stands, as it does at a two-option step in
 * part 3: the student sets the answer right, and a right second try is told
 * that it is not counted. A first try that had the first answer right and the
 * rule wrong is unchanged: the rule has seven options, and its second try
 * counts.
 */

/** Over the reason of a right second try whose first try had the two-option answer wrong. */
export const SECOND_TRY_NOT_COUNTED =
  'Fyrri spurningin hefur aðeins tvo kosti, svo önnur tilraun við hana telst ekki með.';

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = '2. Auðleyst eða torleyst?';
const QUESTIONS = 10;

const SOLUBLE_OPTIONS = [
  { value: true, label: 'Auðleyst' },
  { value: false, label: 'Torleyst' },
];

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A run always contains every exception case, topped up to ten with general
// ones. Drawing ten at random would sometimes serve a run with no exception
// in it at all, which is the run that teaches the wrong habit.
function draw() {
  const exceptions = DRILL_ITEMS.filter((d) => d.verdict.byException);
  const general = DRILL_ITEMS.filter((d) => !d.verdict.byException);
  return shuffle([
    ...exceptions,
    ...shuffle(general).slice(0, Math.max(0, QUESTIONS - exceptions.length)),
  ]);
}

const CHOSEN = 'border-kvenno-orange bg-orange-50 text-warm-900';
const UNCHOSEN = 'border-warm-200 bg-white text-warm-700 hover:bg-warm-50';

export function AefaScreen({ onComplete, onBack }: Props) {
  const [items, setItems] = useState(draw);
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;

  const [answer, setAnswer] = useState<boolean | null>(null);
  const [ruleId, setRuleId] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);
  // The first try had the two-option answer wrong: the compound is not counted.
  const [missedFirst, setMissedFirst] = useState(false);
  const [uncounted, setUncounted] = useState(0);
  const counted = correctCount - uncounted;

  const item = items[index];
  const rules = useMemo(() => decidingRules(item.salt), [item]);
  const verdictRight = answer === item.verdict.soluble;
  const ruleRight = rules.some((r) => r.id === ruleId);
  const picked = SOLUBILITY_RULES.find((r) => r.id === ruleId);

  const wide = useIsWide();
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // A new compound starts with its formula on screen and focused. After
  // `Athuga` the action row comes into view with as much above it as fits: the
  // compound, else the chosen rule, else the verdict; focus moves to the
  // verdict, never to the button that follows it, so a second Enter does
  // nothing. At any width, as the game's own helper did.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const compoundRef = useRef<HTMLDivElement>(null);
  const solubleRef = useRef<HTMLDivElement>(null);
  const rulesRef = useRef<HTMLDivElement>(null);
  const ruleRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const verdictRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: actionsRef.current,
      tops: [compoundRef.current, ruleId ? ruleRefs.current[ruleId] : null, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );

  // `Reyna aftur` takes the verdict away and clears the answer that was wrong:
  // focus returns to that group, not to <body>, and the compound is back on
  // screen to be read again, with `Athuga` where that fits too. (On a portrait
  // phone `Athuga` is pinned to the foot of the screen, so it always is.)
  const retryFocus = useRef<'soluble' | 'rules'>('rules');
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [compoundRef.current]);
    focusTarget(retryFocus.current === 'soluble' ? solubleRef.current : rulesRef.current);
  }, [retries]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(counted, total);
  }, [done, counted, total]);

  // `Athuga` takes no press within 400 ms of `Reyna aftur` or `Næsta`, whose
  // place it takes: the second tap of a double tap would spend the second try,
  // or check a compound nobody has read. `PracticeActions` guards this itself,
  // but on a phone the row is mounted anew when the bar pins, which drops its
  // guard, so the screen keeps its own.
  const armed = useArmedAfter(400, `${index}:${retries}`);

  const check = () => {
    if (answer === null || ruleId === null) return;
    const right = verdictRight && ruleRight;
    if (run.attempts === 0 && !verdictRight) setMissedFirst(true);
    if (right && missedFirst) setUncounted((n) => n + 1);
    run.check(right);
  };

  const retry = () => {
    retryFocus.current = verdictRight ? 'rules' : 'soluble';
    if (!verdictRight) setAnswer(null);
    if (!ruleRight) setRuleId(null);
    run.retry();
    setRetries((n) => n + 1);
  };

  const clear = () => {
    setAnswer(null);
    setRuleId(null);
  };

  const next = () => {
    clear();
    setMissedFirst(false);
    run.next();
  };

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={counted}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setItems(draw());
          clear();
          setMissedFirst(false);
          setUncounted(0);
          run.restart();
        }}
      />
    );
  }

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is the reason
  // under it. A first wrong try is told which of the two answers to look at
  // again, never the answer.
  const answerText =
    `${item.salt.formula} er ${item.verdict.soluble ? 'auðleyst' : 'torleyst'}.` +
    rules.map((r) => ` ${r.text} ${r.exceptionText}`).join('');
  // The salt is an exception of the rule that was picked, and another rule says outright that it
  // is soluble: the salts of group 1 and of NH₄⁺.
  const exceptionOfPicked =
    picked !== undefined &&
    [picked.ion, ...picked.alsoCovers].includes(item.salt.anion.formula) &&
    picked.exceptions.includes(item.salt.cation.formula);
  const explanation =
    run.isRight && missedFirst
      ? `${SECOND_TRY_NOT_COUNTED}\n${answerText}`
      : run.isRight
        ? answerText
        : run.showAnswer
          ? `${
              verdictRight
                ? 'Fyrra svarið er rétt, en ekki reglan.\n'
                : ruleRight
                  ? 'Reglan er rétt, en ekki fyrra svarið.\n'
                  : ''
            }${answerText}`
          : verdictRight
            ? exceptionOfPicked
              ? 'Fyrra svarið er rétt. Efnið er undantekning frá reglunni sem þú valdir, en önnur regla segir beint að það sé auðleyst.'
              : 'Fyrra svarið er rétt, en það er önnur regla sem ræður því.'
            : ruleRight && picked
              ? `Reglan er rétt valin, en fyrra svarið ekki. Lestu hana aftur með undantekningunum: ${picked.text} ${picked.exceptionText}`
              : 'Hvorugt svarið er rétt. Finndu fyrst regluna sem nefnir jónirnar í efninu.';

  const verdict = answered ? (
    <div
      ref={verdictRef}
      role="group"
      tabIndex={-1}
      aria-label="Niðurstaða"
      className="min-w-0 space-y-2"
    >
      <FeedbackPanel
        key={`${index}-${run.attempts}`}
        feedback={{ isCorrect: run.isRight, explanation }}
        config={{ showExplanation: true }}
      />
      {(run.isRight || run.showAnswer) && item.verdict.byException && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
          Þetta er undantekning: reglan segir að {SALTS_OF[item.salt.anion.formula]} séu{' '}
          {item.verdict.rule.soluble ? 'auðleyst' : 'torleyst'}, en með {item.salt.cation.formula}{' '}
          eru þau {item.verdict.soluble ? 'auðleyst' : 'torleyst'}.
        </p>
      )}
    </div>
  ) : null;

  const actionRow = (
    <PracticeActions
      run={run}
      onCheck={armed(check)}
      onRetry={retry}
      onNext={next}
      canCheck={answer !== null && ruleId !== null}
      checkRef={checkRef}
    />
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div ref={cardRef} className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        {/* On a laptop, and on a phone on its side, the compound and its first
            question sit beside the rules, so the whole choice is on one screen.
            On a laptop the verdict opens under the compound and the action row
            stays under the rules, so `Næsta` is where `Athuga` was. */}
        <div
          className={
            wide
              ? 'grid grid-cols-[2fr_3fr] items-start gap-6'
              : 'space-y-4 phone:space-y-2 phone-land:grid phone-land:grid-cols-[2fr_3fr] phone-land:items-start phone-land:gap-4 phone-land:space-y-0'
          }
        >
          <div className="min-w-0 space-y-4 phone:space-y-0">
            {/* On a phone the first question sits inside the compound's card:
                the card loses its lower edge and the question carries it on, so
                the two read as one block. */}
            <div
              ref={compoundRef}
              data-item-start
              className="rounded-lg border-2 border-warm-200 bg-warm-50 p-6 text-center phone:flex phone:flex-wrap phone:items-baseline phone:justify-center phone:gap-x-3 phone:rounded-b-none phone:border-b-0 phone:px-3 phone:pb-1 phone:pt-2"
            >
              <p className="font-mono text-3xl text-warm-900 phone:text-2xl">{item.salt.formula}</p>
              <p className="mt-2 text-sm text-warm-600 phone:mt-0">
                {item.salt.cation.name} og {item.salt.anion.name}
              </p>
            </div>

            <div className="phone:rounded-b-lg phone:border-2 phone:border-t-0 phone:border-warm-200 phone:bg-warm-50 phone:px-3 phone:pb-1.5">
              <p id="aefa-soluble" className="mb-2 text-sm font-semibold text-warm-700 phone:mb-1">
                Er efnið auðleyst eða torleyst í vatni?
              </p>
              <div
                ref={solubleRef}
                role="radiogroup"
                tabIndex={-1}
                aria-labelledby="aefa-soluble"
                className="flex gap-2 outline-none sm:gap-3 phone-land:flex-col"
              >
                {SOLUBLE_OPTIONS.map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    role="radio"
                    aria-checked={answer === option.value}
                    disabled={answered}
                    onClick={() => setAnswer(option.value)}
                    className={`game-btn flex-1 rounded-lg border-2 px-2 py-3 font-semibold disabled:cursor-not-allowed sm:px-4 phone:px-2 phone:py-2 pointer-coarse:min-h-11 ${
                      answer === option.value ? CHOSEN : UNCHOSEN
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {wide && verdict}
          </div>

          <div className="min-w-0 space-y-4 phone:space-y-2">
            <div>
              <p id="aefa-rule" className="mb-2 text-sm font-semibold text-warm-700 phone:mb-1">
                Hvaða regla ræður því?
              </p>
              <div
                ref={rulesRef}
                role="radiogroup"
                tabIndex={-1}
                aria-labelledby="aefa-rule"
                className="space-y-2 outline-none phone:space-y-1"
              >
                {SOLUBILITY_RULES.map((r) => (
                  <button
                    key={r.id}
                    ref={(el) => {
                      ruleRefs.current[r.id] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={ruleId === r.id}
                    disabled={answered}
                    onClick={() => setRuleId(r.id)}
                    className={`game-btn block w-full rounded-lg border-2 px-3 py-2 text-left text-sm disabled:cursor-not-allowed pointer-coarse:min-h-11 phone:py-1.5 ${
                      ruleId === r.id ? CHOSEN : UNCHOSEN
                    } ${
                      // Once the verdict shows, a phone keeps only the rule that was picked.
                      answered && ruleId !== r.id ? 'phone:hidden' : ''
                    }`}
                  >
                    {optionText(r)}
                  </button>
                ))}
              </div>
            </div>

            {wide && <div ref={actionsRef}>{actionRow}</div>}
          </div>
        </div>

        {!wide && verdict && <div className="mt-4 phone:mt-2">{verdict}</div>}
        {!wide &&
          (answered ? (
            <div ref={actionsRef} className="mt-4 phone:mt-3">
              {actionRow}
            </div>
          ) : (
            // On a portrait phone the rules run past the foot of the screen,
            // so `Athuga` is pinned there while there is a choice to make
            // (design §4, P8: a choice screen, no text input). The bar is a
            // child of the card itself, which is what bounds it; it leaves
            // with `Athuga` on commit, so it never sits over the verdict.
            <PinnedActions pinnedClassName="pin:pt-0">
              <div className="mt-4 phone:mt-2">{actionRow}</div>
            </PinnedActions>
          ))}
      </div>
    </div>
  );
}
