import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
} from '@shared/components/PaperTasks';

import {
  type Anomer,
  bondName,
  canOpen,
  closed,
  type Double,
  type Ring,
  type Sugar,
} from '../engine/sugar';
import { ringName, waysInWords } from './hringur';
import { GALACTOSE, GLUCOSE, MANNOSE } from './sugars';
import { CELLOBIOSE, ISOMALTOSE, LACTOSE } from './tvisykrur';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): a chain closed into its two
 * rings, two rings joined, and why cotton and potato starch behave so differently. Every ring is
 * closed by the game's own engine.
 * Never take a task from a class test, which is confidential.
 */

// ------------------------------------------------- 1. from chain to ring

export const CHAINS: Readonly<Record<string, Sugar>> = {
  hringur: GALACTOSE,
  'hringur-2': MANNOSE,
  'hringur-3': GLUCOSE,
};
const FORMS: readonly Anomer[] = ['α', 'β'];
export const ringsOf = (id: string): Ring[] => FORMS.map((form) => closed(CHAINS[id], form));
const GENITIVE: Record<string, string> = {
  galaktósi: 'galaktósa',
  mannósi: 'mannósa',
  glúkósi: 'glúkósa',
};

function ringTask(id: string): PaperTask {
  const { name } = CHAINS[id];
  const [alpha, beta] = ringsOf(id);
  return {
    id,
    heading: 'Frá keðju til hrings',
    task: [
      `Myndin sýnir D-${name.replace(/i$/, 'a')} í keðju. Í vatni lokast keðjan í sex atóma hring.`,
    ],
    parts: [
      'Hvaða tvö kolefni tengjast um súrefni þegar hringurinn lokast?',
      'Teiknaðu α-formið og β-formið af hringnum.',
      'Merktu nýja OH-hópinn á báðum teikningunum og skrifaðu nafn við hvora.',
      `Hvers vegna breytist α-form í β-form í lausn af ${GENITIVE[name]}?`,
    ],
    solution: [
      'a) Súrefnið á kolefni 5 tengist kolefni 1, sem bar C=O. Í hringnum eru fimm kolefni og eitt súrefni.',
      'b) Hringirnir eru hér fyrir ofan. OH-hópur sem er til hægri í keðjunni vísar niður í hringnum og sá sem er til vinstri vísar upp.',
      `${ringName(alpha)}: ${waysInWords(alpha)}`,
      `${ringName(beta)}: ${waysInWords(beta)}`,
      'c) Nýi OH-hópurinn er á kolefni 1. Hann vísar niður í α-forminu og upp í β-forminu. Það er eini munurinn á þeim.',
      'd) Hringurinn opnast og lokast aftur í sífellu. Í hvert sinn sem hann lokast getur nýi OH-hópurinn lent upp eða niður.',
    ],
    checks: [
      { id: 'kolefni', text: 'Kolefni 1 og 5 tengjast um súrefni.' },
      { id: 'hopar', text: 'OH-hóparnir á kolefnum 2, 3 og 4 snúa eins á báðum teikningunum.' },
      { id: 'nyi', text: 'OH á kolefni 1 vísar niður í α og upp í β.' },
      { id: 'ch2oh', text: 'CH₂OH-hópurinn vísar upp frá kolefni 5.' },
      { id: 'opnast', text: 'Ég nefni að hringurinn opnist og lokist aftur.' },
    ],
  };
}

// ------------------------------------------------- 2. two rings joined

interface Joined {
  sugar: Double;
  /** What the two rings are, with the left one first, and what water makes of them. */
  from: string;
  gives: string;
}
export const DOUBLES: Readonly<Record<string, Joined>> = {
  tvisykra: {
    sugar: LACTOSE,
    from: 'β-D-galaktósa til vinstri og β-D-glúkósa til hægri',
    gives: 'galaktósi og glúkósi',
  },
  'tvisykra-2': {
    sugar: CELLOBIOSE,
    from: 'tveimur β-D-glúkósum',
    gives: 'tvær glúkósasameindir',
  },
  'tvisykra-3': {
    sugar: ISOMALTOSE,
    from: 'α-D-glúkósa til vinstri og β-D-glúkósa til hægri',
    gives: 'tvær glúkósasameindir',
  },
};
const ONE = molarMass('C₆H₁₂O₆');
const WATER = molarMass('H₂O');
const TWO = toDecimals(2 * ONE.value - WATER.value, 2);

