/**
 * Ediksýrutilraunin, played through the real buttons.
 *
 * `ediksyrubekkur.test.ts` holds the numbers and `ediksyrubekkur-run.test.ts` the run and
 * the marking. These hold the screen to the shared standard, as the other lab screens'
 * tests do, and to what this one is for: each solution is made or measured before the
 * question about it opens, a reading is on the Mæliblað once the group has taken it and a
 * sum once it is right, the curve is drawn only as far as the group has measured, how flat
 * it stays is predicted before it is seen and the prediction is not counted, and nothing
 * on screen prints an answer the student is about to be asked for.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { powersText } from '@shared/components';

import { Ediksyrubekkur } from '../components/Ediksyrubekkur';
import {
  CURVE_TO,
  curveLabel,
  curveUpTo,
  EDIKSYRUBEKKUR_TITLE,
  FACTS,
  LABS,
  PICTURE,
  PREDICTIONS,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHOWN,
  STEPS,
  STRIP,
  STRIPS,
  UNREADABLE,
  type ItemId,
} from '../data/ediksyrubekkur';
import {
  action,
  answer,
  before,
  check,
  COUNT,
  doAct,
  doLab,
  EMPTY,
  entryAlert,
  field,
  fieldOf,
  filled,
  forward,
  hasVerdict,
  item,
  labelOf,
  lines,
  ORDER,
  page,
  pick,
  pictures,
  playFrom,
  playTo,
  predict,
  predictBefore,
  press,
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
  render(<Ediksyrubekkur onBack={() => {}} onComplete={onComplete} />);

const BALANCE_EMPTY = 'Vog. Ekkert er á henni enn.';
const BALANCE_WEIGHED = `Vog. Skjárinn sýnir ${SHOWN.weighedGrams.text} g.`;
const label = (id: ItemId) => fieldOf(id).label;
/** How many readings the curve on screen is drawn through. */
const drawn = () => Number(document.querySelector('[data-curve]')?.getAttribute('data-curve'));
const marked = () => document.querySelector('[data-curve-mark]') !== null;
const strip = () => document.querySelector('[data-reading-strip]');
const stripCells = () => [...(strip()?.querySelectorAll('td') ?? [])].map((c) => c.textContent);
const points = (upTo: number) => curveUpTo(upTo).length;
/**
 * Every piece of text on screen, each by itself: a sentence that ends on a number stands
 * right before the chart's axis numbers, and joined the two would read as a decimal point.
 */
function pieces(): string[] {
  const out: string[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) out.push(walker.currentNode.textContent ?? '');
  return out;
}
const dotted = () => pieces().filter((piece) => /\d\.\d/.test(piece));

