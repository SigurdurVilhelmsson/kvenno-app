// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import Level1, { startMixture } from '../components/Level1';
import { LEVEL1_CHALLENGES, type Level1Challenge } from '../data';

/**
 * Part 1 is a page to try things on (`docs/game-ux-standard.md`): six targets,
 * each reached by adding and removing molecules while the pH reads live.
 *
 * It used to be checked with a button, and that check could only ever agree
 * with what the page already showed: the pH bar named the verdict before the
 * student pressed. So nothing is checked now and nothing is counted. The line
 * where "Áfram" stands says how the pH lies against the target, the button
 * opens once the mixture is on it, and the level ends "Lokið".
 */

let clock: MockInstance<() => number>;
let now = 0;

beforeEach(() => {
  // Every read of the clock is half a second after the last, so the guard on
  // "Áfram" never drops a press; the one test about that guard stops the clock.
  now = 0;
  clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 500));
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  clock.mockRestore();
  document.body.innerHTML = '';
});

const inBand = (c: Level1Challenge, acid: number, base: number) =>
  acid > 0 && base > 0 && base / acid >= c.targetRatioMin && base / acid <= c.targetRatioMax;

const tap = (name: string, times = 1) => {
  for (let i = 0; i < times; i += 1) fireEvent.click(screen.getByRole('button', { name }));
};
const forward = () => screen.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
const status = () => screen.getByRole('status').textContent ?? '';
const read = (what: 'ph' | 'ratio') => document.querySelector(`[data-${what}]`)?.textContent ?? '';
const position = () => document.querySelector('[aria-label*=" af "]')?.textContent ?? '';

/** The fewest taps on the base buttons that put task `index` on target from its start. */
function baseTaps(index: number): number {
  const { acid, base } = startMixture(index);
  for (let by = 0; by <= 30; by += 1) {
    if (inBand(LEVEL1_CHALLENGES[index], acid, base + by)) return by;
    if (base - by > 0 && inBand(LEVEL1_CHALLENGES[index], acid, base - by)) return -by;
  }
  throw new Error(`task ${index + 1} cannot be reached with the base buttons alone`);
}

function solve(index: number) {
  const by = baseTaps(index);
  if (by > 0) tap('Bæta við basasameind', by);
  if (by < 0) tap('Fjarlægja basasameind', -by);
}

function open(onComplete = () => {}, onBack = () => {}) {
  render(<Level1 onComplete={onComplete} onBack={onBack} />);
}

describe('what a task opens with', () => {
  it('is never already on target, so there is always something to change', () => {
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      const { acid, base } = startMixture(i);
      expect(inBand(challenge, acid, base), `task ${i + 1}`).toBe(false);
      expect(acid, `task ${i + 1}`).toBeGreaterThan(0);
      expect(base, `task ${i + 1}`).toBeGreaterThan(0);
    });
  });

  it('is five of each wherever that is not the answer', () => {
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      if (!inBand(challenge, 5, 5)) expect(startMixture(i)).toEqual({ acid: 5, base: 5 });
    });
  });

  it('differs between the tasks whose answer is five of each', () => {
    const equal = LEVEL1_CHALLENGES.map((c, i) =>
      inBand(c, 5, 5) ? startMixture(i) : null
    ).filter((m) => m !== null);
    expect(equal.length).toBeGreaterThan(1);
    expect(new Set(equal.map((m) => `${m.acid}:${m.base}`)).size).toBe(equal.length);
  });

  it('leaves every task reachable with whole molecules, and a near miss outside the band', () => {
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      expect(() => baseTaps(i), `task ${i + 1}`).not.toThrow();
      // A band so wide that nearly any mixture passes would teach nothing.
      const { acid } = startMixture(i);
      const passing = Array.from({ length: 30 }, (_, n) => n + 1).filter((base) =>
        inBand(challenge, acid, base)
      );
      expect(passing.length, `task ${i + 1}`).toBeLessThanOrEqual(3);
    });
  });
});

