import { inVersions, type PracticeItem } from '@shared/components';

/**
 * 3. Klofnun og samruni: telling the two apart, balancing them, and reading from the curve which
 * way energy is released. The equations are checked by `isNuclearBalanced` in the tests.
 */
export const KLOFNUN_TITLE = '3. Klofnun og samruni';

export const FISSION = '²³⁵₉₂U + ¹₀n → ¹⁴¹₅₆Ba + ⁹²₃₆Kr + 3 ¹₀n';
export const FUSION = '²₁H + ³₁H → ⁴₂He + ¹₀n';

export const KLOFNUN_ITEMS: readonly PracticeItem[] = [
  {
    id: 'flokka',
    kind: 'choice',
    prompt: 'Hvaða jafna sýnir kjarnaklofnun?',
    options: [
      {
        id: 'alfa',
        text: '²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He',
        why: 'Hér fer lítil eind úr þungum kjarna, sem er næstum jafnþungur á eftir.',
      },
      {
        id: 'samruni',
        text: '²₁H + ³₁H → ⁴₂He + ¹₀n',
        why: 'Hér verður einn kjarni til úr tveimur léttum. Það er öfugt við klofnun.',
      },
      {
        id: 'klofnun',
        text: '²³⁹₉₄Pu + ¹₀n → ¹⁰⁰₄₀Zr + ¹³⁷₅₄Xe + 3 ¹₀n',
        correct: true,
        why: 'Þungur kjarni gleypir nifteind og klofnar í tvo meðalstóra kjarna og nokkrar nifteindir.',
      },
      {
        id: 'gleypir',
        text: '²³⁸₉₂U + ¹₀n → ²³⁹₉₂U',
        why: 'Kjarninn gleypir nifteind en helst í heilu lagi.',
      },
    ],
  },
  inVersions(
    'fjoldi',
    [
      { pair: '¹⁴⁰₅₅Cs + ⁹³₃₇Rb', masses: [140, 93], answer: 3 },
      { pair: '¹⁴⁰₅₄Xe + ⁹⁴₃₈Sr', masses: [140, 94], answer: 2 },
      { pair: '¹⁴²₅₆Ba + ⁹⁰₃₆Kr', masses: [142, 90], answer: 4 },
    ],
    ({ pair, masses: [one, other], answer }) => ({
      prompt: 'Hve margar nifteindir losna?',
      given: `²³⁵₉₂U + ¹₀n → ${pair} + ? ¹₀n`,
      tolerance: 0,
      fields: [{ label: 'Nifteindir', answer }],
      slip: ([typed]) =>
        typed === answer - 1
          ? 'Er nifteindin sem hitti úranið talin með vinstra megin?'
          : 'Leggðu saman efri tölurnar hvorum megin. Hve mikið vantar hægra megin?',
      worked: `Vinstra megin er {235 + 1 = 236} og hægra megin {${one} + ${other} = ${one + other}}. Þá vantar ${answer}.`,
    })
  ),
  {
    id: 'myndefni',
    kind: 'choice',
    prompt: 'Hvaða kjarna vantar í jöfnuna?',
    given: '²³⁵₉₂U + ¹₀n → ¹³⁵₅₃I + ? + 4 ¹₀n',
    options: [
      {
        id: 'y97',
        text: '⁹⁷₃₉Y',
        correct: true,
        why: 'Efri tölurnar: {236 = 135 + 97 + 4}. Neðri tölurnar: {92 = 53 + 39}.',
      },
      {
        id: 'y96',
        text: '⁹⁶₃₉Y',
        why: 'Neðri tölurnar stemma. Er nifteindin sem hitti úranið talin með?',
      },
      {
        id: 'y101',
        text: '¹⁰¹₃₉Y',
        why: 'Neðri tölurnar stemma. Hafa nifteindirnar sem losna massatölu?',
      },
      {
        id: 'nb97',
        text: '⁹⁷₄₁Nb',
        why: 'Efri tölurnar stemma. Leggðu saman neðri tölurnar hvorum megin.',
      },
    ],
  },
  {
    id: 'sol',
    kind: 'choice',
    prompt: 'Í sólinni renna tveir kjarnar helíums-3 saman. Hvaða eind losnar?',
    given: '³₂He + ³₂He → ⁴₂He + 2 ?',
    options: [
      {
        id: 'p',
        text: 'Róteind, ¹₁p',
        correct: true,
        why: 'Tvær róteindir gera {4 + 2 = 6} uppi og {2 + 2 = 4} niðri.',
      },
      {
        id: 'n',
        text: 'Nifteind, ¹₀n',
        why: 'Efri tölurnar stemma. Hver er hleðslan hvorum megin?',
      },
      {
        id: 'e',
        text: 'Jáeind, ⁰₊₁e',
        why: 'Neðri tölurnar stemma. Hve margar kjarnaeindir eru hvorum megin?',
      },
      {
        id: 'd',
        text: 'Vetni-2, ²₁H',
        why: 'Neðri tölurnar stemma. Leggðu saman efri tölurnar með tveimur slíkum kjörnum.',
      },
    ],
  },
  {
    id: 'losnar',
    kind: 'several',
    prompt: 'Í hvaða tilvikum losnar orka? Veldu öll sem við eiga.',
    options: [
      {
        id: 'o',
        text: 'Tveir kjarnar súrefnis-16 renna saman',
        correct: true,
        why: 'Myndefnið er nær toppi ferilsins.',
      },
      {
        id: 'pu',
        text: 'Plútóníum-239 klofnar í tvo meðalstóra kjarna',
        correct: true,
        why: 'Myndefnin eru ofar á ferlinum.',
      },
      {
        id: 'fe',
        text: 'Tveir kjarnar járns-56 renna saman',
        why: 'Járn-56 er nærri toppi ferilsins. Hvert liggur leiðin við samruna, upp eða niður?',
      },
      {
        id: 'ni',
        text: 'Nikkel-62 klofnar í tvo jafna hluta',
        why: 'Nikkel-62 er efst á ferlinum. Hvar eru þá kjarnar með massatöluna 31?',
      },
    ],
    missing:
      'Það vantar tilvik. Orka losnar þegar farið er upp ferilinn og það má gera frá báðum endum.',
    worked:
      'Súrefni-16 fer upp ferilinn við samruna og plútóníum-239 við klofnun. Frá járni og nikkeli liggur leiðin niður, svo þar þarf að leggja til orku.',
  },
  {
    id: 'stjarna',
    kind: 'choice',
    prompt:
      'Þung stjarna fær orku úr samruna þangað til miðja hennar er orðin að járni. Hvers vegna stöðvast samruninn þar?',
    options: [
      {
        id: 'toppur',
        text: 'Samruni járns gefur ekki orku heldur krefst hennar',
        correct: true,
        why: 'Járn er við topp ferilsins. Þyngri kjarnar eru lausar bundnir, svo samruninn tekur til sín orku.',
      },
      {
        id: 'segull',
        text: 'Járn er segulmagnað og ýtir kjörnunum í sundur í stjörnunni',
        why: 'Í stjörnu er of heitt til að járn sé segulmagnað og það breytir engu um kjarnana. Hvar er járn á ferlinum?',
      },
      {
        id: 'geislavirkt',
        text: 'Járn er geislavirkt og sundrast jafnóðum',
        why: 'Járn-56 er stöðugt og einn af fastast bundnu kjörnunum. Hvað segir það um næsta samruna?',
      },
      {
        id: 'fast',
        text: 'Járn er í föstu formi og kjarnarnir geta ekki hreyfst',
        why: 'Í miðju stjörnu eru milljarðar gráða og ekkert er í föstu formi.',
      },
    ],
  },
  {
    id: 'hiti',
    kind: 'choice',
    prompt: 'Samruni þarf milljónir gráða en klofnun úrans verður við stofuhita. Hvers vegna?',
    options: [
      {
        id: 'hledsla',
        text: 'Léttu kjarnarnir eru báðir jákvætt hlaðnir og hrinda hvor öðrum frá sér',
        correct: true,
        why: 'Þeir þurfa mikinn hraða til að ná saman. Nifteind er óhlaðin, svo ekkert hrindir henni frá úrankjarna.',
      },
      {
        id: 'binda',
        text: 'Samruni tekur til sín varma, en við klofnun losnar varmi',
        why: 'Orka losnar við hvort tveggja. Hvað hindrar kjarnana í að snertast?',
      },
      {
        id: 'nifteindir',
        text: 'Nifteindirnar sem koma samrunanum af stað þurfa að vera hraðar til að hitta kjarnana',
        why: 'Engin nifteind þarf að hitta kjarnana í samruna. Hvað rekst þá saman?',
      },
      {
        id: 'brada',
        text: 'Eldsneytið er fast efni sem þarf að bráðna',
        why: 'Eldsneytið er vetni, sem er gas við stofuhita.',
      },
    ],
  },
  {
    id: 'munur',
    kind: 'choice',
    prompt: 'Hvað á við um klofnun úrans-235 en ekki um samruna vetnis?',
    options: [
      {
        id: 'nifteind',
        text: 'Ein nifteind kemur henni af stað',
        correct: true,
        why: 'Klofnunin gefur svo af sér nýjar nifteindir og þess vegna getur orðið keðjuhvarf.',
      },
      {
        id: 'orka',
        text: 'Orka losnar við hvarfið',
        why: 'Sólin skín vegna samruna. Losnar þá orka við hann?',
      },
      {
        id: 'massi',
        text: 'Massinn er minni á eftir en á undan',
        why: 'Massi minnkar í hvert sinn sem orka losnar.',
      },
      {
        id: 'kjarnar',
        text: 'Kjarnar annarra frumefna verða til',
        why: 'Hvaða frumefni verður til þegar vetniskjarnar renna saman?',
      },
    ],
  },
];
