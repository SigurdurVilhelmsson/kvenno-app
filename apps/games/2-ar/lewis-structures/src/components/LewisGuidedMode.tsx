import { useEffect, useId, useLayoutEffect, useRef } from 'react';

import { BookOpen, Lightbulb } from 'lucide-react';

import { ActionButton, FeedbackPanel } from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  printDecimal,
  revealSpan,
  useArmedAfter,
  useIsWide,
  useRevealAfterCommit,
  isEnterPress,
} from '@shared/utils';

import type { LewisDrawing } from '../utils/lewisLayout';
import { lonePairCount, pairCount } from '../utils/lonePairs';
import { LewisStructure } from './LewisStructure';

interface Atom {
  symbol: string;
  valenceElectrons: number;
  position: 'central' | 'surrounding';
}

interface GuidedStep {
  id: number;
  title: string;
  instruction: string;
  action: 'count' | 'place-central' | 'draw-bonds' | 'distribute' | 'check-octet' | 'complete';
  targetValue?: number;
  completed: boolean;
}

interface LewisGuidedModeProps {
  molecule: string;
  atoms: Atom[];
  totalElectrons: number;
  /** The walkthrough's last button, `Byrja`: the student's own work follows. */
  onComplete?: () => void;
  /**
   * When the walkthrough is a screen of its own (the worked example part 2 opens
   * on), its title is that screen's heading and carries this text, with `intro`
   * below it. Otherwise it is "Leiðsögn: …" under the screen's own heading.
   */
  heading?: string;
  intro?: string;
  compact?: boolean;
}

