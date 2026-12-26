/**
 * Vetnistilraunin, played through the real buttons.
 *
 * `vetnisbekkur.test.ts` holds the chemistry and the verdicts' words. These hold the screen to
 * the shared standard, as the other labs' tests do, and to what this lab is for: the tools are
 * set up before the question about them opens, an equation is set with the game's own editor,
 * a line is on the Mæliblað once it is seen or settled, the prediction about the two tubes is
 * not counted, and a first wrong verdict never prints the answer.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AtomCounter } from '../components/AtomCounter';
import { EquationEditor } from '../components/EquationEditor';
import { Vetnisbekkur } from '../components/Vetnisbekkur';
import {
  AT,
  BALANCED,
  LABS,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  ROW_CAPTION,
  STEPS,
  TOO_FEW,
  TOO_MANY,
  VETNISBEKKUR_TITLE,
  items,
  type BalanceItem,
  type BenchItem,
  type ChoiceItem,
  type ItemId,
  type SeveralItem,
} from '../data/vetnisbekkur';
import { checkBalance } from '../utils/balanceChecker';
import { NOT_REDUCED } from '../utils/balanceWords';
import { written } from '../utils/vetnisbekkur';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const ORDER = items.map((item) => item.id);
const LAST = ORDER[ORDER.length - 1];

/** Past the 400 ms in which Næsta, Áfram and an act of the lab ignore a second press. */
const settle = () => act(() => vi.advanceTimersByTime(450));

const press = (name: string | RegExp) => {
  settle();
  fireEvent.click(screen.getByRole('button', { name }));
};
const pick = (text: string) =>
  fireEvent.click(screen.getAllByRole('radio').find((option) => option.textContent === text)!);
const mark = (text: string) => fireEvent.click(screen.getByRole('checkbox', { name: text }));
const raise = (formula: string, times = 1) => {
  for (let i = 0; i < times; i += 1) {
    fireEvent.click(screen.getByRole('button', { name: `Hækka stuðul ${formula}` }));
  }
};
const coefficient = (formula: string) =>
  screen.getByRole('spinbutton', { name: `Stuðull ${formula}` }).getAttribute('aria-valuenow');

const record = () => screen.getByRole('table', { name: 'Mæliblað' });
/** What is written on each line of the Mæliblað, top to bottom; a dot where nothing is yet. */
const lines = () =>
  RECORD.map(
    ({ label }) =>
      within(
        within(record())
          .getAllByRole('row')
          .find((row) => within(row).queryByRole('rowheader')?.textContent?.startsWith(label))!
      ).getByRole('cell').textContent
  );
const EMPTY = RECORD.map(() => '·');
/** The keys of the lines marked as the ones being written. */
const marked = () => {
  const current = [...record().querySelectorAll('tr[aria-current]')].map(
    (row) => within(row as HTMLElement).getByRole('rowheader').textContent ?? ''
  );
  return RECORD.filter(({ label }) => current.some((text) => text.startsWith(label))).map(
    ({ key }) => key
  );
};
/** The Mæliblað with the lines named filled in. */
const filled = (...keys: string[]) =>
  RECORD.map(({ key, value }) => (keys.includes(key) ? value : '·'));

const page = () => document.body.textContent ?? '';
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });
const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
const status = () => document.querySelector('[data-lab-status]')?.textContent ?? null;
const pictures = () =>
  [...document.querySelectorAll('figure[aria-label], svg[role="img"]')].map((node) =>
    node.getAttribute('aria-label')
  );

const item = (id: ItemId): BenchItem => items[AT[id]];
const choice = (id: ItemId) => item(id) as ChoiceItem;
const equation = (id: ItemId) => item(id) as BalanceItem;
const rightOf = (entry: ChoiceItem) => entry.options.find((option) => option.correct)!;
const wrongOf = (entry: ChoiceItem) => entry.options.filter((option) => !option.correct);

const start = (onComplete: (correct: number, total: number) => void = () => {}) =>
  render(<Vetnisbekkur onBack={() => {}} onComplete={onComplete} />);

/** Every act of the lab that stands before an item's question. */
const doLab = (entry: BenchItem) =>
  LABS[entry.lab!].actions.forEach(() => {
    settle();
    fireEvent.click(action()!);
  });

/** The coefficients of an equation set right, from the ones it opens with. */
const setRight = (entry: BalanceItem) =>
  [...entry.equation.reactants, ...entry.equation.products].forEach((molecule) =>
    raise(molecule.formula, molecule.coefficient - 1)
  );

