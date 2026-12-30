import type { Practised } from '@shared/components/Sections';

const section = (game: string, file: string, screen: string, title: string): Practised => ({
  game,
  section: title,
  href: `${file}.html#${screen}`,
});

/**
 * Where the course's games practise each topic, by the names on their menus. A test opens every
 * game's source and holds the file, the address and both names to it.
 */
export const PRACTISED = {
  sign: section('Lögmál Hess', 'hess-law', 'level1', '1. Formerki ΔH og reglurnar tvær'),
  grams: section('Lögmál Hess', 'hess-law', 'gromm', 'Frá grömmum í kJ'),
  heat: section('Lögmál Hess', 'hess-law', 'varmamaelingar', 'Varmamælingar'),
  hess: section('Lögmál Hess', 'hess-law', 'level2', '2. Jöfnur lagðar saman'),
  names: section(
    'Lífræn nafnagift',
    'organic-nomenclature',
    'level2',
    '2. Alkanar, alkenar og alkýnar'
  ),
  rate: section('Hvarfhraði', 'kinetics', 'level2', '2. Hraðalögmál'),
  profile: section('Hvarfhraði', 'kinetics', 'orkurit', 'Orkurit með mörgum skrefum'),
  config: section('Rafeindabygging', 'rafeindabygging', 'level2', '2. Rafeindaskipan'),
  ions: section('Rafeindabygging', 'rafeindabygging', 'gildi', 'Gildisrafeindir og jónir'),
  oxidation: section('Oxun og afoxun', 'redox-reactions', 'level1', '1. Oxunartölur'),
  redox: section('Oxun og afoxun', 'redox-reactions', 'level2', '2. Greina redox-hvörf'),
  lewis: section('Lewis-myndir', 'lewis-structures', 'level2', '2. Teikna Lewis-myndir'),
  polar: section('VSEPR-rúmfræði', 'vsepr-geometry', 'skautun', 'Skautuð eða óskautuð?'),
  forces: section(
    'Millisameindakraftar',
    'intermolecular-forces',
    'level2',
    '2. Raða eftir eiginleikum'
  ),
} satisfies Record<string, Practised>;
