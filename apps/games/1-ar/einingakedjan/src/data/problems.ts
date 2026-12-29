/**
 * Problems for the chain builder, in the sets the menu offers.
 *
 * Every problem starts from something a student can picture and hold: a strip of
 * magnesium ribbon, a teaspoon of salt, a glass of water, an antacid tablet.
 * That is the point of the game — the older `dimensional-analysis` game's Level 2
 * says "Breyttu massa úr g í kg", which is a units drill with no chemistry in it.
 *
 * There is no answer key. `expectedValue` below exists only so the test suite can
 * assert the engine computes what the chemistry says; the game itself never reads
 * it, and a student who finds a different valid route through the pool solves the
 * problem just the same.
 *
 * The sets follow the spring course, EFNA2MH03 (2026-12-22). parts 2 and 3 need
 * the mole, molar mass and density only, so they can be played in the weeks on
 * stoichiometry, before the course reaches molarity. Lausnir holds every problem
 * with a molarity in it and comes after that section; the weighed precipitate
 * (B8) closes it, since it needs solutions and precipitation too. The two titration problems
 * are a set of their own that the menu shows only when it is asked for by
 * address: titration is taught in the third year.
 */

import { quantity, signature, type Quantity, type UnitSignature } from '../engine/units';

/** A menu card's worth of problems. */
export type SetId = 'aefa' | 'beita' | 'lausnir' | 'titrun';

export interface Problem {
  id: string;
  /** Emoji anchor for the scenario card. Decorative only — always paired with text. */
  icon: string;
  /** The thing being measured, in a sentence a student can visualise. */
  context: string;
  /** Plain-language statement of what to find, e.g. "fjölda magnesíumatóma". */
  goal: string;
  start: Quantity;
  /**
   * The starting measurement exactly as the scenario states it, trailing zeros
   * included. A JS number cannot carry "5,00" and the precision is part of the
   * measurement, so it is stated rather than formatted.
   */
  startLabel: string;
  target: UnitSignature;
  /** Balanced equation, shown above the pool when the problem needs one. */
  equation?: string;
  /** Ids from `data/ratios.ts` offered for this problem, correct ones and distractors. */
  poolIds: string[];
  /** Strategy-level nudge. Free, always — using it costs nothing and is never counted. */
  hint: string;
  /** Why this calculation is worth doing outside a classroom. */
  why: string;
  /**
   * The significant figures the answer is printed with, three unless it says
   * otherwise. The steps above it keep a fourth, so a rounding is done once.
   */
  answerFigures?: 4;
  /** Expected result, for the data-integrity test only. */
  expectedValue: number;
  /** Shortest correct chain length, for the test and for the "how many steps?" note. */
  expectedSteps: number;
}

