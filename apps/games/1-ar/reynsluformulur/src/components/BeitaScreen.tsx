import { useRef } from 'react';

import {
  ExtraMark,
  FeedbackPanel,
  InfoBox,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  useRunWithExtras,
  useVersions,
  versionAt,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  parseStudentNumber,
  useArmedAfter,
  useArmedSince,
  useIsWide,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { M_CO2, M_H2O, solveCombustion } from '../data/combustion';
import { ATOMIC_MASSES } from '../data/elements';
import { formatFormula } from '../engine/empirical';
import {
  BEITA_EXTRAS,
  BEITA_EXTRAS_ROUNDS,
  BEITA_TAUGHT,
  BEITA_TAUGHT_ROUNDS,
  OTHER_COMPOUNDS_NOTE,
  COMBUSTION_MESSAGES,
  EXAMPLE,
  combustionStatement,
  combustionSteps,
  judgeCombustion,
  judgeMolecular,
  molecularHint,
  molecularWorking,
} from './beitaItems';
import { FormulaFields } from './FormulaFields';
import { MolarMasses } from './MolarMasses';

/**
 * Part 3 — four counted problems (`docs/game-ux-standard.md`), ending in
 * `N af 4 rétt`, and three that are Ítarefni (`useRunWithExtras`).
 *
 * The four give an empirical formula and a measured molar mass. The
 * phase exists because the empirical formula is not the answer to "what is
 * this substance". CH₂O is formaldehyde, acetic acid, glucose and half a dozen
 * sugars; the molar mass is what chooses between them. Glucose is in the set
 * for exactly that reason — the student has already derived CH₂O in part 2 from
 * formaldehyde's percentages, and meets the same formula again here attached to
 * a different compound. The student enters `n` rather than the formula, so the
 * grader is comparing a number and can say what their own `n` would build.
 *
 * The other three are brunagreining (combustion analysis, book
 * `ch04/m68716`). EFNA2MH03 does not teach it, so they are Ítarefni (Siggi's
 * ruling, 2026-12-31): opened from the result, marked, never counted. The masses of CO₂ and
 * H₂O give the masses of C and H; from there it is the table part 2 drilled. The
 * student writes the formula as counts of C and H.
 *
 * A wrong first try says what went wrong and does not give the answer; the
 * working is shown with a right answer and after a second wrong one.
 *
 * Levels are not gated, so part 3 can be opened first. It therefore opens on a
 * short teaching page (teach before test): how `n` is found, which the menu's
 * "Lykilskref" box said until the menu took the platform's one shape. The
 * Ítarefni open on a page of their own, on what a combustion analysis measures.
 */

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = '3. Sameindaformúla og bruni';

const fmt = (n: number, dp: number) => formatDecimal(n, dp);

export function BeitaScreen({ onComplete, onBack }: Props) {
  const parts = useRunWithExtras(BEITA_TAUGHT.length, BEITA_EXTRAS.length);
  const { run, inExtras } = parts;
  const { round, renew } = useVersions('beita', run.answered);
  const items = versionAt(inExtras ? BEITA_EXTRAS_ROUNDS : BEITA_TAUGHT_ROUNDS, round);
  // What is typed: n for a molecular formula, the counts of C and H for a
  // combustion analysis. Locked while a verdict shows, so the verdict can be
  // worked out from them.
  const [n, setN] = useKept('BeitaScreen.n', '');
  const [c, setC] = useKept('BeitaScreen.c', '');
  const [h, setH] = useKept('BeitaScreen.h', '');
  const [retries, setRetries] = useKept('BeitaScreen.retries', 0);
  const [intro, setIntro] = useKept('BeitaScreen.intro', true);
  // The Ítarefni open on a page of their own, since the page at the start says nothing of them.
  const [extraPage, setExtraPage] = useKept('BeitaScreen.extraPage', false);
  const extraIntro = inExtras && extraPage;

  const wide = useIsWide();
  const screenKey = intro ? 'intro' : extraIntro ? 'extra-intro' : parts.screenKey;
  useScreenTop(screenKey, { anyWidth: true });

  // `Reyna aftur` hands focus back to the field with the answer still in it:
  // a second Enter within 400 ms would check the same answer and spend the
  // second try, as a second tap on the button would but for its own guard.
  const afterRetry = useArmedSince(400);
  // The second tap of a double tap on the menu card must not press `Byrja`,
  // and one on `Reyna aftur` must not check the same wrong answer a second
  // time: Athuga takes its place, and the answer is still in the field.
  const armed = useArmedAfter(400, `${screenKey}:${retries}`);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  const item = items[run.index];
  const given = parseStudentNumber(n);
  const cn = Number.parseInt(c, 10);
  const hn = Number.parseInt(h, 10);
  const canCheck = item.kind === 'molecular' ? n.trim() !== '' : cn >= 1 && hn >= 1;

  const check = () => {
    if (!canCheck || run.answered) return;
    run.check(
      item.kind === 'molecular'
        ? judgeMolecular(item.problem, given)
        : judgeCombustion(item.problem, cn, hn) === 'right'
    );
  };

  const retry = () => {
    afterRetry.mark();
    run.retry();
    setRetries((count) => count + 1);
  };

  const clear = () => {
    setN('');
    setC('');
    setH('');
  };

  const next = () => {
    // The result is recorded as its screen opens. The Ítarefni come back to the same
    // result and change nothing.
    if (run.isLast && !inExtras) onComplete(run.correctCount, run.total);
    run.next();
    clear();
  };

  const again = () => {
    if (parts.restart().fresh) renew();
    clear();
  };

  const openExtras = () => {
    clear();
    setExtraPage(true);
    parts.openExtras();
  };

  if (intro) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={TITLE} onBack={onBack} />

        <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
          <h2 className="mb-2 text-lg font-bold text-warm-800 phone:text-base">
            Frá reynsluformúlu að sameindaformúlu
          </h2>
          <p className="text-warm-700">
            Reynsluformúla sýnir aðeins hlutfall atómanna. Sameindaformúla sýnir hve mörg atóm eru í
            hverri sameind. Hún er reynsluformúlan margfölduð með heilli tölu, <em>n</em>.
          </p>
          <InfoBox className="mb-6 mt-3 phone:mb-4">
            <p className="font-mono">n = mólmassi efnisins / mólmassi reynsluformúlunnar</p>
            <p className="mt-1">
              Dæmi: mólmassi {EXAMPLE.empirical} er {fmt(EXAMPLE.empiricalMass, 2)}{' '}
              <span className="whitespace-nowrap">g/mól</span>. Ef mólmassi efnisins er{' '}
              {fmt(EXAMPLE.molarMass, 2)} <span className="whitespace-nowrap">g/mól</span> er n ={' '}
              {EXAMPLE.n} og sameindaformúlan {EXAMPLE.molecular}.
            </p>
          </InfoBox>

          <button
            type="button"
            onClick={armed(() => setIntro(false))}
            className="w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-700"
          >
            Byrja
          </button>
        </div>
      </div>
    );
  }

  if (extraIntro) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={TITLE} onBack={onBack} />

        <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
          <h2 className="mb-2 text-lg font-bold text-warm-800 phone:text-base">
            Brunagreining
            <ExtraMark afterWords className="ml-2 align-middle" />
          </h2>
          <p className="text-warm-700">
            Sýnið er brennt í súrefni. Allt kolefnið fer í koldíoxíð, CO₂ og allt vetnið í vatn,
            H₂O. Hvort tveggja er vigtað, og þá má reikna hve mörg grömm af C og H voru í sýninu:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-warm-700">
            <li>
              Í hverjum {fmt(M_CO2, 2)} g af CO₂ eru {fmt(ATOMIC_MASSES.C, 2)} g af C.
            </li>
            <li>
              Í hverjum {fmt(M_H2O, 2)} g af H₂O eru {fmt(2 * ATOMIC_MASSES.H, 2)} g af H, því að
              vetnisatómin eru tvö.
            </li>
          </ul>
          <p className="mb-6 mt-2 text-warm-700 phone:mb-4">
            Eftir það er reiknað eins og í 2. hluta: mól, hlutfall, lágstafur.
          </p>

          <button
            type="button"
            onClick={armed(() => setExtraPage(false))}
            className="w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-700"
          >
            Byrja
          </button>
        </div>
      </div>
    );
  }

  if (parts.showResult) {
    return (
      <ResultScreen
        title={TITLE}
        correct={parts.correctCount}
        total={parts.total}
        onMenu={onBack}
        onAgain={again}
        onExtras={parts.extraCount > 0 ? openExtras : undefined}
      >
        <p className="mt-4 text-sm text-warm-700">{OTHER_COMPOUNDS_NOTE}</p>
      </ResultScreen>
    );
  }

  let prompt;
  let control;
  let explanation;

  if (item.kind === 'molecular') {
    const problem = item.problem;
    prompt = (
      <>
        <p className="text-sm text-warm-500">Sameindaformúla</p>
        <p className="mt-1 text-warm-800">
          Reynsluformúla efnisins er{' '}
          <strong className="font-mono text-lg">{formatFormula(problem.empirical)}</strong> og
          mældur mólmassi þess er{' '}
          <strong className="whitespace-nowrap font-mono text-lg">
            {fmt(problem.molarMass, 2)} g/mól
          </strong>
          .
        </p>
        <p id="beita-prompt" className="mt-2 text-sm text-warm-700">
          Með hvaða heilu tölu, <em>n</em>, þarf að margfalda reynsluformúluna til að fá
          sameindaformúluna?
        </p>
        <MolarMasses elements={problem.empirical.map(({ element }) => element)} />
      </>
    );
    control = (
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="n-input" className="font-semibold text-warm-700">
          n =
        </label>
        <input
          {...DECIMAL_INPUT_PROPS}
          ref={firstFieldRef}
          id="n-input"
          value={n}
          onChange={(e) => setN(e.target.value)}
          onKeyDown={(e) => {
            if (isEnterPress(e)) afterRetry.guard(check)();
          }}
          enterKeyHint="done"
          disabled={run.answered}
          autoComplete="off"
          className="w-28 rounded-lg border-2 border-warm-300 px-3 py-2 text-lg"
        />
      </div>
    );
    explanation = run.isRight
      ? molecularWorking(problem)
      : run.showAnswer
        ? `${molecularHint(problem, given)}\n${molecularWorking(problem)}`
        : molecularHint(problem, given);
  } else {
    const problem = item.problem;
    const asksMolecular = solveCombustion(problem).molecular !== undefined;
    const verdict = run.answered ? judgeCombustion(problem, cn, hn) : null;
    prompt = (
      <>
        <h2 className="text-sm text-warm-500">
          Brunagreining
          <ExtraMark afterWords className="ml-2 align-middle" />
        </h2>
        <p className="mt-1 font-semibold text-warm-800">{problem.name}</p>
        <p className="text-sm text-warm-600">{problem.context}</p>
        <p id="beita-prompt" className="mt-2 text-warm-800">
          {combustionStatement(problem)}
        </p>
        <MolarMasses elements={['C', 'H', 'O']} />
      </>
    );
    control = (
      <FormulaFields
        label={asksMolecular ? 'Sameindaformúla:' : 'Reynsluformúla:'}
        c={c}
        h={h}
        locked={run.answered}
        onC={setC}
        onH={setH}
        onEnter={afterRetry.guard(check)}
        firstRef={firstFieldRef}
      />
    );
    explanation =
      verdict === null || verdict === 'right'
        ? combustionSteps(problem)
        : run.showAnswer
          ? `${COMBUSTION_MESSAGES[verdict]}\n${combustionSteps(problem)}`
          : COMBUSTION_MESSAGES[verdict];
  }

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar
        title={TITLE}
        onBack={onBack}
        position={{ current: run.index + 1, total: run.total }}
      />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(run.index)}
          answered={run.answered}
          retries={retries}
          retryFocus={() => firstFieldRef.current}
          prompt={prompt}
          control={control}
          verdict={
            run.answered ? (
              <FeedbackPanel
                key={`${run.index}-${run.attempts}`}
                feedback={{ isCorrect: run.isRight, explanation }}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={armed(check)}
              onRetry={retry}
              onNext={next}
              canCheck={canCheck}
            />
          }
        />
      </div>
    </div>
  );
}
