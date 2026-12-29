import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WIDE_QUERY } from '@shared/utils';

import App from '../App';
import { GLOSIN_TITLE, GlosinScreen } from '../components/GlosinScreen';
import {
  arrangement,
  givesSolid,
  GLASS_LETTERS,
  PUZZLES,
  solidsByReagent,
  testsThatAlwaysSuffice,
} from '../data/glosin';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * "Hvað er í glösunum?" played through its real cells, selects and buttons.
 *
 * What the tests hold: a pour shows a cloudy glass or a clear one and never
 * names the solid; the bench stays live between the two tries; a first wrong
 * naming hears how many glasses are right and never which; and once the answer
 * is out the table shows it, every cell and every glass.
 *
 * Which glass holds what comes from `arrangement`, the same function the
 * screen reads, so no test here knows the answer by heart. Queries are scoped
 * to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  // Frames run at once, so where focus goes after a commit can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
});

function open(round = 0) {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const view = render(<GlosinScreen round={round} onComplete={onComplete} onBack={onBack} />);
  return { ...view, page: within(view.container), onComplete, onBack };
}

type Page = ReturnType<typeof within>;

const rows = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLTableRowElement>('[data-glosin-table] tbody tr'),
];
const selects = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLSelectElement>('[data-glosin-table] select'),
];
const panel = (container: HTMLElement) => container.querySelector('.feedback-panel');
const verdict = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-verdict]');
const status = (container: HTMLElement) =>
  container.querySelector('[data-glosin-status]')?.textContent;
const tests = (container: HTMLElement) =>
  container.querySelector('[data-glosin-tests]')?.textContent;
const button = (page: Page, name: string) => page.queryByRole('button', { name });
const press = (page: Page, name: string) => fireEvent.click(page.getByRole('button', { name }));

const cellName = (i: number, glass: number, r: number) =>
  `Glas ${GLASS_LETTERS[glass]}, ${PUZZLES[i].reagents[r].formula}`;

/** Picks a cell of puzzle `i` and pours. */
function pour(page: Page, i: number, glass: number, r: number) {
  press(page, `${cellName(i, glass, r)}: óprófað`);
  press(page, 'Helltu saman');
}

function nameGlasses(container: HTMLElement, names: number[]) {
  selects(container).forEach((select, glass) =>
    fireEvent.change(select, { target: { value: String(names[glass]) } })
  );
}

/** A naming with every solution used once and no glass right. */
const noneRight = (held: number[]) => held.map((_, glass) => held[(glass + 1) % held.length]);
/** A naming with every solution used once and all but the last two glasses right. */
const lastTwoSwapped = (held: number[]) => {
  const names = [...held];
  const n = names.length;
  [names[n - 2], names[n - 1]] = [names[n - 1], names[n - 2]];
  return names;
};

