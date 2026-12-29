import { listed } from '@shared/engine/moleculeWords';

import {
  after,
  MAX_SIZE,
  MIN_SIZE,
  nameOf,
  PIECE_IDS,
  PIECES,
  room,
  sameStructure,
  type ParentKind,
  type PieceId,
  type Structure,
} from '../utils/structure';

/**
 * Frá nafni til byggingar: a name is given and the molecule is put together, as the naming
 * booklet of EFNA3LÍ05 asks after every chapter. A file of structures and of sentences: the
 * names are the naming engine's (`@shared/engine/iupac.ts`), and so is what a wrong structure is called.
 */

export const STRUCTURE_TITLE = 'Frá nafni til byggingar';

const chain = (size: number, ...pieces: [at: number, piece: PieceId][]): Structure => ({
  kind: 'chain',
  size,
  double: [],
  pieces: pieces.map(([at, piece]) => ({ at, piece })),
});

/** The molecules asked for, numbered as their names number them. */
export const STRUCTURES: readonly Structure[] = [
  chain(6, [2, 'metyl'], [3, 'etyl']),
  { ...chain(6, [1, 'isopropyl'], [3, 'metyl']), kind: 'ring' },
  { ...chain(5, [4, 'metyl']), double: [2] },
  chain(5, [2, 'metoxy']),
  chain(4, [2, 'hydroxy'], [3, 'metyl']),
  chain(5, [2, 'oxo'], [4, 'klor']),
  chain(4, [1, 'oxo'], [1, 'hydroxy'], [3, 'metyl']),
  chain(4, [1, 'oxo'], [1, 'amino'], [2, 'metyl']),
];
export const targetName = (index: number): string => nameOf(STRUCTURES[index])!;

/** What the teaching page reads part by part. */
export const EXAMPLE: Structure = chain(6, [2, 'hydroxy'], [4, 'metyl'], [5, 'klor']);
export const EXAMPLE_NAME = nameOf(EXAMPLE)!;

/** What each ending puts in the drawing. */
export const ENDINGS: readonly { name: string; text: string }[] = [
  { name: '-ól', text: 'OH' },
  { name: '-on', text: '=O' },
  { name: '-sýra', text: '=O og OH á kolefni 1' },
  { name: '-amíð', text: '=O og NH₂ á kolefni 1' },
];

export const HINT =
  'Lestu nafnið aftan frá. Aftast er aðalhópurinn, ef hann er einhver, þá tengin og fjöldi kolefna í keðjunni eða hringnum. Fremst eru hliðarhóparnir og talan segir á hvaða kolefni hver er.';

// ---------------------------------------------------------------------------------------
// Building
// ---------------------------------------------------------------------------------------

export const START: Structure = { kind: 'chain', size: 4, double: [], pieces: [] };

/** What a press on a carbon hangs there, or takes away where it hangs already. */
export type Tool = PieceId | 'double';
export const TOOLS: readonly { id: Tool; label: string; spoken?: string }[] = [
  ...PIECE_IDS.map((id) => ({ id, label: PIECES[id].label })),
  { id: 'double', label: 'C=C', spoken: 'C=C, tvítengi' },
];
/** The line under the drawing before the picked tool has been used. */
export const toolLine = (tool: Tool): string =>
  tool === 'double'
    ? 'Ýttu þar sem tvítengið byrjar.'
    : `Ýttu þar sem ${PIECES[tool].label} á að vera.`;

/** The structure after a change, and what is said of it. Refused, it is the one before. */
export interface Change {
  structure: Structure;
  said: string;
}
const noRoom = (at: number, what: string) => `Kolefni ${at} hefur ekki pláss fyrir ${what}.`;

export function press(structure: Structure, tool: Tool, at: number): Change {
  const { double, pieces } = structure;
  if (tool === 'double') {
    const next = after(structure, at);
    if (next === null)
      return {
        structure,
        said: `Tvítengi fer að næsta kolefni, en kolefni ${at} er aftast.`,
      };
    const between = `milli kolefna ${at} og ${next}`;
    if (double.includes(at))
      return {
        structure: { ...structure, double: double.filter((from) => from !== at) },
        said: `Eintengi er aftur ${between}.`,
      };
    const full = [at, next].find((each) => room(structure, each) < 1);
    if (full !== undefined) return { structure, said: noRoom(full, 'tvítengi') };
    return {
      structure: { ...structure, double: [...double, at] },
      said: `Tvítengi er ${between}.`,
    };
  }
  const { label, bonds } = PIECES[tool];
  if (pieces.some((each) => each.at === at && each.piece === tool))
    return {
      structure: {
        ...structure,
        pieces: pieces.filter((each) => each.at !== at || each.piece !== tool),
      },
      said: `${label} er farið af kolefni ${at}.`,
    };
  if (room(structure, at) < bonds) return { structure, said: noRoom(at, label) };
  return {
    structure: { ...structure, pieces: [...pieces, { at, piece: tool }] },
    said: `${label} er á kolefni ${at}.`,
  };
}

