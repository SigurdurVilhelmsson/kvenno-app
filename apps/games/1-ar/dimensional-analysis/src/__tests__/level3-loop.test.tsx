// @vitest-environment jsdom
/**
 * Stig 3's practice loop: what a try is told, and what counts.
 *
 * The level is on the shared loop (`docs/game-ux-standard.md`). A wrong first
 * try is told what the answer shows and keeps the answer back; a right second
 * try counts; a second wrong try prints the answer, and only then does the
 * worked solution open. The run ends in a result screen, `N af M rétt`.
 *
 * What it replaced: a composite score (answer 40 %, method 30 %, explanation
 * 20 %, efficiency 10 %) that printed `Gott!` over a wrong answer, a mastery
 * line of 75 %, and the whole solution after one try.
 *
 * Queries are scoped to the rendered container (the repo runs vitest with
 * `retry: 2`).
 */

import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { EXPLANATION_NOTE, INTRO_HELP, Level3 } from '../components/Level3';
import { level3Challenges, type Level3Challenge } from '../data/challenges';

clockPastNextGuard();

const run = vi.hoisted(() => ({ current: [] as Level3Challenge[] }));
vi.mock('../utils/level3Run', () => ({
  LEVEL_3_RUN_LENGTH: 12,
  buildLevel3Run: () => run.current,
}));

const EXPLANATION = 'Ég umbreytti einingunum skref fyrir skref með stuðlum.';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function byId(id: string): Level3Challenge {
  const item = level3Challenges.find((c) => c.id === id);
  if (!item) throw new Error(`${id} is not in the pool`);
  return item;
}

/** A real-world item, graded on the typed answer alone; the answer is 4. */
function realWorld(n: number): Level3Challenge {
  return {
    id: `TEST-${n}`,
    type: 'real_world',
    prompt: `Dæmi ${n}: Þú átt 2 kg af hveiti og hvert deig þarf 500 g. Hversu mörg deig?`,
    startValue: 2,
    startUnit: 'kg',
    portionSize: 500,
    portionUnit: 'g',
    expectedAnswer: 4,
    requireInteger: true,
    explanation: '2000 g ÷ 500 g = 4 deig.',
  };
}

function renderRun(items: Level3Challenge[]) {
  run.current = items;
  const onComplete = vi.fn();
  const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  const view = within(container);
  fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
  const button = (name: string) => view.queryByRole('button', { name }) as HTMLButtonElement | null;
  const press = (name: string) => fireEvent.click(view.getByRole('button', { name }));
  const type = (typed: string) =>
    fireEvent.change(view.getByPlaceholderText('Sláðu inn svar'), { target: { value: typed } });
  const explain = () =>
    fireEvent.change(view.getByLabelText(/Útskýring/), { target: { value: EXPLANATION } });
  const answer = (typed: string) => {
    type(typed);
    explain();
    press('Athuga');
  };
  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? null;
  return { container, view, button, press, type, explain, answer, verdict, onComplete };
}

describe('a first wrong try keeps the answer back', () => {
  it('offers a second try and the next challenge, and no solution yet', () => {
    const { container, answer, verdict, button } = renderRun([byId('L3-2'), realWorld(2)]);
    answer('25');
    expect(verdict()).toContain('Rangt');
    expect(verdict()).not.toContain('Rétt svar');
    expect(verdict()).not.toContain('0,25');
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeTruthy();
    expect(container.querySelector('[data-solution]')).toBeNull();
    expect(container.textContent).not.toContain('Útskýring á villunni');
  });

  it('says so when the digits are right and the size is not', () => {
    // María's own answer: the factor upside down, a million times too large.
    const { answer, verdict } = renderRun([byId('L3-2')]);
    answer('250000');
    expect(verdict()).toContain('Tölustafirnir eru réttir en talan er ekki af réttri stærð.');
  });

  it('a right second try counts', () => {
    const { container, answer, press, type, verdict, onComplete } = renderRun([byId('L3-2')]);
    answer('25');
    press('Reyna aftur');
    expect(verdict()).toBeNull();
    type('0,25');
    press('Athuga');
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).toContain('Svarið er 0,25 L.');
    expect(container.querySelector('[data-solution]')).toBeTruthy();
    press('Sjá niðurstöður');
    expect(container.textContent).toContain('1 af 1 rétt');
    expect(onComplete).toHaveBeenCalledWith(1, 1);
  });

  it('a second wrong try prints the answer and the solution, and does not count', () => {
    const { container, answer, press, type, verdict, button, onComplete } = renderRun([
      byId('L3-2'),
    ]);
    answer('25');
    press('Reyna aftur');
    type('2,5');
    press('Athuga');
    expect(verdict()).toContain('Rangt');
    expect(verdict()).toContain('Rétt svar: 0,25 L.');
    expect(button('Reyna aftur')).toBeNull();
    expect(container.textContent).toContain('Útskýring á villunni');
    press('Sjá niðurstöður');
    expect(container.textContent).toContain('0 af 1 rétt');
    expect(onComplete).toHaveBeenCalledWith(0, 1);
  });
});

