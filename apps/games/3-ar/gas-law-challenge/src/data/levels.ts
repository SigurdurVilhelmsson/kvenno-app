import type { Level } from './questions';

/**
 * The three levels as the menu's cards name them. The title is also what each
 * level's section bar and result screen say (docs/game-ux-standard.md), so the
 * three never differ.
 */
export const LEVELS: {
  level: Level;
  icon: string;
  /** The part's name, which Keppnishamur shows without the number. */
  name: string;
  subtitle: string;
  description: string;
}[] = [
  {
    level: 1,
    icon: '🎈',
    name: 'Kjörgaslögmálið',
    subtitle: 'PV = nRT',
    description: 'Þrjár stærðir af fjórum eru gefnar. Þú finnur þá fjórðu.',
  },
  {
    level: 2,
    icon: '🔧',
    name: 'Boyle, Charles og Gay-Lussac',
    subtitle: 'Tvær stærðir breytast, hinar eru fastar',
    description: 'Þú velur fyrst lögmálið sem á við og reiknar svo.',
  },
  {
    level: 3,
    icon: '⚖️',
    name: 'Fleiri lögmál',
    subtitle: 'Sameinaða gaslögmálið og lögmál Avogadros',
    description:
      'Fleiri stærðir breytast í einu eða gasi er bætt við. Þú velur fyrst lögmálið og reiknar svo.',
  },
];

/** A level's name alone, as Keppnishamur says it. */
export function levelName(level: Level): string {
  return LEVELS.find((entry) => entry.level === level)!.name;
}

/** A level's name with its number, `1. Kjörgaslögmálið`: its menu card, bar and result. */
export function levelTitle(level: Level): string {
  return `${level}. ${levelName(level)}`;
}
