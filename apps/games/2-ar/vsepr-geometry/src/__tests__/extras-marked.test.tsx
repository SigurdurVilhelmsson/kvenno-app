// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Level3 } from '../components/Level3';
import { LEVEL3_CHALLENGES, LEVEL3_EXTRAS, LEVEL3_TAUGHT } from '../data/part3';
import { clockPastNextGuard } from './next-guard-clock';
import { playChoice, question } from './play';

/**
 * Svigrúmablöndun belongs to EFNA3LÍ05 (Siggi, 2026-12-31). In EFNA2EH05 part 3 counts its six
 * questions on skautun; the ten on svigrúmablöndun and σ- and π-tengi follow the result, marked
 * and uncounted. Opened from the Year 3 list the whole part counts and nothing is marked.
 */

clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

const marks = (container: HTMLElement) => container.querySelectorAll('[data-extra-mark]').length;

function start(fromYear3 = false) {
  const onComplete = vi.fn();
  const { container } = render(
    <Level3 fromYear3={fromYear3} onComplete={onComplete} onBack={vi.fn()} />
  );
  const ui = within(container);
  const press = (name: string) => fireEvent.click(ui.getByRole('button', { name }));
  return { container, ui, press, onComplete };
}

describe('part 3 in EFNA2EH05', () => {
  it('splits the sixteen questions in six and ten', () => {
    expect(LEVEL3_TAUGHT.map((q) => q.id)).toEqual([5, 6, 7, 8, 11, 12]);
    expect(LEVEL3_EXTRAS).toHaveLength(10);
    expect([...LEVEL3_TAUGHT, ...LEVEL3_EXTRAS]).toHaveLength(LEVEL3_CHALLENGES.length);
  });

  it('says nothing of svigrúmablöndun before the result', () => {
    const { container, ui, press } = start();
    expect(container.textContent).toContain('Skautuð sameind');
    const taught = () => container.textContent!.replace('3. Svigrúmablöndun og skautun', '');
    expect(taught()).not.toMatch(/svigrúm|π-tengi/i);
    press('Byrja');
    for (const { question: asked } of LEVEL3_TAUGHT) {
      expect(question(container)).toBe(asked);
      expect(taught()).not.toMatch(/svigrúm|π-tengi/i);
      expect(marks(container)).toBe(0);
      playChoice(ui, container, 3, 'correct');
    }
  });

  it('counts the six, then offers the ten, marked, and reports nothing more', () => {
    const { container, ui, press, onComplete } = start();
    press('Byrja');
    for (let q = 0; q < 6; q++) playChoice(ui, container, 3, q === 0 ? 'wrong' : 'correct');
    const result = () => container.querySelector('[data-result]')?.textContent;
    expect(result()).toBe('5 af 6 rétt');
    expect(onComplete.mock.calls).toEqual([[5, 6]]);

    press('Opna ítarefni');
    expect(marks(container)).toBe(2);
    expect(container.textContent).not.toContain('Skautuð sameind');
    press('Byrja');
    for (const { question: asked } of LEVEL3_EXTRAS) {
      expect(question(container)).toBe(asked);
      expect(marks(container)).toBe(1);
      playChoice(ui, container, 3, 'correct');
    }
    expect(result()).toBe('5 af 6 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('part 3 in EFNA3LÍ05', () => {
  it('counts all sixteen and marks nothing', () => {
    const { container, ui, press, onComplete } = start(true);
    expect(container.textContent).toContain('Skautuð sameind');
    expect(container.textContent).toContain('blendingssvigrúm');
    press('Byrja');
    for (const { question: asked } of LEVEL3_CHALLENGES) {
      expect(question(container)).toBe(asked);
      expect(marks(container)).toBe(0);
      playChoice(ui, container, 3, 'correct');
    }
    expect(onComplete.mock.calls).toEqual([[16, 16]]);
    expect(ui.queryByRole('button', { name: 'Opna ítarefni' })).toBeNull();
  });
});

describe('the menu', () => {
  const open = (search: string) => {
    window.history.replaceState(null, '', `/${search}`);
    return render(<App />).container;
  };
  const marked = (container: HTMLElement) =>
    [...container.querySelectorAll('[data-level-card]')]
      .filter((card) => card.querySelector('[data-extra-mark]'))
      .map((card) => card.getAttribute('data-level-card'));

  it('marks the practice on σ- and π-tengi in Year 2 only', () => {
    expect(marked(open(''))).toEqual(['bonds']);
    cleanup();
    expect(marked(open('?ar=3'))).toEqual([]);
  });

  it('hands the visit on to part 3', () => {
    const container = open('?ar=3');
    fireEvent.click(container.querySelector('[data-level-card="3"]')!);
    expect(container.textContent).toContain('blendingssvigrúm');
  });
});
