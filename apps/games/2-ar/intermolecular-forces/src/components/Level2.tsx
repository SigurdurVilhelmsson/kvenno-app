import { Fragment, useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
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

import { FORCES } from '../data/forces';
import { orderSlip, type ForceId } from '../utils/slips';
import { FORCE_COLOR } from './ForcePictures';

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
  forces: ForceId[];
}

interface RankingProblem {
  id: number;
  question: string;
  property: 'boilingPoint' | 'vaporPressure' | 'viscosity' | 'surfaceTension';
  compounds: Compound[];
  correctOrder: string[]; // IDs in correct order (lowest to highest, or as specified)
  orderDirection: 'lowestFirst' | 'highestFirst';
  explanation: string;
  hint: string;
}

export const problems: RankingProblem[] = [
  {
    id: 1,
    question: 'Raðaðu efnunum eftir suðumarki (lægst til hæst):',
    property: 'boilingPoint',
    compounds: [
      {
        id: 'A',
        formula: 'CH₄',
        name: 'Metan',
        molarMass: 16,
        boilingPoint: -161,
        forces: ['london'],
      },
      {
        id: 'B',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'C',
        formula: 'HCl',
        name: 'Vetnisklóríð',
        molarMass: 36.5,
        boilingPoint: -85,
        forces: ['london', 'dipole'],
      },
    ],
    correctOrder: ['A', 'C', 'B'],
    orderDirection: 'lowestFirst',
    explanation:
      'CH₄ hefur aðeins London-krafta og þeir eru veikir í svo lítilli sameind. Í HCl bætast tvískauts-tvískauts kraftar við. Í H₂O bætast vetnistengi líka við og suðumarkið er langhæst.',
    hint: 'Sameindirnar eru allar litlar. Þá skiptir mestu hvaða kraftar bætast við London-kraftana.',
  },
  {
    id: 2,
    question: 'Raðaðu efnunum eftir suðumarki (lægst til hæst):',
    property: 'boilingPoint',
    compounds: [
      {
        id: 'A',
        formula: 'CH₃OH',
        name: 'Metanól',
        molarMass: 32,
        boilingPoint: 65,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'B',
        formula: 'CH₃CH₃',
        name: 'Etan',
        molarMass: 30,
        boilingPoint: -89,
        forces: ['london'],
      },
      {
        id: 'C',
        formula: 'CH₃Cl',
        name: 'Klórmetan',
        molarMass: 50.5,
        boilingPoint: -24,
        forces: ['london', 'dipole'],
      },
    ],
    correctOrder: ['B', 'C', 'A'],
    orderDirection: 'lowestFirst',
    explanation:
      'Etan er óskautuð sameind og hefur aðeins London-krafta. Klórmetan er skautuð sameind. Metanól hefur líka vetnistengi og hæsta suðumarkið, þótt mólmassi þess sé lægri en klórmetans.',
    hint: 'Berðu fyrst saman hvaða kraftar verka. Munurinn á mólmassa vegur hér minna.',
  },
  {
    id: 3,
    question: 'Raðaðu efnunum eftir gufunarþrýstingi við 25 °C (lægst til hæst):',
    property: 'vaporPressure',
    compounds: [
      {
        id: 'A',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'B',
        formula: 'CH₃OCH₃',
        name: 'Dímetýleter',
        molarMass: 46,
        boilingPoint: -24.8,
        forces: ['london', 'dipole'],
      },
      {
        id: 'C',
        formula: 'CH₃CH₂OH',
        name: 'Etanól',
        molarMass: 46,
        boilingPoint: 78.4,
        forces: ['london', 'dipole', 'hydrogen'],
      },
    ],
    correctOrder: ['A', 'C', 'B'],
    orderDirection: 'lowestFirst',
    explanation:
      'Því sterkari sem kraftarnir eru, því færri sameindir sleppa úr vökvanum og því lægri er gufunarþrýstingurinn. Vatn myndar flest vetnistengi og hefur lægstan gufunarþrýsting. Á milli dímetýletersameinda myndast engin vetnistengi og gufunarþrýstingur hans er hæstur.',
    hint: 'Sterkir kraftar halda sameindunum í vökvanum. Þá verður gufunarþrýstingurinn lágur.',
  },
  {
    id: 4,
    question: 'Raðaðu efnunum eftir suðumarki (lægst til hæst):',
    property: 'boilingPoint',
    compounds: [
      {
        id: 'A',
        formula: 'F₂',
        name: 'Flúor',
        molarMass: 38,
        boilingPoint: -188,
        forces: ['london'],
      },
      {
        id: 'B',
        formula: 'Cl₂',
        name: 'Klór',
        molarMass: 71,
        boilingPoint: -34,
        forces: ['london'],
      },
      {
        id: 'C',
        formula: 'Br₂',
        name: 'Bróm',
        molarMass: 160,
        boilingPoint: 59,
        forces: ['london'],
      },
      {
        id: 'D',
        formula: 'I₂',
        name: 'Joð',
        molarMass: 254,
        boilingPoint: 184,
        forces: ['london'],
      },
    ],
    correctOrder: ['A', 'B', 'C', 'D'],
    orderDirection: 'lowestFirst',
    explanation:
      'Öll efnin hafa aðeins London-krafta. Því stærri sem sameindin er og rafeindirnar fleiri, því sterkari verða þeir og því hærra er suðumarkið.',
    hint: 'Allar sameindirnar eru óskautaðar og hafa aðeins London-krafta. Hvað gerir London-krafta sterkari?',
  },
  {
    id: 5,
    question: 'Raðaðu efnunum eftir seigju (lægst til hæst):',
    property: 'viscosity',
    compounds: [
      {
        id: 'A',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'B',
        formula: 'CH₃CH₂OH',
        name: 'Etanól',
        molarMass: 46,
        boilingPoint: 78.4,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'C',
        formula: 'C₃H₅(OH)₃',
        name: 'Glýserín',
        molarMass: 92,
        boilingPoint: 290,
        forces: ['london', 'dipole', 'hydrogen'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      'Glýserín hefur þrjá OH-hópa í hverri sameind. Það myndar mörg vetnistengi og er langseigast. Vatn og etanól mynda bæði vetnistengi, en etanólsameindin er stærri og á erfiðara með að hreyfast fram hjá hinum. Etanól er því aðeins seigara en vatn.',
    hint: 'Berðu saman fjölda OH-hópa og stærð sameindanna.',
  },
  {
    id: 6,
    question: 'Raðaðu efnunum eftir suðumarki (lægst til hæst):',
    property: 'boilingPoint',
    compounds: [
      {
        id: 'A',
        formula: 'CH₃CH₂CH₂CH₃',
        name: 'n-Bútan',
        molarMass: 58,
        boilingPoint: 0,
        forces: ['london'],
      },
      {
        id: 'B',
        formula: '(CH₃)₃CH',
        name: 'Ísóbútan',
        molarMass: 58,
        boilingPoint: -12,
        forces: ['london'],
      },
    ],
    correctOrder: ['B', 'A'],
    orderDirection: 'lowestFirst',
    explanation:
      'Mólmassinn er sá sami en lögunin ólík. n-Bútan er löng keðja, svo að sameindirnar snertast á stærri fleti og London-kraftarnir verða sterkari. Ísóbútan er nær því að vera kúlulaga og snertiflöturinn er minni.',
    hint: 'Mólmassinn er sá sami en lögunin ólík. Hvernig hefur lögun sameindar áhrif á London-krafta?',
  },
  {
    id: 7,
    question: 'Raðaðu efnunum eftir suðumarki (lægst til hæst):',
    property: 'boilingPoint',
    compounds: [
      {
        id: 'A',
        formula: 'NH₃',
        name: 'Ammóníak',
        molarMass: 17,
        boilingPoint: -33,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'B',
        formula: 'PH₃',
        name: 'Fosfín',
        molarMass: 34,
        boilingPoint: -88,
        forces: ['london', 'dipole'],
      },
      {
        id: 'C',
        formula: 'AsH₃',
        name: 'Arsín',
        molarMass: 78,
        boilingPoint: -62,
        forces: ['london', 'dipole'],
      },
    ],
    correctOrder: ['B', 'C', 'A'],
    orderDirection: 'lowestFirst',
    explanation:
      'P og As eru ekki nógu rafneikvæð til að vetnistengi myndist í PH₃ og AsH₃. AsH₃ er stærri sameind en PH₃ og hefur sterkari London-krafta. NH₃ myndar vetnistengi og hefur hæsta suðumarkið, þótt sameindin sé léttust.',
    hint: 'Vetnistengi myndast aðeins þar sem H er bundið við N, O eða F. Berðu hinar sameindirnar saman eftir stærð.',
  },
  {
    id: 8,
    question: 'Raðaðu efnunum eftir yfirborðsspennu (lægst til hæst):',
    property: 'surfaceTension',
    compounds: [
      {
        id: 'A',
        formula: 'C₆H₁₄',
        name: 'Hexan',
        molarMass: 86,
        boilingPoint: 69,
        forces: ['london'],
      },
      {
        id: 'B',
        formula: 'CH₃OH',
        name: 'Metanól',
        molarMass: 32,
        boilingPoint: 65,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'C',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        forces: ['london', 'dipole', 'hydrogen'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      'Því sterkari sem kraftarnir eru, því meiri er yfirborðsspennan. Hexan hefur aðeins London-krafta. Bæði metanól og vatn mynda vetnistengi, en í vatni eru tvö H-atóm bundin við O og vetnistengin fleiri.',
    hint: 'Sterkari kraftar gefa meiri yfirborðsspennu. Hve mörg H-atóm eru bundin við O í hverri sameind?',
  },
  // Problem 9: H-bonding "non-example" - CH₄ has H but no H-bonding
  {
    id: 9,
    question: 'Raðaðu efnunum eftir suðumarki (lægst til hæst):',
    property: 'boilingPoint',
    compounds: [
      {
        id: 'A',
        formula: 'CH₄',
        name: 'Metan',
        molarMass: 16,
        boilingPoint: -161,
        forces: ['london'],
      },
      {
        id: 'B',
        formula: 'NH₃',
        name: 'Ammóníak',
        molarMass: 17,
        boilingPoint: -33,
        forces: ['london', 'dipole', 'hydrogen'],
      },
      {
        id: 'C',
        formula: 'H₂O',
        name: 'Vatn',
        molarMass: 18,
        boilingPoint: 100,
        forces: ['london', 'dipole', 'hydrogen'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      'CH₄ hefur fjögur H-atóm en engin vetnistengi, því að þau eru öll bundin við C. NH₃ og H₂O mynda vetnistengi. Þau eru sterkari í vatni, því að O er rafneikvæðara en N.',
    hint: 'Fjöldi H-atóma segir ekki til um vetnistengi. H þarf að vera bundið við N, O eða F.',
  },
  // Problem 10: Comparing similar molecules to reinforce the concept
  {
    id: 10,
    question: 'Raðaðu efnunum eftir suðumarki (lægst til hæst):',
    property: 'boilingPoint',
    compounds: [
      {
        id: 'A',
        formula: 'C₂H₆',
        name: 'Etan',
        molarMass: 30,
        boilingPoint: -89,
        forces: ['london'],
      },
      {
        id: 'B',
        formula: 'CH₃F',
        name: 'Flúormetan',
        molarMass: 34,
        boilingPoint: -78,
        forces: ['london', 'dipole'],
      },
      {
        id: 'C',
        formula: 'CH₃OH',
        name: 'Metanól',
        molarMass: 32,
        boilingPoint: 65,
        forces: ['london', 'dipole', 'hydrogen'],
      },
    ],
    correctOrder: ['A', 'B', 'C'],
    orderDirection: 'lowestFirst',
    explanation:
      'Etan er óskautuð sameind. CH₃F er skautuð sameind, en þar er H bundið við C og engin vetnistengi myndast á milli CH₃F-sameinda. Metanól hefur OH-hóp og myndar vetnistengi, svo að suðumark þess er langhæst.',
    hint: 'Við hvaða atóm er H bundið í hverri sameind? Til að mynda vetnistengi þarf H að vera bundið við N, O eða F.',
  },
];

/** The section's name: on its menu card and in its bar. */
export const LEVEL2_TITLE = '2. Raða eftir eiginleikum';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** What the less familiar properties are, under the question that asks about one. */
const MEANING: Partial<Record<RankingProblem['property'], string>> = {
  vaporPressure:
    'Gufunarþrýstingur er þrýstingur gufunnar sem er í jafnvægi við vökvann í lokuðu íláti.',
  viscosity: 'Seigja er viðnám vökva gegn því að renna. Hunang er mjög seigt.',
  surfaceTension: 'Yfirborðsspenna veldur því að yfirborð vökva hegðar sér eins og strekkt himna.',
};

/** Where the bars of measured boiling points begin and end, in °C. */
const BAR_FROM = -200;
const BAR_TO = 200;

export function Level2({ onComplete, onBack }: Level2Props) {
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(problems.length, {
    // By the alphabet: in data order the list would give the answer away.
    question: (i) =>
      `${problems[i].question} ${problems[i].compounds
        .map((c) => c.formula)
        .sort()
        .join(', ')}`,
  });
  const { index, answered, done, correctCount, total } = run;
  const [order, setOrder] = useKept<string[]>('Level2.order', []);
  const [showHint, setShowHint] = useKept('Level2.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level2.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level2.retrying', false);
  const [round, setRound] = useKept('Level2.round', 0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const problem = problems[index];
  const meaning = MEANING[problem.property];
  // The pool and the table list the compounds in a fresh order for each problem. In data
  // order the answer was the pool read top to bottom on five of the ten problems.
  const compoundsShown = useKeptMemo(
    'Level2.compoundsShown',
    () => shuffleArray(problem.compounds),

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

  // What each compound is: its molar mass and which of the three forces act between its
  // molecules, ticked under their own names. Below sm the molar mass moves into the formula's
  // cell, beside the formula and under a long one, so the five columns fit 320 px.
  const table = (
    <table className="w-full text-sm">
      <caption className="mb-1 text-left text-sm font-medium text-warm-600 phone:sr-only">
        Kraftar á milli sameindanna:
      </caption>
      <thead>
        <tr className="bg-warm-100 align-bottom">
          <th scope="col" className="p-2 phone:px-1 phone:py-1 text-left">
            Efni
          </th>
          <th scope="col" className="hidden sm:table-cell p-2 phone:py-1 text-left">
            Mólmassi
          </th>
          {FORCES.map((force) => (
            <th
              key={force.id}
              scope="col"
              className="w-px p-2 phone:px-1.5 phone:py-1 text-center text-xs leading-tight"
            >
              {force.short}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {compoundsShown.map((compound) => (
          <tr key={compound.id} className="border-t border-warm-200">
            <th scope="row" className="p-2 phone:px-1 phone:py-1 text-left font-bold">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span>{compound.formula}</span>
                <span className="sm:hidden text-xs font-normal text-warm-600 whitespace-nowrap">
                  {formatDecimal(compound.molarMass)} g/mól
                </span>
              </div>
            </th>
            <td className="hidden sm:table-cell p-2 phone:py-1 whitespace-nowrap">
              {formatDecimal(compound.molarMass)} g/mól
            </td>
            {FORCES.map((force) => {
              const acts = compound.forces.includes(force.id);
              return (
                <td key={force.id} className="p-2 phone:px-1 phone:py-1 text-center font-bold">
                  <span aria-hidden="true" style={{ color: FORCE_COLOR[force.id] }}>
                    {acts ? '✓' : ''}
                  </span>
                  <span className="sr-only">{acts ? 'já' : 'nei'}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );

  // The measured boiling points, drawn once the order is settled: they are the answer to a
  // boiling-point problem. The temperature stands beside its bar at every width: inside a
  // short bar it was clipped, and '−161 °C' read as 'C' on a phone and '1 °C' on a laptop.
  const bars = settled && problem.property === 'boilingPoint' && (
    <div className="bg-warm-50 p-4 rounded-xl border border-warm-200 phone:p-3">
      <h3 className="font-bold text-warm-800">Mæld suðumörk</h3>
      <p className="mb-2 text-xs text-warm-600">Súlurnar byrja við −200 °C.</p>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
        {problem.correctOrder.map((id) => {
          const compound = byId(id)!;
          const share = ((compound.boilingPoint - BAR_FROM) / (BAR_TO - BAR_FROM)) * 100;
          return (
            <Fragment key={id}>
              <div className="text-sm font-bold text-warm-700 whitespace-nowrap">
                {compound.formula}
              </div>
              <div aria-hidden="true" className="h-5 rounded bg-warm-200">
                <div className="h-full rounded bg-blue-500" style={{ width: `${share}%` }} />
              </div>
              <div className="text-sm font-bold text-warm-700 text-right whitespace-nowrap">
                {printDecimal(compound.boilingPoint)} °C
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
            <h2
              ref={questionRef}
              data-item-start
              className={`text-xl font-bold text-warm-800 phone:text-base ${meaning ? 'mb-1' : 'mb-4 phone:mb-2'}`}
            >
              {problem.question}
            </h2>
            {meaning && (
              <p className="mb-4 text-sm text-warm-700 phone:mb-2 phone:text-xs">{meaning}</p>
            )}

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
                  Ýttu á efni til að taka það úr röðinni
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
