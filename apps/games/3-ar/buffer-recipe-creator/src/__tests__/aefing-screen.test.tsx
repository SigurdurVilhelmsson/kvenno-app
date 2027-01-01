// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { powersText } from '@shared/components';

import { AefingScreen, practiceTotal, type Practice } from '../components/AefingScreen';
import {
  ADDITIONS,
  ADDITION_FIELD,
  CAPACITY_ROWS,
  ENTRY_EMPTY,
  ENTRY_UNREADABLE,
  GLASSES,
  GLASS_OPTIONS,
  ORDERS,
  ORDER_CLOSING,
  ORDER_ITEMS,
  ORDER_TEACHING,
  ORDER_TITLE,
  RATIO_FIELD,
  RECIPE_EMPTY,
  RECIPE_LABELS,
  RECIPE_UNREADABLE,
  RECIPE_WHY,
  SORT_CLOSING,
  SORT_TEACHING,
  SORT_TITLE,
  additionAnswer,
  additionWhy,
  glassAnswer,
  modelAnswer,
  modelWords,
  ph,
  ratioWhy,
  recipeFields,
  twoSig,
  written,
  type Glass,
  type OrderItem,
} from '../data/aefingar';
import { testRecipe } from '../engine/blanda';
import { RATIO_SLIP_TEXT } from '../engine/slips';

/**
 * The two practices played through their own controls: the order of each run, what a
 * first and a second wrong try are told, what is asked again without a try, what is
 * counted, and where focus goes.
 */

// `Næsta`, `Áfram`, `Byrja` and the result's buttons ignore a press within 400 ms of
// appearing. Every read of the clock here is half a second after the last, so no press
// is dropped, until a test freezes the clock to press twice in one moment.
let clock = 0;
let frozen: number | null = null;

