/**
 * Lausnatilraunin, played through the real buttons.
 *
 * `lausnabekkur.test.ts` holds the numbers and the judging. These hold the
 * screen to the shared standard, as the other benches' tests do, and to what
 * this bench is for: the group works from its own worksheet, a line is on the
 * Mæliblað once it is the group's, a solution is made up by the acts of the
 * lab before the question about it opens, and nothing on screen prints an
 * answer the student is about to be asked for.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Lausnabekkur } from '../components/Lausnabekkur';
import { SALT_BALLS } from '../components/LausnabekkurViews';
import {
  anionShown,
  DILUTION,
  gramsShown,
  itemsFor,
  LABS,
  LAST_PART,
  LAUSNABEKKUR_TITLE,
  molarMassShown,
  MOMENT,
  OPENING,
  PREDICTION,
  RESULT_NOTE,
  resultLine,
  STEPS,
  STOCK_FILLED,
  UNREADABLE,
  volumeShown,
  type BenchItem,
  type ItemId,
} from '../data/lausnabekkur';
import { SHEET_IDS, type SheetId } from '../utils/lausnabekkur';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const ORDER = itemsFor('a').map((item) => item.id);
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
const flasks = () =>
  [...document.querySelectorAll('[data-flask]')].map((flask) => flask.getAttribute('data-stage'));
const status = () => document.querySelector('[data-lab-status]')?.textContent ?? null;

const item = (sheet: SheetId, id: ItemId): BenchItem =>
  itemsFor(sheet).find((entry) => entry.id === id)!;
const rightOf = (entry: BenchItem) => entry.options!.find((option) => option.correct)!;
const wrongOf = (entry: BenchItem) => entry.options!.filter((option) => !option.correct);

/** The right text of a typed item's field. */
function fieldText(sheet: SheetId, id: ItemId): string {
  if (id === 'molmassi') return molarMassShown(sheet).text;
  if (id === 'massi') return gramsShown(sheet).text;
  if (id === 'rummal') return volumeShown(sheet).text;
  return anionShown(sheet).text;
}

const sheetOption = (sheet: SheetId) =>
  document.querySelector(`[data-sheet="${sheet}"]`) as HTMLElement;

const start = (sheet: SheetId, onComplete: (correct: number, total: number) => void = () => {}) => {
  const view = render(<Lausnabekkur onBack={() => {}} onComplete={onComplete} />);
  fireEvent.click(sheetOption(sheet));
  press('Byrja');
  return view;
};

/** Every act of the lab that stands before an item's question. */
const doLab = (entry: BenchItem) =>
  LABS[entry.lab!].actions.forEach(() => {
    settle();
    fireEvent.click(action()!);
  });

/** One item, right at the first try. */
function answer(sheet: SheetId, id: ItemId) {
  const entry = item(sheet, id);
  if (entry.lab) doLab(entry);
  if (entry.options) pick(rightOf(entry).text);
  for (const field of entry.fields ?? []) type(field.label, fieldText(sheet, id));
  press('Athuga');
}
const forward = (id: ItemId) => press(id === LAST ? 'Sjá niðurstöður' : 'Næsta');

const predict = (label: string) => {
  fireEvent.click(screen.getByRole('radio', { name: label }));
  press('Sjá hvað gerist');
  press('Áfram');
};
const outcomeLabel = PREDICTION.options.find((option) => option.id === PREDICTION.outcome)!.label;

/** Everything up to, and not including, the item named: all right, the prediction as it turns out. */
function playTo(sheet: SheetId, id: ItemId) {
  const target = ORDER.indexOf(id);
  ORDER.slice(0, target).forEach((earlier, at) => {
    if (at === PREDICTION.before) predict(outcomeLabel);
    answer(sheet, earlier);
    forward(earlier);
  });
  if (target === PREDICTION.before) predict(outcomeLabel);
}

