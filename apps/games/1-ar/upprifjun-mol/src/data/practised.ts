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
  balance: section(
    'Stilla efnajöfnur',
    'stilla-efnajofnur',
    'level3',
    '3. Brunajöfnur og lengri jöfnur'
  ),
  combustion: section(
    'Stilla efnajöfnur',
    'stilla-efnajofnur',
    'description',
    'Frá lýsingu til jöfnu'
  ),
  molarMass: section('Mólhugtakið', 'molmassi', 'level1', '1. Mólmassi'),
  moles: section('Mólhugtakið', 'molmassi', 'level2', '2. Í mól og til baka'),
  chains: section('Mólhugtakið', 'molmassi', 'level3', '3. Dæmi í þremur skrefum'),
  mostAtoms: section('Mólhugtakið', 'molmassi', 'flest', 'Hvar eru flest atóm?'),
  empirical: section('Reynsluformúlur', 'reynsluformulur', 'aefa', '2. Reikna reynsluformúlu'),
  molecular: section('Reynsluformúlur', 'reynsluformulur', 'beita', '3. Sameindaformúla og bruni'),
  massToMass: section('Einingakeðjan', 'einingakedjan', 'beita', '3. Lengri keðjur með efnajöfnum'),
  limiting: section('Takmarkandi hvarfefni', 'takmarkandi', 'moltafla', 'Byrjun, breyting, lok'),
  yield: section('Takmarkandi hvarfefni', 'takmarkandi', 'level3', '3. Heimtur í grömmum'),
  precipitate: section('Útfellingarhvörf', 'utfellingarhvorf', 'aefa', '2. Auðleyst eða torleyst?'),
  netIonic: section('Útfellingarhvörf', 'utfellingarhvorf', 'beita', '3. Nettójónajafnan'),
  ions: section('Lausnir', 'lausnir', 'lausnabekkur', 'Lausnatilraunin'),
  solutions: section('Lausnir', 'lausnir', 'level3', '3. Reikna styrk og þynningu'),
} satisfies Record<string, Practised>;
