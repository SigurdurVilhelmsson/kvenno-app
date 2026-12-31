import type { ReactNode } from 'react';

import { InfoBox } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  Words,
  anyTask,
  choiceTask,
  numberTask,
  type AnyTask,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';
import { isEnterPress } from '@shared/utils';

import {
  MOLTAFLA_TITLE,
  ROW_UNREADABLE,
  TABLE_EXAMPLE,
  TABLE_PROBLEMS,
  TABLE_STEPS,
  gramsTarget,
  gramsWhy,
  limitingOptions,
  moles,
  printedMass,
  rowAnswer,
  rowReadable,
  rowRight,
  rowSlip,
  rowWhy,
  signed,
  stepQuestion,
  type TableProblem,
  type TableRow,
  type TableSpecies,
} from '../data/moltafla';

/** What fills a row: its numbers, nothing yet, or the student's own fields. */
type RowCells = (one: TableSpecies, index: number) => ReactNode;

/** The table as the class draws it: the equation over it, a substance in each column. */
function MoleTable({
  problem,
  change,
  end,
}: {
  problem: TableProblem;
  change?: RowCells;
  end?: RowCells;
}) {
  const { species } = problem;
  const rows: [string, RowCells | undefined][] = [
    ['Byrjun', (one) => moles(one.start)],
    ['Breyting', change],
    ['Lok', end],
  ];
  return (
    <table
      className="mt-3 w-full table-fixed border-collapse text-center tabular-nums text-warm-800 phone:mt-2 phone:text-sm"
      data-mole-table
    >
      <caption className="sr-only">{problem.equation}, í mólum</caption>
      <thead>
        <tr className="border-b-2 border-warm-300">
          <th
            scope="col"
            className="w-20 py-1 text-left text-sm font-semibold phone:w-15 phone:text-xs"
          >
            Mól
          </th>
          {species.map(({ formula, coeff, product }, index) => (
            <th key={formula} scope="col" className="whitespace-nowrap py-1 font-semibold">
              {/* The signs of the equation stand between the columns, as on paper. */}
              {index > 0 && (
                <span className="mr-1 font-normal text-warm-600 phone:mr-0.5">
                  {product && !species[index - 1].product ? '→' : '+'}
                </span>
              )}
              {coeff > 1 ? coeff : ''}
              {formula}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, cell]) => (
          <tr key={name} className="border-b border-warm-200">
            <th
              scope="row"
              className="py-1.5 text-left text-sm font-semibold phone:py-1 phone:text-xs"
            >
              {name}
            </th>
            {species.map((one, index) => (
              <td key={one.formula} className="px-0.5 py-1.5 phone:py-1">
                {cell ? cell(one, index) : null}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const shownChange: RowCells = (one) => signed(one);
const shownEnd: RowCells = (one) => moles(one.end);

interface Row {
  typed: readonly string[];
}

/** A row of the table filled in by the student, with the rows above it filled already. */
function rowTask(problem: TableProblem, row: TableRow): Task<Row> {
  const empty: Row = { typed: problem.species.map(() => '') };
  const name = row === 'breyting' ? 'Breyting' : 'Lok';
  return {
    id: `${problem.id}-${row}`,
    question: stepQuestion(problem, row),
    hint:
      row === 'breyting'
        ? `${problem.limiting.formula} klárast. Stuðlarnir segja hve mikið eyðist og myndast á móti því.`
        : 'Lok er það sem var í byrjun, að breytingunni viðbættri. Mínus þýðir að dregið er frá.',
    empty,
    control: ({ entry, change, answered, enter }) => {
      const fields: RowCells = (one, index) => (
        <span className="flex items-center justify-center gap-0.5">
          {row === 'breyting' && <span aria-hidden="true">{one.product ? '+' : '−'}</span>}
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            aria-label={`${name}, ${one.formula}, mól${row === 'breyting' ? (one.product ? ' sem myndast' : ' sem eyðast') : ''}`}
            value={entry.typed[index]}
            onChange={({ target }) =>
              change({ typed: entry.typed.map((was, at) => (at === index ? target.value : was)) })
            }
            onKeyDown={(event) => {
              if (isEnterPress(event)) enter();
            }}
            readOnly={answered}
            className="h-11 w-full min-w-0 max-w-20 rounded-lg border-2 border-warm-300 bg-white px-1 text-center text-base text-warm-900 focus:border-kvenno-orange focus:outline-none read-only:bg-warm-50"
          />
        </span>
      );
      return (
        <MoleTable
          problem={problem}
          change={row === 'breyting' ? fields : shownChange}
          end={row === 'lok' ? fields : undefined}
        />
      );
    },
    ready: ({ typed }) => typed.every((entry) => entry.trim() !== ''),
    ask: ({ typed }) => (rowReadable(typed) ? null : ROW_UNREADABLE),
    right: ({ typed }) => rowRight(problem, row, typed),
    slip: ({ typed }) => rowSlip(problem, row, typed),
    answer: rowAnswer(problem, row),
    why: rowWhy(problem, row),
  };
}

const tasksOf = (problem: TableProblem): AnyTask[] => [
  anyTask(
    choiceTask(
      {
        id: `${problem.id}-takmarkandi`,
        prompt: stepQuestion(problem, 'takmarkandi'),
        options: limitingOptions(problem),
        hint: 'Hugsaðu þér að annað efnið klárist. Hve mikið þarf þá af hinu, og er það til?',
      },
      <MoleTable problem={problem} />
    )
  ),
  anyTask(rowTask(problem, 'breyting')),
  anyTask(rowTask(problem, 'lok')),
  anyTask(
    numberTask(
      {
        id: `${problem.id}-gromm`,
        prompt: stepQuestion(problem, 'gromm'),
        label: `Massi ${problem.weighed.formula}`,
        unit: 'g',
        target: gramsTarget(problem),
        hint: 'Margfaldaðu mólin í neðstu línunni með mólmassanum.',
        why: gramsWhy(problem),
      },
      <>
        <MoleTable problem={problem} change={shownChange} end={shownEnd} />
        <p className="mt-2 text-sm text-warm-700">
          <Words
            text={`Mólmassi ${problem.weighed.formula}: {${printedMass(problem.weighed)} g/mól}`}
          />
        </p>
      </>
    )
  ),
];

const TASKS = TABLE_PROBLEMS.flatMap(tasksOf);
const STEPS = TABLE_STEPS.length;

const RECORD = {
  group: STEPS,
  question: (place: number) => {
    const problem = TABLE_PROBLEMS[Math.floor(place / STEPS)];
    return `${problem.equation}. ${stepQuestion(problem, TABLE_STEPS[place % STEPS])}`;
  },
};

/**
 * Byrjun, breyting, lok: a limiting reactant in the mole table the class uses. Four problems of
 * four steps each: which reactant runs out and why, the change, what is left, and the grams made.
 */
export function Moltafla(props: SectionProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <CountedSection
        {...props}
        title={MOLTAFLA_TITLE}
        total={TASKS.length}
        record={RECORD}
        opening={(onDone) => (
          <TeachingPage
            heading="Ein tafla fyrir allt hvarfið"
            onStart={onDone}
            words={
              <>
                <p>
                  Efnafræðingar telja í mólum, ekki sameindum. Taflan sýnir hve mörg mól eru af
                  hverju efni fyrir og eftir hvarfið.
                </p>
                <p>
                  Hér eru jafn mörg mól af Al og Cl₂. Til að klára 3,0 mól af Al þarf 4,5 mól af
                  Cl₂, en aðeins 3,0 eru til. Cl₂ er því takmarkandi hvarfefni.
                </p>
                <p>
                  Þegar 3,0 mól af Cl₂ eyðast, eyðast 2,0 mól af Al og 2,0 mól af AlCl₃ myndast.
                  Hlutföllin eru þau sömu og stuðlarnir: 3, 2 og 2.
                </p>
                <InfoBox kind="remember">
                  Stuðlarnir gilda um breytinguna, ekki um byrjun og lok.
                </InfoBox>
              </>
            }
            beside={
              <>
                <MoleTable problem={TABLE_EXAMPLE} change={shownChange} end={shownEnd} />
                <p className="text-sm text-warm-700">
                  Mínus þýðir að efnið eyðist og plús að það myndast.
                </p>
              </>
            }
          />
        )}
      >
        {(run) => (
          <OneTask
            run={run}
            task={TASKS[run.index]}
            above={`Dæmi ${Math.floor(run.index / STEPS) + 1} af ${TABLE_PROBLEMS.length} · Skref ${(run.index % STEPS) + 1} af ${STEPS}`}
          />
        )}
      </CountedSection>
    </div>
  );
}
