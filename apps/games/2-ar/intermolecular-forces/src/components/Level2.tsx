import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  formatDecimal,
  printDecimal,
  revealSpan,
  shuffleArray,
  useArmedSince,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { orderSlip } from '../utils/slips';

interface Level2Props {
  /**
   * Called once, when the result opens: how many of the problems were answered right, out
   * of how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface Compound {
  id: string;
  formula: string;
  name: string;
  molarMass: number;
  boilingPoint: number;
  imfs: string[];
}

interface RankingProblem {
  id: number;
  question: string;
  property: 'boilingPoint' | 'vaporPressure' | 'viscosity' | 'surfaceTension';
  propertyName: string;
  compounds: Compound[];
  correctOrder: string[]; // IDs in correct order (lowest to highest, or as specified)
  orderDirection: 'lowestFirst' | 'highestFirst';
  explanation: string;
  hint: string;
}

export const problems: RankingProblem[] = [
  {
    id: 1,
    question: 'Raðaðu þessum efnum eftir SUÐUMARKI (lægst til hæst):',
    property: 'boilingPoint',
    propertyName: 'Suðumark',
    compounds: [
      {
        id: 'A',
        formula: 'CH₄',
        name: 'Metan',
        molarMass: 16,
        boilingPoint: -161,
        imfs: ['London'],
      },
      {
        id: 'B',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'C',
        formula: 'HCl',
        name: 'Vetnisklóríð',
        molarMass: 36.5,
        boilingPoint: -85,
        imfs: ['London', 'Tvískaut'],
      },
    ],
    correctOrder: ['A', 'C', 'B'],
    orderDirection: 'lowestFirst',
    explanation:
      'CH₄ hefur aðeins veika London-krafta. HCl hefur tvískauts-tvískauts krafta líka. H₂O hefur vetnistengi sem eru sterkust → hæsta suðumarkið.',
    hint: 'Hugsaðu um tegundir IMF: London < Tvískauts-tvískauts < Vetnistengi',
  },
  {
    id: 2,
    question: 'Raðaðu eftir SUÐUMARKI (lægst til hæst):',
    property: 'boilingPoint',
    propertyName: 'Suðumark',
    compounds: [
      {
        id: 'A',
        formula: 'CH₃OH',
        name: 'Metanól',
        molarMass: 32,
        boilingPoint: 65,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'B',
        formula: 'CH₃CH₃',
        name: 'Etan',
        molarMass: 30,
        boilingPoint: -89,
        imfs: ['London'],
      },
      {
        id: 'C',
        formula: 'CH₃Cl',
        name: 'Klórmetan',
        molarMass: 50.5,
        boilingPoint: -24,
        imfs: ['London', 'Tvískaut'],
      },
    ],
    correctOrder: ['B', 'C', 'A'],
    orderDirection: 'lowestFirst',
    explanation:
      'Etan er óskautað (aðeins London). Klórmetan er skautað. Metanól hefur vetnistengi og hæsta suðumark þrátt fyrir lægri mólmassa en klórmetan.',
    hint: 'Vetnistengi (O-H hópur í metanóli) vinna yfir mólmassa.',
  },
  {
    id: 3,
    question: 'Raðaðu eftir GUFUNARÞRÝSTINGI við 25°C (lægst til hæst):',
    property: 'vaporPressure',
    propertyName: 'Gufunarþrýstingur',
    compounds: [
      {
        id: 'A',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'B',
        formula: 'CH₃OCH₃',
        name: 'Dímetýleter',
        molarMass: 46,
        boilingPoint: -24,
        imfs: ['London', 'Tvískaut'],
      },
      {
        id: 'C',
        formula: 'CH₃CH₂OH',
        name: 'Etanól',
        molarMass: 46,
        boilingPoint: 78,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
    ],
    correctOrder: ['A', 'C', 'B'],
    orderDirection: 'lowestFirst',
    explanation:
      'Gufunarþrýstingur er ÖFUGUR við suðumark. Sterkari IMF → lægri gufunarþrýstingur. H₂O hefur sterkustu vetnistengin → lægstan gufunarþrýsting.',
    hint: 'Gufunarþrýstingur er öfugur við suðumark — sterkari kraftar = lægri gufunarþrýstingur.',
  },
  {
    id: 4,
    question: 'Raðaðu eftir SUÐUMARKI (lægst til hæst):',
    property: 'boilingPoint',
    propertyName: 'Suðumark',
    compounds: [
      {
        id: 'A',
        formula: 'F₂',
        name: 'Flúor',
        molarMass: 38,
        boilingPoint: -188,
        imfs: ['London'],
      },
      { id: 'B', formula: 'Cl₂', name: 'Klór', molarMass: 71, boilingPoint: -34, imfs: ['London'] },
      { id: 'C', formula: 'Br₂', name: 'Bróm', molarMass: 160, boilingPoint: 59, imfs: ['London'] },
      { id: 'D', formula: 'I₂', name: 'Joð', molarMass: 254, boilingPoint: 184, imfs: ['London'] },
    ],
    correctOrder: ['A', 'B', 'C', 'D'],
    orderDirection: 'lowestFirst',
    explanation:
      'Öll þessi efni hafa aðeins London-krafta. Stærri atóm → meiri London-kraftar → hærra suðumark. I₂ er stærst.',
    hint: 'Öll eru óskautaðar tvíatóma sameindir — aðeins London-kraftar. Hvað eykur London-krafta?',
  },
  {
    id: 5,
    question: 'Raðaðu eftir SEIGJU (lægst til hæst):',
    property: 'viscosity',
    propertyName: 'Seigja',
    compounds: [
      {
        id: 'A',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'B',
        formula: 'CH₃CH₂OH',
        name: 'Etanól',
        molarMass: 46,
        boilingPoint: 78,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'C',
        formula: 'C₃H₈O₃',
        name: 'Glýseról',
        molarMass: 92,
        boilingPoint: 290,
        imfs: ['London', 'Tvískaut', 'H-tengi×3'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      'Seigja eykst með fleiri vetnistengjum. Glýseról hefur 3 O-H hópa og getur myndað mörg vetnistengi → mjög seigt.',
    hint: 'Glýseról hefur ÞRJÁ O-H hópa. Hvað gerir það við fjölda vetnistengja?',
  },
  {
    id: 6,
    question: 'Raðaðu eftir SUÐUMARKI (lægst til hæst):',
    property: 'boilingPoint',
    propertyName: 'Suðumark',
    compounds: [
      {
        id: 'A',
        formula: 'CH₃CH₂CH₂CH₃',
        name: 'n-Bútan',
        molarMass: 58,
        boilingPoint: 0,
        imfs: ['London'],
      },
      {
        id: 'B',
        formula: '(CH₃)₃CH',
        name: 'Ísóbútan',
        molarMass: 58,
        boilingPoint: -12,
        imfs: ['London'],
      },
    ],
    correctOrder: ['B', 'A'],
    orderDirection: 'lowestFirst',
    explanation:
      'Sami mólmassi! En n-bútan er lengri keðja → meira yfirborðsflatarmál → sterkari London-kraftar. Ísóbútan er þéttara → minna yfirborð.',
    hint: 'Sami mólmassi en mismunandi lögun. Hvað ákvarðar styrk London-krafta fyrir utan mólmassa?',
  },
  {
    id: 7,
    question: 'Raðaðu eftir SUÐUMARKI (lægst til hæst):',
    property: 'boilingPoint',
    propertyName: 'Suðumark',
    compounds: [
      {
        id: 'A',
        formula: 'NH₃',
        name: 'Ammóníak',
        molarMass: 17,
        boilingPoint: -33,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'B',
        formula: 'PH₃',
        name: 'Fosfín',
        molarMass: 34,
        boilingPoint: -88,
        imfs: ['London', 'Tvískaut'],
      },
      {
        id: 'C',
        formula: 'AsH₃',
        name: 'Arsín',
        molarMass: 78,
        boilingPoint: -62,
        imfs: ['London', 'Tvískaut'],
      },
    ],
    correctOrder: ['B', 'C', 'A'],
    orderDirection: 'lowestFirst',
    explanation:
      'PH₃ og AsH₃ hafa ekki vetnistengi (P og As eru ekki nógu rafneikvæð). NH₃ hefur vetnistengi → hæsta suðumarkið þrátt fyrir lægstan mólmassa.',
    hint: 'Vetnistengi myndast aðeins þegar H er bundið við F, O, eða N — ekki P eða As.',
  },
  {
    id: 8,
    question: 'Raðaðu eftir YFIRBORÐSSPENNU (lægst til hæst):',
    property: 'surfaceTension',
    propertyName: 'Yfirborðsspenna',
    compounds: [
      {
        id: 'A',
        formula: 'C₆H₁₄',
        name: 'Hexan',
        molarMass: 86,
        boilingPoint: 69,
        imfs: ['London'],
      },
      {
        id: 'B',
        formula: 'CH₃OH',
        name: 'Metanól',
        molarMass: 32,
        boilingPoint: 65,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'C',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      'Yfirborðsspenna eykst með sterkari IMF. Hexan (aðeins London) < Metanól (vetnistengi) < Vatn (sterkari vetnistengi vegna 2 O-H).',
    hint: 'Yfirborðsspenna tengist styrk IMF — sterkari kraftar = meiri spenna.',
  },
  // Problem 9: H-bonding "non-example" - CH₄ has H but no H-bonding
  {
    id: 9,
    question: 'Raðaðu eftir SUÐUMARKI (lægst til hæst):',
    property: 'boilingPoint',
    propertyName: 'Suðumark',
    compounds: [
      {
        id: 'A',
        formula: 'CH₄',
        name: 'Metan',
        molarMass: 16,
        boilingPoint: -161,
        imfs: ['London'],
      },
      {
        id: 'B',
        formula: 'NH₃',
        name: 'Ammóníak',
        molarMass: 17,
        boilingPoint: -33,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
      {
        id: 'C',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      '⚠️ MIKILVÆGT: CH₄ hefur 4 vetnisatóm en ENGIN vetnistengi! Kolefni er ekki rafneikvætt nóg. Aðeins H bundið við F, O, eða N myndar vetnistengi. NH₃ og H₂O hafa vetnistengi, þar af er vatn með sterkustu vetnistengin.',
    hint: 'Vetnistengi myndast AÐEINS þegar H er bundið við F, O, eða N — ekki C!',
  },
  // Problem 10: Comparing similar molecules to reinforce the concept
  {
    id: 10,
    question: 'Raðaðu eftir SUÐUMARKI (lægst til hæst):',
    property: 'boilingPoint',
    propertyName: 'Suðumark',
    compounds: [
      {
        id: 'A',
        formula: 'C₂H₆',
        name: 'Etan',
        molarMass: 30,
        boilingPoint: -89,
        imfs: ['London'],
      },
      {
        id: 'B',
        formula: 'CH₃F',
        name: 'Flúormetan',
        molarMass: 34,
        boilingPoint: -78,
        imfs: ['London', 'Tvískaut'],
      },
      {
        id: 'C',
        formula: 'CH₃OH',
        name: 'Metanól',
        molarMass: 32,
        boilingPoint: 65,
        imfs: ['London', 'Tvískaut', 'H-tengi'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      'Etan er óskautað (aðeins London). CH₃F er skautað en C-H tengið gefur ekki vetnistengi (F getur tekið við H frá öðrum sameindum, en CH₃F getur ekki gefið). Metanól með O-H hópinn gefur og tekur vetnistengi → langsterkast.',
    hint: 'Skoðaðu hvort sameindin getur GEFIÐ H til vetnistengis (þarf H bundið við F, O, eða N).',
  },
];

/** The section's name: on its menu card and in its bar. */
export const LEVEL2_TITLE = 'Stig 2: Raða eftir eiginleikum';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The force chips in the table: one hue per force, none of them the verdict's red or green. */
const FORCE_CHIP: Record<string, string> = {
  London: 'bg-purple-100 text-purple-700',
  Tvískaut: 'bg-blue-100 text-blue-700',
};
const forceChip = (imf: string) => FORCE_CHIP[imf] ?? 'bg-teal-100 text-teal-800';

export function Level2({ onComplete, onBack }: Level2Props) {
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(problems.length);
  const { index, answered, done, correctCount, total } = run;
  const [order, setOrder] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const problem = problems[index];
  // The pool and the table list the compounds in a fresh order for each problem. In data
  // order the answer was the pool read top to bottom on five of the ten problems.
  const compoundsShown = useMemo(
    () => shuffleArray(problem.compounds),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run shuffles again
    [problem, round]
  );
  const byId = (id: string) => problem.compounds.find((c) => c.id === id);
  const unplaced = compoundsShown.filter((c) => !order.includes(c.id));
  const complete = order.length === problem.compounds.length;
  // Two compounds have two orders, so a second try would only be the other one: that
  // problem is checked once.
  const oneTry = problem.compounds.length <= 2;
  const actionsRun = { ...run, canRetry: run.canRetry && !oneTry };
  // The verdict on screen is the last one for this problem: the order and the measured
  // boiling points may now show.
  const settled = answered && (run.isRight || run.showAnswer || oneTry);

  // A screen swap (the problems, the result, a new run) starts at the top with the section's
  // name focused. Each new problem brings the card's top back and focuses its question.
  useScreenTop(done ? 'done' : `play-${round}`, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const questionRef = useRef<HTMLHeadingElement>(null);
  const poolRef = useRef<HTMLDivElement>(null);
  const slotsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the student's order through Næsta if it fits, else the verdict at the top,
  // and focus on the verdict, never on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [slotsRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: the order stays to be corrected, and focus returns
  // to it.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [cardRef.current, questionRef.current, poolRef.current, slotsRef.current],
      focus: slotsRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens above the action row and pushes Athuga down: keep the hint and the button
  // on screen together, and focus the hint (the hint button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [slotsRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );

  // Each problem, on a phone: the page moves just far enough to show Athuga with the whole
  // card above it when that fits, or with the question at the top when the card is too tall
  // (four compounds). When neither fits, the card stays at its top, where the question and
  // the compounds are read first.
  useEffect(() => {
    if (!done) revealSpan(checkRef.current, [cardRef.current, questionRef.current]);
  }, [round, done, index, cardRef]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const place = (id: string) => {
    if (!answered) setOrder([...order, id]);
  };
  const take = (id: string) => {
    if (!answered) setOrder(order.filter((placed) => placed !== id));
  };
  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it. The order stays for the second
  // try, so the screen drops a check within 400 ms of "Reyna aftur" itself: it would spend
  // that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || !complete) return;
    run.check(order.every((id, i) => problem.correctOrder[i] === id));
  });
  // The order stays for the second try, to be corrected.
  const handleRetry = () => {
    afterRetry.mark();
    setRetrying(true);
    setHintAsked(false);
    run.retry();
  };
  const clearItem = () => {
    setOrder([]);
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
   * The reason under the verdict. A first wrong try is told how many compounds stand where
   * they belong, and the idea to rank by; the order itself is kept back for the second try.
   */
  const reason = (): string => {
    if (run.isRight) return problem.explanation;
    if (!settled) return `${orderSlip(order, problem.correctOrder)}\n${problem.hint}`;
    const answer = problem.correctOrder.map((id) => byId(id)?.formula).join(' → ');
    return `Rétt svar: ${answer}\n${problem.explanation}`;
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

  // What each compound is: its molar mass and the forces between its molecules. Below sm the
  // molar mass moves into the formula's cell: three columns did not fit 320 px when the
  // formula is CH₃CH₂CH₂CH₃, and the table scrolled with its last chip cut off. It sits
  // beside the formula and wraps under a long one, so four compounds, the order and Athuga
  // fit a 640 px phone together.
  const table = (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-warm-100">
            <th className="p-2 phone:py-1 text-left">Efni</th>
            <th className="hidden sm:table-cell p-2 phone:py-1 text-left">Mólmassi</th>
            <th className="p-2 phone:py-1 text-left">IMF</th>
          </tr>
        </thead>
        <tbody>
          {compoundsShown.map((compound) => (
            <tr key={compound.id} className="border-t">
              <td className="p-2 phone:py-1 font-bold">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span>{compound.formula}</span>
                  <span className="sm:hidden text-xs font-normal text-warm-600 whitespace-nowrap">
                    M = {formatDecimal(compound.molarMass)} g/mól
                  </span>
                </div>
              </td>
              <td className="hidden sm:table-cell p-2 phone:py-1 whitespace-nowrap">
                {formatDecimal(compound.molarMass)} g/mól
              </td>
              <td className="p-2 phone:py-1">
                <div className="flex flex-wrap gap-1">
                  {compound.imfs.map((imf) => (
                    <span key={imf} className={`px-1 py-0.5 rounded text-xs ${forceChip(imf)}`}>
                      {imf}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // The measured boiling points, drawn once the order is settled: they are the answer to a
  // boiling-point problem. A grid, so every bar starts at the same x even when one formula
  // is long. Below lg the temperature sits in its own column: inside a short bar it was
  // clipped, and '-161°C' read as 'C' on a phone.
  const bars = settled && problem.property === 'boilingPoint' && (
    <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 phone:p-3">
      <div className="font-bold text-blue-900 mb-3 phone:mb-2">Raunveruleg suðumörk</div>
      <div className="grid grid-cols-[auto_1fr_auto] lg:grid-cols-[minmax(4rem,auto)_1fr] items-center gap-x-3 gap-y-2">
        {problem.correctOrder.map((id) => {
          const compound = byId(id)!;
          // The track runs from −200 °C to 300 °C.
          const normalized = ((compound.boilingPoint + 200) / 500) * 100;
          const barWidth = Math.max(5, Math.min(100, normalized));
          return (
            <Fragment key={id}>
              <div className="text-sm font-bold text-warm-700 whitespace-nowrap">
                {compound.formula}
              </div>
              <div className="bg-warm-200 rounded-full h-6 relative overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-500 flex items-center justify-end pr-2"
                  style={{ width: `${barWidth}%` }}
                >
                  <span className="hidden lg:inline text-xs font-bold text-white drop-shadow">
                    {printDecimal(compound.boilingPoint)}°C
                  </span>
                </div>
              </div>
              <div className="lg:hidden text-xs font-bold text-warm-700 text-right whitespace-nowrap">
                {printDecimal(compound.boilingPoint)}°C
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL2_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop: the compounds and the order | what each compound is, so the action row
            is on screen with both. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide ? 'grid grid-cols-2 gap-6 items-start' : ''
          }`}
        >
          <div>
            <div className="mb-3 phone:mb-2">
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-warm-100 text-warm-700 phone:px-2 phone:py-0.5 phone:text-xs">
                {problem.propertyName}
              </span>
            </div>

            <h2
              ref={questionRef}
              data-item-start
              className="text-xl font-bold text-warm-800 mb-4 phone:text-base phone:mb-2"
            >
              {problem.question}
            </h2>

            {/* The compounds still to be placed: a tap moves one to the next free place. */}
            <div ref={poolRef} className="mb-4 phone:mb-2">
              <div className="text-sm font-medium text-warm-600 mb-2 phone:mb-1">Tiltæk efni:</div>
              <div className="flex flex-wrap gap-2 min-h-11">
                {unplaced.map((compound) => (
                  <button
                    key={compound.id}
                    type="button"
                    onClick={() => place(compound.id)}
                    disabled={answered}
                    className="bg-white border-2 border-warm-300 hover:border-warm-500 px-4 py-2 phone:px-3 phone:py-1.5 rounded-xl transition-colors text-left"
                  >
                    <div className="font-bold text-warm-800">{compound.formula}</div>
                    <div className="text-xs text-warm-600">{compound.name}</div>
                  </button>
                ))}
                {unplaced.length === 0 && (
                  <div className="text-warm-500 italic text-sm self-center">
                    Öllum efnum hefur verið raðað
                  </div>
                )}
              </div>
            </div>

            {/* The order being built. A placed compound is the student's pick, so it is
                orange; nothing here is coloured right or wrong. Phones: the places run top to
                bottom, since three or four side by side are wider than the screen. */}
            <div
              ref={slotsRef}
              tabIndex={-1}
              role="group"
              aria-label="Röðunin þín"
              className="mb-4 focus:outline-none phone:mb-3"
            >
              <div className="text-sm font-medium text-warm-600 mb-2 phone:mb-1">
                Röðunin þín (
                {problem.orderDirection === 'lowestFirst' ? 'lægst → hæst' : 'hæst → lægst'}):
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                {problem.compounds.map((_, idx) => {
                  const placed = order[idx] ? byId(order[idx]) : undefined;
                  const slot =
                    'w-full sm:flex-1 min-h-11 px-3 py-2 phone:py-1.5 rounded-xl border-2 text-center flex items-baseline justify-center gap-2 sm:block';
                  return placed ? (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => take(placed.id)}
                      aria-label={`Fjarlægja ${placed.formula} úr sæti ${idx + 1}`}
                      className={`${slot} border-kvenno-orange bg-orange-50 text-warm-900 disabled:cursor-default`}
                    >
                      <span className="text-xs text-warm-600 sm:block">{idx + 1}.</span>
                      <span className="font-bold sm:block">{placed.formula}</span>
                      <span className="text-xs text-warm-600 sm:block">{placed.name}</span>
                    </button>
                  ) : (
                    <div key={idx} className={`${slot} border-dashed border-warm-300`}>
                      <span className="text-warm-500 text-sm">{idx + 1}.</span>
                    </div>
                  );
                })}
              </div>
              {!answered && order.length > 0 && (
                <div className="text-xs text-warm-600 mt-2 phone:mt-1">
                  Smelltu á efni til að fjarlægja úr röð
                </div>
              )}
            </div>

            {!wide && <div className="mb-4 phone:mb-3">{table}</div>}

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{problem.hint}</span>
              </div>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={actionsRun}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={complete}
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
                `Rétt!` or `Rangt` itself. */}
            {answered && (
              <div
                ref={feedbackRef}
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

            {answered && (
              <PracticeActions
                run={actionsRun}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}

            {!wide && bars && <div className="mt-4 phone:mt-3">{bars}</div>}
          </div>

          {wide && (
            <div className="space-y-4">
              {table}
              {bars}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
