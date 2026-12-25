import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KannaScreen } from '../components/KannaScreen';
import {
  ACTION,
  COMBINE_WORDS,
  FREE_WORDS,
  HEAT_WORDS,
  LOG_WORDS,
  OPENING_WORDS,
  RULES_WORDS,
  ZERO_WORDS,
} from '../data/kanna';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Kanna, played by the labels a student meets: a rule opens only on readings that show it, the
 * way on waits for the find and then stays, and nothing on the way is graded or counted.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

const shown = (sentence: string) => sentence.replace(/[{}]/g, '');
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.click(button(name));
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const has = (name: string) => screen.queryByRole('button', { name }) !== null;
const position = () => document.querySelector('[aria-label*=" af "]')?.textContent ?? '';
const line = () => document.querySelector('[data-reading-line]')?.textContent ?? '';
const rows = () =>
  [...document.querySelectorAll('[data-log] tbody tr')].map((row) =>
    [...row.querySelectorAll('td, th')].map((cell) => cell.textContent)
  );
const rule = (id: 'V' | 'n') => document.querySelector<HTMLElement>(`[data-rule="${id}"]`)!;
const pick = (id: 'V' | 'n', label: string) =>
  fireEvent.click(within(rule(id)).getByRole('button', { name: label }));
const says = (id: 'V' | 'n') => rule(id).querySelector('[data-rule-line]')?.textContent;

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  render(<KannaScreen onComplete={onComplete} onBack={onBack} />);
  return { onComplete, onBack };
}
function predict(label: string) {
  choose(label);
  press('Sjá hvað gerist');
}
function pastOpening() {
  predict('Hann tvöfaldast');
  press('Áfram');
}
function measure(...labels: string[]) {
  for (const label of labels) press(label);
  press(ACTION);
}
function pastRules() {
  measure('40 L');
  measure('2 mól');
  pick('V', 'Helmingast');
  pick('n', 'Tvöfaldast');
  press('Áfram');
}
function pastHeat() {
  for (const label of ['−73', '227', '327']) measure(label);
  press('Áfram');
}
function pastPredictions() {
  predict('Langt undir 0 °C');
  press('Áfram');
  predict('P·V / (n·T)');
  press('Áfram');
}

describe('the opening: a syringe pushed in by half', () => {
  it('shows the second pressure only after the prediction', () => {
    open();
    expect(position()).toBe('1/6');
    const syringes = () => document.querySelector('[data-syringes]')!;
    expect(syringes().textContent).toContain('P = 1,00 atm');
    expect(syringes().textContent).toContain('P = ?');
    expect(text()).not.toContain('2,00');

    predict('Hann helmingast');
    expect(syringes().textContent).toContain('P = 2,00 atm');
    expect(text()).toContain('Spáin stóðst ekki');
    expect(text()).toContain(shown(OPENING_WORDS.explanation));
  });
});

describe('volume and amount', () => {
  it('opens with the first reading taken, no rule to choose and no way on', () => {
    open();
    pastOpening();
    expect(position()).toBe('2/6');
    expect(rows()).toEqual([['1', '20', '1', '1,23']]);
    expect(rule('V').textContent).toContain(RULES_WORDS.missing('V'));
    expect(rule('n').textContent).toContain(RULES_WORDS.missing('n'));
    expect(within(rule('V')).queryAllByRole('button')).toHaveLength(0);
    expect(has('Áfram')).toBe(false);
  });

  it('shows no pressure for a setting that has not been read', () => {
    open();
    pastOpening();
    const gauge = () => document.querySelector('[data-gauge]')!.textContent;
    expect(gauge()).toBe('P = 1,23 atm');
    press('40 L');
    expect(gauge()).toBe('P = ?');
    expect(text()).not.toContain('0,615');
    press(ACTION);
    expect(gauge()).toBe('P = 0,615 atm');
  });

  it('says so when a reading is already on the sheet, and adds no row', () => {
    open();
    pastOpening();
    press(ACTION);
    expect(line()).toBe(LOG_WORDS.repeat);
    expect(rows()).toHaveLength(1);
  });

  it('opens no rule on a reading in which both changed, though its pressure is the same', () => {
    open();
    pastOpening();
    measure('40 L', '2 mól');
    expect(rows()[1]).toEqual(['2', '40', '2', '1,23']);
    expect(line()).toContain(RULES_WORDS.both);
    expect(within(rule('V')).queryAllByRole('button')).toHaveLength(0);
    expect(within(rule('n')).queryAllByRole('button')).toHaveLength(0);
  });

  it('answers a wrong rule with the two readings that contradict it, and lets it be changed', () => {
    open();
    pastOpening();
    measure('40 L');
    expect(line()).toBe(`Mæling 2: 0,615 atm. ${RULES_WORDS.compare('V', [0, 1])}`);
    pick('V', 'Tvöfaldast');
    expect(says('V')).toBe('Nei, mælingar 1 og 2 segja annað: P fór úr 1,23 í 0,615 atm.');
    pick('V', 'Helmingast');
    expect(says('V')).toBe('Já, mælingar 1 og 2 sýna það.');
    expect(has('Áfram')).toBe(false);
  });

  it('names Boyle’s law once both are found, keeps focus on the button pressed, and stays', async () => {
    open();
    pastOpening();
    measure('40 L');
    measure('2 mól');
    pick('V', 'Helmingast');
    expect(text()).not.toContain('Boyles');
    const last = within(rule('n')).getByRole('button', { name: 'Tvöfaldast' });
    last.focus();
    fireEvent.click(last);
    expect(text()).toContain(shown(RULES_WORDS.found));
    await waitFor(() => expect(document.activeElement).toBe(last));

    pick('n', 'Breytist ekki');
    expect(has('Áfram')).toBe(true);
    press('Áfram');
    expect(position()).toBe('3/6');
  });
});

