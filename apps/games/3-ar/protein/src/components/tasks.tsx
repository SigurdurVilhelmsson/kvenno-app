import { type ReactNode } from 'react';

import { OptionList } from '@shared/components';
import { FischerView } from '@shared/components/LineDrawing';
import {
  anyTask,
  choiceTask,
  numberTask,
  type AnyTask,
  type ControlProps,
  type Task,
} from '@shared/components/Sections';
import { useKeptMemo } from '@shared/hooks';
import { shuffleArray } from '@shared/utils';

import {
  CLASS_HINT,
  CLASS_QUESTION,
  classSlip,
  PART_WORDS,
  type AskAminoItem,
  type ClassItem,
  type FischerOption,
  type FormItem,
  type PartItem,
  type PickItem,
} from '../data/amino';
import { capital, CLASS_IDS, CLASSES, pIOf } from '../data/aminos';
import {
  FORM_HINT,
  formId,
  formInWords,
  formQuestion,
  FORMS,
  formSlip,
  one,
  rightForm,
  two,
  type AskChargeItem,
  type PhItem,
} from '../data/hledsla';
import {
  fullName,
  keyNames,
  marksRight,
  markSlip,
  NO_READING,
  PLACE_WORDS,
  PLACES,
  READ_HINT,
  READ_QUESTION,
  readingRight,
  readingSlip,
  type AskPeptideItem,
  type MarkItem,
  type MassItem,
  type PickPeptideItem,
  type Reading,
  type ReadItem,
} from '../data/peptid';
import {
  HOLD_IDS,
  HOLDS,
  LEVEL_HINT,
  LEVEL_IDS,
  LEVEL_QUESTION,
  LEVELS,
  PAIR_HINT,
  PAIR_QUESTION,
  type AskFoldItem,
  type HoldId,
  type InsideItem,
  type LevelId,
  type LevelItem,
  type PairItem,
} from '../data/umbrot';
import { chargeAt, type Amino, type ClassId } from '../engine/amino';
import type { Part } from '../engine/drawing';
import { AnswerRows } from './AnswerRows';
import { aminoInWords, peptideInWords, PeptideView, sideInWords } from './PeptideView';
import { FourChains, PairView, SheetView, StripView } from './pictures';
import { PeptideBonds, PressableParts } from './Pressable';

interface Picked {
  picked: string | null;
}
const NOTHING: Picked = { picked: null };

/** One amino acid at pH 7, its name with it only once that is no answer. */
function Drawn({ amino, out = false }: { amino: Amino; out?: boolean }) {
  return (
    <>
      <PeptideView
        peptide={[amino]}
        label={out ? `${capital(amino.name)}. ${aminoInWords(amino)}` : aminoInWords(amino)}
        tinted={out}
      />
      <p className="text-center text-xs text-warm-600">{out ? amino.name : <>&nbsp;</>}</p>
    </>
  );
}

const partTask = (item: PartItem): Task<Picked> => ({
  id: item.id,
  question: item.question,
  hint: item.hint,
  empty: NOTHING,
  control: ({ entry, change, answered, out }) => (
    <PressableParts
      amino={item.amino}
      picked={entry.picked as Part | null}
      settled={out ? item.answer : null}
      onPick={answered ? undefined : (picked) => change({ picked })}
    />
  ),
  ready: ({ picked }) => picked !== null,
  right: ({ picked }) => picked === item.answer,
  slip: ({ picked }) => item.slips[picked as Part]!,
  answer: PART_WORDS[item.answer].toLowerCase(),
  why: item.why,
});

/** A question whose options stand still, in two columns: the four classes, levels or forces. */
function fixedTask<Id extends string>({
  id,
  question,
  hint,
  picture,
  options,
  answer,
  slip,
  why,
}: {
  id: string;
  question: string;
  hint: string;
  picture: (out: boolean) => ReactNode;
  options: readonly { id: Id; name: string }[];
  answer: Id;
  slip: (picked: Id) => string;
  why: string;
}): Task<Picked> {
  return {
    id,
    question,
    hint,
    empty: NOTHING,
    control: ({ entry, change, answered, out }) => (
      <>
        {picture(out)}
        <OptionList
          label={question}
          className="mx-auto mt-3 max-w-lg grid-cols-2 phone:mt-2"
          centered
          options={options.map(({ id: own, name }) => ({ id: own, label: name }))}
          selected={entry.picked}
          onSelect={(picked) => change({ picked })}
          disabled={answered}
        />
      </>
    ),
    ready: ({ picked }) => picked !== null,
    right: ({ picked }) => picked === answer,
    slip: ({ picked }) => slip(picked as Id),
    answer: options.find((option) => option.id === answer)!.name,
    why,
  };
}

