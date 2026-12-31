/**
 * Getur svarið staðist? Eight answers somebody worked out, each to be held against its question:
 * the unit, the substance, then the size, in that order, and the first that fails is the answer.
 *
 * Every number is worked out from the atomic masses, the wrong ones too: each is what its slip
 * gives, so none was made up to look wrong.
 */

import { formatDecimal, formatScientific, molarMassOf } from '@shared/utils';

/** The practice's name, on its menu card and in its bar. */
export const STENST_TITLE = 'Getur svarið staðist?';

/** What fails, in the order it is looked at. */
export type Verdict = 'eining' | 'efni' | 'staerd' | 'stenst';

/** The same four for every item and in the order the page teaches, so never shuffled. */
export const VERDICTS: readonly { id: Verdict; label: string }[] = [
  { id: 'eining', label: 'Einingin er röng' },
  { id: 'efni', label: 'Efnið er rangt' },
  { id: 'staerd', label: 'Stærðin er röng' },
  { id: 'stenst', label: 'Svarið getur staðist' },
];

export const verdictLabel = (verdict: Verdict) =>
  VERDICTS.find(({ id }) => id === verdict)?.label ?? '';

export const PICK = 'Hvað á við um svarið?';

const AVOGADRO = 6.022e23;
const M = molarMassOf;
const two = (value: number) => formatScientific(value, 2);
const g = (formula: string) => `{${formatDecimal(M(formula), 2)} g}`;

export const TEACH = {
  heading: 'Þrjár spurningar',
  why: 'Reiknivélin lætur ekki vita þegar deilt er þar sem átti að margfalda. Berðu því hvert svar saman við spurninguna:',
  checks: [
    { name: 'Einingin:', text: 'Er svarið í þeirri einingu sem spurt var um?' },
    { name: 'Efnið:', text: 'Er svarið um efnið sem spurt var um?' },
    {
      name: 'Stærðin:',
      text: 'Er talan nærri lagi eða er hún allt of stór eða allt of lítil? Berðu hana saman við massa eins móls eða fjölda einda í móli.',
    },
  ],
  exampleHeading: 'Dæmi',
  exampleQuestion: 'Hve mörg mól eru í {2,0 g} af {NaCl}?',
  exampleAnswer: `${formatDecimal(2 * M('NaCl'), 0)} mól af NaCl`,
  exampleText: `Einingin passar og efnið líka. En eitt mól af {NaCl} vegur ${g('NaCl')}, svo í {2,0 g} er miklu minna en eitt mól. Stærðin er röng: margfaldað var með mólmassanum þar sem átti að deila.`,
} as const;

export interface StenstItem {
  id: string;
  question: string;
  equation?: string;
  answer: string;
  verdict: Verdict;
  why: string;
}

const waterLitres = 250 / 1000;
const waterMoles = 36 / M('H₂O');
const ironAtoms = (0.001 / M('Fe')) * AVOGADRO;
const limeMoles = 10 / M('CaCO₃');
const oxygenGrams = (4 / M('H₂') / 2) * M('O₂');
const saltGrams = 0.5 * M('NaCl');
const co2Moles = 2 / M('CO₂');

export const STENST_ITEMS: readonly StenstItem[] = [
  {
    id: 'sameindir-vatns',
    question: 'Hve margar sameindir eru í {36,0 g} af {H₂O}?',
    answer: `${formatDecimal(waterMoles, 2)} mól af H₂O`,
    verdict: 'eining',
    why: `Spurt var um fjölda sameinda en svarið er í mólum. Einn umreikning vantar, með tölu Avogadros: {${formatScientific(waterMoles * AVOGADRO, 3)}} sameindir.`,
  },
  {
    id: 'jarnatom',
    question: 'Hve mörg atóm eru í {0,0010 g} af {Fe}?',
    answer: `${two(ironAtoms)} atóm af Fe`,
    verdict: 'stenst',
    why: `Talan er risastór en það er fjöldi atóma líka. Sýnið er lítið brot úr móli og í heilu móli eru {${formatScientific(AVOGADRO, 4)}} atóm.`,
  },
  {
    id: 'massi-vatns',
    question: 'Hvað vega {250 mL} af vatni?',
    answer: `${formatDecimal(waterLitres, 3)} g af H₂O`,
    verdict: 'staerd',
    why: 'Hver millilítri af vatni vegur {1,00 g}, svo {250 mL} vega {250 g}. Svarið er þúsund sinnum of lítið.',
  },
  {
    id: 'kalk',
    question: 'Hve mörg grömm af {CO₂} myndast þegar {10,0 g} af {CaCO₃} brotna niður?',
    equation: 'CaCO₃ → CaO + CO₂',
    answer: `${formatDecimal(limeMoles * M('CaO'), 2)} g af CaO`,
    verdict: 'efni',
    why: `Spurt var um {CO₂} en svarið er massi hins myndefnisins, {CaO}. Af {CO₂} myndast {${formatDecimal(limeMoles * M('CO₂'), 2)} g}.`,
  },
  {
    id: 'surefni',
    question: 'Hve mörg grömm af {O₂} þarf til að brenna {4,0 g} af {H₂}?',
    equation: '2H₂ + O₂ → 2H₂O',
    answer: `${formatDecimal(oxygenGrams, 0)} g af O₂`,
    verdict: 'stenst',
    why: `Í {4,0 g} af {H₂} eru um 2 mól og þau þurfa 1 mól af {O₂}, sem vegur ${g('O₂')}. Vetni er svo létt að súrefnið vegur miklu meira.`,
  },
  {
    id: 'massi-salts',
    question: 'Hvað vega {0,50 mól} af {NaCl}?',
    answer: `${formatDecimal(saltGrams, 0)} mól af NaCl`,
    verdict: 'eining',
    why: `Spurt var um massa en svarið er í mólum. Talan er rétt sem massi: {${formatDecimal(saltGrams, 0)} g}.`,
  },
  {
    id: 'sameindir-co2',
    question: 'Hve margar sameindir eru í {2,0 g} af {CO₂}?',
    answer: `${two(co2Moles / AVOGADRO)} sameindir af CO₂`,
    verdict: 'staerd',
    why: `Þetta er miklu minna en ein sameind og það gengur ekki. Deilt var með tölu Avogadros þar sem átti að margfalda. Rétt tala er {${two(co2Moles * AVOGADRO)}} sameindir.`,
  },
  {
    id: 'saltsyra',
    question: 'Hve mörg mól af {HCl} þarf á móti {0,30 mólum} af {Al}?',
    equation: '2Al + 6HCl → 2AlCl₃ + 3H₂',
    answer: `${formatDecimal(0.3 * (2 / 2), 2)} mól af AlCl₃`,
    verdict: 'efni',
    why: `Spurt var um {HCl} en svarið er um myndefnið {AlCl₃}. Af {HCl} þarf {${formatDecimal(0.3 * (6 / 2), 2)} mól}.`,
  },
];

/** After a first wrong try: what holds in the check the student picked, never which one fails. */
export function slipText(item: StenstItem, picked: Verdict): string {
  switch (picked) {
    case 'eining':
      return 'Svarið er í þeirri einingu sem spurt var um.';
    case 'efni':
      return 'Svarið er um efnið sem spurt var um.';
    case 'staerd':
      return item.verdict === 'stenst'
        ? 'Talan er nærri lagi. Áætlaðu hana aftur út frá einu móli.'
        : 'Eitthvað bregst á undan stærðinni.';
    case 'stenst':
      return 'Eitt af atriðunum þremur bregst.';
  }
}
