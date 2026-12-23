// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EXTRA_LABEL } from '@shared/components';

import App from '../App';

/**
 * EFNA2EH05 gives oxidation and reduction one week, and its handout leaves cells and cell
 * potentials for later. Kerspenna goes beyond the course, so its card carries the shared
 * mark for extras (Siggi, 2026-12-23). Stig 3 does not: the handout's exercise 5 asks for
 * half-reactions, and Siggi ruled the mark off it the same day. A marked section stays and
 * counts as before; the mark only says the course does not ask for it.
 */
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const card = (container: HTMLElement, id: string) => {
  const found = container.querySelector<HTMLElement>(`[data-level-card="${id}"]`);
  if (!found) throw new Error(`no card ${id} on the menu`);
  return found;
};

describe('the menu’s mark for extras', () => {
  it('stands on Kerspenna', () => {
    const { container } = render(<App />);
    expect(card(container, 'kerspenna').querySelector('[data-extra-mark]')?.textContent).toBe(
      EXTRA_LABEL
    );
  });

  it('stands on no card the course teaches', () => {
    const { container } = render(<App />);
    for (const id of ['naermynd', '1', '2', '3', 'malmabekkur']) {
      expect(card(container, id).querySelector('[data-extra-mark]')).toBeNull();
    }
    expect(container.querySelectorAll('[data-extra-mark]')).toHaveLength(1);
  });
});
