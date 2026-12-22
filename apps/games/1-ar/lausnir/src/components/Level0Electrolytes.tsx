import { useEffect, useRef, useState } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useIsWide, useScreenTop } from '@shared/utils';

import { CLASSES, KIND_NAMES, SOLUTES, classOf, type ElectrolyteClass } from '../data/electrolytes';

/**
 * Stig 0 — Rafkleyfi.
 *
 * A teaching page, then one practice loop (`docs/game-ux-standard.md`): choose
 * the class, `Athuga`, and a wrong first try is asked whether the class it
 * chose fits, never told the answer. A right second try counts; a second wrong
 * try prints the answer. Same shape as `1-ar/dimensional-analysis`'s Stig 0,
 * the platform's precedent for prerequisite content inside an existing
 * three-level game — and it is Stig 0 rather than Stig 4 because Siggi ruled
 * on 2026-08-29 that there is no Level 4.
 *
 * Icelandic is hardcoded here, again following that precedent: writing `en`
 * and `pl` blocks would mean inventing Polish chemistry terminology against no
 * glossary, and `useGameI18n`'s `t()` falls back to Icelandic for a missing
 * key anyway.
 *
 * **The bulb never lights before the class is known.** An unlit bulb is the
 * picture for "órafkleyft efni", so the apparatus is drawn with no verdict
 * until the answer is right or has been printed
 * (`ORPHANED_GAMES_ASSESSMENT.md:320`).
 */

interface Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = 'Stig 0: Rafkleyfi';
const QUESTION = 'Hvers konar efni er þetta í vatni?';
const ORDER: ElectrolyteClass[] = ['sterkur', 'veikur', 'orafkleyft'];

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600';

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function Level0Electrolytes({ onComplete, onBack }: Props) {
  const [teaching, setTeaching] = useState(true);
  const [items, setItems] = useState(() => shuffle(SOLUTES));
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const [choice, setChoice] = useState<ElectrolyteClass | null>(null);
  const [retries, setRetries] = useState(0);
  const choicesRef = useRef<HTMLDivElement>(null);

  const wide = useIsWide();
  // The teaching page, the practice and the result each replace the screen: it
  // opens at its heading.
  useScreenTop(teaching ? 'teach' : done ? 'done' : 'play', { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  if (teaching) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <p className="mb-6 text-warm-700 phone:mb-4">
            Settu tvo málmstauta ofan í glas og tengdu peru við. Hreint vatn leiðir varla nokkurn
            straum. En leystu eitthvað upp í því og stundum kviknar á perunni — stundum skært,
            stundum dauft, stundum alls ekki. Það sem ræður því er hvort efnið{' '}
            <em>klofnar í jónir</em> þegar það leysist.
          </p>

          <div className="mb-6 grid gap-4 sm:grid-cols-3 phone:mb-4 phone:gap-3">
            {ORDER.map((id) => (
              <div
                key={id}
                className="rounded-xl border-2 border-warm-200 bg-white p-4 text-center phone:p-3"
              >
                <Bulb state={CLASSES[id].bulb} />
                <h2 className="mt-3 font-bold text-warm-800">{CLASSES[id].name}</h2>
                <p className="mt-1 text-sm text-warm-600">{CLASSES[id].description}</p>
              </div>
            ))}
          </div>

          <div className="mb-6 rounded-xl bg-orange-50 p-5 phone:mb-4 phone:p-3">
            <h2 className="mb-2 font-bold text-orange-800">Hvernig þekkirðu þau í sundur?</h2>
            <ul className="space-y-2 text-sm text-orange-900">
              <li>
                <strong>Leysanlegt jónaefni</strong> er þegar byggt úr jónum. Vatnið dregur þær í
                sundur og lausnin fyllist af jónum — sterkur rafkleyfi.
              </li>
              <li>
                <strong>Sterk sýra eða sterkur basi</strong> klofnar líka algjörlega. Sterkur
                rafkleyfi.
              </li>
              <li>
                <strong>Veik sýra eða veikur basi</strong> klofnar aðeins að hluta. Fáar jónir —
                veikur rafkleyfi.
              </li>
              <li>
                <strong>Sameindaefni</strong> leysist upp án þess að mynda jónir. Órafkleyft efni.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-5 phone:p-3">
            <h2 className="mb-2 font-bold text-amber-800">Gildran</h2>
            <p className="text-sm text-amber-900">
              Að <strong>leysast upp</strong> og að <strong>klofna í jónir</strong> eru ekki sami
              hluturinn. Sykur leysist frábærlega í vatni og sykurvatn leiðir samt engan straum:
              sykursameindirnar dreifast heilar um vatnið. Og öfugt — það að efni sé hættulegt segir
              ekkert um hvort það er sterkt. Flússýra ætir gler og er samt veik sýra.
            </p>
          </div>
        </div>

        <button type="button" onClick={() => setTeaching(false)} className={ORANGE}>
          Byrja
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setItems(shuffle(SOLUTES));
          setChoice(null);
          run.restart();
        }}
      >
        Nú veistu hvað verður um efnið þegar það leysist. Næst er spurt hversu mikið af því er í
        lausninni. Það er styrkur, og um hann snýst Stig 1.
      </ResultScreen>
    );
  }

  const item = items[index];
  const truth = classOf(item);
  const known = run.isRight || run.showAnswer;

  const check = () => {
    if (choice === null) return;
    run.check(choice === truth);
  };
  const retry = () => {
    setChoice(null);
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setChoice(null);
    run.next();
  };

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is the reason
  // under it. A first wrong try is asked about the class it chose, never told
  // the answer.
  const why = `${KIND_NAMES[item.kind]}. ${item.why}`;
  const explanation = run.isRight
    ? why
    : run.showAnswer
      ? `Rétt svar: ${CLASSES[truth].name}. ${why}`
      : choice
        ? `${CLASSES[choice].name}: ${CLASSES[choice].description} Á það við hér?`
        : '';

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => choicesRef.current}
          prompt={
            <div className="flex items-center gap-4 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:gap-3 phone:p-3">
              {/* No verdict before the class is known: an unlit bulb *is* the
                  answer for a non-electrolyte, so it cannot be on screen yet. */}
              <div className="shrink-0">
                <Bulb small state={known ? CLASSES[truth].bulb : 'unknown'} />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-2xl text-warm-900 sm:text-3xl">{item.formula}</p>
                <p className="text-lg font-semibold text-warm-800 phone:text-base">{item.name}</p>
                {/* The observable never names the class — that split is the fix
                    for the old game's leak, where all fifteen descriptions gave
                    it away. */}
                <p className="mt-1 text-sm text-warm-600">{item.observable}</p>
              </div>
            </div>
          }
          control={
            <>
              <p id="lausnir-l0-question" className="mb-2 font-semibold text-warm-800">
                {QUESTION}
              </p>
              <div
                ref={choicesRef}
                role="radiogroup"
                tabIndex={-1}
                aria-labelledby="lausnir-l0-question"
                className="grid gap-2 outline-none"
              >
                {ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={choice === id}
                    disabled={answered}
                    onClick={() => setChoice(id)}
                    className={`min-h-11 rounded-lg border-2 px-3 py-2 text-left font-semibold transition-colors disabled:cursor-not-allowed ${
                      choice === id
                        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                        : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                    } ${
                      // Once the verdict shows, a phone keeps only the class that was picked.
                      answered && choice !== id ? 'phone:hidden' : ''
                    }`}
                  >
                    {CLASSES[id].name}
                  </button>
                ))}
              </div>
            </>
          }
          verdict={
            answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation }}
                  config={{ showExplanation: true }}
                />
                {known && (
                  <p
                    className={`rounded-lg border border-warm-200 bg-warm-50 p-2 text-sm text-warm-800 ${
                      item.dissociation ? 'font-mono' : ''
                    }`}
                  >
                    {item.dissociation ?? 'Engin klofnunarjafna — efnið myndar engar jónir.'}
                  </p>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={choice !== null}
            />
          }
        />
      </div>
    </div>
  );
}

