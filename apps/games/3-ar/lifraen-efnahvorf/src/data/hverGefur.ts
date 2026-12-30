import { atomOf, bondsOn, chargeOf, type Scene, type Source } from '../engine/push';
import {
  AMMONIA,
  BROMOETHANE,
  ETHANOL,
  HYDROGEN_BROMIDE,
  HYDROXIDE,
  PROPANONE,
  PROPENE,
  PROPYNE,
  TERT_BUTYL_CATION,
} from './scenes';

export const HVER_GEFUR_TITLE = '1. Kjarnsækin og rafsækin efni';

/** Why a marked atom or bond gives a pair of electrons, or takes one. */
export type Reason = 'par' | 'pi' | 'plus' | 'delta';

export const REASONS: readonly { id: Reason; text: string }[] = [
  { id: 'par', text: 'Kjarnsækið: hér er ótengt rafeindapar' },
  { id: 'pi', text: 'Kjarnsækið: hér er par í π-tengi' },
  { id: 'plus', text: 'Rafsækið: hér er jákvæð hleðsla' },
  { id: 'delta', text: 'Rafsækið: hér er δ+' },
];

export interface MarkedItem {
  id: string;
  /** The molecule or ion by name, in the nominative. */
  name: string;
  scene: Scene;
  mark: Source;
  answer: Reason;
  why: string;
  /** Partial charges, drawn once the answer is out. */
  partial?: Readonly<Record<string, 'δ+' | 'δ−'>>;
}

export const MARKED_ITEMS: readonly MarkedItem[] = [
  {
    id: 'hydroxid',
    name: 'Hýdroxíðjón',
    scene: HYDROXIDE,
    mark: { atom: 'O' },
    answer: 'par',
    why: 'Súrefnið í OH⁻ á þrjú ótengd pör og er neikvætt hlaðið að auki. Það gefur auðveldlega eitt þeirra í nýtt tengi.',
  },
  {
    id: 'katjon',
    name: 'Katjón með þremur CH₃-hópum',
    scene: TERT_BUTYL_CATION,
    mark: { atom: 'C' },
    answer: 'plus',
    why: 'Kolefnið hefur aðeins þrjú tengi og ekkert ótengt par. Það vantar tvær rafeindir upp á átta og tekur við pari.',
  },
  {
    id: 'ammoniak',
    name: 'Ammóníak',
    scene: AMMONIA,
    mark: { atom: 'N' },
    answer: 'par',
    why: 'Nitur hefur fimm gildisrafeindir. Þrjár fara í tengin við vetnisatómin og tvær verða eftir sem ótengt par, þótt sameindin sé óhlaðin.',
  },
  {
    id: 'brometan',
    name: 'Brómetan',
    scene: BROMOETHANE,
    mark: { atom: 'b' },
    answer: 'delta',
    why: 'Bróm er rafneikvæðara en kolefni og dregur rafeindirnar í C–Br-tenginu til sín. Kolefnið verður δ+ og dregur að sér efni sem gefa par.',
    partial: { b: 'δ+', Br: 'δ−' },
  },
  {
    id: 'propen',
    name: 'Própen',
    scene: PROPENE,
    mark: { bond: 'b-c' },
    answer: 'pi',
    why: 'Í tvítengi eru tvö pör. Parið í σ-tenginu heldur kolefnunum saman, en parið í π-tenginu er laust fyrir og getur farið í nýtt tengi.',
  },
  {
    id: 'vetnisbromid',
    name: 'Vetnisbrómíð',
    scene: HYDROGEN_BROMIDE,
    mark: { atom: 'H' },
    answer: 'delta',
    why: 'Bróm er rafneikvæðara en vetni, svo vetnið verður δ+. Það tekur við pari og brómið fer með rafeindirnar úr tenginu.',
    partial: { H: 'δ+', Br: 'δ−' },
  },
  {
    id: 'etanol',
    name: 'Etanól',
    scene: ETHANOL,
    mark: { atom: 'O' },
    answer: 'par',
    why: 'Súrefni hefur sex gildisrafeindir. Tvær fara í tengin og fjórar verða eftir sem tvö ótengd pör.',
  },
  {
    id: 'propanon-c',
    name: 'Própanon',
    scene: PROPANONE,
    mark: { atom: 'C' },
    answer: 'delta',
    why: 'Súrefnið dregur til sín rafeindirnar í tvítenginu, svo kolefnið verður δ+. Efni sem gefa par ráðast á kolefnið.',
    partial: { C: 'δ+', k: 'δ−' },
  },
  {
    id: 'propyn',
    name: 'Própýn',
    scene: PROPYNE,
    mark: { bond: 'b-c' },
    answer: 'pi',
    why: 'Í þrítengi eru eitt σ-tengi og tvö π-tengi. Parið í öðru π-tenginu getur farið í nýtt tengi.',
  },
  {
    id: 'propanon-o',
    name: 'Própanon aftur, en nú er súrefnið merkt',
    scene: PROPANONE,
    mark: { atom: 'k' },
    answer: 'par',
    why: 'Súrefnið á tvö ótengd pör. Sama sameind getur því verið rafsækin á einum stað og kjarnsækin á öðrum: C tekur við pari og O gefur það.',
  },
];

/** What is wrong with a reason for this mark, from what the mark is. Never names the right one. */
export function reasonSlip({ scene, mark }: MarkedItem, picked: Reason): string {
  if ('bond' in mark) {
    if (picked === 'par') return 'Merkt er tengi, ekki atóm. Ótengd pör eru á atómum.';
    if (picked === 'plus') return 'Hvorugt kolefnið við merkta tengið ber hleðslu.';
    return 'Kolefnin tvö í merkta tenginu eru jafnrafneikvæð, svo hvorugt dregur rafeindirnar frá hinu.';
  }
  const { element, hydrogens } = atomOf(scene, mark.atom);
  const charge = chargeOf(scene, mark.atom);
  if (picked === 'pi')
    return 'Merkt er atóm, ekki tengi. Skoðaðu rafeindir og hleðslu atómsins sjálfs.';
  if (picked === 'plus') {
    return charge < 0
      ? 'Hleðslan við merkta atómið er mínus, ekki plús.'
      : 'Engin heil hleðsla stendur við merkta atómið.';
  }
  if (picked === 'par') {
    return element === 'H'
      ? 'Vetni á aðeins eina rafeind og hún er í tenginu. Ekkert ótengt par er eftir.'
      : `Kolefni hefur fjórar gildisrafeindir. Teldu tengin, þau eru ${bondsOn(scene, mark.atom) === 4 ? 'fjögur' : 'þrjú'} og athugaðu hvort eitthvað er eftir í ótengt par.`;
  }
  if (element === 'C') {
    return 'Nágrannar merkta kolefnisins eru líka kolefni og draga ekki rafeindirnar til sín. Skoðaðu hvað stendur við atómið.';
  }
  return hydrogens > 0 || charge < 0
    ? 'Merkta atómið er rafneikvæðara en nágrannar þess. Það dregur því rafeindir til sín en missir þær ekki.'
    : 'Súrefni er rafneikvæðara en kolefni. Það dregur því rafeindirnar til sín en missir þær ekki.';
}

export const HINT =
  'Teldu gildisrafeindir merkta atómsins: C hefur 4, N 5 og O 6. Dragðu frá eina fyrir hvert tengi og bættu einni við fyrir neikvæða hleðslu. Rafeindirnar sem eru eftir mynda ótengd pör, tvær í hverju.';
