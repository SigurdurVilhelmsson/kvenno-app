// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { EXTRAS_NOTE, EXTRAS_OPEN, EXTRA_LABEL } from '@shared/components';

import App from '../App';
import { LEVEL3_CHALLENGES, LEVEL3_EXTRAS, LEVEL3_TAUGHT } from '../data/level3-challenges';
import { answerText } from '../data/level3-slips';
import {
  WRONG,
  answer3,
  button,
  onward,
  openExtras3,
  openLevel3,
  panelText,
  playLevel3,
  position,
  press,
  settle,
  stubBrowser,
  type3,
  verdict,
} from './play';

/**
 * Part 3 counts its taught problems only. Siggi's rulings, 2026-12-23: the two problems on
 * fjölvirkar sýrur are Ítarefni, and "Each level counts its taught items only … The Ítarefni
 * items follow, marked, and a student may stop before them." So nine problems end in the
 * result, `N af 9 rétt`; the result offers the two; they are played marked and uncounted and
 * lead back to the same result.
 */

beforeAll(stubBrowser);

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const STORAGE_KEY = 'ph-titration-progress';
const result = () => document.querySelector('[data-result]')?.textContent ?? null;
const heading = () => document.querySelector('h2')?.textContent ?? '';
const headingMark = () => document.querySelector('h2 [data-extra-mark]');
const card = () => screen.getByRole('button', { name: /3\. Styrkur og pH í títrun/ });

describe('the data', () => {
  it('is nine counted problems and the two on fjölvirkar sýrur', () => {
    expect(LEVEL3_TAUGHT).toHaveLength(9);
    expect(LEVEL3_EXTRAS.map((c) => c.id)).toEqual([4, 5]);
    expect(LEVEL3_EXTRAS.every((c) => c.type === 'polyprotic')).toBe(true);
    expect(LEVEL3_TAUGHT.some((c) => c.type === 'polyprotic')).toBe(false);
    expect(LEVEL3_TAUGHT.length + LEVEL3_EXTRAS.length).toBe(LEVEL3_CHALLENGES.length);
  });

  it('keeps the counted problems in the order they had', () => {
    expect(LEVEL3_TAUGHT.map((c) => c.id)).toEqual([1, 2, 3, 6, 7, 8, 9, 10, 11]);
  });

  it('names no fjölvirk sýra in a counted problem', () => {
    for (const challenge of LEVEL3_TAUGHT) {
      const words = [
        challenge.titleIs,
        challenge.descriptionIs,
        challenge.hintIs,
        challenge.explanationIs,
        ...challenge.solutionStepsIs,
      ].join(' ');
      expect(words, `problem ${challenge.id}`).not.toMatch(/fjölvirk|tvívirk|þrívirk/i);
    }
  });
});

