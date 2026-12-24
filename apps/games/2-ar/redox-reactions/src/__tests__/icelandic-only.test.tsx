// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';

/**
 * The game is in Icelandic only (Siggi, 2026-12-24: the language switcher and the English and
 * Polish text are removed from the nine games that had them). A student who once chose English
 * or Polish still has that choice saved under `kvenno-language`; the game must read Icelandic
 * whatever the key holds, and offer no way to change it.
 */

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Oxun og afoxun, Icelandic only', () => {
  it.each(['en', 'pl', 'is', 'xx'])('reads Icelandic with kvenno-language set to %s', (saved) => {
    localStorage.setItem('kvenno-language', saved);
    const { container } = render(<App />);
    const ui = within(container);

    // No switcher: neither its buttons nor a list of languages.
    expect(container.textContent).not.toMatch(/English|Polski|Íslenska/);
    expect(ui.queryByRole('combobox')).toBeNull();
    expect(ui.queryByRole('button', { name: /Tungumál|Language|Język/i })).toBeNull();

    // The menu, which read its sentence, its cards and its rules through the switcher.
    expect(container.textContent).toContain('Lærðu um rafeindaflutning og redox-hvörf');
    expect(container.textContent).toContain('Greindu hvað oxast og afoxast');
    expect(container.textContent).toContain('Hreint frumefni = 0');

    // Stig 1's teaching page, the longest text that came from the translations.
    fireEvent.click(ui.getByRole('button', { name: /Stig 1: Oxunartölur/ }));
    expect(container.textContent).toContain('Hvað eru redox-hvörf?');
    expect(container.textContent).toContain(
      'Redox-hvörf fela í sér flutning rafeinda á milli efna.'
    );
    expect(container.textContent).toContain('Ímynduð hleðsla ef öll tengi væru jónatengi');
    // A key that was never resolved would show as its own dotted name.
    expect(container.textContent).not.toMatch(/\b(menu|intro|rules|concepts|levels)\.\w+/);
  });

  it('keeps no translation file', () => {
    expect(existsSync(join(__dirname, '..', 'i18n.ts'))).toBe(false);
  });
});
