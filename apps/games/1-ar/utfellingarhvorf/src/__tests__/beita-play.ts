import { fireEvent, within } from '@testing-library/react';
import { expect } from 'vitest';

import { SCENARIOS, type Scenario } from '../data/problems';

/**
 * Plays part 3 through its real buttons, for the tests that need a run.
 *
 * A scenario is three steps: does anything precipitate, which product is it,
 * and the nettójónajafna built from the tray. `how` says where the student
 * slips; the helper asserts what the screen offers on the way, so a test that
 * only wants a finished run still holds the flow.
 */

/** The scenario on screen, identified by the reactant line on its card. */
export function currentScenario(container: HTMLElement): Scenario {
  const line = container.querySelector('p.text-xl')!.textContent!;
  const found = SCENARIOS.find(
    (s) =>
      line === `${s.reaction.reactants[0].formula}(aq) + ${s.reaction.reactants[1].formula}(aq)`
  );
  if (!found) throw new Error(`no scenario matches the card "${line}"`);
  return found;
}

export const panelText = (root: HTMLElement) =>
  root.querySelector('.feedback-panel')?.textContent ?? '';

export type How =
  /** Every step right at the first try. */
  | 'right'
  /** The first step wrong. Where nothing precipitates, that ends the scenario. */
  | 'wrong-predict'
  /** The wrong product first; skipped (played right) where nothing precipitates. */
  | 'wrong-identify'
  /** The equation wrong once, then right. */
  | 'equation-second'
  /** The equation wrong twice. */
  | 'equation-twice';

const JA = 'Já, botnfall myndast';
const NEI = 'Nei, ekkert botnfall myndast';

export function start(root: HTMLElement) {
  fireEvent.click(within(root).getByRole('button', { name: 'Byrja' }));
}

function check(root: HTMLElement) {
  fireEvent.click(within(root).getByRole('button', { name: 'Athuga' }));
}

/** Leaves the scenario; returns true when that ended the run. */
function leave(root: HTMLElement): boolean {
  const ui = within(root);
  const last = ui.queryByRole('button', { name: 'Sjá niðurstöður' });
  fireEvent.click(last ?? ui.getByRole('button', { name: 'Næsta' }));
  return last !== null;
}

/**
 * Plays the scenario on screen and leaves it. Returns whether it should have
 * counted, and where the precipitate sat among the two products offered.
 */
export function playScenario(
  root: HTMLElement,
  how: How = 'right'
): { counted: boolean; position: number | null; ended: boolean } {
  const ui = within(root);
  const { reaction, id } = currentScenario(root);
  expect(ui.getByText('Myndast botnfall?'), id).toBeTruthy();

  if (!reaction.formsPrecipitate) {
    const wrong = how === 'wrong-predict';
    fireEvent.click(ui.getByRole('radio', { name: wrong ? JA : NEI }));
    check(root);
    expect(panelText(root), id).toContain(wrong ? 'Rangt' : 'Rétt!');
    if (wrong) expect(panelText(root), id).toContain('Ekkert botnfall myndast hér.');
    // The first step is the last one here, so there is nothing to try again.
    expect(ui.queryByRole('button', { name: 'Reyna aftur' }), id).toBeNull();
    return { counted: !wrong, position: null, ended: leave(root) };
  }

  let slipped = false;
  if (how === 'wrong-predict') {
    slipped = true;
    fireEvent.click(ui.getByRole('radio', { name: NEI }));
    check(root);
    expect(panelText(root), id).toContain('Rangt');
    expect(panelText(root), id).toContain('Það myndast botnfall hér');
    // A step that must be right before the next opens: no way past it.
    expect(ui.queryByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }), id).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
  }
  fireEvent.click(ui.getByRole('radio', { name: JA }));
  check(root);
  expect(ui.getByText('Hvort efnið fellur út?'), id).toBeTruthy();
  expect(root.textContent, id).toContain('✓ Botnfall myndast.');

  const offered = reaction.products.map((p) => p.formula);
  const radios = ui.getAllByRole('radio');
  expect(radios.map((r) => r.textContent!.trim()).sort(), id).toEqual([...offered].sort());
  const answer = reaction.precipitates[0].formula;
  const position = radios.findIndex((r) => r.textContent!.trim() === answer);

  if (how === 'wrong-identify') {
    slipped = true;
    const other = offered.find((f) => f !== answer)!;
    fireEvent.click(ui.getByRole('radio', { name: other }));
    check(root);
    expect(panelText(root), id).toContain('Rangt');
    expect(panelText(root), id).toContain(`${other} er auðleyst.`);
    expect(ui.queryByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }), id).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
  }
  fireEvent.click(ui.getByRole('radio', { name: answer }));
  check(root);
  expect(ui.getByText('Hver er nettójónajafnan?'), id).toBeTruthy();
  expect(root.textContent, id).toContain(`✓ ${answer} fellur út.`);

  const build = () => {
    for (const term of reaction.net.left) {
      for (let k = 0; k < term.coefficient; k++) {
        fireEvent.click(ui.getByRole('button', { name: `Fjölga ${term.species}` }));
      }
    }
  };
  const spectator = reaction.spectators[0].formula;

  if (how === 'equation-second' || how === 'equation-twice') {
    build();
    // A meðjón too many: the right ions and one that does not belong.
    fireEvent.click(ui.getByRole('button', { name: `Fjölga ${spectator}` }));
    check(root);
    expect(panelText(root), id).toContain('Rangt');
    expect(panelText(root), id).toContain('Þú valdir meðjón.');
    expect(root.textContent, id).not.toContain('Rétt jafna:');
    expect(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }), id).toBeTruthy();
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    if (how === 'equation-second') {
      // What was built stays for the second try.
      fireEvent.click(ui.getByRole('button', { name: `Fækka ${spectator}` }));
    }
    check(root);
  } else {
    build();
    check(root);
  }

  const wrongTwice = how === 'equation-twice';
  expect(panelText(root), id).toContain(wrongTwice ? 'Rangt' : 'Rétt!');
  if (wrongTwice) expect(panelText(root), id).toContain('Rétt jafna:');
  expect(ui.queryByRole('button', { name: 'Reyna aftur' }), id).toBeNull();
  return { counted: !slipped && !wrongTwice, position, ended: leave(root) };
}
