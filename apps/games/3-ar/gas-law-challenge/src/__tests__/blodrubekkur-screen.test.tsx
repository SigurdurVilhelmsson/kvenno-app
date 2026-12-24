/**
 * Blöðrutilraunin, played through the real buttons.
 *
 * `blodrubekkur.test.ts` holds the numbers and the judging. These hold the
 * screen to the shared standard, as the other benches' tests do, and to what
 * this bench is for: the tools are used before the question about them opens,
 * a line is on the Mæliblað once it is the group's, the prediction about the
 * bottle's air is asked before the balloon fills and is not counted, and
 * nothing on screen prints an answer the student is about to be asked for.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Blodrubekkur } from '../components/Blodrubekkur';
import {
  AT,
  BLODRUBEKKUR_TITLE,
  items,
  LABS,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  STEPS,
  TARGETS,
  UNREADABLE,
  type BenchItem,
  type FieldKey,
  type ItemId,
} from '../data/blodrubekkur';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const ORDER = items.map((item) => item.id);
const LAST = ORDER[ORDER.length - 1];

/** Past the 400 ms in which Næsta, Áfram and an act at the bench ignore a second press. */
const settle = () => act(() => vi.advanceTimersByTime(450));

const press = (name: string | RegExp) => {
  settle();
  fireEvent.click(screen.getByRole('button', { name }));
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const pick = (text: string) =>
  fireEvent.click(
    screen.getAllByRole('radio').find((option) => option.textContent?.endsWith(text))!
  );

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
/** The Mæliblað with the lines named filled in. */
const filled = (...keys: string[]) =>
  RECORD.map(({ key, value }) => (keys.includes(key) ? value : '·'));

const page = () => document.body.textContent ?? '';
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });
const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
const status = () => document.querySelector('[data-lab-status]')?.textContent ?? null;
const balloon = () => document.querySelector('svg[role="img"]')?.getAttribute('aria-label');

const item = (id: ItemId): BenchItem => items[AT[id]];
const rightOf = (entry: BenchItem) => entry.options!.find((option) => option.correct)!;
const wrongOf = (entry: BenchItem) => entry.options!.filter((option) => !option.correct);
const shown = (key: string) => TARGETS[key as FieldKey].printed.text;

const start = (onComplete: (correct: number, total: number) => void = () => {}) =>
  render(<Blodrubekkur onBack={() => {}} onComplete={onComplete} />);

/** Every act of the lab that stands before an item's question. */
const doLab = (entry: BenchItem) =>
  LABS[entry.lab!].actions.forEach(() => {
    settle();
    fireEvent.click(action()!);
  });

