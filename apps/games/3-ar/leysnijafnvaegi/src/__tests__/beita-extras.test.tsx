import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EXTRAS_NOTE, EXTRAS_OPEN, EXTRA_LABEL } from '@shared/components';

import App from '../App';
import { BeitaScreen } from '../components/BeitaScreen';
import { MIXING_ROUNDS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import {
  answerBeita,
  BEITA_EXTRAS,
  BEITA_TAUGHT,
  check,
  has,
  next,
  openExtras,
  pick,
  playBeitaTaught,
  press,
  resultCount,
  verdict,
} from './play';

/**
 * Part 3 counts its mixing problems only. Siggi's rulings, 2026-12-23: the order of
 * precipitation with the Mohr titration is Ítarefni, and "Each level counts its taught items
 * only … The Ítarefni items follow, marked, and a student may stop before them." So six
 * problems end in the result, `N af 6 rétt`; the result offers the two orders; they are played
 * marked and uncounted and lead back to the same result.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  localStorage.clear();
});

const STORAGE_KEY = 'leysnijafnvaegi-progress';
const N = BEITA_TAUGHT.length;

/** `1/6`, as the bar prints it. */
const position = (container: HTMLElement) =>
  container.querySelector('[aria-label*=" af "]')?.textContent ?? null;
const mark = (container: HTMLElement) => container.querySelector('h2 [data-extra-mark]');

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<BeitaScreen onComplete={onComplete} onBack={onBack} />);
  return { container, onComplete, onBack };
}

/** Answers the two Ítarefni items; `right(i)` says which are answered right. */
function playExtras(container: HTMLElement, right: (i: number) => boolean = () => true) {
  BEITA_EXTRAS.forEach((_, i) => {
    answerBeita(container, N + i, right(i));
    // A wrong order of three has a second try, and `Næsta` goes on without it.
    next(container);
  });
}

describe('the items', () => {
  it('are six mixing problems that count, and two orders that follow', () => {
    expect(N).toBe(6);
    expect(BEITA_TAUGHT.every((item) => item.kind === 'mixing')).toBe(true);
    expect(BEITA_EXTRAS.map((item) => item.problem.id)).toEqual(['mohr', 'kolefni']);
    expect(BEITA_EXTRAS.every((item) => item.kind === 'fractional')).toBe(true);
  });

  it('no counted problem speaks of the order of precipitation', () => {
    for (const { problem } of BEITA_TAUGHT) {
      expect(problem.context, problem.id).not.toMatch(/hlutfelling|Mohr|fellur út fyrst/i);
    }
  });
});

