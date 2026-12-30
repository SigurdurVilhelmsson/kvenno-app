import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChainBuilder } from '../components/ChainBuilder';
import { problems, problemsForSet, type Problem } from '../data/problems';
import { ratioById } from '../data/ratios';
import { correctionPrompt, solveChain, type ChainSlot } from '../engine/chain';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * The two questions ChainBuilder asks around a run of the chain: which unit
 * survives (part 2, before the run), and how to repair a chain that broke (every
 * set, after it). These tests hold what each question shows, that each is
 * picked first and committed second, and what its outcome claims.
 *
 * Queries are scoped to the rendered container, and every test cleans up after
 * itself: the repo runs vitest with retries.
 */

clockPastNextGuard();

type View = ReturnType<typeof render>;

const tapCard = (view: View, labelPart: string) =>
  fireEvent.click(
    view.getAllByRole('button').find((b) => b.getAttribute('aria-label')?.includes(labelPart))!
  );

const press = (view: View, name: string) => fireEvent.click(view.getByRole('button', { name }));
const pick = (view: View, name: string) => fireEvent.click(view.getByRole('radio', { name }));

function renderSet(set: 'aefa' | 'beita'): View {
  return render(
    <ChainBuilder
      title={set === 'aefa' ? '2. Keðjur í tveimur skrefum' : '3. Lengri keðjur með efnajöfnum'}
      problems={problemsForSet(set)}
      predictBeforeSolving={set === 'aefa'}
      onComplete={() => {}}
      onBack={() => {}}
    />
  );
}

/**
 * Every button and option that follows a commit ignores a press within 400 ms
 * of appearing (the double-tap guard). Under fake timers `performance.now` is
 * fake too, so move it past the guard before the next press, as a student would.
 */
function pastGuard() {
  act(() => {
    vi.advanceTimersByTime(400);
  });
}

/** Skip to the end of the worked solution and let it settle into its outcome. */
function toOutcome(view: View) {
  pastGuard();
  press(view, 'Sýna öll skrefin strax');
  act(() => {
    vi.advanceTimersByTime(700);
  });
  pastGuard();
}

/** Run the chain on the board to the end of the worked solution (part 3, no prediction). */
function solveOnBeita(view: View) {
  press(view, 'Athuga');
  toOutcome(view);
}

/** Pick an outcome for the chain, commit it, and run to the end (part 2). */
function predictOnAefa(view: View, unit: string) {
  press(view, 'Athuga');
  pastGuard();
  pick(view, unit);
  press(view, 'Sjá hvað gerist');
  toOutcome(view);
}

/** Everything the chain's run ended in: the verdict, the prediction, the repair. */
const outcome = (view: View): HTMLElement => {
  const found = view.container.querySelector<HTMLElement>('[data-outcome]');
  expect(found, 'the outcome did not appear').not.toBeNull();
  return found!;
};

/** The labels of the repairs on offer, in the order they are on screen. */
const fixOptions = (view: View): string[] =>
  within(outcome(view))
    .getAllByRole('radio')
    .map((b) => b.textContent ?? '');

/** Pick a repair and commit it, and return the verdict on it. */
function checkFix(view: View, label: string): HTMLElement {
  pick(view, label);
  press(view, 'Athuga');
  const verdicts = within(outcome(view)).getAllByRole('group', { name: 'Niðurstaða' });
  // One verdict panel at a time: what went wrong has become a plain line.
  expect(verdicts).toHaveLength(1);
  return verdicts[0];
}

/**
 * B1 starts from 5,00 g Mg and asks for g MgO. Each chain below breaks in a
 * different way, and each of the three prompts has its own correct repair.
 */
const BRANCHES: { name: string; build: (view: View) => void; correct: string }[] = [
  {
    name: 'an upside-down ratio',
    build: (view) => tapCard(view, ': 24,31 g Mg'),
    correct: 'Snúa hlutfallinu við',
  },
  {
    name: 'a ratio for the wrong substance',
    build: (view) => tapCard(view, ': 32,00 g O₂'),
    correct: 'Fjarlægja hlutfallið og velja annað',
  },
  {
    name: 'a clean chain that stops short',
    build: (view) => {
      tapCard(view, ': 24,31 g Mg');
      press(view, 'Snúa við hlutfalli númer 1');
    },
    correct: 'Bæta við hlutfalli aftast',
  },
];

