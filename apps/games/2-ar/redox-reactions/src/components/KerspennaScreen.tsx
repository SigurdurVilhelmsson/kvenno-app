/**
 * Kerspenna: cell potentials and ΔG° from the book's table, and half-reactions in acid (book
 * ch. 17, m68821, m68823, m68824). Three teaching pages come first (`KerspennaPages.tsx`), then ten
 * items on the shared practice loop (`docs/game-ux-standard.md`): answer, `Athuga`, one second
 * try, then the answer, ending `N af M rétt`. Every key is worked out from the table
 * (`engine/kerspenna.ts`). A first wrong try names the slip behind the answer where it can be
 * told, and the formula where it cannot; the last verdict shows the working.
 */

import { useEffect, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  ELECTRODE_POTENTIALS,
  standardPotential,
  type Couple,
} from '@shared/data/electrode-potentials';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  parseStudentNumber,
  shuffleArray,
  useArmedAfter,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { KER_ITEMS, type KerItem } from '../data/kerspenna';
import {
  closeTo,
  deltaG,
  ecell,
  electronsTransferred,
  oxidationOf,
  spontaneousCell,
  type Cell,
} from '../engine/kerspenna';
import { volts } from '../utils/volts';
import { KERSPENNA_PAGES, type KerspennaPage } from './KerspennaPages';

/** The section's name, on its menu card, its bar and its result. */
export const KERSPENNA_TITLE = 'Kerspenna';

