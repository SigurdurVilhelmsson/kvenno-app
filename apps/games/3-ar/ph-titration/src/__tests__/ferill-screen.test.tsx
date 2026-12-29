// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FerillScreen } from '../components/FerillScreen';
import {
  answerOf,
  CLOSING,
  FERILL_TITLE,
  GLASS_NOTE,
  ITEMS,
  particleLines,
  PLACE_NAMES,
  pointName,
  SKETCH_AFTER,
  SKETCH_TASKS,
  type FerillItem,
} from '../data/ferill';
import { SKETCH_VOLUMES } from '../utils/ferill';

/**
 * Teiknaðu ferilinn played through its own controls: a sketch before a curve is seen, the
 * curve drawn over it with no right or wrong, then the eight items on the shared loop.
 */

// `Næsta`, `Áfram` and the result's buttons ignore a press within 400 ms of appearing.
// Every read of the clock here is half a second after the last, so no press is dropped,
// until a test freezes the clock to press twice in one moment.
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
  vi.restoreAllMocks();
});

type Ui = ReturnType<typeof within>;

const press = (ui: Ui, name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
const page = (root: HTMLElement) =>
  root.querySelector('[data-ferill-page]')?.getAttribute('data-ferill-page');
const itemOn = (root: HTMLElement) =>
  root.querySelector('[data-ferill-item]')?.getAttribute('data-ferill-item');
const panel = (root: HTMLElement) => root.querySelector('.feedback-panel')?.textContent ?? '';
const curves = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-curve]')].map((el) => el.getAttribute('data-curve'));

/** Every point set with the keyboard: the first press puts it at 7. */
function sketchAll(ui: Ui) {
  for (const volume of SKETCH_VOLUMES) {
    fireEvent.keyDown(ui.getByRole('slider', { name: pointName(volume) }), { key: 'ArrowUp' });
  }
}

/** Both sketches made and read, up to the first item. */
function pastSketches(ui: Ui) {
  for (const { curve } of SKETCH_TASKS) {
    void curve;
    sketchAll(ui);
    press(ui, 'Sjá hvað gerist');
    press(ui, 'Áfram');
  }
}

/** Pick an option by its place in the list, since a glass is named by its lines. */
function pick(ui: Ui, item: FerillItem, id: string) {
  const index = item.options.findIndex((option) => option.id === id);
  fireEvent.click(ui.getAllByRole('radio')[index]);
}

const wrongOf = (item: FerillItem) => item.options.find((option) => option.id !== item.right)!;

function setup() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const view = render(<FerillScreen onComplete={onComplete} onBack={onBack} />);
  return { root: view.container, ui: within(view.container), onComplete, onBack };
}

