import { useState } from 'react';

import { SectionBar } from '@shared/components';
import { formatDecimal, useScreenTop } from '@shared/utils';

import { BufferCapacityVisualization } from './BufferCapacityVisualization';
import { IntroBox, LevelIntro } from './LevelIntro';
import { ProblemCard, StepPractice, type StepItem, type StepPracticeProps } from './StepPractice';
import { LEVEL3_PUZZLES, type Level3Puzzle } from '../data/level3-puzzles';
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

interface Level3Props {
  /** The stepped screen's own report: the count, as its result screen opens. */
  onComplete: StepPracticeProps['onComplete'];
  onBack: () => void;
}

const TITLE = 'Stig 3: Hönnun';

const fmt = formatDecimal;
/** A signed difference the way the formulas print it: 0,20 or −0,20. */
const signed = (n: number) => (n < 0 ? `−${fmt(-n, 2)}` : fmt(n, 2));
/** Three significant figures: the precision the moles are read and typed to. */
const sig3 = (n: number) => String(Number(n.toPrecision(3))).replace('.', ',');

/** The ratio and the moles are graded within ten per cent, as they always were. */
const RATIO_TOLERANCE = 0.1;
const MOLES_TOLERANCE = 0.1;

/**
 * Stig 3: the same buffer from stock solutions, so volumes in place of masses.
 *
 * Three steps per puzzle on the stepped screen (`StepPractice`): the ratio,
 * the moles of acid and base, and the millilitres to draw of each stock.
 * Every right answer is derived by `solveStockRecipe`, never stored.
 */
export default function Level3({ onComplete, onBack }: Level3Props) {
  const [intro, setIntro] = useState(true);
  // "Byrja" is pressed part-way down the page: the first puzzle opens from its top.
  useScreenTop(intro, { anyWidth: true });

  if (intro) {
    return (
      <LevelIntro
        bar={<SectionBar title={TITLE} onBack={onBack} />}
        heading="Frá massa til rúmmála"
        onStart={() => setIntro(false)}
      >
        <p className="text-warm-700">
          Í stigi 2 reiknuðum við út <strong>massa</strong> hreinna efna (n × M). Í þessu stigi
          notum við <strong>birgðalausnir</strong> sem þegar eru leystar upp í vatni — við mælum því
          út rúmmál í stað þess að vigta.
        </p>
        <IntroBox heading="Þynningarformúlan: C₁V₁ = C₂V₂">
          <p className="text-sm text-warm-800">
            Þegar við þynnum birgðalausn (C₁) í lokalausn með styrk C₂ og rúmmál V₂, helst
            mólfjöldinn óbreyttur: n = C₁V₁ = C₂V₂. Við vitum mólfjöldann sem við þurfum (úr
            hlutfalli og heildarstyrk) og birgðastyrkinn — þannig leysum við fyrir V₁.
          </p>
        </IntroBox>
        <IntroBox heading="Skrefin þrjú:">
          <ol className="list-inside list-decimal space-y-1 text-sm text-warm-800">
            <li>
              <strong>Hlutfall</strong> [Basi]/[Sýra] úr Henderson-Hasselbalch
            </li>
            <li>
              <strong>Mólfjöldi</strong> hvors efnis úr markmiðsstyrk × lokarúmmáli
            </li>
            <li>
              <strong>Rúmmál</strong> birgðalausnar: V = n / C₁
            </li>
          </ol>
        </IntroBox>
      </LevelIntro>
    );
  }

  return (
    <StepPractice
      title={TITLE}
      items={LEVEL3_ITEMS}
      onComplete={onComplete}
      onBack={onBack}
      reference={
        <>
          <h3 className="mb-2 font-semibold text-warm-700">Lykilformúlur</h3>
          <div className="space-y-2 rounded-lg bg-warm-50 p-3 text-sm">
            <p>
              <strong>Henderson-Hasselbalch:</strong> pH = pK<sub>a</sub> + log([A⁻]/[HA])
            </p>
            <p>
              <strong>Hlutfall:</strong> [A⁻]/[HA] = 10
              <sup>
                (pH − pK<sub>a</sub>)
              </sup>
            </p>
            <p>
              <strong>Mól:</strong> n = C × V
            </p>
            <p>
              <strong>Þynning:</strong> V<sub>birgð</sub> = n / C<sub>birgð</sub>
            </p>
          </div>
        </>
      }
    />
  );
}

