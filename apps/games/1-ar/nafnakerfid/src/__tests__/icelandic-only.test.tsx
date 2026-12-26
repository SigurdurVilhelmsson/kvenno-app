// @vitest-environment jsdom
/**
 * Nafnakerfið is in Icelandic only (Siggi, 2026-12-24): the language switcher and
 * the English and Polish text are gone, as from every game that had them.
 *
 * A student who chose English or Polish while the switcher was there still has
 * that choice saved in the browser, under `kvenno-language`. The menu reads
 * Icelandic whatever that key holds, and offers no language to choose.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import App from '../App';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Nafnakerfið is in Icelandic only', () => {
  it.each(['is', 'en', 'pl', 'de'])('reads Icelandic with %s saved as the language', (saved) => {
    localStorage.setItem('kvenno-language', saved);
    render(<App />);
    expect(screen.getByText('Lærðu að nefna efnasambönd')).toBeTruthy();
    expect(screen.getByText('Stig 1: Grunnreglur')).toBeTruthy();
    expect(screen.getByText('Byggðu efnanöfn úr pörtum')).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('group', { name: 'Language selection' })).toBeNull();
  });
});
