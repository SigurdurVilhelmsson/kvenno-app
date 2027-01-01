import { inVersions, type OrderItem, type PracticeItem } from '@shared/components';
import type { Couple } from '@shared/data/electrode-potentials';
import { E, volts } from '@shared/engine/potentials';
import { printDecimal } from '@shared/utils';

/**
 * 2. Vatnslausnir: water can be oxidised and reduced too, so in a solution there is a choice at
 * each electrode. The table of E° says which it is, with chloride as the one exception: oxygen
 * forms so slowly that a strong solution gives chlorine. The book (m68827) names both gases.
 */
export const VATNSLAUSNIR_TITLE = '2. Vatnslausnir';

/** Beside the teaching page: what may be taken up at the katóða, the most willing first. */
export const TAUGHT: readonly Couple[] = [
  'Ag+/Ag',
  'Cu2+/Cu',
  'Ni2+/Ni',
  'Zn2+/Zn',
  'H2O/H2',
  'Al3+/Al',
  'Mg2+/Mg',
  'Na+/Na',
];

/** Which rows stand beside each task. */
export const ROWS: Readonly<Record<string, readonly Couple[]>> = {
  cuso4: ['O2/H2O', 'Cu2+/Cu', 'H2O/H2'],
  kno3: ['O2/H2O', 'H2O/H2', 'K+/K'],
  ki: ['O2/H2O', 'I2/I-', 'H2O/H2', 'K+/K'],
  malmar: ['Ag+/Ag', 'Ni2+/Ni', 'Zn2+/Zn', 'H2O/H2', 'Al3+/Al', 'Mg2+/Mg'],
  spenna: ['O2/H2O', 'I2/I-', 'Ni2+/Ni', 'H2O/H2'],
  'spenna-2': ['O2/H2O', 'Br2/Br-', 'Cu2+/Cu', 'H2O/H2'],
  'spenna-3': ['O2/H2O', 'I2/I-', 'Zn2+/Zn', 'H2O/H2'],
  rod: ['Ag+/Ag', 'Cu2+/Cu', 'Ni2+/Ni', 'Zn2+/Zn', 'H2O/H2'],
  virkt: ['O2/H2O', 'Cu2+/Cu', 'H2O/H2'],
};

const e = (couple: Couple) => volts(E(couple));

const ION = { 'Zn²⁺': 'Zn2+/Zn', 'Ag⁺': 'Ag+/Ag', 'Ni²⁺': 'Ni2+/Ni', 'Cu²⁺': 'Cu2+/Cu' } as const;
/** The first to plate out stands first: the highest E°. */
export const PLATE_ORDER = (Object.keys(ION) as (keyof typeof ION)[]).sort(
  (a, b) => E(ION[b]) - E(ION[a])
);

/** The least that drives a solution of NiI₂ to nikkel and joð. */
export const NII2_VOLTAGE = E('I2/I-') - E('Ni2+/Ni');

const orderSlip: OrderItem['slip'] = (typed) =>
  typed.every((ion, i) => ion === PLATE_ORDER[PLATE_ORDER.length - 1 - i])
    ? 'Röðin er öfug. Hvort tekur jón með hátt eða lágt E° fúslegar við rafeindum?'
    : 'Berðu saman E° tveggja og tveggja. Sú jón fellur fyrr út sem tekur fúslegar við rafeindum.';

