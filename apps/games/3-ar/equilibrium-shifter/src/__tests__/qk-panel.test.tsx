import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { QKPanel } from '../components/QKPanel';
import { CONSTANTS, STARTING_MIXTURES } from '../data/constants';
import { equilibria } from '../data/equilibria';
import { applyStress } from '../engine/stress';
import type { Equilibrium, GasMoles, Stress } from '../types';
import { calculateShift } from '../utils/le-chatelier';
import { quotientStory } from '../utils/quotient';

/**
 * The panel `Q borið saman við K`, on every stress the game offers.
 *
 * Two defects shipped in the panels it replaced. The first said Q grew under every rise in
 * pressure, which is right only where the reaction makes gas: a compressed Haber mixture has a
 * smaller Q, which is why it shifts right. The second appeared where a temperature change has no
 * number for K: one panel then said Q < K and the other Q = K, one under the other. So the words,
 * the drawing and the numbers are held to each other here on the whole pool.
 */

afterEach(cleanup);

const byId = (id: number) => equilibria.find((e) => e.id === id)!;
const text = () => document.body.textContent ?? '';

function draw(e: Equilibrium, stress: Stress) {
  const { direction } = calculateShift(e, stress);
  const constant = CONSTANTS[e.id];
  const start = STARTING_MIXTURES[e.id];
  const outcome = constant && start ? applyStress(e, constant, start, stress) : null;
  const { container } = render(
    <QKPanel
      equilibrium={e}
      stress={stress}
      direction={direction}
      constant={constant}
      outcome={outcome}
    />
  );
  return { container, direction, outcome, story: quotientStory(e, stress, direction) };
}

const all = equilibria.flatMap((e) =>
  e.possibleStresses.map((stress) => ({
    label: `${e.id} ${stress.type} ${stress.target ?? ''}`,
    e,
    stress,
  }))
);

const RELATION = { right: 'Q < K', left: 'Q > K', none: 'Q = K' } as const;
const isHeat = (s: Stress) => s.type.endsWith('-temp');

describe('the panel agrees with the shift, for every stress in the game', () => {
  it.each(all)('$label', ({ e, stress }) => {
    const { container, direction, outcome, story } = draw(e, stress);
    const relation = RELATION[direction];

    // The drawing, and the sentence under it.
    expect(container.querySelector('[data-qk-axis]')?.getAttribute('data-qk-axis')).toBe(relation);
    if (direction === 'none') expect(story.conclusion).toMatch(/engin hliðrun verður\.$/);
    else expect(story.conclusion).toMatch(new RegExp(`^Nú er ${relation}\\.`));

    // What the sentence says of Q: it moved, or it did not, and which way.
    if (isHeat(stress) || stress.type === 'add-catalyst' || direction === 'none') {
      expect(story.q).toContain('breytist ekki');
    } else {
      expect(story.q).toMatch(
        direction === 'right'
          ? /svo Q minnkar(?: líka| með því)?\.$/
          : /svo Q stækkar(?: líka| með því)?\.$/
      );
    }
    // K moves with temperature and with nothing else.
    if (isHeat(stress)) {
      expect(story.k).toMatch(direction === 'right' ? /^K stækkar/ : /^K minnkar/);
    } else {
      expect(story.k).toMatch(/^K breytist ekki/);
    }

    // The numbers say the same, wherever there are any.
    if (outcome && !outcome.kUnknown) {
      const { q, kAfter } = outcome;
      const near = Math.abs(q / kAfter - 1) < 1e-9;
      expect(near ? 'Q = K' : q < kAfter ? 'Q < K' : 'Q > K').toBe(relation);
    }

    expect(text()).not.toMatch(/NaN|undefined|∞/);
    // A negative number carries a real minus.
    expect(text()).not.toMatch(/(^|[\s(=])-\d/);
  });
});

describe('Q under a pressure change', () => {
  const deltaN = (g: GasMoles) => g.products - g.reactants;
  const withPressure = equilibria.filter((e) =>
    e.possibleStresses.some((s) => s.type === 'increase-pressure')
  );
  const squeeze: Stress = { type: 'increase-pressure', target: null };

  it('has systems that lose gas, make gas and do neither', () => {
    // Without all three the checks above would pass on a sentence that is always the same.
    for (const sign of [-1, 0, 1]) {
      expect(withPressure.some((e) => Math.sign(deltaN(e.gasMoles)) === sign)).toBe(true);
    }
  });

  it('counts how much each half of the fraction grows', () => {
    draw(byId(11), squeeze);
    // 2NH₃ over N₂ and 3H₂: two moles of gas over four.
    expect(text()).toContain(
      'Teljarinn verður 4 sinnum stærri og nefnarinn 16 sinnum stærri, svo Q minnkar.'
    );
    cleanup();
    draw(byId(1), squeeze);
    expect(text()).toContain(
      'Teljarinn verður 4 sinnum stærri og nefnarinn tvöfalt stærri, svo Q stækkar.'
    );
    cleanup();
    draw(byId(2), squeeze);
    expect(text()).toContain('verða báðir 4 sinnum stærri, svo Q breytist ekki.');
  });
});

describe('the fraction', () => {
  it('is the reaction’s own, and says what it leaves out', () => {
    draw(byId(5), { type: 'remove-product', target: 'CO₂' });
    expect(text()).toContain('Q = [CO₂]');
    expect(text()).toContain('CaCO₃ og CaO eru föst efni og eru því ekki í Q.');
    cleanup();
    draw(byId(9), { type: 'add-reactant', target: 'NH₃' });
    expect(text()).toContain('H₂O er leysirinn og er því ekki í Q.');
    cleanup();
    draw(byId(11), { type: 'add-reactant', target: 'N₂' });
    expect(text()).toContain('Q = [NH₃]² / ([N₂]·[H₂]³)');
    expect(text()).not.toMatch(/ekki í Q\./);
  });
});

describe('the numbers', () => {
  it('names the constant and where it came from, for every system that has one', () => {
    for (const e of equilibria) {
      const constant = CONSTANTS[e.id];
      draw(e, e.possibleStresses[0]);
      if (constant) expect(text(), e.nameIs).toContain(`Heimild: ${constant.source}.`);
      else expect(text(), e.nameIs).not.toContain('Heimild:');
      cleanup();
    }
    draw(byId(11), { type: 'add-reactant', target: 'N₂' });
    expect(text()).toContain('K er hér Kc, jafnvægisfasti reiknaður úr styrk: 0,5 við 400 °C.');
  });

  it('says that a constant was turned round from the source’s', () => {
    draw(byId(1), { type: 'add-catalyst', target: null });
    expect(text()).toContain(
      '2NO₂ ⇌ N₂O₄, Kc = 1,6 × 10², og K hér er 1 deilt með K-gildi hennar.'
    );
  });

  it('settles every row on a number', () => {
    draw(byId(11), { type: 'add-reactant', target: 'N₂' });
    const rows = screen.getAllByRole('row').slice(1);
    // Three substances and Q.
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      const cells = row.querySelectorAll('td');
      expect(cells).toHaveLength(3);
      expect(cells[2].textContent).toMatch(/\d/);
    }
  });

  it('says what the stress did to the mixture, and not what another stress would have done', () => {
    draw(byId(11), { type: 'add-reactant', target: 'N₂' });
    expect(text()).toContain('Hér eykur álagið styrk N₂ um 50 %.');
    cleanup();
    draw(byId(11), { type: 'increase-pressure', target: null });
    expect(text()).toContain('styrkur hverrar gastegundar tvöfaldast.');
    expect(text()).not.toContain('50 %');
  });

  it('shows no table where nothing changes', () => {
    for (const e of equilibria) {
      if (!e.possibleStresses.some((s) => s.type === 'add-catalyst')) continue;
      draw(e, { type: 'add-catalyst', target: null });
      expect(document.querySelector('table'), e.nameIs).toBeNull();
      cleanup();
    }
  });
});

