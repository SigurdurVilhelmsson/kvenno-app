import { describe, expect, it } from 'vitest';

import {
  GLASSES,
  KANNA_PREDICTIONS,
  ionList,
  mixedLine,
  pairingsOf,
  solidOf,
  type GlassId,
} from '../data/kanna';
import { SCENARIOS } from '../data/problems';
import { makeSalt, react, solubility } from '../engine/precipitation';

/**
 * Kanna's five predictions. Their outcomes are derived from the engine, so
 * what is held here is the chemistry they rest on (stated once, as facts the
 * school's table gives), that each can be answered from its own options, and
 * that the reasoning an explanation appeals to was really on screen earlier.
 */

const byId = Object.fromEntries(KANNA_PREDICTIONS.map((p) => [p.id, p]));
const labelOf = (id: string) => {
  const p = byId[id];
  return p.options.find((o) => o.id === p.outcome)!.label;
};

describe('the glasses', () => {
  it('give the solids the school table gives', () => {
    expect(solidOf(GLASSES.silfur).formula).toBe('AgCl');
    expect(solidOf(GLASSES.kalium).formula).toBe('AgCl');
    expect(GLASSES.ekkert.reaction.formsPrecipitate).toBe(false);
    expect(solidOf(GLASSES.bly).formula).toBe('PbI₂');
  });

  it('are solutions: every bottle holds a salt that dissolves', () => {
    for (const glass of Object.values(GLASSES)) {
      for (const salt of glass.reaction.reactants) {
        expect(solubility(salt).soluble, salt.formula).toBe(true);
      }
    }
  });

  it('agree with the pouring bench where it pours the same two bottles', () => {
    const bench = (id: string) => SCENARIOS.find((s) => s.id === id)!.reaction;
    const same: [GlassId, string][] = [
      ['silfur', 'agno3-nacl'],
      ['ekkert', 'nacl-kno3'],
      ['bly', 'pbno3-ki'],
    ];
    for (const [glass, scenario] of same) {
      const mine = GLASSES[glass].reaction;
      const theirs = bench(scenario);
      expect(mine.reactants.map((r) => r.formula)).toEqual(theirs.reactants.map((r) => r.formula));
      expect(mine.precipitates.map((p) => p.formula)).toEqual(
        theirs.precipitates.map((p) => p.formula)
      );
    }
  });

  it('name a colour for every solid and none for a clear glass', () => {
    for (const glass of Object.values(GLASSES)) {
      expect(Boolean(glass.solidColour)).toBe(glass.reaction.formsPrecipitate);
    }
  });

  it('list their four ions in words', () => {
    expect(ionList(GLASSES.silfur)).toBe('Ag⁺, NO₃⁻, Na⁺ og Cl⁻');
    expect(ionList(GLASSES.bly)).toBe('Pb²⁺, NO₃⁻, K⁺ og I⁻');
  });
});

describe('the four pairings of a glass', () => {
  it('are the two bottles and the two new pairs, each once', () => {
    for (const glass of Object.values(GLASSES)) {
      const pairs = pairingsOf(glass);
      expect(pairs).toHaveLength(4);
      expect(new Set(pairs.map((p) => p.id)).size).toBe(4);
      expect(pairs.filter((p) => p.fromBottle).map((p) => p.salt.formula)).toEqual(
        glass.reaction.reactants.map((r) => r.formula)
      );
      // A new pair takes its cation from one bottle and its anion from the other.
      const [a, b] = glass.reaction.reactants;
      const fresh = pairs.filter((p) => !p.fromBottle).map((p) => p.salt.formula);
      expect(fresh).toEqual([
        makeSalt(a.cation.formula, b.anion.formula).formula,
        makeSalt(b.cation.formula, a.anion.formula).formula,
      ]);
    }
  });

  it('mark as not dissolving exactly the solids of the glass', () => {
    for (const glass of Object.values(GLASSES)) {
      const solid = pairingsOf(glass)
        .filter((p) => !p.soluble)
        .map((p) => p.salt.formula);
      expect(solid).toEqual(glass.reaction.precipitates.map((p) => p.formula));
    }
  });
});

