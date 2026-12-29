import type { CustomItem, PracticeItem } from '@shared/components';

import {
  kerritun,
  kerritunRight,
  kerritunSlip,
  speciesOf,
  writeOut,
  type TwoHalves,
} from '../engine/ker';

/**
 * 2. Kerritun: a cell written on one line, and read off one. The line is built from pieces, since
 * no keyboard has a superscript and the point is the order and the signs between the substances.
 */
export const KERRITUN_TITLE = '2. Kerritun';

/** The pieces of the line in the order they were set down. */
export type Line = readonly string[];

export interface LineItem extends CustomItem<Line> {
  halves: TwoHalves;
  /** The substances to pick from, in the order they are listed. */
  tray: readonly string[];
}

export const isLine = (item: PracticeItem): item is LineItem =>
  item.kind === 'custom' && 'halves' in item;

/** Four substances is the shortest line there is: nothing shorter can be checked. */
const SHORTEST = 4;

const lineItem = (
  item: Pick<LineItem, 'id' | 'prompt' | 'given' | 'hint' | 'halves' | 'worked'>
): LineItem => {
  const { halves } = item;
  return {
    ...item,
    kind: 'custom',
    // Listed by the alphabet, so that their order says nothing of the line, and always with
    // platína, so that being listed says nothing of whether the cell needs it.
    tray: [...new Set([...speciesOf(halves), 'Pt'])].sort((a, b) => a.localeCompare(b, 'is')),
    empty: [],
    ready: (line) => line.filter((piece) => /\p{L}/u.test(piece)).length >= SHORTEST,
    isRight: (line) => kerritunRight(halves, line),
    slip: (line) => kerritunSlip(halves, line),
    answer: `{${writeOut(kerritun(halves))}}`,
  };
};