describe('the repair question does not give its answer away', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each(BRANCHES)(
    'after $name, the right repair is not always in one place',
    ({ build, correct }) => {
      // Math.random steers every shuffle in the component. Under a shuffle the
      // three draws below put the right option in different places; with the
      // options in their authored order it is first every time.
      const positions = new Set<number>();
      for (const draw of [0, 0.5, 0.99]) {
        vi.spyOn(Math, 'random').mockReturnValue(draw);
        const view = renderSet('beita');
        build(view);
        solveOnBeita(view);

        const options = fixOptions(view);
        expect(options).toHaveLength(3);
        expect(options.filter((o) => o === correct)).toHaveLength(1);
        positions.add(options.indexOf(correct));

        cleanup();
        vi.restoreAllMocks();
      }
      expect(
        positions.size,
        `"${correct}" sat at index ${[...positions]} on every draw`
      ).toBeGreaterThan(1);
    }
  );

  it.each(BRANCHES)('after $name, a pick is not marked until Athuga', ({ build, correct }) => {
    const view = renderSet('beita');
    build(view);
    solveOnBeita(view);

    // The chain's own verdict is the only one so far, and it is Rangt.
    const before = within(outcome(view)).getAllByRole('group', { name: 'Niðurstaða' });
    expect(before).toHaveLength(1);
    expect(before[0].textContent).toContain('Rangt');

    const check = view.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(check.disabled).toBe(true);
    pick(view, correct);
    expect(check.disabled).toBe(false);
    // Picked, not marked: no option carries a verdict's colour, before or after.
    for (const option of within(outcome(view)).getAllByRole('radio')) {
      expect(option.className).not.toMatch(/green|red/);
    }
    expect(within(outcome(view)).getAllByRole('group', { name: 'Niðurstaða' })).toEqual(before);

    const verdict = checkFix(view, correct);
    expect(verdict.textContent).toContain('Rétt!');
    for (const option of within(outcome(view)).getAllByRole('radio')) {
      expect(option.className).not.toMatch(/green|red/);
      expect((option as HTMLButtonElement).disabled).toBe(true);
    }
    // The verdict panel says Rétt! itself; the reason under it does not say it again.
    expect(verdict.textContent).not.toMatch(/Rétt\. /);
  });

  it('a wrong repair is told why, and asked again in the same order', () => {
    const view = renderSet('beita');
    BRANCHES[0].build(view);
    solveOnBeita(view);

    const before = fixOptions(view);
    const wrong = before.find((o) => o !== BRANCHES[0].correct)!;
    const verdict = checkFix(view, wrong);
    expect(verdict.textContent).toContain('Rangt');
    // It is a step that must be right before the board comes back: no way past it.
    expect(view.queryByRole('button', { name: 'Áfram' })).toBeNull();
    expect(view.queryByRole('button', { name: 'Næsta' })).toBeNull();

    pastGuard();
    press(view, 'Reyna aftur');

    expect(fixOptions(view)).toEqual(before);
    // Nothing is picked, and what went wrong is a verdict again.
    for (const option of view.getAllByRole('radio')) {
      expect(option.getAttribute('aria-checked')).toBe('false');
    }
    expect((view.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
    expect(within(outcome(view)).getAllByRole('group', { name: 'Niðurstaða' })).toHaveLength(1);
  });

  it('a double tap on Athuga does not carry the repair out unread', () => {
    const view = renderSet('beita');
    BRANCHES[0].build(view);
    solveOnBeita(view);

    pick(view, BRANCHES[0].correct);
    press(view, 'Athuga');
    // The second tap of the double tap lands on Áfram, which stands where Athuga did.
    press(view, 'Áfram');
    expect(view.getByRole('button', { name: 'Áfram' })).toBeTruthy();

    pastGuard();
    press(view, 'Áfram');
    // The board is back, with the card turned the right way up.
    expect(view.getByRole('button', { name: 'Snúa við hlutfalli númer 1' })).toBeTruthy();
    expect(view.container.querySelector('[data-outcome]')).toBeNull();
  });
});

describe('the prediction', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  /** A1: 5,00 g Mg to atoms of Mg, built correctly. */
  const buildA1 = (view: View) => {
    tapCard(view, ': 24,31 g Mg');
    press(view, 'Snúa við hlutfalli númer 1');
    tapCard(view, 'atóm Mg jafngildir');
  };

  const predictionPanel = (view: View): HTMLElement =>
    view.getByRole('group', { name: /Hvaða eining stendur eftir/ });

  it('shows the chain it tells the student to look at', () => {
    const view = renderSet('aefa');
    buildA1(view);
    press(view, 'Athuga');

    const panel = predictionPanel(view);
    expect(panel.textContent).toContain('Spá');
    expect(panel.textContent).toContain('Horfðu á keðjuna sem þú byggðir');
    // The starting measurement and both placed ratios, as the student built them.
    expect(panel.textContent).toContain('5,00');
    expect(panel.textContent).toContain('24,31');
    expect(panel.textContent).toContain('10²³');
  });

  it('shows the chain read-only, so it cannot be changed after the options are seen', () => {
    const view = renderSet('aefa');
    buildA1(view);
    press(view, 'Athuga');

    const names = within(predictionPanel(view))
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent);
    expect(names).toEqual(['Sjá hvað gerist']);
  });

  it('can be changed until Sjá hvað gerist, which waits for a pick', () => {
    const view = renderSet('aefa');
    buildA1(view);
    press(view, 'Athuga');
    pastGuard();

    const see = view.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement;
    expect(see.disabled).toBe(true);
    pick(view, 'g Mg');
    expect(see.disabled).toBe(false);
    pick(view, 'atóm Mg');
    const checked = view
      .getAllByRole('radio')
      .filter((o) => o.getAttribute('aria-checked') === 'true');
    expect(checked.map((o) => o.textContent)).toEqual(['atóm Mg']);
    // A pick is orange, never a verdict's green or red, and nothing has been said yet.
    for (const option of view.getAllByRole('radio')) {
      expect(option.className).not.toMatch(/green|red/);
    }
    expect(view.queryByText(/Spáin stóðst/)).toBeNull();
  });

  it('that held for a chain that works says so under a right verdict', () => {
    const view = renderSet('aefa');
    buildA1(view);
    predictOnAefa(view, 'atóm Mg');

    const text = outcome(view).textContent ?? '';
    expect(text).toContain('Rétt!');
    expect(text).toContain('Spáin stóðst');
    expect(text).not.toContain('Spáin stóðst ekki');
    expect(text).toContain('Keðjan endar í einingunni atóm Mg, eins og þú spáðir.');
  });

  it('that did not hold says what was predicted and where the chain ends', () => {
    const view = renderSet('aefa');
    buildA1(view);
    // The starting unit is always offered, and here it is wrong.
    predictOnAefa(view, 'g Mg');

    const text = outcome(view).textContent ?? '';
    // The chain is right all the same: a prediction is never the verdict.
    expect(text).toContain('Rétt!');
    expect(text).toContain('Spáin stóðst ekki');
    expect(text).toContain('Þú spáðir einingunni g Mg, en keðjan endar í einingunni atóm Mg.');
  });

  it('that held for a chain that breaks is still a prediction that held', () => {
    const view = renderSet('aefa');
    // Molar mass as written, so g Mg lands on top and nothing cancels.
    tapCard(view, ': 24,31 g Mg');
    predictOnAefa(view, 'g Mg·g Mg / mól Mg');

    const text = outcome(view).textContent ?? '';
    expect(text).toContain('Rangt');
    expect(text).toContain('Spáin stóðst');
    expect(text).not.toContain('Spáin stóðst ekki');
    expect(text).toContain(
      'Keðjan endar í einingunni g Mg·g Mg / mól Mg, eins og þú spáðir, en það er ekki markið.'
    );
  });

  it('is not asked in a set without it', () => {
    const view = renderSet('beita');
    tapCard(view, ': 24,31 g Mg');
    solveOnBeita(view);
    expect(outcome(view).textContent).not.toContain('Spáin');
  });
});

