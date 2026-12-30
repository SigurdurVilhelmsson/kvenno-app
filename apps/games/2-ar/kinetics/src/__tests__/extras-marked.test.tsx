import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EXTRA_LABEL } from '@shared/components';

import App from '../App';

/**
 * EFNA2EH05 skips the book's section on integrated rate laws and half-life (Siggi, 2026-12-30), so
 * Nærmynd and `Heildað hraðalögmál` carry the mark `Ítarefni`. The activation energy from two
 * temperatures is taught, so its practice does not.
 */

const cards = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('[data-level-card]')].map((card) => ({
    id: card.dataset.levelCard!,
    extra: card.querySelector('[data-extra-mark]') !== null,
  }));

const open = (root: HTMLElement, id: string) => {
  const card = root.querySelector<HTMLElement>(`[data-level-card="${id}"]`)!;
  fireEvent.click(card.matches('button') ? card : card.querySelector('button')!);
};

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});
afterEach(cleanup);

describe('kinetics extras', () => {
  it('marks the two half-life sections and nothing else, last on the menu', () => {
    const { container } = render(<App />);
    expect(cards(container).filter((c) => c.extra)).toEqual([
      { id: 'naermynd', extra: true },
      { id: 'heildun', extra: true },
    ]);
    expect(
      cards(container)
        .slice(-2)
        .every((c) => c.extra)
    ).toBe(true);
    expect(within(container).getAllByText(EXTRA_LABEL)).toHaveLength(2);
  });

  it('teaches activation energy without the rate laws, and the rate laws without it', () => {
    const { container } = render(<App />);
    open(container, 'arrhenius');
    expect(container.querySelector('#heildun-arrhenius')).not.toBeNull();
    expect(container.querySelector('#heildun-log')).toBeNull();
    expect(container.textContent).not.toMatch(/helmingunartím/i);
    cleanup();

    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/');
    const again = render(<App />).container;
    open(again, 'heildun');
    expect(again.querySelector('#heildun-log')).not.toBeNull();
    expect(again.querySelector('#heildun-arrhenius')).toBeNull();
  });

  it('keeps a count from when the two were one practice', () => {
    window.localStorage.setItem(
      'kinetics-progress',
      JSON.stringify({ heildunCorrect: 7, heildunTotal: 10 })
    );
    const { container } = render(<App />);
    const card = container.querySelector('[data-level-card="heildun"]')!;
    expect(card.textContent).toContain('7 af 10 rétt');
  });
});
