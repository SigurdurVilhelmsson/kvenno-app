// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EXTRA_LABEL, EXTRAS_NOTE, EXTRAS_OPEN } from '@shared/components';

import App from '../App';
import { BEITA_EXTRAS, BEITA_TAUGHT } from '../components/beitaItems';
import { BeitaScreen } from '../components/BeitaScreen';
import { clockPastNextGuard } from './next-guard-clock';
import { openCombustion, playBeita, press } from './play';

/**
 * Combustion analysis is Ítarefni in EFNA2MH03 (Siggi's ruling, 2026-12-31): part 3 counts
 * its four molecular formulas, and the three analyses follow the result, marked and uncounted.
 */

clockPastNextGuard();

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
});

const marks = (root: ParentNode) => root.querySelectorAll('[data-extra-mark]').length;

describe('part 3 and its Ítarefni', () => {
  it('counts the four molecular formulas and leaves the three analyses out', () => {
    expect(BEITA_TAUGHT.map(({ kind }) => kind)).toEqual(Array(4).fill('molecular'));
    expect(BEITA_EXTRAS.map(({ kind }) => kind)).toEqual(Array(3).fill('combustion'));
  });

  it('says nothing of combustion before the result, which offers it', () => {
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    const silent = () => {
      expect(container.textContent).not.toMatch(/Brunagreining|brennt/);
      expect(marks(container)).toBe(0);
    };
    silent();
    press(container, 'Byrja');
    for (let i = 0; i < BEITA_TAUGHT.length; i++) {
      silent();
      playBeita(container, i, i + 1);
    }
    const offer = container.querySelector('[data-result-extras]')!;
    expect(offer.textContent).toContain(EXTRA_LABEL);
    expect(offer.textContent).toContain(EXTRAS_NOTE);
    expect(screen.getByRole('button', { name: EXTRAS_OPEN })).toBeTruthy();
  });

  it('opens on a page of its own, marked, and marks each problem', () => {
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    press(container, 'Byrja');
    playBeita(container, 0, BEITA_TAUGHT.length);
    press(container, EXTRAS_OPEN);
    const heading = () =>
      screen.getByRole('heading', { level: 2, name: /^Brunagreining,\s?Ítarefni$/ });
    expect(heading()).toBeTruthy();
    expect(container.textContent).toContain('mól, hlutfall, lágstafur');
    expect(screen.queryByLabelText('Fjöldi C')).toBeNull();

    press(container, 'Byrja');
    for (let i = 0; i < BEITA_EXTRAS.length; i++) {
      expect(heading()).toBeTruthy();
      expect(screen.getByLabelText(`${i + 1} af ${BEITA_EXTRAS.length}`)).toBeTruthy();
      playBeita(container, i, i + 1, BEITA_EXTRAS);
    }
    expect(screen.getByText('4 af 4 rétt')).toBeTruthy();

    // Opened again, they start again from their page.
    press(container, EXTRAS_OPEN);
    expect(heading()).toBeTruthy();
    expect(screen.queryByLabelText('Fjöldi C')).toBeNull();
  });

  it('`Æfa aftur` after the Ítarefni starts the counted problems', () => {
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    openCombustion(container);
    playBeita(container, 0, BEITA_EXTRAS.length, BEITA_EXTRAS);
    press(container, 'Æfa aftur');
    expect(screen.getByLabelText('n =')).toBeTruthy();
    expect(screen.getByLabelText('1 af 4')).toBeTruthy();
  });

  it('a count saved over the old seven gives way to the next run', () => {
    localStorage.setItem(
      'reynsluformulur-progress',
      JSON.stringify({ completed: ['beita'], beitaCorrect: 6, beitaTotal: 7 })
    );
    const { container } = render(<App />);
    const card = () => container.querySelector('[data-phase-card="beita"]')!;
    expect(card().textContent).toContain('6 af 7 rétt');
    fireEvent.click(card());
    press(container, 'Byrja');
    playBeita(container, 0, BEITA_TAUGHT.length);
    press(container, 'Til baka í valmynd');
    expect(card().textContent).toContain('4 af 4 rétt');
  });
});
