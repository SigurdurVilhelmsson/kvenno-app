import type { PaperSlot, PaperTask } from '@shared/components/PaperTasks';
import { elementAt } from '@shared/data/periodic-table';
import { atomConfig, fullText, shorthand } from '@shared/engine/electrons';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The
 * atoms and the numbers are this game's own. Never take a task or a
 * number from a class test, which is confidential.
 */

export const SVIGRUM: PaperTask = {
  id: 'svigrum',
  heading: 'Rafeindirnar í fosfór',
  task: ['Fosfór, P, er frumefni 15.'],
  parts: [
    'Skrifaðu rafeindaskipan fosfórs, fyrst fulla og svo á þéttuðu formi.',
    'Teiknaðu svigrúmsmynd af ysta hvolfinu.',
    'Hve margar gildisrafeindir hefur atómið og hve margar þeirra eru óparaðar? Útskýrðu með reglu Hunds.',
  ],
  solution: [
    'a) Atómið hefur 15 rafeindir. {1s² 2s² 2p⁶} {3s² 3p³}. Summan er {2 + 2 + 6 + 2 + 3 = 15}.',
    'Neon er síðasta eðalgasið á undan fosfór og hefur 10 rafeindir: {[Ne] 3s² 3p³}.',
    'b) Myndin sýnir 3s með einu pari og 3p með einni rafeind í hverju svigrúmi.',
    'c) Gildisrafeindirnar eru fimm, tvær í 3s og þrjár í 3p. Þrjár eru óparaðar. Regla Hunds segir að rafeindir fari einar í jafn orkurík svigrúm, með sama spuna, áður en þær parast. Svigrúmin í 3p eru þrjú og rafeindirnar þrjár, svo engin þeirra parast.',
  ],
  checks: [
    { id: 'summa', text: 'Ég lagði veldisvísana saman og fékk 15.' },
    { id: 'edalgas', text: 'Þéttaða formið byrjar á eðalgasinu á undan frumefninu.' },
    { id: 'orvar', text: 'Örvarnar þrjár í 3p eru hver í sínu svigrúmi og vísa í sömu átt.' },
    { id: 'hund', text: 'Ég útskýrði með reglu Hunds hvers vegna rafeindirnar í 3p parast ekki.' },
  ],
};

/** n, l, mₗ, mₛ. Only the first can belong to an electron. */
export const SETS: string[][] = [
  ['A', '3', '2', '−1', '+½'],
  ['B', '2', '2', '0', '+½'],
  ['C', '4', '1', '−2', '−½'],
  ['D', '1', '0', '0', '0'],
];

export const SKAMMTATOLUR: PaperTask = {
  id: 'skammtatolur',
  heading: 'Hvaða skammtatölur eru leyfilegar?',
  task: ['Taflan sýnir fjögur sett af skammtatölum. Aðeins eitt þeirra getur átt við rafeind.'],
  parts: [
    'Finndu settin sem eru ómöguleg og útskýrðu hvers vegna.',
    'Í hvaða undirhvolfi er rafeindin í setti sem gengur upp?',
  ],
  solution: [
    'a) B er ómögulegt. Aukaskammtatalan l er frá 0 upp í {n − 1}. Þegar {n = 2} getur l aðeins verið 0 eða 1.',
    'C er ómögulegt. Segulskammtatalan mₗ er frá −l til +l. Þegar {l = 1} getur hún aðeins verið −1, 0 eða +1.',
    'D er ómögulegt. Spunaskammtatalan mₛ er annaðhvort +½ eða −½, aldrei 0.',
    'b) A gengur upp. Þar er {n = 3} og {l = 2}, og {l = 2} er d-undirhvolf. Rafeindin er í 3d.',
  ],
  checks: [
    { id: 'l', text: 'Ég bar l saman við n í hverju setti.' },
    { id: 'ml', text: 'Ég bar mₗ saman við l í hverju setti.' },
    { id: 'regla', text: 'Ég skrifaði regluna sem hvert ómögulegt sett brýtur.' },
    { id: 'undirhvolf', text: 'Ég þýddi l = 2 yfir í bókstafinn d.' },
  ],
};

