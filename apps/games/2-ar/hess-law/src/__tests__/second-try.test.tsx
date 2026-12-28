// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { LEVEL3_CHALLENGES, Level3 } from '../components/Level3';
import { Varmamaelingar } from '../components/Varmamaelingar';
import { CHALLENGES } from '../data/challenges';
import { VARMAMAELINGAR_PROBLEMS } from '../data/varmamaelingar';
import {
  advance,
  answerLevel1,
  answerLevel3,
  begin,
  check,
  level1Options,
  retry,
  verdictText,
} from './level-play';

/**
 * The practice loop of `docs/game-ux-standard.md`, on this game's three counted sections: a
 * first wrong try is told what is wrong and gets `Reyna aftur`, a right second try counts,
 * and a second wrong try prints the answer.
 *
 * The clock is held by hand, since `Næsta`, `Reyna aftur` and the `Athuga` that comes back
 * after `Reyna aftur` each ignore a press within 400 ms. Queries are scoped to the rendered
 * container (vitest `retry: 2`, no RTL auto-cleanup).
 */

let clock = 1000;
const wait = (ms = 500) => {
  clock += ms;
};
beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Ui = ReturnType<typeof within>;
const again = (ui: Ui) => {
  wait();
  retry(ui);
  wait();
};
const on = (ui: Ui) => {
  wait();
  advance(ui);
};
const athuga = (ui: Ui) => ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;

