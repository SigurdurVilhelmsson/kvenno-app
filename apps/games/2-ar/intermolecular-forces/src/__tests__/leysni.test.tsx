// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LeysniScreen, PREDICTIONS } from '../components/LeysniScreen';
import { clockPastNextGuard } from './next-guard-clock';
import { button, playLeysni, radioWith } from './playthrough';

/**
 * Leysni: „líkt leysist í líku“ as six predictions (docs/game-ux-standard.md, predict then
 * see). It used to be a tool under Stig 2 with a free pick of twelve substance and solvent
 * pairs, its own `Athuga`, green and red verdicts and a count of its own that the menu never
 * showed.
 *
 * A prediction is never counted and never red: one that did not hold is the useful kind. The
 * six are fixed and in teaching order, so the last, ethanol in hexane, is the one the bare
 * rule gets wrong.
 */

clockPastNextGuard();

function start() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container, unmount } = render(<LeysniScreen onComplete={onComplete} onBack={onBack} />);
  return { container, onComplete, onBack, unmount };
}

/** The beaker drawn once the prediction is in, or null before. */
const picture = (container: HTMLElement) =>
  container.querySelector('svg[role="img"]')!.getAttribute('aria-label')!;
/** What the picture draws in the glass where the two are together. */
const drawn = (container: HTMLElement) => ({
  particles: container.querySelectorAll('[data-particle]').length,
  layer: container.querySelector('[data-layer]') !== null,
  unknown: container.querySelector('[data-unknown]') !== null,
});

describe('the six predictions', () => {
  it('follow "like dissolves like", with ethanol in hexane the one the bare rule misses', () => {
    expect(PREDICTIONS).toHaveLength(6);
    const byRule = PREDICTIONS.filter((p) => {
      const polarSolvent = p.solvent.formula === 'H₂O';
      const likeSolvent = polarSolvent
        ? p.solute.kind !== 'nonpolar'
        : p.solute.kind === 'nonpolar';
      return likeSolvent !== p.dissolves;
    });
    expect(byRule.map((p) => p.id)).toEqual(['etanol-hexan']);
    // And it comes last, after the rule has held five times.
    expect(PREDICTIONS.at(-1)!.id).toBe('etanol-hexan');
    // Both outcomes come up, in both solvents.
    for (const formula of ['H₂O', 'C₆H₁₄']) {
      const outcomes = PREDICTIONS.filter((p) => p.solvent.formula === formula).map(
        (p) => p.dissolves
      );
      expect(new Set(outcomes).size, formula).toBe(2);
    }
  });

  it('says what is left in the beaker whenever nothing dissolves', () => {
    for (const p of PREDICTIONS) {
      if (p.dissolves) expect(p.left, p.id).toBeUndefined();
      else expect(p.left, p.id).toMatch(/^(lag|botnfall)$/);
    }
  });

  it('each asks about its own substance and solvent, by name', () => {
    for (const p of PREDICTIONS) {
      expect(p.question.toLowerCase(), p.id).toContain(p.solute.name.toLowerCase());
      const solvent = p.solvent.formula === 'H₂O' ? 'í vatni' : 'í hexani';
      expect(p.question, p.id).toContain(solvent);
    }
  });
});

describe('the screen', () => {
  it('shows the two apart and an unknown glass before the prediction, and what is in it after', () => {
    const { container, unmount } = start();
    PREDICTIONS.forEach((p, index) => {
      expect(container.querySelector('h1')!.textContent, p.id).toBe('Leysni');
      expect(container.textContent, p.id).toContain(`${index + 1}/${PREDICTIONS.length}`);
      expect(container.textContent, p.id).toContain(p.question);
      // The two apart are drawn, and the glass where they meet is the question.
      expect(picture(container), p.id).toMatch(
        new RegExp(`^${p.solute.name}, .* bikarglas með ${p.solvent.formula}\\.`)
      );
      expect(picture(container), p.id).toMatch(/það sem gerist þar er það sem spurt er um\.$/);
      const before = drawn(container);
      expect(before.unknown, p.id).toBe(true);
      expect(before.layer, p.id).toBe(false);
      expect(container.textContent, p.id).not.toContain(p.explanation);
      expect(container.textContent, p.id).not.toContain('Spáin stóðst');
      // No prediction, no outcome.
      expect((button(container, 'Sjá hvað gerist') as HTMLButtonElement).disabled).toBe(true);

      fireEvent.click(radioWith(container, 'Já, leysist'));
      fireEvent.click(button(container, 'Sjá hvað gerist'));

      const after = drawn(container);
      expect(after.unknown, p.id).toBe(false);
      expect(picture(container), p.id).not.toMatch(/spurt er um/);
      expect(picture(container), p.id).toMatch(
        p.dissolves ? /einn samfelldur vökvi/ : p.left === 'lag' ? /lag sem flýtur/ : /á botninum/
      );
      // Dissolved is particles spread through the liquid; what is left is a layer or a heap.
      expect(after.particles > before.particles, p.id).toBe(p.dissolves);
      expect(after.layer, p.id).toBe(p.left === 'lag');
      expect(container.textContent, p.id).toContain(
        p.dissolves ? 'Spáin stóðst' : 'Spáin stóðst ekki'
      );
      if (p.dissolves) expect(container.textContent, p.id).not.toContain('Spáin stóðst ekki');
      expect(container.textContent, p.id).toContain(p.explanation);
      fireEvent.click(button(container, 'Áfram'));
    });
    unmount();
  });

  it('colours no prediction right or wrong', () => {
    const { container, unmount } = start();
    PREDICTIONS.forEach((p) => {
      // Always the prediction that does not hold.
      fireEvent.click(radioWith(container, p.dissolves ? 'Nei, leysist ekki' : 'Já, leysist'));
      fireEvent.click(button(container, 'Sjá hvað gerist'));
      expect(container.textContent, p.id).toContain('Spáin stóðst ekki');
      const classes = [...container.querySelectorAll('[class]')]
        .map((el) => el.getAttribute('class')!)
        .join(' ');
      expect(classes, p.id).not.toMatch(/\b(?:bg|text|border)-(?:red|green|rose|emerald)-/);
      expect(container.textContent, p.id).not.toMatch(/Rangt|Rétt!/);
      fireEvent.click(button(container, 'Áfram'));
    });
    unmount();
  });

  it('counts nothing: it reports once, with no numbers, and ends on "Lokið"', () => {
    const { container, onComplete, onBack, unmount } = start();
    // Half the predictions wrong: the result is the same.
    const outcomes = playLeysni(container, (index) => index % 2 === 0);
    expect(outcomes).toHaveLength(PREDICTIONS.length);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith();
    expect(container.querySelector('[data-result]')!.textContent).toBe('Lokið');
    expect(container.textContent).not.toMatch(/\d af \d/);
    expect(container.textContent).toContain('Líkt leysist í líku');

    fireEvent.click(button(container, 'Til baka í valmynd'));
    expect(onBack).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('does not report before the last prediction is done', () => {
    const { container, onComplete, unmount } = start();
    for (let i = 0; i < PREDICTIONS.length - 1; i++) {
      fireEvent.click(radioWith(container, 'Já, leysist'));
      fireEvent.click(button(container, 'Sjá hvað gerist'));
      fireEvent.click(button(container, 'Áfram'));
    }
    fireEvent.click(radioWith(container, 'Já, leysist'));
    fireEvent.click(button(container, 'Sjá hvað gerist'));
    expect(onComplete).not.toHaveBeenCalled();
    unmount();
  });
});
