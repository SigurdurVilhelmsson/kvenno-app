// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseFormula } from '@shared/utils';

import {
  DESCRIPTION_ITEMS,
  FromDescription,
  chipsFor,
  equationText,
  judgePick,
} from '../components/FromDescription';
import { DESCRIBED_REACTIONS, label, type Species } from '../data/descriptions';
import { checkBalance } from '../utils/balanceChecker';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

/**
 * "Frá lýsingu til jöfnu", year-1 plan item 17: the book's word problems
 * (ch04/m68709) with states. The data's coefficients are held to the atoms,
 * every description names each state it asks for, and a run can be played
 * through the real buttons.
 */

const atoms = (s: Species) => s.elements;
const asMolecules = (list: Species[]) =>
  list.map((s) => ({ formula: s.formula, elements: atoms(s), coefficient: s.coefficient }));

describe('the described reactions', () => {
  it('are balanced, in lowest terms, and within the steppers', () => {
    for (const r of DESCRIBED_REACTIONS) {
      const result = checkBalance(
        asMolecules(r.reactants),
        asMolecules(r.products),
        r.reactants.map((s) => s.coefficient),
        r.products.map((s) => s.coefficient)
      );
      expect(result.isBalanced && result.isReduced, r.id).toBe(true);
      for (const s of [...r.reactants, ...r.products]) expect(s.coefficient).toBeLessThanOrEqual(9);
    }
  });

  it('write out the atoms each formula holds', () => {
    for (const r of DESCRIBED_REACTIONS) {
      for (const s of [...r.reactants, ...r.products]) {
        if (s.formula.includes('(')) continue;
        const parsed: Record<string, number> = {};
        for (const e of parseFormula(s.formula))
          parsed[e.symbol] = (parsed[e.symbol] ?? 0) + e.count;
        expect(s.elements, `${r.id}: ${s.formula}`).toEqual(parsed);
      }
    }
  });

  it('say each state they ask for, in words', () => {
    const words = {
      s: /fast|bráð/i,
      l: /fljótandi|bráð|vatn\b/i,
      g: /gas|gufu/i,
      aq: /vatnslausn/i,
    };
    for (const r of DESCRIBED_REACTIONS) {
      for (const s of [...r.reactants, ...r.products]) {
        expect(r.description, `${r.id}: ${label(s.formula, s.state)}`).toMatch(words[s.state]);
      }
    }
  });

  it('offer each right substance beside its likeliest wrong state and a decoy formula', () => {
    for (const r of DESCRIBED_REACTIONS) {
      const all = [...chipsFor(r, 'reactants'), ...chipsFor(r, 'products')];
      for (const s of [...r.reactants, ...r.products])
        expect(all).toContain(label(s.formula, s.state));
      for (const d of r.decoys) expect(all).toContain(label(d.formula, d.state));
    }
  });
});

describe('judging the picked substances', () => {
  const r = DESCRIBED_REACTIONS.find((x) => x.id === 'na-vatn')!;
  const set = (...labels: string[]) => new Set(labels);

  it('passes the right set and names a wrong state by formula alone', () => {
    const reactants = set('Na(s)', 'H₂O(l)');
    expect(judgePick(r, { reactants, products: set('NaOH(aq)', 'H₂(g)') })).toBeNull();
    const wrongState = judgePick(r, { reactants, products: set('NaOH(s)', 'H₂(g)') })!;
    expect(wrongState).toMatch(/hamur NaOH/);
    expect(wrongState).not.toMatch(/\(aq\)/);
    expect(judgePick(r, { reactants, products: set('Na₂O(s)', 'H₂(g)') })).toMatch(
      /passa ekki .*formúla á ekki við/
    );
  });

  it('names what is wrong with the pick: two states at once, or a substance missing', () => {
    const reactants = set('Na(s)', 'H₂O(l)');
    const twice = judgePick(r, { reactants, products: set('NaOH(s)', 'NaOH(aq)', 'H₂(g)') })!;
    expect(twice).toMatch(/þú valdir NaOH í tvenns konar ham/);
    expect(twice).not.toMatch(/\((s|aq)\)/);
    // Each such substance is named: one left out would read as right.
    const both = judgePick(r, {
      reactants,
      products: set('NaOH(s)', 'NaOH(aq)', 'H₂(g)', 'H₂(aq)'),
    });
    expect(both).toMatch(/þú valdir bæði NaOH og H₂ í tvenns konar ham/);
    const missing = judgePick(r, { reactants, products: set('NaOH(aq)') })!;
    expect(missing).toMatch(/þig vantar efni/);
    expect(missing).not.toContain('H₂');
  });

  it('prints the balanced equation with its states', () => {
    expect(equationText(r)).toBe('2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)');
  });
});

