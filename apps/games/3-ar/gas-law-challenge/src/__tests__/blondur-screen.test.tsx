import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { BlondurScreen, matchSlip } from '../components/BlondurScreen';
import { BLONDUR_PROBLEMS, shownAnswer } from '../data/blondur';
import { within } from '../engine/blondur';

const KEY = 'gas-law-challenge-progress';

const startAefa = (onComplete: (correct: number, total: number) => void = () => {}) => {
  render(<BlondurScreen onBack={() => {}} onComplete={onComplete} />);
  fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
};
const answer = (value: string) => {
  fireEvent.change(screen.getByLabelText(/^Svar í/), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
};
const next = () =>
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
const typed = (n: number) => String(n).replace('.', ',');
const right = (i: number) => typed(Number(BLONDUR_PROBLEMS[i].answer.toPrecision(4)));
const feedback = () => document.getElementById('gas-blondur-feedback')?.textContent ?? '';

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  // Næsta drops a press within 400 ms of appearing; every read of the clock is later.
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Gasblöndur screen', () => {
  it('opens from the menu with its name focused, and ends its teaching page in Byrja', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Gasblöndur og efnahvörf/ }));
    const focused = document.activeElement;
    expect(focused?.tagName).toBe('H1');
    expect(focused?.textContent).toBe('4. Gasblöndur og efnahvörf');
    expect(screen.getByRole('button', { name: 'Byrja' })).toBeTruthy();
  });

  it('Kanna: adding argon leaves the other partial pressures alone and raises the total', () => {
    render(<BlondurScreen onBack={() => {}} onComplete={() => {}} />);
    const total = () => document.querySelector('[data-blondur-total]')?.textContent;
    // 0,35 mól in 10,0 L at 298 K is 0,86 atm.
    expect(total()).toBe('0,86 atm');
    const row = () => screen.getByRole('row', { name: /^N₂/ }).textContent;
    const nitrogen = row();
    fireEvent.change(screen.getByLabelText(/^Argon/), { target: { value: '0.25' } });
    expect(total()).toBe('1,34 atm');
    expect(row()).toContain('0,49 atm');
    expect(row()).not.toBe(nitrogen); // its mole fraction fell
  });

  it('plays all eight right to `8 af 8 rétt`, reported once as the result opens', () => {
    const onComplete = vi.fn();
    startAefa(onComplete);
    BLONDUR_PROBLEMS.forEach((p, i) => {
      expect(screen.getByLabelText(`${i + 1} af 8`)).toBeTruthy();
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(p.name);
      answer(right(i));
      expect(feedback()).toMatch(/^✓Rétt!/);
      // A right answer is shown its worked solution too.
      expect(feedback()).toContain('Útreikningur');
      expect(onComplete).not.toHaveBeenCalled();
      next();
    });
    expect(document.querySelector('[data-result]')?.textContent).toBe('8 af 8 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(8, 8);
    expect(screen.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();

    // Æfa aftur starts a new round at the first problem.
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(screen.getByLabelText('1 af 8')).toBeTruthy();
    expect((screen.getByLabelText(/^Svar í/) as HTMLInputElement).value).toBe('');
  });

  it('names the slip on a wrong first try, without the answer, and offers a second try', () => {
    startAefa();
    const first = BLONDUR_PROBLEMS[0];
    const slipped = typed(Number(first.slips[0].value.toPrecision(3)));
    answer(slipped);
    expect(feedback()).toContain('Rangt');
    expect(feedback()).toContain('°C');
    expect(feedback()).toContain('kelvinum');
    expect(feedback()).not.toContain(shownAnswer(first));
    expect(feedback()).not.toContain('Útreikningur');
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    // Reyna aftur: the same problem, with what was typed still in the field.
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    expect(document.getElementById('gas-blondur-feedback')).toBeNull();
    expect((screen.getByLabelText(/^Svar í/) as HTMLInputElement).value).toBe(slipped);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2 }));
  });

  it('counts a right second try, and prints the answer after a second wrong one', () => {
    const onComplete = vi.fn();
    startAefa(onComplete);

    // 1: wrong, then right. Counts.
    answer('999');
    expect(feedback()).toContain('Farðu aftur yfir gefnu stærðirnar');
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    answer(right(0));
    expect(feedback()).toMatch(/^✓Rétt!/);
    next();

    // 2: wrong twice. The answer and its worked solution are printed; Næsta alone is left.
    const second = BLONDUR_PROBLEMS[1];
    answer('999');
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    answer('998');
    expect(feedback()).toContain(`Rétt svar er ${shownAnswer(second)} ${second.unit}.`);
    expect(feedback()).toContain('Útreikningur');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    next();

    for (let i = 2; i < BLONDUR_PROBLEMS.length; i++) {
      answer('999');
      next();
    }
    expect(document.querySelector('[data-result]')?.textContent).toBe('1 af 8 rétt');
    expect(onComplete).toHaveBeenCalledWith(1, 8);
  });

  it('refuses text that is not a number without spending the attempt', () => {
    startAefa();
    answer('abc');
    expect(screen.getByRole('alert').textContent).toContain('tölu í atm');
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();
  });

  it('shows the best round on the menu card', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: /Gasblöndur og efnahvörf/ }));
      fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
      answer(right(0));
      next();
      for (let i = 1; i < BLONDUR_PROBLEMS.length; i++) {
        answer('999');
        next();
      }
      fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(screen.getByRole('button', { name: /Gasblöndur og efnahvörf/ }).textContent).toContain(
        '✓ 1 af 8 rétt'
      );
      expect(JSON.parse(localStorage.getItem(KEY)!).blondur).toEqual({ correct: 1, total: 8 });
    } finally {
      vi.useRealTimers();
    }
  });

  it('matchSlip finds no slip for the right answer', () => {
    for (const p of BLONDUR_PROBLEMS) {
      expect(matchSlip(p.answer, p.slips)).toBeNull();
      expect(within(p.answer, p.answer)).toBe(true);
    }
  });
});
