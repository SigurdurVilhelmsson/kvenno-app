import { InfoBox, Segments } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  Words,
  anyTask,
  blanksTask,
  choiceTask,
  type ControlProps,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';

import {
  KINDS,
  TEGUNDIR_ITEMS,
  TEGUNDIR_TITLE,
  enLine,
  kindOf,
  reasonOf,
  sortSlip,
  type Kind,
  type SortItem,
} from '../data/tegundir';
import { ThreeKinds } from './TengiMyndir';

type Said = Record<string, Kind>;
interface Sorted {
  said: Said;
}

/** The values the question is reasoned from, so none has to be remembered. */
const Values = ({ symbols }: { symbols: readonly string[] }) =>
  symbols.length === 0 ? null : (
    <p className="text-center text-sm text-warm-700" data-en-values>
      <strong>Rafneikvæðni:</strong> <Words text={enLine(symbols)} />
    </p>
  );

/** Four substances, each with its three kinds. Right only when all four are. */
function sortTask(item: SortItem, symbols: readonly string[]): Task<Sorted> {
  return {
    id: item.id,
    question: item.prompt,
    given: <Values symbols={symbols} />,
    hint: item.hint,
    empty: { said: {} },
    control: ({ entry, change, answered }: ControlProps<Sorted>) => (
      <div className="space-y-2">
        {item.substances.map(({ formula }) => (
          <Segments
            key={formula}
            label={formula}
            shortLabel
            value={entry.said[formula] ?? null}
            options={KINDS.map((kind) => ({
              ...kind,
              // The one chosen stays as it was: only what can no longer be chosen goes pale.
              disabled: answered && entry.said[formula] !== kind.value,
            }))}
            onChoose={(kind) => {
              if (!answered) change({ said: { ...entry.said, [formula]: kind } });
            }}
          />
        ))}
      </div>
    ),
    ready: ({ said }) => item.substances.every(({ formula }) => said[formula] !== undefined),
    right: ({ said }) => item.substances.every((one) => said[one.formula] === kindOf(one)),
    slip: ({ said }) => {
      const wrong = item.substances.find((one) => said[one.formula] !== kindOf(one))!;
      return sortSlip(wrong, said[wrong.formula]);
    },
    answer: item.substances
      .map(
        (one) =>
          `${one.formula} ${KINDS.find(({ value }) => value === kindOf(one))!.text.toLowerCase()}`
      )
      .join(', '),
    why: item.substances.map(reasonOf).join('\n'),
  };
}

const TASKS = TEGUNDIR_ITEMS.map((one) => {
  if (one.kind === 'sort') return anyTask(sortTask(one.item, one.symbols));
  const given = <Values symbols={one.symbols} />;
  return one.kind === 'blanks'
    ? anyTask(blanksTask(one.item, given))
    : anyTask(choiceTask(one.item, given));
});

/** Tegundir tengja: six items on the kind of a bond and how skautað it is. */
export function TegundirScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={TEGUNDIR_TITLE}
      total={TASKS.length}
      opening={(onDone) => (
        <TeachingPage
          heading="Hver fær rafeindirnar?"
          onStart={onDone}
          words={
            <>
              <p>
                Rafneikvæðni segir hve fast atóm togar í rafeindirnar í efnatengi. Munurinn á
                rafneikvæðni atómanna ræður miklu um tegund tengisins.
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Óskautað samgilt tengi:</strong> atómin deila rafeindunum jafnt, til dæmis
                  tvö eins atóm.
                </li>
                <li>
                  <strong>Skautað samgilt tengi:</strong> rafneikvæðara atómið dregur rafeindirnar
                  að sér. Það fær hlutahleðsluna δ− og hitt δ+.
                </li>
                <li>
                  <strong>Jónatengi:</strong> rafeindir færast frá málmi til málmleysingja og jónir
                  myndast.
                </li>
              </ul>
              <InfoBox kind="remember">
                Athugaðu fyrst hvort annað atómið er málmur. Tengi málms og málmleysingja er oftast
                jónatengi. Tengi tveggja málmleysingja er samgilt, og það er skautaðra eftir því sem
                munurinn á rafneikvæðni er meiri.
              </InfoBox>
            </>
          }
          beside={<ThreeKinds />}
        />
      )}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}