describe('the sketches', () => {
  it('asks for the sketch before any curve is on screen', () => {
    const { root, ui } = setup();
    expect(page(root)).toBe('skissa-ediksyra');
    ui.getByRole('heading', { name: SKETCH_TASKS[0].question });
    expect(curves(root)).toEqual([]);
    expect(root.textContent).not.toContain('2,87');
  });

  it('opens the curve only once all six points are placed', () => {
    const { ui } = setup();
    const reveal = ui.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement;
    SKETCH_VOLUMES.forEach((volume, i) => {
      expect(reveal.disabled).toBe(true);
      ui.getByText(`Punktar komnir: ${i} af 6`);
      fireEvent.keyDown(ui.getByRole('slider', { name: pointName(volume) }), { key: 'ArrowUp' });
    });
    expect(reveal.disabled).toBe(false);
  });

  it('moves a point by the keyboard and reads its value out with a comma', () => {
    const { ui } = setup();
    const point = ui.getByRole('slider', { name: pointName(20) });
    expect(point.getAttribute('aria-valuetext')).toBe('ekki sett');
    fireEvent.keyDown(point, { key: 'ArrowUp' });
    expect(point.getAttribute('aria-valuetext')).toBe('pH 7');
    fireEvent.keyDown(point, { key: 'ArrowDown' });
    expect(point.getAttribute('aria-valuetext')).toBe('pH 6,5');
    fireEvent.keyDown(point, { key: 'PageUp' });
    expect(point.getAttribute('aria-valuetext')).toBe('pH 8,5');
    fireEvent.keyDown(point, { key: 'Home' });
    expect(point.getAttribute('aria-valuetext')).toBe('pH 0');
    fireEvent.keyDown(point, { key: 'ArrowDown' });
    expect(point.getAttribute('aria-valuetext')).toBe('pH 0');
    fireEvent.keyDown(point, { key: 'End' });
    expect(point.getAttribute('aria-valuetext')).toBe('pH 14');
  });

  it('places the nearest point where the graph is tapped, also after a drag', () => {
    const { root, ui } = setup();
    const svg = root.querySelector('[data-ferill-graph]') as SVGSVGElement;
    svg.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 400, height: 250, right: 400, bottom: 250 }) as DOMRect;
    // Plot area: x 44 to 384 for 0 to 50 mL, y 208 to 12 for pH 0 to 14.
    fireEvent.click(svg, { clientX: 112, clientY: 110 });
    const ten = ui.getByRole('slider', { name: pointName(10) });
    expect(ten.getAttribute('aria-valuetext')).toBe('pH 7');
    // A finger drags the point and lets go: the browser sends no click after it.
    fireEvent.pointerDown(ten, { clientX: 112, clientY: 110, pointerId: 1 });
    fireEvent.pointerMove(ten, { clientX: 112, clientY: 61, pointerId: 1 });
    fireEvent.pointerUp(ten, { clientX: 112, clientY: 61, pointerId: 1 });
    expect(ten.getAttribute('aria-valuetext')).toBe('pH 10,5');
    fireEvent.pointerDown(svg, { clientX: 330, clientY: 40, pointerId: 2 });
    fireEvent.click(svg, { clientX: 330, clientY: 40 });
    expect(ui.getByRole('slider', { name: pointName(40) }).getAttribute('aria-valuetext')).toBe(
      'pH 12'
    );
    ui.getByText('Punktar komnir: 2 af 6');
  });

  it('opens with focus on its own name, since the card that opened it is gone', () => {
    const { container } = render(<FerillScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    expect(document.activeElement).toBe(container.querySelector('h1'));
    expect(document.activeElement?.textContent).toBe(FERILL_TITLE);
  });

  it('draws the curve over the sketch, marks nothing right or wrong, and focuses what it says', async () => {
    const { root, ui } = setup();
    sketchAll(ui);
    press(ui, 'Sjá hvað gerist');
    expect(curves(root)).toEqual(['ediksyra']);
    expect(root.querySelector('[data-sketch-line]')).not.toBeNull();
    expect(ui.queryAllByRole('slider')).toHaveLength(0);
    const result = ui.getByRole('group', { name: SKETCH_AFTER });
    expect(result.textContent).toContain(SKETCH_TASKS[0].explanation);
    expect(result.textContent).not.toMatch(/Rétt|Rangt/);
    expect(root.querySelector('.feedback-panel')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(result));
  });

  it('keeps the first curve behind the second sketch, and shows both after it', () => {
    const { root, ui } = setup();
    sketchAll(ui);
    press(ui, 'Sjá hvað gerist');
    press(ui, 'Áfram');
    expect(page(root)).toBe('skissa-saltsyra');
    expect(curves(root)).toEqual(['ediksyra']);
    // A new sketch: no point is carried over.
    ui.getByText('Punktar komnir: 0 af 6');
    sketchAll(ui);
    press(ui, 'Sjá hvað gerist');
    expect(curves(root)).toEqual(['ediksyra', 'saltsyra']);
  });

  it('drops the second press of a double press on what replaces the button', () => {
    const { root, ui } = setup();
    sketchAll(ui);
    frozen = 10_000;
    press(ui, 'Sjá hvað gerist');
    press(ui, 'Áfram');
    expect(page(root)).toBe('skissa-ediksyra');
    frozen = null;
    clock = 20_000;
    press(ui, 'Áfram');
    expect(page(root)).toBe('skissa-saltsyra');
  });

  it('counts neither sketch: the bar shows no position until the items', () => {
    const { root, ui } = setup();
    expect(root.textContent).not.toMatch(/\d\/8/);
    pastSketches(ui);
    expect(page(root)).toBe('lidir');
    expect(itemOn(root)).toBe(ITEMS[0].id);
    expect(root.textContent).toContain('1/8');
  });
});

