// @vitest-environment jsdom
/**
 * Where focus goes and when the page moves, as a student plays.
 *
 * - A screen swap (menu → level and back, a teaching page → practice, part 1's
 *   prediction → beaker) starts the new screen at the top of the page, at every
 *   width, and focuses its heading. Back on the menu, the first level not yet
 *   done is focused.
 * - A new item (Næsta) brings its prompt back when it has scrolled above the
 *   screen, at every width, and focuses it.
 * - A commit focuses the verdict, never Næsta, and Næsta ignores a press
 *   within 400 ms of appearing, so a double tap cannot skip the feedback.
 * - On a phone the verdict and the action row are brought into view.
 *
 * jsdom has no layout, so every box is stubbed at one place (`top`).
 */
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { Level0Electrolytes } from '../components/Level0Electrolytes';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';

let phone = true;
let clock = 1000;
let top = 900;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

let frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;
/** Runs the animation frames asked for so far: where a level reveals and focuses after a commit. */
function frame() {
  const due = [...frames.values()];
  frames = new Map();
  act(() => due.forEach((cb) => cb(0)));
}

function press(el: Element) {
  fireEvent.click(el);
  frame();
}

/** Lets the Næsta guard's 400 ms pass. */
function later() {
  clock += 500;
}

const focused = () => document.activeElement as HTMLElement | null;