const classTask = (item: ClassItem) =>
  fixedTask<ClassId>({
    id: item.id,
    question: CLASS_QUESTION,
    hint: CLASS_HINT,
    picture: (out) => <Drawn amino={item.amino} out={out} />,
    options: CLASS_IDS.map((id) => ({ id, name: CLASSES[id].name })),
    answer: item.amino.class,
    slip: classSlip,
    why: item.why,
  });

const LEVEL_VIEWS: Record<LevelItem['picture'], ReactNode> = {
  plata: (
    <SheetView label="Þrír hlutar einnar keðju liggja hlið við hlið. Punktalínur á milli þeirra eru vetnistengi." />
  ),
  fjorar: <FourChains label="Fjórar keðjur, hver í sínum lit, sem liggja þétt saman." />,
};
const levelTask = (item: LevelItem) =>
  fixedTask<LevelId>({
    id: item.id,
    question: LEVEL_QUESTION,
    hint: LEVEL_HINT,
    picture: () => LEVEL_VIEWS[item.picture],
    options: LEVEL_IDS.map((id) => ({ id, name: LEVELS[id].name })),
    answer: item.answer,
    slip: (picked) => LEVELS[picked].look,
    why: item.why,
  });

const pairTask = (item: PairItem) =>
  fixedTask<HoldId>({
    id: item.id,
    question: PAIR_QUESTION,
    hint: PAIR_HINT,
    picture: () => <PairView pair={item.pair} />,
    options: HOLD_IDS.map((id) => ({ id, name: HOLDS[id].name })),
    answer: item.answer,
    slip: (picked) => HOLDS[picked].slip,
    why: item.why,
  });

/** Options that are drawings, in an order of their own each time. */
function Drawings<T extends { id: string }>({
  question,
  options,
  view,
  className,
  entry,
  change,
  answered,
  out,
}: {
  question: string;
  options: readonly T[];
  view: (option: T, out: boolean) => ReactNode;
  className: string;
} & ControlProps<Picked>) {
  const order = useKeptMemo('Drawings.order', () => shuffleArray([...options]), [options]);
  return (
    <OptionList
      label={question}
      className={className}
      optionClassName="phone:px-1"
      centered
      options={order.map((option) => ({ id: option.id, label: view(option, out) }))}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  );
}

const pickTask = (item: PickItem | InsideItem): Task<Picked> => ({
  id: item.id,
  question: item.question,
  hint: item.hint,
  empty: NOTHING,
  control: (props) => (
    <Drawings
      key={item.id}
      question={item.question}
      options={item.options}
      view={(amino, out) => <Drawn amino={amino} out={out} />}
      className="mx-auto max-w-2xl grid-cols-2 items-end sm:grid-cols-3"
      {...props}
    />
  ),
  ready: ({ picked }) => picked !== null,
  right: ({ picked }) => picked === item.answer.id,
  slip: () => item.slip,
  answer: item.answer.name,
  why: item.why,
});

const fischerTask = (item: FormItem): Task<Picked> => {
  const right = item.options.find(({ slip }) => slip === undefined)!;
  return {
    id: item.id,
    question: item.question,
    hint: item.hint,
    empty: NOTHING,
    control: (props) => (
      <Drawings
        key={item.id}
        question={item.question}
        options={item.options}
        view={(option, out) => <AsFischer option={option} out={out} />}
        className="mx-auto max-w-lg grid-cols-2 sm:grid-cols-3"
        {...props}
      />
    ),
    ready: ({ picked }) => picked !== null,
    right: ({ picked }) => picked === right.id,
    slip: ({ picked }) => item.options.find(({ id }) => id === picked)!.slip!,
    answer: right.name,
    why: item.why,
  };
};

