/**
 * σ- og π-tengi í stærri sameindum: part 3's two questions on σ and π bonds, asked of whole
 * molecules drawn as lines. Written for the third week of the elective EFNA3LÍ05 (Siggi,
 * 2026-12-28), whose students mark each carbon's svigrúmablöndun in a drawing and count the
 * bonds of a molecule.
 *
 * A molecule is one line of structure and a name. The svigrúmablöndun, both counts, the slips
 * and the reasons are worked out from it (`utils/bonding.ts`).
 */
import { hydrogensOn, neighbours, parseSmiles, type Molecule } from '@shared/engine/molecule';
import { describeCarbon } from '@shared/engine/moleculeWords';

import {
  carbonsOf,
  countBonds,
  hybridOn,
  REGIONS,
  regionsOn,
  type BondCounts,
  type CarbonHybrid,
} from '../utils/bonding';

export const BONDS_TITLE = 'σ- og π-tengi í stærri sameindum';

export interface BondsItem {
  name: string;
  /** What the substance is known for. It says nothing of the bonds. */
  about: string;
  mol: Molecule;
}

const item = (name: string, about: string, smiles: string): BondsItem => ({
  name,
  about,
  mol: parseSmiles(smiles),
});

/** From three carbons to ten. The third is the trap: two double bonds on one carbon are sp. */
export const BONDS_ITEMS: readonly BondsItem[] = [
  item('Própanon (asetón)', 'Leysir naglalakk.', 'CC(=O)C'),
  item('Bút-1-en-3-ýn', 'Var lengi hráefni í gervigúmmí.', 'C=CC#C'),
  item('Própa-1,2-díen', 'Er í gasi sem er notað við logsuðu.', 'C=C=C'),
  item('Sorbínsýra', 'Rotvarnarefni í osti og brauði.', 'CC=CC=CC(=O)O'),
  item('Límónen', 'Gefur appelsínuberki lyktina.', 'CC1=CCC(CC1)C(=C)C'),
  item('Parasetamól', 'Verkjalyf sem lækkar líka hita.', 'CC(=O)NC1=CC=C(O)C=C1'),
];

/** The molecule the section opens on. No question asks about it. */
export const EXAMPLE: BondsItem = item('Própen', '', 'C=CC');

/* ------------------------------------------------------------------------------------ */
/* The prediction it opens on                                                            */
/* ------------------------------------------------------------------------------------ */

const example = countBonds(EXAMPLE.mol);

export const PREDICTION = {
  setup:
    'Þetta er própen. Hver endi og hvert horn á línu er kolefni. Vetnisatómin eru ekki teiknuð.',
  question: 'Hve mörg σ-tengi eru í própensameindinni?',
  // Between the carbons alone, every line of the drawing, all bonds to all atoms, and every
  // line of the whole drawing.
  options: [example.drawn, example.lines, example.sigma, example.sigma + example.pi].map(
    (count) => ({ id: String(count), label: String(count) })
  ),
  outcome: String(example.sigma),
  explanation: `Kolefni hefur alltaf fjögur tengi. Þau sem vantar á teikninguna eru við vetni, ${example.toHydrogen} alls, og þau eru öll σ-tengi. Á milli kolefnanna eru ${example.drawn} σ-tengi. Seinni línan í tvítenginu er π-tengi.`,
};

/** What the drawing leaves out, on the page of rules. */
export const HYDROGEN_NOTE =
  'Kolefni hefur alltaf fjögur tengi. Sýni teikningin færri línur frá kolefni eru tengin sem vantar við vetni. Þau eru líka σ-tengi.';

/**
 * A drawing in words, for a screen reader: its carbons and what is bonded to each, as drawn, and
 * the hydrogens once they are drawn in.
 */
export function drawingWords(mol: Molecule, hydrogensDrawn: boolean): string {
  const carbons = carbonsOf(mol).map((id) => {
    const count = hydrogensOn(mol, id);
    const vetni = count === 1 ? '1 vetnisatóm' : `${count} vetnisatóm`;
    return hydrogensDrawn && count > 0
      ? `${describeCarbon(mol, id)} Á því ${count === 1 ? 'er' : 'eru'} ${vetni}.`
      : describeCarbon(mol, id);
  });
  return `Grindarmynd. ${carbons.join(' ')}`;
}

/**
 * Braces, for `Unbroken`, around what a line may not end inside: `σ-tengi`, which a browser
 * breaks at its hyphen, and a sum.
 */
