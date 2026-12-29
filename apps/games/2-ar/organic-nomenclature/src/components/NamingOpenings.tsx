import { type ReactNode } from 'react';

import { LineView } from '@shared/components/LineDrawing';
import {
  esterAlkylOf,
  FAMILY_SUFFIX,
  ISOPROPYL,
  joinParts,
  nameMolecule,
  numberingsOf,
  partsWith,
  sideGroupsOf,
  TERT_BUTYL,
  type NamePart,
} from '@shared/engine/iupac';
import { parseSmiles, type Molecule } from '@shared/engine/molecule';
import { listed } from '@shared/engine/moleculeWords';
import { capitalised, CHAIN_STEMS } from '@shared/engine/organicStems';

import {
  ACIDS_PRACTICE,
  ALCOHOLS_PRACTICE,
  AMINES_PRACTICE,
  BENZENE_PRACTICE,
  BONDS_PRACTICE,
  GROUPS_PRACTICE,
  HALOGENS_PRACTICE,
  RINGS_PRACTICE,
  type PracticeId,
} from '../data/naming-practice';
import {
  describeMarked,
  describeNumbered,
  numbersOf,
  PHENYL,
  withCarbons,
} from '../utils/nameSlots';
import { BOND_ENDINGS } from '../utils/naming';

/**
 * The predictions the naming practices open on, and those that stand before a molecule
 * further in where something new begins. Every name and number in them is read off the
 * molecule, so none can disagree with its drawing.
 */

const SINGLE = BOND_ENDINGS.single;

function reading(mol: Molecule) {
  const named = nameMolecule(mol);
  const parent = named.parents[0];
  const order = numberingsOf(mol, parent)[0];
  return { named, parent, order, parts: partsWith(mol, parent, order) };
}

const G = reading(GROUPS_PRACTICE.predict);

/** The same side groups with their numbers, cited in the order of the numbers instead. */
function citedByNumber(parts: readonly NamePart[]): string {
  const end = parts.findIndex((part) => part.kind === 'stem' || part.kind === 'ring');
  const groups: NamePart[][] = [];
  parts.slice(0, end).forEach((part) => {
    if (part.kind === 'locants' || groups.length === 0) groups.push([part]);
    else groups[groups.length - 1].push(part);
  });
  const first = (group: NamePart[]) => Number(group[0].text.split(',')[0]);
  return joinParts([...groups.sort((a, b) => first(a) - first(b)).flat(), ...parts.slice(end)]);
}

export const GROUPS_RIGHT_NAME = G.named.name;
export const GROUPS_NUMBER_ORDER_NAME = citedByNumber(G.parts);

const G_GROUPS = sideGroupsOf(GROUPS_PRACTICE.predict, G.parent)
  .map((group) => ({ name: group.name, at: G.order.indexOf(group.at) + 1 }))
  .sort((a, b) => a.at - b.at);

/** The two side groups in the order the name cites them. */
const G_CITED = G.parts.filter((part) => part.kind === 'group').map((part) => part.text);

const R = reading(RINGS_PRACTICE.predict);
const R_RING = R.parent.atoms.length;
const R_SIDE = RINGS_PRACTICE.predict.atoms.length - R_RING;

/** The unbranched chain with as many carbons as the ring. */
const R_CHAIN = `${CHAIN_STEMS[R_RING]}${SINGLE}`;

export const RINGS_RIGHT_NAME = R.named.name;
/** The name that takes the short chain for the parent and the ring for its side group. */
export const RINGS_CHAIN_NAME = `hring${CHAIN_STEMS[R_RING]}ýl${CHAIN_STEMS[R_SIDE]}${SINGLE}`;
/** The name that counts every carbon as one chain. */
export const RINGS_COUNT_NAME = `${CHAIN_STEMS[R_RING + R_SIDE]}${SINGLE}`;

const B = reading(BONDS_PRACTICE.predict);
const B_SIDE = sideGroupsOf(BONDS_PRACTICE.predict, B.parent)[0].name;

