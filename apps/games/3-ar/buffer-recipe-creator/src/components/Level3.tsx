import { Powers, SectionBar, Unbroken } from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal, useScreenTop } from '@shared/utils';

import { LEVEL3_ROUNDS, type Level3Puzzle } from '../data/level3-puzzles';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveStockRecipe } from '../engine/buffer';
import {
  RATIO_METHOD,
  RATIO_SLIP_TEXT,
  VOLUME_SLIP_TEXT,
  molesOffText,
  molesSlip,
  molesSlipText,
  pairOff,
  ratioSlip,
  volumeOffText,
  volumeSlip,
} from '../engine/slips';
import { printedMoles, printedVolume } from '../engine/worked';
import { BufferTest } from './BufferTest';
import { IntroBox, LevelIntro } from './LevelIntro';
import { ProblemCard, StepPractice, type StepItem, type StepPracticeProps } from './StepPractice';

interface Level3Props {
  /** The stepped screen's own report: the count, as its result screen opens. */
  onComplete: StepPracticeProps['onComplete'];
  onBack: () => void;
}

const TITLE = '3. Stuðpúði úr stofnlausnum';

const fmt = formatDecimal;
/** A signed difference the way the formulas print it: 0,20 or −0,20. */
const signed = (n: number) => (n < 0 ? `−${fmt(-n, 2)}` : fmt(n, 2));

/** The ratio and the moles are graded within ten per cent, as they always were. */
const RATIO_TOLERANCE = 0.1;
const MOLES_TOLERANCE = 0.1;

/**
 * Part 3: the same buffer from stock solutions, so volumes in place of masses.
 *
 * Three steps per puzzle on the stepped screen (`StepPractice`): the ratio,
 * the moles of acid and base, and the millilitres to draw of each stock.
 * Every right answer is derived by `solveStockRecipe`, never stored.
 */
export default function Level3({ onComplete, onBack }: Level3Props) {
  const [intro, setIntro] = useKept('Level3.intro', true);
  // "Byrja" is pressed part-way down the page: the first puzzle opens from its top.
  useScreenTop(intro, { anyWidth: true });

  if (intro) {
    return (
      <LevelIntro
        bar={<SectionBar title={TITLE} onBack={onBack} />}
        heading="Frá massa til rúmmáls"
        onStart={() => setIntro(false)}
      >
        <p className="text-warm-700">
          Í 2. hluta vigtaðir þú hrein efni. Hér tekur þú efnin úr <strong>stofnlausnum</strong>,
          tilbúnum lausnum með þekktan styrk. Þess vegna reiknar þú rúmmál í stað massa.
        </p>
        <IntroBox heading="Þynning: C₁V₁ = C₂V₂">
          <p className="text-sm text-warm-800">
            Mólin eru jafnmörg fyrir og eftir þynningu, n = C₁V₁ = C₂V₂, því aðeins vatni er bætt
            við. Hér veistu hve mörg mól þarf (n) og styrk stofnlausnarinnar (C₁). Þá er rúmmálið
            sem þú tekur af henni V₁ = n ÷ C₁.
          </p>
          <p className="mt-2 text-sm text-warm-800">
            Dæmi: 0,020 mól úr 0,8 M lausn eru 0,020 ÷ 0,8 = 0,025 L, eða 25 mL.
          </p>
        </IntroBox>
        <IntroBox heading="Skrefin þrjú">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-warm-800">
            <li>
              <strong>Hlutfall:</strong> [Basi]/[Sýra] reiknað úr pH og pKa
            </li>
            <li>
              <strong>Mól:</strong> heildarmól = lokastyrkur × lokarúmmál í lítrum, skipt eftir
              hlutfallinu
            </li>
            <li>
              <strong>Rúmmál</strong> hvorrar stofnlausnar: V = n ÷ C
            </li>
          </ol>
        </IntroBox>
      </LevelIntro>
    );
  }

  return (
    <StepPractice
      title={TITLE}
      section="hluti-3"
      rounds={LEVEL3_ROUND_ITEMS}
      onComplete={onComplete}
      onBack={onBack}
      reference={
        <>
          <h3 className="mb-2 font-semibold text-warm-700">Helstu formúlur</h3>
          <div className="space-y-2 rounded-lg bg-warm-50 p-3 text-sm">
            <p>
              <strong>Henderson-Hasselbalch:</strong> pH = pK<sub>a</sub> + log([Basi]/[Sýra])
            </p>
            <p>
              <strong>Hlutfall:</strong> <Powers text="[Basi]/[Sýra] = 10^(pH − pKa)" />
            </p>
            <p>
              <strong>Mól:</strong> n = C × V
            </p>
            <p>
              <strong>Rúmmál stofnlausnar:</strong> V = n ÷ C
            </p>
          </div>
        </>
      }
    />
  );
}

