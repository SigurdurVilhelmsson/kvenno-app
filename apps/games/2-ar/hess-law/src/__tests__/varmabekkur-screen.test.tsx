/**
 * Varmabekkurinn, played through the real buttons.
 *
 * The data tests hold the numbers. These hold the screen to the shared
 * standard: the worksheet's order of work, a hint that does not print the
 * answer on the first wrong try, a second try that counts, the answer after a
 * second wrong try, predictions that are never counted, and a Mæliblað that
 * fills only with what has been measured or worked out.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { VARMABEKKUR_TITLE, Varmabekkur } from '../components/Varmabekkur';
import {
  BENCH_ITEMS,
  PREDICTIONS,
  SALTS,
  deltaHText,
  degrees,
  deltaT,
  differenceText,
  endTemp,
  grams,
  joules,
  molesShown,
  qGlass,
  qSolution,
  qTotal,
  solutionMass,
  waterMass,
  type Salt,
} from '../data/varmabekkur';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** Past the 400 ms in which Næsta, Áfram and a lab action ignore a second press. */
const settle = () => act(() => vi.advanceTimersByTime(450));

const press = (name: string | RegExp) => {
  settle();
  fireEvent.click(screen.getByRole('button', { name }));
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const record = (caption: string) => screen.getByRole('table', { name: caption });
const row = (caption: string, salt: Salt) =>
  within(record(caption)).getByRole('row', { name: new RegExp(`^${salt.formula}`) });

const predict = (option: string) => {
  fireEvent.click(screen.getByRole('radio', { name: option }));
  press('Sjá hvað gerist');
  press('Áfram');
};

const measure = () => {
  for (let step = 0; step < 4; step++) {
    settle();
    fireEvent.click(document.querySelector('[data-lab-action]') as HTMLElement);
  }
};

/** The five items for one salt, every one right at the first try. */
function playSalt(salt: Salt, last: boolean) {
  measure();
  type('Massi vatns', grams(waterMass(salt)));
  type('Massi lausnar', grams(solutionMass(salt)));
  press('Athuga');
  press('Næsta');

  predict('Það hækkar');
  type('Lokahiti', degrees(endTemp(salt)));
  type('ΔT', degrees(deltaT(salt)));
  press('Athuga');
  press('Næsta');

  type('q(lausn)', joules(qSolution(salt)));
  type('q(gler)', joules(qGlass(salt)));
  type('q(heild)', joules(qTotal(salt)));
  press('Athuga');
  press('Næsta');

  type('Mólfjöldi', molesShown(salt));
  type('ΔH', deltaHText(salt));
  press('Athuga');
  press('Næsta');

  if (!last) predict('Jafnstórt');
  type('Munur', differenceText(salt));
  press('Athuga');
  press(last ? 'Sjá niðurstöður' : 'Næsta');
}

const [naoh, nh4no3] = SALTS;

describe('Varmabekkurinn on screen', () => {
  it('opens on the bench with nothing measured and nothing to type', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);

    expect(screen.getByRole('heading', { name: VARMABEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${BENCH_ITEMS.length + PREDICTIONS.length}`)).toBeTruthy();
    expect(screen.queryByLabelText('Massi vatns')).toBeNull();
    expect(screen.getByRole('button', { name: 'Vigta bikarglasið' })).toBeTruthy();
    // Nothing on the Mæliblað yet: no mass is printed before it is weighed.
    expect(row('Mæliblað', naoh).textContent).not.toContain(naoh.beaker);
    expect(document.body.textContent).not.toContain(naoh.saltMass);
  });

  it('takes the measurements in the order the worksheet gives them', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);

    const labels: string[] = [];
    for (let step = 0; step < 4; step++) {
      settle();
      const action = document.querySelector('[data-lab-action]') as HTMLElement;
      labels.push(action.textContent ?? '');
      fireEvent.click(action);
    }
    expect(labels).toEqual([
      'Vigta bikarglasið',
      'Setja 100 mL af vatni í bikarglasið og vigta',
      'Mæla hitastig vatnsins',
      'Vigta NaOH',
    ]);

    // What was read off the tools is on the Mæliblað; what is to be worked out is not.
    const cells = row('Mæliblað', naoh).textContent ?? '';
    expect(cells).toContain(naoh.beaker);
    expect(cells).toContain(naoh.saltMass);
    expect(cells).toContain(naoh.startTemp);
    expect(cells).not.toContain(grams(waterMass(naoh)));
    expect(cells).not.toContain(grams(solutionMass(naoh)));
    expect(screen.getByLabelText('Massi vatns')).toBeTruthy();
  });

  it('a lab action ignores the second press of a double tap', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);
    settle();
    fireEvent.click(screen.getByRole('button', { name: 'Vigta bikarglasið' }));
    // The next action is on screen at once; pressed within 400 ms it does nothing.
    fireEvent.click(document.querySelector('[data-lab-action]') as HTMLElement);
    expect(
      screen.getByRole('button', { name: 'Setja 100 mL af vatni í bikarglasið og vigta' })
    ).toBeTruthy();
  });

  it('keeps focus on the lab action from one act to the next, then moves it to the fields', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);

    for (let step = 0; step < 3; step++) {
      settle();
      const action = document.querySelector('[data-lab-action]') as HTMLElement;
      action.focus();
      fireEvent.click(action);
      // The same button, renamed: a keyboard user presses on without finding it again.
      expect(document.activeElement).toBe(document.querySelector('[data-lab-action]'));
    }
    settle();
    const last = document.querySelector('[data-lab-action]') as HTMLElement;
    last.focus();
    fireEvent.click(last);
    // The button is gone. Focus is on the group that holds the fields, never on <body>.
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.contains(screen.getByLabelText('Massi vatns'))).toBe(true);
  });

  it('a first wrong try gets a hint without the answer, and a right second try counts', () => {
    const done = vi.fn();
    render(<Varmabekkur onBack={() => {}} onComplete={done} />);

    measure();
    // The mass with the beaker still in it.
    type('Massi vatns', naoh.withWater);
    type('Massi lausnar', grams(solutionMass(naoh)));
    press('Athuga');

    const verdict = screen.getByRole('group', { name: 'Niðurstaða' });
    expect(verdict.textContent).toContain('Rangt');
    expect(verdict.textContent).toContain('bikarglas');
    expect(verdict.textContent).not.toContain(grams(waterMass(naoh)));
    expect(row('Mæliblað', naoh).textContent).not.toContain(grams(waterMass(naoh)));
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    press('Reyna aftur');
    type('Massi vatns', grams(waterMass(naoh)));
    press('Athuga');
    expect(screen.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain('Rétt!');
    expect(row('Mæliblað', naoh).textContent).toContain(grams(waterMass(naoh)));
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again, with no try used, for an entry that is not a number', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);

    measure();
    type('Massi vatns', 'abc');
    type('Massi lausnar', grams(solutionMass(naoh)));
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('Ég gat ekki lesið töluna');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    // Typing takes the line away, and the first try is still to come.
    type('Massi vatns', naoh.withWater);
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(screen.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain('Rangt');
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);

    measure();
    type('Massi vatns', '1');
    type('Massi lausnar', '1');
    press('Athuga');
    press('Reyna aftur');
    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('Massi vatns'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    settle();
    fireEvent.keyDown(screen.getByLabelText('Massi vatns'), { key: 'Enter' });
    expect(screen.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain('Rangt');
  });

  it('a second wrong try prints the worked answer and fills the Mæliblað', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);

    measure();
    type('Massi vatns', '1');
    type('Massi lausnar', '1');
    press('Athuga');
    press('Reyna aftur');
    type('Massi vatns', '2');
    press('Athuga');

    const verdict = screen.getByRole('group', { name: 'Niðurstaða' });
    expect(verdict.textContent).toContain('Rangt');
    expect(verdict.textContent).toContain(grams(waterMass(naoh)));
    expect(verdict.textContent).toContain(grams(solutionMass(naoh)));
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(row('Mæliblað', naoh).textContent).toContain(grams(solutionMass(naoh)));
  });

  it('asks for the direction before any reading is shown, and never counts it', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);

    measure();
    type('Massi vatns', grams(waterMass(naoh)));
    type('Massi lausnar', grams(solutionMass(naoh)));
    press('Athuga');
    press('Næsta');

    // The prediction: no reading and no thermodynamic word gives the answer away.
    expect(screen.getByRole('radio', { name: 'Það hækkar' })).toBeTruthy();
    expect(document.querySelector('[data-readings]')).toBeNull();
    expect(document.body.textContent).not.toContain(degrees(endTemp(naoh)));
    expect(screen.getByText('2/13')).toBeTruthy();

    // A wrong prediction is answered, not marked.
    fireEvent.click(screen.getByRole('radio', { name: 'Það lækkar' }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    expect(screen.queryByText('Rangt')).toBeNull();
    press('Áfram');

    // Now the readings, and the item that uses them.
    expect(document.querySelector('[data-readings]')).not.toBeNull();
    expect(screen.getByText('3/13')).toBeTruthy();
    expect(screen.getByLabelText('Lokahiti')).toBeTruthy();
  });

  it('plays to the end: ten counted items, three predictions beside them', () => {
    const done = vi.fn();
    const back = vi.fn();
    render(<Varmabekkur onBack={back} onComplete={done} />);

    playSalt(naoh, false);
    // The second salt starts from an empty bench, with the first salt's row kept.
    expect(screen.getByRole('button', { name: 'Vigta bikarglasið' })).toBeTruthy();
    expect(row('Mæliblað', naoh).textContent).toContain(degrees(deltaT(naoh)));
    expect(row('Úrvinnsla', naoh).textContent).toContain(deltaHText(naoh));
    expect(row('Úrvinnsla', naoh).textContent).toContain(differenceText(naoh));
    expect(row('Mæliblað', nh4no3).textContent).not.toContain(nh4no3.beaker);

    playSalt(nh4no3, true);

    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(BENCH_ITEMS.length, BENCH_ITEMS.length);
    expect(screen.getByText(`${BENCH_ITEMS.length} af ${BENCH_ITEMS.length} rétt`)).toBeTruthy();
    expect(screen.getByText('Spárnar þrjár teljast ekki með.')).toBeTruthy();

    press('Til baka í valmynd');
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('the worksheet word for the quantity is named once, beside the book word', () => {
    render(<Varmabekkur onBack={() => {}} onComplete={() => {}} />);
    measure();
    type('Massi vatns', grams(waterMass(naoh)));
    type('Massi lausnar', grams(solutionMass(naoh)));
    press('Athuga');
    press('Næsta');
    predict('Það hækkar');
    type('Lokahiti', degrees(endTemp(naoh)));
    type('ΔT', degrees(deltaT(naoh)));
    press('Athuga');
    press('Næsta');
    type('q(lausn)', joules(qSolution(naoh)));
    type('q(gler)', joules(qGlass(naoh)));
    type('q(heild)', joules(qTotal(naoh)));
    press('Athuga');
    press('Næsta');

    const text = document.body.textContent ?? '';
    expect(text).toContain('upplausnarvermi');
    expect(text).toContain('mólarleysnivarmi');
    // The prompt leaves the sign to the student.
    expect(text).not.toContain(deltaHText(naoh));
  });
});
