import { capitalName, elementAt, PERIODIC_TABLE } from '@shared/data/periodic-table';
import { counted } from '@shared/utils';

/**
 * Óþekkt frumefni: an element, or a few, found on the periodic table from what is said of its
 * electrons, its ions and its oxide.
 *
 * Each statement is a predicate over the whole table, so any element that fits them all is a
 * right answer, and a wrong pick is told the first statement it does not fit and why. The
 * statements about energies rest on the school's book's figures (kafli 6, m68735), where the
 * ionisation energy is highest at the noble gas of a period and lowest in flokkur 1, and where Cl
 * has the most negative electron affinity.
 */
export const OTHEKKT_TITLE = 'Óþekkt frumefni';

export interface Statement {
  text: string;
  fits: (z: number) => boolean;
  /** Why the element picked does not fit. Never names one that does. */
  why: (z: number) => string;
}

export interface OthekktItem {
  id: string;
  statements: readonly Statement[];
  hint: string;
  /** Printed with the answer. */
  note: string;
}

const at = elementAt;
/** `Klór`, at the start of a sentence. */
const Name = (z: number) => capitalName(at(z));

const SHELLS = [
  'einu hvolfi',
  ...['tveimur', 'þremur', 'fjórum', 'fimm', 'sex', 'sjö'].map((many) => `${many} hvolfum`),
];

const inPeriod = (n: number, text: string): Statement => ({
  text,
  fits: (z) => at(z).period === n,
  why: (z) =>
    `${Name(z)} er í ${at(z).period}. lotu, svo rafeindirnar eru á ${SHELLS[at(z).period - 1]}.`,
});

/** An ion with as many electrons as a noble gas atom. */
const isoelectronic = (ion: string, charge: number, gas: string, gasZ: number): Statement => ({
  text: `Jónin {${ion}} hefur jafnmargar rafeindir og ${gas}atóm.`,
  fits: (z) => z - charge === gasZ,
  why: (z) =>
    `${Name(z)} hefur ${counted(z, 'rafeind', 'rafeindir')} og jón með sömu hleðslu hefði því {${z} ${charge < 0 ? '+' : '−'} ${Math.abs(charge)} = ${z - charge}}. Hve margar hefur ${gas}?`,
});

const inGroup = (z: number, ...groups: number[]) => {
  const { group } = at(z);
  return group !== null && groups.includes(group);
};