describe('Part 3 and its Ítarefni problems', () => {
  it('numbers the counted problems out of nine and ends after the ninth', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    LEVEL3_TAUGHT.forEach((challenge, i) => {
      expect(position()).toBe(`${i + 1}/9`);
      expect(heading()).toBe(challenge.titleIs);
      expect(headingMark()).toBeNull();
      expect(result()).toBeNull();
      answer3(challenge);
      const last = i === LEVEL3_TAUGHT.length - 1;
      expect(button('Sjá niðurstöður') !== null).toBe(last);
      onward();
    });
    expect(result()).toBe('9 af 9 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(9, 9);
  });

  it('offers the Ítarefni problems on the result, and lets a student leave without', () => {
    const onBack = vi.fn();
    openLevel3(() => {}, onBack);
    playLevel3(() => 'right');
    const box = document.querySelector('[data-result-extras]');
    expect(box?.textContent).toContain(EXTRAS_NOTE);
    expect(box?.querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    expect(button(EXTRAS_OPEN)).toBeTruthy();
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('plays them marked, numbered out of two, and back to the same result', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    // One counted problem wrong twice, so the result is not a full one.
    playLevel3((i) => (i === 2 ? 'twice' : 'right'));
    expect(result()).toBe('8 af 9 rétt');

    openExtras3();
    LEVEL3_EXTRAS.forEach((challenge, i) => {
      expect(result()).toBeNull();
      expect(position()).toBe(`${i + 1}/2`);
      expect(heading()).toContain(challenge.titleIs);
      expect(headingMark()?.textContent).toBe(EXTRA_LABEL);
      answer3(challenge);
      expect(verdict()).toBe(true);
      onward();
    });

    // Two more right answers, and the count is where it was. Nothing was reported again.
    expect(result()).toBe('8 af 9 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(8, 9);
  });

  it('counts none of them when they are the only problems answered right', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    playLevel3(() => 'twice');
    expect(result()).toBe('0 af 9 rétt');
    openExtras3();
    for (const challenge of LEVEL3_EXTRAS) {
      answer3(challenge);
      onward();
    }
    expect(result()).toBe('0 af 9 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(0, 9);
  });

  it('gives an Ítarefni problem the same two tries, and no answer after the first', () => {
    openLevel3();
    playLevel3(() => 'right');
    openExtras3();
    const [first] = LEVEL3_EXTRAS;
    type3(WRONG);
    press('Athuga');
    expect(verdict()).toBe(false);
    expect(panelText()).toContain(first.hintIs);
    expect(panelText()).not.toContain('Rétt svar');
    press('Reyna aftur');
    type3(WRONG);
    press('Athuga');
    expect(panelText()).toContain(`Rétt svar: ${answerText(first)}.`);
    expect(button('Reyna aftur')).toBeNull();
  });

  it('opens them from the first again, with an empty field', () => {
    openLevel3();
    playLevel3(() => 'right');
    openExtras3();
    for (const challenge of LEVEL3_EXTRAS) {
      answer3(challenge, 'twice');
      onward();
    }
    openExtras3();
    expect(position()).toBe('1/2');
    expect(heading()).toContain(LEVEL3_EXTRAS[0].titleIs);
    expect((screen.getByLabelText(/^Svar/) as HTMLInputElement).value).toBe('');
    expect(verdict()).toBeNull();
  });

  it('starts the counted problems again on `Æfa aftur`, also after the Ítarefni ones', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    playLevel3(() => 'right');
    openExtras3();
    for (const challenge of LEVEL3_EXTRAS) {
      answer3(challenge);
      onward();
    }
    press('Æfa aftur');
    expect(position()).toBe('1/9');
    expect(heading()).toBe(LEVEL3_TAUGHT[0].titleIs);
    expect(headingMark()).toBeNull();
    playLevel3(() => 'twice');
    expect(result()).toBe('0 af 9 rétt');
    expect(onComplete).toHaveBeenLastCalledWith(0, 9);
  });

  it('leaves from an Ítarefni problem by the bar, as from any other', () => {
    const onBack = vi.fn();
    openLevel3(() => {}, onBack);
    playLevel3(() => 'right');
    openExtras3();
    press('← Til baka');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('the menu', () => {
  const open = () => {
    fireEvent.click(card());
    settle();
  };

  it('says on the card that two problems follow as Ítarefni, and marks the card with nothing', () => {
    render(<App />);
    expect(card().textContent).toContain('Tvö verkefni um fjölvirkar sýrur fylgja sem ítarefni.');
    // The level is taught: the mark is on the two problems, not on the card.
    expect(card().querySelector('[data-extra-mark]')).toBeNull();
  });

  it('saves the count over nine, and the Ítarefni problems change nothing saved', () => {
    render(<App />);
    open();
    playLevel3((i) => (i === 0 ? 'twice' : 'right'));
    const afterResult = localStorage.getItem(STORAGE_KEY);
    expect(JSON.parse(afterResult!)).toMatchObject({
      level3Completed: true,
      level3Correct: 8,
      level3Total: 9,
    });
    openExtras3();
    for (const challenge of LEVEL3_EXTRAS) {
      answer3(challenge);
      onward();
    }
    expect(localStorage.getItem(STORAGE_KEY)).toBe(afterResult);
    press('Til baka í valmynd');
    expect(card().textContent).toContain('✓ 8 af 9 rétt');
  });

  it('replaces a count saved over the old eleven with the new run, never `10 af 9`', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: true,
        level3Correct: 10,
        level3Total: 11,
      })
    );
    render(<App />);
    // Until the level is played again the card keeps what was saved.
    expect(card().textContent).toContain('✓ 10 af 11 rétt');
    open();
    playLevel3((i) => (i < 4 ? 'right' : 'twice'));
    press('Til baka í valmynd');
    expect(card().textContent).toContain('✓ 4 af 9 rétt');
  });
});
