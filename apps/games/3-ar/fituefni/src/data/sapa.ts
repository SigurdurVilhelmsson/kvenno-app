import type { ChoiceItem, NumberItem } from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';
import { fixed, share, type Slip, type Target } from '@shared/utils/labRun';

import type { Around } from '../components/pictures';
import { ESTERS, fatFormula, type Fat } from '../engine/fat';
import { TRILAURIN, TRIOLEIN, TRIPALMITIN } from './acids';

export const SAPA_TITLE = '4. Sápa';

/** Molar masses as the class adds them up from the periodic table. */
export const NAOH = tableMolarMass('NaOH');
export const KOH = tableMolarMass('KOH');
export const massOf = (fat: Fat): number => tableMolarMass(fatFormula(fat));

/** The soap lab's batch: 300 g of oil, 60 % olive and 40 % coconut. */
export const OLIVE_GRAMS = 180;
export const COCONUT_GRAMS = 120;

export const fatMoles = (grams: number, fat: Fat): number => grams / massOf(fat);
export const baseMoles = (grams: number, fat: Fat): number => ESTERS * fatMoles(grams, fat);
export const baseGrams = (grams: number, fat: Fat): number => baseMoles(grams, fat) * NAOH;

/** A student who rounds between the steps still lands within this share. */
const TOLERANCE = 0.015;
const COARSE =
  'Talan er of mikið námunduð til að hægt sé að meta hana. Hafðu þrjá markverða stafi.';
const target = (raw: number, decimals: number, general: string, slips: Slip[]): Target => {
  const printed = fixed(raw, decimals);
  return { raw, printed, accepts: share(raw, printed, TOLERANCE), coarse: COARSE, slips, general };
};

const three = (value: number, decimals: number) => formatDecimal(value, decimals);
const M = (fat: Fat) => three(massOf(fat), 1);
const M_NAOH = three(NAOH, 1);

const n = fatMoles(OLIVE_GRAMS, TRIOLEIN);
const base = baseMoles(OLIVE_GRAMS, TRIOLEIN);
const grams = baseGrams(OLIVE_GRAMS, TRIOLEIN);
const coconut = baseGrams(COCONUT_GRAMS, TRILAURIN);

const RATIO = 'Hver fitusameind hefur þrjú estertengi og hvert þeirra þarf eitt NaOH.';

/** What is given beside a typed item. */
export interface Given {
  rows: readonly [string, string][];
}
export interface TypedItem {
  kind: 'number';
  id: string;
  given: Given;
  number: NumberItem;
}

/** Fat in, grams of NaOH out, in one go. */
export const gramsItem = (
  id: string,
  oil: string,
  mass: number,
  fat: Fat,
  name: string,
  other: Fat,
  prompt: string
): TypedItem => {
  const raw = baseGrams(mass, fat);
  return {
    kind: 'number',
    id,
    given: {
      rows: [
        [oil, `${mass} g`],
        [name, `${M(fat)} g/mól`],
        ['NaOH', `${M_NAOH} g/mól`],
      ],
    },
    number: {
      id,
      prompt,
      label: 'Massi NaOH',
      unit: 'g',
      hint: 'Finndu fyrst mól af fitu, síðan mól af NaOH og loks massa NaOH.',
      target: target(raw, 1, 'Farðu í þremur skrefum: mól af fitu, mól af NaOH, massi NaOH.', [
        {
          value: raw / 3,
          text: `Þetta er massinn ef eitt NaOH færi í hverja fitusameind. ${RATIO}`,
        },
        { value: raw / 9, text: `Hlutfallið snýr öfugt. ${RATIO}` },
        {
          value: baseGrams(mass, other),
          text: `Hér á að nota mólmassa ${name.toLowerCase()}s, ekki hinnar fitunnar.`,
        },
      ]),
      why: `{${mass} g} deilt með {${M(fat)} g/mól} eru {${three(fatMoles(mass, fat), 3)} mól} af fitu. Þrefalt fleiri mól af NaOH eru {${three(baseMoles(mass, fat), 3)} mól} og massi þeirra er {${three(raw, 1)} g}.`,
    },
  };
};

export interface PictureItem {
  kind: 'picture';
  id: string;
  question: string;
  options: readonly Around[];
  answer: Around;
  words: string;
  hint: string;
  slips: Partial<Record<Around, string>>;
  why: string;
}
export interface AskSoapItem {
  kind: 'choice';
  id: string;
  choice: ChoiceItem;
}

