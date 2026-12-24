/**
 * The pairs of molecules of the practice „Hvar verkar vetnistengið?“ and the words said about
 * them. A pair is two drawn molecules; where a hydrogen bond can act between them is worked out
 * by `engine/vetnistengi.ts` from the atoms and bonds and is stored nowhere here.
 */

import {
  type Atom,
  type Element,
  type Molecule,
  type Pair,
  type Slip,
  assertWhole,
} from '../engine/vetnistengi';

type Drawn = [id: string, element: Element, x: number, y: number, hydrogens?: number];

function molecule(
  name: string,
  formula: string,
  atoms: Drawn[],
  bonds: [string, string][]
): Molecule {
  const built: Molecule = {
    name,
    formula,
    atoms: atoms.map(([id, element, x, y, hydrogens = 0]): Atom => ({
      id,
      element,
      x,
      y,
      hydrogens,
    })),
    bonds,
  };
  assertWhole(built);
  return built;
}

/** A copy of a molecule moved on the grid, its ids prefixed so two copies can share a drawing. */
function placed(m: Molecule, prefix: string, dx = 0, dy = 0): Molecule {
  const id = (local: string) => `${prefix}-${local}`;
  return {
    ...m,
    atoms: m.atoms.map((a) => ({ ...a, id: id(a.id), x: a.x + dx, y: a.y + dy })),
    bonds: m.bonds.map(([a, b]) => [id(a), id(b)]),
  };
}

// Each molecule is drawn on a square grid, bonds along the rows and columns. Water's two bonds
// meet at a right angle here and NH₃ lies flat: the drawings show which atom is bound to which,
// not the shape, which VSEPR-rúmfræði draws.
const WATER = molecule(
  'vatn',
  'H₂O',
  [
    ['o', 'O', 0, 0],
    ['h1', 'H', 1, 0],
    ['h2', 'H', 0, 1],
  ],
  [
    ['o', 'h1'],
    ['o', 'h2'],
  ]
);
/** Water with one hydrogen pointing up, for a molecule drawn above it. */
const WATER_UP = molecule(
  'vatn',
  'H₂O',
  [
    ['h1', 'H', 0, 0],
    ['o', 'O', 0, 1],
    ['h2', 'H', 1, 1],
  ],
  [
    ['o', 'h1'],
    ['o', 'h2'],
  ]
);
const AMMONIA = molecule(
  'ammóníak',
  'NH₃',
  [
    ['h1', 'H', 0, 0],
    ['n', 'N', 0, 1],
    ['h2', 'H', 0, 2],
    ['h3', 'H', 1, 1],
  ],
  [
    ['n', 'h1'],
    ['n', 'h2'],
    ['n', 'h3'],
  ]
);
const FLUORIDE = molecule(
  'vetnisflúoríð',
  'HF',
  [
    ['h', 'H', 0, 0],
    ['f', 'F', 1, 0],
  ],
  [['h', 'f']]
);
const METHANE = molecule(
  'metan',
  'CH₄',
  [
    ['h1', 'H', 1, 0],
    ['h2', 'H', 0, 1],
    ['c', 'C', 1, 1],
    ['h3', 'H', 2, 1],
    ['h4', 'H', 1, 2],
  ],
  [
    ['c', 'h1'],
    ['c', 'h2'],
    ['c', 'h3'],
    ['c', 'h4'],
  ]
);
const METHANOL = molecule(
  'metanól',
  'CH₃OH',
  [
    ['c', 'C', 0, 0, 3],
    ['o', 'O', 1, 0],
    ['h', 'H', 2, 0],
  ],
  [
    ['c', 'o'],
    ['o', 'h'],
  ]
);
const ETHER = molecule(
  'dímetýleter',
  'CH₃OCH₃',
  [
    ['c1', 'C', 0, 0, 3],
    ['o', 'O', 1, 0],
    ['c2', 'C', 2, 0, 3],
  ],
  [
    ['c1', 'o'],
    ['o', 'c2'],
  ]
);
const ETHANOL = molecule(
  'etanól',
  'CH₃CH₂OH',
  [
    ['c1', 'C', 0, 0, 3],
    ['c2', 'C', 1, 0, 2],
    ['o', 'O', 2, 0],
    ['h', 'H', 3, 0],
  ],
  [
    ['c1', 'c2'],
    ['c2', 'o'],
    ['o', 'h'],
  ]
);

