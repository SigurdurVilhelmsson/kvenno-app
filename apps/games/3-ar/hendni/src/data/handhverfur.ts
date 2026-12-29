import type { PredictionOption } from '@shared/components';
import type { ChoiceItem } from '@shared/components/Sections';
import { relationOfPlaces, type Relation } from '@shared/engine/chirality';
import { mirrored, relationOf, turnedOver, type Fischer } from '@shared/engine/fischer';

import * as tetra from '../engine/tetra';
import { GLUCOSE } from './midjur';

export const HANDHVERFUR_TITLE = '3. Handhverfur';

export const DRUG_PREDICTION = {
  setup:
    'Íbúprófen er í mörgum verkjalyfjum. Í sameindinni er ein hendnimiðja, svo að íbúprófen er til sem tvær handhverfur. Í töflunum er yfirleitt jafnmikið af báðum.',
  question: 'Hvað gera handhverfurnar í líkamanum?',
  options: [
    { id: 'badar', label: 'Báðar lina verki, jafn vel' },
    { id: 'onnur', label: 'Aðeins önnur þeirra linar verki' },
    { id: 'saman', label: 'Þær virka aðeins saman' },
  ] satisfies PredictionOption[],
  outcome: 'onnur',
  explanation:
    'Lyf þarf að passa við viðtaka í líkamanum. Viðtakinn er sjálfur hendinn, eins og hanski, og aðeins önnur handhverfan passar í hann. Líkaminn breytir hinni hægt og rólega í þá virku.',
};

export const RELATION_WORDS: Record<Relation, string> = {
  same: 'Sama sameindin',
  mirror: 'Handhverfur',
  other: 'Hvorugt',
};

interface PairBase {
  id: string;
  why: string;
}
export interface TetraPairItem extends PairBase {
  one: tetra.Groups;
  other: tetra.Groups;
}
export interface FischerPairItem extends PairBase {
  drawings: readonly [Fischer, Fischer];
  captions?: readonly [string, string];
}
export type PairItem = TetraPairItem | FischerPairItem;

const { SNUA, VELTA } = tetra;
const turn = (groups: tetra.Groups, ...turns: tetra.Turn[]) =>
  turns.reduce<tetra.Groups>((now, each) => tetra.turned(now, each), groups);

const FIRST: tetra.Groups = ['Br', 'F', 'Cl', 'H'];
const SECOND: tetra.Groups = ['H', 'Br', 'F', 'Cl'];
const TWO_ALIKE: tetra.Groups = ['F', 'Cl', 'H', 'Cl'];

const LACTIC: Fischer = {
  top: 'COOH',
  bottom: 'CH₃',
  crossings: [{ left: 'OH', right: 'H' }],
};
const GLYCERALDEHYDE: Fischer = {
  top: 'CHO',
  bottom: 'CH₂OH',
  crossings: [{ left: 'H', right: 'OH' }],
};
/** Three of the four groups moved round: two exchanges. */
const GLYCERALDEHYDE_MOVED: Fischer = {
  top: 'OH',
  bottom: 'CH₂OH',
  crossings: [{ left: 'CHO', right: 'H' }],
};
const GALACTOSE: Fischer = {
  ...GLUCOSE,
  crossings: GLUCOSE.crossings.map((crossing, index) =>
    index === 2 ? { left: crossing.right, right: crossing.left } : crossing
  ),
};

export const PAIR_ITEMS: readonly PairItem[] = [
  {
    id: 'snuin',
    one: FIRST,
    other: turn(FIRST, VELTA, SNUA),
    why: 'Þegar sameindinni til hægri er snúið lenda allar kúlurnar á sama stað.',
  },
  {
    id: 'spegill',
    one: SECOND,
    other: turn(tetra.mirrored(SECOND), VELTA),
    why: 'Kúlurnar fjórar eru allar ólíkar og aldrei eru fleiri en tvær þeirra á sama stað. Önnur sameindin er spegilmynd hinnar.',
  },
  {
    id: 'tvaereins',
    one: TWO_ALIKE,
    other: turn(tetra.mirrored(TWO_ALIKE), SNUA, VELTA),
    why: 'Tvær kúlur eru eins. Sameindin er því ekki hendin og hægt er að snúa henni þannig að allt passi.',
  },
  {
    id: 'mjolkursyra',
    drawings: [LACTIC, mirrored(LACTIC)],
    why: 'Skipt hefur verið á H og OH en hinir hóparnir eru kyrrir. Ein skipti gefa handhverfuna.',
  },
  {
    id: 'haldurhalf',
    drawings: [LACTIC, turnedOver(LACTIC)],
    why: 'Teikningunni hefur verið snúið hálfhring á blaðinu. Skipt er á COOH og CH₃ og líka á H og OH. Það eru tvenn skipti.',
  },
  {
    id: 'glyseraldehyd',
    drawings: [GLYCERALDEHYDE, GLYCERALDEHYDE_MOVED],
    why: 'Skiptu fyrst á CHO og OH og svo á CHO og H á teikningunni til vinstri. Þá færðu teikninguna til hægri. Það eru tvenn skipti.',
  },
  {
    id: 'glukosi',
    drawings: [GLUCOSE, mirrored(GLUCOSE)],
    why: 'Allir fjórir krossarnir hafa snúist við.',
  },
  {
    id: 'galaktosi',
    drawings: [GLUCOSE, GALACTOSE],
    captions: ['glúkósi', 'galaktósi'],
    why: 'Aðeins einn krossanna fjögurra hefur snúist við. Þetta eru tvær sykrur með sömu sameindaformúlu, en önnur er ekki spegilmynd hinnar.',
  },
];

