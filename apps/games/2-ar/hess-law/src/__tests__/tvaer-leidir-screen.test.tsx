/**
 * Tvær leiðir, played through the real buttons.
 *
 * The data tests hold the numbers. These hold the screen to the shared
 * standard, as Varmatilraunin's do, and to what this bench is for: hvarf 1
 * stands on the Mæliblað from the start, the value the law gives for hvarf 3 is
 * asked before hvarf 3 is measured, and nothing prints a number the student is
 * about to be asked for.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TVAER_LEIDIR_TITLE, TvaerLeidir } from '../components/TvaerLeidir';
import {
  ACID_MASS,
  BEAKER,
  BENCH_ITEMS,
  FIRST,
  PREDICTIONS,
  comparisonText,
  deltaHText,
  deltaT,
  endTemp,
  firstDeltaHText,
  hessSumText,
  liquidMass,
  qTotal,
  runById,
  solutionMass,
  type Run,
} from '../data/tvaer-leidir';
import { degrees, grams, joules } from '../data/varmabekkur';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const run2 = runById('hvarf2');
const run3 = runById('hvarf3');
const STEPS = BENCH_ITEMS.length + PREDICTIONS.length;

/** Past the 400 ms in which Næsta, Áfram and a lab action ignore a second press. */
const settle = () => act(() => vi.advanceTimersByTime(450));

const press = (name: string | RegExp) => {
  settle();
  fireEvent.click(screen.getByRole('button', { name }));
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const record = (caption: string) => screen.getByRole('table', { name: caption });
/** A row by its heading, whole: "Hvarf 1" is not "Hvarf 1 + hvarf 2". */
const row = (caption: string, heading: string) =>
  within(record(caption))
    .getAllByRole('row')
    .find((entry) => within(entry).queryByRole('rowheader')?.textContent === heading)!;
const page = () => document.body.textContent ?? '';
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });

const predict = (option: string) => {
  fireEvent.click(screen.getByRole('radio', { name: option }));
  press('Sjá hvað gerist');
  press('Áfram');
};

const action = () => document.querySelector('[data-lab-action]') as HTMLElement;
const measure = () => {
  for (let step = 0; step < 3; step++) {
    settle();
    fireEvent.click(action());
  }
};

const start = () => render(<TvaerLeidir onBack={() => {}} onComplete={() => {}} />);

/** The masses of a run, right at the first try. */
function weigh(run: Run) {
  measure();
  type('Massi lausnar', grams(solutionMass(run)));
  press('Athuga');
  press('Næsta');
}

/** The three items of a run, every one right at the first try. */
function playRun(run: Run, prediction: string) {
  weigh(run);
  predict(prediction);
  type('Lokahiti', degrees(endTemp(run)));
  type('ΔT', degrees(deltaT(run)));
  press('Athuga');
  press('Næsta');
  type('q(heild)', joules(qTotal(run)));
  type('ΔH', deltaHText(run));
  press('Athuga');
  press('Næsta');
}