/** The gap between two molecules, in cells: wider than a bond, so the two read as two. */
const APART = 1.3;

const pair = (a: Molecule, b: Molecule): Pair => ({ molecules: [a, b] });

export interface PairItem {
  id: string;
  /** The two molecules, in the order they are drawn: left to right, or top to bottom. */
  title: string;
  pair: Pair;
  /** Why the bond acts where it does, or why none forms. Printed with the last verdict. */
  why: string;
}

export const PAIR_ITEMS: PairItem[] = [
  {
    id: 'vatn-vatn',
    title: 'Vatn (H₂O) og vatn (H₂O)',
    pair: pair(placed(WATER, 'a'), placed(WATER, 'b', 1 + APART)),
    why: 'Vetnisatóm í vatni er bundið við O og ber jákvæða hlutahleðslu. Það dregst að stöku rafeindapari á O í næstu vatnssameind.',
  },
  {
    id: 'hf-hf',
    title: 'Vetnisflúoríð (HF) og vetnisflúoríð (HF)',
    pair: pair(placed(FLUORIDE, 'a'), placed(FLUORIDE, 'b', 1 + APART)),
    why: 'Vetnisatómið er bundið við F, rafneikvæðasta frumefnið, og dregst að stöku rafeindapari á F í næstu sameind.',
  },
  {
    id: 'metan-vatn',
    title: 'Metan (CH₄) og vatn (H₂O)',
    pair: pair(placed(METHANE, 'a'), placed(WATER, 'b', 2 + APART, 1)),
    why: 'Vetnisatómin í metani eru bundin við kolefni og bera aðeins veika hlutahleðslu, og kolefnið hefur ekkert stakt rafeindapar. Metan getur því hvorki gefið vatni vetnistengi né tekið við því.',
  },
  {
    id: 'ammoniak-ammoniak',
    title: 'Ammóníak (NH₃) og ammóníak (NH₃)',
    pair: pair(placed(AMMONIA, 'a'), placed(AMMONIA, 'b', 1 + APART)),
    why: 'Vetnisatóm í ammóníaki er bundið við N og dregst að staka rafeindaparinu á N í næstu sameind.',
  },
  {
    id: 'metanol-vatn',
    title: 'Metanól (CH₃OH) og vatn (H₂O)',
    pair: pair(placed(METHANOL, 'a'), placed(WATER, 'b', 2 + APART)),
    why: 'Í báðum sameindunum er vetnisatóm bundið við O, svo að tengið getur legið á hvorn veginn sem er: frá H á súrefni annarrar sameindarinnar að O í hinni. Vetnisatómin í CH₃ eru bundin við kolefni og taka ekki þátt.',
  },
  {
    id: 'eter-eter',
    title: 'Dímetýleter (CH₃OCH₃) og dímetýleter (CH₃OCH₃)',
    pair: pair(placed(ETHER, 'a'), placed(ETHER, 'b', 0, APART)),
    why: 'Súrefnið í dímetýleter hefur stök rafeindapör, en öll vetnisatómin eru bundin við kolefni. Ekkert þeirra getur gefið vetnistengi, svo að á milli tveggja dímetýletersameinda myndast ekkert.',
  },
  {
    id: 'eter-vatn',
    title: 'Dímetýleter (CH₃OCH₃) og vatn (H₂O)',
    pair: pair(placed(ETHER, 'a'), placed(WATER_UP, 'b', 1, APART)),
    why: 'Vetnisatóm í vatni er bundið við O og dregst að stöku rafeindapari á súrefni dímetýletersins. Tengið getur aðeins legið á þennan veg, því að í dímetýleter er ekkert vetnisatóm bundið við O.',
  },
  {
    id: 'ammoniak-vatn',
    title: 'Ammóníak (NH₃) og vatn (H₂O)',
    pair: pair(placed(AMMONIA, 'a'), placed(WATER, 'b', 1 + APART, 1)),
    why: 'Í báðum sameindunum er vetnisatóm bundið við rafneikvætt atóm með stakt rafeindapar. Tengið getur legið frá H í ammóníaki að O í vatni eða frá H í vatni að N í ammóníaki.',
  },
];

