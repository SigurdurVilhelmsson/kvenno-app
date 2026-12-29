// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FORMS_OPENINGS } from '../components/FormsOpenings';
import { FormsScreen } from '../components/FormsScreen';
import {
  describe as described,
  FORMS_ITEMS,
  FORMS_TITLE,
  formOf,
  hintFor,
  nameOf,
  NEITHER,
  RING_PAIR,
  TIED,
  TURN,
  twoForms,
  whyLetter,
  type FormsItem,
} from '../data/forms-practice';
import { comparePriority, letterOf, priorityOn, type Letter } from '../utils/spatial';
import { press, setUpNamePlay } from './name-play';

/**
 * Cis, trans, E og Z, played through its real buttons: the answers are worked out from what
 * stands on each carbon, never typed in here.
 */

setUpNamePlay();
afterEach(cleanup);

const LETTERS = FORMS_ITEMS.filter((item) => item.kind === 'letter');

describe('the items', () => {
  it('ask which molecules have two forms of four, where some have and some have not', () => {
    for (const item of FORMS_ITEMS) {
      if (item.kind !== 'which') continue;
      expect(item.shapes.map(twoForms).sort()).toEqual([false, false, true, true]);
    }
  });
  it('ask for one drawing of four different molecules', () => {
    for (const item of FORMS_ITEMS) {
      if (item.kind !== 'drawing') continue;
      expect(new Set(item.shapes.map(nameOf)).size).toBe(4);
      expect(new Set(item.shapes.map(described)).size).toBe(4);
    }
  });
  it('need the letter on every molecule that gets one, and both letters come up', () => {
    const letters = LETTERS.map((item) => letterOf(item.bond));
    expect(new Set(letters)).toEqual(new Set(['Z', 'E']));
    for (const item of LETTERS) expect(formOf({ bond: item.bond })).toBeNull();
  });
  it('are decided by the first or the second atom, which is as far as the reason reads', () => {
    for (const { bond } of [...LETTERS, TIED])
      for (const on of [bond.left, bond.right])
        expect(comparePriority(on[0], on[1])!.step).toBeLessThanOrEqual(2);
  });
  it('have a name for each letter item in its reason', () => {
    for (const item of LETTERS) expect(whyLetter(item)).toMatch(/Nafnið er \(\d?[EZ]\)-/);
  });
  it('have a hint that names neither a molecule nor a letter as the answer', () => {
    for (const item of FORMS_ITEMS) {
      const hint = hintFor(item);
      if (item.kind === 'letter') expect(hint).not.toMatch(/\b[ZE]\b/);
      else for (const shape of item.shapes) expect(hint).not.toContain(nameOf(shape));
    }
  });
});

describe('the predictions', () => {
  it('say of each picture what it is', () => {
    expect(TURN.map(nameOf)).toEqual(['trans-bút-2-en', 'cis-bút-2-en']);
    expect(RING_PAIR.map(nameOf)).toEqual([
      'cis-1,2-dímetýlhringbútan',
      'trans-1,2-dímetýlhringbútan',
    ]);
    expect(formOf(NEITHER)).toBeNull();
    expect(letterOf(NEITHER.bond)).toBe('Z');
    // CH₂CH₃ has priority over CH₃.
    expect(TIED.bond.right[priorityOn(TIED.bond.right)!]).toBe('CC');
  });
});

const pickShape = (shape: Parameters<typeof described>[0]) =>
  fireEvent.click(screen.getByRole('img', { name: described(shape) }).closest('button')!);

/** Sets an answer to the item: the right one, or one with the first thing wrong. */
function answer(item: FormsItem, right = true) {
  if (item.kind === 'which') {
    item.shapes.filter((shape) => twoForms(shape) === right).forEach(pickShape);
    return;
  }
  if (item.kind === 'drawing') {
    pickShape(item.shapes[right ? 0 : 1]);
    return;
  }
  const [left, on] = (['left', 'right'] as const).map((side) => priorityOn(item.bond[side])!);
  mark(right ? left : 1 - left, on, letterOf(item.bond)!);
}
function mark(left: number, right: number, letter: Letter) {
  const sides = [/vinstra kolefninu/, /hægra kolefninu/].map((name) =>
    screen.getByRole('radiogroup', { name })
  );
  fireEvent.click(within(sides[0]).getAllByRole('radio')[left]);
  fireEvent.click(within(sides[1]).getAllByRole('radio')[right]);
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(`^${letter}: `) }));
}
/** Answers a prediction where one stands before the item. */
function passPrediction() {
  if (!document.querySelector('[data-prediction]')) return false;
  fireEvent.click(screen.getAllByRole('radio')[0]);
  press('Sjá hvað gerist');
  press('Áfram');
  return true;
}
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent ?? '';

describe('the screen', () => {
  it('counts eight right answers, with the predictions beside the count', () => {
    const onComplete = vi.fn();
    render(<FormsScreen onComplete={onComplete} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(FORMS_TITLE);
    let predictions = 0;
    for (const item of FORMS_ITEMS) {
      if (passPrediction()) predictions++;
      answer(item);
      press('Athuga');
      expect(verdict()).toMatch(/Rétt!/);
      press(/^(Næsta|Sjá niðurstöður)$/);
    }
    expect(predictions).toBe(FORMS_OPENINGS.length);
    expect(onComplete.mock.calls).toEqual([[8, 8]]);
    expect(screen.getByText('8 af 8 rétt')).toBeTruthy();
    // A second run is the items alone.
    press('Æfa aftur');
    expect(document.querySelector('[data-prediction]')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(FORMS_TITLE);
  });

  it('gives a second try, and prints the answer only when that one is wrong too', () => {
    const onComplete = vi.fn();
    render(<FormsScreen onComplete={onComplete} onBack={vi.fn()} />);
    for (const item of FORMS_ITEMS) {
      passPrediction();
      answer(item, false);
      press('Athuga');
      expect(verdict()).toMatch(/Rangt/);
      expect(verdict()).not.toMatch(/Rétt svar|Rétta teikningin/);
      if (item.kind === 'drawing') expect(verdict()).not.toContain(nameOf(item.shapes[0]));
      press('Reyna aftur');
      press('Athuga');
      expect(verdict()).toMatch(/Rétt svar|Rétta teikningin/);
      expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      press(/^(Næsta|Sjá niðurstöður)$/);
    }
    expect(onComplete.mock.calls).toEqual([[0, 8]]);
  });

  it('gives no second try at a letter that is wrong under a right priority', () => {
    render(<FormsScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    for (const item of FORMS_ITEMS) {
      passPrediction();
      if (item.kind === 'letter') {
        const { left, right } = item.bond;
        mark(priorityOn(left)!, priorityOn(right)!, letterOf(item.bond) === 'Z' ? 'E' : 'Z');
        press('Athuga');
        expect(verdict()).toContain(`Rétt svar: ${letterOf(item.bond)}.`);
        expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
        return;
      }
      answer(item);
      press('Athuga');
      press('Næsta');
    }
  });

  it('opens a hint at no cost, and focus goes to it', () => {
    render(<FormsScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    passPrediction();
    press('Vísbending');
    expect(screen.getByRole('group', { name: 'Vísbending' }).textContent).toBe(
      hintFor(FORMS_ITEMS[0])
    );
    answer(FORMS_ITEMS[0]);
    press('Athuga');
    expect(verdict()).toMatch(/Rétt!/);
    expect(verdict()).not.toMatch(/telst/);
  });
});