describe('the answer is printed in the form the item asks for', () => {
  it('a synthesis item, to its significant figures', () => {
    // L3-4: 0,125 kg to three figures.
    const { answer, press, type, verdict } = renderRun([byId('L3-4')]);
    answer('125');
    press('Reyna aftur');
    type('12,5');
    press('Athuga');
    expect(verdict()).toContain('Rétt svar: 0,125 kg.');
  });

  it('a scientific-notation item, in standard form', () => {
    const { view, explain, press, verdict } = renderRun([byId('L3-6')]);
    const send = (digits: string, power: string) => {
      fireEvent.change(view.getByLabelText('Þitt svar'), { target: { value: digits } });
      fireEvent.change(view.getByLabelText('Veldisvísir'), { target: { value: power } });
      explain();
      press('Athuga');
    };
    send('3', '5');
    press('Reyna aftur');
    send('3', '6');
    expect(verdict()).toContain('Rétt svar: 1,08 × 10⁹ km/klst.');
  });
});

describe('an efficiency item is a path and a number', () => {
  // L3-10: 500 000 mg in kg, 0,5; one of its three paths is a single step.
  const item = byId('L3-10');
  if (item.type !== 'efficiency') throw new Error('L3-10 is not an efficiency item');
  const efficient = item.possiblePaths.find((p) => p.efficient)!;

  function pick(view: ReturnType<typeof within>, wanted: boolean) {
    const shown = view.getAllByRole('radio', { name: /Leið \d/ });
    const radio = shown.find(
      (b: HTMLElement) => (b.textContent ?? '').includes(efficient.steps[0]) === wanted
    )!;
    fireEvent.click(radio);
    return radio;
  }

  it('the right number by a longer path does not count, and is told which half missed', () => {
    const { view, container, answer, verdict } = renderRun([item]);
    pick(view, false);
    answer('0,5');
    expect(verdict()).toContain('Rangt');
    expect(verdict()).toContain('Gildið er rétt, en önnur leið notar færri skref.');
    // Which path is the short one is still the question.
    expect(container.textContent).not.toContain('Skilvirkt');
  });

  it('clears the wrong path on a second try and keeps the number', () => {
    const { view, answer, press, button } = renderRun([item]);
    pick(view, false);
    answer('0,5');
    press('Reyna aftur');
    expect(view.queryByRole('radio', { checked: true })).toBeNull();
    expect((view.getByPlaceholderText('Sláðu inn svar') as HTMLInputElement).value).toBe('0,5');
    expect(button('Athuga')!.disabled).toBe(true);
    pick(view, true);
    expect(button('Athuga')!.disabled).toBe(false);
  });

  it('the shortest path with a wrong number is told to recompute, and keeps its path', () => {
    const { view, answer, press, verdict } = renderRun([item]);
    const radio = pick(view, true);
    answer('5');
    expect(verdict()).toContain('Leiðin er sú stysta. Reiknaðu lokagildið aftur.');
    press('Reyna aftur');
    expect(radio.getAttribute('aria-checked')).toBe('true');
  });

  it('the shortest path and the right number count', () => {
    const { view, container, answer, verdict } = renderRun([item]);
    pick(view, true);
    answer('0,5');
    expect(verdict()).toContain('Rétt!');
    expect(container.textContent).toContain('Leiðirnar bornar saman');
  });

  it('the paths cannot be changed while a verdict shows', () => {
    const { view, answer } = renderRun([item]);
    pick(view, false);
    answer('0,5');
    for (const radio of view.getAllByRole('radio')) {
      expect((radio as HTMLButtonElement).disabled).toBe(true);
    }
  });
});

