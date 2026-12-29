import { describe, expect, it } from 'vitest';

import {
  FLAT_CROSS,
  KANNA_STEPS,
  KANNA_SUMMARY,
  PAPER_ANGLE,
  TETRAHEDRAL_ANGLE,
  WATER_ANGLE,
  WATER_SITES,
  degrees,
} from '../data/kanna';
import {
  ARROW_RULE,
  CO2,
  H2O,
  LONG_BOND,
  NONPOLAR,
  QUESTION,
  RULE,
  SHAPE_NAME,
  SHORT_BOND,
  SKAUTUN_ITEMS,
  answerOf,
  atEnd,
  bondKinds,
  difference,
  drawingLabel,
  electronegativityLine,
  explanation,
  firstMiss,
  optionLabel,
  optionsOf,
  sumLabel,
} from '../data/skautun';
import { polarity, sitesOf, type PolarMolecule } from '../utils/dipoles';

/**
 * The words of the practice Skautuð eða óskautuð? and of Kanna. The verdict on each molecule is
 * held to the book in `dipoles.test.ts`; here it is what the student reads: three options in a
 * fixed order, a first wrong verdict that never points at the answer, and a reasoning that
 * agrees with the arrows drawn.
 */

const byId = (id: string) => {
  const item = SKAUTUN_ITEMS.find((m) => m.id === id);
  if (!item) throw new Error(`No item ${id}`);
  return item;
};

const EVERY: PolarMolecule[] = [...SKAUTUN_ITEMS, CO2, H2O, SHORT_BOND, LONG_BOND];

describe('the molecules asked', () => {
  it('are eight, each with a name, a formula and a shape its atoms fill', () => {
    expect(SKAUTUN_ITEMS).toHaveLength(8);
    for (const item of SKAUTUN_ITEMS) {
      expect(item.name.length).toBeGreaterThan(3);
      expect(item.formula.length).toBeGreaterThan(1);
      expect(SHAPE_NAME[item.shape]).toBeTruthy();
      expect(sitesOf(item)).toHaveLength(item.outer.length);
    }
    expect(new Set(SKAUTUN_ITEMS.map((m) => m.id)).size).toBe(8);
    expect(new Set(SKAUTUN_ITEMS.map((m) => m.formula)).size).toBe(8);
  });

  it('leave out the two molecules the example works through', () => {
    const asked = SKAUTUN_ITEMS.map((m) => m.formula);
    expect(asked).not.toContain(CO2.formula);
    expect(asked).not.toContain(H2O.formula);
  });

  it('have both verdicts among them, and a polar one at each kind of end', () => {
    const answers = SKAUTUN_ITEMS.map(answerOf);
    expect(answers.filter((a) => a === NONPOLAR)).toHaveLength(4);
    // The negative end is the central atom in some and the outer atoms in others, so
    // neither "the middle" nor "the outside" is a rule that answers them.
    const polar = SKAUTUN_ITEMS.filter((m) => answerOf(m) !== NONPOLAR);
    expect(polar.some((m) => answerOf(m) === m.central)).toBe(true);
    expect(polar.some((m) => answerOf(m) !== m.central)).toBe(true);
  });

  it('open on a single bond and end on the largest shapes', () => {
    expect(SKAUTUN_ITEMS[0].outer).toHaveLength(1);
    const counts = SKAUTUN_ITEMS.map((m) => m.outer.length);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
  });
});

