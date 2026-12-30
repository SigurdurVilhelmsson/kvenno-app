// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';

import App from '../App';
import { CatalystEffectDemo } from '../components/CatalystEffectDemo';
import { CollisionDemo } from '../components/CollisionDemo';
import { HeildunScreen } from '../components/HeildunScreen';
import { MaxwellBoltzmann } from '../components/MaxwellBoltzmann';
import { challenges as level1 } from '../data/level1-questions';
import { challenges as level2 } from '../data/level2-questions';
import { challenges as level3 } from '../data/level3-questions';
import { clockPastNextGuard } from './next-guard-clock';
import {
  advance,
  allStrings,
  clickOption,
  playLevel1,
  playLevel2,
  playLevel3,
  readable,
} from './playthrough';

/**
 * Everything a student reads in this game, gathered by playing it: all three levels to the end
 * (right answers, wrong ones and both kinds of second try, hints open), the menu, a result
 * screen, and the three
 * demos at several settings — plus every string in the question data, including hint tiers no
 * screen shows yet, since a string parked there ships the moment someone wires it up.
 *
 * Each rule below is a defect this game actually shipped.
 */

const RULES: { name: string; pattern: RegExp }[] = [
  // The platform writes the Icelandic decimal comma (formatDecimal / formatScientific).
  { name: 'a decimal point', pattern: /\d\.\d/ },
  { name: 'JavaScript exponent notation (1.1e-4)', pattern: /\de[+-]?\d/ },
  // English inside the Icelandic UI.
  { name: 'the English formula word "Rate"', pattern: /\bRate/ },
  { name: 'English "Products"', pattern: /Products/ },
  { name: 'English "Catalyst Effect"', pattern: /Catalyst/ },
  { name: 'English "Zero/First/Second Order"', pattern: /Order/ },
  { name: 'English "(Intermediate)" in a title', pattern: /Intermediate/ },
  { name: 'English "order=1"', pattern: /order\s*=/ },
  { name: 'English "Rate_new / Rate_old"', pattern: /_new|_old/ },
  { name: 'an English accessible name', pattern: /simulation|particles/i },
  { name: 'the English abbreviation RDS', pattern: /\bRDS\b/ },
  { name: 'English "vs"', pattern: /\bvs\b/ },
  { name: 'literal markdown', pattern: /\*\*/ },
  // Decision 6 (c): an English term may follow its Icelandic one only in a definition box, and
  // then in the book's `(e. …)` form. Bare glosses sat in question topics and hints.
  {
    name: 'a bare English gloss, not in (e. …) form',
    pattern: /\((?:reaction|orientation|catalysts?|collision|rate-determining|fast equilibrium)/i,
  },
  // Misspellings.
  { name: '"sameidir" for sameindir', pattern: /sameid/i },
  { name: '"kennning" with three n', pattern: /kennning/i },
  { name: '"Heterogens" for misleit', pattern: /heterogen/i },
  { name: '"flúoratom" without its accent', pattern: /atom\b/ },
  // Grammar: the part 1 menu card listed the four factors with the first one in the accusative
  // ("Styrk, hitastig, hvatar, yfirborð") beside three nominatives.
  { name: '"Styrk," heading a nominative list', pattern: /\bStyrk, hitastig/ },
  // One word per concept, and the one ordabok.md governs.
  { name: 'hvarfgangsháttur (ordabok: hvarfgangur)', pattern: /hvarfgangsh/i },
  { name: 'gangvegur (ordabok: hvarfgangur)', pattern: /gangveg/i },
  { name: 'millistig (ordabok: milliefni)', pattern: /millistig/i },
  { name: 'frumskref (ordabok: grunnskref)', pattern: /frumskref/i },
  { name: 'árekstrar-kenning (ordabok: árekstrakenning)', pattern: /árekstrarkenn/i },
  { name: 'hraðaákveðandi (the step is hraðatakmarkandi)', pattern: /hraðaákveð/i },
  { name: 'jafnvægisstuðull (ordabok: jafnvægisfasti)', pattern: /jafnvægisstuð/i },
  { name: 'hvarfgangur as the energy-diagram axis', pattern: /^Hvarfgangur$/m },
];

function violations(text: string): string[] {
  return RULES.filter((r) => r.pattern.test(text)).map((r) => {
    const m = r.pattern.exec(text)!;
    const at = Math.max(0, m.index - 40);
    return `${r.name}: …${text.slice(at, m.index + 40).replace(/\s+/g, ' ')}…`;
  });
}

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

describe('what a student reads in Hvarfhraði', () => {
  beforeEach(() => localStorage.removeItem('kinetics-progress'));

  it('part 1, every screen', () => {
    const text = [
      playLevel1('correct', { useHints: true }),
      playLevel1('wrong'),
      playLevel1('second'),
      playLevel1('twice'),
    ]
      .map((p) => p.text)
      .join('\n');
    expect(violations(text)).toEqual([]);
  });

  it('part 2, every screen', () => {
    const text = [
      playLevel2('correct'),
      playLevel2('wrong'),
      playLevel2('second'),
      playLevel2('twice'),
    ]
      .map((p) => p.text)
      .join('\n');
    expect(violations(text)).toEqual([]);
  });

  it('part 3, every screen', () => {
    const text = [
      playLevel3('correct'),
      playLevel3('wrong'),
      playLevel3('second'),
      playLevel3('twice'),
    ]
      .map((p) => p.text)
      .join('\n');
    expect(violations(text)).toEqual([]);
  });

  it('the menu and a result screen', () => {
    localStorage.setItem(
      'kinetics-progress',
      JSON.stringify({
        level1Completed: true,
        level1Correct: 6,
        level1Total: 6,
        level2Completed: true,
        level2Correct: 5,
        level2Total: 6,
        level3Completed: true,
        level3Correct: 6,
        level3Total: 6,
        arrheniusCorrect: 2,
        arrheniusTotal: 3,
        heildunCorrect: 4,
        heildunTotal: 7,
      })
    );
    const { container, unmount } = render(<App />);
    const seen = [readable(container)];
    const ui = within(container);
    fireEvent.click(ui.getByText(/^3\. Hvarfgangur/));
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    for (const challenge of level3) {
      clickOption(container, challenge.options[0].text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      advance(ui);
    }
    seen.push(readable(container));
    expect(container.querySelector('[data-result]')).not.toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    seen.push(readable(container));
    expect(container.textContent).toContain('2 af 3 rétt');
    expect(container.textContent).toContain('4 af 7 rétt');
    expect(violations(seen.join('\n'))).toEqual([]);
    unmount();
  });

  it('the three demos, across their ranges', () => {
    const seen: string[] = [];
    for (const [temperature, activationEnergy] of [
      [250, 80],
      [350, 40],
      [500, 20],
    ]) {
      const mb = render(
        <MaxwellBoltzmann temperature={temperature} activationEnergy={activationEnergy} />
      );
      seen.push(readable(mb.container));
      mb.unmount();
      const cat = render(
        <CatalystEffectDemo
          temperature={temperature}
          baseActivationEnergy={activationEnergy + 20}
          catalyzedActivationEnergy={activationEnergy}
        />
      );
      seen.push(readable(cat.container));
      cat.unmount();
    }
    {
      const page = render(<HeildunScreen part="heildun" onBack={() => {}} onComplete={() => {}} />);
      // The exploration alone: the table above it runs `ln 2/k` and `2.` together when read as text.
      const kanna = page.container.querySelector<HTMLElement>('[aria-labelledby="heildun-kanna"]')!;
      const ui = within(kanna);
      for (const order of [0, 1, 2]) {
        fireEvent.click(ui.getByRole('button', { name: `${order}. stig` }));
        seen.push(readable(kanna));
      }
      page.unmount();
    }
    const collisions = render(<CollisionDemo />);
    seen.push(readable(collisions.container));
    collisions.unmount();
    expect(violations(seen.join('\n'))).toEqual([]);
  });

  it('every string in the question data, shown yet or not', () => {
    const text = [level1, level2, level3].flatMap(allStrings).join('\n');
    expect(violations(text)).toEqual([]);
  });
});

describe('the Maxwell–Boltzmann readout', () => {
  /**
   * At every setting of Level 1's sliders the fraction above Ea is below 0,05 %, and the readout
   * printed it with toFixed(1) — so it said "0.0%" across the whole range and never moved. The
   * number exists to show that fraction rising with temperature.
   */
  const shown = (temperature: number) => {
    const { container, unmount } = render(
      <MaxwellBoltzmann temperature={temperature} activationEnergy={40} />
    );
    const text = container.textContent ?? '';
    unmount();
    return /([\d.,]+(?: × 10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)?) ?% sameinda/.exec(text)?.[1];
  };

  it('is never a rounded-off zero, and changes when the temperature does', () => {
    const cold = shown(300);
    const hot = shown(400);
    expect(cold).toBeDefined();
    expect(cold).not.toMatch(/^0([.,]0+)?$/);
    expect(hot).not.toMatch(/^0([.,]0+)?$/);
    expect(hot).not.toBe(cold);
  });
});
