import { useEffect, useMemo, useRef, useState } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  focusTarget,
  formatDecimal,
  revealSpan,
  shuffleArray,
  useIsPhone,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { ConcentrationComparison } from './StoichiometryVisualization';
import {
  TemperatureComparison,
  TemperatureSolubilityCurve,
  SOLUBILITY_DATA,
  SolubilityData,
} from './TemperatureSolubility';

// Level 2: Application/Reasoning - "What happens when..." questions
// Students predict outcomes without calculating

interface BaseScenario {
  id: number;
  title: string;
  setup: string;
  question: string;
  hint: string;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    explanation: string;
  }[];
  concept: string;
}

/**
 * A beaker in a concentration scenario: its volume and the molarity the prose
 * states. The particles drawn in it are derived, never stored — see
 * `particlesIn`.
 */
interface SolutionState {
  volumeML: number;
  concentration: number;
}

interface ConcentrationScenario extends BaseScenario {
  type: 'concentration';
  visualBefore: SolutionState;
  visualAfter: SolutionState;
}

interface TemperatureScenario extends BaseScenario {
  type: 'temperature';
  compound: SolubilityData;
  tempBefore: number;
  tempAfter: number;
}

type Scenario = ConcentrationScenario | TemperatureScenario;

/** Moles one drawn particle stands for — the same scale Stig 1 teaches. */
const MOL_PER_PARTICLE = 0.01;

