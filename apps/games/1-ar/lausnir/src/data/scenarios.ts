import type { ReasonedOption } from '@shared/components';

import { MOL_PER_PARTICLE } from './part1';
import { SOLUBILITY_DATA, type SolubilityData } from './solubility';

/**
 * Part 2's twelve questions of the kind "what happens if…". The student reasons from particles and
 * volume, or reads a solubility curve, and calculates nothing.
 *
 * An option's `explanation` is what the verdict says when it is chosen. On a wrong option it says
 * what is wrong with that option and never which one is right, since a first wrong try is shown it
 * too. A title does not name the outcome either.
 */

interface BaseScenario {
  id: number;
  title: string;
  setup: string;
  question: string;
  hint: string;
  options: ReasonedOption[];
  /** The rule to take away, shown with the answer. */
  concept: string;
}

/**
 * A beaker in a concentration scenario: its volume and the molarity the prose
 * states. The particles drawn in it are derived, never stored — see
 * `particlesIn`.
 */
export interface SolutionState {
  volumeML: number;
  concentration: number;
}

export interface ConcentrationScenario extends BaseScenario {
  type: 'concentration';
  visualBefore: SolutionState;
  /** The other solution, where two are poured together. */
  visualBefore2?: SolutionState;
  visualAfter: SolutionState;
}

export interface TemperatureScenario extends BaseScenario {
  type: 'temperature';
  compound: SolubilityData;
  tempBefore: number;
  tempAfter: number;
}

export type Scenario = ConcentrationScenario | TemperatureScenario;

/**
 * How many particles a beaker holds: M × V ÷ 0,01 mól.
 *
 * Derived from the molarity and volume the scenario states. It used to be
 * stored beside them, and scenario 1 stored 40 particles in 100 mL of a 2,0 M
 * solution, which is 4,0 M.
 */
export function particlesIn({ volumeML, concentration }: SolutionState): number {
  return Math.round((concentration * volumeML) / 1000 / MOL_PER_PARTICLE);
}

/**
 * Get compound data by formula.
 *
 * Throws rather than falling back. It used to return `SOLUBILITY_DATA[0]` for
 * an unknown formula, which is potassium nitrate — so a typo would have quietly
 * drawn the KNO₃ curve under a question about calcium sulfate, with every
 * number in the explanation still describing the compound that was meant.
 */
const getCompound = (formula: string): SolubilityData => {
  const compound = SOLUBILITY_DATA.find((d) => d.formula === formula);
  if (!compound) throw new Error(`no solubility data for ${formula}`);
  return compound;
};

