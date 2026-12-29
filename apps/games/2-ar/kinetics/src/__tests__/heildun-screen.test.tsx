import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { HeildunScreen, answerOf, answerText } from '../components/HeildunScreen';
import { HEILDUN_ITEMS } from '../data/heildun';

/**
 * Heildað hraðalögmál og Arrhenius, played through its buttons. Since 2026-12-22 it runs the
 * shared practice loop (docs/game-ux-standard.md): the teaching page ends in `Byrja`, a choice
 * is picked and then checked with `Athuga` like a typed answer, a wrong first try says what is
 * wrong without the answer, and the run ends on the shared result screen.
 */
const start = (onComplete = vi.fn()) => {
  render(<HeildunScreen onBack={() => {}} onComplete={onComplete} />);
  fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
  return onComplete;
};
const typed = (n: number) => Number(n.toPrecision(3)).toString().replace('.', ',');
const check = () => fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
const next = () =>
  fireEvent.click(
    screen.queryByRole('button', { name: 'Næsta' }) ??
      screen.getByRole('button', { name: 'Sjá niðurstöður' })
  );
/** Answers the item on screen, right or with the given wrong answer. */
const answer = (item: (typeof HEILDUN_ITEMS)[number], wrong?: string) => {
  const key = answerOf(item);
  if (typeof key === 'number') {
    fireEvent.change(screen.getByLabelText(/^Svar í/), {
      target: { value: wrong ?? typed(key) },
    });
  } else {
    const options = screen.getAllByRole('radio');
    const pick = wrong
      ? options.find((o) => !o.textContent!.includes(key))!
      : options.find((o) => o.textContent!.includes(key))!;
    fireEvent.click(pick);
  }
  check();
};

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Heildað hraðalögmál og Arrhenius screen', () => {
  it('opens from the menu with its title focused', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Heildað hraðalögmál og Arrhenius/ }));
    expect(document.activeElement?.textContent).toBe('Heildað hraðalögmál og Arrheniusarjafnan');
  });

  it('keeps the first-order half-life fixed as [A]₀ moves, and no other', () => {
    render(<HeildunScreen onBack={() => {}} onComplete={() => {}} />);
    /** The first half's time: `Úr 1,000 M í 0,500 M: 6,93 s`, without the concentrations. */
    const reading = () => document.querySelector('[data-half-lives] strong')!.textContent;
    const slider = screen.getByLabelText(/Upphafsstyrkur/);
    const first = reading();
    fireEvent.change(slider, { target: { value: '2' } });
    expect(reading()).toBe(first);
    fireEvent.click(screen.getByRole('button', { name: '2. stig' }));
    const second = reading();
    fireEvent.change(slider, { target: { value: '0.5' } });
    expect(reading()).not.toBe(second);
  });

  it('plays all ten right and ends with the count, reported once', () => {
    const onComplete = start();
    for (const item of HEILDUN_ITEMS) {
      answer(item);
      expect(screen.getByText('Rétt!')).toBeTruthy();
      // A right answer leaves nothing to retry.
      expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      next();
    }
    expect(document.querySelector('[data-result]')?.textContent).toBe('10 af 10 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(10, 10);
  });

  it('a choice is picked and then checked, like a typed answer', () => {
    start();
    const firstChoice = HEILDUN_ITEMS.findIndex((item) => typeof answerOf(item) === 'string');
    for (const item of HEILDUN_ITEMS.slice(0, firstChoice)) {
      answer(item);
      next();
    }
    const item = HEILDUN_ITEMS[firstChoice];
    const checkButton = screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(checkButton.disabled).toBe(true);
    const right = screen
      .getAllByRole('radio')
      .find((o) => o.textContent!.includes(answerOf(item) as string))!;
    fireEvent.click(right);
    // Picking commits nothing.
    expect(screen.queryByText('Rétt!')).toBeNull();
    expect(right.getAttribute('aria-checked')).toBe('true');
    check();
    expect(screen.getByText('Rétt!')).toBeTruthy();
  });

  it('a first wrong number names the slip and keeps the answer back', () => {
    start();
    fireEvent.change(screen.getByLabelText(/^Svar í/), { target: { value: '24,3' } });
    check();
    expect(screen.getByText('Rangt')).toBeTruthy();
    expect(screen.getByText(/Eftir eru 20 %/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('175');
    expect(document.body.textContent).not.toContain('Rétt svar');
    expect(screen.queryByText(/^Heimild:/)).toBeNull();

    // The second try starts from what was typed, and a right one counts.
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    const field = screen.getByLabelText(/^Svar í/) as HTMLInputElement;
    expect(field.value).toBe('24,3');
    expect(field.disabled).toBe(false);
    fireEvent.change(field, { target: { value: '175' } });
    check();
    expect(screen.getByText('Rétt!')).toBeTruthy();
    expect(screen.getByText(/Heimild: kafli 12, „Heilduð hraðalögmál“/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('Enter within 400 ms of "Reyna aftur" spends no try on the answer just marked wrong', () => {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    start();
    fireEvent.change(screen.getByLabelText(/^Svar í/), { target: { value: '24,3' } });
    check();
    now += 500;
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));

    // The second Enter of a double press lands in the field, which keeps what was typed.
    now += 150;
    fireEvent.keyDown(screen.getByLabelText(/^Svar í/), { key: 'Enter' });
    expect(screen.queryByText('Rangt')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.queryByText('Rangt')).toBeNull();

    now += 400;
    fireEvent.keyDown(screen.getByLabelText(/^Svar í/), { key: 'Enter' });
    expect(screen.getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('a second wrong number prints the answer, the working and the source', () => {
    start();
    fireEvent.change(screen.getByLabelText(/^Svar í/), { target: { value: '24,3' } });
    check();
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    fireEvent.change(screen.getByLabelText(/^Svar í/), { target: { value: '99' } });
    check();
    expect(screen.getByText('Rangt')).toBeTruthy();
    expect(document.body.textContent).toContain(`Rétt svar: ${answerText(HEILDUN_ITEMS[0])}.`);
    expect(document.body.textContent).toContain('Rétt svar: 175 s.');
    expect(screen.getByText(/t = −ln 0,2/)).toBeTruthy();
    expect(screen.getByText(/Heimild: kafli 12, „Heilduð hraðalögmál“/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('a wrong number with no slip to name gets the formula, not the answer', () => {
    start();
    fireEvent.change(screen.getByLabelText(/^Svar í/), { target: { value: '3' } });
    check();
    expect(document.body.textContent).toContain('Fyrsta stigs: ln([A]/[A]₀) = −kt');
    expect(document.body.textContent).not.toContain('175');
  });

  it('a wrong choice says which order it belongs to, and is cleared for the second try', () => {
    start();
    const firstChoice = HEILDUN_ITEMS.findIndex((item) => typeof answerOf(item) === 'string');
    for (const item of HEILDUN_ITEMS.slice(0, firstChoice)) {
      answer(item);
      next();
    }
    const item = HEILDUN_ITEMS[firstChoice];
    answer(item, 'wrong');
    expect(screen.getByText('Rangt')).toBeTruthy();
    expect(screen.getByText(/^Þetta á við um (núllta|fyrsta|annars) stigs hvarf/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('Rétt svar');
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    expect(
      screen.getAllByRole('radio').every((o) => o.getAttribute('aria-checked') === 'false')
    ).toBe(true);
    answer(item);
    expect(screen.getByText('Rétt!')).toBeTruthy();
  });

  it('counts a right second try, and not an item answered wrong twice', () => {
    const onComplete = start();
    for (const [i, item] of HEILDUN_ITEMS.entries()) {
      const numeric = typeof answerOf(item) === 'number';
      if (i === 0) {
        // Wrong, then right: counted.
        answer(item, numeric ? '0,001' : 'wrong');
        fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
        answer(item);
      } else if (i === 1) {
        // Wrong twice: not counted.
        answer(item, numeric ? '0,001' : 'wrong');
        fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
        answer(item, numeric ? '0,002' : 'wrong');
      } else if (i === 2) {
        // Wrong, and on without the second try: not counted.
        answer(item, numeric ? '0,001' : 'wrong');
      } else {
        answer(item);
      }
      next();
    }
    expect(document.querySelector('[data-result]')?.textContent).toBe('8 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(8, 10);

    // "Æfa aftur" starts a new run at the first question, with an empty field.
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(screen.getByLabelText('1 af 10')).toBeTruthy();
    expect((screen.getByLabelText(/^Svar í/) as HTMLInputElement).value).toBe('');
  });

  it('the menu card shows the best run', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Heildað hraðalögmál og Arrhenius/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
    for (const [i, item] of HEILDUN_ITEMS.entries()) {
      answer(item, i === 0 ? (typeof answerOf(item) === 'number' ? '0,001' : 'wrong') : undefined);
      next();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(
      screen.getByRole('button', { name: /Heildað hraðalögmál og Arrhenius/ }).textContent
    ).toContain('9 af 10 rétt');
  });
});