describe('a chain that stops short is told how many cards it still needs', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  const WORDS = ['', 'eitt hlutfall', 'tvö hlutföll', 'þrjú hlutföll', 'fjögur hlutföll'];

  const moves = (problem: Problem): ChainSlot[] =>
    problem.poolIds.flatMap((equivalenceId) =>
      (['forward', 'flipped'] as const).map((orientation) => ({ equivalenceId, orientation }))
    );

  /**
   * The fewest cards that finish `chain`, found by trying every extension on the
   * grader itself — deliberately not by the search the prompt uses.
   */
  function fewestToFinish(problem: Problem, chain: ChainSlot[]): number {
    const pool = problem.poolIds.map(ratioById);
    const solvesWithin = (current: ChainSlot[], left: number): boolean => {
      const { status } = solveChain(problem.start, current, pool, problem.target);
      if (status === 'solved') return true;
      if (status !== 'wrong-unit' || left === 0) return false;
      return moves(problem).some((m) => solvesWithin([...current, m], left - 1));
    };
    for (let n = 1; n <= 6; n++) if (solvesWithin(chain, n)) return n;
    throw new Error(`no finish for ${problem.id} within six cards`);
  }

  /** Every clean chain of one or two cards that does not yet reach the target. */
  const shortChains = (problem: Problem): ChainSlot[][] => {
    const pool = problem.poolIds.map(ratioById);
    const ones = moves(problem).map((m) => [m]);
    const twos = ones.flatMap((a) => moves(problem).map((b) => [...a, b]));
    return [...ones, ...twos].filter(
      (chain) => solveChain(problem.start, chain, pool, problem.target).status === 'wrong-unit'
    );
  };

  it.each(problems.map((p) => [p.id, p] as const))('%s', (_id, problem) => {
    const pool = problem.poolIds.map(ratioById);
    const chains = shortChains(problem);
    expect(chains.length).toBeGreaterThan(0);
    for (const chain of chains) {
      const prompt = correctionPrompt(
        solveChain(problem.start, chain, pool, problem.target),
        problem.target,
        pool
      );
      const addStep = prompt?.options.find((o) => o.id === 'addStep');
      const n = fewestToFinish(problem, chain);
      expect(addStep?.explanation, chain.map((c) => c.equivalenceId).join(' → ')).toContain(
        `þarf ${WORDS[n]} í viðbót`
      );
    }
  });

  it('on screen: B1 after its first card needs two more, not one', () => {
    vi.useFakeTimers();
    const view = renderSet('beita');
    tapCard(view, ': 24,31 g Mg');
    press(view, 'Snúa við hlutfalli númer 1');
    solveOnBeita(view);

    const verdict = checkFix(view, 'Bæta við hlutfalli aftast');
    expect(verdict.textContent).toContain('Rétt!');
    expect(verdict.textContent).toContain(
      'Keðjan endar í einingunni mól Mg og þarf tvö hlutföll í viðbót til að komast í g MgO'
    );
  });
});

