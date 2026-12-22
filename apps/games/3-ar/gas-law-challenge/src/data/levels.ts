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
    description: 'Lærðu miðlögmálið og allar fjórar breyturnar.',
  },
  {
    level: 2,
    icon: '🔧',
    title: 'Stig 2: Sérstök tilvik',
    subtitle: 'Boyle / Charles / Gay-Lussac',
    description: 'Sjáðu hvað gerist þegar ein breyta er föst.',
  },
  {
    level: 3,
    icon: '⚖️',
    title: 'Stig 3: Samanburður',
    subtitle: 'Sameinað + Avogadro',
    description: 'Beittu mörgum lögmálum saman.',
  },
];

/** A level's name, as its menu card says it. */
export function levelTitle(level: Level): string {
  return LEVELS.find((entry) => entry.level === level)!.title;
}
