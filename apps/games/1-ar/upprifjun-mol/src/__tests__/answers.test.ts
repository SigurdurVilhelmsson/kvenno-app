import { describe, expect, it } from 'vitest';

import { three } from '../data/make';
import { FINAL_TOPICS, MID_TOPICS } from '../data/topics';

/** Answers worked out by hand from the class's periodic table, beside what the code derives. */
const BY_HAND: Record<string, string> = {
  'stilla-al': '2Al + 6HCl → 2AlCl₃ + 3H₂',
  'stilla-nh3': '4NH₃ + 5O₂ → 4NO + 6H₂O',
  'stilla-fe': '2Fe₂O₃ + 3C → 4Fe + 3CO₂',
  'bruni-pentan': 'C₅H₁₂ + 8O₂ → 5CO₂ + 6H₂O',
  'bruni-butan': '2C₄H₁₀ + 13O₂ → 8CO₂ + 10H₂O',
  'bruni-propanon': 'C₃H₆O + 4O₂ → 3CO₂ + 3H₂O',
  'prosenta-n': '46,7 %',
  'prosenta-ca': '40,0 %',
  'prosenta-k': '38,7 %',
  'mol-soda': '47,7 g',
  'mol-sykur': '42,8 g',
  'mol-kopar': '47,9 g',
  'sameindir-co2': '11,0 g',
  'sameindir-vatn': '2,69 g',
  'sameindir-glukosi': '13,5 g',
  'atom-1': '2,0 mól af NH₃',
  'atom-2': '40,0 g af CH₄',
  'atom-3': '1,0 mól af C₂H₅OH',
  'reynslu-p': 'P₂O₅',
  'reynslu-s': 'Na₂S₂O₃',
  'reynslu-n': 'NH₂',
  'sameind-ribosi': 'C₅H₁₀O₅',
  'sameind-c-vitamin': 'C₆H₈O₆',
  'sameind-fosfor': 'P₄O₁₀',
  'gromm-fe': '17,5 g',
  'gromm-o2': '5,88 g',
  'gromm-co2': '35,9 g',
  'mest-ryd': '2,00 mól',
  'mest-so2': '2,40 mól',
  'mest-fecl3': '1,20 mól',
  'afgangur-ryd': '1,00 mól',
  'afgangur-h2s': '1,00 mól',
  'afgangur-gas': '0,200 mól',
  'heimtur-cu': '84,9 %',
  'heimtur-zn': '75,9 %',
  'heimtur-ca': '80,0 %',
  'botnfall-agcl': 'AgCl',
  'botnfall-baso4': 'BaSO₄',
  'botnfall-ekkert': 'Ekkert fellur út',
  'netto-pbi2': 'Pb²⁺ + 2I⁻ → PbI₂',
  'netto-caco3': 'Ca²⁺ + CO₃²⁻ → CaCO₃',
  'netto-mgoh2': 'Mg²⁺ + 2OH⁻ → Mg(OH)₂',
  'jon-na': '0,750 M',
  'jon-cl': '0,700 M',
  'jon-so4': '0,450 M',
  'thynning-hcl': '0,480 M',
  'thynning-naoh': '0,250 M',
  'thynning-cuso4': '0,0800 M',
  'styrkur-nacl': '0,599 M',
  'styrkur-naoh': '0,600 M',
  'styrkur-kno3': '0,237 M',
  'vigta-kcl': '8,95 g',
  'vigta-na2co3': '3,18 g',
  'vigta-glukosi': '16,2 g',
};

describe('the answers', () => {
  const tasks = [...new Set([...MID_TOPICS, ...FINAL_TOPICS].flatMap(({ variants }) => variants))];

  it('are the ones worked out by hand', () => {
    expect(Object.fromEntries(tasks.map(({ id, answer }) => [id, answer]))).toEqual(BY_HAND);
  });

  it('of the yields follow from the division as it is printed', () => {
    const yields = tasks.filter(({ id }) => id.startsWith('heimtur-'));
    expect(yields.length).toBe(3);
    for (const { id, why, answer } of yields) {
      const [, got, theory] = String(why).match(/([\d,]+) g \/ ([\d,]+) g/)!;
      const [a, b] = [got, theory].map((text) => Number(text.replace(',', '.')));
      expect(`${three((a / b) * 100)} %`, id).toBe(answer);
    }
  });
});