export const BONDS_RIGHT_NAME = B.named.name;
/** The name counted from the other end, where the side group gets the lower number. */
export const BONDS_OTHER_END_NAME = joinParts(
  partsWith(BONDS_PRACTICE.predict, B.parent, [...B.order].reverse())
);

const Z = reading(BENZENE_PRACTICE.predict);
const Z_RING = Z.parent.atoms.length;
const Z_SIDE = BENZENE_PRACTICE.predict.atoms.length - Z_RING;
/** The ring with as many carbons and single bonds only. */
const Z_PLAIN_RING = `hring${CHAIN_STEMS[Z_RING]}${SINGLE}`;

export const BENZENE_RIGHT_NAME = Z.named.name;
/** The name that reads the ring as one with single bonds only. */
export const BENZENE_PLAIN_RING_NAME = `${CHAIN_STEMS[Z_SIDE]}ýl${Z_PLAIN_RING}`;
/** The name that takes the one carbon for the parent and the ring for its side group. */
export const BENZENE_SIDE_NAME = `${PHENYL}${CHAIN_STEMS[Z_SIDE]}${SINGLE}`;

const A = reading(ALCOHOLS_PRACTICE.predict);
const A_SIDE = sideGroupsOf(ALCOHOLS_PRACTICE.predict, A.parent)[0].name;
const A_ENDING = FAMILY_SUFFIX.alcohol;

export const ALCOHOLS_RIGHT_NAME = A.named.name;
/** The name counted from the other end, where the side group gets the lower number. */
export const ALCOHOLS_OTHER_END_NAME = joinParts(
  partsWith(ALCOHOLS_PRACTICE.predict, A.parent, [...A.order].reverse())
);

const E = reading(ACIDS_PRACTICE.predict);
/** The carbons of the part the C=O is in, and of the group on the far side of the oxygen. */
const E_NEAR = E.parent.atoms.length;
const E_GROUP = esterAlkylOf(ACIDS_PRACTICE.predict);
const E_FAR = E_GROUP?.atoms.length ?? 0;
const E_FAR_NAME = E_GROUP?.name ?? '';
/** The acid with as many carbons as the near part, and what its name becomes in an ester's. */
const E_ACID = `${CHAIN_STEMS[E_NEAR]}${SINGLE}${FAMILY_SUFFIX.acid}`;
const E_ACID_PART = `${CHAIN_STEMS[E_NEAR]}${SINGLE}${FAMILY_SUFFIX.ester}`;

export const ACIDS_RIGHT_NAME = E.named.name;
/** The two parts read the wrong way round, which is the name of another ester. */
export const ACIDS_SWAPPED_NAME = `${CHAIN_STEMS[E_NEAR]}ýl${CHAIN_STEMS[E_FAR]}${SINGLE}${FAMILY_SUFFIX.ester}`;
/** The name that counts every carbon as one chain. */
export const ACIDS_COUNT_NAME = `${CHAIN_STEMS[E_NEAR + E_FAR]}${SINGLE}${FAMILY_SUFFIX.ester}`;

const H = reading(HALOGENS_PRACTICE.predict);

export const HALOGENS_RIGHT_NAME = H.named.name;
/** The name counted from the other end, which gives the halogen the lower number. */
export const HALOGENS_OTHER_END_NAME = joinParts(
  partsWith(HALOGENS_PRACTICE.predict, H.parent, [...H.order].reverse())
);

const [PLAIN, BRANCHED, TERT] = HALOGENS_PRACTICE.further ?? [];
/** The ring whose side group is held by its end carbon. */
export const PLAIN_NAME = nameMolecule(PLAIN).name;

const T = reading(AMINES_PRACTICE.predict);
const T_CARBONS = AMINES_PRACTICE.predict.atoms.filter((atom) => atom.element === 'C').length;
/** The carbons on either side of the ether's oxygen, the larger part first. */
const T_NEAR = T.parent.atoms.length;
const T_FAR = T_CARBONS - T_NEAR;
const T_CHAIN = `${CHAIN_STEMS[T_NEAR]}${SINGLE}`;
const T_GROUP = T.parts.find((part) => part.kind === 'group')?.text ?? '';