/**
 * How many particles a beaker holds: M × V ÷ 0,01 mól.
 *
 * Derived from the molarity and volume the scenario states, because the
 * "Samantekt á breytingum" panel turns the count back into a molarity. It used
 * to be stored beside them, and scenario 1 stored 40 particles in 100 mL of a
 * 2,0 M solution — so the summary told the student the beaker held 4,00 M,
 * and 2,00 M after the dilution whose answer the options give as 1,0 M.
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
  // Concentration scenarios (original)
  {
    id: 1,
    type: 'concentration',
    title: 'Þynning með vatni',
    setup: 'Þú ert með 100 mL af 2,0 M NaCl lausn.',
    question: 'Hvað gerist við styrkinn ef þú bætir við 100 mL af vatni?',
    hint: 'Fjöldi einda breytist ekki, en rúmmálið tvöfaldast.',
    options: [
      {
        id: 'a',
        text: 'Styrkurinn tvöfaldast (4,0 M)',
        isCorrect: false,
        explanation: 'Að bæta við vatni þynnir lausnina, eykur hana ekki.',
      },
      {
        id: 'b',
        text: 'Styrkurinn helst óbreyttur (2,0 M)',
        isCorrect: false,
        explanation: 'Þegar rúmmál eykst en eindir haldast, lækkar styrkur.',
      },
      {
        id: 'c',
        text: 'Styrkurinn helmingast (1,0 M)',
        isCorrect: true,
        explanation: 'Tvöfalt rúmmál með sama fjölda einda = helmingur styrks.',
      },
      {
        id: 'd',
        text: 'Styrkurinn verður núll (0 M)',
        isCorrect: false,
        explanation: 'Eindir hverfa ekki, þær dreifast bara á stærra rúmmál.',
      },
    ],
    concept: 'Við þynningu: eindir haldast, rúmmál eykst → styrkur minnkar í réttu hlutfalli.',
    visualBefore: { volumeML: 100, concentration: 2.0 },
    visualAfter: { volumeML: 200, concentration: 1.0 },
  },
  {
    id: 2,
    type: 'concentration',
    title: 'Bæta við uppleystu efni',
    setup: 'Þú ert með 200 mL af 1,5 M glúkósalausn.',
    question:
      'Þú leysir upp meira af glúkósa í lausninni (án þess að breyta rúmmáli). Hvað gerist?',
    hint: 'Rúmmálið helst óbreytt en fjöldi einda eykst.',
    options: [
      {
        id: 'a',
        text: 'Styrkurinn eykst',
        isCorrect: true,
        explanation: 'Fleiri eindir í sama rúmmáli = hærri styrkur.',
      },
      {
        id: 'b',
        text: 'Styrkurinn minnkar',
        isCorrect: false,
        explanation: 'Að bæta við eindum eykur styrk, ekki minnkar.',
      },
      {
        id: 'c',
        text: 'Styrkurinn helst óbreyttur',
        isCorrect: false,
        explanation: 'Fleiri eindir í sama rúmmáli breytir styrknum.',
      },
      {
        id: 'd',
        text: 'Lausnin verður ómöguleg',
        isCorrect: false,
        explanation: 'Þú getur bætt við efni að vissu marki (mettunarpunkti).',
      },
    ],
    concept: 'Mólstyrkur = mól / L. Fleiri eindir í sama rúmmáli = hærri styrkur.',
    visualBefore: { volumeML: 200, concentration: 1.5 },
    visualAfter: { volumeML: 200, concentration: 2.5 },
  },
  {
    id: 3,
    type: 'concentration',
    title: 'Blanda tveggja lausna',
    setup: 'Þú blandar 100 mL af 3,0 M lausn við 100 mL af 1,0 M lausn (sama efni).',
    question: 'Hver verður endanlegur styrkur blöndunnar?',
    hint: 'Heildarfjöldi einda er summa beggja lausna.',
    options: [
      {
        id: 'a',
        text: 'Nákvæmlega 2,0 M (meðaltal)',
        isCorrect: true,
        explanation: 'Þegar rúmmálin eru jöfn er lokastyrkur meðaltal beggja.',
      },
      {
        id: 'b',
        text: 'Nákvæmlega 4,0 M (summa)',
        isCorrect: false,
        explanation: 'Styrkur legst ekki saman svona. Eindir dreifast á heildarrúmmálið.',
      },
      {
        id: 'c',
        text: 'Nákvæmlega 3,0 M (hærri styrkurinn)',
        isCorrect: false,
        explanation: 'Veikari lausnin þynnir þá sterkari.',
      },
      {
        id: 'd',
        text: 'Nákvæmlega 1,0 M (lægri styrkurinn)',
        isCorrect: false,
        explanation: 'Sterkari lausnin hækkar heildarstyrk.',
      },
    ],
    concept:
      'Við blöndun: heildarfjöldi einda / heildarrúmmál = lokastyrkur. Jöfn rúmmál → meðaltal.',
    visualBefore: { volumeML: 100, concentration: 3.0 },
    visualAfter: { volumeML: 200, concentration: 2.0 },
  },
  // Temperature scenarios (new)
  {
    id: 4,
    type: 'temperature',
    title: 'Hitun á saltlausn',
    setup: 'Þú ert með mettaða NaCl (borðsalt) lausn við 20°C.',
    question: 'Þú hitar lausnina upp í 80°C. Hvað gerist við leysni saltsins?',
    hint: 'NaCl er þekkt sem undantekning — skoðaðu leysniferilinn.',
    options: [
      {
        id: 'a',
        text: 'Leysni eykst talsvert',
        isCorrect: false,
        explanation: 'NaCl er óvenjulegt. Leysni þess breytist mjög lítið með hitastigi.',
      },
      {
        id: 'b',
        text: 'Leysni eykst lítillega',
        isCorrect: true,
        explanation: 'NaCl fer úr 36 g/100g við 20°C í 38 g/100g við 80°C - bara ~6% aukning!',
      },
      {
        id: 'c',
        text: 'Leysni minnkar',
        isCorrect: false,
        explanation: 'Leysni NaCl minnkar ekki við hitun.',
      },
      {
        id: 'd',
        text: 'Leysni helst nákvæmlega óbreytt',
        isCorrect: false,
        explanation: 'Hún breytist aðeins, en minna en flest önnur efni.',
      },
    ],
    concept:
      'NaCl er sérstakt: leysni þess breytist mjög lítið með hitastigi (35,7–39,2 g/100g frá 0°C til 100°C).',
    compound: getCompound('NaCl'),
    tempBefore: 20,
    tempAfter: 80,
  },
  {
    id: 5,
    type: 'temperature',
    title: 'Hitun á KNO₃ lausn',
    setup: 'Þú ert með mettaða kalíumnítrat (KNO₃) lausn við 20°C.',
    question: 'Þú hitar lausnina upp í 60°C. Hvað gerist við leysni KNO₃?',
    hint: 'KNO₃ hefur eina hæstu hitaháðni meðal salta.',
    options: [
      {
        id: 'a',
        text: 'Leysni eykst mikið (meira en tvöfaldast)',
        isCorrect: true,
        explanation: 'KNO₃ fer úr 32 g/100g við 20°C í 110 g/100g við 60°C - meira en þrefaldast!',
      },
      {
        id: 'b',
        text: 'Leysni eykst lítillega',
        isCorrect: false,
        explanation: 'KNO₃ hefur eina hæstu hitabreytni í leysni. Hún eykst gríðarlega.',
      },
      {
        id: 'c',
        text: 'Leysni minnkar',
        isCorrect: false,
        explanation: 'Fyrir flest fast efni eykst leysni við hitun.',
      },
      {
        id: 'd',
        text: 'Leysni helst óbreytt',
        isCorrect: false,
        explanation: 'KNO₃ er þekkt fyrir mikla hitaháða leysni.',
      },
    ],
    concept:
      'KNO₃ er dæmi um efni með mikla hitaháðni: leysni fer frá 13 g/100g við 0°C upp í 246 g/100g við 100°C.',
    compound: getCompound('KNO₃'),
    tempBefore: 20,
    tempAfter: 60,
  },
  {
    id: 6,
    type: 'temperature',
    title: 'Kæling á gosi',
    setup: 'Þú ert með glas af gosi (kolsýrt vatn, CO₂) við 20°C.',
    question: 'Þú setur gosið í ísskáp (5°C). Hvað gerist við CO₂ innihaldið?',
    hint: 'Lofttegundir hegða sér öfugt við föst efni.',
    options: [
      {
        id: 'a',
        text: 'Meira CO₂ leysist upp',
        isCorrect: true,
        explanation:
          'Lofttegundir leysast betur í köldu vatni. Þess vegna helst kalt gos lengur kolsýrt!',
      },
      {
        id: 'b',
        text: 'Minna CO₂ leysist upp',
        isCorrect: false,
        explanation: 'Þetta á við um föst efni, ekki lofttegundir.',
      },
      {
        id: 'c',
        text: 'CO₂ innihald helst óbreytt',
        isCorrect: false,
        explanation: 'Hitastig hefur mikil áhrif á leysni lofttegunda.',
      },
      {
        id: 'd',
        text: 'Allt CO₂ gufar upp',
        isCorrect: false,
        explanation: 'Kæling hjálpar að halda CO₂ í vatninu.',
      },
    ],
    concept: 'Lofttegundir (eins og CO₂, O₂) leysast BETUR í köldu vatni - öfugt við föst efni!',
    compound: getCompound('CO₂'),
    tempBefore: 20,
    tempAfter: 5,
  },
  // More concentration scenarios
  {
    id: 7,
    type: 'concentration',
    title: 'Uppgufun',
    setup: 'Þú hefur 500 mL af 0,5 M saltlausn í opinni skál. Helmingur vatnsins gufar upp.',
    question: 'Hvað gerist við styrkinn?',
    hint: 'Eindir hverfa ekki — rúmmálið minnkar.',
    options: [
      {
        id: 'a',
        text: 'Styrkurinn helmingast (0,25 M)',
        isCorrect: false,
        explanation: 'Minna rúmmál með sama fjölda einda = hærri styrkur.',
      },
      {
        id: 'b',
        text: 'Styrkurinn tvöfaldast (1,0 M)',
        isCorrect: true,
        explanation: 'Helmingur rúmmáls með sama fjölda einda = tvöfaldur styrkur.',
      },
      {
        id: 'c',
        text: 'Styrkurinn helst óbreyttur',
        isCorrect: false,
        explanation: 'Minna rúmmál þýðir meiri þéttleika einda.',
      },
      {
        id: 'd',
        text: 'Saltið gufar líka upp',
        isCorrect: false,
        explanation: 'Salt (NaCl) gufar ekki upp við venjulegt hitastig.',
      },
    ],
    concept: 'Uppgufun er andstæða þynningar: rúmmál minnkar en eindir haldast → styrkur eykst.',
    visualBefore: { volumeML: 500, concentration: 0.5 },
    visualAfter: { volumeML: 250, concentration: 1.0 },
  },
  {
    id: 8,
    type: 'temperature',
    title: 'Súrefni í vatni',
    setup: 'Fiskar þurfa súrefni (O₂) sem leyst er upp í vatni. Vatnið er 20°C.',
    question: 'Ef vatnið hlýnar upp í 30°C á heitu sumri, hvað gerist við súrefnisinnihaldið?',
    hint: 'Lofttegundir leysast verr í heitu vatni.',
    options: [
      {
        id: 'a',
        text: 'Súrefni í vatninu minnkar',
        isCorrect: true,
        explanation: 'Lofttegundir leysast verr í heitu vatni. Þetta getur skaðað fiska!',
      },
      {
        id: 'b',
        text: 'Súrefni í vatninu eykst',
        isCorrect: false,
        explanation: 'Lofttegundir leysast VERR í heitu vatni, ekki betur.',
      },
      {
        id: 'c',
        text: 'Súrefni helst óbreytt',
        isCorrect: false,
        explanation: 'Hitastig hefur mikil áhrif á leysni lofttegunda.',
      },
      {
        id: 'd',
        text: 'Fiskar þurfa ekki súrefni',
        isCorrect: false,
        explanation: 'Fiskar anda súrefni sem leyst er í vatninu!',
      },
    ],
    concept:
      'Lofttegundir leysast verr í heitu vatni. Þetta er alvarlegt vandamál þegar vötn hitna vegna loftslagsbreytinga.',
    compound: getCompound('O₂'),
    tempBefore: 20,
    tempAfter: 30,
  },
  {
    id: 9,
    type: 'concentration',
    title: 'Þríföld þynning',
    setup: 'Þú þarft að þynna 6,0 M sýru niður í 2,0 M.',
    question: 'Hversu mikið þarftu að auka rúmmálið?',
    hint: 'C₁V₁ = C₂V₂. Hvert er nýja rúmmálið?',
    options: [
      {
        id: 'a',
        text: 'Tvöfalda rúmmálið',
        isCorrect: false,
        explanation: 'Tvöfalt rúmmál gefur 3,0 M (helmingur), ekki 2,0 M.',
      },
      {
        id: 'b',
        text: 'Þrífalda rúmmálið',
        isCorrect: true,
        explanation: '6,0 M ÷ 3 = 2,0 M. Þrefalda rúmmálið = þriðjungur styrks.',
      },
      {
        id: 'c',
        text: 'Sexfalda rúmmálið',
        isCorrect: false,
        explanation: 'Það myndi gefa 1,0 M (of þunnt).',
      },
      {
        id: 'd',
        text: 'Bæta við jafn miklu vatni',
        isCorrect: false,
        explanation: 'Það tvöfaldar rúmmálið og gefur 3,0 M.',
      },
    ],
    concept: 'Til að þynna um ákveðið hlutfall þarftu að margfalda rúmmálið um sama hlutfall.',
    visualBefore: { volumeML: 100, concentration: 6.0 },
    visualAfter: { volumeML: 300, concentration: 2.0 },
  },
  {
    id: 10,
    type: 'temperature',
    title: 'Sykurlausn',
    setup: 'Þú ert að búa til karamellulausn. Þú hefur mettaða sykurlausn við 20°C.',
    question: 'Þú hitar lausnina upp í 80°C. Getur þú nú bætt við meiri sykri?',
    hint: 'Sykur er dæmi um efni með mikla hitaháðni í leysni.',
    options: [
      {
        id: 'a',
        text: 'Já, miklu meira',
        isCorrect: true,
        explanation: 'Sykur fer úr 204 g/100g við 20°C í 362 g/100g við 80°C - næstum tvöfaldast!',
      },
      {
        id: 'b',
        text: 'Já, aðeins meira',
        isCorrect: false,
        explanation: 'Sykur hefur mikla hitabreytni í leysni, ekki litla.',
      },
      {
        id: 'c',
        text: 'Nei, leysni helst óbreytt',
        isCorrect: false,
        explanation: 'Sykur leysist mun betur í heitu vatni.',
      },
      {
        id: 'd',
        text: 'Nei, sykurinn brennur',
        isCorrect: false,
        explanation: 'Við 80°C er sykurinn enn langt frá brennslumarki.',
      },
    ],
    concept:
      'Sykur er gott dæmi um efni með mikla hitaháðni í leysni (179 g/100g við 0°C upp í 487 g/100g við 100°C).',
    compound: getCompound('C₁₂H₂₂O₁₁'),
    tempBefore: 20,
    tempAfter: 80,
  },
  // Cooling scenarios, harvested from the frozen repo's saturation data.
  // Every temperature scenario above heats; the widget has drawn a "❄️ Kæla"
  // arrow since it was written and nothing ever asked for one. Cooling is the
  // direction that matters — it is how crystals grow and how a solid is
  // purified by recrystallisation.
  {
    id: 11,
    type: 'temperature',
    title: 'Kristöllun við kælingu',
    setup: 'Þú leystir 200 g af kalíumnítrati (KNO₃) upp í 100 g af vatni við 100°C.',
    question: 'Þú kælir lausnina hægt niður í 20°C. Hvað gerist?',
    hint: 'Lestu leysni KNO₃ af ferlinum við bæði hitastigin. Það sem kemst ekki fyrir verður að fara úr lausninni.',
    options: [
      {
        id: 'a',
        text: 'Um 168 g falla út sem kristallar',
        isCorrect: true,
        explanation:
          'Við 100°C leysast 246 g/100g, svo 200 g haldast uppleyst. Við 20°C leysast aðeins 32 g/100g — mismunurinn, 200 - 32 = 168 g, fellur út.',
      },
      {
        id: 'b',
        text: 'Ekkert gerist, lausnin helst óbreytt',
        isCorrect: false,
        explanation:
          'Leysni KNO₃ hrynur við kælingu, úr 246 g/100g niður í 32 g/100g. Vatnið rúmar einfaldlega ekki 200 g við 20°C.',
      },
      {
        id: 'c',
        text: 'Um 32 g falla út',
        isCorrect: false,
        explanation:
          '32 g er það sem helst uppleyst við 20°C, ekki það sem fellur út. Það sem fellur út er afgangurinn: 200 - 32.',
      },
      {
        id: 'd',
        text: 'Vatnið gufar upp og skilur saltið eftir',
        isCorrect: false,
        explanation:
          'Lausnin er að kólna, ekki hitna. Vatnsmagnið helst óbreytt; það er leysnin sem breytist.',
      },
    ],
    concept:
      'Þegar mettuð lausn kólnar minnkar leysnin og umframefnið fellur út sem kristallar. Þannig eru kristallar ræktaðir — og þannig er fast efni hreinsað með endurkristöllun.',
    compound: getCompound('KNO₃'),
    tempBefore: 100,
    tempAfter: 20,
  },
  {
    id: 12,
    type: 'temperature',
    title: 'Öfug leysni',
    setup: 'Vatnið í hitakerfi hússins er mettað af kalsíumsúlfati (CaSO₄) við 40°C.',
    question: 'Vatnið er hitað upp í 80°C. Hvað gerist við kalsíumsúlfatið?',
    hint: 'CaSO₄ er undantekningin sem kynnt var hér að ofan. Skoðaðu hvernig ferillinn hallar.',
    options: [
      {
        id: 'a',
        text: 'Hluti þess fellur út og sest sem skán á heitasta flötinn',
        isCorrect: true,
        explanation:
          'Leysni CaSO₄ minnkar við hitun, úr 0,21 g/100g við 40°C í 0,16 g/100g við 80°C. Umframefnið sest þar sem heitast er — þess vegna kalkar á hitaelementum.',
      },
      {
        id: 'b',
        text: 'Meira leysist upp, eins og hjá flestum söltum',
        isCorrect: false,
        explanation:
          'CaSO₄ er einmitt undantekningin. Flest föst efni leysast betur við hitun; CaSO₄ gerir það ekki.',
      },
      {
        id: 'c',
        text: 'Ekkert breytist',
        isCorrect: false,
        explanation:
          'Leysnin fer úr 0,21 í 0,16 g/100g. Munurinn er lítill í grömmum en hann er raunverulegur og safnast upp með tímanum.',
      },
      {
        id: 'd',
        text: 'Það breytist í gas og hverfur',
        isCorrect: false,
        explanation: 'CaSO₄ er fast salt. Það gufar ekki upp við 80°C.',
      },
    ],
    concept:
      'CaSO₄ hefur öfuga leysni: hún minnkar við hitun. Þess vegna kalkar frekar á heitum flötum en köldum — í hitakerfum, kötlum og hraðsuðukönnum.',
    compound: getCompound('CaSO₄'),
    tempBefore: 40,
    tempAfter: 80,
  },
];

/**
 * Before/after beakers for the concentration scenarios.
 *
 * B16: the "after" beaker used to render the answer — its fill, its molecules
 * and, in words, its molarity — before the student had answered, dimmed to 30%
 * opacity but fully legible. Three of the six scenarios are this type, which is
 * the review's "half of Level 2's items display the answer".
 *
 * It is now an empty outline with a question mark until the answer is in, which
 * is what the sibling `TemperatureComparison` already did and what Level 1's
 * prediction gate does. The student commits, then sees.
 */