describe('temperature', () => {
  it('draws the line through the student’s own readings, after three of them', () => {
    open();
    pastOpening();
    pastRules();
    const graph = () => document.querySelector('[data-heat-graph]')!;
    expect(graph().getAttribute('data-heat-graph')).toBe('points');
    expect(text()).toContain(HEAT_WORDS.left(0));
    measure('−73');
    expect(line()).toBe('Mæling 2: 0,821 atm.');
    press(ACTION);
    expect(line()).toBe(LOG_WORDS.repeat);
    expect(text()).toContain(HEAT_WORDS.left(1));
    measure('227');
    expect(has('Áfram')).toBe(false);
    measure('327');
    expect(graph().getAttribute('data-heat-graph')).toBe('line');
    expect(text()).toContain(HEAT_WORDS.done);
    expect(graph().getAttribute('aria-label')).toContain('0,821');
  });

  it('runs the line down to −273 °C only after the prediction', () => {
    open();
    pastOpening();
    pastRules();
    pastHeat();
    expect(position()).toBe('4/6');
    const graph = () => document.querySelector('[data-heat-graph]')!;
    expect(graph().getAttribute('data-heat-graph')).toBe('line');
    expect(text()).not.toContain('−273');
    predict('Aldrei, línan sker núllið hvergi');
    expect(graph().getAttribute('data-heat-graph')).toBe('extended');
    expect(text()).toContain('Spáin stóðst ekki');
    for (const sentence of ZERO_WORDS.explanation) expect(text()).toContain(shown(sentence));
  });
});

describe('one number out of the four quantities', () => {
  it('shows what every expression gives only after the prediction', () => {
    open();
    pastOpening();
    pastRules();
    pastHeat();
    predict('Langt undir 0 °C');
    press('Áfram');
    expect(position()).toBe('5/6');
    expect(document.querySelector('[data-combine-values]')).toBeNull();
    predict('P·n·T / V');
    const values = document.querySelector('[data-combine-values]')!.textContent!;
    expect(values.match(/0,082/g)).toHaveLength(3);
    expect(text()).toContain('Spáin stóðst ekki');
    expect(text()).toContain(COMBINE_WORDS.explanation);
  });

  it('holds with every setting changed, the gas too, and then names R and the law', () => {
    const { onComplete } = open();
    pastOpening();
    pastRules();
    pastHeat();
    pastPredictions();
    expect(position()).toBe('6/6');
    expect(text()).not.toMatch(/gasfastinn|kjörgaslögmál/);
    expect(text()).toContain(FREE_WORDS.left(['gas', 'V', 'n', 'T']));
    measure('He');
    measure('10 L', '2 mól');
    expect(text()).toContain(FREE_WORDS.left(['T']));
    expect(has('Áfram')).toBe(false);
    measure('600 K');
    const values = [...document.querySelectorAll('[data-value]')].map((c) => c.textContent);
    expect(values).toEqual(['0,082', '0,082', '0,082', '0,082']);
    expect(text()).toContain(shown(FREE_WORDS.found));
    expect(text()).toContain(shown(FREE_WORDS.named));
    expect(onComplete).not.toHaveBeenCalled();
    press('Áfram');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('on the menu', () => {
  it('is the first card, and says Lokið once it has been gone through, with no count', async () => {
    render(<App />);
    const card = () => document.querySelector<HTMLElement>('[data-menu-card="kanna"]')!;
    expect(document.querySelector('main button, [role="main"] button, button')).toBe(card());
    expect(card().textContent).not.toContain('Lokið');
    fireEvent.click(card());
    await waitFor(() => expect(position()).toBe('1/6'));
    expect(document.activeElement?.textContent).toBe('Kanna');

    pastOpening();
    pastRules();
    pastHeat();
    pastPredictions();
    measure('CO₂', '10 L', '2 mól', '400 K');
    press('Áfram');
    await waitFor(() => expect(card().textContent).toContain('Lokið'));
    expect(card().textContent).not.toMatch(/rétt/);
  });
});
