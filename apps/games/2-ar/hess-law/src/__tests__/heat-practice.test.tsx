// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { FraGrommum, GROMM_TITLE } from '../components/FraGrommum';
import { TENGJAORKA_TITLE, Tengjaorka } from '../components/Tengjaorka';
import { VARMAMAELINGAR_TITLE, Varmamaelingar } from '../components/Varmamaelingar';
import { GROMM_PROBLEMS } from '../data/gromm';
import { TENGJAORKA_PROBLEMS } from '../data/tengjaorka';
import { VARMAMAELINGAR_PROBLEMS } from '../data/varmamaelingar';
import { advance, begin, check, clockPastNextGuard, retry, verdictText } from './level-play';

/**
 * Varmamælingar and Tengjaorka: each its teaching page, then its problems on the shared
 * practice loop. Queries are scoped to the rendered container (vitest `retry: 2`, no RTL
 * auto-cleanup).
 */
clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const SECTIONS = [
  // The first stays Varmamælingar: `start` and `passTo` play it by default.
  {
    title: VARMAMAELINGAR_TITLE,
    Screen: Varmamaelingar,
    problems: VARMAMAELINGAR_PROBLEMS,
    card: 'varmamaelingar',
  },
  {
    title: TENGJAORKA_TITLE,
    Screen: Tengjaorka,
    problems: TENGJAORKA_PROBLEMS,
    card: 'tengjaorka',
  },
  { title: GROMM_TITLE, Screen: FraGrommum, problems: GROMM_PROBLEMS, card: 'gromm' },
] as const;
type Section = (typeof SECTIONS)[number];

const cardOf = (container: HTMLElement, card: string) =>
  container.querySelector<HTMLElement>(`[data-level-card="${card}"]`)!;

function start({ Screen }: Section = SECTIONS[0], onComplete = vi.fn()) {
  const { container } = render(<Screen onComplete={onComplete} onBack={() => {}} />);
  const ui = within(container);
  begin(ui);
  return { container, ui, onComplete };
}
const answer = (ui: ReturnType<typeof within>, value: string) => {
  fireEvent.change(ui.getByLabelText(/^Svar í/), { target: { value } });
  check(ui);
};
const typed = (n: number) => String(n).replace('.', ',');
/** Answer the items of Varmamælingar before `index` right. */
function passTo(ui: ReturnType<typeof within>, index: number) {
  for (let i = 0; i < index; i++) {
    answer(ui, typed(VARMAMAELINGAR_PROBLEMS[i].answer));
    advance(ui);
  }
}