export function AsFischer({
  option: { name, side, amine },
  out,
}: {
  option: Pick<FischerOption, 'name' | 'side' | 'amine'>;
  out: boolean;
}) {
  const words = `COOH efst, ${side} neðst og NH₂ til ${amine === 'left' ? 'vinstri' : 'hægri'}.`;
  return (
    <span className="-mx-2 flex flex-col items-center">
      <FischerView
        drawing={{
          top: 'COOH',
          bottom: side,
          crossings: [amine === 'left' ? { left: 'NH₂', right: 'H' } : { left: 'H', right: 'NH₂' }],
        }}
        label={out ? `${name}. ${words}` : words}
        compact
      />
      <span className="block text-xs text-warm-600">{out ? name : <>&nbsp;</>}</span>
    </span>
  );
}

const formTask = (item: PhItem): Task<Picked> => {
  const question = formQuestion(item);
  const right = rightForm(item);
  return {
    id: item.id,
    question,
    given: <PkTable amino={item.amino} />,
    hint: FORM_HINT,
    empty: NOTHING,
    control: ({ entry, change, answered }) => (
      <OptionList
        label={question}
        className="mx-auto max-w-xl grid-cols-2 sm:grid-cols-3"
        optionClassName="phone:py-1"
        centered
        options={FORMS.map((form) => ({
          id: formId(form),
          label: <PeptideView peptide={[item.amino]} form={form} label={formInWords(form)} />,
        }))}
        selected={entry.picked}
        onSelect={(picked) => change({ picked })}
        disabled={answered}
      />
    ),
    ready: ({ picked }) => picked !== null,
    right: ({ picked }) => picked === right,
    slip: ({ picked }) => formSlip(item, picked!),
    answer: formInWords(FORMS.find((form) => formId(form) === right)!),
    why: item.why,
  };
};

