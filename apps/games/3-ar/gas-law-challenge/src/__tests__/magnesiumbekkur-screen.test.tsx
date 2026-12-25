/**
 * Magnesíumtilraunin, played through the real buttons.
 *
 * `magnesiumbekkur.test.ts` holds the numbers, the equations and the judging.
 * These hold the screen to the shared standard, as the other lab screens' tests
 * do, and to what this one is for: the ribbon is burnt and the piece dissolved
 * before the questions about them open, a line is on the Mæliblað once it is
 * the group's, the prediction about the ash is asked before the water goes on
 * and is not counted, and nothing on screen prints an answer the student is
 * about to be asked for.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Magnesiumbekkur } from '../components/Magnesiumbekkur';
import {
  AT,
  COEFFICIENT_FIELDS,
  items,
  LABS,
  MAGNESIUMBEKKUR_TITLE,
  NOT_BALANCED,
  NOT_REDUCED,
  PICTURE,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHOWN,
  SHOWN_STRIP,
  STEPS,
  TARGETS,
  UNREADABLE,
  WHOLE_COEFFICIENTS,
  type FieldKey,
  type ItemId,
  type LabItem,
  type LineId,
} from '../data/magnesiumbekkur';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const ORDER = items.map((item) => item.id);
const LAST = ORDER[ORDER.length - 1];
const COUNT = items.length;
/** The coefficients of magnesium in acid, left side first. */
const BALANCED = ['1', '2', '1', '1'];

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
/** The four coefficients, typed left to right. */
const typeCoefficients = (values: string[]) =>
  COEFFICIENT_FIELDS.forEach((field, i) => type(field.label, values[i]));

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
const filled = (...keys: LineId[]) =>
  RECORD.map(({ key, value }) => (keys.includes(key) ? value : '·'));

const page = () => document.body.textContent ?? '';
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });
const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
const status = () => document.querySelector('[data-lab-status]')?.textContent ?? null;
const picture = () => document.querySelector('svg[role="img"]')?.getAttribute('aria-label');

const item = (id: ItemId): LabItem => items[AT[id]];
const rightOf = (entry: LabItem) => entry.options!.find((option) => option.correct)!;
const wrongOf = (entry: LabItem) => entry.options!.filter((option) => !option.correct);
const shown = (key: string) => TARGETS[key as FieldKey].printed.text;

const start = (onComplete: (correct: number, total: number) => void = () => {}) =>
  render(<Magnesiumbekkur onBack={() => {}} onComplete={onComplete} />);

/** Every act of the lab that stands before an item's question. */
const doLab = (entry: LabItem) =>
  LABS[entry.lab!].actions.forEach(() => {
    settle();
    fireEvent.click(action()!);
  });
/** One act at the bench. */
const doAct = () => {
  settle();
  fireEvent.click(action()!);
};

/** The right answer to a typed item, in its fields. */
function typeRight(entry: LabItem) {
  if (entry.id === 'jafna') typeCoefficients(BALANCED);
  else for (const field of entry.fields!) type(field.label, shown(field.key));
}

