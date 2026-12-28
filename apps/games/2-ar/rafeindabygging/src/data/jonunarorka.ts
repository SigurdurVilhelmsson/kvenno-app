import { formatDecimal } from '@shared/utils';

/**
 * Kanna: six predictions on ionisation energies, asked before part 1 names quantum numbers.
 * The game used to open on the rules for filling shells and subshells; this is the evidence
 * that there are shells and subshells to fill. The numbers and the words are the school's
 * book's (Efnafræði 2e, kafli 6, „Lotubundnar breytingar á eiginleikum frumefna“, m68735).
 *
 * Nothing here is counted. Every kJ/mól value a step prints is read from the two tables
 * below, and what a sentence says in words (which electron the jump comes at, which
 * elements dip) is held to the tables by `jonunarorka.test.ts`.
 */

export interface Successive {
  z: number;
  symbol: string;
  /** IE₁, IE₂, … in kJ/mól. */
  kJ: readonly number[];
}

/**
 * Three rows of the book's table „Síðari jónunarorka fyrir valin frumefni (kJ/mól)“, as
 * printed. Its other three rows (Sc, Ga, Ge) are left out: the step up after the valence
 * electrons is the largest by difference in each, but not by ratio in Ga and Ge, so a
 * student reading bars could fairly pick another place.
 */
export const SUCCESSIVE = {
  K: { z: 19, symbol: 'K', kJ: [418.8, 3051.8, 4419.6, 5876.9, 7975.5, 9590.6, 11343] },
  Ca: { z: 20, symbol: 'Ca', kJ: [589.8, 1145.4, 4912.4, 6490.6, 8153.0, 10495.7, 12272.9] },
  As: { z: 33, symbol: 'As', kJ: [944.5, 1793.6, 2735.5, 4836.8, 6042.9, 12311.5] },
} as const satisfies Record<string, Successive>;

export interface FirstEnergy {
  z: number;
  symbol: string;
  /** Fyrsta jónunarorka, kJ/mól, to the nearest ten as the book's figure prints it. */
  kJ: number;
}

/**
 * Elements 1 to 20 from the book's figure „Fyrsta jónunarorka nokkurra frumefna (kJ á mól)“,
 * which rounds to tens. It prints kalíum as 420 where the table above has 418,8: one
 * quantity at two precisions, so the two are never shown on one screen.
 */
export const FIRST_ENERGIES: readonly FirstEnergy[] = [
  { z: 1, symbol: 'H', kJ: 1310 },
  { z: 2, symbol: 'He', kJ: 2370 },
  { z: 3, symbol: 'Li', kJ: 520 },
  { z: 4, symbol: 'Be', kJ: 900 },
  { z: 5, symbol: 'B', kJ: 800 },
  { z: 6, symbol: 'C', kJ: 1090 },
  { z: 7, symbol: 'N', kJ: 1400 },
  { z: 8, symbol: 'O', kJ: 1310 },
  { z: 9, symbol: 'F', kJ: 1680 },
  { z: 10, symbol: 'Ne', kJ: 2080 },
  { z: 11, symbol: 'Na', kJ: 490 },
  { z: 12, symbol: 'Mg', kJ: 730 },
  { z: 13, symbol: 'Al', kJ: 580 },
  { z: 14, symbol: 'Si', kJ: 780 },
  { z: 15, symbol: 'P', kJ: 1060 },
  { z: 16, symbol: 'S', kJ: 1000 },
  { z: 17, symbol: 'Cl', kJ: 1250 },
  { z: 18, symbol: 'Ar', kJ: 1520 },
  { z: 19, symbol: 'K', kJ: 420 },
  { z: 20, symbol: 'Ca', kJ: 590 },
];

/** A value as the screen prints it: whole kJ/mól, no thousands mark, as the book writes them. */
export const kJ = (value: number): string => formatDecimal(value, 0);

/**
 * After how many electrons the large step up comes: the place where one ionisation energy is
 * the largest multiple of the one before it. For a main-group atom that is its number of
 * valence electrons, which the test checks against the game's own configurations.
 */
export function jumpAfter(energies: readonly number[]): number {
  let at = 1;
  for (let n = 2; n < energies.length; n++) {
    if (energies[n] / energies[n - 1] > energies[at] / energies[at - 1]) at = n;
  }
  return at;
}

/** How many times the ionisation energy after the jump is the one before it, to a whole number. */
export function jumpFactor(energies: readonly number[]): number {
  const at = jumpAfter(energies);
  return Math.round(energies[at] / energies[at - 1]);
}

/** The first ionisation energy of one of elements 1 to 20, by symbol. */
export function firstEnergy(symbol: string): FirstEnergy {
  const found = FIRST_ENERGIES.find((e) => e.symbol === symbol);
  if (!found) throw new Error(`no first ionisation energy for ${symbol}`);
  return found;
}

