// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { BondsScreen } from '../components/BondsScreen';
import {
  BONDS_ITEMS,
  BONDS_TITLE,
  COUNT_ASK,
  COUNT_QUESTION,
  countsLabel,
  MARK_QUESTION,
  rightMarks,
} from '../data/bonds';
import { carbonsOf, countBonds, type CarbonHybrid } from '../utils/bonding';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * σ- og π-tengi í stærri sameindum through its real buttons: a prediction, the two rules, then
 * six molecules of two items each, all twelve in one run.
 *
 * Queries are scoped to the rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */

const STORAGE_KEY = 'vsepr-geometry-progress';
const TOTAL = 2 * BONDS_ITEMS.length;

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<BondsScreen onComplete={onComplete} onBack={onBack} />);
  return { container, ui: within(container), onComplete, onBack };
}
type Game = Pick<ReturnType<typeof open>, 'container' | 'ui'>;

const press = ({ ui }: Game, name: string | RegExp) =>
  fireEvent.click(ui.getByRole('button', { name }));
const next = (game: Game) => press(game, /^(Næsta|Sjá niðurstöður)$/);
const verdict = ({ container }: Game) =>
  container.querySelector('[role="group"][aria-label="Niðurstaða"]')?.textContent ?? '';
const hydrogens = ({ container }: Game) => container.querySelectorAll('[data-hydrogen]').length;
const carbons = ({ container }: Game) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('button[data-atom]'));
const tags = ({ container }: Game) =>
  Array.from(container.querySelectorAll('[data-atom]')).map((atom) => atom.textContent);

function throughOpening(game: Game) {
  fireEvent.click(game.ui.getAllByRole('radio')[0]);
  press(game, 'Sjá hvað gerist');
  press(game, 'Áfram');
  press(game, 'Byrja');
}
function start() {
  const game = open();
  throughOpening(game);
  return game;
}

function markAll(game: Game, marks: ReadonlyMap<number, CarbonHybrid>) {
  for (const [id, name] of marks) {
    press(game, name);
    fireEvent.click(game.container.querySelector(`button[data-atom="${id}"]`)!);
  }
}
function type(game: Game, sigma: string, pi: string) {
  fireEvent.change(game.ui.getByLabelText('Fjöldi σ-tengja'), { target: { value: sigma } });
  fireEvent.change(game.ui.getByLabelText('Fjöldi π-tengja'), { target: { value: pi } });
}
const typeRight = (game: Game, item: number) => {
  const { sigma, pi } = countBonds(BONDS_ITEMS[item].mol);
  type(game, String(sigma), String(pi));
};

/** Plays the whole run, with the first `wrong` items left after one wrong try. */
function playRun(game: Game, wrong = 0) {
  BONDS_ITEMS.forEach(({ mol }, i) => {
    const missMarks = 2 * i < wrong;
    markAll(
      game,
      missMarks ? new Map(carbonsOf(mol).map((id) => [id, 'sp³' as const])) : rightMarks(mol)
    );
    press(game, 'Athuga');
    next(game);
    if (2 * i + 1 < wrong) type(game, '1', '0');
    else typeRight(game, i);
    press(game, 'Athuga');
    next(game);
  });
}

describe('the opening', () => {
  it('shows própen as a line drawing, and with its hydrogens once a prediction is made', () => {
    const game = open();
    expect(game.container.textContent).toContain('Hve mörg σ-tengi eru í própensameindinni?');
    expect(hydrogens(game)).toBe(0);
    fireEvent.click(game.ui.getAllByRole('radio')[0]);
    press(game, 'Sjá hvað gerist');
    expect(hydrogens(game)).toBe(6);
    expect(game.container.querySelectorAll('[data-bond="sigma"]')).toHaveLength(8);
    expect(game.container.querySelectorAll('[data-bond="pi"]')).toHaveLength(1);
  });

  it('teaches both rules before the first question', () => {
    const game = open();
    fireEvent.click(game.ui.getAllByRole('radio')[0]);
    press(game, 'Sjá hvað gerist');
    press(game, 'Áfram');
    for (const text of [
      'Svæði um kolefnið',
      '1 σ-tengi og 2 π-tengi',
      'eru tengin sem vantar við vetni',
    ])
      expect(game.container.textContent).toContain(text);
    expect(tags(game)).toEqual(['sp²', 'sp²', 'sp³']);
    press(game, 'Byrja');
    expect(game.container.textContent).toContain(MARK_QUESTION);
    expect(game.container.textContent).toContain(`1/${TOTAL}`);
  });
});

describe('marking the carbons', () => {
  it('checks once every carbon is marked, and a second press takes a mark off', () => {
    const game = start();
    const check = () => game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(check().disabled).toBe(true);
    fireEvent.click(carbons(game)[0]);
    expect(carbons(game)[0].textContent).toBe('sp³');
    expect(carbons(game)[0].getAttribute('aria-label')).toContain('Merkt sp³.');
    expect(game.container.textContent).toContain('1 af 3 kolefnum merkt');
    fireEvent.click(carbons(game)[0]);
    expect(carbons(game)[0].textContent).toBe('');
    expect(carbons(game)[0].getAttribute('aria-label')).toContain('Ómerkt.');
    for (const carbon of carbons(game)) fireEvent.click(carbon);
    expect(check().disabled).toBe(false);
  });

  it('keeps the marks for the second try, and shows the right ones after it', () => {
    const game = start();
    for (const carbon of carbons(game)) fireEvent.click(carbon);
    press(game, 'Athuga');
    expect(verdict(game)).toContain('Eitt kolefni er rangt merkt.');
    expect(verdict(game)).not.toContain('sp²');
    expect(tags(game)).toEqual(['sp³', 'sp³', 'sp³']);
    expect(carbons(game)).toHaveLength(0);
    press(game, 'Reyna aftur');
    expect(tags(game)).toEqual(['sp³', 'sp³', 'sp³']);
    press(game, 'Athuga');
    expect(verdict(game)).toContain('Rétt merking er nú á teikningunni.');
    expect(tags(game)).toEqual(['sp³', 'sp²', 'sp³']);
  });
});

