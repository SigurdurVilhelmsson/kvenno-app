import type { Difficulty } from './types';

/** The three levels, in the order the menu lists them. */
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;

/** A level as its menu card and its section bar name it. */
export const LEVEL: Record<
  Difficulty,
  { number: 1 | 2 | 3; icon: string; name: string; subtitle: string }
> = {
  beginner: { number: 1, icon: '🌱', name: 'Auðvelt', subtitle: 'Einföld efnahvörf' },
  intermediate: {
    number: 2,
    icon: '🏭',
    name: 'Miðlungs',
    subtitle: 'Efnahvörf úr iðnaði og náttúru',
  },
  advanced: {
    number: 3,
    icon: '🧮',
    name: 'Erfitt',
    subtitle: 'Sami reikningur og spurning til umhugsunar',
  },
};

/** `Stig 1: Auðvelt`: the menu card's title and the level's bar. */
export const levelTitle = (level: Difficulty): string =>
  `Stig ${LEVEL[level].number}: ${LEVEL[level].name}`;

/** Right answers out of the problems in one counted section. */
export interface RoundResult {
  correct: number;
  total: number;
}

/**
 * What the game remembers between visits, under `thermodynamics-predictor-progress`.
 *
 * Points and streaks belong to Keppnishamur only (mobile-pass decision 1 (b)): a level
 * reports `N af M rétt`, and Keppnishamur keeps a best run. Progress saved before that
 * change held a `score` that was never reset and that both modes added to; none of it is
 * read.
 */
export interface ThermoProgress {
  /** "Gerist það af sjálfu sér?" has been gone through. Nothing in it is counted. */
  sjalfgengi?: boolean;
  /** The best round of Formerki ΔS. */
  entropySign?: RoundResult;
  /** The best finished round at each level. */
  practice?: Partial<Record<Difficulty, RoundResult>>;
  /** The best round of ΔG° og K. */
  gibbsK?: RoundResult;
  /** The best Keppnishamur run at each level, in points. */
  challengeBest?: Partial<Record<Difficulty, number>>;
  /** The longest run of right answers in any Keppnishamur run. */
  challengeBestStreak?: number;
}

/** Whether a new count replaces the saved one: a first count, a changed pool, or no worse. */
export function isBetter(best: RoundResult | undefined, next: RoundResult): boolean {
  return !best || best.total !== next.total || next.correct >= best.correct;
}
