import { useEffect, useRef } from 'react';

import {
  ActionButton,
  AnimatedMolecule,
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { MoleculeViewer3DLazy } from '@shared/components/MoleculeViewer3D';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  revealSpan,
  revealTop,
  useArmedSince,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { FORCES } from '../data/forces';
import { imfToMolecule } from '../utils/imfConverter';
import { forceSlipLines, listForces, type ForceId } from '../utils/slips';
import { ForcePicture, ForceRanges } from './ForcePictures';

// The mistake behind a settled wrong answer, by kind.
const MISCONCEPTIONS = {
  polar:
    'London-kraftar verka á milli allra sameinda. Í skautaðri sameind bætast tvískauts-tvískauts kraftar við þá en koma ekki í staðinn.',
  nonpolar:
    'Óskautaðar sameindir hafa aðeins London-krafta. Samhverf sameind, eins og BF₃, getur haft skautuð tengi en samt verið óskautuð í heild.',
  hydrogenTicked:
    'Það nægir ekki að sameindin hafi vetnisatóm. H þarf að vera bundið við N, O eða F. H sem er bundið við C eða Cl myndar ekki vetnistengi.',
  hydrogenMissed:
    'Vetnistengi gleymist oft þegar sameindin er líka skautuð. Þar sem H er bundið við N, O eða F verka allir þrír kraftarnir.',
};

interface Level1Props {
  /**
   * Called once, when the result opens: how many of the molecules were answered right, out
   * of how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface AtomVisualization {
  symbol: string;
  partialCharge?: 'positive' | 'negative' | 'none';
  position:
    | 'center'
    | 'left'
    | 'right'
    | 'top'
    | 'bottom'
    | 'top-left'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-right';
  size?: 'small' | 'medium' | 'large';
  color?: string;
}

interface BondVisualization {
  from: string; // position
  to: string; // position
  type: 'single' | 'double' | 'triple';
}

// No stored dipole: the arrow is derived from the δ+ and δ− atoms as drawn (imfConverter).
interface MoleculeVisualization {
  atoms: AtomVisualization[];
  bonds: BondVisualization[];
  shape?: 'linear' | 'bent' | 'trigonal-pyramidal' | 'tetrahedral' | 'diatomic';
}

interface Molecule {
  id: number;
  formula: string;
  name: string;
  structure?: string;
  isPolar: boolean;
  hasHBond: boolean;
  /** What the hydrogen is bonded to, where there is one. */
  hydrogenOn?: string;
  molarMass: number;
  correctIMFs: ForceId[];
  explanation: string;
  /** What the drawing leaves out. */
  note?: string;
  visualization?: MoleculeVisualization;
}

export const molecules: Molecule[] = [
  {
    id: 1,
    formula: 'H₂O',
    name: 'Vatn',
    isPolar: true,
    hasHBond: true,
    hydrogenOn: 'O',
    molarMass: 18,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation:
      'Allir þrír kraftarnir verka: London-kraftar eins og alltaf, tvískauts-tvískauts kraftar því að sameindin er skautuð og vetnistengi því að H er bundið við O.',
    visualization: {
      atoms: [
        { symbol: 'O', partialCharge: 'negative', position: 'center', size: 'large', color: 'red' },
        {
          symbol: 'H',
          partialCharge: 'positive',
          position: 'top-left',
          size: 'small',
          color: 'gray',
        },
        {
          symbol: 'H',
          partialCharge: 'positive',
          position: 'top-right',
          size: 'small',
          color: 'gray',
        },
      ],
      bonds: [
        { from: 'center', to: 'top-left', type: 'single' },
        { from: 'center', to: 'top-right', type: 'single' },
      ],
      shape: 'bent',
    },
  },
  {
    id: 2,
    formula: 'CH₄',
    name: 'Metan',
    isPolar: false,
    hasHBond: false,
    hydrogenOn: 'C',
    molarMass: 16,
    correctIMFs: ['london'],
    explanation:
      'Metan er óskautuð sameind og H er bundið við C. Þess vegna verka aðeins London-kraftar.',
    visualization: {
      atoms: [
        { symbol: 'C', partialCharge: 'none', position: 'center', size: 'medium', color: 'gray' },
        { symbol: 'H', partialCharge: 'none', position: 'top', size: 'small', color: 'white' },
        { symbol: 'H', partialCharge: 'none', position: 'bottom', size: 'small', color: 'white' },
        { symbol: 'H', partialCharge: 'none', position: 'left', size: 'small', color: 'white' },
        { symbol: 'H', partialCharge: 'none', position: 'right', size: 'small', color: 'white' },
      ],
      bonds: [
        { from: 'center', to: 'top', type: 'single' },
        { from: 'center', to: 'bottom', type: 'single' },
        { from: 'center', to: 'left', type: 'single' },
        { from: 'center', to: 'right', type: 'single' },
      ],
      shape: 'tetrahedral',
    },
  },
  {
    id: 3,
    formula: 'HCl',
    name: 'Vetnisklóríð',
    isPolar: true,
    hasHBond: false,
    hydrogenOn: 'Cl',
    molarMass: 36.5,
    correctIMFs: ['london', 'dipole'],
    explanation:
      'HCl er skautuð sameind, því að Cl er rafneikvæðara en H. H er ekki bundið við N, O eða F, svo að engin vetnistengi myndast.',
    visualization: {
      atoms: [
        { symbol: 'H', partialCharge: 'positive', position: 'left', size: 'small', color: 'white' },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'right',
          size: 'large',
          color: 'green',
        },
      ],
      bonds: [{ from: 'left', to: 'right', type: 'single' }],
      shape: 'diatomic',
    },
  },
  {
    id: 4,
    formula: 'NH₃',
    name: 'Ammóníak',
    isPolar: true,
    hasHBond: true,
    hydrogenOn: 'N',
    molarMass: 17,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation:
      'Ammóníak er skautuð sameind og H er bundið við N. Vetnistengi bætast því við London-krafta og tvískauts-tvískauts krafta.',
    visualization: {
      atoms: [
        {
          symbol: 'N',
          partialCharge: 'negative',
          position: 'center',
          size: 'medium',
          color: 'blue',
        },
        {
          symbol: 'H',
          partialCharge: 'positive',
          position: 'bottom-left',
          size: 'small',
          color: 'white',
        },
        {
          symbol: 'H',
          partialCharge: 'positive',
          position: 'bottom',
          size: 'small',
          color: 'white',
        },
        {
          symbol: 'H',
          partialCharge: 'positive',
          position: 'bottom-right',
          size: 'small',
          color: 'white',
        },
      ],
      bonds: [
        { from: 'center', to: 'bottom-left', type: 'single' },
        { from: 'center', to: 'bottom', type: 'single' },
        { from: 'center', to: 'bottom-right', type: 'single' },
      ],
      shape: 'trigonal-pyramidal',
    },
  },
  {
    id: 5,
    formula: 'CO₂',
    name: 'Koldíoxíð',
    isPolar: false,
    hasHBond: false,
    molarMass: 44,
    correctIMFs: ['london'],
    explanation:
      'C=O-tengin eru skautuð, en sameindin er línuleg svo að þau jafna hvort annað út. Sameindin er óskautuð og hefur aðeins London-krafta.',
    visualization: {
      atoms: [
        { symbol: 'O', partialCharge: 'negative', position: 'left', size: 'medium', color: 'red' },
        {
          symbol: 'C',
          partialCharge: 'positive',
          position: 'center',
          size: 'medium',
          color: 'gray',
        },
        { symbol: 'O', partialCharge: 'negative', position: 'right', size: 'medium', color: 'red' },
      ],
      bonds: [
        { from: 'left', to: 'center', type: 'double' },
        { from: 'center', to: 'right', type: 'double' },
      ],
      shape: 'linear',
    },
  },
  {
    id: 6,
    formula: 'CH₃OH',
    name: 'Metanól',
    isPolar: true,
    hasHBond: true,
    hydrogenOn: 'C og O',
    molarMass: 32,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation:
      'Metanól er skautuð sameind og eitt H-atómið er bundið við O. Þess vegna myndast líka vetnistengi.',
    note: 'H-atómin þrjú á C eru ekki teiknuð.',
    visualization: {
      atoms: [
        {
          symbol: 'C',
          partialCharge: 'positive',
          position: 'left',
          size: 'medium',
          color: 'gray',
        },
        {
          symbol: 'O',
          partialCharge: 'negative',
          position: 'center',
          size: 'medium',
          color: 'red',
        },
        {
          symbol: 'H',
          partialCharge: 'positive',
          position: 'top-right',
          size: 'small',
          color: 'white',
        },
      ],
      bonds: [
        { from: 'left', to: 'center', type: 'single' },
        { from: 'center', to: 'top-right', type: 'single' },
      ],
      shape: 'bent',
    },
  },
  {
    id: 7,
    formula: 'CCl₄',
    name: 'Kolefnistetraklóríð',
    isPolar: false,
    hasHBond: false,
    molarMass: 154,
    correctIMFs: ['london'],
    explanation:
      'C–Cl-tengin eru skautuð, en sameindin er samhverf svo að þau jafna hvert annað út. Sameindin er óskautuð og hefur aðeins London-krafta.',
    visualization: {
      atoms: [
        {
          symbol: 'C',
          partialCharge: 'positive',
          position: 'center',
          size: 'medium',
          color: 'gray',
        },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'top',
          size: 'medium',
          color: 'green',
        },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'bottom',
          size: 'medium',
          color: 'green',
        },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'left',
          size: 'medium',
          color: 'green',
        },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'right',
          size: 'medium',
          color: 'green',
        },
      ],
      bonds: [
        { from: 'center', to: 'top', type: 'single' },
        { from: 'center', to: 'bottom', type: 'single' },
        { from: 'center', to: 'left', type: 'single' },
        { from: 'center', to: 'right', type: 'single' },
      ],
      shape: 'tetrahedral',
    },
  },
  {
    id: 8,
    formula: 'CHCl₃',
    name: 'Klóróform',
    isPolar: true,
    hasHBond: false,
    hydrogenOn: 'C',
    molarMass: 119,
    correctIMFs: ['london', 'dipole'],
    explanation:
      'Klóróform er ekki samhverf sameind og því skautuð. H er bundið við C, svo að engin vetnistengi myndast.',
    visualization: {
      atoms: [
        { symbol: 'C', partialCharge: 'none', position: 'center', size: 'medium', color: 'gray' },
        { symbol: 'H', partialCharge: 'positive', position: 'top', size: 'small', color: 'white' },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'bottom-left',
          size: 'medium',
          color: 'green',
        },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'bottom',
          size: 'medium',
          color: 'green',
        },
        {
          symbol: 'Cl',
          partialCharge: 'negative',
          position: 'bottom-right',
          size: 'medium',
          color: 'green',
        },
      ],
      bonds: [
        { from: 'center', to: 'top', type: 'single' },
        { from: 'center', to: 'bottom-left', type: 'single' },
        { from: 'center', to: 'bottom', type: 'single' },
        { from: 'center', to: 'bottom-right', type: 'single' },
      ],
      shape: 'tetrahedral',
    },
  },
  {
    id: 9,
    formula: 'HF',
    name: 'Vetnisflúoríð',
    isPolar: true,
    hasHBond: true,
    hydrogenOn: 'F',
    molarMass: 20,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation:
      'HF er skautuð sameind og H er bundið við F, rafneikvæðasta frumefnið. Vetnistengin eru því sterk.',
    visualization: {
      atoms: [
        { symbol: 'H', partialCharge: 'positive', position: 'left', size: 'small', color: 'white' },
        {
          symbol: 'F',
          partialCharge: 'negative',
          position: 'right',
          size: 'medium',
          color: 'yellow',
        },
      ],
      bonds: [{ from: 'left', to: 'right', type: 'single' }],
      shape: 'diatomic',
    },
  },
  {
    id: 10,
    formula: 'I₂',
    name: 'Joð',
    isPolar: false,
    hasHBond: false,
    molarMass: 254,
    correctIMFs: ['london'],
    explanation:
      'I₂ er óskautuð sameind og hefur aðeins London-krafta. Þeir eru sterkir, því að sameindin er stór: joð er fast efni við stofuhita.',
    visualization: {
      atoms: [
        { symbol: 'I', partialCharge: 'none', position: 'left', size: 'large', color: 'purple' },
        { symbol: 'I', partialCharge: 'none', position: 'right', size: 'large', color: 'purple' },
      ],
      bonds: [{ from: 'left', to: 'right', type: 'single' }],
      shape: 'diatomic',
    },
  },
];

