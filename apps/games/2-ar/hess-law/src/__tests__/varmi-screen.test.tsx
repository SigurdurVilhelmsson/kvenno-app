// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { advance, begin, check, clockPastNextGuard, retry, verdictText } from './level-play';
import { VarmiScreen } from '../components/VarmiScreen';
import { VARMI_PROBLEMS } from '../data/varmi';

/**
 * Varmamælingar og tengjaorka: its teaching page with the ungraded Kanna, then ten items on
 * the shared practice loop. Queries are scoped to the rendered container (vitest `retry: 2`,
 * no RTL auto-cleanup).
 */
clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

function startAefa(onComplete = vi.fn()) {
  const { container } = render(<VarmiScreen onComplete={onComplete} onBack={() => {}} />);
  const ui = within(container);
  begin(ui);
  return { container, ui, onComplete };
}
const answer = (ui: ReturnType<typeof within>, value: string) => {
  fireEvent.change(ui.getByLabelText(/^Svar í/), { target: { value } });
  check(ui);
};
const typed = (n: number) => String(n).replace('.', ',');
/** Answer the items before `index` right. */
function passTo(ui: ReturnType<typeof within>, index: number) {
  for (let i = 0; i < index; i++) {
    answer(ui, typed(VARMI_PROBLEMS[i].answer));
    advance(ui);
  }
}

describe('Varmamælingar og tengjaorka screen', () => {
  it('opens from the menu on its teaching page, with its name focused', () => {
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: /Varmamælingar og tengjaorka/ }));
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Varmamælingar og tengjaorka');
    // Taught before it is asked, then one way on.
    expect(ui.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(4);
    expect(ui.getByRole('button', { name: 'Byrja' })).toBeTruthy();
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
  });

  it('moves the final temperature with the metal', () => {
    const { container } = render(<VarmiScreen onComplete={vi.fn()} onBack={() => {}} />);
    const ui = within(container);
    const reading = () => ui.getByText(/Lokahitastig:/).textContent;
    const al = reading();
    fireEvent.click(ui.getByRole('button', { name: 'Blý' }));
    expect(ui.getByRole('button', { name: 'Blý' }).getAttribute('aria-pressed')).toBe('true');
    expect(reading()).not.toBe(al);
  });

  it('plays all ten right and ends with the count', () => {
    const { container, ui, onComplete } = startAefa();
    for (const p of VARMI_PROBLEMS) {
      answer(ui, typed(p.answer));
      expect(ui.getByText('Rétt!')).toBeTruthy();
      advance(ui);
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(10, 10);
    expect(container.querySelector('[data-result]')?.textContent).toBe('10 af 10 rétt');
    expect(ui.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Æfa aftur' })).toBeTruthy();
  });

  it('names the slip of a wrong sign first, and shows the answer and the working after it', () => {
    const { container, ui } = startAefa();
    passTo(ui, 4);
    const p = VARMI_PROBLEMS[4];
    answer(ui, typed(-p.answer));
    expect(verdictText(container)).toContain('Formerkið snýst við');
    expect(verdictText(container)).not.toContain('Rétt svar');
    expect(verdictText(container)).not.toContain(p.answerText);

    retry(ui);
    // What was typed is still in the field.
    expect((ui.getByLabelText(/^Svar í/) as HTMLInputElement).value).toBe(typed(-p.answer));
    check(ui);
    expect(verdictText(container)).toContain(`Rétt svar: ${p.answerText} ${p.unit}`);
    expect(verdictText(container)).toContain('Formerkið snýst við');
    expect(verdictText(container)).toContain(p.steps[0]);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('counts a right second try', () => {
    const { ui, onComplete } = startAefa();
    VARMI_PROBLEMS.forEach((p, i) => {
      if (i === 0) {
        answer(ui, typed(p.answer * 3));
        retry(ui);
      }
      answer(ui, typed(p.answer));
      advance(ui);
    });
    expect(onComplete).toHaveBeenCalledWith(10, 10);
  });

  it('gives the way to work it where no slip can be told, and no answer', () => {
    const { container, ui } = startAefa();
    const p = VARMI_PROBLEMS[0];
    answer(ui, typed(p.answer * 7.77));
    const text = verdictText(container);
    expect(text).toMatch(/^✗\s*Rangt/);
    expect(text).not.toContain('Rétt svar');
    expect(text).not.toContain(p.answerText);
    expect(text.length).toBeGreaterThan(30);
  });

  it('asks again for an entry it cannot read, without using a try', () => {
    const { container, ui } = startAefa();
    answer(ui, 'mikið');
    expect(container.querySelector('.feedback-panel')).toBeNull();
    expect(container.textContent).toContain('Skrifaðu svarið sem tölu');
    // Both tries are still there.
    answer(ui, typed(VARMI_PROBLEMS[0].answer * 3));
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('takes a leading plus sign', () => {
    const { ui } = startAefa();
    passTo(ui, 5);
    answer(ui, '+1,33');
    expect(ui.getByText('Rétt!')).toBeTruthy();
  });

  it('records its count on the menu card', () => {
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: /Varmamælingar og tengjaorka/ }));
    begin(ui);
    VARMI_PROBLEMS.forEach((p, i) => {
      answer(ui, typed(i < 7 ? p.answer : p.answer * 3));
      advance(ui);
    });
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(container.querySelector('[data-level-card="varmi"]')?.textContent).toContain(
      '7 af 10 rétt'
    );
  });
});
