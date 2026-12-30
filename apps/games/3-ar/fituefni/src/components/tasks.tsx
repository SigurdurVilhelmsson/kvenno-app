import { type ReactNode } from 'react';

import { OptionList } from '@shared/components';
import {
  choiceTask,
  numberTask,
  type AnyTask,
  type ControlProps,
  anyTask,
  type Task,
} from '@shared/components/Sections';
import { useKeptMemo } from '@shared/hooks';
import { shuffleArray } from '@shared/utils';

import { LAURIC, OLEIC, PALMITIC, STEARIC } from '../data/acids';
import {
  MIXED_ACIDS,
  MIXTURES,
  NO_READING,
  READ_HINT,
  READ_QUESTION,
  READ_ROWS,
  readingInWords,
  readingSlip,
  wrongReadings,
  type AskItem,
  type PickItem,
  type Reading,
  type ReadItem,
} from '../data/fitusyrur';
import {
  CLASS_HINT,
  CLASS_IDS,
  CLASS_QUESTION,
  CLASSES,
  classSlip,
  PARTICLES,
  type AskClassItem,
  type ClassId,
  type ClassItem,
} from '../data/flokkar';
import type { AskSoapItem, Given, PictureItem, TypedItem } from '../data/sapa';
import {
  ESTER_BONDS,
  marksRight,
  markSlip,
  NO_PARTS,
  PARTS_HINT,
  PARTS_NOTE,
  PARTS_QUESTION,
  PARTS_ROWS,
  partsInWords,
  partsSlip,
  wrongParts,
  type AskFatItem,
  type MarkItem,
  type Parts,
  type PartsItem,
} from '../data/thriglyserid';
import type { FattyAcid } from '../engine/fat';
import { AnswerRows } from './AnswerRows';
import { AcidView, acidInWords, FatView, WaxView } from './ChainView';
import { EsterMarks } from './EsterMarks';
import { SoapDrop, type Around } from './pictures';
import { SteroidView } from './SteroidView';

/** A drawn acid with its name under it. */
export function AcidFigure({
  acid,
  step,
  flip,
  name = acid.name,
}: {
  acid: FattyAcid;
  step?: number;
  flip?: boolean;
  name?: ReactNode;
}) {
  return (
    <figure className="flex min-w-0 flex-col justify-end">
      <AcidView
        acid={acid}
        step={step}
        flip={flip}
        label={`${acid.name[0].toUpperCase()}${acid.name.slice(1)}. ${acidInWords(acid)}`}
      />
      <figcaption className="text-center text-xs text-warm-600">{name}</figcaption>
    </figure>
  );
}

/** Each class of fat as it is drawn, in the lesson and in the questions. */
export const CLASS_PICTURES: Record<ClassItem['picture'], ReactNode> = {
  hvalvax: <WaxView />,
  lesitin: <FatView acids={[PALMITIC, OLEIC]} head />,
  fita: <FatView acids={[OLEIC, LAURIC, STEARIC]} />,
  progesteron: <SteroidView steroid={{ name: 'prógesterón', on17: 'COCH₃' }} />,
  testosteron: <SteroidView steroid={{ name: 'testósterón', on17: 'OH' }} />,
};

/** A drawn acid to be read: its kind, its carbons and its omega number. */
export const readTask = (item: ReadItem): Task<Reading> => ({
  id: item.id,
  question: READ_QUESTION,
  hint: READ_HINT,
  empty: NO_READING,
  control: ({ entry, change, answered, out }) => (
    <>
      <AcidView acid={item.acid} flip={item.flip} numbered={out} />
      <div className="mx-auto mt-3 max-w-lg phone:mt-2">
        <AnswerRows
          rows={READ_ROWS}
          entry={entry}
          onSelect={(key, option) => change({ [key]: option })}
          disabled={answered}
        />
      </div>
    </>
  ),
  ready: (entry) => Object.values(entry).every((part) => part !== null),
  right: (entry) => wrongReadings(item.acid, entry).length === 0,
  slip: (entry) => readingSlip(item.acid, entry),
  answer: readingInWords(item.acid),
  why: item.why,
});

interface Picked {
  picked: string | null;
}
const NOTHING: Picked = { picked: null };

