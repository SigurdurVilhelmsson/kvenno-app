import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AefaScreen, SECOND_TRY_NOT_COUNTED } from '../components/AefaScreen';
import { SOLUBILITY_RULES, optionText } from '../data/ions';
import { DRILL_ITEMS } from '../data/problems';
import { decidingRules } from '../engine/precipitation';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

/**
 * Part 2 on the one practice loop (`docs/game-ux-standard.md`, 2026-12-22).
 *
 * Until then a compound was answered once: `Athuga` printed the answer, right
 * or wrong, and the run ended on "Ljúka part 2" with no count. Now a wrong first
 * try is told which of the two answers to look at again and is not given the
 * answer, `Reyna aftur` clears only what was wrong, a right second try counts,
 * a second wrong try prints the answer, and the run ends in `N af M rétt`.
 *
 * The first question has two options, so it has one try (Siggi, 2026-12-24:
 * "When only the first answer, with two options, was wrong, a second try can
 * only flip it. That item is no longer counted, by your rule of two options,
 * one try."). `Reyna aftur` still stands, and a right second try after a first
 * try with that answer wrong is told it is not counted.
 *
 * Queries are scoped to the rendered container: vitest runs with `retry: 2`
 * and no RTL auto-cleanup, so a failed attempt leaves its DOM behind.
 */

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  // Every shuffle is the identity, so the run opens on the first exception.
  vi.spyOn(Math, 'random').mockReturnValue(0.999999);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const itemOn = (root: HTMLElement) => {
  const formula = root.querySelector('p.text-3xl')!.textContent!;
  return DRILL_ITEMS.find((d) => d.salt.formula === formula)!;
};
const panel = (root: HTMLElement) => root.querySelector('.feedback-panel')?.textContent ?? '';
const word = (soluble: boolean) => (soluble ? 'Auðleyst' : 'Torleyst');
const checked = (root: HTMLElement) =>
  within(root)
    .getAllByRole('radio')
    .filter((r) => r.getAttribute('aria-checked') === 'true')
    .map((r) => r.textContent);

function answer(root: HTMLElement, soluble: boolean, ruleId: string) {
  const ui = within(root);
  const rule = SOLUBILITY_RULES.find((r) => r.id === ruleId)!;
  fireEvent.click(ui.getByRole('radio', { name: word(soluble) }));
  fireEvent.click(ui.getByRole('radio', { name: optionText(rule) }));
  fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
}

/** Answers the compound on screen right, and leaves it. */
function right(root: HTMLElement) {
  const ui = within(root);
  const item = itemOn(root);
  answer(root, item.verdict.soluble, item.verdict.rule.id);
  expect(panel(root)).toContain('Rétt!');
  fireEvent.click(
    ui.queryByRole('button', { name: 'Sjá niðurstöður' }) ??
      ui.getByRole('button', { name: 'Næsta' })
  );
}

/** A rule that does not settle the compound on screen. */
const wrongRule = (root: HTMLElement) =>
  SOLUBILITY_RULES.find((r) => r.id !== itemOn(root).verdict.rule.id && r.id !== 'flokkur1')!.id;

function mount() {
  const onComplete = vi.fn();
  const view = render(<AefaScreen onComplete={onComplete} onBack={() => {}} />);
  return { ...view, onComplete, ui: within(view.container) };
}