describe('the predictions', () => {
  it('are five, each with two to four options and its outcome among them', () => {
    expect(KANNA_PREDICTIONS.map((p) => p.id)).toEqual([
      'silfur',
      'par',
      'felagi',
      'ekkert',
      'bly',
    ]);
    for (const p of KANNA_PREDICTIONS) {
      expect(p.options.length, p.id).toBeGreaterThanOrEqual(2);
      expect(p.options.length, p.id).toBeLessThanOrEqual(4);
      expect(new Set(p.options.map((o) => o.id)).size, p.id).toBe(p.options.length);
      expect(new Set(p.options.map((o) => o.label)).size, p.id).toBe(p.options.length);
      expect(
        p.options.filter((o) => o.id === p.outcome),
        p.id
      ).toHaveLength(1);
    }
  });

  it('have the outcomes the glasses give', () => {
    expect(labelOf('silfur')).toBe('Fast efni myndast og glasið verður skýjað.');
    expect(labelOf('par')).toBe('Ag⁺ og Cl⁻');
    expect(labelOf('felagi')).toBe('Sama botnfall og áðan, AgCl.');
    expect(labelOf('ekkert')).toBe('Ekkert sést. Lausnin er áfram tær.');
    expect(labelOf('bly')).toBe('Botnfall myndast: PbI₂.');
  });

  it('follow the engine, not a typed answer: another glass gives another outcome', () => {
    // The same derivation, run on the glasses in the other order.
    const cloudy = (a: [string, string], b: [string, string]) =>
      react(makeSalt(...a), makeSalt(...b)).formsPrecipitate;
    expect(cloudy(['Ag⁺', 'NO₃⁻'], ['Na⁺', 'Cl⁻'])).toBe(byId.silfur.outcome === 'botnfall');
    expect(cloudy(['Na⁺', 'Cl⁻'], ['K⁺', 'NO₃⁻'])).toBe(byId.ekkert.outcome === 'botnfall');
  });

  it('do not keep the outcome at one place in the list', () => {
    const places = KANNA_PREDICTIONS.map((p) => p.options.findIndex((o) => o.id === p.outcome));
    expect(new Set(places).size).toBeGreaterThan(1);
  });

  it('offer, for the pair question, every pairing of the four ions', () => {
    expect(byId.par.options.map((o) => o.label)).toEqual([
      'Ag⁺ og NO₃⁻',
      'Na⁺ og Cl⁻',
      'Ag⁺ og Cl⁻',
      'Na⁺ og NO₃⁻',
    ]);
  });

  it('offer, for the last glass, nothing or either new pair as the solid', () => {
    expect(byId.bly.options.map((o) => o.label)).toEqual([
      'Ekkert sést. Lausnin er áfram tær.',
      'Botnfall myndast: PbI₂.',
      'Botnfall myndast: KNO₃.',
    ]);
  });

  it('print no missing value', () => {
    for (const p of KANNA_PREDICTIONS) {
      const text = [p.setup, p.question, p.explanation, ...p.options.map((o) => o.label)].join(' ');
      // A whole word: the formula NaNO₃ is no missing number.
      expect(text, p.id).not.toMatch(/undefined|\bNaN\b|\[object/);
    }
  });
});

describe('what an explanation says was seen earlier really was', () => {
  const seenDissolved = (upTo: number): Set<string> => {
    // Dissolved on screen so far: every bottle, and every new pair that stayed
    // in solution in a glass already poured.
    const seen = new Set<string>();
    for (const p of KANNA_PREDICTIONS.slice(0, upTo)) {
      for (const pair of pairingsOf(GLASSES[p.glass])) {
        if (pair.soluble) seen.add(pair.salt.formula);
      }
    }
    return seen;
  };
  const place = (id: string) => KANNA_PREDICTIONS.findIndex((p) => p.id === id);

  it('the fourth glass: both new pairs had stayed dissolved before', () => {
    const seen = seenDissolved(place('ekkert'));
    const fresh = pairingsOf(GLASSES.ekkert).filter((p) => !p.fromBottle);
    expect(fresh.map((p) => p.salt.formula)).toEqual(['NaNO₃', 'KCl']);
    for (const pair of fresh) expect(seen.has(pair.salt.formula), pair.salt.formula).toBe(true);
    expect(byId.ekkert.explanation).toContain('NaNO₃ og KCl');
  });

  it('the last glass: the pair ruled out had been a clear solution, the other never met', () => {
    const seen = seenDissolved(place('bly'));
    expect(seen.has('KNO₃')).toBe(true);
    const metBefore = KANNA_PREDICTIONS.slice(0, place('bly')).some((p) =>
      GLASSES[p.glass].ions.some((ion) => ion === 'Pb²⁺' || ion === 'I⁻')
    );
    expect(metBefore).toBe(false);
    expect(byId.bly.explanation).toMatch(/^KNO₃ gat það ekki verið: K⁺ og NO₃⁻ voru saman/);
  });

  it('the third glass: the second bottle differs from the first glass only in its cation', () => {
    const [, first] = GLASSES.silfur.reaction.reactants;
    const [same, second] = GLASSES.kalium.reaction.reactants;
    expect(same.formula).toBe(GLASSES.silfur.reaction.reactants[0].formula);
    expect(second.anion.formula).toBe(first.anion.formula);
    expect(second.cation.formula).not.toBe(first.cation.formula);
  });
});

describe('what the poured glass says', () => {
  it('names the solid only when asked to', () => {
    expect(mixedLine(GLASSES.silfur, false)).toBe(
      'Hvítt fast efni myndast og sest á botninn. Það heitir botnfall.'
    );
    expect(mixedLine(GLASSES.silfur, false)).not.toContain('AgCl');
    expect(mixedLine(GLASSES.kalium, true)).toBe('Hvítt botnfall myndast: AgCl');
    expect(mixedLine(GLASSES.bly, true)).toBe('Gult botnfall myndast: PbI₂');
  });

  it('uses the bench’s own words for a glass that stays clear', () => {
    expect(mixedLine(GLASSES.ekkert, true)).toBe('Ekkert botnfall. Lausnin er áfram tær.');
    expect(mixedLine(GLASSES.ekkert, false)).toBe('Ekkert botnfall. Lausnin er áfram tær.');
  });
});