export const AMINES_RIGHT_NAME = T.named.name;
/** The name that counts every carbon as one chain. */
export const ETHER_COUNT_NAME = `${CHAIN_STEMS[T_CARBONS]}${SINGLE}`;
/** The name built on the smaller part. */
export const ETHER_SWAPPED_NAME = `${CHAIN_STEMS[T_NEAR]}oxý${CHAIN_STEMS[T_FAR]}${SINGLE}`;

const [ON_N, NO_AMIDE, AMIDE] = AMINES_PRACTICE.further ?? [];
const ON_N_READ = reading(ON_N);
export const AMINE_RIGHT_NAME = ON_N_READ.named.name;
/** The name that counts every carbon as one chain, and the one that numbers the side group. */
export const AMINE_COUNT_NAME = `${CHAIN_STEMS[3]}${SINGLE}${FAMILY_SUFFIX.amine}`;
export const AMINE_NUMBER_NAME = AMINE_RIGHT_NAME.replace('N-', '1-');
const PLAIN_AMINE_NAME = nameMolecule(parseSmiles('CCN')).name;

const AMIDE_READ = reading(AMIDE);
export const AMIDE_NAME = AMIDE_READ.named.name;
const NO_AMIDE_NAME = nameMolecule(NO_AMIDE).name;

const A_OR_B = [
  { id: 'A', label: 'A' },
  { id: 'B', label: 'B' },
  { id: 'both', label: 'Báðar' },
];

const DRAWING_RULE =
  'Þetta er beinagrindarmynd: hvert horn og hver endi á striki er kolefni, og vetnisatómin eru ekki teiknuð.';

/** The same for a drawing with oxygen in it, where a letter stands and an OH shows its H. */
const DRAWING_RULE_OXYGEN =
  'Þetta er beinagrindarmynd: hvert horn og hver endi á striki er kolefni, O er súrefni og vetni er aðeins teiknað í OH-hópi.';

