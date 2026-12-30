import type { ChoiceItem, Rule } from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';

import { formAt, chargeOf, type Amino, type Form } from '../engine/amino';
import { ALA, ARG, ASP, HIS, LYS, pIOf, THR, VAL } from './aminos';

export const HLEDSLA_TITLE = '2. Hleðsla og pH';

/** A whole charge as the page writes it: `+1`, `0`, `−1`. */
export const signed = (charge: number, decimals = 0): string => {
  const text = formatDecimal(Math.abs(charge), decimals);
  if (Number(text.replace(',', '.')) === 0) return text;
  return `${charge > 0 ? '+' : '−'}${text}`;
};
/** pI is written to one decimal and pKₐ to two, as the table they come from has them. */
export const one = (value: number): string => formatDecimal(value, 1);
export const two = (value: number): string => formatDecimal(value, 2);

export const SEARCHED: readonly Amino[] = [ALA, ASP, LYS];
export const PH = { from: 0, to: 14, step: 0.5, start: 7 };

export interface Tried {
  id: string;
  pH: number;
  charge: number;
}
/** Two amino acids have been seen on both sides of no charge. */
export const seenBoth = (tried: readonly Tried[]): boolean =>
  SEARCHED.filter(({ id }) => {
    const own = tried.filter((each) => each.id === id).map(({ charge }) => charge);
    return Math.max(...own) > 0.3 && Math.min(...own) < -0.3;
  }).length >= 2;

export const SEARCH = {
  heading: 'Breyttu pH',
  body: 'Myndin sýnir það form sem mest er af við hvert pH. Færðu pH upp og niður og finndu hvar heildarhleðslan er 0. Prófaðu fleiri en eina amínósýru.',
  question: 'Hvernig breytist heildarhleðslan þegar pH hækkar?',
  rules: [
    {
      id: 'haekkar',
      text: 'Hún hækkar, úr mínus í plús',
      reply: 'Farðu í pH 1 og svo í pH 12 og berðu hleðslurnar saman.',
    },
    {
      id: 'laekkar',
      text: 'Hún lækkar, úr plús í mínus',
      reply: null,
    },
    {
      id: 'nullsjo',
      text: 'Hún er 0 við pH 7 en breytist til beggja handa',
      reply: 'Prófaðu aspartínsýru og lýsín við pH 7. Er heildarhleðsla þeirra 0?',
    },
  ] satisfies Rule[],
  found:
    'Við lágt pH er mikið af H⁺ í lausninni og hver hópur heldur sínu H⁺. Þegar pH hækkar missir hver hópurinn á fætur öðrum H⁺ og hleðslan lækkar um 1 í hvert sinn. Það fer eftir hliðarkeðjunni við hvaða pH hleðslan verður 0.',
};

export const TEACH = {
  heading: 'pKₐ og pI',
  pK: 'Hver hópur hefur sitt pKₐ. Ef pH er lægra en pKₐ heldur hópurinn H⁺. Ef pH er hærra hefur hann misst það.',
  pI: 'Það pH þar sem heildarhleðslan er 0 er kallað pI. Ef pH er lægra en pI er heildarhleðslan plús og ef það er hærra er hún mínus.',
  strip:
    'Ef rafspenna er sett á lausn fara hlaðnar sameindir af stað. Þær sem bera jákvæða hleðslu fara að neikvæða raftroðinu (−) og þær sem bera neikvæða hleðslu að jákvæða raftroðinu (+). Þetta er rafdráttur og hann er notaður til að skilja sundur amínósýrur og prótein.',
};

/** Which of three drawn forms an amino acid is in at some pH. */
export interface PhItem {
  kind: 'form';
  id: string;
  amino: Amino;
  pH: number;
  why: string;
}
export const FORMS: readonly Form[] = [
  { acid: true, amine: true, side: false },
  { acid: false, amine: true, side: false },
  { acid: false, amine: false, side: false },
];
export const formId = ({ acid, amine }: Form): string =>
  `${acid ? 'h' : 'an'}-${amine ? 'h' : 'an'}`;
export const formQuestion = ({ amino, pH }: PhItem): string =>
  `Á hvaða formi er ${amino.name} við pH ${pH}?`;
