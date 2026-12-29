import { InfoBox, OptionList } from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import {
  anyTask,
  CountedSection,
  OneTask,
  TeachingPage,
  Words,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';
import { groupsAt } from '@shared/engine/chirality';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

import {
  countSlip,
  countWhy,
  GROUP_COUNTS,
  GROUP_HINT,
  GROUP_ITEMS,
  groupsInWords,
  HOPAR_TITLE,
  rightCount,
  type GroupItem,
} from '../data/hopar';
import { GroupBoxes } from './GroupBoxes';

interface Count {
  count: number | null;
}
const NOTHING: Count = { count: null };
const QUESTION = 'Hve margir ólíkir hópar eru á merkta kolefninu?';

function groupTask(item: GroupItem): Task<Count> {
  const mol = parseSmiles(item.smiles);
  const { name } = nameMolecule(mol);
  const right = rightCount(item);
  return {
    id: item.id,
    question: QUESTION,
    given: (
      <figure className="mt-2" data-molecule>
        <LineView mol={mol} label={`${name}, eitt kolefni er merkt`} parent={[item.carbon]} />
        <figcaption className="text-center text-xs text-warm-600">
          <Words text={name} />
        </figcaption>
      </figure>
    ),
    hint: GROUP_HINT,
    empty: NOTHING,
    control: ({ entry, change, answered, out }) => (
      <>
        <OptionList
          label={QUESTION}
          className="grid grid-cols-3 gap-2"
          centered
          large
          options={GROUP_COUNTS.map((count) => ({ id: String(count), label: count }))}
          selected={entry.count === null ? null : String(entry.count)}
          onSelect={(id) => change({ count: Number(id) })}
          disabled={answered}
        />
        <GroupBoxes groups={out ? groupsAt(mol, item.carbon) : null} />
      </>
    ),
    ready: ({ count }) => count !== null,
    right: ({ count }) => count === right,
    slip: ({ count }) => countSlip(item, count!),
    answer: `${right}. Á kolefninu eru ${groupsInWords(item)}.`,
    why: countWhy(item),
  };
}

const TASKS = GROUP_ITEMS.map((item) => anyTask(groupTask(item)));

/** Fjórir ólíkir hópar: how far out two groups have to be compared, in a chain and in a ring. */
export function HoparScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={HOPAR_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

const EXAMPLE = parseSmiles('CCCC(Cl)CCCC');
const EXAMPLE_CARBON = 3;

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Hópur nær alla leið út á enda"
      onStart={onStart}
      words={
        <>
          <p>
            Kolefni með fjögur eintengi ber fjóra hópa. Hópur er allt sem hangir á einu tenginu,
            hvort sem það er eitt atóm eða löng keðja. Vetni telst líka hópur, þótt það sé ekki
            teiknað.
          </p>
          <p>
            Tveir hópar eru eins ef þeir eru eins alla leið út á enda. Byrjaðu næst kolefninu og
            berðu þá saman, atóm fyrir atóm, þar til þeir verða ólíkir.
          </p>
          <InfoBox kind="remember">
            Kolefni í hring ber tvo hópa sem liggja um hringinn, hvor í sína átt. Þeir eru eins ef
            leiðin er eins í báðar áttir.
          </InfoBox>
        </>
      }
      beside={
        <InfoBox heading="Dæmi: 4-klóroktan">
          <LineView mol={EXAMPLE} label="4-klóroktan" parent={[EXAMPLE_CARBON]} compact />
          <GroupBoxes groups={groupsAt(EXAMPLE, EXAMPLE_CARBON)} />
          <p className="mt-2 text-sm text-warm-700">
            Keðjurnar tvær eru eins fyrstu tvö kolefnin. Önnur endar á þriðja kolefninu en hin
            heldur áfram, svo að hóparnir eru ólíkir.
          </p>
        </InfoBox>
      }
    />
  );
}