describe('counting the bonds', () => {
  const toCount = () => {
    const game = start();
    markAll(game, rightMarks(BONDS_ITEMS[0].mol));
    press(game, 'Athuga');
    next(game);
    return game;
  };

  it('has the right marks on the drawing, and no hydrogens yet', () => {
    const game = toCount();
    expect(game.container.textContent).toContain(COUNT_QUESTION);
    expect(tags(game)).toEqual(['sp³', 'sp²', 'sp³']);
    expect(hydrogens(game)).toBe(0);
  });

  it('asks again for what is not a whole number, and uses no try', () => {
    const game = toCount();
    type(game, '9,5', '1');
    // A number field drops what it cannot read, so the comma leaves it empty in a browser.
    type(game, '9.5', '1');
    press(game, 'Athuga');
    expect(game.ui.getByRole('alert').textContent).toBe(COUNT_ASK);
    expect(verdict(game)).toBe('');
    type(game, '9', '1');
    expect(game.ui.queryByRole('alert')).toBeNull();
    fireEvent.keyDown(game.ui.getByLabelText('Fjöldi π-tengja'), { key: 'Enter' });
    expect(verdict(game)).toContain('Rétt!');
  });

  it('draws the hydrogens in after a wrong σ count, and they stay for the second try', () => {
    const game = toCount();
    type(game, '3', '1');
    press(game, 'Athuga');
    expect(hydrogens(game)).toBe(6);
    expect(game.container.querySelectorAll('[data-bond]')).toHaveLength(0);
    expect(verdict(game)).not.toMatch(/9/);
    press(game, 'Reyna aftur');
    expect(hydrogens(game)).toBe(6);
    expect((game.ui.getByLabelText('Fjöldi σ-tengja') as HTMLInputElement).value).toBe('3');
    press(game, 'Athuga');
    expect(verdict(game)).toContain(`Rétt svar: ${countsLabel(BONDS_ITEMS[0].mol)}`);
    expect(game.container.querySelectorAll('[data-bond="sigma"]')).toHaveLength(9);
    expect(game.container.querySelectorAll('[data-bond="pi"]')).toHaveLength(1);
    next(game);
    // The next molecule starts clean.
    expect(hydrogens(game)).toBe(0);
    expect(tags(game)).toEqual(['', '', '', '']);
  });

  it('leaves them out after a wrong π count alone', () => {
    const game = toCount();
    type(game, '9', '2');
    press(game, 'Athuga');
    expect(verdict(game)).toContain('Fjöldi σ-tengja er réttur.');
    expect(hydrogens(game)).toBe(0);
  });
});

describe('the run', () => {
  it('counts a right second try, and not one left wrong', () => {
    const game = start();
    for (const carbon of carbons(game)) fireEvent.click(carbon);
    press(game, 'Athuga');
    press(game, 'Reyna aftur');
    press(game, 'sp²');
    fireEvent.click(game.container.querySelector('button[data-atom="1"]')!);
    press(game, 'Athuga');
    expect(verdict(game)).toContain('Rétt!');
    next(game);
    type(game, '3', '1');
    press(game, 'Athuga');
    next(game);
    BONDS_ITEMS.slice(1).forEach(({ mol }, i) => {
      markAll(game, rightMarks(mol));
      press(game, 'Athuga');
      next(game);
      typeRight(game, i + 1);
      press(game, 'Athuga');
      next(game);
    });
    expect(game.onComplete).toHaveBeenCalledTimes(1);
    expect(game.onComplete).toHaveBeenCalledWith(TOTAL - 1, TOTAL);
    expect(game.container.textContent).toContain(`${TOTAL - 1} af ${TOTAL} rétt`);
  });

  it('starts again on the first question, without the opening', () => {
    const game = start();
    playRun(game);
    expect(game.onComplete).toHaveBeenCalledWith(TOTAL, TOTAL);
    press(game, 'Æfa aftur');
    expect(game.container.textContent).toContain(MARK_QUESTION);
    expect(game.container.textContent).toContain(`1/${TOTAL}`);
  });

  it('keeps the best result on the menu, under its own title', () => {
    const { container } = render(<App />);
    const game = { container, ui: within(container) };
    const card = () => container.querySelector('[data-level-card="bonds"]')!;
    expect(card().textContent).toContain(BONDS_TITLE);
    expect(card().textContent).not.toMatch(/rétt/);
    fireEvent.click(card());
    throughOpening(game);
    playRun(game, 3);
    press(game, 'Til baka í valmynd');
    expect(card().textContent).toContain(`${TOTAL - 3} af ${TOTAL} rétt`);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toMatchObject({
      bondsCorrect: TOTAL - 3,
      bondsTotal: TOTAL,
    });
  });
});
