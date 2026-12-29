import { type Scene, type SceneAtom, type SceneElement } from '../engine/push';

/**
 * The molecules and ions the arrows are drawn on. Each atom has its place in a picture 300 px
 * wide at most, so that every one of them can be pressed on a narrow phone. Charges are not
 * written here: they are counted from the electrons (`chargeOf`).
 */

type Rest = Partial<Omit<SceneAtom, 'id' | 'element' | 'x' | 'y'>>;

const atom = (
  id: string,
  element: SceneElement,
  x: number,
  y: number,
  { pairs = 0, hydrogens = 0, ...rest }: Rest = {}
): SceneAtom => ({ id, element, x, y, pairs, hydrogens, ...rest });

const single = (a: string, b: string) => ({ a, b, order: 1 });
const double = (a: string, b: string) => ({ a, b, order: 2 });

/** A CH₃ group, its hydrogens written on the side away from the rest. */
const methyl = (id: string, x: number, y: number, side: 'left' | 'right') =>
  atom(id, 'C', x, y, { hydrogens: 3, side });

/** Hýdroxíðjón, its hydrogen to the left so that a pair faces what stands to the right. */
const hydroxide = (x: number, y: number) =>
  atom('O', 'O', x, y, { pairs: 3, hydrogens: 1, side: 'left' });

const ammonia = (x: number, y: number) =>
  atom('N', 'N', x, y, { pairs: 1, hydrogens: 3, side: 'left' });

/** The carbon a halogen leaves: its three hydrogens drawn, so that its bonds can be counted. */
const AROUND = [270, 60, 120];

export const HYDROXIDE_BROMOMETHANE: Scene = {
  atoms: [
    hydroxide(50, 70),
    atom('C', 'C', 155, 70, { hydrogens: 3, drawn: AROUND }),
    atom('Br', 'Br', 229, 70, { pairs: 3 }),
  ],
  bonds: [single('C', 'Br')],
};

export const AMMONIA_IODOMETHANE: Scene = {
  atoms: [
    ammonia(56, 70),
    atom('C', 'C', 158, 70, { hydrogens: 3, drawn: AROUND }),
    atom('I', 'I', 232, 70, { pairs: 3 }),
  ],
  bonds: [single('C', 'I')],
};

export const HYDROXIDE_HYDROGEN_CHLORIDE: Scene = {
  atoms: [hydroxide(50, 60), atom('H', 'H', 155, 60), atom('Cl', 'Cl', 229, 60, { pairs: 3 })],
  bonds: [single('H', 'Cl')],
};

export const AMMONIA_HYDRONIUM: Scene = {
  atoms: [
    ammonia(56, 60),
    atom('H', 'H', 158, 60),
    atom('O', 'O', 232, 60, { pairs: 1, hydrogens: 2 }),
  ],
  bonds: [single('H', 'O')],
};

/** 2-bróm-2-metýlprópan. */
export const TERT_BUTYL_BROMIDE: Scene = {
  atoms: [
    atom('C', 'C', 120, 90),
    methyl('a', 120, 22, 'right'),
    methyl('b', 50, 90, 'left'),
    methyl('c', 120, 158, 'right'),
    atom('Br', 'Br', 196, 90, { pairs: 3 }),
  ],
  bonds: [single('C', 'a'), single('C', 'b'), single('C', 'c'), single('C', 'Br')],
};

export const TERT_BUTYL_CATION: Scene = {
  atoms: [
    atom('C', 'C', 100, 90),
    methyl('a', 130, 26, 'right'),
    methyl('b', 36, 90, 'left'),
    methyl('c', 130, 154, 'right'),
  ],
  bonds: [single('C', 'a'), single('C', 'b'), single('C', 'c')],
};

export const CATION_WATER: Scene = {
  atoms: [
    ...TERT_BUTYL_CATION.atoms,
    atom('O', 'O', 214, 90, { pairs: 2, hydrogens: 2, side: 'right' }),
  ],
  bonds: TERT_BUTYL_CATION.bonds,
};

/** But-2-en og vetnisbrómíð. */
export const BUTENE_HYDROGEN_BROMIDE: Scene = {
  atoms: [
    methyl('a', 46, 158, 'left'),
    atom('b', 'C', 108, 122, { hydrogens: 1, drawn: [240] }),
    atom('c', 'C', 182, 122, { hydrogens: 1, drawn: [60] }),
    methyl('d', 244, 86, 'right'),
    atom('H', 'H', 145, 28),
    atom('Br', 'Br', 219, 28, { pairs: 3 }),
  ],
  bonds: [single('a', 'b'), double('b', 'c'), single('c', 'd'), single('H', 'Br')],
};

export const BUTYL_CATION_BROMIDE: Scene = {
  atoms: [
    methyl('a', 46, 126, 'left'),
    atom('b', 'C', 108, 90, { hydrogens: 2, drawn: [240, 300] }),
    atom('c', 'C', 176, 120, { hydrogens: 1, drawn: [90] }),
    methyl('d', 238, 90, 'right'),
    atom('Br', 'Br', 196, 30, { pairs: 4 }),
  ],
  bonds: [single('a', 'b'), single('b', 'c'), single('c', 'd')],
};

