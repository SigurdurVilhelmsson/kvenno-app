import { describe, expect, it } from 'vitest';

import { equilibria } from '../data/equilibria';
import { hintTiers, methodHint } from '../utils/hints';
import { calculateShift } from '../utils/le-chatelier';

/**
 * Every hint but the last says how to decide and never which way it shifts. The third used to
 * end every stress with the answer, while only the last counted as giving it away.
 */
const NAMES_A_DIRECTION =
  /til (hægri|vinstri)|engin hliðrun|breytir ekki|→|←|hliðrun (til|í)|jafnt →/i;

describe('the hints', () => {
  it('name no direction before the last, for every stress the game offers', () => {
    let checked = 0;
    for (const eq of equilibria) {
      for (const stress of eq.possibleStresses) {
        const tiers = hintTiers(eq, stress, calculateShift(eq, stress));
        expect(tiers).toHaveLength(4);
        for (const hint of tiers.slice(0, 3)) {
          expect(hint, `${eq.id} ${stress.type}: ${hint}`).not.toMatch(NAMES_A_DIRECTION);
        }
        expect(tiers[3]).toMatch(/^Rétt svar: /);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(80);
  });

  it('ask the student to count the gas, and print no counts', () => {
    const haber = equilibria.find((e) => e.id === 11)!;
    const hint = methodHint(haber, { type: 'increase-pressure', target: null });
    expect(hint).toContain('Leggðu saman stuðlana framan við efnin sem eru merkt (g)');
    // `Efni án tölu hefur stuðulinn 1` is the one number in it.
    expect(hint.match(/\d+/g)).toEqual(['1']);
  });
});
