import { useEffect, useRef, useState } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  useArmedSince,
  useIsWide,
  useScreenTop,
  type ScientificEntry,
  isEnterPress,
} from '@shared/utils';

import {
  ARITHMETIC_ITEMS,
  COUNT_ITEMS,
  ROUND_ITEMS,
  RULES,
  type ArithmeticItem,
  type CountItem,
  type RoundItem,
} from '../data/sigfig-items';
import { dotReadAsDecimal, dotReadAsDecimalNote } from '../utils/grading';
import { countSigFigs, readWritten, toggleSign } from '../utils/sigfigs';

/**
 * Stig 0 — Markverðir stafir.
 *
 * Siggi's ruling, 2026-09-19: significant figures live inside Einingagreining,
 * not in a game of their own. This is the teaching this game was missing while
 * already marking students on it — `Level3.tsx` shows a panel when the figure
 * count is wrong, and nothing had ever explained the rule.
 *
 * A teaching page with the four rules, then one practice run in three parts
 * (`docs/game-ux-standard.md`): count the figures, write a number to a given
 * precision, then the two arithmetic rules. Every item is committed with
 * `Athuga`; a wrong first try is told which rule or which slip to look at,
 * never the answer; a right second try counts; a second wrong try prints the
 * answer. The run ends on the result screen, `N af M rétt`.
 */

type Part = 'telja' | 'namunda' | 'reikna';

const PARTS: { id: Part; label: string }[] = [
  { id: 'telja', label: '1. Telja' },
  { id: 'namunda', label: '2. Námunda' },
  { id: 'reikna', label: '3. Reikna' },
];

type Item =
  | { part: 'telja'; item: CountItem }
  | { part: 'namunda'; item: RoundItem }
  | { part: 'reikna'; item: ArithmeticItem };

/** The run, in teaching order: the pairs in the data are deliberate. */
export const STIG0_ITEMS: Item[] = [
  ...COUNT_ITEMS.map((item) => ({ part: 'telja' as const, item })),
  ...ROUND_ITEMS.map((item) => ({ part: 'namunda' as const, item })),
  ...ARITHMETIC_ITEMS.map((item) => ({ part: 'reikna' as const, item })),
];

const TITLE = 'Stig 0: Markverðir stafir';

/** What a first wrong try at an arithmetic item is told, by the rule it tests. */
const ARITHMETIC_NUDGE: Record<ArithmeticItem['kind'], string> = {
  margfeldi:
    'Í margföldun og deilingu ræður sú mæling sem hefur fæsta markverða stafi. Teldu þá í hvorri tölu.',
  summa:
    'Í samlagningu og frádrætti ræður sú tala sem hefur fæsta aukastafi. Teldu aukastafina í hvorri tölu.',
};

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600';

interface Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/**
 * `rett` right; `stafir` the right number to the wrong precision; `veldi` the
 * right digits a power of ten out; `gildi` a wrong rounding; `ogilt` not
 * readable as a number, which does not use up the question.
 */
export type WrittenVerdict = 'rett' | 'stafir' | 'veldi' | 'gildi' | 'ogilt';

/**
 * Is the written answer right?
 *
 * **Both halves have to match**, and that is the lesson: `2,5` and `2,50` are
 * the same number and different answers. Comparing only the value would accept
 * the very mistake the step exists to correct.
 *
 * The answer arrives as digits and an optional power of ten (`readWritten`).
 * The value it is compared against comes from the item's number, never from
 * reading back the printed answer: `6,0 × 10¹` read with `parseStudentNumber`
 * is 6, which is how `6,0` came to be graded correct for sixty. The comparison
 * is exact, not within a tolerance — a tolerance would accept `0,00456` for
 * `0,00457`, which is a wrong rounding and the thing this step grades.
 *
 * The significant figures are counted on the digits as written. The power of
 * ten carries none, so `6,0` × 10¹ is two figures. `60,` is one, like `60`:
 * since decision 32 (b) a trailing comma changes nothing (rule 4).
 */
