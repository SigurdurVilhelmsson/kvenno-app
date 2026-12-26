// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '../App';
import { calculateShift } from '../utils/le-chatelier';
import { answer, chooseStress, onScreen, openLearning, playSetup } from './play';

/**
 * The game is in Icelandic only (Siggi, 2026-12-24: the language choice goes
 * from the nine games that still had one).
 *
 * It had two: a switcher in the menu's header and a list in a settings panel.
 * Either wrote the choice where every game reads it, so a student who once
 * chose English or Polish, here or in another game, still has it stored. The
 * game must read Icelandic whatever that holds: with English chosen it showed
 * the equilibrium's English name and description and the English explanation.
 */

/** Where the shared hook kept the choice. */
const STORED = 'kvenno-language';

playSetup();

const text = () => document.body.textContent ?? '';

describe('Jafnvægisstjóri is in Icelandic only', () => {
  it.each(['en', 'pl', 'is'])('with %s stored as the language', (stored) => {
    localStorage.setItem(STORED, stored);
    openLearning();
    const equilibrium = onScreen();
    expect(text()).toContain(equilibrium.nameIs);
    expect(text()).toContain(equilibrium.descriptionIs);
    expect(text()).not.toContain(equilibrium.description);

    const stress = chooseStress(0);
    const shift = calculateShift(equilibrium, stress);
    answer(stress, true);
    expect(text()).toContain(shift.explanationIs);
    expect(text()).not.toContain(shift.explanation);
    expect(text()).not.toContain(shift.molecularView);
    // The choice is left as it was found: nothing here reads or writes it.
    expect(localStorage.getItem(STORED)).toBe(stored);
  });

  it('offers no choice of language', () => {
    render(<App />);
    expect(text()).not.toMatch(/Tungumál|English|Polski|Íslenska/);
    expect(screen.queryByRole('button', { name: /tungumál|language|English|Polski/i })).toBeNull();
    expect(document.querySelector('option[value="en"], option[value="pl"]')).toBeNull();
  });

  // Siggi's ruling, 2026-12-26: this game alone had a settings panel, Aðgengisval, with high
  // contrast and a text size. It goes, since every browser has both for every page.
  it('has no settings of its own, and follows none saved while it had them', () => {
    localStorage.setItem(
      'kvenno-accessibility',
      JSON.stringify({ highContrast: true, textSize: 'large', reducedMotion: true })
    );
    render(<App />);
    expect(text()).not.toMatch(/Aðgengisval|birtuskil|Leturstærð/);
    expect(document.querySelector('.high-contrast, .reduced-motion, .text-large')).toBeNull();
    expect(document.documentElement.className).toBe('');
  });
});
