/**
 * Particles in two boxes (the book, ch. 16.2). An arrangement says for each particle which box
 * it is in; it is kept as the letters in the left box, so `'BD'` is B and D on the left and A
 * and C on the right. With N particles there are 2ᴺ arrangements.
 */

export const PARTICLES = ['A', 'B', 'C', 'D'] as const;
export type Particle = (typeof PARTICLES)[number];

/** The letters in the left box, in alphabetical order. */
export type Arrangement = string;

/** Every arrangement there is, most on the left first. */
export const ARRANGEMENTS: Arrangement[] = Array.from(
  { length: 2 ** PARTICLES.length },
  (_, bits) => PARTICLES.filter((_, place) => bits & (1 << place)).join('')
).sort((a, b) => b.length - a.length || a.localeCompare(b));

/** The arrangements with this many particles in the left box. */
export const withLeft = (count: number): Arrangement[] =>
  ARRANGEMENTS.filter((arrangement) => arrangement.length === count);

/** The arrangement with one particle moved to the other box. */
export const moved = (arrangement: Arrangement, particle: Particle): Arrangement =>
  PARTICLES.filter((p) => (p === particle) !== arrangement.includes(p)).join('');

/** How many arrangements N particles have in two boxes. */
export const arrangementsOf = (particles: number): number => 2 ** particles;
