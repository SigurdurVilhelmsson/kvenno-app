// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level } from '../components/Level';
import { LEVEL1_CONFIG, LEVEL2_CONFIG } from '../components/levelConfigs';
import { REACTIONS, type Reaction } from '../data/reactions';
import { writeEquation } from '../utils/balanceWords';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * The practice loop every game shares (docs/game-ux-standard.md): the first
 * wrong verdict says what is wrong and keeps the answer back, `Reyna aftur`
 * returns the student to their own coefficients, a right answer on the second
 * try counts, and a second wrong answer prints the answer and does not count.
 *
 * Until December 2026 each equation was answered once and the answer was
 * printed with the first "Rangt".
 */

clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = () => {};
  window.scrollBy = () => {};
});

afterEach(() => {
  cleanup();
});

const MEDIUM = REACTIONS.filter((r) => r.difficulty === 'medium');

function currentReaction(pool: Reaction[]): Reaction {
  const formulas = screen
    .getAllByRole('spinbutton')
    .map((el) => el.getAttribute('aria-label')!.replace(/^Stuðull /, ''));
  const match = pool.find(
    (r) => [...r.reactants, ...r.products].map((m) => m.formula).join('|') === formulas.join('|')
  );
  if (!match) throw new Error(`no reaction matches ${formulas.join(', ')}`);
  return match;
}

const answerOf = (r: Reaction) => [...r.reactants, ...r.products].map((m) => m.coefficient);
const shown = () =>
  screen.getAllByRole('spinbutton').map((el) => Number(el.getAttribute('aria-valuenow')));

/** Move every coefficient to `targets` through the stepper buttons. */
function stepTo(targets: number[]) {
  const up = screen.getAllByRole('button', { name: /^Hækka stuðul/ });
  const down = screen.getAllByRole('button', { name: /^Lækka stuðul/ });
  targets.forEach((target, i) => {
    while (shown()[i] < target) fireEvent.click(up[i]);
    while (shown()[i] > target) fireEvent.click(down[i]);
  });
}

/** A set of coefficients that is certainly wrong: the answer with its first number one higher. */
function wrongFor(r: Reaction): number[] {
  const wrong = answerOf(r);
  wrong[0] += 1;
  return wrong;
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent ?? '';

/** Answer the equation on screen correctly and leave it. */
function answerRight(pool: Reaction[]) {
  stepTo(answerOf(currentReaction(pool)));
  press('Athuga');
  expect(verdict()).toMatch(/Rétt!.*Efnajafnan er stillt/);
  press(/^Næsta$|Sjá niðurstöður/);
}

describe('the first wrong verdict', () => {
  it('says what is wrong, keeps the answer back and offers a second try', () => {
    render(<Level config={LEVEL2_CONFIG} onBack={() => {}} onComplete={() => {}} />);
    const reaction = currentReaction(MEDIUM);
    stepTo(wrongFor(reaction));
    press('Athuga');

    expect(verdict()).toMatch(/Rangt/);
    // The panel says the verdict once; the reason under it does not repeat it.
    expect(verdict().match(/Rangt|Ekki rétt/g)).toHaveLength(1);
    expect(verdict()).not.toMatch(/Rétt jafna/);
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('returns to the same coefficients, with focus on the equation', () => {
    render(<Level config={LEVEL2_CONFIG} onBack={() => {}} onComplete={() => {}} />);
    const wrong = wrongFor(currentReaction(MEDIUM));
    stepTo(wrong);
    press('Athuga');
    press('Reyna aftur');

    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();
    expect(shown()).toEqual(wrong);
    expect(document.activeElement?.hasAttribute('data-item-start')).toBe(true);
  });
});

describe('the second try', () => {
  it('counts when it is right', () => {
    const onComplete = vi.fn();
    render(<Level config={LEVEL2_CONFIG} onBack={() => {}} onComplete={onComplete} />);

    const first = currentReaction(MEDIUM);
    stepTo(wrongFor(first));
    press('Athuga');
    press('Reyna aftur');
    answerRight(MEDIUM);
    for (let i = 1; i < MEDIUM.length; i++) answerRight(MEDIUM);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(MEDIUM.length, MEDIUM.length);
    expect(document.querySelector('[data-result]')?.textContent).toBe(
      `${MEDIUM.length} af ${MEDIUM.length} rétt`
    );
  });

  it('prints the answer when it is wrong too, offers only Næsta and does not count', () => {
    const onComplete = vi.fn();
    render(<Level config={LEVEL2_CONFIG} onBack={() => {}} onComplete={onComplete} />);

    const first = currentReaction(MEDIUM);
    stepTo(wrongFor(first));
    press('Athuga');
    press('Reyna aftur');
    press('Athuga');

    expect(verdict()).toContain(`Rétt jafna: ${writeEquation(first.reactants, first.products)}`);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    press('Næsta');
    for (let i = 1; i < MEDIUM.length; i++) answerRight(MEDIUM);

    expect(onComplete).toHaveBeenCalledWith(MEDIUM.length - 1, MEDIUM.length);
  });
});

describe('the result screen', () => {
  it('has the two standard buttons, and Æfa aftur starts a new run at 1', () => {
    const onBack = vi.fn();
    render(<Level config={LEVEL2_CONFIG} onBack={onBack} onComplete={() => {}} />);
    for (let i = 0; i < MEDIUM.length; i++) answerRight(MEDIUM);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(LEVEL2_CONFIG.title);
    press('Æfa aftur');
    expect(screen.getByText(`1/${MEDIUM.length}`)).toBeTruthy();
    expect(shown().every((c) => c === 1)).toBe(true);

    for (let i = 0; i < MEDIUM.length; i++) answerRight(MEDIUM);
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('the molecule tray', () => {
  it('is drawn in Stig 1 only, and follows the coefficients', () => {
    render(<Level config={LEVEL1_CONFIG} onBack={() => {}} onComplete={() => {}} />);
    press('Byrja');
    const easy = REACTIONS.filter((r) => r.difficulty === 'easy');
    const reaction = currentReaction(easy);
    const units = () => document.querySelectorAll('[data-molecule-tray] [data-unit]').length;

    // One unit of each substance to begin with.
    expect(units()).toBe(reaction.reactants.length + reaction.products.length);
    fireEvent.click(screen.getAllByRole('button', { name: /^Hækka stuðul/ })[0]);
    // A whole unit arrives, and the picture says so to a screen reader.
    expect(units()).toBe(reaction.reactants.length + reaction.products.length + 1);
    expect(
      screen.getByRole('img', { name: /Líkan af efnajöfnunni/ }).getAttribute('aria-label')
    ).toContain(`Vinstra megin: 2 ${reaction.reactants[0].formula}`);
  });

  it('is not drawn in Stig 2', () => {
    render(<Level config={LEVEL2_CONFIG} onBack={() => {}} onComplete={() => {}} />);
    expect(document.querySelector('[data-molecule-tray]')).toBeNull();
  });
});
