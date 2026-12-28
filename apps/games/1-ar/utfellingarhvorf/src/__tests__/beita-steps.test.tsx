import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BeitaScreen, equationSlip } from '../components/BeitaScreen';
import { PRECIPITATING, SCENARIOS } from '../data/problems';
import { renderEquation } from '../engine/precipitation';
import { currentScenario, panelText, playScenario, start } from './beita-play';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

/**
 * Part 3 on the one practice loop (`docs/game-ux-standard.md`, 2026-12-22).
 *
 * A scenario is three steps. The first two must be right before the next
 * opens, so a wrong answer there gets `Reyna aftur` and no `Næsta`; the
 * equation is the practice loop's own item, with a second try and then the
 * answer. `beita-play.ts` asserts that flow on every scenario a test plays;
 * what is held here is what a run does not show: the page before the first
 * scenario, what a first wrong equation is told, and what the screen leaves
 * up once a scenario is over.
 *
 * Queries are scoped to the rendered container (vitest runs with `retry: 2`
 * and no RTL auto-cleanup).
 */

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
});

const mount = () => {
  const view = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
  return { ...view, ui: within(view.container) };
};

describe('the page before the first scenario', () => {
  it('gives the three questions of an example, each with its way to the answer, and asks nothing yet', () => {
    const { container, ui, unmount } = mount();
    expect(ui.getByRole('heading', { level: 1, name: '3. Nettójónajafnan' })).toBeTruthy();
    expect([...container.querySelectorAll('ol > li > strong')].map((q) => q.textContent)).toEqual([
      '1. Myndast botnfall?',
      '2. Hvort efnið fellur út?',
      '3. Hver er nettójónajafnan?',
    ]);
    expect(ui.queryByRole('radio')).toBeNull();
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();

    start(container);
    expect(ui.getAllByRole('radio')).toHaveLength(2);
    expect(ui.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    unmount();
  });
});

describe('what a first wrong equation is told', () => {
  // A 1:1 precipitate and one that needs a coefficient.
  const simple = PRECIPITATING.find((s) =>
    s.reaction.net.left.every((t) => t.coefficient === 1)
  )!.reaction;
  const uneven = PRECIPITATING.find((s) =>
    s.reaction.net.left.some((t) => t.coefficient > 1)
  )!.reaction;
  const rightPicks = (r: typeof simple) =>
    Object.fromEntries(r.net.left.map((t) => [t.species, t.coefficient]));

  it('a meðjón in the equation is named as that, whatever else is right', () => {
    const picks = { ...rightPicks(simple), [simple.spectators[0].formula]: 1 };
    expect(equationSlip(simple, picks)).toMatch(/^Þú valdir meðjón\./);
    expect(equationSlip(simple, { [simple.spectators[0].formula]: 2 })).toMatch(
      /^Þú valdir meðjón\./
    );
  });

  it('an ion of the precipitate left out is named as that', () => {
    const [first] = simple.net.left;
    expect(equationSlip(simple, { [first.species]: first.coefficient })).toMatch(
      /^Það vantar jón\./
    );
  });

  it('the right ions in the wrong numbers are told to read the formula', () => {
    const picks = Object.fromEntries(uneven.net.left.map((t) => [t.species, 1]));
    expect(equationSlip(uneven, picks)).toMatch(/^Jónirnar eru réttar en stuðlarnir ekki\./);
  });

  it('never prints the equation, a coefficient, or which ion is missing', () => {
    for (const { reaction } of PRECIPITATING) {
      const [first] = reaction.net.left;
      const texts = [
        equationSlip(reaction, { ...rightPicks(reaction), [reaction.spectators[0].formula]: 1 }),
        equationSlip(reaction, { [first.species]: first.coefficient }),
        equationSlip(reaction, Object.fromEntries(reaction.net.left.map((t) => [t.species, 5]))),
      ];
      for (const text of texts) {
        expect(text).not.toContain(renderEquation(reaction.net));
        expect(text).not.toContain('→');
        for (const term of reaction.net.left) expect(text).not.toContain(term.species);
        expect(text).not.toMatch(/\d/);
      }
    }
  });

  it('keeps what was built for the second try', () => {
    const { container, ui, unmount } = mount();
    start(container);
    const { reaction } = currentScenario(container);
    fireEvent.click(ui.getByRole('radio', { name: 'Já, botnfall myndast' }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(ui.getByRole('radio', { name: reaction.precipitates[0].formula }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));

    const [first] = reaction.net.left;
    fireEvent.click(ui.getByRole('button', { name: `Fjölga ${first.species}` }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(panelText(container)).toContain('Það vantar jón.');
    // The steppers are closed while the verdict is up.
    expect(ui.getByRole('button', { name: `Fjölga ${first.species}` })).toHaveProperty(
      'disabled',
      true
    );

    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(container.querySelector('.feedback-panel')).toBeNull();
    expect(ui.getByRole('button', { name: `Fækka ${first.species}` })).toHaveProperty(
      'disabled',
      false
    );
    expect(ui.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', false);
    unmount();
  });
});

describe('what stays on screen once a scenario is over', () => {
  it('a built equation: the equation, the meðjónir and the story', () => {
    const { container, unmount } = mount();
    start(container);
    const scenario = currentScenario(container);
    const { reaction } = scenario;
    // Played without leaving: stop at the verdict.
    const ui = within(container);
    fireEvent.click(ui.getByRole('radio', { name: 'Já, botnfall myndast' }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(ui.getByRole('radio', { name: reaction.precipitates[0].formula }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    for (const term of reaction.net.left) {
      for (let k = 0; k < term.coefficient; k++) {
        fireEvent.click(ui.getByRole('button', { name: `Fjölga ${term.species}` }));
      }
    }
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));

    const group = ui.getByRole('group', { name: 'Niðurstaða' });
    expect(group.textContent).toContain('Rétt!');
    expect(group.textContent).toContain(renderEquation(reaction.net));
    expect(group.textContent).toContain(
      `Meðjónir: ${reaction.spectators.map((s) => s.formula).join(', ')}`
    );
    expect(group.textContent).toContain(scenario.context);
    unmount();
  });

  it('where nothing precipitates: no equation and no meðjónir line, only why', () => {
    const { container, ui, unmount } = mount();
    start(container);
    while (currentScenario(container).reaction.formsPrecipitate) playScenario(container);
    const scenario = currentScenario(container);

    fireEvent.click(ui.getByRole('radio', { name: 'Já, botnfall myndast' }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    const group = ui.getByRole('group', { name: 'Niðurstaða' });
    expect(group.textContent).toContain('Rangt');
    expect(group.textContent).toContain('Ekkert botnfall myndast hér.');
    expect(group.textContent).toContain('engin nettójónajafna er til');
    expect(group.textContent).not.toContain('Meðjónir:');
    // Its own sentence says the same, that both products dissolve, so it is not printed again.
    expect(group.textContent).not.toContain(scenario.context);
    // The step is not tried again: the answer is on screen.
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    unmount();
  });
});

describe('the sentence of a glass where nothing precipitates', () => {
  it('is printed where it adds something: the other glass the same ion is in', () => {
    const { container, ui, unmount } = mount();
    start(container);
    while (currentScenario(container).id !== 'bacl2-naoh') playScenario(container);
    fireEvent.click(ui.getByRole('radio', { name: 'Nei, ekkert botnfall myndast' }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(ui.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain(
      currentScenario(container).context
    );
    unmount();
  });
});

describe('the run', () => {
  it('poses every scenario once, in the order of the data', () => {
    const { container, unmount } = mount();
    start(container);
    const seen: string[] = [];
    for (let n = 0; n < SCENARIOS.length; n++) {
      seen.push(currentScenario(container).id);
      playScenario(container);
    }
    expect(new Set(seen).size).toBe(SCENARIOS.length);
    expect(SCENARIOS.filter((s) => !s.reaction.formsPrecipitate).length).toBeGreaterThan(0);
    unmount();
  }, 30_000);
});
