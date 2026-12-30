import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { SjalfgengiScreen } from '../components/SjalfgengiScreen';
import {
  BOX_WORDS,
  CROWD_WORDS,
  ENERGY_IDS,
  ENERGY_WORDS,
  ICE_WORDS,
  PACK_WORDS,
  SORTED,
  SORT_WORDS,
  TITLE,
  outcomeOf,
} from '../data/sjalfgengi';
import { withLeft, type Particle } from '../utils/two-boxes';
import { button, clockPastGuards, has, press, stubBrowser } from './play';

/**
 * "Gerist það af sjálfu sér?", played by the labels a student meets: what each page is after
 * opens the way on and then keeps it open, and nothing on the way is graded or counted.
 */

clockPastGuards();

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ONWARD = 'Áfram';
const plain = (sentence: string) => sentence.replace(/[{}]/g, '');
const read = (root: ParentNode, selector: string) =>
  root.querySelector(selector)?.textContent ?? null;
const text = (container: HTMLElement) => (container.textContent ?? '').replace(/\s+/g, ' ');

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<SjalfgengiScreen onComplete={onComplete} onBack={onBack} />);
  return { container, onComplete, onBack };
}

const onward = (container: HTMLElement) => press(container, ONWARD);
function predict(container: HTMLElement, label: string) {
  fireEvent.click(within(container).getByRole('radio', { name: label }));
  press(container, 'Sjá hvað gerist');
}

function sort(container: HTMLElement) {
  press(container, SORT_WORDS.action);
  press(container, 'Hvorugt á við um þau öll');
}
/** Every even split, each reached by moving the particles that stand in the wrong box. */
function fillTable(container: HTMLElement, targets = withLeft(2)) {
  for (const target of targets) {
    for (const letter of ['A', 'B', 'C', 'D'] as Particle[]) {
      const onLeft = has(container, BOX_WORDS.particle(letter, true));
      if (onLeft !== target.includes(letter)) press(container, BOX_WORDS.particle(letter, onLeft));
    }
  }
}
const warm = (container: HTMLElement) => {
  press(container, '0 °C');
  press(container, '+10 °C');
};
const label = (words: { options: { id: string; label: string }[]; outcome: string }) =>
  plain(words.options.find(({ id }) => id === words.outcome)!.label);

const TO_PAGE: ((container: HTMLElement) => void)[] = [
  sort,
  fillTable,
  (container) => predict(container, label(CROWD_WORDS)),
  (container) => {
    warm(container);
    press(container, 'Þegar óreiðan vex samtals');
  },
  (container) => predict(container, label(PACK_WORDS)),
  (container) => {
    for (const id of ENERGY_IDS) press(container, ENERGY_WORDS.names[id]);
    press(container, 'Mínus');
  },
];
/** Play up to, and not into, a page counted from 1. */
function toPage(container: HTMLElement, page: number) {
  for (const play of TO_PAGE.slice(0, page - 1)) {
    play(container);
    onward(container);
  }
}

