import { formatDecimal } from '@shared/utils';

import { GAMMA_LINOLENIC, LINOLEIC, OLEIC, ALPHA_LINOLENIC, PALMITIC, STEARIC } from './acids';
import type { ReadItem } from './fitusyrur';
import type { AskClassItem, ClassItem } from './flokkar';
import { KOH, NAOH, PALM_ITEM, type TypedItem } from './sapa';
import { hydrogenItem, type AskFatItem, type PartsItem } from './thriglyserid';

export const AEFING_TITLE = 'Lestu fituefnið';

const TEN = 10;
const grams = (value: number) => `${formatDecimal(value, 1)} g`;

export type MixedItem = ReadItem | PartsItem | ClassItem | TypedItem | AskFatItem | AskClassItem;

export const MIXED_ITEMS: readonly MixedItem[] = [
  {
    kind: 'read',
    id: 'gammalinolensyra',
    acid: GAMMA_LINOLENIC,
    flip: true,
    why: 'Þetta er gamma-línólensýra, sem er í kvöldvorrósarolíu. Hún hefur þrjú tvítengi en fyrsta tvítengið er samt á sjötta kolefni frá CH₃-endanum.',
  },
  {
    kind: 'class',
    id: 'testosteron',
    answer: 'steri',
    picture: 'testosteron',
    why: 'Fjórir hringir sem liggja saman og ekkert estertengi. Þetta er testósterón.',
  },
  PALM_ITEM,
  {
    kind: 'choice',
    id: 'braedslumark',
    choice: {
      id: 'braedslumark',
      prompt: 'Hvert þessara þríglýseríða bráðnar við hæst hitastig?',
      hint: 'Finndu fyrst þær fitur sem hafa aðeins mettaðar fitusýrur.',
      options: [
        {
          id: 'sterin',
          text: 'Með þremur sterínsýrum',
          why: 'Keðjurnar eru beinar og þær lengstu af beinu keðjunum hér.',
          correct: true,
        },
        {
          id: 'larin',
          text: 'Með þremur lárínsýrum',
          why: 'Keðjurnar eru beinar, en hve löng er lárínsýra, með 12 kolefni, miðað við hinar?',
        },
        {
          id: 'oliu',
          text: 'Með þremur olíusýrum',
          why: 'Keðjurnar eru langar en hver þeirra er beygð um cis-tvítengi.',
        },
      ],
    },
  },
  {
    kind: 'parts',
    id: 'seinni-fita',
    fat: [STEARIC, OLEIC, PALMITIC],
    why: 'Efsta og neðsta keðjan eru báðar mettaðar og það þarf að telja kolefnin til að greina þær að: 18 í sterínsýru og 16 í palmitínsýru.',
  },
  {
    kind: 'choice',
    id: 'majones',
    choice: {
      id: 'majones',
      prompt:
        'Í majónesi haldast olía og edik saman ef eggjarauða er með. Hvernig hjálpar lesitínið í rauðunni?',
      hint: 'Lesitín er fosfólípíð. Hvernig eru endar þess ólíkir?',
      options: [
        {
          id: 'badir',
          text: 'Halarnir fara í olíudropana og hausarnir í vatnið',
          why: 'Lesitín vinnur eins og sápa. Það sest utan um olíudropana, svo að þeir renna ekki saman. Slíkt efni heitir ýruefni.',
          correct: true,
        },
        {
          id: 'hvarf',
          text: 'Það hvarfast við olíuna svo að hún leysist í vatni',
          why: 'Olían breytist ekki í annað efni. Hvar sest lesitínið?',
        },
        {
          id: 'thyngd',
          text: 'Það gerir olíuna jafn eðlisþunga og edikið',
          why: 'Olía og vatn blandast ekki, en ástæðan er önnur en þyngdin. Hvernig eru sameindirnar ólíkar?',
        },
      ],
    },
  },
  hydrogenItem(
    'vetni-aftur',
    [OLEIC, ALPHA_LINOLENIC, LINOLEIC],
    'Eitt tvítengi er í efstu keðjunni, þrjú í þeirri í miðju og tvö í þeirri neðstu.'
  ),
  {
    kind: 'choice',
    id: 'kaliumbasi',
    choice: {
      id: 'kaliumbasi',
      prompt: `Fljótandi sápa er gerð með KOH í stað NaOH. Í uppskrift eru {${grams(TEN)}} af NaOH. Hve mikið af KOH þarf í staðinn?`,
      hint: `Mólin eiga að vera jafnmörg. Mólmassi NaOH er {${formatDecimal(NAOH, 1)} g/mól} og KOH {${formatDecimal(KOH, 1)} g/mól}.`,
      inOrder: true,
      options: [
        {
          id: 'minna',
          text: grams((TEN * NAOH) / KOH),
          why: 'Hvert mól af KOH er þyngra en mól af NaOH. Þarf þá færri eða fleiri grömm?',
        },
        {
          id: 'jafnt',
          text: grams(TEN),
          why: 'Þá væru grömmin jafnmörg en mólin ekki.',
        },
        {
          id: 'meira',
          text: grams((TEN * KOH) / NAOH),
          why: 'Jafnmörg mól af OH⁻ þarf í estertengin og hvert mól af KOH er þyngra. Sápa með K⁺ er mýkri og leysist betur í vatni.',
          correct: true,
        },
      ],
    },
  },
];
