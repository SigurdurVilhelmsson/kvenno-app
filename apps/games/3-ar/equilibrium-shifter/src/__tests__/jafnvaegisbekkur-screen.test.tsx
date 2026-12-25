/**
 * Jafnvægistilraunin, played through the real buttons.
 *
 * `jafnvaegisbekkur.test.ts` holds the numbers, the five glasses and the judging.
 * These hold the screen to the shared standard, as the other lab screens' tests
 * do, and to what this one is for: the two masses are worked out before anything
 * is poured, the solutions are made and mixed before the questions about them
 * open, the colour of each glass is predicted before it is seen and no prediction
 * is counted, a line is on the Mæliblað once it is the group's, and nothing on
 * screen prints an answer the student is about to be asked for.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Jafnvaegisbekkur } from '../components/Jafnvaegisbekkur';
import {
  FACTS,
  JAFNVAEGISBEKKUR_TITLE,
  LABS,
  PICTURE,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  STEPS,
  UNREADABLE,
} from '../data/jafnvaegisbekkur';
import { GLASSES } from '../engine/jafnvaegisbekkur';
import {
  action,
  answer,
  before,
  check,
  COUNT,
  doAct,
  doLab,
  EMPTY,
  filled,
  forward,
  item,
  labelOf,
  lines,
  ORDER,
  page,
  pick,
  picture,
  playFrom,
  playTo,
  predict,
  predictBefore,
  press,
  rackAt,
  rightOf,
  settle,
  shown,
  status,
  type,
  typeRight,
  verdict,
  wrongOf,
} from './playLab';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const start = (onComplete: (correct: number, total: number) => void = () => {}) =>
  render(<Jafnvaegisbekkur onBack={() => {}} onComplete={onComplete} />);

describe('Jafnvægistilraunin on screen', () => {
  it('opens on the first mass, with its numbers beside it and nothing on the Mæliblað', () => {
    start();
    expect(screen.getByRole('heading', { name: JAFNVAEGISBEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('kscn').prompt)).toBeTruthy();
    // Nothing is poured yet: the numbers stand where the tools will.
    expect(action()).toBeNull();
    expect(picture()).toBeNull();
    const facts = screen.getByRole('region', { name: 'Gögn' });
    for (const [name, value] of FACTS.kscn!.rows) {
      expect(within(facts).getByText(name)).toBeTruthy();
      expect(within(facts).getByText(value)).toBeTruthy();
    }
    expect(screen.getByLabelText('Massi KSCN')).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    expect(check().disabled).toBe(true);
    // The answer is not on screen with the question.
    expect(page()).not.toContain(shown('kscn'));
    // The screen's name has focus: the card that opened it went with the menu.
    expect(document.activeElement?.textContent).toBe(JAFNVAEGISBEKKUR_TITLE);
  });

  it('plays through: eight right, twelve steps', () => {
    const done = vi.fn();
    start(done);

    let step = 0;
    for (const id of ORDER) {
      for (const prediction of before(id)) {
        step += 1;
        expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
        expect(screen.getByText(prediction.question)).toBeTruthy();
        predict(prediction);
      }
      step += 1;
      expect(screen.getByText(`${step}/${STEPS}`)).toBeTruthy();
      answer(id);
      expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
      expect(verdict().textContent).toContain(item(id).answer);
      forward(id);
    }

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

    // A mass is written when it is right.
    typeRight(item('kscn'));
    expect(lines()).toEqual(EMPTY);
    press('Athuga');
    expect(lines()).toEqual(filled('kscn'));
    forward('kscn');

    // A wrong first try writes nothing.
    type('Massi saltsins', '4,84');
    press('Athuga');
    expect(lines()).toEqual(filled('kscn'));
    press('Reyna aftur');
    type('Massi saltsins', shown('jarn'));
    press('Athuga');
    expect(lines()).toEqual(filled('kscn', 'jarn'));
    forward('jarn');

    // Making the colourless solution writes nothing: nothing has happened in it.
    answer('jonir');
    expect(lines()).toEqual(filled('kscn', 'jarn'));
    forward('jonir');

    // The colour is written when it comes, the reference glass when the solution is shared out.
    doAct();
    expect(lines()).toEqual(filled('kscn', 'jarn', 'blanda'));
    doAct();
    expect(lines()).toEqual(filled('kscn', 'jarn', 'blanda', 'glas1'));
    pick(rightOf(item('raud')).text);
    press('Athuga');
    forward('raud');

    // A glass is written once its prediction has shown it.
    expect(lines).toThrow();
    predictBefore('q');
    const two = filled('kscn', 'jarn', 'blanda', 'glas1', 'glas2', 'glas3');
    expect(lines()).toEqual(two);
    answer('q');
    expect(lines()).toEqual(two);
    forward('q');

    // The precipitate in the glass kept aside is written when it forms.
    doAct();
    expect(lines()).toEqual(filled('kscn', 'jarn', 'blanda', 'glas1', 'glas2', 'glas3', 'geymt'));
    pick(rightOf(item('fall')).text);
    press('Athuga');
    forward('fall');

    predictBefore('silfur');
    expect(lines()).toEqual(
      filled('kscn', 'jarn', 'blanda', 'glas1', 'glas2', 'glas3', 'geymt', 'glas4')
    );
    answer('silfur');
    forward('silfur');

    predictBefore('vermi');
    expect(lines()).toEqual(RECORD.map((line) => line.value));
  });

  it('writes a mass the student did not find once its answer has been printed', () => {
    start();
    type('Massi KSCN', '19,4');
    press('Athuga');
    press('Reyna aftur');
    expect(lines()).toEqual(EMPTY);
    press('Athuga');
    expect(lines()).toEqual(filled('kscn'));
  });

  it('gives each sum its numbers, and asks the second only when the first is behind', () => {
    start();
    answer('kscn');
    forward('kscn');

    expect(screen.getByText(`2/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('jarn').prompt)).toBeTruthy();
    const facts = screen.getByRole('region', { name: 'Gögn' });
    for (const [name, value] of FACTS.jarn!.rows) {
      expect(within(facts).getByText(name)).toBeTruthy();
      expect(within(facts).getByText(value)).toBeTruthy();
    }
    expect(screen.queryByLabelText('Massi KSCN')).toBeNull();
    expect(screen.getByLabelText('Massi saltsins')).toBeTruthy();
    // Neither the mass asked for nor the dry salt's mass stands beside the question.
    expect(page()).not.toContain(shown('jarn'));
    expect(page()).not.toContain('4,84');
    expect(document.activeElement).not.toBe(document.body);
  });

  it('makes the solution, act by act, before the ions in it are asked about', () => {
    start();
    playTo('jonir');
    const lab = LABS.lausn;
    const stages = [PICTURE.beakerClear, PICTURE.beakerKept];

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(page()).not.toContain(item('jonir').prompt);
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByRole('region', { name: 'Tækin' })).toBeTruthy();
    expect(picture()).toBe(PICTURE.beakerEmpty);
    expect(status()).toBeNull();
    expect(check().disabled).toBe(true);

    lab.actions.forEach((name, at) => {
      settle();
      expect(action()!.textContent).toBe(name);
      fireEvent.click(action()!);
      expect(status()).toBe(lab.status[at + 1]);
      expect(picture()).toBe(stages[at]);
    });

    // The acts are done: the question stands where the last act was, and has focus.
    expect(action()).toBeNull();
    expect(screen.getByText(item('jonir').prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(document.activeElement).not.toBe(document.body);
    expect(check().disabled).toBe(true);
  });

  it('ignores the second tap of a double tap at the bench', () => {
    start();
    playTo('jonir');
    settle();
    fireEvent.click(action()!);
    fireEvent.click(action()!);
    expect(status()).toBe(LABS.lausn.status[1]);
    expect(picture()).toBe(PICTURE.beakerClear);
  });

  it('mixes the two solutions and shares them out before the red ion is asked about', () => {
    start();
    playTo('raud');
    const lab = LABS.blanda;

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(picture()).toBe(PICTURE.beakerKept);
    // The colour is the group's to see: it is not named before the drops go in.
    expect(page()).not.toContain(item('raud').prompt);

    doAct();
    expect(status()).toBe(lab.status[1]);
    expect(picture()).toBe(PICTURE.beakerRed);
    doAct();
    expect(status()).toBe(lab.status[2]);
    // Five glasses, all like the reference.
    expect(picture()).toBe(rackAt(1));
    expect(document.querySelectorAll('[data-glass]')).toHaveLength(GLASSES.length);
    expect(
      new Set(
        [...document.querySelectorAll('[data-glass]')].map((g) => g.getAttribute('data-shade'))
      )
    ).toEqual(new Set([GLASSES[0].after]));
    expect(screen.getByText(item('raud').prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('adds silver to the glass kept aside before the precipitate is asked about', () => {
    start();
    playTo('fall');
    const lab = LABS.geymt;

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(picture()).toBe(PICTURE.keptClear);
    expect(screen.queryByRole('radio')).toBeNull();
    doAct();
    expect(status()).toBe(lab.status[1]);
    expect(picture()).toBe(PICTURE.keptCloudy);
    expect(screen.getByText(item('fall').prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('asks what each glass will show before it shows it, in the worksheet’s order', () => {
    start();
    const asked: string[] = [];
    for (const id of ORDER) {
      for (const prediction of before(id)) {
        const glass = Number(prediction.id.replace('glas', ''));
        asked.push(prediction.id);

        // The question stands alone: no Mæliblað, no Athuga, and the glass as it was.
        expect(screen.getByText(prediction.setup)).toBeTruthy();
        expect(screen.getByText(prediction.question)).toBeTruthy();
        expect(screen.getAllByRole('radio')).toHaveLength(prediction.options.length);
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
        expect(picture()).toBe(rackAt(glass - 1));
        expect(page()).not.toContain(prediction.seen);
        expect(page()).not.toContain(prediction.explanation);

        fireEvent.click(screen.getByRole('radio', { name: labelOf(prediction) }));
        press('Sjá hvað gerist');
        expect(picture()).toBe(rackAt(glass));
        expect(page()).toContain(prediction.seen);
        expect(page()).toContain(prediction.explanation);
        press('Áfram');
      }
      answer(id);
      forward(id);
    }
    expect(asked).toEqual(['glas2', 'glas3', 'glas4', 'glas5']);
  });

  it('stands glass 5 in the water bath, and no other', () => {
    start();
    playTo('silfur');
    expect(document.querySelector('[data-bath]')).toBeNull();
    answer('silfur');
    forward('silfur');
    // The prediction about heating: the glass is already in the water.
    expect(document.querySelector('[data-bath]')?.getAttribute('data-bath')).toBe(
      String(GLASSES.length)
    );
  });

  it('does not count a prediction, right or wrong', () => {
    const done = vi.fn();
    start(done);
    for (const id of ORDER) {
      for (const prediction of before(id)) {
        // The glass is said to stay as it was, which none of the four does.
        predict(prediction, labelOf(prediction, 'eins'));
      }
      answer(id);
      forward(id);
    }
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
  });

  it('shows the glasses a question is about beside it', () => {
    start();
    playTo('q');
    // Q against K is worked out from the quotient, which stands where the glasses did.
    const facts = screen.getByRole('region', { name: 'Gögn' });
    for (const [name, value] of FACTS.q!.rows) {
      expect(within(facts).getByText(name)).toBeTruthy();
      expect(within(facts).getByText(value)).toBeTruthy();
    }
    expect(within(facts).getByText(FACTS.q!.note!)).toBeTruthy();
    answer('q');
    forward('q');
    answer('fall');
    forward('fall');
    predictBefore('silfur');
    expect(screen.getByRole('region', { name: 'Tækin' })).toBeTruthy();
    expect(picture()).toBe(rackAt(4));
    answer('silfur');
    forward('silfur');
    predictBefore('vermi');
    expect(picture()).toBe(rackAt(5));
  });

  it('gives a first wrong choice something to look at, and the answer only after the second', () => {
    start();
    let choices = 0;
    for (const id of ORDER) {
      const entry = item(id);
      predictBefore(id);
      if (!entry.options || entry.options.length === 2) {
        answer(id);
        forward(id);
        continue;
      }
      choices += 1;
      if (entry.lab) doLab(entry);
      const [first, second] = wrongOf(entry);

      pick(first.text);
      press('Athuga');
      expect(within(verdict()).getByText('Rangt')).toBeTruthy();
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
    // The two masses and the two-option question were right; none of the five choices was.
    expect(choices).toBe(5);
    expect(page()).toContain(`3 af ${COUNT} rétt`);
  });

  it('counts a right second choice', () => {
    const done = vi.fn();
    start(done);
    playTo('silfur');
    const entry = item('silfur');
    pick(wrongOf(entry)[1].text);
    press('Athuga');
    press('Reyna aftur');
    pick(rightOf(entry).text);
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    forward('silfur');
    predictBefore('vermi');
    playFrom('vermi');
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('gives the question of two options one try', () => {
    const done = vi.fn();
    start(done);
    playTo('vermi');
    const entry = item('vermi');
    expect(entry.options).toHaveLength(2);

    pick(wrongOf(entry)[0].text);
    press('Athuga');
    // The other option is the answer, so the worked answer is printed at once.
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(entry.answer);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    forward('vermi');

    expect(done).toHaveBeenCalledWith(COUNT - 1, COUNT);
    expect(page()).toContain(`${COUNT - 1} af ${COUNT} rétt`);
  });

  it('counts a right second try, and keeps a typed answer to be corrected', () => {
    const done = vi.fn();
    start(done);
    playTo('jarn');

    // The salt weighed without its crystal water: the hint names the slip, never the grams.
    type('Massi saltsins', '4,84');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('án kristalvatnsins');
    expect(page()).not.toContain(shown('jarn'));
    settle();
    expect(document.activeElement).toBe(verdict());

    press('Reyna aftur');
    const field = screen.getByLabelText('Massi saltsins') as HTMLInputElement;
    expect(field.value).toBe('4,84');
    expect(document.activeElement).not.toBe(document.body);
    type('Massi saltsins', shown('jarn'));
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(verdict().textContent).toContain(item('jarn').answer);
    forward('jarn');

    playFrom('jonir');
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('prints the answer after a second wrong try, and does not count the item', () => {
    const done = vi.fn();
    start(done);

    // The volume left in mL, twice.
    type('Massi KSCN', '19,4');
    press('Athuga');
    expect(verdict().textContent).toContain('Rúmmálið var notað í mL');
    expect(verdict().textContent).not.toContain(item('kscn').answer);
    expect(page()).not.toContain(`${shown('kscn')} g`);
    press('Reyna aftur');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(item('kscn').answer);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    forward('kscn');

    playFrom('jarn');
    expect(done).toHaveBeenCalledWith(COUNT - 1, COUNT);
    expect(page()).toContain(`${COUNT - 1} af ${COUNT} rétt`);
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start();
    type('Massi KSCN', '19,4');
    press('Athuga');
    press('Reyna aftur');

    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('Massi KSCN'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    settle();
    fireEvent.keyDown(screen.getByLabelText('Massi KSCN'), { key: 'Enter' });
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for a number it cannot mark', () => {
    start();

    type('Massi KSCN', 'abc');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain(UNREADABLE);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    // 0,02 is the grams rounded too far to tell from a wrong method.
    type('Massi KSCN', '0,02');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('tveimur markverðum stöfum');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();
    expect(lines()).toEqual(EMPTY);

    // The first try is still to come.
    type('Massi KSCN', '0,00194');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(verdict().textContent).toContain('komman er ekki á réttum stað');
    expect(page()).not.toContain(`${shown('kscn')} g`);
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('takes a mass written to one figure more or less', () => {
    start();
    type('Massi KSCN', '0,0194');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    forward('kscn');
    type('Massi saltsins', '8,1');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
  });

  it('starts again with nothing on the Mæliblað, the labs undone and every prediction to make', () => {
    const done = vi.fn();
    start(done);
    playFrom(ORDER[0]);
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
    // The result's heading has focus, not <body>.
    expect(document.activeElement).not.toBe(document.body);

    press('Æfa aftur');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    expect((screen.getByLabelText('Massi KSCN') as HTMLInputElement).value).toBe('');

    for (const id of ORDER) {
      for (const prediction of before(id)) {
        expect(screen.getByText(prediction.question)).toBeTruthy();
        predict(prediction);
      }
      if (item(id).lab) expect(action()!.textContent).toBe(LABS[item(id).lab!].actions[0]);
      answer(id);
      forward(id);
    }
    expect(done).toHaveBeenCalledTimes(2);
    expect(done).toHaveBeenLastCalledWith(COUNT, COUNT);
  });

  it('has one bar and one way back, and no game header of its own', () => {
    const back = vi.fn();
    render(<Jafnvaegisbekkur onBack={back} onComplete={() => {}} />);
    expect(screen.getAllByRole('heading', { name: JAFNVAEGISBEKKUR_TITLE })).toHaveLength(1);
    expect(document.querySelector('header')).toBeNull();
    press(/Til baka/);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('prints every number with a comma', () => {
    start();
    for (const id of ORDER) {
      for (const prediction of before(id)) {
        expect(page(), prediction.id).not.toMatch(/\d\.\d/);
        predict(prediction);
      }
      answer(id);
      expect(page(), id).not.toMatch(/\d\.\d/);
      forward(id);
    }
    expect(page()).not.toMatch(/\d\.\d/);
  });
});