/** A name in running text stays on one line: at 360 px it would break at a hyphen. */
function Name({ children }: { children: string }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

/** Two drawings side by side, each with what it is called under it. */
function Pair({ drawings }: { drawings: { mol: Molecule; caption: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-x-4 gap-y-2 phone:gap-x-0">
      {drawings.map(({ mol, caption, label }) => (
        <figure key={caption} className="text-center">
          <LineView compact mol={mol} label={label} />
          <figcaption className="text-sm font-semibold text-warm-900 sm:text-base">
            {caption}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** What a ring with one side group shows, for a screen reader. */
const pairLabel = (mol: Molecule, by: string) => {
  const ring = mol.rings[0].length;
  return `Beinagrindarmynd: hringur með ${withCarbons(ring)}. Hópur með ${withCarbons(
    mol.atoms.length - ring
  )} er tengdur við hann með ${by === 'endakolefni' ? 'endakolefni sínu' : 'miðkolefni sínu'}.`;
};

export interface Opening {
  /** The molecule it stands before, counted from 0: the first unless said. */
  before?: number;
  setup: ReactNode;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  explanation: ReactNode;
  shown: ReactNode;
}

const shownName = (name: string, note: string) => (
  <figure className="text-center">
    <p className="text-lg font-semibold text-warm-900">{name}</p>
    <figcaption className="mt-1 text-sm text-warm-700">{note}</figcaption>
  </figure>
);

/** Every practice's predictions, in the order they are met. */
export const OPENINGS: Record<PracticeId, Opening[]> = {
  groups: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE} Lengsta keðjan hefur {G.parent.atoms.length} kolefni og á henni eru tveir
            ólíkir hliðarhópar:{' '}
            {listed(G_GROUPS.map((group) => `${group.name} á kolefni ${group.at}`))}.
          </p>
          <LineView
            mol={GROUPS_PRACTICE.predict}
            parent={G.parent.atoms}
            numbers={numbersOf(G.order)}
            label={describeNumbered(GROUPS_PRACTICE.predict, G.parent, G.order)}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'numbers', label: GROUPS_NUMBER_ORDER_NAME },
        { id: 'alphabet', label: GROUPS_RIGHT_NAME },
        { id: 'both', label: 'Bæði nöfnin eru rétt' },
      ],
      outcome: 'alphabet',
      explanation: (
        <>
          Hver sameind á eitt nafn. Ólíkir hliðarhópar (í heftinu: aukahópar) eru taldir upp í
          stafrófsröð, ekki í röð talnanna, og hvor hópur heldur sinni tölu. Sameindin heitir því{' '}
          <Name>{GROUPS_RIGHT_NAME}</Name>.
        </>
      ),
      shown: shownName(GROUPS_RIGHT_NAME, `Í stafrófinu kemur ${G_CITED.join(' á undan ')}.`),
    },
  ],
  rings: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE} Hér mynda {R_RING} kolefni hring, og við hringinn er tengd keðja með{' '}
            {R_SIDE} kolefnum.
          </p>
          <LineView
            mol={RINGS_PRACTICE.predict}
            label={`Beinagrindarmynd: hringur með ${withCarbons(R_RING)}. Við eitt kolefni hans er tengd keðja með ${withCarbons(R_SIDE)}.`}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'chain', label: RINGS_CHAIN_NAME },
        { id: 'ring', label: RINGS_RIGHT_NAME },
        { id: 'count', label: RINGS_COUNT_NAME },
      ],
      outcome: 'ring',
      explanation:
        `Nafnið er byggt á því sem hefur fleiri kolefni. Hringurinn hefur ${R_RING} og keðjan ` +
        `${R_SIDE}, svo að hringurinn ræður nafninu og keðjan verður hliðarhópur. Hringur heitir ` +
        `eins og keðja með jafnmörg kolefni, með hring- fyrir framan: ${R_CHAIN} verður ` +
        `hring${R_CHAIN}. Einn hliðarhópur á hring þarf enga tölu.`,
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={RINGS_PRACTICE.predict}
            parent={R.parent.atoms}
            label={describeMarked(RINGS_PRACTICE.predict, R.parent)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {RINGS_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
  ],
  bonds: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE} Tvöfalt strik er tvítengi. Lengsta keðjan hefur {B.parent.atoms.length}{' '}
            kolefni: tvítengið er við annan enda hennar og hliðarhópurinn, {B_SIDE}, er nær hinum.
          </p>
          <LineView
            mol={BONDS_PRACTICE.predict}
            parent={B.parent.atoms}
            label={describeMarked(BONDS_PRACTICE.predict, B.parent)}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'group', label: BONDS_OTHER_END_NAME },
        { id: 'bond', label: BONDS_RIGHT_NAME },
        { id: 'both', label: 'Bæði nöfnin eru rétt' },
      ],
      outcome: 'bond',
      explanation: (
        <>
          Tvítengið ræður númeringunni: keðjan er númeruð frá þeim enda sem gefur tvítenginu lægri
          tölu, líka þegar hliðarhópurinn fær þá hærri tölu. Talan framan við endinguna er lægri
          tala kolefnanna tveggja sem tvítengið tengir. Sameindin heitir því{' '}
          <Name>{BONDS_RIGHT_NAME}</Name>.
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={BONDS_PRACTICE.predict}
            parent={B.parent.atoms}
            numbers={numbersOf(B.order)}
            label={describeNumbered(BONDS_PRACTICE.predict, B.parent, B.order)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {BONDS_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
  ],
  benzene: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE} Hér mynda {Z_RING} kolefni hring og inni í honum er teiknaður hringur.
            Við eitt kolefni hans er tengdur hliðarhópur með {Z_SIDE} kolefni.
          </p>
          <LineView
            mol={BENZENE_PRACTICE.predict}
            label={`Beinagrindarmynd: hringur með ${withCarbons(Z_RING)} og hring teiknuðum inni í honum. Við eitt kolefni hans er tengdur hliðarhópur með ${withCarbons(Z_SIDE)}.`}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'plain', label: BENZENE_PLAIN_RING_NAME },
        { id: 'benzene', label: BENZENE_RIGHT_NAME },
        { id: 'side', label: BENZENE_SIDE_NAME },
      ],
      outcome: 'benzene',
      explanation: (
        <>
          Hringurinn sem er teiknaður inni í sexhringnum táknar tvítengi og eintengi til skiptis sem
          flakka stöðugt um hringinn. Slíkur hringur er bensenhringur og heitir bensen, en{' '}
          {Z_PLAIN_RING} hefur aðeins eintengi. Hringurinn hefur fleiri kolefni en hliðarhópurinn,
          svo að nafnið er byggt á honum: <Name>{BENZENE_RIGHT_NAME}</Name>. Bensenhringur heitir{' '}
          {PHENYL} þegar hann er sjálfur hliðarhópur á lengri keðju.
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={BENZENE_PRACTICE.predict}
            parent={Z.parent.atoms}
            label={describeMarked(BENZENE_PRACTICE.predict, Z.parent)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {BENZENE_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
  ],
  alcohols: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE_OXYGEN} Sameind með OH-hópi er alkóhól. Hér er OH-hópurinn nær öðrum enda
            keðjunnar og hliðarhópurinn, {A_SIDE}, nær hinum.
          </p>
          <LineView
            mol={ALCOHOLS_PRACTICE.predict}
            parent={A.parent.atoms}
            label={describeMarked(ALCOHOLS_PRACTICE.predict, A.parent)}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'group', label: ALCOHOLS_OTHER_END_NAME },
        { id: 'main', label: ALCOHOLS_RIGHT_NAME },
        { id: 'both', label: 'Bæði nöfnin eru rétt' },
      ],
      outcome: 'main',
      explanation: (
        <>
          OH-hópurinn er virknihópur (í heftinu: virki hópurinn). Virknihópurinn sem nafnið endar á
          er hér kallaður aðalhópur, og hann ræður númeringunni: keðjan er númeruð frá þeim enda sem
          gefur honum lægri tölu, líka þegar hliðarhópurinn fær þá hærri tölu. Nafn alkóhóls endar á
          -{A_ENDING} og talan framan við -{A_ENDING} segir á hvaða kolefni OH-hópurinn er.
          Sameindin heitir því <Name>{ALCOHOLS_RIGHT_NAME}</Name>. Tvítengt súrefni, C=O, er annar
          virknihópur: á enda keðju gefur það endinguna -{FAMILY_SUFFIX.aldehyde} (aldehýð) og inni
          í keðju eða hring endinguna -{FAMILY_SUFFIX.ketone} (ketón).
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={ALCOHOLS_PRACTICE.predict}
            parent={A.parent.atoms}
            numbers={numbersOf(A.order)}
            label={describeNumbered(ALCOHOLS_PRACTICE.predict, A.parent, A.order)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {ALCOHOLS_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
  ],
  acids: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE_OXYGEN} Hér tengir súrefni tvo hluta: keðju með {withCarbons(E_NEAR)}, sem
            C=O er í, og hóp með {withCarbons(E_FAR)}. Slík sameind er ester.
          </p>
          <LineView
            mol={ACIDS_PRACTICE.predict}
            label={`Beinagrindarmynd: keðja með ${withCarbons(E_NEAR)}. Við endakolefni hennar er tvítengt súrefni, og annað súrefni tengir það kolefni við hóp með ${withCarbons(E_FAR)}.`}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'swapped', label: ACIDS_SWAPPED_NAME },
        { id: 'ester', label: ACIDS_RIGHT_NAME },
        { id: 'count', label: ACIDS_COUNT_NAME },
      ],
      outcome: 'ester',
      explanation: (
        <>
          Karboxýlsýra endar á COOH: kolefni með tvítengt súrefni og OH-hóp. Kolefnið í COOH telst
          með í keðjunni og er númer 1, og nafnið endar á -{FAMILY_SUFFIX.acid}: {E_ACID}. Hópurinn
          sem nafnið endar á er hér kallaður aðalhópur. Í ester er kolefni komið í stað vetnisins í
          OH-hópnum. Nafn esters er í tveimur hlutum. Seinni hlutinn er keðjan sem C=O er í: nafn
          sýrunnar, {E_ACID}, verður {E_ACID_PART}. Fremst stendur hópurinn hinum megin við
          súrefnið, {E_FAR_NAME}, án tölu. Sameindin heitir því <Name>{ACIDS_RIGHT_NAME}</Name>.{' '}
          <Name>{capitalised(ACIDS_SWAPPED_NAME)}</Name> er önnur sameind, þar sem C=O er í hlutanum
          með {withCarbons(E_FAR)}.
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={ACIDS_PRACTICE.predict}
            parent={E.parent.atoms}
            numbers={numbersOf(E.order)}
            label={describeNumbered(ACIDS_PRACTICE.predict, E.parent, E.order)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {ACIDS_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
  ],
  halogens: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE} Cl er klóratóm. Klór er halógen, eins og flúor, bróm og joð, og halógen
            er hliðarhópur í nafni.
          </p>
          <LineView
            mol={HALOGENS_PRACTICE.predict}
            parent={H.parent.atoms}
            label={describeMarked(HALOGENS_PRACTICE.predict, H.parent)}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'halogen', label: HALOGENS_OTHER_END_NAME },
        { id: 'first', label: HALOGENS_RIGHT_NAME },
        { id: 'both', label: 'Bæði nöfnin eru rétt' },
      ],
      outcome: 'first',
      explanation: (
        <>
          Halógen er hliðarhópur eins og metýl og hefur engan forgang í númeringunni. Keðjan er
          númeruð frá þeim enda sem fyrsti hliðarhópurinn er nær, og hér er það metýl á kolefni 2.
          Halógeninn heitir sínu nafni, án endingar, og fer í stafrófsröðina með hinum: klór á undan
          metýl. Sameindin heitir því <Name>{HALOGENS_RIGHT_NAME}</Name>.
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={HALOGENS_PRACTICE.predict}
            parent={H.parent.atoms}
            numbers={numbersOf(H.order)}
            label={describeNumbered(HALOGENS_PRACTICE.predict, H.parent, H.order)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {HALOGENS_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
    {
      before: 3,
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            Á báðum hringjunum er hliðarhópur með þremur kolefnum. Á A er hann tengdur með
            endakolefni sínu, á B með miðkolefninu.
          </p>
          <Pair
            drawings={[
              { mol: PLAIN, caption: 'A', label: `A. ${pairLabel(PLAIN, 'endakolefni')}` },
              { mol: BRANCHED, caption: 'B', label: `B. ${pairLabel(BRANCHED, 'miðkolefni')}` },
            ]}
          />
        </>
      ),
      question: `Hvor sameindin heitir ${PLAIN_NAME}?`,
      options: A_OR_B,
      outcome: 'A',
      explanation: (
        <>
          Própýl er óslitin keðja, tengd með endakolefninu. Hópurinn á B greinist og heitir{' '}
          {ISOPROPYL} (líka <Name>própan-2-ýl</Name>). Þegar þrjú kolefni eru öll tengd við það
          fjórða heitir hópurinn <Name>{TERT_BUTYL}</Name>. Í stafrófsröðinni telst ísó- með í
          nafninu en tert- ekki.
        </>
      ),
      shown: (
        <Pair
          drawings={[
            {
              mol: BRANCHED,
              caption: ISOPROPYL,
              label: pairLabel(BRANCHED, 'miðkolefni'),
            },
            { mol: TERT, caption: TERT_BUTYL, label: pairLabel(TERT, 'miðkolefni') },
          ]}
        />
      ),
    },
  ],
  amines: [
    {
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            {DRAWING_RULE} O er súrefni. Hér er það á milli tveggja kolefna og ekkert C=O er í
            sameindinni. Slík sameind er eter.
          </p>
          <LineView
            mol={AMINES_PRACTICE.predict}
            label={`Beinagrindarmynd: súrefni á milli tveggja hópa, annar er með ${withCarbons(T_NEAR)} og hinn með ${withCarbons(T_FAR)}.`}
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'count', label: ETHER_COUNT_NAME },
        { id: 'swapped', label: ETHER_SWAPPED_NAME },
        { id: 'ether', label: AMINES_RIGHT_NAME },
      ],
      outcome: 'ether',
      explanation: (
        <>
          Súrefnið slítur keðjuna í tvo hluta. Nafnið er byggt á stærri hlutanum, sem hefur {T_NEAR}{' '}
          kolefni: {T_CHAIN}. Smærri hlutinn og súrefnið eru saman einn hliðarhópur og nafn hans
          endar á -oxý: {T_GROUP}. Talan segir á hvaða kolefni súrefnið er. Sameindin heitir því{' '}
          <Name>{AMINES_RIGHT_NAME}</Name>.
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={AMINES_PRACTICE.predict}
            parent={T.parent.atoms}
            numbers={numbersOf(T.order)}
            label={describeNumbered(AMINES_PRACTICE.predict, T.parent, T.order)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {AMINES_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
    {
      before: 2,
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            N er nitur og myndar þrjú tengi. Sameind með nituratómi á keðju er amín og nafn hennar
            endar á -{FAMILY_SUFFIX.amine}: CH₃CH₂NH₂ heitir {PLAIN_AMINE_NAME}. Hér er metýl að
            auki, tengt við nituratómið.
          </p>
          <LineView
            mol={ON_N}
            label="Beinagrindarmynd: nituratóm á milli tveggja hópa, annar er með tveimur kolefnum og hinn með einu kolefni."
          />
        </>
      ),
      question: 'Hvað heitir sameindin?',
      options: [
        { id: 'count', label: AMINE_COUNT_NAME },
        { id: 'number', label: AMINE_NUMBER_NAME },
        { id: 'n', label: AMINE_RIGHT_NAME },
      ],
      outcome: 'n',
      explanation: (
        <>
          Nituratómið slítur keðjuna eins og súrefnið í eter, svo að nafnið er byggt á stærri
          hlutanum: etan. Metýlhópurinn er ekki á kolefni og getur því ekki fengið tölu kolefnis.
          Hann fær stafinn N, sem segir að hann sé tengdur við nituratómið. Í{' '}
          <Name>{AMINE_NUMBER_NAME}</Name> væri metýl á kolefni 1.
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={ON_N}
            parent={ON_N_READ.parent.atoms}
            label={describeMarked(ON_N, ON_N_READ.parent)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">
            {AMINE_RIGHT_NAME}
          </figcaption>
        </figure>
      ),
    },
    {
      before: 4,
      setup: (
        <>
          <p className="mb-3 text-sm text-warm-700">
            Amíð er myndað úr karboxýlsýru: nituratóm er komið í stað OH-hópsins í COOH. Í báðum
            sameindunum hér eru C=O og NH₂-hópur.
          </p>
          <Pair
            drawings={[
              {
                mol: NO_AMIDE,
                caption: 'A',
                label:
                  'A. Beinagrindarmynd: keðja með þremur kolefnum. Tvítengt súrefni er á miðkolefninu og NH₂-hópur á endakolefni.',
              },
              {
                mol: AMIDE,
                caption: 'B',
                label:
                  'B. Beinagrindarmynd: keðja með þremur kolefnum. Tvítengt súrefni og NH₂-hópur eru bæði á sama endakolefni.',
              },
            ]}
          />
        </>
      ),
      question: 'Hvor sameindin er amíð?',
      options: A_OR_B,
      outcome: 'B',
      explanation: (
        <>
          Í amíði eru C=O og nituratómið á sama kolefni, eins og C=O og OH í karboxýlsýru. Það á
          aðeins við um B, sem heitir {AMIDE_NAME}. Kolefnið í amíðhópnum er númer 1 og talan er
          ekki skrifuð. Í A er NH₂-hópurinn á öðru kolefni en C=O. Þar er C=O aðalhópurinn og NH₂
          hliðarhópurinn amínó: <Name>{NO_AMIDE_NAME}</Name>.
        </>
      ),
      shown: (
        <figure className="text-center">
          <LineView
            compact
            mol={AMIDE}
            parent={AMIDE_READ.parent.atoms}
            label={describeMarked(AMIDE, AMIDE_READ.parent)}
          />
          <figcaption className="mt-1 text-lg font-semibold text-warm-900">{AMIDE_NAME}</figcaption>
        </figure>
      ),
    },
  ],
};
