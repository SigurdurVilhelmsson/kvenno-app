import { equilibria } from '../data';
import type { Equilibrium, Stress } from '../types';

/** Questions in a run, in Lærdómshamur and in Keppnishamur alike. */
export const RUN_LENGTH = 10;

/**
 * The equilibria of one run, in the order they are met: drawn at random from
 * the thirty and never twice in a run, so no question can come back after the
 * game has shown its answer.
 */
export function drawRun(count = RUN_LENGTH, random: () => number = Math.random): Equilibrium[] {
  const pool = [...equilibria];
  const drawn: Equilibrium[] = [];
  while (drawn.length < count && pool.length > 0) {
    drawn.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return drawn;
}

/** Keppnishamur puts a stress on the equilibrium itself. */
export function drawStress(eq: Equilibrium, random: () => number = Math.random): Stress {
  return eq.possibleStresses[Math.floor(random() * eq.possibleStresses.length)];
}

/** One stress on one equilibrium, to tell which have been asked. */
export const stressKey = (stress: Stress): string => `${stress.type}:${stress.target ?? ''}`;