describe('after a wrong turn, the shortest repair is the right one (decision 61 (a))', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  /** g Mg → mól Mg → mól O₂ on B1: a clean chain that took a wrong turn. */
  const downTheDistractor = (view: View) => {
    tapCard(view, ': 24,31 g Mg');
    press(view, 'Snúa við hlutfalli númer 1');
    tapCard(view, '2 mól Mg jafngildir 1 mól O₂');
    press(view, 'Snúa við hlutfalli númer 2');
    solveOnBeita(view);
  };

  it('on screen: B1 down the O₂ distractor is told to remove it, and removing takes it off', () => {
    // The old prompt said add three more cards, which only works by doubling
    // back through mól Mg, and its "remove" said removal moved the chain
    // further from the target. Without the last card it is two from g MgO. The
    // chain is checked by every route in shortest-repair.test.ts; this is the
    // board doing what the prompt says.
    vi.useFakeTimers();
    const view = renderSet('beita');
    downTheDistractor(view);

    const verdict = checkFix(view, 'Fjarlægja síðasta hlutfallið');
    expect(verdict.textContent).toContain('Rétt!');
    expect(verdict.textContent).toContain(
      'Síðasta hlutfallið leiddi þig frá markinu. Án þess ertu aftur í mól Mg og þarft aðeins tvö hlutföll í viðbót til að komast í g MgO.'
    );
    pastGuard();
    press(view, 'Áfram');

    // The wrong turn is gone and the first card stays.
    expect(view.queryByRole('button', { name: 'Fjarlægja hlutfall númer 2' })).toBeNull();
    expect(view.getByRole('button', { name: 'Fjarlægja hlutfall númer 1' })).toBeTruthy();
  });

  it('on screen: adding a card there is the long way round, and is not marked right', () => {
    vi.useFakeTimers();
    const view = renderSet('beita');
    downTheDistractor(view);

    const verdict = checkFix(view, 'Bæta við hlutfalli aftast');
    expect(verdict.textContent).toContain('Rangt');
    expect(verdict.textContent).toContain('Það gengi upp, en það er lengri leiðin.');
    // It says why and stops there: which repair is shorter is the student's to find.
    expect(verdict.textContent).not.toContain('síðasta hlutfallsins');
    pastGuard();
    expect(view.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });
});