describe('the page', () => {
  it('opens on the first task with nothing to check, no hint and no verdict', () => {
    open();
    expect(position()).toBe('1/6');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(LEVEL1_CHALLENGES[0].system);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2 }));
    expect(screen.queryByRole('button', { name: /Athuga/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Vísbending/ })).toBeNull();
    expect(document.querySelector('.feedback-panel')).toBeNull();
    expect(forward().disabled).toBe(true);
  });

  it('reads the pH and the ratio live, to two decimals with a comma', () => {
    open();
    const { acid, base } = startMixture(0);
    const c = LEVEL1_CHALLENGES[0];
    const pH = c.pKa + Math.log10(base / acid);
    expect(read('ph')).toBe(pH.toFixed(2).replace('.', ','));
    expect(read('ratio')).toBe((base / acid).toFixed(2).replace('.', ','));
    tap('Bæta við basasameind');
    expect(read('ratio')).toBe(((base + 1) / acid).toFixed(2).replace('.', ','));
  });

  it('says which way the pH lies against the target, and never the ratio to make', () => {
    open();
    // Task 1 opens with more acid than base: too low.
    expect(status()).toBe('pH er of lágt: markmiðið er 4,74.');
    tap('Bæta við basasameind', 10);
    expect(status()).toBe('pH er of hátt: markmiðið er 4,74.');
    expect(forward().disabled).toBe(true);
  });

  it('shows no pH for a mixture missing one of the pair, and says why', () => {
    open();
    const { base } = startMixture(0);
    tap('Fjarlægja basasameind', base);
    expect(read('ph')).toBe('–');
    expect(read('ratio')).toBe('–');
    expect(status()).toContain('Þetta er ekki stuðpúði: hann þarf bæði sýru og basa.');
    expect(forward().disabled).toBe(true);
    // Greyed at its limit, but still in the tab order, so focus is not lost under the finger.
    const remove = screen.getByRole('button', { name: 'Fjarlægja basasameind' });
    expect(remove.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(remove);
    expect(status()).toContain('Þetta er ekki stuðpúði: hann þarf bæði sýru og basa.');
  });

  it('opens "Áfram" on target, with what the mixture shows', () => {
    open();
    solve(0);
    expect(status()).toContain('Markmiðinu er náð.');
    expect(status()).toContain(LEVEL1_CHALLENGES[0].explanation);
    expect(forward().disabled).toBe(false);
    // One molecule past the target closes it again: the page follows the mixture.
    tap('Bæta við basasameind', 3);
    expect(forward().disabled).toBe(true);
    expect(status()).not.toContain('Markmiðinu er náð');
  });

  it('says how near the pH is where whole molecules do not land on the target', () => {
    open();
    for (let i = 0; i < LEVEL1_CHALLENGES.length; i += 1) {
      solve(i);
      const c = LEVEL1_CHALLENGES[i];
      const target = c.targetPH.toFixed(2).replace('.', ',');
      if (read('ph') === target) expect(status(), `task ${i + 1}`).toContain('Markmiðinu er náð. ');
      else {
        expect(status(), `task ${i + 1}`).toContain(
          `Markmiðinu er náð: pH er ${read('ph')}, nógu nálægt ${target}.`
        );
      }
      if (i < LEVEL1_CHALLENGES.length - 1) fireEvent.click(forward());
    }
  });

  it('does not let the tap that reached the target also press "Áfram"', () => {
    open();
    const by = baseTaps(0);
    tap(by > 0 ? 'Bæta við basasameind' : 'Fjarlægja basasameind', Math.abs(by) - 1);
    // The clock stops: the last tap and the press on "Áfram" are one double tap.
    clock.mockImplementation(() => now);
    tap(by > 0 ? 'Bæta við basasameind' : 'Fjarlægja basasameind');
    fireEvent.click(forward());
    expect(position()).toBe('1/6');
    now += 500;
    fireEvent.click(forward());
    expect(position()).toBe('2/6');
  });
});

describe('the level', () => {
  it('runs through six tasks and ends "Lokið", with no count', () => {
    const onComplete = vi.fn();
    open(onComplete);
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      expect(position()).toBe(`${i + 1}/6`);
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(challenge.system);
      solve(i);
      expect(onComplete).not.toHaveBeenCalled();
      fireEvent.click(forward());
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith();
    expect(document.querySelector('[data-result]')?.textContent).toBe('Lokið');
    expect(document.body.textContent).not.toMatch(/\d af \d rétt/);
    expect(document.body.textContent).toContain(
      'Hlutfallið [Basi]/[Sýra] og pKa ráða pH stuðpúðans. Í 2. hluta reiknar þú hlutfallið.'
    );
  });

  it('starts again from the first task, and goes back to the menu', () => {
    const onBack = vi.fn();
    open(() => {}, onBack);
    LEVEL1_CHALLENGES.forEach((_, i) => {
      solve(i);
      fireEvent.click(forward());
    });
    tap('Æfa aftur');
    expect(position()).toBe('1/6');
    expect(forward().disabled).toBe(true);
    LEVEL1_CHALLENGES.forEach((_, i) => {
      solve(i);
      fireEvent.click(forward());
    });
    tap('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('goes back from the bar at any point', () => {
    const onBack = vi.fn();
    open(() => {}, onBack);
    tap('← Til baka');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