describe('a wrong first try', () => {
  it('says the rule is the part to look at again, and does not give the answer', () => {
    const { container, ui, unmount } = mount();
    const item = itemOn(container);
    answer(container, item.verdict.soluble, wrongRule(container));

    expect(panel(container)).toContain('Rangt');
    expect(panel(container)).toContain(
      'Fyrra svarið er rétt, en það er önnur regla sem ræður því.'
    );
    expect(container.textContent).not.toContain(`${item.salt.formula} er `);
    expect(container.textContent).not.toContain('Þetta er undantekning');
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    unmount();
  });

  it('says that a group 1 salt is an exception of the rule picked, and not which rule settles it', () => {
    const { container, unmount } = mount();
    // On through the run to a salt that the table names twice: (NH₄)₂S is soluble by the row of
    // group 1, and one of the exceptions of the sulfides' row.
    const settledTwice = () => {
      const { salt } = itemOn(container);
      const settling = decidingRules(salt).map((r) => r.id);
      return SOLUBILITY_RULES.find(
        (r) => r.exceptions.includes(salt.cation.formula) && !settling.includes(r.id)
      );
    };
    let found = false;
    for (let n = 0; n < 10; n += 1) {
      const row = settledTwice();
      const covers =
        row && [row.ion, ...row.alsoCovers].includes(itemOn(container).salt.anion.formula);
      if (row && covers) {
        const { salt } = itemOn(container);
        answer(container, true, row.id);
        expect(panel(container)).toContain('Efnið er undantekning frá reglunni sem þú valdir');
        for (const rule of decidingRules(salt)) expect(panel(container)).not.toContain(rule.text);
        found = true;
        break;
      }
      right(container);
    }
    expect(found, 'the run holds a group 1 salt of an insoluble row').toBe(true);
    unmount();
  }, 30_000);

  it('says the first answer is the part to look at again when the rule was right', () => {
    const { container, unmount } = mount();
    const item = itemOn(container);
    answer(container, !item.verdict.soluble, item.verdict.rule.id);

    expect(panel(container)).toContain('Reglan er rétt valin, en fyrra svarið ekki.');
    // The rule is read again with its exceptions, which is where the answer is.
    expect(panel(container)).toContain(item.verdict.rule.exceptionText);
    expect(container.textContent).not.toContain(`${item.salt.formula} er `);
    unmount();
  });

  it('says so when neither is right', () => {
    const { container, unmount } = mount();
    const item = itemOn(container);
    answer(container, !item.verdict.soluble, wrongRule(container));
    expect(panel(container)).toContain('Hvorugt svarið er rétt.');
    unmount();
  });
});

describe('"Reyna aftur"', () => {
  it('clears only the answer that was wrong, and moves focus to it', () => {
    const { container, ui, unmount } = mount();
    const item = itemOn(container);
    answer(container, item.verdict.soluble, wrongRule(container));
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));

    expect(checked(container)).toEqual([word(item.verdict.soluble)]);
    expect(document.activeElement).toBe(
      ui.getByRole('radiogroup', { name: 'Hvaða regla ræður því?' })
    );
    expect(container.querySelector('.feedback-panel')).toBeNull();
    unmount();
  });

  it('clears the first answer and keeps the rule when the rule was right', () => {
    const { container, ui, unmount } = mount();
    const item = itemOn(container);
    answer(container, !item.verdict.soluble, item.verdict.rule.id);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));

    expect(checked(container)).toEqual([optionText(item.verdict.rule)]);
    expect(document.activeElement).toBe(
      ui.getByRole('radiogroup', { name: 'Er efnið auðleyst eða torleyst í vatni?' })
    );
    unmount();
  });
});

