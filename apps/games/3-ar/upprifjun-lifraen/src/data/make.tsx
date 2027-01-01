/**
 * Makes the review's items. A molecule is written as its structure and the naming engine names
 * it, so an option cannot carry the name of another molecule. Sugars, peptides and masses come
 * from the same few functions every time.
 * The items are the game's own: the class's tests set the kinds of task, never a question.
 */
import { FischerView, fischerInWords, LineView } from '@shared/components/LineDrawing';
import {
  anyTask,
  choiceTask,
  numberTask,
  Words,
  workedTarget,
  type AnyTask,
} from '@shared/components/Sections';
import { centresOf } from '@shared/engine/chirality';
import type { Fischer } from '@shared/engine/fischer';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { formatDecimal } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';
import type { Slip } from '@shared/utils/labRun';

export const nameOf = (smiles: string): string => nameMolecule(parseSmiles(smiles)).name;

/** What stands between the question and its answers. */
export const lines = (...rows: readonly string[]) => (
  <div className="mt-2 space-y-1 text-center font-semibold text-warm-800" data-given>
    {rows.map((row) => (
      <p key={row}>
        <Words text={row} />
      </p>
    ))}
  </div>
);
/** Molecules side by side. The label says what is drawn without giving the answer away. */
export const drawn = (label: string, ...smiles: readonly string[]) => (
  <div className="mt-2 flex flex-wrap items-center justify-center gap-4" data-given>
    {smiles.map((one) => (
      <LineView key={one} mol={parseSmiles(one)} label={label} dots={false} compact />
    ))}
  </div>
);
/** A drawing with one carbon marked. */
export const markedAt = (label: string, smiles: string, carbon: number) => (
  <div className="mt-2 flex justify-center" data-given>
    <LineView mol={parseSmiles(smiles)} label={label} marked={new Set([carbon])} compact />
  </div>
);
export const crossed = (drawing: Fischer) => (
  <div className="mt-2 flex justify-center" data-given>
    <FischerView drawing={drawing} label={fischerInWords(drawing)} compact numbered />
  </div>
);

/** An option and what is said about it: why it is right, or what to look at. */
export type Row = readonly [text: string, why: string];
interface Pick {
  id: string;
  prompt: string;
  hint: string;
  right: Row;
  wrong: readonly Row[];
  given?: React.ReactNode;
}
export const pick = ({ id, prompt, hint, right, wrong, given }: Pick): AnyTask =>
  anyTask(
    choiceTask(
      {
        id,
        prompt,
        hint,
        options: [
          { id: 'right', text: right[0], why: right[1], correct: true },
          ...wrong.map(([text, why], index) => ({ id: `wrong-${index}`, text, why })),
        ],
      },
      given
    )
  );

/** The same with every option a molecule, written as its structure and shown by its name. */
export const pickMolecule = ({ right, wrong, ...item }: Pick): AnyTask => {
  const named = ([smiles, why]: Row): Row => [nameOf(smiles), why];
  return pick({ ...item, right: named(right), wrong: wrong.map(named) });
};

const COUNTS = ['Ein', 'Tvær', 'Þrjár', 'Fjórar'];
/** How many chirality centres a drawing has. The count is the engine's. */
export function centres(id: string, smiles: string, why: string): AnyTask {
  const count = centresOf(parseSmiles(smiles)).length;
  return pick({
    id,
    prompt: 'Hve margar hendnimiðjur eru í sameindinni?',
    hint: 'Hendnimiðja er kolefni með fjóra ólíka hópa. Kolefni með tvö eins vetni kemur ekki til greina.',
    given: drawn('Grindarmynd af sameind', smiles),
    right: [COUNTS[count - 1], why],
    wrong: [1, 2, 3]
      .filter((other) => other !== count)
      .map((other) => [
        COUNTS[other - 1],
        other > count
          ? 'Skoðaðu hvert kolefni sem þú taldir. Eru hóparnir fjórir allir ólíkir?'
          : 'Þær eru fleiri. Mundu að vetni er ekki teiknað en telst með sem hópur.',
      ]),
  });
}

export function number(p: {
  id: string;
  prompt: string;
  label: string;
  unit: string;
  raw: number;
  slips: Slip[];
  general: string;
  hint: string;
  why: string;
  given?: React.ReactNode;
}): AnyTask {
  const { raw, slips, general, given, ...item } = p;
  return anyTask(numberTask({ ...item, target: workedTarget({ raw, slips, general }) }, given));
}

const say = (value: number, decimals: number) => formatDecimal(value, decimals);

/** The NaOH a fat of three equal acids takes. */
export function lye(id: string, fat: string, formula: string, grams: number): AnyTask {
  const M = tableMolarMass(formula);
  const NaOH = tableMolarMass('NaOH');
  const moles = grams / M;
  const raw = 3 * moles * NaOH;
  return number({
    id,
    prompt: `Hve mörg grömm af NaOH þarf til að breyta ${say(grams, 1)} g af ${fat} í sápu?`,
    label: 'Massi NaOH',
    unit: 'g',
    raw,
    slips: [
      { value: raw / 3, text: 'Hve mörg estertengi eru í hverri fitusameind?' },
      { value: raw / 9, text: 'Þarf fleiri eða færri mól af NaOH en af fitu?' },
      { value: 3 * moles, text: 'Þetta eru mólin af NaOH. Spurt er um grömm.' },
      { value: 3 * grams, text: 'Stuðlar segja til um mól, ekki grömm.' },
    ],
    general: 'Farðu í þremur skrefum: mól af fitu, mól af NaOH og loks massi.',
    hint: 'Hvert estertengi þarf eitt NaOH.',
    why: `{${say(grams, 1)} / ${say(M, 1)} = ${say(moles, 4)} mól} af fitu og þrefalt fleiri mól af NaOH, {${say(3 * moles, 4)} mól}. Massinn er {${say(raw, 2)} g}.`,
    given: lines(`{M(fita) = ${say(M, 1)} g/mól}`, `{M(NaOH) = ${say(NaOH, 1)} g/mól}`),
  });
}

/** The molar mass of a peptide: its amino acids less a water for each bond. */
export function peptideMass(
  id: string,
  short: string,
  parts: readonly (readonly [name: string, mass: number])[]
): AnyTask {
  const sum = parts.reduce((total, [, mass]) => total + mass, 0);
  const bonds = parts.length - 1;
  const raw = sum - bonds * 18;
  return number({
    id,
    prompt: `Hver er mólmassi peptíðsins ${short}?`,
    label: 'Mólmassi',
    unit: 'g/mól',
    raw,
    slips: [
      { value: sum, text: 'Eitthvað losnar þegar amínósýrur tengjast. Hvað er það?' },
      {
        value: sum - parts.length * 18,
        text: 'Hve mörg peptíðtengi eru í peptíðinu? Þau eru ekki jafnmörg og amínósýrurnar.',
      },
      { value: sum + bonds * 18, text: 'Losnar vatn þegar tengi myndast eða bætist það við?' },
    ],
    general: 'Leggðu mólmassana saman og dragðu frá vatnið sem losnar.',
    hint: 'Ein vatnssameind losnar fyrir hvert peptíðtengi.',
    why: `Peptíðtengin eru ${bonds} og vatnssameindirnar jafnmargar: {${parts.map(([, mass]) => mass).join(' + ')} − ${bonds} × 18} {= ${raw} g/mól}.`,
    given: lines(...parts.map(([name, mass]) => `{${name}: ${mass} g/mól}`), '{vatn: 18 g/mól}'),
  });
}