/** One acid to be picked out of drawings. Their names come with the answer. */
export const pickTask = (item: PickItem): Task<Picked> => ({
  id: item.id,
  question: item.question,
  hint: item.hint,
  empty: NOTHING,
  control: (props) => <Acids key={item.id} item={item} {...props} />,
  ready: ({ picked }) => picked !== null,
  right: ({ picked }) => picked === item.answer.id,
  slip: () => item.slip,
  answer: item.answer.name,
  why: item.why,
});

function Acids({ item, entry, change, answered, out }: { item: PickItem } & ControlProps<Picked>) {
  const order = useKeptMemo('Acids.order', () => shuffleArray([...item.options]), [item]);
  return (
    <OptionList
      label={item.question}
      className="sm:grid-cols-3 lg:grid-cols-1"
      centered
      options={order.map(({ acid, flip }) => ({
        id: acid.id,
        label: (
          <>
            <AcidView acid={acid} flip={flip} step={12.5} numbered={out && item.counted} />
            {out && <span className="block text-xs text-warm-600">{acid.name}</span>}
          </>
        ),
      }))}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  );
}

/** A fat to be taken apart by eye. */
export const partsTask = (item: PartsItem): Task<Parts> => ({
  id: item.id,
  question: PARTS_QUESTION,
  given: <p className="mt-1 text-sm text-warm-700">{PARTS_NOTE}</p>,
  hint: PARTS_HINT,
  empty: NO_PARTS,
  control: ({ entry, change, answered }) => (
    <>
      <FatView acids={item.fat} />
      <div className="mx-auto mt-3 max-w-2xl phone:mt-2">
        <AnswerRows
          rows={PARTS_ROWS}
          entry={entry}
          onSelect={(key, option) => change({ [key]: option })}
          disabled={answered}
        />
      </div>
    </>
  ),
  ready: (entry) => Object.values(entry).every((part) => part !== null),
  right: (entry) => wrongParts(item.fat, entry) === 0,
  slip: (entry) => partsSlip(item.fat, entry),
  answer: partsInWords(item.fat),
  why: item.why,
});

interface Marks {
  marked: readonly string[];
}
const NO_MARKS: Marks = { marked: [] };

/** The bonds made as a fat is made, marked on the drawing. */
export const markTask = (item: MarkItem): Task<Marks> => ({
  id: item.id,
  question: item.question,
  hint: item.hint,
  empty: NO_MARKS,
  control: ({ entry: { marked }, change, answered, out }) => (
    <EsterMarks
      marked={out ? [] : marked}
      settled={out ? ESTER_BONDS : []}
      onTap={
        answered
          ? undefined
          : (bond) =>
              change({
                marked: marked.includes(bond)
                  ? marked.filter((other) => other !== bond)
                  : [...marked, bond],
              })
      }
    />
  ),
  ready: ({ marked }) => marked.length > 0,
  right: ({ marked }) => marksRight(marked),
  slip: ({ marked }) => markSlip(marked),
  answer: item.answer,
  why: item.why,
});

/** A drawing to be put in one of the four classes. */
export const classTask = (item: ClassItem): Task<Picked> => ({
  id: item.id,
  question: CLASS_QUESTION,
  given: <div className="mt-2">{CLASS_PICTURES[item.picture]}</div>,
  hint: CLASS_HINT,
  empty: NOTHING,
  control: ({ entry, change, answered }) => (
    <OptionList
      label={CLASS_QUESTION}
      className="grid-cols-2"
      centered
      options={CLASS_IDS.map((id) => ({ id, label: CLASSES[id].name }))}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  ),
  ready: ({ picked }) => picked !== null,
  right: ({ picked }) => picked === item.answer,
  slip: ({ picked }) => classSlip(picked as ClassId),
  answer: CLASSES[item.answer].name,
  why: item.why,
});