/** The section's name: on its menu card and in its bar. */
export const LEVEL1_TITLE = '1. Greina kraftana';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** One hue for each force, none of them the verdict's red or green. */
const TONE: Record<ForceId, { card: string; name: string }> = {
  london: { card: 'bg-purple-50 border-purple-200', name: 'text-purple-800' },
  dipole: { card: 'bg-blue-50 border-blue-200', name: 'text-blue-800' },
  hydrogen: { card: 'bg-teal-50 border-teal-200', name: 'text-teal-800' },
};

/** When each force acts, as the table under the questions says it. */
const ACTS: Record<ForceId, string> = {
  london: 'Í öllum sameindum',
  dipole: 'Í skautuðum sameindum',
  hydrogen: 'H bundið við N, O eða F',
};

/** The same hint for every molecule: one that named the polarity gave the answer away. */
const HINT =
  'Farðu í gegnum kraftana einn í einu. London-kraftar eru alltaf til staðar. Tvískauts-tvískauts kraftar krefjast skautaðrar sameindar: skautuð tengi gera sameindina skautaða nema lögun hennar jafni þau út. Vetnistengi krefjast H sem er bundið beint við N, O eða F.';

/**
 * The mistake a settled wrong answer made, said outside the "Af hverju?" fold. A hydrogen bond
 * ticked where none forms (H on C or Cl) and one left out are two mistakes, each with its own
 * words: until 2026-12-26 both read as the first.
 */