export function checkWritten(
  entry: ScientificEntry,
  item: { value: number; figures: number }
): WrittenVerdict {
  const written = readWritten(entry);
  if (written === null) return 'ogilt';

  const wanted = Number(item.value.toPrecision(item.figures));
  if (!(written.value > 0)) return 'gildi';

  // How many powers of ten apart the two are. Zero is the right value; a
  // whole number is the right digits with the comma or the power misplaced —
  // `6,0` for sixty — which is a different mistake from a wrong rounding.
  const shift = Math.log10(written.value / wanted);
  if (Math.abs(shift) > 1e-9) {
    return Math.abs(shift - Math.round(shift)) < 1e-9 ? 'veldi' : 'gildi';
  }
  return countSigFigs(written.digits) === item.figures ? 'rett' : 'stafir';
}

/**
 * A written number as two fields: the digits, `× 10`, and a power of ten.
 *
 * Stig 3 uses this row too, for the one kind of item that asks for scientific
 * notation, so the game has one way of writing it and not two. Both fields
 * raise the decimal keypad; that keypad has no minus key on an iPhone, so the
 * `±` button flips the sign of the power. It shows only on a touch screen — a
 * desktop keyboard has a minus key.
 *
 * Neither field carries a numeric placeholder. Stig 0's old one, `t.d. 2,50`,
 * was the answer to its own third item.
 */
export function WrittenNumberRow({
  entry,
  onChange,
  disabled = false,
  digitsLabel,
  fieldClassName = 'rounded-lg border-2 border-warm-300 py-2 text-lg',
  onEnter,
  enterKeyHint,
}: {
  entry: ScientificEntry;
  onChange: (patch: Partial<ScientificEntry>) => void;
  disabled?: boolean;
  /** The accessible name of the digits field. */
  digitsLabel: string;
  /** Border, padding and type size, so each level keeps its own look. */
  fieldClassName?: string;
  /** Enter in either field: send the answer (Stig 0) or move on to the next field (Stig 3). */
  onEnter?: () => void;
  /** The label on the phone keyboard's Enter key. */
  enterKeyHint?: 'done' | 'next';
}) {
  const onKeyDown = onEnter
    ? (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!isEnterPress(e)) return;
        e.preventDefault();
        onEnter();
      }
    : undefined;
  return (
    <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto sm:gap-2">
      <input
        {...DECIMAL_INPUT_PROPS}
        value={entry.mantissa}
        onChange={(e) => onChange({ mantissa: e.target.value })}
        onKeyDown={onKeyDown}
        enterKeyHint={enterKeyHint}
        disabled={disabled}
        autoComplete="off"
        aria-label={digitsLabel}
        className={`w-0 min-w-0 flex-1 px-3 sm:w-40 sm:flex-none ${fieldClassName}`}
      />
      {/* Grey until there is a power: a plainly written 1200 is not 1200 × 10. */}
      <span
        className={`shrink-0 whitespace-nowrap font-mono text-lg ${
          entry.exponent.trim() === '' ? 'text-warm-400' : 'text-warm-800'
        }`}
      >
        × 10
      </span>
      <input
        {...DECIMAL_INPUT_PROPS}
        value={entry.exponent}
        onChange={(e) => onChange({ exponent: e.target.value })}
        onKeyDown={onKeyDown}
        enterKeyHint={enterKeyHint}
        disabled={disabled}
        autoComplete="off"
        aria-label="Veldisvísir"
        placeholder="veldi"
        className={`w-14 shrink-0 px-1 text-center font-mono placeholder:text-sm sm:w-20 ${fieldClassName}`}
      />
      <button
        type="button"
        onClick={() => onChange({ exponent: toggleSign(entry.exponent) })}
        disabled={disabled}
        aria-label="Skipta um formerki á veldisvísi"
        className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-60 pointer-coarse:inline-flex"
      >
        ±
      </button>
    </div>
  );
}

