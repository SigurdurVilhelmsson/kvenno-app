import { type ReactNode } from 'react';

import { OptionList } from '@shared/components';
import { FischerView, fischerInWords } from '@shared/components/LineDrawing';
import type { ControlProps, Task } from '@shared/components/Sections';
import type { Fischer } from '@shared/engine/fischer';
import { useKeptMemo } from '@shared/hooks';
import { shuffleArray } from '@shared/utils';

import {
  BUILD_HINT,
  BUILD_NOTE,
  buildQuestion,
  buildSlip,
  settable,
  SOURCE_HINT,
  SOURCE_QUESTION,
  SOURCE_SLIP,
  targetOf,
  waysInWords,
  wrongWays,
  type BuildItem,
  type Set_,
  type SourceItem,
} from '../data/hringur';
import {
  CLASS_HINT,
  CLASS_QUESTION,
  classInWords,
  classSlip,
  NO_CLASS,
  ROWS,
  wrongRows,
  type ChainItem,
  type Class,
} from '../data/kedja';
import {
  BOND_HINT,
  BOND_QUESTION,
  BOND_ROWS,
  bondRight,
  bondSlip,
  NO_BOND,
  OPEN_HINT,
  OPEN_OPTIONS,
  OPEN_QUESTION,
  openAnswer,
  openSlip,
  type Bond,
  type BondItem,
  type OpenAnswer,
  type OpenItem,
} from '../data/tvisykrur';
import { drawDouble, drawRing } from '../engine/haworth';
import { bondName, closed, type Double, type Ring } from '../engine/sugar';
import { AnswerRows } from './AnswerRows';
import { RingView } from './RingView';
import { doubleInWords, ringInWords } from './words';

/** The sizes the drawings have everywhere: one ring large, two side by side at plain size. */
export const ONE_RING = 1.6;

/** A drawing with its name under it. It keeps its size beside words. */
export function Figure({ name, children }: { name: ReactNode; children: ReactNode }) {
  return (
    <figure className="shrink-0" data-figure>
      {children}
      <figcaption className="text-center text-xs text-warm-600">{name}</figcaption>
    </figure>
  );
}

export function ChainFigure({ name, chain }: { name: string; chain: Fischer }) {
  return (
    <Figure name={name}>
      <FischerView drawing={chain} label={`${name}. ${fischerInWords(chain)}`} compact numbered />
    </Figure>
  );
}

export function DoubleFigure({ sugar, ends = false }: { sugar: Double; ends?: boolean }) {
  return (
    <Figure name={sugar.name}>
      <RingView
        drawing={drawDouble(sugar)}
        label={`${sugar.name}. ${doubleInWords(sugar)}`}
        numbered={ends ? 'ends' : false}
      />
    </Figure>
  );
}

/** A chain to be sorted: its class, its size and its series. */
export const classTask = (item: ChainItem): Task<Class> => ({
  id: item.id,
  question: CLASS_QUESTION,
  given: (
    <div className="mt-2">
      <ChainFigure name={item.name} chain={item.chain} />
    </div>
  ),
  hint: CLASS_HINT,
  empty: NO_CLASS,
  control: ({ entry, change, answered }) => (
    <AnswerRows
      rows={ROWS}
      entry={entry}
      onSelect={(key, option) => change({ [key]: option })}
      disabled={answered}
    />
  ),
  ready: (entry) => Object.values(entry).every((part) => part !== null),
  right: (entry) => wrongRows(item, entry) === 0,
  slip: (entry) => classSlip(item, entry),
  answer: classInWords(item.chain),
  why: item.why,
});

interface Built {
  set: Set_;
}
const NOTHING_SET: Built = { set: {} };

/** The ring as the student has set it: an OH nobody has placed yet is not drawn. */
function asSet(target: Ring, set: Set_): Ring {
  const mine = settable(target);
  return {
    ...target,
    carbons: target.carbons.map((carbon) => {
      if (!mine.includes(carbon.number)) return carbon;
      const other = carbon.up === 'OH' ? carbon.down : carbon.up;
      if (set[carbon.number] === undefined) return { ...carbon, up: 'H', down: 'H' };
      return {
        ...carbon,
        up: set[carbon.number] ? 'OH' : other,
        down: set[carbon.number] ? other : 'OH',
      };
    }),
  };
}

