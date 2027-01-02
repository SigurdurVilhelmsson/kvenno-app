import { inVersions, type PracticeItem } from '@shared/components';
import { FARADAY, constantOf, potentialFromConstant } from '@shared/engine/cell';
import { E, givenE, reads } from '@shared/engine/potentials';
import { formatScientific, printDecimal } from '@shared/utils';

import { cellOf, ecell2, nOf, type HalfId, type TwoHalves } from '../engine/ker';

/**
 * 4. Kerspenna, ΔG° og K: three ways of saying how far a reaction goes, each worked out from the
 * others. Every key follows from the two decimals printed with the task.
 */
export const KERSPENNA_TITLE = '4. Kerspenna, ΔG° og K';

const near = (typed: number, value: number, by = 0.011) => Math.abs(typed - value) <= by;
/** ΔG° in kJ from the voltage as printed. */
const energy = (volt: number, n: number) => (-n * FARADAY * volt) / 1000;

/** A potential inside a sum, without its unit: `−0,26`. */
const two = (value: number) => printDecimal(value, 2);

export const KERSPENNA_ITEMS: readonly PracticeItem[] = [
  inVersions(
    'ni-ag',
    [
      { anode: 'Ni', cathode: 'Ag', of: 'nikkeli og silfri', higher: 'Silfur' },
      { anode: 'Fe', cathode: 'Cu', of: 'járni og kopar', higher: 'Kopar' },
      { anode: 'Pb', cathode: 'Ag', of: 'blýi og silfri', higher: 'Silfur' },
    ],
    ({ of, higher, ...halves }: TwoHalves & { of: string; higher: string }) => {
      const answer = ecell2(halves);
      const { anode, cathode } = cellOf(halves);
      return {
        prompt: `Hver er staðalkerspenna galvaníkers úr ${of}?`,
        given: givenE(anode, cathode),
        hint: 'Finndu fyrst hvort raftroðið er katóða.',
        tolerance: 0.02,
        fields: [{ label: 'E°cell', unit: 'V', answer, signed: true, digits: 2 }],
        slip: ([typed]) => {
          if (near(typed, -answer))
            return 'Talan er rétt en formerkið ekki. Spenna galvaníkers er jákvæð, svo hvort raftroðið er katóðan?';
          if (near(typed, E(cathode) + E(anode)))
            return 'Hér eru gildin lögð saman. Kerspenna er munur á þeim, svo gættu að mínusmerkinu.';
          return 'Dragðu E° anóðunnar frá E° katóðunnar og gættu að mínusmerkinu.';
        },
        worked: `${higher} hefur hærra E° og er katóða: {${two(E(cathode))} − (${two(E(anode))}) = ${reads(answer)}}.`,
      };
    }
  ),
  inVersions(
    'al-ag',
    [
      { anode: 'Al', ion: 'Al³⁺', times: 3, words: 'þremur' },
      { anode: 'Mg', ion: 'Mg²⁺', times: 2, words: 'tveimur' },
      { anode: 'Fe', ion: 'Fe²⁺', times: 2, words: 'tveimur' },
    ],
    ({
      anode,
      ion,
      times,
      words,
    }: {
      anode: HalfId;
      ion: string;
      times: number;
      words: string;
    }) => {
      const halves: TwoHalves = { anode, cathode: 'Ag' };
      const answer = ecell2(halves);
      const metal = cellOf(halves).anode;
      return {
        prompt: 'Hver er staðalkerspennan?',
        given: `${anode} + ${times}Ag⁺ → ${ion} + ${times}Ag\n${givenE(metal, 'Ag+/Ag')}`,
        hint: 'Hvort efnið tekur við rafeindum í jöfnunni?',
        tolerance: 0.02,
        fields: [{ label: 'E°cell', unit: 'V', answer, signed: true, digits: 2 }],
        slip: ([typed]) => {
          if (near(typed, times * E('Ag+/Ag') - E(metal)))
            return `Hér er E° silfurs margfaldað með ${words}. Breytist spenna þegar hálfhvarf er margfaldað?`;
          if (near(typed, E('Ag+/Ag') + E(metal)))
            return 'Hér eru gildin lögð saman. Kerspenna er munur á þeim, svo gættu að mínusmerkinu.';
          return 'Dragðu E° efnisins sem oxast frá E° efnisins sem afoxast.';
        },
        worked: `Ag⁺ afoxast og ${anode} oxast: {0,80 − (${two(E(metal))}) = ${reads(answer)}}. Stuðullinn ${times} breytir engu um spennuna.`,
      };
    }
  ),
  inVersions(
    'n',
    [
      {
        equation: '2Al + 3Cu²⁺ → 2Al³⁺ + 3Cu',
        lost: 3,
        gained: 2,
        n: 6,
        metal: 'ál',
        ion: 'Cu²⁺',
        hint: 'Hve mörgum rafeindum tapar hvert álatóm og hve mörg eru þau?',
        worked:
          'Tvö álatóm missa þrjár rafeindir hvort, {2 · 3 = 6} og þrjár Cu²⁺ taka við tveimur hver.',
      },
      {
        equation: 'Al + 3Ag⁺ → Al³⁺ + 3Ag',
        lost: 3,
        gained: 1,
        n: 3,
        metal: 'ál',
        ion: 'Ag⁺',
        hint: 'Hve mörgum rafeindum tapar álatómið og hve margar taka silfurjónirnar?',
        worked: 'Eitt álatóm missir þrjár rafeindir og þrjár Ag⁺ taka við einni hver, {3 · 1 = 3}.',
      },
      {
        equation: 'Zn + 2Fe³⁺ → Zn²⁺ + 2Fe²⁺',
        lost: 2,
        gained: 1,
        n: 2,
        metal: 'sink',
        ion: 'Fe³⁺',
        hint: 'Hve mörgum rafeindum tapar sinkatómið og hve margar taka járnjónirnar?',
        worked:
          'Eitt sinkatóm missir tvær rafeindir og tvær Fe³⁺ taka við einni hvor, {2 · 1 = 2}.',
      },
    ],
    ({ equation, lost, gained, n, metal, ion, hint, worked }) => ({
      prompt: 'Hvað er n í þessu hvarfi?',
      given: `${equation}\nn er fjöldi móla af rafeindum sem flytjast í hvarfinu eins og það er skrifað.`,
      hint,
      tolerance: 0,
      fields: [{ label: 'n', answer: n }],
      slip: ([typed]) =>
        typed === lost || typed === gained
          ? 'Þetta er fjöldi rafeinda hjá einu atómi eða einni jón. Taktu stuðlana með.'
          : typed === 2 * n
            ? 'Hver rafeind er hér talin tvisvar, bæði þegar hún losnar og þegar tekið er við henni.'
            : typed === lost + gained
              ? `Rafeindirnar sem ${metal} missir eru þær sömu og ${ion} tekur við. Þær eru ekki lagðar saman.`
              : 'Teldu rafeindirnar öðrum megin: fjölda atóma sinnum rafeindir á hvert.',
      worked,
    })
  ),
  inVersions(
    'dg',
    [
      {
        anode: 'Zn',
        cathode: 'Ni',
        equation: 'Zn + Ni²⁺ → Zn²⁺ + Ni',
        count: 'Tvær',
        joules: '96 485',
      },
      {
        anode: 'Ni',
        cathode: 'Cu',
        equation: 'Ni + Cu²⁺ → Ni²⁺ + Cu',
        count: 'Tvær',
        joules: '115 782',
      },
      {
        anode: 'Al',
        cathode: 'Ag',
        equation: 'Al + 3Ag⁺ → Al³⁺ + 3Ag',
        count: 'Þrjár',
        joules: '712 059',
      },
    ],
    ({
      equation,
      count,
      joules,
      ...halves
    }: TwoHalves & Record<'equation' | 'count' | 'joules', string>) => {
      const volt = ecell2(halves);
      const n = nOf(halves);
      const answer = energy(volt, n);
      return {
        prompt: 'Reiknaðu ΔG° fyrir hvarfið í kílójúlum.',
        given: `${equation}\nE°cell er {${reads(volt)}} og {F = 96 485 C/mól}.`,
        hint: 'Spenna sinnum hleðsla er orka: {1 V · 1 C = 1 J}.',
        tolerance: 0,
        fields: [{ label: 'ΔG°', unit: 'kJ', answer, percent: 1, signed: true, digits: 0 }],
        slip: ([typed]) => {
          const is = (value: number) => near(typed, value, Math.abs(value) / 100);
          if (is(-answer)) return 'Talan er rétt en formerkið ekki. Er hvarfið sjálfgengt?';
          if (is(answer / n)) return 'Hér vantar fjölda rafeindanna sem flytjast.';
          if (is(answer * 1000)) return 'Þetta er í júlum. Spurt er um kílójúl.';
          return 'Notaðu {ΔG° = −nFE°cell}. Hvað er n í þessu hvarfi?';
        },
        worked: `${count} rafeindir flytjast: {−${n} · 96 485 · ${printDecimal(volt, 2)} = −${joules} J} eða {${printDecimal(answer, 0)} kJ}.`,
      };
    }
  ),
  inVersions(
    'k-ni-sn',
    [
      { anode: 'Ni', cathode: 'Sn' },
      { anode: 'Fe', cathode: 'Ni' },
      { anode: 'Ni', cathode: 'Pb' },
    ],
    (halves: TwoHalves) => {
      const { anode, cathode } = halves;
      const volt = ecell2(halves);
      const answer = constantOf(volt, 2);
      return {
        prompt: 'Hver er jafnvægisfasti hvarfsins við {25 °C}?',
        given: `${anode} + ${cathode}²⁺ → ${anode}²⁺ + ${cathode}\nE°cell er {${reads(volt)}}.`,
        hint: 'Finndu fyrst n og svo log K.',
        tolerance: 0,
        fields: [{ label: 'K', answer, percent: 15, scientific: true, digits: 2 }],
        slip: ([typed]) => {
          const root = Math.sqrt(answer);
          if (near(typed, root, root * 0.15)) return 'Hér vantar n. Hve margar rafeindir flytjast?';
          if (typed < 1) return 'E°cell er jákvæð. Hvort er K þá stærri eða minni en 1?';
          if (near(typed, Math.log10(answer), 0.1)) return 'Þetta er log K. Hver er þá K?';
          return 'Settu n og E°cell inn í {log K = nE°cell / 0,0592 V}.';
        },
        worked: `Tvær rafeindir flytjast: {log K = 2 · ${printDecimal(volt, 2)} / 0,0592 = ${printDecimal(Math.log10(answer), 2)}}, svo {K = ${formatScientific(answer)}}.`,
      };
    }
  ),
  inVersions(
    'k-ag-fe',
    [
      {
        anode: 'Fe3',
        cathode: 'Ag',
        equation: 'Ag⁺ + Fe²⁺ → Ag + Fe³⁺',
        sum: '0,80 − 0,77 = 0,03 V',
        count: 'ein rafeind flyst',
        log: '0,03 / 0,0592 = 0,51',
        left: 'öllum efnunum',
      },
      {
        anode: 'Sn',
        cathode: 'Pb',
        equation: 'Pb²⁺ + Sn → Pb + Sn²⁺',
        sum: '−0,13 − (−0,14) = 0,01 V',
        count: 'tvær rafeindir flytjast',
        log: '2 · 0,01 / 0,0592 = 0,34',
        left: 'báðum jónunum',
      },
    ],
    ({
      equation,
      sum,
      count,
      log,
      left,
      ...halves
    }: TwoHalves & Record<'equation' | 'sum' | 'count' | 'log' | 'left', string>) => {
      const n = nOf(halves);
      const answer = constantOf(ecell2(halves), n);
      const wrongCount = n === 1 ? answer ** 2 : Math.sqrt(answer);
      const { anode, cathode } = cellOf(halves);
      return {
        prompt: 'Hver er jafnvægisfasti hvarfsins við {25 °C}?',
        given: `${equation}\n${givenE(cathode, anode)}`,
        hint: 'Hér er E° beggja hálfhvarfa nær það sama. Hvað segir það um K?',
        tolerance: 0,
        fields: [{ label: 'K', answer, percent: 10, digits: 1 }],
        slip: ([typed]) => {
          if (near(typed, 1 / answer, 0.04)) return 'Hér er dregið öfugt frá. Hvort efnið afoxast?';
          if (near(typed, wrongCount, wrongCount / 10))
            return 'Hve margar rafeindir flytjast í þessari jöfnu?';
          if (near(typed, Math.log10(answer), 0.02)) return 'Þetta er log K. Hver er þá K?';
          return 'Reiknaðu fyrst E°cell og settu hana inn í {log K = nE°cell / 0,0592 V}.';
        },
        worked: `E°cell er {${sum}} og ${count}: {log K = ${log}}, svo {K = ${printDecimal(answer, 1)}}. Við jafnvægi er því mikið eftir af ${left}.`,
      };
    }
  ),
  inVersions(
    'othekktur',
    [
      { reading: 0.74, metal: 'kadmíum' },
      { reading: 0.62, metal: 'kóbalt' },
      { reading: 1.08, metal: 'króm' },
    ],
    ({ reading, metal }) => {
      const answer = Math.round((E('Cu2+/Cu') - reading) * 100) / 100;
      return {
        prompt: 'Hvert er E° fyrir óþekkta málminn?',
        given: `Málmurinn er anóða í keri með kopar og spennan er {${reads(reading)}} við staðalaðstæður.\n${givenE('Cu2+/Cu')}`,
        hint: 'Málmurinn er anóða. Hvort er E° hans hærra eða lægra en E° kopars?',
        tolerance: 0.02,
        fields: [{ label: 'E°', unit: 'V', answer, signed: true, digits: 2 }],
        slip: ([typed]) => {
          if (near(typed, -answer))
            return 'Talan er rétt en formerkið ekki. Er E° anóðunnar hærra eða lægra en E° katóðunnar?';
          if (near(typed, reading + E('Cu2+/Cu')))
            return 'Þetta væri rétt ef málmurinn væri katóða.';
          return 'Settu það sem þú veist inn í {E°cell = E°katóða − E°anóða}.';
        },
        worked: `{${two(reading)} = 0,34 − E°}, svo E° er {0,34 − ${two(reading)} = ${reads(answer)}}. Það passar við ${metal}.`,
      };
    }
  ),
  inVersions(
    'e-af-k',
    [
      { power: '¹⁰', log: 10, n: 2, count: 'Tvær' },
      { power: '¹⁵', log: 15, n: 2, count: 'Tvær' },
      { power: '²⁵', log: 25, n: 3, count: 'Þrjár' },
    ],
    ({ power, log, n, count }) => {
      const answer = potentialFromConstant(10 ** log, n);
      return {
        prompt: `Hver er staðalkerspennan ef K er {1,0 × 10${power}} við {25 °C}?`,
        given: `${count} rafeindir flytjast í hvarfinu.`,
        hint: 'Hver er log K?',
        tolerance: 0.01,
        fields: [{ label: 'E°cell', unit: 'V', answer, signed: true, digits: 2 }],
        slip: ([typed]) =>
          near(typed, potentialFromConstant(10 ** log, 1), 0.02)
            ? 'Hér vantar n. Hve margar rafeindir flytjast?'
            : typed < 0
              ? 'K er miklu stærri en 1. Hvort er E°cell þá jákvæð eða neikvæð?'
              : 'Settu log K og n inn í {E°cell = (0,0592 V / n) · log K}.',
        worked: `Log K er ${log}: {0,0592 / ${n} · ${log} = ${reads(answer)}}. Svona lítil spenna nægir til að hvarfið gangi nær alveg til enda.`,
      };
    }
  ),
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
