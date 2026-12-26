import { useState, useMemo, useEffect, useRef, type KeyboardEvent } from 'react';

import {
  ActionButton,
  AnimatedMolecule,
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { MoleculeViewer3DLazy } from '@shared/components/MoleculeViewer3D';
import type { TieredHints } from '@shared/types';
import {
  revealSpan,
  shuffleArray,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { tabletBelowMd } from '../utils/tabletBand';
import { geometryToMolecule } from '../utils/vseprConverter';
import { BondAngleMeasurement } from './BondAngleMeasurement';
import { ElectronRepulsionAnimation } from './ElectronRepulsionAnimation';
import { ShapeTransitionAnimation } from './ShapeTransitionAnimation';

// Misconceptions for VSEPR geometry
const VSEPR_MISCONCEPTIONS: Record<string, string> = {
  electron_domains:
    'Svæði rafeindaþéttleika = bindandi pör + stök pör. Tvítengi og þrítengi telja hvort sem EITT svæði.',
  lone_pairs: 'Stök pör taka meira pláss en bindandi pör og ýta horninu niður.',
  geometry:
    'Rafeindalögun og sameindarlögun eru ekki það sama: stök pör sjást ekki í sameindarlögun.',
  bond_angle:
    'Stök pör minnka hornið: ferflötungur (109,5°) → þríhyrningslaga pýramídi (107°) → beygð (104,5°).',
};

// The misconception each kind of question tests. Every wrong answer used to
// get the electron-versus-molecular-geometry note, including a wrong bond
// angle and a wrong domain count, which have notes of their own above.
const MISCONCEPTION_FOR: Record<Challenge['type'], string> = {
  identify: VSEPR_MISCONCEPTIONS.geometry,
  molecular_vs_electron: VSEPR_MISCONCEPTIONS.geometry,
  electron_domains: VSEPR_MISCONCEPTIONS.electron_domains,
  angle: VSEPR_MISCONCEPTIONS.bond_angle,
  lone_pair_effect: VSEPR_MISCONCEPTIONS.lone_pairs,
};

interface Level1Props {
  /**
   * Called once, when the result opens: how many of the questions were answered right, out
   * of how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export const LEVEL1_TITLE = 'Stig 1: VSEPR-kenning';

interface Geometry {
  id: string;
  name: string;
  electronDomains: number;
  bondingPairs: number;
  lonePairs: number;
  electronGeometry: string;
  molecularGeometry: string;
  bondAngle: string;
  example: string;
  exampleName: string;
  description: string;
  visual: string;
}

const GEOMETRIES: Geometry[] = [
  {
    id: 'linear',
    name: 'Línuleg',
    electronDomains: 2,
    bondingPairs: 2,
    lonePairs: 0,
    electronGeometry: 'Línuleg',
    molecularGeometry: 'Línuleg',
    bondAngle: '180°',
    example: 'CO₂',
    exampleName: 'Koldíoxíð',
    description: 'Tvö svæði rafeindaþéttleika staðsetjast á sitthvora hlið miðatómsins.',
    visual: '○—●—○',
  },
  {
    id: 'trigonal-planar',
    name: 'Þríhyrningslaga flatt',
    electronDomains: 3,
    bondingPairs: 3,
    lonePairs: 0,
    electronGeometry: 'Þríhyrningslaga flatt',
    molecularGeometry: 'Þríhyrningslaga flatt',
    bondAngle: '120°',
    example: 'BF₃',
    exampleName: 'Bórþríflúoríð',
    description: 'Þrjú svæði rafeindaþéttleika dreifast jafnt í flötum þríhyrningi.',
    visual: '○╲\n  ●\n○╱ ╲○',
  },
  {
    id: 'bent-2',
    name: 'Beygð (1 stakt par)',
    electronDomains: 3,
    bondingPairs: 2,
    lonePairs: 1,
    electronGeometry: 'Þríhyrningslaga flatt',
    molecularGeometry: 'Beygð',
    bondAngle: '<120°',
    example: 'SO₂',
    exampleName: 'Brennisteinsdíoxíð',
    description: 'Stakt par ýtir bindandi pörum saman — lægra horn.',
    visual: '○╲  ::\n  ●\n○╱',
  },
  {
    id: 'tetrahedral',
    name: 'Ferflötungur',
    electronDomains: 4,
    bondingPairs: 4,
    lonePairs: 0,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Ferflötungur',
    bondAngle: '109,5°',
    example: 'CH₄',
    exampleName: 'Metan',
    description: 'Fjögur svæði rafeindaþéttleika í þrívíðri ferflötungsröðun.',
    visual: '    ○\n    |\n○—●—○\n    |\n    ○',
  },
  {
    id: 'trigonal-pyramidal',
    name: 'Þríhyrningslaga pýramídi',
    electronDomains: 4,
    bondingPairs: 3,
    lonePairs: 1,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Þríhyrningslaga pýramídi',
    bondAngle: '107°',
    example: 'NH₃',
    exampleName: 'Ammóníak',
    description: 'Stakt par ofan á þremur bindandi pörum: þríhyrningslaga pýramídi.',
    visual: '    ::\n    |\n○—●—○\n    |\n    ○',
  },
  {
    id: 'bent-4',
    name: 'Beygð (2 stök pör)',
    electronDomains: 4,
    bondingPairs: 2,
    lonePairs: 2,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Beygð',
    bondAngle: '104,5°',
    example: 'H₂O',
    exampleName: 'Vatn',
    description: 'Tvö stök pör þrýsta bindandi pörum saman.',
    visual: '  ::  ::\n    \\ /\n○—●—○',
  },
  {
    id: 'trigonal-bipyramidal',
    name: 'Þríhyrndur tvípýramídi',
    electronDomains: 5,
    bondingPairs: 5,
    lonePairs: 0,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'Þríhyrndur tvípýramídi',
    bondAngle: '90° og 120°',
    example: 'PCl₅',
    exampleName: 'Fosfórpentaklóríð',
    description: 'Fimm svæði rafeindaþéttleika — þrjú í miðsléttunni (120°), tvö lóðrétt (90°).',
    visual: '    ○\n    |\n○-●-○\n   /|\\\n  ○ ○',
  },
  {
    id: 'octahedral',
    name: 'Áttflötungur',
    electronDomains: 6,
    bondingPairs: 6,
    lonePairs: 0,
    electronGeometry: 'Áttflötungur',
    molecularGeometry: 'Áttflötungur',
    bondAngle: '90°',
    example: 'SF₆',
    exampleName: 'Brennisteinshexaflúoríð',
    description: 'Sex svæði rafeindaþéttleika í samhverfri áttflötungsröðun.',
    visual: '    ○\n    |\n○-●-○\n   /|\n  ○ ○\n    |\n    ○',
  },
];

interface Challenge {
  id: number;
  type: 'identify' | 'electron_domains' | 'molecular_vs_electron' | 'angle' | 'lone_pair_effect';
  question: string;
  geometryId?: string;
  options: { id: string; text: string; correct: boolean; explanation: string }[];
  hints: TieredHints;
}

const challenges: Challenge[] = [
  {
    id: 1,
    type: 'identify',
    question: 'Hvaða lögun hefur CO₂ (koldíoxíð)?',
    geometryId: 'linear',
    options: [
      {
        id: 'a',
        text: 'Línuleg',
        correct: true,
        explanation: 'CO₂ hefur 2 svæði rafeindaþéttleika sem staðsetjast 180° í sundur.',
      },
      {
        id: 'b',
        text: 'Beygð',
        correct: false,
        explanation: 'Beygð lögun krefst stakra para á miðatómi.',
      },
      {
        id: 'c',
        text: 'Þríhyrningslaga flatt',
        correct: false,
        explanation: 'Þríhyrningslaga flatt hefur 3 svæði rafeindaþéttleika, ekki 2.',
      },
      {
        id: 'd',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Ferflötungur hefur 4 svæði rafeindaþéttleika.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um VSEPR lögun miðað við fjölda svæða rafeindaþéttleika.',
      strategy: 'Teldu svæði rafeindaþéttleika á miðatóminu (C). Tvítengi telur sem eitt svæði.',
      method: 'CO₂ hefur tvítengi við hvort súrefnisatóm = 2 svæði rafeindaþéttleika.',
      solution: '2 svæði rafeindaþéttleika staðsetjast 180° í sundur = línuleg lögun.',
    },
  },
  {
    id: 2,
    type: 'electron_domains',
    question: 'Hversu mörg svæði rafeindaþéttleika hefur vatn (H₂O)?',
    geometryId: 'bent-4',
    options: [
      {
        id: 'a',
        text: '2 svæði rafeindaþéttleika',
        correct: false,
        explanation: 'Þú telur aðeins bindandi pörin.',
      },
      {
        id: 'b',
        text: '3 svæði rafeindaþéttleika',
        correct: false,
        explanation: 'Þú hefur ekki talið öll stöku pörin.',
      },
      {
        id: 'c',
        text: '4 svæði rafeindaþéttleika',
        correct: true,
        explanation: 'Rétt! 2 bindandi pör + 2 stök pör = 4 svæði rafeindaþéttleika.',
      },
      {
        id: 'd',
        text: '6 svæði rafeindaþéttleika',
        correct: false,
        explanation: 'Súrefni hefur ekki svo mörg rafeindapör í ysta hvolfi.',
      },
    ],
    hints: {
      topic: 'Mundu að telja bæði bindandi og stök pör.',
      strategy: 'Svæði rafeindaþéttleika = bindandi pör + stök pör á miðatóminu.',
      method: 'Súrefni hefur 6 gildisrafeindir. 2 fara í O-H tengi, 4 mynda 2 stök pör.',
      solution: '2 bindandi pör + 2 stök pör = 4 svæði rafeindaþéttleika.',
    },
  },
  {
    id: 3,
    type: 'molecular_vs_electron',
    question: 'NH₃ (ammóníak) hefur ferflötungs RAFEINDALÖGUN en hvaða SAMEINDARLÖGUN?',
    geometryId: 'trigonal-pyramidal',
    options: [
      {
        id: 'a',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Sameindarlögun tekur ekki tillit til stöku paranna.',
      },
      {
        id: 'b',
        text: 'Þríhyrningslaga pýramídi',
        correct: true,
        explanation: 'Rétt! Stakt par á toppnum er ekki sýnilegt í sameindarlögun.',
      },
      {
        id: 'c',
        text: 'Þríhyrningslaga flatt',
        correct: false,
        explanation: 'Þríhyrningslaga flatt hefur 3 svæði rafeindaþéttleika, ekki 4.',
      },
      {
        id: 'd',
        text: 'Línuleg',
        correct: false,
        explanation: 'Línuleg hefur aðeins 2 svæði rafeindaþéttleika.',
      },
    ],
    hints: {
      topic: 'Munurinn á rafeindalögun og sameindarlögun.',
      strategy: 'Sameindarlögun lýsir aðeins stöðu atóma, ekki stakra para.',
      method:
        'NH₃: 4 svæði rafeindaþéttleika (3 bindandi pör + 1 stakt par). Sameindarlögun sýnir aðeins 3 bindandi pörin.',
      solution:
        'Þríhyrningslaga pýramídi: 3 H-atóm í botninum, N á toppnum, staka parið ósýnilegt.',
    },
  },
  {
    id: 4,
    type: 'angle',
    question: 'Hvert er tengihorn í ferflötungssameindum (eins og CH₄)?',
    geometryId: 'tetrahedral',
    options: [
      {
        id: 'a',
        text: '90°',
        correct: false,
        explanation: '90° er fyrir áttflötung.',
      },
      {
        id: 'b',
        text: '109,5°',
        correct: true,
        explanation: 'Rétt! Þetta er hornið sem hámarkar fjarlægð milli 4 svæða rafeindaþéttleika.',
      },
      {
        id: 'c',
        text: '120°',
        correct: false,
        explanation: '120° er fyrir þríhyrningslaga flata lögun.',
      },
      { id: 'd', text: '180°', correct: false, explanation: '180° er fyrir línulega lögun.' },
    ],
    hints: {
      topic: 'Tengihorn ákvarðast af fjölda svæða rafeindaþéttleika.',
      strategy: 'Hornið hámarkar fjarlægð milli svæða rafeindaþéttleika í þrívíðri röðun.',
      method: '4 svæði rafeindaþéttleika í þrívídd = ferflötungur. Hornið er milli 90° og 120°.',
      solution: '109,5° - þetta er nákvæmt ferflötungshorn.',
    },
  },
  {
    id: 5,
    type: 'lone_pair_effect',
    question: 'Af hverju er tengihorn í H₂O (104,5°) minna en í CH₄ (109,5°)?',
    options: [
      {
        id: 'a',
        text: 'Súrefni er minna atóm',
        correct: false,
        explanation: 'Stærð atóms hefur lítil áhrif á hornið.',
      },
      {
        id: 'b',
        text: 'Stök pör hrinda meira en bindandi pör',
        correct: true,
        explanation: 'Rétt! Stök pör taka meira pláss og ýta bindandi pörum saman.',
      },
      {
        id: 'c',
        text: 'Vatn er fljótandi',
        correct: false,
        explanation: 'Eðlisástand hefur ekki áhrif á lögun.',
      },
      {
        id: 'd',
        text: 'Vetni er léttara en kolefni',
        correct: false,
        explanation: 'Massinn hefur ekki áhrif á tengihorn.',
      },
    ],
    hints: {
      topic: 'Áhrif stakra para á tengihorn.',
      strategy: 'Hugsaðu um það sem „tekur meira pláss" í kringum miðatómið.',
      method: 'Stök pör eru nær kjarna og dreifa sér meira en bindandi pör.',
      solution: 'Stök pör hrinda meira og ýta bindandi pörum saman = minna horn.',
    },
  },
  {
    id: 6,
    type: 'identify',
    question: 'Hvaða lögun hefur BF₃ (bórþríflúoríð)?',
    geometryId: 'trigonal-planar',
    options: [
      {
        id: 'a',
        text: 'Þríhyrningslaga pýramídi',
        correct: false,
        explanation: 'Pýramídinn hefur stakt par á miðatóminu.',
      },
      {
        id: 'b',
        text: 'Þríhyrningslaga flatt',
        correct: true,
        explanation: 'Rétt! 3 bindandi pör, engin stök pör — þríhyrningslaga flöt lögun (120°).',
      },
      { id: 'c', text: 'Beygð', correct: false, explanation: 'Beygð lögun hefur stök pör.' },
      {
        id: 'd',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Ferflötungur hefur 4 svæði rafeindaþéttleika, ekki 3.',
      },
    ],
    hints: {
      topic: 'VSEPR lögun með 3 svæðum rafeindaþéttleika.',
      strategy: 'Athugaðu hvort miðatómið hefur stök pör.',
      method: 'Bór hefur aðeins 3 gildisrafeindir og myndar ekki stök pör.',
      solution: '3 bindandi pör, 0 stök = þríhyrningslaga flöt lögun (120°).',
    },
  },
  {
    id: 7,
    type: 'molecular_vs_electron',
    question: 'SF₆ hefur 6 svæði rafeindaþéttleika. Hvað heitir þessi lögun?',
    geometryId: 'octahedral',
    options: [
      {
        id: 'a',
        text: 'Sexflötungur',
        correct: false,
        explanation: 'Sexflötungur er ekki algengur í VSEPR.',
      },
      {
        id: 'b',
        text: 'Áttflötungur',
        correct: true,
        explanation: 'Rétt! 6 svæði rafeindaþéttleika í 90° sundur — áttflötungur.',
      },
      {
        id: 'c',
        text: 'Þríhyrndur tvípýramídi',
        correct: false,
        explanation: 'Þríhyrndur tvípýramídi hefur 5 svæði rafeindaþéttleika.',
      },
      { id: 'd', text: 'Kúla', correct: false, explanation: 'Kúla er ekki VSEPR lögun.' },
    ],
    hints: {
      topic: 'VSEPR lögun með 6 svæðum rafeindaþéttleika.',
      strategy: 'Nafnið kemur frá fjölda flata á fasta efninu sem lýsir þessari röðun.',
      method: '6 svæði rafeindaþéttleika í samhverfri röðun, öll 90° frá hvoru öðru.',
      solution: 'Áttflötungur: fasta efnið hefur 8 fleti.',
    },
  },
  {
    id: 8,
    type: 'electron_domains',
    question: 'PCl₅ hefur 5 svæði rafeindaþéttleika. Hvað heitir þessi rafeindalögun?',
    geometryId: 'trigonal-bipyramidal',
    options: [
      {
        id: 'a',
        text: 'Fimmflötungur',
        correct: false,
        explanation: 'Þetta er ekki staðlað VSEPR nafn.',
      },
      {
        id: 'b',
        text: 'Áttflötungur',
        correct: false,
        explanation: 'Áttflötungur hefur 6 svæði rafeindaþéttleika.',
      },
      {
        id: 'c',
        text: 'Þríhyrndur tvípýramídi',
        correct: true,
        explanation: 'Rétt! 3 á miðsléttu (120°) + 2 lóðrétt (90°).',
      },
      {
        id: 'd',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Ferflötungur hefur 4 svæði rafeindaþéttleika.',
      },
    ],
    hints: {
      topic: 'VSEPR lögun með 5 svæðum rafeindaþéttleika.',
      strategy: 'Hugsaðu um tvær mismunandi stöður - miðslétta og ás.',
      method: '3 stöður á miðsléttu (120°) + 2 stöður lóðrétt á ásnum (90°).',
      solution: 'Þríhyrndur tvípýramídi.',
    },
  },
];

/** The questions, for the tests to answer by what the data says is right. */
export const LEVEL1_CHALLENGES: readonly Challenge[] = challenges;

/**
 * Stig 1's four explore widgets, as phone-only tabs (design §4). On a phone the
 * shape picker comes first and one widget shows at a time under it; everywhere
 * else the widgets stack as they always have. The labels are the widgets' own
 * headings, and the shape description's is `Lýsing`.
 */
const EXPLORE_TABS = [
  { id: 'repulsion', label: 'Fráhrinding' },
  { id: 'transition', label: 'Lögunarbreyting' },
  { id: 'angle', label: 'Tengihorn' },
  { id: 'details', label: 'Lýsing' },
] as const;
type ExploreTab = (typeof EXPLORE_TABS)[number]['id'];

/** Arrow keys, Home and End move along a row of radios or tabs (roving tabindex). */
function stepIndex(key: string, index: number, count: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The reason an option carries, without the verdict the panel prints itself. */
function reasonOf(option: { explanation: string }): string {
  return option.explanation.replace(/^Rétt!\s*/, '');
}

export function Level1({ onComplete, onBack }: Level1Props) {
  // Teach before test: the level opens on the shapes to explore, and the questions follow.
  const [page, setPage] = useState<'explore' | 'practice'>('explore');
  const [selectedGeometry, setSelectedGeometry] = useState<Geometry | null>(null);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [tab, setTab] = useState<ExploreTab>('repulsion');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = challenges[index];

  // The options are shuffled once per question and hold still while the student answers.
  // Each option's own `correct` flag travels with it.
  const options = useMemo(
    () => shuffleArray(challenges[index].options),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run shuffles again
    [index, round]
  );
  const picked = options.find((option) => option.id === selected);
  const right = options.find((option) => option.correct);
  // The verdict on screen is the last one for this question.
  const settled = answered && (run.isRight || run.showAnswer);

  // A screen swap (the shapes, the questions, the result, a new run) starts at the top with
  // the section's name focused. Each new question brings the card's top back and focuses the
  // question.
  useScreenTop(page === 'practice' ? (done ? 'done' : `play-${round}`) : page, { anyWidth: true });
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
  // "Reyna aftur" takes the verdict away and clears the wrong choice: focus returns to the
  // options.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );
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

  // Each question, on a phone: the section bar, the molecule, the question and Athuga can be
  // more than a small screen holds, so the page moves just far enough to show Athuga with the
  // card above it, or with the question above it when the card is too tall. `useItemTop`
  // alone leaves a card whose top is on screen where it is. A laptop stays put.
  useEffect(() => {
    if (page === 'practice' && !done) {
      revealSpan(checkRef.current, [cardRef.current, questionRef.current]);
    }
  }, [page, round, done, index, cardRef]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // A picked shape changes what the widgets below the picker show. On a phone, keep the
  // picker and the open tab in view together when they fit, else the tabs and the open
  // tab from its top (design §3, explore). Between a phone and md
  // the details panel opens below the shape grid, under the fold, and is brought into view
  // as it always was; from md up it opens in view, so the page is left alone.
  const pickerRef = useRef<HTMLDivElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selectedGeometry) return;
    if (phone) revealSpan(panelsRef.current, [pickerRef.current, tablistRef.current]);
    else if (tabletBelowMd()) revealSpan(detailsRef.current, [], { anyWidth: true, gap: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: only a new pick reveals
  }, [selectedGeometry]);

  const handleCheck = () => {
    if (answered || !picked) return;
    run.check(picked.correct);
  };
  const handleRetry = () => {
    setSelected(null);
    setRetrying(true);
    setHintAsked(false);
    run.retry();
  };
  const clearItem = () => {
    setSelected(null);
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
   * The reason under the verdict. A first wrong try is told what is wrong with the option
   * chosen, and the right one is kept back for the second try.
   */
  const reason = (): string => {
    if (!right) return '';
    if (run.isRight) return reasonOf(right);
    if (!settled) return picked ? reasonOf(picked) : '';
    return `Rétt svar: ${right.text}\n${reasonOf(right)}`;
  };

  // --- The shapes to explore: the teaching page the level opens on ---
  if (page === 'explore') {
    const repulsion = (
      <ElectronRepulsionAnimation
        geometryId={selectedGeometry?.id || 'tetrahedral'}
        showForces={true}
        compact={phone}
      />
    );
    const transition = (
      <ShapeTransitionAnimation
        compact={true}
        showControls={true}
        initialDomains={selectedGeometry?.electronDomains || 4}
      />
    );

    // The shape picker. On a phone it is a radio group (one shape is chosen at a time) and
    // comes first, each chip the shape and its example on one line; the English name, which
    // restates the Icelandic one, is kept for a screen reader only. Elsewhere it is the grid
    // it was.
    const pickIndex = selectedGeometry
      ? GEOMETRIES.findIndex((g) => g.id === selectedGeometry.id)
      : -1;
    const onPickKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
      const to = stepIndex(e.key, index, GEOMETRIES.length);
      if (to === null) return;
      e.preventDefault();
      setSelectedGeometry(GEOMETRIES[to]);
      pickerRef.current?.querySelectorAll<HTMLButtonElement>('button')[to]?.focus();
    };
    const picker = (
      <div
        ref={pickerRef}
        className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 mb-8 phone:grid-cols-2 phone-land:grid-cols-4 phone:gap-2 phone:mb-3"
        {...(phone
          ? { role: 'radiogroup', 'aria-labelledby': 'vsepr-explore-heading' }
          : undefined)}
      >
        {GEOMETRIES.map((geo, index) => (
          <button
            key={geo.id}
            onClick={() => setSelectedGeometry(geo)}
            {...(phone
              ? {
                  role: 'radio',
                  'aria-checked': selectedGeometry?.id === geo.id,
                  tabIndex: index === Math.max(pickIndex, 0) ? 0 : -1,
                  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => onPickKey(e, index),
                }
              : undefined)}
            className={`p-2 sm:p-4 phone:px-2 phone:py-1.5 phone:min-h-11 rounded-xl border-2 transition-all text-center ${
              selectedGeometry?.id === geo.id
                ? 'border-teal-500 bg-teal-50 shadow-lg'
                : 'border-warm-200 hover:border-teal-300 hover:bg-teal-50/50'
            }`}
          >
            <div className="text-base sm:text-lg font-bold text-warm-800 phone:text-sm phone:inline">
              {geo.name}
            </div>
            <div className="text-sm text-teal-600 mt-1 phone:inline phone:text-xs phone:mt-0 phone:ml-1.5">
              {geo.example}
            </div>
          </button>
        ))}
      </div>
    );

    // The chosen shape's picture and numbers: the details panel's first half.
    const description = selectedGeometry && (
      <div className="flex flex-col md:flex-row gap-6 phone:gap-3">
        {/* Visual representation */}
        <div className="flex-1">
          {/* 2D/3D Toggle */}
          <div className="flex justify-center gap-2 mb-3 phone:mb-2">
            <button
              onClick={() => setViewMode('2d')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors pointer-coarse:min-h-11 ${
                viewMode === '2d'
                  ? 'bg-teal-600 text-white'
                  : 'bg-warm-200 text-warm-600 hover:bg-warm-300'
              }`}
            >
              2D
            </button>
            <button
              onClick={() => setViewMode('3d')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors pointer-coarse:min-h-11 ${
                viewMode === '3d'
                  ? 'bg-teal-600 text-white'
                  : 'bg-warm-200 text-warm-600 hover:bg-warm-300'
              }`}
            >
              3D
            </button>
          </div>

          <div className="bg-white border border-warm-200 rounded-xl p-3 sm:p-6 flex items-center justify-center min-h-48 phone:p-2 phone:min-h-0">
            <div className="text-center w-full">
              {viewMode === '2d' ? (
                <AnimatedMolecule
                  molecule={geometryToMolecule({
                    id: selectedGeometry.id,
                    example: selectedGeometry.example,
                    exampleName: selectedGeometry.exampleName,
                    bondingPairs: selectedGeometry.bondingPairs,
                    lonePairs: selectedGeometry.lonePairs,
                  })}
                  mode="vsepr"
                  size="lg"
                  fit
                  animation="scale-in"
                  showLonePairs={true}
                  ariaLabel={`${selectedGeometry.name} lögun: ${selectedGeometry.example}`}
                />
              ) : (
                <MoleculeViewer3DLazy
                  molecule={geometryToMolecule({
                    id: selectedGeometry.id,
                    example: selectedGeometry.example,
                    exampleName: selectedGeometry.exampleName,
                    bondingPairs: selectedGeometry.bondingPairs,
                    lonePairs: selectedGeometry.lonePairs,
                  })}
                  style="ball-stick"
                  showLabels={true}
                  autoRotate={true}
                  autoRotateSpeed={1.5}
                  height={200}
                  backgroundColor="transparent"
                />
              )}
              {/* On a phone the formula and its name share one line. */}
              <div className="text-2xl font-bold text-teal-400 mt-4 phone:text-xl phone:mt-1 phone:inline phone:mr-2">
                {selectedGeometry.example}
              </div>
              <div className="text-warm-400 phone:inline">{selectedGeometry.exampleName}</div>
              {viewMode === '3d' && (
                <div className="text-xs text-warm-500 mt-2">
                  Dragðu til að snúa; klíptu eða skrunaðu til að stækka
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-4 phone:space-y-2">
          <h3
            className="text-xl font-bold text-teal-800 phone:text-lg"
            aria-live={phone ? 'polite' : undefined}
          >
            {selectedGeometry.name}
          </h3>
          <p className="text-warm-700">{selectedGeometry.description}</p>

          <div className="grid grid-cols-2 gap-3 text-sm phone:gap-2">
            <div className="bg-white p-3 rounded-lg phone:p-2">
              <div className="text-warm-500">Svæði rafeindaþéttleika</div>
              <div className="font-bold text-warm-800">{selectedGeometry.electronDomains}</div>
            </div>
            <div className="bg-white p-3 rounded-lg phone:p-2">
              <div className="text-warm-500">Bindandi pör</div>
              <div className="font-bold text-blue-600">{selectedGeometry.bondingPairs}</div>
            </div>
            <div className="bg-white p-3 rounded-lg phone:p-2">
              <div className="text-warm-500">Stök pör</div>
              <div className="font-bold text-yellow-600">{selectedGeometry.lonePairs}</div>
            </div>
            <div className="bg-white p-3 rounded-lg phone:p-2">
              <div className="text-warm-500">Tengihorn</div>
              <div className="font-bold text-teal-600">{selectedGeometry.bondAngle}</div>
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg phone:p-2">
            <div className="text-warm-500 text-sm">Rafeindalögun</div>
            <div className="font-bold text-purple-600">{selectedGeometry.electronGeometry}</div>
          </div>
          <div className="bg-white p-3 rounded-lg phone:p-2">
            <div className="text-warm-500 text-sm">Sameindarlögun</div>
            <div className="font-bold text-teal-600">{selectedGeometry.molecularGeometry}</div>
          </div>
        </div>
      </div>
    );

    const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
      const to = stepIndex(e.key, index, EXPLORE_TABS.length);
      if (to === null) return;
      e.preventDefault();
      setTab(EXPLORE_TABS[to].id);
      document.getElementById(`vsepr-tab-${EXPLORE_TABS[to].id}`)?.focus();
    };
    const panel = (id: ExploreTab) => ({
      id: `vsepr-panel-${id}`,
      role: 'tabpanel',
      'aria-labelledby': `vsepr-tab-${id}`,
      hidden: tab !== id,
    });

    return (
      <div className={PAGE}>
        <div className="max-w-5xl mx-auto lg:max-w-6xl">
          <SectionBar title={LEVEL1_TITLE} onBack={onBack} />

          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 mb-6 phone:p-3 phone:mb-3">
            {/* What VSEPR is. It stood above the menu's cards until the menu took the form
                every game's menu has; the level that teaches it opens with it instead. */}
            <div className="bg-teal-50 p-4 sm:p-6 rounded-xl mb-6 phone:p-3 phone:mb-3">
              <h2 className="font-bold text-teal-800 mb-3 phone:mb-2">Hvað er VSEPR?</h2>
              <p className="text-teal-900 text-sm mb-4 phone:mb-3">
                <strong>VSEPR</strong> (Valence Shell Electron Pair Repulsion) segir að svæði
                rafeindaþéttleika í ysta hvolfi miðatóms <em>hrindi hvert öðru frá</em> og staðsetji
                sig eins langt í sundur og hægt er. Þetta ákvarðar lögun sameindarinnar.
              </p>
              <div className="bg-white p-3 rounded-lg border border-teal-200">
                <p className="text-sm text-teal-800 font-mono text-center">
                  Svæði rafeindaþéttleika = Bindandi pör + Stök pör
                </p>
              </div>
            </div>

            <h2
              id="vsepr-explore-heading"
              className="text-2xl font-bold text-teal-800 mb-4 phone:text-xl phone:mb-2"
            >
              Kannaðu mismunandi sameindarlögun
            </h2>
            <p className="text-warm-600 mb-6 phone:text-sm phone:mb-3">
              Smelltu á lögun til að sjá dæmi og útskýringu. Þegar þú ert tilbúinn, haltu áfram í
              spurningar.
            </p>

            {phone ? (
              <>
                {picker}
                <div
                  ref={tablistRef}
                  role="tablist"
                  aria-labelledby="vsepr-explore-heading"
                  className="grid grid-cols-2 phone-land:grid-cols-4 gap-1.5 mb-3"
                >
                  {EXPLORE_TABS.map((t, index) => (
                    <button
                      key={t.id}
                      id={`vsepr-tab-${t.id}`}
                      role="tab"
                      aria-selected={tab === t.id}
                      aria-controls={`vsepr-panel-${t.id}`}
                      tabIndex={tab === t.id ? 0 : -1}
                      onClick={() => setTab(t.id)}
                      onKeyDown={(e) => onTabKey(e, index)}
                      className={`min-h-11 px-1.5 py-1.5 rounded-lg text-sm max-[359px]:text-xs font-medium transition-colors ${
                        tab === t.id
                          ? 'bg-teal-600 text-white'
                          : 'bg-warm-100 text-warm-700 hover:bg-warm-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                {/* Every widget stays mounted, so nothing loses its state when the student
                    switches tabs. */}
                <div ref={panelsRef}>
                  <div {...panel('repulsion')}>{repulsion}</div>
                  <div {...panel('transition')}>{transition}</div>
                  <div {...panel('angle')}>
                    <BondAngleMeasurement
                      geometryId={selectedGeometry?.id}
                      showComparison={false}
                    />
                  </div>
                  <div {...panel('details')}>
                    {selectedGeometry ? (
                      <div className="bg-teal-50 rounded-xl p-3 animate-slide-in">
                        {description}
                      </div>
                    ) : (
                      <p className="bg-teal-50 rounded-xl p-3 text-warm-600 text-sm">
                        Smelltu á lögun til að sjá dæmi og útskýringu.
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* The repulsion and the shape change, side by side from a laptop up, so
                    each one's buttons and drawing and the other widget are on one screen. */}
                <div className="lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start lg:mb-8">
                  {/* Electron Repulsion Animation */}
                  <div className="mb-8 lg:mb-0">{repulsion}</div>

                  {/* Shape Transition Animation */}
                  <div className="mb-8 lg:mb-0">{transition}</div>
                </div>

                {picker}

                {selectedGeometry && (
                  <div
                    ref={detailsRef}
                    className="bg-teal-50 rounded-xl p-3 sm:p-6 animate-slide-in"
                  >
                    {description}

                    {/* Bond Angle Measurement */}
                    <div className="mt-6">
                      <BondAngleMeasurement
                        geometryId={selectedGeometry.id}
                        showComparison={false}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* The questions follow: the one word every teaching page ends in. */}
          <div className="flex">
            <ActionButton onClick={() => setPage('practice')}>Byrja</ActionButton>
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

  // --- Practice ---
  const geo = challenge.geometryId
    ? GEOMETRIES.find((g) => g.id === challenge.geometryId)
    : undefined;
  // A laptop puts the molecule beside the question where the question has one.
  const beside = wide && geo !== undefined;

  return (
    <div className={PAGE}>
      <div className={`${beside ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL1_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the molecule | the question, the options, the
            verdict and the action row, so the row is on screen with the molecule. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            beside
              ? 'grid grid-cols-2 gap-6 items-start'
              : geo
                ? 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
                : ''
          }`}
        >
          {geo && (
            <div className="bg-white border border-warm-200 p-3 sm:p-4 rounded-xl mb-6 flex flex-col items-center phone:p-2 phone:mb-3">
              <AnimatedMolecule
                molecule={geometryToMolecule({
                  id: geo.id,
                  example: geo.example,
                  exampleName: geo.exampleName,
                  bondingPairs: geo.bondingPairs,
                  lonePairs: geo.lonePairs,
                })}
                mode="vsepr"
                size="md"
                fit
                animation="fade-in"
                showLonePairs={true}
                // Not the shape's name: several questions ask for it.
                ariaLabel={`Sameindin ${geo.example}`}
              />
              <div className="text-warm-700 text-sm mt-2 font-medium phone:mt-1">{geo.example}</div>
            </div>
          )}

          <div>
            <p
              ref={questionRef}
              data-item-start
              className="text-warm-800 text-lg font-medium mb-4 phone:text-base phone:mb-3"
            >
              {challenge.question}
            </p>

            <OptionList
              options={options.map((option) => ({ id: option.id, label: option.text }))}
              label={challenge.question}
              selected={selected}
              onSelect={setSelected}
              disabled={answered}
              groupRef={optionsRef}
              className="mb-4 phone:mb-3"
            />

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{challenge.hints.topic}</span>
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
                canCheck={selected !== null}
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
                `Rétt!` or `Rangt` itself. The note on the idea the question tests comes with
                the answer, after the second wrong try. */}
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
                    misconception: run.showAnswer ? MISCONCEPTION_FOR[challenge.type] : undefined,
                  }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: run.showAnswer,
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
      </div>
    </div>
  );
}