describe('the three options', () => {
  it.each(EVERY.map((m) => [m.formula, m] as const))(
    '%s: either end, then no end, in that order',
    (_formula, molecule) => {
      const options = optionsOf(molecule);
      expect(options).toHaveLength(3);
      expect(options.map((o) => o.id)).toEqual([...molecule.ends, NONPOLAR]);
      expect(options[0].label).toMatch(/^Skautuð: neikvæði endinn er við /);
      expect(options[1].label).toMatch(/^Skautuð: neikvæði endinn er við /);
      expect(options[2].label).toMatch(/^Óskautuð: /);
      expect(new Set(options.map((o) => o.label)).size).toBe(3);
    }
  );

  it('name an end by one atom or by several', () => {
    const water = optionsOf(H2O).map((o) => o.label);
    expect(water).toContain('Skautuð: neikvæði endinn er við O-atómið');
    expect(water).toContain('Skautuð: neikvæði endinn er við H-atómin');
    const chloro = byId('ch3cl');
    expect(atEnd(chloro, 'Cl')).toBe('við Cl-atómið');
    expect(atEnd(chloro, 'H')).toBe('við H-atómin');
    expect(atEnd(byId('hf'), 'H')).toBe('við H-atómið');
  });

  it('speak of one bond where there is one, and of the sum where there are several', () => {
    expect(optionLabel(byId('hf'), NONPOLAR)).toBe('Óskautuð: tengið er óskautað');
    for (const item of SKAUTUN_ITEMS.filter((m) => m.outer.length > 1)) {
      expect(optionLabel(item, NONPOLAR)).toBe('Óskautuð: tvískautsvægi tengjanna jafnast út');
    }
  });

  it('hold the right answer, which is one of them', () => {
    for (const molecule of EVERY) {
      const ids = optionsOf(molecule).map((o) => o.id);
      expect(ids).toContain(answerOf(molecule));
    }
    expect(() => optionLabel(H2O, 'N')).toThrow(/has no option N/);
  });

  it('do not give the answer away by its place: it is not the same place every time', () => {
    const places = SKAUTUN_ITEMS.map((m) =>
      optionsOf(m)
        .map((o) => o.id)
        .indexOf(answerOf(m))
    );
    expect(new Set(places).size).toBeGreaterThan(1);
    // No place holds the answer more than half the time.
    for (const place of [0, 1, 2]) {
      expect(places.filter((p) => p === place).length).toBeLessThanOrEqual(4);
    }
  });
});

describe('the values to compare', () => {
  it("are the book's, lowest first, with a comma", () => {
    expect(electronegativityLine(byId('h2s'))).toBe('H 2,1 · S 2,5');
    expect(electronegativityLine(byId('ch3cl'))).toBe('H 2,1 · C 2,5 · Cl 3,0');
    expect(electronegativityLine(byId('hf'))).toBe('H 2,1 · F 4,0');
    for (const item of SKAUTUN_ITEMS) {
      expect(electronegativityLine(item)).not.toMatch(/\d\.\d/);
    }
  });

  it('print a difference to one decimal', () => {
    expect(difference(0.4)).toBe('0,4');
    expect(difference(2)).toBe('2,0');
    // 3,0 − 2,5 in floating point is not 0,5 to the last bit.
    expect(difference(3.0 - 2.5)).toBe('0,5');
  });

  it('give one bond of each kind, in the order met', () => {
    expect(bondKinds(byId('ch3cl')).map((m) => m.atom)).toEqual(['Cl', 'H']);
    expect(bondKinds(byId('sf6')).map((m) => m.atom)).toEqual(['F']);
  });
});

