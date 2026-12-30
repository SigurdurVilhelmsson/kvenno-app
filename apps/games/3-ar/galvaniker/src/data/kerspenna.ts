import type { PracticeItem } from '@shared/components';
import { FARADAY, constantOf, potentialFromConstant } from '@shared/engine/cell';
import { E, givenE } from '@shared/engine/potentials';

import { ecell2, nOf, type TwoHalves } from '../engine/ker';

/**
 * 4. Kerspenna, ΔG° og K: three ways of saying how far a reaction goes, each worked out from the
 * others. Every key follows from the two decimals printed with the task.
 */
export const KERSPENNA_TITLE = '4. Kerspenna, ΔG° og K';

const near = (typed: number, value: number, by = 0.011) => Math.abs(typed - value) <= by;
/** ΔG° in kJ from the voltage as printed. */
const energy = (volt: number, n: number) => (-n * FARADAY * volt) / 1000;

const NI_AG: TwoHalves = { anode: 'Ni', cathode: 'Ag' };
const AL_AG: TwoHalves = { anode: 'Al', cathode: 'Ag' };
const AL_CU: TwoHalves = { anode: 'Al', cathode: 'Cu' };
const ZN_NI: TwoHalves = { anode: 'Zn', cathode: 'Ni' };
const NI_SN: TwoHalves = { anode: 'Ni', cathode: 'Sn' };
const FE_AG: TwoHalves = { anode: 'Fe3', cathode: 'Ag' };

const K_NI_SN = constantOf(ecell2(NI_SN), nOf(NI_SN));
const K_FE_AG = constantOf(ecell2(FE_AG), nOf(FE_AG));
/** What the meter reads with the unknown metal against kopar. */
const UNKNOWN_READING = 0.74;
const K_GIVEN = 1e10;