describe('Ediksýrutilraunin on screen', () => {
  it('opens on the mass of NaOH, with its numbers beside it and nothing on the Mæliblað', () => {
    start();
    expect(screen.getByRole('heading', { name: EDIKSYRUBEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('naoh').prompt)).toBeTruthy();
    // Nothing is weighed yet: the numbers stand where the tools will.
    expect(action()).toBeNull();
    expect(pictures()).toEqual([]);
    const facts = screen.getByRole('region', { name: 'Gögn' });
    for (const [name, value] of FACTS.naoh!.rows) {
      expect(within(facts).getByText(name)).toBeTruthy();
      expect(within(facts).getByText(value)).toBeTruthy();
    }
    expect(field(label('naoh'))).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    expect(check().disabled).toBe(true);
    // The answer is not on screen with the question.
    expect(page()).not.toContain(`${shown('naoh')} g`);
    // The screen's name has focus: the card that opened it went with the menu.
    expect(document.activeElement?.textContent).toBe(EDIKSYRUBEKKUR_TITLE);
  });

  it('plays through: eleven right, twelve steps', () => {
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
      expect(verdict().textContent).toContain(powersText(item(id).answer));
      forward(id);
    }

    expect(step).toBe(STEPS);
    expect(COUNT).toBe(11);
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
    expect(page()).toContain(RESULT_NOTE);
    expect(page()).toContain(RESULT_LINE);
    expect(page()).toContain(RESULT_REST);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('writes a reading on the Mæliblað when it is taken, and a sum when it is right', () => {
    start();
    expect(lines()).toEqual(EMPTY);

    // A sum is written when it is right.
    typeRight(item('naoh'));
    expect(lines()).toEqual(EMPTY);
    press('Athuga');
    expect(lines()).toEqual(filled('tharf'));
    forward('naoh');

    // What the balance shows is written when the NaOH is on it; filling the flask adds nothing.
    doAct();
    expect(lines()).toEqual(filled('tharf', 'vigtad'));
    doAct();
    expect(lines()).toEqual(filled('tharf', 'vigtad'));
    // A wrong first try writes nothing.
    type(label('styrkur'), '4,08');
    press('Athuga');
    expect(lines()).toEqual(filled('tharf', 'vigtad'));
    press('Reyna aftur');
    type(label('styrkur'), shown('styrkur'));
    press('Athuga');
    const made = filled('tharf', 'vigtad', 'styrkur');
    expect(lines()).toEqual(made);
    forward('styrkur');

    // The búretta is read when it is filled and again when the colour holds.
    doAct();
    expect(lines()).toEqual(filled('tharf', 'vigtad', 'styrkur', 'byrjun'));
    doAct();
    expect(lines()).toEqual(filled('tharf', 'vigtad', 'styrkur', 'byrjun'));
    doAct();
    const read = filled('tharf', 'vigtad', 'styrkur', 'byrjun', 'lok');
    expect(lines()).toEqual(read);
    typeRight(item('notad'));
    press('Athuga');
    expect(lines()).toEqual(filled('tharf', 'vigtad', 'styrkur', 'byrjun', 'lok', 'notad'));
    forward('notad');

    answer('syra1');
    const first = filled('tharf', 'vigtad', 'styrkur', 'byrjun', 'lok', 'notad', 'syra1');
    expect(lines()).toEqual(first);
    forward('syra1');

    // The pH before any NaOH is written when the meter is in the solution.
    doAct();
    expect(lines()).toEqual(first);
    doAct();
    const metered = [...first];
    metered[RECORD.findIndex((line) => line.key === 'upphaf')] = SHOWN.startPH.text;
    expect(lines()).toEqual(metered);
    pick(rightOf(item('upphaf')).text);
    press('Athuga');
    expect(lines()).toEqual(metered);
    forward('upphaf');

    // A prediction has no Mæliblað, and measuring the curve writes no line of it.
    expect(lines).toThrow();
    predictBefore('jafngildi');
    expect(lines()).toEqual(metered);
    doLab(item('jafngildi'));
    expect(lines()).toEqual(metered);
    typeRight(item('jafngildi'));
    press('Athuga');
    expect(lines().filter((line) => line !== '·')).toHaveLength(9);
    forward('jafngildi');

    answer('syra2');
    forward('syra2');
    answer('fravik');
    expect(lines().filter((line) => line !== '·')).toHaveLength(11);
    forward('fravik');
    // Where pH = pKₐ is a choice, and writes nothing.
    answer('halft');
    expect(lines().filter((line) => line !== '·')).toHaveLength(11);
    forward('halft');
    answer('pka');
    expect(lines()).toEqual(RECORD.map((line) => line.value));
  });

  it('writes a sum the student did not find once its answer has been printed', () => {
    start();
    type(label('naoh'), '4');
    press('Athuga');
    press('Reyna aftur');
    expect(lines()).toEqual(EMPTY);
    press('Athuga');
    expect(lines()).toEqual(filled('tharf'));
  });

  it('weighs the NaOH and fills the flask before its strength is asked', () => {
    start();
    playTo('styrkur');
    const lab = LABS.lausn;

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(page()).not.toContain(item('styrkur').prompt);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('region', { name: 'Tækin' })).toBeTruthy();
    expect(pictures()).toEqual([BALANCE_EMPTY, PICTURE.flaskEmpty]);
    expect(status()).toBeNull();
    expect(check().disabled).toBe(true);
    // What the balance will show is not said before the NaOH is on it.
    expect(page()).not.toContain(`${SHOWN.weighedGrams.text} g`);

    settle();
    expect(action()!.textContent).toBe(lab.actions[0]);
    fireEvent.click(action()!);
    expect(status()).toBe(lab.status[1]);
    expect(pictures()).toEqual([BALANCE_WEIGHED, PICTURE.flaskEmpty]);

    settle();
    expect(action()!.textContent).toBe(lab.actions[1]);
    fireEvent.click(action()!);
    expect(status()).toBe(lab.status[2]);

    // The acts are done: the numbers of the sum stand where the tools were.
    expect(action()).toBeNull();
    expect(pictures()).toEqual([]);
    const facts = screen.getByRole('region', { name: 'Gögn' });
    for (const [name, value] of FACTS.styrkur!.rows) {
      expect(within(facts).getByText(name)).toBeTruthy();
      expect(within(facts).getByText(value)).toBeTruthy();
    }
    expect(screen.getByText(item('styrkur').prompt)).toBeTruthy();
    expect(field(label('styrkur'))).toBeTruthy();
    expect(document.activeElement).not.toBe(document.body);
    expect(page()).not.toContain(`${shown('styrkur')} M`);
  });

  it('ignores the second tap of a double tap at the tools', () => {
    start();
    playTo('styrkur');
    settle();
    fireEvent.click(action()!);
    fireEvent.click(action()!);
    expect(status()).toBe(LABS.lausn.status[1]);
    expect(action()!.textContent).toBe(LABS.lausn.actions[1]);
    expect(lines()).toEqual(filled('tharf', 'vigtad'));
  });

  it('titrates with the litvísir, act by act, before the volume used is asked', () => {
    start();
    playTo('notad');
    const lab = LABS.litvisir;
    const stages = [PICTURE.buretteFilled, PICTURE.buretteSample, PICTURE.burettePink];
    const named = ['filled', 'sample', 'pink'];

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Tækin' })).toBeTruthy();
    expect(pictures()).toEqual([PICTURE.buretteEmpty]);
    expect(document.querySelector('[data-titration]')?.getAttribute('data-titration')).toBe(
      'empty'
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    // Neither reading is on screen before the búretta is read.
    expect(page()).not.toContain(`${SHOWN.start.text} mL`);
    expect(page()).not.toContain(`${SHOWN.end.text} mL`);

    lab.actions.forEach((name, at) => {
      settle();
      expect(action()!.textContent).toBe(name);
      fireEvent.click(action()!);
      expect(status()).toBe(lab.status[at + 1]);
      expect(pictures()).toEqual([stages[at]]);
      expect(document.querySelector('[data-titration]')?.getAttribute('data-titration')).toBe(
        named[at]
      );
    });
    // The sample turns only at the last drop.
    expect(document.querySelector('[data-flask-liquid]')?.getAttribute('data-flask-liquid')).toBe(
      'turned'
    );

    // The tools stay as the group left them, and the question stands beside them.
    expect(action()).toBeNull();
    expect(screen.getByRole('region', { name: 'Tækin' })).toBeTruthy();
    expect(screen.getByText(item('notad').prompt)).toBeTruthy();
    expect(field(label('notad'))).toBeTruthy();
    expect(page()).not.toContain(`${shown('notad')} mL`);
  });

  it('puts the pH-mælir in a new sample before the start of the curve is asked about', () => {
    start();
    playTo('upphaf');
    const lab = LABS.byrja;

    expect(screen.getByText(lab.task)).toBeTruthy();
    expect(pictures()).toEqual([PICTURE.meterEmpty]);
    expect(screen.queryByRole('radio')).toBeNull();
    doAct();
    expect(status()).toBe(lab.status[1]);
    expect(pictures()).toEqual([PICTURE.meterSample]);
    expect(document.querySelector('[data-meter-shown]')).toBeNull();
    doAct();
    expect(status()).toBe(lab.status[2]);
    expect(pictures()).toEqual([PICTURE.meterReading]);
    expect(document.querySelector('[data-meter-shown]')?.textContent).toBe(SHOWN.startPH.text);

    expect(screen.getByText(item('upphaf').prompt)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(check().disabled).toBe(true);
  });

  it('asks how flat the curve stays before it is drawn', () => {
    start();
    playTo('upphaf');
    answer('upphaf');
    forward('upphaf');
    const [prediction] = PREDICTIONS;

    // The question stands alone: no Mæliblað, no Athuga, and only the first two additions.
    expect(screen.getByText(prediction.setup)).toBeTruthy();
    expect(screen.getByText(prediction.question)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(prediction.options.length);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(pictures()).toEqual([curveLabel(CURVE_TO.first)]);
    expect(drawn()).toBe(3);
    expect(page()).not.toContain(prediction.seen);
    expect(page()).not.toContain(prediction.explanation);

    fireEvent.click(screen.getByRole('radio', { name: labelOf(prediction) }));
    press('Sjá hvað gerist');
    expect(pictures()).toEqual([curveLabel(CURVE_TO.flat)]);
    expect(drawn()).toBe(points(CURVE_TO.flat));
    expect(page()).toContain(prediction.seen);
    expect(page()).toContain(prediction.explanation);
    press('Áfram');

    // The second titration takes up where the prediction left the curve.
    expect(screen.getByText(LABS.titra.task)).toBeTruthy();
    expect(drawn()).toBe(points(CURVE_TO.flat));
  });

  it('does not count the prediction, right or wrong', () => {
    const done = vi.fn();
    start(done);
    for (const id of ORDER) {
      for (const prediction of before(id)) {
        expect(prediction.outcome).not.toBe('yfir');
        predict(prediction, labelOf(prediction, 'yfir'));
      }
      answer(id);
      forward(id);
    }
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
  });

  it('draws the curve only as far as the group has measured', () => {
    start();
    playTo('jafngildi');
    const lab = LABS.titra;

    expect(screen.getByRole('region', { name: 'Gögn' })).toBeTruthy();
    expect(drawn()).toBe(points(CURVE_TO.flat));
    expect(strip()).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();

    doAct();
    expect(status()).toBe(lab.status[1]);
    expect(drawn()).toBe(points(CURVE_TO.jump));
    expect(pictures()).toEqual([curveLabel(CURVE_TO.jump)]);
    expect(strip()).toBeNull();

    doAct();
    expect(status()).toBe(lab.status[2]);
    expect(drawn()).toBe(points(CURVE_TO.all));
    expect(pictures()).toEqual([curveLabel(CURVE_TO.all)]);
    // The whole curve, with the rows of the group's table around the jump under it.
    expect(within(strip() as HTMLElement).getByText(STRIP.caption)).toBeTruthy();
    expect(stripCells()).toHaveLength(2 * STRIPS.jafngildi.length);
    expect(stripCells()).toContain('21,0');
    expect(stripCells()).toContain('21,5');
    expect(marked()).toBe(false);
    expect(screen.getByText(item('jafngildi').prompt)).toBeTruthy();
    expect(field(label('jafngildi'))).toBeTruthy();
    // The volume is the student's to read: it is in no row and no sentence.
    expect(page()).not.toContain(shown('jafngildi'));
  });

  it('shows each later question the curve it reads, and marks only a volume already found', () => {
    start();
    playTo('syra2');
    // The two sums and the percentage are worked from numbers, not read off the curve.
    for (const id of ['syra2', 'fravik'] as const) {
      expect(document.querySelector('[data-curve]')).toBeNull();
      const facts = screen.getByRole('region', { name: 'Gögn' });
      for (const [name, value] of FACTS[id]!.rows) {
        expect(within(facts).getByText(name)).toBeTruthy();
        expect(within(facts).getByText(value)).toBeTruthy();
      }
      answer(id);
      forward(id);
    }

    // Where pH = pKₐ: the whole curve and nothing pointing at the place.
    expect(drawn()).toBe(points(CURVE_TO.all));
    expect(marked()).toBe(false);
    expect(strip()).toBeNull();
    expect(page()).not.toContain(`${SHOWN.half.text} mL`);
    answer('halft');
    expect(verdict().textContent).toContain(`${SHOWN.half.text} mL`);
    forward('halft');

    // The pH there: a line at the half-way volume, and the rows either side of it.
    expect(marked()).toBe(true);
    expect(stripCells()).toHaveLength(2 * STRIPS.pka.length);
    expect(stripCells()).toContain('4,69');
    expect(stripCells()).toContain('4,77');
    expect(stripCells()).not.toContain(shown('pka'));
    expect(page()).not.toContain(shown('pka'));
    answer('pka');
    forward('pka');

    // Why the jafngildispunktur is basic: a line at the volume the student read off.
    expect(marked()).toBe(true);
    expect(strip()).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('takes a value read anywhere between the two readings, and records the middle', () => {
    start();
    playTo('jafngildi');
    doLab(item('jafngildi'));
    type(label('jafngildi'), '21,4');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(lines()[RECORD.findIndex((line) => line.key === 'jafngildi')]).toBe(
      SHOWN.equivalence.text
    );
    forward('jafngildi');
    answer('syra2');
    forward('syra2');
    answer('fravik');
    forward('fravik');
    answer('halft');
    forward('halft');
    type(label('pka'), '4,7');
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(lines()[RECORD.findIndex((line) => line.key === 'pka')]).toBe(SHOWN.pKa.text);
  });

  it('gives a first wrong choice something to look at, and the answer only after the second', () => {
    start();
    let choices = 0;
    for (const id of ORDER) {
      const entry = item(id);
      predictBefore(id);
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
      expect(within(verdict()).getByText('Rangt')).toBeTruthy();
      expect(verdict().textContent).toContain(first.look);
      expect(verdict().textContent).not.toContain(powersText(entry.answer));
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
      expect(verdict().textContent).toContain(powersText(entry.answer));
      expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      forward(id);
    }
    // The eight numbers were right; none of the three choices was.
    expect(choices).toBe(3);
    expect(page()).toContain(`${COUNT - 3} af ${COUNT} rétt`);
  });

  it('counts a right second choice', () => {
    const done = vi.fn();
    start(done);
    playTo('halft');
    const entry = item('halft');
    pick(wrongOf(entry)[1].text);
    press('Athuga');
    press('Reyna aftur');
    pick(rightOf(entry).text);
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    forward('halft');
    playFrom('pka');
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('names a slip without giving the number, and keeps the typed answer to be corrected', () => {
    const done = vi.fn();
    start(done);
    playTo('styrkur');
    doLab(item('styrkur'));

    // The mass on the balance typed for the concentration: the same digits, another quantity.
    type(label('styrkur'), SHOWN.weighedGrams.text);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('massinn á voginni');
    expect(verdict().textContent).not.toContain(item('styrkur').answer);
    expect(page()).not.toContain(`${shown('styrkur')} M`);
    settle();
    expect(document.activeElement).toBe(verdict());

    press('Reyna aftur');
    expect(field(label('styrkur')).value).toBe(SHOWN.weighedGrams.text);
    expect(document.activeElement).not.toBe(document.body);
    type(label('styrkur'), shown('styrkur'));
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(verdict().textContent).toContain(item('styrkur').answer);
    forward('styrkur');

    // A right second try counts.
    playFrom('notad');
    expect(done).toHaveBeenCalledWith(COUNT, COUNT);
  });

  it('tells the two titrations apart when the first one’s value is typed for the second', () => {
    start();
    playTo('syra2');
    type(label('syra2'), shown('syra1'));
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('fyrri títruninni');
    expect(verdict().textContent).not.toContain(shown('syra2'));
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('prints the answer after a second wrong try, and does not count the item', () => {
    const done = vi.fn();
    start(done);

    // The mass for a whole litre, twice.
    type(label('naoh'), '4');
    press('Athuga');
    expect(verdict().textContent).toContain('heilum lítra');
    expect(verdict().textContent).not.toContain(item('naoh').answer);
    expect(page()).not.toContain(`${shown('naoh')} g`);
    press('Reyna aftur');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(item('naoh').answer);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    forward('naoh');

    playFrom('styrkur');
    expect(done).toHaveBeenCalledWith(COUNT - 1, COUNT);
    expect(page()).toContain(`${COUNT - 1} af ${COUNT} rétt`);
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start();
    type(label('naoh'), '4');
    press('Athuga');
    press('Reyna aftur');

    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(field(label('naoh')), { key: 'Enter' });
    expect(hasVerdict()).toBe(false);
    expect(check()).toBeTruthy();

    settle();
    fireEvent.keyDown(field(label('naoh')), { key: 'Enter' });
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for a number it cannot mark', () => {
    start();

    type(label('naoh'), 'abc');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain(UNREADABLE);
    expect(entryAlert()).toContain(UNREADABLE);
    expect(hasVerdict()).toBe(false);
    expect(lines()).toEqual(EMPTY);

    type(label('naoh'), shown('naoh'));
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    forward('naoh');
    playFrom('styrkur');
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
  });

  it('asks for the third figure of the acid’s concentration before it marks it', () => {
    start();
    playTo('syra1');

    // 0,087 M is either titration's value, or neither: it is not marked.
    type(label('syra1'), '0,087');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('þremur markverðum stöfum');
    expect(hasVerdict()).toBe(false);
    expect(check()).toBeTruthy();
    expect(lines()).toEqual(filled('tharf', 'vigtad', 'styrkur', 'byrjun', 'lok', 'notad'));

    // The first try is still to come.
    type(label('syra1'), '0,0854');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(verdict().textContent).toContain('Nákvæmur styrkur');
    expect(page()).not.toContain(`${shown('syra1')} M`);
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('asks for the búretta’s second decimal, and takes the volume once it has it', () => {
    start();
    playTo('notad');
    doLab(item('notad'));
    type(label('notad'), '21,4');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('tveimur aukastöfum');
    expect(hasVerdict()).toBe(false);
    type(label('notad'), shown('notad'));
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
  });

  it('starts again with nothing on the Mæliblað, the tools unused and the prediction to make', () => {
    const done = vi.fn();
    start(done);
    playFrom(ORDER[0]);
    expect(page()).toContain(`${COUNT} af ${COUNT} rétt`);
    // The result's heading has focus, not <body>.
    expect(document.activeElement).not.toBe(document.body);

    press('Æfa aftur');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(lines()).toEqual(EMPTY);
    expect(field(label('naoh')).value).toBe('');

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
    render(<Ediksyrubekkur onBack={back} onComplete={() => {}} />);
    expect(screen.getAllByRole('heading', { name: EDIKSYRUBEKKUR_TITLE })).toHaveLength(1);
    expect(document.querySelector('header')).toBeNull();
    press(/Til baka/);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('prints every number with a comma', () => {
    start();
    for (const id of ORDER) {
      for (const prediction of before(id)) {
        expect(dotted(), prediction.id).toEqual([]);
        fireEvent.click(screen.getByRole('radio', { name: labelOf(prediction) }));
        press('Sjá hvað gerist');
        expect(dotted(), prediction.id).toEqual([]);
        press('Áfram');
      }
      answer(id);
      expect(pieces().length, id).toBeGreaterThan(20);
      expect(dotted(), id).toEqual([]);
      forward(id);
    }
    expect(dotted()).toEqual([]);
  });
});