function buildItem(puzzle: Level3Puzzle): StepItem {
  const problem = BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId);
  if (!problem) throw new Error(`Stig 3 puzzle ${puzzle.id} points at a missing problem`);
  // Every correct answer on this screen is derived, never stored: see engine/buffer.ts.
  const recipe = solveStockRecipe(problem, puzzle);

  const diff = problem.targetPH - problem.pKa;
  const pH = fmt(problem.targetPH, 2);
  const pKa = fmt(problem.pKa, 2);
  const ratio = fmt(recipe.ratio, 2);
  const volumeMl = fmt(puzzle.targetVolume);
  const volumeL = fmt(puzzle.targetVolume / 1000);
  const conc = fmt(puzzle.targetConcentration);
  const totalMoles = fmt(recipe.totalMoles, 4);
  const acidMoles = sig3(recipe.acidMoles);
  const baseMoles = sig3(recipe.baseMoles);
  const stockAcid = fmt(puzzle.stockAcidConc);
  const stockBase = fmt(puzzle.stockBaseConc);
  const acidVolume = fmt(recipe.acidVolume, 2);
  const baseVolume = fmt(recipe.baseVolume, 2);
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
          label: 'Sýrubirgð',
          name: problem.acidName,
          note: `${stockAcid} M birgðalausn`,
        }}
        base={{
          label: 'Basabirgð',
          name: problem.baseName,
          note: `${stockBase} M birgðalausn`,
        }}
      />
    ),
    steps: [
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
            <p className="mt-1">Skipting: notaðu hlutfallið {ratio} til að skipta mólunum.</p>
          </>
        ),
        fields: [
          { id: 'buffer-l3-acid-moles', label: 'Mól sýru', unit: 'mól', placeholder: '0,0000' },
          { id: 'buffer-l3-base-moles', label: 'Mól basa', unit: 'mól', placeholder: '0,0000' },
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
              Mól sýru = {totalMoles} / (1 + {ratio}) = {acidMoles} mól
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
        heading: 'Reiknaðu rúmmál af birgðalausnum (í mL)',
        aid: (
          <>
            <p>V = n / C (rúmmál = mól / styrkur birgðalausnar).</p>
            {/* The stock strengths again, beside the fields they are typed from. */}
            <p className="mt-1">
              Sýrubirgð er {stockAcid} M, basabirgð er {stockBase} M.
            </p>
          </>
        ),
        fields: [
          { id: 'buffer-l3-acid-volume', label: 'Rúmmál sýru', unit: 'mL', placeholder: '0,00' },
          { id: 'buffer-l3-base-volume', label: 'Rúmmál basa', unit: 'mL', placeholder: '0,00' },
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
        empty: 'Sláðu inn bæði rúmmálin í mL, t.d. 25,00.',
        answer: `${acidVolume} mL af sýrubirgð og ${baseVolume} mL af basabirgð.`,
        done: `Draga þarf ${acidVolume} mL af sýrubirgð og ${baseVolume} mL af basabirgð.`,
        hints: puzzle.stepHints.rummal,
      },
    ],
    solved: puzzle.explanationIs,
    worked: (
      <>
        <p className="mb-1 font-semibold">Útreikningur:</p>
        <ul className="space-y-1">
          <li>
            Hlutfall = 10^({pH} − {pKa}) = {ratio}
          </li>
          <li>
            Heildarmól = {conc} M × {volumeL} L = {totalMoles} mól
          </li>
          <li>
            Sýra: {acidMoles} mól / {stockAcid} M = {acidVolume} mL
          </li>
          <li>
            Basi: {baseMoles} mól / {stockBase} M = {baseVolume} mL
          </li>
          <li>
            Vatn: {volumeMl} − {acidVolume} − {baseVolume} ≈ {fmt(recipe.waterVolume, 1)} mL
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
          <ol className="list-inside list-decimal space-y-1 text-sm text-warm-800">
            <li>
              Bættu <strong>{acidVolume} mL</strong> af {stockAcid} M {problem.acidName}
            </li>
            <li>
              Bættu <strong>{baseVolume} mL</strong> af {stockBase} M {problem.baseName}
            </li>
            <li>
              Fylltu upp í <strong>{volumeMl} mL</strong> með eimuðu vatni
            </li>
          </ol>
        </div>
        {/* The buffer just worked out, to try: it holds its pH against added acid and base. */}
        <BufferCapacityVisualization
          pKa={problem.pKa}
          acidConc={recipe.acidMoles / (puzzle.targetVolume / 1000)}
          baseConc={recipe.baseMoles / (puzzle.targetVolume / 1000)}
          totalConc={puzzle.targetConcentration}
          acidName={problem.acidName}
          baseName={problem.baseName}
        />
      </div>
    ),
  };
}

/** The level's items, built once. Exported for the tests that grade them. */
export const LEVEL3_ITEMS: StepItem[] = LEVEL3_PUZZLES.map(buildItem);
