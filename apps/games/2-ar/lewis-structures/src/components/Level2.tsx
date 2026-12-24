import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { TriangleAlert } from 'lucide-react';

import {
  FeedbackPanel,
  HintButton,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { MoleculeViewer3DLazy } from '@shared/components/MoleculeViewer3D';
import {
  focusTarget,
  revealSpan,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { LewisDrawingCanvas } from './LewisDrawingCanvas';
import { LewisGuidedMode } from './LewisGuidedMode';
import { LewisStructure } from './LewisStructure';
import { challenges } from '../data/level2';
import { lewisToMolecule } from '../utils/lewisConverter';
import type { LewisDrawing } from '../utils/lewisLayout';
import { usePhoneLand } from '../utils/usePhoneLand';

export { challenges } from '../data/level2';

interface Level2Props {
  /**
   * Called once, when the result opens: how many of the molecules were drawn right without
   * opening the solution, out of how many.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export const LEVEL2_TITLE = 'Stig 2: Teikna Lewis-formúlur';

/** Said under `Rétt!` when the drawing was finished with the solution open. */
export const SOLUTION_WAS_OPEN = 'Lausnin var opnuð, svo sameindin telst ekki með.';
/** Said on `Sýna lausn` before it is pressed, as a costly hint's button says it. */
export const SOLUTION_COSTS = '(sameindin telst þá ekki með)';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The two views of a finished molecule: the game's own switch, so grey. */
const VIEW_CHIP =
  'px-4 py-1.5 pointer-coarse:min-h-11 rounded-lg text-sm font-medium transition-colors';

export function Level2({ onComplete, onBack }: Level2Props) {
  // Teach before test (docs/REVIEW-QUEUE.md C6): the level opens on a worked walkthrough of
  // a molecule it never asks for, PCl₃, and the student's own drawing starts after it.
  const [page, setPage] = useState<'example' | 'practice'>('example');
  // One molecule at a time. The board is the game's own instrument: a drawing is changed and
  // checked until it is right, so the run only ever hears of a right one, and the shared
  // second try does not come into it. What it gives is the place in the section, the action
  // row after the verdict and the count.
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, total } = run;
  // Molecules finished with the solution open: right, and not counted.
  const [uncounted, setUncounted] = useState(0);
  const [solutionShown, setSolutionShown] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [round, setRound] = useState(0);

  const challenge = challenges[index];
  const correct = run.correctCount - uncounted;
  const wide = useIsWide();
  // The finished molecule stands beside its verdict where the screen is wide and short.
  const sideBySide = usePhoneLand() || wide;

  // A screen swap (the walkthrough, the board, the result, a new run) starts at the top with
  // the section's name focused. Each new molecule brings the card's top back, at any width,
  // and focuses its title.
  useScreenTop(page === 'practice' ? (done ? 'done' : `play-${round}`) : page, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0 });
  // On a laptop a finished molecule's verdict can leave the page a little way down. The next
  // molecule starts with the bar that names the level and counts the molecules in view.
  const frameRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (wide && page === 'practice' && !done) {
      revealSpan(cardRef.current, [frameRef.current], { anyWidth: true });
    }
  }, [index, wide, page, done, cardRef]);
  // A right drawing swaps the tall board for the verdict. The title through Næsta comes into
  // view if it fits, else the verdict at the top; focus moves to the verdict, never to
  // Næsta, so a second Enter lands on nothing (design P3).
  const titleRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [titleRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correct, total);
  }, [done, correct, total]);

  // The structure the student just drew, in the same hand as the board they drew it on.
  const drawing = useMemo((): LewisDrawing => {
    const c = challenge.correctStructure;
    return {
      central: {
        symbol: c.centralAtom,
        lonePairs: c.centralLonePairs,
        unpaired: c.centralUnpairedElectron,
        formalCharge: c.centralFormalCharge,
      },
      outer: c.surroundingAtoms.map((a) => ({
        symbol: a.symbol,
        bond: a.bondType,
        lonePairs: a.lonePairs,
        formalCharge: a.formalCharge,
      })),
    };
  }, [challenge]);

  const molecule = useMemo(() => {
    return lewisToMolecule(challenge.correctStructure, challenge.molecule, challenge.title);
  }, [challenge]);

  const handleDrawingComplete = (right: boolean) => {
    if (!right) return;
    if (solutionShown) setUncounted((n) => n + 1);
    run.check(true);
  };

  const clearItem = () => {
    setSolutionShown(false);
    setViewMode('2d');
    setHintsRevealed(0);
  };

  const handleNext = () => {
    clearItem();
    run.next();
  };

  const handleAgain = () => {
    clearItem();
    setUncounted(0);
    setRound((n) => n + 1);
    run.restart();
  };

  // Each hint the student opens takes focus, at every width (the shared HintSystem does the
  // same): opening the last one unmounts the button just pressed, and focus would fall to
  // <body> (P3.5). A new molecule resets the count without moving focus here: useItemTop
  // focuses its title.
  const hintsRef = useRef<HTMLDivElement>(null);
  const focusNewHint = useRef(false);
  useLayoutEffect(() => {
    if (!focusNewHint.current) return;
    focusNewHint.current = false;
    const hints = hintsRef.current?.children;
    const last = hints?.[hints.length - 1];
    focusTarget(last instanceof HTMLElement ? last : null);
  }, [hintsRevealed]);

  const revealHint = () => {
    if (hintsRevealed < challenge.hints.length) {
      focusNewHint.current = true;
      setHintsRevealed((n) => n + 1);
    }
  };

  // --- The worked walkthrough ---
  if (page === 'example') {
    return (
      <div className={PAGE}>
        <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
          <SectionBar title={LEVEL2_TITLE} onBack={onBack} />
          <LewisGuidedMode
            heading="Dæmi á undan: PCl₃"
            intro="Fyrst er farið skref fyrir skref í gegnum fosfórtríklóríð, PCl₃. Sú sameind er ekki meðal þeirra sem þú teiknar á eftir, en skrefin eru þau sömu."
            molecule="PCl₃"
            atoms={[
              { symbol: 'P', valenceElectrons: 5, position: 'central' },
              { symbol: 'Cl', valenceElectrons: 7, position: 'surrounding' },
              { symbol: 'Cl', valenceElectrons: 7, position: 'surrounding' },
              { symbol: 'Cl', valenceElectrons: 7, position: 'surrounding' },
            ]}
            totalElectrons={26}
            onComplete={() => setPage('practice')}
          />
          {/* The walkthrough can be left unread: the game's own way past it, so grey. */}
          <button
            type="button"
            onClick={() => setPage('practice')}
            className="mt-4 phone:mt-3 w-full bg-warm-200 hover:bg-warm-300 text-warm-800 font-bold py-2 px-4 rounded-xl transition-colors pointer-coarse:min-h-11"
          >
            Sleppa dæminu
          </button>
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
            title={LEVEL2_TITLE}
            correct={correct}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const hintButton =
    hintsRevealed < challenge.hints.length ? <HintButton onClick={revealHint} /> : null;
  const hintList =
    hintsRevealed > 0 ? (
      <div ref={hintsRef} className="space-y-2">
        {challenge.hints.slice(0, hintsRevealed).map((hint, i) => (
          <div
            key={i}
            tabIndex={-1}
            className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg text-sm text-yellow-900 focus:outline-none"
          >
            <span className="font-bold text-yellow-800">Vísbending {i + 1}: </span>
            {hint}
          </div>
        ))}
      </div>
    ) : null;

  // The finished molecule, as a drawing or turned in 3D.
  const finished = (
    <div className="bg-warm-50 rounded-xl p-4 phone:p-2">
      <div className="flex justify-center gap-2 mb-3 phone:mb-1">
        <button
          type="button"
          aria-pressed={viewMode === '2d'}
          onClick={() => setViewMode('2d')}
          className={`${VIEW_CHIP} ${
            viewMode === '2d'
              ? 'bg-warm-700 text-white'
              : 'bg-warm-200 text-warm-700 hover:bg-warm-300'
          }`}
        >
          Lewis-formúla
        </button>
        <button
          type="button"
          aria-pressed={viewMode === '3d'}
          onClick={() => setViewMode('3d')}
          className={`${VIEW_CHIP} ${
            viewMode === '3d'
              ? 'bg-warm-700 text-white'
              : 'bg-warm-200 text-warm-700 hover:bg-warm-300'
          }`}
        >
          3D lögun
        </button>
      </div>

      <div className="flex justify-center py-4 phone:py-1">
        {viewMode === '2d' ? (
          <LewisStructure drawing={drawing} label={`Lewis-formúla fyrir ${challenge.molecule}`} />
        ) : (
          <div className="w-full">
            <MoleculeViewer3DLazy
              molecule={molecule}
              style="ball-stick"
              showLabels={true}
              autoRotate={true}
              autoRotateSpeed={1.5}
              height={200}
              width="100%"
              backgroundColor="#f9fafb"
            />
            <div className="text-xs text-warm-500 text-center mt-2">
              Dragðu til að snúa; klíptu eða skrunaðu til að stækka
            </div>
          </div>
        )}
      </div>

      {/* Legend. On a phone it is one row, its label leading. */}
      <div className="mt-4 pt-4 border-t border-warm-200 phone:mt-1 phone:pt-2 phone:flex phone:flex-wrap phone:items-center phone:gap-x-3 phone:gap-y-1">
        <div className="text-xs text-warm-500 mb-2 font-medium phone:mb-0">Skýringar:</div>
        <div className="flex flex-wrap gap-4 text-xs phone:gap-x-3 phone:gap-y-1">
          <div className="flex items-center gap-1.5">
            <svg width="20" height="8" viewBox="0 0 20 8" aria-hidden="true">
              <line x1="1" y1="4" x2="19" y2="4" stroke="#374151" strokeWidth="2.5" />
            </svg>
            <span>Tengi (rafeindapar sem atómin deila)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <svg width="14" height="8" viewBox="0 0 14 8" aria-hidden="true">
              <circle cx="4" cy="4" r="2.5" fill="#0f766e" />
              <circle cx="10" cy="4" r="2.5" fill="#0f766e" />
            </svg>
            <span>Stakt rafeindapar</span>
          </div>
        </div>

        {/* Octet exception */}
        {challenge.correctStructure.octetException &&
          challenge.correctStructure.octetException !== 'none' &&
          challenge.correctStructure.octetException !== 'odd-electron' && (
            <div className="mt-3 pt-3 border-t border-warm-200 phone:mt-1 phone:pt-2 phone:basis-full">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium bg-warm-100 text-warm-800 border border-warm-300">
                <TriangleAlert size={16} className="shrink-0" aria-hidden="true" />
                {challenge.correctStructure.octetException === 'electron-deficient' && (
                  <span>
                    Rafeindaskortur: {challenge.correctStructure.centralAtom} hefur{' '}
                    {challenge.correctStructure.centralElectrons} rafeindir
                  </span>
                )}
                {challenge.correctStructure.octetException === 'expanded-octet' && (
                  <span>
                    Ofgild sameind: {challenge.correctStructure.centralAtom} hefur{' '}
                    {challenge.correctStructure.centralElectrons} rafeindir
                  </span>
                )}
              </div>
            </div>
          )}
      </div>
    </div>
  );

  // The verdict of a right drawing and the row that leaves it. The panel prints `Rétt!`
  // itself; under it, what the structure shows, and that it does not count where the
  // solution was open.
  const verdict = (
    <div className="space-y-4 phone:space-y-3">
      <div
        ref={verdictRef}
        role="group"
        tabIndex={-1}
        aria-label="Niðurstaða"
        className="focus:outline-none"
      >
        <FeedbackPanel
          feedback={{
            isCorrect: true,
            explanation: solutionShown
              ? `${SOLUTION_WAS_OPEN}\n${challenge.finalExplanation}`
              : challenge.finalExplanation,
          }}
          config={{
            showExplanation: true,
            showMisconceptions: false,
            showRelatedConcepts: false,
            showNextSteps: false,
          }}
        />
      </div>
      <PracticeActions
        run={run}
        onCheck={() => {}}
        onRetry={run.retry}
        onNext={handleNext}
        nextRef={nextRef}
      />
    </div>
  );

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div ref={frameRef} className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL2_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        <div ref={cardRef} className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3">
          {/* On a phone the formula and its electron count run on after the title, on one
              line where they fit. */}
          <div
            ref={titleRef}
            className="phone:flex phone:flex-wrap phone:items-baseline phone:gap-x-3 phone:mb-2"
          >
            <h2
              data-item-start
              className="text-lg min-[360px]:text-xl sm:text-2xl font-bold text-warm-800 mb-2 phone:mb-0"
            >
              {challenge.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 mb-4 phone:mb-0 phone:gap-x-2 phone:items-baseline">
              <span className="font-mono text-3xl font-bold text-warm-800 phone:text-xl">
                {challenge.molecule}
              </span>
              <span className="text-sm text-warm-600">
                ({challenge.totalElectrons} gildisrafeindir)
              </span>
            </div>
          </div>

          {answered ? (
            /* A laptop, and a phone on its side: the finished molecule | the verdict and
               Næsta. A phone standing up: the verdict and Næsta, with the molecule below. The
               order is the page's own in both, so the focus order follows the screen. */
            sideBySide ? (
              <div className={`grid grid-cols-2 items-start ${wide ? 'gap-6' : 'gap-4'}`}>
                {finished}
                {verdict}
              </div>
            ) : (
              <div className="space-y-4 phone:space-y-3">
                {verdict}
                {finished}
              </div>
            )
          ) : (
            <>
              <LewisDrawingCanvas
                key={`${round}-${index}`}
                molecule={challenge.molecule}
                totalElectrons={challenge.totalElectrons}
                correctStructure={challenge.correctStructure}
                onComplete={handleDrawingComplete}
                onSolutionShown={() => setSolutionShown(true)}
                solutionNote={SOLUTION_COSTS}
                secondary={wide ? hintButton : undefined}
                below={wide ? hintList : undefined}
              />
              {/* Narrower than a laptop the bar under the board is the electrons left,
                  Hreinsa and Athuga, with no room for a third button: the hint has a row of
                  its own under it. */}
              {!wide && (hintList || hintButton) && (
                <div className="mt-4 phone:mt-3 space-y-3 phone:space-y-2">
                  {hintList}
                  {hintButton && <div className="flex">{hintButton}</div>}
                </div>
              )}
            </>
          )}
        </div>

        {/* Quick reference */}
        <div className="mt-6 bg-white rounded-xl p-4 shadow-sm phone:mt-3">
          <h3 className="font-bold text-warm-700 mb-2">Skref til að teikna Lewis-formúlu:</h3>
          <ol className="text-sm text-warm-600 space-y-1 list-decimal list-inside">
            <li>Finndu miðatóm (oftast það sem myndar flest tengi, aldrei H)</li>
            <li>Teiknaðu tengi til allra ytri atóma (smelltu á strikin)</li>
            <li>Dreifðu eftirstandandi rafeindum sem stök pör</li>
            <li>Breyttu í tví- eða þrítengi ef þarf til að uppfylla átturegluna</li>
          </ol>
        </div>

        {/* Octet exceptions reference. Shown with every molecule and highlighting none, so it
            is a reference and not a clue: it used to appear only on BF₃, PCl₅ and SF₆, light up
            the case being drawn and list that molecule with its electron count. Its examples are
            molecules this level does not ask for. Closed on a phone until opened (P9). */}
        <PhoneDisclosure
          summary="Undantekningar frá áttureglunni"
          className="mt-4 bg-white rounded-xl p-4 shadow-sm phone:mt-3 phone:p-2"
          buttonClassName="text-warm-700 border-transparent"
        >
          <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">
            Undantekningar frá áttureglunni
          </h3>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div className="p-3 rounded-lg bg-warm-50">
              <div className="font-bold text-warm-800">Rafeindaskortur</div>
              <div className="text-warm-600">
                Atóm eins og B og Al geta haft færri en 8 rafeindir í kringum sig
              </div>
              <div className="text-xs text-warm-500 mt-1">Dæmi: BCl₃, AlCl₃</div>
            </div>
            <div className="p-3 rounded-lg bg-warm-50">
              <div className="font-bold text-warm-800">Ofgildar sameindir</div>
              <div className="text-warm-600">
                Atóm á 3. lotu og neðar eru nógu stór til að rúma fleiri en fjögur rafeindapör
              </div>
              <div className="text-xs text-warm-500 mt-1">Dæmi: ClF₃, SF₄, XeF₄</div>
            </div>
            <div className="p-3 rounded-lg bg-warm-50">
              <div className="font-bold text-warm-800">Oddatala rafeinda (stakeindir)</div>
              <div className="text-warm-600">
                Sameindir með oddatölu rafeinda hafa óparaða rafeind
              </div>
              <div className="text-xs text-warm-500 mt-1">Dæmi: NO₂, ClO₂</div>
            </div>
          </div>
        </PhoneDisclosure>
      </div>
    </div>
  );
}
