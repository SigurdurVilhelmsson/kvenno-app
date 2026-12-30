import { InfoBox } from '@shared/components';
import {
  anyTask,
  choiceTask,
  CountedSection,
  OneTask,
  TeachingPage,
  type AnyTask,
  type SectionProps,
} from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';

import { DOUBLE_ITEMS, MALTOSE, TASTE, TVISYKRUR_TITLE } from '../data/tvisykrur';
import { bondName } from '../engine/sugar';
import { bondTask, DoubleFigure, openTask } from './tasks';

const taskOf = (item: (typeof DOUBLE_ITEMS)[number]): AnyTask => {
  if (item.kind === 'bond') return anyTask(bondTask(item));
  if (item.kind === 'open') return anyTask(openTask(item));
  return anyTask(
    choiceTask(
      item.choice,
      item.sugar ? (
        <div className="mt-2">
          <DoubleFigure sugar={item.sugar} />
        </div>
      ) : item.taste ? (
        <Taste />
      ) : undefined
    )
  );
};
const TASKS = DOUBLE_ITEMS.map(taskOf);

/** Tvísykrur: the bond between two rings, and which of them can still open. */
export function TvisykrurScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={TVISYKRUR_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

/** How sweet three sugars are, with súkrósi as 1. */
function Taste() {
  return (
    <table className="mt-2 w-full max-w-xs text-left text-sm">
      <caption className="text-left text-xs text-warm-600">Sætleiki, súkrósi er 1</caption>
      <tbody>
        {TASTE.map(({ name, sweet }) => (
          <tr key={name} className="border-t border-warm-200">
            <th scope="row" className="py-1 font-semibold text-warm-800">
              {name}
            </th>
            <td className="py-1 text-right tabular-nums">{formatDecimal(sweet, 2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Tveir hringir tengjast"
      onStart={onStart}
      words={
        <>
          <p>
            Nýi OH-hópurinn á öðrum hringnum hvarfast við OH-hóp á hinum. Vatn losnar og súrefni
            verður eftir á milli hringanna og tengir þá. Það tengi heitir{' '}
            <strong>glýkósíðtengi</strong>.
          </p>
          <InfoBox heading="Nafnið á tenginu">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Gríski stafurinn segir hvert tengið fer frá kolefni 1: niður í <strong>α</strong> og
                upp í <strong>β</strong>.
              </li>
              <li>Tölurnar segja hvaða tvö kolefni tengjast.</li>
            </ul>
          </InfoBox>
          <InfoBox heading="Getur hringur opnast aftur?">
            <p>
              Aðeins ef OH-hópur er enn á kolefninu sem bar C=O. Þá kemur aldehýðið aftur fram og
              það afoxar Cu²⁺ í Benedictsprófi. Slík sykra er <strong>afoxandi</strong>.
            </p>
          </InfoBox>
        </>
      }
      beside={
        <InfoBox heading="Dæmi: maltósi, úr tveimur glúkósum">
          <DoubleFigure sugar={MALTOSE} ends />
          <p className="mt-2">
            Tengið fer niður frá kolefni 1 og að kolefni 4 í næsta hring. Það heitir{' '}
            <strong className="whitespace-nowrap">{bondName(MALTOSE)}</strong>. Í hægri hringnum er
            OH enn á kolefni 1, svo að hann getur opnast.
          </p>
        </InfoBox>
      }
    />
  );
}
