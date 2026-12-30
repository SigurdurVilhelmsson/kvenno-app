/**
 * Grindarorka: what it is, its equation, and what decides its size.
 *
 * The course teaches it and its class work asks for it, but the word stood only in two Ítarefni
 * puzzles of Lögmál Hess. The sign is the book's (m68741): the energy to take one mole of the solid
 * apart into ions in gas, so it is positive. The values are the book's too. The order of salts is
 * worked out from their charges and sizes (`placeOf`). The questions are the game's own, not a
 * test's.
 */
import type { BlanksItem, ChoiceItem } from '@shared/components/Sections';
import { elementOf } from '@shared/data/periodic-table';

export const GRINDARORKA_TITLE = 'Grindarorka';

/** The book's, in kJ/mól. */
export const VALUES = { LiF: 1023, MgO: 3900, MgF2: 2957, MgI2: 2327 } as const;

interface Salt {
  formula: string;
  metal: string;
  nonmetal: string;
  charges: readonly [number, number];
}
const salt = (metal: string, nonmetal: string, cation: number, anion: number): Salt => ({
  formula: `${metal}${nonmetal}`,
  metal,
  nonmetal,
  charges: [cation, anion],
});

const productOf = ({ charges: [a, b] }: Salt) => a * b;
/** The further down the group its ions stand, the larger they are. */
const sizeOf = ({ metal, nonmetal }: Salt) => elementOf(metal).period + elementOf(nonmetal).period;
/** Whether a has the smaller grindarorka: lower charges first, then larger ions. */
export const isWeaker = (a: Salt, b: Salt): boolean =>
  productOf(a) !== productOf(b) ? productOf(a) < productOf(b) : sizeOf(a) > sizeOf(b);

const whatItem: ChoiceItem = {
  id: 'hvad',
  prompt: 'Hverju lýsir grindarorka jónaefnis?',
  hint: 'Hugsaðu um hvað heldur jónunum saman í föstu efninu.',
  options: [
    {
      id: 'jonir',
      text: 'Orkunni sem þarf til að sundra einu móli af föstu efninu í jónir á gasformi',
      correct: true,
      why: 'Því fastar sem jónirnar dragast hver að annarri, því meiri orku þarf til að skilja þær að.',
    },
    {
      id: 'braedsla',
      text: 'Orkunni sem þarf til að bræða eitt mól af föstu efninu',
      why: 'Í bráðinni eru jónirnar enn þétt saman. Grindarorka miðast við að þær séu alveg aðskildar.',
    },
    {
      id: 'frumefni',
      text: 'Orkunni sem þarf til að breyta einu móli af föstu efninu í frumefnin',
      why: 'Þá myndast frumefni en ekki jónir. Sú orka tengist myndunarvermi efnisins.',
    },
    {
      id: 'lausn',
      text: 'Orkunni sem þarf til að leysa eitt mól af föstu efninu í vatni',
      why: 'Í lausn dragast jónirnar að vatnssameindum. Grindarorka miðast við jónir á gasformi.',
    },
  ],
};

const equationItem: ChoiceItem = {
  id: 'jafna',
  prompt: 'Hvaða jafna sýnir grindarorku CaCl₂?',
  hint: 'Efnið er fast í byrjun. Í lokin eru jónirnar aðskildar og á gasformi.',
  options: [
    {
      id: 'gas',
      text: 'CaCl₂(s) → Ca²⁺(g) + 2Cl⁻(g)',
      correct: true,
      why: 'Fasta efnið sundrast í jónir á gasformi, eina Ca²⁺ á móti tveimur Cl⁻.',
    },
    {
      id: 'vatn',
      text: 'CaCl₂(s) → Ca²⁺(aq) + 2Cl⁻(aq)',
      why: 'Þessi jafna sýnir efnið leysast í vatni. Jónirnar eiga að vera á gasformi.',
    },
    {
      id: 'frumefni',
      text: 'CaCl₂(s) → Ca(s) + Cl₂(g)',
      why: 'Hér myndast frumefnin en ekki jónir.',
    },
    {
      id: 'atom',
      text: 'CaCl₂(s) → Ca(g) + 2Cl(g)',
      why: 'Hér myndast óhlaðin atóm en ekki jónir.',
    },
  ],
};

const chargeItem: ChoiceItem = {
  id: 'hledsla',
  prompt:
    'Fjarlægðin milli jóna er næstum sú sama í LiF og MgO. Grindarorka LiF er {1023 kJ/mól}. Hvað er líklegast að grindarorka MgO sé?',
  hint: 'Hver er hleðsla jónanna í hvoru efni? Aðdrátturinn fylgir margfeldi hleðslnanna.',
  options: [
    {
      id: 'fjordungur',
      text: 'Um 250 kJ/mól',
      why: 'Mg²⁺ og O²⁻ hafa meiri hleðslu en Li⁺ og F⁻, svo þær dragast fastar saman.',
    },
    {
      id: 'sama',
      text: 'Um 1000 kJ/mól',
      why: 'Fjarlægðin er svipuð en hleðslurnar ekki. Berðu saman jónirnar í efnunum.',
    },
    {
      id: 'tvofalt',
      text: 'Um 2000 kJ/mól',
      why: 'Það ætti við ef aðeins önnur jónin hefði tvöfalda hleðslu. Skoðaðu þær báðar.',
    },
    {
      id: 'fjorfalt',
      text: 'Um 4000 kJ/mól',
      correct: true,
      why: `Margfeldi hleðslnanna er 1 · 1 = 1 í LiF en 2 · 2 = 4 í MgO, svo orkan er um fjórfalt meiri. Rétt gildi er {${VALUES.MgO} kJ/mól}.`,
    },
  ],
  inOrder: true,
};

