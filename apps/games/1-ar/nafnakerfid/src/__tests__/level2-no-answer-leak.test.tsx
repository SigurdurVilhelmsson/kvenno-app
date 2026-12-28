// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Level2, TYPE_CHECKS, challenges, supportLadder } from '../components/Level2';
import { TYPE_PATTERNS, typeNames } from '../data/challenges';
import {
  challenge2,
  check,
  next,
  onward,
  otherType,
  pickType,
  retry,
  setup,
  typeName,
  verdictText,
} from './play';

setup();

/**
 * B14: part 2 printed the finished name twice before asking for it — once at
 * the end of step 2's worked breakdown, and again in a box labelled "Mundu:"
 * directly above the input. All twelve items. It was a typing exercise.
 *
 * The name may only appear once it is out: after a right answer, or a second
 * wrong one. A wrong first try is told what is wrong, not the name
 * (`docs/game-ux-standard.md`), and a wrong type is never told the type.
 */

/** Text of everything on screen. */
const screenText = () => document.body.textContent ?? '';

describe('Nafnakerfið part 2 does not print the name it asks for', () => {
  it('never shows the answer before it is out', () => {
    render(<Level2 onComplete={() => {}} onBack={() => {}} />);

    for (const { correctName: name, type } of challenges) {
      // Step 1: a wrong type first. The verdict asks about the type chosen and
      // does not name the right one.
      expect(screenText()).not.toContain(name);
      const wrong = otherType(type);
      pickType(wrong);
      check();
      expect(verdictText()).toContain(TYPE_CHECKS[wrong]);
      expect(verdictText()).not.toContain(typeNames[type].name);
      expect(screenText()).not.toContain(name);
      retry();
      pickType(type);
      check();

      // Step 2: the worked breakdown.
      expect(
        screenText(),
        `"${name}" was on screen during step 2, before the student answered`
      ).not.toContain(name);
      onward();

      // Step 3: the input. This is where "Mundu:" used to print it.
      expect(
        screenText(),
        `"${name}" was on screen during step 3, above the input asking for it`
      ).not.toContain(name);

      // A wrong first try: still no name.
      typeName('rangt svar');
      check();
      expect(verdictText()).toContain('Rangt');
      expect(screenText(), `"${name}" was printed at the first wrong try`).not.toContain(name);

      // A second wrong try: the name must appear now, and not before.
      retry();
      check();
      expect(verdictText()).toContain(`Rétt nafn: ${name}`);
      next();
    }
  });

  it('withdraws the worked support as each type is revisited', () => {
    // The first item of a type is worked in full, the second blanks the
    // transformations, and any later one gives only the pattern.
    expect(
      supportLadder([
        { type: 'ionic-simple' },
        { type: 'ionic-simple' },
        { type: 'molecular' },
        { type: 'ionic-simple' },
        { type: 'molecular' },
      ])
    ).toEqual(['full', 'partial', 'full', 'none', 'partial']);
  });

  it('fades all four types across the twelve shipped items', () => {
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);

    let partsShown = 0;
    for (let i = 0; i < challenges.length; i++) {
      pickType(challenge2().type);
      check();

      // Step 2 always names what to do next, whatever the support level.
      expect(screenText()).toContain('Settu nafnið saman í huganum.');
      expect(screenText()).toContain(`Reglan: ${TYPE_PATTERNS[challenge2().type]}`);
      if (document.querySelector('[data-worked-part]')) partsShown++;
      onward();

      typeName(challenge2().correctName);
      check();
      next();
    }

    // Four types, each worked in full once and faded once: eight items keep the
    // parts, four are down to the pattern alone.
    expect(partsShown).toBe(8);
  });
});
