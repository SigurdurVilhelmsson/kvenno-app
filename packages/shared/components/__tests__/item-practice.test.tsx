// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ItemPractice, TaughtSection, type CustomItem, type PracticeItem } from '..';

/** The kinds of item a counted section can pose, each through its real controls. */

const letters: CustomItem<string> = {
  id: 'stafir',
  kind: 'custom',
  prompt: 'Skrifaðu A og svo B.',
  empty: '',
  ready: (entry) => entry.length === 2,
  isRight: (entry) => entry === 'AB',
  slip: () => 'Röðin er öfug.',
  answer: 'AB',
  worked: 'A kemur á undan B.',
};

const ITEMS: PracticeItem[] = [
  {
    id: 'margir',
    kind: 'several',
    prompt: 'Hvaða tölur eru sléttar?',
    options: [
      { id: 'tveir', text: 'Tveir', correct: true, why: 'Tveir er slétt tala.' },
      { id: 'thrir', text: 'Þrír', why: 'Þrír er oddatala.' },
      { id: 'fjorir', text: 'Fjórir', correct: true, why: 'Fjórir er slétt tala.' },
    ],
    missing: 'Það vantar að minnsta kosti eina.',
    worked: 'Slétt tala gengur upp í tvo.',
  },
  {
    id: 'veldi',
    kind: 'number',
    prompt: 'Hvert er K?',
    fields: [{ label: 'K', answer: 3.2e15, percent: 10, scientific: true }],
    tolerance: 0,
    slip: ([k]) => `Þú skrifaðir ${k > 3.2e15 ? 'of stóra' : 'of litla'} tölu.`,
    worked: 'Þannig er K fundið.',
  },
  {
    id: 'formerki',
    kind: 'number',
    prompt: 'Hver er ΔG°?',
    fields: [{ label: 'ΔG°', unit: 'kJ', answer: -212, percent: 1, signed: true, digits: 0 }],
    tolerance: 0,
    slip: ([g]) => (g > 0 ? 'Formerkið er öfugt.' : 'Talan er ekki rétt.'),
    worked: 'Þannig er ΔG° fundið.',
  },
  letters as CustomItem,
];

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  // Every read of the clock is past the double-tap guard.
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (now += 500));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function open(items: PracticeItem[] = ITEMS) {
  const onComplete = vi.fn();
  const { container } = render(
    <ItemPractice
      title="Próf"
      items={items}
      controls={{
        stafir: ({ entry, onChange, answered }) => (
          <>
            {['A', 'B'].map((letter) => (
              <button
                key={letter}
                type="button"
                disabled={answered}
                onClick={() => onChange((entry as string) + letter)}
              >
                {letter}
              </button>
            ))}
            <button type="button" onClick={() => onChange('')}>
              Tæma
            </button>
          </>
        ),
      }}
      onComplete={onComplete}
      onBack={() => {}}
    />
  );
  const ui = within(container);
  return {
    ui,
    onComplete,
    press: (name: string) => fireEvent.click(ui.getByRole('button', { name })),
    tick: (name: string) => fireEvent.click(ui.getByRole('checkbox', { name })),
    type: (at: number, value: string) =>
      fireEvent.change(ui.getAllByRole('textbox')[at], { target: { value } }),
    verdict: () => container.querySelector('.feedback-panel')?.textContent ?? '',
    text: () => container.textContent ?? '',
    canCheck: () => !(ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled,
  };
}
const only = (id: string) => ITEMS.filter((item) => item.id === id);

describe('an item with every option that applies', () => {
  it('names the first one that does not belong, then says that one is missing', () => {
    const game = open(only('margir'));
    expect(game.canCheck()).toBe(false);
    game.tick('Tveir');
    game.tick('Þrír');
    game.press('Athuga');
    expect(game.verdict()).toContain('Þrír er oddatala.');
    game.press('Reyna aftur');
    game.tick('Þrír');
    game.press('Athuga');
    expect(game.verdict()).toContain('Rétt svar: ');
    expect(game.verdict()).toContain('Slétt tala gengur upp í tvo.');
  });

  it('says that one is missing without naming it', () => {
    const game = open(only('margir'));
    game.tick('Tveir');
    game.press('Athuga');
    expect(game.verdict()).toContain('Það vantar að minnsta kosti eina.');
    expect(game.verdict()).not.toContain('Fjórir');
  });
});

describe('an answer with a power of ten', () => {
  it('takes any way of splitting the value, within its own tolerance', () => {
    const game = open(only('veldi'));
    game.type(0, '33');
    expect(game.canCheck()).toBe(false);
    game.type(1, '14');
    game.press('Athuga');
    expect(game.verdict()).toContain('Rétt!');
  });

  it('asks again, with no try used, for one that cannot be read', () => {
    const game = open(only('veldi'));
    game.type(0, 'þrír');
    game.type(1, '15');
    game.press('Athuga');
    expect(game.verdict()).toBe('');
    expect(game.ui.getByRole('alert').textContent).toContain('veldisvísirinn');
  });

  it('is printed with its power', () => {
    const game = open(only('veldi'));
    for (const again of [true, false]) {
      game.type(0, '1');
      game.type(1, '3');
      game.press('Athuga');
      if (again) game.press('Reyna aftur');
    }
    expect(game.verdict()).toContain('3,2 × 10¹⁵');
  });
});

describe('an answer that can be negative', () => {
  it('has a button for the sign, reads either minus, and prints a real one', () => {
    const game = open(only('formerki'));
    game.type(0, '212');
    game.press('Athuga');
    expect(game.verdict()).toContain('Formerkið er öfugt.');
    game.press('Reyna aftur');
    game.type(0, '-150');
    game.press('Athuga');
    expect(game.verdict()).toContain('−212 kJ');
  });
});

describe('a control of the game’s own', () => {
  it('is checked once it says it is ready, and opens empty', () => {
    const game = open(only('stafir'));
    game.press('B');
    expect(game.canCheck()).toBe(false);
    game.press('A');
    game.press('Athuga');
    expect(game.verdict()).toContain('Röðin er öfug.');
    expect(game.verdict()).not.toContain('AB');
    game.press('Reyna aftur');
    game.press('Tæma');
    game.press('A');
    game.press('B');
    game.press('Athuga');
    expect(game.verdict()).toContain('Rétt!');
    game.press('Sjá niðurstöður');
    expect(game.onComplete).toHaveBeenCalledWith(1, 1);
  });
});

it('a taught section opens on its page and starts with Byrja', () => {
  const { container } = render(
    <TaughtSection
      title="Próf"
      heading="Sléttar tölur"
      words={<p>Tala er slétt ef tveir ganga upp í henni.</p>}
      beside={<p>4 = 2 · 2</p>}
      items={only('margir')}
      onComplete={() => {}}
      onBack={() => {}}
    />
  );
  expect(container.textContent).toContain('Tala er slétt');
  expect(container.querySelector('[data-item]')).toBeNull();
  fireEvent.click(within(container).getByRole('button', { name: 'Byrja' }));
  expect(container.querySelector('[data-item]')).not.toBeNull();
});

describe('a task with several versions', () => {
  const sum = (id: string, a: number, b: number): PracticeItem => ({
    id,
    kind: 'number',
    prompt: `Hvað er ${a} + ${b}?`,
    fields: [{ label: 'Summa', answer: a + b }],
    tolerance: 0,
    slip: () => 'Leggðu tölurnar saman, aðra við hina.',
    worked: `${a} + ${b} = ${a + b}`,
  });
  const POSED = [{ ...sum('fyrsta', 2, 3), versions: [sum('onnur', 4, 5)] }, sum('ein', 1, 1)];
  const answer = (page: ReturnType<typeof open>, value: string) => {
    page.type(0, value);
    page.press('Athuga');
  };
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('poses the first one first, the next one once a question has been answered', () => {
    const first = open(POSED);
    expect(first.text()).toContain('2 + 3');
    cleanup();
    const second = open(POSED);
    expect(second.text()).toContain('2 + 3');
    answer(second, '5');
    cleanup();
    sessionStorage.clear();
    const third = open(POSED);
    expect(third.text()).toContain('4 + 5');
  });

  it('gives new numbers on a new run, and the same ones when a missed question is asked again', () => {
    const page = open(POSED);
    answer(page, '6');
    page.press('Næsta');
    answer(page, '2');
    page.press('Sjá niðurstöður');
    expect(page.text()).toContain('aðrar tölur');
    page.press('Æfa bara þetta');
    expect(page.text()).toContain('2 + 3');
    answer(page, '5');
    page.press('Sjá niðurstöður');
    page.press('Æfa aftur');
    expect(page.text()).toContain('4 + 5');
  });
});
