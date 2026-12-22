import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

/**
 * Kanna's way on opens Skilja and Skilja's opens Æfa. Both once dropped the
 * student back on the menu instead, under a button that named the next phase
 * (`1-ar/lausnir` had the same defect). Each records the phase as done and
 * opens the next one. Since 2026-12-22 the buttons carry the shared words:
 * `Áfram` where another teaching page follows, `Byrja` where practice does.
 */

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the way on goes to the next phase', () => {
  it('Kanna → Skilja → Æfa, each marked done on the menu', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);
    const bar = () => ui.getByRole('heading', { level: 1 }).textContent;

    fireEvent.click(ui.getByRole('button', { name: /Kanna/ }));
    expect(bar()).toBe('Kanna');
    // Nothing to go on to until both outcomes have been seen.
    expect(ui.getByRole('button', { name: 'Áfram' })).toHaveProperty('disabled', true);
    // The first pair precipitates; NaCl + KNO₃ does not.
    fireEvent.click(ui.getByRole('button', { name: 'Helltu saman' }));
    fireEvent.click(ui.getByRole('button', { name: 'NaCl + KNO₃' }));
    fireEvent.click(ui.getByRole('button', { name: 'Helltu saman' }));
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));

    expect(bar()).toBe('Skilja');
    expect(ui.getByRole('heading', { name: 'Þrjár jöfnur, ein saga' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    // The last rung is open: practice follows, so the button says so.
    expect(ui.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));

    expect(bar()).toBe('Æfa');
    expect(ui.getByRole('radiogroup', { name: 'Leysist það upp í vatni?' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: /Til baka/ }));
    expect(ui.getAllByText('✓ Lokið')).toHaveLength(2);
    unmount();
  }, 30_000);
});

describe('the menu', () => {
  it('carries the site header; a section screen carries its own bar instead', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);
    expect(container.querySelector('header')).not.toBeNull();
    // The header's link, an arrow alone on a phone, and the visible one under the cards.
    expect(ui.getAllByRole('link', { name: /Fleiri leikir/ })).toHaveLength(2);

    for (const card of ['naermynd', 'kanna', 'skilja', 'aefa', 'beita', 'flokkar']) {
      fireEvent.click(container.querySelector<HTMLElement>(`[data-phase-card="${card}"]`)!);
      expect(container.querySelector('header'), card).toBeNull();
      expect(ui.getAllByRole('heading', { level: 1 }), card).toHaveLength(1);
      fireEvent.click(ui.getByRole('button', { name: '← Til baka' }));
      expect(container.querySelector('header'), card).not.toBeNull();
    }
    unmount();
  });

  it('opens with one sentence and the cards, and keeps "Af hverju?" below them', () => {
    const { container, unmount } = render(<App />);
    const text = container.textContent ?? '';
    // The three blocks that stood between the title and the cards are gone:
    // the overview, "Þú lærir" and "Lykilskref" (the last is on Beita's page).
    expect(text).not.toContain('Fjórir áfangar');
    expect(text).not.toContain('Þú lærir');
    expect(text).not.toContain('Lykilskref');
    expect(text).toContain('Af hverju útfellingarhvörf?');
    expect(text).toContain('Kafli 4 — Efnafræði 2e');
    expect(container.querySelectorAll('[data-phase-card]')).toHaveLength(6);
    unmount();
  });
});
