// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { FEWER_IS_NOT_LIMITING } from '../utils/slips';
import {
  TITLES,
  answer1,
  begin,
  button,
  check,
  hasRunningScore,
  limitingSide1,
  next,
  options,
  position,
  press,
  result,
  setup,
  sides1,
  verdict,
  verdictText,
} from './play';

setup();

/**
 * Part 1 on the practice loop of `docs/game-ux-standard.md`: a teaching page
 * that ends `Byrja`, eight questions with two options each, `N af 8 rétt`.
 *
 * Two options have no second try, so a wrong pick prints the answer and the
 * reason at once. And a count has to come from reading the question: which
 * side is right is not predictable, and 2–3 questions a run have the more
 * numerous reactant run out first, the case the level's own reason is about.
 */

function start(onComplete = vi.fn()) {
  render(<Level1 title={TITLES[1]} onComplete={onComplete} onBack={vi.fn()} />);
  begin();
  return onComplete;
}

/** Plays a whole run right; returns which side was right each time, and what was asked. */
function playRight(): { sides: string; asked: string[] } {
  let sides = '';
  const asked: string[] = [];
  for (let q = 0; q < 8; q++) {
    sides += limitingSide1();
    asked.push(JSON.stringify(sides1()));
    answer1(true);
  }
  return { sides, asked };
}

describe('the teaching page', () => {
  it('comes first, names the section in its bar and ends on Byrja', () => {
    const { container } = render(
      <Level1 title={TITLES[1]} onComplete={vi.fn()} onBack={vi.fn()} />
    );
    expect(container.querySelector('h1')?.textContent).toBe(TITLES[1]);
    expect(container.textContent).toContain('Deildu fjölda einda með stuðlinum');
    expect(options.bind(null)).toThrow();
    expect(button('Byrja')).not.toBeNull();
    begin();
    expect(options()).toHaveLength(2);
  });
});

describe('a question', () => {
  it('asks before it tells: nothing is checked until an option is picked', () => {
    start();
    expect(button('Athuga')).toHaveProperty('disabled', true);
    expect(verdict()).toBeNull();
    fireEvent.click(options()[0]);
    // A pick is only a pick.
    expect(verdict()).toBeNull();
    expect(button('Athuga')).toHaveProperty('disabled', false);
  });

  it('a right pick is told why, with both divisions', () => {
    start();
    const [left, right] = sides1();
    const side = limitingSide1();
    fireEvent.click(options()[side]);
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(verdictText()).toContain(
      `${left.formula}: ${left.count} ÷ ${left.coeff} = ${left.count / left.coeff} skipti.`
    );
    expect(verdictText()).toContain(
      `${right.formula}: ${right.count} ÷ ${right.coeff} = ${right.count / right.coeff} skipti.`
    );
    expect(verdictText()).toContain(`${[left, right][side].formula} klárast fyrst.`);
  });

  it('a wrong pick gets the answer at once and no second try', () => {
    start();
    const sides = sides1();
    const side = limitingSide1();
    fireEvent.click(options()[1 - side]);
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(`Rétt svar: ${sides[side].formula}.`);
    expect(button('Reyna aftur')).toBeNull();
    expect(button('Næsta')).not.toBeNull();
    // The options are closed while the verdict stands.
    for (const option of options()) expect(option).toHaveProperty('disabled', true);
  });

  it('tells the student who picked the reactant there is less of that the count is not it', () => {
    start();
    let told = 0;
    for (let q = 0; q < 8; q++) {
      const sides = sides1();
      const side = limitingSide1();
      const wrong = sides[1 - side];
      fireEvent.click(options()[1 - side]);
      check();
      if (wrong.count < sides[side].count) {
        expect(verdictText()).toContain(FEWER_IS_NOT_LIMITING);
        told++;
      } else {
        expect(verdictText()).not.toContain(FEWER_IS_NOT_LIMITING);
      }
      next();
    }
    // 2–3 questions a run are that case.
    expect(told).toBeGreaterThanOrEqual(2);
  });

  it('shows where the run is, and no score', () => {
    start();
    expect(position()).toBe('1/8');
    expect(hasRunningScore()).toBe(false);
    answer1(true);
    expect(position()).toBe('2/8');
    expect(hasRunningScore()).toBe(false);
  });
});

describe('a run', () => {
  it('does not put the answer on a predictable side', () => {
    // It alternated left, right, left, … on every run, so "alternate" scored
    // the level in full without reading a question (CURRICULUM_REVIEW.md:198).
    const patterns = new Set<string>();
    for (let run = 0; run < 12; run++) {
      const { unmount } = render(
        <Level1 title={TITLES[1]} onComplete={vi.fn()} onBack={vi.fn()} />
      );
      begin();
      const { sides } = playRight();
      // Both sides, equally often: a run that was all one side would leak too.
      expect(sides.split('').filter((s) => s === '0')).toHaveLength(4);
      patterns.add(sides);
      unmount();
    }
    expect(patterns.size, `the same sides every run: ${[...patterns]}`).toBeGreaterThan(1);
  });

  it('poses the case its own reason is about: the more numerous reactant runs out first', () => {
    // Every item once had the limiting reactant fewer or tied in particles
    // (decision 55 (a)). Now 2–3 items a run are like 6 H₂ against 4 O₂.
    for (let run = 0; run < 12; run++) {
      const { unmount } = render(
        <Level1 title={TITLES[1]} onComplete={vi.fn()} onBack={vi.fn()} />
      );
      begin();
      let moreNumerousLimiting = 0;
      for (let q = 0; q < 8; q++) {
        const sides = sides1();
        const side = limitingSide1();
        if (sides[side].count > sides[1 - side].count) moreNumerousLimiting++;
        answer1(true);
      }
      expect(moreNumerousLimiting).toBeGreaterThanOrEqual(2);
      expect(moreNumerousLimiting).toBeLessThanOrEqual(3);
      unmount();
    }
  });

  it('ends on "N af 8 rétt" and reports the count as the result opens', () => {
    const onComplete = start();
    for (let q = 0; q < 8; q++) {
      expect(onComplete).not.toHaveBeenCalled();
      answer1(q >= 3);
    }
    expect(result()).toBe('5 af 8 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(5, 8);
  });

  it('draws a new set on Æfa aftur, and opens on the questions', () => {
    const onComplete = start();
    const first = playRight().asked;
    press('Æfa aftur');
    expect(result()).toBeNull();
    expect(position()).toBe('1/8');
    const second = playRight().asked;
    expect(second, 'the replay posed the questions whose answers were just shown').not.toEqual(
      first
    );
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('goes back to the menu from the result', () => {
    const onBack = vi.fn();
    render(<Level1 title={TITLES[1]} onComplete={vi.fn()} onBack={onBack} />);
    begin();
    playRight();
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