export const relationIn = (item: PairItem): Relation =>
  'one' in item ? relationOfPlaces(item.one, item.other) : relationOf(...item.drawings);

export const pairHint = (item: PairItem): string =>
  'one' in item
    ? 'Snúðu þeirri hægri þar til tvær kúlur eru á sama stað og í þeirri vinstri. Berðu svo hinar tvær saman.'
    : item.drawings[0].crossings.length > 1
      ? 'Berðu krossana saman, einn í einu. Í spegilmynd hafa þeir allir snúist við.'
      : 'Teldu hve oft þarf að skipta á tveimur hópum til að önnur teikningin verði að hinni.';

/** What is wrong with a choice. The two that are left stay open. */
export function pairSlip(item: PairItem, picked: Relation): string {
  const crossings = 'one' in item ? 1 : item.drawings[0].crossings.length;
  if (picked === 'other')
    return crossings > 1
      ? 'Hvorugt á við þegar sumir krossarnir hafa snúist við en ekki allir. Athugaðu hvern og einn.'
      : 'Sömu fjórir hóparnir eru á báðum myndum. Þá eru þær annaðhvort sama sameindin eða handhverfur.';
  if (crossings > 1)
    return picked === 'same'
      ? 'Krossarnir eru ekki allir eins á myndunum.'
      : 'Í handhverfunni hafa allir krossarnir snúist við. Athugaðu hvern og einn.';
  if (picked === 'same')
    return 'Hóparnir falla ekki allir saman, hvernig sem sameindinni er snúið.';
  return 'Handhverfur falla aldrei saman. Athugaðu hvort þessar gera það í einhverri stöðu.';
}

export const USE_ITEMS: readonly ChoiceItem[] = [
  {
    id: 'omerkt',
    prompt:
      'Tvö glös eru ómerkt. Í þeim eru lausnir af handhverfum mjólkursýru með sama styrk, sín í hvoru. Hvernig er hægt að sjá að þetta er ekki sama lausnin?',
    options: [
      {
        id: 'ljos',
        text: 'Senda skautað ljós í gegnum lausnirnar',
        correct: true,
        why: 'Önnur handhverfan snýr skautuðu ljósi til hægri og hin jafnmikið til vinstri.',
      },
      {
        id: 'sudumark',
        text: 'Mæla suðumark lausnanna',
        why: 'Handhverfur hafa sama suðumark, svo að sú mæling greinir þær ekki í sundur.',
      },
      {
        id: 'edlismassi',
        text: 'Mæla eðlismassa lausnanna',
        why: 'Handhverfur hafa sama eðlismassa, svo að sú mæling greinir þær ekki í sundur.',
      },
    ],
    hint: 'Flestir eiginleikar handhverfa eru eins. Hvaða mæling fer eftir því hvernig sameindin snýr?',
  },
  {
    id: 'pensilin',
    prompt:
      'Pensilín úr myglusveppum er ein handhverfa. Spegilmynd þess er hægt að búa til á rannsóknarstofu, en hún drepur ekki bakteríur. Hvers vegna?',
    options: [
      {
        id: 'passar',
        text: 'Hún passar ekki við próteinið í bakteríunni, sem er sjálft hendið',
        correct: true,
        why: 'Próteinið er hendið, eins og hanski. Pensilínið úr sveppnum passar í það en spegilmyndin ekki.',
      },
      {
        id: 'formula',
        text: 'Hún hefur aðra sameindaformúlu',
        why: 'Í handhverfum eru sömu atómin og sömu tengin.',
      },
      {
        id: 'leysni',
        text: 'Hún leysist ekki í vatni',
        why: 'Handhverfur leysast jafn vel í vatni.',
      },
    ],
    hint: 'Hugsaðu um hægri hönd og vinstri hanska.',
  },
];
