import { useEffect, useRef, type KeyboardEvent } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  revealSpan,
  useArmedSince,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import {
  asShape,
  bondingDomainsPhrase,
  ELECTRON_GEOMETRY_NAME,
  GEOMETRIES_BY_DOMAINS,
  inSentence,
  lonePairShare,
  lonePairsPhrase,
  molecules,
  SHAPE_TABLE,
  VALENCE_ELECTRONS,
  wholeCount,
} from '../data/molecules';
import { gradeBondAngle, parseAngles } from '../utils/bondAngles';
import type { RegionShapeId } from '../utils/regions';
import { angleSlip, countSlip, shapeSlip } from '../utils/slips';
import { vseprToMolecule } from '../utils/vseprConverter';
import { LewisFormula } from './LewisFormula';
import { ShapeView } from './ShapeView';

export { wholeCount } from '../data/molecules';

interface Level2Props {
  /**
   * Called once, when the result opens: how many of the thirty steps were answered right, out
   * of how many. A right second try counts. An angle given after the hint that states it does
   * not, and nor does the written explanation, which nobody reads.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export const LEVEL2_TITLE = '2. Spá fyrir um lögun';

/**
 * Under the question of the written explanation. Nobody reads what is written, so the box may
 * be left empty, and an example to compare with follows either way (Siggi, 2026-12-24).
 */
export const EXPLANATION_NOTE =
  'Þú mátt sleppa þessu. Enginn metur textann, en á eftir sérðu dæmi um útskýringu til samanburðar.';

/** The steps of one molecule. The first three have an answer and are counted. */
const STEPS = [
  { id: 'count', label: 'Telja svæði rafeindaþéttleika' },
  { id: 'geometry', label: 'Velja lögun' },
  { id: 'angle', label: 'Tengihorn' },
  { id: 'explanation', label: 'Útskýra' },
] as const;
type GradedStep = 'count' | 'geometry' | 'angle';
const GRADED: readonly GradedStep[] = ['count', 'geometry', 'angle'];

/** The drawing of a shape. The one bent molecule of the level has two lone pairs. */
const drawingFor = (id: string) => (id === 'bent' ? 'bent-4' : id) as RegionShapeId;

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';
const FIELD =
  'w-full p-3 border-2 border-warm-300 rounded-xl text-center text-xl phone:p-2 disabled:bg-warm-100';

export function Level2({ onComplete, onBack }: Level2Props) {
  // One step at a time, one second try, then the answer (docs/game-ux-standard.md). A
  // molecule is worked in three steps that each have an answer, so each is an item of the one
  // run: the bar counts steps and the result is out of thirty.
  const run = usePracticeRun(molecules.length * GRADED.length, { group: GRADED.length });
  const { index, answered, done, correctCount, total } = run;
  const [bonding, setBonding] = useKept('Level2.bonding', '');
  const [lone, setLone] = useKept('Level2.lone', '');
  const [shape, setShape] = useKept<string | null>('Level2.shape', null);
  const [angle, setAngle] = useKept('Level2.angle', '');
  const [explanation, setExplanation] = useKept('Level2.explanation', '');
  // The written explanation follows the angle and is not an item of the run: nobody reads
  // it, so it has no verdict. `write` is the field, `shown` the example beside it.
  const [explaining, setExplaining] = useKept<null | 'write' | 'shown'>('Level2.explaining', null);
  // 0 closed, 1 the hint, 2 the angle step's second hint, which states the angle.
  const [hintTier, setHintTier] = useKept<0 | 1 | 2>('Level2.hintTier', 0);
  // The right angle on screen was one the open hint had stated: said, and not counted.
  const [gaveAway, setGaveAway] = useKept('Level2.gaveAway', false);
  // Said in place of a verdict where the fields hold nothing to grade: no try is used.
  const [invalid, setInvalid] = useKept('Level2.invalid', false);
  const [retrying, setRetrying] = useKept('Level2.retrying', false);
  const [round, setRound] = useKept('Level2.round', 0);

  const moleculeIndex = Math.floor(index / GRADED.length);
  const stepIndex = index % GRADED.length;
  const step: GradedStep = GRADED[stepIndex];
  const molecule = molecules[moleculeIndex];
  const lastMolecule = moleculeIndex === molecules.length - 1;
  const phone = useIsPhone();
  const wide = useIsWide();
  // The verdict on screen is the last one for this step: the answer may now be printed.
  const shapeOptions = GEOMETRIES_BY_DOMAINS[molecule.electronDomains] ?? [];
  // Two options leave nothing to try again with: a wrong pick is told the answer at once.
  const oneTry = step === 'geometry' && shapeOptions.length <= 2;
  const actionsRun = {
    ...run,
    canRetry: run.canRetry && !oneTry,
    // The written explanation follows the last molecule's angle too.
    isLast: false,
  };
  const settled = answered && (run.isRight || run.showAnswer || oneTry);
  // The molecule itself is drawn once its shape has been settled, right or wrong: it is the
  // answer to the shape step.
  const revealed = stepIndex > 1 || (step === 'geometry' && settled) || explaining !== null;
  const stepNumber = explaining ? 3 : stepIndex;

  // A screen swap (the questions, the result, a new run) starts at the top with the section's
  // name focused. A new molecule brings the card's top back and focuses the formula; a new
  // step brings the step's top back and focuses its question.
  useScreenTop(done ? 'done' : `play-${round}`, { anyWidth: true });
  // On a phone the top comes back in one jump, so the reveal of the action row below measures
  // the page where it has come to rest and not half-way through a smooth scroll.
  const itemRef = useItemTop<HTMLDivElement>(`${index}:${explaining === null ? '' : 'x'}`, {
    anyWidth: true,
    gap: 0,
    instant: phone,
  });
  const stepRef = useRef<HTMLDivElement>(null);
  const revealedRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const exampleRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the step through Næsta if it fits, else the verdict at the top, and focus
  // on the verdict, not on Næsta, so a second Enter lands on nothing (design P3). A settled
  // shape draws the molecule above the step: in one column the page shows it from its top,
  // down to Næsta if that fits (design §4).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops:
        !wide && step === 'geometry' && settled
          ? [revealedRef.current, stepRef.current, verdictRef.current]
          : [stepRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the step's control. A typed answer
  // is still in its field, to be corrected; a choice has been cleared.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [stepRef.current],
      focus: stepRef.current?.querySelector<HTMLElement>('input, [role="radiogroup"]') ?? null,
    }),
    { anyWidth: true }
  );
  // The hint opens above the action row: focus it, and keep it and Athuga on screen. The
  // angle step's second hint joins the first, and the same is done again.
  const revealHint = () => ({
    bottom: checkRef.current,
    tops: [stepRef.current, hintRef.current],
    focus: hintRef.current,
  });
  useRevealAfterCommit(hintTier >= 1, revealHint, { anyWidth: true });
  useRevealAfterCommit(hintTier === 2, revealHint, { anyWidth: true });
  // The example of an explanation opens under the student's own: focus it, and keep it and
  // Næsta on screen.
  useRevealAfterCommit(
    explaining === 'shown',
    () => ({
      bottom: nextRef.current,
      tops: [stepRef.current, exampleRef.current],
      focus: exampleRef.current,
    }),
    { anyWidth: true }
  );

  // Each new step, on a phone: the molecule, the question, its control and the action are
  // more than a small screen holds, so the page moves just far enough to show the action
  // with the card above it, or with the step above it when the card is too tall.
  // `useItemTop` alone leaves a step whose top is on screen where it is, with Athuga under
  // the fold. A laptop stays put.
  const onwardRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (done) return;
    revealSpan(explaining === 'write' ? onwardRef.current : checkRef.current, [
      itemRef.current,
      stepRef.current,
    ]);
  }, [round, done, index, explaining, itemRef]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const bondingCount = wholeCount(bonding);
  const loneCount = wholeCount(lone);

  /** What the step's control holds: nothing yet, something that cannot be graded, or an answer. */
  const reading = (): { filled: boolean; readable: boolean; right: boolean } => {
    switch (step) {
      case 'count':
        return {
          filled: bonding.trim() !== '' && lone.trim() !== '',
          readable: !Number.isNaN(bondingCount) && !Number.isNaN(loneCount),
          right: bondingCount === molecule.bondingPairs && loneCount === molecule.lonePairs,
        };
      case 'geometry':
        return {
          filled: shape !== null,
          readable: true,
          right: shape === molecule.correctGeometryId,
        };
      case 'angle':
        return {
          filled: angle.trim() !== '',
          readable: parseAngles(angle).length > 0,
          // Approximate answers within ±2°, read with the decimal comma.
          right: gradeBondAngle(angle, molecule.bondAngle, molecule.correctGeometryId),
        };
    }
  };
  const { filled, readable, right } = reading();

  // The row under the verdict is another <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in a field, where
  // focus goes after "Reyna aftur". Typed counts and angles stay for the second try, so the
  // screen drops a check within 400 ms of "Reyna aftur" itself: it would spend that try
  // unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || !filled) return;
    // A count that is not a whole number, or an angle with no number in it, is asked for
    // again and uses no try.
    if (!readable) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    // The angle hint's second tier states the angle: a right answer after it is said to be
    // so and is not counted (item 1 as applied, call 3, Siggi 2026-10-23).
    const stated = right && step === 'angle' && hintTier === 2;
    setGaveAway(stated);
    run.check(right, stated);
  });
  const handleRetry = () => {
    afterRetry.mark();
    if (step === 'geometry') setShape(null);
    setRetrying(true);
    run.retry();
  };
  const clearStep = () => {
    setHintTier(0);
    setGaveAway(false);
    setInvalid(false);
    setRetrying(false);
  };
  const clearMolecule = () => {
    setBonding('');
    setLone('');
    setShape(null);
    setAngle('');
    setExplanation('');
    setExplaining(null);
  };
  const handleNext = () => {
    clearStep();
    // The angle is the last step with an answer: the written explanation follows it.
    if (step === 'angle') setExplaining('write');
    else run.next();
  };
  /** Leaves the written explanation for the next molecule, or for the result. */
  const leaveExplanation = () => {
    clearMolecule();
    run.next();
  };
  const handleAgain = () => {
    clearStep();
    clearMolecule();
    setRound((n) => n + 1);
    run.restart();
  };
  // Enter in an answer field checks it, as the button would.
  const checkOnEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isEnterPress(e) || answered) return;
    e.preventDefault();
    handleCheck();
  };

  const hintText = (): string => {
    if (step === 'count') {
      return `${molecule.centralAtom} hefur ${VALENCE_ELECTRONS[molecule.centralAtom]} gildisrafeindir. Hvert tengi við ytra atóm er eitt tengisvæði, hvort sem það er eintengi, tvítengi eða þrítengi. Hve mörg tengisvæði eru og hve mörg ótengd pör eru eftir?`;
    }
    if (step === 'geometry') {
      return `Sameindabygging segir aðeins hvar atómin eru. Hvaða form mynda þau þegar ${lonePairShare(molecule.electronDomains, molecule.lonePairs)}?`;
    }
    return `Rúmfræði rafeindapara er ${asShape(ELECTRON_GEOMETRY_NAME[molecule.electronDomains])}. Hvaða horn eru milli svæða rafeindaþéttleika í henni? ${molecule.lonePairs === 0 ? 'Hér eru engin ótengd pör til að breyta þeim.' : 'Hvernig breyta ótengdu pörin þeim?'}`;
  };
  // The angle step has a second hint behind the first, and it states the angle.
  const moreHints = hintTier === 0 || (step === 'angle' && hintTier === 1);

  /**
   * The reason under the verdict. A first wrong try is told which part to look at, or the
   * slip the answer shows, and the answer itself is kept back for the second try.
   */
  const reason = (): string => {
    const shapeLine =
      molecule.lonePairs === 0
        ? 'Ekkert svæðanna er ótengt par, svo að sameindabyggingin er sú sama og rúmfræði rafeindapara.'
        : `Rúmfræði rafeindapara er ${asShape(molecule.electronGeometry)}, en ${lonePairShare(molecule.electronDomains, molecule.lonePairs)}. Atómin mynda það sem eftir er, svo að sameindabyggingin er ${asShape(molecule.molecularGeometry)}.`;
    if (step === 'count') {
      const sum = `Samtals svæði rafeindaþéttleika: ${molecule.electronDomains}`;
      if (run.isRight) return sum;
      if (!settled) return countSlip(molecule, bondingCount, loneCount);
      return `Rétt svar: ${bondingDomainsPhrase(molecule.bondingPairs)} og ${lonePairsPhrase(molecule.lonePairs)}\n${sum}`;
    }
    if (step === 'geometry') {
      if (run.isRight) return shapeLine;
      if (!settled) return shape ? shapeSlip(molecule, shape) : '';
      return `Rétt svar: ${molecule.molecularGeometry}\n${shapeLine}`;
    }
    if (run.isRight) {
      return gaveAway
        ? `${molecule.whyAngle}\nSíðasta vísbendingin gaf svarið, svo svarið telst ekki með.`
        : molecule.whyAngle;
    }
    if (!settled) return angleSlip(molecule, angle);
    return `Rétt svar: ${molecule.bondAngle}\n${molecule.whyAngle}`;
  };

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={LEVEL2_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const drawn = vseprToMolecule({
    formula: molecule.formula,
    name: molecule.name,
    centralAtom: molecule.centralAtom,
    bondingPairs: molecule.bondingPairs,
    lonePairs: molecule.lonePairs,
    electronDomains: molecule.electronDomains,
    correctGeometryId: molecule.correctGeometryId,
    isPolar: molecule.isPolar,
  });

  // The angle is printed in the drawing once the angle step has been settled: until then it is
  // the answer.
  const anglesShown = (step === 'angle' && settled) || explaining !== null;

  const view = (
    // data-revealed marks the molecule the phone reveal lands on, for the tests.
    <div
      ref={revealed ? revealedRef : undefined}
      data-revealed={revealed ? '' : undefined}
      className="rounded-xl border border-warm-200 bg-white p-4 phone:p-2"
    >
      {/* On a phone the formula and its name share one line. */}
      <div className="mb-3 text-center phone:mb-1">
        <div
          data-item-start={stepIndex === 0 ? '' : undefined}
          className="text-3xl font-bold text-warm-900 phone:mr-2 phone:inline phone:text-xl"
        >
          {molecule.formula}
        </div>
        <div className="text-warm-600 phone:inline">{molecule.name}</div>
      </div>
      {revealed ? (
        <ShapeView
          key={molecule.id}
          shapeId={drawingFor(molecule.correctGeometryId)}
          formula={molecule.formula}
          centralAtom={molecule.centralAtom}
          angles={anglesShown}
          label={`${molecule.formula}: ${inSentence(molecule.molecularGeometry)}.${
            anglesShown ? ` Tengihorn: ${molecule.bondAngle}.` : ''
          }`}
          molecule={drawn}
        />
      ) : (
        // Before the shape is settled: the Lewis formula, which the student counts from.
        <LewisFormula formula={molecule.formula} />
      )}
    </div>
  );

  const renderStep = () => {
    if (explaining) {
      // The box may be left empty (Siggi, 2026-12-24): nobody reads it, and the example
      // follows either way. An empty box is not kept on screen beside the example.
      const skipped = explaining === 'shown' && explanation.trim() === '';
      const shapeText = asShape(molecule.molecularGeometry);
      // With no box on screen there is nothing left to write: the example answers a question.
      const ask = skipped ? (
        <>
          Af hverju er sameindabygging {molecule.formula} {shapeText}?
        </>
      ) : (
        <>
          Útskýrðu af hverju sameindabygging {molecule.formula} er {shapeText}:
        </>
      );
      return (
        <div className="space-y-4 phone:space-y-0 phone:flex phone:flex-col phone:gap-3">
          {skipped ? (
            <p data-item-start className="text-warm-700">
              {ask}
            </p>
          ) : (
            <>
              <label htmlFor="vsepr-explanation" data-item-start className="block text-warm-700">
                {ask}
              </label>
              {explaining === 'write' && (
                <p id="vsepr-explanation-note" className="text-sm text-warm-600">
                  {EXPLANATION_NOTE}
                </p>
              )}
              <textarea
                id="vsepr-explanation"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                disabled={explaining === 'shown'}
                aria-describedby={explaining === 'write' ? 'vsepr-explanation-note' : undefined}
                placeholder="Skrifaðu útskýringu..."
                rows={4}
                className="w-full p-3 border-2 border-warm-300 rounded-xl resize-none disabled:bg-warm-100"
              />
            </>
          )}
          {explaining === 'shown' && (
            <div
              ref={exampleRef}
              tabIndex={-1}
              role="group"
              aria-labelledby="vsepr-example"
              className="bg-blue-50 border border-blue-200 p-4 rounded-xl focus:outline-none phone:p-3"
            >
              <div id="vsepr-example" className="font-bold text-blue-900 mb-2">
                Dæmi um útskýringu:
              </div>
              <p className="text-blue-900 text-sm">{molecule.explanation}</p>
            </div>
          )}
        </div>
      );
    }
    if (step === 'count') {
      return (
        <div className="space-y-4 phone:space-y-0 phone:flex phone:flex-col phone:gap-3">
          <p data-item-start={stepIndex === 0 ? undefined : ''} className="text-warm-700">
            Teldu svæði rafeindaþéttleika á miðatóminu.
          </p>
          <div className="grid grid-cols-2 gap-4 phone:gap-3">
            <div>
              <label
                htmlFor="count-bonding"
                className="block text-sm font-medium text-warm-700 mb-1"
              >
                Tengisvæði
              </label>
              <input
                id="count-bonding"
                type="number"
                value={bonding}
                onChange={(e) => setBonding(e.target.value)}
                disabled={answered}
                onKeyDown={checkOnEnter}
                enterKeyHint="done"
                className={FIELD}
                min="0"
                max="6"
              />
            </div>
            <div>
              <label htmlFor="count-lone" className="block text-sm font-medium text-warm-700 mb-1">
                Ótengd pör
              </label>
              <input
                id="count-lone"
                type="number"
                value={lone}
                onChange={(e) => setLone(e.target.value)}
                disabled={answered}
                onKeyDown={checkOnEnter}
                enterKeyHint="done"
                className={FIELD}
                min="0"
                max="3"
              />
            </div>
          </div>
        </div>
      );
    }
    if (step === 'geometry') {
      const question = `Hver er sameindabygging ${molecule.formula}?`;
      return (
        <div className="space-y-4 phone:space-y-0 phone:flex phone:flex-col phone:gap-2">
          {/* What the count step found: the shape is chosen from it. */}
          <div className="bg-teal-50 p-3 rounded-lg phone:p-2">
            <p className="text-sm text-teal-900">
              <strong>{molecule.electronDomains} svæði rafeindaþéttleika:</strong>{' '}
              {bondingDomainsPhrase(molecule.bondingPairs)} + {lonePairsPhrase(molecule.lonePairs)}
            </p>
            <p className="mt-1 text-sm text-teal-900">
              <strong>Rúmfræði rafeindapara:</strong>{' '}
              {inSentence(ELECTRON_GEOMETRY_NAME[molecule.electronDomains])}
            </p>
          </div>
          <p data-item-start className="text-warm-700">
            Hver er <strong>sameindabygging</strong> {molecule.formula}?
          </p>
          <OptionList
            options={shapeOptions.map((option) => ({ id: option.id, label: option.name }))}
            label={question}
            selected={shape}
            onSelect={setShape}
            disabled={answered}
          />
        </div>
      );
    }
    return (
      <div className="space-y-4 phone:space-y-0 phone:flex phone:flex-col phone:gap-3">
        <label htmlFor="vsepr-angle" data-item-start className="block text-warm-700">
          {parseAngles(molecule.bondAngle).length > 1
            ? `Hver eru tengihornin í ${molecule.formula}? Þau eru tvö.`
            : `Hvert er tengihornið í ${molecule.formula}?`}
        </label>
        {/* A text field with the full keyboard: an answer may hold two angles (`90 og 120`),
            which a number pad cannot write. */}
        <input
          id="vsepr-angle"
          type="text"
          value={angle}
          onChange={(e) => setAngle(e.target.value)}
          disabled={answered}
          placeholder="Hornið í gráðum"
          onKeyDown={checkOnEnter}
          enterKeyHint="done"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="w-full p-3 border-2 border-warm-300 rounded-xl disabled:bg-warm-100"
        />
      </div>
    );
  };

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL2_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* Where the student is in the molecule's four steps. On a phone it is one row: the
            current step is named, the others show their number and keep their name for a
            screen reader. */}
        <ol
          aria-label={`Sameind ${moleculeIndex + 1} af ${molecules.length}`}
          className="grid grid-cols-2 gap-2 sm:flex mb-4 phone:flex phone:gap-1 phone:mb-2"
        >
          {STEPS.map((s, idx) => (
            <li
              key={s.id}
              aria-current={idx === stepNumber ? 'step' : undefined}
              className={`flex-1 text-center py-2 rounded-lg text-sm font-medium phone:py-1 ${
                idx === stepNumber ? '' : 'phone:flex-none phone:px-3'
              } ${
                idx === stepNumber
                  ? 'bg-teal-700 text-white'
                  : idx < stepNumber
                    ? 'bg-teal-100 text-teal-900'
                    : 'bg-warm-100 text-warm-600'
              }`}
            >
              {phone && idx !== stepNumber ? (
                <>
                  <span aria-hidden="true">{idx + 1}</span>
                  <span className="sr-only">{s.label}</span>
                </>
              ) : (
                s.label
              )}
            </li>
          ))}
        </ol>

        {/* A laptop, and a phone on its side: the molecule | the step, the verdict and the
            action row, so the row is on screen with the molecule. */}
        <div
          ref={stepNumber === 0 ? itemRef : undefined}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          <div className={`mb-4 phone:mb-3 ${wide ? 'mb-0' : 'phone-land:mb-0'}`}>{view}</div>

          <div ref={stepNumber === 0 ? undefined : itemRef} className="min-w-0">
            <div
              ref={stepRef}
              className="bg-warm-50 rounded-xl p-4 sm:p-6 mb-4 phone:p-3 phone:mb-3"
            >
              <h3 className="font-bold text-warm-700 mb-4 phone:mb-2">
                Sameind {moleculeIndex + 1} af {molecules.length}. Miðatóm: {molecule.centralAtom}
              </h3>
              {renderStep()}
            </div>

            {explaining === 'write' && (
              <div className="flex">
                <ActionButton onClick={() => setExplaining('shown')} buttonRef={onwardRef}>
                  Áfram
                </ActionButton>
              </div>
            )}
            {explaining === 'shown' && (
              <PracticeActions
                run={{
                  answered: true,
                  canRetry: false,
                  isLast: lastMolecule,
                  armKey: `explained:${moleculeIndex}`,
                }}
                onCheck={() => undefined}
                onRetry={() => undefined}
                onNext={leaveExplanation}
                nextRef={nextRef}
              />
            )}

            {!explaining && hintTier > 0 && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{hintText()}</span>
                {hintTier === 2 && (
                  <p className="text-yellow-900 mt-2">
                    Þessi lögun hefur venjulega horn nálægt {molecule.bondAngle}.
                  </p>
                )}
              </div>
            )}

            {!explaining && !answered && invalid && (
              <p role="alert" className="mb-3 text-sm font-semibold text-amber-800">
                {step === 'count'
                  ? 'Skrifaðu heila tölu í báða reitina.'
                  : 'Skrifaðu hornið sem tölu í gráðum.'}
              </p>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!explaining && !answered && (
              <PracticeActions
                run={actionsRun}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={filled}
                checkRef={checkRef}
                secondary={
                  moreHints ? (
                    <HintButton
                      // The angle step's second hint states the angle, so its button says
                      // the answer will not count, before it opens (Siggi, 2026-12-24).
                      costs={hintTier === 1 ? 'answer' : undefined}
                      onClick={() => setHintTier(hintTier === 0 ? 1 : 2)}
                    />
                  ) : undefined
                }
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself. */}
            {!explaining && answered && (
              <div
                ref={verdictRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 focus:outline-none phone:mb-3"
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

            {!explaining && answered && (
              <PracticeActions
                run={actionsRun}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}
          </div>
        </div>

        {/* Reference table: on a phone it starts closed behind its own heading (design P9). */}
        <PhoneDisclosure
          summary="Lögunartafla"
          className="mt-6 bg-white rounded-xl p-3 sm:p-4 shadow-sm phone:mt-3"
          buttonClassName="text-warm-700"
        >
          <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">Lögunartafla</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-warm-800 sm:text-sm">
              <thead>
                <tr className="bg-warm-50 text-left">
                  {['Svæði alls', 'Tengisvæði', 'Ótengd pör', 'Sameindabygging', 'Tengihorn'].map(
                    (heading) => (
                      <th key={heading} scope="col" className="p-1 sm:p-2">
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {SHAPE_TABLE.map((row) => (
                  <tr key={`${row.bonding} ${row.lonePairs}`} className="border-t border-warm-200">
                    <td className="p-1 sm:p-2">{row.bonding + row.lonePairs}</td>
                    <td className="p-1 sm:p-2">{row.bonding}</td>
                    <td className="p-1 sm:p-2">{row.lonePairs}</td>
                    <td className="p-1 sm:p-2">{row.shape}</td>
                    <td className="p-1 sm:p-2">{row.angle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-warm-600">
            Ótengd pör þrýsta tengjunum saman. Mæld horn í vegasalti og T-laga sameind eru því ögn
            minni en hér stendur.
          </p>
        </PhoneDisclosure>
      </div>
    </div>
  );
}
