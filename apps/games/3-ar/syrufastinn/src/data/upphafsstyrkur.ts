import type { NumberItem, PracticeItem } from '@shared/components';
import { APPENDIX_D2_BASES } from '@shared/data/appendix-d';
import { formatDecimal, formatScientific, stepFigures } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';

import { WEAK_ACIDS } from './acids';

/**
 * Frá pH til upphafsstyrks: the ICE table read backwards, from a measured pH to the concentration
 * the solution was made with (Siggi, 2027-01-01). Ka and Kb are Appendix D's. The pairs are weakly
 * dissociated, so leaving x out of `C = x²/Ka + x` still lands inside the margin.
 */
export const UPPHAF_TITLE = 'Frá pH til upphafsstyrks';
export const UPPHAF_CARD = 'pH er mælt. Hve mikið af sýru eða basa var sett í lausnina?';

/** Ka and a pH carry two figures, so an answer rounded to two must be right: up to 5 % off. */
const PERCENT = 5;
const acid = (id: string) => WEAK_ACIDS.find((one) => one.id === id)!;
const near = (a: number, b: number) => Math.abs(a - b) <= Math.abs(b) * 0.04;
const sci = (value: number) => formatScientific(value, 2);
/** The decimals that leave so many figures. */
const decimals = (value: number, figures: number) =>
  Math.max(0, figures - 1 - Math.floor(Math.log10(value) + 1e-9));
/** A step, to three figures with a trailing zero kept: `0,160`. */
const step = (value: number, figures = 3) => formatDecimal(value, decimals(value, figures));
/** A final answer, to the two figures Ka and the pH have (Siggi, 2027-01-02): `0,16`. */
const final = (value: number) => formatDecimal(value, decimals(value, 2));
/** A field whose answer is printed as the working prints it. */
const field = (label: string, unit: string, answer: number) => ({
  label,
  unit,
  answer,
  percent: PERCENT,
  digits: decimals(answer, 2),
});

/** The ion concentration a pH gives, rounded as a student writes it down. */
const fromPh = (ph: number) => Number((10 ** -ph).toPrecision(3));
/** The concentration before anything split: what is left at equilibrium and what split. */
export const startOf = (x: number, k: number) => (x * x) / k + x;

const item = (made: Omit<NumberItem, 'kind'>): NumberItem => ({ ...made, kind: 'number' });

const ionItem = (id: string, ph: number, of: string): NumberItem => {
  const x = fromPh(ph);
  return item({
    id,
    prompt: `pH í lausn af ${of} mælist ${formatDecimal(ph, 2)}. Hver er [H⁺]?`,
    hint: 'pH = −log[H⁺]. Snúðu jöfnunni við.',
    tolerance: 0,
    fields: [
      { label: '[H⁺]', unit: 'M', answer: x, percent: PERCENT, scientific: true, digits: 2 },
    ],
    slip: ([typed]) =>
      near(typed, 10 ** ph)
        ? 'Formerkið í veldisvísinum vantar. Er [H⁺] stærra eða minna en 1 M?'
        : 'Veldisvísirinn er −pH. Reiknivélin þarf 10ˣ en ekki log.',
    worked: `{[H⁺] = 10⁻ᵖᴴ} {= ${sci(x)} M}.`,
  });
};

const acidItem = (id: string, acidId: string, ph: number): NumberItem => {
  const { nameDative, formula, ka } = acid(acidId);
  const x = fromPh(ph);
  const left = (x * x) / ka;
  const leftText = step(
    left,
    stepFigures(left, (printed) => printed + x)
  );
  return item({
    id,
    prompt: `pH í lausn af ${nameDative}, ${formula}, mælist ${formatDecimal(ph, 2)}. Hver var upphafsstyrkur sýrunnar?`,
    given: `{Ka = ${sci(ka)}}`,
    hint: 'x = [H⁺]. Settu x og Ka inn í jafnvægisstæðuna og einangraðu styrk sýrunnar.',
    tolerance: 0,
    fields: [field('Upphafsstyrkur', 'M', startOf(x, ka))],
    slip: ([typed]) =>
      near(typed, x)
        ? 'Þetta er [H⁺]. Veik sýra klofnar aðeins að litlu leyti. Var þá ekki meira af henni í upphafi?'
        : near(typed, x / ka)
          ? '[H⁺] þarf að vera í öðru veldi, því [A⁻] er jafn stórt og [H⁺].'
          : near(typed, (x * x) / ka ** 2) || near(typed, x * x * ka)
            ? 'Skrifaðu Ka-stæðuna og einangraðu [HA]. Hvort er deilt með Ka eða margfaldað?'
            : 'Byrjaðu á [H⁺] og skrifaðu svo ICE-töfluna. Hvað stendur í línunni fyrir jafnvægi?',
    worked: `{x = ${formatScientific(x, 3)} M}. {[HA] = x² / Ka = ${leftText} M} við jafnvægi. Í upphafi var líka það sem klofnaði: {${leftText} + ${formatScientific(x, 3)} = ${final(startOf(x, ka))} M}.`,
  });
};