describe('Lausnatilraunin on screen', () => {
  it('opens on the two worksheets, and starts with the one picked', () => {
    render(<Lausnabekkur onBack={() => {}} onComplete={() => {}} />);

    expect(screen.getByRole('heading', { name: LAUSNABEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: OPENING.pick })).toBeTruthy();
    expect(screen.getAllByRole('radio').map((option) => option.textContent)).toEqual([
      'Vinnuseðill ACuCl₂, kopar(II)klóríð',
      'Vinnuseðill BFe(NO₃)₃, járn(III)nítrat',
    ]);
    // The worksheet's tools and its dilution equation stand on the opening page.
    expect(page()).toContain(OPENING.tools);
    expect(page()).toContain(DILUTION);
    // No sequence yet, and nothing to check.
    expect(screen.queryByText(`1/${STEPS}`)).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Byrja' })).toHaveProperty('disabled', true);

    fireEvent.click(sheetOption('b'));
    expect(sheetOption('b').getAttribute('aria-checked')).toBe('true');
    press('Byrja');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('b', 'molmassi').prompt)).toBeTruthy();
    expect(written('Mólmassi Fe(NO₃)₃·9H₂O')).toBe('·');
  });

  it.each(SHEET_IDS)('plays through worksheet %s: eight right, nine steps', (sheet) => {
    const done = vi.fn();
    start(sheet, done);

    let step = 0;
    ORDER.forEach((id, at) => {
      if (at === PREDICTION.before) {
        step += 1;
        expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
        predict(outcomeLabel);
      }
      step += 1;
      expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
      answer(sheet, id);
      expect(verdict().textContent).toContain(item(sheet, id).answer);
      forward(id);
    });

    expect(step).toBe(STEPS);
    expect(page()).toContain('8 af 8 rétt');
    expect(page()).toContain(RESULT_NOTE);
    expect(page()).toContain(resultLine(sheet));
    // The worksheet's last part is in another game, and the result links to it.
    const link = document.querySelector('[data-last-part]') as HTMLAnchorElement;
    expect(link.textContent).toBe(LAST_PART.game);
    expect(link.getAttribute('href')).toBe('/efnafraedi/1-ar/games/utfellingarhvorf.html');
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(8, 8);
  });

  it('writes a line on the Mæliblað only once it is the group’s', () => {
    start('a');
    const lines = () =>
      [
        'Mólmassi CuCl₂·2H₂O',
        'Lausn 1: massi CuCl₂·2H₂O',
        'Lausn 1: rúmmál',
        'Lausn 2: tekið',
        'Lausn 2: rúmmál',
        'Lausn 2: mólstyrkur Cl⁻',
      ].map(written);
    expect(lines()).toEqual(['·', '·', '·', '·', '·', '·']);

    // A wrong first try writes nothing: here the worksheet's formula without its crystal water.
    type('Mólmassi CuCl₂·2H₂O', '134,45');
    press('Athuga');
    expect(verdict().textContent).toContain('án kristalvatnsins');
    expect(page()).not.toContain('170,48');
    expect(lines()).toEqual(['·', '·', '·', '·', '·', '·']);
    press('Reyna aftur');
    type('Mólmassi CuCl₂·2H₂O', '170,48');
    press('Athuga');
    expect(lines()).toEqual(['170,48', '·', '·', '·', '·', '·']);
    forward('molmassi');

    // The molar mass is now given beside the question that needs it, and the mass is not.
    expect(document.querySelector('[data-facts]')!.textContent).toContain(
      'Mólmassi CuCl₂·2H₂O170,48 g/mól'
    );
    expect(page()).not.toContain('1,70');
    answer('a', 'massi');
    expect(lines()).toEqual(['170,48', '1,70', '·', '·', '·', '·']);
    forward('massi');

    // The volume of lausn 1 is the group's when the surface is at the mark.
    doLab(item('a', 'strikid'));
    expect(written('Lausn 1: rúmmál')).toBe('·');
    pick(rightOf(item('a', 'strikid')).text);
    press('Athuga');
    expect(lines()).toEqual(['170,48', '1,70', '100', '·', '·', '·']);
    forward('strikid');
    answer('a', 'vatnid');
    forward('vatnid');

    predict(outcomeLabel);
    expect(written('Lausn 2: tekið')).toBe('·');
    answer('a', 'rummal');
    expect(lines()).toEqual(['170,48', '1,70', '100', '25', '·', '·']);
    forward('rummal');
    answer('a', 'taeki');
    forward('taeki');

    // Lausn 2 has its volume once it is filled to the mark, and the ion's molarity once worked out.
    doLab(item('a', 'jonir'));
    expect(lines()).toEqual(['170,48', '1,70', '100', '25', '250', '·']);
    type('Mólstyrkur Cl⁻ í lausn 2', '0,02');
    press('Athuga');
    expect(lines()).toEqual(['170,48', '1,70', '100', '25', '250', '0,02']);
  });

  it('weighs the salt, dissolves it and adds water before the question about the mark opens', () => {
    start('b');
    playTo('b', 'strikid');
    const entry = item('b', 'strikid');
    const lab = LABS.lausn1;

    expect(screen.getByText(lab.task('b'))).toBeTruthy();
    expect(screen.queryByText(entry.prompt)).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(check().disabled).toBe(true);
    expect(status()).toBe(lab.status('b')[0]);
    expect(flasks()).toEqual(['tom']);
    expect(document.querySelector('[data-balance]')).toBeTruthy();

    lab.actions.forEach((label, done) => {
      expect(action()!.textContent).toBe(label);
      settle();
      fireEvent.click(action()!);
      expect(status()).toBe(lab.status('b')[done + 1]);
    });
    // The balance read the mass the student worked out, and has made way for the flask.
    expect(lab.status('b')[1]).toBe('Vogin sýnir 4,04 g af Fe(NO₃)₃·9H₂O.');
    expect(document.querySelector('[data-balance]')).toBeNull();
    // The water stands in the neck, short of the mark, and the question says so.
    expect(lab.status('b')[lab.actions.length]).toBeNull();
    expect(flasks()).toEqual(['hals']);
    expect(action()).toBeNull();
    expect(screen.getByText(entry.prompt)).toBeTruthy();
    // Three places of the surface, each drawn beside its words.
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(
      [...document.querySelectorAll('[data-neck]')].map((neck) => neck.getAttribute('data-surface'))
    ).toEqual(['undir', 'a', 'yfir']);
    // Focus is with the question, not lost with the button that is gone.
    expect(document.activeElement).not.toBe(document.body);

    // The flask is full, with its stopper, only once the student has said where to stop.
    pick(wrongOf(entry)[0].text);
    press('Athuga');
    expect(flasks()).toEqual(['hals']);
    press('Reyna aftur');
    pick(rightOf(entry).text);
    press('Athuga');
    expect(flasks()).toEqual(['full']);
    expect(status()).toBe(STOCK_FILLED);
  });

  it('pipettes, empties and fills before the ion’s molarity is asked', () => {
    start('a');
    playTo('a', 'jonir');
    const entry = item('a', 'jonir');
    const lab = LABS.lausn2;
    const pipette = () => document.querySelector('[data-pipette]');

    expect(screen.getByText(lab.task('a'))).toBeTruthy();
    expect(screen.queryByLabelText(entry.fields![0].label)).toBeNull();
    expect(status()).toBe(lab.status('a')[0]);
    expect(flasks()).toEqual(['full', 'tom']);
    expect(pipette()!.getAttribute('data-filled')).toBe('false');
    // The line lit is the volume being made up, and the ion's molarity once it is asked.
    const lit = () => document.querySelector('[data-lab-record] [aria-current]')!.textContent;
    expect(lit()).toMatch(/^Lausn 2: rúmmál/);

    settle();
    fireEvent.click(action()!);
    expect(pipette()!.getAttribute('data-filled')).toBe('true');
    expect(flasks()).toEqual(['tekid', 'tom']);
    settle();
    fireEvent.click(action()!);
    expect(pipette()!.getAttribute('data-filled')).toBe('false');
    expect(flasks()).toEqual(['tekid', 'botn']);
    settle();
    fireEvent.click(action()!);

    expect(status()).toBe(lab.status('a')[3]);
    expect(pipette()).toBeNull();
    expect(flasks()).toEqual(['full']);
    expect(screen.getByLabelText(entry.fields![0].label)).toBeTruthy();
    // The salt's molarity is given from the worksheet; the ion's is the question.
    expect(document.querySelector('[data-facts]')!.textContent).toContain('0,01 M');
    expect(page()).not.toContain('0,02');
    expect(lit()).toMatch(/^Lausn 2: mólstyrkur/);
    expect(document.activeElement).not.toBe(document.body);
  });

  it('ignores the second tap of a double tap at the bench', () => {
    start('a');
    playTo('a', 'strikid');
    settle();
    fireEvent.click(action()!);
    fireEvent.click(action()!);
    expect(status()).toBe(LABS.lausn1.status('a')[1]);
  });

  it('asks for a prediction before the dilution, shows no number with it, and does not count it', () => {
    const done = vi.fn();
    start('a', done);
    playTo('a', 'vatnid');
    answer('a', 'vatnid');
    forward('vatnid');

    expect(screen.getByText(PREDICTION.question)).toBeTruthy();
    expect(screen.getByText(PREDICTION.setup('a'))).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    // The second flask is open: how much salt is in it is what is asked.
    const saltIn = () =>
      [...document.querySelectorAll('[data-flask]')].map(
        (flask) => flask.querySelectorAll('[data-particle="salt"]').length
      );
    expect(flasks()).toEqual(['botn', 'full']);
    expect(saltIn()).toEqual([SALT_BALLS, 0]);

    // A prediction that does not hold is still seen through, and is not marked wrong.
    fireEvent.click(screen.getByRole('radio', { name: 'Hann minnkar' }));
    press('Sjá hvað gerist');
    expect(flasks()).toEqual(['botn', 'full']);
    expect(saltIn()).toEqual([SALT_BALLS, SALT_BALLS]);
    expect(page()).toContain(MOMENT.before);
    expect(page()).toContain(MOMENT.after);
    expect(page()).toContain(PREDICTION.explanation);
    expect(page()).not.toContain('Rangt');
    // The volume to take is the next question: it is on screen nowhere yet.
    expect(page()).not.toMatch(/(?<![\d,])25(?![\d,])/);
    press('Áfram');
    expect(screen.getByText(item('a', 'rummal').prompt)).toBeTruthy();

    ORDER.slice(PREDICTION.before).forEach((id) => {
      answer('a', id);
      forward(id);
    });
    expect(done).toHaveBeenCalledWith(8, 8);
  });

  it('gives a first wrong choice something to look at, and the answer only after the second', () => {
    start('b');
    for (const id of ORDER) {
      const entry = item('b', id);
      if (ORDER.indexOf(id) === PREDICTION.before) predict(outcomeLabel);
      if (!entry.options) {
        answer('b', id);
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
    // The four typed items were right; none of the four choices was.
    expect(page()).toContain('4 af 8 rétt');
  });

  it('counts a right second try, and keeps a typed answer to be corrected', () => {
    const done = vi.fn();
    start('b', done);

    // The bracket not multiplied through, the water counted in full: the hint names the slip,
    // never the sum.
    type('Mólmassi Fe(NO₃)₃·9H₂O', '280,00');
    press('Athuga');
    expect(verdict().textContent).toContain('Talan utan við svigann');
    expect(page()).not.toContain('404,02');
    press('Reyna aftur');
    const field = screen.getByLabelText('Mólmassi Fe(NO₃)₃·9H₂O') as HTMLInputElement;
    expect(field.value).toBe('280,00');
    expect(document.activeElement).not.toBe(document.body);
    type('Mólmassi Fe(NO₃)₃·9H₂O', '404,02');
    press('Athuga');
    expect(verdict().textContent).toContain(
      '55,85 + 3 × 14,01 + 9 × 16,00 + 9 × (2 × 1,008 + 16,00) = 404,02 g/mól'
    );
    forward('molmassi');

    ORDER.slice(1).forEach((id, at) => {
      if (at + 1 === PREDICTION.before) predict(outcomeLabel);
      answer('b', id);
      forward(id);
    });
    expect(done).toHaveBeenCalledWith(8, 8);
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start('a');
    type('Mólmassi CuCl₂·2H₂O', '134,45');
    press('Athuga');
    press('Reyna aftur');

    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('Mólmassi CuCl₂·2H₂O'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    settle();
    fireEvent.keyDown(screen.getByLabelText('Mólmassi CuCl₂·2H₂O'), { key: 'Enter' });
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for an entry it cannot mark', () => {
    start('a');
    playTo('a', 'massi');

    type('Massi CuCl₂·2H₂O', 'abc');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain(UNREADABLE);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    // 2 is 1,70 rounded too far to tell from a wrong method.
    type('Massi CuCl₂·2H₂O', '2');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('0,01 g');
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

  it('names the crystal water where the mass is that of the dry salt, and counts the second try', () => {
    start('b');
    playTo('b', 'massi');

    // The worksheet's formula, the jar's and the solution's each stand where they belong.
    expect(screen.getByText(item('b', 'massi').prompt).textContent).toContain('Fe(NO₃)₃·9H₂O');
    type('Massi Fe(NO₃)₃·9H₂O', '2,42');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('Þetta er massi Fe(NO₃)₃ án kristalvatnsins');
    expect(page()).not.toContain('4,04');
    press('Reyna aftur');
    type('Massi Fe(NO₃)₃·9H₂O', '4,04');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(verdict().textContent).toContain(
      'Í hverju móli af Fe(NO₃)₃·9H₂O er eitt mól af Fe(NO₃)₃'
    );
    expect(written('Lausn 1: massi Fe(NO₃)₃·9H₂O')).toBe('4,04');
  });

  it('starts again from the choice of worksheet', () => {
    const done = vi.fn();
    start('a', done);
    ORDER.forEach((id, at) => {
      if (at === PREDICTION.before) predict(outcomeLabel);
      answer('a', id);
      forward(id);
    });
    press('Æfa aftur');

    expect(screen.getByRole('radiogroup', { name: OPENING.pick })).toBeTruthy();
    expect(sheetOption('a').getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sheetOption('b'));
    press('Byrja');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('b', 'molmassi').prompt)).toBeTruthy();
    expect(written('Mólmassi Fe(NO₃)₃·9H₂O')).toBe('·');
    // The acts of the lab are to be done again.
    playTo('b', 'strikid');
    expect(action()!.textContent).toBe(LABS.lausn1.actions[0]);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('has one bar and one way back, and no game header of its own', () => {
    const back = vi.fn();
    render(<Lausnabekkur onBack={back} onComplete={() => {}} />);
    expect(screen.getAllByRole('heading', { name: LAUSNABEKKUR_TITLE })).toHaveLength(1);
    expect(document.querySelector('header')).toBeNull();
    press(/Til baka/);
    expect(back).toHaveBeenCalledTimes(1);
  });
});