/** The pKₐ of each group that can lose H⁺. */
export function PkTable({ amino }: { amino: Amino }) {
  const { acid, amine, side } = amino.pk;
  const rows: [string, number][] = [
    ['COOH', acid],
    ['NH₃⁺', amine],
    ...(side === undefined
      ? []
      : [
          [`${amino.class === 'sur' ? 'COOH' : 'NH₃⁺'} í hliðarkeðju`, side] satisfies [
            string,
            number,
          ],
        ]),
  ];
  return (
    <table className="mx-auto mt-2 text-sm" data-given>
      <caption className="font-bold text-warm-800">{capital(amino.name)}</caption>
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name} className="border-t border-warm-200">
            <th scope="row" className="py-0.5 pr-4 text-left font-semibold text-warm-700">
              pKₐ, {name}
            </th>
            <td className="py-0.5 text-right font-semibold text-warm-900 tabular-nums">
              {two(value)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface Marks {
  marked: readonly string[];
}
const markTask = (item: MarkItem): Task<Marks> => ({
  id: item.id,
  question: item.question,
  hint: item.hint,
  empty: { marked: [] },
  control: ({ entry: { marked }, change, answered, out }) => (
    <PeptideBonds
      peptide={item.peptide}
      marked={out ? [] : marked}
      settled={out}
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
  right: ({ marked }) => marksRight(item.peptide, marked),
  slip: ({ marked }) => markSlip(marked),
  answer: item.answer,
  why: item.why,
});

const readTask = (item: ReadItem): Task<Reading> => ({
  id: item.id,
  question: READ_QUESTION,
  hint: READ_HINT,
  empty: NO_READING,
  control: ({ entry, change, answered, out }) => (
    <>
      <PeptideView
        peptide={item.peptide}
        turned={item.turned}
        tinted={out}
        label={peptideInWords(item.peptide, item.turned)}
      />
      <ul
        className="mx-auto mt-1 grid max-w-md grid-cols-2 gap-x-4 text-xs text-warm-700"
        aria-label="Hliðarkeðjur"
      >
        {keyNames(item).map((amino) => (
          <li key={amino.id}>
            <span className="font-bold">{amino.short}</span> {sideInWords(amino)}
            <span className="sr-only">, {fullName(amino)}</span>
          </li>
        ))}
      </ul>
      <div className="mx-auto mt-2 max-w-md">
        <AnswerRows
          rows={PLACES.map((key, index) => ({
            key,
            name: PLACE_WORDS[key],
            options: item.offered[index].map(({ short }) => short),
          }))}
          entry={entry}
          onSelect={(key, option) => change({ [key]: option })}
          disabled={answered}
        />
      </div>
    </>
  ),
  ready: (entry) => Object.values(entry).every((part) => part !== null),
  right: (entry) => readingRight(item, entry),
  slip: (entry) => readingSlip(item, entry),
  answer: item.peptide.map(({ short }) => short).join('–'),
  why: item.why,
});

const peptideTask = (item: PickPeptideItem): Task<Picked> => {
  const right = item.options.find(({ slip }) => slip === undefined)!;
  return {
    id: item.id,
    question: item.question,
    hint: item.hint,
    empty: NOTHING,
    control: (props) => (
      <Drawings
        key={item.id}
        question={item.question}
        options={item.options}
        view={({ peptide, turned }) => (
          <PeptideView peptide={peptide} turned={turned} label={peptideInWords(peptide, turned)} />
        )}
        className="mx-auto max-w-3xl sm:grid-cols-3 lg:grid-cols-1"
        {...props}
      />
    ),
    ready: ({ picked }) => picked !== null,
    right: ({ picked }) => picked === right.id,
    slip: ({ picked }) => item.options.find(({ id }) => id === picked)!.slip!,
    answer: 'teikningin með NH₃⁺ við serín',
    why: item.why,
  };
};

function MassTable({ aminos }: { aminos: readonly Amino[] }) {
  return (
    <table className="mx-auto mt-2 w-full max-w-xs text-sm" data-given>
      <tbody>
        {aminos.map(({ id, short, name, mass }) => (
          <tr key={id} className="border-t border-warm-200 first:border-0">
            <th scope="row" className="py-1 pr-3 text-left font-semibold text-warm-700">
              {capital(name)}, {short}
            </th>
            <td className="py-1 text-right font-semibold text-warm-900 tabular-nums">
              {mass} g/mól
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const spotsAt = (aminos: readonly Amino[], pH: number) =>
  aminos.map((amino) => ({
    name: amino.short,
    note: `pI ${one(pIOf(amino))}`,
    charge: chargeAt(amino, pH),
  }));

function givenOf(item: AskAminoItem | AskChargeItem | AskPeptideItem | AskFoldItem): ReactNode {
  if ('drawn' in item && item.drawn)
    return (
      <div className="mt-2">
        <PeptideView
          peptide={item.drawn}
          label={item.drawn.length > 1 ? peptideInWords(item.drawn) : aminoInWords(item.drawn[0])}
        />
      </div>
    );
  if (!('given' in item) || !item.given) return undefined;
  if ('pk' in item.given) return <PkTable amino={item.given.pk} />;
  const spots = spotsAt(item.given.strip, item.given.pH);
  return (
    <div className="mt-2">
      <StripView spots={spots} run={false} />
      <p className="text-center text-sm font-semibold text-warm-800">
        {item.given.strip.map(({ id, name }, index) => (
          <span key={id} className="mx-2 inline-block">
            {capital(name)}: {spots[index].note}
          </span>
        ))}
      </p>
    </div>
  );
}

export type Item =
  | PartItem
  | ClassItem
  | PickItem
  | FormItem
  | AskAminoItem
  | PhItem
  | AskChargeItem
  | MarkItem
  | ReadItem
  | PickPeptideItem
  | MassItem
  | AskPeptideItem
  | PairItem
  | LevelItem
  | InsideItem
  | AskFoldItem;

/** Any item of the game as a task, so a control is the same wherever it is met. */
export function taskOf(item: Item): AnyTask {
  switch (item.kind) {
    case 'part':
      return anyTask(partTask(item));
    case 'class':
      return anyTask(classTask(item));
    case 'pick':
      return anyTask(pickTask(item));
    case 'fischer':
      return anyTask(fischerTask(item));
    case 'form':
      return anyTask(formTask(item));
    case 'mark':
      return anyTask(markTask(item));
    case 'read':
      return anyTask(readTask(item));
    case 'peptide':
      return anyTask(peptideTask(item));
    case 'number':
      return anyTask(numberTask(item.number, <MassTable aminos={item.aminos} />));
    case 'pair':
      return anyTask(pairTask(item));
    case 'level':
      return anyTask(levelTask(item));
    case 'choice':
      return anyTask(choiceTask(item.choice, givenOf(item)));
  }
}
