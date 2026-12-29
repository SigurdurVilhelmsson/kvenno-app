/**
 * Where the screen lands, and where focus goes, after the student acts.
 *
 * The game used to carry its own reveal helper (`src/utils/reveal.ts`). It now
 * uses the shared one in `@shared/utils`, and these tests hold the game to what
 * the old helper did plus what the vertical-scroll pass added:
 *
 * - On a desktop window the old triggers stand, at any width: a new screen,
 *   task or problem whose top has scrolled away comes back, and feedback that
 *   ran past the bottom edge is brought up. Nothing else moves the page there.
 * - On a phone, a commit brings in as much as fits through the next button.
 * - Focus never falls to `<body>`: after a check it goes to the verdict,
 *   never to the next button; after "Reyna aftur", back to the control; after
 *   a problem change, to the new problem; after a part 1 step, to the new
 *   step; on a new screen, to its heading; back on the menu, to the next
 *   section not yet done. Where the next thing is a number to type and the
 *   step before it was right, a phone focuses the field.
 * - Each button a press brings in ignores a press within 400 ms of appearing,
 *   so a double tap on Athuga cannot skip the verdict, and one on "Reyna
 *   aftur" cannot spend the second try.
 *
 * jsdom lays nothing out, so every element reports the same box: `top` to
 * `top + 100`, in a 640 px tall window with no sticky header.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { KannaMixtures } from '../components/KannaMixtures';
import { SkiljaScreen } from '../components/SkiljaScreen';
import { BEITA_PROBLEMS, DIRECTION_PROBLEMS, KP_PROBLEMS } from '../data/problems';
import {
  BACKWARD,
  choose,
  DIRECTION_LABEL,
  FORWARD,
  OTHER_MIXTURES,
  playBeitaProblem,
  playKannaToMixtures,
  RULE_NO,
  typeScientific,
} from './play';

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
  // Frames run at once, so the reveals can be read synchronously.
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
const button = (name: string) => screen.getByRole('button', { name });

/** The verdict that names a focused group, through its aria-labelledby. */
const groupName = (el: HTMLElement | null) =>
  document.getElementById(el?.getAttribute('aria-labelledby') ?? '')?.textContent;

/** The verdict panel inside the group focus moved to: `Rétt!` or `Rangt`, and the reason. */
const verdictIn = (el: HTMLElement | null) => {
  expect(el?.getAttribute('role')).toBe('group');
  expect(el?.getAttribute('aria-label')).toBe('Niðurstaða');
  return el?.querySelector('.feedback-panel')?.textContent ?? '';
};
const panel = () => document.querySelector('.feedback-panel');
/** Where the bar says the student is. */
const at = (n: number) => screen.getByLabelText(new RegExp(`^${n} af `));

describe('the menu', () => {
  it('opens a section at its heading, goes on from Kanna to part 1, and comes back to the next section not yet done', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Kanna/ }));
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('Kanna');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });

    playKannaToMixtures(later);
    for (const name of OTHER_MIXTURES) fireEvent.click(button(name));
    later();
    fireEvent.click(button('Áfram'));
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('1. Stæðan fyrir K');

    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-phase-card')).toBe('skilja');
  });
});

