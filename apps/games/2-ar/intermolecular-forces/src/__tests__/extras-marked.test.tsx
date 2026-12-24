// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EXTRA_LABEL } from '@shared/components';

import App from '../App';

/**
 * EFNA2EH05 teaches the forces between molecules and the phase changes, with phase diagrams.
 * Samþynningareiginleikar goes beyond it, so that card carries the shared mark for extras
 * (Siggi, 2026-12-23). The practice stays and counts as before.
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
  it('stands on Samþynningareiginleikar', () => {
    const { container } = render(<App />);
    expect(card(container, 'lausnir').querySelector('[data-extra-mark]')?.textContent).toBe(
      EXTRA_LABEL
    );
  });

  it('stands on no card the course teaches', () => {
    const { container } = render(<App />);
    for (const id of ['kanna', 'naermynd', 'leysni', '1', '2', '3', 'vetnistengi', 'fasar']) {
      expect(card(container, id).querySelector('[data-extra-mark]')).toBeNull();
    }
    expect(container.querySelectorAll('[data-extra-mark]')).toHaveLength(1);
  });
});