describe('Part 3 and its Ítarefni problems', () => {
  it('numbers the counted problems out of six and ends after the sixth', () => {
    const { container, onComplete } = open();
    BEITA_TAUGHT.forEach((_, i) => {
      expect(position(container)).toBe(`${i + 1}/${N}`);
      expect(container.textContent).toMatch(/blandað saman\. Fellur \S+ út\?/);
      expect(container.querySelector('[data-extra-mark]')).toBeNull();
      expect(resultCount(container)).toBeNull();
      answerBeita(container, i);
      expect(has(container, 'Sjá niðurstöður')).toBe(i === N - 1);
      next(container);
    });
    expect(resultCount(container)).toBe(`${N} af ${N} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(N, N);
  });

  it('offers the Ítarefni problems on the result, and lets a student leave without', () => {
    const { container, onBack } = open();
    playBeitaTaught(container);
    const box = container.querySelector('[data-result-extras]');
    expect(box?.textContent).toContain(EXTRAS_NOTE);
    expect(box?.querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    expect(has(container, EXTRAS_OPEN)).toBe(true);
    press(container, 'Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('plays them marked, numbered out of two, and back to the same result', () => {
    const { container, onComplete } = open();
    // One counted problem wrong, so the result is not a full one.
    playBeitaTaught(container, (i) => i !== 2);
    expect(resultCount(container)).toBe(`${N - 1} af ${N} rétt`);

    openExtras(container);
    BEITA_EXTRAS.forEach((_, i) => {
      expect(resultCount(container)).toBeNull();
      expect(position(container)).toBe(`${i + 1}/2`);
      // The problem is named by its kind, with the mark read after a comma.
      const heading = within(container).getByRole('heading', { level: 2 });
      expect(heading.textContent).toBe(`Hlutfelling, ${EXTRA_LABEL}`);
      expect(mark(container)?.textContent).toBe(EXTRA_LABEL);
      answerBeita(container, N + i);
      expect(verdict(container)).toMatch(/Rétt!/);
      next(container);
    });

    // Two more right answers, and the count is where it was. Nothing was reported again.
    expect(resultCount(container)).toBe(`${N - 1} af ${N} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(N - 1, N);
  });

  it('counts none of them when they are the only problems answered right', () => {
    const { container, onComplete } = open();
    playBeitaTaught(container, () => false);
    expect(resultCount(container)).toBe(`0 af ${N} rétt`);
    openExtras(container);
    playExtras(container);
    expect(resultCount(container)).toBe(`0 af ${N} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(0, N);
  });

  it('opens them from the first again, with nothing tapped', () => {
    const { container } = open();
    playBeitaTaught(container);
    openExtras(container);
    playExtras(container, () => false);
    openExtras(container);
    expect(position(container)).toBe('1/2');
    const group = within(container).getByRole('group', { name: 'Röðin sem efnin falla út í' });
    expect(within(group).queryAllByRole('button', { pressed: true })).toHaveLength(0);
    expect(verdict(container)).toBeNull();
  });

  it('starts the counted problems again on `Æfa aftur`, also after the Ítarefni ones', () => {
    const { container, onComplete } = open();
    playBeitaTaught(container);
    openExtras(container);
    playExtras(container);
    press(container, 'Æfa aftur');
    expect(position(container)).toBe(`1/${N}`);
    expect(container.querySelector('[data-extra-mark]')).toBeNull();
    for (const problem of MIXING_ROUNDS[1]) {
      pick(container, !problem.precipitates);
      check(container);
      next(container);
    }
    expect(resultCount(container)).toBe(`0 af ${N} rétt`);
    expect(onComplete).toHaveBeenLastCalledWith(0, N);
  });

  it('leaves from an Ítarefni problem by the bar, as from any other', () => {
    const { container, onBack } = open();
    playBeitaTaught(container);
    openExtras(container);
    press(container, '← Til baka');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('the menu', () => {
  const card = (container: HTMLElement) =>
    within(container).getByRole('button', { name: /3\. Botnfall þegar lausnum er blandað/ });

  // The course ends at 17.4, before precipitation by Q (Siggi, 2027-01-01: "Leysnijafnvægi: ítarefni").
  it('marks the whole of part 3, and the two lines on what it teaches', () => {
    const { container } = render(<App />);
    expect(card(container).textContent).toContain(
      'Tvö verkefni um hvað fellur út fyrst fylgja á eftir.'
    );
    expect(card(container).querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    expect(container.querySelectorAll('[data-phase-card] [data-extra-mark]')).toHaveLength(1);
    const marked = [...container.querySelectorAll('li')].filter((li) =>
      li.querySelector('[data-extra-mark]')
    );
    expect(marked).toHaveLength(2);
    expect(marked[0].textContent).toMatch(/^✓Að reikna Q .*, Ítarefni$/);
    expect(marked[1].textContent).toMatch(/^✓Hlutfellingu: .*, Ítarefni$/);
  });

  it('saves the count over six, and the Ítarefni problems change nothing saved', () => {
    const { container } = render(<App />);
    fireEvent.click(card(container));
    playBeitaTaught(container, (i) => i !== 0);
    const afterResult = localStorage.getItem(STORAGE_KEY);
    expect(JSON.parse(afterResult!).results.beita).toEqual({ correct: N - 1, total: N });
    openExtras(container);
    playExtras(container);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(afterResult);
    press(container, 'Til baka í valmynd');
    expect(card(container).textContent).toContain(`✓ ${N - 1} af ${N} rétt`);
  });

  it('replaces a count saved over the old eight with the new run, never `7 af 6`', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ completed: ['beita'], results: { beita: { correct: 7, total: 8 } } })
    );
    const { container } = render(<App />);
    // Until the phase is played again the card keeps what was saved.
    expect(card(container).textContent).toContain('✓ 7 af 8 rétt');
    fireEvent.click(card(container));
    playBeitaTaught(container, (i) => i < 4);
    press(container, 'Til baka í valmynd');
    expect(card(container).textContent).toContain(`✓ 4 af ${N} rétt`);
  });
});
