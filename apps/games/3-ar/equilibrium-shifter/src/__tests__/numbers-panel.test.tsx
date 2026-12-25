import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { NumbersPanel } from '../components/NumbersPanel';
import { CONSTANTS, STARTING_MIXTURES } from '../data/constants';
import { equilibria } from '../data/equilibria';
import { applyStress } from '../engine/stress';
import type { Stress } from '../types';

/**
 * The panel has to show what it computed, not a picture of the conclusion.
 *
 * That distinction is the whole reason it exists: `QKComparison` drew two bars
 * whose widths came from the answer, so a student could read the shift
 * direction off it and learn nothing about why.
 */

const byId = (id: number) => equilibria.find((e) => e.id === id)!;

function draw(id: number, stress: Stress) {
  const e = byId(id);
  const outcome = applyStress(e, CONSTANTS[id], STARTING_MIXTURES[id], stress)!;
  render(
    <NumbersPanel
      outcome={outcome}
      constant={CONSTANTS[id]}
      order={[...e.reactants.map((m) => m.formula), ...e.products.map((m) => m.formula)]}
    />
  );
  return outcome;
}

afterEach(cleanup);

describe('the numbers panel', () => {
  it('names where the constant came from', () => {
    draw(11, { type: 'add-reactant', target: 'N₂' });
    expect(screen.getByText(/Efnafræði 2e, kafli 13/)).toBeTruthy();
    expect(screen.getByText(/Kc = 0,5/)).toBeTruthy();
  });

  it('says the mixture moved, for a concentration stress', () => {
    draw(11, { type: 'add-reactant', target: 'N₂' });
    expect(screen.getByText(/Álagið færði Q, ekki K/)).toBeTruthy();
    expect(screen.getByText('Q < K')).toBeTruthy();
  });

  it('says K moved, for a temperature stress', () => {
    const out = draw(11, { type: 'increase-temp', target: null });
    expect(screen.getByText(/Hitabreytingin færði K sjálfan/)).toBeTruthy();
    // And the mixture is reported as untouched, every row of it.
    expect(screen.getAllByText('óbreytt').length).toBe(Object.keys(out.before).length);
  });

  it('writes a temperature under zero, and an exothermic ΔH°, with a real minus', () => {
    let below = 0;
    for (const e of equilibria) {
      if (!CONSTANTS[e.id] || !STARTING_MIXTURES[e.id]) continue;
      const out = draw(e.id, { type: 'decrease-temp', target: null });
      const text = document.body.textContent!;
      expect(text, e.nameIs).not.toMatch(/(^|[\s(=])-\d/);
      if (out.temperatureAfterC !== null && out.temperatureAfterC < 0) {
        expect(text, e.nameIs).toContain(`við −${Math.abs(out.temperatureAfterC)} °C.`);
        below += 1;
      }
      cleanup();
    }
    expect(below).toBeGreaterThan(0);
  });

  it('marks the panel as Ítarefni only where it puts a number on how far K moved', () => {
    // Siggi's ruling, 2026-12-23: which way heating or cooling shifts an equilibrium is
    // taught; how much K changes is beyond the course.
    const mark = () => document.querySelector('[data-extra-mark]');
    const heading = () => screen.getByText(/Tölurnar á bak við hliðrunina/);

    for (const type of ['increase-temp', 'decrease-temp'] as const) {
      const out = draw(11, { type, target: null });
      expect(out.kAfter).not.toBe(out.kBefore);
      expect(mark()?.textContent).toBe('Ítarefni');
      // Beside the heading, read after a comma.
      expect(heading().textContent).toMatch(/Tölurnar á bak við hliðrunina, Ítarefni$/);
      cleanup();
    }

    // A stress that moves Q and leaves K alone is taught, numbers and all.
    draw(11, { type: 'add-reactant', target: 'N₂' });
    expect(mark()).toBeNull();
    cleanup();
    draw(11, { type: 'increase-pressure', target: null });
    expect(mark()).toBeNull();
    cleanup();

    // A temperature change the panel has no number for shows none, so it has no mark.
    const unknown = draw(3, { type: 'increase-temp', target: null });
    expect(unknown.kUnknown).toBe(true);
    expect(mark()).toBeNull();
    cleanup();
    draw(3, { type: 'add-catalyst', target: null });
    expect(mark()).toBeNull();
  });

  it('marks every temperature stress that moves K, in every shipped system, and no other', () => {
    let marked = 0;
    for (const e of equilibria) {
      const constant = CONSTANTS[e.id];
      const start = STARTING_MIXTURES[e.id];
      if (!constant || !start) continue;
      for (const stress of e.possibleStresses) {
        const outcome = applyStress(e, constant, start, stress);
        if (!outcome) continue;
        const { container } = render(
          <NumbersPanel
            outcome={outcome}
            constant={constant}
            order={[...e.reactants.map((m) => m.formula), ...e.products.map((m) => m.formula)]}
          />
        );
        const moved = outcome.kAfter !== outcome.kBefore;
        if (moved) {
          expect(stress.type, `${e.id}`).toMatch(/-temp$/);
          marked++;
        }
        expect(
          container.querySelectorAll('[data-extra-mark]').length,
          `${e.id} ${stress.type}`
        ).toBe(moved ? 1 : 0);
        cleanup();
      }
    }
    expect(marked).toBeGreaterThan(0);
  });

  it('distinguishes an unmeasurable temperature change from an inert one', () => {
    draw(3, { type: 'increase-temp', target: null });
    expect(screen.getByText(/Hún er ekki núll; hún er ómæld/)).toBeTruthy();
    cleanup();
    draw(3, { type: 'add-catalyst', target: null });
    expect(screen.getByText(/Hvorugt hreyfðist/)).toBeTruthy();
  });

  it('shows a settled new equilibrium rather than a dash', () => {
    draw(11, { type: 'add-reactant', target: 'N₂' });
    // Four species, each with a before / after-stress / new-equilibrium cell;
    // none of the new-equilibrium cells may be the "could not solve" dash.
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.length).toBe(3);
    for (const row of rows) {
      const cells = row.querySelectorAll('td');
      expect(cells[3].textContent).not.toBe('—');
    }
  });

  it('renders every shipped system and stress without throwing', () => {
    let drawn = 0;
    for (const e of equilibria) {
      const constant = CONSTANTS[e.id];
      const start = STARTING_MIXTURES[e.id];
      if (!constant || !start) continue;
      for (const stress of e.possibleStresses) {
        const outcome = applyStress(e, constant, start, stress);
        if (!outcome) continue;
        render(
          <NumbersPanel
            outcome={outcome}
            constant={constant}
            order={[...e.reactants.map((m) => m.formula), ...e.products.map((m) => m.formula)]}
          />
        );
        // Nothing may render as NaN — the failure mode a log scale invites.
        expect(document.body.textContent, `${e.id} ${stress.type}`).not.toMatch(/NaN/);
        cleanup();
        drawn += 1;
      }
    }
    expect(drawn).toBeGreaterThan(80);
  });
});