const massItem = (id: string, acidId: string, ph: number, litres: number): NumberItem => {
  const { nameDative, nameGenitive, formula, ka } = acid(acidId);
  const x = fromPh(ph);
  const start = Number(step(startOf(x, ka)).replace(',', '.'));
  const molar = tableMolarMass(formula);
  return item({
    id,
    prompt: `Hve mörg grömm af ${nameDative}, ${formula}, þarf í {${formatDecimal(litres, 2)} L} af lausn svo að pH verði ${formatDecimal(ph, 2)}?`,
    given: `{Ka = ${sci(ka)}}\n{M(${formula}) = ${formatDecimal(molar, 2)} g/mól}`,
    hint: 'Finndu fyrst upphafsstyrkinn eins og áður. Þá er eftir leiðin frá mólstyrk í grömm.',
    tolerance: 0,
    fields: [field('Massi', 'g', start * litres * molar)],
    slip: ([typed]) =>
      near(typed, x * litres * molar)
        ? 'Hér er reiknað með [H⁺]. Aðeins lítill hluti sýrunnar klofnar. Hver var upphafsstyrkurinn?'
        : near(typed, start * molar)
          ? 'Þetta er massinn í einum lítra. Hvert er rúmmálið?'
          : near(typed, start * litres)
            ? 'Þetta eru mólin. Hvernig kemstu frá mólum í grömm?'
            : 'Taktu eitt skref í einu: [H⁺], upphafsstyrkur, mól og loks grömm.',
    worked: `{x = ${formatScientific(x, 3)} M}. Upphafsstyrkur ${nameGenitive}: {x² / Ka + x = ${step(start)} M}. {m = ${step(start)} mól/L} {· ${formatDecimal(litres, 2)} L} {· ${formatDecimal(molar, 2)} g/mól} {= ${final(start * litres * molar)} g}.`,
  });
};

const baseItem = (
  id: string,
  base: { formula: string; kb: number },
  of: string,
  ph: number
): NumberItem => {
  const poh = Number((14 - ph).toFixed(2));
  const x = fromPh(poh);
  return item({
    id,
    prompt: `pH í lausn af ${of}, ${base.formula}, mælist ${formatDecimal(ph, 2)}. Hver var upphafsstyrkur basans?`,
    given: `{Kb = ${sci(base.kb)}}`,
    hint: 'Basinn myndar OH⁻. Finndu fyrst pOH.',
    tolerance: 0,
    fields: [field('Upphafsstyrkur', 'M', startOf(x, base.kb))],
    slip: ([typed]) =>
      near(typed, x)
        ? 'Þetta er [OH⁻]. Veikur basi hvarfast aðeins að litlu leyti. Hve mikið var af honum í upphafi?'
        : typed < 1e-6
          ? 'Hér er líklega notað [H⁺]. Hvaða jón myndar basinn?'
          : 'Farðu úr pH í pOH, svo í [OH⁻], og settu það inn í Kb-stæðuna.',
    worked: `{pOH = 14,00 − ${formatDecimal(ph, 2)} = ${formatDecimal(poh, 2)}} og {[OH⁻] = ${formatScientific(x, 3)} M}. {C = x² / Kb + x} {= ${final(startOf(x, base.kb))} M}.`,
  });
};

const SAMI_PH: PracticeItem = {
  id: 'upphaf-sami',
  kind: 'choice',
  prompt:
    'Saltsýrulausn og ediksýrulausn hafa báðar pH 3,0. Hvor þeirra er með hærri upphafsstyrk?',
  hint: 'Hve stór hluti af hvorri sýru klofnar?',
  options: [
    {
      id: 'edik',
      text: 'Ediksýrulausnin',
      correct: true,
      why: 'Ediksýra klofnar aðeins að litlu leyti, svo miklu meira þarf af henni til að gefa jafn mikið af H⁺.',
    },
    {
      id: 'salt',
      text: 'Saltsýrulausnin',
      why: 'Saltsýra klofnar öll. Þarf þá mikið eða lítið af henni til að fá þetta pH?',
    },
    {
      id: 'jafnt',
      text: 'Upphafsstyrkurinn er sá sami',
      why: '[H⁺] er það sama í báðum. En kemur ein H⁺ frá hverri sýrusameind í þeim báðum?',
    },
  ],
};
const SAMI_PH_2: PracticeItem = {
  id: 'upphaf-sami-2',
  kind: 'choice',
  prompt:
    'Ediksýrulausn og maurasýrulausn hafa sama pH. Ka er hærra hjá maurasýru. Í hvorri lausninni var meira af sýru í upphafi?',
  hint: 'Hvor sýran þarf að vera í meira magni til að gefa jafn mikið af H⁺?',
  options: [
    {
      id: 'edik',
      text: 'Í ediksýrulausninni',
      correct: true,
      why: 'Ediksýra er veikari, svo minni hluti hennar klofnar. Þá þarf meira af henni fyrir sama pH.',
    },
    {
      id: 'maura',
      text: 'Í maurasýrulausninni',
      why: 'Hún er sterkari. Þarf þá meira eða minna af henni til að gefa jafn mikið af H⁺?',
    },
    {
      id: 'jafnt',
      text: 'Jafn mikið í báðum',
      why: '[H⁺] er það sama. En klofnar jafn stór hluti af báðum sýrunum?',
    },
  ],
};

const both = (first: PracticeItem, second: PracticeItem): PracticeItem => ({
  ...first,
  versions: [second],
});

export const UPPHAF_ITEMS: readonly PracticeItem[] = [
  both(ionItem('upphaf-h', 2.64, 'própansýru'), ionItem('upphaf-h-2', 2.38, 'ediksýru')),
  both(acidItem('upphaf-sam', 'propansyra', 2.64), acidItem('upphaf-sam-2', 'ediksyra', 2.38)),
  both(SAMI_PH, SAMI_PH_2),
  both(acidItem('upphaf-hcn', 'vetnissyanid', 5.22), acidItem('upphaf-fenol', 'fenol', 5.6)),
  both(
    massItem('upphaf-massi', 'ediksyra', 2.55, 0.5),
    massItem('upphaf-massi-2', 'propansyra', 2.72, 0.25)
  ),
  both(
    baseItem('upphaf-basi', APPENDIX_D2_BASES.ammonia, 'ammóníaki', 11.35),
    baseItem('upphaf-basi-2', APPENDIX_D2_BASES.ammonia, 'ammóníaki', 11.08)
  ),
];
