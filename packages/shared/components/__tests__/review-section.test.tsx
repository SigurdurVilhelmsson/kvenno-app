import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReviewSection, anyTask, equationTask, type ReviewTopic } from '../Sections';

const water = equationTask({
  id: 'water',
  prompt: 'Stilltu jöfnuna.',
  left: ['H₂', 'O₂'],
  right: ['H₂O'],
  coefficients: [2, 1, 2],
});

const write = (...numbers: string[]) =>
  screen
    .getAllByRole('textbox')
    .forEach((box, i) => fireEvent.change(box, { target: { value: numbers[i] } }));
const press = (name: string) => {
  // The next-guard drops a press in the first 400 ms.
  vi.advanceTimersByTime(500);
  fireEvent.click(screen.getByRole('button', { name }));
};

beforeEach(() => vi.useFakeTimers({ toFake: ['Date', 'performance', 'setTimeout'] }));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.useRealTimers();
});

const topic = (id: string, href: string): ReviewTopic => ({
  id,
  practised: { game: 'Viðfangsefni', section: `Hluti ${id}`, href },
  variants: [anyTask({ ...water, id })],
});

const show = (topics: ReviewTopic[]) =>
  render(
    <ReviewSection title="Upprifjun" topics={topics} onComplete={() => {}} onBack={() => {}} />
  );
const verdict = () => document.querySelector('.feedback-panel')?.textContent ?? '';

describe('an equation to balance', () => {
  it('refuses, as the page loads, a set that is not balanced in lowest whole numbers', () => {
    const wrong = (coefficients: number[]) => () =>
      equationTask({ id: 'x', prompt: '', left: ['H₂', 'O₂'], right: ['H₂O'], coefficients });
    expect(wrong([1, 1, 1])).toThrow();
    expect(wrong([4, 2, 4])).toThrow();
  });

  it('names the element that is off, and no answer', () => {
    show([topic('a', 'a.html#x')]);
    write('1', '1', '1');
    press('Athuga');
    expect(verdict()).toContain('nú eru þau 2 vinstra megin og 1 hægra megin');
    expect(verdict()).not.toContain('2H₂');
  });

  it('says so when it is balanced but not in lowest numbers', () => {
    show([topic('a', 'a.html#x')]);
    write('4', '2', '4');
    press('Athuga');
    expect(verdict()).toContain('ekki lægstu heilu tölurnar');
  });

  it('asks again, with no try used, for what is not a whole number', () => {
    show([topic('a', 'a.html#x')]);
    write('2', '0', '2');
    press('Athuga');
    expect(screen.getByText('Skrifaðu heila tölu í hvern reit, líka töluna 1.')).toBeTruthy();
    write('2', '1', '2');
    press('Athuga');
    expect(verdict()).toContain('Rétt!');
  });
});

describe('the end of a review', () => {
  it('links once to each section that practises what was missed, and to no other', () => {
    show([topic('a', 'a.html#x'), topic('b', 'a.html#x'), topic('c', 'c.html#y')]);
    let missed = 0;
    for (let i = 0; i < 3; i += 1) {
      const id = document.querySelector('[data-item]')!.getAttribute('data-item');
      const right = id === 'c';
      write('2', '1', right ? '2' : '3');
      press('Athuga');
      if (!right) missed += 1;
      press(i === 2 ? 'Sjá niðurstöður' : 'Næsta');
    }
    expect(missed).toBe(2);
    const links = [...document.querySelectorAll('[data-to-practise] a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['a.html#x']);
  });
});
