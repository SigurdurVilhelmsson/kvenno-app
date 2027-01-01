import { Powers, SectionBar, Unbroken } from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal, useScreenTop } from '@shared/utils';

import { LEVEL2_ROUNDS, type Level2Puzzle } from '../data/level2-puzzles';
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
import { printedMass, printedMoles } from '../engine/worked';
import { BufferTest } from './BufferTest';
import { IntroBox, LevelIntro } from './LevelIntro';
import { ProblemCard, StepPractice, type StepItem, type StepPracticeProps } from './StepPractice';

interface Level2Props {
  /** The stepped screen's own report: the count, as its result screen opens. */
  onComplete: StepPracticeProps['onComplete'];
  onBack: () => void;
}

const TITLE = '2. Henderson-Hasselbalch-jafnan';

const fmt = formatDecimal;
/** A signed difference the way the formulas print it: 0,20 or −0,20. */
const signed = (n: number) => (n < 0 ? `−${fmt(-n, 2)}` : fmt(n, 2));

/**
 * Part 2: from a target pH to the grams to weigh out.
 *
 * Three steps per puzzle, each checked before the next opens
 * (`StepPractice`): which way the pH lies from pKa, the ratio
 * [Basi]/[Sýra] by Henderson-Hasselbalch, and the mass of each substance.
 * Every right answer is derived by `solveBuffer`, never stored.
 */
export default function Level2({ onComplete, onBack }: Level2Props) {
  const [intro, setIntro] = useKept('Level2.intro', true);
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
          Í 1. hluta fannst þú rétta blöndu með því að prófa. Hér reiknar þú hlutfallið og finnur
          svo hve mörg <strong>grömm</strong> þarf að vigta af hvoru efni.
        </p>
        <IntroBox heading="Hlutfallið: Henderson-Hasselbalch-jafnan">
          <p className="text-center font-mono text-warm-900">pH = pKa + log([Basi]/[Sýra])</p>
          <p className="mt-2 text-sm text-warm-800">
            Þegar hlutfallið er einangrað í jöfnunni fæst{' '}
            <Powers text="[Basi]/[Sýra] = 10^(pH − pKa)." /> Hornklofarnir tákna styrk. Ef pH er
            hærra en pKa er hlutfallið stærra en 1 og þá þarf meira af basa en sýru.
          </p>
        </IntroBox>
        <IntroBox heading="Mólunum skipt eftir hlutfallinu">
          <p className="text-sm text-warm-800">
            Ef hlutfallið er 1,5, þá koma 1,5 hlutar af basa á móti 1 hluta af sýru, alls 2,5
            hlutar. Af 0,10 mólum fær sýran 0,10 ÷ 2,5 = 0,040 mól og basinn afganginn, 0,060 mól.
          </p>
          <p className="mt-2 text-sm text-warm-800">
            Almennt: mól sýru = heildarmól ÷ (1 + hlutfall).
          </p>
        </IntroBox>
        <IntroBox heading="Skrefin þrjú">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-warm-800">
            <li>
              <strong>Stefna:</strong> er markmiðs-pH hærra eða lægra en pKa?
            </li>
            <li>
              <strong>Hlutfall:</strong> [Basi]/[Sýra] reiknað úr pH og pKa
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
      section="hluti-2"
      rounds={LEVEL2_ROUND_ITEMS}
      onComplete={onComplete}
      onBack={onBack}
      reference={
        <>
          <h3 className="mb-2 font-semibold text-warm-700">Henderson-Hasselbalch</h3>
          <div className="rounded-lg bg-warm-50 p-3 text-center">
            <p className="font-mono text-lg">
              pH = pK<sub>a</sub> + log([Basi]/[Sýra])
            </p>
            <p className="mt-2 text-sm text-warm-700">
              <Powers text="Hlutfallið er þá [Basi]/[Sýra] = 10^(pH − pKa)." />
            </p>
          </div>
        </>
      }
    />
  );
}

