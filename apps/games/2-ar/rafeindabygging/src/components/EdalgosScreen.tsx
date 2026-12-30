import { InfoBox, OptionList } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  anyTask,
  choiceTask,
  type ControlProps,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';

import {
  EDALGOS_ITEMS,
  EDALGOS_TITLE,
  ROW,
  labelOf,
  matchSlip,
  rightIons,
  type MatchItem,
} from '../data/edalgos';

interface Ions {
  picked: readonly string[];
}
const NONE: Ions = { picked: [] };

/** Every ion that fits, as tick boxes. Right only when all of them and no other are ticked. */
function matchTask(item: MatchItem): Task<Ions> {
  const right = rightIons(item).map(labelOf);
  return {
    id: item.id,
    question: item.prompt,
    hint: item.hint,
    empty: NONE,
    control: ({ entry, change, answered }: ControlProps<Ions>) => (
      <OptionList
        multiple
        centered
        label={item.prompt}
        className="grid grid-cols-3 gap-2"
        options={item.ions.map((ion) => ({ id: labelOf(ion), label: labelOf(ion) }))}
        selected={new Set(entry.picked)}
        onSelect={(label) =>
          change({
            picked: entry.picked.includes(label)
              ? entry.picked.filter((other) => other !== label)
              : [...entry.picked, label],
          })
        }
        disabled={answered}
      />
    ),
    ready: ({ picked }) => picked.length > 0,
    right: ({ picked }) =>
      picked.length === right.length && right.every((label) => picked.includes(label)),
    slip: ({ picked }) => matchSlip(item, picked),
    answer: right.join(', ').replace(/, ([^,]+)$/, ' og $1'),
    why: item.why,
  };
}

const TASKS = EDALGOS_ITEMS.map((one) =>
  one.kind === 'match' ? anyTask(matchTask(one.item)) : anyTask(choiceTask(one.item))
);

/** Five particles with the same ten electrons and five different nuclei. */
function TenElectrons() {
  return (
    <figure className="rounded-lg border border-warm-200 p-3 text-center text-sm text-warm-700 phone:p-2">
      <table className="mx-auto w-full max-w-sm text-center text-warm-800">
        <thead>
          <tr className="border-b border-warm-300">
            <th scope="col" className="py-1.5">
              Eind
            </th>
            <th scope="col">Róteindir</th>
            <th scope="col">Rafeindir</th>
          </tr>
        </thead>
        <tbody>
          {ROW.map(({ label, z, electrons }) => (
            <tr key={label} className={label === 'Ne' ? 'bg-teal-50 font-semibold' : undefined}>
              <th scope="row" className="py-1.5 font-semibold phone:py-1">
                {label}
              </th>
              <td>{z}</td>
              <td>{electrons}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-2">Allar hafa rafeindaskipanina 1s² 2s² 2p⁶.</figcaption>
    </figure>
  );
}

/**
 * Jónir og eðalgös: seven items on which ions share a noble gas's rafeindaskipan, and which do not.
 */
export function EdalgosScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={EDALGOS_TITLE}
      total={TASKS.length}
      opening={(onDone) => (
        <TeachingPage
          heading="Jónir með rafeindaskipan eðalgass"
          onStart={onDone}
          words={
            <>
              <p>
                Eðalgös hafa fullt ysta hvolf og eru mjög stöðug. Atóm í aðalflokkum missa eða fá
                oft rafeindir þar til þau hafa sömu rafeindaskipan og næsta eðalgas.
              </p>
              <p>
                Málmar missa rafeindir og fá skipan eðalgassins á undan sér. Málmleysingjar fá
                rafeindir og enda á skipan eðalgassins á eftir sér.
              </p>
              <InfoBox kind="remember">
                Fjöldi rafeinda = sætistala − hleðsla jónarinnar. Í O²⁻ eru þær{' '}
                <span className="whitespace-nowrap">8 + 2 = 10</span>.
              </InfoBox>
              <p>
                Margir hliðarmálmar ná ekki skipan eðalgass, því þeir halda rafeindum í
                d-undirhvolfi.
              </p>
            </>
          }
          beside={<TenElectrons />}
        />
      )}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}