export const keptWhole = (text: string): string =>
  text.replace(/\d+ \+ \d+ = \d+|[σπ]-\p{L}+/gu, '{$&}');

/** The key to a drawing whose lines are coloured by kind. */
export const LINE_KEY = { sigma: 'σ-tengi', pi: 'π-tengi' };

/* ------------------------------------------------------------------------------------ */
/* Step 1: every carbon's svigrúmablöndun                                                */
/* ------------------------------------------------------------------------------------ */

export const MARK_QUESTION = 'Hvaða svigrúmablöndun hefur hvert kolefni?';
export const MARK_HOW = 'Veldu gerð og ýttu svo á kolefnin sem hafa hana.';
export const MARK_HINT =
  'Teldu atómin sem kolefnið tengist, vetnisatómin líka. Hvert þeirra er eitt svæði rafeindaþéttleika, hvort sem tengið er eintengi, tvítengi eða þrítengi. Fjögur svæði eru sp³, þrjú sp² og tvö sp.';

export type Marks = ReadonlyMap<number, CarbonHybrid>;

export const rightMarks = (mol: Molecule): Map<number, CarbonHybrid> =>
  new Map(carbonsOf(mol).map((id) => [id, hybridOn(mol, id)]));

const wrongMarks = (mol: Molecule, marks: Marks): number[] =>
  carbonsOf(mol).filter((id) => marks.get(id) !== hybridOn(mol, id));

export const marksRight = (mol: Molecule, marks: Marks): boolean =>
  wrongMarks(mol, marks).length === 0;

const REGION_WORD: Record<number, string> = { 2: 'tvö', 3: 'þrjú', 4: 'fjögur' };

/**
 * A first wrong marking: how many are wrong, and the slip the first of them shows. It says
 * neither which carbon nor what it should be.
 */
export function markSlip(mol: Molecule, marks: Marks): string {
  const wrong = wrongMarks(mol, marks);
  const count =
    wrong.length === 1
      ? 'Eitt kolefni er rangt merkt.'
      : `${wrong.length} kolefni eru rangt merkt.`;
  // Every line counted, a double bond as two: four on any carbon.
  if (wrong.some((id) => marks.get(id) === 'sp³'))
    return `${count} Kolefni með tvítengi eða þrítengi getur ekki verið sp³. Margfalt tengi er aðeins eitt svæði, sama hvað línurnar eru margar.`;
  // Only what is drawn counted: the hydrogens are missing.
  const drawnOnly = (id: number) =>
    hydrogensOn(mol, id) > 0 && REGIONS[marks.get(id)!] === neighbours(mol, id).length;
  if (wrong.some(drawnOnly))
    return `${count} Mundu eftir vetnisatómunum sem teikningin sýnir ekki. Hvert þeirra er líka eitt svæði.`;
  const claimed = marks.get(wrong[0])!;
  return `${count} Merkingin ${claimed} segir að svæðin um kolefnið séu ${REGION_WORD[REGIONS[claimed]]}. Teldu þau aftur.`;
}

/** Why each kind of carbon in this molecule is what it is. */
export function markReason(mol: Molecule): string {
  const carbons = carbonsOf(mol);
  const orders = (id: number) => neighbours(mol, id).map((next) => next.bond.order);
  const has = (test: (id: number) => boolean) => carbons.some(test);
  const lines: string[] = [];
  if (has((id) => regionsOn(mol, id) === 4))
    lines.push('Kolefni sem hefur aðeins eintengi er með fjögur svæði og er sp³.');
  if (has((id) => regionsOn(mol, id) === 3))
    lines.push('Kolefni með eitt tvítengi er með þrjú svæði og er sp².');
  if (has((id) => orders(id).includes(3)))
    lines.push('Kolefni með þrítengi er með tvö svæði og er sp.');
  if (has((id) => orders(id).filter((order) => order === 2).length === 2))
    lines.push(
      'Kolefnið í miðjunni hefur tvö tvítengi. Tvítengin eru tvö svæði, svo að kolefnið er sp.'
    );
  return lines.join(' ');
}

/* ------------------------------------------------------------------------------------ */
/* Step 2: how many σ and how many π bonds                                               */
/* ------------------------------------------------------------------------------------ */

export const COUNT_QUESTION = 'Hve mörg σ-tengi og π-tengi eru í allri sameindinni?';
export const COUNT_HINT =
  'Á milli tveggja atóma sem tengjast er alltaf eitt σ-tengi. Tvítengi bætir við einu π-tengi og þrítengi tveimur. Kolefni hefur fjögur tengi: þau sem vantar á teikninguna eru við vetni.';