function buildItem(puzzle: Level2Puzzle): StepItem {
  const problem = BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId);
  if (!problem) throw new Error(`Part 2 puzzle ${puzzle.id} points at a missing problem`);
  // Every correct answer on this screen is derived, never stored: see engine/buffer.ts.
  const solution = solveBuffer(problem);

  // `H₂PO₄⁻ / HPO₄²⁻`: the two forms as they are in the solution.
  const [acidForm, baseForm] = problem.system.split(' / ');
  const diff = problem.targetPH - problem.pKa;
  const pH = fmt(problem.targetPH, 2);
  const pKa = fmt(problem.pKa, 2);
  const totalMoles = problem.totalConcentration * problem.volume;
  // What the page prints, each number worked from the printed one before it.
  const print = printedMoles(solution.ratio, totalMoles);
  const ratio = fmt(print.ratio, 3);
  const total = fmt(Number(totalMoles.toPrecision(6)));
  const acidMoles = fmt(print.acid, print.decimals);
  const baseMoles = fmt(print.base, print.decimals);
  const direction = Math.abs(diff) < 0.01 ? 'jafnt' : diff > 0 ? 'haerra' : 'laegra';
  const compared = { haerra: 'hærra en', laegra: 'lægra en', jafnt: 'jafnt' }[direction];
  const needs = {
    haerra: 'svo meira þarf af basa en sýru',
    laegra: 'svo meira þarf af sýru en basa',
    jafnt: 'svo jafnmikið þarf af sýru og basa',
  }[direction];
  const acidMass = fmt(printedMass(print.acid, problem.acidMolarMass), 2);
  const baseMass = fmt(printedMass(print.base, problem.baseMolarMass), 2);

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
        heading: 'Reiknaðu hlutfallið [Basi]/[Sýra]',
        aid: (
          <>
            <p>
              <Powers text="pH = pKa + log(hlutfall), svo hlutfall = 10^(pH − pKa)." />
            </p>
            <p className="mt-1">
              <Powers text={`Hér: hlutfall = 10^(${pH} − ${pKa}) = 10^(${signed(diff)}).`} />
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
              {fmt(problem.volume)} L) til að finna heildarmól. Skiptu þeim svo á milli sýru og basa
              eftir hlutfallinu.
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
          { id: 'buffer-l2-acid-mass', label: 'Massi sýru', unit: 'g', placeholder: 't.d. 3,50' },
          { id: 'buffer-l2-base-mass', label: 'Massi basa', unit: 'g', placeholder: 't.d. 3,50' },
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
        <h3 className="mb-1 font-semibold">Útreikningur</h3>
        <ul className="space-y-1">
          <li>
            pH − pKa = {pH} − {pKa} = {signed(diff)}
          </li>
          <li>
            <Powers text={`Hlutfall = 10^(${signed(diff)}) = ${ratio}`} />
          </li>
          <li>
            Heildarmól = {fmt(problem.totalConcentration)} M × {fmt(problem.volume)} L = {total} mól
          </li>
          <li>
            Mól sýru = {total} ÷ (1 + {ratio}) = {acidMoles} mól
          </li>
          <li>
            Mól basa = {total} − {acidMoles} = {baseMoles} mól
          </li>
          <li>
            Massi sýru = {acidMoles} mól × {fmt(problem.acidMolarMass)} g/mól ={' '}
            <Unbroken text={`{${acidMass} g}`} />
          </li>
          <li>
            Massi basa = {baseMoles} mól × {fmt(problem.baseMolarMass)} g/mól ={' '}
            <Unbroken text={`{${baseMass} g}`} />
          </li>
        </ul>
      </>
    ),
    aside: problem.context ? (
      <p className="rounded-lg border border-warm-200 bg-white p-3 text-sm text-warm-700">
        {problem.context}
      </p>
    ) : undefined,
    // The buffer just worked out, to try: it holds its pH against added acid and base.
    extras: (
      <BufferTest
        pKa={problem.pKa}
        acid={solution.acidConc}
        base={solution.baseConc}
        acidForm={acidForm}
        baseForm={baseForm}
      />
    ),
  };
}

/** The level's items in each round, built once. Exported for the tests that grade them. */
export const LEVEL2_ROUND_ITEMS: StepItem[][] = LEVEL2_ROUNDS.map((puzzles) =>
  puzzles.map(buildItem)
);
export const LEVEL2_ITEMS: StepItem[] = LEVEL2_ROUND_ITEMS[0];