describe('a first wrong try', () => {
  const wrongPicks = (molecule: PolarMolecule) =>
    optionsOf(molecule)
      .map((o) => o.id)
      .filter((id) => id !== answerOf(molecule));

  it('is told what its own answer claims, and never which answer is right', () => {
    for (const item of SKAUTUN_ITEMS) {
      const right = answerOf(item);
      for (const picked of wrongPicks(item)) {
        const told = firstMiss(item, picked);
        expect(told.length).toBeGreaterThan(20);
        // It does not print the right option, nor say where the right end is.
        expect(told).not.toContain(optionLabel(item, right));
        if (right !== NONPOLAR) {
          expect(told).not.toContain(atEnd(item, right));
          expect(told).not.toContain(`að ${right}`);
        } else {
          expect(told).not.toMatch(/óskautuð|summan er núll/i);
        }
        // Nor does it say that the chosen answer is wrong in a way that leaves only one other:
        // no word on which of the two remaining options to take.
        expect(told).not.toMatch(/Rétt svar/);
      }
    }
  });

  it('gives no number: the differences are for the student to work out', () => {
    for (const item of SKAUTUN_ITEMS) {
      for (const picked of wrongPicks(item)) {
        expect(firstMiss(item, picked)).not.toMatch(/\d/);
      }
    }
  });

  it('says the same thing whatever the molecule, for the same kind of choice', () => {
    // A hint that changed with the right answer would tell it. For molecules of several bonds
    // the text depends only on the option chosen.
    const several = SKAUTUN_ITEMS.filter((m) => m.outer.length > 1);
    const forNonpolar = new Set(
      several.filter((m) => answerOf(m) !== NONPOLAR).map((m) => firstMiss(m, NONPOLAR))
    );
    expect(forNonpolar.size).toBe(1);
    for (const item of several) {
      for (const picked of wrongPicks(item).filter((id) => id !== NONPOLAR)) {
        expect(firstMiss(item, picked)).toBe(
          `Neikvæði endinn er ${atEnd(item, picked)} ef summa tvískautsvægja tengjanna vísar þangað. Teiknaðu ör við hvert tengi, að rafneikvæðara atóminu, og gáðu hvort örvarnar jafnast út í þessari lögun.`
        );
      }
    }
  });

  it('is never asked about the right answer', () => {
    for (const item of SKAUTUN_ITEMS) {
      expect(() => firstMiss(item, answerOf(item))).toThrow(/not a miss/);
    }
  });
});

describe('the reasoning under the last verdict', () => {
  it('ends on the verdict the arrows give', () => {
    for (const molecule of EVERY) {
      const text = explanation(molecule);
      const verdict = polarity(molecule);
      if (verdict.polar) {
        expect(text).toContain(`Neikvæði endinn er ${atEnd(molecule, verdict.negativeEnd)}.`);
        expect(text).not.toMatch(/óskautuð/);
      } else {
        expect(text).toMatch(/sameindin er óskautuð\.$|Sameindin er óskautuð\.$/);
        expect(text).not.toContain('Neikvæði endinn');
      }
    }
  });

  it('gives each kind of bond its difference and where its arrow points', () => {
    expect(explanation(byId('ch3cl'))).toContain(
      'C–Cl: munurinn á rafneikvæðni er 0,5 og tvískautsvægi tengisins vísar að Cl. C–H: munurinn á rafneikvæðni er 0,4 og tvískautsvægi tengisins vísar að C.'
    );
    expect(explanation(byId('nh3'))).toContain(
      'N–H: munurinn á rafneikvæðni er 0,9 og tvískautsvægi tengisins vísar að N.'
    );
    expect(explanation(byId('bf3'))).toContain(
      'B–F: munurinn á rafneikvæðni er 2,0 og tvískautsvægi tengisins vísar að F.'
    );
  });

  it('counts the bonds in the genitive, after tvískautsvægi tengjanna', () => {
    expect(explanation(byId('h2s'))).toContain('Tvískautsvægi tengjanna tveggja jafnast ekki út');
    expect(explanation(byId('bf3'))).toContain('Tvískautsvægi tengjanna þriggja eru jafnstór');
    expect(explanation(byId('ch4'))).toContain('Tvískautsvægi tengjanna fjögurra eru jafnstór');
    expect(explanation(byId('pf5'))).toContain('Tvískautsvægi tengjanna fimm eru jafnstór');
    expect(explanation(byId('sf6'))).toContain('Tvískautsvægi tengjanna sex eru jafnstór');
    for (const molecule of EVERY) expect(explanation(molecule)).not.toContain('undefined');
  });

  it('speaks of one bond as one', () => {
    const text = explanation(byId('hf'));
    expect(text).toContain('Í sameindinni er aðeins eitt tengi');
    expect(text).toContain('Neikvæði endinn er við F-atómið.');
    expect(text).not.toContain('Tvískautsvægi tengjanna');
  });

  it('prints every number with a comma', () => {
    for (const molecule of EVERY) expect(explanation(molecule)).not.toMatch(/\d\.\d/);
  });
});

