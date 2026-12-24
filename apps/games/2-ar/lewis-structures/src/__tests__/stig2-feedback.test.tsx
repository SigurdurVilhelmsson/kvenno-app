// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { advance, check, draw, open, playLevel2, solutionButton, verdictText } from './playthrough';
import { SOLUTION_COSTS, SOLUTION_WAS_OPEN, challenges } from '../components/Level2';
import { LewisDrawingCanvas } from '../components/LewisDrawingCanvas';

/**
 * Stig 2 after the 2026-09-30 design review, on the shared parts since 2026-12-22.
 *
 *  - A wrong drawing is answered by the rule it breaks, not by the key. The key
 *    ("… → ætti að vera …") is offered only after a second wrong check, behind
 *    "Sýna lausn".
 *  - There is no running score. The level reports how many molecules were drawn
 *    right without opening the solution; the walkthrough is worth nothing.
 *  - The verdict is the shared panel, and a right drawing is left with `Næsta`.
 *
 * Queries are scoped to each rendered container, since the suite runs with retries.
 */

afterEach(cleanup);
clockPastNextGuard();

const WATER = {
  centralAtom: 'O',
  surroundingAtoms: [
    { symbol: 'H', bondType: 'single' as const, lonePairs: 0 },
    { symbol: 'H', bondType: 'single' as const, lonePairs: 0 },
  ],
  centralLonePairs: 2,
};

describe('the drawing board’s feedback', () => {
  const renderWater = () => {
    const onSolutionShown = vi.fn();
    const { container } = render(
      <LewisDrawingCanvas
        molecule="H₂O"
        totalElectrons={8}
        correctStructure={WATER}
        onComplete={vi.fn()}
        onSolutionShown={onSolutionShown}
      />
    );
    const ui = within(container);
    // Both bonds single, no pairs yet: O is four electrons short.
    for (const bond of ui.getAllByRole('button', { name: /^Tengi \d af 2/ })) fireEvent.click(bond);
    return { ui, container, onSolutionShown };
  };

  it('diagnoses a wrong drawing without giving the answer', () => {
    const { ui, container } = renderWater();
    check(ui);
    // The shared panel, in the group every verdict is read from.
    const group = ui.getByRole('group', { name: 'Niðurstaða' });
    expect(group.contains(container.querySelector('.feedback-panel'))).toBe(true);
    expect(verdictText(container)).toContain('Rangt');
    expect(verdictText(container)).toContain(
      'O hefur 4 rafeindir í kringum sig — áttureglan krefst 8.'
    );
    // Before: "• O: 0 pör → ætti að vera 2".
    expect(container.textContent).not.toContain('ætti að vera');
    expect(solutionButton(ui)).toBeNull();
    // The board stays open: the drawing is changed and checked again, with no second-try
    // button between, and there is no way on past a molecule not yet drawn.
    expect(ui.getByRole('button', { name: 'Athuga' })).toBeTruthy();
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(ui.queryByRole('button', { name: 'Næsta' })).toBeNull();
  });

  it('clears the verdict when the drawing is changed', () => {
    const { ui, container } = renderWater();
    check(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Bæta stöku pari við O (miðatóm)' }));
    expect(verdictText(container)).toBe('');
  });

  it('offers the solution after a second miss, and reports that it was opened', () => {
    const { ui, onSolutionShown } = renderWater();
    check(ui);
    check(ui);
    // The board alone counts nothing, so its button carries no note of a cost.
    expect(solutionButton(ui)!.textContent).toBe('Sýna lausn');
    fireEvent.click(solutionButton(ui)!);
    expect(onSolutionShown).toHaveBeenCalledOnce();
    const solution = ui.getByRole('group', { name: 'Lausn' });
    expect(solution.textContent).toContain('O: 0 pör → ætti að vera 2');
  });
});

describe('Stig 2 counts molecules, not points', () => {
  it('reports every molecule drawn unaided', () => {
    const run = playLevel2();
    expect([run.correct, run.total, run.reports]).toEqual([9, 9, 1]);
    expect(run.result).toContain('9 af 9 rétt');
    run.verdicts.forEach(([verdict], index) => {
      expect(verdict, challenges[index].molecule).toContain('Rétt!');
      expect(verdict).toContain(challenges[index].finalExplanation);
      expect(verdict).not.toContain(SOLUTION_WAS_OPEN);
    });
    // No running score anywhere on the level.
    for (const screen of [...run.prompts, ...run.screens.flat(), run.result]) {
      expect(screen).not.toMatch(/\d+ stig\b/);
    }
  });

  it('does not count a molecule solved with the solution open, and says so', () => {
    const run = playLevel2((index) => index === 0 || index === 4);
    expect([run.correct, run.total]).toEqual([7, 9]);
    expect(run.result).toContain('7 af 9 rétt');
    const told = run.verdicts.map(([verdict]) => verdict.includes(SOLUTION_WAS_OPEN));
    expect(told).toEqual([true, false, false, false, true, false, false, false, false]);
  });

  // Siggi, 2026-12-24: what makes an answer uncounted says so on its button before it opens.
  it('says on Sýna lausn, before it is pressed, that the molecule will not count', () => {
    const { ui } = open(2);
    fireEvent.click(ui.getAllByRole('button', { name: /^Tengi 1 af/ })[0]);
    check(ui);
    expect(solutionButton(ui)).toBeNull();
    check(ui);
    expect(solutionButton(ui)!.textContent).toBe(`Sýna lausn ${SOLUTION_COSTS}`);
    expect(SOLUTION_COSTS).toBe('(sameindin telst þá ekki með)');
  });

  it('leaves a right drawing with Næsta, and the last with Sjá niðurstöður', () => {
    const { ui, container } = open(2);
    challenges.forEach((challenge, index) => {
      expect(ui.getByRole('heading', { name: challenge.title })).toBeTruthy();
      draw(ui, index);
      check(ui);
      // The board has left with the check; the finished molecule is drawn under the verdict.
      expect(container.querySelector('svg[aria-label^="Teikniborð"]')).toBeNull();
      expect(
        ui.getByRole('img', { name: `Lewis-formúla fyrir ${challenge.molecule}` })
      ).toBeTruthy();
      const last = index === challenges.length - 1;
      expect(ui.queryByRole('button', { name: last ? 'Næsta' : 'Sjá niðurstöður' })).toBeNull();
      advance(ui);
    });
    expect(container.textContent).toContain('9 af 9 rétt');
  });

  it('starts again from the first molecule with a clean count', () => {
    const { ui, container, onComplete } = open(2);
    challenges.forEach((_, index) => {
      draw(ui, index);
      check(ui);
      advance(ui);
    });
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(ui.getByRole('heading', { name: challenges[0].title })).toBeTruthy();
    expect(container.querySelector('svg[aria-label^="Teikniborð"]')).not.toBeNull();
    expect(onComplete).toHaveBeenCalledOnce();
  });
});
