import { useEffect, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import {
  useArmedAfter,
  useArmedSince,
  useIsWide,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { Choices } from './Choices';
import {
  TYPE_PATTERNS,
  challenges,
  fadePart,
  foldLetters,
  greekPrefixes,
  nameKey,
  supportLadder,
  typeNames,
  type CompoundType,
} from '../data/challenges';
import { dropEarlyClicks } from '../utils/dropEarlyClicks';
import { nameSlip } from '../utils/nameSlips';

export { challenges, foldLetters, greekPrefixes, nameKey, supportLadder } from '../data/challenges';

interface Level2Props {
  t: (key: string, fallback?: string) => string;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/** The three steps a compound is worked in. */
type Step = 'type' | 'build' | 'name';
const STEP_NUMBER: Record<Step, number> = { type: 1, build: 2, name: 3 };

const SUPPORT = supportLadder(challenges);

/**
 * What a wrong type is told: what the type chosen needs, and the question
 * whether this compound has it. It describes the choice, never the answer.
 */
export const TYPE_CHECKS: Record<CompoundType, string> = {
  'ionic-simple':
    'Einfalt jónaefni er úr málmi sem hefur alltaf sömu hleðslu og einum málmleysingja. Á það við hér?',
  'ionic-variable':
    'Þá þarf málmurinn að geta haft fleiri en eina hleðslu, eins og járn, kopar, tin og blý. Á það við hér?',
  'ionic-polyatomic':
    'Þá þarf að vera hópur atóma í formúlunni sem myndar eina jón, eins og SO₄, NO₃, CO₃ eða OH. Á það við hér?',
  molecular: 'Sameindaefni eru eingöngu úr málmleysingjum. Á það við hér?',
};

const TYPE_COLORS: Record<string, { border: string; text: string; light: string }> = {
  blue: { border: 'border-blue-400', text: 'text-blue-800', light: 'bg-blue-50' },
  purple: { border: 'border-purple-400', text: 'text-purple-800', light: 'bg-purple-50' },
  teal: { border: 'border-teal-400', text: 'text-teal-800', light: 'bg-teal-50' },
  orange: { border: 'border-orange-400', text: 'text-orange-800', light: 'bg-orange-50' },
};

const TYPE_OPTIONS = (Object.keys(typeNames) as CompoundType[]).map((type) => ({
  id: type,
  label: typeNames[type].name,
  detail: typeNames[type].description,
}));

/**
 * Stig 2: twelve compounds, each worked in three steps
 * (`docs/game-ux-standard.md`, an item with steps).
 *
 *   1. Its type, picked from four and checked with `Athuga`. It must be right
 *      before the next step opens, so a wrong one has `Reyna aftur` and no
 *      `Næsta`, and is told what the type chosen needs. The type is never
 *      printed as an answer: the next step shows it.
 *   2. How the name is built: teaching, ending in `Áfram`. Support is
 *      withdrawn per type (`supportLadder`).
 *   3. The name, typed. A wrong first try is told the first thing wrong with
 *      it (`nameSlip`) and may try again; the second wrong try prints the name.
 *
 * A compound counts when its type was right within two tries and its name was
 * right before it was printed.
 */
export function Level2({ t, onComplete, onBack }: Level2Props) {
  const title = `${t('levels.level2.name', 'Stig 2')}: ${t('levels.level2.title', 'Æfing með leiðsögn')}`;
  // The run is the name step: its tries, its verdict, the count.
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, total } = run;
  const challenge = challenges[index];
  const typeInfo = typeNames[challenge.type];
  const colors = TYPE_COLORS[typeInfo.color];
  const support = SUPPORT[index];

  const [step, setStep] = useState<Step>('type');
  const [pickedType, setPickedType] = useState<CompoundType | null>(null);
  // The type the verdict on screen is about: the one checked and found wrong.
  const [wrongType, setWrongType] = useState<CompoundType | null>(null);
  const [typeMisses, setTypeMisses] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [retries, setRetries] = useState(0);
  // Names got right in a compound whose type took more than two tries: the run
  // counts them, the level does not.
  const [lost, setLost] = useState(0);
  const correct = run.correctCount - lost;

  const typesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const wide = useIsWide();
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // The hint button goes when it is pressed: focus moves to the hint, and a
  // phone shows it with `Athuga` under it. Keyed on the hint alone, so it does
  // not run again when `Reyna aftur` takes the verdict away.
  useRevealAfterCommit(showHint, () => ({
    bottom: cardRef.current?.querySelector('[data-practice-actions]') ?? null,
    tops: [hintRef.current],
    focus: hintRef.current,
  }));

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correct, total);
  }, [done, correct, total]);

  // What stands where a button was takes no press for 400 ms: a double tap on
  // `Athuga` must not press `Reyna aftur`, and one on `Reyna aftur` must not
  // check the same answer again. A tap that lands on a fresh verdict is
  // dropped too, so it cannot fold "Af hverju?" shut unread.
  const armed = useArmedAfter(400, `${run.armKey}:${step}:${wrongType}:${retries}`);
  const afterRetry = useArmedSince(400);

  const clearItem = () => {
    setStep('type');
    setPickedType(null);
    setWrongType(null);
    setTypeMisses(0);
    setUserAnswer('');
    setShowHint(false);
  };

  const checkType = () => {
    if (pickedType === null) return;
    if (pickedType === challenge.type) {
      setStep('build');
      return;
    }
    setWrongType(pickedType);
    setTypeMisses((n) => n + 1);
  };

  const retryType = () => {
    afterRetry.mark();
    setWrongType(null);
    setPickedType(null);
    setRetries((n) => n + 1);
  };

  const isRight = foldLetters(userAnswer) === foldLetters(challenge.correctName);
  // Right, but typed without some of its Icelandic letters (decision 36 (c)).
  const misspelt = isRight && nameKey(userAnswer) !== nameKey(challenge.correctName);
  const typeMissed = typeMisses >= 2;

  const checkName = () => {
    if (answered || !userAnswer.trim()) return;
    if (isRight && typeMissed) setLost((n) => n + 1);
    run.check(isRight);
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={correct}
          total={total}
          onMenu={onBack}
          onAgain={() => {
            clearItem();
            setLost(0);
            run.restart();
          }}
        />
      </div>
    );
  }

  const formula = (
    <div className="rounded-2xl bg-warm-100 p-4 text-center sm:p-6 phone:p-2">
      <p className="text-sm text-warm-600">
        Skref {STEP_NUMBER[step]} af 3<span className="sr-only">: </span>
      </p>
      <p className="font-mono text-4xl font-bold text-warm-800 md:text-5xl phone:text-3xl">
        {challenge.formula}
      </p>
      {step !== 'type' && (
        <p className={`mt-1 text-sm font-semibold ${colors.text}`}>
          {step === 'build' ? 'Rétt tegund: ' : 'Tegund: '}
          {typeInfo.name}
        </p>
      )}
    </div>
  );

  let frame;
  if (step === 'type') {
    frame = (
      <PracticeFrame
        itemKey={`${index}:type`}
        answered={wrongType !== null}
        retries={retries}
        retryFocus={() => typesRef.current}
        prompt={
          <>
            {formula}
            <p
              id="nk-l2-type"
              className="mt-3 text-center text-base font-bold text-warm-700 sm:text-lg phone:mt-2"
            >
              Hvaða tegund efnasambands er þetta?
            </p>
          </>
        }
        control={
          <Choices
            groupRef={typesRef}
            labelledBy="nk-l2-type"
            options={TYPE_OPTIONS}
            chosen={pickedType}
            onChoose={(type) => setPickedType(type as CompoundType)}
            disabled={wrongType !== null}
            phoneTwoUp
          />
        }
        verdict={
          wrongType !== null ? (
            <div onClickCapture={dropEarlyClicks(armed)}>
              <FeedbackPanel
                key={`${index}-type-${typeMisses}`}
                feedback={{ isCorrect: false, explanation: TYPE_CHECKS[wrongType] }}
                config={{ showExplanation: true }}
              />
            </div>
          ) : null
        }
        actions={
          <div className="flex gap-3 phone:gap-2">
            {wrongType === null ? (
              <ActionButton
                key="check"
                onClick={afterRetry.guard(checkType)}
                disabled={pickedType === null}
              >
                Athuga
              </ActionButton>
            ) : (
              <ActionButton key="retry" kind="help" onClick={armed(retryType)}>
                Reyna aftur
              </ActionButton>
            )}
          </div>
        }
      />
    );
  } else if (step === 'build') {
    frame = (
      <PracticeFrame
        itemKey={`${index}:build`}
        answered={false}
        // The three steps are one frame, which reads a change in this count as
        // `Reyna aftur`: left out here it would go 1, 0, 1 after a wrong type,
        // and the name step would open with the keyboard up.
        retries={retries}
        prompt={formula}
        control={
          <div className="space-y-3">
            <h2 className="text-center text-base font-bold text-warm-700 sm:text-lg">
              Hvernig er nafnið byggt upp?
            </h2>
            <div className={`${colors.light} border-2 ${colors.border} rounded-xl p-4 phone:p-3`}>
              <p className="mb-3 text-warm-700 phone:mb-2">{challenge.steps.identifyType}</p>
              <div className="space-y-2 rounded-lg bg-white p-4 phone:p-3">
                {support === 'none' ? (
                  <div className="text-warm-700">
                    <div className="mb-1 font-bold">
                      {t('level2.ui.pattern', 'Mynstrið fyrir þessa tegund:')}
                    </div>
                    <div>{TYPE_PATTERNS[challenge.type]}</div>
                  </div>
                ) : (
                  challenge.steps.nameParts.map((part, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warm-200 text-sm font-bold">
                        {idx + 1}
                      </span>
                      <span>{fadePart(part, support)}</span>
                    </div>
                  ))
                )}
                <p className="mt-2 border-t pt-2 font-bold text-warm-700">
                  {t('level2.ui.nowBuildIt', 'Byggðu nafnið upp eftir reglunni.')}
                </p>
              </div>
            </div>

            {challenge.type === 'molecular' && (
              <div className="rounded-xl bg-orange-50 p-4 phone:p-3">
                <div className="mb-2 font-bold text-orange-800">
                  {t('level2.ui.greekPrefixes', 'Grísk forskeyti:')}
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  {greekPrefixes.slice(0, 8).map((p) => (
                    <div key={p.count} className="rounded bg-white p-2 text-center">
                      <span className="font-bold">{p.count}</span> = {p.prefix.replace('-', '')}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        }
        verdict={null}
        actions={
          <div className="flex gap-3 phone:gap-2">
            <ActionButton onClick={armed(() => setStep('name'))}>Áfram</ActionButton>
          </div>
        }
      />
    );
  } else {
    // The reason under the verdict; the panel prints `Rétt!` or `Rangt` itself.
    const explanation = run.isRight
      ? misspelt
        ? `Skrifaðu það samt með íslensku stöfunum: ${challenge.correctName}. ${challenge.steps.finalName}`
        : challenge.steps.finalName
      : run.showAnswer
        ? `Rétt nafn: ${challenge.correctName}. ${challenge.steps.finalName}`
        : nameSlip(challenge, userAnswer);
    frame = (
      <PracticeFrame
        itemKey={`${index}:name`}
        answered={answered}
        retries={retries}
        retryFocus={() => inputRef.current}
        prompt={
          <>
            {formula}
            <p className="mt-2 text-center text-sm text-warm-600">{challenge.steps.identifyType}</p>
          </>
        }
        control={
          <div className="space-y-3">
            <label
              htmlFor="nk-l2-name"
              className="block text-center text-base font-bold text-warm-700 sm:text-lg"
            >
              Skrifaðu nafnið
            </label>
            <input
              id="nk-l2-name"
              ref={inputRef}
              type="text"
              value={userAnswer}
              readOnly={answered}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder={t('level2.ui.typeHere', 'Skrifaðu nafnið hér...')}
              className="w-full rounded-xl border-2 border-warm-300 p-3 text-center text-lg font-bold focus:border-kvenno-orange focus:outline-none read-only:bg-warm-50 sm:text-xl"
              // Enter checks as `Athuga` does: not a blank field, not while an
              // input method is still composing a word, and not within 400 ms
              // of `Reyna aftur`, which hands focus back to this field.
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) afterRetry.guard(checkName)();
              }}
              enterKeyHint="done"
              // A phone keyboard would otherwise "correct" a compound name it
              // does not know into some other word.
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
            />
            {showHint && (
              <p
                ref={hintRef}
                role="note"
                tabIndex={-1}
                className="rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 outline-none"
              >
                {challenge.hint}
              </p>
            )}
          </div>
        }
        verdict={
          answered ? (
            <div className="space-y-2" onClickCapture={dropEarlyClicks(armed)}>
              <FeedbackPanel
                key={`${index}-name-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation }}
                config={{ showExplanation: true }}
              />
              {run.isRight && typeMissed && (
                <VerdictDetail>
                  Efnið telst ekki með: tegundin kom ekki í tveimur tilraunum.
                </VerdictDetail>
              )}
            </div>
          ) : null
        }
        actions={
          <PracticeActions
            run={run}
            onCheck={checkName}
            onRetry={() => {
              afterRetry.mark();
              run.retry();
              setRetries((n) => n + 1);
            }}
            onNext={() => {
              clearItem();
              run.next();
            }}
            canCheck={userAnswer.trim() !== ''}
            secondary={showHint ? undefined : <HintButton onClick={() => setShowHint(true)} />}
          />
        }
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-2xl'}`}>
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />

        <div ref={cardRef} className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          {frame}
        </div>

        {/* The four patterns, kept under the buttons so the step comes first. */}
        <div className="mt-4 rounded-xl bg-white/70 p-3 phone:mt-3">
          <h2 className="mb-2 text-sm font-semibold text-warm-700">
            {t('level2.ui.quickRef', 'Flýtileiðbeiningar:')}
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
            <div className="rounded border border-blue-200 bg-blue-50 p-2">
              <div className="font-bold text-blue-700">Jónaefni</div>
              <div className="text-blue-700">málmur + -íð</div>
            </div>
            <div className="rounded border border-purple-200 bg-purple-50 p-2">
              <div className="font-bold text-purple-700">Breytileg</div>
              <div className="text-purple-700">málmur(X) + -íð</div>
            </div>
            <div className="rounded border border-teal-200 bg-teal-50 p-2">
              <div className="font-bold text-teal-700">Fjölatóma</div>
              <div className="text-teal-700">málmur + jón</div>
            </div>
            <div className="rounded border border-orange-200 bg-orange-50 p-2">
              <div className="font-bold text-orange-700">Sameindaefni</div>
              <div className="text-orange-700">forskeyti + -íð</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