describe('what a screen reader is told', () => {
  it('names the atoms and the shape, and the arrows only once they are drawn', () => {
    const item = byId('nh3');
    const before = drawingLabel(item, false);
    expect(before).toBe('NH₃, þríhyrningslaga pýramídi: N tengt H, H, H.');
    expect(before).not.toMatch(/tvískautsvæg|vísar/);
    const after = drawingLabel(item, true);
    expect(after.startsWith(before)).toBe(true);
    expect(after).toContain('tvískautsvægi tengisins vísar að N');
  });

  it('tells the sum as the arrows show it', () => {
    expect(sumLabel(byId('ch4'))).toBe(
      'Tvískautsvægi tengjanna lögð saman: þau enda þar sem þau byrja, summan er núll.'
    );
    expect(sumLabel(byId('ch3cl'))).toBe('Tvískautsvægi tengjanna lögð saman: summan vísar að Cl.');
  });
});

describe('the rule', () => {
  it("is the book's two conditions, and the question asks both things", () => {
    expect(RULE).toContain('að minnsta kosti eitt skautað tengi');
    expect(RULE).toContain('tvískautsvægi tengjanna jafnast ekki út');
    expect(ARROW_RULE).toContain('að rafneikvæðara atóminu');
    expect(QUESTION).toBe('Er sameindin skautuð og hvar er þá neikvæði endinn?');
  });
});

describe('Kanna', () => {
  it('is three predictions, each with its outcome among its options', () => {
    expect(KANNA_STEPS.map((s) => s.id)).toEqual(['metan', 'vatn', 'svid']);
    for (const step of KANNA_STEPS) {
      const ids = step.options.map((o) => o.id);
      expect(ids).toContain(step.outcome);
      expect(new Set(ids).size).toBe(ids.length);
      expect(new Set(step.options.map((o) => o.label)).size).toBe(ids.length);
      expect(step.options.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("works its angles out: 90° on paper, the book's 109,5° in the molecule", () => {
    expect(PAPER_ANGLE).toBeCloseTo(90, 10);
    expect(TETRAHEDRAL_ANGLE).toBe(109.5);
    expect(degrees(TETRAHEDRAL_ANGLE)).toBe('109,5°');
    expect(degrees(PAPER_ANGLE)).toBe('90°');
    expect(degrees(WATER_ANGLE)).toBe('104,5°');
    expect(FLAT_CROSS).toHaveLength(4);
  });

  it("draws water's two bonds at the measured angle", () => {
    const [a, b] = WATER_SITES;
    const angle = (Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 180) / Math.PI;
    expect(angle).toBeCloseTo(104.5, 10);
  });

  it('holds each outcome to the book: the tetrahedral angle, a little less, and water alone', () => {
    const [metan, vatn, svid] = KANNA_STEPS;
    expect(metan.options.find((o) => o.id === metan.outcome)?.label).toBe('109,5°');
    expect(vatn.outcome).toBe('minna');
    expect(vatn.explanation).toContain('104,5°');
    expect(svid.outcome).toBe('h2o');
    expect(svid.options.find((o) => o.id === svid.outcome)?.label).toBe('Aðeins vatn');
  });

  it('does not answer a question in its own set-up', () => {
    const [metan, vatn, svid] = KANNA_STEPS;
    expect(metan.setup).not.toContain('109,5');
    expect(metan.question).not.toContain('109,5');
    expect(vatn.setup + vatn.question).not.toMatch(/104,5|minna|bogin/);
    expect(svid.setup + svid.question).not.toMatch(/óskautuð|jafnast út|línuleg|beyg/i);
  });

  it('prints every number with a comma', () => {
    for (const step of KANNA_STEPS) {
      const text = [
        step.setup,
        step.question,
        step.explanation,
        ...step.options.map((o) => o.label),
      ].join(' ');
      expect(text).not.toMatch(/\d\.\d/);
    }
    expect(KANNA_SUMMARY).not.toMatch(/\d\.\d/);
  });
});