/** The two pairs Kanna draws: ethanol makes hydrogen bonds with itself, dimethyl ether none. */
export const ETHANOL_PAIR = pair(placed(ETHANOL, 'a'), placed(ETHANOL, 'b', 1, APART));
export const ETHER_PAIR = PAIR_ITEMS.find((item) => item.id === 'eter-eter')!.pair;
export const WATER_PAIR = PAIR_ITEMS.find((item) => item.id === 'vatn-vatn')!.pair;

export const VETNISTENGI_TITLE = 'Hvar verkar vetnistengið?';

export const VETNISTENGI_INTRO = {
  lead: 'Vetnistengi verkar á milli tveggja sameinda. Til þess að það myndist þarf tvennt:',
  rules: [
    {
      name: 'Vetni sem gefur',
      text: 'Í annarri sameindinni er vetnisatóm bundið við N, O eða F. Það ber sterka jákvæða hlutahleðslu.',
    },
    {
      name: 'Atóm sem tekur við',
      text: 'Í hinni sameindinni er N-, O- eða F-atóm með stakt rafeindapar.',
    },
  ],
  drawing:
    'Í hverju dæmi eru tvær sameindir teiknaðar. Strikin eru samgild tengi og CH₃ er kolefnisatóm með þremur vetnisatómum. Merktu atómin tvö sem vetnistengi verkar á milli, eða veldu að ekkert vetnistengi myndist.',
};

/** Said after a first wrong try: what is wrong with the two atoms marked, never where to look. */
export const SLIP_TEXT: Record<Slip, string> = {
  'getur-myndast':
    'Hér getur vetnistengi myndast. Gáðu hvort vetnisatóm er bundið við N, O eða F í annarri sameindinni og hvort N, O eða F er í hinni.',
  'samgilt-tengi':
    'Atómin tvö eru bundin hvort öðru í sömu sameind. Það er samgilt tengi. Vetnistengi verkar á milli tveggja sameinda.',
  'sama-sameind': 'Bæði atómin eru í sömu sameind. Vetnistengi verkar á milli tveggja sameinda.',
  'ekkert-vetni':
    'Hvorugt atómið er vetnisatóm bundið við N, O eða F. Vetnistengi liggur alltaf frá slíku vetnisatómi í annarri sameindinni.',
  'tvo-vetni':
    'Bæði atómin eru vetnisatóm. Vetnisatóm með jákvæða hlutahleðslu dregst að atómi með stakt rafeindapar, ekki að öðru vetnisatómi.',
  'vetni-a-kolefni':
    'Vetnið sem þú merktir er bundið við kolefni. Kolefni er ekki nógu rafneikvætt til að vetnið fái sterka hlutahleðslu: vetnið þarf að vera bundið við N, O eða F.',
  'ekkert-rafeindapar':
    'Annað atómið getur ekki tekið við vetnistengi. Til þess þarf N, O eða F með stakt rafeindapar.',
};

/** Said with a right answer whose atoms do not face each other in the drawing. */
export const TURNED = 'Í vökva snúast sameindirnar þannig að þessi tvö atóm ná saman.';

/** Said before the reason when a second wrong try ends an item. */
export const SHOWN_BOND = 'Strikalínan á myndinni sýnir nú vetnistengið.';
export const NO_BOND = 'Hér myndast ekkert vetnistengi.';
export const NONE_LABEL = 'Ekkert vetnistengi myndast hér';
