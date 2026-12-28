// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatScientific } from '@shared/utils';

import App from '../App';
import { proseText } from '../components/Prose';
import { APPLY_PROBLEMS, PRACTICE_PROBLEMS } from '../data/problems';
import { PH_METHOD, X_METHOD } from '../engine/slips';
import { clockPastNextGuard } from './next-guard-clock';
import {
  APPLY_FIELD,
  PH_FIELD,
  WRONG,
  X_FIELD,
  applyAnswer,
  checkApply,
  checkPH,
  checkX,
  onward,
  openApply,
  openPractice,
  panelText,
  panels,
  phOf,
  playApply,
  playPractice,
  position,
  press,
  pressHint,
  typed,
  xOf,
  type Play,
} from './play';

/**
 * The practice loop, as `docs/game-ux-standard.md` gives it, in the two
 * sections that are counted.
 *
 * A wrong first try is told what to look at and never the answer; a right
 * second try counts; a second wrong one prints the answer. In part 2 x must stand
 * before the check on it opens, so a wrong x has no way on, and a problem
 * counts only when both of its numbers were right before either was printed.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const button = (name: string) => screen.queryByRole('button', { name });
/** The line that asks for an entry again. The verdict panel is an alert too. */
const entryAlert = () =>
  screen
    .getAllByRole('alert')
    .filter((el) => !el.closest('.feedback-panel'))
    .map((el) => el.textContent)
    .join(' ');
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

describe('Part 2, the x step', () => {
  it('tells a wrong first try the method, not x, and offers only Reyna aftur', () => {
    const p = openPractice();
    checkX(WRONG);
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain(X_METHOD);
    expect(panelText()).not.toContain(formatScientific(xOf(p), 3));
    expect(button('Reyna aftur')).toBeTruthy();
    // The check on x cannot open on a wrong x, so there is no way on yet.
    expect(button('Næsta')).toBeNull();
    expect(button('Athuga')).toBeNull();
    expect(screen.queryByText(/Skref 2 af 3/)).toBeNull();
  });

  it('keeps what was typed for the second try', () => {
    openPractice();
    checkX('1,3e-2');
    expect(field(X_FIELD).disabled).toBe(true);
    press('Reyna aftur');
    expect(field(X_FIELD).value).toBe('1,3e-2');
    expect(field(X_FIELD).disabled).toBe(false);
    expect(panels()).toBe(0);
  });

  it('opens the check and the pH step on a right x', () => {
    const p = openPractice();
    checkX(typed(xOf(p)));
    expect(panelText()).toContain('Rétt!');
    expect(screen.getByText(/Skref 2 af 3/)).toBeTruthy();
    expect(screen.getByText(/Skref 3 af 3/)).toBeTruthy();
    expect(screen.queryByLabelText(X_FIELD)).toBeNull();
    expect(field(PH_FIELD).disabled).toBe(false);
    // A right x needs no working shown. The check on it is done with x written
    // out, which keeps x in sight of the pH field.
    expect(document.body.textContent).not.toContain('√(');
    expect(document.body.textContent).toContain(`x / C = ${formatScientific(xOf(p), 3)} / `);
  });

  it('prints x after a second wrong try and goes on to pH', () => {
    const p = openPractice();
    checkX(WRONG);
    press('Reyna aftur');
    checkX(WRONG);
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain(`Rétt svar: x = ${formatScientific(xOf(p), 3)} M.`);
    // The working comes with a printed x.
    expect(document.body.textContent).toContain('x = √(Ka · C) = √(');
    expect(button('Reyna aftur')).toBeNull();
    expect(screen.getByText(/Skref 3 af 3/)).toBeTruthy();
    expect(field(PH_FIELD).disabled).toBe(false);
  });

  it('does not spend a try on an empty or unreadable entry', () => {
    openPractice();
    press('Athuga');
    expect(entryAlert()).toMatch(/Sláðu x inn/);
    checkX('abc');
    expect(entryAlert()).toMatch(/er ekki hægt að lesa sem tölu/);
    checkX('0');
    expect(entryAlert()).toMatch(/stærra en núll/);
    expect(panels()).toBe(0);
    // Both tries are still there: wrong, again, wrong, and only then the answer.
    checkX(WRONG);
    expect(button('Reyna aftur')).toBeTruthy();
    press('Reyna aftur');
    checkX(WRONG);
    expect(panelText()).toContain('Rétt svar: x =');
  });
});