describe('Part 1: a choice', () => {
  function start(index: number) {
    const onComplete = vi.fn();
    const { container } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    for (let i = 0; i < index; i++) {
      answerLevel1(ui, level1Options(i).right);
      on(ui);
    }
    return { container, ui, onComplete };
  }

  it('says what is wrong with the pick first, and not which option is right', () => {
    for (let i = 1; i < CHALLENGES.length; i++) {
      const { right, wrongs } = level1Options(i);
      for (const wrong of wrongs) {
        const { container, ui } = start(i);
        answerLevel1(ui, wrong);
        const text = verdictText(container);
        expect(text, `${i + 1}: ${wrong}`).toMatch(/^✗\s*Rangt/);
        expect(text).not.toContain('Rétt svar');
        expect(text).not.toContain(right);
        expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
        cleanup();
      }
    }
  });

  it('clears the pick on `Reyna aftur`, and counts a right second try', () => {
    const { ui, onComplete } = start(1);
    const { right, wrong } = level1Options(1);
    answerLevel1(ui, wrong);
    again(ui);
    // Nothing is picked: the wrong option is not left standing, and Athuga waits.
    for (const radio of ui.getAllByRole('radio')) {
      expect(radio.getAttribute('aria-checked')).toBe('false');
    }
    expect(athuga(ui).disabled).toBe(true);

    answerLevel1(ui, right);
    expect(ui.getByText('Rétt!')).toBeTruthy();
    on(ui);
    for (let i = 2; i < CHALLENGES.length; i++) {
      answerLevel1(ui, level1Options(i).right);
      on(ui);
    }
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });

  it('prints the answer, its reason and the common mistake after a second wrong try', () => {
    const { container, ui, onComplete } = start(1);
    const { right, wrongs } = level1Options(1);
    answerLevel1(ui, wrongs[0]);
    again(ui);
    answerLevel1(ui, wrongs[1]);
    const text = verdictText(container);
    expect(text).toContain(`Rétt svar: ${right}.`);
    expect(text).toContain('Algeng villa');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    on(ui);
    for (let i = 2; i < CHALLENGES.length; i++) {
      answerLevel1(ui, level1Options(i).right);
      on(ui);
    }
    expect(onComplete).toHaveBeenCalledWith(5, 6);
  });

  it('gives an item with two options no second try, and the answer at once', () => {
    expect(CHALLENGES[0].options).toHaveLength(2);
    const { container, ui } = start(0);
    const { right, wrong } = level1Options(0);
    answerLevel1(ui, wrong);
    expect(verdictText(container)).toContain(`Rétt svar: ${right}`);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('colours no option right or wrong, before or after the verdict', () => {
    const { container, ui } = start(1);
    const painted = () =>
      ui.getAllByRole('radio').filter((radio) => /green|red|emerald|rose/.test(radio.className));
    expect(painted()).toHaveLength(0);
    answerLevel1(ui, level1Options(1).wrong);
    expect(painted()).toHaveLength(0);
    again(ui);
    answerLevel1(ui, level1Options(1).wrongs[1]);
    expect(painted()).toHaveLength(0);
    // The verdict is the one place with a verdict's colour.
    expect(container.querySelector('.feedback-panel')).not.toBeNull();
  });

  // Item 4, the one whose tool is live before the try (`tool.test.tsx` has items 2 and 3).
  it('keeps the equation tool for the second try, and closes it with the verdict', () => {
    const { ui } = start(3);
    const turn = () => ui.queryByRole('button', { name: /Snúa við/ });
    expect(turn()).not.toBeNull();
    fireEvent.click(turn()!);
    expect(turn()!.getAttribute('aria-pressed')).toBe('true');
    answerLevel1(ui, level1Options(3).wrong);
    expect(turn()).toBeNull();
    again(ui);
    // Back, and as the student left it.
    expect(turn()!.getAttribute('aria-pressed')).toBe('true');
  });

  it('reports once, and answers nothing after the result has opened', () => {
    const { ui, onComplete } = start(CHALLENGES.length);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
  });
});

describe('Part 3: a typed number', () => {
  const field = (ui: Ui) => ui.getByRole('textbox') as HTMLInputElement;
  function start(onComplete = vi.fn()) {
    const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    return { container, ui, onComplete };
  }
  const key = (i: number) => String(LEVEL3_CHALLENGES[i].correctAnswer).replace('.', ',');

  it('names the slip first and keeps what was typed for the second try', () => {
    const { container, ui } = start();
    answerLevel3(ui, '890,6');
    const text = verdictText(container);
    expect(text).toContain('Formerkið er öfugt.');
    expect(text).not.toMatch(/Rétt svar|slóst/);
    again(ui);
    expect(field(ui).value).toBe('890,6');
    expect(container.querySelector('.feedback-panel')).toBeNull();
  });

  it('counts a right second try, and not an item whose answer was printed', () => {
    const { ui, onComplete } = start();
    LEVEL3_CHALLENGES.forEach((_, i) => {
      if (i === 0) {
        // Wrong, then right.
        answerLevel3(ui, '1');
        again(ui);
      }
      if (i === 1) {
        // Wrong twice: the answer is printed, and the item is not counted.
        answerLevel3(ui, '1');
        again(ui);
        check(ui);
        expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
        on(ui);
        return;
      }
      answerLevel3(ui, key(i));
      expect(ui.getByText('Rétt!')).toBeTruthy();
      on(ui);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(5, 6);
  });

  it('drops a check within 400 ms of `Reyna aftur`, by the button and by Enter', () => {
    const { container, ui } = start();
    answerLevel3(ui, '1');
    wait();
    retry(ui);
    // The second tap of a double tap lands on the Athuga that came back, and a second
    // Enter in the field, where focus went: neither spends the second try unchanged.
    wait(150);
    check(ui);
    fireEvent.keyDown(field(ui), { key: 'Enter' });
    expect(container.querySelector('.feedback-panel')).toBeNull();
    wait(400);
    fireEvent.keyDown(field(ui), { key: 'Enter' });
    expect(verdictText(container)).toContain('Rétt svar:');
  });

  it('asks again for an entry it cannot read, without using a try', () => {
    const { container, ui } = start();
    answerLevel3(ui, 'mínus átta');
    expect(container.querySelector('.feedback-panel')).toBeNull();
    expect(container.textContent).toContain('Skrifaðu svarið sem tölu í kJ');
    // Both tries are still there.
    answerLevel3(ui, '1');
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(container.textContent).not.toContain('Skrifaðu svarið sem tölu');
  });
});

describe('Varmamælingar: a typed number', () => {
  it('drops a check within 400 ms of `Reyna aftur`, by the button and by Enter', () => {
    const { container } = render(<Varmamaelingar onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    const field = ui.getByLabelText(/^Svar í/) as HTMLInputElement;
    fireEvent.change(field, { target: { value: String(VARMAMAELINGAR_PROBLEMS[0].answer * 3) } });
    check(ui);
    wait();
    retry(ui);
    wait(150);
    check(ui);
    fireEvent.keyDown(ui.getByLabelText(/^Svar í/), { key: 'Enter' });
    expect(container.querySelector('.feedback-panel')).toBeNull();
    wait(400);
    check(ui);
    expect(verdictText(container)).toContain('Rétt svar:');
  });
});
