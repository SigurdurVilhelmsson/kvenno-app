// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LjosScreen } from '../components/LjosScreen';
import {
  FALL,
  GAPS,
  GAP_A,
  GAP_B,
  GAP_UNNAMED,
  LJOS_SUMMARY,
  SEARCH_GAP,
  UNNAMED,
} from '../data/ljos';
import { colorName, colorOf, GAP, isSodium, SODIUM_NM, wavelength } from '../engine/ljos';
import { clockPastNextGuard } from './next-guard-clock';
import { player } from './play';

clockPastNextGuard();
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SETTINGS = Array.from({ length: GAP.most - GAP.least + 1 }, (_, i) => GAP.least + i);

describe('the light of a gap', () => {
  it('has the wavelength the pages print', () => {
    expect(Math.round(wavelength(GAP_A))).toBe(SODIUM_NM);
    expect(Math.round(wavelength(GAP_UNNAMED))).toBe(462);
    expect(UNNAMED.explanation).toContain('462 nm');
    expect(SEARCH_GAP.body).toContain(`${SODIUM_NM} nm`);
    expect(wavelength(GAP_B)).toBeLessThan(wavelength(GAP_A));
  });

  it('gives natríum at one setting, which is neither end nor where it starts', () => {
    const right = SETTINGS.filter(isSodium);
    expect(right).toEqual([GAP_A * 100]);
    expect(right[0]).not.toBe(GAP.start);
  });

  it('stays in the visible part of the spectrum', () => {
    for (const setting of SETTINGS) {
      const nm = wavelength(setting / 100);
      expect(nm).toBeGreaterThan(390);
      expect(nm).toBeLessThan(750);
      expect(colorOf(nm)).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('is named as the predictions name it', () => {
    expect(colorName(SODIUM_NM)).toBe('gult');
    expect(colorName(wavelength(GAP_UNNAMED))).toBe('blátt');
  });

  // The flame tests are the lab's to show; natríum is the one metal whose colour is given.
  it('names no other metal', () => {
    const text = JSON.stringify([FALL, GAPS, SEARCH_GAP, UNNAMED, LJOS_SUMMARY]);
    expect(text).not.toMatch(/liþíum|liþíum|kalíum|kalsíum|strontíum|baríum|kopar|sesíum/i);
  });
});

describe('the pages', () => {
  it('open the way on only when natríum is found, and report once at the end', () => {
    const onComplete = vi.fn();
    const { container } = render(<LjosScreen onComplete={onComplete} onBack={() => {}} />);
    const game = player(container);
    const predict = (card: typeof FALL) => {
      const wrong = card.options.find((o) => o.id !== card.outcome)!;
      fireEvent.click(game.ui.getByRole('radio', { name: wrong.label }));
      game.press('Sjá hvað gerist');
      expect(container.textContent).toContain(card.explanation.replace(/[{}]/g, ''));
      game.press('Áfram');
    };
    predict(FALL);
    predict(GAPS);

    const reading = () => container.querySelector('[data-reading]')!.textContent;
    const slider = game.ui.getByRole('slider');
    fireEvent.change(slider, { target: { value: '336' } });
    expect(reading()).toBe('Bylgjulengd: 591 nm, appelsínugult ljós');
    expect(game.has('Áfram')).toBe(false);
    game.press('Auka orkumuninn');
    expect(reading()).toBe('Bylgjulengd: 589 nm, gult ljós');
    // Found is found: the student may go on turning.
    game.press('Minnka orkumuninn');
    game.press('Áfram');

    predict(UNNAMED);
    expect(container.textContent).toContain(LJOS_SUMMARY);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
