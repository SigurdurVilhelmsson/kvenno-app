import { describe, expect, it } from 'vitest';

import { APPENDIX_D1_ACIDS } from '@shared/data/appendix-d';
import { formatScientific } from '@shared/utils';

import { getIndicatorColor, indicators } from '../data/indicators';
import { titrations } from '../data/titrations';
import {
  ACID,
  BASE,
  DECIMALS,
  KA,
  NEUTRALISATION,
  READINGS,
  WORKSHEET,
  acidByIndicator,
  acidByMeter,
  allSplitPH,
  aroundHalf,
  atomsOn,
  baseMolar,
  baseMolarMass,
  baseMolesIn,
  basePerAcid,
  buretteEndMl,
  curveKa,
  curvePKa,
  deviation,
  deviationOverIndicator,
  deviationRaw,
  endpointMl,
  equationText,
  equivalenceMl,
  halfMl,
  jumpMiddlePH,
  lastCoarseMl,
  meterTable,
  meterVolumes,
  neededGrams,
  neededMoles,
  pHAt,
  pastJumpMl,
  reading,
  rounded,
  startHydrogen,
  startShare,
  steepest,
  tablePKa,
  trueEquivalenceMl,
  turningPH,
  usedMl,
} from '../utils/ediksyrubekkur';
import { calculateWeakStrongPH } from '../utils/ph-calculations';

describe('the equation', () => {
  it('is balanced, one to one', () => {
    expect(atomsOn(NEUTRALISATION.left)).toEqual(atomsOn(NEUTRALISATION.right));
    expect(basePerAcid()).toBe(1);
    expect(equationText()).toBe('CH₃COOH(aq) + NaOH(aq) → CH₃COONa(aq) + H₂O(l)');
  });

  it('names the acid and the base of the worksheet', () => {
    expect(ACID).toBe(APPENDIX_D1_ACIDS.acetic.formula);
    expect(BASE).toBe('NaOH');
  });
});

describe('the NaOH solution', () => {
  it('weighs 1,00 g for 250 mL of 0,10 M', () => {
    expect(baseMolarMass()).toBe(40);
    expect(neededMoles()).toBeCloseTo(0.025, 12);
    expect(neededGrams()).toBe(1);
  });

  it('is 0,102 M from what the group weighed', () => {
    expect(baseMolar()).toBe(0.102);
    // The group did not hit the mass aimed at, or the step would teach nothing.
    expect(READINGS.weighedGrams).not.toBe(neededGrams());
    expect(baseMolar()).not.toBe(WORKSHEET.targetMolar);
  });
});

describe('the sýrufasti', () => {
  it('is the Appendix D value the game already titrates with', () => {
    const acetic = titrations.find((each) => each.analyte.formula === ACID);
    expect(acetic?.Ka).toBe(KA);
    expect(tablePKa()).toBe(4.74);
  });
});

describe('every pH', () => {
  it("is the game's own function for a weak acid and a strong base", () => {
    for (const ml of [0, 1, 10, 21, 21.5, 26.5]) {
      expect(pHAt(ml)).toBe(
        calculateWeakStrongPH(WORKSHEET.sampleMl, READINGS.acidMolar, KA, ml, baseMolar())
      );
    }
    expect(reading(0)).toBe(2.9);
  });
});

describe('the titration with litvísir', () => {
  it('uses fenólftalín, colourless below the pH it turns at', () => {
    const indicator = indicators.find((each) => each.id === WORKSHEET.indicator);
    expect(indicator?.name).toBe('Fenólftalín');
    expect(turningPH()).toBe(8.3);
    expect(getIndicatorColor(WORKSHEET.indicator, turningPH() - 0.01)).toBe('transparent');
  });

  it('ends on the first reading of the búretta past the equivalence point', () => {
    const end = endpointMl();
    expect(end).toBe(21.35);
    expect(pHAt(end)).toBeGreaterThanOrEqual(turningPH());
    expect(pHAt(end - WORKSHEET.readingMl)).toBeLessThan(turningPH());
    // One reading of the búretta, at most, past where the acid is used up.
    expect(end - trueEquivalenceMl()).toBeGreaterThan(0);
    expect(end - trueEquivalenceMl()).toBeLessThanOrEqual(WORKSHEET.readingMl);
    // The glass is pink there, not yet the litvísir's full colour.
    expect(getIndicatorColor(WORKSHEET.indicator, pHAt(end))).not.toBe('transparent');
  });

  it('reads 21,85 mL on a búretta that began at 0,50 mL', () => {
    expect(buretteEndMl()).toBe(21.85);
    expect(usedMl()).toBe(21.35);
    expect(buretteEndMl()).toBeLessThan(WORKSHEET.buretteMl);
  });

  it('gives 0,0871 M', () => {
    expect(acidByIndicator()).toBe(0.0871);
  });
});