export const HYDROXIDE_PROPANONE: Scene = {
  atoms: [
    hydroxide(50, 48),
    atom('C', 'C', 168, 96),
    atom('k', 'O', 168, 24, { pairs: 2 }),
    methyl('a', 108, 136, 'left'),
    methyl('b', 228, 136, 'right'),
  ],
  bonds: [double('C', 'k'), single('C', 'a'), single('C', 'b')],
};

/** Proton og eten. */
export const PROTON_ETHENE: Scene = {
  atoms: [
    atom('H', 'H', 120, 28),
    atom('b', 'C', 83, 110, { hydrogens: 2, drawn: [140, 220] }),
    atom('c', 'C', 157, 110, { hydrogens: 2, drawn: [40, 320] }),
  ],
  bonds: [double('b', 'c')],
};

/**
 * The six substances of Kanna's search. One that gives a pair stands to the left of one that takes
 * it, so that any of the first three can be drawn beside any of the last three, and the arrow
 * comes in on the side of an atom where no charge is written.
 */
export const HYDROXIDE_BESIDE: Scene = { atoms: [hydroxide(0, 0)], bonds: [] };

export const AMMONIA_BESIDE: Scene = { atoms: [ammonia(0, 0)], bonds: [] };

/** Upright, so that its π-tengi faces what stands beside it. */
export const ETHENE_BESIDE: Scene = {
  atoms: [
    atom('e', 'C', 0, -37, { hydrogens: 2, drawn: [210, 330] }),
    atom('f', 'C', 0, 37, { hydrogens: 2, drawn: [150, 30] }),
  ],
  bonds: [double('e', 'f')],
};

export const PROTON: Scene = { atoms: [atom('H', 'H', 0, 0)], bonds: [] };

export const HYDROGEN_BROMIDE_BESIDE: Scene = {
  atoms: [atom('H', 'H', 0, 0), atom('Br', 'Br', 74, 0, { pairs: 3 })],
  bonds: [single('H', 'Br')],
};

export const TERT_BUTYL_BESIDE: Scene = {
  atoms: [
    atom('C', 'C', 0, 0),
    methyl('a', -30, -64, 'left'),
    methyl('b', 64, 0, 'right'),
    methyl('c', -30, 64, 'left'),
  ],
  bonds: [single('C', 'a'), single('C', 'b'), single('C', 'c')],
};

/** One molecule or ion at a time, for the section on what gives and what takes. */
export const HYDROXIDE: Scene = {
  atoms: [atom('O', 'O', 60, 40, { pairs: 3, hydrogens: 1, side: 'left' })],
  bonds: [],
};

export const AMMONIA: Scene = {
  atoms: [atom('N', 'N', 60, 40, { pairs: 1, hydrogens: 3, drawn: [180, 90, 0] })],
  bonds: [],
};

export const HYDROGEN_BROMIDE: Scene = {
  atoms: [atom('H', 'H', 50, 40), atom('Br', 'Br', 122, 40, { pairs: 3 })],
  bonds: [single('H', 'Br')],
};

export const PROPENE: Scene = {
  atoms: [
    methyl('a', 50, 80, 'left'),
    atom('b', 'C', 112, 44, { hydrogens: 1, drawn: [270] }),
    atom('c', 'C', 174, 80, { hydrogens: 2, drawn: [90, 330] }),
  ],
  bonds: [single('a', 'b'), double('b', 'c')],
};

export const PROPYNE: Scene = {
  atoms: [
    methyl('a', 50, 40, 'left'),
    atom('b', 'C', 118, 40),
    atom('c', 'C', 190, 40, { hydrogens: 1, drawn: [0] }),
  ],
  bonds: [single('a', 'b'), { a: 'b', b: 'c', order: 3 }],
};

export const BROMOETHANE: Scene = {
  atoms: [
    methyl('a', 50, 50, 'left'),
    atom('b', 'C', 118, 50, { hydrogens: 2, drawn: [270, 90] }),
    atom('Br', 'Br', 190, 50, { pairs: 3 }),
  ],
  bonds: [single('a', 'b'), single('b', 'Br')],
};

export const ETHANOL: Scene = {
  atoms: [
    methyl('a', 50, 50, 'left'),
    atom('b', 'C', 118, 50, { hydrogens: 2, drawn: [270, 90] }),
    atom('O', 'O', 190, 50, { pairs: 2, hydrogens: 1, drawn: [0] }),
  ],
  bonds: [single('a', 'b'), single('b', 'O')],
};

export const PROPANONE: Scene = {
  atoms: HYDROXIDE_PROPANONE.atoms.filter(({ id }) => id !== 'O'),
  bonds: HYDROXIDE_PROPANONE.bonds,
};

export const BROMOMETHANE: Scene = {
  atoms: HYDROXIDE_BROMOMETHANE.atoms.filter(({ id }) => id !== 'O'),
  bonds: HYDROXIDE_BROMOMETHANE.bonds,
};

/** The scene with some of its atoms moved: what has let go drifts off, what has joined is near. */
export const moved = (scene: Scene, places: Readonly<Record<string, [number, number]>>): Scene => ({
  ...scene,
  atoms: scene.atoms.map((each) =>
    places[each.id] ? { ...each, x: places[each.id][0], y: places[each.id][1] } : each
  ),
});

/** The whole scene moved. */
export const shifted = (scene: Scene, x: number, y: number): Scene => ({
  ...scene,
  atoms: scene.atoms.map((each) => ({ ...each, x: each.x + x, y: each.y + y })),
});