/** Where the first ionisation energy is lower than the element before it, Z 2 to 20. */
export function falls(): FirstEnergy[] {
  return FIRST_ENERGIES.filter((e, i) => i > 0 && e.kJ < FIRST_ENERGIES[i - 1].kJ);
}

const NOBLE_Z = new Set([2, 10, 18]);

/** The falls that open a new shell: the element before is a noble gas. */
export const shellFalls = (): FirstEnergy[] => falls().filter((e) => NOBLE_Z.has(e.z - 1));

/** The small dips inside a period, where a new subshell begins or the first pair forms. */
export const dips = (): FirstEnergy[] => falls().filter((e) => !NOBLE_Z.has(e.z - 1));

/** The group a main-group atom with three or more valence electrons stands in. */
export const groupOf = (valence: number): number => 10 + valence;

export interface KannaOption {
  id: string;
  label: string;
}

export interface KannaStep {
  id: 'onnur' | 'stokk' | 'othekkt' | 'nytt-hvolf' | 'undirhvolf' | 'porun';
  /** What the student is told before the question. */
  setup: string;
  /** The rest of it, which the card's picture shows: read out, not printed. */
  drawn?: string;
  question: string;
  options: KannaOption[];
  /** The option that is what happens. */
  outcome: string;
  explanation: string;
}

const { K, Ca, As } = SUCCESSIVE;
const [H, He, Li, Be, B, C, N, O] = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O'].map(firstEnergy);

/** How many valence electrons the unknown element of step 3 shows. */
export const X_VALENCE = jumpAfter(As.kJ);
/** The groups offered for it: the right one and its neighbours. */
export const X_GROUPS = [X_VALENCE - 2, X_VALENCE - 1, X_VALENCE, X_VALENCE + 1].map(groupOf);

