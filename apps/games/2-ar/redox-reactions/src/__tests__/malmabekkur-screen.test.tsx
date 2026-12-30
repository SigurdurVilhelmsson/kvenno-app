/**
 * Málmatilraunin, played through the real buttons.
 *
 * The data tests hold the chemistry and the judging. These hold the screen to
 * the shared standard, as the other benches' do, and to what this bench is
 * for: the group works with its own salt, a line is on the Mæliblað once it
 * is the group's, what happens in a glass is not shown before the prediction
 * is in, and nothing prints an answer the student is about to be asked for.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Malmabekkur } from '../components/Malmabekkur';
import {
  GLASSES,
  gramsShown,
  itemsFor,
  LAB_ACTIONS,
  labStatus,
  MALMABEKKUR_TITLE,
  MARKS,
  molarMassShown,
  OPENING,
  PREDICTIONS,
  RESULT_NOTE,
  resultLine,
  ROD,
  RULE,
  saltById,
  STEPS,
  UNREADABLE_WHOLE,
  type BenchItem,
  type ItemId,
  type Prediction,
} from '../data/malmabekkur';
import type { SaltId } from '../engine/malmabekkur';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const SALT_IDS: SaltId[] = ['bacl2', 'cucl2'];
const ORDER = itemsFor('bacl2').map((item) => item.id);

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
/** What is written on a line of the Mæliblað; a dot where nothing is yet. */
const written = (start: string) =>
  within(
    within(record())
      .getAllByRole('row')
      .find((row) => within(row).queryByRole('rowheader')?.textContent?.startsWith(start))!
  ).getByRole('cell').textContent;
const page = () => document.body.textContent ?? '';
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });
const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
const strip = () => document.querySelector('[data-series-strip]') as HTMLElement;
const glass = (key: string) => document.querySelector(`[data-glass="${key}"]`) as HTMLElement;

const item = (salt: SaltId, id: ItemId): BenchItem =>
  itemsFor(salt).find((entry) => entry.id === id)!;
const rightOf = (entry: BenchItem) => entry.options!.find((option) => option.correct)!;
const wrongOf = (entry: BenchItem) => entry.options!.filter((option) => !option.correct);

/** The right text of each field of a typed item. */
function fieldText(salt: SaltId, id: ItemId): Record<string, string> {
  if (id === 'molmassi') return { M: molarMassShown(salt).text };
  if (id === 'massi') return { m: gramsShown(salt).text };
  return { 'mg-fyrir': '0', 'cu-fyrir': '+2', 'mg-eftir': '2', 'cu-eftir': '0' };
}

const saltOption = (salt: SaltId) =>
  screen.getByRole('radio', { name: (name) => name.includes(saltById(salt).name) });

const start = (salt: SaltId, onComplete: (correct: number, total: number) => void = () => {}) => {
  const view = render(<Malmabekkur onBack={() => {}} onComplete={onComplete} />);
  fireEvent.click(saltOption(salt));
  press('Byrja');
  return view;
};

/** Weigh the salt, dissolve it and fill to the mark. */
const doLab = () =>
  LAB_ACTIONS.forEach(() => {
    settle();
    fireEvent.click(action()!);
  });

/** One item, right at the first try. */
function answer(salt: SaltId, id: ItemId) {
  const entry = item(salt, id);
  if (entry.lab) doLab();
  if (entry.options) pick(rightOf(entry).text);
  const texts = fieldText(salt, id);
  for (const field of entry.fields ?? []) type(field.label, texts[field.key]);
  press('Athuga');
}
const forward = (last = false) => press(last ? 'Sjá niðurstöður' : 'Næsta');

const predict = (label: string) => {
  fireEvent.click(screen.getByRole('radio', { name: label }));
  press('Sjá hvað gerist');
  press('Áfram');
};
const labelOf = (prediction: Prediction, id = prediction.outcome) =>
  prediction.options.find((option) => option.id === id)!.label;
const predictionBefore = (at: number) => PREDICTIONS.find((entry) => entry.before === at);

/** Everything up to, and not including, the item named: all right, the predictions as they turn out. */
function playTo(salt: SaltId, id: ItemId) {
  const target = ORDER.indexOf(id);
  ORDER.slice(0, target).forEach((earlier, at) => {
    const prediction = predictionBefore(at);
    if (prediction) predict(labelOf(prediction));
    answer(salt, earlier);
    forward();
  });
  const prediction = predictionBefore(target);
  if (prediction) predict(labelOf(prediction));
}

