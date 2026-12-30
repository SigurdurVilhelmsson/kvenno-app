import {
  chargeOf,
  gives,
  overfull,
  push,
  sameScene,
  type Arrow,
  type Scene,
  type SceneElement,
} from '../engine/push';
import { ELEMENT_WORDS } from '../engine/sceneWords';
import {
  AMMONIA_HYDRONIUM,
  AMMONIA_IODOMETHANE,
  BUTENE_HYDROGEN_BROMIDE,
  BUTYL_CATION_BROMIDE,
  CATION_WATER,
  HYDROXIDE_HYDROGEN_CHLORIDE,
  HYDROXIDE_PROPANONE,
  TERT_BUTYL_BROMIDE,
} from './scenes';

export const ORVAR_TITLE = '2. Sveigðar örvar';

export interface ArrowTask {
  id: string;
  /** What meets what, in words. */
  setup: string;
  /** The reaction as an equation. Braces keep a formula on one line. */
  equation: string;
  scene: Scene;
  arrows: readonly Arrow[];
  /** Where the atoms stand once the arrows are right: what has left drifts off. */
  after: Readonly<Record<string, [number, number]>>;
  hint: string;
  why: string;
}

export const ARROW_TASKS: readonly ArrowTask[] = [
  {
    id: 'hcl',
    setup: 'Hýdroxíðjón tekur róteind frá vetnisklóríði.',
    equation: 'HO⁻ + HCl → H₂O + Cl⁻',
    scene: HYDROXIDE_HYDROGEN_CHLORIDE,
    arrows: [
      { from: { atom: 'O' }, to: 'H' },
      { from: { bond: 'H-Cl' }, to: 'Cl' },
    ],
    after: { O: [90, 60], Cl: [240, 60] },
    hint: 'Eitt tengi myndast og eitt rofnar, svo örvarnar eru tvær. Önnur byrjar á ótengdu pari og hin á tengi.',
    why: 'Súrefnið gefur ótengt par í nýtt tengi við vetnið. Vetni rúmar aðeins eitt tengi, svo parið í H–Cl fer til klórsins.',
  },
  {
    id: 'hydronium',
    setup: 'Ammóníak tekur róteind frá H₃O⁺.',
    equation: 'NH₃ + H₃O⁺ → NH₄⁺ + H₂O',
    scene: AMMONIA_HYDRONIUM,
    arrows: [
      { from: { atom: 'N' }, to: 'H' },
      { from: { bond: 'H-O' }, to: 'O' },
    ],
    after: { N: [94, 60], O: [244, 60] },
    hint: 'Hvor sameindin á ótengt par og er óhlaðin? Þaðan kemur fyrri örin.',
    why: 'Nitrið gefur sitt eina ótengda par í nýtt tengi við vetnið. Parið í gamla tenginu fer til súrefnisins, sem missir við það plúsinn.',
  },
  {
    id: 'jodmetan',
    setup: 'Ammóníak hvarfast við joðmetan.',
    equation: 'NH₃ + CH₃I → CH₃NH₃⁺ + I⁻',
    scene: AMMONIA_IODOMETHANE,
    arrows: [
      { from: { atom: 'N' }, to: 'C' },
      { from: { bond: 'C-I' }, to: 'I' },
    ],
    after: { N: [86, 70], I: [250, 70] },
    hint: 'Kolefni rúmar fjögur tengi. Þegar nýtt kemur þarf eitt að fara um leið.',
    why: 'Nitrið gefur ótengt par í nýtt tengi við kolefnið. Um leið fer parið í C–I til joðsins, svo kolefnið hefur áfram fjögur tengi.',
  },
  {
    id: 'rofnar',
    setup: 'Tengið á milli kolefnis og bróms rofnar af sjálfu sér.',
    equation: '(CH₃)₃CBr → (CH₃)₃C⁺ + Br⁻',
    scene: TERT_BUTYL_BROMIDE,
    arrows: [{ from: { bond: 'C-Br' }, to: 'Br' }],
    after: { Br: [214, 90] },
    hint: 'Hér myndast ekkert nýtt tengi. Hvort atómið fær parið úr tenginu?',
    why: 'Ein ör nægir: parið í tenginu fer til brómsins. Kolefnið missir par og verður jákvætt hlaðið.',
  },
  {
    id: 'vatn',
    setup: 'Vatn mætir katjóninni sem myndaðist.',
    equation: '(CH₃)₃C⁺ + H₂O → (CH₃)₃COH₂⁺',
    scene: CATION_WATER,
    arrows: [{ from: { atom: 'O' }, to: 'C' }],
    after: { O: [174, 90] },
    hint: 'Örin byrjar þar sem parið er, ekki þar sem plúsinn er.',
    why: 'Súrefnið gefur ótengt par í nýtt tengi við kolefnið. Súrefnið deilir nú pari sem það átti eitt og verður því jákvætt hlaðið.',
  },
  {
    id: 'buten',
    setup: 'Bút-2-en mætir vetnisbrómíði. Þetta er fyrra skrefið.',
    equation: 'CH₃CHCHCH₃ + HBr → CH₃CH₂CHCH₃⁺ + Br⁻',
    scene: BUTENE_HYDROGEN_BROMIDE,
    arrows: [
      { from: { bond: 'b-c' }, to: 'H' },
      { from: { bond: 'H-Br' }, to: 'Br' },
    ],
    after: { H: [108, 54], Br: [219, 28] },
    hint: 'Hvorki kolefnin né vetnið eiga ótengt par. Hvar eru þá rafeindir sem geta farið í nýtt tengi?',
    why: 'π-tengið gefur parið í nýtt tengi við vetnið og parið í H–Br fer til brómsins. Hitt kolefnið í tvítenginu missir par og verður jákvætt hlaðið.',
  },
  {
    id: 'butyl',
    setup: 'Seinna skrefið: brómíðjónin mætir katjóninni.',
    equation: 'CH₃CH₂CHCH₃⁺ + Br⁻ → CH₃CH₂CHBrCH₃',
    scene: BUTYL_CATION_BROMIDE,
    arrows: [{ from: { atom: 'Br' }, to: 'c' }],
    after: { Br: [176, 50] },
    hint: 'Hér myndast eitt tengi og ekkert rofnar.',
    why: 'Brómíðjónin gefur ótengt par í nýtt tengi við jákvætt hlaðna kolefnið. Eftir það er hvorugt hlaðið.',
  },
  {
    id: 'propanon',
    setup: 'Hýdroxíðjón ræðst á própanon.',
    equation: 'HO⁻ + CH₃COCH₃ → (CH₃)₂C(OH)O⁻',
    scene: HYDROXIDE_PROPANONE,
    arrows: [
      { from: { atom: 'O' }, to: 'C' },
      { from: { bond: 'C-k' }, to: 'k' },
    ],
    after: { O: [100, 78] },
    hint: 'Kolefnið hefur þegar fjögur tengi. Eitt par í tvítenginu þarf að víkja.',
    why: 'Súrefnið í OH⁻ gefur par í nýtt tengi við kolefnið. Parið í π-tenginu fer til hins súrefnisins, sem verður neikvætt hlaðið. σ-tengið er eftir.',
  },
];