export function misconceptionFor(
  molecule: Pick<Molecule, 'isPolar' | 'hasHBond'>,
  ticked: ReadonlySet<string>
): string | undefined {
  if (!molecule.hasHBond && ticked.has('hydrogen')) return MISCONCEPTIONS.hydrogenTicked;
  if (molecule.hasHBond && !ticked.has('hydrogen')) return MISCONCEPTIONS.hydrogenMissed;
  if (molecule.isPolar && (!ticked.has('dipole') || !ticked.has('london'))) {
    return MISCONCEPTIONS.polar;
  }
  if (!molecule.isPolar && ticked.has('dipole')) return MISCONCEPTIONS.nonpolar;
  return undefined;
}

export function Level1({ onComplete, onBack }: Level1Props) {
  // Taught before it is asked: the three forces, then the molecules.
  const [phase, setPhase] = useKept<'teach' | 'practice'>('Level1.phase', 'teach');
  // The page opened again from a question leads back to it: `Áfram`, since nothing begins.
  const [started, setStarted] = useKept('Level1.started', false);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(molecules.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useKept<ReadonlySet<string>>('Level1.selected', new Set());
  const [showHint, setShowHint] = useKept('Level1.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level1.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level1.retrying', false);
  const [round, setRound] = useKept('Level1.round', 0);
  const [viewMode, setViewMode] = useKept<'2d' | '3d'>('Level1.viewMode', '2d');
  const phone = useIsPhone();
  const wide = useIsWide();

  const molecule = molecules[index];
  const allRight =
    selected.size === molecule.correctIMFs.length &&
    molecule.correctIMFs.every((id) => selected.has(id));
  // The verdict on screen is the last one for this molecule: what shows the answer (the
  // polarity, the δ labels, the H–F/O/N mark) may now be drawn.
  const settled = answered && (run.isRight || run.showAnswer);

  // A screen swap (the teaching page, the molecules, the result, a new run) starts at the top
  // with the section's name focused. Each new molecule brings the card's top back and focuses
  // its formula.
  useScreenTop(phase === 'teach' ? 'teach' : done ? 'done' : `play-${round}`, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const questionRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, never on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the ticks, which stay to be
  // corrected, and the page comes back to where the molecule arrived. On a phone that is the
  // card's top in one jump and then down by the least that shows Athuga, so as much of the
  // drawing as fits stands above the question; left alone, the page would rest at its foot
  // with the drawing above the screen.
  useEffect(() => {
    if (!retrying || answered) return;
    const id = requestAnimationFrame(() => {
      if (phone) revealTop(cardRef.current, { gap: 0, instant: true });
      revealSpan(checkRef.current, [cardRef.current, questionRef.current], { anyWidth: true });
      focusTarget(optionsRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [retrying, answered, phone, cardRef]);
  // The hint opens above the action row and pushes Athuga down: keep the hint and the button
  // on screen together, and focus the hint (the hint button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );

  // Each molecule, on a phone: the section bar, the molecule, the question and Athuga can be
  // more than a small screen holds, so the page moves just far enough to show Athuga with the
  // card above it, or with the question above it when the card is too tall. `useItemTop`
  // alone leaves a card whose top is on screen where it is. A laptop stays put.
  useEffect(() => {
    if (phase === 'practice' && !done) {
      revealSpan(checkRef.current, [cardRef.current, questionRef.current]);
    }
  }, [phase, round, done, index, cardRef]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it. The ticks stay for the second
  // try, so the screen drops a check within 400 ms of "Reyna aftur" itself: it would spend
  // that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || selected.size === 0) return;
    run.check(allRight);
  });
  // The ticks stay for the second try, to be corrected: the verdict says which rule a wrong
  // tick breaks and how many forces are missing.
  const handleRetry = () => {
    afterRetry.mark();
    setRetrying(true);
    setHintAsked(false);
    run.retry();
  };
  const clearItem = () => {
    setSelected(new Set());
    setShowHint(false);
    setHintAsked(false);
    setRetrying(false);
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

  /**
   * The reason under the verdict. A first wrong try is told which rule a wrong tick breaks
   * and how many forces are missing; the forces themselves are kept back for the second try.
   */
  const reason = (): string => {
    if (run.isRight) return molecule.explanation;
    if (!settled) return forceSlipLines(molecule.correctIMFs, selected).join('\n');
    return `Rétt svar: ${listForces(molecule.correctIMFs)}.\n${molecule.explanation}`;
  };

  // --- The teaching page ---
  if (phase === 'teach') {
    return (
      <div className={PAGE}>
        <div className="max-w-4xl mx-auto">
          <SectionBar title={LEVEL1_TITLE} onBack={onBack} />

          {/* A teaching page stays one deliberate scroll on a phone; only its padding and the
              decorative emoji compact (design §3). */}
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 mb-6 phone:p-3 phone:mb-3">
            <h2 className="text-xl sm:text-2xl font-bold text-warm-800 mb-3 phone:mb-2">
              Hvað eru millisameindakraftar?
            </h2>
            <p className="text-warm-700 mb-2">
              <strong>Millisameindakraftar</strong> eru aðdráttarkraftar á milli sameinda. Þeir
              halda sameindunum saman í vökva og föstu efni. Því sterkari sem þeir eru, því hærra er
              suðumarkið.
            </p>
            <p className="text-warm-700">
              Þeir eru miklu veikari en efnatengin inni í sameindinni. Um 17 kJ þarf til að breyta
              einu móli af fljótandi HCl í gas en um 430 kJ til að rjúfa tengin í sameindunum.
            </p>

            <h3 className="mt-6 mb-1 text-lg font-bold text-warm-800 phone:mt-4">
              Kraftarnir þrír
            </h3>
            <p className="text-sm text-warm-700">
              Á myndunum er <span className="whitespace-nowrap font-bold text-orange-700">δ+</span>{' '}
              jákvæð hlutahleðsla,{' '}
              <span className="whitespace-nowrap font-bold text-sky-700">δ−</span> neikvæð
              hlutahleðsla og punktalínan krafturinn sem dregur sameindirnar saman.
            </p>
            <div className="mt-3 space-y-4 phone:space-y-3">
              {FORCES.map((force) => (
                <section
                  key={force.id}
                  aria-labelledby={`kraftur-${force.id}`}
                  className={`rounded-xl border-2 p-4 phone:p-3 sm:grid sm:grid-cols-[19rem_minmax(0,1fr)] sm:items-center sm:gap-5 phone-land:block ${TONE[force.id].card}`}
                >
                  <figure className="mb-3 rounded-lg border border-warm-200 bg-white p-2 sm:mb-0 phone-land:mb-3">
                    <ForcePicture id={force.id} />
                    <figcaption className="mt-1 text-center text-xs text-warm-600">
                      {force.caption}
                    </figcaption>
                  </figure>
                  <div>
                    <h4
                      id={`kraftur-${force.id}`}
                      className={`mb-1 text-lg font-bold ${TONE[force.id].name}`}
                    >
                      {force.name}
                    </h4>
                    <p className="text-warm-700">{force.text}</p>
                    <p className="mt-2 text-sm text-warm-600">{force.examples}</p>
                  </div>
                </section>
              ))}
            </div>

            {/* The order is the usual one, not a law: the book's group 15–17 hydrides boil
                higher down each group as growing London forces outweigh falling polarity. */}
            <h3 className="mt-6 mb-1 text-lg font-bold text-warm-800 phone:mt-4">
              Hve sterkir eru þeir?
            </h3>
            <p className="mb-3 text-sm text-warm-700">
              Súlurnar sýna orkuna sem þarf til að skilja að eitt mól af sameindum. Hver súla nær
              frá veikustu kröftunum af sinni gerð til þeirra sterkustu.
            </p>
            <ForceRanges />
            <p className="mt-3 text-sm text-warm-700">
              Í litlum sameindum eru London-kraftar oftast veikastir og vetnistengi sterkust. Það er
              ekki regla. London-kraftar vaxa með stærð sameinda og geta í stórum sameindum orðið
              sterkari en hinir. Niður flokk 17 hækkar suðumarkið frá HCl til HI þótt skautunin
              minnki.
            </p>

            <InfoBox kind="remember" className="mt-5 phone:mt-4">
              London-kraftar verka á milli allra sameinda. Í skautuðum sameindum bætast
              tvískauts-tvískauts kraftar við. Þar sem H er bundið við N, O eða F bætast vetnistengi
              við hina kraftana tvo en koma ekki í staðinn fyrir þá.
            </InfoBox>
          </div>

          <div className="flex">
            <ActionButton
              onClick={() => {
                setStarted(true);
                setPhase('practice');
              }}
            >
              {started ? 'Áfram' : 'Byrja'}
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
            title={LEVEL1_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const drawn = imfToMolecule({
    formula: molecule.formula,
    name: molecule.name,
    isPolar: molecule.isPolar,
    hasHBond: molecule.hasHBond,
    visualization: molecule.visualization,
  });
  const question = `Hvaða millisameindakraftar eru til staðar í ${molecule.formula}?`;

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL1_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the molecule | the question, the ticks, the
            verdict and the action row, so the row is on screen with the molecule. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          {/* Molecule display with visualization */}
          <div
            className={`border border-warm-200 bg-warm-50 rounded-xl p-4 sm:p-6 phone:p-3 ${wide ? '' : 'mb-6 phone:mb-3 phone-land:mb-0'}`}
          >
            {/* On a phone the formula, its name and the view's switch share one row. The name
                may wrap under the formula, and a name too long to sit beside the toggle
                (Kolefnistetraklóríð) moves the switch to its own line rather than breaking. */}
            <div className="phone:flex phone:flex-wrap phone:items-center phone:justify-between phone:gap-x-2 phone:gap-y-1 phone:mb-2">
              <div className="text-center mb-4 phone:mb-0 phone:text-left phone:flex-[1_1_6rem]">
                <div
                  data-item-start
                  className="text-4xl font-bold text-warm-900 mb-1 phone:text-2xl phone:inline phone:mr-2"
                >
                  {molecule.formula}
                </div>
                <div className="text-warm-600 phone:inline">{molecule.name}</div>
              </div>

              {/* The flat drawing, or the shape in space. */}
              <div
                className="flex justify-center gap-2 mb-4 phone:mb-0 phone:ml-auto phone:shrink-0 phone:gap-1.5"
                role="radiogroup"
                aria-label="Birtingarmáti"
              >
                {(
                  [
                    ['2d', 'Teikning'],
                    ['3d', 'Lögun í þrívídd'],
                  ] as const
                ).map(([mode, text]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    role="radio"
                    aria-checked={viewMode === mode}
                    className={`px-4 py-1.5 pointer-coarse:min-h-11 phone:px-2.5 rounded-lg text-sm font-medium transition-colors phone:text-xs ${
                      viewMode === mode
                        ? 'bg-warm-700 text-white'
                        : 'bg-warm-200 text-warm-700 hover:bg-warm-300'
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>

            {/* Molecular structure visualization */}
            {molecule.visualization && (
              <div className="border border-warm-200 bg-white rounded-lg p-3 sm:p-4 mb-4 phone:p-2 phone:mb-2">
                <div className="flex justify-center py-2 phone:py-0">
                  {viewMode === '2d' ? (
                    <AnimatedMolecule
                      molecule={drawn}
                      mode="simple"
                      size="md"
                      fit="always"
                      animation="fade-in"
                      // δ labels and the dipole arrow appear only on polar molecules, so
                      // before the last verdict they would answer the question (decisions
                      // item 72).
                      showPartialCharges={molecule.isPolar && settled}
                      showDipoleMoment={molecule.isPolar && settled}
                      ariaLabel={`${molecule.name}, teikning af sameindinni`}
                    />
                  ) : (
                    <MoleculeViewer3DLazy
                      molecule={drawn}
                      style="ball-stick"
                      showLabels={true}
                      autoRotate={true}
                      autoRotateSpeed={1.5}
                      height={180}
                      width="100%"
                      backgroundColor="transparent"
                    />
                  )}
                </div>
                {/* Legend for partial charges */}
                {molecule.isPolar && settled && viewMode === '2d' && (
                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-3 text-xs phone:gap-x-3 phone:mt-1">
                    <span className="text-orange-700">δ+ jákvæð hlutahleðsla</span>
                    <span className="text-sky-700">δ− neikvæð hlutahleðsla</span>
                    <span className="text-violet-700">Örin vísar að neikvæða endanum</span>
                  </div>
                )}
                {viewMode === '3d' && (
                  <div className="text-xs text-warm-600 text-center mt-2 phone:mt-1">
                    Dragðu til að snúa. Klíptu eða skrunaðu til að stækka.
                  </div>
                )}
              </div>
            )}

            {molecule.note && (
              <p className="mb-2 text-center text-xs text-warm-600 phone:mb-1.5">{molecule.note}</p>
            )}

            {/* What else is known of the molecule. Polarity and what H is bonded to together
                decide the answer, so those two wait for the last verdict; the molar mass does
                not. */}
            <ul className="flex flex-wrap justify-center gap-2 text-sm text-warm-800 phone:gap-1.5 phone:text-xs">
              {[
                `Mólmassi: ${formatDecimal(molecule.molarMass)} g/mól`,
                ...(settled ? [molecule.isPolar ? 'Skautuð sameind' : 'Óskautuð sameind'] : []),
                ...(settled && molecule.hydrogenOn ? [`H bundið við ${molecule.hydrogenOn}`] : []),
              ].map((fact) => (
                <li
                  key={fact}
                  className="rounded-lg border border-warm-300 bg-white px-2.5 py-1 phone:px-2 phone:py-0.5"
                >
                  {fact}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p ref={questionRef} className="text-warm-800 text-lg font-medium mb-1 phone:text-base">
              {question}
            </p>
            <p className="text-warm-600 text-sm mb-4 phone:mb-3">Veldu allt sem á við.</p>

            {/* Every force that acts is to be ticked, so the options are tick boxes. Nothing
                on them says which was right: the verdict below does. */}
            <OptionList
              multiple
              groupRef={optionsRef}
              options={FORCES.map((force) => ({ id: force.id, label: force.name }))}
              selected={selected}
              onSelect={toggle}
              disabled={answered}
              label={question}
              className="mb-4 phone:mb-3"
            />

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{HINT}</span>
              </div>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={selected.size > 0}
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

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself. A settled wrong answer also names the mistake made,
                outside the fold. */}
            {answered && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 focus:outline-none phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: reason(),
                    misconception:
                      settled && !run.isRight ? misconceptionFor(molecule, selected) : undefined,
                  }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: settled && !run.isRight,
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

        {/* Quick reference: on a phone it starts closed behind its own heading (design P9). */}
        <PhoneDisclosure
          summary="Hvenær verkar hver kraftur?"
          className="mt-6 bg-white rounded-xl p-4 shadow-sm phone:mt-3 phone:p-3"
          buttonClassName="text-warm-700"
        >
          <h3 className="font-bold text-warm-700 mb-2 phone:sr-only">
            Hvenær verkar hver kraftur?
          </h3>
          {/* Phones: one row per force; three columns split 'Vetnistengi' mid-word. */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm phone:text-xs">
            {FORCES.map((force) => (
              <div
                key={force.id}
                className={`rounded border p-2 flex items-center justify-between gap-2 text-right sm:block sm:text-center ${TONE[force.id].card}`}
              >
                <div className={`font-bold whitespace-nowrap ${TONE[force.id].name}`}>
                  {force.short}
                </div>
                <div className="text-warm-800">{ACTS[force.id]}</div>
              </div>
            ))}
          </div>
        </PhoneDisclosure>

        {/* The way back to the teaching page; the questions keep their place. */}
        <div className="mt-4 text-center phone:mt-3">
          <button
            type="button"
            onClick={() => setPhase('teach')}
            className="text-sm text-warm-600 underline hover:text-warm-800 pointer-coarse:-my-3 pointer-coarse:py-3"
          >
            Skýring
          </button>
        </div>
      </div>
    </div>
  );
}