beforeEach(() => {
  clock = 0;
  frozen = null;
  vi.spyOn(performance, 'now').mockImplementation(() => frozen ?? (clock += 500));
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

type Ui = ReturnType<typeof within>;
type Item = Glass | OrderItem;

const isGlass = (item: Item): item is Glass => 'mixture' in item;

const panel = (root: HTMLElement) => root.querySelector('.feedback-panel')?.textContent ?? '';
const position = (root: HTMLElement) =>
  [...root.querySelectorAll('[aria-label]')]
    .map((el) => el.getAttribute('aria-label') ?? '')
    .find((label) => /^\d+ af \d+$/.test(label)) ?? '';
const page = (root: HTMLElement) =>
  root.querySelector('[data-aefing-page]')?.getAttribute('data-aefing-page') ?? '';
const itemId = (root: HTMLElement) =>
  root.querySelector('[data-aefing-item]')?.getAttribute('data-aefing-item') ?? '';
/** What the row under the fields says when an entry is asked for again (not the verdict). */
const alertText = (root: HTMLElement) =>
  [...root.querySelectorAll('[role="alert"]')].find((el) => !el.closest('.feedback-panel'))
    ?.textContent ?? '';

const press = (ui: Ui, name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
const has = (ui: Ui, name: string) => ui.queryByRole('button', { name }) !== null;
const onward = (ui: Ui) => press(ui, /^(Næsta|Sjá niðurstöður)$/);
const type = (ui: Ui, field: string, value: string) =>
  fireEvent.change(ui.getByLabelText(field), { target: { value } });
const pick = (ui: Ui, label: string) => fireEvent.click(ui.getByRole('radio', { name: label }));

const glassLabel = (glass: Glass, right: boolean) =>
  GLASS_OPTIONS.find((option) => (option.id === glassAnswer(glass)) === right)!.label;

/** Give the item's answer, right or wrong, without checking it. */
function answer(ui: Ui, item: Item, right: boolean) {
  if (isGlass(item)) {
    pick(ui, glassLabel(item, right));
    return;
  }
  if (item.kind === 'choice') {
    pick(ui, item.options.find((option) => (option.id === item.right) === right)!.label);
    return;
  }
  if (item.kind === 'addition') {
    type(ui, ADDITION_FIELD, right ? ph(item.item.answer) : '1,23');
    return;
  }
  if (item.kind === 'ratio') {
    type(ui, RATIO_FIELD, right ? ph(item.order.ratio) : '99');
    return;
  }
  // A recipe: the model's amounts, or the right ratio in a tenth of them.
  const { acid, base } = item.order.model;
  const fields = recipeFields(item.order);
  type(ui, fields.acid, twoSig(right ? acid : acid / 10));
  type(ui, fields.base, twoSig(right ? base : base / 10));
}

type Play = 'right' | 'second' | 'twice' | 'left';

/** One item up to its last verdict: right at once, right on the second try, wrong twice, or left. */
function play(ui: Ui, item: Item, how: Play = 'right') {
  if (isGlass(item)) {
    // Two options: one try.
    answer(ui, item, how === 'right');
    press(ui, 'Athuga');
    return;
  }
  if (how !== 'right') {
    answer(ui, item, false);
    press(ui, 'Athuga');
    if (how === 'left') return;
    press(ui, 'Reyna aftur');
  }
  answer(ui, item, how !== 'twice');
  press(ui, 'Athuga');
}

const ITEMS: Record<Practice, Item[]> = { sort: GLASSES, order: ORDER_ITEMS };
const TEACHING: Record<Practice, number[]> = {
  sort: [0],
  order: Object.keys(ORDER_TEACHING).map(Number),
};

interface Opened {
  root: HTMLElement;
  ui: Ui;
  onComplete: ReturnType<typeof vi.fn>;
  onBack: ReturnType<typeof vi.fn>;
}

function open(practice: Practice): Opened {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(
    <AefingScreen practice={practice} onComplete={onComplete} onBack={onBack} />
  );
  return { root: container, ui: within(container), onComplete, onBack };
}

/** Go past the teaching page before the item at `index`, if one stands there. */
function passPage(ui: Ui, practice: Practice, index: number) {
  if (TEACHING[practice].includes(index)) press(ui, index === 0 ? 'Byrja' : 'Áfram');
}

/** The screen at the item at `index`, every item before it played as `how` says. */
function arrive(
  practice: Practice,
  index: number,
  how: (i: number) => Play = () => 'right'
): Opened {
  const opened = open(practice);
  for (let i = 0; i < index; i += 1) {
    passPage(opened.ui, practice, i);
    play(opened.ui, ITEMS[practice][i], how(i));
    onward(opened.ui);
  }
  passPage(opened.ui, practice, index);
  return opened;
}

/** The whole run, to its result. */
function finish(practice: Practice, how: (i: number) => Play = () => 'right'): Opened {
  const last = ITEMS[practice].length - 1;
  const opened = arrive(practice, last, how);
  play(opened.ui, ITEMS[practice][last], how(last));
  onward(opened.ui);
  return opened;
}

const at = (id: string) => ORDER_ITEMS.findIndex((item) => item.id === id);

describe('Er þetta stuðpúði?', () => {
  it('opens on its teaching page, with the bar and no position', () => {
    const { root, ui } = open('sort');
    expect(ui.getByRole('heading', { name: SORT_TITLE })).toBeTruthy();
    expect(ui.getByRole('heading', { name: SORT_TEACHING.title })).toBeTruthy();
    expect(page(root)).toBe('kenna-0');
    expect(position(root)).toBe('');
    expect(has(ui, 'Athuga')).toBe(false);
    press(ui, 'Byrja');
    expect(page(root)).toBe('lidir-0');
    expect(position(root)).toBe('1 af 8');
    expect(itemId(root)).toBe('glas-1');
  });

  it('counts eight glasses', () => {
    expect(practiceTotal('sort')).toBe(8);
    expect(GLASSES).toHaveLength(8);
  });

  it('shows what is in the glass and its pH, and nothing of its test before the answer', () => {
    const { root } = arrive('sort', 0);
    const text = root.textContent ?? '';
    for (const line of GLASSES[0].contents) expect(text).toContain(line);
    expect(text).toContain(`pH lausnarinnar er ${ph(GLASSES[0].readings.before)}`);
    expect(root.querySelector('[data-glass-test]')).toBeNull();
    expect(text).not.toContain(GLASSES[0].why);
  });

  it('will not check before an option is picked', () => {
    const { root, ui } = arrive('sort', 0);
    const check = ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(check.disabled).toBe(true);
    fireEvent.click(check);
    expect(panel(root)).toBe('');
  });

  it('gives a wrong pick the answer at once, with the test and no second try', () => {
    for (const [index, glass] of GLASSES.entries()) {
      const { root, ui } = arrive('sort', index);
      play(ui, glass, 'twice');
      expect(panel(root)).toContain(`Rétt svar: ${glassLabel(glass, true)}`);
      expect(has(ui, 'Reyna aftur')).toBe(false);
      expect(has(ui, 'Athuga')).toBe(false);
      const test = root.querySelector('[data-glass-test]');
      expect(test?.textContent).toContain(ph(glass.readings.afterAcid));
      expect(test?.textContent).toContain(ph(glass.readings.afterBase));
      expect(root.textContent).toContain(glass.why);
      cleanup();
      localStorage.clear();
    }
  });

  it('shows a right pick the same test and reason', () => {
    const { root, ui } = arrive('sort', 1);
    play(ui, GLASSES[1]);
    expect(panel(root)).not.toContain('Rétt svar');
    expect(root.querySelector('[data-glass-test]')?.textContent).toContain('Hreint vatn');
    expect(root.textContent).toContain(GLASSES[1].why);
  });

  it('locks the options after the answer', () => {
    const { ui } = arrive('sort', 0);
    play(ui, GLASSES[0]);
    for (const option of GLASS_OPTIONS) {
      const radio = ui.getByRole('radio', { name: option.label });
      expect(radio.hasAttribute('disabled') || radio.getAttribute('aria-disabled') === 'true').toBe(
        true
      );
    }
  });

  it('moves focus to the verdict after the check', async () => {
    const { ui } = arrive('sort', 0);
    play(ui, GLASSES[0]);
    await waitFor(() =>
      expect(document.activeElement).toBe(ui.getByRole('group', { name: 'Niðurstaða' }))
    );
  });

  it('starts each glass clean', () => {
    const { root, ui } = arrive('sort', 1);
    expect(position(root)).toBe('2 af 8');
    expect(itemId(root)).toBe('glas-2');
    for (const option of GLASS_OPTIONS) {
      expect(ui.getByRole('radio', { name: option.label }).getAttribute('aria-checked')).toBe(
        'false'
      );
    }
    expect(panel(root)).toBe('');
  });

  it('does not let the second tap of a double tap skip a glass', () => {
    const { root, ui } = arrive('sort', 0);
    play(ui, GLASSES[0]);
    frozen = clock + 500;
    onward(ui);
    expect(itemId(root)).toBe('glas-2');
    // The same moment: the button that now stands there is `Athuga`, with nothing picked.
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(itemId(root)).toBe('glas-2');
    expect(panel(root)).toBe('');
  });

  it('ends on its count, all right', () => {
    const { root, ui, onComplete } = finish('sort');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(8, 8);
    expect(root.textContent).toContain('8 af 8 rétt');
    expect(root.textContent).toContain(SORT_CLOSING);
    expect(ui.getByRole('heading', { name: SORT_TITLE })).toBeTruthy();
  });

  it('counts only the glasses answered right', () => {
    const wrong = new Set([1, 4, 6]);
    const { root, onComplete } = finish('sort', (i) => (wrong.has(i) ? 'twice' : 'right'));
    expect(onComplete).toHaveBeenCalledWith(5, 8);
    expect(root.textContent).toContain('5 af 8 rétt');
  });

  it('says Sjá niðurstöður on the last glass', () => {
    const { ui } = arrive('sort', 7);
    play(ui, GLASSES[7]);
    expect(has(ui, 'Sjá niðurstöður')).toBe(true);
    expect(has(ui, 'Næsta')).toBe(false);
  });

  it('plays again from the teaching page, and leaves by either way back', () => {
    const { root, ui, onBack, onComplete } = finish('sort');
    press(ui, 'Æfa aftur');
    expect(page(root)).toBe('kenna-0');
    press(ui, 'Byrja');
    expect(position(root)).toBe('1 af 8');
    expect(panel(root)).toBe('');
    press(ui, /Til baka/);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('leaves from the result too', () => {
    const { ui, onBack } = finish('sort');
    press(ui, 'Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('Stuðpúði eftir pöntun: the run', () => {
  it('counts nine steps', () => {
    expect(practiceTotal('order')).toBe(9);
  });

  it('teaches before the first step and before the first order, with no position', () => {
    const { root, ui } = open('order');
    expect(ui.getByRole('heading', { name: ORDER_TITLE })).toBeTruthy();
    expect(ui.getByRole('heading', { name: ORDER_TEACHING[0].title })).toBeTruthy();
    expect(position(root)).toBe('');
    press(ui, 'Byrja');
    expect(position(root)).toBe('1 af 9');
    for (let i = 0; i < 3; i += 1) {
      play(ui, ORDER_ITEMS[i]);
      onward(ui);
    }
    expect(page(root)).toBe('kenna-3');
    expect(position(root)).toBe('');
    expect(root.querySelector('[data-teach]')?.getAttribute('data-teach')).toBe(
      ORDER_TEACHING[3].title
    );
    expect(has(ui, 'Byrja')).toBe(false);
    press(ui, 'Áfram');
    expect(page(root)).toBe('lidir-3');
    expect(position(root)).toBe('4 af 9');
    expect(itemId(root)).toBe('pair-1');
  });

  it('does not let a double tap on Næsta skip the second teaching page', () => {
    const { root, ui } = arrive('order', 2);
    play(ui, ORDER_ITEMS[2]);
    frozen = clock + 500;
    onward(ui);
    expect(page(root)).toBe('kenna-3');
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(page(root)).toBe('kenna-3');
    clock = frozen;
    frozen = null;
    press(ui, 'Áfram');
    expect(page(root)).toBe('lidir-3');
  });

  it('shows the order on its three steps and on no other', () => {
    for (const [index, item] of ORDER_ITEMS.entries()) {
      const { root } = arrive('order', index);
      const card = root.querySelector('[data-order-card]');
      if (item.kind === 'addition' || !item.order) {
        expect(card).toBeNull();
      } else {
        expect(card?.getAttribute('data-order-card')).toBe(String(item.order.number));
        for (const line of item.order.lines) expect(card?.textContent).toContain(line);
      }
      cleanup();
      localStorage.clear();
    }
  });

  it('ends on its count, all right', () => {
    const { root, onComplete } = finish('order');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(9, 9);
    expect(root.textContent).toContain('9 af 9 rétt');
    expect(root.textContent).toContain(ORDER_CLOSING);
  });

  it('counts a right second try, and not a step left or wrong twice', () => {
    const how: Play[] = [
      'second',
      'twice',
      'right',
      'left',
      'second',
      'twice',
      'right',
      'left',
      'second',
    ];
    const { root, onComplete } = finish('order', (i) => how[i]);
    expect(onComplete).toHaveBeenCalledWith(5, 9);
    expect(root.textContent).toContain('5 af 9 rétt');
  });
});

describe('Stuðpúði eftir pöntun: a typed pH', () => {
  const [acid] = ADDITIONS;

  it('asks again, with no try used, for an empty field and for letters', () => {
    const { root, ui, onComplete } = arrive('order', 0);
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(ENTRY_EMPTY);
    expect(panel(root)).toBe('');
    expect(document.activeElement).toBe(ui.getByLabelText(ADDITION_FIELD));
    type(ui, ADDITION_FIELD, 'abc');
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(ENTRY_UNREADABLE);
    expect(panel(root)).toBe('');
    expect(has(ui, 'Reyna aftur')).toBe(false);
    // Both tries are still there: wrong, then right, and the step counts.
    type(ui, ADDITION_FIELD, '1,23');
    press(ui, 'Athuga');
    expect(alertText(root)).toBe('');
    press(ui, 'Reyna aftur');
    type(ui, ADDITION_FIELD, ph(acid.answer));
    press(ui, 'Athuga');
    expect(panel(root)).not.toContain('Rétt svar');
    onward(ui);
    for (let i = 1; i < ORDER_ITEMS.length; i += 1) {
      passPage(ui, 'order', i);
      play(ui, ORDER_ITEMS[i]);
      onward(ui);
    }
    expect(onComplete).toHaveBeenCalledWith(9, 9);
  });

  it('tells a first wrong try what it is, and never the answer', () => {
    const { root, ui } = arrive('order', 0);
    type(ui, ADDITION_FIELD, ph(acid.before));
    press(ui, 'Athuga');
    expect(panel(root)).toContain('Þetta er pH áður');
    expect(panel(root)).not.toContain(ph(acid.answer));
    expect(panel(root)).not.toContain('Rétt svar');
    expect(root.textContent).not.toContain(additionWhy(acid));
    expect(has(ui, 'Reyna aftur')).toBe(true);
    expect(has(ui, 'Næsta')).toBe(true);
  });

  it('keeps what was typed for the second try', () => {
    const { ui } = arrive('order', 0);
    type(ui, ADDITION_FIELD, '4,90');
    press(ui, 'Athuga');
    press(ui, 'Reyna aftur');
    const field = ui.getByLabelText(ADDITION_FIELD) as HTMLInputElement;
    expect(field.value).toBe('4,90');
    expect(field.disabled).toBe(false);
  });

  it('prints the answer and how it is reached after a second wrong try', () => {
    for (const [index, item] of ADDITIONS.entries()) {
      const { root, ui } = arrive('order', index);
      play(ui, ORDER_ITEMS[index], 'twice');
      expect(panel(root)).toContain(`Rétt svar: ${additionAnswer(item)}`);
      expect(root.textContent).toContain(additionWhy(item));
      expect(has(ui, 'Reyna aftur')).toBe(false);
      cleanup();
      localStorage.clear();
    }
  });

  it('takes the answer with a decimal point too, and shows how it is reached', () => {
    const { root, ui } = arrive('order', 0);
    type(ui, ADDITION_FIELD, acid.answer.toFixed(2));
    press(ui, 'Athuga');
    expect(panel(root)).not.toContain('Rétt svar');
    expect(root.textContent).toContain(additionWhy(acid));
    expect((ui.getByLabelText(ADDITION_FIELD) as HTMLInputElement).disabled).toBe(true);
  });

  it('checks once on Enter, and not on a key held down', () => {
    const { root, ui } = arrive('order', 0);
    const field = ui.getByLabelText(ADDITION_FIELD);
    type(ui, ADDITION_FIELD, '4,90');
    fireEvent.keyDown(field, { key: 'Enter', repeat: true });
    expect(panel(root)).toBe('');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(panel(root)).not.toBe('');
    expect(has(ui, 'Reyna aftur')).toBe(true);
  });
});

describe('Stuðpúði eftir pöntun: the choices', () => {
  it('tells a first wrong pick where to look, then prints the answer with the table', () => {
    const index = at('capacity');
    const item = ORDER_ITEMS[index];
    if (item.kind !== 'choice') throw new Error('capacity is a choice');
    const { root, ui } = arrive('order', index);
    const wrong = item.options.find((option) => option.id === 'bc')!;
    const right = item.options.find((option) => option.id === item.right)!;
    pick(ui, wrong.label);
    press(ui, 'Athuga');
    expect(panel(root)).toContain(wrong.look);
    expect(panel(root)).not.toContain('Rétt svar');
    expect(root.querySelector('[data-capacity-table]')).toBeNull();
    press(ui, 'Reyna aftur');
    // Every option stays for the second try.
    expect(ui.getAllByRole('radio')).toHaveLength(3);
    pick(ui, item.options.find((option) => option.id === 'abc')!.label);
    press(ui, 'Athuga');
    expect(panel(root)).toContain(`Rétt svar: ${right.label}`);
    const table = root.querySelector('[data-capacity-table]');
    for (const row of CAPACITY_ROWS) expect(table?.textContent).toContain(ph(row.shift));
    expect(root.textContent).toContain(item.why);
  });

  it('shows the table to a right pick as well', () => {
    const index = at('capacity');
    const { root, ui } = arrive('order', index);
    play(ui, ORDER_ITEMS[index]);
    expect(root.querySelector('[data-capacity-table]')).not.toBeNull();
  });

  it('tells a wrong pair how far its pKa is from the pH', () => {
    for (const order of ORDERS) {
      const index = at(`pair-${order.number}`);
      const item = ORDER_ITEMS[index];
      if (item.kind !== 'choice') throw new Error('a pair is a choice');
      const { root, ui } = arrive('order', index);
      const wrong = item.options.find((option) => option.id !== item.right)!;
      pick(ui, wrong.label);
      press(ui, 'Athuga');
      expect(panel(root)).toContain(wrong.look);
      expect(panel(root)).not.toContain('Rétt svar');
      press(ui, 'Reyna aftur');
      pick(ui, item.options.find((option) => option.id === item.right)!.label);
      press(ui, 'Athuga');
      expect(root.textContent).toContain(item.why);
      cleanup();
      localStorage.clear();
    }
  });
});

describe('Stuðpúði eftir pöntun: the ratio', () => {
  const [order] = ORDERS;
  const index = at('ratio-1');

  it('reads an upside-down ratio as that, and prints the answer after a second wrong try', () => {
    const { root, ui } = arrive('order', index);
    type(ui, RATIO_FIELD, ph(1 / order.ratio));
    press(ui, 'Athuga');
    expect(panel(root)).toContain(RATIO_SLIP_TEXT.ofugt);
    expect(panel(root)).not.toContain(ph(order.ratio));
    press(ui, 'Reyna aftur');
    type(ui, RATIO_FIELD, '99');
    press(ui, 'Athuga');
    expect(panel(root)).toContain(`Rétt svar: ${ph(order.ratio)}`);
    expect(root.textContent).toContain(powersText(ratioWhy(order)));
  });

  it('asks again for an entry it cannot read', () => {
    const { root, ui } = arrive('order', index);
    type(ui, RATIO_FIELD, 'einn');
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(ENTRY_UNREADABLE);
    expect(panel(root)).toBe('');
  });

  it('does not show the ratio before it is found', () => {
    const { root } = arrive('order', index);
    expect(root.textContent).not.toContain(ph(order.ratio));
  });
});

describe('Stuðpúði eftir pöntun: the recipe', () => {
  const [order] = ORDERS;
  const index = at('recipe-1');
  const fields = recipeFields(order);
  const { acid, base } = order.model;

  it('states the ratio the step before it found', () => {
    const { root } = arrive('order', index);
    expect(root.querySelector('[data-aefing-item]')?.textContent).toContain(ph(order.ratio));
  });

  it('asks again, with no try used, for a blank field, letters and a recipe of nothing', () => {
    const { root, ui } = arrive('order', index);
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(RECIPE_EMPTY);
    expect(document.activeElement).toBe(ui.getByLabelText(fields.acid));

    type(ui, fields.acid, '0,10');
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(RECIPE_EMPTY);
    expect(document.activeElement).toBe(ui.getByLabelText(fields.base));

    type(ui, fields.base, 'mikið');
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(RECIPE_UNREADABLE);
    expect(document.activeElement).toBe(ui.getByLabelText(fields.base));

    type(ui, fields.acid, '-0,10');
    type(ui, fields.base, '0,18');
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(RECIPE_UNREADABLE);
    expect(document.activeElement).toBe(ui.getByLabelText(fields.acid));

    type(ui, fields.acid, '0');
    type(ui, fields.base, '0');
    press(ui, 'Athuga');
    expect(alertText(root)).toContain(RECIPE_EMPTY);

    expect(panel(root)).toBe('');
    expect(has(ui, 'Reyna aftur')).toBe(false);
    expect(root.querySelector('[data-recipe-test]')).toBeNull();
  });

  it('tells a first wrong recipe what its own test showed, and no recipe', () => {
    const { root, ui } = arrive('order', index);
    const thin = testRecipe(order.spec, acid / 10, base / 10);
    type(ui, fields.acid, twoSig(acid / 10));
    type(ui, fields.base, twoSig(base / 10));
    press(ui, 'Athuga');
    expect(panel(root)).toContain('fleiri mól af báðum efnum');
    expect(panel(root)).toContain(ph(thin.after));
    expect(panel(root)).not.toContain('Rétt svar');
    expect(root.textContent).not.toContain(modelWords(order));
    expect(root.querySelector('[data-recipe-test]')).toBeNull();
    expect(has(ui, 'Reyna aftur')).toBe(true);
  });

  it('takes a recipe that is not the model, and shows its own test', () => {
    const { root, ui } = arrive('order', index);
    const mine = { acid: 0.12, base: 0.218 };
    const test = testRecipe(order.spec, mine.acid, mine.base);
    expect(test.passes).toBe(true);
    type(ui, fields.acid, written(mine.acid));
    type(ui, fields.base, written(mine.base));
    press(ui, 'Athuga');
    expect(panel(root)).not.toContain('Rétt svar');
    const table = root.querySelector('[data-recipe-test]');
    expect(table?.querySelector('caption')?.textContent).toBe(RECIPE_LABELS.own);
    expect(table?.textContent).toContain(ph(test.before));
    expect(table?.textContent).toContain(ph(test.after));
    expect(table?.textContent).toContain(ph(test.shift));
    expect(root.textContent).toContain(RECIPE_WHY);
  });

  it('tells a recipe over the cap so, and one with the wrong pH which way to go', () => {
    const { root, ui } = arrive('order', index);
    type(ui, fields.acid, '0,30');
    type(ui, fields.base, '0,546');
    press(ui, 'Athuga');
    expect(panel(root)).toContain('nota má í mesta lagi');
    press(ui, 'Reyna aftur');
    type(ui, fields.acid, '0,20');
    type(ui, fields.base, '0,20');
    press(ui, 'Athuga');
    // The second wrong try prints a recipe, as an example, with the test of that recipe.
    expect(panel(root)).toContain(modelAnswer(order));
    expect(panel(root)).toContain('til dæmis');
    const table = root.querySelector('[data-recipe-test]');
    // The model's test is said to be the model's, not the student's.
    expect(table?.querySelector('caption')?.textContent).toBe(RECIPE_LABELS.model);
    expect(table?.textContent).toContain(ph(order.modelTest.before));
    expect(table?.textContent).toContain(ph(order.modelTest.shift));
  });

  it('goes from the first field to the second on Enter, and checks from the second', () => {
    const { root, ui } = arrive('order', index);
    const first = ui.getByLabelText(fields.acid);
    const second = ui.getByLabelText(fields.base);
    type(ui, fields.acid, twoSig(acid));
    fireEvent.keyDown(first, { key: 'Enter' });
    expect(document.activeElement).toBe(second);
    expect(panel(root)).toBe('');
    type(ui, fields.base, twoSig(base));
    fireEvent.keyDown(second, { key: 'Enter', repeat: true });
    expect(panel(root)).toBe('');
    fireEvent.keyDown(second, { key: 'Enter' });
    expect(root.querySelector('[data-recipe-test]')).not.toBeNull();
  });

  it('starts the second order with empty fields', () => {
    const second = at('recipe-2');
    const { ui } = arrive('order', second);
    const names = recipeFields(ORDERS[1]);
    expect((ui.getByLabelText(names.acid) as HTMLInputElement).value).toBe('');
    expect((ui.getByLabelText(names.base) as HTMLInputElement).value).toBe('');
  });
});
