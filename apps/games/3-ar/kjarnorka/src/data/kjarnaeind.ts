import type { PracticeItem } from '@shared/components';
import { formatScientific, printDecimal } from '@shared/utils';

import { energyOf, near } from '../engine/orka';
import { ENERGY_GIVEN, unitSlip } from './bindiorka';

/**
 * 2. Bindiorka á hverja kjarnaeind: why a heavy nucleus with much binding energy is still less
 * stable than iron. The total goes on growing with the nucleus, and the share of each part does not.
 */
export const KJARNAEIND_TITLE = '2. Bindiorka á hverja kjarnaeind';

const SI = { total: 3.79e-11, a: 28, z: 14 };
const SI_ANSWER = SI.total / SI.a;
const NE = { defect: 0.17246, a: 20, z: 10 };
const NE_ANSWER = energyOf(NE.defect) / NE.a;

/** The letters on the unnamed curve of `ferill`, by the nucleus each stands on. */
export const LETTERS = [
  { id: 'Li-7', letter: 'A' },
  { id: 'O-16', letter: 'B' },
  { id: 'Fe-56', letter: 'C' },
  { id: 'U-235', letter: 'D' },
] as const;

export const KJARNAEIND_ITEMS: readonly PracticeItem[] = [
  {
    id: 'kisill',
    kind: 'number',
    prompt: 'Hver er bindiorka kísils-28 á hverja kjarnaeind, í J?',
    given: `Í kjarnanum eru 14 róteindir og 14 nifteindir og bindiorka hans er {${formatScientific(SI.total, 3)} J}.`,
    tolerance: 0,
    fields: [{ label: 'E', unit: 'J', answer: SI_ANSWER, percent: 1, digits: 3, scientific: true }],
    slip: ([typed]) =>
      near(typed, SI.total / SI.z)
        ? 'Hér er deilt með 14. Kjarnaeindirnar eru bæði róteindirnar og nifteindirnar.'
        : near(typed, SI.total * SI.a)
          ? 'Hér er margfaldað með fjölda kjarnaeinda. Hve stór hluti kemur í hlut hverrar þeirra?'
          : near(typed, SI.total)
            ? 'Þetta er bindiorka alls kjarnans.'
            : 'Deildu bindiorku kjarnans með fjölda allra kjarnaeinda í honum.',
    worked: `{${formatScientific(SI.total, 3)} / ${SI.a}} = {${formatScientific(SI_ANSWER, 3)} J} á hverja kjarnaeind.`,
  },
  {
    id: 'ferill',
    kind: 'choice',
    prompt: 'Hver af kjörnunum fjórum á ferlinum er stöðugastur?',
    inOrder: true,
    options: [
      {
        id: 'A',
        text: 'A',
        why: 'Þessi kjarni er neðarlega. Er þá auðvelt eða erfitt að losa eindirnar úr honum?',
      },
      {
        id: 'B',
        text: 'B',
        why: 'Hér eru eindirnar vel bundnar, en er enginn kjarni ofar á ferlinum?',
      },
      {
        id: 'C',
        text: 'C',
        correct: true,
        why: 'Hér er ferillinn hæstur. Mesta orku þarf til að losa hverja kjarnaeind.',
      },
      {
        id: 'D',
        text: 'D',
        why: 'Þetta er þyngsti kjarninn, en hæðin á ferlinum segir til um stöðugleikann.',
      },
    ],
  },
  {
    id: 'samanburdur',
    kind: 'choice',
    prompt: 'Hvor kjarninn er stöðugri?',
    given:
      'Bindiorka þóríums-232 er {2,83 × 10⁻¹⁰ J} á kjarna.\nBindiorka sirkoníums-90 er {1,26 × 10⁻¹⁰ J} á kjarna.',
    options: [
      {
        id: 'th',
        text: 'Þóríum-232, því bindiorka kjarnans er meiri',
        why: 'Orkan skiptist á 232 kjarnaeindir. Hve mikið kemur í hlut hverrar?',
      },
      {
        id: 'zr',
        text: 'Sirkoníum-90, því bindiorka á kjarnaeind er meiri',
        correct: true,
        why: 'Hver kjarnaeind í sirkoníum-90 er bundin með {1,40 × 10⁻¹² J}, en í þóríum-232 með {1,22 × 10⁻¹² J}.',
      },
      {
        id: 'lett',
        text: 'Sirkoníum-90, því léttari kjarni er alltaf stöðugri',
        why: 'Vetni-2 er miklu léttara og það er laust bundið. Hvað þarf að bera saman?',
      },
    ],
  },
  {
    id: 'rod',
    kind: 'order',
    prompt: 'Raðaðu kjörnunum eftir bindiorku á hverja kjarnaeind.',
    hint: 'Massatalan er á lárétta ásnum.',
    first: 'þann lægsta',
    last: 'þann hæsta',
    things: ['U-238', 'H-2', 'Ni-62', 'He-4'],
    order: ['H-2', 'He-4', 'U-238', 'Ni-62'],
    slip: (order) => {
      const at = (name: string) => order.indexOf(name);
      if (at('U-238') === 3)
        return 'U-238 hefur mesta bindiorku á kjarna, en hér er hún á hverja kjarnaeind. Hve hátt er ferillinn við 238?';
      if (at('H-2') !== 0) return 'H-2 er lengst til vinstri á ferlinum. Hve hátt er hann þar?';
      if (at('He-4') > at('U-238'))
        return 'He-4 er hátt yfir nágrönnum sínum á ferlinum. Hvernig er það í samanburði við þyngstu kjarnana?';
      return 'Finndu massatölu hvers kjarna á lárétta ásnum og lestu hæðina á ferlinum þar.';
    },
    worked:
      'Í {10⁻¹² J} á hverja kjarnaeind: H-2 er með {0,18}, He-4 {1,13}, U-238 {1,21} og Ni-62 {1,41}.',
  },
  {
    id: 'helium',
    kind: 'choice',
    prompt: 'Helíum-4 er miklu ofar á ferlinum en kjarnarnir næst því. Hvað skýrir það best?',
    options: [
      {
        id: 'tofra',
        text: 'Róteindirnar eru tvær og nifteindirnar tvær og 2 er töfratala',
        correct: true,
        why: 'Kjarni með fyllt hvolf bæði róteinda og nifteinda er óvenju fast bundinn. Þess vegna fer líka heil alfaeind úr þungum kjarna.',
      },
      {
        id: 'edalgas',
        text: 'Helíum er eðalgas með fullt ysta hvolf rafeinda og hvarfast því ekki við önnur efni',
        why: 'Þetta skýrir hvers vegna helíum myndar ekki efnatengi. Eru rafeindirnar í kjarnanum?',
      },
      {
        id: 'jafnmargar',
        text: 'Róteindirnar og nifteindirnar eru jafnmargar í kjarnanum',
        why: 'Það er rétt, en það á líka við um vetni-2 og liþíum-6, sem eru mun neðar.',
      },
      {
        id: 'minnst',
        text: 'Kjarninn er sá minnsti sem til er',
        why: 'Kjarnar vetnis eru minni. Hvar er vetni-2 á ferlinum?',
      },
    ],
  },
  {
    id: 'neon',
    kind: 'number',
    prompt: 'Hver er bindiorka neons-20 á hverja kjarnaeind, í J?',
    given: `Massarýrð kjarnans er {${printDecimal(NE.defect, 5)} amu}.\n${ENERGY_GIVEN}`,
    tolerance: 0,
    fields: [{ label: 'E', unit: 'J', answer: NE_ANSWER, percent: 1, digits: 3, scientific: true }],
    slip: ([typed]) =>
      near(typed, energyOf(NE.defect))
        ? 'Þetta er bindiorka alls kjarnans. Hve margar kjarnaeindir skipta henni á milli sín?'
        : near(typed, energyOf(NE.defect) / NE.z)
          ? 'Hér er deilt með 10. Kjarnaeindirnar eru bæði róteindirnar og nifteindirnar.'
          : (unitSlip(typed, NE.defect, NE.a) ??
            unitSlip(typed, NE.defect) ??
            'Reiknaðu fyrst bindiorku kjarnans með {E = Δm · c²} og skiptu henni svo á kjarnaeindirnar.'),
    worked: `{E = ${formatScientific(energyOf(NE.defect), 3)} J} fyrir kjarnann og {${formatScientific(energyOf(NE.defect), 3)} / ${NE.a}} = {${formatScientific(NE_ANSWER, 3)} J} á hverja kjarnaeind.`,
  },
];
