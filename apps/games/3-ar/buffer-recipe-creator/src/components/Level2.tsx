import { useState } from 'react';

import { SectionBar } from '@shared/components';
import { formatDecimal, useScreenTop } from '@shared/utils';

import { BufferCapacityVisualization } from './BufferCapacityVisualization';
import FlaskComparison from './FlaskComparison';
import { IntroBox, LevelIntro } from './LevelIntro';
import { ProblemCard, StepPractice, type StepItem, type StepPracticeProps } from './StepPractice';
import { LEVEL2_PUZZLES, type Level2Puzzle } from '../data/level2-puzzles';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveBuffer } from '../engine/buffer';
import {
  RATIO_METHOD,
  RATIO_SLIP_TEXT,
  massOffText,
  massSlip,
  massSlipText,
  pairOff,
  ratioSlip,
} from '../engine/slips';

interface Level2Props {
  /** The stepped screen's own report: the count, as its result screen opens. */
  onComplete: StepPracticeProps['onComplete'];
  onBack: () => void;
}

const TITLE = 'Stig 2: Útreikningar';

const fmt = formatDecimal;
/** A signed difference the way the formulas print it: 0,20 or −0,20. */
const signed = (n: number) => (n < 0 ? `−${fmt(-n, 2)}` : fmt(n, 2));

/**
 * Stig 2: from a target pH to the grams to weigh out.
 *
 * Three steps per puzzle, each checked before the next opens
 * (`StepPractice`): which way the pH lies from pKa, the ratio
 * [Basi]/[Sýra] by Henderson-Hasselbalch, and the mass of each substance.
 * Every right answer is derived by `solveBuffer`, never stored.
 */
export default function Level2({ onComplete, onBack }: Level2Props) {
  const [intro, setIntro] = useState(true);
  // "Byrja" is pressed part-way down the page: the first puzzle opens from its top.
  useScreenTop(intro, { anyWidth: true });

  if (intro) {
    return (
      <LevelIntro
        bar={<SectionBar title={TITLE} onBack={onBack} />}
        heading="Frá pH til massa"
        onStart={() => setIntro(false)}
      >
        <p className="text-warm-700">
          Í stigi 1 stilltir þú hlutfallið með því að bæta við sameindum. Hér reiknar þú það og
          finnur hve mörg <strong>grömm</strong> þarf að vigta af hvoru efni.
        </p>
        <IntroBox heading="Henderson-Hasselbalch: pH = pKa + log([Basi]/[Sýra])">
          <p className="text-sm text-warm-800">
            Umraðað gefur jafnan hlutfallið: [Basi]/[Sýra] = 10^(pH − pKa). Ef pH er hærra en pKa er
            hlutfallið stærra en 1 og meira þarf af basa en sýru.
          </p>
        </IntroBox>
        <IntroBox heading="Skrefin þrjú:">
          <ol className="list-inside list-decimal space-y-1 text-sm text-warm-800">
            <li>
              <strong>Stefna:</strong> er markmiðs-pH hærra eða lægra en pKa?
            </li>
            <li>
              <strong>Hlutfall</strong> [Basi]/[Sýra] úr Henderson-Hasselbalch
            </li>
            <li>
              <strong>Massi</strong> hvors efnis: mól × mólmassi
            </li>
          </ol>
        </IntroBox>
      </LevelIntro>
    );
  }

  return (
    <StepPractice
      title={TITLE}
      items={LEVEL2_ITEMS}
      onComplete={onComplete}
      onBack={onBack}
      reference={
        <>
          <h3 className="mb-2 font-semibold text-warm-700">Henderson-Hasselbalch</h3>
          <div className="rounded-lg bg-warm-50 p-3 text-center">
            <p className="font-mono text-lg">
              pH = pK<sub>a</sub> + log([A⁻]/[HA])
            </p>
            <p className="mt-2 text-sm text-warm-600">
              Þar sem [A⁻] = styrkur basa og [HA] = styrkur sýru
            </p>
          </div>
        </>
      }
    />
  );
}

