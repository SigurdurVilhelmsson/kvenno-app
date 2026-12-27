import type { Level } from './questions';

/**
 * The three levels as the menu's cards name them. The title is also what each
 * level's section bar and result screen say (docs/game-ux-standard.md), so the
 * three never differ.
 */
export const LEVELS: {
  level: Level;
  icon: string;
  title: string;
  subtitle: string;
  description: string;
}[] = [
  {
    level: 1,
    icon: '🎈',
    title: 'Stig 1: Kjörgaslögmálið',
    subtitle: 'PV = nRT',
    description: 'Þrjár stærðir af fjórum eru gefnar. Þú finnur þá fjórðu.',
  },
  {
    level: 2,
    icon: '🔧',
    title: 'Stig 2: Sérstök tilvik',
    subtitle: 'Lögmál Boyles, Charles og Gay-Lussac',
    description: 'Tvær stærðir eru fastar. Þú velur fyrst lögmálið sem á við og reiknar svo.',
  },
  {
    level: 3,
    icon: '⚖️',
    title: 'Stig 3: Fleiri lögmál',
    subtitle: 'Sameinaða gaslögmálið og lögmál Avogadros',
    description:
      'Fleiri stærðir breytast í einu eða gasi er bætt við. Þú velur fyrst lögmálið og reiknar svo.',
  },
];

/** A level's name, as its menu card says it. */
export function levelTitle(level: Level): string {
  return LEVELS.find((entry) => entry.level === level)!.title;
}