/**
 * The conductivity apparatus: two electrodes in a beaker with a bulb.
 *
 * Brown's §11.2 figure, and the platform had no conductivity visual of any
 * kind before this. Brightness is also written out in text beneath, so the
 * three states do not depend on telling shades of yellow apart.
 */
function Bulb({
  state,
  small = false,
}: {
  state: 'bright' | 'dim' | 'off' | 'unknown';
  /** The drill's bulb: a little smaller on a phone. The teaching page keeps its size. */
  small?: boolean;
}) {
  const fill = {
    bright: '#facc15',
    dim: '#fef3c7',
    off: '#e7e5e4',
    unknown: '#f5f5f4',
  }[state];
  const label = {
    bright: 'Björt pera',
    dim: 'Dauf pera',
    off: 'Slökkt pera',
    unknown: 'Ekki mælt enn',
  }[state];

  return (
    <div className="text-center">
      <svg
        viewBox="0 0 80 90"
        className={`mx-auto h-24 w-20 ${small ? 'phone:h-16 phone:w-14' : ''}`}
        role="img"
        aria-label={label}
      >
        <circle
          cx="40"
          cy="20"
          r="14"
          fill={fill}
          stroke="#78716c"
          strokeWidth="2"
          strokeDasharray={state === 'unknown' ? '3 3' : undefined}
        />
        {state === 'bright' && (
          <g stroke="#eab308" strokeWidth="2" strokeLinecap="round">
            <line x1="40" y1="0" x2="40" y2="4" />
            <line x1="62" y1="20" x2="66" y2="20" />
            <line x1="18" y1="20" x2="14" y2="20" />
          </g>
        )}
        <line x1="30" y1="32" x2="24" y2="52" stroke="#78716c" strokeWidth="2" />
        <line x1="50" y1="32" x2="56" y2="52" stroke="#78716c" strokeWidth="2" />
        <rect x="20" y="52" width="8" height="24" fill="#a8a29e" />
        <rect x="52" y="52" width="8" height="24" fill="#a8a29e" />
        <path d="M12 50 L12 86 L68 86 L68 50" fill="none" stroke="#57534e" strokeWidth="2" />
        <rect x="13" y="60" width="54" height="25" fill="#bae6fd" opacity="0.6" />
      </svg>
      <p className={`mt-1 text-xs text-warm-600 ${small ? 'phone:mt-0' : ''}`}>{label}</p>
    </div>
  );
}