describe('Part 2, the pH step', () => {
  it('gives a wrong first try the method, Reyna aftur and Næsta', () => {
    const p = openPractice();
    checkX(typed(xOf(p)));
    checkPH(WRONG);
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain(PH_METHOD);
    expect(panelText()).not.toContain(phOf(p));
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeTruthy();
  });

  it('prints pH after a second wrong try, with the worked line', () => {
    const p = openPractice();
    checkX(typed(xOf(p)));
    checkPH(WRONG);
    press('Reyna aftur');
    expect(field(PH_FIELD).value).toBe(WRONG);
    checkPH(WRONG);
    expect(panelText()).toContain(`Rétt svar: pH = ${phOf(p)}.`);
    expect(document.body.textContent).toContain(`) = ${phOf(p)}`);
    expect(button('Reyna aftur')).toBeNull();
  });

  it('shows one verdict panel at a time', () => {
    const p = openPractice();
    checkX(typed(xOf(p)));
    expect(panels()).toBe(1);
    checkPH(phOf(p));
    // x's verdict has become a plain line; the panel is the pH step's.
    expect(panels()).toBe(1);
    expect(panelText()).toContain('Rétt!');
    expect(document.body.textContent).toContain(`= ${formatScientific(xOf(p), 3)} M`);
  });

  it('does not spend a try on an empty or unreadable entry', () => {
    const p = openPractice();
    checkX(typed(xOf(p)));
    press('Athuga');
    expect(entryAlert()).toMatch(/Sláðu pH inn/);
    checkPH('x');
    expect(entryAlert()).toMatch(/er ekki hægt að lesa sem tölu/);
    expect(panels()).toBe(1); // x's verdict, still
    checkPH(WRONG);
    expect(button('Reyna aftur')).toBeTruthy();
  });
});

