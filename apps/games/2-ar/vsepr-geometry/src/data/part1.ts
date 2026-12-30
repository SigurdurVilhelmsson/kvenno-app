import type { RegionShapeId } from '../utils/regions';

export interface Part1Option {
  id: string;
  text: string;
  correct: boolean;
  /**
   * The right option: why it is right. A wrong one: what is wrong with it, which a first wrong
   * try is told, so it neither names nor gives the right one.
   */
  explanation: string;
}

export interface Part1Question {
  id: number;
  question: string;
  /**
   * The molecule asked about: its Lewis formula before the answer, its shape once the question
   * is settled. A question comparing two molecules shows both shapes from the start.
   */
  picture: { formula: string; shapeId: RegionShapeId } | 'angles';
  options: readonly Part1Option[];
  hint: string;
  /**
   * The slip the question looks for and what is right instead, told with the answer after the
   * second wrong try. The verdict heads it `Algeng villa:`, so it starts on the slip itself.
   */
  slip: string;
}

const COUNT =
  'að velja lögunina eftir fjölda atómanna. Fjöldi svæða á miðatóminu ræður rúmfræði rafeindapara. Sameindabyggingin er lögunin sem atómin mynda þegar ótengdu pörin eru ekki talin með.';
const NAMES =
  'að leita að fjölda svæðanna í nafninu. Formin heita eftir flötum sínum. Svæðin vísa út í hornin: fjögur á ferflötungi, fimm á þríhyrndum tvípýramída og sex á áttflötungi.';