/** One item, right at the first try. */
function answer(id: ItemId) {
  const entry = item(id);
  if (entry.lab) doLab(entry);
  if (entry.kind === 'choice') pick(rightOf(entry).text);
  else if (entry.kind === 'several') {
    entry.options.filter((option) => option.correct).forEach((option) => mark(option.text));
  } else setRight(entry);
  press('Athuga');
}
const forward = (id: ItemId) => press(id === LAST ? 'Sjá niðurstöður' : 'Næsta');

const outcomeLabel = PREDICTION.options.find((option) => option.id === PREDICTION.outcome)!.label;
const predict = (label: string = outcomeLabel) => {
  fireEvent.click(screen.getByRole('radio', { name: label }));
  press('Sjá hvað gerist');
  press('Áfram');
};

/** Everything up to, and not including, the item named: all right, the prediction as it turns out. */
function playTo(id: ItemId) {
  const target = AT[id];
  ORDER.slice(0, target).forEach((earlier, at) => {
    if (at === PREDICTION.before) predict();
    answer(earlier);
    forward(earlier);
  });
  if (target === PREDICTION.before) predict();
}

describe('Vetnistilraunin on screen', () => {
  it('opens on the row of metals, with nothing on the Mæliblað', () => {
    start();
    expect(screen.getByRole('heading', { name: VETNISBEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('rodin').prompt)).toBeTruthy();
    expect(page()).toContain(ROW_CAPTION);
    expect(lines()).toEqual(EMPTY);
    expect(check().disabled).toBe(true);
    // The lab's name has focus: the card that opened it went with the menu.
    expect(document.activeElement?.textContent).toBe(VETNISBEKKUR_TITLE);
  });

  it('plays through: eight right, nine steps', () => {
    const done = vi.fn();
    start(done);

    let step = 0;
    ORDER.forEach((id, at) => {
      if (at === PREDICTION.before) {
        step += 1;
        expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
        predict();
      }
      step += 1;
      expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
      answer(id);
      const entry = item(id);
      expect(verdict().textContent).toContain(entry.kind === 'balance' ? BALANCED : entry.answer);
      forward(id);
    });

    expect(step).toBe(STEPS);
    expect(page()).toContain('8 af 8 rétt');
    expect(page()).toContain(RESULT_NOTE);
    expect(page()).toContain(RESULT_LINE);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(8, 8);
  });

  it('writes a line on the Mæliblað once it is settled or seen', () => {
    start();
    answer('rodin');
    expect(lines()).toEqual(filled('rodin'));
    forward('rodin');
    answer('jafna');
    expect(lines()).toEqual(filled('rodin', 'jafna'));
    forward('jafna');

    // Setting the tools up writes nothing: the question about them is not answered yet.
    doLab(item('hvarfefni'));
    expect(lines()).toEqual(filled('rodin', 'jafna'));
    pick(rightOf(choice('hvarfefni')).text);
    press('Athuga');
    expect(lines()).toEqual(filled('rodin', 'jafna', 'hvarfefni', 'myndefni'));
    forward('hvarfefni');

    for (const id of ['jonir', 'malmur', 'upp'] as const) {
      answer(id);
      forward(id);
    }
    const before = ['rodin', 'jafna', 'hvarfefni', 'myndefni', 'jonir', 'malmur'];
    expect(lines()).toEqual(filled(...before));

    // The pop is written when it is heard, before the flame's equation is asked for. The line
    // marked is the one being written: the match's first, then the equation's.
    expect(marked()).toEqual(['glasB']);
    const acts = LABS.eldspyta.actions;
    acts.slice(0, -1).forEach(() => {
      settle();
      fireEvent.click(action()!);
    });
    expect(lines()).toEqual(filled(...before));
    settle();
    fireEvent.click(action()!);
    expect(lines()).toEqual(filled(...before, 'glasB'));
    expect(marked()).toEqual(['bruni']);
    setRight(equation('bruni'));
    press('Athuga');
    expect(lines()).toEqual(filled(...before, 'glasB', 'bruni'));
    forward('bruni');

    // What tube C shows is on the sheet once the prediction has been played out. The
    // prediction itself stands alone: there is nothing to look up while it is made.
    expect(screen.queryByRole('table', { name: 'Mæliblað' })).toBeNull();
    predict();
    expect(lines()).toEqual(filled(...before, 'glasB', 'bruni', 'glasC'));
  });

  it('writes nothing for an answer that is not settled', () => {
    start();
    mark('Kopar (Cu)');
    press('Athuga');
    expect(lines()).toEqual(EMPTY);
  });
});

describe('the acts of the lab', () => {
  it('come before the question, one at a time, and say what is seen', () => {
    start();
    playTo('hvarfefni');
    const lab = LABS.glasA;
    const entry = choice('hvarfefni');

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(page()).not.toContain(entry.prompt);
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(check().disabled).toBe(true);
    expect(status()).toBeNull();

    lab.actions.forEach((words, at) => {
      expect(action()?.textContent).toBe(words);
      settle();
      fireEvent.click(action()!);
      expect(status()).toBe(lab.status[at + 1]);
    });

    expect(action()).toBeNull();
    expect(screen.getByText(entry.prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio').length).toBe(entry.options.length);
    // Focus is on the question's options: the button that had it is gone.
    expect(document.activeElement?.contains(screen.getAllByRole('radio')[0])).toBe(true);
  });

  it('ignore the second press of a double tap', () => {
    start();
    playTo('hvarfefni');
    const first = LABS.glasA.actions[0];
    settle();
    fireEvent.click(action()!);
    fireEvent.click(action()!);
    expect(action()?.textContent).toBe(LABS.glasA.actions[1]);
    expect(page()).not.toContain(first);
  });

  it('draw the tools as the acts leave them', () => {
    start();
    playTo('hvarfefni');
    const seen = [pictures()[0]];
    LABS.glasA.actions.forEach(() => {
      settle();
      fireEvent.click(action()!);
      seen.push(pictures()[0]);
    });
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.every((label) => typeof label === 'string' && label.length > 10)).toBe(true);
  });
});

describe('the two equations', () => {
  it('are set with the game’s own editor, which opens on ones', () => {
    start();
    playTo('jafna');
    const { reactants, products } = equation('jafna').equation;
    for (const molecule of [...reactants, ...products]) {
      expect(coefficient(molecule.formula)).toBe('1');
    }
    expect(screen.getByText('Fjöldi atóma')).toBeTruthy();
    // An equation can be checked as it stands: every coefficient has a value.
    expect(check().disabled).toBe(false);
  });

  it('count the student’s own atoms at a first wrong try and print no coefficient', () => {
    start();
    playTo('jafna');
    const entry = equation('jafna');
    press('Athuga');

    const { reactants, products } = entry.equation;
    const ones = checkBalance(
      reactants,
      products,
      reactants.map(() => 1),
      products.map(() => 1)
    );
    expect(ones.isBalanced).toBe(false);
    expect(verdict().textContent).toContain('Rangt');
    expect(verdict().textContent).not.toContain(written(entry.equation));
    expect(verdict().textContent).not.toContain('Rétt jafna');
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    // Focus is on the verdict, never on Næsta.
    settle();
    expect(document.activeElement).toBe(verdict());

    // The coefficients stay to be corrected, and a right second try counts.
    press('Reyna aftur');
    expect(coefficient('HCl')).toBe('1');
    expect(document.activeElement?.hasAttribute('data-equation')).toBe(true);
    raise('HCl');
    expect(coefficient('HCl')).toBe('2');
    press('Athuga');
    expect(verdict().textContent).toContain(BALANCED);
  });

  it('print the coefficients once the second try is spent, and count the item wrong', () => {
    const done = vi.fn();
    start(done);
    playTo('jafna');
    const entry = equation('jafna');
    press('Athuga');
    press('Reyna aftur');
    raise('Mg');
    press('Athuga');
    expect(verdict().textContent).toContain(`Rétt jafna: ${written(entry.equation)}`);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    forward('jafna');

    ORDER.slice(AT.jafna + 1).forEach((id, at) => {
      if (AT.jafna + 1 + at === PREDICTION.before) predict();
      answer(id);
      forward(id);
    });
    expect(page()).toContain('7 af 8 rétt');
    expect(done).toHaveBeenCalledWith(7, 8);
  });

  it('ask for the lowest whole numbers', () => {
    start();
    playTo('bruni');
    doLab(item('bruni'));
    raise('H₂', 3);
    raise('O₂', 1);
    raise('H₂O', 3);
    press('Athuga');
    expect(verdict().textContent).toContain('Rangt');
    expect(verdict().textContent).toContain(NOT_REDUCED);
  });
});

describe('a first wrong try', () => {
  it('on the four metals says which way the marks are off and keeps them', () => {
    start();
    const entry = item('rodin') as SeveralItem;
    mark('Sink (Zn)');
    mark('Kopar (Cu)');
    press('Athuga');
    expect(verdict().textContent).toContain(TOO_MANY);
    expect(verdict().textContent).toContain(TOO_FEW);
    expect(verdict().textContent).not.toContain(entry.answer);

    press('Reyna aftur');
    const marked = () =>
      screen
        .getAllByRole('checkbox')
        .filter((box) => box.getAttribute('aria-checked') === 'true')
        .map((box) => box.textContent?.replace('✓', ''));
    expect(marked()).toEqual(['Kopar (Cu)', 'Sink (Zn)']);
    mark('Kopar (Cu)');
    mark('Járn (Fe)');
    press('Athuga');
    expect(verdict().textContent).toContain('Rétt');
    expect(verdict().textContent).toContain(entry.answer);
  });

  it('on a choice says where to look, and the choice is made again', () => {
    start();
    playTo('malmur');
    const entry = choice('malmur');
    const [wrong] = wrongOf(entry);
    pick(wrong.text);
    press('Athuga');
    expect(verdict().textContent).toContain(wrong.look!);
    expect(verdict().textContent).not.toContain(entry.answer);

    press('Reyna aftur');
    expect(
      screen
        .getAllByRole('radio')
        .every((option) => option.getAttribute('aria-checked') === 'false')
    ).toBe(true);
    // Every option is there for the second try.
    expect(screen.getAllByRole('radio').length).toBe(entry.options.length);
    expect(check().disabled).toBe(true);
    pick(wrongOf(entry)[1].text);
    press('Athuga');
    expect(verdict().textContent).toContain(entry.answer);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('the prediction', () => {
  it('stands before the last item, shows the pair of tubes, and is not counted', () => {
    const done = vi.fn();
    start(done);
    playTo('bruni');
    answer('bruni');
    forward('bruni');

    expect(screen.getByText(`${AT.munur + 1}/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(PREDICTION.question)).toBeTruthy();
    expect(page()).toContain(PREDICTION.setup);
    expect(page()).not.toContain(PREDICTION.seen);
    expect(page()).not.toContain(PREDICTION.explanation);

    const wrongLabel = PREDICTION.options.find((option) => option.id !== PREDICTION.outcome)!.label;
    fireEvent.click(screen.getByRole('radio', { name: wrongLabel }));
    press('Sjá hvað gerist');
    expect(page()).toContain(PREDICTION.seen);
    expect(page()).toContain(PREDICTION.explanation);
    press('Áfram');

    answer('munur');
    forward('munur');
    expect(page()).toContain('8 af 8 rétt');
    expect(done).toHaveBeenCalledWith(8, 8);
  });
});

describe('the result', () => {
  it('starts the lab again from its first step', () => {
    start();
    playTo(LAST);
    answer(LAST);
    forward(LAST);
    press('Æfa aftur');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    // The acts are to be done again as well.
    answer('rodin');
    forward('rodin');
    answer('jafna');
    forward('jafna');
    expect(action()?.textContent).toBe(LABS.glasA.actions[0]);
  });
});

describe('the editor and the count inside a lab', () => {
  const { reactants, products } = (items[AT.jafna] as BalanceItem).equation;
  const editor = (embedded?: boolean) =>
    render(
      <EquationEditor
        embedded={embedded}
        reactants={reactants}
        products={products}
        reactantCoeffs={reactants.map(() => 1)}
        productCoeffs={products.map(() => 1)}
        onReactantCoeffChange={() => {}}
        onProductCoeffChange={() => {}}
      />
    ).container.firstElementChild as HTMLElement;

  it('keep their own card everywhere else', () => {
    expect(editor().className).toContain('bg-white');
    expect(editor().className).toContain('shadow-lg');
    const elements = checkBalance(
      reactants,
      products,
      reactants.map(() => 1),
      products.map(() => 1)
    ).elements;
    const counter = render(<AtomCounter elements={elements} />).container
      .firstElementChild as HTMLElement;
    expect(counter.className).toContain('shadow-md');
  });

  it('have no card of their own inside the lab’s', () => {
    expect(editor(true).className).not.toContain('shadow');
    expect(editor(true).className).not.toContain('bg-white');
  });
});