describe('the screen', () => {
  it('can be played to a perfect count', () => {
    const onComplete = vi.fn();
    render(<FromDescription onComplete={onComplete} onBack={vi.fn()} />);
    for (let q = 0; q < DESCRIPTION_ITEMS; q++) {
      const text = document.querySelector('[data-item-start] p')!.textContent;
      const r = DESCRIBED_REACTIONS.find((x) => x.description === text)!;
      for (const [side, heading] of [
        ['reactants', 'Hvarfefni (vinstra megin)'],
        ['products', 'Myndefni (hægra megin)'],
      ] as const) {
        const group = screen.getByRole('group', { name: heading });
        for (const s of r[side])
          fireEvent.click(within(group).getByRole('button', { name: label(s.formula, s.state) }));
      }
      fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
      for (const s of [...r.reactants, ...r.products]) {
        const up = screen.getByRole('button', {
          name: `Hækka stuðul ${label(s.formula, s.state)}`,
        });
        for (let i = 1; i < s.coefficient; i++) fireEvent.click(up);
      }
      fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
      expect(screen.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain(
        equationText(r)
      );
      fireEvent.click(screen.getByRole('button', { name: /^Næsta$|Sjá niðurstöður/ }));
    }
    expect(onComplete).toHaveBeenCalledWith(DESCRIPTION_ITEMS, DESCRIPTION_ITEMS);
  });
});

/**
 * Each step has one second try, as every practice loop has
 * (docs/game-ux-standard.md). These play the first item several ways and the
 * rest right, and read the count the run reports.
 */
describe('the second try', () => {
  afterEach(() => {
    cleanup();
  });

  const current = () => {
    const text = document.querySelector('[data-item-start] p')!.textContent;
    return DESCRIBED_REACTIONS.find((x) => x.description === text)!;
  };
  const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent ?? '';

  function pickRight(r = current()) {
    for (const [side, heading] of [
      ['reactants', 'Hvarfefni (vinstra megin)'],
      ['products', 'Myndefni (hægra megin)'],
    ] as const) {
      const group = screen.getByRole('group', { name: heading });
      for (const s of r[side])
        fireEvent.click(within(group).getByRole('button', { name: label(s.formula, s.state) }));
    }
    press('Athuga');
  }

  /** One wrong pick: the reactants' chips chosen on the products' side too few. */
  function pickWrong() {
    const r = current();
    const group = (heading: string) => screen.getByRole('group', { name: heading });
    const first = r.reactants[0];
    fireEvent.click(
      within(group('Hvarfefni (vinstra megin)')).getByRole('button', {
        name: label(first.formula, first.state),
      })
    );
    const decoy = chipsFor(r, 'products').find(
      (chip) => !r.products.some((s) => label(s.formula, s.state) === chip)
    )!;
    fireEvent.click(within(group('Myndefni (hægra megin)')).getByRole('button', { name: decoy }));
    press('Athuga');
    expect(verdict()).toMatch(/Rangt/);
    press('Reyna aftur');
    // Clear what was picked, so the right set can be chosen cleanly.
    for (const pressed of screen.getAllByRole('button', { pressed: true }))
      fireEvent.click(pressed);
  }

  function balanceRight(r = current()) {
    for (const s of [...r.reactants, ...r.products]) {
      const up = screen.getByRole('button', { name: `Hækka stuðul ${label(s.formula, s.state)}` });
      const spin = screen.getByRole('spinbutton', { name: `Stuðull ${label(s.formula, s.state)}` });
      while (Number(spin.getAttribute('aria-valuenow')) < s.coefficient) fireEvent.click(up);
    }
    press('Athuga');
  }

  /** A wrong set of coefficients: the first one a step too high. */
  function balanceWrong(r = current()) {
    const s = r.reactants[0];
    const name = label(s.formula, s.state);
    const spin = screen.getByRole('spinbutton', { name: `Stuðull ${name}` });
    const up = screen.getByRole('button', { name: `Hækka stuðul ${name}` });
    while (Number(spin.getAttribute('aria-valuenow')) <= s.coefficient) fireEvent.click(up);
    press('Athuga');
  }

  function finishRest() {
    for (let q = 1; q < DESCRIPTION_ITEMS; q++) {
      pickRight();
      balanceRight();
      press(/^Næsta$|Sjá niðurstöður/);
    }
  }

  it('keeps the equation back after a first wrong set of coefficients, and counts a right second try', () => {
    const onComplete = vi.fn();
    render(<FromDescription onComplete={onComplete} onBack={vi.fn()} />);
    const r = current();
    pickRight(r);
    balanceWrong(r);
    expect(verdict()).toMatch(/Rangt/);
    expect(verdict()).not.toContain('Rétt jafna');
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    press('Reyna aftur');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    // The second try starts from the student's own coefficients.
    const first = r.reactants[0];
    expect(
      Number(
        screen
          .getByRole('spinbutton', { name: `Stuðull ${label(first.formula, first.state)}` })
          .getAttribute('aria-valuenow')
      )
    ).toBe(first.coefficient + 1);
    fireEvent.click(
      screen.getByRole('button', { name: `Lækka stuðul ${label(first.formula, first.state)}` })
    );
    balanceRight(r);
    expect(verdict()).toMatch(/Rétt!/);
    press('Næsta');
    finishRest();
    expect(onComplete).toHaveBeenCalledWith(DESCRIPTION_ITEMS, DESCRIPTION_ITEMS);
  });

  it('prints the equation after a second wrong set, offers only Næsta and does not count', () => {
    const onComplete = vi.fn();
    render(<FromDescription onComplete={onComplete} onBack={vi.fn()} />);
    const r = current();
    pickRight(r);
    balanceWrong(r);
    press('Reyna aftur');
    press('Athuga');
    expect(verdict()).toContain(`Rétt jafna: ${equationText(r)}`);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    press('Næsta');
    finishRest();
    expect(onComplete).toHaveBeenCalledWith(DESCRIPTION_ITEMS - 1, DESCRIPTION_ITEMS);
  });

  it('counts the substances right on the second try, and not on the third', () => {
    for (const [wrongPicks, counted] of [
      [1, true],
      [2, false],
    ] as const) {
      const onComplete = vi.fn();
      render(<FromDescription onComplete={onComplete} onBack={vi.fn()} />);
      for (let i = 0; i < wrongPicks; i++) pickWrong();
      pickRight();
      balanceRight();
      press('Næsta');
      finishRest();
      expect(onComplete).toHaveBeenCalledWith(
        counted ? DESCRIPTION_ITEMS : DESCRIPTION_ITEMS - 1,
        DESCRIPTION_ITEMS
      );
      cleanup();
    }
  });
});