describe('Kanna, the last page', () => {
  it('moves focus to the settled mixture after a pick', () => {
    render(<KannaMixtures onDone={vi.fn()} />);
    fireEvent.click(button('Bara myndefni'));
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(groupName(focused())).toBe('Í jafnvægi');
  });

  it('on a phone, brings a result that ends below the screen into view', () => {
    top = 600;
    render(<KannaMixtures onDone={vi.fn()} />);
    fireEvent.click(button('Bara myndefni'));
    expect(scrollBy).toHaveBeenCalled();
  });

  it('ignores "Áfram" pressed at once after the fourth mixture', () => {
    const onComplete = vi.fn();
    render(<KannaMixtures onDone={onComplete} />);
    for (const name of OTHER_MIXTURES) {
      fireEvent.click(button(name));
    }
    fireEvent.click(button('Áfram'));
    expect(onComplete).not.toHaveBeenCalled();
    later();
    fireEvent.click(button('Áfram'));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('1. Stæðan fyrir K', () => {
  it('moves focus to each new step, and a double press moves on only once', () => {
    render(<SkiljaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    later();
    fireEvent.click(button('Áfram'));
    fireEvent.click(button('Áfram'));
    expect(focused()?.tagName).toBe('SECTION');
    expect(focused()?.textContent).toContain('Fast efni og hreinn vökvi');
    expect(at(2)).toBeTruthy();
  });

  it('makes "Byrja" a new element, not "Áfram" relabelled', () => {
    const onComplete = vi.fn();
    render(<SkiljaScreen onComplete={onComplete} onBack={vi.fn()} />);
    for (let i = 0; i < 4; i++) {
      later();
      fireEvent.click(button('Áfram'));
    }
    later();
    const lastOnward = button('Áfram');
    fireEvent.click(lastOnward);
    expect(lastOnward.isConnected).toBe(false);
    fireEvent.click(button('Byrja'));
    expect(onComplete).not.toHaveBeenCalled();
    later();
    fireEvent.click(button('Byrja'));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('2. Kc, Kp og hvarfstuðullinn Q', () => {
  const open = (task?: string) => {
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    if (task) fireEvent.click(button(task));
  };
  /** One species switched on, so there is a choice to check. */
  const pickOne = () => fireEvent.click(screen.getAllByRole('button', { pressed: false })[0]);

  it('moves focus to the verdict after Athuga, not to "Næsta"', () => {
    open();
    pickOne();
    fireEvent.click(button('Athuga'));
    const group = focused();
    expect(verdictIn(group)).toMatch(/Rétt!|Rangt/);
    expect(group).not.toBe(button('Næsta'));
    expect(group?.contains(button('Næsta'))).toBe(false);
  });

  it('ignores "Næsta" pressed at once, then opens the next problem focused', () => {
    open();
    pickOne();
    fireEvent.click(button('Athuga'));
    fireEvent.click(button('Næsta'));
    expect(at(1)).toBeTruthy();
    later();
    fireEvent.click(button('Næsta'));
    expect(at(2)).toBeTruthy();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('on a phone, brings the verdict through "Næsta" into view', () => {
    top = 600;
    open();
    pickOne();
    fireEvent.click(button('Athuga'));
    expect(scrollBy).toHaveBeenCalled();
  });

  it('in Spá fyrir um stefnu, moves focus to the verdict', () => {
    open('Spá fyrir um stefnu');
    choose('Blandan er þegar í jafnvægi');
    fireEvent.click(button('Athuga'));
    expect(verdictIn(focused())).toMatch(/Rétt!|Rangt/);
  });

  it('gives the choice back after "Reyna aftur", with focus on the options', () => {
    const wrong = DIRECTION_PROBLEMS[0].direction === 'afram' ? 'afturabak' : 'afram';
    open('Spá fyrir um stefnu');
    choose(DIRECTION_LABEL[wrong]);
    fireEvent.click(button('Athuga'));
    expect(verdictIn(focused())).toContain('Rangt');
    // The second tap of a double tap on Athuga lands where "Reyna aftur" came in.
    fireEvent.click(button('Reyna aftur'));
    expect(panel()).not.toBeNull();
    later();
    fireEvent.click(button('Reyna aftur'));
    expect(panel()).toBeNull();
    expect(focused()?.getAttribute('role')).toBe('radiogroup');
    // The choice is cleared, so nothing is checked until a new one is made.
    expect(
      screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')
    ).toBe(true);
    expect((button('Athuga') as HTMLButtonElement).disabled).toBe(true);
  });

  it('in Kc yfir í Kp, leaves focus in the fields after an empty check', () => {
    open('Kc yfir í Kp');
    const field = screen.getByLabelText('Tala');
    field.focus();
    fireEvent.click(button('Athuga'));
    expect(screen.getByRole('alert').textContent).toContain('Fylltu í báða reitina');
    expect(focused()).toBe(field);
  });

  it('in Kc yfir í Kp, checks on Enter in the power of ten', () => {
    open('Kc yfir í Kp');
    fireEvent.change(screen.getByLabelText('Tala'), { target: { value: '9,9' } });
    fireEvent.keyDown(screen.getByLabelText('Tala'), { key: 'Enter' });
    expect(focused()).toBe(screen.getByLabelText('Veldisvísir'));
    fireEvent.change(screen.getByLabelText('Veldisvísir'), { target: { value: '9' } });
    fireEvent.keyDown(screen.getByLabelText('Veldisvísir'), { key: 'Enter' });
    expect(verdictIn(focused())).toMatch(/Rangt.*stemm/);
  });

  it('in Kc yfir í Kp, a double tap on "Reyna aftur" does not spend the second try', () => {
    // What was typed is kept, and Athuga comes back where "Reyna aftur" stood:
    // unguarded, the second tap checked the same wrong number again and the
    // answer was printed without a second try.
    open('Kc yfir í Kp');
    typeScientific(KP_PROBLEMS[0].kp * 7);
    fireEvent.click(button('Athuga'));
    expect(verdictIn(focused())).toContain('Rangt');
    later();
    fireEvent.click(button('Reyna aftur'));
    expect(focused()).toBe(screen.getByLabelText('Tala'));
    fireEvent.click(button('Athuga'));
    expect(panel(), 'the second tap checked the kept answer').toBeNull();
    expect(document.body.textContent).not.toContain('Rétt svar');
    // The second try is still there to be used.
    later();
    fireEvent.click(button('Athuga'));
    expect(verdictIn(focused())).toContain('Rétt svar: Kp =');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  describe('Tengd jafnvægi', () => {
    // The first equation is the target once it is turned round.
    const openCoupled = () => {
      open('Tengd jafnvægi');
      later();
    };
    const checkEquation = () => {
      fireEvent.click(button('Athuga'));
      later();
    };

    it('focuses the verdict when the equation is not the target yet, with no way on', () => {
      openCoupled();
      fireEvent.click(button('Athuga'));
      expect(verdictIn(focused())).toContain('ekki markjafnan enn');
      expect(button('Reyna aftur')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();
    });

    it('on a phone, focuses the number field once the equation matches', () => {
      openCoupled();
      fireEvent.click(button('Snúa við'));
      fireEvent.click(button('Athuga'));
      expect(focused()).toBe(screen.getByLabelText('Tala'));
    });

    it('on a desktop window, focuses the verdict on the equation instead', () => {
      phone = false;
      openCoupled();
      fireEvent.click(button('Snúa við'));
      fireEvent.click(button('Athuga'));
      expect(verdictIn(focused())).toMatch(/Rétt!.*Jafnan stemmir/);
    });

    it('on a phone, folds each given’s buttons into one line once they are locked', () => {
      openCoupled();
      fireEvent.click(button('Snúa við'));
      fireEvent.click(button('Athuga'));
      expect(screen.queryByRole('button', { name: 'Snúa við' })).toBeNull();
      expect(screen.getByText('Snúa við')).toBeTruthy();
    });

    it('does not check the equation again on a double tap on "Reyna aftur"', () => {
      openCoupled();
      checkEquation();
      fireEvent.click(button('Reyna aftur'));
      // The operations stand as they were, and Athuga is back under the finger.
      expect(focused()).toBe(button('Snúa við'));
      fireEvent.click(button('Athuga'));
      expect(panel(), 'the second tap spent the second try').toBeNull();
      expect(screen.queryByLabelText('Tala')).toBeNull();
    });

    it('after a second wrong equation, focuses the verdict that says the operations are set', () => {
      openCoupled();
      checkEquation();
      fireEvent.click(button('Reyna aftur'));
      later();
      fireEvent.click(button('Athuga'));
      // Not the field: the student reads what was done for them first.
      expect(verdictIn(focused())).toContain('Réttu aðgerðirnar eru nú valdar');
      expect(screen.getByLabelText('Tala')).toBeTruthy();
    });

    it('ignores "Reyna aftur" pressed at once after a wrong constant, then gives the field back', () => {
      openCoupled();
      fireEvent.click(button('Snúa við'));
      checkEquation();
      fireEvent.change(screen.getByLabelText('Tala'), { target: { value: '9,9' } });
      fireEvent.change(screen.getByLabelText('Veldisvísir'), { target: { value: '9' } });
      fireEvent.click(button('Athuga'));
      expect(verdictIn(focused())).toContain('Rangt');
      fireEvent.click(button('Reyna aftur'));
      expect(panel(), 'the second tap of a double tap took the verdict away').not.toBeNull();
      later();
      fireEvent.click(button('Reyna aftur'));
      expect(panel()).toBeNull();
      expect(focused()).toBe(screen.getByLabelText('Tala'));
      later();
      fireEvent.click(button('Athuga'));
      expect(verdictIn(focused())).toContain('Rétt svar: K =');
    });
  });
});

describe('3. Reikna með ICE-töflu', () => {
  const first = BEITA_PROBLEMS[0];
  /** The direction chosen and checked: the step where x is typed. */
  const toExtent = (way = FORWARD) => {
    render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    choose(way);
    fireEvent.click(button('Athuga'));
  };

  it('opens on a problem that runs forwards and asks the five per cent question', () => {
    // What the tests below take for granted about the first problem.
    expect(first.result.direction).toBe('afram');
    render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    playBeitaProblem({ ...first, result: { ...first.result, extent: first.result.extent * 7 } });
    expect(button('Reyna aftur')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();
  });

  it('on a phone, focuses the field for x once the right direction is checked', () => {
    toExtent();
    expect(focused()).toBe(screen.getByLabelText('Tala'));
  });

  it('on a phone, focuses the verdict on a wrong direction instead, so the reason is read', () => {
    toExtent(BACKWARD);
    expect(verdictIn(focused())).toMatch(/Rangt.*Q = /);
  });

  it('on a desktop window, focuses the verdict on the direction', () => {
    phone = false;
    toExtent();
    expect(verdictIn(focused())).toMatch(/Rétt!.*Q = /);
  });

  it('moves focus through the steps, keeps the second try, and guards "Næsta"', () => {
    toExtent();
    typeScientific(Math.abs(first.result.extent) * 7);
    fireEvent.click(button('Athuga'));
    expect(verdictIn(focused())).toContain('Rangt');
    expect(document.body.textContent).not.toContain('Rétt svar');

    // The second tap of a double tap on Athuga lands on "Reyna aftur".
    fireEvent.click(button('Reyna aftur'));
    expect(panel(), 'the verdict was taken away unread').not.toBeNull();
    later();
    fireEvent.click(button('Reyna aftur'));
    expect(focused()).toBe(screen.getByLabelText('Tala'));
    // And the second tap of one on "Reyna aftur" lands on Athuga.
    fireEvent.click(button('Athuga'));
    expect(document.body.textContent, 'the second try was spent').not.toContain('Rétt svar');
    later();
    fireEvent.click(button('Athuga'));
    expect(verdictIn(focused())).toContain('Rétt svar: x =');

    choose(RULE_NO);
    fireEvent.click(button('Athuga'));
    expect(verdictIn(focused())).toMatch(/(Rétt!|Rangt).*Stærsta breytingin/);

    fireEvent.click(button('Næsta'));
    expect(at(1)).toBeTruthy();
    later();
    fireEvent.click(button('Næsta'));
    expect(at(2)).toBeTruthy();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('on a desktop window, brings the next problem’s start back as the old helper did', () => {
    phone = false;
    render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    playBeitaProblem(first);
    scrollBy.mockClear();
    // The student has scrolled down to "Næsta": the problem is far above.
    top = -500;
    later();
    fireEvent.click(button('Næsta'));
    // 500 px above the viewport, plus the old helper's 8 px gap.
    expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ top: -508 }));
  });

  it('on a desktop window, does not scroll when the direction is checked', () => {
    phone = false;
    top = 600;
    toExtent();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('opens the result at its top, with focus on its heading', () => {
    // Every read of the clock is past the guard here: the whole section is played.
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += 500));
    const onComplete = vi.fn();
    render(<BeitaScreen onComplete={onComplete} onBack={vi.fn()} />);
    BEITA_PROBLEMS.forEach((problem, i) => {
      playBeitaProblem(problem);
      scrollTo.mockClear();
      fireEvent.click(button(i + 1 < BEITA_PROBLEMS.length ? 'Næsta' : 'Sjá niðurstöður'));
    });
    expect(onComplete).toHaveBeenCalledWith(BEITA_PROBLEMS.length, BEITA_PROBLEMS.length);
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('3. Reikna með ICE-töflu');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });
});
