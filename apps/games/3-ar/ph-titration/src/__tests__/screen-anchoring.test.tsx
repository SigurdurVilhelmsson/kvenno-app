// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Level1 } from '../components/Level1';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { LEVEL2_PUZZLES } from '../data/level2-puzzles';
import { LEVEL3_TAUGHT } from '../data/level3-challenges';
import {
  WRONG,
  answer,
  answer1,
  answer3,
  answerField,
  button,
  chooseIndicator,
  concentrationField,
  concentrationFrom,
  onward,
  openLevel1,
  openLevel2,
  openLevel3,
  pick1,
  playLevel3,
  position,
  pour,
  press,
  reading,
  recordEndpoint,
  settle,
  stubBrowser,
  titrate,
  titrationOf,
  type3,
  wrongIndicator,
} from './play';

/**
 * Where focus goes as the screens change (design P3): never to `<body>`, and
 * never onto the button that follows a verdict.
 *
 * - A screen (a level, its teaching page, its result, the menu again) opens
 *   with its heading focused; back at the menu, the next level not yet done.
 * - After "Athuga" focus is on the verdict, a group named "Niðurstaða", and
 *   "Næsta" is another element than "Athuga" that ignores a press in its first
 *   400 ms, so the second tap of a double tap cannot skip the verdict.
 * - "Næsta" focuses the new item's start, and "Reyna aftur" whatever is to be
 *   done again: the options, the field, or at the bench the step reopened.
 *
 * jsdom has no matchMedia, so this is the desktop path: focus moves, the page
 * does not.
 */

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const focused = () => document.activeElement as HTMLElement;

function expectVerdictFocused() {
  expect(focused().getAttribute('role')).toBe('group');
  expect(focused().getAttribute('aria-label')).toBe('Niðurstaða');
  expect(focused().querySelector('.feedback-panel')).toBeTruthy();
}

describe('Level 1', () => {
  it('focuses its intro heading on arrival, then the level name over the first question', () => {
    render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    expect(focused().textContent).toBe('Um hvað snýst títrun?');
    press('Byrja');
    expect(focused().tagName).toBe('H1');
    expect(focused().textContent).toBe('1. Títrunarferlar og litvísar');
  });

  it('moves focus to the verdict, and Næsta is a different element from Athuga', () => {
    openLevel1();
    pick1(LEVEL1_CHALLENGES[0], true);
    const check = button('Athuga')!;
    fireEvent.click(check);
    settle();
    expect(button('Næsta')).not.toBe(check);
    expect(check.isConnected).toBe(false);
    expectVerdictFocused();
  });

  it('drops a Næsta press within 400 ms of the check', () => {
    openLevel1();
    const n = LEVEL1_CHALLENGES.length;
    pick1(LEVEL1_CHALLENGES[0], true);
    fireEvent.click(button('Athuga')!);
    vi.advanceTimersByTime(300);
    fireEvent.click(button('Næsta')!);
    expect(position()).toBe(`1/${n}`);
    settle();
    fireEvent.click(button('Næsta')!);
    expect(position()).toBe(`2/${n}`);
    expect(focused().hasAttribute('data-item-start')).toBe(true);
  });

  it('drops an Athuga press within 400 ms of Reyna aftur, which would spend the second try', () => {
    openLevel1();
    const challenge = LEVEL1_CHALLENGES[0];
    pick1(challenge, false);
    press('Athuga');
    fireEvent.click(button('Reyna aftur')!);
    // The second tap of a double tap, on the Athuga that takes the button's place.
    pick1(challenge, false);
    fireEvent.click(button('Athuga')!);
    expect(document.querySelector('.feedback-panel')).toBeNull();
    settle();
    fireEvent.click(button('Athuga')!);
    expect(document.querySelector('.feedback-panel')).toBeTruthy();
  });

  it('focuses the options after Reyna aftur', () => {
    openLevel1();
    pick1(LEVEL1_CHALLENGES[0], false);
    press('Athuga');
    press('Reyna aftur');
    expect(focused().getAttribute('role')).toBe('radiogroup');
  });

  it('focuses the name of the level on its result, and the first question again on Æfa aftur', () => {
    openLevel1();
    for (const challenge of LEVEL1_CHALLENGES) {
      answer1(challenge);
      onward();
    }
    expect(focused().tagName).toBe('H1');
    expect(focused().textContent).toBe('1. Títrunarferlar og litvísar');
    expect(document.querySelector('[data-result]')).toBeTruthy();
    press('Æfa aftur');
    expect(focused().tagName).toBe('H1');
    expect(position()).toBe(`1/${LEVEL1_CHALLENGES.length}`);
  });
});