describe.each(SECTIONS)('$title', (section) => {
  const { title, problems, card } = section;
  const count = problems.length;

  it('opens from the menu on its teaching page, with its name focused', () => {
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(cardOf(container, card));
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe(title);
    // Taught before it is asked, then one way on.
    expect(ui.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(2);
    expect(ui.getByRole('button', { name: 'Byrja' })).toBeTruthy();
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
  });

  it('plays every problem right and ends with the count', () => {
    const { container, ui, onComplete } = start(section);
    for (const p of problems) {
      answer(ui, typed(p.answer));
      expect(ui.getByText('Rétt!')).toBeTruthy();
      advance(ui);
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(count, count);
    expect(container.querySelector('[data-result]')?.textContent).toBe(`${count} af ${count} rétt`);
    expect(ui.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Æfa aftur' })).toBeTruthy();
  });

  it('counts a right second try', () => {
    const { ui, onComplete } = start(section);
    problems.forEach((p, i) => {
      if (i === 0) {
        answer(ui, typed(p.answer * 3));
        retry(ui);
      }
      answer(ui, typed(p.answer));
      advance(ui);
    });
    expect(onComplete).toHaveBeenCalledWith(count, count);
  });

  it('records its count on its own card and on no other', () => {
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(cardOf(container, card));
    begin(ui);
    problems.forEach((p, i) => {
      answer(ui, typed(i < 4 ? p.answer : p.answer * 3));
      advance(ui);
    });
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(cardOf(container, card).textContent).toContain(`4 af ${count} rétt`);
    const other = SECTIONS.find((s) => s.card !== card)!;
    expect(cardOf(container, other.card).textContent).not.toMatch(/rétt|Lokið/);
  });
});

describe('Varmamælingar', () => {
  it('moves the final temperature with the metal', () => {
    const { container } = render(<Varmamaelingar onComplete={vi.fn()} onBack={() => {}} />);
    const ui = within(container);
    const reading = () => ui.getByText(/Lokahitastig:/).textContent;
    const al = reading();
    fireEvent.click(ui.getByRole('button', { name: 'Blý' }));
    expect(ui.getByRole('button', { name: 'Blý' }).getAttribute('aria-pressed')).toBe('true');
    expect(reading()).not.toBe(al);
  });

  it('names the slip of a wrong sign first, and shows the answer and the working after it', () => {
    const { container, ui } = start();
    passTo(ui, 4);
    const p = VARMAMAELINGAR_PROBLEMS[4];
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

  it('gives the way to work it where no slip can be told, and no answer', () => {
    const { container, ui } = start();
    const p = VARMAMAELINGAR_PROBLEMS[0];
    answer(ui, typed(p.answer * 7.77));
    const text = verdictText(container);
    expect(text).toMatch(/^✗\s*Rangt/);
    expect(text).not.toContain('Rétt svar');
    expect(text).not.toContain(p.answerText);
    expect(text.length).toBeGreaterThan(30);
  });

  it('asks again for an entry it cannot read, without using a try', () => {
    const { container, ui } = start();
    answer(ui, 'mikið');
    expect(container.querySelector('.feedback-panel')).toBeNull();
    expect(container.textContent).toContain('Skrifaðu svarið sem tölu');
    // Both tries are still there.
    answer(ui, typed(VARMAMAELINGAR_PROBLEMS[0].answer * 3));
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('takes a leading plus sign', () => {
    const { ui } = start();
    passTo(ui, 5);
    answer(ui, '+1,33');
    expect(ui.getByText('Rétt!')).toBeTruthy();
  });
});

describe('progress saved while the two were one practice', () => {
  /** What the game kept until 2026-12-28 for a student who had played all ten problems. */
  const save = (more: Record<string, unknown> = {}) =>
    localStorage.setItem(
      'hess-law-progress',
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: false,
        varmiCorrect: 7,
        varmiTotal: 10,
        ...more,
      })
    );

  it('shows both cards as done, with no count that says nothing of either', () => {
    save();
    const { container } = render(<App />);
    for (const card of ['varmamaelingar', 'tengjaorka']) {
      expect(cardOf(container, card).textContent, card).toContain('Lokið');
      expect(cardOf(container, card).textContent, card).not.toContain('7 af 10');
    }
  });

  it('gives way to a count played since', () => {
    save({ tengjaorkaCorrect: 5, tengjaorkaTotal: 6 });
    const { container } = render(<App />);
    expect(cardOf(container, 'tengjaorka').textContent).toContain('5 af 6 rétt');
    expect(cardOf(container, 'varmamaelingar').textContent).toContain('Lokið');
  });
});

describe('Frá grömmum í kJ', () => {
  const section = SECTIONS[2];

  it('names the slip of leaving the mass out of moles', () => {
    const { container, ui } = start(section);
    answer(ui, typed(GROMM_PROBLEMS[0].slips[1].value));
    expect(verdictText(container)).toContain('Hér vantar mólmassann');
  });

  it('takes a negative answer from a keypad with no minus key', () => {
    const { ui } = start(section);
    fireEvent.change(ui.getByLabelText(/^Svar í/), {
      target: { value: typed(Math.abs(GROMM_PROBLEMS[0].answer)) },
    });
    fireEvent.click(ui.getByRole('button', { name: 'Skipta um formerki' }));
    check(ui);
    expect(ui.getByText('Rétt!')).toBeTruthy();
  });

  it('turns a mass into moles and heat on the teaching page', () => {
    const { container } = render(<FraGrommum onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    const boxes = () => container.querySelector('ol[aria-live]')!.textContent!;
    const before = boxes();
    fireEvent.change(ui.getByRole('slider'), { target: { value: '40' } });
    expect(boxes()).not.toBe(before);
    fireEvent.click(ui.getByRole('button', { name: 'Vetni' }));
    expect(boxes()).toContain('−571,7 kJ / 2 mól');
  });
});
