/**
 * The pictures over three of Kanna's questions, where no graph poses them: the four hydrides of
 * group 14 in their sizes, ethanol beside dimethyl ether, and the two kinds of bond in water.
 * Each shows what the question is about, with a question mark for what it asks
 * (docs/drawing-style.md).
 */

import {
  Ball,
  CardPicture,
  ELEMENT_VISUALS,
  SmallMolecule,
  Stick,
  Unknown,
  type MoleculeName,
} from '@shared/components';

import { GROUP_14_MASSES, HYDROGEN_BOND_SHARE, ISOMERS } from '../data/hydrides';

const colour = (el: string) => ELEMENT_VISUALS[el].color;
const atomKeys = (elements: [string, string][]) =>
  elements.map(([el, name]) => ({
    color: colour(el),
    edge: el === 'H' ? '#94a3b8' : undefined,
    name,
  }));

const ROW: { name: MoleculeName; formula: keyof typeof GROUP_14_MASSES }[] = [
  { name: 'CH4', formula: 'CH₄' },
  { name: 'SiH4', formula: 'SiH₄' },
  { name: 'GeH4', formula: 'GeH₄' },
  { name: 'SnH4', formula: 'SnH₄' },
];

/** CH₄ to SnH₄, each larger than the one before, under an arrow of what is asked. */
export function HydrideRow() {
  return (
    <CardPicture
      width={480}
      height={104}
      label="Sameindirnar CH₄, SiH₄, GeH₄ og SnH₄ í röð niður flokk 14, hver stærri og þyngri en sú á undan. Suðumark þeirra er það sem spurt er um."
      columns={ROW.map(({ formula }, i) => ({
        at: 60 + i * 120,
        name: formula,
        value: `${GROUP_14_MASSES[formula]} g/mól`,
      }))}
      notes={[{ x: 210, y: 11, text: 'Suðumark' }]}
    >
      <path
        d="M20 11 H150 M302 11 H458 M449 5 L458 11 L449 17"
        fill="none"
        stroke="#a8a29e"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Unknown x={284} y={11} size={26} />
      {ROW.map(({ name }, i) => (
        <SmallMolecule key={name} name={name} x={60 + i * 120} y={64} scale={2.7} />
      ))}
    </CardPicture>
  );
}

/** Ethanol and dimethyl ether, atom by atom: the same atoms, joined another way. */
export function IsomerPicture() {
  return (
    <CardPicture
      width={480}
      height={112}
      label="Etanól og dímetýleter, atóm fyrir atóm: í etanóli er eitt vetnisatóm á súrefninu, í dímetýleter eru öll vetnisatómin á kolefni. Suðumark þeirra er það sem spurt er um."
      columns={[
        { at: 130, name: `Etanól, ${ISOMERS.etanol.formula}`, value: 'Suðumark ?', asked: true },
        { at: 350, name: `Dímetýleter, ${ISOMERS.eter.formula}`, value: 'Suðumark ?', asked: true },
      ]}
      keys={atomKeys([
        ['O', 'O'],
        ['C', 'C'],
        ['H', 'H'],
      ])}
    >
      <SmallMolecule name="C2H5OH" x={130} y={56} scale={4.6} />
      <SmallMolecule name="CH3OCH3" x={350} y={52} scale={4.6} />
    </CardPicture>
  );
}

const O1 = { x: 112, y: 52 };
const H1 = { x: 206, y: 52 };
const O2 = { x: 366, y: 52 };
const BOND = '#94a3b8';

/** Two water molecules: the covalent bond within one, and the hydrogen bond from it to the other. */
export function BondPicture({ revealed }: { revealed: boolean }) {
  const { from, to } = HYDROGEN_BOND_SHARE;
  return (
    <CardPicture
      width={480}
      height={112}
      label={`Tvær vatnssameindir. Samgilt tengi heldur H við O í annarri þeirra og vetnistengi liggur frá því H-atómi að O í hinni. ${
        revealed
          ? `Styrkur vetnistengisins er um ${from} til ${to} % af styrk samgilda tengisins.`
          : 'Styrkur vetnistengisins er það sem spurt er um.'
      }`}
      columns={[
        { at: 160, name: 'Samgilt tengi', value: 'Styrkur 100 %' },
        {
          at: 292,
          name: 'Vetnistengi',
          value: revealed ? `Um ${from} til ${to} %` : 'Styrkur ?',
          asked: !revealed,
        },
      ]}
    >
      <Stick x1={O1.x} y1={O1.y} x2={H1.x} y2={H1.y} color={BOND} width={13} />
      <Stick x1={O1.x} y1={O1.y} x2={78} y2={96} color={BOND} width={13} />
      <Stick x1={O2.x} y1={O2.y} x2={424} y2={18} color={BOND} width={13} />
      <Stick x1={O2.x} y1={O2.y} x2={414} y2={92} color={BOND} width={13} />
      <path
        d={`M${H1.x + 24} ${H1.y} H${O2.x - 32}`}
        fill="none"
        stroke="#0f766e"
        strokeWidth={6}
        strokeDasharray="0.1 13"
        strokeLinecap="round"
        data-hydrogen-bond
      />
      <Ball {...O1} r={27} color={colour('O')} text="O" textColor="#ffffff" textSize={24} />
      <Ball {...O2} r={27} color={colour('O')} text="O" textColor="#ffffff" textSize={24} />
      {[H1, { x: 78, y: 92 }, { x: 424, y: 20 }, { x: 414, y: 90 }].map((h) => (
        <Ball
          key={`${h.x}`}
          {...h}
          r={18}
          color={colour('H')}
          text="H"
          textSize={18}
          stroke="#94a3b8"
        />
      ))}
    </CardPicture>
  );
}
