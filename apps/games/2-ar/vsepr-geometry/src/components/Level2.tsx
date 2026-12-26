import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import {
  ActionButton,
  AnimatedMolecule,
  FeedbackPanel,
  HintButton,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { MoleculeViewer3DLazy } from '@shared/components/MoleculeViewer3D';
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
  ANIMATED_GEOMETRIES,
  bondingDomainsPhrase,
  ELECTRON_GEOMETRY_NAME,
  GEOMETRIES_BY_DOMAINS,
  inSentence,
  lonePairsDative,
  lonePairsPhrase,
  molecules,
  VALENCE_ELECTRONS,
  wholeCount,
} from '../data/molecules';
import { gradeBondAngle, parseAngles } from '../utils/bondAngles';
import { angleSlip, countSlip, shapeSlip } from '../utils/slips';
import { vseprToMolecule } from '../utils/vseprConverter';
import { AngleDiagram } from './AngleDiagram';
import { ElectronRepulsionAnimation } from './ElectronRepulsionAnimation';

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

export const LEVEL2_TITLE = 'Stig 2: Spá fyrir um lögun';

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

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';
const FIELD =
  'w-full p-3 border-2 border-warm-300 rounded-xl text-center text-xl phone:p-2 disabled:bg-warm-100';

export function Level2({ onComplete, onBack }: Level2Props) {
  // One step at a time, one second try, then the answer (docs/game-ux-standard.md). A
  // molecule is worked in three steps that each have an answer, so each is an item of the one
  // run: the bar counts steps and the result is out of thirty.
  const run = usePracticeRun(molecules.length * GRADED.length);
  const { index, answered, done, correctCount, total } = run;
  const [bonding, setBonding] = useState('');
  const [lone, setLone] = useState('');
  const [shape, setShape] = useState<string | null>(null);
  const [angle, setAngle] = useState('');
  const [explanation, setExplanation] = useState('');
  // The written explanation follows the angle and is not an item of the run: nobody reads
  // it, so it has no verdict. `write` is the field, `shown` the example beside it.
  const [explaining, setExplaining] = useState<null | 'write' | 'shown'>(null);
  // 0 closed, 1 the hint, 2 the angle step's second hint, which states the angle.
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  // The right angle on screen was one the open hint had stated: said, and not counted.
  const [gaveAway, setGaveAway] = useState(false);
  const [uncounted, setUncounted] = useState(0);
  // Said in place of a verdict where the fields hold nothing to grade: no try is used.
  const [invalid, setInvalid] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [round, setRound] = useState(0);

  const moleculeIndex = Math.floor(index / GRADED.length);
  const stepIndex = index % GRADED.length;
  const step: GradedStep = GRADED[stepIndex];
  const molecule = molecules[moleculeIndex];
  const lastMolecule = moleculeIndex === molecules.length - 1;
  const phone = useIsPhone();
  const wide = useIsWide();
  const counted = correctCount - uncounted;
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
    if (done) report.current(counted, total);
  }, [done, counted, total]);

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
    if (stated) setUncounted((n) => n + 1);
    run.check(right);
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
    setUncounted(0);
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
      return `${molecule.centralAtom} hefur ${VALENCE_ELECTRONS[molecule.centralAtom]} gildisrafeindir. Hvert tengi við ytra atóm er eitt tengisvæði, hvort sem það er eintengi, tvítengi eða þrítengi. Hve mörg tengisvæði eru, og hve mörg stök pör eru eftir?`;
    }
    if (step === 'geometry') {
      return `Stök pör taka meira pláss en bindandi pör og hrinda þeim saman. ${molecule.lonePairs === 0 ? 'Engin stök pör — rafeindalögun = sameindarlögun.' : `Hversu mikil áhrif ${molecule.lonePairs === 1 ? 'hefur' : 'hafa'} ${lonePairsPhrase(molecule.lonePairs)}?`}`;
    }
    return `Rafeindalögunin er ${ELECTRON_GEOMETRY_NAME[molecule.electronDomains].toLowerCase()}. Hvaða horn eru milli svæða rafeindaþéttleika í henni? ${molecule.lonePairs === 0 ? 'Hér eru engin stök pör til að breyta þeim.' : 'Hvernig breyta stöku pörin þeim?'}`;
  };
  // The angle step has a second hint behind the first, and it states the angle.
  const moreHints = hintTier === 0 || (step === 'angle' && hintTier === 1);

  /**
   * The reason under the verdict. A first wrong try is told which part to look at, or the
   * slip the answer shows, and the answer itself is kept back for the second try.
   */
  const reason = (): string => {
    const shapeLine = `Rafeindalögun: ${molecule.electronGeometry} → sameindarlögun: ${inSentence(molecule.molecularGeometry)}.`;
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
        ? `Tengihornið er ${molecule.bondAngle}. Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.`
        : `Tengihornið er ${molecule.bondAngle}.`;
    }
    if (!settled) return angleSlip(molecule, angle);
    return `Rétt svar: ${molecule.bondAngle}`;
  };

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={LEVEL2_TITLE}
            correct={counted}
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

  // Why the shape forms, once it has been settled. On a laptop it sits under the molecule. In
  // one column it follows the step's action row, so nothing is inserted between the step and
  // the student's finger; from the angle step on a phone keeps it behind a button, already
  // seen.
  const why = revealed && ANIMATED_GEOMETRIES.has(molecule.correctGeometryId) && (
    <ElectronRepulsionAnimation
      geometryId={molecule.correctGeometryId}
      autoPlay={true}
      showForces={true}
      compact={true}
    />
  );
  // The angle, drawn: it prints the angle, so it waits for the angle step's last verdict.
  const angleDrawn = ((step === 'angle' && settled) || explaining !== null) && (
    <AngleDiagram molecule={molecule} />
  );

  const viewToggle = (mode: '2d' | '3d', label: string) => (
    <button
      type="button"
      onClick={() => setViewMode(mode)}
      aria-pressed={viewMode === mode}
      className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors pointer-coarse:min-h-11 ${
        viewMode === mode ? 'bg-teal-700 text-white' : 'bg-warm-200 text-warm-700 hover:bg-warm-300'
      }`}
    >
      {label}
    </button>
  );

  const view = revealed ? (
    // data-revealed marks the molecule the phone reveal lands on, for the tests.
    <div ref={revealedRef} data-revealed>
      <div className="flex justify-center gap-2 mb-3 phone:mb-2">
        {viewToggle('2d', '2D')}
        {viewToggle('3d', '3D')}
      </div>

      <div className="bg-white border border-warm-200 rounded-xl p-4 sm:p-6 phone:p-3">
        <div className="text-center">
          {/* On a phone the formula and its name share one line. */}
          <div className="text-3xl font-bold text-warm-900 mb-2 phone:text-2xl phone:mb-0 phone:inline phone:mr-2">
            {molecule.formula}
          </div>
          <div className="text-warm-600 mb-4 phone:mb-1 phone:inline">{molecule.name}</div>
          <div className="flex justify-center py-4 phone:py-1">
            {viewMode === '2d' ? (
              <AnimatedMolecule
                molecule={drawn}
                mode="vsepr"
                size="lg"
                fit
                animation="scale-in"
                showLonePairs={true}
                ariaLabel={`${molecule.name} VSEPR lögun`}
              />
            ) : (
              <MoleculeViewer3DLazy
                molecule={drawn}
                style="ball-stick"
                showLabels={true}
                autoRotate={true}
                autoRotateSpeed={1.5}
                height={200}
                width="100%"
                backgroundColor="transparent"
              />
            )}
          </div>
          {viewMode === '3d' && (
            <div className="text-xs text-warm-600 mt-2">
              Dragðu til að snúa; klíptu eða skrunaðu til að stækka
            </div>
          )}
        </div>
      </div>
    </div>
  ) : (
    // Before the shape is settled: the Lewis structure, which is what the student counts from.
    <div className="bg-white border border-warm-200 rounded-xl p-4 sm:p-6 phone:p-3">
      <div className="text-center">
        <div
          data-item-start={stepIndex === 0 ? '' : undefined}
          className="text-3xl font-bold text-warm-900 mb-2 phone:text-2xl phone:mb-0 phone:inline phone:mr-2"
        >
          {molecule.formula}
        </div>
        <div className="text-warm-600 mb-2 phone:mb-0 phone:inline">{molecule.name}</div>
        <div className="font-mono text-teal-800 my-4 whitespace-pre text-sm phone:my-2">
          {molecule.lewisStructure}
        </div>
        <div className="text-warm-600 text-sm">Spáðu fyrir um lögun sameindarinnar</div>
      </div>
    </div>
  );

  const whyPanel = why && (
    <div className="bg-indigo-50 rounded-xl p-3 sm:p-4 border border-indigo-200">
      <div className="text-sm font-bold text-indigo-800 mb-2">Hvers vegna þessi lögun?</div>
      {why}
    </div>
  );

  const renderStep = () => {
    if (explaining) {
      // The box may be left empty (Siggi, 2026-12-24): nobody reads it, and the example
      // follows either way. An empty box is not kept on screen beside the example.
      const skipped = explaining === 'shown' && explanation.trim() === '';
      const ask = (
        <>
          Útskýrðu af hverju sameindarlögun {molecule.formula} er{' '}
          {inSentence(molecule.molecularGeometry)}:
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
            Teldu svæði rafeindaþéttleika í kringum miðatómið:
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
                Stök pör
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
      const question = `Með ${lonePairsDative(molecule.lonePairs)}, hvaða sameindarlögun myndast?`;
      return (
        <div className="space-y-4 phone:space-y-0 phone:flex phone:flex-col phone:gap-2">
          {/* What the count step found: the shape is chosen from it. */}
          <div className="bg-teal-50 p-3 rounded-lg phone:p-2">
            <div className="text-sm text-teal-900">
              <strong>{molecule.electronDomains} svæði rafeindaþéttleika</strong> → rafeindalögun:{' '}
              <strong>{ELECTRON_GEOMETRY_NAME[molecule.electronDomains]}</strong>
            </div>
            <div className="text-sm text-teal-800 mt-1">
              {bondingDomainsPhrase(molecule.bondingPairs)} + {lonePairsPhrase(molecule.lonePairs)}
            </div>
          </div>
          <p data-item-start className="text-warm-700">
            Með {lonePairsDative(molecule.lonePairs)}, hvaða <strong>sameindarlögun</strong>{' '}
            myndast?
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
          Hvert er (eru) tengihornið/-in í {molecule.formula}?
        </label>
        {/* A text field with the full keyboard: an answer may hold two angles (`90 og 120`),
            which a number pad cannot write. */}
        <input
          id="vsepr-angle"
          type="text"
          value={angle}
          onChange={(e) => setAngle(e.target.value)}
          disabled={answered}
          placeholder="Horn í gráðum"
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
          <div className={`mb-4 phone:mb-3 ${wide ? 'mb-0 space-y-4' : 'phone-land:mb-0'}`}>
            {view}
            {wide && angleDrawn}
            {wide && whyPanel}
          </div>

          <div ref={stepNumber === 0 ? undefined : itemRef} className="min-w-0">
            <div
              ref={stepRef}
              className="bg-warm-50 rounded-xl p-4 sm:p-6 mb-4 phone:p-3 phone:mb-3"
            >
              <h3 className="font-bold text-warm-700 mb-4 phone:mb-2">
                Miðatóm: {molecule.centralAtom}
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

            {!wide && angleDrawn && <div className="mt-4 phone:mt-3">{angleDrawn}</div>}
            {!wide &&
              whyPanel &&
              (phone && !(step === 'geometry' && !explaining) ? (
                <PhoneDisclosure
                  summary="Hvers vegna þessi lögun?"
                  className="mt-3"
                  buttonClassName="text-sm text-indigo-800 bg-indigo-50"
                  contentClassName="bg-indigo-50 rounded-xl p-3 border border-indigo-200"
                >
                  {why}
                </PhoneDisclosure>
              ) : (
                <div className="mt-4 phone:mt-3">{whyPanel}</div>
              ))}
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
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-warm-50">
                  <th className="p-1 sm:p-2 text-left">Svæði rafeindaþéttleika</th>
                  <th className="p-1 sm:p-2 text-left">Tengisvæði</th>
                  <th className="p-1 sm:p-2 text-left">Stök pör</th>
                  <th className="p-1 sm:p-2 text-left">Lögun</th>
                  <th className="p-1 sm:p-2 text-left">Horn</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t">
                  <td className="p-1 sm:p-2">2</td>
                  <td>2</td>
                  <td>0</td>
                  <td>Línuleg</td>
                  <td>180°</td>
                </tr>
                <tr className="border-t">
                  <td className="p-1 sm:p-2">3</td>
                  <td>3</td>
                  <td>0</td>
                  <td>Þríhyrningslaga flatt</td>
                  <td>120°</td>
                </tr>
                <tr className="border-t">
                  <td className="p-1 sm:p-2">3</td>
                  <td>2</td>
                  <td>1</td>
                  <td>Beygð</td>
                  <td>&lt;120°</td>
                </tr>
                <tr className="border-t">
                  <td className="p-1 sm:p-2">4</td>
                  <td>4</td>
                  <td>0</td>
                  <td>Ferflötungur</td>
                  <td>109,5°</td>
                </tr>
                <tr className="border-t">
                  <td className="p-1 sm:p-2">4</td>
                  <td>3</td>
                  <td>1</td>
                  <td>Þríhyrningslaga pýramídi</td>
                  <td>107°</td>
                </tr>
                <tr className="border-t">
                  <td className="p-1 sm:p-2">4</td>
                  <td>2</td>
                  <td>2</td>
                  <td>Beygð</td>
                  <td>104,5°</td>
                </tr>
                <tr className="border-t bg-purple-50">
                  <td className="p-1 sm:p-2">5</td>
                  <td>5</td>
                  <td>0</td>
                  <td>Þríhyrndur tvípýramídi</td>
                  <td>90°, 120°</td>
                </tr>
                <tr className="border-t bg-purple-50">
                  <td className="p-1 sm:p-2">5</td>
                  <td>4</td>
                  <td>1</td>
                  <td>Vegasalt</td>
                  <td>~90°, ~120°</td>
                </tr>
                <tr className="border-t bg-purple-50">
                  <td className="p-1 sm:p-2">5</td>
                  <td>3</td>
                  <td>2</td>
                  <td>T-laga</td>
                  <td>90°</td>
                </tr>
                <tr className="border-t bg-indigo-50">
                  <td className="p-1 sm:p-2">6</td>
                  <td>6</td>
                  <td>0</td>
                  <td>Áttflötungur</td>
                  <td>90°</td>
                </tr>
                <tr className="border-t bg-indigo-50">
                  <td className="p-1 sm:p-2">6</td>
                  <td>4</td>
                  <td>2</td>
                  <td>Ferningslaga flatt</td>
                  <td>90°</td>
                </tr>
              </tbody>
            </table>
          </div>
        </PhoneDisclosure>
      </div>
    </div>
  );
}