describe('Málmatilraunin on screen', () => {
  it('opens on the two salts and the worksheet’s row, and starts with the salt picked', () => {
    render(<Malmabekkur onBack={() => {}} onComplete={() => {}} />);

    expect(screen.getByRole('heading', { name: MALMABEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(OPENING.pick)).toBeTruthy();
    expect(screen.getAllByRole('radio').map((option) => option.textContent)).toEqual([
      'BaCl₂baríumklóríð',
      'CuCl₂kopar(II)klóríð',
    ]);
    // The row is named by the glossary's word, with the worksheet's beside it, and its rule.
    expect(strip().textContent).toContain(ROD.title);
    expect(strip().textContent).toContain(`á vinnuseðlinum: ${ROD.worksheet}`);
    expect(page()).toContain(RULE);
    // No sequence yet, and nothing to check.
    expect(screen.queryByText(`1/${STEPS}`)).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Byrja' })).toHaveProperty('disabled', true);

    fireEvent.click(saltOption('cucl2'));
    press('Byrja');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('cucl2', 'molmassi').prompt)).toBeTruthy();
    expect(written('Mólmassi CuCl₂·2H₂O')).toBe('·');
  });

  it.each(SALT_IDS)('plays through with %s: eleven right, thirteen steps', (salt) => {
    const done = vi.fn();
    start(salt, done);

    let step = 0;
    ORDER.forEach((id, at) => {
      const prediction = predictionBefore(at);
      if (prediction) {
        step += 1;
        expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
        predict(labelOf(prediction));
      }
      step += 1;
      expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
      answer(salt, id);
      expect(verdict().textContent).toContain(item(salt, id).answer);
      forward(at === ORDER.length - 1);
    });

    expect(step).toBe(STEPS);
    expect(page()).toContain('11 af 11 rétt');
    expect(page()).toContain(RESULT_NOTE);
    expect(page()).toContain(resultLine(salt));
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(11, 11);
  });

  it('writes a line on the Mæliblað only once it is the group’s', () => {
    start('bacl2');
    expect(written('Mólmassi BaCl₂·2H₂O')).toBe('·');
    expect(written('Massi BaCl₂·2H₂O')).toBe('·');
    expect(written('Rúmmál lausnar')).toBe('·');

    answer('bacl2', 'molmassi');
    expect(written('Mólmassi BaCl₂·2H₂O')).toBe('244,26');
    forward();
    // The molar mass is now given beside the question that needs it.
    expect(document.querySelector('[data-facts]')!.textContent).toContain(
      'Mólmassi BaCl₂·2H₂O244,26 g/mól'
    );
    expect(page()).not.toContain('2,44');

    answer('bacl2', 'massi');
    expect(written('Massi BaCl₂·2H₂O')).toBe('2,44');
    forward();

    // The volume is written down when the flask is at its mark.
    settle();
    fireEvent.click(action()!);
    settle();
    fireEvent.click(action()!);
    expect(written('Rúmmál lausnar')).toBe('·');
    settle();
    fireEvent.click(action()!);
    expect(written('Rúmmál lausnar')).toBe('100');

    // The glasses of part 2 are empty lines until the prediction has been seen through.
    expect(written('2. hluti, glas 2')).toBe('·');
    pick(rightOf(item('bacl2', 'markid')).text);
    press('Athuga');
    forward();
    fireEvent.click(screen.getByRole('radio', { name: labelOf(PREDICTIONS[0]) }));
    press('Sjá hvað gerist');
    press('Áfram');
    expect(written('2. hluti, glas 1')).toBe('Engin breyting');
    expect(written('2. hluti, glas 2')).toContain('Dökkt efni');
    expect(written('3. hluti, glas 1')).toBe('·');
    // The equation is a line of its own, empty until the student has it.
    expect(written('2. hluti, efnajafna')).toBe('·');
    answer('bacl2', 'skyring-2');
    forward();
    answer('bacl2', 'jafna-2');
    expect(written('2. hluti, efnajafna')).toBe('Mg(s) + CuCl₂(aq) → MgCl₂(aq) + Cu(s)');
  });

  it('makes up the solution in three acts before the question about the mark opens', () => {
    start('cucl2');
    playTo('cucl2', 'markid');
    const entry = item('cucl2', 'markid');

    expect(screen.queryByText(entry.prompt)).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(check().disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toBe(labStatus('cucl2', 0));
    expect(document.querySelector('[data-flask]')!.getAttribute('data-stage')).toBe('tom');

    LAB_ACTIONS.forEach((label, done) => {
      expect(action()!.textContent).toBe(label);
      settle();
      fireEvent.click(action()!);
      expect(screen.getByRole('status').textContent).toBe(labStatus('cucl2', done + 1));
    });
    // The balance read the mass the student worked out, and has made way for the flask.
    expect(labStatus('cucl2', 1)).toContain('1,70 g af CuCl₂·2H₂O');
    expect(document.querySelector('[data-flask]')!.getAttribute('data-stage')).toBe('full');
    expect(action()).toBeNull();
    expect(screen.getByText(entry.prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    // Focus is with the question, not lost with the button that is gone.
    expect(document.activeElement).not.toBe(document.body);
  });

  it('ignores the second tap of a double tap at the bench', () => {
    start('bacl2');
    playTo('bacl2', 'markid');
    settle();
    fireEvent.click(action()!);
    fireEvent.click(action()!);
    expect(screen.getByRole('status').textContent).toBe(labStatus('bacl2', 1));
  });

  it('shows what happens in the glasses only after the prediction is in', () => {
    start('bacl2');
    playTo('bacl2', 'markid');
    answer('bacl2', 'markid');
    forward();

    const prediction = PREDICTIONS[0];
    expect(screen.getByText(prediction.question)).toBeTruthy();
    expect(screen.getByText(prediction.setup)).toBeTruthy();
    expect(page()).not.toContain('Dökkt efni');
    expect(page()).not.toContain('Engin breyting');
    expect(document.querySelector('[data-after="true"]')).toBeNull();

    // A prediction that does not hold is still seen through, and is not marked wrong.
    fireEvent.click(screen.getByRole('radio', { name: labelOf(prediction, 'baedi') }));
    press('Sjá hvað gerist');
    expect(glass('2-1').getAttribute('data-sign')).toBe('engin');
    expect(glass('2-2').getAttribute('data-sign')).toBe('kopar');
    // Glas 2 also gives a few bubbles, all under the surface of its solution; glas 1 none.
    const surface = Number(glass('2-2').querySelector('rect')!.getAttribute('y'));
    const bubbles = [...glass('2-2').querySelectorAll('circle')];
    expect(bubbles).toHaveLength(3);
    for (const bubble of bubbles) {
      expect(Number(bubble.getAttribute('cy'))).toBeGreaterThan(surface + 3);
    }
    expect(glass('2-1').querySelectorAll('circle')).toHaveLength(0);
    expect(page()).toContain(prediction.explanation);
    expect(page()).not.toContain('Rangt');
    press('Áfram');
    expect(screen.getByText(item('bacl2', 'skyring-2').prompt)).toBeTruthy();
  });

  it('does not count the predictions', () => {
    const done = vi.fn();
    start('cucl2', done);
    ORDER.forEach((id, at) => {
      const prediction = predictionBefore(at);
      // Each prediction is made wrong.
      if (prediction) {
        const other = prediction.options.find((option) => option.id !== prediction.outcome)!;
        predict(other.label as string);
      }
      answer('cucl2', id);
      forward(at === ORDER.length - 1);
    });
    expect(done).toHaveBeenCalledWith(11, 11);
  });

  it('gives a first wrong choice something to look at, and the answer only after the second', () => {
    start('bacl2');
    for (const id of ORDER) {
      const entry = item('bacl2', id);
      if (!entry.options) {
        playToNext(id);
        continue;
      }
      const prediction = predictionBefore(ORDER.indexOf(id));
      if (prediction) predict(labelOf(prediction));
      if (entry.lab) doLab();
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
      press(id === ORDER[ORDER.length - 1] ? 'Sjá niðurstöður' : 'Næsta');
    }
    // The three typed items were right; none of the eight choices was.
    expect(page()).toContain('3 af 11 rétt');

    /** A typed item on the way: answered right, with its prediction first. */
    function playToNext(id: ItemId) {
      const prediction = predictionBefore(ORDER.indexOf(id));
      if (prediction) predict(labelOf(prediction));
      answer('bacl2', id);
      forward();
    }
  });

  it('counts a right second try, and keeps a typed answer to be corrected', () => {
    const done = vi.fn();
    start('bacl2', done);

    // The crystal water left out: the hint names the slip, never the sum.
    type('Mólmassi BaCl₂·2H₂O', '208,23');
    press('Athuga');
    expect(verdict().textContent).toContain('án kristalvatnsins');
    expect(page()).not.toContain('244,26');
    press('Reyna aftur');
    const field = screen.getByLabelText('Mólmassi BaCl₂·2H₂O') as HTMLInputElement;
    expect(field.value).toBe('208,23');
    expect(document.activeElement).not.toBe(document.body);
    type('Mólmassi BaCl₂·2H₂O', '244,26');
    press('Athuga');
    expect(verdict().textContent).toContain('244,26 g/mól');
    forward();

    ORDER.slice(1).forEach((id, at) => {
      const prediction = predictionBefore(at + 1);
      if (prediction) predict(labelOf(prediction));
      answer('bacl2', id);
      forward(at === ORDER.length - 2);
    });
    expect(done).toHaveBeenCalledWith(11, 11);
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start('bacl2');
    type('Mólmassi BaCl₂·2H₂O', '208,81');
    press('Athuga');
    press('Reyna aftur');

    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('Mólmassi BaCl₂·2H₂O'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    settle();
    fireEvent.keyDown(screen.getByLabelText('Mólmassi BaCl₂·2H₂O'), { key: 'Enter' });
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for an entry it cannot mark', () => {
    start('cucl2');
    playTo('cucl2', 'massi');

    type('Massi CuCl₂·2H₂O', '2');
    press('Athuga');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('0,01 g');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    // Typing takes the line away, and the first try is still to come.
    type('Massi CuCl₂·2H₂O', '17,0');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(verdict().textContent).toContain('komman er ekki á réttum stað');
    expect(page()).not.toContain('1,70 g');
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('takes oxidation numbers under the two sides of the equation', () => {
    start('bacl2');
    playTo('bacl2', 'oxunartolur');

    expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual([
      'Hvarfefni',
      'Myndefni',
    ]);
    expect(document.querySelector('[data-equation-line]')!.textContent).toContain(
      'Mg(s) + CuCl₂(aq) → MgCl₂(aq) + Cu(s)'
    );
    // Nothing to check until all four are in.
    type('Mg í Mg(s)', '0');
    type('Cu í CuCl₂(aq)', '2+');
    type('Mg í MgCl₂(aq)', '2');
    expect(check().disabled).toBe(true);
    type('Cu í Cu(s)', '0');
    press('Athuga');
    // A charge written the ion's way is asked for again.
    expect(screen.getByRole('alert').textContent).toBe(UNREADABLE_WHOLE);
    type('Cu í CuCl₂(aq)', '2');
    press('Athuga');
    expect(verdict().textContent).toContain('Mg fer úr 0 í +2');
  });

  it('marks the metals in the row only once the question about them is settled', () => {
    start('bacl2');
    playTo('bacl2', 'skyring-2');
    const entry = item('bacl2', 'skyring-2');

    expect(strip().getAttribute('data-marked')).toBe('');
    pick(wrongOf(entry)[0].text);
    press('Athuga');
    expect(strip().getAttribute('data-marked')).toBe('');
    press('Reyna aftur');
    pick(rightOf(entry).text);
    press('Athuga');
    expect(strip().getAttribute('data-marked')).toBe(MARKS['skyring-2']!.join(' '));
    expect(within(strip()).getByRole('img').getAttribute('aria-label')).toContain(
      'Merkt: Ba, Mg, Cu.'
    );
  });

  it('shows every glass of a part with what was seen in it, once seen', () => {
    start('bacl2');
    playTo('bacl2', 'jafna-3');
    for (const entry of GLASSES.filter((candidate) => candidate.part === 3)) {
      const shown = glass(entry.key);
      expect(shown.getAttribute('data-sign')).toBe(entry.sign);
      expect(within(shown).getByRole('img').getAttribute('aria-label')).toBe(
        `Glas ${entry.number}: ${entry.contents}. ${entry.observation}.`
      );
    }
  });

  it('starts again from the salts', () => {
    start('bacl2');
    ORDER.forEach((id, at) => {
      const prediction = predictionBefore(at);
      if (prediction) predict(labelOf(prediction));
      answer('bacl2', id);
      forward(at === ORDER.length - 1);
    });
    press('Æfa aftur');
    expect(screen.getByText(OPENING.pick)).toBeTruthy();
    // The salt the group had is still picked, and the other can be taken instead.
    expect(saltOption('bacl2').getAttribute('aria-checked')).toBe('true');
    fireEvent.click(saltOption('cucl2'));
    press('Byrja');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('cucl2', 'molmassi').prompt)).toBeTruthy();
    expect(written('Mólmassi CuCl₂·2H₂O')).toBe('·');
  });
});
