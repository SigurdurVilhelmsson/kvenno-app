import type { Practised } from '@shared/components/Sections';

const section = (game: string, file: string, screen: string, title: string): Practised => ({
  game,
  section: title,
  href: `${file}.html#${screen}`,
});
/** The second-year game, opened as the autumn course's list opens it. */
const electrons = (screen: string, title: string): Practised => ({
  game: 'Rafeindabygging',
  section: title,
  href: `../../2-ar/games/rafeindabygging.html?ar=1#${screen}`,
});

/**
 * Where the course's games practise each topic, by the names on their menus. A test opens every
 * game's source and holds the file, the address and both names to it.
 */
const units = (screen: string, title: string) =>
  section('Einingagreining', 'dimensional-analysis', screen, title);
const table = (screen: string, title: string) => section('Lotukerfið', 'lotukerfid', screen, title);
const names = (screen: string, title: string) =>
  section('Nafnakerfið', 'nafnakerfid', screen, title);

export const PRACTISED = {
  chain: units('level2', '2. Stuðlar í keðju'),
  prefix: units('staerd', 'Stærri eða minni tala?'),
  density: units('level3', '3. Lengri dæmi og villuleit'),
  figures: units('level0', 'Markverðir stafir'),
  accuracy: units('accuracy', 'Hittni og nákvæmni'),
  temperature: units('temperature', 'Hitastig'),

  particles: table('level3', '1. Atómbygging'),
  symbols: table('level1', '2. Þekkja frumefni'),
  groups: table('level2', '3. Flokkar og lotubundnir eiginleikar'),
  config: electrons('level2', '2. Rafeindaskipan'),
  shorthand: electrons('level3', '3. Lotukerfi og rafeindir'),
  valence: electrons('gildi', 'Gildisrafeindir og jónir'),
  sorting: names('flokkun', 'Jónaefni eða sameindaefni?'),
  name: names('level2', '2. Frá formúlu til nafns'),
  formula: names('formula', 'Frá nafni til formúlu'),
  english: names('enska', 'Ensk heiti'),
  empirical: names('reynsla', 'Frá sameindaformúlu til reynsluformúlu'),
} satisfies Record<string, Practised>;