export const JONIR: PaperTask = {
  id: 'jonir',
  heading: 'Hvers vegna Ca²⁺?',
  task: ['Kalsíum, Ca, er frumefni 20 og myndar jónina Ca²⁺.'],
  parts: [
    'Skrifaðu rafeindaskipan Ca og Ca²⁺.',
    'Útskýrðu hvers vegna kalsíum myndar Ca²⁺ en ekki Ca³⁺.',
    'Nefndu eina neikvæða jón með sömu rafeindaskipan og Ca²⁺ og sýndu að rafeindirnar eru jafn margar.',
  ],
  solution: [
    'a) Ca hefur 20 rafeindir: {[Ar] 4s²}. Ca²⁺ hefur 18 rafeindir: {[Ar]}, sem er {1s² 2s² 2p⁶} {3s² 3p⁶}.',
    'b) Rafeindirnar tvær í 4s eru yst og kjarninn heldur þeim lausast. Þegar þær eru farnar hefur jónin sömu rafeindaskipan og argon. Þriðja rafeindin kæmi úr 3p, úr hvolfi sem er nær kjarnanum og fullt eins og í eðalgasi. Það þarf miklu meiri orku til að fjarlægja hana.',
    'c) Til dæmis Cl⁻. Klór er frumefni 17 og {17 + 1 = 18}. S²⁻ er líka rétt svar: {16 + 2 = 18}.',
  ],
  checks: [
    { id: 'fjoldi', text: 'Rafeindafjöldinn passar við hleðsluna, 20 í atóminu og 18 í jóninni.' },
    { id: 'edalgas', text: 'Ég nefndi að Ca²⁺ hefur sömu rafeindaskipan og argon.' },
    { id: 'orka', text: 'Ég útskýrði hvers vegna þriðja rafeindin er erfiðari að fjarlægja.' },
    { id: 'jon', text: 'Ég sýndi með útreikningi að neikvæða jónin hefur 18 rafeindir.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [SVIGRUM, SKAMMTATOLUR, JONIR];

/** The number of electrons in words. */
const COUNT = ['', 'ein', 'tvær', 'þrjár', 'fjórar', 'fimm', 'sex', 'sjö'];

/**
 * In place of the quantum numbers for a student from the Year 1 list, whose course EFNA2AT02
 * teaches no such numbers but asks for whole and condensed configurations.
 */
const configTask = (id: string, main: number, metal: number): PaperTask => {
  const { name, group, period } = elementAt(main);
  const valence = group! - 10;
  return {
    id,
    heading: 'Full rafeindaskipan og þéttað form',
    task: [`Notaðu lotukerfið. Fyrst er það frumefni ${main}, ${name}.`],
    parts: [
      'Skrifaðu fulla rafeindaskipan atómsins.',
      'Skrifaðu hana líka á þéttuðu formi.',
      'Hve margar gildisrafeindir hefur atómið og í hvaða undirhvolfum eru þær?',
      `Frumefni ${metal} er ${elementAt(metal).name}. Skrifaðu rafeindaskipan þess á þéttuðu formi.`,
    ],
    solution: [
      `a) ${fullText(atomConfig(main))}`,
      `b) {${shorthand(atomConfig(main))}}`,
      `c) Gildisrafeindirnar eru ${COUNT[valence]}, tvær í {${period}s} og ${COUNT[valence - 2]} í {${period}p}. Rafeindirnar í {${period - 1}d} teljast ekki með, því það undirhvolf er fullt.`,
      `d) {${shorthand(atomConfig(metal))}}. Hér fyllist s-undirhvolfið á undan d-undirhvolfinu sem er einu hvolfi innar.`,
    ],
    checks: [
      { id: 'summa', text: `Ég lagði veldisvísana í a) saman og fékk ${main}.` },
      { id: 'edalgas', text: 'Þéttaða formið byrjar á eðalgasinu á undan frumefninu.' },
      {
        id: 'd',
        text: `Undirhvolfið ${period - 1}d er í skipaninni, einu hvolfi innar en ${period}s.`,
      },
      { id: 'gildi', text: 'Gildisrafeindirnar eru aðeins þær sem eru á ysta hvolfinu.' },
    ],
  };
};
const SKIPAN: readonly PaperTask[] = [
  configTask('skipan-1', 33, 28),
  configTask('skipan-2', 35, 23),
  configTask('skipan-3', 50, 40),
];
export const PAPER_TASKS_YEAR_1: readonly PaperSlot[] = [SKIPAN, SVIGRUM, JONIR];