/** One item, right at the first try. */
function answer(id: ItemId) {
  const entry = item(id);
  if (entry.lab) doLab(entry);
  if (entry.options) pick(rightOf(entry).text);
  else typeRight(entry);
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
/** The rest of the run from the item named, all right. */
function playFrom(id: ItemId) {
  for (const later of ORDER.slice(AT[id])) {
    if (AT[later] === PREDICTION.before) predict();
    answer(later);
    forward(later);
  }
}

describe('Magnesíumtilraunin on screen', () => {
  it('opens at the gas flame, with nothing on the Mæliblað', () => {
    start();
    expect(screen.getByRole('heading', { name: MAGNESIUMBEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    // The ribbon is burnt before the question about it opens.
    expect(screen.getByText(LABS.brenna.task)).toBeTruthy();
    expect(page()).not.toContain(item('bruni').prompt);
    expect(action()!.textContent).toBe(LABS.brenna.actions[0]);
    expect(picture()).toBe(PICTURE.ribbon);
    expect(lines()).toEqual(EMPTY);
    expect(check().disabled).toBe(true);
    // The screen's name has focus: the card that opened it went with the menu.
    expect(document.activeElement?.textContent).toBe(MAGNESIUMBEKKUR_TITLE);
  });

  it('plays through: eleven right, twelve steps', () => {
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
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
    expect(page()).toContain(RESULT_NOTE);
    expect(page()).toContain(RESULT_LINE);
    expect(page()).toContain(RESULT_REST);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('writes a line on the Mæliblað only once it is the group’s', () => {
    start();
    expect(lines()).toEqual(EMPTY);

    // What is seen is written when it is seen: the flame after the last act at it.
    doAct();
    doAct();
    expect(lines()).toEqual(EMPTY);
    doAct();
    expect(lines()).toEqual(filled('logi'));
    pick(rightOf(item('bruni')).text);
    press('Athuga');
    forward('bruni');
    answer('vermi');
    forward('vermi');

    // The ash in water is written once the prediction has shown it.
    expect(lines).toThrow();
    predict();
    expect(lines()).toEqual(filled('logi', 'aska'));
    answer('oxun');
    forward('oxun');
    // Balancing the equation writes nothing.
    answer('jafna');
    expect(lines()).toEqual(filled('logi', 'aska'));
    forward('jafna');

    // The acid is written when it is measured, the longest piece when it is worked out.
    doAct();
    expect(lines()).toEqual(filled('logi', 'aska', 'syra'));
    doAct();
    type('Magnesíum mest', '0,243');
    type('Lengsti bútur', shown('L'));
    press('Athuga');
    // A wrong first try writes nothing.
    expect(lines()).toEqual(filled('logi', 'aska', 'syra'));
    press('Reyna aftur');
    type('Magnesíum mest', shown('m'));
    press('Athuga');
    expect(lines()).toEqual(filled('logi', 'aska', 'syra', 'lengst'));
    forward('lengd');

    // The piece is written when the ruler is read, the fizzing when the piece is gone.
    doAct();
    expect(lines()).toEqual(filled('logi', 'aska', 'syra', 'lengst', 'butur'));
    doAct();
    expect(lines()).toEqual(filled('logi', 'aska', 'syra', 'lengst', 'butur'));
    doAct();
    expect(lines()).toEqual(filled('logi', 'aska', 'syra', 'lengst', 'butur', 'ihvarf'));
    typeRight(item('styrkur'));
    press('Athuga');
    expect(lines()).toEqual(filled('logi', 'aska', 'syra', 'lengst', 'butur', 'ihvarf', 'styrkur'));
    forward('styrkur');

    answer('vetni');
    forward('vetni');
    doAct();
    expect(lines()).toEqual(
      filled('logi', 'aska', 'syra', 'lengst', 'butur', 'ihvarf', 'styrkur', 'eldspyta')
    );
    pick(rightOf(item('vatn')).text);
    press('Athuga');
    forward('vatn');
    answer('agnir');
    forward('agnir');
    answer('thynning');
    expect(lines()).toEqual(RECORD.map((line) => line.value));
  });

  it('burns the ribbon, act by act, before the equation is asked', () => {
    start();
    const lab = LABS.brenna;
    const stages = [PICTURE.held, PICTURE.burning, PICTURE.ash];

    expect(screen.queryByRole('radio')).toBeNull();
    expect(status()).toBeNull();

    lab.actions.forEach((name, at) => {
      settle();
      expect(action()!.textContent).toBe(name);
      fireEvent.click(action()!);
      expect(status()).toBe(lab.status[at + 1]);
      expect(picture()).toBe(stages[at]);
    });

    // The acts are done: the question stands where the last act was, and has focus.
    expect(action()).toBeNull();
    expect(screen.getByText(item('bruni').prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(document.activeElement).not.toBe(document.body);
    expect(check().disabled).toBe(true);
  });

  it('ignores the second tap of a double tap at the bench', () => {
    start();
    settle();
    fireEvent.click(action()!);
    fireEvent.click(action()!);
    expect(status()).toBe(LABS.brenna.status[1]);
  });

  it('asks about the ash before the water goes on, and does not count the answer', () => {
    const done = vi.fn();
    start(done);
    playTo('vermi');
    answer('vermi');
    forward('vermi');

    // The prediction stands between the second and third item, as step three of twelve.
    expect(screen.getByText(`3/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(PREDICTION.question)).toBeTruthy();
    expect(picture()).toBe(PICTURE.ash);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(page()).not.toContain(PREDICTION.explanation);

    // A wrong prediction is still only a prediction.
    const dissolves = PREDICTION.options.find((option) => option.id === 'leysist')!.label;
    fireEvent.click(screen.getByRole('radio', { name: dissolves }));
    press('Sjá hvað gerist');
    expect(picture()).toBe(PICTURE.ashWater);
    expect(page()).toContain(PREDICTION.seen);
    expect(page()).toContain(PREDICTION.explanation);
    press('Áfram');

    expect(screen.getByText(`4/${STEPS}`)).toBeTruthy();
    // The rest of the run, all right: the count is the eleven items and no more.
    for (const later of ORDER.slice(AT.oxun)) {
      answer(later);
      forward(later);
    }
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('measures the acid before the longest piece is asked', () => {
    start();
    playTo('lengd');
    const lab = LABS.syra;

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(screen.queryByLabelText('Magnesíum mest')).toBeNull();
    expect(picture()).toBe(PICTURE.tubeEmpty);

    doAct();
    expect(status()).toBe(lab.status[1]);
    expect(picture()).toBe(PICTURE.cylinder);
    doAct();
    expect(action()).toBeNull();
    expect(screen.getByLabelText('Magnesíum mest')).toBeTruthy();
    expect(screen.getByLabelText('Lengsti bútur')).toBeTruthy();
    expect(document.activeElement).not.toBe(document.body);
    // Neither answer is on screen with the question.
    expect(page()).not.toContain(shown('m'));
    expect(page()).not.toContain(`${shown('L')} cm`);
  });

  it('measures and dissolves the piece before its mól are asked', () => {
    start();
    playTo('styrkur');
    const lab = LABS.butur;
    const stages = [PICTURE.ruler, PICTURE.fizz];

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(picture()).toBe(PICTURE.tubeAcid);
    // The length is the group's to read off the ruler.
    expect(page()).not.toContain(`${SHOWN_STRIP.text} cm`);

    doAct();
    expect(status()).toBe(lab.status[1]);
    expect(picture()).toBe(stages[0]);
    doAct();
    expect(picture()).toBe(stages[1]);
    doAct();
    expect(status()).toBe(lab.status[3]);
    expect(screen.getByLabelText('Magnesíum í bútnum')).toBeTruthy();
    expect(screen.getByLabelText('[Mg²⁺]')).toBeTruthy();
    expect(page()).not.toContain(shown('n'));
    expect(page()).not.toContain(`${shown('c')} M`);
  });

  it('tests the gas with a match before the equation of its burning is asked', () => {
    start();
    playTo('vatn');
    expect(screen.getByText(LABS.eldspyta.task)).toBeTruthy();
    expect(picture()).toBe(PICTURE.collected);
    doAct();
    expect(status()).toBe(LABS.eldspyta.status[1]);
    expect(picture()).toBe(PICTURE.match);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('gives a first wrong choice something to look at, and the answer only after the second', () => {
    start();
    let choices = 0;
    for (const id of ORDER) {
      const entry = item(id);
      if (AT[id] === PREDICTION.before) predict();
      if (!entry.options) {
        answer(id);
        forward(id);
        continue;
      }
      choices += 1;
      if (entry.lab) doLab(entry);
      const [first, second] = wrongOf(entry);

      pick(first.text);
      press('Athuga');
      expect(verdict().textContent).toContain(first.look);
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
    // The four typed items were right; none of the seven choices was.
    expect(choices).toBe(7);
    expect(page()).toContain(`4 af ${COUNT} rétt`);
  });

  it('says which atoms do not add up, and counts the equation at the second try', () => {
    const done = vi.fn();
    start(done);
    playTo('jafna');

    // The equation is shown with every coefficient one, and its atoms beside it.
    expect(screen.getByText(item('jafna').prompt)).toBeTruthy();
    expect(check().disabled).toBe(true);
    typeCoefficients(['1', '1', '1', '1']);
    press('Athuga');
    expect(verdict().textContent).toContain(NOT_BALANCED);
    expect(verdict().textContent).toContain('Vetni: 1 vinstra megin en 2 hægra megin.');
    expect(verdict().textContent).not.toContain(item('jafna').answer);
    settle();
    expect(document.activeElement).toBe(verdict());

    press('Reyna aftur');
    const acid = screen.getByLabelText(COEFFICIENT_FIELDS[1].label) as HTMLInputElement;
    expect(acid.value).toBe('1');
    type(COEFFICIENT_FIELDS[1].label, '2');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(verdict().textContent).toContain(item('jafna').answer);
    forward('jafna');

    playFrom('lengd');
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('says a doubled equation is not in lowest whole numbers', () => {
    start();
    playTo('jafna');
    typeCoefficients(['2', '4', '2', '2']);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(NOT_REDUCED);
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('counts a right second try, and keeps a typed answer to be corrected', () => {
    const done = vi.fn();
    start(done);
    playTo('lengd');
    doLab(item('lengd'));

    // One HCl for each Mg: the hint names the slip, never the grams.
    type('Magnesíum mest', '0,243');
    type('Lengsti bútur', shown('L'));
    press('Athuga');
    expect(verdict().textContent).toContain('Skoðaðu stuðlana í efnajöfnunni');
    expect(page()).not.toContain(shown('m'));
    settle();
    expect(document.activeElement).toBe(verdict());
    press('Reyna aftur');
    const field = screen.getByLabelText('Magnesíum mest') as HTMLInputElement;
    expect(field.value).toBe('0,243');
    expect(document.activeElement).not.toBe(document.body);
    type('Magnesíum mest', shown('m'));
    press('Athuga');
    expect(verdict().textContent).toContain(item('lengd').answer);
    forward('lengd');

    playFrom('styrkur');
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('prints the answer after a second wrong try, and does not count the item', () => {
    const done = vi.fn();
    start(done);
    playTo('thynning');

    // The two concentrations the wrong way round, twice.
    type('Megn saltsýra', '3000');
    press('Athuga');
    expect(verdict().textContent).toContain('Þú deildir í öfuga átt');
    expect(verdict().textContent).not.toContain(`${shown('V')} mL`);
    press('Reyna aftur');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(item('thynning').answer);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    forward('thynning');

    playFrom('gerd');
    expect(done).toHaveBeenCalledWith(COUNT - 1, COUNT);
    expect(page()).toContain(`${COUNT - 1} af ${COUNT} rétt`);
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start();
    playTo('thynning');
    type('Megn saltsýra', '3000');
    press('Athuga');
    press('Reyna aftur');

    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('Megn saltsýra'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    settle();
    fireEvent.keyDown(screen.getByLabelText('Megn saltsýra'), { key: 'Enter' });
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for a coefficient that is no whole number', () => {
    start();
    playTo('jafna');

    typeCoefficients(['1', '1,5', '1', '1']);
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain(WHOLE_COEFFICIENTS);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    // Typing takes the line away, and the first try is still to come.
    type(COEFFICIENT_FIELDS[1].label, '2');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
  });

  it('asks again, with no try used, for a number it cannot mark', () => {
    start();
    playTo('lengd');
    doLab(item('lengd'));

    type('Magnesíum mest', 'abc');
    type('Lengsti bútur', shown('L'));
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain(UNREADABLE);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    // 0,1 is the grams rounded too far to tell from a wrong method.
    type('Magnesíum mest', '0,1');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('tveimur markverðum stöfum');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    // The first try is still to come.
    type('Magnesíum mest', '1,22');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(verdict().textContent).toContain('komman er ekki á réttum stað');
    expect(page()).not.toContain(shown('m'));
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('takes the answer written to two figures', () => {
    start();
    playTo('lengd');
    doLab(item('lengd'));
    type('Magnesíum mest', '0,12');
    type('Lengsti bútur', '7,5');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    forward('lengd');
    doLab(item('styrkur'));
    type('Magnesíum í bútnum', '0,0014');
    type('[Mg²⁺]', '0,28');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
  });

  it('starts again with nothing on the Mæliblað, the labs undone and the prediction to make', () => {
    const done = vi.fn();
    start(done);
    playFrom(ORDER[0]);
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
    // The result's heading has focus, not <body>.
    expect(document.activeElement).not.toBe(document.body);

    press('Æfa aftur');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    // The ribbon is whole again, and the first act is the first act.
    expect(screen.getByText(LABS.brenna.task)).toBeTruthy();
    expect(action()!.textContent).toBe(LABS.brenna.actions[0]);
    expect(picture()).toBe(PICTURE.ribbon);

    for (const id of ORDER) {
      if (AT[id] === PREDICTION.before) {
        expect(screen.getByText(PREDICTION.question)).toBeTruthy();
        predict();
      }
      if (item(id).lab) expect(action()!.textContent).toBe(LABS[item(id).lab!].actions[0]);
      if (id === 'jafna') {
        const acid = screen.getByLabelText(COEFFICIENT_FIELDS[1].label) as HTMLInputElement;
        expect(acid.value).toBe('');
      }
      answer(id);
      forward(id);
    }
    expect(done).toHaveBeenCalledTimes(2);
    expect(done).toHaveBeenLastCalledWith(COUNT, COUNT);
  });

  it('has one bar and one way back, and no game header of its own', () => {
    const back = vi.fn();
    render(<Magnesiumbekkur onBack={back} onComplete={() => {}} />);
    expect(screen.getAllByRole('heading', { name: MAGNESIUMBEKKUR_TITLE })).toHaveLength(1);
    expect(document.querySelector('header')).toBeNull();
    press(/Til baka/);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('prints every number with a comma', () => {
    start();
    for (const id of ORDER) {
      if (AT[id] === PREDICTION.before) predict();
      answer(id);
      expect(page(), id).not.toMatch(/\d\.\d/);
      forward(id);
    }
    expect(page()).not.toMatch(/\d\.\d/);
    expect(SHOWN.longest.text).toContain(',');
  });
});