export const KERRITUN_ITEMS: readonly (PracticeItem | LineItem)[] = [
  {
    id: 'lesa-ni-ag',
    kind: 'choice',
    prompt: 'Hvað gerist í hálfkerinu vinstra megin í kerrituninni?',
    given: 'Ni | Ni²⁺ || Ag⁺ | Ag',
    options: [
      {
        id: 'oxun',
        text: 'Ni → Ni²⁺ + 2e⁻',
        correct: true,
        why: 'Anóðan stendur alltaf vinstra megin, og þar verður oxun.',
      },
      {
        id: 'afoxun',
        text: 'Ni²⁺ + 2e⁻ → Ni',
        why: 'Þetta er afoxun. Hvort raftroðið stendur vinstra megin, anóðan eða katóðan?',
      },
      {
        id: 'ag',
        text: 'Ag⁺ + e⁻ → Ag',
        why: 'Silfur er hinum megin við strikin tvö, sem tákna saltbrúna.',
      },
      {
        id: 'saman',
        text: 'Ni + 2Ag⁺ → Ni²⁺ + 2Ag',
        why: 'Þetta er hvarfið í öllu kerinu. Hvað gerist vinstra megin við saltbrúna?',
      },
    ],
  },
  lineItem({
    id: 'zn-cu',
    prompt: 'Skrifaðu kerritun kersins.',
    given: 'Byrjaðu á anóðunni.',
    hint: 'Farðu frá anóðunni um lausnirnar að katóðunni og skrifaðu hvert efni sem þú kemur að.',
    halves: { anode: 'Zn', cathode: 'Cu' },
    worked:
      'Sink er anóða og stendur fyrst. Eitt strik er milli málms og lausnar, og tvö strik þar sem saltbrúin er.',
  }),
  lineItem({
    id: 'sn-ag',
    prompt: 'Skrifaðu kerritun kersins.',
    given: 'Gættu að því hvorum megin anóðan er.',
    hint: 'Kerritunin fylgir hvarfinu en ekki myndinni.',
    halves: { anode: 'Sn', cathode: 'Ag' },
    worked:
      'Tin er anóðan og stendur fyrst, hvernig sem kerinu er snúið. Myndin sýnir það speglað.',
  }),
  {
    id: 'lesa-al-pb',
    kind: 'choice',
    prompt: 'Hvaða hvarf verður í kerinu?',
    given: 'Al | Al³⁺ || Pb²⁺ | Pb',
    hint: 'Hve margar rafeindir missir ál og hve mörgum tekur Pb²⁺ við?',
    options: [
      {
        id: 'rett',
        text: '2Al + 3Pb²⁺ → 2Al³⁺ + 3Pb',
        correct: true,
        why: 'Ál oxast og Pb²⁺ afoxast. Sex rafeindir fara á milli.',
      },
      {
        id: 'ostillt',
        text: 'Al + Pb²⁺ → Al³⁺ + Pb',
        why: 'Efnin eru rétt en hleðslan er ekki jöfn báðum megin við örina.',
      },
      {
        id: 'ofugt',
        text: '2Al³⁺ + 3Pb → 2Al + 3Pb²⁺',
        why: 'Hér afoxast Al³⁺. Hvort raftroðið stendur vinstra megin í kerritun?',
      },
      {
        id: 'vixlad',
        text: '3Al + 2Pb²⁺ → 3Al³⁺ + 2Pb',
        why: 'Teldu rafeindirnar. Ál missir þrjár og Pb²⁺ tekur við tveimur.',
      },
    ],
  },
  lineItem({
    id: 'h2-cu',
    prompt: 'Skrifaðu kerritun kersins með vetnisraftroði.',
    given: 'Hvarfið er {H₂ + Cu²⁺ → 2H⁺ + Cu}.',
    hint: 'Platína, gasið og lausnin eru þrír fasar.',
    halves: { anode: 'H2', cathode: 'Cu' },
    worked: 'Platínan er raftroðið og stendur því yst. Næst henni er gasið og svo lausnin.',
  }),
  lineItem({
    id: 'cu-fe3',
    prompt: 'Skrifaðu kerritun kers þar sem þetta hvarf verður.',
    given: 'Cu + 2Fe³⁺ → Cu²⁺ + 2Fe²⁺',
    hint: 'Báðar jónir járns eru í sömu lausn. Hvaða fasta efni kemur þar í stað málmsins?',
    halves: { anode: 'Cu', cathode: 'Fe3' },
    worked: 'Fe³⁺ og Fe²⁺ eru í sama fasa, svo komma er á milli þeirra. Platína er óvirkt raftroð.',
  }),
  lineItem({
    id: 'zn-h',
    prompt: 'Skrifaðu kerritun kers þar sem þetta hvarf verður.',
    given: 'Zn + 2H⁺ → Zn²⁺ + H₂',
    hint: 'Hvort oxast, sink eða vetni? Þar er anóðan.',
    halves: { anode: 'Zn', cathode: 'H2' },
    worked: 'Hér er vetnisraftroðið katóða, svo röðin er lausn, gas og loks platína.',
  }),
  {
    id: 'villa',
    kind: 'choice',
    prompt: 'Hvað er rangt í kerrituninni?',
    given: 'Fe²⁺ | Fe || Cu | Cu²⁺\nHvarfið er {Fe + Cu²⁺ → Fe²⁺ + Cu}.',
    options: [
      {
        id: 'yst',
        text: 'Raftroðin eiga að standa yst',
        correct: true,
        why: 'Lausnirnar snerta saltbrúna en málmarnir ekki, svo jónirnar standa næst strikunum tveimur.',
      },
      {
        id: 'rod',
        text: 'Hálfkerin eru í öfugri röð',
        why: 'Járn oxast og er anóða, svo hálfker þess á að vera vinstra megin.',
      },
      {
        id: 'komma',
        text: 'Komma á að vera á milli málms og jónar',
        why: 'Málmur og lausn eru hvort í sínum fasa. Hvaða tákn stendur á milli fasa?',
      },
      {
        id: 'pt',
        text: 'Platínu vantar',
        why: 'Báðir málmarnir eru fastir og leiða straum. Þarf þá annað raftroð?',
      },
    ],
  },
];