/** An empty field is no answer yet; anything else, 0 included, is an answer. */
function readCount(raw: string): number | null {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function LewisGuidedMode({
  molecule,
  atoms,
  totalElectrons,
  onComplete,
  heading,
  intro,
  compact = false,
}: LewisGuidedModeProps) {
  const [currentStep, setCurrentStep] = useKept('LewisGuidedMode.currentStep', 0);
  const [userValue, setUserValue] = useKept<number | null>('LewisGuidedMode.userValue', null);
  const [showFeedback, setShowFeedback] = useKept('LewisGuidedMode.showFeedback', false);
  const [isCorrect, setIsCorrect] = useKept('LewisGuidedMode.isCorrect', false);
  const [electronsUsed, setElectronsUsed] = useKept('LewisGuidedMode.electronsUsed', 0);
  const [electronsRemaining, setElectronsRemaining] = useKept(
    'LewisGuidedMode.electronsRemaining',
    totalElectrons
  );
  const [bondsDrawn, setBondsDrawn] = useKept<
    { from: string; to: string; type: 'single' | 'double' | 'triple' }[]
  >('LewisGuidedMode.bondsDrawn', []);
  const [lonePairs, setLonePairs] = useKept<{ atom: string; count: number }[]>(
    'LewisGuidedMode.lonePairs',
    []
  );
  // Wrong checks on this step. The first is told what to look at again; from the second on
  // the answer is printed (docs/game-ux-standard.md).
  const [misses, setMisses] = useKept('LewisGuidedMode.misses', 0);

  const centralAtom = atoms.find((a) => a.position === 'central');
  const surroundingAtoms = atoms.filter((a) => a.position === 'surrounding');

  // Calculate expected values
  const expectedBonds = surroundingAtoms.length;
  const electronsInBonds = expectedBonds * 2;
  const electronsForLonePairs = totalElectrons - electronsInBonds;
  const bondInputId = useId();

  // The distribution step 4 asks for, by the rule its own tip gives: outer atoms
  // first, each non-H one filled to its octet (three pairs beside its single
  // bond), H none at all, and the central atom takes what is left. Keyed by
  // symbol, as the counters on screen are.
  const expectedLonePairs = new Map<string, number>();
  {
    let pairsLeft = electronsForLonePairs / 2;
    for (const a of surroundingAtoms) {
      const give = a.symbol === 'H' ? 0 : Math.min(3, pairsLeft);
      pairsLeft -= give;
      expectedLonePairs.set(a.symbol, (expectedLonePairs.get(a.symbol) ?? 0) + give);
    }
    const c = centralAtom?.symbol ?? '';
    expectedLonePairs.set(c, (expectedLonePairs.get(c) ?? 0) + pairsLeft);
  }
  const uniqueSurrounding = surroundingAtoms.filter(
    (a, i, arr) => arr.findIndex((x) => x.symbol === a.symbol) === i
  );

  // "P hefur 5 gildisrafeindir og Cl hefur 7.": the numbers the first step adds up.
  const kinds = [...(centralAtom ? [centralAtom] : []), ...uniqueSurrounding];
  const valences = `${kinds
    .map((a, i) => `${a.symbol} hefur ${a.valenceElectrons}${i === 0 ? ' gildisrafeindir' : ''}`)
    .join(' og ')}.`;
  // Why the central atom is the one it is: what each is short of its full shell.
  const missing = `${kinds
    .map((a, i) => {
      const full = a.symbol === 'H' ? 2 : 8;
      return `${a.symbol} vantar ${i === 0 ? '' : 'aðeins '}${full - a.valenceElectrons} (${full} − ${a.valenceElectrons})`;
    })
    .join(' en ')}, svo ${centralAtom?.symbol} er miðatómið.`;

  const steps: GuidedStep[] = [
    {
      id: 1,
      title: 'Telja gildisrafeindir',
      instruction: `${valences} Hversu margar gildisrafeindir eru alls í ${molecule}?`,
      action: 'count',
      targetValue: totalElectrons,
      completed: false,
    },
    {
      id: 2,
      title: 'Velja miðatóm',
      instruction: `Í miðjuna fer atómið sem vantar flestar rafeindir upp í 8, því það myndar flest tengi. ${missing}`,
      action: 'place-central',
      completed: false,
    },
    {
      id: 3,
      title: 'Teikna eintengi',
      instruction: `Hvert ytra atóm tengist miðatóminu með eintengi. Í hverju tengi eru 2 rafeindir, ein frá hvoru atómi. Hversu mörg eintengi þarf?`,
      action: 'draw-bonds',
      targetValue: expectedBonds,
      completed: false,
    },
    {
      id: 4,
      title: 'Setja ótengd pör',
      instruction:
        'Rafeindirnar sem eftir eru fara í ótengd pör, 2 í hvert. Settu þær fyrst á ytri atómin, svo á miðatómið.',
      action: 'distribute',
      targetValue: electronsForLonePairs / 2,
      completed: false,
    },
    {
      id: 5,
      title: 'Athuga átturegluna',
      instruction:
        'Teldu rafeindirnar í kringum hvert atóm: 2 fyrir hvert tengi og 2 fyrir hvert ótengt par. Þær eiga að vera 8, en 2 hjá H.',
      action: 'check-octet',
      completed: false,
    },
    {
      id: 6,
      title: 'Myndin er tilbúin',
      instruction: `Þetta er Lewis-mynd ${molecule}. Næst teiknar þú myndir annarra sameinda með sömu skrefum.`,
      action: 'complete',
      completed: false,
    },
  ];

  const step = steps[currentStep];
  const TitleTag = heading ? 'h2' : 'h3';

  // Each new step, on a phone: the step from its card's top through its action comes into
  // view if it fits, else the card's top, and focus moves to the step's title at every width.
  // A step whose top was already on screen used to stay put, which left the lone-pair step's
  // Athuga 14 px under a 360 by 640 screen.
  const stepRef = useRef<HTMLDivElement>(null);
  const actionRowRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(currentStep);
  useLayoutEffect(() => {
    if (shownStep.current === currentStep) return;
    shownStep.current = currentStep;
    const card = stepRef.current;
    revealSpan(actionRowRef.current, [card]);
    focusTarget(card?.querySelector<HTMLElement>('[data-item-start]') ?? card);
  }, [currentStep]);
  // After a check: on a phone the step from its title through the verdict's button comes
  // into view if it fits, else the verdict at the top, and focus moves to the verdict, not
  // to the button, so a second Enter lands on nothing (design P3). "Áfram" ignores a press
  // within 400 ms of appearing, so a double tap cannot skip a step either; nor can "Reyna
  // aftur" clear a wrong verdict before it is read.
  const feedbackRef = useRef<HTMLDivElement>(null);
  const feedbackActionRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(
    showFeedback,
    () => ({
      bottom: feedbackActionRef.current,
      tops: [
        stepRef.current?.querySelector<HTMLElement>('[data-item-start]') ?? null,
        feedbackRef.current,
      ],
      focus: feedbackRef.current,
    }),
    // At any width: on a 1366 by 768 laptop the lone-pair step's first verdict puts its
    // button 54 px under the window. Where the verdict already fits, nothing moves.
    { anyWidth: true }
  );
  const armed = useArmedAfter(400, `${currentStep}:${showFeedback}`);

  useEffect(() => {
    setElectronsRemaining(totalElectrons - electronsUsed);
  }, [totalElectrons, electronsUsed, setElectronsRemaining]);

  const handleCheckValue = () => {
    if (step.targetValue === undefined || showFeedback) return;

    const correct = userValue === step.targetValue;
    setIsCorrect(correct);
    setShowFeedback(true);
    if (!correct) setMisses((n) => n + 1);

    if (correct && step.action === 'draw-bonds') {
      // The bonds are drawn, and their electrons counted.
      setElectronsUsed(electronsInBonds);
      setBondsDrawn(
        surroundingAtoms.map((a) => ({
          from: centralAtom?.symbol || '',
          to: a.symbol,
          type: 'single' as const,
        }))
      );
    }
  };

  // Enter in a count field checks it, as Athuga under it does.
  const checkOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isEnterPress(e) && userValue !== null && !showFeedback) {
      e.preventDefault();
      handleCheckValue();
    }
  };

  // A wrong answer used to leave the step with no way forward but skipping the
  // whole walkthrough. "Reyna aftur" takes the verdict away; what was typed or
  // placed stays, to be corrected.
  const [retries, setRetries] = useKept('LewisGuidedMode.retries', 0);
  const retriedAt = useRef(Number.NEGATIVE_INFINITY);
  const retryStep = () => {
    retriedAt.current = performance.now();
    setShowFeedback(false);
    setIsCorrect(false);
    setRetries((n) => n + 1);
  };
  // Athuga comes back where "Reyna aftur" stood, so the second tap of a double tap on
  // "Reyna aftur" would check the same wrong answer again: dropped for 400 ms.
  const afterRetry = (check: () => void) => () => {
    if (performance.now() - retriedAt.current < 400) return;
    check();
  };
  // "Reyna aftur" unmounts with the feedback, which dropped focus to <body>
  // (P3.5). Focus goes back to the step's field — or, on the lone-pair step,
  // which has none, to the step's title — as the syrufastinn retry does.
  useLayoutEffect(() => {
    if (retries === 0) return;
    const card = stepRef.current;
    focusTarget(
      card?.querySelector<HTMLElement>('input') ??
        card?.querySelector<HTMLElement>('[data-item-start]') ??
        card
    );
  }, [retries, stepRef]);

  const handleNextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
      setUserValue(null);
      setShowFeedback(false);
      setIsCorrect(false);
      setMisses(0);
    } else {
      onComplete?.();
    }
  };

  const handleAddLonePair = (atomSymbol: string) => {
    setLonePairs((prev) => {
      const existing = prev.find((lp) => lp.atom === atomSymbol);
      if (existing) {
        return prev.map((lp) => (lp.atom === atomSymbol ? { ...lp, count: lp.count + 1 } : lp));
      }
      return [...prev, { atom: atomSymbol, count: 1 }];
    });
    setElectronsUsed((prev) => prev + 2);
  };

  const handleRemoveLonePair = (atomSymbol: string) => {
    setLonePairs((prev) => {
      const existing = prev.find((lp) => lp.atom === atomSymbol);
      if (existing && existing.count > 0) {
        return prev
          .map((lp) => (lp.atom === atomSymbol ? { ...lp, count: Math.max(0, lp.count - 1) } : lp))
          .filter((lp) => lp.count > 0);
      }
      return prev;
    });
    setElectronsUsed((prev) => Math.max(0, prev - 2));
  };

  const getTotalLonePairs = () => lonePairs.reduce((sum, lp) => sum + lp.count, 0);

  const getAtomLonePairs = (symbol: string) =>
    lonePairs.find((lp) => lp.atom === symbol)?.count || 0;

  // Atoms sharing a symbol share one counter, so one atom's pairs are its share.
  const pairsPerAtom = (symbol: string) =>
    getAtomLonePairs(symbol) /
    Math.max(1, surroundingAtoms.filter((a) => a.symbol === symbol).length);

  // The molecule as it stands, drawn as every structure in the game is. The
  // walkthrough used to draw balls and bonds and never a single lone pair, so
  // the step about placing pairs had nothing on screen to place them on.
  // Atoms sharing a symbol share a counter; its pairs are dealt out in turn.
  const drawing = (): LewisDrawing => {
    const dealt = new Map<string, number>();
    return {
      central: {
        symbol: centralAtom?.symbol ?? '',
        lonePairs: getAtomLonePairs(centralAtom?.symbol ?? ''),
      },
      outer: surroundingAtoms.map((a, idx) => {
        const same = surroundingAtoms.filter((x) => x.symbol === a.symbol).length;
        const nth = dealt.get(a.symbol) ?? 0;
        dealt.set(a.symbol, nth + 1);
        const total = getAtomLonePairs(a.symbol);
        const share = Math.floor(total / same) + (nth < total % same ? 1 : 0);
        return {
          symbol: a.symbol,
          bond: idx < bondsDrawn.length ? 'single' : 'none',
          lonePairs: share,
        } as const;
      }),
    };
  };
  const structure = (
    <div className="flex justify-center py-2">
      <LewisStructure
        drawing={drawing()}
        label={`Lewis-mynd ${molecule} eins og hún stendur`}
        maxWidth={220}
      />
    </div>
  );

  // The total alone was no check at all — the button only enables once every
  // electron is placed, which fixes the total — so two pairs on H passed.
  const checkDistribution = () => {
    if (showFeedback) return;
    const symbols = new Set([...expectedLonePairs.keys(), ...lonePairs.map((lp) => lp.atom)]);
    const correct =
      electronsRemaining === 0 &&
      getTotalLonePairs() === electronsForLonePairs / 2 &&
      [...symbols].every((sym) => getAtomLonePairs(sym) === (expectedLonePairs.get(sym) ?? 0));
    setIsCorrect(correct);
    setShowFeedback(true);
    if (!correct) setMisses((n) => n + 1);
  };

  // The reason under the verdict. A first miss is told what to look at again; the answer
  // is printed from the second miss on.
  const countSum = atoms
    .filter((atom, idx) => idx === atoms.findIndex((a) => a.symbol === atom.symbol))
    .map(
      (atom) => `${atoms.filter((a) => a.symbol === atom.symbol).length} × ${atom.valenceElectrons}`
    )
    .join(' + ');
  const reason = (): string => {
    if (isCorrect) {
      if (step.action === 'count') return `${countSum} = ${totalElectrons} gildisrafeindir.`;
      if (step.action === 'draw-bonds') {
        return `${expectedBonds} eintengi nota ${electronsInBonds} rafeindir.`;
      }
      return '';
    }
    if (step.action === 'distribute') {
      if (misses < 2) {
        return 'Settu ótengd pör á ytri atómin fyrst, þar til hvert þeirra hefur 8 rafeindir í kringum sig (H fær engin). Það sem þá er eftir fer á miðatómið.';
      }
      return `Rétt dreifing: ${centralAtom?.symbol} (miðatóm) ${pairCount(
        expectedLonePairs.get(centralAtom?.symbol ?? '') ?? 0
      )}${uniqueSurrounding
        .map((a) => {
          // Atoms sharing a symbol share one counter, so the count asked for is the group's.
          const pairs = expectedLonePairs.get(a.symbol) ?? 0;
          const same = surroundingAtoms.filter((x) => x.symbol === a.symbol).length;
          return same > 1 && pairs > 0
            ? `, ${a.symbol} ${pairCount(pairs)} alls (${pairs / same} á hvert atóm)`
            : `, ${a.symbol} ${pairCount(pairs)}`;
        })
        .join('')}`;
    }
    if (misses < 2) {
      return step.action === 'count'
        ? 'Margfaldaðu gildisrafeindir hvers frumefnis með fjölda atóma þess og leggðu saman.'
        : `Teldu ytri atómin í ${molecule}. Hvert þeirra fær eitt eintengi.`;
    }
    return `Rétt svar: ${step.targetValue}`;
  };

  // On a laptop the molecule as it stands is drawn beside the step, not inside it.
  const wide = useIsWide();
  const showsStructure =
    step.action === 'draw-bonds' ||
    step.action === 'distribute' ||
    step.action === 'check-octet' ||
    step.action === 'complete';

  // A step with an answer: the fields stay on screen, closed, while its verdict shows.
  const closed = showFeedback;
  const pairButton =
    'flex-1 rounded py-2 font-semibold transition-colors pointer-coarse:min-h-11 disabled:cursor-not-allowed disabled:opacity-50';

  // The first step asks for the total, so the count over it leaves the total open until then.
  const counted = currentStep > 0 || (showFeedback && isCorrect);

  // What stands above the step: the example's name, where the student is in it, and the
  // running count of electrons.
  const head = (
    <>
      <div className="flex items-center justify-between gap-2 mb-4 phone:mb-2">
        <TitleTag
          className={`font-bold text-warm-800 flex items-center gap-2 ${compact ? 'text-base' : 'text-lg'}`}
        >
          <BookOpen size={18} className="text-kvenno-orange-700 shrink-0" aria-hidden="true" />
          {heading ?? `Leiðsögn: ${molecule}`}
        </TitleTag>
        <div className="text-sm bg-kvenno-orange-50 text-kvenno-orange-800 px-3 py-1 rounded-full whitespace-nowrap shrink-0">
          Skref {currentStep + 1}/{steps.length}
        </div>
      </div>
      {/* On a phone the intro is left to screen readers: every line above the first
          step pushes its Athuga further below the fold. */}
      {intro && <p className="text-sm text-warm-600 -mt-2 mb-4 phone:sr-only">{intro}</p>}

      {/* Progress bar. Dropped on a phone: "Skref n/6" beside the title says the same. */}
      <div className="w-full bg-warm-200 rounded-full h-2 mb-6 phone:hidden">
        <div
          className="bg-kvenno-orange h-2 rounded-full transition-all duration-300"
          style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
        />
      </div>

      {/* Electron tracker. One line on a phone: each count beside its label. Teal once
          every electron is placed: green and red belong to the verdict. */}
      <div className="bg-white rounded-lg p-4 mb-4 shadow-xs phone:px-3 phone:py-1.5 phone:mb-2">
        <div className="flex justify-between items-center">
          <div className="text-center phone:flex phone:flex-row-reverse phone:items-baseline phone:gap-1">
            <div className="text-2xl font-bold text-warm-800 phone:text-lg">
              {counted ? totalElectrons : '?'}
            </div>
            <div className="text-xs text-warm-500">
              <span className="phone:hidden">Rafeindir alls</span>
              <span className="hidden phone:inline">Alls</span>
            </div>
          </div>
          <div className="text-warm-500">−</div>
          <div className="text-center phone:flex phone:flex-row-reverse phone:items-baseline phone:gap-1">
            <div className="text-2xl font-bold text-warm-800 phone:text-lg">{electronsUsed}</div>
            <div className="text-xs text-warm-500">Notaðar</div>
          </div>
          <div className="text-warm-500">=</div>
          <div className="text-center phone:flex phone:flex-row-reverse phone:items-baseline phone:gap-1">
            <div
              className={`text-2xl font-bold phone:text-lg ${electronsRemaining === 0 ? 'text-teal-700' : 'text-warm-800'}`}
            >
              {counted ? printDecimal(electronsRemaining) : '?'}
            </div>
            <div className="text-xs text-warm-500">Eftir</div>
          </div>
        </div>
      </div>
    </>
  );

  // The step itself: what it asks, its field or steppers, its verdict and its one action.
  const stepCard = (
    <div
      ref={stepRef}
      className="bg-white rounded-lg p-4 sm:p-5 mb-4 shadow-xs phone:p-3 phone:mb-3"
    >
      <div className="flex items-center gap-2 mb-3 phone:mb-2">
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold bg-kvenno-orange-600 phone:w-7 phone:h-7 phone:shrink-0">
          {currentStep + 1}
        </div>
        <h4 data-item-start className="font-bold text-warm-800">
          {step.title}
        </h4>
      </div>

      <p className="text-warm-700 mb-4 phone:mb-3">{step.instruction}</p>

      {/* Step-specific UI */}
      {step.action === 'count' && (
        <div className="space-y-4 phone:space-y-3">
          {/* Show atom breakdown */}
          <div className="bg-warm-50 p-3 rounded-lg phone:p-2">
            <div className="text-sm font-medium text-warm-600 mb-2 phone:mb-1">Útreikningur:</div>
            <div className="flex flex-wrap gap-3 items-center">
              {atoms.map((atom, idx) => {
                const count = atoms.filter((a) => a.symbol === atom.symbol).length;
                if (idx !== atoms.findIndex((a) => a.symbol === atom.symbol)) return null;
                return (
                  <div key={atom.symbol} className="flex items-center gap-1">
                    {idx > 0 && <span className="text-warm-500">+</span>}
                    <span className="bg-white px-2 py-1 rounded text-warm-800">
                      {atom.symbol}: {count} × {atom.valenceElectrons}
                    </span>
                  </div>
                );
              })}
              <span className="text-warm-500">=</span>
              <span className="text-warm-500">?</span>
            </div>
          </div>

          <div className="flex gap-3 items-center">
            <input
              type="number"
              value={userValue ?? ''}
              onChange={(e) => setUserValue(readCount(e.target.value))}
              onKeyDown={checkOnEnter}
              enterKeyHint="done"
              disabled={closed}
              aria-label="Fjöldi gildisrafeinda"
              className="flex-1 p-3 border-2 border-warm-300 rounded-lg focus:border-kvenno-orange focus:outline-none text-xl font-mono text-center disabled:bg-warm-100 phone:p-2 phone:min-w-0"
              placeholder="?"
            />
            <span className="text-warm-600">rafeindir</span>
          </div>
        </div>
      )}

      {step.action === 'place-central' && (
        <div className="flex justify-center py-6 phone:py-4">
          <div className="relative">
            <LewisStructure
              drawing={{
                central: { symbol: centralAtom?.symbol ?? '', lonePairs: 0 },
                outer: [],
              }}
              label={`Miðatómið ${centralAtom?.symbol ?? ''}`}
              maxWidth={64}
            />
            <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-warm-500">
              Miðatóm
            </div>
          </div>
        </div>
      )}

      {step.action === 'draw-bonds' && (
        <div className="space-y-4 phone:space-y-2">
          {/* The skeleton: dashed where a bond is still to be drawn */}
          {!wide && structure}

          <div className="flex gap-3 items-center">
            <label htmlFor={bondInputId} className="text-warm-700">
              Fjöldi eintengja:
            </label>
            <input
              id={bondInputId}
              type="number"
              value={userValue ?? ''}
              onChange={(e) => setUserValue(readCount(e.target.value))}
              onKeyDown={checkOnEnter}
              enterKeyHint="done"
              disabled={closed}
              className="flex-1 p-3 border-2 border-warm-300 rounded-lg focus:border-kvenno-orange focus:outline-none text-xl font-mono text-center max-w-24 disabled:bg-warm-100 phone:p-2"
              placeholder="?"
              min="0"
              max="6"
            />
          </div>
        </div>
      )}

      {step.action === 'distribute' && (
        <div className="space-y-4 phone:space-y-2">
          {!wide && structure}
          <div className="bg-warm-50 p-3 rounded-lg text-sm text-warm-800 phone:p-2">
            Eftir eru <strong>{electronsRemaining}</strong> rafeindir, eða{' '}
            {lonePairCount(electronsRemaining / 2)}.
          </div>

          {/* Interactive lone pair placement, drawn as the board's own steppers are: the
                solid orange button is the action row's alone. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 phone:gap-2">
            {/* Central atom */}
            <div className="p-4 bg-warm-50 rounded-lg border-2 border-warm-200 phone:p-2">
              <div className="font-bold text-warm-800 mb-2 flex items-center justify-between gap-2 phone:mb-1">
                <span>{centralAtom?.symbol} (miðatóm)</span>
                <span className="text-sm bg-white px-2 py-0.5 rounded whitespace-nowrap">
                  {pairCount(getAtomLonePairs(centralAtom?.symbol || ''))}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleAddLonePair(centralAtom?.symbol || '')}
                  disabled={closed || electronsRemaining < 2}
                  aria-label={`Bæta ótengdu pari við ${centralAtom?.symbol} (miðatóm)`}
                  className={`${pairButton} bg-kvenno-orange-100 hover:bg-kvenno-orange-200 text-kvenno-orange-800`}
                >
                  + Par
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveLonePair(centralAtom?.symbol || '')}
                  disabled={closed || getAtomLonePairs(centralAtom?.symbol || '') === 0}
                  aria-label={`Taka ótengt par af ${centralAtom?.symbol} (miðatóm)`}
                  className={`${pairButton} bg-warm-200 hover:bg-warm-300 text-warm-800`}
                >
                  − Par
                </button>
              </div>
            </div>

            {/* Surrounding atoms */}
            {uniqueSurrounding.map((atom) => (
              <div
                key={atom.symbol}
                className="p-4 bg-warm-50 rounded-lg border-2 border-warm-200 phone:p-2"
              >
                <div className="font-bold text-warm-800 mb-2 flex items-center justify-between gap-2 phone:mb-1">
                  <span>
                    {atom.symbol}{' '}
                    {surroundingAtoms.filter((a) => a.symbol === atom.symbol).length > 1
                      ? `(öll ${surroundingAtoms.filter((a) => a.symbol === atom.symbol).length} saman)`
                      : '(ytri)'}
                  </span>
                  <span className="text-sm bg-white px-2 py-0.5 rounded whitespace-nowrap">
                    {pairCount(getAtomLonePairs(atom.symbol))}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddLonePair(atom.symbol)}
                    disabled={closed || electronsRemaining < 2}
                    aria-label={`Bæta ótengdu pari við ${atom.symbol} (ytri)`}
                    className={`${pairButton} bg-kvenno-orange-100 hover:bg-kvenno-orange-200 text-kvenno-orange-800`}
                  >
                    + Par
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveLonePair(atom.symbol)}
                    disabled={closed || getAtomLonePairs(atom.symbol) === 0}
                    aria-label={`Taka ótengt par af ${atom.symbol} (ytri)`}
                    className={`${pairButton} bg-warm-200 hover:bg-warm-300 text-warm-800`}
                  >
                    − Par
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {step.action === 'check-octet' && (
        <div className="space-y-4 phone:space-y-2">
          {!wide && structure}
          <div className="bg-white p-3 sm:p-4 rounded-lg border border-warm-200">
            <div className="text-sm font-medium text-warm-600 mb-3">
              Rafeindir í kringum hvert atóm:
            </div>

            {/* Central atom */}
            <div className="mb-3 p-3 bg-warm-50 rounded">
              <div className="flex justify-between items-center gap-3">
                <span className="font-bold text-warm-800">{centralAtom?.symbol}</span>
                <span className="text-sm text-right">
                  {bondsDrawn.length * 2} í tengjum +{' '}
                  {getAtomLonePairs(centralAtom?.symbol || '') * 2} í ótengdum pörum ={' '}
                  <span
                    className={`font-bold ${
                      bondsDrawn.length * 2 + getAtomLonePairs(centralAtom?.symbol || '') * 2 === 8
                        ? 'text-teal-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {bondsDrawn.length * 2 + getAtomLonePairs(centralAtom?.symbol || '') * 2}
                  </span>
                </span>
              </div>
            </div>

            {/* Surrounding atoms */}
            {surroundingAtoms.map((atom, idx) => {
              // H is full at 2, not at 8 — and only at 2: it was marked full
              // whatever it held.
              const electrons = 2 + pairsPerAtom(atom.symbol) * 2;
              const full = electrons === (atom.symbol === 'H' ? 2 : 8);
              return (
                <div key={idx} className="mb-2 p-3 bg-warm-50 rounded">
                  <div className="flex justify-between items-center gap-3">
                    <span className="font-bold text-warm-800">{atom.symbol}</span>
                    <span className="text-sm text-right">
                      2 í tengi + {pairsPerAtom(atom.symbol) * 2} í ótengdum pörum ={' '}
                      <span className={`font-bold ${full ? 'text-teal-700' : 'text-amber-700'}`}>
                        {electrons}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {step.action === 'complete' && (
        <div className="text-center py-4 phone:py-1">{!wide && structure}</div>
      )}

      {/* The verdict of a step with an answer: the group focused after a check (P3). The
            panel prints `Rétt!` or `Rangt` itself. */}
      {showFeedback && (
        <div
          ref={feedbackRef}
          role="group"
          tabIndex={-1}
          aria-label="Niðurstaða"
          className="mt-4 phone:mt-3 focus:outline-none"
        >
          <FeedbackPanel
            feedback={{ isCorrect, explanation: reason() }}
            config={{
              showExplanation: true,
              showMisconceptions: false,
              showRelatedConcepts: false,
              showNextSteps: false,
            }}
          />
        </div>
      )}

      {/* The step's one action. Athuga where the step has an answer; Áfram where it only
            shows something, and after a right answer; Reyna aftur after a wrong one, since a
            worked example is followed to its end. Everything that appears where another button
            stood ignores a press for 400 ms, so a double tap cannot skip a step unread. */}
      <div ref={actionRowRef} className="flex mt-4 phone:mt-3">
        {step.action === 'complete' ? (
          <ActionButton key="start" onClick={armed(() => onComplete?.())}>
            Byrja
          </ActionButton>
        ) : showFeedback ? (
          isCorrect ? (
            <ActionButton key="next" buttonRef={feedbackActionRef} onClick={armed(handleNextStep)}>
              Áfram
            </ActionButton>
          ) : (
            <ActionButton
              key="retry"
              kind="help"
              buttonRef={feedbackActionRef}
              onClick={armed(retryStep)}
            >
              Reyna aftur
            </ActionButton>
          )
        ) : step.action === 'place-central' || step.action === 'check-octet' ? (
          <ActionButton key={`on-${currentStep}`} onClick={armed(handleNextStep)}>
            Áfram
          </ActionButton>
        ) : (
          <ActionButton
            key="check"
            onClick={afterRetry(
              step.action === 'distribute' ? checkDistribution : handleCheckValue
            )}
            disabled={step.action === 'distribute' ? electronsRemaining !== 0 : userValue === null}
          >
            Athuga
          </ActionButton>
        )}
      </div>
    </div>
  );

  const tip = (
    <div className="bg-warm-50 border border-warm-200 rounded-lg p-3 text-sm">
      <div className="font-medium text-warm-800 mb-1 flex items-center gap-1.5">
        <Lightbulb size={16} className="text-kvenno-orange-700" aria-hidden="true" />
        Ráð:
      </div>
      <div className="text-warm-700">
        {step.action === 'count' &&
          'Fjöldi gildisrafeinda er flokksnúmerið eða flokksnúmerið mínus 10 í flokkum 13–18.'}
        {step.action === 'place-central' &&
          'H er aldrei miðatóm, því það myndar aðeins eitt tengi.'}
        {step.action === 'draw-bonds' &&
          'Byrjað er á eintengjum. Tví- og þrítengi koma aðeins til sögunnar ef miðatómið nær ekki áttuhvolfi.'}
        {step.action === 'distribute' &&
          'Atóm með eitt eintengi þarf 3 ótengd pör til að hafa 8 rafeindir í kringum sig.'}
        {step.action === 'check-octet' &&
          'Rafeindir í tengi teljast með báðum atómunum, því þau deila þeim.'}
        {step.action === 'complete' &&
          'Vanti miðatómið rafeindir í lokin má breyta ótengdu pari ytra atóms í tengi, svo að úr verði tví- eða þrítengi.'}
      </div>
    </div>
  );

  return (
    <div
      className={`bg-white rounded-xl border border-warm-200 phone:p-3 ${compact ? 'p-4' : 'p-4 sm:p-6'}`}
    >
      {wide ? (
        // A laptop: the molecule as it stands, with the count and the advice | the step and its
        // action, so the verdict and the way on are on screen with the picture.
        <div className="grid grid-cols-2 gap-x-6 items-start">
          <div>
            {head}
            {showsStructure && (
              <div className="bg-white rounded-lg p-4 mb-4 shadow-xs">{structure}</div>
            )}
            {tip}
          </div>
          {stepCard}
        </div>
      ) : (
        <>
          {head}
          {stepCard}
          {tip}
        </>
      )}
    </div>
  );
}