describe('a change of temperature', () => {
  const heat: Stress = { type: 'increase-temp', target: null };

  it('reports the mixture as untouched, every row of it', () => {
    const { outcome } = draw(byId(11), heat);
    // The three substances and Q.
    expect(screen.getAllByText('óbreytt')).toHaveLength(Object.keys(outcome!.before).length + 1);
  });

  it('writes a temperature under zero with a real minus', () => {
    let below = 0;
    for (const e of equilibria) {
      const { outcome } = draw(e, { type: 'decrease-temp', target: null });
      const after = outcome?.temperatureAfterC ?? null;
      if (after !== null && after < 0) {
        expect(text(), e.nameIs).toContain(`í −${Math.abs(after)} °C`);
        below += 1;
      }
      cleanup();
    }
    expect(below).toBeGreaterThan(0);
  });

  it('is marked Ítarefni exactly where a number is put on how far K moved', () => {
    // Siggi's ruling, 2026-12-23: which way heating or cooling shifts an equilibrium is taught;
    // how much K changes is beyond the course.
    let marked = 0;
    for (const { e, stress, label } of all) {
      const { container, outcome } = draw(e, stress);
      const moved = outcome !== null && outcome.kAfter !== outcome.kBefore;
      const marks = container.querySelectorAll('[data-extra-mark]');
      expect(marks, label).toHaveLength(moved ? 1 : 0);
      if (moved) {
        marked += 1;
        expect(isHeat(stress), label).toBe(true);
        // Beside its heading, and read after a comma.
        expect(marks[0].closest('h4')?.textContent).toBe('Hve mikið breytist K?, Ítarefni');
        // The part taught to everyone puts no number on it.
        const axis = container.querySelector('[data-qk-axis]')!.textContent;
        expect(axis, label).not.toMatch(/\d/);
      }
      cleanup();
    }
    expect(marked).toBeGreaterThan(0);
  });

  it('that has no number is not a catalyst: it says K moved and which way', () => {
    // PCl₅'s constant is given without a temperature, so K cannot be moved by a number.
    const { container, outcome } = draw(byId(3), heat);
    expect(outcome!.kUnknown).toBe(true);
    expect(container.querySelector('[data-qk-axis]')?.getAttribute('data-qk-axis')).toBe('Q < K');
    expect(text()).toContain('K stækkar við hitun, því hvarfið er innvermið.');
    expect(text()).toContain('Gögn vantar til að reikna nýja K-gildið');
    expect(document.querySelector('table')).toBeNull();
    cleanup();

    draw(byId(3), { type: 'add-catalyst', target: null });
    expect(text()).toContain('Hvati kemur hvergi fyrir í Q, svo Q breytist ekki.');
    expect(text()).not.toContain('Gögn vantar');
  });
});
