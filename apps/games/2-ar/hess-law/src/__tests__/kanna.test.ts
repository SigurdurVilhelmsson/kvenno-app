import { describe, expect, it } from 'vitest';

import {
  CUPS,
  KANNA_STEPS,
  KANNA_SUMMARY,
  LEDGER,
  LEDGER_ROWS,
  SAME_HEAT,
  ledgerHeatJ,
  riseIn,
} from '../data/kanna';
import { C_WATER } from '../data/varmabekkur';

/**
 * Kanna's two steps with numbers are worked out from the worksheet's specific heat for
 * water, not typed in, so the opening and Varmatilraunin cannot disagree. These hold the
 * arithmetic the text prints and that each question's outcome is one of its options.
 */

const numberIn = (text: string) =>
  Number(
    text
      .replace(',', '.')
      .replace('−', '-')
      .replace(/[^\d.+-]/g, '')
  );

describe('Kanna data', () => {
  it('asks five predictions, each with its outcome among two to four options', () => {
    expect(KANNA_STEPS.map((step) => step.id)).toEqual([
      'handhitari',
      'bakstur',
      'tvo-glos',
      'bokhald',
      'vir',
    ]);
    for (const step of KANNA_STEPS) {
      const ids = step.options.map((option) => option.id);
      expect(ids.length, step.id).toBeGreaterThanOrEqual(2);
      expect(ids.length, step.id).toBeLessThanOrEqual(4);
      expect(new Set(ids).size, step.id).toBe(ids.length);
      expect(ids, step.id).toContain(step.outcome);
      expect(new Set(step.options.map((o) => o.label)).size, step.id).toBe(ids.length);
    }
  });

  it('never gives the outcome away in the set-up or the question', () => {
    for (const step of KANNA_STEPS) {
      const asked = `${step.setup} ${step.question}`;
      expect(asked, step.id).not.toMatch(/útverm|innverm|q [<>] 0/);
    }
  });

  it('warms the smaller cup twice as far, by q = c × m × ΔT', () => {
    const small = riseIn(SAME_HEAT.small);
    const large = riseIn(SAME_HEAT.large);
    expect(C_WATER * SAME_HEAT.small * small).toBeCloseTo(SAME_HEAT.heatJ, 6);
    expect(C_WATER * SAME_HEAT.large * large).toBeCloseTo(SAME_HEAT.heatJ, 6);
    expect(small / large).toBeCloseTo(2, 9);
    // The readings the cups print are the start plus that rise, to the thermometer's digit.
    expect(CUPS.map((cup) => cup.before)).toEqual(['20,0 °C', '20,0 °C']);
    expect(CUPS.map((cup) => cup.after)).toEqual(['30,0 °C', '25,0 °C']);
    const step = KANNA_STEPS.find((s) => s.id === 'tvo-glos')!;
    expect(step.setup).toContain('4,18 kJ');
    expect(step.explanation).toContain('um 10,0 °C á móti 5,0 °C');
    expect(step.options.find((o) => o.id === step.outcome)!.label).toContain('100 g');
  });

  it("keeps the ledger's books: what the water took up, the reaction gave off", () => {
    expect(ledgerHeatJ).toBeCloseTo(C_WATER * LEDGER.waterG * LEDGER.deltaT, 9);
    const step = KANNA_STEPS.find((s) => s.id === 'bokhald')!;
    expect(step.setup).toContain('4,18 J/(g·°C) × 100 g × 5,0 °C = 2090 J, eða 2,09 kJ');
    expect(step.options.map((o) => o.label)).toEqual(['+2,09 kJ', '−2,09 kJ', '0 kJ']);
    expect(step.options.find((o) => o.id === step.outcome)!.label).toBe('−2,09 kJ');

    const [surroundings, system, total] = LEDGER_ROWS.map((row) => numberIn(row.heat));
    expect(surroundings).toBeGreaterThan(0);
    expect(system).toBe(-surroundings);
    expect(surroundings + system).toBe(total);
  });

  it('hands over to part 1 by naming ΔH', () => {
    expect(KANNA_SUMMARY).toContain('ΔH');
    expect(KANNA_SUMMARY).toContain('Formerki ΔH og reglurnar tvær');
  });
});