describe('Tvær leiðir on screen', () => {
  it('opens with hvarf 1 on the Mæliblað and nothing measured for hvarf 2', () => {
    start();

    expect(screen.getByRole('heading', { name: TVAER_LEIDIR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.queryByLabelText('Massi lausnar')).toBeNull();
    expect(action().textContent).toBe('Vigta bikarglasið með NaOH-lausninni');

    const first = row('Mæliblað', 'Hvarf 1').textContent ?? '';
    for (const value of [BEAKER, grams(FIRST.solutionMass), degrees(FIRST.deltaT)]) {
      expect(first).toContain(value);
    }
    expect(row('Úrvinnsla', 'Hvarf 1').textContent).toContain(firstDeltaHText());
    // No reading of hvarf 2 is printed before it is taken.
    expect(page()).not.toContain(run2.liquid);
    expect(page()).not.toContain(ACID_MASS);
    expect(row('Mæliblað', 'Hvarf 2').textContent).not.toContain(BEAKER);
  });

  it('takes the three measurements of each run in order', () => {
    start();

    const labels: string[] = [];
    for (let step = 0; step < 3; step++) {
      settle();
      labels.push(action().textContent ?? '');
      fireEvent.click(action());
    }
    expect(labels).toEqual([
      'Vigta bikarglasið með NaOH-lausninni',
      'Vigta saltsýruna',
      'Mæla hitastig lausnarinnar',
    ]);
    expect(screen.getByRole('img', { name: `Vog. Skjárinn sýnir ${run2.liquid} g.` })).toBeTruthy();
    expect(screen.getByRole('img', { name: `Vog. Skjárinn sýnir ${ACID_MASS} g.` })).toBeTruthy();

    // What was read off the tools is on the Mæliblað; what is to be worked out is not.
    const cells = row('Mæliblað', 'Hvarf 2').textContent ?? '';
    expect(cells).toContain(BEAKER);
    expect(cells).toContain(run2.startTemp);
    expect(cells).not.toContain(grams(solutionMass(run2)));
    expect(screen.getByLabelText('Massi lausnar')).toBeTruthy();
  });

  it('a lab action ignores the second press of a double tap', () => {
    start();
    settle();
    fireEvent.click(action());
    // The next action is on screen at once; pressed within 400 ms it does nothing.
    fireEvent.click(action());
    expect(action().textContent).toBe('Vigta saltsýruna');
  });

  it('keeps focus on the lab action from one act to the next, then moves it to the field', () => {
    start();

    for (let step = 0; step < 2; step++) {
      settle();
      action().focus();
      fireEvent.click(action());
      // The same button, renamed: a keyboard user presses on without finding it again.
      expect(document.activeElement).toBe(action());
    }
    settle();
    action().focus();
    fireEvent.click(action());
    // The button is gone. Focus is on the group that holds the field, never on <body>.
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.contains(screen.getByLabelText('Massi lausnar'))).toBe(true);
  });

  it('a first wrong try gets a hint without the answer, and a right second try counts', () => {
    start();

    measure();
    // The NaOH solution alone, without the acid.
    type('Massi lausnar', grams(liquidMass(run2)));
    press('Athuga');

    expect(verdict().textContent).toContain('Rangt');
    expect(verdict().textContent).toContain('Saltsýran er líka hluti af lausninni');
    expect(verdict().textContent).not.toContain(grams(solutionMass(run2)));
    expect(row('Mæliblað', 'Hvarf 2').textContent).not.toContain(grams(solutionMass(run2)));
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    press('Reyna aftur');
    type('Massi lausnar', grams(solutionMass(run2)));
    press('Athuga');
    expect(verdict().textContent).toContain('Rétt!');
    expect(row('Mæliblað', 'Hvarf 2').textContent).toContain(grams(solutionMass(run2)));
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for an entry that is not a number', () => {
    start();

    measure();
    type('Massi lausnar', 'abc');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('Ég gat ekki lesið töluna');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    // Typing takes the line away, and the first try is still to come.
    type('Massi lausnar', grams(liquidMass(run2)));
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(verdict().textContent).toContain('Rangt');
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start();

    measure();
    type('Massi lausnar', '1');
    press('Athuga');
    press('Reyna aftur');
    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('Massi lausnar'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    settle();
    fireEvent.keyDown(screen.getByLabelText('Massi lausnar'), { key: 'Enter' });
    expect(verdict().textContent).toContain('Rangt');
  });

  it('a second wrong try prints the worked answer and fills the Mæliblað', () => {
    start();

    measure();
    type('Massi lausnar', '1');
    press('Athuga');
    press('Reyna aftur');
    type('Massi lausnar', '2');
    press('Athuga');

    expect(verdict().textContent).toContain('Rangt');
    expect(verdict().textContent).toContain(grams(solutionMass(run2)));
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(row('Mæliblað', 'Hvarf 2').textContent).toContain(grams(solutionMass(run2)));
  });

  it('asks what mixing does before any reading is shown, and never counts it', () => {
    start();
    weigh(run2);

    expect(screen.getByRole('radio', { name: 'Það hækkar' })).toBeTruthy();
    expect(document.querySelector('[data-readings]')).toBeNull();
    expect(page()).not.toContain(degrees(endTemp(run2)));
    expect(screen.getByText(`2/${STEPS}`)).toBeTruthy();

    // A wrong prediction is answered, not marked.
    fireEvent.click(screen.getByRole('radio', { name: 'Það lækkar' }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    expect(screen.queryByText('Rangt')).toBeNull();
    // Before and after, with more in the beaker after and no reading on either.
    const volumes = [...document.querySelectorAll('[data-before-after] [data-beaker]')].map(
      (beaker) => Number(beaker.getAttribute('data-millilitres'))
    );
    expect(volumes).toHaveLength(2);
    expect(volumes[1]).toBeGreaterThan(volumes[0]);
    expect(page()).not.toContain(degrees(endTemp(run2)));
    press('Áfram');

    expect(document.querySelector('[data-readings]')).not.toBeNull();
    expect(screen.getByText(`3/${STEPS}`)).toBeTruthy();
    expect(screen.getByLabelText('Lokahiti')).toBeTruthy();
  });

  it('asks what the law gives for hvarf 3 before hvarf 3 is measured', () => {
    start();
    playRun(run2, 'Það hækkar');

    // The two measured steps are given; the third value and the sum are not.
    expect(screen.getByLabelText('ΔH₃')).toBeTruthy();
    // The list names the three reactions; the picture under it prints their ΔH, once.
    const equations = document.querySelector('[data-equations]')?.textContent ?? '';
    for (const n of [1, 2, 3]) expect(equations).toContain(`Hvarf ${n}`);
    expect(equations).not.toContain('ΔH');
    const picture = document.querySelector('[data-route-diagram]')?.textContent ?? '';
    expect(picture).toContain(`ΔH₁ = ${firstDeltaHText()}`);
    expect(picture).toContain(`ΔH₂ = ${deltaHText(run2)}`);
    expect(picture).toContain('ΔH₃ = ?');
    expect(
      screen.getByRole('img', { name: /Leið B er í einu skrefi: hvarf 3, ΔH₃ er ómælt/ })
    ).toBeTruthy();
    expect(page()).not.toContain(hessSumText());
    expect(page()).not.toContain(deltaHText(run3));

    // The two values subtracted: named, and the sum still not printed.
    type('ΔH₃', '13,0');
    press('Athuga');
    expect(verdict().textContent).toContain('mismunurinn');
    expect(page()).not.toContain(hessSumText());

    press('Reyna aftur');
    type('ΔH₃', hessSumText());
    press('Athuga');
    expect(verdict().textContent).toContain('Rétt!');
    expect(verdict().textContent).toContain('styttist OH⁻ út');
    const sum = row('Úrvinnsla', 'Hvarf 1 + hvarf 2').textContent ?? '';
    expect(sum).toContain(hessSumText());
    expect(sum).toContain(joules(FIRST.qTotal + qTotal(run2)));
    // Hvarf 3 itself is still to be measured.
    expect(page()).not.toContain(deltaHText(run3));
  });

  it('shows that hvarf 3 warms less than the two steps together, without its reading', () => {
    start();
    playRun(run2, 'Það hækkar');
    type('ΔH₃', hessSumText());
    press('Athuga');
    press('Næsta');
    weigh(run3);

    fireEvent.click(screen.getByRole('radio', { name: 'Um 14,9 °C, summuna' }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    const bar = document.querySelector('[data-warming-bars] [data-direct-bar]') as HTMLElement;
    expect(Number.parseFloat(bar.style.width)).toBeGreaterThan(70);
    expect(Number.parseFloat(bar.style.width)).toBeLessThan(90);
    // The reading comes with the thermometer, in the next item.
    expect(page()).not.toContain(degrees(endTemp(run3)));
    expect(page()).not.toContain(`${degrees(deltaT(run3))} °C`);
    press('Áfram');
    expect(document.querySelector('[data-readings]')?.textContent).toContain(
      degrees(endTemp(run3))
    );
  });

  it('plays to the end: eight counted items, two predictions beside them', () => {
    const done = vi.fn();
    const back = vi.fn();
    render(<TvaerLeidir onBack={back} onComplete={done} />);

    playRun(run2, 'Það hækkar');
    type('ΔH₃', hessSumText());
    press('Athuga');
    press('Næsta');

    // Hvarf 3 starts from an empty beaker, with the rows before it kept.
    expect(action().textContent).toBe('Setja vatnið og saltsýruna í bikarglasið og vigta');
    expect(screen.getByRole('img', { name: /Tómt bikarglas/ })).toBeTruthy();
    expect(row('Mæliblað', 'Hvarf 2').textContent).toContain(degrees(deltaT(run2)));
    expect(row('Úrvinnsla', 'Hvarf 2').textContent).toContain(deltaHText(run2));
    expect(row('Mæliblað', 'Hvarf 3').textContent).not.toContain(BEAKER);

    playRun(run3, 'Minna en 14,9 °C');
    // All three values are on the picture of the two routes now.
    expect(
      screen.getByRole('img', {
        name: new RegExp(`hvarf 3, ΔH₃ = ${deltaHText(run3)} kJ/mól`),
      })
    ).toBeTruthy();
    type('Munur', comparisonText());
    press('Athuga');
    expect(row('Úrvinnsla', 'Hvarf 3').textContent).toContain(comparisonText());
    press('Sjá niðurstöður');

    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(BENCH_ITEMS.length, BENCH_ITEMS.length);
    expect(screen.getByText(`${BENCH_ITEMS.length} af ${BENCH_ITEMS.length} rétt`)).toBeTruthy();
    expect(screen.getByText('Spárnar tvær teljast ekki með.')).toBeTruthy();
    expect(page()).toContain('−100,1 kJ/mól');

    press('Til baka í valmynd');
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('starts over from an empty Mæliblað, predictions and all', () => {
    start();
    playRun(run2, 'Það hækkar');
    type('ΔH₃', hessSumText());
    press('Athuga');
    press('Næsta');
    playRun(run3, 'Minna en 14,9 °C');
    type('Munur', comparisonText());
    press('Athuga');
    press('Sjá niðurstöður');
    press('Æfa aftur');

    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(row('Mæliblað', 'Hvarf 2').textContent).not.toContain(BEAKER);
    weigh(run2);
    expect(screen.getByRole('radio', { name: 'Það hækkar' })).toBeTruthy();
  });

  it('never leaves a cell that will not be filled reading as not filled in yet', () => {
    start();
    const work = record('Úrvinnsla');
    // Munur belongs to hvarf 3 alone; the other three rows say so.
    expect(within(work).getAllByLabelText('á ekki við')).toHaveLength(3);
    expect(within(row('Úrvinnsla', 'Hvarf 3')).queryByLabelText('á ekki við')).toBeNull();
  });
});