export const FORM_HINT = 'Berðu pH saman við pKₐ hvors hóps. Undir pKₐ heldur hópurinn H⁺.';
export const rightForm = ({ amino, pH }: PhItem): string => formId(formAt(amino, pH));
export function formSlip({ amino, pH }: PhItem, picked: string): string {
  const right = formAt(amino, pH);
  const form = FORMS.find((each) => formId(each) === picked)!;
  return form.acid !== right.acid
    ? `pKₐ karboxýlhópsins er ${two(amino.pk.acid)}. Er pH ${pH} yfir eða undir því?`
    : `pKₐ amínhópsins er ${two(amino.pk.amine)}. Er pH ${pH} yfir eða undir því?`;
}
export const formInWords = (form: Form): string =>
  `${form.amine ? 'NH₃⁺' : 'NH₂'} og ${form.acid ? 'COOH' : 'COO⁻'}`;

export interface AskChargeItem {
  kind: 'choice';
  id: string;
  /** What stands above the question: pKₐ values, or a strip from an electrophoresis. */
  given?: { pk: Amino } | { strip: readonly Amino[]; pH: number };
  choice: ChoiceItem;
}

/** The charge of one form, picked from a row of whole charges. */
function chargeItem(
  amino: Amino,
  pH: number,
  slips: Readonly<Record<number, string>>,
  why: string
): AskChargeItem {
  const right = chargeOf(amino, formAt(amino, pH));
  const id = `hledsla-${amino.id}`;
  return {
    kind: 'choice',
    id,
    given: { pk: amino },
    choice: {
      id,
      prompt: `Hver er heildarhleðsla þess forms sem mest er af við pH ${pH}?`,
      hint: 'Finndu fyrst hvaða hópar hafa misst H⁺. Leggðu svo saman plúsana og mínusana.',
      inOrder: true,
      options: [-2, -1, 0, 1, 2].map((charge) => ({
        id: String(charge),
        text: signed(charge),
        why: charge === right ? why : slips[charge],
        correct: charge === right,
      })),
    },
  };
}

const STRIP = [ASP, ALA, LYS];
const STRIP_PH = 6;
const APART = { low: 3, between: 8, high: 12 };

