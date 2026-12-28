/**
 * Þrjár blöðrur, played through the menu as a student would: no picture gives a prediction's
 * answer away, the way on comes only with a larger balloon and with the last run there is enough
 * for, and the section ends `Lokið`.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import { BLODRUR_TITLE, FLASK_PAGE, PREDICTIONS, TABLE_PAGE } from '../data/blodrur';
import { PROGRESS_KEY, setup } from './play';

setup();
beforeEach(() => localStorage.clear());

const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => document.querySelector<HTMLElement>('[data-level-card="blodrur"]')!;
const onward = () => screen.queryByRole('button', { name: 'Áfram' });
const flaskLine = () => document.querySelector('[data-flask-line]')!.textContent;
const tableLine = () => document.querySelector('[data-table-line]')!.textContent;
/** Each picture's own label: what stands inside a picture is not read out. */
const pictures = () =>
  [...document.querySelectorAll('[role="img"]')]
    .filter((node) => !node.parentElement!.closest('[role="img"]'))
    .map((node) => node.getAttribute('aria-label'))
    .join(' ');
const table = () =>
  [...document.querySelectorAll('[data-change-table] tbody tr')].map((row) =>
    [...row.children].map((cell) => cell.textContent)
  );

function open() {
  render(<App />);
  fireEvent.click(card());
}

function predict(index: number, held = true) {
  const { options, outcome } = PREDICTIONS[index];
  const option = options.find(({ id }) => (id === outcome) === held)!;
  fireEvent.click(screen.getByRole('radio', { name: option.label }));
  press('Sjá hvað gerist');
}

function toFlask() {
  open();
  predict(0);
  press('Áfram');
}

function toTable() {
  toFlask();
  press('100');
  press('8');
  press('4');
  press('Áfram');
  predict(1);
  press('Áfram');
}

describe('the flask to set', () => {
  it('opens as C itself, with nothing found', () => {
    toFlask();
    expect(document.activeElement?.textContent).toBe(FLASK_PAGE.heading);
    expect(flaskLine()).toBe('Flöskurnar eru eins.');
    expect(pictures()).toContain('Þín flaska: 720 mL af vetni');
    expect(onward()).toBeNull();
  });

  it('gives no larger balloon for more magnesium, however often it is tried', () => {
    toFlask();
    for (const strips of ['8', '4', '2', '6', '8']) press(strips);
    expect(flaskLine()).toBe('Þín blaðra er jafnstór og í C.');
    expect(onward()).toBeNull();
    press('100');
    expect(onward()).not.toBeNull();
    expect(page()).toContain(plain(FLASK_PAGE.found[1]));
  });

  it('asks a student who hits on it at once to try more, and counts a setting once', () => {
    toFlask();
    press('100');
    expect(flaskLine()).toBe('Þín blaðra er stærri en í C. Prófaðu fleiri stillingar.');
    press('100');
    press('100');
    expect(onward()).toBeNull();
    press('150');
    expect(onward()).toBeNull();
    press('8');
    expect(onward()).not.toBeNull();
    // Going on trying does not take the way on away again.
    press('50');
    expect(flaskLine()).toBe('Þín blaðra er jafnstór og í C.');
    expect(onward()).not.toBeNull();
  });

  it('does not count a return to C as a setting tried', () => {
    toFlask();
    press('100');
    press('50');
    press('150');
    expect(onward()).toBeNull();
  });
});

describe('the table', () => {
  it('fills with the run and names what is short', () => {
    toTable();
    expect(document.activeElement?.textContent).toBe(TABLE_PAGE.heading);
    expect(table()).toEqual([
      ['Í byrjun', '2', '9', '0'],
      ['Breyting', '0', '0', '0'],
      ['Í lokin', '2', '9', '0'],
    ]);
    press('3');
    expect(table()[2]).toEqual(['Í lokin', '−1', '0', '6']);
    expect(tableLine()).toBe(
      'Ekki hægt: það þarf 3 sameindir af N₂ en aðeins 2 eru til, svo eina vantar.'
    );
    expect(onward()).toBeNull();
    // What cannot be made is drawn as missing, not as there.
    const ammonia = document.querySelector('[data-row="NH₃"]')!;
    expect(ammonia.getAttribute('data-there')).toBe('4');
    expect(ammonia.getAttribute('data-missing')).toBe('2');
  });

  it('opens the way on at the last run there is enough for, with focus where it was', () => {
    toTable();
    press('1');
    expect(tableLine()).toBe('Bæði hvarfefnin eru enn til.');
    expect(onward()).toBeNull();
    const two = screen.getByRole('button', { name: '2' });
    two.focus();
    fireEvent.click(two);
    expect(document.activeElement).toBe(two);
    expect(table()[1]).toEqual(['Breyting', '−2', '−6', '+4']);
    expect(onward()).not.toBeNull();
    expect(page()).toContain(plain(TABLE_PAGE.found[0]));
    press('3');
    expect(onward()).not.toBeNull();
  });
});

describe('the predictions', () => {
  it('show nothing of the answer until it is given, in words or in a picture', () => {
    open();
    expect(pictures()).toContain('C: 50 mL af sýru í flöskunni og 6 bútar í tómri blöðru.');
    expect(`${pictures()} ${page()}`).not.toMatch(/240|720|eftir/i);
    predict(0, false);
    expect(page()).toContain('Spáin stóðst ekki');
    expect(pictures()).toContain('C: 720 mL af vetni í blöðrunni. Eftir í flöskunni: 3 bútar.');
    press('Áfram');
    press('100');
    press('8');
    press('4');
    press('Áfram');

    expect(pictures()).toBe('Sameindir: 6 H₂, 4 O₂, 0 H₂O.');
    predict(1);
    expect(page()).toContain('Spáin stóðst');
    expect(pictures()).toBe('Sameindir: 0 H₂, 1 O₂, 6 H₂O.');
    press('Áfram');
    press('2');
    press('Áfram');

    expect(`${pictures()} ${page()}`).not.toMatch(/8,7|11,3|0,31/);
    predict(2, false);
    expect(pictures()).toMatch(/^Eftir hvarfið: .*8,7 g.*11,3 g/);
  });
});

describe('the section', () => {
  it('is the menu’s first card, counts nothing and ends Lokið with part 1 next', () => {
    render(<App />);
    expect(document.querySelector('[data-level-card]')).toBe(card());
    expect(within(card()).getByText('Kanna')).toBeTruthy();
    expect(within(card()).getByText(BLODRUR_TITLE)).toBeTruthy();
    expect(card().textContent).not.toContain('Lokið');
    fireEvent.click(card());
    predict(0);
    press('Áfram');
    press('100');
    press('8');
    press('4');
    press('Áfram');
    predict(1);
    press('Áfram');
    press('2');
    press('Áfram');
    predict(2);
    press('Áfram');
    expect(card().textContent).toContain('Lokið');
    expect(card().textContent).not.toMatch(/rétt/);
    expect(document.activeElement).toBe(document.querySelector('[data-level-card="1"]'));
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY)!);
    expect(saved.blodrurCompleted).toBe(true);
    expect(saved.level1Completed).toBe(false);
  });

  it('left part-way is not done', () => {
    toFlask();
    press('← Til baka');
    expect(card().textContent).not.toContain('Lokið');
    expect(document.activeElement).toBe(card());
  });
});