function buildItem(puzzle: Level3Puzzle): StepItem {
  const problem = BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId);
  if (!problem) throw new Error(`Part 3 puzzle ${puzzle.id} points at a missing problem`);
  // Every correct answer on this screen is derived, never stored: see engine/buffer.ts.
  const recipe = solveStockRecipe(problem, puzzle);

  // `H₂PO₄⁻ / HPO₄²⁻`: the two forms as they are in the solution.
  const [acidForm, baseForm] = problem.system.split(' / ');
  const diff = problem.targetPH - problem.pKa;
  const pH = fmt(problem.targetPH, 2);
  const pKa = fmt(problem.pKa, 2);
  // What the page prints, each number worked from the printed one before it.
  const print = printedMoles(recipe.ratio, recipe.totalMoles);
  const ratio = fmt(print.ratio, 3);
  const volumeMl = fmt(puzzle.targetVolume);
  const volumeL = fmt(puzzle.targetVolume / 1000);
  const conc = fmt(puzzle.targetConcentration);
  const totalMoles = fmt(Number(recipe.totalMoles.toPrecision(6)));
  const acidMoles = fmt(print.acid, print.decimals);
  const baseMoles = fmt(print.base, print.decimals);
  const stockAcid = fmt(puzzle.stockAcidConc);
  const stockBase = fmt(puzzle.stockBaseConc);
  const acidMl = printedVolume(print.acid, puzzle.stockAcidConc);
  const baseMl = printedVolume(print.base, puzzle.stockBaseConc);
  const acidVolume = fmt(acidMl, 1);
  const baseVolume = fmt(baseMl, 1);
  const waterVolume = fmt(puzzle.targetVolume - acidMl - baseMl, 1);
  const litres = (moles: number, stock: number) => fmt(Number((moles / stock).toPrecision(4)));
  const truth = {
    totalMoles: recipe.totalMoles,
    acidMoles: recipe.acidMoles,
    baseMoles: recipe.baseMoles,
  };

  return {
    key: puzzle.id,
    problem: (
      <ProblemCard
        title={problem.system}
        task={puzzle.taskIs}
        data={[
          { label: 'pKa', value: pKa },
          { label: 'Markmiðs-pH', value: pH },
          { label: 'Lokarúmmál', value: `${volumeMl} mL` },
          { label: 'Lokastyrkur', value: `${conc} M` },
        ]}
        acid={{
          label: 'Stofnlausn sýru',
          name: problem.acidName,
          note: `${stockAcid} M`,
        }}
        base={{
          label: 'Stofnlausn basa',
          name: problem.baseName,
          note: `${stockBase} M`,
        }}
      />
    ),
    steps: [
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
            id: 'buffer-l3-ratio',
            label: 'Hlutfall [Basi]/[Sýra]',
            placeholder: 't.d. 1,25',
          },
        ],
        grade: ([value]) => {
          const right = Math.abs(value - recipe.ratio) / recipe.ratio <= RATIO_TOLERANCE;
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
        key: 'mol',
        heading: 'Reiknaðu mól af sýru og basa',
        aid: (
          <>
            <p>
              Heildarmól: n = C × V = {conc} M × {volumeL} L = {totalMoles} mól.
            </p>
            <p className="mt-1">
              Skiptu þeim á milli sýru og basa eftir hlutfallinu [Basi]/[Sýra] = {ratio}.
            </p>
          </>
        ),
        fields: [
          {
            id: 'buffer-l3-acid-moles',
            label: 'Mól sýru',
            unit: 'mól',
            placeholder: 't.d. 0,0125',
          },
          {
            id: 'buffer-l3-base-moles',
            label: 'Mól basa',
            unit: 'mól',
            placeholder: 't.d. 0,0125',
          },
        ],
        grade: ([acid, base]) => {
          const off = pairOff(acid, base, recipe.acidMoles, recipe.baseMoles, MOLES_TOLERANCE);
          if (!off.acid && !off.base) return { right: true, reason: '' };
          const slip = molesSlip(acid, base, truth);
          return {
            right: false,
            reason: slip ? molesSlipText(slip, { ratio, volumeMl, volumeL }) : molesOffText(off),
          };
        },
        empty: 'Sláðu inn mól sýru og mól basa, t.d. 0,0125.',
        answer: `${acidMoles} mól af sýru og ${baseMoles} mól af basa.`,
        worked: (
          <ul className="space-y-1">
            <li>
              Mól sýru = {totalMoles} ÷ (1 + {ratio}) = {acidMoles} mól
            </li>
            <li>
              Mól basa = {totalMoles} − {acidMoles} = {baseMoles} mól
            </li>
          </ul>
        ),
        done: `Mól sýru: ${acidMoles} mól. Mól basa: ${baseMoles} mól.`,
        hints: puzzle.stepHints.mol,
      },
      {
        kind: 'fields',
        key: 'rummal',
        heading: 'Reiknaðu rúmmál hvorrar stofnlausnar (í mL)',
        aid: (
          <>
            <p>V = n ÷ C, það er rúmmál = mól ÷ styrkur stofnlausnarinnar.</p>
            {/* The stock strengths again, beside the fields they are typed from. */}
            <p className="mt-1">
              Stofnlausn sýrunnar er {stockAcid} M og stofnlausn basans {stockBase} M.
            </p>
          </>
        ),
        fields: [
          {
            id: 'buffer-l3-acid-volume',
            label: 'Rúmmál sýru',
            unit: 'mL',
            placeholder: 't.d. 25,0',
          },
          {
            id: 'buffer-l3-base-volume',
            label: 'Rúmmál basa',
            unit: 'mL',
            placeholder: 't.d. 25,0',
          },
        ],
        grade: ([acid, base]) => {
          const off = pairOff(
            acid,
            base,
            recipe.acidVolume,
            recipe.baseVolume,
            puzzle.volumeTolerance
          );
          if (!off.acid && !off.base) return { right: true, reason: '' };
          const slip = volumeSlip(acid, base, {
            ...truth,
            stockAcidConc: puzzle.stockAcidConc,
            stockBaseConc: puzzle.stockBaseConc,
          });
          return { right: false, reason: slip ? VOLUME_SLIP_TEXT[slip] : volumeOffText(off) };
        },
        empty: 'Sláðu inn bæði rúmmálin í mL, t.d. 25,0.',
        answer: `${acidVolume} mL af stofnlausn sýrunnar og ${baseVolume} mL af stofnlausn basans.`,
        done: `Mæla þarf ${acidVolume} mL af stofnlausn sýrunnar og ${baseVolume} mL af stofnlausn basans.`,
        hints: puzzle.stepHints.rummal,
      },
    ],
    solved: puzzle.explanationIs,
    worked: (
      <>
        <h3 className="mb-1 font-semibold">Útreikningur</h3>
        <ul className="space-y-1">
          <li>
            <Powers text={`Hlutfall = 10^(${pH} − ${pKa}) = 10^(${signed(diff)}) = ${ratio}`} />
          </li>
          <li>
            Heildarmól = {conc} M × {volumeL} L = {totalMoles} mól
          </li>
          <li>
            Mól sýru = {totalMoles} ÷ (1 + {ratio}) = {acidMoles} mól
          </li>
          <li>
            Mól basa = {totalMoles} − {acidMoles} = {baseMoles} mól
          </li>
          <li>
            Rúmmál sýru = {acidMoles} mól ÷ {stockAcid} M ={' '}
            <Unbroken
              text={`{${litres(print.acid, puzzle.stockAcidConc)} L} = {${acidVolume} mL}`}
            />
          </li>
          <li>
            Rúmmál basa = {baseMoles} mól ÷ {stockBase} M ={' '}
            <Unbroken
              text={`{${litres(print.base, puzzle.stockBaseConc)} L} = {${baseVolume} mL}`}
            />
          </li>
          <li>
            Vatn = {volumeMl} − {acidVolume} − {baseVolume} = {waterVolume} mL
          </li>
        </ul>
      </>
    ),
    aside: problem.context ? (
      <p className="rounded-lg border border-warm-200 bg-white p-3 text-sm text-warm-700">
        {problem.context}
      </p>
    ) : undefined,
    extras: (
      <div className="space-y-4 phone:space-y-3">
        {/* The recipe as it would be carried out at the bench. */}
        <div className="rounded-xl border border-warm-200 bg-white p-4 phone:p-3">
          <h3 className="mb-2 font-bold text-warm-800">Uppskrift</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-warm-800">
            <li>
              Settu <strong>{acidVolume} mL</strong> af {stockAcid} M {problem.acidName}-lausn í{' '}
              {volumeMl} mL mæliflösku.
            </li>
            <li>
              Bættu <strong>{baseVolume} mL</strong> af {stockBase} M {problem.baseName}-lausn við.
            </li>
            <li>Fylltu flöskuna að strikinu með eimuðu vatni og blandaðu vel.</li>
          </ol>
        </div>
        {/* The buffer just worked out, to try: it holds its pH against added acid and base. */}
        <BufferTest
          pKa={problem.pKa}
          acid={recipe.acidMoles / (puzzle.targetVolume / 1000)}
          base={recipe.baseMoles / (puzzle.targetVolume / 1000)}
          acidForm={acidForm}
          baseForm={baseForm}
        />
      </div>
    ),
  };
}

/** The level's items in each round, built once. Exported for the tests that grade them. */
export const LEVEL3_ROUND_ITEMS: StepItem[][] = LEVEL3_ROUNDS.map((puzzles) =>
  puzzles.map(buildItem)
);
export const LEVEL3_ITEMS: StepItem[] = LEVEL3_ROUND_ITEMS[0];