describe('six processes', () => {
  it('shows what happens to every one, whatever was marked', async () => {
    const { container } = open();
    const ice = button(container, plain(SORTED[1].name));
    fireEvent.click(ice);
    expect(ice.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(ice);
    expect(ice.getAttribute('aria-pressed')).toBe('false');
    expect(read(container, '[data-outcome]')).toBeNull();

    press(container, SORT_WORDS.action);
    for (const process of SORTED) {
      expect(read(container, `[data-process="${process.id}"] [data-outcome]`)).toBe(
        outcomeOf(process)
      );
    }
    // The button that showed it is gone, so focus is on the question instead.
    await waitFor(() => expect(document.activeElement?.hasAttribute('data-question')).toBe(true));
  });

  it('answers each heat rule with a process that breaks it, and opens on the third', () => {
    const { container } = open();
    press(container, SORT_WORDS.action);
    press(container, 'Þau losa öll varma');
    expect(read(container, '[data-reply]')).toBe(SORT_WORDS.reply.out);
    press(container, 'Þau taka öll til sín varma');
    expect(read(container, '[data-reply]')).toBe(SORT_WORDS.reply.in);
    expect(has(container, ONWARD)).toBe(false);

    press(container, 'Hvorugt á við um þau öll');
    expect(read(container, '[data-found]')).toContain('sjálfgengt');
    // Looking back at another rule does not take the way on away.
    press(container, 'Þau losa öll varma');
    expect(has(container, ONWARD)).toBe(true);
  });
});

describe('four particles in two boxes', () => {
  it('writes each arrangement in the table once', () => {
    const { container } = open();
    toPage(container, 2);
    expect(read(container, '[data-line]')).toBe(BOX_WORDS.start);
    press(container, 'Eind A, í vinstri kassa');
    expect(read(container, '[data-line]')).toBe(BOX_WORDS.fresh);
    press(container, 'Eind A, í hægri kassa');
    expect(read(container, '[data-line]')).toBe(BOX_WORDS.repeat);
    expect(container.querySelectorAll('[data-arrangement]')).toHaveLength(2);
  });

  it('waits for the six even ones, then fills in the rest', () => {
    const { container } = open();
    toPage(container, 2);
    fillTable(container, withLeft(2).slice(0, 5));
    expect(read(container, '[data-left]')).toBe(BOX_WORDS.left(5));
    expect(has(container, ONWARD)).toBe(false);
    expect(text(container)).not.toContain('örástand');

    fillTable(container, withLeft(2).slice(5));
    expect(read(container, '[data-found]')).toContain('2 · 2 · 2 · 2 = 16');
    expect(container.querySelectorAll('[data-arrangement]')).toHaveLength(16);
    expect(has(container, ONWARD)).toBe(true);
  });
});

describe('the two predictions', () => {
  it('goes on from a wrong one, with the odds shown', () => {
    const { container } = open();
    toPage(container, 3);
    expect(container.querySelector('[data-odds]')).toBeNull();
    predict(container, 'Í um eitt skipti af hundrað');
    expect(text(container)).toContain('Spáin stóðst ekki');
    expect(read(container, '[data-odds]')).toContain('1 af 1,3 × 10³⁰');
    onward(container);
    expect(text(container)).toContain(ICE_WORDS.heading);
  });

  it('holds the salt’s own change back until the prediction is made', () => {
    const { container } = open();
    toPage(container, 5);
    expect(text(container)).not.toContain('108,7');
    predict(container, label(PACK_WORDS));
    expect(text(container)).toContain('Spáin stóðst');
    expect(read(container, '[data-account="coldpack"] [data-part="system"]')).toBe('+108,7');
    expect(read(container, '[data-account="coldpack"] [data-part="total"]')).toBe('+14,6');
  });
});

describe('the pictures on the two predictions', () => {
  const labels = (container: HTMLElement) =>
    [...container.querySelectorAll('svg[role="img"]')].map((svg) => svg.getAttribute('aria-label'));

  it('gather the hundred particles on one side until the student has said', () => {
    const { container } = open();
    toPage(container, 3);
    expect(labels(container)).toContain(CROWD_WORDS.gathered.picture);
    predict(container, label(CROWD_WORDS));
    expect(labels(container)).toContain(CROWD_WORDS.spread.picture);
    expect(labels(container)).not.toContain(CROWD_WORDS.gathered.picture);
  });

  it('leave the dissolved salt open, and then spread the same twelve ions', () => {
    const { container } = open();
    toPage(container, 5);
    const { crystal, open: asked, dissolved } = PACK_WORDS.picture;
    expect(labels(container)).toContain(`${crystal} ${asked}`);
    expect(container.querySelectorAll('[data-particle]')).toHaveLength(0);
    predict(container, label(PACK_WORDS));
    expect(labels(container)).toContain(`${crystal} ${dissolved}`);
    expect(container.querySelectorAll('[data-particle="NH4"]')).toHaveLength(6);
    expect(container.querySelectorAll('[data-particle="NO3"]')).toHaveLength(6);
  });
});

describe('the ice in three rooms', () => {
  it('asks its question once all three have been looked at', () => {
    const { container } = open();
    toPage(container, 4);
    expect(read(container, '[data-ice-state]')).toContain('Ísinn bráðnar ekki.');
    expect(read(container, '[data-part="total"]')).toBe('−0,8');
    press(container, '0 °C');
    expect(read(container, '[data-part="total"]')).toBe('0,0');
    expect(read(container, '[data-left]')).toBe('Þú átt eftir að skoða +10 °C.');
    expect(container.querySelector('[data-question]')).toBeNull();

    press(container, '+10 °C');
    expect(read(container, '[data-part="total"]')).toBe('+0,8');
    press(container, 'Þegar óreiða íssins vex');
    expect(read(container, '[data-reply]')).toBe(plain(ICE_WORDS.reply));
    expect(has(container, ONWARD)).toBe(false);
    press(container, 'Þegar óreiðan vex samtals');
    expect(read(container, '[data-found]')).toContain('annað lögmál varmafræðinnar');
    expect(has(container, ONWARD)).toBe(true);
  });
});

describe('one number', () => {
  it('names ΔG only once the sign has been found over all five', () => {
    const { container, onComplete } = open();
    toPage(container, 6);
    for (const id of ENERGY_IDS.slice(0, -1)) press(container, ENERGY_WORDS.names[id]);
    expect(container.querySelector('[data-question]')).toBeNull();
    press(container, ENERGY_WORDS.names.split);
    expect(read(container, '[data-verdict]')).toContain('Ekki sjálfgengt við 25 °C (T = 298 K)');
    expect(read(container, '[data-energy="total"]')).toContain('+474,28');

    press(container, 'Plús');
    expect(read(container, '[data-reply]')).toBe(plain(ENERGY_WORDS.reply));
    expect(text(container)).not.toContain('Gibbs');
    press(container, 'Mínus');
    expect(read(container, '[data-found]')).toContain('ΔG = ΔH − TΔS');
    expect(onComplete).not.toHaveBeenCalled();
    onward(container);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('the whole run', () => {
  it('prints no decimal point, no tally and no verdict of right or wrong', () => {
    const { container } = open();
    TO_PAGE.forEach((play, page) => {
      const check = () => {
        const shown = text(container);
        expect(shown, `page ${page + 1}`).not.toMatch(/\d\.\d/);
        expect(shown, `page ${page + 1}`).not.toMatch(/\brétt\b|\brangt\b|af \d+ rétt/i);
        expect(shown, `page ${page + 1}`).not.toMatch(/[{}]/);
      };
      check();
      play(container);
      check();
      if (page < TO_PAGE.length - 1) onward(container);
    });
  });

  it('is the menu’s first card, and says Lokið there afterwards', () => {
    const { container } = render(<App />);
    const cards = () => [...container.querySelectorAll('[data-mode-start]')];
    expect(cards()[0].getAttribute('data-mode-start')).toBe('sjalfgengi');
    expect(cards()[0].textContent).toContain(TITLE);
    expect(cards()[0].textContent).not.toContain('Lokið');

    fireEvent.click(cards()[0]);
    toPage(container, 6);
    TO_PAGE[5](container);
    onward(container);
    expect(cards()[0].textContent).toContain('Lokið');
    cleanup();

    const again = render(<App />).container;
    expect(again.querySelector('[data-mode-start="sjalfgengi"]')?.textContent).toContain('Lokið');
  });

  it('goes back to the menu without counting as done', () => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector('[data-mode-start="sjalfgengi"]')!);
    press(container, /Til baka/);
    expect(container.querySelector('[data-mode-start="sjalfgengi"]')?.textContent).not.toContain(
      'Lokið'
    );
  });
});
