import { InfoBox, LabField, OptionList } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  Words,
  anyTask,
  type ControlProps,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';
import { SmallMolecule } from '@shared/components/Shaded';
import { useKeptMemo } from '@shared/hooks';
import { shuffleArray } from '@shared/utils';

import {
  FLEST_PROBLEMS,
  FLEST_TITLE,
  atomsAsked,
  judgeSample,
  mostAtoms,
  slipText,
  working,
  type FlestProblem,
} from '../data/flestAtom';

interface Entry {
  picked: string | null;
  typed: string;
}
const NOTHING: Entry = { picked: null, typed: '' };

function taskOf(problem: FlestProblem): Task<Entry> {
  const most = mostAtoms(problem);
  const atoms = atomsAsked(problem);
  return {
    id: problem.id,
    question: problem.prompt,
    given:
      problem.facts.length > 0 ? (
        <ul className="mt-2 space-y-0.5 text-sm text-warm-700 phone:mt-1" data-facts>
          {problem.facts.map((fact) => (
            <li key={fact}>
              <Words text={fact} />
            </li>
          ))}
        </ul>
      ) : undefined,
    hint: `Finndu mól af efninu í hverju sýni og margfaldaðu með fjölda ${atoms}a í formúlunni.`,
    empty: NOTHING,
    control: (props) => <Samples key={problem.id} problem={problem} {...props} />,
    ready: ({ picked, typed }) => picked !== null && typed.trim() !== '',
    ask({ picked, typed }) {
      const verdict = judgeSample(problem, picked!, typed);
      return verdict.ask ? verdict.hint : null;
    },
    right: ({ picked, typed }) => picked === most.id && judgeSample(problem, most.id, typed).right,
    slip: ({ picked, typed }) => slipText(problem, picked!, typed),
    answer: most.given,
    why: problem.samples.map(working).join('\n'),
  };
}

const TASKS = FLEST_PROBLEMS.map((problem) => anyTask(taskOf(problem)));

/** The four samples, and under them the number that shows why the picked one was picked. */
function Samples({
  problem,
  entry,
  change,
  answered,
  enter,
}: { problem: FlestProblem } & ControlProps<Entry>) {
  const samples = useKeptMemo('Samples.samples', () => shuffleArray([...problem.samples]), [
    problem,
  ]);
  return (
    <div className="space-y-3 phone:space-y-2">
      <OptionList
        label={problem.prompt}
        className="grid grid-cols-2 gap-2"
        options={samples.map(({ id, given }) => ({ id, label: given }))}
        selected={entry.picked}
        onSelect={(picked) => change({ picked })}
        disabled={answered}
      />
      <LabField
        label={`Mól af ${atomsAsked(problem)}um í sýninu sem þú valdir`}
        unit="mól"
        value={entry.typed}
        onChange={(typed) => change({ typed })}
        onEnter={enter}
        disabled={answered}
      />
    </div>
  );
}

/** Two samples side by side: fewer moles of the one, and still more atoms. */
function Example() {
  return (
    <div className="grid grid-cols-2 gap-3 phone:gap-2" data-flest-example>
      {(
        [
          { name: 'O2', formula: 'O₂', moles: '1,5', atoms: 2, total: '3,0' },
          { name: 'CH4', formula: 'CH₄', moles: '1,0', atoms: 5, total: '5,0' },
        ] as const
      ).map(({ name, formula, moles, atoms, total }) => (
        <div
          key={name}
          className="rounded-lg border border-warm-200 p-3 text-center text-sm text-warm-700 phone:p-2"
        >
          <p className="text-base font-semibold text-warm-800">
            {moles} mól af {formula}
          </p>
          <svg
            viewBox="-14 -11 28 22"
            role="img"
            aria-label={`Ein sameind af ${formula}, ${atoms} atóm`}
            className="mx-auto my-2 block h-20 w-auto phone:h-16"
          >
            <SmallMolecule name={name} />
          </svg>
          <p>{atoms} atóm í hverri sameind</p>
          <p className="mt-1 font-semibold text-warm-800">
            <span className="whitespace-nowrap">
              {moles} × {atoms} = {total}
            </span>{' '}
            mól af atómum
          </p>
        </div>
      ))}
    </div>
  );
}

/**
 * Hvar eru flest atóm?: eight comparisons of four samples. Picking is not enough: the moles of
 * atoms in the picked sample are typed too, so a guess among four does not count as knowing.
 */
export function FlestAtom(props: SectionProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <CountedSection
        {...props}
        title={FLEST_TITLE}
        total={TASKS.length}
        opening={(onDone) => (
          <TeachingPage
            heading="Mól af efni og mól af atómum"
            onStart={onDone}
            words={
              <>
                <p>
                  Eitt mól af sameindum er alltaf jafn margar sameindir. Atómin eru samt ekki jafn
                  mörg, því sameindirnar eru misstórar.
                </p>
                <p>
                  Hér eru færri mól af metani en af súrefni, en samt eru fleiri atóm í metaninu.
                </p>
                <InfoBox kind="remember">
                  Finndu fyrst mól af efninu. Margfaldaðu svo með fjölda atóma í formúlunni.
                </InfoBox>
              </>
            }
            beside={<Example />}
          />
        )}
      >
        {(run) => <OneTask run={run} task={TASKS[run.index]} />}
      </CountedSection>
    </div>
  );
}
