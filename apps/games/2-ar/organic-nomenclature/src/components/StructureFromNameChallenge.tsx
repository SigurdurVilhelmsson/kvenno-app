import { useEffect, useRef } from 'react';

import {
  ActionButton,
  AnimatedMolecule,
  FeedbackPanel,
  HintButton,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { CHAIN_STEMS } from '@shared/engine/organicStems';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useArmedSince,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  BOND_ENDINGS,
  isSameUnbranchedChain,
  nextBondType,
  sameBondsAsDrawn,
  type BondType,
} from '../utils/naming';
import { organicToMolecule } from '../utils/organicConverter';
import { CARBON_BALL } from './balls';
import type { LevelProps } from './ChoiceLevel';
import { WholeNames } from './WholeNames';

/**
 * Byggja sameindir: the other direction of part 2. A name is given and the chain is built:
 * the number of carbons, and a double or triple bond at the place the name says.
 *
 * A teaching page reads one name part by part, then ten names on the shared practice loop
 * (docs/game-ux-standard.md), then the shared result. A first wrong try is told which part
 * of the name the chain does not fit, and the chain stays as built for the second try. A
 * right second try counts. The hint and `Endurstilla` never change the count.
 */

export const BUILD_TITLE = 'Byggja sameindir';

interface TargetStructure {
  carbons: number;
  bonds: { position: number; type: BondType }[];
}

export interface BuildChallenge {
  id: number;
  name: string;
  formula: string;
  target: TargetStructure;
}

/**
 * What `Vísbending` says: how a name is read, never what this name says. Until 2026-12-24
 * each name carried its own hint, which was the name read out (`próp = 3 kolefni, an =
 * eintengi`) and so the chain to build; a hint may not give the answer, by Siggi's rule of
 * 2026-12-23. The hint follows from the name's shape, a number in it or none.
 */
export function hintFor(challenge: BuildChallenge): string {
  const numbered = /\d/.test(challenge.name);
  return numbered
    ? 'Lestu nafnið í þremur hlutum. Forskeytið segir hve mörg kolefni eru í keðjunni, viðskeytið hvaða tengi er í henni og talan á milli þeirra tveggja á hvaða kolefni það tengi byrjar.'
    : 'Lestu nafnið í tveimur hlutum. Forskeytið segir hve mörg kolefni eru í keðjunni og viðskeytið hvaða tengi eru á milli þeirra.';
}

export const BUILD_CHALLENGES: BuildChallenge[] = [
  // Alkanes
  {
    id: 1,
    name: 'própan',
    formula: 'C₃H₈',
    target: { carbons: 3, bonds: [] }, // all single bonds
  },
  {
    id: 2,
    name: 'pentan',
    formula: 'C₅H₁₂',
    target: { carbons: 5, bonds: [] },
  },
  // Alkenes
  {
    id: 3,
    name: 'eten',
    formula: 'C₂H₄',
    target: { carbons: 2, bonds: [{ position: 1, type: 'double' }] },
  },
  {
    id: 4,
    name: 'própen',
    formula: 'C₃H₆',
    target: { carbons: 3, bonds: [{ position: 1, type: 'double' }] },
  },
  // A number before the ending
  {
    id: 5,
    name: 'bút-1-en',
    formula: 'C₄H₈',
    target: { carbons: 4, bonds: [{ position: 1, type: 'double' }] },
  },
  {
    id: 6,
    name: 'bút-2-en',
    formula: 'C₄H₈',
    target: { carbons: 4, bonds: [{ position: 2, type: 'double' }] },
  },
  // Alkynes
  {
    id: 7,
    name: 'etýn',
    formula: 'C₂H₂',
    target: { carbons: 2, bonds: [{ position: 1, type: 'triple' }] },
  },
  {
    id: 8,
    name: 'bút-1-ýn',
    formula: 'C₄H₆',
    target: { carbons: 4, bonds: [{ position: 1, type: 'triple' }] },
  },
  // Longer chains
  {
    id: 9,
    name: 'pent-2-ýn',
    formula: 'C₅H₈',
    target: { carbons: 5, bonds: [{ position: 2, type: 'triple' }] },
  },
  {
    id: 10,
    name: 'hex-1-en',
    formula: 'C₆H₁₂',
    target: { carbons: 6, bonds: [{ position: 1, type: 'double' }] },
  },
];