function BeforeAfterVisual({
  before,
  after,
  showAfter,
}: {
  before: SolutionState;
  after: SolutionState;
  showAfter: boolean;
}) {
  const maxVolume = Math.max(before.volumeML, after.volumeML);

  const renderBeaker = (
    data: SolutionState,
    label: string,
    { revealed = true }: { revealed?: boolean } = {}
  ) => {
    if (!revealed) {
      return (
        <div className="text-center">
          <div className="text-sm font-semibold mb-2 text-warm-700 phone:mb-1">{label}</div>
          <svg
            viewBox="0 0 80 120"
            className="w-24 h-32 mx-auto phone:w-18 phone:h-24"
            role="img"
            aria-label="Óþekkt"
          >
            <path
              d="M10 10 L10 100 Q10 110 20 110 L60 110 Q70 110 70 100 L70 10"
              fill="none"
              stroke="#9ca3af"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text x="40" y="70" textAnchor="middle" fontSize="28" fill="#9ca3af" fontWeight="bold">
              ?
            </text>
          </svg>
          <div className="text-xs text-warm-500 mt-1">
            <div>?</div>
            <div className="font-bold">? M</div>
          </div>
        </div>
      );
    }

    const fillPercent = (data.volumeML / maxVolume) * 80;
    const displayMolecules = Math.min(particlesIn(data), 50);

    // Beaker boundaries in SVG coordinates (viewBox 0 0 80 120)
    // Beaker inner walls: x=11 to x=69, liquid bottom at y=98
    const beakerLeft = 13;
    const beakerRight = 67;
    const beakerBottom = 98;
    const liquidTop = 100 - fillPercent + 2;
    const availableLiquidHeight = Math.max(5, beakerBottom - liquidTop);
    const liquidWidth = beakerRight - beakerLeft;

    // Calculate grid layout for even distribution
    const moleculeRadius = 1.5;
    const cols = Math.max(
      1,
      Math.floor(
        liquidWidth /
          Math.max(
            moleculeRadius * 3,
            Math.min(7, Math.sqrt((liquidWidth * availableLiquidHeight) / displayMolecules))
          )
      )
    );
    const rows = Math.max(1, Math.ceil(displayMolecules / cols));

    const xSpacing = liquidWidth / (cols + 1);
    const ySpacing = availableLiquidHeight / (rows + 1);

    return (
      <div className="text-center">
        <div className="text-sm font-semibold mb-2 text-warm-700 phone:mb-1">{label}</div>
        <svg viewBox="0 0 80 120" className="w-24 h-32 mx-auto phone:w-18 phone:h-24">
          {/* Beaker */}
          <path
            d="M10 10 L10 100 Q10 110 20 110 L60 110 Q70 110 70 100 L70 10"
            fill="none"
            stroke="#374151"
            strokeWidth="2"
          />
          {/* Solution fill */}
          <rect
            x="11"
            y={100 - fillPercent}
            width="58"
            height={fillPercent}
            fill="#3b82f6"
            opacity={Math.min(0.3 + data.concentration * 0.1, 0.8)}
            className="transition-all duration-500"
          />
          {/* Molecules - distributed evenly throughout liquid */}
          {Array.from({ length: displayMolecules }).map((_, i) => {
            const row = Math.floor(i / cols);
            const col = i % cols;

            // Deterministic jitter for natural look
            const jitterX = (((i * 7) % 5) - 2) * 0.4;
            const jitterY = (((i * 11) % 5) - 2) * 0.4;

            const x = beakerLeft + xSpacing * (col + 1) + jitterX;
            const y = liquidTop + ySpacing * (row + 1) + jitterY;

            // Clamp to stay within liquid boundaries
            const clampedX = Math.max(
              beakerLeft + moleculeRadius,
              Math.min(beakerRight - moleculeRadius, x)
            );
            const clampedY = Math.max(
              liquidTop + moleculeRadius,
              Math.min(beakerBottom - moleculeRadius, y)
            );

            return (
              <circle
                key={i}
                cx={clampedX}
                cy={clampedY}
                r={moleculeRadius}
                fill="#1d4ed8"
                className="transition-all duration-500"
              />
            );
          })}
        </svg>
        <div className="text-xs text-warm-600 mt-1">
          <div>{data.volumeML} mL</div>
          <div className="font-bold text-blue-600">{formatDecimal(data.concentration, 1)} M</div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex items-center justify-center gap-4 my-4 phone:my-2">
      {renderBeaker(before, 'Fyrir')}
      <div className="text-2xl text-warm-400">→</div>
      {renderBeaker(after, 'Eftir', { revealed: showAfter })}
    </div>
  );
}

interface Level2Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = 'Stig 2: Rökstuðningur';

const GREY =
  'rounded-lg bg-warm-200 px-4 py-2 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-300 pointer-coarse:min-h-11';

/**
 * Stig 2 — twelve "what happens if…" questions in one practice run
 * (`docs/game-ux-standard.md`), ending in `N af M rétt`. No calculating: the
 * student reasons from particles and volume, or from a solubility curve.
 *
 * A wrong first try is given the reason its own option fails and nothing
 * else: the "after" picture stays a question mark, since it is the answer
 * drawn. A right second try counts. The right option, the key idea and the
 * summary of the change are shown with a right answer and after a second
 * wrong one.
 *
 * `Kanna leysni` is the level's own control, in grey: it opens the solubility
 * curves over the question, to read an answer off rather than recall it.
 */
export function Level2({ onComplete, onBack }: Level2Props) {
  const run = usePracticeRun(SCENARIOS.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [retries, setRetries] = useState(0);
  // Counts runs, so `Æfa aftur` deals each question's options afresh.
  const [round, setRound] = useState(0);
  const [showExplorer, setShowExplorer] = useState(false);
  const [explorerTemp, setExplorerTemp] = useState(25);
  const [selectedCompounds, setSelectedCompounds] = useState<string[]>(['KNO₃', 'NaCl', 'CO₂']);

  const cardRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const explorerButtonRef = useRef<HTMLButtonElement>(null);
  const explorerHeadingRef = useRef<HTMLHeadingElement>(null);
  const phoneLayout = useIsPhone();
  const wide = useIsWide();

  // The practice and its result each replace the screen: it opens at its heading.
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // Opening the hint removes the button that opened it, so focus moves to the
  // hint itself, and a phone keeps Athuga on screen with it.
  useEffect(() => {
    if (!showHint) return;
    const id = requestAnimationFrame(() => {
      const actions = cardRef.current?.querySelector<HTMLElement>('[data-practice-actions]');
      revealSpan(actions ?? null, [hintRef.current]);
      focusTarget(hintRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [showHint]);

  // The explorer opens over the question: focus goes into it, and comes back
  // to the button that opened it.
  const explorerWasOpen = useRef(false);
  useEffect(() => {
    if (showExplorer) focusTarget(explorerHeadingRef.current);
    else if (explorerWasOpen.current) explorerButtonRef.current?.focus();
    explorerWasOpen.current = showExplorer;
  }, [showExplorer]);

  const scenario = SCENARIOS[Math.min(index, SCENARIOS.length - 1)];

  // The options are dealt once per question and run, and lettered by place.
  const options = useMemo(
    () =>
      shuffleArray(scenario.options).map((opt, i) => ({
        ...opt,
        id: String.fromCharCode(97 + i), // 'a', 'b', 'c', 'd'
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dealt afresh for each question and each run
    [index, round, scenario.options]
  );

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          setSelected(null);
          setShowHint(false);
          setRound((n) => n + 1);
          run.restart();
        }}
      />
    );
  }

  const chosen = options.find((o) => o.id === selected);
  const right = options.find((o) => o.isCorrect)!;
  const known = run.isRight || run.showAnswer;

  const check = () => {
    if (!chosen) return;
    run.check(chosen.isCorrect);
  };
  const retry = () => {
    setSelected(null);
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setSelected(null);
    setShowHint(false);
    run.next();
  };

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is the reason
  // under it. A first wrong try is given the reason its own option fails,
  // never the answer.
  const explanation = !chosen
    ? ''
    : run.isRight
      ? chosen.explanation
      : run.showAnswer
        ? `${chosen.explanation}\nRétt svar: ${right.text}. ${right.explanation}`
        : chosen.explanation;

  // The Kanna modal's compound choice.
  const compoundPicker = (
    <div className="mb-4 phone:mb-0">
      <div className="mb-2 text-sm font-semibold text-warm-700">Veldu efni til að skoða:</div>
      <div className="flex flex-wrap gap-2">
        {SOLUBILITY_DATA.map((compound) => (
          <button
            key={compound.formula}
            type="button"
            aria-pressed={selectedCompounds.includes(compound.formula)}
            onClick={() => {
              setSelectedCompounds((prev) =>
                prev.includes(compound.formula)
                  ? prev.filter((f) => f !== compound.formula)
                  : [...prev, compound.formula]
              );
            }}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors pointer-coarse:min-h-11 ${
              selectedCompounds.includes(compound.formula)
                ? 'text-white'
                : 'bg-warm-100 text-warm-700 hover:bg-warm-200'
            }`}
            style={{
              backgroundColor: selectedCompounds.includes(compound.formula)
                ? compound.color
                : undefined,
            }}
          >
            {compound.emoji} {compound.formula}
            {compound.type === 'gas' && ' (gas)'}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div ref={cardRef} className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={`${round}:${index}`}
          answered={answered}
          retries={retries}
          retryFocus={() => optionsRef.current}
          prompt={
            <>
              <p className="text-sm font-semibold text-warm-500">{scenario.title}</p>
              <p className="mt-1 rounded-lg bg-warm-50 px-3 py-2 text-warm-800">{scenario.setup}</p>

              {/* The picture. Its "after" half is the answer drawn, so it stays
                  a question mark until the answer is right or has been given. */}
              {scenario.type === 'concentration' ? (
                <BeforeAfterVisual
                  before={scenario.visualBefore}
                  after={scenario.visualAfter}
                  showAfter={known}
                />
              ) : (
                <TemperatureComparison
                  compound={scenario.compound}
                  tempBefore={scenario.tempBefore}
                  tempAfter={scenario.tempAfter}
                  showAfter={known}
                />
              )}
            </>
          }
          control={
            <>
              {/* The question sits with its options: on a laptop that is the
                  right-hand column, beside the picture it asks about. */}
              <p
                id="lausnir-l2-question"
                className="mb-3 text-lg font-semibold text-warm-800 phone:mb-2"
              >
                {scenario.question}
              </p>
              {showHint && (
                <p
                  ref={hintRef}
                  className="mb-3 rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mb-2 phone:p-2"
                >
                  <span className="font-semibold">Vísbending:</span> {scenario.hint}
                </p>
              )}
              <div
                ref={optionsRef}
                role="radiogroup"
                tabIndex={-1}
                aria-labelledby="lausnir-l2-question"
                className="grid gap-2 outline-none"
              >
                {options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected === option.id}
                    disabled={answered}
                    onClick={() => setSelected(option.id)}
                    className={`flex min-h-11 items-start gap-2 rounded-lg border-2 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed ${
                      selected === option.id
                        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                        : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                    } ${
                      // Once the verdict shows, a phone keeps only the option that was picked.
                      answered && selected !== option.id ? 'phone:hidden' : ''
                    }`}
                  >
                    <span className="font-bold">{option.id.toUpperCase()}.</span>
                    <span className="min-w-0 flex-1">{option.text}</span>
                  </button>
                ))}
              </div>
            </>
          }
          verdict={
            answered ? (
              <div className="space-y-3 phone:space-y-2">
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation }}
                  config={{ showExplanation: true }}
                />
                {known && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 phone:p-2">
                    <p className="text-sm text-warm-800">
                      <strong>Lykilhugtak:</strong> {scenario.concept}
                    </p>

                    {/* The change in numbers: particles and volume, or the two temperatures. */}
                    <div className="mt-3 rounded-lg bg-white p-3 phone:mt-2 phone:p-2">
                      <div className="mb-3 text-center text-sm font-semibold text-warm-600 phone:mb-2">
                        Samantekt á breytingum:
                      </div>
                      {scenario.type === 'concentration' ? (
                        <ConcentrationComparison
                          before={{
                            molecules: particlesIn(scenario.visualBefore),
                            volumeML: scenario.visualBefore.volumeML,
                          }}
                          after={{
                            molecules: particlesIn(scenario.visualAfter),
                            volumeML: scenario.visualAfter.volumeML,
                          }}
                          showParticles={true}
                          animate={false}
                        />
                      ) : (
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-4 text-lg">
                            <span className="rounded bg-warm-100 px-3 py-1 font-mono">
                              {scenario.tempBefore}°C
                            </span>
                            <span className="text-warm-400">→</span>
                            <span className="rounded bg-warm-100 px-3 py-1 font-mono">
                              {scenario.tempAfter}°C
                            </span>
                          </div>
                          <div className="mt-3 text-sm text-warm-700 phone:mt-2">
                            {scenario.compound.type === 'gas' ? (
                              <span>
                                Lofttegundir leysast{' '}
                                {scenario.tempAfter < scenario.tempBefore ? 'betur' : 'verr'} við{' '}
                                {scenario.tempAfter < scenario.tempBefore ? 'lægra' : 'hærra'}{' '}
                                hitastig
                              </span>
                            ) : (
                              <span>
                                Flest föst efni leysast{' '}
                                {scenario.tempAfter > scenario.tempBefore ? 'betur' : 'verr'} við{' '}
                                {scenario.tempAfter > scenario.tempBefore ? 'hærra' : 'lægra'}{' '}
                                hitastig
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={selected !== null}
              secondary={!showHint ? <HintButton onClick={() => setShowHint(true)} /> : undefined}
            />
          }
        />
      </div>

      {/* The level's own control, in grey: the solubility curves, to read from. */}
      <div className="mt-4 flex justify-center phone:mt-3">
        <button
          ref={explorerButtonRef}
          type="button"
          onClick={() => setShowExplorer(true)}
          className={GREY}
        >
          Kanna leysni
        </button>
      </div>

      {/* Temperature Explorer Modal */}
      {showExplorer && (
        // Full screen on a phone (design §3, Modal).
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4 phone:p-0">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lausnir-l2-explorer"
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl phone:h-[100dvh] phone:max-h-[100dvh] phone:max-w-none phone:rounded-none"
          >
            <div className="p-4 sm:p-6 phone:p-3">
              <div className="mb-4 flex items-center justify-between gap-2 phone:mb-2">
                <h2
                  ref={explorerHeadingRef}
                  id="lausnir-l2-explorer"
                  tabIndex={-1}
                  className="text-2xl font-bold text-warm-800 outline-none phone:text-xl"
                >
                  Kanna leysni
                </h2>
                <button
                  type="button"
                  onClick={() => setShowExplorer(false)}
                  aria-label="Loka"
                  className="shrink-0 text-2xl text-warm-500 hover:text-warm-700 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
                >
                  ×
                </button>
              </div>

              <p className="mb-4 text-warm-600 phone:mb-2 phone:text-sm">
                Dragðu sleðann til að sjá hvernig hitastig hefur áhrif á leysni mismunandi efna.
                Taktu eftir muninum á föstum efnum og lofttegundum!
              </p>

              {!phoneLayout && compoundPicker}

              {/* Solubility curve */}
              <TemperatureSolubilityCurve
                selectedCompounds={selectedCompounds}
                temperature={explorerTemp}
                onTemperatureChange={setExplorerTemp}
                interactive={true}
                showCurve={true}
              />

              {/* On a phone the chart, its slider and the readouts come first,
                  and the compound choice follows them. */}
              {phoneLayout && <div className="mt-3">{compoundPicker}</div>}

              {/* Key insight */}
              <div className="mt-4 rounded-xl bg-warm-50 p-4 phone:mt-3 phone:p-3">
                <h3 className="mb-2 font-bold text-warm-800">Lykilatriði</h3>
                <ul className="space-y-1 text-sm text-warm-800">
                  <li>
                    • <strong>Föst efni:</strong> Flest leysast betur við hærra hitastig (KNO₃,
                    sykur)
                  </li>
                  <li>
                    • <strong>Undantekning:</strong> Sum efni eins og CaSO₄ leysast verr við hærra
                    hitastig
                  </li>
                  <li>
                    • <strong>Lofttegundir:</strong> Leysast VERR við hærra hitastig (O₂, CO₂)
                  </li>
                  <li>
                    • <strong>NaCl:</strong> Næstum óháð hitastigi (sértilfelli)
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setShowExplorer(false)}
                className={`mt-4 w-full py-3 ${GREY}`}
              >
                Loka
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Level2;
