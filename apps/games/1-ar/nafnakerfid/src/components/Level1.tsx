import { useEffect, useRef, useState } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { shuffleArray, useArmedAfter, useIsWide, useItemTop, useScreenTop } from '@shared/utils';

import { Choices, type Choice } from './Choices';
import {
  MISCONCEPTIONS,
  namingRules,
  quizQuestions,
  warmupQuestions,
  type QuizQuestion,
  type WarmupQuestion,
} from '../data/rules';
import { dropEarlyClicks } from '../utils/dropEarlyClicks';

export { quizQuestions } from '../data/rules';

interface Level1Props {
  t: (key: string, fallback?: string) => string;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/**
 * One item of the run: an element to sort (metal or non-metal), or a question
 * on the rules with its options in the order this run shows them.
 */
type Item =
  | { kind: 'element'; element: WarmupQuestion }
  | { kind: 'rule'; question: QuizQuestion; options: string[] };

/** The run: the eight elements first, as the rules build on them, then the ten questions. */
function deal(): Item[] {
  return [
    ...warmupQuestions.map((element): Item => ({ kind: 'element', element })),
    ...quizQuestions.map((question): Item => ({
      kind: 'rule',
      question,
      options: shuffleArray(question.options),
    })),
  ];
}

export const LEVEL1_ITEMS = warmupQuestions.length + quizQuestions.length;

/**
 * Whether a question's options are short enough to sit two to a row on a
 * phone: every option at most 12 characters and no word over 9, so none breaks
 * mid-word in half a 320 px screen (`-íð (klóríð)`, `Na₂SO₄`, `Fjögur atóm`).
 * Longer names such as `Magnesíum(II)oxíð` keep a row each.
 */
export function shortOptions(options: string[]): boolean {
  return options.every((o) => o.length <= 12 && o.split(' ').every((w) => w.length <= 9));
}

/** A rule's own colour, on its teaching page and over its questions. Teal, not green: green is a verdict's. */
const RULE_COLORS: Record<string, { chip: string; border: string; text: string; light: string }> = {
  blue: {
    chip: 'bg-blue-600',
    border: 'border-blue-400',
    text: 'text-blue-800',
    light: 'bg-blue-50',
  },
  purple: {
    chip: 'bg-purple-600',
    border: 'border-purple-400',
    text: 'text-purple-800',
    light: 'bg-purple-50',
  },
  teal: {
    chip: 'bg-teal-600',
    border: 'border-teal-400',
    text: 'text-teal-800',
    light: 'bg-teal-50',
  },
  orange: {
    chip: 'bg-orange-600',
    border: 'border-orange-400',
    text: 'text-orange-800',
    light: 'bg-orange-50',
  },
};

const METAL_OPTIONS: Choice[] = [
  { id: 'metal', label: 'Málmur', detail: '(gefur rafeindir)' },
  { id: 'nonmetal', label: 'Málmleysingi', detail: '(tekur rafeindir)' },
];

/**
 * Stig 1: the four naming rules, a page each, then one run of eighteen
 * questions (`docs/game-ux-standard.md`): eight elements to sort into metals
 * and non-metals, which is what decides the rule, and ten questions on the
 * rules. An option is picked and `Athuga` checks it. A wrong first try at a
 * rule question is told what is wrong with the option chosen and may try
 * again; the second wrong try prints the answer. An element has two options,
 * so it has one try and its answer comes with the verdict.
 */
export function Level1({ t, onComplete, onBack }: Level1Props) {
  const title = `${t('levels.level1.name', 'Stig 1')}: ${t('levels.level1.title', 'Grunnreglur')}`;
  const [teaching, setTeaching] = useState(true);
  const [currentRule, setCurrentRule] = useState(0);
  // Counts presses of `Áfram`. A rule chip changes the rule too, but keeps
  // focus on itself, like a tab: the rule opens right under the chips.
  const [rulePage, setRulePage] = useState(0);

  const [items, setItems] = useState(deal);
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];
  const [picked, setPicked] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);
  const choicesRef = useRef<HTMLDivElement>(null);
  const wide = useIsWide();

  // The rules, the questions and the result each replace the screen: it opens
  // at its top, with its heading focused, at every width.
  useScreenTop(teaching ? 'rules' : done ? 'done' : 'play', { anyWidth: true });
  const ruleRef = useItemTop<HTMLDivElement>(rulePage, { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // On a phone the page moves to show the verdict, so a tap in its first
  // 400 ms is the second half of a double tap on `Athuga`: it is dropped, so
  // it cannot fold "Af hverju?" shut unread.
  const armed = useArmedAfter(400, run.armKey);

  if (teaching) {
    const rule = namingRules[currentRule];
    const colors = RULE_COLORS[rule.color];
    const last = currentRule === namingRules.length - 1;
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <div className="mx-auto max-w-3xl">
          <SectionBar title={title} onBack={onBack} />
          <div className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
            {/* The four rules: the one open is dark, the others grey. */}
            <div
              role="group"
              aria-label="Reglurnar fjórar"
              className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 phone:mb-3"
            >
              {namingRules.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setCurrentRule(idx)}
                  aria-current={idx === currentRule ? 'step' : undefined}
                  className={`rounded-lg border px-2 py-1.5 text-left text-xs transition-colors pointer-coarse:min-h-11 ${
                    idx === currentRule
                      ? 'border-warm-700 bg-warm-700 font-semibold text-white'
                      : 'border-warm-300 bg-white text-warm-700 hover:border-warm-500'
                  }`}
                >
                  {idx + 1}. {r.title}
                </button>
              ))}
            </div>

            <div
              ref={ruleRef}
              className={`${colors.light} border-2 ${colors.border} mb-4 rounded-2xl p-3 sm:p-6 phone:mb-3`}
            >
              <div className="mb-4 flex items-center gap-3 phone:mb-3">
                <div
                  className={`${colors.chip} flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold text-white`}
                  aria-hidden="true"
                >
                  {currentRule + 1}
                </div>
                <div className="min-w-0">
                  <h2 data-item-start className={`text-lg font-bold sm:text-xl ${colors.text}`}>
                    {rule.title}
                  </h2>
                  <p className="text-sm text-warm-600">{rule.description}</p>
                </div>
              </div>

              <div className="mb-4 rounded-xl bg-white p-3 sm:p-4 phone:mb-3">
                <h3 className="mb-2 font-semibold text-warm-700">
                  {t('level1.ui.rulesLabel', 'Reglur:')}
                </h3>
                <ul className="space-y-2">
                  {rule.rules.map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-warm-700">
                      <span className={`${colors.text} mt-0.5 font-bold`}>•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-white p-3 sm:p-4">
                <h3 className="mb-3 font-semibold text-warm-700">
                  {t('level1.ui.examplesLabel', 'Dæmi:')}
                </h3>
                <div className="grid gap-3">
                  {rule.examples.map((ex, idx) => (
                    // Phones: formula and arrow on one line, the name under them,
                    // since a name like Brennisteinshexaflúoríð needs the full row.
                    // From sm the wrapper dissolves (`contents`) back into one row.
                    <div
                      key={idx}
                      className="flex flex-col gap-1 rounded-lg bg-warm-50 p-2 sm:flex-row sm:items-center sm:gap-4 sm:p-3"
                    >
                      <div className="flex items-center gap-4 sm:contents">
                        <div className="min-w-[80px] font-mono text-2xl font-bold text-warm-800">
                          {ex.formula}
                        </div>
                        <div className="text-2xl text-warm-400">→</div>
                      </div>
                      <div className="min-w-0 sm:flex-1">
                        <div className={`text-sm font-bold min-[360px]:text-base ${colors.text}`}>
                          {ex.name}
                        </div>
                        <div className="text-sm text-warm-600">{ex.explanation}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (last) {
                  setTeaching(false);
                } else {
                  setCurrentRule((prev) => prev + 1);
                  setRulePage((prev) => prev + 1);
                }
              }}
              className="w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600"
            >
              {last ? 'Byrja' : 'Áfram'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const clear = () => setPicked(null);

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={correctCount}
          total={total}
          onMenu={onBack}
          onAgain={() => {
            setItems(deal());
            clear();
            run.restart();
          }}
        />
      </div>
    );
  }

  // What is right, what the options are, and the reason under the verdict. The
  // panel prints `Rétt!` or `Rangt` itself.
  let right: string;
  let options: Choice[];
  let explanation: string;
  let misconception: string | undefined;
  if (item.kind === 'element') {
    const { element } = item;
    right = element.isMetal ? 'metal' : 'nonmetal';
    options = METAL_OPTIONS;
    explanation = run.isRight
      ? element.hint
      : `${element.name} er ${element.isMetal ? 'málmur' : 'málmleysingi'}. ${element.hint}`;
  } else {
    const { question } = item;
    right = question.options[question.correctIndex];
    options = item.options.map((option) => ({ id: option, label: option }));
    explanation = run.isRight
      ? question.hints.solution
      : run.showAnswer
        ? `Rétt svar: ${right}. ${question.hints.solution}`
        : picked
          ? question.reasons[picked]
          : '';
    misconception = run.showAnswer ? MISCONCEPTIONS[question.ruleId] : undefined;
  }

  const rule =
    item.kind === 'rule' ? namingRules.find((r) => r.id === item.question.ruleId) : undefined;
  const colors = rule ? RULE_COLORS[rule.color] : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-2xl'}`}>
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />

        <div className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => choicesRef.current}
            prompt={
              item.kind === 'element' ? (
                <div className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 text-center phone:p-2">
                  <p id="nk-l1-question" className="text-sm font-semibold text-warm-700">
                    Málmur eða málmleysingi?
                  </p>
                  <p className="font-mono text-5xl font-bold text-warm-800 phone:text-4xl">
                    {item.element.symbol}
                  </p>
                  <p className="text-lg text-warm-600 phone:text-base">{item.element.name}</p>
                </div>
              ) : (
                <div
                  className={`${colors?.light} border-2 ${colors?.border} rounded-xl p-4 phone:p-3`}
                >
                  <p className="mb-1 text-sm font-medium text-warm-600">{rule?.title}</p>
                  <p
                    id="nk-l1-question"
                    className="text-lg font-bold text-warm-800 sm:text-xl phone:text-base"
                  >
                    {item.question.question}
                  </p>
                  {item.question.formula && (
                    <p className="mt-3 rounded-lg bg-white py-3 text-center font-mono text-3xl font-bold text-warm-800 phone:mt-2 phone:py-1.5 phone:text-2xl">
                      {item.question.formula}
                    </p>
                  )}
                </div>
              )
            }
            control={
              <Choices
                groupRef={choicesRef}
                labelledBy="nk-l1-question"
                options={options}
                chosen={picked}
                onChoose={setPicked}
                disabled={answered}
                twoUp={item.kind === 'element'}
                phoneTwoUp={item.kind === 'rule' && shortOptions(item.question.options)}
              />
            }
            verdict={
              answered ? (
                <div onClickCapture={dropEarlyClicks(armed)}>
                  <FeedbackPanel
                    key={`${index}-${run.attempts}`}
                    feedback={{ isCorrect: run.isRight, explanation, misconception }}
                    config={{ showExplanation: true, showMisconceptions: Boolean(misconception) }}
                  />
                </div>
              ) : null
            }
            actions={
              <PracticeActions
                // An element has two options: the other one is the answer, so
                // there is no second try.
                run={item.kind === 'element' ? { ...run, canRetry: false } : run}
                onCheck={() => {
                  if (picked !== null) run.check(picked === right);
                }}
                onRetry={() => {
                  clear();
                  run.retry();
                  setRetries((n) => n + 1);
                }}
                onNext={() => {
                  clear();
                  run.next();
                }}
                canCheck={picked !== null}
              />
            }
          />
        </div>

        {/* What to look at, kept under the buttons so the question, the options
            and `Athuga` come first on a phone. */}
        <div className="mt-4 rounded-xl bg-white/70 p-3 text-xs phone:mt-3">
          {item.kind === 'element' ? (
            // Where on the table, not a rule: group 1 holds hydrogen and groups
            // 13–16 mix metals and non-metals (decision 40 (b)).
            <>
              <h2 className="mb-2 text-sm font-semibold text-warm-700">
                {t('level1.ui.remember', 'Mundu:')}
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded bg-blue-50 p-2">
                  <span className="font-bold text-blue-700">
                    {t('level1.ui.metalsGroups', 'Málmar:')}
                  </span>{' '}
                  vinstra megin og í miðju (flokkar 1–12, nema vetni)
                </div>
                <div className="rounded bg-orange-50 p-2">
                  <span className="font-bold text-orange-700">
                    {t('level1.ui.nonmetalsGroups', 'Málmleysingjar:')}
                  </span>{' '}
                  efst til hægri (flokkar 14–18, að hluta)
                </div>
              </div>
            </>
          ) : (
            <>
              <h2 className="mb-2 text-sm font-semibold text-warm-700">
                {t('level1.ui.cheatSheet', 'Minnisblað:')}
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded bg-blue-50 px-1 py-2 sm:p-2">
                  <span className="font-bold text-blue-700">
                    {t('level1.ui.refIonic', 'Jónaefni:')}
                  </span>{' '}
                  málmur + -íð
                </div>
                <div className="rounded bg-purple-50 px-1 py-2 sm:p-2">
                  <span className="font-bold text-purple-700">
                    {t('level1.ui.refVariable', 'Breytileg:')}
                  </span>{' '}
                  rómverskar tölur
                </div>
                <div className="rounded bg-teal-50 px-1 py-2 sm:p-2">
                  <span className="font-bold text-teal-700">
                    {t('level1.ui.refPolyatomic', 'Fjölatóma:')}
                  </span>{' '}
                  sérstök nöfn
                </div>
                <div className="rounded bg-orange-50 px-1 py-2 sm:p-2">
                  <span className="font-bold text-orange-700">
                    {t('level1.ui.refMolecular', 'Sameindaefni:')}
                  </span>{' '}
                  grísk forskeyti
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
