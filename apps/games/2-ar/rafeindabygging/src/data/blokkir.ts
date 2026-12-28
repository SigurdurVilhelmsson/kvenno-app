import type { Pattern } from '../engine/blokkir';

/** The section's name, on its menu card, its bar and its result. */
export const BLOKKIR_TITLE = 'Blokkir lotukerfisins';

export const WALK = {
  heading: 'Hvert fer næsta rafeind?',
  body: 'Hver reitur er einni rafeind meira en sá á undan. Finndu svæðin fjögur þar sem s, p, d og f fyllast, og fyrsta og síðasta reit hvers þeirra.',
  /** Under the table. */
  fRows: 'Raðirnar neðst eiga heima á milli flokka 2 og 3.',
  /** On the key while a block is found and its width is not. */
  widthLeft: 'hve breitt?',
  notFound: 'ófundið',
  found:
    'Svæðin heita blokkir. Hver blokk er jafnbreið og undirhvolfið rúmar af rafeindum: 2, 6, 10 og 14. Helíum er í s-blokk þótt það standi hjá eðalgösunum.',
};

/** The rule page's worked example. The practice never asks for osmíum. */
export const EXAMPLE_Z = 76;

export const RULE = {
  heading: 'Rafeindaskipan lesin úr lotukerfinu',
  lead: 'Byrjaðu á eðalgasinu á undan frumefninu og teldu reitina þaðan. Hver reitur er ein rafeind, og blokkin segir í hvaða undirhvolf hún fer.',
  numbers:
    'Í s- og p-blokk er talan fyrir framan undirhvolfið sú sama og númer lotunnar. Í d-blokk er hún einum lægri og í f-blokk tveimur lægri.',
  lanthanum:
    'Í sumum lotukerfum standa La og Ac í flokki 3 og f-raðirnar byrja á Ce og Th. Teldu La og Ac þá með f-röðunum.',
};

/** The exception the page teaches before two others are asked for. */
export const EXCEPTION_Z = 47;
export const EXCEPTION = {
  heading: 'Frumefni sem fylgja ekki reglunni',
  text: 'Nokkur frumefni fylgja ekki reglunni. Silfur er beint undir kopar í lotukerfinu og er eins og hann: ein rafeind er í d í stað s, svo að d er fullt.',
  others: 'Undantekningarnar eru fleiri, og engin einföld regla segir fyrir um þær allar.',
};

export type BlokkirItem =
  | { kind: 'write'; z: number; note?: string }
  | { kind: 'find'; z: number; note?: string }
  | { kind: 'pattern'; pattern: Pattern; text: string; note?: string };

/**
 * The ten items. Three short forms to write, one ending in each of d, f and p; three squares to
 * find; two patterns that fit a whole group; and last the two exceptions that króm, kopar and
 * silfur prepare for. The exceptions stand last so that they can follow the result, marked
 * Ítarefni, for a first-year (`Level3.tsx`).
 *
 * None is an element the courses' own material works with, and none is one the books disagree on
 * (`UNSETTLED`).
 */
export const BLOKKIR_ITEMS: readonly BlokkirItem[] = [
  { kind: 'write', z: 40 },
  { kind: 'write', z: 60 },
  { kind: 'write', z: 81 },
  { kind: 'find', z: 51 },
  { kind: 'find', z: 74 },
  { kind: 'find', z: 66 },
  {
    kind: 'pattern',
    pattern: { s: 2, p: 4 },
    text: 'ns² np⁴',
    note: 'Frumefni í sama flokki hafa sama mynstur gildisrafeinda, og þess vegna hvarfast þau svipað.',
  },
  {
    kind: 'pattern',
    pattern: { s: 2, d: 2 },
    text: 'ns² (n − 1)d²',
    note: 'Þóríum er undantekning: reglan gæfi 5f², en rafeindirnar tvær eru í 6d.',
  },
  {
    kind: 'write',
    z: 42,
    note: 'Mólýbden er beint undir krómi og er eins og það: ein rafeind er í 4d í stað 5s, svo að 4d er hálffullt. Wolfram, næst fyrir neðan, fylgir samt reglunni.',
  },
  {
    kind: 'write',
    z: 79,
    note: 'Gull er beint undir silfri og kopar: ein rafeind er í 5d í stað 6s, svo að 5d er fullt.',
  },
];