interface Props {
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

const halfReaction = (c: Couple) => ELECTRODE_POTENTIALS[c].halfReaction;

const cellOf = (item: KerItem): Cell | null => {
  if (item.kind === 'ecell' || item.kind === 'dg') return spontaneousCell(...item.couples);
  if (item.kind === 'stefna') return { cathode: item.reduced, anode: item.oxidised };
  return null;
};

/** The key of an item. */
export function answerOf(item: KerItem): number | string {
  const cell = cellOf(item);
  if (item.kind === 'ecell') return ecell(cell!);
  if (item.kind === 'dg') return deltaG(cell!);
  if (item.kind === 'stefna') return ecell(cell!) > 0 ? 'Já' : 'Nei';
  return halfReaction(item.couple);
}

export const unitOf = (item: KerItem) => (item.kind === 'ecell' ? 'V' : 'kJ');

/** The slip behind a wrong number, where it can be told. */
export function numberSlip(item: KerItem, value: number): string | null {
  const cell = cellOf(item)!;
  const key = answerOf(item) as number;
  const unit = unitOf(item);
  if (closeTo(value, -key, unit)) {
    return item.kind === 'ecell'
      ? 'Formerkið er öfugt: E°cell = E°katóða − E°anóða og katóðan er hálfkerið með hærra E°.'
      : 'Formerkið er öfugt: ΔG° = −nFE°cell og jákvæð kerspenna gefur neikvætt ΔG°.';
  }
  if (item.kind === 'ecell') {
    const sum = standardPotential(cell.cathode) + standardPotential(cell.anode);
    if (closeTo(value, sum, 'V')) {
      return 'Þú lagðir E°-gildin saman. Bæði töflugildin eiga við afoxun, svo E° anóðunnar er dregið frá.';
    }
    return null;
  }
  const n = electronsTransferred(cell);
  if (n > 1 && closeTo(value, key / n, 'kJ')) {
    return `n vantar: ${n} mól rafeinda flytjast í hverju móli hvarfs.`;
  }
  if (closeTo(value, key * 1000, 'kJ')) return 'Þetta er ΔG° í J. Deildu með 1000 til að fá kJ.';
  return null;
}

/** A first wrong number with no slip to name: the formula to go back to. */
export function formulaOf(item: KerItem): string {
  return item.kind === 'dg'
    ? 'ΔG° = −n · F · E°cell. Gáðu að n, formerkinu og að svarið sé í kJ.'
    : 'E°cell = E°katóða − E°anóða og katóðan er hálfkerið með hærra E°.';
}

/** The working shown after an answer. */
export function working(item: KerItem): string[] {
  if (item.kind === 'halfhvarf') {
    return [
      'Fyrst eru önnur atóm en O og H stillt, svo O með H₂O, H með H⁺ og loks hleðslan með e⁻.',
      `Taflan í viðauka kennslubókarinnar: ${halfReaction(item.couple)}, E° = ${volts(standardPotential(item.couple))} V.`,
    ];
  }
  const cell = cellOf(item)!;
  const ec = standardPotential(cell.cathode);
  const ea = standardPotential(cell.anode);
  const e = ecell(cell);
  const lines = [
    `Katóða (afoxun): ${halfReaction(cell.cathode)}, E° = ${volts(ec)} V.`,
    `Anóða (oxun): ${oxidationOf(cell.anode)}, E° = ${volts(ea)} V.`,
    `E°cell = ${volts(ec)} − (${volts(ea)}) = ${volts(e, 2)} V.`,
  ];
  if (item.kind === 'stefna') {
    lines.push(
      e > 0
        ? 'E°cell er jákvæð, svo hvarfið er sjálfgengt eins og það er skrifað.'
        : 'E°cell er neikvæð, svo hvarfið er ekki sjálfgengt eins og það er skrifað; það gengur í hina áttina.'
    );
  }
  if (item.kind === 'dg') {
    const n = electronsTransferred(cell);
    lines.push(
      `n = ${n}, svo ΔG° = −${n} × 96 485 C/mól × ${formatDecimal(e, 3)} V = ${volts(deltaG(cell), 1)} kJ.`
    );
  }
  return lines;
}

export function KerspennaScreen({ onComplete, onBack }: Props) {
  // Taught before it is asked, on three pages; null once the questions are open.
  const [page, setPage] = useKept<KerspennaPage | null>('KerspennaScreen.page', 0);
  // The Skýring link under a question opens the one page that question is about.
  const [lookup, setLookup] = useKept('KerspennaScreen.lookup', false);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(KER_ITEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useKept('KerspennaScreen.typed', '');
  const [chosen, setChosen] = useKept<string | null>('KerspennaScreen.chosen', null);
  // Said in place of a verdict where the text typed is not a number: no try is used.
  const [invalid, setInvalid] = useKept<string | null>('KerspennaScreen.invalid', null);
  const [retrying, setRetrying] = useKept('KerspennaScreen.retrying', false);
  // A new run shuffles the options again.
  const [round, setRound] = useKept('KerspennaScreen.round', 0);

  const item = KER_ITEMS[Math.min(index, KER_ITEMS.length - 1)];
  const numeric = item.kind === 'ecell' || item.kind === 'dg';
  // Já or Nei: with two options a second try would be the answer, so there is none.
  const twoOptions = item.kind === 'stefna';
  const choices = useKeptMemo<{ value: string; slip?: string }[]>(
    'KerspennaScreen.choices',
    () => {
      if (item.kind === 'stefna') return [{ value: 'Já' }, { value: 'Nei' }];
      if (item.kind !== 'halfhvarf') return [];
      return shuffleArray([...item.options]);
    },
    [item, round]
  );
  const picked = choices.find((option) => option.value === chosen) ?? null;
  const value = parseStudentNumber(typed.replace(/^\+/, '').replace(/^−/, '-'));
  // The answer and the working are printed after a right answer or the last wrong one.
  const lastWrong = answered && !run.isRight && (run.showAnswer || twoOptions);

  // A screen swap (a teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new question brings the card's top back and focuses
  // the question.
  useScreenTop(page !== null ? `page-${page}` : done ? 'done' : `aefa-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the answer, else the verdict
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
  // "Reyna aftur" takes the verdict away: focus returns to the field, which still holds what
  // was typed, or to the options, which are cleared.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: fieldRef.current ?? answerRef.current,
    }),
    { anyWidth: true }
  );

  const armedPage = useArmedAfter(400, page);

  // The result is recorded when its screen opens: there is no button to "finish" the practice.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". What was typed stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered) return;
    if (!numeric) {
      if (picked) run.check(picked.value === answerOf(item));
      return;
    }
    if (typed.trim() === '') return;
    // Text that is not a number is asked for again, not marked wrong.
    if (!Number.isFinite(value)) {
      setInvalid(`Skrifaðu svarið sem tölu í ${unitOf(item)}, t.d. 1,23 eða −45,6.`);
      return;
    }
    setInvalid(null);
    run.check(closeTo(value, answerOf(item) as number, unitOf(item)));
  });
  const clearItem = () => {
    setTyped('');
    setChosen(null);
    setInvalid(null);
    setRetrying(false);
  };
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    // A typed number stays to be corrected; a choice is cleared.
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

  const keyText = (it: KerItem) => {
    const key = answerOf(it);
    if (it.kind === 'ecell') return `${volts(key as number, 2)} V`;
    if (it.kind === 'dg') return `${volts(key as number, 0)} kJ`;
    return String(key);
  };

  /** The reason under the verdict. The first wrong one says what is wrong, not the answer. */
  const reason = (): string => {
    const worked = working(item).join('\n');
    if (run.isRight) return worked;
    const slip = numeric ? numberSlip(item, value) : (picked?.slip ?? null);
    if (!lastWrong) return slip ?? (numeric ? formulaOf(item) : working(item)[0]);
    return [`Rétt svar: ${keyText(item)}`, slip, worked].filter(Boolean).join('\n');
  };

  // --- Teaching pages ---
  if (page !== null) {
    const Page = KERSPENNA_PAGES[page];
    const last = lookup || page === KERSPENNA_PAGES.length - 1;
    const onward = () => {
      setPage(last ? null : ((page + 1) as KerspennaPage));
      setLookup(false);
    };
    return (
      <div className={PAGE}>
        <div className={`mx-auto max-w-3xl ${page === 0 ? 'lg:max-w-5xl' : ''}`}>
          <SectionBar title={KERSPENNA_TITLE} onBack={onBack} />
          <div className="mb-4 space-y-4 rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:mb-3 phone:space-y-3 phone:p-3">
            <Page />
          </div>
          <div className="flex">
            {/* A page's button ignores a press for 400 ms, so a double tap turns one page. */}
            <ActionButton onClick={armedPage(onward)}>
              {last && !lookup ? 'Byrja' : 'Áfram'}
            </ActionButton>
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
            title={KERSPENNA_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          >
            Tafla staðalafoxunarspennu segir hvaða hvarf er sjálfgengt og hve mikla orku það getur
            gefið: E°cell = E°katóða − E°anóða og ΔG° = −nFE°cell.
          </ResultScreen>
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <SectionBar
          title={KERSPENNA_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total }}
        />
        <div ref={cardRef} className="space-y-3 rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <div ref={questionRef} className="space-y-2">
            {(item.kind === 'stefna' || item.kind === 'dg') && (
              <p className="font-mono text-warm-900">{item.equation}</p>
            )}
            <h2 data-item-start className="text-lg font-bold text-warm-800">
              {item.question}
            </h2>
            {item.kind !== 'halfhvarf' && (
              <ul className="space-y-0.5 text-sm text-warm-700">
                {(item.kind === 'stefna' ? [item.reduced, item.oxidised] : [...item.couples]).map(
                  (c) => (
                    <li key={c} className="font-mono">
                      {halfReaction(c)}, E° = {volts(standardPotential(c))} V
                    </li>
                  )
                )}
              </ul>
            )}
          </div>

          {numeric ? (
            // What was typed stays in the field for the second try.
            <div ref={answerRef} className="flex items-center gap-2">
              <input
                ref={fieldRef}
                {...DECIMAL_INPUT_PROPS}
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (!isEnterPress(e)) return;
                  e.preventDefault();
                  handleCheck();
                }}
                enterKeyHint="done"
                disabled={answered}
                aria-label={`Svar í ${unitOf(item)}`}
                className="w-36 min-w-0 rounded-lg border-2 border-warm-300 px-3 py-2 text-center font-mono text-lg focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100"
              />
              <span className="font-mono text-warm-700">{unitOf(item)}</span>
            </div>
          ) : (
            // Pick, then Athuga. Nothing on an option says which was right: the verdict does.
            <OptionList
              groupRef={answerRef}
              options={choices.map((option) => ({ id: option.value, label: option.value }))}
              selected={chosen}
              onSelect={setChosen}
              disabled={answered}
              label={item.question}
              className={twoOptions ? 'grid-cols-2' : ''}
              centered={twoOptions}
              optionClassName={twoOptions ? '' : 'font-mono'}
            />
          )}

          {!answered && invalid && (
            <p role="alert" className="text-sm font-semibold text-amber-800">
              {invalid}
            </p>
          )}

          {/* Athuga and Næsta are separate elements, never one button relabelled: the row
              after a check mounts with the verdict, and ignores a press for 400 ms. */}
          {!answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              canCheck={numeric ? typed.trim() !== '' : chosen !== null}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
              `Rétt!` or `Rangt` itself. */}
          {answered && (
            <div
              ref={verdictRef}
              role="group"
              tabIndex={-1}
              aria-label="Niðurstaða"
              className="focus:outline-none"
            >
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
              run={twoOptions ? { ...run, canRetry: false } : run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              nextRef={nextRef}
            />
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setPage(item.kind === 'halfhvarf' ? 2 : 1);
                setLookup(true);
              }}
              className="text-sm text-teal-700 underline pointer-coarse:-my-3 pointer-coarse:py-3"
            >
              Skýring
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