export const COUNT_ASK = 'Skrifaðu heila tölu í báða reitina.';

const SIGMA_RIGHT = 'Fjöldi σ-tengja er réttur. Skoðaðu π-tengin aftur.';
const PI_RIGHT = 'Fjöldi π-tengja er réttur. Skoðaðu σ-tengin aftur.';
const DRAWN_IN = 'Nú eru vetnisatómin teiknuð inn.';

function sigmaSlip(bonds: BondCounts, sigma: number): string {
  if (sigma === bonds.lines && bonds.pi > 0)
    return `Þú taldir allar línurnar á teikningunni. Hún sýnir ekki vetnisatómin og aðeins ein lína í margföldu tengi er σ-tengi. ${DRAWN_IN}`;
  if (sigma === bonds.drawn || sigma === bonds.drawn + bonds.onLetters)
    return `Teikningin sýnir ekki vetnisatómin á kolefnunum. Tengin við þau eru líka σ-tengi. ${DRAWN_IN}`;
  if (sigma === bonds.sigma + bonds.pi)
    return `Þú taldir π-tengin með. Aðeins ein lína í margföldu tengi er σ-tengi. ${DRAWN_IN}`;
  if (bonds.onLetters > 0 && sigma === bonds.sigma - bonds.onLetters)
    return `Vetni sem standa við bókstaf, eins og í OH, eru líka bundin með σ-tengi. ${DRAWN_IN}`;
  return `Kolefni hefur alltaf fjögur tengi. Notaðu það til að finna hve mörg vetnisatóm eru á hverju kolefni. ${DRAWN_IN}`;
}

function piSlip(bonds: BondCounts, pi: number): string {
  if (bonds.triples > 0 && pi === bonds.doubles + bonds.triples)
    return 'Þrítengi er ekki eins og tvítengi: í því eru þrjú tengi og aðeins eitt þeirra er σ-tengi.';
  if (pi === 2 * bonds.doubles + 3 * bonds.triples)
    return 'Ein lína í hverju margföldu tengi er σ-tengi, svo ekki eru allar línurnar π-tengi.';
  return 'π-tengi eru aðeins í tvítengjum og þrítengjum.';
}

/**
 * A first wrong pair of counts: which of them is right, and the slip the other one fits. A
 * wrong number of σ bonds is nearly always about the hydrogens, so they are drawn in for the
 * second try, where there is something to count.
 */
export function countsSlip(mol: Molecule, sigma: number, pi: number): string {
  const bonds = countBonds(mol);
  if (sigma === bonds.sigma) return `${SIGMA_RIGHT} ${piSlip(bonds, pi)}`;
  if (pi === bonds.pi) return `${PI_RIGHT} ${sigmaSlip(bonds, sigma)}`;
  if (sigma === bonds.pi && pi === bonds.sigma)
    return `Athugaðu hvort er hvort: σ-tengi er í hverju einasta tengi, en π-tengi aðeins í margföldum tengjum. ${DRAWN_IN}`;
  return `Hvorug talan er rétt. ${sigmaSlip(bonds, sigma)}`;
}

export const countsRight = (mol: Molecule, sigma: number, pi: number): boolean => {
  const bonds = countBonds(mol);
  return sigma === bonds.sigma && pi === bonds.pi;
};

/** `19 σ-tengi og 1 π-tengi`. */
export const countsLabel = (mol: Molecule): string => {
  const { sigma, pi } = countBonds(mol);
  return `${sigma} σ-tengi og ${pi} π-tengi`;
};

/** Where each number comes from. */
export function countsReason(mol: Molecule): string {
  const { sigma, pi, drawn, toHydrogen, doubles, triples } = countBonds(mol);
  const inDoubles = doubles === 1 ? 'eitt í tvítenginu' : 'eitt í hverju tvítengi';
  const where =
    pi === 1
      ? 'π-tengið er eitt, í tvítenginu.'
      : `π-tengin eru ${pi}: ${[doubles > 0 && inDoubles, triples > 0 && 'tvö í þrítenginu']
          .filter(Boolean)
          .join(' og ')}.`;
  return `${drawn} σ-tengi eru á milli atómanna sem teikningin sýnir og ${toHydrogen} við vetni: ${drawn} + ${toHydrogen} = ${sigma}. ${where}`;
}