export const problems: Problem[] = [
  /* ------------------------------------------------------------------- part 2 */
  {
    id: 'A1',
    icon: '🎗️',
    context:
      'Þú heldur á 5,00 g rúllu af magnesíumborða, silfurgljáandi málmræmu sem logar skært þegar kveikt er í henni.',
    goal: 'fjölda magnesíumatóma í rúllunni',
    start: quantity(5.0, 'g', 'Mg'),
    startLabel: '5,00',
    target: signature('atóm', 'Mg'),
    poolIds: ['mm-Mg', 'avo-Mg', 'mm-MgO', 'metric-g-kg'],
    hint: 'Tala Avogadros tengir mól við fjölda einda, ekki grömm við fjölda einda. Þú þarft því að komast í mól fyrst.',
    why: 'Í fimm grömmum af málminum eru meira en hundrað þúsund milljarðar milljarða atóma. Þess vegna eru atóm talin í mólum en ekki stykkjum.',
    expectedValue: 1.2386e23,
    expectedSteps: 2,
  },
  {
    id: 'A2',
    icon: '🧪',
    context: 'Í bikarglasi eru 250 mL af 0,100 M NaOH-lausn.',
    goal: 'mólfjölda NaOH í glasinu',
    start: quantity(250, 'mL', 'NaOH(aq)'),
    startLabel: '250',
    target: signature('mól', 'NaOH'),
    poolIds: ['metric-mL-L', 'molstyrkur-NaOH-0100', 'molstyrkur-HCl-0100', 'mm-NaOH'],
    hint: 'Mólstyrkur er gefinn á lítra, ekki millilítra. Skoðaðu nefnarann á mólstyrkshlutfallinu og athugaðu hvað þú ert með.',
    why: 'Enginn mælir efni í mólum á rannsóknarstofu. Þar er rúmmál lausnar mælt í millilítrum og því er þessi umreikningur fyrsta skrefið í flestum útreikningum þar sem lausnir koma við sögu.',
    expectedValue: 0.025,
    expectedSteps: 2,
  },
  {
    id: 'A3',
    icon: '⚗️',
    context: 'Þú mælir 25,0 mL af etanóli í mæliglas.',
    goal: 'mólfjölda etanóls',
    start: quantity(25.0, 'mL', 'C₂H₅OH'),
    startLabel: '25,0',
    target: signature('mól', 'C₂H₅OH'),
    poolIds: ['edlismassi-etanol', 'mm-etanol', 'edlismassi-vatn', 'mm-CO2'],
    hint: 'Mólmassi tengir grömm við mól, en þú mældir rúmmál. Hvaða stærð tengir rúmmál við massa?',
    why: 'Vökva er alltaf þægilegra að mæla í rúmmáli en að vigta. Eðlismassinn er brúin þar á milli og án hennar kemstu ekki í mól.',
    expectedValue: 0.4281528,
    expectedSteps: 2,
  },
  {
    id: 'A4',
    icon: '🧂',
    context:
      'Ein sléttfull teskeið af matarsalti er um 5,80 g af NaCl. Ein formúlueining af NaCl er ein Na⁺-jón og ein Cl⁻-jón.',
    goal: 'fjölda formúlueininga af NaCl',
    start: quantity(5.8, 'g', 'NaCl'),
    startLabel: '5,80',
    target: signature('formúlueiningar', 'NaCl'),
    poolIds: ['mm-NaCl', 'avo-NaCl', 'mm-H2O', 'metric-mg-g'],
    hint: 'Sama leið og með magnesíumborðann: grömm → mól → eindir. Tvö skref, ekki eitt.',
    why: 'NaCl er ekki úr sameindum heldur jónum í kristalgrind. Þess vegna teljum við formúlueiningar en ekki sameindir og tala Avogadros gildir eins.',
    expectedValue: 5.9767e22,
    expectedSteps: 2,
  },
  {
    id: 'A5',
    icon: '🥛',
    context: 'Í vatnsglasi eru 200,0 mL af vatni.',
    goal: 'mólfjölda vatnssameinda í glasinu',
    start: quantity(200.0, 'mL', 'H₂O'),
    startLabel: '200,0',
    target: signature('mól', 'H₂O'),
    poolIds: ['edlismassi-vatn', 'mm-H2O', 'edlismassi-etanol', 'mm-Fe'],
    hint: 'Eðlismassi vatns er 1,00 g/mL, svo fyrsta skrefið er auðvelt í huganum. Það þarf samt að vera í keðjunni.',
    why: 'Rúmlega ellefu mól í einu vatnsglasi. Þetta er gagnleg viðmiðun til að meta hvort svör í öðrum dæmum séu af réttri stærðargráðu.',
    expectedValue: 11.0988,
    expectedSteps: 2,
  },

  /* ----------------------------------------------------------------- part 3 */
  {
    id: 'B1',
    icon: '✨',
    context:
      'Þú brennir 5,00 g af magnesíumborða í lofti. Eftir stendur hvítt duft, magnesíumoxíð.',
    goal: 'massa magnesíumoxíðsins sem myndast, í grömmum',
    start: quantity(5.0, 'g', 'Mg'),
    startLabel: '5,00',
    target: signature('g', 'MgO'),
    equation: '2Mg + O₂ → 2MgO',
    poolIds: ['mm-Mg', 'jafna-Mg-MgO', 'mm-MgO', 'jafna-Mg-O2', 'mm-O2', 'metric-g-kg'],
    hint: 'Efnajafnan tengir mól við mól, aldrei grömm við grömm. Þú þarft því að fara úr grömmum í mól, yfir jöfnuna og aftur í grömm.',
    why: 'Að reikna massa eins efnis út frá massa annars er algengasti útreikningur efnafræðinnar: hve mikið hráefni þarf til að fá tiltekið magn af myndefni?',
    expectedValue: 8.28877,
    expectedSteps: 3,
  },
  {
    id: 'B2',
    icon: '🧁',
    context:
      'Þú setur eina teskeið af matarsóda, 4,50 g af NaHCO₃, í heitan ofn. Matarsódinn brotnar niður og gefur frá sér koldíoxíð, gasið sem lyftir kökunni.',
    goal: 'massa koldíoxíðsins sem myndast, í grömmum',
    start: quantity(4.5, 'g', 'NaHCO₃'),
    startLabel: '4,50',
    target: signature('g', 'CO₂'),
    equation: '2NaHCO₃ → Na₂CO₃ + H₂O + CO₂',
    poolIds: ['mm-NaHCO3', 'jafna-NaHCO3-CO2', 'mm-CO2', 'jafna-NaHCO3-Na2CO3', 'mm-Na2CO3'],
    hint: 'Stuðlarnir í jöfnunni eru ekki jafnir hér. Tvö mól af matarsóda gefa aðeins eitt mól af koldíoxíði.',
    why: 'Uppskriftir að lyftidufti eru hannaðar út frá þessum útreikningi: ef of mikið er notað fellur kakan, ef of lítið er notað lyftir hún sér ekki.',
    expectedValue: 1.1787,
    expectedSteps: 3,
  },
  {
    id: 'B3',
    icon: '💊',
    context:
      'Sýrubindandi tafla inniheldur 500 mg af kalsíumkarbónati. Í maganum hvarfast það við saltsýru.',
    goal: 'rúmmál 0,100 M saltsýru sem taflan getur hlutleyst, í lítrum',
    start: quantity(500, 'mg', 'CaCO₃'),
    startLabel: '500',
    target: signature('L', 'HCl(aq)'),
    equation: 'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂',
    poolIds: [
      'metric-mg-g',
      'mm-CaCO3',
      'jafna-CaCO3-HCl',
      'molstyrkur-HCl-0100',
      'molstyrkur-NaOH-0100',
      'jafna-CaCO3-CO2',
    ],
    hint: 'Fjögur skref. Byrjaðu á að losna við milligrömmin og mundu að mólstyrkur er hlutfall sem má snúa við eins og hverju öðru.',
    why: 'Svona er skammtur af sýrubindandi lyfi reiknaður: hve mikla magasýru ræður ein tafla við?',
    expectedValue: 0.0999101,
    expectedSteps: 4,
  },
  {
    id: 'B4',
    icon: '🔥',
    context:
      'Í lítilli flösku af handspritti eru um 25,0 mL af etanóli. Þegar það brennur myndast koldíoxíð og vatn.',
    goal: 'massa koldíoxíðs sem myndast við brunann, í grömmum',
    start: quantity(25.0, 'mL', 'C₂H₅OH'),
    startLabel: '25,0',
    target: signature('g', 'CO₂'),
    equation: 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O',
    poolIds: [
      'edlismassi-etanol',
      'mm-etanol',
      'jafna-etanol-CO2',
      'mm-CO2',
      'jafna-etanol-O2',
      'edlismassi-vatn',
    ],
    hint: 'Skrefin eru fjögur og þau nota þrjár tegundir hlutfalla: eðlismassa, mólmassa, stuðla úr jöfnunni og mólmassa aftur.',
    why: 'Sami útreikningur og notaður er til að meta kolefnisspor eldsneytis: rúmmál inn, massi af CO₂ út.',
    expectedValue: 37.686,
    expectedSteps: 4,
  },
  {
    id: 'B5',
    icon: '🔩',
    context: 'Járnnagli sem vegur 2,50 g ryðgar alveg í rakri geymslu. Ryðið er járn(III)oxíð.',
    goal: 'massa ryðsins sem myndast, í grömmum',
    start: quantity(2.5, 'g', 'Fe'),
    startLabel: '2,50',
    target: signature('g', 'Fe₂O₃'),
    equation: '4Fe + 3O₂ → 2Fe₂O₃',
    poolIds: ['mm-Fe', 'jafna-Fe-Fe2O3', 'mm-Fe2O3', 'jafna-Fe-O2', 'mm-O2'],
    hint: 'Fjögur mól af járni gefa tvö mól af ryði. Ryðið á að vega meira en naglinn, því súrefnið bætist við.',
    why: 'Ryð vegur meira en járnið sem það kom úr. Þess vegna má fylgjast með tæringu málmhlutar með því einu að vigta hann.',
    expectedValue: 3.57398,
    expectedSteps: 3,
  },
  /* Magnbundin efnagreining, book ch04/m68716: Siggi's Phase 4 ruling of
     2026-11-15 puts titration and gravimetric analysis here, as chains. */
  {
    id: 'B6',
    icon: '🧪',
    context:
      'Títrun: 50,00 mL af saltsýru af óþekktum styrk þurfa 35,23 mL af 0,250 M NaOH úr búrettunni til að ná endapunkti.',
    goal: 'mólfjölda HCl í sýninu',
    start: quantity(35.23, 'mL', 'NaOH(aq)'),
    startLabel: '35,23',
    target: signature('mól', 'HCl'),
    equation: 'HCl + NaOH → NaCl + H₂O',
    poolIds: [
      'metric-mL-L',
      'molstyrkur-NaOH-0250',
      'jafna-NaOH-HCl',
      'molstyrkur-HCl-0100',
      'mm-NaOH',
    ],
    hint: 'Byrjaðu á lausninni sem þú þekkir, NaOH úr búrettunni: rúmmál → mól NaOH → mól HCl.',
    why: 'Þannig finnst styrkur óþekktrar lausnar á rannsóknarstofu: deildu mólunum með rúmmáli sýnisins, 0,05000 L, og þá færðu mólstyrk saltsýrunnar, 0,176 M.',
    expectedValue: 0.0088075,
    expectedSteps: 3,
  },
  {
    id: 'B7',
    icon: '⚗️',
    context:
      'Títrun: í flösku eru 125 mL af 0,0100 M Ca(OH)₂-lausn og í búrettunni er 0,0105 M HBr-lausn.',
    goal: 'rúmmál HBr-lausnar sem þarf til að ná jafngildispunkti, í lítrum',
    start: quantity(125, 'mL', 'Ca(OH)₂(aq)'),
    startLabel: '125',
    target: signature('L', 'HBr(aq)'),
    equation: 'Ca(OH)₂ + 2HBr → CaBr₂ + 2H₂O',
    poolIds: [
      'metric-mL-L',
      'molstyrkur-CaOH2-00100',
      'jafna-CaOH2-HBr',
      'molstyrkur-HBr-00105',
      'mm-CaOH2',
    ],
    hint: 'Fjögur skref. Hver formúlueining af Ca(OH)₂ gefur tvær OH⁻-jónir og þarf því tvær HBr-sameindir.',
    why: 'Svona er títrun skipulögð fyrir fram: hversu mikið fer úr búrettunni áður en liturinn breytist.',
    expectedValue: 0.238095,
    expectedSteps: 4,
  },
  {
    id: 'B8',
    icon: '⚖️',
    context:
      'Í vigtagreiningu er efni fellt út úr lausn og vegið. Hér eru 0,4550 g af blöndu með MgSO₄ leyst upp og umframmagni af Ba(NO₃)₂ bætt í. Botnfallið, BaSO₄, er síað frá og vegur 0,6168 g.',
    goal: 'massa MgSO₄ í blöndunni, í grömmum',
    start: quantity(0.6168, 'g', 'BaSO₄'),
    startLabel: '0,6168',
    target: signature('g', 'MgSO₄'),
    equation: 'MgSO₄ + Ba(NO₃)₂ → BaSO₄ + Mg(NO₃)₂',
    poolIds: ['mm-BaSO4', 'jafna-BaSO4-MgSO4', 'mm-MgSO4', 'jafna-BaSO4-BaNO32'],
    hint: 'Botnfallið er það sem þú vigtaðir. Farðu úr grömmum af BaSO₄ í mól, yfir jöfnuna, og út í grömm af MgSO₄.',
    why: 'Vog og sía duga til að mæla hve mikið af efni er í sýni. Deildu svarinu með massa sýnisins, 0,4550 g, og þá sést að blandan er 69,9 % MgSO₄.',
    answerFigures: 4,
    expectedValue: 0.318104,
    expectedSteps: 3,
  },
  /* --------------------------------------------------------------- Lausnir */
  {
    id: 'L1',
    icon: '🧪',
    context:
      'Þú átt að búa til 250 mL af 0,100 M NaCl-lausn í mæliflösku og þarft að vita hve mikið salt á að vigta.',
    goal: 'massa NaCl sem þarf, í grömmum',
    start: quantity(250, 'mL', 'NaCl(aq)'),
    startLabel: '250',
    target: signature('g', 'NaCl'),
    poolIds: ['metric-mL-L', 'molstyrkur-NaCl-0100', 'mm-NaCl', 'avo-NaCl', 'molstyrkur-NaOH-0100'],
    hint: 'Þrjú skref. Rúmmálið sem á að búa til er það sem þú ert með: millilítrar → lítrar → mól → grömm.',
    why: 'Svona er lausn búin til á rannsóknarstofu: fyrst er reiknað hve mikið á að vigta, svo er efnið leyst upp og fyllt að strikinu á mæliflöskunni.',
    expectedValue: 1.461,
    expectedSteps: 3,
  },
  {
    id: 'L2',
    icon: '🟡',
    context:
      'Kennarinn hellir 25,0 mL af 0,100 M KI-lausn út í umframmagn af Pb(NO₃)₂-lausn. Gult botnfall, PbI₂, fellur út.',
    goal: 'massa PbI₂ sem fellur út, í grömmum',
    start: quantity(25.0, 'mL', 'KI(aq)'),
    startLabel: '25,0',
    target: signature('g', 'PbI₂'),
    equation: 'Pb(NO₃)₂ + 2KI → PbI₂ + 2KNO₃',
    poolIds: [
      'metric-mL-L',
      'molstyrkur-KI-0100',
      'jafna-KI-PbI2',
      'mm-PbI2',
      'mm-KI',
      'jafna-KI-PbNO32',
    ],
    hint: 'Fjögur skref. KI er efnið sem þú þekkir magnið af: rúmmál → mól KI → mól PbI₂ → grömm PbI₂.',
    why: 'Umframmagn af Pb(NO₃)₂ þýðir að KI er takmarkandi hvarfefnið, svo það eitt ræður því hve mikið botnfall myndast.',
    expectedValue: 0.57626,
    expectedSteps: 4,
  },
];

/**
 * Which problems each set holds, in the order they are met. A problem is in one
 * set, and `problems.test.ts` holds that.
 */
export const SETS: Record<SetId, string[]> = {
  aefa: ['A1', 'A3', 'A4', 'A5'],
  beita: ['B1', 'B2', 'B4', 'B5'],
  lausnir: ['A2', 'L1', 'B3', 'L2', 'B8'],
  titrun: ['B6', 'B7'],
};

export const problemsForSet = (set: SetId): Problem[] =>
  SETS[set].map((id) => {
    const found = problems.find((p) => p.id === id);
    if (!found) throw new Error(`Ekkert dæmi heitir ${id}`);
    return found;
  });