/** Under the row: the power is optional, so a plainly written number is fine. */
export const WRITTEN_NUMBER_HELP = 'Skildu veldisvísinn eftir auðan ef þú skrifar töluna beint.';

/** When `readWritten` cannot read what was typed. */
export const WRITTEN_NUMBER_UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu aðeins tölustafi og kommu í fyrri reitinn og veldisvísinn í þann seinni.';

/** The choices of a counting or an arithmetic item: one row of numbers. */
function NumberChoices({
  options,
  chosen,
  disabled,
  labelledBy,
  groupRef,
  onChoose,
}: {
  options: number[];
  chosen: number | null;
  disabled: boolean;
  labelledBy: string;
  groupRef: React.Ref<HTMLDivElement>;
  onChoose: (n: number) => void;
}) {
  return (
    <div
      ref={groupRef}
      role="radiogroup"
      tabIndex={-1}
      aria-labelledby={labelledBy}
      className="grid grid-cols-5 gap-2 outline-none"
    >
      {options.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={chosen === n}
          disabled={disabled}
          onClick={() => onChoose(n)}
          className={`h-14 w-full rounded-lg border-2 text-lg font-semibold transition-colors disabled:cursor-not-allowed phone:h-12 ${
            chosen === n
              ? 'border-kvenno-orange bg-orange-50 text-warm-900'
              : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function Level0SigFigs({ onComplete, onBack }: Props) {
  const [teaching, setTeaching] = useState(true);
  const run = usePracticeRun(STIG0_ITEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const [chosen, setChosen] = useState<number | null>(null);
  const [entry, setEntry] = useState<ScientificEntry>({ mantissa: '', exponent: '' });
  // How the written answer last checked was judged, and whether what is in the
  // fields could not be read. An unreadable entry is not an answer: it is sent
  // back for editing, and editing clears the note.
  const [written, setWritten] = useState<WrittenVerdict | null>(null);
  const [unreadable, setUnreadable] = useState(false);
  const [retries, setRetries] = useState(0);
  const choicesRef = useRef<HTMLDivElement>(null);
  const fieldsRef = useRef<HTMLDivElement>(null);
  const wide = useIsWide();

  // The teaching page, the practice and the result each replace the screen: it
  // opens at its heading.
  useScreenTop(teaching ? 'teach' : done ? 'done' : 'play', { anyWidth: true });

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // a second Enter within 400 ms would check the same answer and spend the
  // second try, as a second tap on the button would but for its own guard.
  const afterRetry = useArmedSince(400);

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const reset = () => {
    setChosen(null);
    setEntry({ mantissa: '', exponent: '' });
    setWritten(null);
    setUnreadable(false);
  };

  if (teaching) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <p className="mb-4 text-warm-700">
            Mæling segir tvennt: hvert gildið er og hversu nákvæmt það er. Fjöldi{' '}
            <strong>markverðra stafa</strong> sýnir nákvæmnina. Hér eru reglurnar. Á þær reynir
            aftur í Stigi 3.
          </p>
          <div className="space-y-4 phone:space-y-3">
            {RULES.map((rule) => (
              <div
                key={rule.n}
                className="rounded-lg border border-warm-200 bg-warm-50 p-4 phone:p-3"
              >
                <h2 className="font-semibold text-warm-800">
                  {rule.n}. {rule.title}
                </h2>
                <p className="mt-1 text-sm text-warm-600">{rule.body}</p>
                <ul className="mt-2 space-y-1">
                  {rule.examples.map((ex) => (
                    <li key={ex.written} className="text-sm">
                      <code className="rounded bg-white px-2 py-0.5 font-mono">{ex.written}</code>
                      <strong className="mx-2 whitespace-nowrap">
                        {ex.count} {ex.count === 1 ? 'markverður' : 'markverðir'}
                      </strong>
                      <span className="text-warm-500">{ex.why}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 phone:p-3">
            <strong>Af hverju skiptir þetta máli?</strong> Vog sem sýnir 2,50 g segir að massinn
            liggi milli 2,495 og 2,505 g. Skrifirðu 2,5 g hefurðu sagt milli 2,45 og 2,55 — tíu
            sinnum grófari fullyrðing um sömu mælinguna.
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
          reset();
          run.restart();
        }}
      >
        Á þessar reglur reynir aftur í Stigi 3. Mundu tvennt: í margföldun og deilingu ræður fæsti
        fjöldi <strong>markverðra stafa</strong>, í samlagningu og frádrætti fæsti fjöldi{' '}
        <strong>aukastafa</strong> — og umreikningsstuðlar eins og 1000 mg í grammi eru
        skilgreiningar, ekki mælingar, svo þeir takmarka ekkert.
      </ResultScreen>
    );
  }

  const current = STIG0_ITEMS[index];
  const known = run.isRight || run.showAnswer;

  const edit = (patch: Partial<ScientificEntry>) => {
    setEntry((now) => ({ ...now, ...patch }));
    setUnreadable(false);
  };

  const check = () => {
    if (answered) return;
    if (current.part === 'namunda') {
      if (entry.mantissa.trim() === '') return;
      const verdict = checkWritten(entry, current.item);
      if (verdict === 'ogilt') {
        setUnreadable(true);
        return;
      }
      setWritten(verdict);
      run.check(verdict === 'rett');
      return;
    }
    if (chosen === null) return;
    run.check(chosen === current.item.answer);
  };
  const retry = () => {
    // The wrong choice is cleared; a written answer stays in its fields to be mended.
    setChosen(null);
    afterRetry.mark();
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    reset();
    run.next();
  };

  // What was wrong with a written answer, in words that keep the answer back.
  const slip = (item: RoundItem): string => {
    if (written === 'stafir') {
      return (
        `Talan þín er rétt en hún er ekki skrifuð með ${item.figures} markverðum stöfum. ` +
        'Núll aftast er ekki skraut — það er hluti af fullyrðingunni um nákvæmni.' +
        (/^[+-]?\d+[.,]$/.test(entry.mantissa.trim())
          ? ' Komma aftast, án tölustafa á eftir, breytir engu (regla 4).'
          : '')
      );
    }
    if (written === 'veldi') {
      return entry.exponent.trim() === '' &&
        dotReadAsDecimal(
          entry.mantissa,
          readWritten(entry)?.value ?? Number.NaN,
          Number(item.value.toPrecision(item.figures)),
          (a, b) => Math.abs(a - b) <= 1e-9 * Math.abs(b)
        )
        ? dotReadAsDecimalNote(entry.mantissa)
        : 'Talan er ekki af réttri stærð. Athugaðu veldisvísinn og hvar komman stendur.';
    }
    return 'Námundunin sjálf stemmir ekki.';
  };

  // The panel prints `Rétt!` or `Rangt` itself; this is the reason under it.
  let explanation: string;
  if (current.part === 'telja') {
    const { item } = current;
    const counted = `${item.written} hefur ${item.answer} markverða stafi (regla ${item.rule}).`;
    explanation = run.isRight
      ? counted
      : run.showAnswer
        ? `Rétt svar: ${item.answer}. ${item.misconception ?? counted}`
        : `Hér reynir á reglu ${item.rule}: ${RULES[item.rule - 1].title}.`;
  } else if (current.part === 'namunda') {
    const { item } = current;
    explanation = run.isRight
      ? `Svarið er ${item.answer}.`
      : run.showAnswer
        ? `Rétt svar: ${item.answer}. ${slip(item)}`
        : slip(item);
  } else {
    const { item } = current;
    explanation = run.isRight
      ? item.explanation
      : run.showAnswer
        ? `Rétt svar: ${item.answer}. ${item.explanation}`
        : (item.nudge ?? ARITHMETIC_NUDGE[item.kind]);
  }

  const questionId = 'da-l0-question';

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      {/* Which of the three parts this item belongs to. Not buttons: the run
          goes through them in order. */}
      <ol className="mb-3 flex flex-wrap gap-x-4 text-sm phone:mb-2 phone:text-xs">
        {PARTS.map((part) => (
          <li
            key={part.id}
            aria-current={part.id === current.part ? 'step' : undefined}
            className={part.id === current.part ? 'font-bold text-warm-900' : 'text-warm-500'}
          >
            {part.label}
          </li>
        ))}
      </ol>

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() =>
            current.part === 'namunda'
              ? (fieldsRef.current?.querySelector('input') ?? null)
              : choicesRef.current
          }
          prompt={
            current.part === 'namunda' ? (
              <div>
                <p className="mb-3 text-warm-700 phone:mb-2">{current.item.context}</p>
                <p id={questionId} className="font-semibold text-warm-800">
                  Skrifaðu töluna með {current.item.figures} markverðum stöfum.
                </p>
              </div>
            ) : (
              <div>
                <p id={questionId} className="mb-3 font-semibold text-warm-800 phone:mb-2">
                  {current.part === 'telja'
                    ? 'Hversu marga markverða stafi hefur þessi tala?'
                    : current.item.kind === 'margfeldi'
                      ? 'Hversu marga markverða stafi má svarið hafa?'
                      : 'Hversu marga aukastafi má svarið hafa?'}
                </p>
                <p
                  className={`rounded-lg bg-warm-50 px-4 py-6 text-center font-mono text-warm-900 phone:py-4 ${
                    current.part === 'telja' ? 'text-4xl phone:text-3xl' : 'text-2xl phone:text-xl'
                  }`}
                >
                  {current.part === 'telja' ? current.item.written : current.item.expression}
                </p>
              </div>
            )
          }
          control={
            current.part === 'namunda' ? (
              // The same row on every item, so its shape says nothing about
              // which one wants a power of ten. Enter in either field sends it.
              <div ref={fieldsRef}>
                <WrittenNumberRow
                  entry={entry}
                  onChange={edit}
                  disabled={answered}
                  digitsLabel="Svarið þitt"
                  onEnter={afterRetry.guard(check)}
                  enterKeyHint="done"
                />
                <p className="mt-2 text-xs text-warm-500">{WRITTEN_NUMBER_HELP}</p>
                {unreadable && (
                  <p role="status" className="mt-2 text-sm text-amber-800">
                    {WRITTEN_NUMBER_UNREADABLE}
                  </p>
                )}
              </div>
            ) : (
              <NumberChoices
                options={current.part === 'telja' ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4]}
                chosen={chosen}
                disabled={answered}
                labelledBy={questionId}
                groupRef={choicesRef}
                onChoose={setChosen}
              />
            )
          }
          verdict={
            answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation }}
                  config={{ showExplanation: true }}
                />
                {/* Rule 4 as the book frames it (decision 32 (b)): a whole
                    number's trailing zeros are ambiguous, and standard form
                    (`staðalform`, decision 33) settles it. It quotes the
                    answer, so it waits until the answer is known. */}
                {current.part === 'namunda' && known && current.item.answer.includes('×') && (
                  <p className="rounded-lg border border-warm-200 bg-warm-50 p-3 text-sm text-warm-800">
                    Skrifuð sem{' '}
                    <code>
                      {formatDecimal(Number(current.item.value.toPrecision(current.item.figures)))}
                    </code>{' '}
                    yrði talan lesin með færri markverðum stöfum, því óvíst er hvort núll aftast í
                    heilli tölu voru mæld og þá teljast þau ekki (regla 4). Staðalform sker úr:{' '}
                    <code className="whitespace-nowrap">{current.item.answer}</code>, þar sem allir
                    tölustafirnir framan við <span className="whitespace-nowrap">× 10</span> eru
                    markverðir.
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
              canCheck={current.part === 'namunda' ? entry.mantissa.trim() !== '' : chosen !== null}
            />
          }
        />
      </div>
    </div>
  );
}