function doubleTask(id: string): PaperTask {
  const { sugar, from, gives } = DOUBLES[id];
  const bond = bondName(sugar);
  const [form] = bond;
  const way = form === 'α' ? 'niður' : 'upp';
  const capital = sugar.name[0].toUpperCase() + sugar.name.slice(1);
  if (!canOpen(sugar)) throw new Error(`${sugar.name}: the answer says that it can open`);
  return {
    id,
    heading: 'Tengdu tvær sykrur',
    task: [
      `${capital} er tvísykra úr ${from}. Tengið á milli þeirra er {${bond}}-tengi.`,
      `Mólmassi einsykru með formúluna C₆H₁₂O₆ er {${ONE.text} g/mól} og mólmassi vatns {${WATER.text} g/mól}.`,
    ],
    parts: [
      'Teiknaðu tvísykruna og merktu tengið á milli hringanna.',
      `Skrifaðu sameindaformúluna og reiknaðu mólmassann.`,
      'Hvaða sameindir verða til þegar vatn klýfur tengið?',
      `Er ${sugar.name} afoxandi sykra? Rökstyddu svarið.`,
    ],
    solution: [
      `a) Teikningin er hér fyrir ofan. Tengið fer ${way} frá kolefni 1 í vinstri hringnum og að kolefni ${sugar.to} í þeim hægri.`,
      ...(sugar.to === 6
        ? ['Kolefni 6 er ekki í hringnum sjálfum. Það er í CH₂-hópnum sem stendur upp úr honum.']
        : []),
      'b) Ein vatnssameind losnar þegar tengið myndast. Formúlan er því {C₁₂H₂₂O₁₁}, en ekki C₁₂H₂₄O₁₂.',
      `{2 × ${ONE.text} − ${WATER.text} = ${TWO.text} g/mól}`,
      `c) Vatn bætist aftur við og úr verða ${gives}.`,
      'd) Já. Á kolefni 1 í hægri hringnum er enn OH-hópur. Sá hringur getur opnast og þá kemur aldehýðið í ljós, sem afoxar önnur efni.',
    ],
    checks: [
      { id: 'tengi', text: `Tengið fer ${way} frá kolefni 1 og að kolefni ${sugar.to}.` },
      { id: 'vatn', text: 'Ég dreg eina vatnssameind frá bæði í formúlunni og í mólmassanum.' },
      { id: 'klofnun', text: 'Einsykrurnar sem verða til eru nefndar.' },
      { id: 'afoxandi', text: 'Ég rökstyð með OH-hópnum á kolefni 1 í hægri hringnum.' },
    ],
  };
}

// ------------------------------------------------- 3. cotton and potato starch

const COTTON: PaperTask = {
  id: 'bomull',
  heading: 'Bómull og kartöflumjöl',
  task: [
    'Bómull er nærri hreinn sellulósi og kartöflumjöl er sterkja. Hvort tveggja er úr löngum glúkósakeðjum.',
    'Bómullarbolur þolir suðu í þvottavél. Kartöflumjöl drekkur í sig heitt vatn og þykkir sósuna.',
  ],
  parts: [
    'Hvaða tengi eru á milli glúkósanna í hvoru efni?',
    'Teiknaðu lögun keðjanna í hvoru efni.',
    'Útskýrðu með lögun keðjanna hvers vegna efnin hegða sér svona ólíkt í heitu vatni.',
    'Við fáum orku úr kartöflumjöli en ekki úr bómull. Hvers vegna?',
  ],
  solution: [
    'a) Í sellulósa eru {β-1,4}-tengi. Í sterkju eru {α-1,4}-tengi og í hluta hennar líka {α-1,6}-tengi þar sem keðjan greinist.',
    'b) Myndirnar eru hér fyrir ofan. Sellulósi er í beinum keðjum sem liggja hlið við hlið. Keðjurnar í sterkju vindast í gorm og sumar eru greinóttar.',
    'c) Beinu keðjurnar í sellulósa liggja þétt og mörg þúsund vetnistengi halda þeim saman. Vatn kemst ekki á milli þeirra. Gormar og greinar pakkast illa, svo að vatn kemst að OH-hópunum í sterkjunni og keðjurnar losna í sundur.',
    'd) Ensímin í okkur passa við α-tengi og kljúfa sterkjuna í glúkósa. Þau passa ekki við β-tengi, svo að sellulósinn fer ómeltur í gegn.',
  ],
  checks: [
    { id: 'tengi', text: 'α-tengi eru í sterkju og β-tengi í sellulósa.' },
    { id: 'logun', text: 'Sellulósi er teiknaður beinn en sterkja undin eða greinótt.' },
    { id: 'vetnistengi', text: 'Ég nefni vetnistengin á milli beinu keðjanna.' },
    { id: 'vatn', text: 'Ég útskýri hvers vegna vatn kemst að annarri keðjunni en ekki hinni.' },
    { id: 'ensim', text: 'Ég nefni að ensímin kljúfi aðeins aðra gerðina af tengjum.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  Object.keys(CHAINS).map(ringTask),
  Object.keys(DOUBLES).map(doubleTask),
  COTTON,
];