const inParent = ({ kind, size }: Pick<Structure, 'kind' | 'size'>) =>
  `${size} kolefni í ${kind === 'ring' ? 'hring' : 'keðju'}`;

/** Another number of carbons, or a ring for a chain. What hung past the end goes with it. */
export function reshape(structure: Structure, to: { kind?: ParentKind; size?: number }): Change {
  const next = { ...structure, ...to };
  if (next.size < MIN_SIZE || next.size > MAX_SIZE)
    return { structure, said: `Kolefnin geta verið ${MIN_SIZE} til ${MAX_SIZE}.` };
  const made: Structure = {
    ...next,
    pieces: structure.pieces.filter((each) => each.at <= next.size),
    // The bond between the last carbon and the first is there in a ring only.
    double: structure.double.filter((from) => from < Math.min(structure.size, next.size)),
  };
  const full = Array.from({ length: made.size }, (_, index) => index + 1).find(
    (at) => room(made, at) < 0
  );
  return full === undefined
    ? { structure: made, said: `Nú eru ${inParent(made)}.` }
    : {
        structure,
        said: `Kolefni ${full} hefur ekki pláss fyrir tengið sem lokar hringnum. Taktu hóp af því fyrst.`,
      };
}

/**
 * The structure in words, part by part from its first carbon: what the name asks for, and
 * what a screen reader reads of the drawing.
 */
export function inWords(structure: Structure): string {
  const { size, double, pieces } = structure;
  const parts = [inParent(structure)];
  for (let at = 1; at <= size; at++) {
    if (double.includes(at)) parts.push(`tvítengi milli kolefna ${at} og ${after(structure, at)}`);
    const here = PIECE_IDS.filter((id) =>
      pieces.some((each) => each.at === at && each.piece === id)
    );
    if (here.length > 0)
      parts.push(`${listed(here.map((id) => PIECES[id].label))} á kolefni ${at}`);
  }
  return parts.join(', ');
}

/** One carbon of the drawing, which is pressed to hang something on it. */
export function carbonInWords(structure: Structure, at: number): string {
  const next = after(structure, at);
  const here = structure.pieces.filter((each) => each.at === at);
  return [
    `Kolefni ${at}.`,
    ...(here.length > 0 ? [`Á því: ${listed(here.map(({ piece }) => PIECES[piece].label))}.`] : []),
    ...(next !== null && structure.double.includes(at) ? [`Tvítengi við kolefni ${next}.`] : []),
  ].join(' ');
}

// ---------------------------------------------------------------------------------------
// The verdict
// ---------------------------------------------------------------------------------------

export const isRight = (built: Structure, target: Structure): boolean =>
  sameStructure(built, target);

/** Whether the numbers under the student's structure are the ones the name uses. */
const sameNumbers = (built: Structure, target: Structure): boolean =>
  inWords(built) === inWords(target);

export function whyRight(built: Structure, target: Structure): string {
  const read = `Nafnið segir: ${inWords(target)}.`;
  return sameNumbers(built, target)
    ? read
    : `${read} Þú taldir kolefnin öðruvísi en nafnið gerir, en efnið er það sama.`;
}

const kinds = (structure: Structure) =>
  structure.pieces
    .map(({ piece }) => piece)
    .sort()
    .join();

/**
 * A first wrong structure: what it is called, to hold against the name asked for. Where the
 * rules have no name for it, the first part of the name it does not fit.
 */
export function slip(built: Structure, target: Structure): string {
  const name = nameOf(built);
  if (name) return `Sameindin sem þú byggðir heitir ${name}. Berðu það saman við nafnið efst.`;
  if (built.kind !== target.kind)
    return target.kind === 'ring'
      ? 'Orðhlutinn hring- segir að kolefnin séu í hring.'
      : 'Ekkert í nafninu segir að kolefnin séu í hring.';
  if (built.size !== target.size)
    return 'Fjöldi kolefna í keðjunni eða hringnum passar ekki við nafnið.';
  if (built.double.length !== target.double.length)
    return 'Tengin passa ekki við nafnið. Aðeins -en segir að tvítengi sé milli kolefna.';
  if (kinds(built) !== kinds(target)) return 'Hóparnir eru ekki þeir sem nafnið nefnir.';
  return 'Hóparnir eru réttir en ekki á þeim kolefnum sem tölurnar í nafninu segja.';
}

/** The right answer once the tries are used, beside its drawing, and what was built. */
export function answer(built: Structure, target: Structure): string {
  const name = nameOf(built);
  return `Rétt svar: ${inWords(target)}.${name ? ` Sameindin sem þú byggðir heitir ${name}.` : ''}`;
}

/** What a drawing shows, for a screen reader. */
export const describe = (structure: Structure): string => `Teikning: ${inWords(structure)}.`;
