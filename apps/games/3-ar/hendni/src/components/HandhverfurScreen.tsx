import { InfoBox, OptionList, PredictionStep } from '@shared/components';
import { FischerView, fischerInWords } from '@shared/components/LineDrawing';
import {
  anyTask,
  choiceTask,
  CountedSection,
  OneTask,
  TeachingPage,
  Words,
  type ControlProps,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';
import type { Relation } from '@shared/engine/chirality';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import {
  DRUG_PREDICTION,
  HANDHVERFUR_TITLE,
  PAIR_ITEMS,
  pairHint,
  pairSlip,
  RELATION_WORDS,
  relationIn,
  USE_ITEMS,
  type PairItem,
  type TetraPairItem,
} from '../data/handhverfur';
import { bestPosition, matching } from '../engine/tetra';
import { DrugPicture } from './DrugPicture';
import { TetraPair, TurnButtons, useTurning } from './TetraPair';

interface Picked {
  picked: Relation | null;
}
const NOTHING: Picked = { picked: null };
const QUESTION = 'Sama sameindin, handhverfur eða hvorugt?';
const RELATIONS: readonly Relation[] = ['same', 'mirror', 'other'];

function pairTask(item: PairItem): Task<Picked> {
  const right = relationIn(item);
  return {
    id: item.id,
    question: QUESTION,
    given: 'one' in item ? undefined : <Drawings item={item} />,
    hint: pairHint(item),
    empty: NOTHING,
    control: (props) => (
      <>
        {'one' in item && <Models key={item.id} item={item} out={props.out} />}
        <Relations {...props} />
      </>
    ),
    ready: ({ picked }) => picked !== null,
    right: ({ picked }) => picked === right,
    slip: ({ picked }) => pairSlip(item, picked!),
    answer: `${RELATION_WORDS[right]}.`,
    why: item.why,
  };
}

function Relations({ entry, change, answered }: ControlProps<Picked>) {
  return (
    <OptionList
      label={QUESTION}
      className="mt-2 grid grid-cols-3 gap-2 phone:gap-1.5"
      optionClassName="phone:px-1"
      centered
      options={RELATIONS.map((id) => ({ id, label: RELATION_WORDS[id] }))}
      selected={entry.picked}
      onSelect={(picked) => change({ picked: picked as Relation })}
      disabled={answered}
    />
  );
}

/** Two models. The student turns the one on the right; the answer shows it as near as it comes. */
function Models({ item, out }: { item: TetraPairItem; out: boolean }) {
  const turning = useTurning(item.other);
  const shown = out ? bestPosition(item.one, item.other) : turning;
  return (
    <TetraPair
      one={item.one}
      other={shown}
      captions={['Fyrri', 'Seinni']}
      matched={out ? matching(item.one, bestPosition(item.one, item.other)) : undefined}
      below={[null, out ? null : <TurnButtons key="turn" turning={turning} />]}
    />
  );
}

function Drawings({ item }: { item: Exclude<PairItem, TetraPairItem> }) {
  const captions = item.captions ?? ['Fyrri', 'Seinni'];
  return (
    <div className="mx-auto mt-2 grid max-w-md grid-cols-2" data-drawings>
      {item.drawings.map((drawing, index) => (
        <figure key={index}>
          <FischerView drawing={drawing} label={`${captions[index]}. ${fischerInWords(drawing)}`} />
          <figcaption className="text-center text-xs text-warm-600">{captions[index]}</figcaption>
        </figure>
      ))}
    </div>
  );
}

const TASKS = [
  ...PAIR_ITEMS.map((item) => anyTask(pairTask(item))),
  ...USE_ITEMS.map((item) => anyTask(choiceTask(item))),
];

/** Handhverfur: whether two pictures show one molecule, its mirror image or something else. */
export function HandhverfurScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={HANDHVERFUR_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

function Opening({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useKept('Opening.page', 0);
  const topRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  return (
    <div ref={topRef}>
      {page === 0 ? (
        <PredictionStep
          setup={<p className="text-sm text-warm-700">{DRUG_PREDICTION.setup}</p>}
          question={DRUG_PREDICTION.question}
          options={DRUG_PREDICTION.options}
          outcome={DRUG_PREDICTION.outcome}
          explanation={DRUG_PREDICTION.explanation}
          onDone={() => setPage(1)}
        >
          <DrugPicture />
        </PredictionStep>
      ) : (
        <Teaching onStart={onDone} />
      )}
    </div>
  );
}

const SAME_AND_NOT: readonly (readonly [string, string])[] = [
  ['Atóm og tengi', 'eins'],
  ['Suðumark, leysni og eðlismassi', 'eins'],
  ['Skautað ljós', 'snýst í gagnstæðar áttir'],
  ['Hvörf við aðrar hendnar sameindir', 'ólík'],
];

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Sama sameindin eða handhverfa?"
      onStart={onStart}
      words={
        <>
          <p>
            Tvær teikningar geta litið ólíkt út og sýnt samt sömu sameindina, bara í annarri stöðu.
            Skoðaðu hópana á hendnimiðjunni til að greina á milli.
          </p>
          <InfoBox kind="remember">
            Skiptu á tveimur hópum á hendnimiðju og þú færð handhverfuna. Skiptu aftur á tveimur og
            þú ert aftur með sömu sameindina.
          </InfoBox>
          <p>
            Séu hendnimiðjurnar fleiri en ein þarf að snúa þeim öllum við til að fá handhverfuna. Ef
            aðeins sumum er snúið við verður til önnur sameind, sem er ekki spegilmynd hinnar.
          </p>
        </>
      }
      beside={
        <InfoBox heading="Handhverfur bornar saman">
          <table className="w-full text-left text-sm">
            <tbody>
              {SAME_AND_NOT.map(([what, how]) => (
                <tr key={what} className="border-t border-warm-200 align-top first:border-0">
                  <th scope="row" className="py-1.5 pr-3 font-semibold text-warm-800">
                    <Words text={what} />
                  </th>
                  <td className="py-1.5">{how}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-xs text-warm-600">
            Skautað ljós sveiflast í einum fleti. Lausn af hendnu efni snýr þeim fleti.
          </p>
        </InfoBox>
      }
    />
  );
}