describe('the items', () => {
  it('shows the place on the curve, the sketch behind it, and the question', () => {
    const { root, ui } = setup();
    pastSketches(ui);
    ITEMS.forEach((item) => {
      expect(itemOn(root)).toBe(item.id);
      ui.getByText(PLACE_NAMES[item.place]);
      ui.getByRole('heading', { name: item.question });
      expect(root.querySelector('[data-mark]')).not.toBeNull();
      expect(root.querySelector('[data-sketch-line]')).not.toBeNull();
      expect(root.textContent!.includes(GLASS_NOTE)).toBe(
        item.options.some((option) => option.particles)
      );
      pick(ui, item, item.right);
      press(ui, 'Athuga');
      press(ui, /^(Næsta|Sjá niðurstöður)$/);
    });
  });

  it('names a glass by its lines, so a screen reader hears what is in it', () => {
    const { ui } = setup();
    pastSketches(ui);
    const radios = ui.getAllByRole('radio');
    ITEMS[0].options.forEach((option, i) => {
      for (const line of particleLines(option.particles!)) {
        expect(radios[i].textContent).toContain(line);
      }
    });
  });

  it.each(ITEMS.map((item, i) => [item.id, item, i] as const))(
    '%s: a first wrong try names the slip, a second prints the answer',
    (_id, item, index) => {
      const { root, ui } = setup();
      pastSketches(ui);
      for (const earlier of ITEMS.slice(0, index)) {
        pick(ui, earlier, earlier.right);
        press(ui, 'Athuga');
        press(ui, 'Næsta');
      }
      const wrong = wrongOf(item);
      pick(ui, item, wrong.id);
      press(ui, 'Athuga');
      expect(panel(root)).toContain(wrong.look);
      expect(panel(root)).not.toContain(answerOf(item));
      expect(root.textContent).not.toContain(item.why);
      press(ui, 'Reyna aftur');
      press(ui, 'Athuga');
      expect(panel(root)).toContain(`Rétt svar: ${answerOf(item)}`);
      expect(root.textContent).toContain(item.why);
      expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    }
  );

  it('counts a right second try, and ends on N af 8 rétt', () => {
    const { root, ui, onComplete } = setup();
    pastSketches(ui);
    ITEMS.forEach((item, i) => {
      if (i === 0) {
        pick(ui, item, wrongOf(item).id);
        press(ui, 'Athuga');
        press(ui, 'Reyna aftur');
      }
      // The second item is left wrong.
      pick(ui, item, i === 1 ? wrongOf(item).id : item.right);
      press(ui, 'Athuga');
      press(ui, /^(Næsta|Sjá niðurstöður)$/);
    });
    expect(root.textContent).toContain('7 af 8 rétt');
    expect(root.textContent).toContain(CLOSING);
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(7, 8);
  });

  it('goes straight to the items on Æfa aftur, with the sketch still drawn', () => {
    const { root, ui } = setup();
    pastSketches(ui);
    for (const item of ITEMS) {
      pick(ui, item, item.right);
      press(ui, 'Athuga');
      press(ui, /^(Næsta|Sjá niðurstöður)$/);
    }
    press(ui, 'Æfa aftur');
    expect(page(root)).toBe('lidir');
    expect(itemOn(root)).toBe(ITEMS[0].id);
    expect(root.querySelector('[data-sketch-line]')).not.toBeNull();
  });

  it('leaves by the bar from a sketch and from an item', () => {
    const { ui, onBack } = setup();
    ui.getByRole('heading', { name: FERILL_TITLE });
    press(ui, /Til baka/);
    expect(onBack).toHaveBeenCalledTimes(1);
    pastSketches(ui);
    press(ui, /Til baka/);
    expect(onBack).toHaveBeenCalledTimes(2);
  });
});