describe('a reverse item with one wrong route has one try', () => {
  // With one wrong route of two, whatever is picked second is right.
  const pinRandom = () => vi.spyOn(Math, 'random').mockReturnValue(0);

  it('a wrong route is told what it makes of the number, and the answer at once', () => {
    pinRandom(); // the wrong route is shown first
    const { view, explain, press, verdict, button, onComplete, container } = renderRun([
      byId('L3-7'),
    ]);
    fireEvent.click(view.getAllByRole('radio', { name: /skref/ })[0]);
    explain();
    press('Athuga');
    expect(verdict()).toContain('Rangt');
    expect(verdict()).toContain(
      'Með þeirri leið verður talan 259,2, en nemandinn endaði með 20 m/s.'
    );
    expect(verdict()).toContain('Rétt svar: 1000 m / 1 km, síðan 1 klst / 3600 s.');
    expect(button('Reyna aftur')).toBeNull();
    press('Sjá niðurstöður');
    expect(container.textContent).toContain('0 af 1 rétt');
    expect(onComplete).toHaveBeenCalledWith(0, 1);
  });
});

describe('the run ends in a result screen', () => {
  it('counts the right answers, and reports them once', () => {
    const { container, view, answer, press, onComplete } = renderRun([
      realWorld(1),
      realWorld(2),
      realWorld(3),
    ]);
    answer('4');
    press('Næsta');
    answer('7');
    expect(onComplete).not.toHaveBeenCalled();
    press('Næsta'); // moving on from a wrong first try: not counted
    answer('4');
    press('Sjá niðurstöður');
    expect(view.getByRole('heading', { name: 'Stig 3: Útreikningar' })).toBeTruthy();
    expect(container.textContent).toContain('2 af 3 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(2, 3);
    // No composite score, no grade word, no mastery line.
    expect(container.textContent).not.toMatch(/Stigi lokið|náð tökum|Frábært|Gott!|%/);
  });

  it('Æfa aftur draws a new run and starts it clean', () => {
    const { container, view, answer, press } = renderRun([realWorld(1)]);
    answer('4');
    press('Sjá niðurstöður');
    run.current = [realWorld(7), realWorld(8)];
    press('Æfa aftur');
    expect(container.textContent).toContain('1/2');
    expect(container.textContent).toContain('Dæmi 7');
    expect((view.getByPlaceholderText('Sláðu inn svar') as HTMLInputElement).value).toBe('');
    expect((view.getByLabelText(/Útskýring/) as HTMLTextAreaElement).value).toBe('');
  });
});

describe('what Athuga waits for', () => {
  it('the answer alone: the explanation may be left empty', () => {
    const { type, button } = renderRun([realWorld(1)]);
    expect(button('Athuga')!.disabled).toBe(true);
    type('4');
    expect(button('Athuga')!.disabled).toBe(false);
  });

  it('the hint opens beside it and costs nothing', () => {
    const { container, press, button, answer, onComplete } = renderRun([realWorld(1)]);
    press('Vísbending');
    expect(container.textContent).toContain('Umbreyttu öllum gildum í sömu einingar');
    expect(button('Vísbending')).toBeNull();
    answer('4');
    press('Sjá niðurstöður');
    expect(onComplete).toHaveBeenCalledWith(1, 1);
  });

  it('the hint takes the focus when its button goes', async () => {
    const { container, press } = renderRun([realWorld(1)]);
    press('Vísbending');
    const hint = container.querySelector('[role="group"][aria-label="Vísbending"]');
    expect(hint).not.toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(hint));
  });
});

/**
 * The written explanation is offered, not asked for (Siggi, 2026-12-24): "the
 * box may be left empty. After the verdict both show a model explanation to
 * compare with. Nothing is counted."
 */