/** A ring to be built from its chain, by setting each OH up or down. */
export function buildTask(item: BuildItem): Task<Built> {
  const target = targetOf(item);
  const mine = settable(target);
  return {
    id: item.id,
    question: buildQuestion(item),
    given: <p className="mt-1 text-sm text-warm-700">{BUILD_NOTE}</p>,
    hint: BUILD_HINT,
    empty: NOTHING_SET,
    control: ({ entry: { set }, change, answered, out }) => {
      const ring = out ? target : asSet(target, set);
      return (
        <div className="mx-auto flex max-w-md items-center justify-center gap-x-1" data-building>
          <ChainFigure name={item.sugar.name} chain={item.sugar.chain} />
          <Figure name="hringurinn">
            <RingView
              drawing={drawRing(ring)}
              label={`Hringurinn. ${ringInWords(ring)}`}
              scale={ONE_RING}
              numbered={answered}
              onTap={
                answered
                  ? undefined
                  : (carbon) => change({ set: { ...set, [carbon]: !(set[carbon] ?? false) } })
              }
              tappable={mine}
              tapLabel={(carbon) =>
                `Kolefni ${carbon}, OH ${
                  set[carbon] === undefined ? 'óráðið' : set[carbon] ? 'upp' : 'niður'
                }`
              }
              unset={out ? undefined : new Set(mine.filter((carbon) => set[carbon] === undefined))}
            />
          </Figure>
        </div>
      );
    },
    ready: ({ set }) => mine.every((carbon) => set[carbon] !== undefined),
    right: ({ set }) => wrongWays(item, set) === 0,
    slip: ({ set }) => buildSlip(item, set),
    answer: waysInWords(target),
    why: item.why,
  };
}

interface Picked {
  picked: string | null;
}
const NOTHING: Picked = { picked: null };

/** A ring that is drawn, and three chains one of which it closed from. */
export const sourceTask = (item: SourceItem): Task<Picked> => {
  const ring = closed(item.sugar, item.anomer);
  return {
    id: item.id,
    question: SOURCE_QUESTION,
    given: (
      <div className="mt-2">
        <RingView drawing={drawRing(ring)} label={ringInWords(ring)} scale={1.25} numbered />
      </div>
    ),
    hint: SOURCE_HINT,
    empty: NOTHING,
    control: (props) => <Chains key={item.id} item={item} {...props} />,
    ready: ({ picked }) => picked !== null,
    right: ({ picked }) => picked === item.sugar.name,
    slip: () => SOURCE_SLIP,
    answer: item.sugar.name,
    why: item.why,
  };
};

function Chains({ item, entry, change, answered }: { item: SourceItem } & ControlProps<Picked>) {
  const options = useKeptMemo(
    'Chains.options',
    () =>
      shuffleArray([item.sugar, ...item.others]).map(({ name, chain }) => ({
        id: name,
        label: <ChainFigure name={name} chain={chain} />,
      })),
    [item]
  );
  return (
    <OptionList
      label={SOURCE_QUESTION}
      className="grid grid-cols-3 gap-2 phone:gap-1"
      optionClassName="phone:px-0"
      centered
      options={options}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  );
}

/** The bond in a drawing of two rings, named by its form and its two carbons. */
export const bondTask = (item: BondItem): Task<Bond> => ({
  id: item.id,
  question: BOND_QUESTION,
  hint: BOND_HINT,
  empty: NO_BOND,
  control: ({ entry, change, answered, out }) => (
    <>
      <DoubleFigure sugar={item.sugar} ends={out} />
      <div className="mx-auto mt-3 max-w-sm phone:mt-2">
        <AnswerRows
          rows={BOND_ROWS}
          entry={entry}
          onSelect={(key, option) => change({ [key]: option })}
          disabled={answered}
        />
      </div>
    </>
  ),
  ready: ({ form, carbons }) => form !== null && carbons !== null,
  right: (entry) => bondRight(item, entry),
  slip: (entry) => bondSlip(item, entry),
  answer: bondName(item.sugar),
  why: item.why,
});

/** Which of two joined rings can still open. */
export const openTask = (item: OpenItem): Task<Picked> => ({
  id: item.id,
  question: OPEN_QUESTION,
  given: (
    <div className="mt-2">
      <DoubleFigure sugar={item.sugar} />
    </div>
  ),
  hint: OPEN_HINT,
  empty: NOTHING,
  control: ({ entry, change, answered }) => (
    <OptionList
      label={OPEN_QUESTION}
      className="grid grid-cols-2 gap-2"
      centered
      options={OPEN_OPTIONS.map(({ id, text }) => ({ id, label: text }))}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  ),
  ready: ({ picked }) => picked !== null,
  right: ({ picked }) => picked === openAnswer(item),
  slip: ({ picked }) => openSlip(picked as OpenAnswer),
  answer: OPEN_OPTIONS.find(({ id }) => id === openAnswer(item))!.text,
  why: item.why,
});