/** One item, right at the first try. */
function answer(id: ItemId) {
  const entry = item(id);
  if (entry.lab) doLab(entry);
  if (entry.options) pick(rightOf(entry).text);
  for (const field of entry.fields ?? []) type(field.label, shown(field.key));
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

describe('Blöðrutilraunin on screen', () => {
  it('opens on its first question, with nothing on the Mæliblað', () => {
    start();
    expect(screen.getByRole('heading', { name: BLODRUBEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('grom').prompt)).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    expect(check().disabled).toBe(true);
    // The bench's name has focus: the card that opened it went with the menu.
    expect(document.activeElement?.textContent).toBe(BLODRUBEKKUR_TITLE);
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
      expect(verdict().textContent).toContain(item(id).answer);
      forward(id);
    });

    expect(step).toBe(STEPS);
    expect(page()).toContain('8 af 8 rétt');
    expect(page()).toContain(RESULT_NOTE);
    expect(page()).toContain(RESULT_LINE);
    expect(page()).toContain(RESULT_REST);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(8, 8);
  });

  it('writes a line on the Mæliblað only once it is the group’s', () => {
    start();
    expect(lines()).toEqual(EMPTY);

    // A right answer about the grams writes nothing: the balance has not shown them yet.
    answer('grom');
    expect(lines()).toEqual(EMPTY);
    forward('grom');

    // The weighing writes the mass; the most CO₂ is written when it is worked out.
    settle();
    fireEvent.click(action()!);
    expect(lines()).toEqual(EMPTY);
    settle();
    fireEvent.click(action()!);
    expect(lines()).toEqual(filled('m'));
    settle();
    fireEvent.click(action()!);
    const limiting = item('takmarkandi');
    pick(wrongOf(limiting)[0].text);
    press('Athuga');
    // A wrong first try writes nothing.
    expect(lines()).toEqual(filled('m'));
    press('Reyna aftur');
    pick(rightOf(limiting).text);
    press('Athuga');
    expect(lines()).toEqual(filled('m', 'mest'));
    forward('takmarkandi');

    answer('atm');
    expect(lines()).toEqual(filled('m', 'mest', 'P'));
    forward('atm');
    // The room's temperature is read off the wall when it is first needed.
    expect(lines()).toEqual(filled('m', 'mest', 'P', 't'));
    answer('mest');
    forward('mest');

    predict();
    expect(lines()).toEqual(filled('m', 'mest', 'P', 't'));
    doLab(item('blodran'));
    expect(lines()).toEqual(filled('m', 'mest', 'P', 't', 'C'));
    for (const field of item('blodran').fields!) type(field.label, shown(field.key));
    press('Athuga');
    expect(lines()).toEqual(filled('m', 'mest', 'P', 't', 'C', 'Vb'));
    forward('blodran');

    answer('mol');
    expect(lines()).toEqual(filled('m', 'mest', 'P', 't', 'C', 'Vb', 'n'));
    forward('mol');
    answer('heimtur');
    expect(lines()).toEqual(RECORD.map((line) => line.value));
  });

  it('sets the experiment up, act by act, before the limiting reactant is asked', () => {
    start();
    playTo('takmarkandi');
    const lab = LABS.undirbua;

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Athuga' })?.hasAttribute('disabled')).toBe(true);
    expect(status()).toBeNull();

    lab.actions.forEach((name, at) => {
      settle();
      expect(action()!.textContent).toBe(name);
      fireEvent.click(action()!);
      expect(status()).toBe(lab.status[at + 1]);
    });

    // The acts are done: the question stands where the last act was, and has focus.
    expect(action()).toBeNull();
    expect(screen.getByText(item('takmarkandi').prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(document.activeElement).not.toBe(document.body);
    expect(check().disabled).toBe(true);
  });

  it('ignores the second tap of a double tap at the bench', () => {
    start();
    playTo('takmarkandi');
    settle();
    fireEvent.click(action()!);
    fireEvent.click(action()!);
    expect(status()).toBe(LABS.undirbua.status[1]);
  });

  it('asks about the bottle’s air before the balloon fills, and does not count the answer', () => {
    const done = vi.fn();
    start(done);
    playTo('mest');
    answer('mest');
    forward('mest');

    // The prediction stands between the fourth and fifth item, as step five of nine.
    expect(screen.getByText(`5/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(PREDICTION.question)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(page()).not.toContain(PREDICTION.explanation);

    // A wrong prediction is still only a prediction.
    const withAir = PREDICTION.options.find((option) => option.id === 'meira')!.label;
    fireEvent.click(screen.getByRole('radio', { name: withAir }));
    press('Sjá hvað gerist');
    expect(page()).toContain(PREDICTION.seen);
    expect(page()).toContain(PREDICTION.explanation);
    expect(page()).toContain('Loftið yfir edikinu var í flöskunni fyrir hvarfið');
    press('Áfram');

    expect(screen.getByText(`6/${STEPS}`)).toBeTruthy();
    for (const id of ORDER.slice(AT.blodran)) {
      answer(id);
      forward(id);
    }
    expect(done).toHaveBeenCalledWith(8, 8);
  });

  it('measures the balloon before its radius and volume are asked', () => {
    start();
    playTo('blodran');
    const lab = LABS.maela;

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(screen.queryByLabelText('Radíus')).toBeNull();
    expect(balloon()).not.toContain('Málband');
    expect(page()).not.toContain('39,0');

    doLab(item('blodran'));
    expect(status()).toBe(lab.status[1]);
    expect(screen.getByLabelText('Radíus')).toBeTruthy();
    expect(screen.getByLabelText('Rúmmál')).toBeTruthy();
    expect(document.activeElement).not.toBe(document.body);
    // Neither answer is on screen with the question.
    expect(page()).not.toContain(shown('r'));
    expect(page()).not.toContain(`${shown('Vb')} L`);
  });

  it('gives a first wrong choice something to look at, and the answer only after the second', () => {
    start();
    for (const id of ORDER) {
      const entry = item(id);
      if (AT[id] === PREDICTION.before) predict();
      if (!entry.options) {
        answer(id);
        forward(id);
        continue;
      }
      if (entry.lab) doLab(entry);
      const [first, second] = wrongOf(entry);

      pick(first.text);
      press('Athuga');
      expect(verdict().textContent).toContain(first.look ?? entry.look);
      expect(verdict().textContent).not.toContain(entry.answer);
      // After a commit focus is with the verdict.
      settle();
      expect(document.activeElement).toBe(verdict());

      press('Reyna aftur');
      // The choice is made again, and focus is with the options.
      expect(
        screen.getAllByRole('radio').every((o) => o.getAttribute('aria-checked') === 'false')
      ).toBe(true);
      expect(document.activeElement).not.toBe(document.body);
      expect(check().disabled).toBe(true);

      pick(second.text);
      press('Athuga');
      expect(verdict().textContent).toContain(entry.answer);
      expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      forward(id);
    }
    // The six typed items were right; neither choice was.
    expect(page()).toContain('6 af 8 rétt');
  });

  it('counts a right second try, and keeps a typed answer to be corrected', () => {
    const done = vi.fn();
    start(done);

    // The molar mass typed for the mass: the hint names the slip, never the grams.
    type('Massi matarsóda', '84,01');
    press('Athuga');
    expect(verdict().textContent).toContain('Þetta er mólmassinn');
    expect(page()).not.toContain('4,20');
    settle();
    expect(document.activeElement).toBe(verdict());
    press('Reyna aftur');
    const field = screen.getByLabelText('Massi matarsóda') as HTMLInputElement;
    expect(field.value).toBe('84,01');
    expect(document.activeElement).not.toBe(document.body);
    type('Massi matarsóda', '4,20');
    press('Athuga');
    expect(verdict().textContent).toContain(item('grom').answer);
    forward('grom');

    ORDER.slice(1).forEach((id) => {
      if (AT[id] === PREDICTION.before) predict();
      answer(id);
      forward(id);
    });
    expect(done).toHaveBeenCalledWith(8, 8);
  });

  it('prints the answer after a second wrong try, and does not count the item', () => {
    const done = vi.fn();
    start(done);
    playTo('mol');

    // The bottle's air added to the balloon, twice.
    type('CO₂ sem myndaðist', '0,0595');
    press('Athuga');
    expect(verdict().textContent).toContain('Það loft var þar fyrir hvarfið');
    expect(verdict().textContent).not.toContain(shown('n'));
    press('Reyna aftur');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(item('mol').answer);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    forward('mol');

    for (const id of ORDER.slice(AT.mol + 1)) {
      answer(id);
      forward(id);
    }
    expect(done).toHaveBeenCalledWith(7, 8);
    expect(page()).toContain('7 af 8 rétt');
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start();
    type('Massi matarsóda', '84,01');
    press('Athuga');
    press('Reyna aftur');

    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('Massi matarsóda'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    settle();
    fireEvent.keyDown(screen.getByLabelText('Massi matarsóda'), { key: 'Enter' });
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for an entry it cannot mark', () => {
    start();

    type('Massi matarsóda', 'abc');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain(UNREADABLE);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    // 4 is 4,20 rounded too far to tell from a wrong method.
    type('Massi matarsóda', '4');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('0,01 g');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    // Typing takes the line away, and the first try is still to come.
    type('Massi matarsóda', '42,0');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(verdict().textContent).toContain('komman er ekki á réttum stað');
    expect(page()).not.toContain('4,20');
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('asks again for the one field of two that it cannot read', () => {
    start();
    playTo('blodran');
    doLab(item('blodran'));

    type('Radíus', shown('r'));
    type('Rúmmál', 'einn');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain(UNREADABLE);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    type('Rúmmál', shown('Vb'));
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
  });

  it('starts again with nothing on the Mæliblað, the labs undone and the prediction to make', () => {
    const done = vi.fn();
    start(done);
    for (const id of ORDER) {
      if (AT[id] === PREDICTION.before) predict();
      answer(id);
      forward(id);
    }
    expect(page()).toContain('8 af 8 rétt');
    // The result's heading has focus, not <body>.
    expect(document.activeElement).not.toBe(document.body);

    press('Æfa aftur');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    expect((screen.getByLabelText('Massi matarsóda') as HTMLInputElement).value).toBe('');

    answer('grom');
    forward('grom');
    // The bottle is empty again, and the first act is the first act.
    expect(screen.getByText(LABS.undirbua.task)).toBeTruthy();
    expect(action()!.textContent).toBe(LABS.undirbua.actions[0]);
    for (const id of ORDER.slice(1)) {
      if (AT[id] === PREDICTION.before) {
        expect(screen.getByText(PREDICTION.question)).toBeTruthy();
        predict();
      }
      answer(id);
      forward(id);
    }
    expect(done).toHaveBeenCalledTimes(2);
    expect(done).toHaveBeenLastCalledWith(8, 8);
  });

  it('has one bar and one way back, and no game header of its own', () => {
    const back = vi.fn();
    render(<Blodrubekkur onBack={back} onComplete={() => {}} />);
    expect(screen.getAllByRole('heading', { name: BLODRUBEKKUR_TITLE })).toHaveLength(1);
    expect(document.querySelector('header')).toBeNull();
    press(/Til baka/);
    expect(back).toHaveBeenCalledTimes(1);
  });
});