export const PART1_QUESTIONS: readonly Part1Question[] = [
  {
    id: 1,
    question: 'Hvaða lögun hefur CO₂ (koldíoxíð)?',
    picture: { formula: 'CO₂', shapeId: 'linear' },
    options: [
      {
        id: 'a',
        text: 'Línuleg',
        correct: true,
        explanation:
          'Tvö svæði eru á kolefninu, eitt fyrir hvort tvítengi. Þau fara hvort sínum megin við það og 180° eru á milli þeirra.',
      },
      {
        id: 'b',
        text: 'Bogin',
        correct: false,
        explanation: 'Bogin sameind hefur ótengd pör á miðatóminu. Skoðaðu hvort þau séu á C.',
      },
      {
        id: 'c',
        text: 'Þríhyrningslaga flatt',
        correct: false,
        explanation: 'Sú lögun hefur þrjú svæði rafeindaþéttleika. Teldu svæðin á C.',
      },
      {
        id: 'd',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Ferflötungur hefur fjögur svæði rafeindaþéttleika. Teldu svæðin á C.',
      },
    ],
    hint: 'Teldu svæði rafeindaþéttleika á miðatóminu C. Tvítengi er eitt svæði.',
    slip: COUNT,
  },
  {
    id: 2,
    question: 'Hversu mörg svæði rafeindaþéttleika eru á miðatóminu í vatni (H₂O)?',
    picture: { formula: 'H₂O', shapeId: 'bent-4' },
    options: [
      {
        id: 'a',
        text: '2 svæði rafeindaþéttleika',
        correct: false,
        explanation: 'Þú taldir aðeins tengin.',
      },
      {
        id: 'b',
        text: '3 svæði rafeindaþéttleika',
        correct: false,
        explanation: 'Þú hefur ekki talið öll ótengdu pörin.',
      },
      {
        id: 'c',
        text: '4 svæði rafeindaþéttleika',
        correct: true,
        explanation: '2 tengisvæði + 2 ótengd pör = 4 svæði rafeindaþéttleika.',
      },
      {
        id: 'd',
        text: '6 svæði rafeindaþéttleika',
        correct: false,
        explanation:
          'Svæðin eru færri. Hvert tengi er eitt svæði og hvert ótengt par er eitt svæði.',
      },
    ],
    hint: 'Teldu bæði tengin og ótengdu pörin á miðatóminu.',
    slip: 'að telja aðeins tengin. Hvert ótengt par á miðatóminu er líka eitt svæði. Eintengi, tvítengi og þrítengi eru hvert um sig eitt svæði.',
  },
  {
    id: 3,
    question: 'Rúmfræði rafeindapara í ammóníaki (NH₃) er ferflötungur. Hver er sameindabyggingin?',
    picture: { formula: 'NH₃', shapeId: 'trigonal-pyramidal' },
    options: [
      {
        id: 'a',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Sameindabygging segir aðeins hvar atómin eru. Eitt svæðanna er ekki tengi.',
      },
      {
        id: 'b',
        text: 'Þríhyrningslaga pýramídi',
        correct: true,
        explanation:
          'Eitt svæðanna fjögurra er ótengt par og telst ekki með. Atómin mynda lágan pýramída með nitrið efst.',
      },
      {
        id: 'c',
        text: 'Þríhyrningslaga flatt',
        correct: false,
        explanation: 'Þá væru svæðin þrjú, en þau eru fjögur.',
      },
      {
        id: 'd',
        text: 'Línuleg',
        correct: false,
        explanation: 'Miðatómið hefur þrjú tengi. Þau komast ekki öll fyrir í einni línu.',
      },
    ],
    hint: 'Sameindabygging segir aðeins hvar atómin eru, ekki hvar ótengdu pörin eru.',
    slip: 'að rugla saman rúmfræði rafeindapara og sameindabyggingu. Rúmfræði rafeindapara lýsir öllum svæðunum. Sameindabygging lýsir aðeins því hvar atómin eru.',
  },
  {
    id: 4,
    question: 'Hvert er tengihornið í ferflötungi, eins og í CH₄?',
    picture: { formula: 'CH₄', shapeId: 'tetrahedral' },
    options: [
      {
        id: 'a',
        text: '90°',
        correct: false,
        explanation:
          '90° væri hornið ef tengin fjögur lægju í einu plani, eins og Lewis-myndin er teiknuð.',
      },
      {
        id: 'b',
        text: '109,5°',
        correct: true,
        explanation: 'Lengra komast fjögur svæði ekki hvert frá öðru.',
      },
      {
        id: 'c',
        text: '120°',
        correct: false,
        explanation: '120° er hornið þegar svæðin eru þrjú.',
      },
      {
        id: 'd',
        text: '180°',
        correct: false,
        explanation: '180° er hornið þegar svæðin eru tvö.',
      },
    ],
    hint: 'Svæðin eru fjögur og dreifast í þrívídd, ekki í einu plani.',
    slip: 'að lesa hornið af Lewis-myndinni, sem er teiknuð á slétt blað. Því fleiri sem svæðin eru, því minna horn er á milli þeirra: 180° þegar þau eru tvö, 120° þegar þau eru þrjú og 109,5° þegar þau eru fjögur.',
  },
  {
    id: 5,
    question: 'Af hverju er tengihornið í H₂O (104,5°) minna en í CH₄ (109,5°)?',
    picture: 'angles',
    options: [
      {
        id: 'a',
        text: 'Súrefni er minna atóm',
        correct: false,
        explanation: 'Stærð atómsins skýrir þetta ekki. Berðu saman svæðin á miðatómunum tveimur.',
      },
      {
        id: 'b',
        text: 'Ótengd pör hrinda meira frá sér en tengi',
        correct: true,
        explanation:
          'Fjögur svæði eru á báðum miðatómunum. Í vatni eru tvö þeirra ótengd pör, sem taka meira rými og þrýsta tengjunum saman.',
      },
      {
        id: 'c',
        text: 'Vatn er fljótandi',
        correct: false,
        explanation:
          'Lögunin fer eftir svæðunum á miðatóminu, ekki eftir því hvort efnið er fljótandi.',
      },
      {
        id: 'd',
        text: 'Vetni er léttara en kolefni',
        correct: false,
        explanation: 'Tengin eru við vetni í báðum sameindunum, svo að það skýrir ekki muninn.',
      },
    ],
    hint: 'Teldu svæðin á hvoru miðatómi. Hver þeirra eru tengi?',
    slip: 'að halda að sama rúmfræði rafeindapara gefi alltaf sama horn. Hvert ótengt par minnkar hornið: 109,5° í CH₄, 107° í NH₃ og 104,5° í H₂O.',
  },
  {
    id: 6,
    question: 'Hvaða lögun hefur BF₃ (bórtríflúoríð)?',
    picture: { formula: 'BF₃', shapeId: 'trigonal-planar' },
    options: [
      {
        id: 'a',
        text: 'Þríhyrningslaga pýramídi',
        correct: false,
        explanation: 'Í pýramídanum er ótengt par á miðatóminu. Skoðaðu hvort það sé á B.',
      },
      {
        id: 'b',
        text: 'Þríhyrningslaga flatt',
        correct: true,
        explanation:
          'Þrjú tengi og ekkert ótengt par eru á bórinu. Svæðin dreifast jafnt í einu plani og 120° eru á milli þeirra.',
      },
      {
        id: 'c',
        text: 'Bogin',
        correct: false,
        explanation: 'Bogin sameind hefur aðeins tvö tengi. Teldu tengin á B.',
      },
      {
        id: 'd',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Ferflötungur hefur fjögur svæði rafeindaþéttleika. Teldu svæðin á B.',
      },
    ],
    hint: 'Teldu svæðin á miðatóminu B. Ótengdu pörin á F eru ekki á miðatóminu.',
    slip: COUNT,
  },
  {
    id: 7,
    question: 'SF₆ hefur sex svæði rafeindaþéttleika. Hvað heitir lögunin?',
    picture: { formula: 'SF₆', shapeId: 'octahedral' },
    options: [
      {
        id: 'a',
        text: 'Sexflötungur',
        correct: false,
        explanation: 'Svæðin eru sex, en nafnið telur fleti formsins.',
      },
      {
        id: 'b',
        text: 'Áttflötungur',
        correct: true,
        explanation:
          'Svæðin sex vísa út í horn áttflötungs. Fletir hans eru átta og 90° eru á milli granna.',
      },
      {
        id: 'c',
        text: 'Þríhyrndur tvípýramídi',
        correct: false,
        explanation: 'Sú lögun hefur fimm svæði rafeindaþéttleika.',
      },
      {
        id: 'd',
        text: 'Kúla',
        correct: false,
        explanation: 'Svæðin vísa í sex ákveðnar áttir. Kúla hefur engin horn.',
      },
    ],
    hint: 'Nafnið segir hve marga fleti formið hefur, ekki hve mörg svæðin eru.',
    slip: NAMES,
  },
  {
    id: 8,
    question: 'PCl₅ hefur fimm svæði rafeindaþéttleika. Hver er rúmfræði rafeindapara?',
    picture: { formula: 'PCl₅', shapeId: 'trigonal-bipyramidal' },
    options: [
      {
        id: 'a',
        text: 'Fimmflötungur',
        correct: false,
        explanation: 'Þetta nafn er ekki notað um lögun sameinda.',
      },
      {
        id: 'b',
        text: 'Áttflötungur',
        correct: false,
        explanation: 'Áttflötungur hefur sex svæði rafeindaþéttleika.',
      },
      {
        id: 'c',
        text: 'Þríhyrndur tvípýramídi',
        correct: true,
        explanation:
          'Þrjú svæði eru í einu plani og 120° á milli þeirra. Hin tvö eru beint fyrir ofan og neðan, 90° frá þeim.',
      },
      {
        id: 'd',
        text: 'Ferflötungur',
        correct: false,
        explanation: 'Ferflötungur hefur fjögur svæði rafeindaþéttleika.',
      },
    ],
    hint: 'Þrjú svæði eru í einu plani og tvö standa hornrétt á það.',
    slip: NAMES,
  },
];