export const KANNA_STEPS: KannaStep[] = [
  {
    id: 'onnur',
    setup: `Fyrsta jónunarorka er orkan sem þarf til að fjarlægja lausast bundnu rafeindina úr atómi á gasformi.`,
    drawn: `Fyrir kalíum (K, sætistala ${K.z}) er hún ${kJ(K.kJ[0])} kJ/mól. Önnur jónunarorka er orkan sem þarf til að fjarlægja næstu rafeind, úr jóninni K⁺.`,
    question: 'Hve mikla orku þarf til að fjarlægja aðra rafeindina úr kalíum?',
    options: [
      { id: 'minni', label: 'Minni orku en þá fyrstu' },
      { id: 'svipada', label: 'Svipaða orku og þá fyrstu' },
      { id: 'nokkru', label: 'Nokkru meiri orku, innan við tvöfalt' },
      { id: 'margfalt', label: 'Margfalt meiri orku' },
    ],
    outcome: 'margfalt',
    explanation: `Önnur jónunarorka kalíums er ${kJ(K.kJ[1])} kJ/mól, um ${jumpFactor(K.kJ)} sinnum meiri en sú fyrsta. Það er alltaf erfiðara að fjarlægja rafeind úr jákvæðri jón en úr hlutlausu atómi, en það eitt skýrir ekki svona mikinn mun. Fyrsta rafeindin var ein í ysta hvolfi atómsins, langt frá kjarnanum. Sú næsta er í hvolfi sem er nær kjarnanum og er miklu fastar bundin.`,
  },
  {
    id: 'stokk',
    setup: `Kalsíum (Ca, sætistala ${Ca.z}) er næsta frumefni á eftir kalíum í lotukerfinu og er í flokki 2.`,
    question: 'Við hvaða rafeind kemur stóra stökkið í jónunarorku kalsíums?',
    options: [
      { id: '2', label: 'Við aðra rafeindina, eins og hjá kalíum' },
      { id: '3', label: 'Við þriðju rafeindina' },
      { id: '4', label: 'Við fjórðu rafeindina' },
      { id: 'ekkert', label: 'Það kemur ekkert stökk: orkan vex jafnt og þétt' },
    ],
    outcome: String(jumpAfter(Ca.kJ) + 1),
    explanation: `Til að fjarlægja fyrstu tvær rafeindirnar þarf ${kJ(Ca.kJ[0])} og ${kJ(Ca.kJ[1])} kJ/mól. Sú þriðja þarf ${kJ(Ca.kJ[2])} kJ/mól, um ${jumpFactor(Ca.kJ)} sinnum meira en sú næsta á undan. Kalsíum hefur tvær rafeindir í ysta hvolfi. Þegar þær eru farnar þarf að taka rafeind úr næsta hvolfi fyrir innan.`,
  },
  {
    id: 'othekkt',
    setup:
      'Súluritið sýnir fyrstu sex jónunarorkur óþekkts frumefnis, X, úr aðalflokkum lotukerfisins.',
    question: 'Í hvaða flokki lotukerfisins er X?',
    options: X_GROUPS.map((group) => ({ id: String(group), label: `Í flokki ${group}` })),
    outcome: String(groupOf(X_VALENCE)),
    explanation: `Stökkið kemur við sjöttu rafeindina: úr ${kJ(As.kJ[X_VALENCE - 1])} í ${kJ(As.kJ[X_VALENCE])} kJ/mól. Fyrstu fimm rafeindirnar eru í ysta hvolfinu og kallast gildisrafeindir. Frumefni úr aðalflokki með fimm gildisrafeindir er í flokki ${groupOf(X_VALENCE)}: X er arsen (As). Rafeindirnar fyrir innan kallast kjarnarafeindir.`,
  },
  {
    id: 'nytt-hvolf',
    setup: 'Nú berum við saman fyrstu jónunarorku frumefnanna í röð eftir sætistölu.',
    drawn: `Vetni: ${kJ(H.kJ)} kJ/mól. Helíum, með tvær róteindir í kjarnanum: ${kJ(He.kJ)} kJ/mól.`,
    question: `Litíum (sætistala ${Li.z}) hefur einni róteind fleiri en helíum. Hvernig er fyrsta jónunarorka þess miðað við helíum?`,
    options: [
      { id: 'haerri', label: 'Hærri en hjá helíum: kjarninn togar fastar' },
      { id: 'svipud', label: 'Svipuð og hjá helíum' },
      { id: 'laegri', label: 'Miklu lægri en hjá helíum' },
    ],
    outcome: 'laegri',
    explanation: `Fyrsta jónunarorka litíums er ${kJ(Li.kJ)} kJ/mól. Innsta hvolfið er fullt með tvær rafeindir, svo sú þriðja byrjar nýtt hvolf, fjær kjarnanum, og er laust bundin. Sama fall sést við natríum og kalíum: þar byrjar líka nýtt hvolf, og ný lota í lotukerfinu.`,
  },
  {
    id: 'undirhvolf',
    setup: `Innan lotu hækkar fyrsta jónunarorka yfirleitt með sætistölu, því róteindum í kjarnanum fjölgar.`,
    drawn: `Litíum: ${kJ(Li.kJ)} kJ/mól. Beryllíum: ${kJ(Be.kJ)} kJ/mól.`,
    question: `Bór (sætistala ${B.z}) kemur næst. Hvernig er fyrsta jónunarorka þess miðað við beryllíum?`,
    options: [
      { id: 'haerri', label: 'Hærri en hjá beryllíum' },
      { id: 'laegri', label: 'Lægri en hjá beryllíum' },
    ],
    outcome: 'laegri',
    explanation: `Fyrsta jónunarorka bórs er ${kJ(B.kJ)} kJ/mól, lægri en hjá beryllíum. Annað hvolf skiptist í tvö undirhvolf, 2s og 2p, og orkan er aðeins hærri í 2p. Þriðja og fjórða rafeindin fylla 2s. Sú fimmta fer í 2p og er því lausar bundin. Sama dýfa sést við ál í næstu lotu.`,
  },
  {
    id: 'porun',
    setup:
      'Rafeindir eru í svigrúmum, svæðum sem rúma mest tvær rafeindir hvert. Undirhvolfið 2p hefur þrjú svigrúm, og í nitri eru þrjár rafeindir í 2p.',
    drawn: `Kolefni: ${kJ(C.kJ)} kJ/mól. Nitur: ${kJ(N.kJ)} kJ/mól.`,
    question: `Súrefni (sætistala ${O.z}) hefur fjórar rafeindir í 2p. Hvernig er fyrsta jónunarorka þess miðað við nitur?`,
    options: [
      { id: 'haerri', label: 'Hærri en hjá nitri' },
      { id: 'laegri', label: 'Lægri en hjá nitri' },
    ],
    outcome: 'laegri',
    explanation: `Fyrsta jónunarorka súrefnis er ${kJ(O.kJ)} kJ/mól, aðeins lægri en hjá nitri. Í nitri er ein rafeind í hverju 2p-svigrúmi. Fjórða 2p-rafeind súrefnis verður að deila svigrúmi með annarri, og tvær rafeindir í sama svigrúmi hrinda hvor annarri frá sér. Þess vegna er auðveldara að fjarlægja hana. Sama dýfa sést við brennistein.`,
  },
];

export const KANNA_SUMMARY =
  'Jónunarorkan sýnir að rafeindir atóms eru ekki allar jafn fast bundnar. Stóru stökkin sýna hvolfin. Litlu dýfurnar, við bór og súrefni, sýna undirhvolfin og hvenær rafeindir parast í svigrúmi. Rafeindaskipan frumefnis lýsir þessari röðun, og um hana er fjallað í hlutunum sem á eftir koma.';
