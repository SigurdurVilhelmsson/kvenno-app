/**
 * Where the screen lands, and where focus goes, after the student acts.
 *
 * The game used to carry its own reveal helper (`src/utils/reveal.ts`). It now
 * uses the shared one in `@shared/utils`, and these tests hold the game to
 * what the old helper did plus what the vertical-scroll pass and the shared
 * design added:
 *
 * - On a desktop window a verdict or a first table row that opened within
 *   48 px of the bottom edge is brought in, a part 1 step whose top has
 *   scrolled away comes back, the row that brings "Áfram" into Kanna shows it,
 *   and every new screen starts at its top. Nothing else moves the page there.
 * - On a phone, a commit brings in as much as fits through the next button.
 * - Focus never falls to `<body>`: after a commit it goes to the verdict
 *   group, never to the next button; after "Reyna aftur", back to the field;
 *   after a step or problem change, to what is new; after a measurement, to
 *   the table; back on the menu, to the next phase not yet done.
 * - A button that a tap brings in under the finger ignores a press within
 *   400 ms, so a double tap cannot skip a verdict or spend a second try.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { ApplyScreen } from '../components/ApplyScreen';
import { ExploreScreen } from '../components/ExploreScreen';
import { PracticeScreen } from '../components/PracticeScreen';
import { UnderstandScreen } from '../components/UnderstandScreen';
import { PRACTICE_PROBLEMS } from '../data/problems';
import {
  APPLY_FIELD,
  PH_FIELD,
  WRONG,
  X_FIELD,
  panelText,
  panels,
  position,
  press,
  pressHint,
  type,
  typed,
  xOf,
} from './play';

/** Where every element's top is, as far as the components can tell. */
let top = 100;
let phone = true;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