export const OTHEKKT_ITEMS: readonly OthekktItem[] = [
  {
    id: 'haest-ie',
    statements: [
      inPeriod(4, 'Rafeindir þess eru á fjórum hvolfum.'),
      {
        text: 'Ekkert annað frumefni í sömu lotu hefur hærri fyrstu jónunarorku.',
        fits: (z) => inGroup(z, 18),
        why: (z) =>
          `Jónunarorka hækkar yfirleitt til hægri í lotu. Hvaða frumefni eru til hægri við ${at(z).symbol}?`,
      },
    ],
    hint: 'Fjöldi hvolfa segir í hvaða lotu frumefnið er. Hvar í lotunni er virka kjarnhleðslan hæst?',
    note: 'Virka kjarnhleðslan er hæst lengst til hægri í lotunni og ysta hvolfið er fullt.',
  },
  {
    id: 'staerst',
    statements: [
      inPeriod(3, 'Rafeindir þess eru á þremur hvolfum.'),
      {
        text: 'Ekkert annað frumefni í sömu lotu hefur stærri atóm.',
        fits: (z) => inGroup(z, 1),
        why: (z) =>
          `Atómin minnka til hægri í lotu. Hvaða frumefni eru til vinstri við ${at(z).symbol}?`,
      },
    ],
    hint: 'Fyrri setningin segir í hvaða lotu frumefnið er. Hvar í lotunni togar kjarninn laust í gildisrafeindirnar?',
    note: 'Virka kjarnhleðslan er aðeins {+1} fremst í lotunni, svo atómin eru stærst þar.',
  },
  {
    id: 'anjon',
    statements: [isoelectronic('X²⁻', -2, 'krypton', 36)],
    hint: 'Hleðslan {2−} þýðir að atómið tók við tveimur rafeindum. Hve margar hafði það áður?',
    note: 'Krypton hefur 36 rafeindir, svo atómið hafði 34 áður en það tók við tveimur.',
  },
  {
    id: 'fimm',
    statements: [
      inPeriod(5, 'Rafeindir þess eru á fimm hvolfum.'),
      {
        text: 'Síðasta rafeindin fór í p-undirhvolf.',
        fits: (z) => at(z).block === 'p',
        why: (z) => `Síðasta rafeindin í ${at(z).symbol} fór í ${at(z).block}-undirhvolf.`,
      },
      {
        text: 'Einfalda aðferðin gefur gildisrafeindunum virka kjarnhleðslu {+5}.',
        fits: (z) => inGroup(z, 15),
        why: (z) =>
          `Einfalda aðferðin gefur jafnháa tölu og fjöldi gildisrafeinda. Hve margar eru þær í ${at(z).symbol}?`,
      },
    ],
    hint: 'Í óhlöðnu atómi er virka kjarnhleðslan með einföldu aðferðinni jöfn fjölda gildisrafeinda.',
    note: 'Gildisrafeindirnar eru fimm, tvær í 5s og þrjár í 5p.',
  },
  {
    id: 'stokk',
    statements: [
      {
        text: 'Þriðja jónunarorkan er margfalt hærri en sú önnur.',
        fits: (z) => inGroup(z, 2),
        why: (z) =>
          `Orkan stekkur upp þegar kemur að kjarnarafeindum. Hve margar gildisrafeindir hefur ${at(z).symbol}?`,
      },
      {
        text: 'Atómin eru stærri en beryllíumatóm en minni en kalsíumatóm.',
        fits: (z) => at(z).period === 3,
        why: (z) =>
          at(z).symbol === 'Be'
            ? 'Atómin eru stærri en beryllíumatóm, svo þetta er ekki beryllíum sjálft. Atóm stækka niður eftir flokki.'
            : at(z).symbol === 'Ca'
              ? 'Atómin eru minni en kalsíumatóm, svo þetta er ekki kalsíum sjálft. Atóm stækka niður eftir flokki.'
              : `Atóm stækka niður eftir flokki. Hvar er ${at(z).symbol} í flokknum miðað við Be og Ca?`,
      },
    ],
    hint: 'Fyrri setningin segir hve margar gildisrafeindirnar eru og þar með í hvaða flokki frumefnið er.',
    note: 'Tvær fyrstu rafeindirnar eru gildisrafeindir, en sú þriðja er kjarnarafeind á öðru hvolfi.',
  },
  {
    id: 'rafeindasaekni',
    statements: [
      {
        text: 'Meiri orka losnar þegar atómið tekur við rafeind en hjá nokkru öðru frumefni.',
        fits: (z) => at(z).symbol === 'Cl',
        why: (z) =>
          at(z).symbol === 'F'
            ? 'Flúor er nærri lagi, en annað hvolfið er svo lítið að rafeindirnar þar hrinda nýju rafeindinni meira frá sér.'
            : inGroup(z, 17)
              ? `Virka kjarnhleðslan er há í ${at(z).symbol}, en nýja rafeindin lendir á ${at(z).period}. hvolfi, langt frá kjarnanum.`
              : `Mest losnar þar sem virka kjarnhleðslan er há og pláss er fyrir eina rafeind enn í ysta undirhvolfinu. Á það við um ${at(z).symbol}?`,
      },
    ],
    hint: 'Þetta var í 5. hluta. Hvaða flokk vantar eina rafeind í fullt undirhvolf?',
    note: `Rafeindasækni klórs er {−348 kJ/mól}. Annað hvolfið í flúor er svo lítið að þar losnar örlítið minna.`,
  },
  {
    id: 'basiskt',
    statements: [
      {
        text: 'Það myndar basískt oxíð með formúluna {X₂O}.',
        fits: (z) => inGroup(z, 1) && z > 1,
        why: (z) =>
          z === 1
            ? 'Vetni er málmleysingi og oxíð þess með þessa formúlu er vatn.'
            : `Í X₂O gefur hvert atóm eina rafeind og oxíðið er basískt ef X er málmur. Á hvort tveggja við um ${at(z).symbol}?`,
      },
      {
        text: 'Fyrsta jónunarorkan er lægri en í kalíum.',
        fits: (z) => at(z).period > 4,
        why: (z) =>
          at(z).symbol === 'K'
            ? 'Þetta er kalíum sjálft. Hvert á að leita í flokknum til að finna lægri jónunarorku?'
            : `Jónunarorkan lækkar niður eftir flokki. Hvar er ${at(z).symbol} miðað við K?`,
      },
    ],
    hint: 'Fyrri setningin segir í hvaða flokki frumefnið er. Í hvora átt lækkar jónunarorkan í flokknum?',
    note: 'Öll eru þau málmar í flokki 1, neðan við kalíum.',
  },
  {
    id: 'malmur',
    statements: [
      {
        text: 'Atómið hefur fjórar gildisrafeindir, tvær í s og tvær í p.',
        fits: (z) => inGroup(z, 14),
        why: (z) =>
          `Skrifaðu ysta hvolfið í ${at(z).symbol}. Hve margar rafeindir eru þar í s og p?`,
      },
      {
        text: 'Frumefnið er málmur.',
        fits: (z) => at(z).period > 4,
        why: (z) =>
          `${Name(z)} er ${at(z).symbol === 'C' ? 'málmleysingi' : 'hálfmálmur'}. Í hvora átt aukast málmeiginleikar í flokki?`,
      },
    ],
    hint: 'Finndu flokkinn fyrst. Málmeiginleikar aukast niður eftir honum.',
    note: 'Í sama flokki eru málmleysinginn kolefni og hálfmálmarnir kísill og germaníum.',
  },
];

/** Every element that fits all of an item's statements. */
export const fitting = ({ statements }: OthekktItem): number[] =>
  PERIODIC_TABLE.filter(({ z }) => statements.every((s) => s.fits(z))).map(({ z }) => z);

/** The first statement the pick does not fit, by its place in the list. */
export const firstMiss = ({ statements }: OthekktItem, z: number): number =>
  statements.findIndex((s) => !s.fits(z));