describe('Part 2, the count', () => {
  it('counts a problem when both numbers were right before either was printed', () => {
    const onResult = vi.fn();
    openPractice(0, onResult);
    // x, pH: whether the problem counts.
    const plays: [Play, Play, boolean][] = [
      ['right', 'right', true],
      ['second', 'right', true],
      ['twice', 'right', false],
      ['right', 'second', true],
      ['right', 'twice', false],
      ['second', 'second', true],
      ['twice', 'twice', false],
    ];
    expect(plays).toHaveLength(PRACTICE_PROBLEMS.length);
    PRACTICE_PROBLEMS.forEach((p, i) => {
      expect(position()).toBe(`${i + 1}/${PRACTICE_PROBLEMS.length}`);
      playPractice(p, plays[i][0], plays[i][1]);
      onward();
    });
    const counted = plays.filter(([, , counts]) => counts).length;
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(counted, PRACTICE_PROBLEMS.length);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('2. pH veikrar sýru');
    expect(document.body.textContent).toContain(`${counted} af ${PRACTICE_PROBLEMS.length} rétt`);
  });

  it.each(['x', 'pH'] as const)(
    'does not count a problem whose %s sum the last hint set out, and says so',
    (step) => {
      const onResult = vi.fn();
      openPractice(0, onResult);
      PRACTICE_PROBLEMS.forEach((p, i) => {
        if (i > 0) return void (playPractice(p), onward());
        if (step === 'pH') checkX(typed(xOf(p)));
        pressHint();
        pressHint();
        // The two before it cost nothing; the third says what it costs before it is opened.
        expect(button('Sýna útreikninginn (svarið telst þá ekki með)')).toBeTruthy();
        pressHint();
        if (step === 'x') checkX(typed(xOf(p)));
        checkPH(phOf(p));
        expect(document.body.textContent).toContain(
          'Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.'
        );
        onward();
      });
      expect(onResult).toHaveBeenCalledWith(PRACTICE_PROBLEMS.length - 1, PRACTICE_PROBLEMS.length);
    }
  );

  it('does not count a problem left with Næsta after a wrong pH', () => {
    const onResult = vi.fn();
    openPractice(0, onResult);
    PRACTICE_PROBLEMS.forEach((p, i) => {
      if (i === 0) {
        checkX(typed(xOf(p)));
        checkPH(WRONG);
      } else playPractice(p);
      onward();
    });
    expect(onResult).toHaveBeenCalledWith(PRACTICE_PROBLEMS.length - 1, PRACTICE_PROBLEMS.length);
  });

  it('starts again at the first problem from Æfa aftur, and leaves from Til baka í valmynd', () => {
    const onBack = vi.fn();
    openPractice(PRACTICE_PROBLEMS.length - 1, () => {}, onBack);
    playPractice(PRACTICE_PROBLEMS[PRACTICE_PROBLEMS.length - 1]);
    expect(button('Næsta')).toBeNull();
    press('Sjá niðurstöður');
    press('Æfa aftur');
    expect(position()).toBe(`1/${PRACTICE_PROBLEMS.length}`);
    expect(field(X_FIELD).value).toBe('');

    PRACTICE_PROBLEMS.forEach((p) => {
      playPractice(p);
      onward();
    });
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('3. Ka, Kb og klofnunarhlutfall', () => {
  it('tells a wrong first try the method, never the answer, and keeps what was typed', () => {
    APPLY_PROBLEMS.forEach((p, i) => {
      openApply(i);
      checkApply(WRONG);
      expect(panelText(), p.id).toContain('Rangt');
      expect(panelText(), p.id).toContain(proseText(p.method));
      expect(panelText(), p.id).not.toContain(proseText(p.answerText));
      expect(panelText(), p.id).not.toContain(proseText(p.explanation));
      expect(button('Reyna aftur'), p.id).toBeTruthy();
      expect(button(i + 1 === APPLY_PROBLEMS.length ? 'Sjá niðurstöður' : 'Næsta')).toBeTruthy();
      press('Reyna aftur');
      expect(field(APPLY_FIELD).value).toBe(WRONG);
      expect(field(APPLY_FIELD).disabled).toBe(false);
      cleanup();
    });
  });

  it('names the mistake when the answer typed is the number that mistake gives', () => {
    APPLY_PROBLEMS.forEach((p, i) => {
      expect(p.slips.length, p.id).toBeGreaterThan(0);
      const slip = p.slips[0];
      openApply(i);
      checkApply(
        slip.mode === 'absolute' ? slip.value.toFixed(3).replace('.', ',') : typed(slip.value, 4)
      );
      expect(panelText(), p.id).toContain('Rangt');
      expect(panelText(), p.id).toContain(proseText(slip.text));
      expect(panelText(), p.id).not.toContain(proseText(p.method));
      cleanup();
    });
  });

  it('prints the answer and the worked line after a second wrong try', () => {
    APPLY_PROBLEMS.forEach((p, i) => {
      openApply(i);
      playApply(p, 'twice');
      expect(panelText(), p.id).toContain(`Rétt svar: ${proseText(p.answerText)}.`);
      expect(document.body.textContent, p.id).toContain(proseText(p.explanation));
      expect(button('Reyna aftur'), p.id).toBeNull();
      // The bar stands by the answer wherever the question is about a solution.
      expect(screen.queryAllByRole('img').length, p.id).toBe(p.solutionK === undefined ? 0 : 1);
      cleanup();
    });
  });

  it('shows the worked line with a right answer, and no reason', () => {
    const p = openApply();
    checkApply(applyAnswer(p));
    expect(panelText()).toContain('Rétt!');
    expect(panelText()).not.toContain('Rétt svar');
    expect(document.body.textContent).toContain(proseText(p.explanation));
  });

  it('does not spend a try on an empty or unreadable entry', () => {
    openApply();
    press('Athuga');
    expect(entryAlert()).toMatch(/Sláðu svarið inn/);
    checkApply('tvö');
    expect(entryAlert()).toMatch(/er ekki hægt að lesa sem tölu/);
    expect(panels()).toBe(0);
    checkApply(WRONG);
    expect(button('Reyna aftur')).toBeTruthy();
  });

  it('counts a right second try, and not an answer that was printed', () => {
    const onResult = vi.fn();
    openApply(0, onResult);
    const plays: Play[] = ['right', 'second', 'twice'];
    APPLY_PROBLEMS.forEach((p, i) => {
      expect(position()).toBe(`${i + 1}/${APPLY_PROBLEMS.length}`);
      playApply(p, plays[i % 3]);
      onward();
    });
    const counted = APPLY_PROBLEMS.filter((_, i) => plays[i % 3] !== 'twice').length;
    expect(onResult).toHaveBeenCalledWith(counted, APPLY_PROBLEMS.length);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '3. Ka, Kb og klofnunarhlutfall'
    );
    expect(document.body.textContent).toContain(`${counted} af ${APPLY_PROBLEMS.length} rétt`);
    press('Æfa aftur');
    expect(position()).toBe(`1/${APPLY_PROBLEMS.length}`);
  });
});

describe('the menu', () => {
  const card = (phase: string) =>
    document.querySelector(`[data-phase-card="${phase}"]`) as HTMLElement;

  it('shows a counted section as N af M rétt, and keeps the best run', () => {
    const { container } = render(<App />);
    const ui = within(container);
    const total = PRACTICE_PROBLEMS.length;

    const run = (wrong: number) => {
      fireEvent.click(card('aefa'));
      PRACTICE_PROBLEMS.forEach((p, i) => {
        playPractice(p, 'right', i < wrong ? 'twice' : 'right');
        onward();
      });
      fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    };

    run(2);
    expect(card('aefa').textContent).toContain(`✓ ${total - 2} af ${total} rétt`);
    run(0);
    expect(card('aefa').textContent).toContain(`✓ ${total} af ${total} rétt`);
    // A worse run afterwards does not take the better one off the card.
    run(3);
    expect(card('aefa').textContent).toContain(`✓ ${total} af ${total} rétt`);
  });

  it('shows Lokið for a section finished before there was a count', () => {
    localStorage.setItem(
      'syrufastinn-progress',
      JSON.stringify({ completed: ['kanna', 'aefa', 'beita'] })
    );
    render(<App />);
    for (const phase of ['kanna', 'aefa', 'beita']) {
      expect(card(phase).textContent, phase).toContain('✓ Lokið');
      expect(card(phase).textContent, phase).not.toMatch(/af \d+ rétt/);
    }
    expect(card('skilja').textContent).not.toContain('✓');
  });

  it('has the game header on the menu only', () => {
    render(<App />);
    expect(document.querySelector('header')).toBeTruthy();
    for (const phase of ['kanna', 'skilja', 'aefa', 'beita']) {
      fireEvent.click(card(phase));
      expect(document.querySelector('header'), phase).toBeNull();
      expect(screen.getAllByRole('heading', { level: 1 }), phase).toHaveLength(1);
      fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
      expect(document.querySelector('header'), phase).toBeTruthy();
    }
  });
});
