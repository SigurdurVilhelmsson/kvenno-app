// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  advanceTo,
  answerAngle,
  answerCount,
  COSTLY_HINT,
  hint,
  isRight,
  next,
  playMolecule,
  POOL,
  retry,
  startLevel2,
  toAngleStep,
  toShapeStep,
  verdict,
} from './play';

/**
 * What Stig 2 tells a student, step by step. Each of these was wrong:
 *
 *  - a wrong count said "Rangt — Sjáðu rétt svar hér að ofan" and showed no
 *    correct count anywhere;
 *  - the count hint derived valence electrons as bonding pairs + 2 × lone
 *    pairs, which told the student carbon in CO₂ has 2;
 *  - a single lone pair was "1 stök pör", and `með` took the accusative;
 *  - the explanation prompt read "hefur ferflötungur lögun";
 *  - XeF₄ said its lone pairs shrink the angle, where the two sit opposite and
 *    the angle stays 90°;
 *  - three Lewis sketches joined a lone pair to the atom with a bond stroke,
 *    so counting strokes gave the wrong number of bonding pairs.
 *
 * The correct counts are printed with the last verdict: a first wrong try gets a
 * second (`second-try.test.tsx`).
 *
 * Queries are scoped to the rendered container (the repo runs vitest with
 * `retry: 2` and no RTL auto-cleanup), and the level is unmounted afterwards.
 */

let unmount: (() => void) | null = null;

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  unmount?.();
  unmount = null;
});

function start() {
  const level = startLevel2();
  unmount = level.unmount;
  return level;
}

const at = (formula: string) => POOL.findIndex((m) => m.formula === formula);

/** Answer the count step wrong twice, so the answer is printed. */
function countWrongTwice(
  ui: ReturnType<typeof start>['ui'],
  container: HTMLElement,
  bonding: number,
  lone: number
) {
  answerCount(ui, container, bonding, lone);
  retry(ui);
  answerCount(ui, container, bonding, lone);
}

describe('the count step', () => {
  it('shows the correct counts once both tries are wrong', () => {
    const { ui, container } = start();
    countWrongTwice(ui, container, 2, 1); // H₂O has 2 lone pairs
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Rétt svar: 2 tengisvæði og 2 stök pör');
    expect(verdict(container)).toContain('Samtals svæði rafeindaþéttleika: 4');
  });

  it('names one lone pair in the singular', () => {
    const { ui, container } = start();
    advanceTo(ui, container, at('NH₃'));
    countWrongTwice(ui, container, 3, 0);
    expect(verdict(container)).toContain('Rétt svar: 3 tengisvæði og 1 stakt par');
  });

  it('asks for bonding domains, which CO₂ has two of, not bonding pairs (decisions item 67)', () => {
    // A double bond is one domain and two pairs, so the key of 2 for CO₂ was
    // wrong for a student who counted the four bonding pairs the field asked for.
    const { ui, container } = start();
    advanceTo(ui, container, at('CO₂'));
    expect(ui.getByLabelText('Tengisvæði')).toBeTruthy();
    expect(ui.getByLabelText('Stök pör')).toBeTruthy();
    expect(container.textContent).not.toMatch(/Bindandi pör/i);
    hint(ui);
    expect(container.textContent).toContain('eintengi, tvítengi eða þrítengi');
    answerCount(ui, container, 2, 0);
    expect(isRight(container)).toBe(true);
  });

  it("gives carbon's real valence electron count for CO₂", () => {
    const { ui, container } = start();
    advanceTo(ui, container, at('CO₂'));
    hint(ui);
    expect(container.textContent).toContain('C hefur 4 gildisrafeindir');
  });

  it('gives the valence electrons of every central atom in the pool', () => {
    const valence: Record<string, number> = {
      'H₂O': 6,
      'NH₃': 5,
      'CH₄': 4,
      'CO₂': 4,
      'BF₃': 3,
      'PCl₅': 5,
      'SF₄': 6,
      'SF₆': 6,
      'XeF₄': 8,
      'ClF₃': 7,
    };
    const { ui, container } = start();
    for (const m of POOL) {
      hint(ui);
      expect(container.textContent, m.formula).toMatch(
        new RegExp(`hefur ${valence[m.formula]} gildisrafeindir`)
      );
      playMolecule(ui, container, m);
    }
  });

  it('offers the hint once: the button goes when the hint is open', () => {
    const { ui } = start();
    hint(ui);
    expect(ui.queryByRole('button', { name: 'Vísbending' })).toBeNull();
  });
});