export const SOAP_ITEMS: readonly (TypedItem | PictureItem | AskSoapItem)[] = [
  {
    kind: 'number',
    id: 'mol-fita',
    given: {
      rows: [
        ['Ólífuolía', `${OLIVE_GRAMS} g`],
        ['Þríóleín', `${M(TRIOLEIN)} g/mól`],
      ],
    },
    number: {
      id: 'mol-fita',
      prompt: `Í sápuna fara {${OLIVE_GRAMS} g} af ólífuolíu. Reiknaðu eins og hún sé öll þríóleín, úr þremur olíusýrum. Hve mörg mól eru það?`,
      label: 'Mól af fitu',
      unit: 'mól',
      hint: 'Mól eru massi deilt með mólmassa.',
      target: target(n, 3, 'Deildu massanum með mólmassanum.', [
        { value: 1 / n, text: 'Mólmassanum er deilt með massanum. Það á að vera á hinn veginn.' },
        { value: ESTERS * n, text: 'Þetta er þrefalt of mikið. Hér er aðeins spurt um fituna.' },
      ]),
      why: `{${OLIVE_GRAMS} g} deilt með {${M(TRIOLEIN)} g/mól} eru {${three(n, 3)} mól}. Fitusameindir eru stórar, svo að mólin eru fá.`,
    },
  },
  {
    kind: 'number',
    id: 'mol-basi',
    given: {
      rows: [
        ['Fita', `${three(n, 3)} mól`],
        ['Hvarfið', 'fita + 3 NaOH → glýseról + 3 sápa'],
      ],
    },
    number: {
      id: 'mol-basi',
      prompt: 'Hve mörg mól af NaOH þarf til að rjúfa öll estertengin í fitunni?',
      label: 'Mól af NaOH',
      unit: 'mól',
      hint: 'Lestu hlutfallið á milli fitu og NaOH úr hvarfinu.',
      target: target(base, 3, 'Lestu hlutfallið á milli fitu og NaOH úr hvarfinu.', [
        { value: n, text: `Þetta eru jafnmörg mól og af fitunni. ${RATIO}` },
        { value: n / ESTERS, text: `Hlutfallið snýr öfugt. ${RATIO}` },
      ]),
      why: `${RATIO} Það verða {3 · ${three(n, 3)} mól} eða {${three(base, 3)} mól}.`,
    },
  },
  {
    kind: 'number',
    id: 'massi-basi',
    given: {
      rows: [
        ['NaOH', `${three(base, 3)} mól`],
        ['Mólmassi NaOH', `${M_NAOH} g/mól`],
      ],
    },
    number: {
      id: 'massi-basi',
      prompt: 'Hve mörg grömm af NaOH eru það?',
      label: 'Massi NaOH',
      unit: 'g',
      hint: 'Massi er mól margfölduð með mólmassa.',
      target: target(grams, 1, 'Margfaldaðu mólin með mólmassanum.', [
        { value: base / NAOH, text: 'Hér á að margfalda með mólmassanum, ekki deila.' },
        { value: NAOH / base, text: 'Hér á að margfalda með mólmassanum, ekki deila.' },
      ]),
      why: `{${three(base, 3)} mól} margfölduð með {${M_NAOH} g/mól} eru {${three(grams, 1)} g}.`,
    },
  },
  gramsItem(
    'kokos',
    'Kókosolía',
    COCONUT_GRAMS,
    TRILAURIN,
    'Þrílárín',
    TRIOLEIN,
    `Í sömu sápu fara {${COCONUT_GRAMS} g} af kókosolíu. Reiknaðu eins og hún sé öll þrílárín, úr þremur lárínsýrum. Hve mörg grömm af NaOH þarf í hana?`
  ),
  {
    kind: 'choice',
    id: 'stutt',
    choice: {
      id: 'stutt',
      prompt: `Í {${COCONUT_GRAMS} g} af kókosolíu fara {${three(coconut, 1)} g} af NaOH en {${three(grams, 1)} g} í {${OLIVE_GRAMS} g} af ólífuolíu. Hvers vegna þarf meira á hvert gramm af kókosolíu?`,
      hint: 'Berðu saman mólmassa þríláríns og þríóleíns.',
      options: [
        {
          id: 'styttri',
          text: 'Keðjurnar eru styttri, svo að fleiri sameindir eru í hverju grammi',
          why: 'Hver sameind er léttari en hefur líka þrjú estertengi. Þá eru fleiri tengi í hverju grammi og meira þarf af basa.',
          correct: true,
        },
        {
          id: 'mettud',
          text: 'Keðjurnar eru mettaðar og erfiðara er að rjúfa tengin',
          why: 'Basinn ræðst á estertengið en ekki á keðjuna sjálfa.',
        },
        {
          id: 'fleiri',
          text: 'Hver sameind hefur fleiri estertengi',
          why: 'Bæði efnin eru þríglýseríð. Hve mörg estertengi hafa þau þá?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'afgangur',
    choice: {
      id: 'afgangur',
      prompt: `Í alla fituna þarf um {${three(grams + coconut, 0)} g} af NaOH. Sápureiknivélin sleppir um {5 %} af því. Hvers vegna?`,
      hint: 'Hugsaðu um hvað er eftir í sápunni ef of mikið er af öðru hvoru efninu.',
      options: [
        {
          id: 'oruggt',
          text: 'Þá verður svolítil fita eftir en enginn basi',
          why: 'NaOH er ætandi og má ekki vera eftir í sápu sem fer á húð. Fitan sem verður eftir gerir sápuna örlítið mildari við húðina. Fitan í olíunni er líka misjöfn, svo að reikningurinn er aldrei nákvæmur.',
          correct: true,
        },
        {
          id: 'hvati',
          text: 'NaOH er hvati og eyðist ekki',
          why: 'Skoðaðu hvarfið. Na⁺ er í sápunni og OH⁻ eyðist þegar það rýfur estertengin.',
        },
        {
          id: 'gufar',
          text: 'Hluti af NaOH gufar upp við hitann',
          why: 'NaOH er jónaefni og gufar ekki upp við þann hita sem sápan er gerð við.',
        },
      ],
    },
  },
  {
    kind: 'picture',
    id: 'dropi',
    question:
      'Sápan er tilbúin og þú þværð fitu af höndunum. Hvernig raðast sápan við fitudropa í vatni?',
    options: ['halar-inn', 'hausar-inn', 'fjarri'],
    answer: 'halar-inn',
    words: 'halarnir inn í dropann og hausarnir út í vatnið',
    hint: 'Annar endi sápunnar ber hleðslu. Hinn er löng keðja úr C og H.',
    slips: {
      'hausar-inn': 'Bláu hausarnir bera hleðslu. Hvort laðast þeir að vatni eða fitu?',
      fjarri: 'Ef sápan snertir ekki fituna gerir hún ekkert gagn. Hvað laðar halana að sér?',
    },
    why: 'Halarnir leysast í fitunni og hausarnir í vatninu. Droparnir eru þá með hleðslu yst, renna ekki saman og skolast burt með vatninu.',
  },
  {
    kind: 'choice',
    id: 'hart-vatn',
    choice: {
      id: 'hart-vatn',
      prompt:
        'Í hörðu vatni er mikið af Ca²⁺. Þar freyðir sápa illa og skilur eftir gráa skán. Hvers vegna?',
      hint: 'Sápan er salt með Na⁺. Hvað gerist ef önnur jón kemur í staðinn?',
      options: [
        {
          id: 'salt',
          text: 'Ca²⁺ myndar torleyst salt með fitusýrujónunum',
          why: 'Tvær fitusýrujónir bindast hverri Ca²⁺-jón og saltið fellur út. Þá er minna eftir af sápu til að þvo með. Kalt vatn á Íslandi er oftast mjúkt, svo að sápan freyðir vel.',
          correct: true,
        },
        {
          id: 'fita',
          text: 'Ca²⁺ breytir sápunni aftur í fitu',
          why: 'Til þess þyrfti glýseról, og hvarfið sem gerði sápuna gengur ekki til baka í þvottavatni.',
        },
        {
          id: 'syra',
          text: 'Ca²⁺ gerir vatnið súrt',
          why: 'Ca²⁺ gefur ekki róteind. Hvaða jónir í sápunni gæti það dregið að sér?',
        },
      ],
    },
  },
];

export const PALM_ITEM = gramsItem(
  'palmaolia',
  'Pálmafita',
  100,
  TRIPALMITIN,
  'Þrípalmitín',
  TRIOLEIN,
  'Búa á til harða sápu úr {100 g} af pálmafitu. Reiknaðu eins og hún sé öll þrípalmitín. Hve mörg grömm af NaOH þarf í alla fituna?'
);
