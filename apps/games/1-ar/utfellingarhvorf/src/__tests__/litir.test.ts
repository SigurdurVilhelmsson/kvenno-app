import { describe, expect, it } from 'vitest';

import { GLASSES } from '../data/kanna';
import { solidColor, solutionColor } from '../data/litir';
import { PRECIPITATING, SCENARIOS } from '../data/problems';

/** The colours the drawings give are the ones the sentences beside them name. */
describe('Útfellingarhvörf: colours of solutions and solids', () => {
  const white = solidColor('AgCl');
  const NAMED = [
    ['PbI₂', /skærgult/],
    ['Fe(OH)₃', /rauðbrúnt/i],
    ['CuS', /svart/],
    ['Ni(OH)₂', /ljósgrænt/],
    ['Ag₂CrO₄', /múrsteinsrautt/],
  ] as const;

  it('draws a coloured solid only where the sentence names its colour', () => {
    const named = new Map<string, RegExp>(NAMED);
    for (const { reaction, context } of PRECIPITATING) {
      const { formula } = reaction.precipitates[0];
      const word = named.get(formula);
      expect(solidColor(formula) === white, formula).toBe(!word);
      if (word) expect(context, formula).toMatch(word);
    }
    // Each colour stands for one solid.
    expect(new Set(NAMED.map(([formula]) => solidColor(formula))).size).toBe(NAMED.length);
    for (const glass of Object.values(GLASSES)) {
      if (!glass.solidColour) continue;
      const isWhite = solidColor(glass.reaction.precipitates[0].formula) === white;
      expect(isWhite).toBe(glass.solidColour === 'Hvítt');
    }
  });

  it('leaves the mixed solution colourless only where the coloured ion has come down', () => {
    let coloured = 0;
    for (const { id, reaction } of SCENARIOS) {
      const ions = reaction.reactants.flatMap((s) => [s.cation.formula, s.anion.formula]);
      const [solid] = reaction.precipitates;
      for (const ion of ions.filter((i) => solutionColor([i]))) {
        coloured += 1;
        expect([solid?.cation.formula, solid?.anion.formula], id).toContain(ion);
      }
    }
    expect(coloured).toBeGreaterThan(0);
  });
});