export const KERSPENNA_ITEMS: readonly PracticeItem[] = [
  {
    id: 'ni-ag',
    kind: 'number',
    prompt: 'Hver er staðalkerspenna galvaníkers úr nikkeli og silfri?',
    given: givenE('Ni2+/Ni', 'Ag+/Ag'),
    hint: 'Finndu fyrst hvort raftroðið er katóða.',
    tolerance: 0.02,
    fields: [{ label: 'E°cell', unit: 'V', answer: ecell2(NI_AG), signed: true, digits: 2 }],
    slip: ([typed]) => {
      if (near(typed, -ecell2(NI_AG)))
        return 'Talan er rétt en formerkið ekki. Spenna galvaníkers er jákvæð, svo hvort raftroðið er katóðan?';
      if (near(typed, E('Ag+/Ag') + E('Ni2+/Ni')))
        return 'Hér eru gildin lögð saman. Kerspenna er munur á þeim, svo gættu að mínusmerkinu.';
      return 'Dragðu E° anóðunnar frá E° katóðunnar og gættu að mínusmerkinu.';
    },
    worked: 'Silfur hefur hærra E° og er katóða: {0,80 − (−0,26) = 1,06 V}.',
  },
  {
    id: 'al-ag',
    kind: 'number',
    prompt: 'Hver er staðalkerspennan?',
    given: `Al + 3Ag⁺ → Al³⁺ + 3Ag\n${givenE('Al3+/Al', 'Ag+/Ag')}`,
    hint: 'Hvort efnið tekur við rafeindum í jöfnunni?',
    tolerance: 0.02,
    fields: [{ label: 'E°cell', unit: 'V', answer: ecell2(AL_AG), signed: true, digits: 2 }],
    slip: ([typed]) => {
      if (near(typed, 3 * E('Ag+/Ag') - E('Al3+/Al')))
        return 'Hér er E° silfurs margfaldað með þremur. Breytist spenna þegar hálfhvarf er margfaldað?';
      if (near(typed, E('Ag+/Ag') + E('Al3+/Al')))
        return 'Hér eru gildin lögð saman. Kerspenna er munur á þeim, svo gættu að mínusmerkinu.';
      return 'Dragðu E° efnisins sem oxast frá E° efnisins sem afoxast.';
    },
    worked:
      'Ag⁺ afoxast og Al oxast: {0,80 − (−1,66) = 2,46 V}. Stuðullinn 3 breytir engu um spennuna.',
  },
  {
    id: 'n',
    kind: 'number',
    prompt: 'Hvað er n í þessu hvarfi?',
    given:
      '2Al + 3Cu²⁺ → 2Al³⁺ + 3Cu\nn er fjöldi móla af rafeindum sem flytjast í hvarfinu eins og það er skrifað.',
    hint: 'Hve mörgum rafeindum tapar hvert álatóm og hve mörg eru þau?',
    tolerance: 0,
    fields: [{ label: 'n', answer: nOf(AL_CU) }],
    slip: ([typed]) =>
      typed === 3 || typed === 2
        ? 'Þetta er fjöldi rafeinda hjá einu atómi eða einni jón. Taktu stuðlana með.'
        : typed === 5
          ? 'Rafeindirnar sem ál missir eru þær sömu og Cu²⁺ tekur við. Þær eru ekki lagðar saman.'
          : typed === 12
            ? 'Hver rafeind er hér talin tvisvar, bæði þegar hún losnar og þegar tekið er við henni.'
            : 'Teldu rafeindirnar öðrum megin: fjölda atóma sinnum rafeindir á hvert.',
    worked:
      'Tvö álatóm missa þrjár rafeindir hvort, {2 · 3 = 6} og þrjár Cu²⁺ taka við tveimur hver.',
  },
  {
    id: 'dg',
    kind: 'number',
    prompt: 'Reiknaðu ΔG° fyrir hvarfið í kílójúlum.',
    given: 'Zn + Ni²⁺ → Zn²⁺ + Ni\nE°cell er {0,50 V} og {F = 96 485 C/mól}.',
    hint: 'Spenna sinnum hleðsla er orka: {1 V · 1 C = 1 J}.',
    tolerance: 0,
    fields: [
      {
        label: 'ΔG°',
        unit: 'kJ',
        answer: energy(ecell2(ZN_NI), nOf(ZN_NI)),
        percent: 1,
        signed: true,
        digits: 1,
      },
    ],
    slip: ([typed]) => {
      const right = energy(ecell2(ZN_NI), nOf(ZN_NI));
      const is = (value: number) => near(typed, value, Math.abs(value) / 100);
      if (is(-right)) return 'Talan er rétt en formerkið ekki. Er hvarfið sjálfgengt?';
      if (is(right / 2)) return 'Hér vantar fjölda rafeindanna sem flytjast.';
      if (is(right * 1000)) return 'Þetta er í júlum. Spurt er um kílójúl.';
      return 'Notaðu {ΔG° = −nFE°cell}. Hvað er n í þessu hvarfi?';
    },
    worked: 'Tvær rafeindir flytjast: {−2 · 96 485 · 0,50 = −96 485 J} eða {−96,5 kJ}.',
  },
  {
    id: 'k-ni-sn',
    kind: 'number',
    prompt: 'Hver er jafnvægisfasti hvarfsins við {25 °C}?',
    given: 'Ni + Sn²⁺ → Ni²⁺ + Sn\nE°cell er {0,12 V}.',
    hint: 'Finndu fyrst n og svo log K.',
    tolerance: 0,
    fields: [{ label: 'K', answer: K_NI_SN, percent: 15, scientific: true, digits: 2 }],
    slip: ([typed]) => {
      const root = Math.sqrt(K_NI_SN);
      if (near(typed, root, root * 0.15)) return 'Hér vantar n. Hve margar rafeindir flytjast?';
      if (typed < 1) return 'E°cell er jákvæð. Hvort er K þá stærri eða minni en 1?';
      if (near(typed, Math.log10(K_NI_SN), 0.1)) return 'Þetta er log K. Hver er þá K?';
      return 'Settu n og E°cell inn í {log K = nE°cell / 0,0592 V}.';
    },
    worked: 'Tvær rafeindir flytjast: {log K = 2 · 0,12 / 0,0592 = 4,05}, svo {K = 1,1 × 10⁴}.',
  },
  {
    id: 'k-ag-fe',
    kind: 'number',
    prompt: 'Hver er jafnvægisfasti hvarfsins við {25 °C}?',
    given: `Ag⁺ + Fe²⁺ → Ag + Fe³⁺\n${givenE('Ag+/Ag', 'Fe3+/Fe2+')}`,
    hint: 'Hér er E° beggja hálfhvarfa nær það sama. Hvað segir það um K?',
    tolerance: 0,
    fields: [{ label: 'K', answer: K_FE_AG, percent: 10, digits: 1 }],
    slip: ([typed]) => {
      if (near(typed, 1 / K_FE_AG, 0.04)) return 'Hér er dregið öfugt frá. Hvort efnið afoxast?';
      if (near(typed, K_FE_AG ** 2, 1)) return 'Hve margar rafeindir flytjast í þessari jöfnu?';
      if (near(typed, Math.log10(K_FE_AG), 0.02)) return 'Þetta er log K. Hver er þá K?';
      return 'Reiknaðu fyrst E°cell og settu hana inn í {log K = nE°cell / 0,0592 V}.';
    },
    worked:
      'E°cell er {0,80 − 0,77 = 0,03 V} og ein rafeind flyst: {log K = 0,03 / 0,0592 = 0,51}, svo {K = 3,2}. Við jafnvægi er því mikið eftir af öllum efnunum.',
  },
  {
    id: 'othekktur',
    kind: 'number',
    prompt: 'Hvert er E° fyrir óþekkta málminn?',
    given: `Málmurinn er anóða í keri með kopar og spennan er {0,74 V} við staðalaðstæður.\n${givenE('Cu2+/Cu')}`,
    hint: 'Málmurinn er anóða. Hvort er E° hans hærra eða lægra en E° kopars?',
    tolerance: 0.02,
    fields: [
      {
        label: 'E°',
        unit: 'V',
        answer: Math.round((E('Cu2+/Cu') - UNKNOWN_READING) * 100) / 100,
        signed: true,
        digits: 2,
      },
    ],
    slip: ([typed]) => {
      if (near(typed, UNKNOWN_READING - E('Cu2+/Cu')))
        return 'Talan er rétt en formerkið ekki. Er E° anóðunnar hærra eða lægra en E° katóðunnar?';
      if (near(typed, UNKNOWN_READING + E('Cu2+/Cu')))
        return 'Þetta væri rétt ef málmurinn væri katóða.';
      return 'Settu það sem þú veist inn í {E°cell = E°katóða − E°anóða}.';
    },
    worked: '{0,74 = 0,34 − E°}, svo E° er {0,34 − 0,74 = −0,40 V}. Það passar við kadmíum.',
  },
  {
    id: 'e-af-k',
    kind: 'number',
    prompt: 'Hver er staðalkerspennan ef K er {1,0 × 10¹⁰} við {25 °C}?',
    given: 'Tvær rafeindir flytjast í hvarfinu.',
    hint: 'Hver er log K?',
    tolerance: 0.01,
    fields: [
      {
        label: 'E°cell',
        unit: 'V',
        answer: potentialFromConstant(K_GIVEN, 2),
        signed: true,
        digits: 2,
      },
    ],
    slip: ([typed]) =>
      near(typed, potentialFromConstant(K_GIVEN, 1), 0.02)
        ? 'Hér vantar n. Hve margar rafeindir flytjast?'
        : typed < 0
          ? 'K er miklu stærri en 1. Hvort er E°cell þá jákvæð eða neikvæð?'
          : 'Settu log K og n inn í {E°cell = (0,0592 V / n) · log K}.',
    worked:
      'Log K er 10: {0,0592 / 2 · 10 = 0,30 V}. Svona lítil spenna nægir til að hvarfið gangi nær alveg til enda.',
  },
  {
    id: 'formerki',
    kind: 'choice',
    prompt: 'Reiknað er að E° hvarfs sé {−0,20 V}. Hvað segir það um ΔG° og K?',
    options: [
      {
        id: 'rett',
        text: 'ΔG° er jákvætt og K er minni en 1',
        correct: true,
        why: 'Hvarfið er ekki sjálfgengt við staðalaðstæður. Bakhvarfið er það, með E° upp á {+0,20 V}.',
      },
      {
        id: 'dg',
        text: 'ΔG° er neikvætt og K er minni en 1',
        why: 'Skoðaðu formerkin í {ΔG° = −nFE°}. Hvað verður um tvo mínusa?',
      },
      {
        id: 'k-neikvaed',
        text: 'ΔG° er jákvætt og K er neikvæður',
        why: 'Log K er neikvæður, en getur K sjálfur verið það? Hvað er 10 í neikvæðu veldi?',
      },
      {
        id: 'ofugt',
        text: 'ΔG° er neikvætt og K er stærri en 1',
        why: 'Það á við um sjálfgengt hvarf. Hvert er formerki E° í því?',
      },
    ],
  },
];
