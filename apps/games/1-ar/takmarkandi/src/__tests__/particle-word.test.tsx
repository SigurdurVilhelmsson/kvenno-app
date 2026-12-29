import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { FAR_OFF, TITLES, begin, check, next, options, setup, write } from './play';

setup();

/**
 * Parts 1 and 2 count the particles of a reaction, and they are not all
 * molecules: Mg, Na, K, Ca, Zn and Cu are atoms, and they react to ionic
 * formula units. The game called every one of them a `sameind` — the
 * misconception CURRICULUM_REVIEW.md B7 names, which Mólmassi corrects later.
 *
 * Siggi's ruling, 2026-10-23 (mobile-pass decision 57 (a)): the neutral
 * `eindir` throughout parts 1 and 2, for H₂ and O₂ as well, so one word covers
 * every particle the student counts. Part 3 weighs in grams and is untouched.
 *
 * These play the real levels through their buttons and read what a student
 * reads and what a screen reader says: the text and every aria-label.
 */

/** Everything on screen, plus every accessible name set by aria-label. */
function readable(root: HTMLElement): string {
  const labels = Array.from(root.querySelectorAll('[aria-label]')).map((e) =>
    e.getAttribute('aria-label')
  );
  return [root.textContent ?? '', ...labels].join('\n');
}

function expectNoMolecules(root: HTMLElement, where: string) {
  expect(readable(root), where).not.toMatch(/sameind/i);
}

describe('1. Hvort klárast fyrst?', () => {
  it('calls what it counts eindir, on the teaching page, every question and its verdict', () => {
    const { container } = render(
      <Level1 title={TITLES[1]} onComplete={() => {}} onBack={() => {}} />
    );
    expectNoMolecules(container, 'the teaching page');
    expect(container.textContent).toMatch(/Deildu fjölda einda með stuðlinum/);

    begin();
    for (let q = 0; q < 8; q++) {
      expectNoMolecules(container, `question ${q + 1}`);
      const counted = options().filter((o) => /\d+ eindir/.test(o.textContent ?? ''));
      expect(counted, `question ${q + 1}: two reactants counted in eindir`).toHaveLength(2);
      // Each ball of the picture is named "<formula> eind".
      const balls = Array.from(container.querySelectorAll('[role="img"]'));
      expect(balls.length).toBeGreaterThan(0);
      for (const ball of balls) expect(ball.getAttribute('aria-label')).toMatch(/^\S+ eind$/);

      // The reactant there is less of: wrong where the lesson is, so its reason shows.
      const fewer = [...options()].sort(
        (a, b) =>
          Number(a.textContent!.match(/(\d+) eindir/)![1]) -
          Number(b.textContent!.match(/(\d+) eindir/)![1])
      )[0];
      fireEvent.click(fewer);
      check();
      expectNoMolecules(container, `question ${q + 1}, verdict`);
      next();
    }
    expectNoMolecules(container, 'the result');
  });
});

describe('2. Hve mikið myndast?', () => {
  it('calls what it counts eindir, on every question and both its verdicts', () => {
    const { container } = render(
      <Level2 title={TITLES[2]} onComplete={() => {}} onBack={() => {}} />
    );
    for (let q = 0; q < 8; q++) {
      expectNoMolecules(container, `question ${q + 1}`);
      expect(
        Array.from(container.querySelectorAll('*')).filter((e) =>
          /^Eindir: \d+ \(stuðull: \d+\)$/.test(e.textContent ?? '')
        ).length
      ).toBeGreaterThanOrEqual(2);

      // A wrong answer, so the reason shows.
      write(FAR_OFF);
      check();
      expectNoMolecules(container, `question ${q + 1}, first verdict`);
      // The 1st, 3rd, 5th and 7th ask how often the reaction runs, and their
      // reason is the line that named the particles.
      if (q % 2 === 0)
        expect(container.textContent).toMatch(/Deildu fjölda einda af hvoru hvarfefni/);
      next();
    }
    expectNoMolecules(container, 'the result');
  });
});

describe('the source of parts 1 and 2', () => {
  // A string only some draws reach would slip past the plays above.
  it.each([
    'components/Level1.tsx',
    'components/Level2.tsx',
    'components/Molecule.tsx',
    'utils/slips.ts',
  ])('%s says sameind nowhere', (file) => {
    const source = readFileSync(join(__dirname, '..', file), 'utf8');
    const hits = source
      .split('\n')
      .map((line, i) => `${i + 1}: ${line.trim()}`)
      .filter((line) => /sameind/i.test(line));
    expect(hits).toEqual([]);
  });
});
