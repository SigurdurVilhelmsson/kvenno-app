/**
 * Gildisrafeindir og jónir: the bridge from electron configurations to Lewis-formúlur. A
 * teaching page with an ungraded Kanna comes first, then ten items on the shared practice loop
 * (`docs/game-ux-standard.md`): pick, `Athuga`, one second try, then the answer, ending
 * `N af M rétt`. Every answer is worked out from Z (`engine/gildi.ts`). A first wrong try says
 * what the option chosen would have meant; the last verdict shows the working.
 */

import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { shuffleArray, useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { GILDI_ITEMS, KANNA_ELEMENTS, NAME_OF, type GildiItem } from '../data/gildi';
import {
  atomConfig,
  ionConfig,
  ionLabel,
  lewisSides,
  sameSides,
  shorthand,
  fullText,
  sidesLabel,
  subshellText,
  valenceElectrons,
  valenceSubshells,
  type Sides,
} from '../engine/gildi';
import { rafeindir } from '../utils/electrons';

/** The section's name, on its menu card, its bar and its result. */
export const GILDI_TITLE = 'Gildisrafeindir og jónir';

interface Props {
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

const NOBLE_NAME: Record<string, string> = { He: 'helíum', Ne: 'neon', Ar: 'argon', Kr: 'krypton' };

/** The key of an item, from Z. */
export function answerOf(item: GildiItem): number | Sides | string {
  if (item.kind === 'gildi') return valenceElectrons(item.z);
  if (item.kind === 'lewis') return lewisSides(valenceElectrons(item.z));
  return shorthand(ionConfig(item.z, item.charge));
}

export function isAnswer(item: GildiItem, value: number | Sides | string): boolean {
  const key = answerOf(item);
  if (item.kind === 'lewis') return sameSides(key as Sides, value as Sides);
  return key === value;
}

const optionKey = (value: number | Sides | string) =>
  Array.isArray(value) ? value.join('') : String(value);

/** The working shown after an answer, worked out from Z like the key. */
export function explanation(item: GildiItem): string[] {
  const name = NAME_OF[item.symbol];
  const atom = atomConfig(item.z);
  if (item.kind !== 'jon') {
    const valence = valenceSubshells(item.z);
    const n = valence[0].n;
    const v = valenceElectrons(item.z);
    const lines = [
      `${name} (Z = ${item.z}): ${shorthand(atom)}.`,
      `Hæsta n er ${n}, svo gildisrafeindirnar eru ${valence.map(subshellText).join(' ')}: ${v} talsins.`,
    ];
    if (atom.some((s) => s.l === 2 && s.n === n - 1 && s.e === 10)) {
      lines.push(`Fullfyllt ${n - 1}d-undirhvolf telst til kjarnarafeinda.`);
    }
    if (item.kind === 'lewis') {
      lines.push(
        `Lewis-táknið hefur ${v} punkta, einn á hverja hlið áður en nokkur hlið fær annan.`
      );
    }
    return lines;
  }
  const ion = ionLabel(item.symbol, item.charge);
  const result = shorthand(ionConfig(item.z, item.charge));
  const count = Math.abs(item.charge);
  const lines = [`${name}: ${shorthand(atom)}.`];
  if (item.charge > 0) {
    lines.push(
      item.z >= 21 && item.z <= 30
        ? `${ion} hefur misst ${count} ${rafeindir(count)}. Hliðarmálmur missir 4s-rafeindirnar á undan 3d, svo ${ion} er ${result}.`
        : `${ion} hefur misst ${count} ${rafeindir(count)}, úr ysta hvolfinu, svo ${ion} er ${result}.`
    );
  } else {
    lines.push(
      `${ion} hefur fengið ${count} ${rafeindir(count)}, sem fara í næstu lausu svigrúm, svo ${ion} er ${result}.`
    );
  }
  const bare = /^\[(\w+)\]$/.exec(result);
  if (bare) lines.push(`Það er sama rafeindaskipan og ${NOBLE_NAME[bare[1]]}.`);
  return lines;
}

const DOT = 4.5;
/** Where each side's dots sit, about a symbol centred at (50, 50). */
const PLACES: readonly ((k: number, of: number) => [number, number])[] = [
  (k, of) => [50 + (of === 2 ? (k ? 8 : -8) : 0), 16],
  (k, of) => [84, 50 + (of === 2 ? (k ? 8 : -8) : 0)],
  (k, of) => [50 + (of === 2 ? (k ? 8 : -8) : 0), 84],
  (k, of) => [16, 50 + (of === 2 ? (k ? 8 : -8) : 0)],
];

export function LewisSymbol({
  symbol,
  sides,
  size = 80,
}: {
  symbol: string;
  sides: Sides;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={`${symbol}, ${sidesLabel(sides)}`}
    >
      <text
        x="50"
        y="51"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="34"
        fontWeight="700"
        fill="currentColor"
      >
        {symbol}
      </text>
      {sides.flatMap((of, side) =>
        Array.from({ length: of }, (_, k) => {
          const [cx, cy] = PLACES[side](k, of);
          return <circle key={`${side}-${k}`} cx={cx} cy={cy} r={DOT} fill="currentColor" />;
        })
      )}
    </svg>
  );
}

function Kanna() {
  const [z, setZ] = useState(15);
  const element = KANNA_ELEMENTS.find((e) => e.z === z)!;
  const atom = atomConfig(z);
  const valence = valenceSubshells(z);
  const v = valenceElectrons(z);
  const ion = element.ion;
  return (
    <section
      aria-labelledby="gildi-kanna"
      className="space-y-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 phone:p-3"
    >
      <h2 id="gildi-kanna" className="text-lg font-bold text-teal-800">
        Kannaðu: frá rafeindaskipan að Lewis-tákni
      </h2>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-teal-900">Frumefni</legend>
        <div className="flex flex-wrap gap-1.5">
          {KANNA_ELEMENTS.map((e) => (
            <button
              key={e.z}
              type="button"
              onClick={() => setZ(e.z)}
              aria-pressed={e.z === z}
              aria-label={e.name}
              className={`w-11 rounded-lg border-2 py-1 text-sm font-semibold pointer-coarse:min-h-11 ${
                e.z === z
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-100'
              }`}
            >
              {e.symbol}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        <div className="shrink-0 rounded-lg bg-white p-2 text-warm-900 shadow-sm">
          <LewisSymbol symbol={element.symbol} sides={lewisSides(v)} size={96} />
        </div>
        <dl aria-live="polite" className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="font-semibold text-teal-900">Frumefni</dt>
          <dd>
            {element.name}, Z = {z}
          </dd>
          <dt className="font-semibold text-teal-900">Rafeindaskipan</dt>
          <dd className="font-mono">{fullText(atom)}</dd>
          <dt className="font-semibold text-teal-900">Stytt</dt>
          <dd className="font-mono">{shorthand(atom)}</dd>
          <dt className="font-semibold text-teal-900">Gildisrafeindir</dt>
          <dd>
            <span className="font-mono">{valence.map(subshellText).join(' ')}</span>: {v}
          </dd>
          <dt className="font-semibold text-teal-900">Jón</dt>
          <dd>
            {ion === undefined ? (
              'myndar sjaldan jón'
            ) : (
              <>
                {ionLabel(element.symbol, ion)}:{' '}
                <span className="font-mono">{shorthand(ionConfig(z, ion))}</span>
              </>
            )}
          </dd>
        </dl>
      </div>
      <p className="text-sm text-warm-700">
        Gakktu eftir þriðju lotu, frá Na til Ar: einum punkti fleira í hverju skrefi. Málmarnir
        missa gildisrafeindirnar og málmleysingjarnir fylla upp í átta, svo jónir beggja fá
        rafeindaskipan eðalgass.
      </p>
    </section>
  );
}

export function GildiScreen({ onComplete, onBack }: Props) {
  // Taught before it is asked; the Skýring link under the questions leads back here.
  const [phase, setPhase] = useState<'skilja' | 'aefa'>('skilja');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(GILDI_ITEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const [chosen, setChosen] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  // A new run shuffles the options again.
  const [round, setRound] = useState(0);

  const item = GILDI_ITEMS[Math.min(index, GILDI_ITEMS.length - 1)];
  const options = useMemo(
    () =>
      shuffleArray<{ value: number | Sides | string; slip?: string }>([...item.options]).map(
        (option) => ({ ...option, id: optionKey(option.value) })
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: re-shuffle when the item or the run changes
    [item, round]
  );
  const picked = options.find((option) => option.id === chosen) ?? null;

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new question brings the card's top back and focuses
  // the question.
  useScreenTop(phase === 'skilja' ? 'skilja' : done ? 'done' : `aefa-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the options, else the verdict
  // at the top, and focus on the verdict, not on Næsta (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, answerRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the options, not to <body>.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: answerRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" the practice.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const handleCheck = () => {
    if (picked) run.check(isAnswer(item, picked.value));
  };
  const clearItem = () => {
    setChosen(null);
    setRetrying(false);
  };
  const handleRetry = () => {
    run.retry();
    setChosen(null);
    setRetrying(true);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  const answerText = (it: GildiItem) => {
    const key = answerOf(it);
    if (it.kind === 'gildi') return `${key} gildisrafeindir`;
    if (it.kind === 'lewis') return sidesLabel(key as Sides);
    return String(key);
  };

  /** The reason under the verdict. The first wrong one says what is wrong, not the answer. */
  const reason = (): string => {
    const worked = explanation(item).join('\n');
    if (run.isRight) return worked;
    const slip = picked?.slip ?? null;
    if (!run.showAnswer) return slip ?? explanation(item)[0];
    return [`Rétt svar: ${answerText(item)}.`, slip, worked].filter(Boolean).join('\n');
  };

  // --- Teaching page ---
  if (phase === 'skilja') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={GILDI_TITLE} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            <section
              aria-labelledby="gildi-skilja"
              className="space-y-2 rounded-xl bg-blue-50 p-4 phone:p-3"
            >
              <h2 id="gildi-skilja" className="text-lg font-bold text-blue-800">
                Gildisrafeindir og kjarnarafeindir
              </h2>
              <p className="text-sm text-blue-900">
                Rafeindirnar í ysta hvolfinu, því sem hefur hæsta n, eru{' '}
                <strong>gildisrafeindir</strong>. Hinar eru <strong>kjarnarafeindir</strong>, og þær
                eru eðalgasið í styttu rafeindaskipaninni. Natríum er [Ne] 3s¹: ein gildisrafeind og
                tíu kjarnarafeindir.
              </p>
              <p className="text-sm text-blue-900">
                Fullfyllt d-undirhvolf undir ysta hvolfinu telst til kjarnans. Bróm er [Ar] 4s² 3d¹⁰
                4p⁵ og hefur sjö gildisrafeindir, 4s² 4p⁵. Hjá aðalflokkunum er fjöldinn sá sami
                niður hvern flokk: allir halógenarnir hafa sjö.
              </p>
            </section>

            <section
              aria-labelledby="gildi-lewis"
              className="space-y-2 rounded-xl bg-amber-50 p-4 phone:p-3"
            >
              <h2 id="gildi-lewis" className="text-lg font-bold text-amber-800">
                Lewis-tákn
              </h2>
              <p className="text-sm text-amber-900">
                <strong>Lewis-tákn</strong> er tákn frumefnisins með einum punkti fyrir hverja
                gildisrafeind. Punktarnir fara fyrst einn á hverja af fjórum hliðum og para sig svo,
                eins og rafeindirnar dreifast í p-svigrúmin eftir reglu Hunds.
              </p>
              <div className="flex flex-wrap justify-center gap-2 text-amber-950">
                {['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar'].map((symbol, i) => (
                  <LewisSymbol key={symbol} symbol={symbol} sides={lewisSides(i + 1)} size={56} />
                ))}
              </div>
              <p className="text-sm text-amber-900">
                Þetta eru Lewis-tákn þriðju lotu. Í næsta leik, Lewis-formúlum, verða punktarnir að
                tengjum og stökum rafeindapörum.
              </p>
            </section>

            <section
              aria-labelledby="gildi-jonir"
              className="space-y-2 rounded-xl bg-cyan-50 p-4 phone:p-3"
            >
              <h2 id="gildi-jonir" className="text-lg font-bold text-cyan-800">
                Rafeindaskipan jóna
              </h2>
              <p className="text-sm text-cyan-900">
                Katjón hefur misst rafeindir. Þær fara úr ysta hvolfinu, hæsta n, og innan þess úr p
                á undan s: Na⁺ er [Ne]. Anjón hefur fengið rafeindir, og þær fara í næstu lausu
                svigrúm eftir Aufbau-röð: Cl⁻ er [Ar].
              </p>
              <p className="text-sm text-cyan-900">
                <strong>Hliðarmálmar missa 4s-rafeindirnar á undan 3d</strong>, þótt 4s hafi fyllst
                fyrst. Járn er [Ar] 4s² 3d⁶, svo Fe²⁺ er [Ar] 3d⁶ og Fe³⁺ er [Ar] 3d⁵.
              </p>
            </section>

            <Kanna />

            <p className="text-xs text-warm-600">
              Heimild: Efnafræði 2e, kafli 6, „Rafeindabygging atóma (rafeindaskipan)“, og kafli 7,
              „Lewis-tákn og Lewis-myndir“.
            </p>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setPhase('aefa')}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={GILDI_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          >
            Gildisrafeindirnar ráða Lewis-tákninu og jónunum sem frumefnið myndar. Næst:
            Lewis-formúlur, þar sem punktarnir verða að tengjum.
          </ResultScreen>
        </div>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <SectionBar title={GILDI_TITLE} onBack={onBack} position={{ current: index + 1, total }} />
        <div ref={cardRef} className="space-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <div ref={questionRef}>
            <h2 data-item-start className="text-lg font-bold text-warm-800">
              {item.question}
            </h2>
          </div>

          {/* Pick, then Athuga. Nothing on an option says which was right: the verdict does. */}
          <OptionList
            groupRef={answerRef}
            options={options.map((option) => ({
              id: option.id,
              label:
                item.kind === 'lewis' ? (
                  <LewisSymbol symbol={item.symbol} sides={option.value as Sides} size={72} />
                ) : (
                  String(option.value)
                ),
            }))}
            selected={chosen}
            onSelect={setChosen}
            disabled={answered}
            label={item.question}
            className={item.kind === 'lewis' ? 'grid-cols-2' : 'sm:grid-cols-2'}
            optionClassName="justify-center text-center font-mono text-lg sm:text-lg"
          />

          {/* Athuga and Næsta are separate elements, never one button relabelled: the row
              after a check mounts with the verdict, and ignores a press for 400 ms. */}
          {!answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              canCheck={picked !== null}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga. The panel prints `Rétt!` or
              `Rangt` itself. */}
          {answered && (
            <div ref={verdictRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
              <FeedbackPanel
                feedback={{ isCorrect: run.isRight, explanation: reason() }}
                config={{
                  showExplanation: true,
                  showMisconceptions: false,
                  showRelatedConcepts: false,
                  showNextSteps: false,
                }}
              />
            </div>
          )}

          {answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              nextRef={nextRef}
            />
          )}
        </div>

        {/* The way back to the teaching page; the run keeps its place. */}
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setPhase('skilja')}
            className="text-sm text-warm-600 underline hover:text-warm-800 pointer-coarse:-my-3 pointer-coarse:py-3"
          >
            Skýring
          </button>
        </div>
      </div>
    </div>
  );
}