const BOND_WORD: Record<BondType, string> = {
  single: 'eintengi',
  double: 'tvítengi',
  triple: 'þrítengi',
};

type Built = { carbons: number; bonds: { position: number; type: BondType }[] };

/** The parts of the name a built chain does not fit, in the order a name is read. */
export type BuildSlip = 'carbons' | 'bonds' | 'position';

export function buildSlips(built: Built, target: TargetStructure): BuildSlip[] {
  if (isSameUnbranchedChain(built, target)) return [];
  const slips: BuildSlip[] = [];
  if (built.carbons !== target.carbons) slips.push('carbons');
  // A double bond where the name asks for a triple is the ending misread, not the number.
  const multiple = built.bonds.filter((b) => b.type !== 'single');
  const sameKinds =
    multiple.length === target.bonds.length &&
    multiple.every((b) => target.bonds.some((t) => t.type === b.type));
  if (!sameKinds) slips.push('bonds');
  // Only the place is left to be wrong.
  if (slips.length === 0) slips.push('position');
  return slips;
}

/** What a first wrong try is told: which part of the name to read again, never the answer. */
const LOOK_AGAIN: Record<BuildSlip, string> = {
  carbons: 'Fjöldi kolefna passar ekki við forskeyti nafnsins.',
  bonds: 'Tengin í keðjunni passa ekki við viðskeyti nafnsins.',
  position:
    'Tengið er ekki þar sem talan í nafninu segir. Talan segir á hvaða kolefni tengið byrjar, talið frá þeim enda sem gefur lægri tölu.',
};

/** What the name says, in words: `4 kolefni og tvítengi á kolefni 2`. */
function structureInWords(target: TargetStructure): string {
  const bond = target.bonds[0];
  if (!bond) return `${target.carbons} kolefni og eingöngu eintengi`;
  return `${target.carbons} kolefni og ${BOND_WORD[bond.type]} á kolefni ${bond.position}`;
}

