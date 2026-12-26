import { useEffect, useRef, useState } from 'react';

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

import { imfToMolecule } from '../utils/imfConverter';
import { forceSlipLines, listForces, type ForceId } from '../utils/slips';
import { ForceStrengthAnimation } from './ForceStrengthAnimation';

// The mistake behind a settled wrong answer, by kind.
const MISCONCEPTIONS = {
  polar:
    'Skautaðar sameindir hafa bæði London-krafta OG tvískauts-tvískauts krafta. Mundu: London er ALLTAF til staðar!',
  nonpolar:
    'Óskautaðar sameindir hafa AÐEINS London-krafta. Samhverf sameind (eins og CO₂, CCl₄) getur haft skautuð tengi en samt verið óskautuð í heild.',
  hbond:
    'Vetnistengi krefst þess að H sé bundið við F, O, eða N. Ef H er bundið við C eða Cl, þá eru engin vetnistengi.',
};

interface Level1Props {
  /**
   * Called once, when the result opens: how many of the molecules were answered right, out
   * of how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface IMFType {
  id: ForceId;
  name: string;
  description: string;
  strength: string;
  examples: string[];
}

const IMF_TYPES: IMFType[] = [
  {
    id: 'london',
    name: 'London-dreifikraftar',
    description:
      'Aðdráttur milli tímabundinna tvískauta. Til staðar í öllum sameindum. Oftast veikastir, en þeir vaxa með stærð sameindar og geta í stórum sameindum orðið sterkari en hinir kraftarnir.',
    strength: 'Veikastur',
    examples: ['CH₄', 'Ar', 'CO₂', 'CCl₄', 'I₂'],
  },
  {
    id: 'dipole',
    name: 'Tvískauts-tvískauts kraftar',
    description:
      'Aðdráttarkraftar milli skautaðra sameinda þar sem δ+ hluti einnar sameindar laðar að δ− hluta annarrar.',
    strength: 'Meðal',
    examples: ['HCl', 'SO₂', 'CHCl₃', 'H₂S'],
  },
  {
    id: 'hydrogen',
    name: 'Vetnistengi',
    description:
      'Sérstaklega sterkur tvískauts-tvískauts kraftur þegar H er bundið við F, O, eða N. Almennt sterkastur millisameindakraftanna.',
    strength: 'Sterkastur',
    examples: ['H₂O', 'NH₃', 'HF', 'CH₃OH', 'DNA'],
  },
];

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
  polar?: boolean;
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
  molarMass: number;
  correctIMFs: ForceId[];
  explanation: string;
  visualization?: MoleculeVisualization;
}

export const molecules: Molecule[] = [
  {
    id: 1,
    formula: 'H₂O',
    name: 'Vatn',
    isPolar: true,
    hasHBond: true,
    molarMass: 18,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation:
      'Vatn hefur alla þrjá krafta: London (alltaf), tvískauts-tvískauts (skautuð), og vetnistengi (O-H tengi).',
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
        { from: 'center', to: 'top-left', type: 'single', polar: true },
        { from: 'center', to: 'top-right', type: 'single', polar: true },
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
    molarMass: 16,
    correctIMFs: ['london'],
    explanation: 'Metan er óskautuð sameind svo hún hefur aðeins London-krafta.',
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
    molarMass: 36.5,
    correctIMFs: ['london', 'dipole'],
    explanation:
      'HCl er skautuð (Cl er rafneikvæðara) en H er ekki bundið við F, O, eða N — engin vetnistengi.',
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
      bonds: [{ from: 'left', to: 'right', type: 'single', polar: true }],
      shape: 'diatomic',
    },
  },
  {
    id: 4,
    formula: 'NH₃',
    name: 'Ammóníak',
    isPolar: true,
    hasHBond: true,
    molarMass: 17,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation:
      'Ammóníak hefur N-H tengi sem geta myndað vetnistengi, auk þess að vera skautuð sameind.',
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
        { from: 'center', to: 'bottom-left', type: 'single', polar: true },
        { from: 'center', to: 'bottom', type: 'single', polar: true },
        { from: 'center', to: 'bottom-right', type: 'single', polar: true },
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
      'Þó C=O tengin séu skautuð, er sameindin línuleg og óskautuð — aðeins London-kraftar.',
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
        { from: 'left', to: 'center', type: 'double', polar: true },
        { from: 'center', to: 'right', type: 'double', polar: true },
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
    molarMass: 32,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation: 'Metanól hefur O-H hóp sem gerir kleift að mynda vetnistengi.',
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
        { from: 'left', to: 'center', type: 'single', polar: true },
        { from: 'center', to: 'top-right', type: 'single', polar: true },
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
    explanation: 'CCl₄ er samhverfur ferflötungur — óskautuð þrátt fyrir skautuð C-Cl tengi.',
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
        { from: 'center', to: 'top', type: 'single', polar: true },
        { from: 'center', to: 'bottom', type: 'single', polar: true },
        { from: 'center', to: 'left', type: 'single', polar: true },
        { from: 'center', to: 'right', type: 'single', polar: true },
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
    molarMass: 119,
    correctIMFs: ['london', 'dipole'],
    explanation: 'Klóróform er ósamhverft og skautað, en H er bundið við C — engin vetnistengi.',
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
        { from: 'center', to: 'bottom-left', type: 'single', polar: true },
        { from: 'center', to: 'bottom', type: 'single', polar: true },
        { from: 'center', to: 'bottom-right', type: 'single', polar: true },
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
    molarMass: 20,
    correctIMFs: ['london', 'dipole', 'hydrogen'],
    explanation: 'HF hefur H-F tengi sem myndar mjög sterk vetnistengi.',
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
      bonds: [{ from: 'left', to: 'right', type: 'single', polar: true }],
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
      'I₂ er óskautuð tvíatóma sameind — aðeins London-kraftar. En þeir eru sterkir vegna stórs mólmassa.',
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
export const LEVEL1_TITLE = 'Stig 1: Greina IMF tegundir';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The force chips of the teaching page and the reference: one hue per force, none of them the verdict's red or green. */
const TONE: Record<ForceId, { card: string; disc: string; chip: string; icon: string }> = {
  london: {
    card: 'bg-purple-50 border-purple-200',
    disc: 'bg-purple-200',
    chip: 'bg-purple-200 text-purple-800',
    icon: '🌫️',
  },
  dipole: {
    card: 'bg-blue-50 border-blue-200',
    disc: 'bg-blue-200',
    chip: 'bg-blue-200 text-blue-800',
    icon: '⚡',
  },
  hydrogen: {
    card: 'bg-teal-50 border-teal-200',
    disc: 'bg-teal-200',
    chip: 'bg-teal-200 text-teal-900',
    icon: '🔗',
  },
};

/** The same hint for every molecule: one that named the polarity gave the answer away. */
const HINT =
  'Farðu í gegnum kraftana einn í einu. London-kraftar eru alltaf til staðar. Tvískauts-tvískauts kraftar krefjast skautaðrar sameindar: skautuð tengi gera sameindina skautaða nema lögun hennar jafni þau út. Vetnistengi krefjast H sem er tengt beint við F, O eða N.';

/**
 * The mistake a settled wrong answer made, said outside the "Af hverju?" fold. Ticking
 * hydrogen bonds for a molecule without them (H on C or Cl) is the commonest one.
 */
export function misconceptionFor(
  molecule: Pick<Molecule, 'isPolar' | 'hasHBond'>,
  ticked: ReadonlySet<string>
): string | undefined {
  if (molecule.hasHBond !== ticked.has('hydrogen')) return MISCONCEPTIONS.hbond;
  if (molecule.isPolar && (!ticked.has('dipole') || !ticked.has('london'))) {
    return MISCONCEPTIONS.polar;
  }
  if (!molecule.isPolar && ticked.has('dipole')) return MISCONCEPTIONS.nonpolar;
  return undefined;
}

export function Level1({ onComplete, onBack }: Level1Props) {
  // Taught before it is asked: the three forces, then the molecules.
  const [phase, setPhase] = useState<'teach' | 'practice'>('teach');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(molecules.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [showHint, setShowHint] = useState(false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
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
              Hvað eru millisameindakraftar (IMF)?
            </h2>
            <p className="text-warm-700 mb-3">
              <strong>Millisameindakraftar</strong> eru aðdráttarkraftar milli sameinda sem ákvarða
              eðliseiginleika eins og suðumark, bræðslumark og seigju. Þeir eru veikari en efnatengi
              en afar mikilvægir fyrir hegðun efna.
            </p>

            <div className="space-y-6 mt-6 phone:space-y-3 phone:mt-3">
              {IMF_TYPES.map((imf) => (
                <div
                  key={imf.id}
                  className={`p-4 sm:p-6 phone:p-3 rounded-xl border-2 ${TONE[imf.id].card}`}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div
                      aria-hidden="true"
                      className={`w-12 h-12 sm:w-16 sm:h-16 phone:w-10 phone:h-10 phone:text-lg shrink-0 rounded-full flex items-center justify-center text-xl sm:text-2xl ${TONE[imf.id].disc}`}
                    >
                      {TONE[imf.id].icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg sm:text-xl font-bold text-warm-800 mb-2">
                        {imf.name}
                      </h3>
                      <p className="text-warm-700 mb-3">{imf.description}</p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${TONE[imf.id].chip}`}
                        >
                          {imf.strength}
                        </span>
                        <span className="text-sm text-warm-600">
                          Dæmi: {imf.examples.join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* The order is the usual one, not a law: the book's group 15–17 hydrides boil
                higher down each group as growing London forces outweigh falling polarity. */}
            <p className="text-warm-700 text-sm mt-4 phone:mt-3">
              Þetta er algengasta röðin, ekki regla. London-kraftar vaxa með stærð sameinda: niður
              flokk 17 hækkar suðumarkið frá HCl til HI þótt skautunin minnki.
            </p>

            <div className="mt-6 phone:mt-4 bg-yellow-50 p-4 phone:p-3 rounded-xl border border-yellow-200">
              <h3 className="font-bold text-yellow-800 mb-2">🔑 Lykilatriði</h3>
              <ul className="space-y-1 text-yellow-900 text-sm">
                <li>
                  • <strong>Öll efni</strong> hafa London-krafta — þeir eru alltaf til staðar
                </li>
                <li>
                  • <strong>Skautaðar sameindir</strong> hafa einnig tvískauts-tvískauts krafta
                </li>
                <li>
                  • <strong>H-F, H-O, eða H-N</strong> tengi gefa vetnistengi
                </li>
                <li>• Stærra atóm / mólmassi = sterkari London-kraftar</li>
              </ul>
            </div>

            {/* Force Strength Animation */}
            <div className="mt-8 phone:mt-4">
              <ForceStrengthAnimation interactive={true} animate={true} compact={false} />
            </div>
          </div>

          <div className="flex">
            <ActionButton onClick={() => setPhase('practice')}>Byrja</ActionButton>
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
            {/* On a phone the formula, its name and the 2D/3D toggle share one row. The name
                may wrap under the formula, and a name too long to sit beside the toggle
                (Kolefnistetraklóríð) moves the toggle to its own line rather than breaking. */}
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

              {/* 2D/3D Toggle */}
              <div
                className="flex justify-center gap-2 mb-4 phone:mb-0 phone:ml-auto phone:shrink-0"
                role="radiogroup"
                aria-label="Birtingarmáti"
              >
                {(
                  [
                    ['2d', '2D', 'Tvívíð birting'],
                    ['3d', '3D', 'Þrívíð birting'],
                  ] as const
                ).map(([mode, text, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    role="radio"
                    aria-checked={viewMode === mode}
                    aria-label={label}
                    className={`px-4 py-1.5 pointer-coarse:py-3 rounded-lg text-sm font-medium transition-colors ${
                      viewMode === mode
                        ? 'bg-kvenno-orange-700 text-white'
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
                      fit
                      animation="fade-in"
                      // δ labels and the dipole arrow appear only on polar molecules, so
                      // before the last verdict they would answer the question (decisions
                      // item 72).
                      showPartialCharges={molecule.isPolar && settled}
                      showDipoleMoment={molecule.isPolar && settled}
                      ariaLabel={`${molecule.name} sameindaformúla`}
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
                    <span className="text-orange-700">δ+ = Jákvætt skautað</span>
                    <span className="text-sky-700">δ− = Neikvætt skautað</span>
                  </div>
                )}
                {viewMode === '3d' && (
                  <div className="text-xs text-warm-600 text-center mt-2 phone:mt-1">
                    Dragðu til að snúa; klíptu eða skrunaðu til að stækka
                  </div>
                )}
              </div>
            )}

            {/* Molecule properties badges. Polarity and the H–F/O/N bond together decide the
                answer, so those two wait for the last verdict; the molar mass does not. */}
            <div className="flex justify-center gap-3 flex-wrap phone:gap-1.5">
              {settled && (
                <span
                  className={`px-3 py-1.5 phone:px-2 phone:py-1 rounded-full text-xs font-medium ${
                    molecule.isPolar ? 'bg-blue-500 text-white' : 'bg-warm-200 text-warm-700'
                  }`}
                >
                  {molecule.isPolar ? '⚡ Skautuð' : '○ Óskautuð'}
                </span>
              )}
              <span className="px-3 py-1.5 phone:px-2 phone:py-1 rounded-full text-xs font-medium bg-purple-500 text-white">
                M = {formatDecimal(molecule.molarMass)} g/mól
              </span>
              {molecule.hasHBond && settled && (
                <span className="px-3 py-1.5 phone:px-2 phone:py-1 rounded-full text-xs font-medium bg-teal-600 text-white">
                  🔗 H-F/O/N tengi
                </span>
              )}
            </div>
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
              options={IMF_TYPES.map((imf) => ({ id: imf.id, label: imf.name }))}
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
          summary="Flýtileiðbeiningar"
          className="mt-6 bg-white rounded-xl p-4 shadow-sm phone:mt-3 phone:p-3"
          buttonClassName="text-warm-700"
        >
          <h3 className="font-bold text-warm-700 mb-2 phone:sr-only">Flýtileiðbeiningar</h3>
          {/* Phones: one row per force; three columns split 'Vetnistengi' mid-word. */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="bg-purple-50 p-2 rounded flex items-center justify-between gap-2 text-right sm:block sm:text-center">
              <div className="font-bold text-purple-700 whitespace-nowrap">London</div>
              <div className="text-purple-700">ALLTAF til staðar</div>
            </div>
            <div className="bg-blue-50 p-2 rounded flex items-center justify-between gap-2 text-right sm:block sm:text-center">
              <div className="font-bold text-blue-700 whitespace-nowrap">Tvískauts-tvískauts</div>
              <div className="text-blue-700">Skautaðar sameindir</div>
            </div>
            <div className="bg-teal-50 p-2 rounded flex items-center justify-between gap-2 text-right sm:block sm:text-center">
              <div className="font-bold text-teal-800 whitespace-nowrap">Vetnistengi</div>
              <div className="text-teal-800">H-F, H-O, H-N</div>
            </div>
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