export const arrowsRight = (task: ArrowTask, arrows: readonly Arrow[]): boolean =>
  arrows.length === task.arrows.length &&
  arrows.every(({ from }) => gives(task.scene, from)) &&
  sameScene(push(task.scene, arrows), push(task.scene, task.arrows));

const HALOGENS: readonly SceneElement[] = ['F', 'Cl', 'Br', 'I'];
const capital = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}`;

/** What is wrong with the student's arrows, from what the arrows do. */
export function arrowSlip(task: ArrowTask, arrows: readonly Arrow[]): string {
  const { scene } = task;
  const empty = arrows.find(({ from }) => !gives(scene, from));
  if (empty && 'atom' in empty.from) {
    const { element } = scene.atoms.find(({ id }) => id === (empty.from as { atom: string }).atom)!;
    return `Ein örin byrjar á atómi án ótengds pars: ${ELEMENT_WORDS[element].bare}. Ör byrjar þar sem rafeindirnar eru, á ótengdu pari eða í tengi og endar þar sem þær lenda.`;
  }
  const after = push(scene, arrows);
  const [crowded] = overfull(after);
  if (crowded) {
    const { the } = ELEMENT_WORDS[crowded.element];
    if (crowded.element === 'H') {
      return 'Nú er vetnið með tvö tengi. Það rúmar aðeins tvær rafeindir, svo gamla tengið þarf að rofna um leið.';
    }
    if (crowded.element === 'C') {
      return 'Nú er kolefnið með fimm tengi. Það rúmar aðeins átta rafeindir, svo eitt par þarf að víkja um leið.';
    }
    return `Nú eru fleiri en átta rafeindir í kringum ${the}. Það getur ekki tekið við pari nema annað fari.`;
  }
  const stripped = after.atoms.find(
    ({ id, element }) => HALOGENS.includes(element) && chargeOf(after, id) > 0
  );
  if (stripped) {
    const { the, bare } = ELEMENT_WORDS[stripped.element];
    return `${capital(the)} er nú jákvætt hlaðið. ${capital(bare)} er rafneikvætt og heldur parinu þegar tengi þess rofnar.`;
  }
  const bondsOf = (one: Scene) => one.bonds.length;
  if (bondsOf(after) < bondsOf(push(scene, task.arrows))) {
    return 'Tengi rofnar, en nýja tengið í myndefnunum vantar.';
  }
  return 'Örvarnar gefa ekki myndefnin í jöfnunni. Berðu saman hvar tengin og hleðslurnar lenda.';
}