export const SCENARIOS: Scenario[] = [
  {
    id: 1,
    type: 'concentration',
    title: 'Vatni bætt við',
    setup: 'Þú ert með 100 mL af 2,0 M NaCl-lausn.',
    question: 'Þú bætir við 100 mL af vatni. Hvað verður um styrkinn?',
    hint: 'Fjöldi einda breytist ekki, en rúmmálið tvöfaldast.',
    options: [
      {
        text: 'Styrkurinn tvöfaldast (4,0 M)',
        correct: false,
        explanation: 'Með vatninu koma engar nýjar eindir, svo styrkurinn getur ekki aukist.',
      },
      {
        text: 'Styrkurinn helst óbreyttur (2,0 M)',
        correct: false,
        explanation:
          'Eindirnar eru jafnmargar og áður en rúmmálið er meira, svo styrkurinn breytist.',
      },
      {
        text: 'Styrkurinn helmingast (1,0 M)',
        correct: true,
        explanation: 'Jafnmargar eindir eru nú í tvöfalt meira rúmmáli.',
      },
      {
        text: 'Styrkurinn verður núll (0 M)',
        correct: false,
        explanation: 'Eindirnar hverfa ekki. Þær dreifast bara um meira vatn.',
      },
    ],
    concept:
      'Við þynningu er fjöldi einda sá sami en rúmmálið eykst, svo styrkurinn minnkar. Styrkur og rúmmál eru þá í öfugu hlutfalli: tvöfalt rúmmál gefur hálfan styrk.',
    visualBefore: { volumeML: 100, concentration: 2.0 },
    visualAfter: { volumeML: 200, concentration: 1.0 },
  },
  {
    id: 2,
    type: 'concentration',
    title: 'Meira leyst upp',
    setup: 'Þú ert með 200 mL af 1,5 M glúkósalausn.',
    question:
      'Þú leysir 0,20 mól af glúkósa í viðbót í lausninni. Gerðu ráð fyrir að rúmmálið breytist ekki. Hvað gerist við styrkinn?',
    hint: 'Rúmmálið er það sama en eindunum fjölgar.',
    options: [
      {
        text: 'Styrkurinn eykst',
        correct: true,
        explanation: 'Í 200 mL voru 0,30 mól en nú eru þau 0,50. Styrkurinn fór úr 1,5 M í 2,5 M.',
      },
      {
        text: 'Styrkurinn minnkar',
        correct: false,
        explanation: 'Styrkur minnkar þegar eindum fækkar eða rúmmál eykst. Hér gerist hvorugt.',
      },
      {
        text: 'Styrkurinn helst óbreyttur',
        correct: false,
        explanation: 'Rúmmálið er það sama en eindirnar ekki jafnmargar og áður.',
      },
      {
        text: 'Viðbótin leysist ekki upp',
        correct: false,
        explanation: 'Lausnin er langt frá því að vera mettuð, svo glúkósinn leysist upp.',
      },
    ],
    concept:
      'Mólstyrkur er mól uppleysta efnisins deilt með rúmmáli lausnar í lítrum. Fleiri mól í sama rúmmáli gefa hærri styrk.',
    visualBefore: { volumeML: 200, concentration: 1.5 },
    visualAfter: { volumeML: 200, concentration: 2.5 },
  },
  {
    id: 3,
    type: 'concentration',
    title: 'Tveimur lausnum blandað',
    setup: 'Þú blandar saman 100 mL af 3,0 M NaCl-lausn og 100 mL af 1,0 M NaCl-lausn.',
    question: 'Hver verður styrkur blöndunnar?',
    hint: 'Hve margar eindir eru í báðum glösum samanlagt og hvert verður rúmmálið?',
    options: [
      {
        text: '2,0 M, mitt á milli',
        correct: true,
        explanation: 'Samtals eru 0,30 + 0,10 = 0,40 mól í 200 mL og það er 2,0 M.',
      },
      {
        text: '4,0 M, summa beggja',
        correct: false,
        explanation: 'Fjöldi einda leggst saman, en það gerir rúmmálið líka.',
      },
      {
        text: '3,0 M, hærri styrkurinn',
        correct: false,
        explanation: 'Þynnri lausnin þynnir þá sem hefur hærri styrk.',
      },
      {
        text: '1,0 M, lægri styrkurinn',
        correct: false,
        explanation: 'Með lausninni sem hefur hærri styrk koma fleiri eindir í hvern lítra.',
      },
    ],
    concept:
      'Styrkur blöndu er heildarfjöldi móla deilt með heildarrúmmáli. Hann er meðaltal beggja aðeins þegar rúmmálin eru jöfn.',
    visualBefore: { volumeML: 100, concentration: 3.0 },
    visualBefore2: { volumeML: 100, concentration: 1.0 },
    visualAfter: { volumeML: 200, concentration: 2.0 },
  },
  {
    id: 4,
    type: 'temperature',
    title: 'Hitun á saltlausn',
    setup:
      'Þú ert með mettaða NaCl-lausn við 20 °C. Mettuð þýðir að meira af saltinu leysist ekki við þetta hitastig.',
    question: 'Þú hitar lausnina í 80 °C. Hvað gerist við leysni saltsins?',
    hint: 'Opnaðu Kanna leysni hér fyrir neðan. Hvernig liggur ferill NaCl?',
    options: [
      {
        text: 'Leysnin eykst mikið',
        correct: false,
        explanation: 'Þá væri ferill NaCl brattur. Skoðaðu hann í Kanna leysni.',
      },
      {
        text: 'Leysnin eykst lítillega',
        correct: true,
        explanation: 'Hún fer úr 36 g í 38 g á hver 100 g af vatni, aðeins um 6 % aukning.',
      },
      {
        text: 'Leysnin minnkar',
        correct: false,
        explanation: 'Þá myndi ferill NaCl halla niður. Skoðaðu hann í Kanna leysni.',
      },
      {
        text: 'Leysnin helst nákvæmlega óbreytt',
        correct: false,
        explanation: 'Þá væri ferill NaCl alveg láréttur. Skoðaðu hann í Kanna leysni.',
      },
    ],
    concept:
      'Flest sölt leysast betur í heitu vatni, en mismiklu munar. Leysni NaCl breytist mjög lítið: hún er 35,7 g í 100 g af vatni við 0 °C og 39,2 g við 100 °C.',
    compound: getCompound('NaCl'),
    tempBefore: 20,
    tempAfter: 80,
  },
  {
    id: 5,
    type: 'temperature',
    title: 'Hitun á kalíumnítrati',
    setup: 'Þú ert með mettaða lausn af kalíumnítrati (KNO₃) við 20 °C.',
    question: 'Þú hitar lausnina í 60 °C. Hvað gerist við leysni KNO₃?',
    hint: 'Opnaðu Kanna leysni hér fyrir neðan og berðu saman KNO₃ við 20 °C og 60 °C.',
    options: [
      {
        text: 'Leysnin meira en þrefaldast',
        correct: true,
        explanation: 'Hún fer úr 32 g í 110 g á hver 100 g af vatni.',
      },
      {
        text: 'Leysnin eykst lítillega',
        correct: false,
        explanation: 'Þá lægi ferill KNO₃ næstum flatur, eins og ferill NaCl.',
      },
      {
        text: 'Leysnin minnkar',
        correct: false,
        explanation: 'Þá myndi ferill KNO₃ halla niður. Skoðaðu hann í Kanna leysni.',
      },
      {
        text: 'Leysnin helst óbreytt',
        correct: false,
        explanation: 'Þá væri ferill KNO₃ láréttur. Skoðaðu hann í Kanna leysni.',
      },
    ],
    concept:
      'Leysni KNO₃ er mjög háð hitastigi: hún er 13 g í 100 g af vatni við 0 °C en 246 g við 100 °C.',
    compound: getCompound('KNO₃'),
    tempBefore: 20,
    tempAfter: 60,
  },
  {
    id: 6,
    type: 'temperature',
    title: 'Kæling á gosi',
    setup: 'Gos er vatn með uppleystu koldíoxíði (CO₂). Glas af gosi er við 20 °C.',
    question: 'Þú kælir gosið í 5 °C. Hvað gerist við leysni CO₂ í því?',
    hint: 'Hvort freyðir meira þegar flaskan er opnuð, volgt gos eða kalt?',
    options: [
      {
        text: 'Leysnin eykst: meira CO₂ getur verið uppleyst',
        correct: true,
        explanation:
          'Lofttegundir leysast betur í köldu vatni. Þess vegna helst kalt gos lengur kolsýrt.',
      },
      {
        text: 'Leysnin minnkar: minna CO₂ getur verið uppleyst',
        correct: false,
        explanation: 'Þannig er það hjá flestum föstum efnum, en CO₂ er lofttegund.',
      },
      {
        text: 'Leysnin helst óbreytt',
        correct: false,
        explanation: 'Hitastig hefur mikil áhrif á leysni lofttegunda.',
      },
      {
        text: 'Allt CO₂ fer úr gosinu',
        correct: false,
        explanation: 'Gos sem hefur verið í kæli er enn kolsýrt þegar flaskan er opnuð.',
      },
    ],
    concept:
      'Lofttegundir leysast betur í köldu vatni en heitu. Hjá flestum föstum efnum er það öfugt.',
    compound: getCompound('CO₂'),
    tempBefore: 20,
    tempAfter: 5,
  },
  {
    id: 7,
    type: 'concentration',
    title: 'Uppgufun',
    setup: 'Þú ert með 500 mL af 0,5 M saltlausn í opnu íláti.',
    question: 'Vatn gufar upp þar til 250 mL eru eftir. Hvað gerist við styrkinn?',
    hint: 'Vatnið fer en saltið verður eftir.',
    options: [
      {
        text: 'Styrkurinn helmingast (0,25 M)',
        correct: false,
        explanation: 'Rúmmálið helmingaðist, en allt saltið er enn í lausninni.',
      },
      {
        text: 'Styrkurinn tvöfaldast (1,0 M)',
        correct: true,
        explanation: 'Jafnmargar eindir eru nú í hálfu rúmmáli.',
      },
      {
        text: 'Styrkurinn helst óbreyttur (0,5 M)',
        correct: false,
        explanation: 'Eindirnar eru jafnmargar og áður en rúmmálið er minna.',
      },
      {
        text: 'Saltið gufar líka upp',
        correct: false,
        explanation: 'Aðeins vatnið gufar upp. Salt gerir það ekki við þetta hitastig.',
      },
    ],
    concept:
      'Uppgufun er öfug við þynningu: eindirnar eru jafnmargar en rúmmálið minnkar, svo styrkurinn eykst.',
    visualBefore: { volumeML: 500, concentration: 0.5 },
    visualAfter: { volumeML: 250, concentration: 1.0 },
  },
  {
    id: 8,
    type: 'temperature',
    title: 'Súrefni í vatni',
    setup: 'Fiskar anda að sér súrefni (O₂) sem er uppleyst í vatninu. Vatnið í tjörn er 20 °C.',
    question: 'Á heitum sumardegi hlýnar vatnið í 30 °C. Hvað gerist við súrefnið í því?',
    hint: 'O₂ er lofttegund, eins og CO₂ í gosinu.',
    options: [
      {
        text: 'Súrefnið í vatninu minnkar',
        correct: true,
        explanation:
          'Lofttegundir leysast verr í heitu vatni. Fiskar geta því fengið of lítið súrefni á heitum dögum.',
      },
      {
        text: 'Súrefnið í vatninu eykst',
        correct: false,
        explanation: 'Þá myndi ferill O₂ halla upp. Skoðaðu hann einan í Kanna leysni.',
      },
      {
        text: 'Súrefnið helst óbreytt',
        correct: false,
        explanation: 'Hitastig hefur mikil áhrif á leysni lofttegunda.',
      },
      {
        text: 'Allt súrefnið hverfur úr vatninu',
        correct: false,
        explanation: 'Það gerist ekki fyrr en vatnið sýður.',
      },
    ],
    concept:
      'Þegar vatn hlýnar minnkar leysni lofttegunda í því, líka súrefnis. Tölurnar á myndinni eiga við hreint súrefni yfir vatninu. Í lofti er aðeins um fimmtungur súrefni, svo í tjörninni er um fimm sinnum minna af því.',
    compound: getCompound('O₂'),
    tempBefore: 20,
    tempAfter: 30,
  },
  {
    id: 9,
    type: 'concentration',
    title: 'Sýra þynnt',
    setup: 'Þú ert með 50 mL af 6,0 M saltsýru og vilt fá 2,0 M lausn.',
    question: 'Hvað þarftu að gera við rúmmálið?',
    hint: 'Hve stór hluti af 6,0 M er 2,0 M?',
    options: [
      {
        text: 'Tvöfalda rúmmálið',
        correct: false,
        explanation: 'Tvöfalt rúmmál gefur helming styrksins, 3,0 M.',
      },
      {
        text: 'Þrefalda rúmmálið',
        correct: true,
        explanation: '50 mL verða að 150 mL og þriðjungur af 6,0 M er 2,0 M.',
      },
      {
        text: 'Sexfalda rúmmálið',
        correct: false,
        explanation: 'Sexfalt rúmmál gefur sjötta hluta styrksins, 1,0 M.',
      },
      {
        text: 'Helminga rúmmálið',
        correct: false,
        explanation: 'Minna rúmmál gefur hærri styrk, ekki lægri.',
      },
    ],
    concept:
      'Til að styrkurinn verði þriðjungur þarf rúmmálið að þrefaldast. Þegar sýra er þynnt er henni hellt út í vatnið, aldrei vatni út í megna sýru.',
    visualBefore: { volumeML: 50, concentration: 6.0 },
    visualAfter: { volumeML: 150, concentration: 2.0 },
  },
  {
    id: 10,
    type: 'temperature',
    title: 'Sykurlausn',
    setup: 'Þú ert með mettaða sykurlausn við 20 °C.',
    question: 'Þú hitar lausnina í 80 °C. Getur meiri sykur leyst upp í henni?',
    hint: 'Opnaðu Kanna leysni hér fyrir neðan og berðu saman sykur við 20 °C og 80 °C.',
    options: [
      {
        text: 'Já, miklu meiri',
        correct: true,
        explanation: 'Leysnin fer úr 204 g í 362 g á hver 100 g af vatni. Það er um 77 % aukning.',
      },
      {
        text: 'Já, aðeins meiri',
        correct: false,
        explanation: 'Þá lægi ferill sykurs næstum flatur, eins og ferill NaCl.',
      },
      {
        text: 'Nei, leysnin helst óbreytt',
        correct: false,
        explanation: 'Þá væri ferill sykurs láréttur. Skoðaðu hann í Kanna leysni.',
      },
      {
        text: 'Nei, sykurinn brennur',
        correct: false,
        explanation: 'Sykur í vatnslausn brennur ekki við 80 °C.',
      },
    ],
    concept:
      'Sykur leysist mjög vel í vatni og enn betur í heitu: 179 g í 100 g af vatni við 0 °C en 487 g við 100 °C.',
    compound: getCompound('C₁₂H₂₂O₁₁'),
    tempBefore: 20,
    tempAfter: 80,
  },
  // Cooling, harvested from the frozen repo's saturation data: the direction that
  // matters, since it is how crystals grow and how a solid is purified.
  {
    id: 11,
    type: 'temperature',
    title: 'Kæling á saltlausn',
    setup: 'Þú leystir 200 g af kalíumnítrati (KNO₃) upp í 100 g af vatni við 100 °C.',
    question: 'Þú kælir lausnina hægt í 20 °C. Hvað gerist?',
    hint: 'Opnaðu Kanna leysni hér fyrir neðan og lestu leysni KNO₃ við 20 °C. Hvað verður um það sem kemst ekki fyrir í vatninu?',
    options: [
      {
        text: 'Um 168 g falla út sem kristallar',
        correct: true,
        explanation:
          'Við 100 °C leysast 246 g í 100 g af vatni, svo öll 200 g eru uppleyst. Við 20 °C leysast aðeins 32 g. Hitt fellur út: 200 g − 32 g = 168 g.',
      },
      {
        text: 'Ekkert, allt helst uppleyst',
        correct: false,
        explanation: 'Leysni KNO₃ er miklu minni við 20 °C en við 100 °C. Skoðaðu ferilinn.',
      },
      {
        text: 'Um 32 g falla út',
        correct: false,
        explanation: '32 g er það sem helst uppleyst við 20 °C, ekki það sem fellur út.',
      },
      {
        text: 'Vatnið gufar upp og saltið verður eftir',
        correct: false,
        explanation: 'Lausnin er að kólna, ekki sjóða. Vatnið er jafnmikið og áður.',
      },
    ],
    concept:
      'Þegar lausn kólnar minnkar leysni fasta efnisins og það sem kemst ekki fyrir fellur út sem kristallar. Þannig eru kristallar ræktaðir og þannig er fast efni hreinsað með endurkristöllun.',
    compound: getCompound('KNO₃'),
    tempBefore: 100,
    tempAfter: 20,
  },
  {
    id: 12,
    type: 'temperature',
    title: 'Vatn í hitakerfi',
    setup: 'Vatnið í hitakerfi er mettað af kalsíumsúlfati (CaSO₄) við 40 °C.',
    question: 'Vatnið er hitað í 80 °C. Hvað gerist við kalsíumsúlfatið?',
    hint: 'Opnaðu Kanna leysni hér fyrir neðan og hafðu aðeins CaSO₄ valið. Hvernig hallar ferillinn?',
    options: [
      {
        text: 'Hluti þess fellur út og sest sem skán þar sem heitast er',
        correct: true,
        explanation:
          'Leysnin minnkar úr 0,21 g í 0,16 g á hver 100 g af vatni. Það sem kemst ekki lengur fyrir sest á heitu fletina.',
      },
      {
        text: 'Meira leysist upp, eins og hjá flestum söltum',
        correct: false,
        explanation: 'Þá myndi ferill CaSO₄ halla upp. Skoðaðu hann einan í Kanna leysni.',
      },
      {
        text: 'Ekkert breytist',
        correct: false,
        explanation: 'Þá væri ferill CaSO₄ láréttur. Skoðaðu hann einan í Kanna leysni.',
      },
      {
        text: 'Það breytist í gas og hverfur',
        correct: false,
        explanation: 'CaSO₄ er fast salt og gufar ekki upp við 80 °C.',
      },
    ],
    concept:
      'Nokkur föst efni leysast verr í heitu vatni en köldu og CaSO₄ er eitt þeirra. Þess vegna getur það sest sem skán á heita fleti í hitakerfum og kötlum.',
    compound: getCompound('CaSO₄'),
    tempBefore: 40,
    tempAfter: 80,
  },
];
