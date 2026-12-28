// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LEVEL1_ITEMS, Level1 } from '../components/Level1';
import { Level2, challenges } from '../components/Level2';
import { Level3 } from '../components/Level3';
import {
  buildRight,
  buildWrong,
  challenge2,
  check,
  clearBuild,
  hasRunningScore,
  next,
  otherType,
  pick1,
  pickType,
  result,
  retry,
  setup,
  startLevel1,
  toNameStep,
  typeName,
  verdictText,
} from './play';

setup();

/**
 * What each level counts (`docs/game-ux-standard.md`): no running score while
 * a student practises, and `N af M rétt` at the end, reported as the result
 * screen opens. A right answer counts, also at a second try, except one the
 * game had already printed.
 *
 * These play the real components through their buttons.
 */

describe('1. Grunnreglur', () => {
  function play(rightAt: (i: number) => boolean) {
    const onComplete = vi.fn();
    render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
    startLevel1();
    for (let i = 0; i < LEVEL1_ITEMS; i++) {
      expect(hasRunningScore()).toBe(false);
      pick1(rightAt(i));
      check();
      expect(hasRunningScore()).toBe(false);
      next();
    }
    return onComplete;
  }

  it('is one run of eighteen: eight elements, then ten questions on the rules', () => {
    expect(LEVEL1_ITEMS).toBe(18);
  });

  it('reports every item right on a perfect run, as the result opens', () => {
    const onComplete = play(() => true);
    expect(result()).toBe('18 af 18 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(18, 18);
  });

  it('does not count an item left wrong', () => {
    const onComplete = play((i) => i % 2 === 0);
    expect(result()).toBe('9 af 18 rétt');
    expect(onComplete).toHaveBeenCalledWith(9, 18);
  });
});

describe('2. Frá formúlu til nafns', () => {
  /** `types[i]` wrong type picks before the right one; `nameAt(i)` is what is typed. */
  function play(typeMisses: (i: number) => number, nameRight: (i: number) => boolean) {
    const onComplete = vi.fn();
    render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
    challenges.forEach((challenge, i) => {
      expect(challenge2()).toBe(challenge);
      expect(hasRunningScore()).toBe(false);
      for (let miss = 0; miss < typeMisses(i); miss++) {
        pickType(otherType(challenge.type));
        check();
        retry();
      }
      toNameStep();
      typeName(nameRight(i) ? challenge.correctName : 'Vatn');
      check();
      expect(hasRunningScore()).toBe(false);
      if (!nameRight(i)) {
        // The second try, wrong again: the name is printed and the item is over.
        retry();
        check();
      }
      next();
    });
    return onComplete;
  }

  it('reports every compound right on a perfect run', () => {
    const onComplete = play(
      () => 0,
      () => true
    );
    expect(challenges.length).toBe(12);
    expect(result()).toBe('12 af 12 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(12, 12);
  });

  it('counts the names, and not a wrong one', () => {
    const onComplete = play(
      () => 0,
      (i) => i < 9
    );
    expect(onComplete).toHaveBeenCalledWith(9, 12);
  });

  it('counts a compound whose type was right at the second try, and not at the third', () => {
    // Compounds 0–3 miss the type once, 4–5 twice; every name is right.
    const onComplete = play(
      (i) => (i < 4 ? 1 : i < 6 ? 2 : 0),
      () => true
    );
    expect(onComplete).toHaveBeenCalledWith(10, 12);
  });

  it('says so under a right name that does not count', () => {
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const challenge = challenge2();
    for (let miss = 0; miss < 2; miss++) {
      pickType(otherType(challenge.type));
      check();
      retry();
    }
    toNameStep();
    typeName(challenge.correctName);
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(verdictText()).toContain('Efnið telst ekki með');
  });
});

describe('3. Byggja nöfn', () => {
  it('counts a name built right at the second try, and not one built after it was printed', () => {
    const onComplete = vi.fn();
    render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);

    for (let question = 0; question < 10; question++) {
      expect(hasRunningScore()).toBe(false);
      if (question < 3) {
        // Wrong, then right: the first verdict did not print the name.
        buildWrong();
        check();
        expect(verdictText()).not.toContain('Rétt nafn:');
        retry();
        clearBuild();
      } else if (question < 5) {
        // Wrong twice: the name is printed, and the item is over.
        buildWrong();
        check();
        retry();
        check();
        expect(verdictText()).toContain('Rétt nafn:');
        next();
        continue;
      }
      buildRight();
      check();
      expect(verdictText()).toContain('Rétt!');
      expect(hasRunningScore()).toBe(false);
      next();
    }

    expect(result()).toBe('8 af 10 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(8, 10);
  });
});
