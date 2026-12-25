/**
 * The scale Árekstrarhermun reacts on, the collision demo under Stig 1.
 *
 * The simulation knows no kJ/mól. Its particles have a speed that follows the temperature and
 * an energy in units of its own, about 5 for a pair at 350 K, and until 2026-12-25 a pair had
 * to reach the number on the Ea slider itself: 40, at the setting Stig 1 starts on. A student
 * could watch for a minute and see nothing react. Siggi's ruling that day: a few reactions a
 * minute at the starting setting, more when it is hotter and fewer with a higher Ea.
 *
 * A true scale would show nothing either. At 350 K and 40 kJ/mól one collision in a million
 * has the energy (`e^(−Ea/RT)`, which the catalyst demo prints), so the demo lets far more of
 * them react and says so under the picture (`COLLISION_SCALE_NOTE`).
 *
 * The two numbers were chosen together, by running the demo for a minute at a time over both
 * sliders. Reactions in the first minute on a laptop, the mean of forty runs, out of the fifteen
 * that can happen:
 *
 * |       | Ea 20 | Ea 40 | Ea 60 | Ea 80 |
 * | ----- | ----- | ----- | ----- | ----- |
 * | 250 K | 8,8   | 0,8   | 0,0   | 0,0   |
 * | 300 K | 9,8   | 2,4   | 0,1   | 0,0   |
 * | 350 K | 11,3  | 4,8   | 0,7   | 0,0   |
 * | 400 K | 11,8  | 6,9   | 1,4   | 0,2   |
 * | 500 K | 12,9  | 9,3   | 4,3   | 1,2   |
 *
 * A phone's smaller box brings the particles together more often, so it shows a little more:
 * about six where the laptop shows five. The simulation moves one step a drawn frame, so a
 * screen that draws 120 frames a second doubles all of it.
 *
 * A higher share of rightly turned pairs with a higher energy scale gives the same start but a
 * cliff on both sides of it: nothing at 60 kJ/mól, and everything gone in seconds at 20.
 */

/** The simulation's energy that a pair has to bring for each kJ/mól on the Ea slider. */
export const ENERGY_PER_KJ = 0.3;

/** The share of hard enough collisions whose two particles are turned the right way. */
export const RIGHTLY_TURNED = 0.12;

/** The slider's Ea in the simulation's own energy. */
export function simulationEnergy(activationEnergy: number): number {
  return activationEnergy * ENERGY_PER_KJ;
}

/** Said under the picture at all times: it answers no question, and the scale is not true. */
export const COLLISION_SCALE_NOTE =
  'Hér leiðir miklu stærri hluti árekstra til hvarfs en í raun, svo að hvörfin sjáist.';