const HALIDES = ['F', 'Cl', 'Br', 'I'].map((nonmetal) => salt('K', nonmetal, 1, 1));
const sizeItem: ChoiceItem = {
  id: 'staerd',
  prompt: 'Hvert þessara efna hefur mesta grindarorku?',
  hint: 'Hleðslurnar eru eins í öllum. Hvaða halíðjón er þá minnst?',
  options: HALIDES.map((one) => {
    const top = HALIDES.every((other) => other === one || isWeaker(other, one));
    return {
      id: one.formula,
      text: one.formula,
      correct: top || undefined,
      why: top
        ? 'F⁻ er minnsta halíðjónin, svo fjarlægðin milli jónanna er styst og aðdrátturinn mestur.'
        : `${one.nonmetal}⁻ er ekki minnsta halíðjónin hér. Halíðjónir stækka niður flokkinn.`,
    };
  }),
};

const reasonItem: ChoiceItem = {
  id: 'astaeda',
  prompt: `Grindarorka MgF₂ er {${VALUES.MgF2} kJ/mól} en MgI₂ {${VALUES.MgI2} kJ/mól}. Hver er skýringin?`,
  hint: 'Berðu saman hleðslu og stærð F⁻ og I⁻.',
  options: [
    {
      id: 'staerd',
      text: 'F⁻ er minni en I⁻ og kemst nær Mg²⁺',
      correct: true,
      why: 'Hleðslurnar eru þær sömu í báðum efnum, svo munurinn ræðst af fjarlægðinni milli jónanna.',
    },
    {
      id: 'hledsla',
      text: 'F⁻ hefur meiri hleðslu en I⁻',
      why: 'F⁻ og I⁻ eru í sama flokki og hafa báðar hleðsluna 1−.',
    },
    {
      id: 'fjoldi',
      text: 'Það eru fleiri jónir í MgF₂ en í MgI₂',
      why: 'Í báðum efnum eru tvær neikvæðar jónir á móti hverri Mg²⁺.',
    },
    {
      id: 'massi',
      text: 'MgF₂ hefur minni mólmassa en MgI₂',
      why: 'Mólmassinn er vissulega minni, en aðdráttur milli jóna fer ekki eftir massa þeirra.',
    },
  ],
};

const RANKED: readonly Salt[] = [
  salt('Ba', 'O', 2, 2),
  salt('Li', 'F', 1, 1),
  salt('Sr', 'O', 2, 2),
  salt('K', 'I', 1, 1),
];
export const placeOf = (one: Salt): number =>
  1 + RANKED.filter((other) => isWeaker(other, one)).length;
const inOrder = [...RANKED].sort((a, b) => placeOf(a) - placeOf(b)).map(({ formula }) => formula);

const orderItem: BlanksItem = {
  id: 'rod',
  prompt:
    'Raðaðu efnunum. Skrifaðu 1 við það sem hefur minnsta grindarorku og 4 við það sem hefur mesta.',
  line: RANKED.flatMap((one) => [
    { name: `Sæti ${one.formula}`, answer: placeOf(one) },
    `${one.formula}\u2003`,
  ]),
  hint: 'Berðu fyrst saman hleðslur jónanna. Ef þær eru eins ræður stærð jónanna.',
  slip: (numbers) => {
    if (new Set(numbers).size < 4 || numbers.some((n) => n > 4))
      return 'Notaðu tölurnar 1, 2, 3 og 4, hverja einu sinni.';
    if (numbers.every((n, i) => n === 5 - placeOf(RANKED[i])))
      return 'Röðin er öfug. Talan 1 á að vera við minnstu grindarorkuna.';
    // Both oxides above both halides means the charges were read right.
    const charges = RANKED.every((one, i) => numbers[i] > 2 === productOf(one) > 1);
    return charges
      ? 'Þú raðaðir rétt eftir hleðslu. Skoðaðu nú stærð jónanna í efnum með sömu hleðslur.'
      : 'Skoðaðu fyrst hleðslur jónanna. Þær hafa mest áhrif.';
  },
  answer: inOrder.join(' < '),
  why: 'Jónirnar í oxíðunum hafa hleðslurnar 2+ og 2−, en í KI og LiF 1+ og 1−. Þar sem hleðslurnar eru eins er grindarorkan meiri þegar jónirnar eru minni.',
};

export type GrindarorkaItem =
  { kind: 'choice'; item: ChoiceItem } | { kind: 'blanks'; item: BlanksItem };

export const GRINDARORKA_ITEMS: readonly GrindarorkaItem[] = [
  { kind: 'choice', item: whatItem },
  { kind: 'choice', item: equationItem },
  { kind: 'choice', item: chargeItem },
  { kind: 'choice', item: sizeItem },
  { kind: 'choice', item: reasonItem },
  { kind: 'blanks', item: orderItem },
];