function buildItem(puzzle: Level2Puzzle): StepItem {
  const problem = BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId);
  if (!problem) throw new Error(`Stig 2 puzzle ${puzzle.id} points at a missing problem`);
  // Every correct answer on this screen is derived, never stored: see engine/buffer.ts.
  const solution = solveBuffer(problem);

  const diff = problem.targetPH - problem.pKa;
  const pH = fmt(problem.targetPH, 2);
  const pKa = fmt(problem.pKa, 2);
  const ratio = fmt(solution.ratio, 2);
  const totalMoles = problem.totalConcentration * problem.volume;
  const direction = Math.abs(diff) < 0.01 ? 'jafnt' : diff > 0 ? 'haerra' : 'laegra';
  const compared = { haerra: 'hærra en', laegra: 'lægra en', jafnt: 'jafnt' }[direction];
  const needs = {
    haerra: 'svo meira þarf af basa en sýru',
    laegra: 'svo meira þarf af sýru en basa',
    jafnt: 'svo jafnmikið þarf af sýru og basa',
  }[direction];
  const acidMass = fmt(solution.acidMass, 2);
  const baseMass = fmt(solution.baseMass, 2);

  return {
    key: puzzle.id,
    problem: (
      <ProblemCard
        title={problem.system}
        task={puzzle.taskIs}
        data={[
          { label: 'pKa', value: pKa },
          { label: 'Markmiðs-pH', value: pH },
          { label: 'Rúmmál', value: `${fmt(problem.volume)} L` },
          { label: 'Heildarstyrkur', value: `${fmt(problem.totalConcentration)} M` },
        ]}
        acid={{
          label: 'Sýra',
          name: problem.acidName,
          note: `M = ${fmt(problem.acidMolarMass)} g/mól`,
        }}
        base={{
          label: 'Basi',
          name: problem.baseName,
          note: `M = ${fmt(problem.baseMolarMass)} g/mól`,
        }}
      />
    ),
    steps: [
      {
        kind: 'choice',
        key: 'stefna',
        heading: 'Er markmiðs-pH hærra, jafnt eða lægra en pKa?',
        aid: (
          <p>
            pH = pKa + log([Basi]/[Sýra]). Ef pH {'>'} pKa, þá er [Basi] {'>'} [Sýra].
          </p>
        ),
        legend: 'Markmiðs-pH miðað við pKa',
        options: [
          { id: 'haerra', label: 'Hærra', note: 'pH > pKa' },
          { id: 'jafnt', label: 'Jafnt', note: 'pH = pKa' },
          { id: 'laegra', label: 'Lægra', note: 'pH < pKa' },
        ],
        correct: direction,
        wrong: `Berðu tölurnar saman: markmiðs-pH er ${pH} og pKa er ${pKa}.`,
        answer: `markmiðs-pH (${pH}) er ${compared} pKa (${pKa}).`,
        done: `Markmiðs-pH (${pH}) er ${compared} pKa (${pKa}), ${needs}.`,
        hints: puzzle.stepHints.stefna,
      },
      {
        kind: 'fields',
        key: 'hlutfall',
        heading: 'Reiknaðu [Basi]/[Sýra] hlutfallið',
        aid: (
          <>
            <p>pH = pKa + log(hlutfall), svo hlutfall = 10^(pH − pKa).</p>
            <p className="mt-1">
              Hér: hlutfall = 10^({pH} − {pKa}) = 10^({signed(diff)}).
            </p>
          </>
        ),
        fields: [
          {
            id: 'buffer-l2-ratio',
            label: 'Hlutfall [Basi]/[Sýra]',
            placeholder: 't.d. 1,25',
          },
        ],
        grade: ([value]) => {
          const right = Math.abs(value - solution.ratio) / solution.ratio <= puzzle.ratioTolerance;
          const slip = right ? null : ratioSlip(value, problem.targetPH, problem.pKa);
          return { right, reason: slip ? RATIO_SLIP_TEXT[slip] : RATIO_METHOD };
        },
        empty: 'Sláðu hlutfallið inn í reitinn, t.d. 1,25.',
        answer: `[Basi]/[Sýra] = 10^(${signed(diff)}) = ${ratio}.`,
        done: `Hlutfallið [Basi]/[Sýra] er ${ratio}.`,
        hints: puzzle.stepHints.hlutfall,
      },
      {
        kind: 'fields',
        key: 'massi',
        heading: 'Reiknaðu massa sýru og basa (í grömmum)',
        aid: (
          <>
            <p>
              Notaðu heildarstyrkinn ({fmt(problem.totalConcentration)} M) og rúmmálið (
              {fmt(problem.volume)} L) til að finna heildarmól. Skiptu síðan á milli sýru og basa
              samkvæmt hlutfallinu.
            </p>
            <p className="mt-1">massi = mól × mólmassi</p>
            {/* The molar masses again, beside the fields they are typed from: the cards
                that give them are further up than a phone's keyboard leaves on screen. */}
            <p className="mt-1">
              Mólmassi: {problem.acidName} {fmt(problem.acidMolarMass)} g/mól, {problem.baseName}{' '}
              {fmt(problem.baseMolarMass)} g/mól.
            </p>
          </>
        ),
        fields: [
          { id: 'buffer-l2-acid-mass', label: 'Sýrumassi', unit: 'g', placeholder: 't.d. 3,50' },
          { id: 'buffer-l2-base-mass', label: 'Basamassi', unit: 'g', placeholder: 't.d. 3,50' },
        ],
        grade: ([acid, base]) => {
          const off = pairOff(
            acid,
            base,
            solution.acidMass,
            solution.baseMass,
            puzzle.massTolerance
          );
          if (!off.acid && !off.base) return { right: true, reason: '' };
          const slip = massSlip(acid, base, {
            totalMoles,
            acidMoles: solution.acidMoles,
            baseMoles: solution.baseMoles,
            acidMolarMass: problem.acidMolarMass,
            baseMolarMass: problem.baseMolarMass,
          });
          return { right: false, reason: slip ? massSlipText(slip, ratio) : massOffText(off) };
        },
        empty: 'Sláðu inn báða massana í grömmum, t.d. 3,50.',
        answer: `${acidMass} g af ${problem.acidName} og ${baseMass} g af ${problem.baseName}.`,
        done: `Vigta þarf ${acidMass} g af ${problem.acidName} og ${baseMass} g af ${problem.baseName}.`,
        hints: puzzle.stepHints.massi,
      },
    ],
    solved: puzzle.explanationIs,
    worked: (
      <>
        <p className="mb-1 font-semibold">Útreikningur:</p>
        <ul className="space-y-1">
          <li>
            pH − pKa = {pH} − {pKa} = {signed(diff)}
          </li>
          <li>
            Hlutfall = 10^({signed(diff)}) = {ratio}
          </li>
          <li>
            Heildarmól = {fmt(problem.totalConcentration)} M × {fmt(problem.volume)} L ={' '}
            {fmt(totalMoles, 4)} mól
          </li>
          <li>
            Sýra: {fmt(solution.acidMoles, 4)} mól × {fmt(problem.acidMolarMass)} g/mól = {acidMass}{' '}
            g
          </li>
          <li>
            Basi: {fmt(solution.baseMoles, 4)} mól × {fmt(problem.baseMolarMass)} g/mól = {baseMass}{' '}
            g
          </li>
        </ul>
      </>
    ),
    aside: (
      <div className="space-y-4 phone:space-y-3">
        {problem.context && (
          <p className="rounded-lg border border-warm-200 bg-white p-3 text-sm text-warm-700">
            {problem.context}
          </p>
        )}
        {/* What the finished buffer is for: the same 0,01 mól of strong acid in it and in water. */}
        <FlaskComparison
          targetPH={problem.targetPH}
          pKa={problem.pKa}
          addedAcidMoles={0.01}
          addedBaseMoles={0}
          bufferConcentration={problem.totalConcentration}
        />
      </div>
    ),
    // The buffer just worked out, to try: it holds its pH against added acid and base.
    extras: (
      <BufferCapacityVisualization
        pKa={problem.pKa}
        acidConc={solution.acidConc}
        baseConc={solution.baseConc}
        totalConc={problem.totalConcentration}
        acidName={problem.acidName}
        baseName={problem.baseName}
      />
    ),
  };
}

/** The level's items, built once. Exported for the tests that grade them. */
export const LEVEL2_ITEMS: StepItem[] = LEVEL2_PUZZLES.map(buildItem);