describe('Level 2', () => {
  const puzzle = LEVEL2_PUZZLES[0];
  const t = titrationOf(puzzle);

  it('moves focus through the bench, the calculation and the verdict', () => {
    openLevel2();
    expect(focused().tagName).toBe('H1');
    chooseIndicator(puzzle.acceptableIndicators[0]);
    expect(focused().getAttribute('aria-label')).toBe('Bæta við 0,05 mL títrants');
    pour(reading(t.equivalenceVolume));
    recordEndpoint();
    expect(focused().textContent).toBe('Reiknaðu styrk sýrunnar');
    answer(concentrationFrom(t, reading(t.equivalenceVolume)));
    expectVerdictFocused();
    expect(focused().textContent).toContain('Rétt!');
  });

  it('focuses the next sample from its start on Næsta', () => {
    openLevel2();
    chooseIndicator(puzzle.acceptableIndicators[0]);
    titrate(puzzle);
    onward();
    expect(focused().hasAttribute('data-item-start')).toBe(true);
    expect(focused().textContent).toContain(titrationOf(LEVEL2_PUZZLES[1]).name);
  });

  it('focuses the field again where only the concentration was wrong', () => {
    openLevel2();
    chooseIndicator(puzzle.acceptableIndicators[0]);
    pour(reading(t.equivalenceVolume));
    recordEndpoint();
    answer('0,5');
    expectVerdictFocused();
    press('Reyna aftur');
    expect(focused()).toBe(concentrationField());
  });

  it('focuses the pour buttons again where the endpoint was wrong', () => {
    openLevel2();
    chooseIndicator(puzzle.acceptableIndicators[0]);
    pour(5);
    recordEndpoint();
    answer(concentrationFrom(t, 5));
    press('Reyna aftur');
    expect(focused().getAttribute('aria-label')).toBe('Bæta við 0,05 mL títrants');
  });

  it('focuses the heading of the list again where the litvísir was wrong', () => {
    openLevel2();
    chooseIndicator(wrongIndicator(puzzle));
    titrate(puzzle);
    press('Reyna aftur');
    expect(focused().tagName).toBe('H3');
    expect(focused().closest('[data-lab-controls]')).toBeTruthy();
    expect(button('Setja litvísinn í flöskuna')).toBeTruthy();
  });
});

describe('Level 3', () => {
  it('focuses the verdict after the check and the next problem after Næsta', () => {
    openLevel3();
    expect(focused().tagName).toBe('H1');
    type3(WRONG);
    press('Athuga');
    expectVerdictFocused();
    expect(focused().textContent).toContain('Rangt');
    onward();
    expect(focused().hasAttribute('data-item-start')).toBe(true);
    expect(focused().textContent).toContain(LEVEL3_TAUGHT[1].titleIs);
  });

  it('focuses the field after Reyna aftur, and the name of the level on the result', () => {
    openLevel3();
    type3(WRONG);
    press('Athuga');
    press('Reyna aftur');
    expect(focused()).toBe(answerField());
    answer3(LEVEL3_TAUGHT[0]);
    onward();
    for (const challenge of LEVEL3_TAUGHT.slice(1)) {
      answer3(challenge);
      onward();
    }
    expect(focused().tagName).toBe('H1');
    expect(document.querySelector('[data-result]')).toBeTruthy();
  });
});

describe('Returning to the menu', () => {
  const openCard = (title: RegExp) => {
    fireEvent.click(screen.getByRole('button', { name: title }));
    settle();
  };

  it('focuses the next level not yet done, from "Til baka" in a level', () => {
    render(<App />);
    openCard(/2\. Títrun með litvísi/);
    press('← Til baka');
    expect(focused().getAttribute('data-level-card')).toBe('level1');
  });

  it('focuses the next level not yet done, from a result', () => {
    localStorage.setItem(
      'ph-titration-progress',
      JSON.stringify({ level1Completed: true, level2Completed: false, level3Completed: false })
    );
    render(<App />);
    openCard(/3\. Styrkur og pH í títrun/);
    playLevel3(() => 'right');
    press('Til baka í valmynd');
    expect(focused().getAttribute('data-level-card')).toBe('level2');
  });

  it('opens Nærmynd and comes back from it', () => {
    render(<App />);
    openCard(/Nærmynd/);
    // The bar's title: the screen opens on its one prediction, which has no heading of its own.
    expect(focused().tagName).toBe('H1');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Nærmynd');
    press('← Til baka');
    expect(focused().getAttribute('data-level-card')).toBe('level1');
  });
});