/** How the name is read, part by part. Shown once the answer is out. */
export function readingOf(challenge: BuildChallenge): string {
  const { target, name } = challenge;
  const bond = target.bonds[0];
  const type: BondType = bond?.type ?? 'single';
  const parts = [
    `${CHAIN_STEMS[target.carbons]}- stendur fyrir ${target.carbons} kolefni`,
    `-${BOND_ENDINGS[type]} þýðir ${BOND_WORD[type]}`,
  ];
  // The name carries a number only where the bond has more than one place to be.
  const numbered = /\d/.test(name);
  const number =
    bond && numbered
      ? ` Talan ${bond.position} segir að ${BOND_WORD[type]}ð byrji á kolefni ${bond.position}.`
      : '';
  return `${parts.join(' og ')}.${number}`;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

// Chain dimensions as CSS custom properties: below md the atoms shrink and the chain wraps
// onto rows so a phone shows the whole molecule at once. From md up the whole chain stands in
// one row beside the name, since a wrapped one leaves a bond that leads nowhere: six carbons,
// the longest name asked for, at full size, and seven or eight a little smaller. `--hit` makes
// each bond button a 44 px touch target on coarse pointers, centred on the bond so nothing
// moves.
const CHAIN_VARS =
  '[--atom:30px] [--atom-font:12px] [--bond:44px] md:[--atom:38px] md:[--atom-font:14px] md:[--bond:42px] [--hit:0px] pointer-coarse:[--hit:44px]';
const LONG_CHAIN_VARS =
  '[--atom:30px] [--atom-font:12px] [--bond:44px] md:[--atom:30px] md:[--atom-font:12px] md:[--bond:27px] [--hit:0px] pointer-coarse:[--hit:44px]';
const BOND_BOX_HEIGHT = 'max(var(--hit), var(--atom))';
const BOND_HEIGHT = 5;
// A double bond is sky blue and a triple bond purple, only so that they are told apart:
// neither is a verdict's colour.
const BOND_LINES: Record<BondType, { count: number; colour: string; height: number; gap: number }> =
  {
    single: {
      count: 1,
      colour: 'bg-warm-500 group-hover:bg-warm-600',
      height: BOND_HEIGHT,
      gap: 0,
    },
    double: { count: 2, colour: 'bg-sky-600 group-hover:bg-sky-700', height: BOND_HEIGHT, gap: 3 },
    triple: {
      count: 3,
      colour: 'bg-purple-600 group-hover:bg-purple-700',
      height: BOND_HEIGHT - 1,
      gap: 2,
    },
  };

const START_CARBONS = 4;

export function StructureFromNameChallenge({ onComplete, onBack }: LevelProps) {
  // Taught before it is asked: one name read part by part, then the names.
  const [page, setPage] = useKept<'kennsla' | 'aefing'>(
    'StructureFromNameChallenge.page',
    'kennsla'
  );
  const run = usePracticeRun(BUILD_CHALLENGES.length);
  const { index, answered, done, correctCount, total } = run;
  const [carbonCount, setCarbonCount] = useKept(
    'StructureFromNameChallenge.carbonCount',
    START_CARBONS
  );
  const [bonds, setBonds] = useKept<{ position: number; type: BondType }[]>(
    'StructureFromNameChallenge.bonds',
    []
  );
  // What the chain did not fit at the last check.
  const [slips, setSlips] = useKept<BuildSlip[]>('StructureFromNameChallenge.slips', []);
  const [showHint, setShowHint] = useKept('StructureFromNameChallenge.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('StructureFromNameChallenge.hintAsked', false);
  const [retrying, setRetrying] = useKept('StructureFromNameChallenge.retrying', false);
  const [round, setRound] = useKept('StructureFromNameChallenge.round', 0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = BUILD_CHALLENGES[index];

  // A screen swap (the teaching page, the names, the result, a new run) starts at the top
  // with the section's name focused. Each new name brings the card's top back and focuses
  // the name; on a phone in one jump, so the reveal below measures the page at rest.
  useScreenTop(page === 'kennsla' ? 'kennsla' : done ? 'done' : `play-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const nameRef = useRef<HTMLDivElement>(null);
  const builderRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the name through Næsta if it fits, else the verdict at the top, and focus
  // on the verdict, never on Næsta, so a second Enter lands on nothing.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [nameRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: the chain is as it was left, to be corrected, and
  // takes focus with the name over it.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [cardRef.current, nameRef.current],
      focus: builderRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens where its button stood, so focus moves to the hint rather than falling to
  // <body>. It is taller than the button, so on a phone the hint and Athuga are brought into
  // view together.
  useEffect(() => {
    if (!hintAsked) return;
    revealSpan(checkRef.current, [hintRef.current]);
    focusTarget(hintRef.current);
  }, [hintAsked]);
  // Each name, on a phone: the page moves just far enough to show Athuga with the name
  // over it.
  useEffect(() => {
    if (page === 'aefing' && !done) {
      revealSpan(checkRef.current, [cardRef.current, nameRef.current]);
    }
  }, [page, round, done, index, cardRef]);

  // The result is recorded when its screen opens: there is no button to "finish".
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const updateCarbonCount = (newCount: number) => {
    if (newCount < 2 || newCount > 8) return;
    setCarbonCount(newCount);
    // Keep only the bonds the shorter chain still has.
    setBonds((prev) => prev.filter((b) => b.position < newCount));
  };
  // A bond goes single → double → triple → single, skipping a kind that would give either
  // carbon a fifth bond.
  const cycleBond = (position: number) => {
    setBonds((prev) => {
      const next = nextBondType({ carbons: carbonCount, bonds: prev, branches: [] }, position);
      const others = prev.filter((b) => b.position !== position);
      return next === 'single' ? others : [...others, { position, type: next }];
    });
  };
  const resetChain = () => {
    setCarbonCount(START_CARBONS);
    setBonds([]);
  };

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it. The chain stays for the second
  // try, so the screen drops a check within 400 ms of "Reyna aftur" itself: it would spend
  // that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered) return;
    const found = buildSlips({ carbons: carbonCount, bonds }, challenge.target);
    setSlips(found);
    run.check(found.length === 0);
  });
  const clearItem = () => {
    resetChain();
    setSlips([]);
    setShowHint(false);
    setHintAsked(false);
    setRetrying(false);
  };
  // The chain stays as built for the second try, to be corrected.
  const handleRetry = () => {
    afterRetry.mark();
    setHintAsked(false);
    setRetrying(true);
    run.retry();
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

  /** The reason under the verdict. The first wrong one says which part, not the answer. */
  const reason = (): string => {
    const { target, name } = challenge;
    if (run.isRight) {
      // Built at the Cn end of the chain: say where it was put, so that "á kolefni 1" does not
      // contradict the C3–C4 the student can see.
      const placed = bonds.find((b) => b.type !== 'single');
      const fromOtherEnd =
        placed && !sameBondsAsDrawn(bonds, target.bonds)
          ? ` Þú settir tengið milli C${placed.position} og C${placed.position + 1}: talið frá hinum enda keðjunnar byrjar það á kolefni ${target.bonds[0].position}.`
          : '';
      // The name opens the sentence, so it takes a capital: `Bút-1-en hefur …`.
      return `${name[0].toUpperCase()}${name.slice(1)} hefur ${structureInWords(target)}.${fromOtherEnd}`;
    }
    if (!run.showAnswer) return slips.map((slip) => LOOK_AGAIN[slip]).join(' ');
    return `Rétt svar: ${structureInWords(target)}.\n${readingOf(challenge)}`;
  };

  // --- Teaching page ---
  if (page === 'kennsla') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={BUILD_TITLE} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            <div>
              <h2 className="text-xl font-bold text-warm-800 phone:text-lg">Úr nafni í byggingu</h2>
              <p className="mt-2 text-warm-700">
                Nafnið segir allt sem þarf til að byggja keðjuna. Lestu það í þremur hlutum.
              </p>
            </div>
            <div
              data-worked-name
              className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:p-3"
            >
              <div className="text-center text-3xl font-bold text-warm-800 phone:text-2xl">
                hex-2-en
              </div>
              <ul className="mt-3 space-y-1 text-sm text-warm-700">
                <li>
                  <strong>hex-</strong> er forskeytið: sex kolefni í keðjunni.
                </li>
                <li>
                  <strong>-en</strong> er viðskeytið: eitt tvítengi, hin tengin eru eintengi.
                </li>
                <li>
                  <strong>-2-</strong> er staðsetningartalan og stendur á undan viðskeytinu:
                  tvítengið byrjar á kolefni 2, svo að það er milli C2 og C3.
                </li>
              </ul>
              <div className="mt-2 flex justify-center">
                <AnimatedMolecule
                  molecule={organicToMolecule({
                    id: 0,
                    type: 'alkene',
                    carbons: 6,
                    formula: 'C₆H₁₂',
                    correctName: 'hex-2-en',
                    doublePosition: 2,
                  })}
                  mode="organic"
                  size="lg"
                  animation="none"
                  showAtomLabels={true}
                  ariaLabel="Sex kolefni í keðju, tvítengi milli annars og þriðja kolefnis"
                  fit="always"
                />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-warm-800">Svona byggir þú keðjuna</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-warm-700">
                <li>Hnapparnir − og + breyta fjölda kolefna.</li>
                <li>
                  Ýttu á strikið milli tveggja kolefna til að breyta tenginu: eintengi, tvítengi,
                  þrítengi og aftur eintengi. Vetnisatómin eru ekki teiknuð.
                </li>
                <li>
                  Þú mátt byggja keðjuna frá hvorum enda sem er. Tvítengi milli C4 og C5 byrjar á
                  kolefni 2, talið frá hinum endanum, svo að sameindin er líka{' '}
                  <span className="whitespace-nowrap">hex-2-en</span>.
                </li>
              </ul>
            </div>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setPage('aefing')}>Byrja</ActionButton>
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
            title={BUILD_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const stepper =
    'h-12 w-12 shrink-0 rounded-full text-xl font-bold transition-colors bg-warm-200 text-warm-800 hover:bg-warm-300 disabled:cursor-not-allowed disabled:bg-warm-100 disabled:text-warm-400';

  // --- The names ---
  return (
    <div className={PAGE}>
      <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <SectionBar title={BUILD_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the name to build | building it. */}
        <div
          ref={cardRef}
          className={`rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 items-start gap-6'
              : 'space-y-4 phone:space-y-3 phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-4 phone-land:space-y-0'
          }`}
        >
          <div className="space-y-4 phone:space-y-3">
            {/* Only the name: the formula would give the number of carbons. */}
            <div
              ref={nameRef}
              data-item-start
              className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 text-center focus:outline-none sm:p-6 phone:p-3"
            >
              <h2 className="text-sm font-medium text-warm-600">Byggðu þessa sameind:</h2>
              <div className="mt-1 text-4xl font-bold text-warm-800 phone:text-3xl">
                {challenge.name}
              </div>
            </div>

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="rounded-xl border border-yellow-200 bg-yellow-50 p-3 focus:outline-none"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{hintFor(challenge)}</span>
              </div>
            )}
          </div>

          <div className="space-y-4 phone:space-y-3">
            {/* The chain. It stays under the verdict as it was built, and cannot be changed
                there. */}
            <div
              ref={builderRef}
              tabIndex={-1}
              role="group"
              aria-label="Keðjan sem þú byggir"
              className="focus:outline-none"
            >
              <div
                data-chain
                className={`overflow-x-auto rounded-xl border border-warm-200 bg-warm-50 p-4 phone:p-3 ${carbonCount > 6 ? LONG_CHAIN_VARS : CHAIN_VARS}`}
              >
                <div className="flex min-w-fit flex-wrap items-center justify-center gap-y-3">
                  {Array.from({ length: carbonCount }).map((_, i) => {
                    const type = bonds.find((b) => b.position === i + 1)?.type ?? 'single';
                    const lines = BOND_LINES[type];
                    return (
                      <div key={i} className="flex items-center">
                        <div
                          className="flex select-none items-center justify-center rounded-full border border-warm-800 font-bold text-white"
                          style={{
                            background: CARBON_BALL,
                            width: 'var(--atom)',
                            height: 'var(--atom)',
                            fontSize: 'var(--atom-font)',
                          }}
                        >
                          C{i + 1}
                        </div>
                        {i < carbonCount - 1 && (
                          <button
                            type="button"
                            onClick={() => cycleBond(i + 1)}
                            disabled={answered}
                            className="group relative flex cursor-pointer flex-col items-center justify-center transition-transform hover:scale-110 disabled:cursor-default disabled:hover:scale-100"
                            style={{
                              width: 'var(--bond)',
                              height: BOND_BOX_HEIGHT,
                              marginBlock: `calc((var(--atom) - ${BOND_BOX_HEIGHT}) / 2)`,
                            }}
                            title={answered ? undefined : 'Breyta tenginu'}
                            aria-label={`Tengið milli C${i + 1} og C${i + 2}: ${BOND_WORD[type]}.${
                              answered ? '' : ' Ýttu til að breyta.'
                            }`}
                          >
                            {Array.from({ length: lines.count }).map((__, line) => (
                              <div
                                key={line}
                                className={`rounded-full ${lines.colour}`}
                                style={{
                                  width: '100%',
                                  height: lines.height,
                                  marginBottom: line < lines.count - 1 ? lines.gap : 0,
                                }}
                              />
                            ))}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!answered && (
                  <>
                    <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-warm-600">
                      <span className="flex items-center gap-1">
                        <span className="h-1 w-4 rounded bg-warm-500" /> eintengi
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="flex flex-col gap-0.5">
                          <span className="h-0.5 w-4 rounded bg-sky-600" />
                          <span className="h-0.5 w-4 rounded bg-sky-600" />
                        </span>
                        tvítengi
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="flex flex-col gap-0.5">
                          <span className="h-0.5 w-4 rounded bg-purple-600" />
                          <span className="h-0.5 w-4 rounded bg-purple-600" />
                          <span className="h-0.5 w-4 rounded bg-purple-600" />
                        </span>
                        þrítengi
                      </span>
                    </div>
                    <p className="mt-2 text-center text-xs text-warm-600">
                      Ýttu á strik til að breyta tenginu
                    </p>
                  </>
                )}
              </div>

              {/* The chain's own controls: grey, and none of them changes the count. */}
              {!answered && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4 phone:mt-3 phone:gap-2">
                  <button
                    type="button"
                    onClick={() => updateCarbonCount(carbonCount - 1)}
                    aria-label="Fjarlægja kolefni"
                    disabled={carbonCount <= 2}
                    className={stepper}
                  >
                    −
                  </button>
                  <div className="px-4 text-center phone:px-2">
                    <div className="text-xl font-bold text-warm-800">{carbonCount}</div>
                    <div className="text-xs text-warm-600">kolefni</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateCarbonCount(carbonCount + 1)}
                    aria-label="Bæta við kolefni"
                    disabled={carbonCount >= 8}
                    className={stepper}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={resetChain}
                    className="rounded-lg bg-warm-200 px-3 py-1.5 text-sm text-warm-700 hover:bg-warm-300 sm:ml-4 pointer-coarse:min-h-11 pointer-coarse:px-4 phone:ml-2"
                  >
                    Endurstilla
                  </button>
                </div>
              )}
            </div>

            {/* Athuga and Næsta are separate elements, never one button relabelled. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                checkRef={checkRef}
                secondary={
                  showHint ? undefined : (
                    <HintButton
                      onClick={() => {
                        setShowHint(true);
                        setHintAsked(true);
                      }}
                    />
                  )
                }
              />
            )}

            {/* The verdict: the region focus moves to after Athuga. The panel prints `Rétt!`
                or `Rangt` itself. */}
            {answered && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="focus:outline-none"
              >
                <FeedbackPanel
                  feedback={{ isCorrect: run.isRight, explanation: reason() }}
                  explanationView={<WholeNames>{reason()}</WholeNames>}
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
        </div>

        {/* What the parts of a name stand for, to look things up in: closed on a phone until
            opened. */}
        <PhoneDisclosure
          summary="Minnisblað"
          className="mt-6 rounded-xl bg-white p-4 shadow-sm phone:mt-3 phone:p-2"
          buttonClassName="text-warm-700 border-transparent"
        >
          <h3 className="mb-2 font-semibold text-warm-700 phone:sr-only">Minnisblað</h3>
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div>
              <div className="mb-1 font-bold text-warm-600">Forskeyti (fjöldi kolefna)</div>
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                  <div
                    key={count}
                    className="whitespace-nowrap rounded border border-warm-200 bg-white p-1 text-center"
                  >
                    {CHAIN_STEMS[count]}- = {count}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1 font-bold text-warm-600">Viðskeyti (tegund tengja)</div>
              <div className="space-y-1">
                <div className="rounded border border-warm-200 bg-white p-1 text-center">
                  -an = eintengi
                </div>
                <div className="rounded border border-sky-200 bg-sky-50 p-1 text-center">
                  -en = tvítengi
                </div>
                <div className="rounded border border-purple-200 bg-purple-50 p-1 text-center">
                  -ýn = þrítengi
                </div>
              </div>
            </div>
          </div>
        </PhoneDisclosure>
      </div>
    </div>
  );
}

export default StructureFromNameChallenge;