/** Names the glasses of puzzle `i` right and goes on. */
function solve(container: HTMLElement, i: number, round = 0) {
  const page = within(container);
  nameGlasses(container, arrangement(i, round));
  press(page, 'Athuga');
  press(page, i === PUZZLES.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
}

/** What every cell of the table shows: `botnfall`, `taert` or `oprofad`, row by row. */
const cells = (container: HTMLElement) =>
  rows(container).map((row) =>
    [...row.querySelectorAll('[data-glosin-cell]')].map((cell) =>
      cell.getAttribute('data-glosin-cell')
    )
  );
/** The same, as the engine has it for puzzle `i` in run `round`. */
const engineCells = (i: number, round = 0) =>
  arrangement(i, round).map((u) =>
    PUZZLES[i].reagents.map((_, r) => (givesSolid(PUZZLES[i], u, r) ? 'botnfall' : 'taert'))
  );

const everySolid = PUZZLES.flatMap((puzzle) =>
  solidsByReagent(puzzle).flatMap((row) => row.solids)
);

describe('the bench as it opens', () => {
  it('lists the solutions, with every cell unpoured and no glass named', () => {
    const { container, page } = open();
    const first = PUZZLES[0];

    expect(page.getByRole('heading', { level: 1 }).textContent).toBe(GLOSIN_TITLE);
    expect(container.querySelector('[aria-label="1 af 3"]')).toBeTruthy();
    for (const solution of first.unknowns) {
      expect(container.querySelector('[data-item-start]')?.textContent).toContain(solution.formula);
    }
    expect(cells(container)).toEqual(first.unknowns.map(() => first.reagents.map(() => 'oprofad')));
    expect(selects(container).map((select) => select.value)).toEqual(['', '', '']);
    expect(tests(container)).toBe('Prófanir: 0');
    expect(status(container)).toBe('Veldu reit í töflunni (glas og merkta lausn) og helltu saman.');
    expect(panel(container)).toBeNull();
  });

  it('cannot check until every glass has a name, nor pour with no cell picked', () => {
    const { container, page } = open();

    expect(page.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    expect(page.getByRole('button', { name: 'Helltu saman' }).getAttribute('aria-disabled')).toBe(
      'true'
    );
    press(page, 'Helltu saman');
    expect(tests(container)).toBe('Prófanir: 0');

    nameGlasses(container, [0, 1]);
    expect(page.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    nameGlasses(container, [0, 1, 2]);
    expect(page.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', false);
  });

  it('offers each glass every solution of the puzzle, and no other', () => {
    const { container } = open();
    for (const select of selects(container)) {
      expect([...select.options].map((option) => option.textContent)).toEqual([
        'Veldu',
        ...PUZZLES[0].unknowns.map((solution) => solution.formula),
      ]);
    }
  });

  it('keeps the book\u2019s table closed until it is asked for', () => {
    const { container } = open();
    const details = container.querySelector('details');
    expect(details?.querySelector('summary')?.textContent).toBe('Leysnireglurnar');
    expect(details?.open).toBe(false);
  });
});

describe('a pour', () => {
  it('picks a cell first, and lets go of it on a second tap', () => {
    const { container, page } = open();
    const cell = page.getByRole('button', { name: `${cellName(0, 0, 0)}: óprófað` });

    fireEvent.click(cell);
    expect(cell.getAttribute('aria-pressed')).toBe('true');
    expect(status(container)).toBe('Valið: AgNO₃ í sýni úr glasi A.');
    expect(page.getByRole('button', { name: 'Helltu saman' }).getAttribute('aria-disabled')).toBe(
      'false'
    );

    fireEvent.click(cell);
    expect(cell.getAttribute('aria-pressed')).toBe('false');
    press(page, 'Helltu saman');
    expect(tests(container)).toBe('Prófanir: 0');
  });

  it('shows a cloudy glass or a clear one, in the cell and in words', () => {
    const { container, page } = open();
    const held = arrangement(0, 0);
    const withSolid = held.findIndex((u) => givesSolid(PUZZLES[0], u, 0));
    const clear = held.findIndex((u) => !givesSolid(PUZZLES[0], u, 0));
    const action = page.getByRole('button', { name: 'Helltu saman' });

    pour(page, 0, withSolid, 0);
    expect(page.getByRole('img', { name: `${cellName(0, withSolid, 0)}: botnfall` })).toBeTruthy();
    expect(status(container)).toBe(
      `AgNO₃ í sýni úr glasi ${GLASS_LETTERS[withSolid]}: botnfall myndast.`
    );
    expect(tests(container)).toBe('Prófanir: 1');

    pour(page, 0, clear, 0);
    expect(page.getByRole('img', { name: `${cellName(0, clear, 0)}: tær lausn` })).toBeTruthy();
    expect(status(container)).toBe(
      `AgNO₃ í sýni úr glasi ${GLASS_LETTERS[clear]}: ekkert botnfall, lausnin er áfram tær.`
    );
    expect(tests(container)).toBe('Prófanir: 2');
    // The action is one button throughout, so focus stays where the hand is.
    expect(page.getByRole('button', { name: 'Helltu saman' })).toBe(action);
  });

  it('never names the solid: a glass tells no more than a real one would', () => {
    const { container, page } = open();
    for (let i = 0; i < PUZZLES.length; i += 1) {
      PUZZLES[i].unknowns.forEach((_, glass) =>
        PUZZLES[i].reagents.forEach((__, r) => pour(page, i, glass, r))
      );
      const text = container.textContent ?? '';
      const named = everySolid.filter(
        // A solid that is also one of the solutions on the bench is named as that.
        (solid) =>
          text.includes(solid) &&
          ![...PUZZLES[i].unknowns, ...PUZZLES[i].reagents].some((s) => s.formula === solid)
      );
      expect(named, `puzzle ${i + 1}`).toEqual([]);
      solve(container, i);
    }
  });

  it('gives what the engine gives, in every cell of every puzzle', () => {
    const { container, page } = open();
    for (let i = 0; i < PUZZLES.length; i += 1) {
      PUZZLES[i].unknowns.forEach((_, glass) =>
        PUZZLES[i].reagents.forEach((__, r) => pour(page, i, glass, r))
      );
      expect(cells(container), `puzzle ${i + 1}`).toEqual(engineCells(i));
      expect(tests(container)).toBe(
        `Prófanir: ${PUZZLES[i].unknowns.length * PUZZLES[i].reagents.length}`
      );
      solve(container, i);
    }
  });

  it('cannot be poured twice: a poured cell is no longer a button', () => {
    const { page } = open();
    pour(page, 0, 0, 0);
    expect(button(page, `${cellName(0, 0, 0)}: óprófað`)).toBeNull();
  });
});

describe('a solution named for two glasses', () => {
  it('is asked about, and no try is used', () => {
    const { container, page } = open();
    nameGlasses(container, [0, 0, 1]);
    press(page, 'Athuga');

    expect(page.getByRole('alert').textContent).toBe(
      'NaCl er valið fyrir tvö glös. Hver lausn er aðeins í einu glasi.'
    );
    expect(panel(container)).toBeNull();
    expect(button(page, 'Athuga')).toBeTruthy();

    // Changing a name takes the line away.
    nameGlasses(container, noneRight(arrangement(0, 0)));
    expect(page.queryByRole('alert')).toBeNull();
    // Both tries are still there: this wrong naming is the first.
    press(page, 'Athuga');
    expect(panel(container)?.textContent).toContain('Rangt');
    expect(button(page, 'Reyna aftur')).toBeTruthy();
  });
});

describe('the first wrong naming', () => {
  it('says that no glass is right, and not which solution is where', () => {
    const { container, page } = open();
    nameGlasses(container, noneRight(arrangement(0, 0)));
    press(page, 'Athuga');

    expect(panel(container)?.textContent).toContain('Rangt');
    expect(panel(container)?.textContent).toContain(
      'Ekkert glas er rétt merkt. Berðu prófanirnar saman við leysnireglurnar. Þú mátt prófa meira.'
    );
    expect(container.querySelector('[data-glosin-held]')).toBeNull();
    expect(panel(container)?.textContent).not.toContain('Botnfall með');
    // No cell was poured, and the verdict has poured none.
    expect(
      cells(container)
        .flat()
        .every((cell) => cell === 'oprofad')
    ).toBe(true);
    expect(button(page, 'Reyna aftur')).toBeTruthy();
    expect(button(page, 'Næsta')).toBeTruthy();
    expect(document.activeElement).toBe(verdict(container));
  });

  it('counts the glasses that are right, one and several', () => {
    const { container, page } = open();
    nameGlasses(container, lastTwoSwapped(arrangement(0, 0)));
    press(page, 'Athuga');
    expect(panel(container)?.textContent).toContain('1 af 3 glösum er rétt merkt.');

    press(page, 'Næsta');
    nameGlasses(container, lastTwoSwapped(arrangement(1, 0)));
    press(page, 'Athuga');
    expect(panel(container)?.textContent).toContain('2 af 4 glösum eru rétt merkt.');
  });

  it('pours nothing while the verdict stands, though a cell was picked before it', () => {
    const { container, page } = open();
    press(page, `${cellName(0, 1, 0)}: óprófað`);
    nameGlasses(container, noneRight(arrangement(0, 0)));
    press(page, 'Athuga');
    press(page, 'Helltu saman');

    expect(tests(container)).toBe('Prófanir: 0');
    expect(cells(container).flat()).toEqual(
      cells(container)
        .flat()
        .map(() => 'oprofad')
    );

    // The pick is still there when the bench opens again.
    press(page, 'Reyna aftur');
    press(page, 'Helltu saman');
    expect(tests(container)).toBe('Prófanir: 1');
  });

  it('closes the bench while the verdict stands', () => {
    const { container, page } = open();
    nameGlasses(container, noneRight(arrangement(0, 0)));
    press(page, 'Athuga');

    expect(selects(container).every((select) => select.disabled)).toBe(true);
    expect(page.getByRole('button', { name: `${cellName(0, 0, 0)}: óprófað` })).toHaveProperty(
      'disabled',
      true
    );
    expect(page.getByRole('button', { name: 'Helltu saman' }).getAttribute('aria-disabled')).toBe(
      'true'
    );
  });
});

describe('Reyna aftur', () => {
  it('opens the bench again with the names and the tests as they were', () => {
    const { container, page } = open();
    const wrong = noneRight(arrangement(0, 0));
    pour(page, 0, 0, 0);
    nameGlasses(container, wrong);
    press(page, 'Athuga');
    press(page, 'Reyna aftur');

    expect(panel(container)).toBeNull();
    expect(selects(container).map((select) => Number(select.value))).toEqual(wrong);
    expect(selects(container).every((select) => !select.disabled)).toBe(true);
    expect(tests(container)).toBe('Prófanir: 1');
    expect(document.activeElement).toBe(container.querySelector('[data-glosin-table]'));

    // More may be poured before the second try.
    pour(page, 0, 1, 0);
    expect(tests(container)).toBe('Prófanir: 2');
  });

  it('counts a right second naming', () => {
    const { container, page, onComplete } = open();
    nameGlasses(container, noneRight(arrangement(0, 0)));
    press(page, 'Athuga');
    press(page, 'Reyna aftur');
    nameGlasses(container, arrangement(0, 0));
    press(page, 'Athuga');
    expect(panel(container)?.textContent).toContain('Rétt!');
    expect(button(page, 'Reyna aftur')).toBeNull();

    press(page, 'Næsta');
    solve(container, 1);
    solve(container, 2);
    expect(onComplete).toHaveBeenCalledWith(3, 3);
  });
});

describe('once the answer is out', () => {
  function twiceWrong(i: number) {
    const view = open();
    for (let before = 0; before < i; before += 1) solve(view.container, before);
    const held = arrangement(i, 0);
    nameGlasses(view.container, noneRight(held));
    press(view.page, 'Athuga');
    press(view.page, 'Reyna aftur');
    nameGlasses(view.container, lastTwoSwapped(held));
    press(view.page, 'Athuga');
    return { ...view, held };
  }

  it('shows in every row what the glass held, and what was named instead', () => {
    const { container, held } = twiceWrong(1);
    const puzzle = PUZZLES[1];
    const named = lastTwoSwapped(held);

    expect(panel(container)?.textContent).toContain('Rangt');
    expect(panel(container)?.textContent).toContain(
      'Taflan sýnir nú hvað var í hverju glasi og hvar botnfall myndast.'
    );
    const shown = [...container.querySelectorAll('[data-glosin-held]')].map((cell) =>
      [...cell.children].map((line) => line.textContent)
    );
    expect(shown).toEqual(
      held.map((u, glass) =>
        named[glass] === u
          ? [puzzle.unknowns[u].formula]
          : [puzzle.unknowns[u].formula, `svarið þitt: ${puzzle.unknowns[named[glass]].formula}`]
      )
    );
    expect(selects(container)).toEqual([]);
  });

  it('shows what every test gives, and which of them the student poured', () => {
    const view = open();
    pour(view.page, 0, 1, 0);
    nameGlasses(view.container, noneRight(arrangement(0, 0)));
    press(view.page, 'Athuga');
    press(view.page, 'Reyna aftur');
    press(view.page, 'Athuga');

    expect(cells(view.container)).toEqual(engineCells(0));
    const poured = [...view.container.querySelectorAll('[data-glosin-cell]')].map((cell) =>
      cell.hasAttribute('data-glosin-poured')
    );
    expect(poured).toEqual([false, false, true, false, false, false]);
    expect(tests(view.container)).toBe('Prófanir: 1');
  });

  it('names the solid of each labelled solution, and takes the pouring away', () => {
    const { container, page } = twiceWrong(0);

    // In jsdom the layout is the phone's, where the lines follow the verdict.
    const lines = [...(verdict(container)?.querySelectorAll('[data-glosin-solids] li') ?? [])].map(
      (line) => line.textContent
    );
    expect(lines).toEqual(['Botnfall með AgNO₃: AgCl og Ag₂CO₃.', 'Botnfall með CaCl₂: CaCO₃.']);
    expect(button(page, 'Helltu saman')).toBeNull();
    expect(container.querySelector('[data-glosin-status]')).toBeNull();
    expect(button(page, 'Reyna aftur')).toBeNull();
    expect(button(page, 'Næsta')).toBeTruthy();
    // Nothing is said about the number of tests under a wrong answer.
    expect(container.querySelector('[data-glosin-enough]')).toBeNull();
    expect(document.activeElement).toBe(verdict(container));
  });

  it('says for every puzzle which solids form, from the engine', () => {
    const { container } = open();
    for (let i = 0; i < PUZZLES.length; i += 1) {
      nameGlasses(container, arrangement(i, 0));
      press(within(container), 'Athuga');
      const lines = [...(verdict(container)?.querySelectorAll('li') ?? [])].map(
        (line) => line.textContent
      );
      expect(lines.length, `puzzle ${i + 1}`).toBe(PUZZLES[i].reagents.length);
      solidsByReagent(PUZZLES[i]).forEach((row, r) => {
        expect(lines[r]).toContain(`Botnfall með ${row.reagent}: `);
        for (const solid of row.solids) expect(lines[r]).toContain(solid);
      });
      press(within(container), i === PUZZLES.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
    }
  });
});

describe('the table once it shows tests that were not poured', () => {
  const legend = (container: HTMLElement) => container.querySelector('[data-glosin-unpoured]');

  it('says what the dashed cells are, and only then', () => {
    const { container, page } = open();
    pour(page, 0, 0, 0);
    expect(legend(container)).toBeNull();

    // A first wrong verdict reveals no cell, so there is nothing to explain yet.
    nameGlasses(container, noneRight(arrangement(0, 0)));
    press(page, 'Athuga');
    expect(legend(container)).toBeNull();

    press(page, 'Reyna aftur');
    nameGlasses(container, arrangement(0, 0));
    press(page, 'Athuga');
    expect(legend(container)?.textContent?.trim()).toBe('ekki prófað');
  });

  it('says nothing of them where every test was poured', () => {
    const { container, page } = open();
    PUZZLES[0].unknowns.forEach((_, glass) =>
      PUZZLES[0].reagents.forEach((__, r) => pour(page, 0, glass, r))
    );
    nameGlasses(container, arrangement(0, 0));
    press(page, 'Athuga');
    expect(legend(container)).toBeNull();
  });
});

describe('the layout', () => {
  it('reads the column heading "Glas" out on a phone without printing it there', () => {
    // The column is one letter wide on a phone, where the word broke in two.
    const { container } = open();
    const heading = container.querySelector('[data-glosin-table] thead th span');
    expect(heading?.textContent).toBe('Glas');
    expect(heading?.className).toContain('phone:sr-only');
  });

  it('keeps full touch height under a finger and is lower under a mouse', () => {
    const { container } = open();
    for (const control of container.querySelectorAll(
      '[data-glosin-table] tbody button, [data-glosin-table] select'
    )) {
      expect(control.className).toContain('pointer-coarse:min-h-11');
    }
  });

  describe('on a laptop', () => {
    const narrow = window.matchMedia;
    afterEach(() => {
      window.matchMedia = narrow;
    });
    beforeEach(() => {
      window.matchMedia = vi.fn((query: string) => ({
        matches: query === WIDE_QUERY,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })) as unknown as typeof window.matchMedia;
    });

    it('puts the solids beside the table, so the verdict under it stays short', () => {
      const { container, page } = open();
      nameGlasses(container, arrangement(0, 0));
      press(page, 'Athuga');

      const beside = container.querySelector('[data-lab-controls]');
      expect(beside?.querySelector('[data-glosin-solids]')).toBeTruthy();
      expect(beside?.querySelector('[data-glosin-enough]')).toBeTruthy();
      expect(verdict(container)?.querySelector('[data-glosin-solids]')).toBeNull();
      // Said once, wherever it stands.
      expect(container.querySelectorAll('[data-glosin-solids]').length).toBe(1);
      expect(beside?.contains(page.getByRole('button', { name: 'Næsta' }))).toBe(true);
    });

    it('keeps the pouring beside the table until the answer is out', () => {
      const { container, page } = open();
      const beside = container.querySelector('[data-lab-controls]');
      expect(beside?.contains(page.getByRole('button', { name: 'Helltu saman' }))).toBe(true);

      nameGlasses(container, noneRight(arrangement(0, 0)));
      press(page, 'Athuga');
      expect(beside?.contains(page.getByRole('button', { name: 'Helltu saman' }))).toBe(true);
      expect(container.querySelector('[data-glosin-solids]')).toBeNull();
    });
  });
});

describe('a right naming', () => {
  const enough = (container: HTMLElement) =>
    container.querySelector('[data-glosin-enough]')?.textContent;
  const always = (i: number) =>
    `${testsThatAlwaysSuffice(PUZZLES[i])} vel valdar prófanir duga alltaf, hvernig sem lausnirnar lenda í glösunum.`;

  it('says how many tests were used and how many always suffice', () => {
    const { container, page } = open();
    pour(page, 0, 0, 0);
    pour(page, 0, 1, 0);
    nameGlasses(container, arrangement(0, 0));
    press(page, 'Athuga');

    expect(panel(container)?.textContent).toContain('Rétt!');
    expect(panel(container)?.textContent).toContain('Öll glösin eru rétt merkt.');
    expect(enough(container)).toBe(`Þú gerðir 2 prófanir. ${always(0)}`);
    // The table is the answer here too: the cells that were not poured are shown.
    expect(cells(container)).toEqual(engineCells(0));
  });

  it('words one test and none', () => {
    const { container, page } = open();
    pour(page, 0, 0, 0);
    nameGlasses(container, arrangement(0, 0));
    press(page, 'Athuga');
    expect(enough(container)).toBe(`Þú gerðir 1 prófun. ${always(0)}`);

    press(page, 'Næsta');
    nameGlasses(container, arrangement(1, 0));
    press(page, 'Athuga');
    expect(enough(container)).toBe(`Þú merktir glösin án þess að prófa. ${always(1)}`);
  });
});

describe('the run', () => {
  it('starts every puzzle with a clean bench', () => {
    const { container, page } = open();
    pour(page, 0, 0, 0);
    solve(container, 0);

    expect(container.querySelector('[aria-label="2 af 3"]')).toBeTruthy();
    expect(
      cells(container)
        .flat()
        .every((cell) => cell === 'oprofad')
    ).toBe(true);
    expect(selects(container).map((select) => select.value)).toEqual(['', '', '', '']);
    expect(tests(container)).toBe('Prófanir: 0');
    expect(panel(container)).toBeNull();
    expect(document.activeElement).toBe(container.querySelector('[data-item-start]'));
  });

  it('ends N af 3 rétt and reports once', () => {
    const { container, page, onComplete } = open();
    solve(container, 0);
    // The second puzzle goes wrong twice.
    nameGlasses(container, noneRight(arrangement(1, 0)));
    press(page, 'Athuga');
    press(page, 'Reyna aftur');
    press(page, 'Athuga');
    press(page, 'Næsta');
    solve(container, 2);

    expect(container.querySelector('[data-result]')?.textContent).toBe('2 af 3 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(2, 3);
  });

  it('keeps the glasses where they are when the saved count goes up, and deals anew on "again"', () => {
    const onComplete = vi.fn();
    const { container, rerender } = render(
      <GlosinScreen round={0} onComplete={onComplete} onBack={vi.fn()} />
    );
    const page = within(container);
    const play = (round: number) => (
      <GlosinScreen round={round} onComplete={onComplete} onBack={vi.fn()} />
    );

    // The menu saves the run as the result opens; a count that moves mid-run moves no glass.
    rerender(play(1));
    PUZZLES[0].unknowns.forEach((_, glass) =>
      PUZZLES[0].reagents.forEach((__, r) => pour(page, 0, glass, r))
    );
    expect(cells(container)).toEqual(engineCells(0, 0));
    for (let i = 0; i < PUZZLES.length; i += 1) solve(container, i, 0);

    press(page, 'Æfa aftur');
    PUZZLES[0].unknowns.forEach((_, glass) =>
      PUZZLES[0].reagents.forEach((__, r) => pour(page, 0, glass, r))
    );
    expect(cells(container)).toEqual(engineCells(0, 1));
    expect(engineCells(0, 1)).not.toEqual(engineCells(0, 0));
  });
});

describe('on the menu', () => {
  it('is a practice card that keeps its best run and counts the runs', () => {
    const { container } = render(<App />);
    const page = within(container);
    const card = () => container.querySelector('[data-phase-card="glosin"]');

    expect(card()?.textContent).toContain('Æfing');
    expect(card()?.textContent).toContain(GLOSIN_TITLE);
    fireEvent.click(card()!);
    for (let i = 0; i < PUZZLES.length; i += 1) solve(container, i, 0);
    expect(container.querySelector('[data-result]')?.textContent).toBe('3 af 3 rétt');
    expect(localStorage.getItem('utfellingarhvorf-progress')).toContain('"glosinRounds":1');

    press(page, 'Til baka í valmynd');
    expect(card()?.textContent).toContain('3 af 3 rétt');

    // The next visit meets the solutions in other glasses.
    fireEvent.click(card()!);
    PUZZLES[0].unknowns.forEach((_, glass) =>
      PUZZLES[0].reagents.forEach((__, r) => pour(page, 0, glass, r))
    );
    expect(cells(container)).toEqual(engineCells(0, 1));
  });
});