describe('the explanation is optional', () => {
  it('the box says it may be skipped, that nobody grades it and what follows', () => {
    const { view } = renderRun([realWorld(1)]);
    const box = view.getByLabelText(/Útskýring/) as HTMLTextAreaElement;
    const note = document.getElementById(box.getAttribute('aria-describedby')!);
    expect(note?.textContent).toBe(EXPLANATION_NOTE);
    expect(EXPLANATION_NOTE).toMatch(/sleppa/);
    expect(EXPLANATION_NOTE).toMatch(/til samanburðar/);
    expect(EXPLANATION_NOTE).not.toMatch(/einkunn|stig/);
  });

  it('the intro says the same before the first challenge', () => {
    run.current = [realWorld(1)];
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    expect(container.textContent).toContain(INTRO_HELP);
    expect(INTRO_HELP).toMatch(/Enginn metur hana/);
  });

  it('a right answer with the box empty counts, and the solution follows it', () => {
    const { container, type, press, verdict, onComplete } = renderRun([realWorld(1)]);
    type('4');
    press('Athuga');
    expect(verdict()).toContain('Rétt!');
    expect(container.querySelector('[data-solution]')?.textContent).toContain(
      '2000 g ÷ 500 g = 4 deig.'
    );
    press('Sjá niðurstöður');
    expect(onComplete).toHaveBeenCalledWith(1, 1);
  });

  it('what was written stays in the box beside the solution, and changes no count', () => {
    const { view, answer, press, onComplete } = renderRun([realWorld(1)]);
    answer('4');
    const box = view.getByLabelText(/Útskýring/) as HTMLTextAreaElement;
    expect(box.value).toBe(EXPLANATION);
    expect(box.readOnly).toBe(true);
    press('Sjá niðurstöður');
    expect(onComplete).toHaveBeenCalledWith(1, 1);
  });

  it('Enter in the answer checks it', () => {
    const { view, type, verdict } = renderRun([realWorld(1)]);
    type('4');
    fireEvent.keyDown(view.getByPlaceholderText('Sláðu inn svar'), { key: 'Enter' });
    expect(verdict()).toContain('Rétt!');
  });

  it('Enter in an empty answer checks nothing', () => {
    const { view, verdict } = renderRun([realWorld(1)]);
    fireEvent.keyDown(view.getByPlaceholderText('Sláðu inn svar'), { key: 'Enter' });
    expect(verdict()).toBeNull();
  });
});

describe('every kind of item has a solution to hold an explanation against', () => {
  /** One item of each kind from the pool, answered wrong twice so the solution opens. */
  const kinds = [
    'reverse',
    'error_analysis',
    'efficiency',
    'synthesis',
    'real_world',
    'derivation',
  ];

  it.each(kinds)('%s', (kind) => {
    for (const item of level3Challenges.filter((c) => c.type === kind)) {
      const { container, view, press, button } = renderRun([item]);
      const wrong = () => {
        const radios = view.queryAllByRole('radio');
        if (item.type === 'reverse') {
          // A wrong route: the one the data marks wrong, wherever it was dealt.
          const bad = item.options.find((o) => !o.correct)!.text.replace(/\./g, ',');
          fireEvent.click(radios.find((r) => r.textContent?.includes(bad))!);
        } else {
          if (radios.length > 0) fireEvent.click(radios[0]);
          const field =
            view.queryByPlaceholderText('Sláðu inn svar') ?? view.getByLabelText('Þitt svar');
          fireEvent.change(field, { target: { value: '987654' } });
        }
        press('Athuga');
      };
      wrong();
      if (button('Reyna aftur')) {
        press('Reyna aftur');
        wrong();
      }
      const solution = container.querySelector('[data-solution]');
      expect(solution, `${item.id} shows no solution`).toBeTruthy();
      expect(solution!.textContent!.length, `${item.id}'s solution is empty`).toBeGreaterThan(20);
      cleanup();
    }
  });

  it('a reverse item shows the factors of the route that works', () => {
    const item = byId('L3-7');
    if (item.type !== 'reverse') throw new Error('L3-7 is not a reverse item');
    const { container, view, press } = renderRun([item]);
    const right = item.options.find((o) => o.correct)!;
    fireEvent.click(view.getAllByRole('radio').find((r) => r.textContent?.includes(right.text))!);
    press('Athuga');
    const solution = container.querySelector('[data-solution]')!.textContent!;
    expect(solution).toContain('Rétt aðferð (stuðlaleiðin):');
    for (const factor of right.factors) expect(solution).toContain(`× ${factor}`);
  });
});