describe('the titration with a pH meter', () => {
  it('stops every 1,0 mL and then every 0,5 mL, to 5 mL past the first titration', () => {
    const volumes = meterVolumes();
    expect(volumes[0]).toBe(0);
    expect(lastCoarseMl()).toBe(16);
    expect(volumes.slice(0, 17)).toEqual(Array.from({ length: 17 }, (_, i) => i));
    expect(volumes.slice(17, 20)).toEqual([16.5, 17, 17.5]);
    expect(volumes.at(-1)).toBe(26.5);
    expect(volumes).toHaveLength(38);
    // The fine steps cover the worksheet's window on both sides of the first end.
    expect(lastCoarseMl() + WORKSHEET.fineStepMl).toBeGreaterThanOrEqual(
      usedMl() - WORKSHEET.windowMl
    );
    expect(volumes.at(-1)).toBeGreaterThanOrEqual(usedMl() + WORKSHEET.windowMl);
    expect(volumes.at(-1)).toBeLessThan(WORKSHEET.buretteMl);
  });

  it('rises all the way', () => {
    const table = meterTable();
    for (let i = 1; i < table.length; i++) {
      expect(table[i].pH).toBeGreaterThan(table[i - 1].pH);
    }
  });

  it('is steepest between 21,0 and 21,5 mL, around the true equivalence point', () => {
    const { from, to } = steepest();
    expect([from.ml, to.ml]).toEqual([21, 21.5]);
    expect([from.pH, to.pH]).toEqual([6.56, 10.59]);
    expect(trueEquivalenceMl()).toBeGreaterThan(from.ml);
    expect(trueEquivalenceMl()).toBeLessThan(to.ml);
    expect(equivalenceMl()).toBe(21.25);
    expect(jumpMiddlePH()).toBe(8.6);
  });

  it('gives 0,0867 M', () => {
    expect(acidByMeter()).toBe(0.0867);
  });

  it('rises slowly through the stuðpúðasvæði', () => {
    // The prediction: the first 2 mL raise pH by more than the next 14 do per mL.
    expect(reading(1)).toBe(3.47);
    expect(reading(2)).toBe(3.77);
    expect(reading(lastCoarseMl())).toBe(5.22);
    const firstRise = reading(2) - reading(0);
    const kept = reading(0) + (firstRise / 2) * lastCoarseMl();
    expect(kept).toBeGreaterThan(8);
    expect(reading(lastCoarseMl())).toBeLessThan(6);
  });
});

describe('the two methods', () => {
  it('are half a percent apart, whichever of them is divided by', () => {
    expect(deviation()).toBe(0.5);
    expect(deviationRaw()).toBeCloseTo(0.46, 2);
    expect(deviationOverIndicator()).toBeCloseTo(0.46, 2);
  });

  it('are both within half a percent of the acid on the shelf', () => {
    for (const found of [acidByIndicator(), acidByMeter()]) {
      expect(Math.abs(found - READINGS.acidMolar) / READINGS.acidMolar).toBeLessThan(0.005);
    }
  });
});

describe('the pKₐ', () => {
  it('is read half-way to the equivalence point', () => {
    expect(halfMl()).toBe(10.6);
    expect(curvePKa()).toBe(4.74);
    expect(curvePKa()).toBe(tablePKa());
  });

  it('lies between the readings at 10 and 11 mL', () => {
    const { from, to } = aroundHalf();
    expect([from.ml, to.ml]).toEqual([10, 11]);
    expect([from.pH, to.pH]).toEqual([4.69, 4.77]);
    expect(curvePKa()).toBeGreaterThan(from.pH);
    expect(curvePKa()).toBeLessThan(to.pH);
  });

  it('gives the sýrufasti of the table', () => {
    expect(formatScientific(curveKa())).toBe(formatScientific(KA));
  });
});

describe('what is recorded', () => {
  it('has the decimals a búretta and a pH meter are read to', () => {
    expect(DECIMALS.ml).toBe(2);
    expect(DECIMALS.pH).toBe(2);
  });
});

describe('what the worked answers print', () => {
  it('prints the mól of NaOH so that each answer can be followed on a calculator', () => {
    expect(baseMolesIn(usedMl())).toBe(0.002178);
    expect(rounded(baseMolesIn(usedMl()) / (WORKSHEET.sampleMl / 1000), DECIMALS.acidMolar)).toBe(
      acidByIndicator()
    );
    expect(baseMolesIn(equivalenceMl())).toBe(0.002168);
    expect(
      rounded(baseMolesIn(equivalenceMl()) / (WORKSHEET.sampleMl / 1000), DECIMALS.acidMolar)
    ).toBe(acidByMeter());
  });

  it('finds that little of the acid has given off its H⁺ at the start', () => {
    expect(startHydrogen()).toBe(0.00126);
    expect(rounded((0.00126 / acidByIndicator()) * 100, 1)).toBe(1.4);
    expect(rounded(startShare(), 1)).toBe(1.4);
    expect(allSplitPH()).toBe(1.1);
    expect(reading(0)).toBeGreaterThan(allSplitPH() + 1);
  });

  it('draws the curve one fine step past the jump before the last five mL', () => {
    expect(pastJumpMl()).toBe(22);
    expect(meterVolumes()).toContain(pastJumpMl());
  });
});
