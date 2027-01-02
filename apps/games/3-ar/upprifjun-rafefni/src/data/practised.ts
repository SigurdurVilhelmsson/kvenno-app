import type { Practised } from '@shared/components/Sections';

const section = (game: string, file: string, screen: string, title: string): Practised => ({
  game,
  section: title,
  href: `${file}.html#${screen}`,
});
/** A second-year game, opened as the elective's list opens it. */
const year2 = (game: string, file: string, screen: string, title: string): Practised => ({
  game,
  section: title,
  href: `../../2-ar/games/${file}.html?ar=3#${screen}`,
});

/**
 * Where the course's games practise each topic, by the names on their menus. A test opens every
 * game's source and holds the file, the address and both names to it.
 */
const periodic = (screen: string, title: string) =>
  section('Lotubundnir eiginleikar', 'lotubundnir-eiginleikar', screen, title);
const galvanic = (screen: string, title: string) =>
  section('Galvaníker', 'galvaniker', screen, title);
const electrolysis = (screen: string, title: string) =>
  section('Rafgreining', 'rafgreining', screen, title);
const nuclear = (screen: string, title: string) =>
  section('Kjarnahvörf', 'kjarnahvorf', screen, title);
const halfLife = (screen: string, title: string) =>
  section('Helmingunartími', 'helmingunartimi', screen, title);
const energy = (screen: string, title: string) => section('Kjarnorka', 'kjarnorka', screen, title);

export const PRACTISED = {
  config: year2('Rafeindabygging', 'rafeindabygging', 'level2', '2. Rafeindaskipan'),
  zeff: periodic('hledsla', '1. Virk kjarnhleðsla'),
  slater: periodic('slater', '2. Regla Slaters'),
  size: periodic('staerd', '4. Stærð atóma og jóna'),
  ionisation: periodic('orka', '5. Jónunarorka og rafeindasækni'),
  oxide: periodic('oxid', '6. Málmar, málmleysingjar og oxíð'),
  unknown: periodic('othekkt', 'Óþekkt frumefni'),

  balance: year2('Oxun og afoxun', 'redox-reactions', 'syra', 'Jöfnur í súrri lausn'),
  cell: galvanic('kerid', '1. Kerið'),
  notation: galvanic('kerritun', '2. Kerritun'),
  strength: galvanic('oxarar', '3. Oxarar og afoxarar'),
  voltage: galvanic('kerspenna', '4. Kerspenna, ΔG° og K'),
  nernst: galvanic('nernst', '5. Nernst-jafnan'),
  corrosion: galvanic('taering', '6. Tæring'),
  batteries: galvanic('rafhlodur', '7. Rafhlöður og efnarafalar'),
  aqueous: electrolysis('vatnslausnir', '2. Vatnslausnir'),
  mass: electrolysis('straumur', '3. Frá straumi til massa'),

  equations: nuclear('jofnur', '1. Kjarnajöfnur'),
  stable: nuclear('stodugleiki', '2. Stöðugir kjarnar'),
  modes: nuclear('tegundir', '3. Tegundir sundrunar'),
  series: nuclear('radir', '4. Geislasundrunarraðir'),
  halves: halfLife('heilir', '1. Helmingað í huganum'),
  decay: halfLife('studull', '2. Reiknað með sundrunarstuðli'),
  activity: halfLife('virkni', '3. Virkni og mælingar'),
  carbon: halfLife('kolefni', '4. Aldur með kolefni-14'),
  binding: energy('bindiorka', '1. Massarýrð og bindiorka'),
  fission: energy('klofnun', '3. Klofnun og samruni'),
} satisfies Record<string, Practised>;