beforeEach(() => {
  localStorage.clear();
  phone = true;
  clock = 1000;
  top = 900;
  scrollBy.mockClear();
  scrollTo.mockClear();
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
  frames = new Map();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    frames.set(++lastFrame, cb);
    return lastFrame;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        top,
        bottom: top + 100,
        height: 100,
        left: 0,
        right: 100,
        width: 100,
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

/** The focused element is a verdict group: role=group, not a button. */
function expectVerdictFocused(text: RegExp) {
  const f = focused();
  expect(f?.getAttribute('role')).toBe('group');
  expect(f?.textContent).toMatch(text);
}

const button = (ui: ReturnType<typeof within>, name: string | RegExp) =>
  ui.getByRole('button', { name });

describe('the menu', () => {
  it('starts a level at the top, on a desktop too, and not on first load', () => {
    phone = false;
    const { container } = render(<App />);
    expect(scrollTo).not.toHaveBeenCalled();

    // The menu scroll position used to carry over into the level: on a phone
    // part 2 opened in the middle of its answer options.
    press(button(within(container), /2\. Hvað breytir styrk og leysni\?/));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(within(container).getByText('Vatni bætt við')).toBeTruthy();
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Hvað breytir styrk og leysni?');
  });

  it('opens part 3 at its heading, as every section opens', () => {
    const { container } = render(<App />);
    press(button(within(container), /3\. Reikna styrk og þynningu/));
    expect(focused()?.tagName).toBe('H1');
  });

  it('focuses the first level not yet done when the student comes back', () => {
    localStorage.setItem(
      'lausnirProgress',
      JSON.stringify({ level0Completed: true, level0Score: 10, totalGamesPlayed: 1 })
    );
    const { container } = render(<App />);
    const ui = within(container);
    press(button(ui, /3\. Reikna styrk og þynningu/));
    scrollTo.mockClear();
    press(button(ui, /Til baka/));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.getAttribute('data-level-card')).toBe('1');
  });

  it('sends a student who has done part 1 to Kanna leysni, the page in front of part 2', () => {
    localStorage.setItem(
      'lausnirProgress',
      JSON.stringify({ level0Completed: true, level1Completed: true })
    );
    const { container } = render(<App />);
    const ui = within(container);
    press(button(ui, /3\. Reikna styrk og þynningu/));
    press(button(ui, /Til baka/));
    expect(focused()?.getAttribute('data-level-card')).toBe('kannaleysni');
  });

  it('sends on to part 2 once Kanna leysni is done', () => {
    localStorage.setItem(
      'lausnirProgress',
      JSON.stringify({ level0Completed: true, level1Completed: true, kannaLeysniCompleted: true })
    );
    const { container } = render(<App />);
    const ui = within(container);
    press(button(ui, /3\. Reikna styrk og þynningu/));
    press(button(ui, /Til baka/));
    expect(focused()?.getAttribute('data-level-card')).toBe('2');
  });

  it('does not send a student who finished part 2 before the page had a card back to it', () => {
    localStorage.setItem(
      'lausnirProgress',
      JSON.stringify({ level0Completed: true, level1Completed: true, level2Completed: true })
    );
    const { container } = render(<App />);
    const ui = within(container);
    press(button(ui, /Rafkleyfi/));
    press(button(ui, /Til baka/));
    expect(focused()?.getAttribute('data-level-card')).toBe('3');
  });

  it('opens Kanna leysni at its heading, and part 2 at its own after Byrja', () => {
    phone = false;
    const { container } = render(<App />);
    const ui = within(container);
    press(button(ui, /Kanna leysni/));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('Kanna leysni');

    // The slider moved and the gases looked at bring the button; focus stays where it was.
    const slider = ui.getByRole('slider', { name: /Hitastig/ });
    slider.focus();
    fireEvent.change(slider, { target: { value: '70' } });
    frame();
    expect(focused()).toBe(slider);
    const gases = button(ui, 'Lofttegundir');
    gases.focus();
    press(gases);
    expect(focused()).toBe(gases);

    scrollTo.mockClear();
    later();
    press(button(ui, 'Byrja'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Hvað breytir styrk og leysni?');
  });

  it('shows the site header on the menu only', () => {
    const { container } = render(<App />);
    const ui = within(container);
    expect(container.querySelector('header')).not.toBeNull();
    press(button(ui, /Nærmynd/));
    expect(container.querySelector('header')).toBeNull();
    expect(ui.getByRole('heading', { level: 1, name: 'Nærmynd' })).toBeTruthy();
  });
});

describe('Rafkleyfi', () => {
  it('focuses the verdict after Athuga and the next solute after Næsta', () => {
    const { container } = render(<Level0Electrolytes onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    press(button(ui, 'Byrja'));
    expect(focused()?.tagName).toBe('H1');

    press(ui.getByRole('radio', { name: 'Veikur rafkleyfi' }));
    // Choosing commits nothing: there is no verdict until Athuga.
    expect(container.querySelector('.feedback-panel')).toBeNull();
    press(button(ui, 'Athuga'));
    expectVerdictFocused(/Rétt!|Rangt/);
    expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
    // On a phone the verdict and Næsta are brought into view.
    expect(scrollBy).toHaveBeenCalled();

    // A press at once — the second tap of a double tap — is dropped.
    const next = button(ui, 'Næsta');
    press(next);
    expect(ui.getByLabelText('1 af 15')).toBeTruthy();

    later();
    press(next);
    expect(ui.getByLabelText('2 af 15')).toBeTruthy();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('returns focus to the choices after Reyna aftur', () => {
    const { container } = render(<Level0Electrolytes onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    press(button(ui, 'Byrja'));
    // One of these two is wrong for every solute but a weak one or a strong one.
    for (const name of ['Sterkur rafkleyfi', 'Órafkleyft efni']) {
      press(ui.getByRole('radio', { name }));
      press(button(ui, 'Athuga'));
      const retry = ui.queryByRole('button', { name: 'Reyna aftur' });
      if (!retry) return; // it was right
      later();
      press(retry);
      expect(focused()?.getAttribute('role')).toBe('radiogroup');
      expect(
        ui.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')
      ).toBe(true);
      later();
      if (name === 'Órafkleyft efni') return;
    }
  });
});

describe('1. Styrkur lausnar', () => {
  /** Through the teaching page and the first prediction, to the first beaker. */
  function toBeaker(ui: ReturnType<typeof within>, pick = 'Minnkar') {
    later();
    press(button(ui, 'Byrja'));
    press(ui.getByRole('radio', { name: pick }));
    press(button(ui, 'Sjá hvað gerist'));
    later();
    press(button(ui, 'Áfram'));
  }

  it('opens on a teaching page, and a double tap on the menu card does not press Byrja', () => {
    const { container } = render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    press(button(ui, 'Byrja'));
    expect(ui.getByText('Eindirnar á myndunum')).toBeTruthy();
    later();
    press(button(ui, 'Byrja'));
    expect(ui.queryByText('Eindirnar á myndunum')).toBeNull();
    expect(focused()?.tagName).toBe('H1');
  });

  it('shows what happens after the prediction, focuses it, and never grades it', () => {
    const { container } = render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    later();
    press(button(ui, 'Byrja'));

    press(ui.getByRole('radio', { name: 'Eykst' }));
    // The number that answers the question is not on screen before the commit, nor in the picture.
    expect(container.textContent).toContain('5,00 M');
    expect(container.textContent).not.toContain('2,50 M');
    expect(container.querySelectorAll('[data-particle="eind"]')).toHaveLength(50);
    press(button(ui, 'Sjá hvað gerist'));
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(focused()?.textContent).toContain('Spáin stóðst ekki');
    // 50 eindir in 100 mL, then in 200 mL.
    expect(focused()?.textContent).toContain('5,00 M');
    expect(focused()?.textContent).toContain('2,50 M');
    // As many particles in twice the water.
    expect(container.querySelectorAll('[data-particle="eind"]')).toHaveLength(100);
    expect(container.querySelector('.feedback-panel')).toBeNull();
    expect(container.textContent).not.toMatch(/Rangt|Reyna aftur/);

    // The second tap of a double tap is dropped.
    const onward = button(ui, 'Áfram');
    press(onward);
    expect(ui.getByText('Spá')).toBeTruthy();
    later();
    press(onward);
    expect(ui.queryByText('Spá')).toBeNull();
    expect(ui.getByRole('slider')).toBeTruthy();
    expect(focused()?.tagName).toBe('H1');
  });

  // Vertical-scroll §7.7, settled 2026-10-23: the concept panel gave way to the next
  // challenge after 2,5 s by itself, a timer in a learning phase. It stays until
  // Næsta, which ignores a press within 400 ms of appearing.
  it('focuses the verdict after a right Athuga and keeps it until Næsta', () => {
    const { container } = render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    toBeaker(ui);

    // 50 eindir in 250 mL is the 2,0 M asked for.
    fireEvent.change(ui.getByRole('slider'), { target: { value: '250' } });
    press(button(ui, 'Athuga'));
    expectVerdictFocused(/Rétt!/);
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    // The beaker is closed once it is right.
    expect((ui.getByRole('slider') as HTMLInputElement).disabled).toBe(true);

    const onward = button(ui, 'Næsta');
    press(onward);
    expect(container.querySelector('.feedback-panel')).not.toBeNull();
    later();
    press(onward);
    expect(container.querySelector('.feedback-panel')).toBeNull();
    expect(ui.getByText('Spá')).toBeTruthy();
    expect(ui.getByLabelText('2 af 6')).toBeTruthy();
  });

  // Decisions item 60: a wrong check used to do nothing at all.
  it('says which way a wrong Athuga is off, and drops it once the beaker changes', () => {
    const { container } = render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    toBeaker(ui);

    // 50 eindir in 100 mL is 5,0 M, over the 2,0 M asked for.
    press(button(ui, 'Athuga'));
    expectVerdictFocused(/Rangt.*Styrkurinn er of hár: 5,00 M, en markmiðið er 2,00 M\./);
    expect(scrollBy).toHaveBeenCalled();
    // A miss leaves the beaker live: Athuga stays, and nothing else is offered.
    expect(button(ui, 'Athuga')).toBeTruthy();
    expect(ui.queryByRole('button', { name: /^(Næsta|Reyna aftur)$/ })).toBeNull();

    // 400 mL is too dilute, but the message was about 100 mL: it goes.
    fireEvent.change(ui.getByRole('slider'), { target: { value: '400' } });
    expect(container.querySelector('.feedback-panel')).toBeNull();

    later();
    press(button(ui, 'Athuga'));
    expectVerdictFocused(/Styrkurinn er of lágur: 1,25 M/);

    // Right: the one verdict, and no miss beside it.
    fireEvent.change(ui.getByRole('slider'), { target: { value: '250' } });
    later();
    press(button(ui, 'Athuga'));
    expectVerdictFocused(/Rétt!/);
    expect(container.textContent).not.toContain('Styrkurinn er of');
  });

  it('focuses the hint when it opens', () => {
    const { container } = render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    toBeaker(ui);
    press(button(ui, 'Vísbending'));
    expect(focused()?.textContent).toMatch(/^Vísbending:/);
    expect(ui.queryByRole('button', { name: 'Vísbending' })).toBeNull();
  });
});

describe('2. Hvað breytir styrk og leysni?', () => {
  it('focuses the verdict after Athuga and the next scenario after Næsta', () => {
    const { container } = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    press(ui.getAllByRole('radio')[0]);
    press(button(ui, 'Athuga'));
    expectVerdictFocused(/Rétt!|Rangt/);
    expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
    expect(scrollBy).toHaveBeenCalled();

    const next = button(ui, 'Næsta');
    press(next);
    expect(ui.getByLabelText('1 af 12')).toBeTruthy();

    later();
    press(next);
    expect(ui.getByLabelText('2 af 12')).toBeTruthy();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toMatch(/^Meira leyst upp/);
  });

  it('on a desktop, leaves the page alone when all is on screen, and brings back a prompt scrolled above', () => {
    phone = false;
    // Everything on screen, clear of the top edge.
    top = 100;
    const { container } = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    press(ui.getAllByRole('radio')[0]);
    press(button(ui, 'Athuga'));
    expect(scrollBy).not.toHaveBeenCalled();
    expectVerdictFocused(/Rétt!|Rangt/);

    // The student has scrolled down past the prompt.
    top = -600;
    later();
    press(button(ui, 'Næsta'));
    expect(scrollBy).toHaveBeenCalled();
  });

  it('focuses the hint when it opens, and the explorer when it opens', () => {
    const { container } = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    press(button(ui, 'Vísbending'));
    expect(focused()?.textContent).toMatch(/^Vísbending:/);

    const open = button(ui, 'Kanna leysni');
    press(open);
    expect(focused()?.tagName).toBe('H2');
    expect(ui.getByRole('dialog')).toBeTruthy();
    press(ui.getAllByRole('button', { name: 'Loka' })[1]);
    expect(ui.queryByRole('dialog')).toBeNull();
    expect(focused()).toBe(open);
  });

  it('opens the explorer where the student left it', () => {
    const { container } = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    press(button(ui, 'Kanna leysni'));
    fireEvent.change(ui.getByRole('slider', { name: /Hitastig/ }), { target: { value: '80' } });
    press(button(ui, /CaSO₄/));
    press(ui.getAllByRole('button', { name: 'Loka' })[1]);

    press(button(ui, 'Kanna leysni'));
    expect((ui.getByRole('slider', { name: /Hitastig/ }) as HTMLInputElement).value).toBe('80');
    expect(button(ui, /CaSO₄/).getAttribute('aria-pressed')).toBe('true');
    // The same graph as on the menu's card, without that page's takeaways: here they would
    // answer the questions about leysni behind the dialog.
    expect(within(ui.getByRole('dialog')).queryByText('Mundu')).toBeNull();
  });
});

describe('3. Reikna styrk og þynningu', () => {
  it('focuses the verdict after Athuga and the next problem after Næsta', () => {
    const { container } = render(<Level3 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    fireEvent.change(ui.getByRole('textbox'), { target: { value: '999' } });
    press(button(ui, 'Athuga'));
    expectVerdictFocused(/Rangt/);

    const next = button(ui, 'Næsta');
    press(next);
    expect(ui.getByLabelText('1 af 10')).toBeTruthy();

    later();
    press(next);
    expect(ui.getByLabelText('2 af 10')).toBeTruthy();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect((ui.getByRole('textbox') as HTMLInputElement).value).toBe('');
  });

  it('returns focus to the field after Reyna aftur, and Enter there waits 400 ms', () => {
    const { container } = render(<Level3 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    fireEvent.change(ui.getByRole('textbox'), { target: { value: '999' } });
    press(button(ui, 'Athuga'));
    later();
    press(button(ui, 'Reyna aftur'));
    expect(focused()?.tagName).toBe('INPUT');

    // The second Enter of a double press lands in the field, on the same wrong answer.
    const field = ui.getByRole('textbox');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(container.querySelector('.feedback-panel')).toBeNull();
    later();
    // A key still held down from before says nothing new either.
    fireEvent.keyDown(field, { key: 'Enter', repeat: true });
    expect(container.querySelector('.feedback-panel')).toBeNull();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(container.querySelector('.feedback-panel')).not.toBeNull();
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('brings the next problem back into view on a desktop too, as it always has', () => {
    phone = false;
    // Everything on screen, clear of the top edge.
    top = 100;
    const { container } = render(<Level3 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    fireEvent.change(ui.getByRole('textbox'), { target: { value: '999' } });
    press(button(ui, 'Athuga'));
    expect(scrollBy).not.toHaveBeenCalled();

    top = -800;
    later();
    press(button(ui, 'Næsta'));
    expect(scrollBy).toHaveBeenCalled();
  });
});