export const VATNSLAUSNIR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'cuso4',
    kind: 'choice',
    prompt: 'Lausn með CuSO₄ er rafgreind. Hvað myndast við katóðuna?',
    given: 'Raftroðin eru úr kolefni og hvarfast ekki.',
    options: [
      {
        id: 'cu',
        text: 'Kopar, Cu',
        correct: true,
        why: `Cu²⁺ hefur hærra E° en vatn, {${e('Cu2+/Cu')}} á móti {${e('H2O/H2')}} og tekur því fyrr við rafeindum.`,
      },
      {
        id: 'h2',
        text: 'Vetnisgas, H₂',
        why: 'Það kæmi úr vatninu. Hefur vatn hærra eða lægra E° en Cu²⁺ í töflunni?',
      },
      {
        id: 'o2',
        text: 'Súrefnisgas, O₂',
        why: 'Súrefni myndast þegar vatn oxast. Verður oxun við katóðuna?',
      },
      {
        id: 's',
        text: 'Brennisteinn, S',
        why: 'SO₄²⁻ er anjón og dregst að hinu raftroðinu. Hvaða jón dregst að katóðunni?',
      },
    ],
  },
  {
    id: 'kno3',
    kind: 'choice',
    prompt: 'Lausn með KNO₃ er rafgreind. Hvað myndast við katóðuna?',
    options: [
      {
        id: 'k',
        text: 'Kalíummálmur, K',
        why: 'Berðu E° fyrir K⁺ saman við E° fyrir vatn. Hvort tekur fúslegar við rafeindum?',
      },
      {
        id: 'h2',
        text: 'Vetnisgas, H₂',
        correct: true,
        why: `Vatn tekur mun fúslegar við rafeindum en K⁺. E° er {${e('H2O/H2')}} á móti {${e('K+/K')}}.`,
      },
      {
        id: 'o2',
        text: 'Súrefnisgas, O₂',
        why: 'Súrefni myndast þegar vatn missir rafeindir. Við hvort raftroðið gerist það?',
      },
      {
        id: 'ekkert',
        text: 'Ekkert, því K⁺ hvarfast ekki',
        why: 'Rétt er að K⁺ hvarfast ekki hér. Er eitthvað annað í lausninni sem getur tekið við rafeindum?',
      },
    ],
  },
  {
    id: 'ki',
    kind: 'choice',
    prompt: 'Lausn með KI er rafgreind. Hvað myndast við anóðuna?',
    hint: 'Við anóðuna oxast það sem lætur rafeindir fúslegast af hendi. Það er neðar í töflunni.',
    options: [
      {
        id: 'o2',
        text: 'Súrefni, O₂',
        why: 'Það kæmi úr vatninu. Hvort lætur vatn eða I⁻ rafeindir fyrr af hendi samkvæmt töflunni?',
      },
      {
        id: 'k',
        text: 'Kalíum, K',
        why: 'K⁺ þyrfti að taka við rafeind til þess. Verður afoxun við anóðuna?',
      },
      {
        id: 'i2',
        text: 'Joð, I₂',
        correct: true,
        why: `I⁻ oxast við lægri spennu en vatn, {${e('I2/I-')}} á móti {${e('O2/H2O')}}. Lausnin verður brún við anóðuna.`,
      },
      {
        id: 'h2',
        text: 'Vetni, H₂',
        why: 'Vetni myndast í þessu keri, en við afoxun. Við hvort raftroðið er það?',
      },
    ],
  },
  {
    id: 'na2so4',
    kind: 'choice',
    prompt: 'Lausn með Na₂SO₄ er rafgreind. Hvaða efni myndast?',
    given: 'Na⁺ og SO₄²⁻ hvarfast ekki við þessar aðstæður.',
    hint: 'Hvað er þá eftir í lausninni sem getur hvarfast?',
    options: [
      {
        id: 'na-o2',
        text: 'Na við katóðu og O₂ við anóðu',
        why: 'Na⁺ hvarfast ekki. Hvað tekur þá við rafeindunum við katóðuna?',
      },
      {
        id: 'o2-h2',
        text: 'O₂ við katóðu og H₂ við anóðu',
        why: 'Efnin eru þau réttu. Hvort þeirra verður til við afoxun?',
      },
      {
        id: 'ekkert',
        text: 'Engin, því saltið hvarfast ekki',
        why: 'Saltið ber strauminn um lausnina. Er eitthvað annað í kerinu sem getur hvarfast?',
      },
      {
        id: 'h2-o2',
        text: 'H₂ við katóðu og O₂ við anóðu',
        correct: true,
        why: 'Vatnið sjálft hvarfast við bæði raftroðin og klofnar. Saltið er til þess að lausnin leiði straum.',
      },
    ],
  },
  {
    id: 'malmar',
    kind: 'several',
    prompt: 'Hvaða málma má fá með því að rafgreina vatnslausn með jónum þeirra?',
    hint: 'Berðu E° hvers málms saman við E° fyrir vatn.',
    options: [
      {
        id: 'ag',
        text: 'Silfur, úr Ag⁺',
        correct: true,
        why: `Ag⁺ stendur langt fyrir ofan vatn í töflunni, með {${e('Ag+/Ag')}}.`,
      },
      {
        id: 'mg',
        text: 'Magnesíum, úr Mg²⁺',
        why: 'Mg²⁺ stendur neðar en vatn í töflunni. Hvort hvarfast þá fyrr?',
      },
      {
        id: 'ni',
        text: 'Nikkel, úr Ni²⁺',
        correct: true,
        why: `Ni²⁺ stendur fyrir ofan vatn í töflunni, með {${e('Ni2+/Ni')}}.`,
      },
      {
        id: 'al',
        text: 'Ál, úr Al³⁺',
        why: 'Al³⁺ stendur neðar en vatn í töflunni. Hvort hvarfast þá fyrr?',
      },
      {
        id: 'zn',
        text: 'Sink, úr Zn²⁺',
        correct: true,
        why: `Zn²⁺ stendur rétt fyrir ofan vatn í töflunni, með {${e('Zn2+/Zn')}}.`,
      },
    ],
    missing: 'Þig vantar málm. Fleiri jónir standa fyrir ofan vatn í töflunni.',
    worked:
      'Jónirnar fyrir ofan vatn í töflunni taka við rafeindum á undan því. Hinar gera það aldrei meðan vatn er í kerinu.',
  },
  {
    id: 'klor',
    kind: 'choice',
    prompt:
      'Mettað saltvatn er rafgreint. Klórgas myndast við anóðuna og vetnisgas við katóðuna. Hvað er eftir í lausninni?',
    given: '2H₂O + 2e⁻ → H₂ + 2OH⁻\n2Cl⁻ → Cl₂ + 2e⁻',
    options: [
      {
        id: 'hcl',
        text: 'Saltsýra, HCl',
        why: 'Cl⁻ eyðist og vetnið fer burt sem gas. Hvaða jón myndast í hálfhvarfinu með vatninu?',
      },
      {
        id: 'naoh',
        text: 'Lútur, NaOH',
        correct: true,
        why: 'Na⁺ verður eftir og OH⁻ myndast við katóðuna. Klór, vetni og lútur eru öll framleidd svona.',
      },
      {
        id: 'nacl',
        text: 'Saltlausn með hærri styrk, NaCl',
        why: 'Hvað verður um Cl⁻ við anóðuna?',
      },
      {
        id: 'vatn',
        text: 'Hreint vatn',
        why: 'Hvert ætti Na⁺ að fara? Það hvarfast við hvorugt raftroðið.',
      },
    ],
  },
  {
    id: 'rod',
    kind: 'order',
    prompt: 'Í lausn eru fjórar málmjónir, jafnmikið af hverri. Í hvaða röð falla málmarnir út?',
    given: 'Spennan er hækkuð hægt.',
    first: 'jónina sem fellur fyrst út',
    last: 'þá sem fellur síðast út',
    things: ['Zn²⁺', 'Ag⁺', 'Ni²⁺', 'Cu²⁺'],
    order: PLATE_ORDER,
    inTime: true,
    slip: orderSlip,
    worked: `Hæsta E° þýðir að minnsta spennu þarf. Silfur er með {${e('Ag+/Ag')}} og sink með {${e('Zn2+/Zn')}}. Þannig má skilja málma að.`,
  },
  inVersions<{
    salt: string;
    ends: string;
    metal: Couple;
    ion: string;
    halogen: Couple;
    anion: string;
  }>(
    'spenna',
    [
      {
        salt: 'NiI₂',
        ends: 'nikkel og joð',
        metal: 'Ni2+/Ni',
        ion: 'Ni²⁺',
        halogen: 'I2/I-',
        anion: 'I⁻',
      },
      {
        salt: 'CuBr₂',
        ends: 'kopar og bróm',
        metal: 'Cu2+/Cu',
        ion: 'Cu²⁺',
        halogen: 'Br2/Br-',
        anion: 'Br⁻',
      },
      {
        salt: 'ZnI₂',
        ends: 'sink og joð',
        metal: 'Zn2+/Zn',
        ion: 'Zn²⁺',
        halogen: 'I2/I-',
        anion: 'I⁻',
      },
    ],
    ({ salt, ends, metal, ion, halogen, anion }) => {
      const answer = E(halogen) - E(metal);
      const low = printDecimal(E(metal), 2);
      return {
        prompt: `Hver er minnsta spenna sem rafgreinir lausn með ${salt} í ${ends}?`,
        given: 'Öll efni eru við staðalaðstæður.',
        hint: 'Hver væri kerspenna galvaníkers þar sem hvarfið gengur öfuga leið?',
        tolerance: 0.02,
        fields: [{ label: 'Spenna', unit: 'V', answer, digits: 2 }],
        slip: ([typed]) => {
          if (Math.abs(Math.abs(typed) - Math.abs(E(halogen) + E(metal))) < 0.011)
            return E(metal) < 0
              ? 'Hér eru E° gildin lögð saman. Bilið milli þeirra er munur, svo gættu að mínusmerkinu.'
              : 'Hér eru E° gildin lögð saman. Bilið milli þeirra er munur.';
          if (Math.abs(typed + answer) < 0.011)
            return 'Þetta er E° hvarfsins. Hve háa spennu þarf að setja á kerið til að yfirvinna það?';
          return `Finndu E° fyrir oxun á ${anion} og afoxun á ${ion}. Hve langt er á milli þeirra í töflunni?`;
        },
        worked: `Bilið milli hálfhvarfanna er {${printDecimal(E(halogen), 2)} − ${E(metal) < 0 ? `(${low})` : low} = ${volts(answer)}}. Í reynd þarf nokkru hærri spennu til að hvarfið gangi hratt.`,
      };
    }
  ),
  {
    id: 'virkt',
    kind: 'choice',
    prompt: 'Lausn með CuSO₄ er rafgreind með raftroðum úr kopar. Hvað gerist við anóðuna?',
    hint: 'Þrennt kemur til greina: vatnið, súlfatjónirnar og raftroðið sjálft.',
    options: [
      {
        id: 'o2',
        text: 'Vatn oxast og súrefni myndast',
        why: 'Það gerist við raftroð úr kolefni. Hvort lætur vatn eða kopar rafeindir fúslegar af hendi?',
      },
      {
        id: 'cu-sest',
        text: 'Cu²⁺ sest á raftroðið',
        why: 'Þá tæki jónin við rafeindum. Við hvort raftroðið gerist það?',
      },
      {
        id: 'so4',
        text: 'SO₄²⁻ oxast og gas myndast',
        why: 'Brennisteinn er þegar með hæstu oxunartölu í SO₄²⁻. Hvað annað gæti misst rafeindir?',
      },
      {
        id: 'cu',
        text: 'Koparinn leysist upp sem Cu²⁺',
        correct: true,
        why: `Kopar oxast við lægri spennu en vatn, {${e('Cu2+/Cu')}} á móti {${e('O2/H2O')}}. Raftroðið er hér eitt hvarfefnanna.`,
      },
    ],
  },
];