export const HLEDSLA_ITEMS: readonly (PhItem | AskChargeItem)[] = [
  {
    kind: 'form',
    id: 'alanin-1',
    amino: ALA,
    pH: 1,
    why: 'pH er undir báðum pKₐ-gildunum, svo að báðir hópar halda H⁺. Heildarhleðslan er +1. Svona er alanín í magasafa.',
  },
  chargeItem(
    LYS,
    7,
    {
      [-2]: 'Aðeins einn hópur í lýsíni getur borið mínus. Hver þeirra?',
      [-1]: 'Karboxýlhópurinn ber mínus. Hvað um hina tvo hópana, sem eru með pKₐ hærra en 7?',
      0: 'Þú hefur líklega talið stofninn. Hvað um hliðarkeðjuna?',
      2: 'Karboxýlhópurinn er með pKₐ lægra en 7. Hvaða hleðslu ber hann þá?',
    },
    'Karboxýlhópurinn hefur misst H⁺ og ber −1. Báðir amínhóparnir halda H⁺ og bera +1 hvor. Samtals er það +1.'
  ),
  chargeItem(
    ASP,
    7,
    {
      [-2]: 'Karboxýlhóparnir tveir bera hvor sinn mínus. Hvað um amínhópinn, sem er með pKₐ hærra en 7?',
      0: 'Þú hefur líklega talið stofninn. Hvað um hliðarkeðjuna?',
      1: 'Aðeins amínhópurinn ber plús. Hvað um karboxýlhópana, sem eru með pKₐ lægra en 7?',
      2: 'Aðeins einn hópur í aspartínsýru getur borið plús. Hver þeirra?',
    },
    'Báðir karboxýlhóparnir hafa misst H⁺ og bera −1 hvor. Amínhópurinn heldur H⁺ og ber +1. Samtals er það −1.'
  ),
  {
    kind: 'form',
    id: 'valin-12',
    amino: VAL,
    pH: 12,
    why: 'pH er yfir báðum pKₐ-gildunum, svo að báðir hópar hafa misst H⁺. Heildarhleðslan er −1.',
  },
  {
    kind: 'choice',
    id: 'histidin',
    choice: {
      id: 'histidin',
      prompt: `Histidín hefur pI {${one(pIOf(HIS))}}. Hver er heildarhleðsla þess við {pH 4}?`,
      hint: 'Er pH fyrir ofan eða neðan pI? Þegar pH lækkar verður meira af H⁺ í lausninni.',
      inOrder: true,
      options: [
        {
          id: 'plus',
          text: 'Plús',
          why: 'pH er lægra en pI. Þá er meira af H⁺ í lausninni en þarf til að heildarhleðslan sé 0 og hóparnir taka við því.',
          correct: true,
        },
        {
          id: 'engin',
          text: 'Engin',
          why: 'Heildarhleðslan er 0 aðeins þegar pH er jafnt og pI. Er það svo hér?',
        },
        {
          id: 'minus',
          text: 'Mínus',
          why: 'Heildarhleðslan verður mínus þegar hóparnir hafa misst H⁺. Gerist það við lægra eða hærra pH en pI?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'rafdrattur',
    given: { strip: STRIP, pH: STRIP_PH },
    choice: {
      id: 'rafdrattur',
      prompt: `Þrjár amínósýrur eru settar á miðjan pappír sem er vættur með lausn með {pH ${STRIP_PH}}. Rafspenna er sett á. Hver þeirra fer að jákvæða raftroðinu?`,
      hint: 'Ólíkar hleðslur dragast hvor að annarri. Hver amínósýranna ber mínus við þetta pH?',
      inOrder: true,
      options: [
        {
          id: ASP.id,
          text: 'Aspartínsýra',
          why: `pH er hærra en pI aspartínsýru, sem er {${one(pIOf(ASP))}}, svo að hún ber mínus og fer að jákvæða raftroðinu. Alanín er við sitt pI og hreyfist varla. Lýsín ber plús og fer að neikvæða raftroðinu.`,
          correct: true,
        },
        {
          id: ALA.id,
          text: 'Alanín',
          why: 'pI alaníns er það sama og pH í lausninni. Hver er þá heildarhleðsla þess?',
        },
        {
          id: LYS.id,
          text: 'Lýsín',
          why: 'pH er lægra en pI lýsíns. Hvort er heildarhleðsla þess þá plús eða mínus?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'adskilnadur',
    choice: {
      id: 'adskilnadur',
      prompt: `Þreónín (pI {${one(pIOf(THR))}}) og arginín (pI {${one(pIOf(ARG))}}) eru saman í lausn. Við hvaða pH fara þau hvort í sína átt í rafdrætti?`,
      hint: 'Annað þarf að bera plús og hitt mínus. Berðu pH saman við bæði pI-gildin.',
      inOrder: true,
      options: [
        {
          id: 'lagt',
          text: `pH ${APART.low}`,
          why: 'Þetta pH er lægra en bæði pI-gildin. Hvernig eru þreónín og arginín þá hlaðin?',
        },
        {
          id: 'milli',
          text: `pH ${APART.between}`,
          why: 'pH er á milli pI-gildanna. Þreónín ber þá mínus og fer að jákvæða raftroðinu en arginín ber plús og fer að neikvæða raftroðinu.',
          correct: true,
        },
        {
          id: 'hatt',
          text: `pH ${APART.high}`,
          why: 'Þetta pH er hærra en bæði pI-gildin. Hvernig eru þreónín og arginín þá hlaðin?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'kasein',
    choice: {
      id: 'kasein',
      prompt:
        'Kasein er prótein í mjólk og hefur pI {4,6}. Mjólk er með {pH 6,6}. Þegar hún súrnar niður í {pH 4,6} hleypur hún í kekki. Hvers vegna?',
      hint: 'Hver er heildarhleðsla próteins þegar pH er jafnt og pI? Hvað heldur hlöðnum sameindum hverri frá annarri?',
      options: [
        {
          id: 'engin',
          text: 'Sameindirnar hætta að hrinda hver annarri frá sér',
          why: 'Í ferskri mjólk ber kasein neikvæða hleðslu og sameindirnar hrinda hver annarri frá sér. Við pI er heildarhleðslan 0 og þá festast þær saman. Prótein leysast verst í vatni við sitt pI. Þetta er notað við gerð skyrs og osta.',
          correct: true,
        },
        {
          id: 'plus',
          text: 'Sameindirnar fá jákvæða hleðslu og dragast hver að annarri',
          why: 'Sameindir með sams konar hleðslu hrinda hver annarri frá sér. Hver er heildarhleðslan við pI?',
        },
        {
          id: 'klofna',
          text: 'Peptíðtengin rofna svo að stuttir bútar falla út',
          why: 'Svo veik sýra rýfur ekki peptíðtengi. Hvað breytist við pI?',
        },
      ],
    },
  },
];