describe('the geometry step', () => {
  it('declines one lone pair after "með"', () => {
    const { ui, container } = start();
    toShapeStep(ui, container, at('NH₃'));
    expect(container.textContent).toContain('3 tengisvæði + 1 stakt par');
    expect(container.textContent).toContain('Með 1 stöku pari, hvaða');
    hint(ui);
    expect(container.textContent).toContain('Hversu mikil áhrif hefur 1 stakt par?');
  });

  it('declines several lone pairs after "með"', () => {
    const { ui, container } = start();
    toShapeStep(ui, container, 0);
    expect(container.textContent).toContain('Með 2 stökum pörum, hvaða');
  });

  it('names the question for a screen reader as it reads on screen', () => {
    const { ui, container } = start();
    toShapeStep(ui, container, 0);
    expect(
      ui.getByRole('radiogroup', { name: 'Með 2 stökum pörum, hvaða sameindarlögun myndast?' })
    ).toBeTruthy();
  });
});

describe('the angle and explanation steps', () => {
  function atAngleStep(formula: string) {
    const level = start();
    toAngleStep(level.ui, level.container, at(formula));
    return { ...level, m: POOL[at(formula)] };
  }

  /** The hint panel's own text; the Lögunartafla reference below it lists every angle. */
  function hintText(container: HTMLElement): string {
    const label = [...container.querySelectorAll('span')].find(
      (el) => el.textContent === 'Vísbending: '
    );
    return label?.parentElement?.textContent ?? '';
  }

  it('gives the angle hint in two: the angle itself only on a second press (decisions item 71)', () => {
    const { ui, container, m } = atAngleStep('NH₃');
    hint(ui);
    // The first points at the reasoning and prints no angle at all.
    expect(hintText(container)).toContain('Rafeindalögunin er ferflötungur.');
    expect(hintText(container)).toContain('Hvernig breyta stöku pörin þeim?');
    expect(hintText(container)).not.toMatch(/\d/);

    // The second states the angle, so its button says the answer will then not count,
    // before it is pressed (Siggi, 2026-12-24).
    expect(ui.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    expect(ui.getByRole('button', { name: COSTLY_HINT }).getAttribute('data-hint-costs')).toBe(
      'answer'
    );
    hint(ui);
    expect(hintText(container)).toContain('horn nálægt 107°');
    expect(ui.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    expect(ui.queryByRole('button', { name: COSTLY_HINT })).toBeNull();

    answerAngle(ui, container, m.angle);
    expect(isRight(container)).toBe(true);
    expect(verdict(container)).toContain('Tengihornið er 107°.');
  });

  it('says there are no lone pairs in the first hint where there are none', () => {
    const { ui, container } = atAngleStep('CH₄');
    hint(ui);
    expect(hintText(container)).toContain('Hér eru engin stök pör til að breyta þeim.');
    expect(hintText(container)).not.toMatch(/\d/);
  });

  it('asks for the explanation in a sentence that agrees', () => {
    const { ui, container, m } = atAngleStep('CH₄');
    answerAngle(ui, container, m.angle);
    next(ui);
    expect(container.textContent).toContain(
      'Útskýrðu af hverju sameindarlögun CH₄ er ferflötungur:'
    );
  });

  it('keeps the T of T-laga upper-case inside the sentence', () => {
    const { ui, container, m } = atAngleStep('ClF₃');
    answerAngle(ui, container, m.angle);
    next(ui);
    expect(container.textContent).toContain('sameindarlögun ClF₃ er T-laga:');
  });

  it('does not say lone pairs shrink the angle of square-planar XeF₄', () => {
    const { ui, container, m } = atAngleStep('XeF₄');
    answerAngle(ui, container, m.angle);
    expect(verdict(container)).toContain('Tengihornið er 90°.');
    expect(container.textContent).not.toContain('minnka hornið');
  });

  it('still says so for NH₃, where they do', () => {
    const { ui, container, m } = atAngleStep('NH₃');
    answerAngle(ui, container, m.angle);
    expect(container.textContent).toContain('minnka hornið');
  });
});

describe('the Lewis sketch shown before the prediction', () => {
  it('draws one stroke per bonding domain, and none to a lone pair', () => {
    const { ui, container } = start();
    for (const m of POOL) {
      const sketch = container.querySelector('.font-mono.whitespace-pre')?.textContent ?? '';
      const strokes = (sketch.match(/[—\-|/\\=≡]/g) ?? []).length;
      expect(strokes, `${m.formula}:\n${sketch}`).toBe(m.bondingPairs);
      playMolecule(ui, container, m);
    }
  });
});