describe('the second try', () => {
  it('counts when it is right, and says why with the exception named', () => {
    const { container, ui, onComplete, unmount } = mount();
    const item = itemOn(container);
    expect(item.verdict.byException, 'the run opens on an exception').toBe(true);
    answer(container, item.verdict.soluble, wrongRule(container));
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    fireEvent.click(ui.getByRole('radio', { name: optionText(item.verdict.rule) }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));

    expect(panel(container)).toContain('Rétt!');
    expect(panel(container)).toContain(`${item.salt.formula} er torleyst.`);
    expect(container.textContent).toContain('Þetta er undantekning');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));

    for (let n = 1; n < 10; n++) right(container);
    expect(container.textContent).toContain('10 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(10, 10);
    unmount();
  }, 30_000);

  it('does not count when only the two-option answer was wrong, and says so', () => {
    const { container, ui, onComplete, unmount } = mount();
    const item = itemOn(container);
    answer(container, !item.verdict.soluble, item.verdict.rule.id);
    // The first verdict is as before: no answer, and nothing about the count.
    expect(panel(container)).toContain('Reglan er rétt valin, en fyrra svarið ekki.');
    expect(panel(container)).not.toContain(SECOND_TRY_NOT_COUNTED);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    // The second try can only pick the other option.
    fireEvent.click(ui.getByRole('radio', { name: word(item.verdict.soluble) }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));

    expect(panel(container)).toContain('Rétt!');
    expect(panel(container)).toContain(SECOND_TRY_NOT_COUNTED);
    expect(panel(container)).toContain(`${item.salt.formula} er torleyst.`);
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));

    // The note is about that compound only: the next one counts, and says nothing.
    const second = itemOn(container);
    answer(container, second.verdict.soluble, second.verdict.rule.id);
    expect(panel(container)).toContain('Rétt!');
    expect(panel(container)).not.toContain(SECOND_TRY_NOT_COUNTED);
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));

    for (let n = 2; n < 10; n++) right(container);
    expect(container.textContent).toContain('9 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(9, 10);

    // A new run starts its count again.
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    for (let n = 0; n < 10; n++) right(container);
    expect(container.textContent).toContain('10 af 10 rétt');
    unmount();
  }, 30_000);

  it('does not count either when the rule was wrong too on the first try', () => {
    const { container, ui, onComplete, unmount } = mount();
    const item = itemOn(container);
    answer(container, !item.verdict.soluble, wrongRule(container));
    expect(panel(container)).toContain('Hvorugt svarið er rétt.');
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    answer(container, item.verdict.soluble, item.verdict.rule.id);

    expect(panel(container)).toContain('Rétt!');
    expect(panel(container)).toContain(SECOND_TRY_NOT_COUNTED);
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));

    for (let n = 1; n < 10; n++) right(container);
    expect(container.textContent).toContain('9 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(9, 10);
    unmount();
  }, 30_000);

  it("the line names no penalty and ends as the other games' lines do", () => {
    expect(SECOND_TRY_NOT_COUNTED).toMatch(/telst ekki með\.$/);
    expect(SECOND_TRY_NOT_COUNTED).not.toMatch(/stig|kostar|refs/i);
  });

  it('prints the answer when it is wrong too, and the compound is not counted', () => {
    const { container, ui, onComplete, unmount } = mount();
    const item = itemOn(container);
    const rule = wrongRule(container);
    answer(container, !item.verdict.soluble, rule);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    answer(container, !item.verdict.soluble, rule);

    expect(panel(container)).toContain('Rangt');
    expect(panel(container)).toContain(`${item.salt.formula} er torleyst.`);
    expect(panel(container)).toContain(item.verdict.rule.text);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));

    for (let n = 1; n < 10; n++) right(container);
    expect(container.textContent).toContain('9 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(9, 10);
    unmount();
  }, 30_000);
});

describe('the run', () => {
  it('shows no count until it ends, and "Æfa aftur" starts a new one', () => {
    const { container, ui, unmount } = mount();
    for (let n = 0; n < 10; n++) {
      expect(container.textContent).not.toMatch(/\d+ af \d+ rétt/);
      right(container);
    }
    expect(ui.getByRole('heading', { name: '2. Auðleyst eða torleyst?' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(container.textContent).toContain('1/10');
    expect(checked(container)).toEqual([]);
    unmount();
  }, 30_000);

  it('still holds every exception', () => {
    const { container, unmount } = mount();
    const seen: string[] = [];
    for (let n = 0; n < 10; n++) {
      seen.push(itemOn(container).id);
      right(container);
    }
    for (const item of DRILL_ITEMS.filter((d) => d.verdict.byException)) {
      expect(seen, item.salt.formula).toContain(item.id);
    }
    unmount();
  }, 30_000);
});