function GivenTable({ rows }: Given) {
  return (
    <table className="mx-auto mt-2 w-full max-w-md text-sm" data-given>
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name} className="border-t border-warm-200 first:border-0">
            <th scope="row" className="py-1 pr-3 text-left font-semibold text-warm-700">
              {name}
            </th>
            <td className="py-1 text-right font-semibold text-warm-900 tabular-nums">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export const typedTask = (item: TypedItem) =>
  numberTask(item.number, <GivenTable rows={item.given.rows} />);

/** Three ways soap could stand round a drop of fat. */
export const pictureTask = (item: PictureItem): Task<Picked> => ({
  id: item.id,
  question: item.question,
  hint: item.hint,
  empty: NOTHING,
  control: (props) => <Drops key={item.id} item={item} {...props} />,
  ready: ({ picked }) => picked !== null,
  right: ({ picked }) => picked === item.answer,
  slip: ({ picked }) => item.slips[picked as Around]!,
  answer: item.words,
  why: item.why,
});

function Drops({ item, entry, change, answered }: { item: PictureItem } & ControlProps<Picked>) {
  const order = useKeptMemo('Drops.order', () => shuffleArray([...item.options]), [item]);
  return (
    <OptionList
      label={item.question}
      className="mx-auto max-w-lg grid-cols-3"
      optionClassName="phone:px-1"
      centered
      options={order.map((id) => ({ id, label: <SoapDrop around={id} /> }))}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  );
}

const PERCENT = (value: number) => `${value} %`;

function MixtureTable() {
  return (
    <>
      <NumberTable
        caption="Hlutur fitusýra í þremur fitum"
        head={['', ...Object.keys(MIXTURES)]}
        rows={MIXED_ACIDS.map(({ name, double }, index) => [
          `${name}${double.length === 0 ? ' (mettuð)' : ''}`,
          ...Object.values(MIXTURES).map(({ shares }) => PERCENT(shares[index])),
        ])}
      />
      <p className="mt-1 text-center text-xs text-warm-600">
        Aðrar fitusýrur vantar í töfluna. Í C eru þær flestar mettaðar.
      </p>
    </>
  );
}

function ParticleTable() {
  const { A, B } = PARTICLES;
  return (
    <NumberTable
      caption="Samsetning tveggja agna í blóði"
      head={['', 'A', 'B']}
      rows={[
        ['Prótein', PERCENT(A.protein), PERCENT(B.protein)],
        ['Kólesteról', PERCENT(A.cholesterol), PERCENT(B.cholesterol)],
        ['Önnur fituefni', PERCENT(A.other), PERCENT(B.other)],
      ]}
    />
  );
}

function NumberTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <table className="mx-auto mt-2 w-full max-w-md text-center text-sm tabular-nums">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {head.map((name, index) =>
            index === 0 ? (
              <td key="name" />
            ) : (
              <th key={name} scope="col" className="py-1 font-bold text-warm-800">
                {name}
              </th>
            )
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...cells]) => (
          <tr key={name} className="border-t border-warm-200">
            <th scope="row" className="py-1 text-left font-semibold text-warm-700">
              {name}
            </th>
            {cells.map((cell, index) => (
              <td key={index} className="py-1">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function givenOf(item: AskItem | AskFatItem | AskClassItem | AskSoapItem): ReactNode {
  if ('fat' in item && item.fat)
    return (
      <div className="mt-2">
        <FatView acids={item.fat} />
      </div>
    );
  if ('drawn' in item && item.drawn)
    return (
      <div
        className={`mx-auto mt-2 grid max-w-2xl gap-x-2 ${item.drawn.length > 1 ? 'sm:grid-cols-3 lg:grid-cols-1' : ''}`}
      >
        {item.drawn.map((acid) => (
          <AcidFigure key={acid.id} acid={acid} step={item.drawn!.length > 1 ? 11 : undefined} />
        ))}
      </div>
    );
  if ('table' in item && item.table)
    return item.id === 'agnir' ? <ParticleTable /> : <MixtureTable />;
  return undefined;
}

export type Item =
  | ReadItem
  | PickItem
  | AskItem
  | PartsItem
  | MarkItem
  | AskFatItem
  | ClassItem
  | AskClassItem
  | TypedItem
  | PictureItem
  | AskSoapItem;

/** Any item of the game as a task, so a control is the same wherever it is met. */
export function taskOf(item: Item): AnyTask {
  switch (item.kind) {
    case 'read':
      return anyTask(readTask(item));
    case 'pick':
      return anyTask(pickTask(item));
    case 'parts':
      return anyTask(partsTask(item));
    case 'mark':
      return anyTask(markTask(item));
    case 'class':
      return anyTask(classTask(item));
    case 'number':
      return anyTask(typedTask(item));
    case 'picture':
      return anyTask(pictureTask(item));
    case 'choice':
      return anyTask(choiceTask(item.choice, givenOf(item)));
  }
}