beforeEach(() => {
  top = 100;
  phone = true;
  clock = 1000;
  scrollBy.mockClear();
  scrollTo.mockClear();
  localStorage.clear();
  window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  window.matchMedia = vi.fn((query: string) => ({
    matches: query === PHONE_QUERY && phone,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  Object.defineProperty(window, 'innerHeight', { value: 640, configurable: true });
  Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  // Frames run at once, so the commit reveal can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        top,
        bottom: top + 100,
        left: 0,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const focused = () => document.activeElement as HTMLElement | null;
const later = () => {
  clock += 500;
};

/** Press a button once the 400 ms that guard it have passed. */
const pressLater = (name: string) => {
  later();
  press(name);
};
const verdictGroup = () => {
  const group = focused();
  expect(group?.getAttribute('role')).toBe('group');
  expect(group?.getAttribute('aria-label')).toBe('Niðurstaða');
  return group!;
};
const openPractice = () => render(<PracticeScreen onComplete={vi.fn()} onBack={vi.fn()} />);
const openApply = () => render(<ApplyScreen onComplete={vi.fn()} onBack={vi.fn()} />);
const FIRST = PRACTICE_PROBLEMS[0];

function checkX(value = WRONG) {
  type(X_FIELD, value);
  pressLater('Athuga');
}
function checkPH(value = WRONG) {
  type(PH_FIELD, value);
  pressLater('Athuga');
}

describe('2. pH veikrar sýru', () => {
  it('moves focus to the verdict after Athuga, not to Reyna aftur', () => {
    openPractice();
    checkX();
    const group = verdictGroup();
    expect(group.textContent).toMatch(/Rangt/);
    expect(group.contains(screen.getByRole('button', { name: 'Reyna aftur' }))).toBe(false);
  });

  it('on a phone, brings the verdict through Reyna aftur into view', () => {
    top = 600;
    openPractice();
    scrollBy.mockClear();
    checkX();
    // Everything is 100 px tall at 600: its bottom (700) goes to 640 − 8.
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
  });

  it('on a desktop window, moves only a verdict that opened at the bottom edge', () => {
    phone = false;
    openPractice();
    checkX();
    expect(scrollBy).not.toHaveBeenCalled();

    cleanup();
    top = 600;
    openPractice();
    checkX();
    expect(scrollBy).toHaveBeenCalledTimes(1);
  });

  it('ignores Reyna aftur within 400 ms of it appearing, and Athuga within 400 ms of that', () => {
    openPractice();
    checkX();
    // A double tap on Athuga lands on the button it brought in.
    press('Reyna aftur');
    expect(panels()).toBe(1);

    pressLater('Reyna aftur');
    expect(panels()).toBe(0);
    // And a double tap on Reyna aftur lands on Athuga, which would spend the
    // second try on the number still in the field.
    press('Athuga');
    expect(panels()).toBe(0);

    pressLater('Athuga');
    expect(panelText()).toMatch(/Rétt svar: x =/);
  });

  it('ignores Næsta within 400 ms of it appearing', () => {
    openPractice();
    checkX(typed(xOf(FIRST)));
    checkPH();
    press('Næsta');
    expect(position()).toBe(`1/${PRACTICE_PROBLEMS.length}`);

    pressLater('Næsta');
    expect(position()).toBe(`2/${PRACTICE_PROBLEMS.length}`);
  });

  it('focuses each verdict as it opens, and the new problem after Næsta', () => {
    openPractice();
    checkX(typed(xOf(FIRST)));
    // x stands: its verdict, with the check and the pH step open under it.
    expect(verdictGroup().textContent).toMatch(/Rétt!/);
    expect(screen.getByText(/Skref 3 af 3/)).toBeTruthy();

    checkPH();
    expect(verdictGroup().textContent).toMatch(/Rangt/);
    expect(verdictGroup().contains(screen.getByRole('button', { name: 'Næsta' }))).toBe(false);

    pressLater('Næsta');
    // A new problem: focus on its statement, the first thing to read.
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toMatch(/lausn af/);
    expect(position()).toBe(`2/${PRACTICE_PROBLEMS.length}`);
  });

  it('puts focus back in the field after Reyna aftur, in both steps', () => {
    openPractice();
    checkX();
    pressLater('Reyna aftur');
    expect(focused()).toBe(screen.getByLabelText(X_FIELD));

    later();
    type(X_FIELD, typed(xOf(FIRST)));
    pressLater('Athuga');
    checkPH();
    pressLater('Reyna aftur');
    expect(focused()).toBe(screen.getByLabelText(PH_FIELD));
  });

  it('leaves focus where it is when there is nothing to grade', () => {
    openPractice();
    const before = focused();
    pressLater('Athuga');
    expect(screen.getByRole('alert').textContent).toMatch(/Sláðu x inn/);
    expect(focused()).toBe(before);
  });

  it('focuses the last hint once its button is gone, and keeps Athuga in view at any width', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      top = 600;
      openPractice();
      scrollBy.mockClear();
      for (let i = 1; i <= 3; i += 1) pressHint();
      expect(screen.queryByRole('button', { name: /^(Vísbending|Sýna)/ }), width).toBeNull();
      expect(focused()?.tagName, width).toBe('LI');
      expect(focused()?.textContent, width).toMatch(/Hér: x = √/);
      // Three hints push Athuga down, on a laptop too.
      expect(scrollBy, width).toHaveBeenCalledTimes(3);
      cleanup();
    }
  });

  it('opens the result at the top of the page, on its heading, at any width', () => {
    phone = false;
    openPractice();
    for (const p of PRACTICE_PROBLEMS) {
      later();
      checkX(typed(xOf(p)));
      checkPH(p.answer.toFixed(2).replace('.', ','));
      scrollTo.mockClear();
      later();
      fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. pH veikrar sýru');

    scrollTo.mockClear();
    pressLater('Æfa aftur');
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
    expect(position()).toBe(`1/${PRACTICE_PROBLEMS.length}`);
  });
});

describe('3. Ka, Kb og klofnunarhlutfall', () => {
  function answerApply(value = WRONG) {
    type(APPLY_FIELD, value);
    pressLater('Athuga');
  }

  it('moves focus to the verdict, and to the next question after Næsta', () => {
    openApply();
    answerApply();
    expect(verdictGroup().textContent).toMatch(/Rangt/);

    // A double tap on Athuga lands on Næsta, which stands where it stood.
    press('Næsta');
    expect(position()).toMatch(/^1\//);

    pressLater('Næsta');
    expect(position()).toMatch(/^2\//);
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('puts focus back in the field after Reyna aftur, and drops a double tap on it', () => {
    openApply();
    answerApply();
    pressLater('Reyna aftur');
    expect(focused()).toBe(screen.getByLabelText(APPLY_FIELD));
    // Athuga is back where Reyna aftur stood.
    press('Athuga');
    expect(panels()).toBe(0);
    pressLater('Athuga');
    expect(panelText()).toMatch(/Rétt svar:/);
  });

  it('on a phone, brings the question through Næsta into view', () => {
    top = 600;
    openApply();
    scrollBy.mockClear();
    answerApply();
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
  });

  it('on a desktop window, moves only a verdict that opened at the bottom edge', () => {
    phone = false;
    openApply();
    answerApply();
    expect(scrollBy).not.toHaveBeenCalled();

    cleanup();
    top = 600;
    openApply();
    answerApply();
    expect(scrollBy).toHaveBeenCalledTimes(1);
  });
});

describe('1. Sýrufastajafnan', () => {
  it('brings a step whose top scrolled away back, at any width, and focuses it', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      top = -300;
      scrollBy.mockClear();
      render(<UnderstandScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      pressLater('Áfram');
      // No sticky header in jsdom: the top goes to 8 px, the helper's margin.
      expect(scrollBy, width).toHaveBeenLastCalledWith({ top: -308, behavior: 'smooth' });
      expect(focused()?.getAttribute('role')).toBe('group');
      expect(focused()?.getAttribute('aria-labelledby')).toBe('skilja-step');
      expect(document.getElementById('skilja-step')?.textContent).toMatch(/^ICE/);
      cleanup();
    }
  });

  it('does not move a step whose top is in view', () => {
    render(<UnderstandScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    pressLater('Áfram');
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('ignores a second Áfram within 400 ms, and ends in Byrja', () => {
    const onComplete = vi.fn();
    render(<UnderstandScreen onComplete={onComplete} onBack={vi.fn()} />);
    const stepNow = () => screen.getByRole('button', { current: 'step' }).textContent;
    pressLater('Áfram');
    press('Áfram');
    expect(stepNow()).toMatch(/^2/);

    for (let i = 3; i <= 6; i += 1) pressLater('Áfram');
    expect(stepNow()).toMatch(/^6/);
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    // Byrja stands where Áfram stood.
    press('Byrja');
    expect(onComplete).not.toHaveBeenCalled();
    pressLater('Byrja');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('keeps each step named for a screen reader where a phone shows its number', () => {
    render(<UnderstandScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    for (const name of ['1. Efnajafnan', '2. ICE-taflan', '5. 5 % reglan']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: '1. Efnajafnan' }).getAttribute('aria-current')).toBe(
      'step'
    );
  });
});

describe('Kanna', () => {
  const measure = (i: number) =>
    fireEvent.click(
      screen.getAllByRole('button').filter((b) => / M$/.test(b.textContent ?? ''))[i]
    );
  const openKanna = (onComplete = vi.fn()) =>
    render(<ExploreScreen onComplete={onComplete} onBack={vi.fn()} />);

  it('moves focus to the table after every measurement', () => {
    openKanna();
    for (const i of [0, 1, 2]) {
      measure(i);
      expect(focused()?.tagName).toBe('TABLE');
    }
  });

  it('moves focus to the question, to what happened, and then to what it means', () => {
    openKanna();
    [0, 1, 2].forEach(measure);
    pressLater('Áfram');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toMatch(/Hvað heldurðu að Ka-dálkurinn sýni/);

    fireEvent.click(screen.getByRole('radio', { name: 'Sama gildi í öllum lausnunum' }));
    pressLater('Sjá hvað gerist');
    // What happened: the Ka column, and whether the guess held.
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(focused()?.querySelector('table')).toBeTruthy();
    expect(focused()?.textContent).toMatch(/Spáin stóðst/);

    pressLater('Áfram');
    expect(focused()?.textContent).toMatch(/^Ka er fasti/);
  });

  it('ignores Áfram within 400 ms of the measurement that brought it in', () => {
    openKanna();
    [0, 1, 2].forEach(measure);
    press('Áfram');
    expect(screen.queryByRole('radio')).toBeNull();
    pressLater('Áfram');
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('starts each stage at its top, at any width', () => {
    phone = false;
    top = -300;
    openKanna();
    [0, 1, 2].forEach(measure);
    scrollBy.mockClear();
    pressLater('Áfram');
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -308, behavior: 'smooth' });
  });

  it('on a desktop window, moves a first row that opened at the bottom edge', () => {
    phone = false;
    openKanna();
    measure(0);
    expect(scrollBy).not.toHaveBeenCalled();

    cleanup();
    top = 600;
    openKanna();
    measure(0);
    expect(scrollBy).toHaveBeenCalledTimes(1);
  });

  it('on a desktop window, shows Áfram when the third row brings it in under the screen', () => {
    phone = false;
    openKanna();
    [0, 1, 2].forEach(measure);
    expect(scrollBy).not.toHaveBeenCalled();

    cleanup();
    top = 600;
    openKanna();
    [0, 1].forEach(measure);
    scrollBy.mockClear();
    measure(2);
    // Áfram's bottom (700) comes up to 640 − 8.
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
  });
});

describe('the menu', () => {
  it('focuses the next phase not yet done on the way back', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Kanna/ }));
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('Kanna');

    press('← Til baka');
    expect(focused()?.getAttribute('data-phase-card')).toBe('kanna');

    fireEvent.click(screen.getByRole('button', { name: /Kanna/ }));
    [0, 1, 2].forEach((i) =>
      fireEvent.click(
        screen.getAllByRole('button').filter((b) => / M$/.test(b.textContent ?? ''))[i]
      )
    );
    pressLater('Áfram');
    fireEvent.click(screen.getByRole('radio', { name: 'Sama gildi í öllum lausnunum' }));
    pressLater('Sjá hvað gerist');
    pressLater('Áfram');
    // Kanna's last Áfram opens part 1; back on the menu, part 1 is next.
    pressLater('Áfram');
    expect(focused()?.textContent).toBe('1. Sýrufastajafnan');
    press('← Til baka');
    expect(focused()?.getAttribute('data-phase-card')).toBe('skilja');
  });

  it('starts every screen at the top of the page, at any width', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      render(<App />);
      scrollTo.mockClear();
      fireEvent.click(screen.getByRole('button', { name: /3\. Ka, Kb og klofnunarhlutfall/ }));
      expect(scrollTo, width).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
      scrollTo.mockClear();
      press('← Til baka');
      expect(scrollTo, width).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
      cleanup();
    }
  });
});
