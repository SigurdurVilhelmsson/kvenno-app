// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { SvigrumScreen } from '../components/SvigrumScreen';
import { SVIGRUM_INTRO, SVIGRUM_ITEMS, configText } from '../data/svigrum';
import { ROWS, expectedFilling, type Filling } from '../engine/svigrum';

/**
 * Svigrúmsmyndir played through its real boxes and buttons: a right diagram counts, a first
 * wrong one is told a rule and kept for mending, a second shows the atom's diagram, and the
 * run ends `N af 6 rétt`.
 *
 * Queries are scoped to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
afterEach(cleanup);

type Page = ReturnType<typeof within>;

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<SvigrumScreen onComplete={onComplete} onBack={onBack} />);
  const page = within(container);
  fireEvent.click(page.getByRole('button', { name: 'Byrja' }));
  return { container, page, onComplete, onBack };
}

const box = (page: Page, row: number, b: number) => {
  const { label, boxes } = ROWS[row];
  const name = boxes === 1 ? `^${label}:` : `^${label}, svigrúm ${b + 1} af ${boxes}:`;
  return page.getByRole('button', { name: new RegExp(name) }) as HTMLButtonElement;
};

/** Tap every box as many times as it should hold electrons, from an empty diagram. */
function draw(page: Page, filling: Filling) {
  filling.forEach((boxes, r) =>
    boxes.forEach((electrons, b) => {
      for (let i = 0; i < electrons; i++) fireEvent.click(box(page, r, b));
    })
  );
}

const button = (page: Page, name: string) =>
  page.getByRole('button', { name }) as HTMLButtonElement;
const verdict = (container: HTMLElement) =>
  container.querySelector('.feedback-panel')?.textContent ?? '';
const P2 = ROWS.findIndex((r) => r.label === '2p');

/** Carbon with its two 2p electrons paired in the first box. */
const carbonPaired = (): Filling => {
  const filling = expectedFilling(6).map((boxes) => [...boxes]);
  filling[P2] = [2, 0, 0];
  return filling;
};

describe('Svigrúmsmyndir', () => {
  it('opens on the three rules', () => {
    const onBack = vi.fn();
    const { container } = render(<SvigrumScreen onComplete={vi.fn()} onBack={onBack} />);
    for (const rule of SVIGRUM_INTRO.rules) expect(container.textContent).toContain(rule.name);
    expect(container.querySelector('[data-orbital-diagram]')).toBeNull();
  });

  it('counts six right diagrams and ends 6 af 6 rétt', () => {
    const { container, page, onComplete } = open();
    SVIGRUM_ITEMS.forEach((item, i) => {
      expect(container.textContent).toContain(`${item.name} (${item.symbol})`);
      expect(container.textContent).toContain(`Sætistala ${item.z}`);
      // Nothing to check in an empty diagram.
      expect(button(page, 'Athuga').disabled).toBe(true);
      draw(page, expectedFilling(item.z));
      expect(container.querySelector('[data-placed]')!.textContent).toContain(String(item.z));
      fireEvent.click(button(page, 'Athuga'));
      expect(verdict(container)).toContain('Rétt!');
      expect(verdict(container)).toContain(configText(item.z));
      expect(verdict(container)).toContain(item.note);
      const last = i === SVIGRUM_ITEMS.length - 1;
      fireEvent.click(button(page, last ? 'Sjá niðurstöður' : 'Næsta'));
    });
    expect(container.textContent).toContain('6 af 6 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });

  it('accepts the two lone electrons in any two of the three boxes', () => {
    const { container, page } = open();
    const carbon = expectedFilling(6).map((boxes) => [...boxes]);
    carbon[P2] = [1, 0, 1];
    draw(page, carbon);
    fireEvent.click(button(page, 'Athuga'));
    expect(verdict(container)).toContain('Rétt!');
  });

  it('a first wrong try is told the rule, keeps the diagram, and can be mended', () => {
    const { container, page, onComplete } = open();
    draw(page, carbonPaired());
    fireEvent.click(button(page, 'Athuga'));
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Regla Hunds');
    // Neither the configuration nor the subshell at fault is given.
    expect(verdict(container)).not.toContain(configText(6));
    expect(verdict(container)).not.toContain('2p');
    expect(container.textContent).not.toContain('annað í þinni mynd');
    expect(box(page, P2, 0).disabled).toBe(true);

    fireEvent.click(button(page, 'Reyna aftur'));
    expect(container.querySelector('.feedback-panel')).toBeNull();
    // The diagram is as the student left it.
    expect(box(page, P2, 0).getAttribute('aria-label')).toContain('tvær rafeindir');
    expect(box(page, P2, 0).disabled).toBe(false);

    // One tap empties the paired box; two more put the electrons in separate boxes.
    fireEvent.click(box(page, P2, 0));
    fireEvent.click(box(page, P2, 0));
    fireEvent.click(box(page, P2, 1));
    fireEvent.click(button(page, 'Athuga'));
    expect(verdict(container)).toContain('Rétt!');

    // A right second try counts.
    fireEvent.click(button(page, 'Næsta'));
    for (const item of SVIGRUM_ITEMS.slice(1)) {
      draw(page, expectedFilling(item.z));
      fireEvent.click(button(page, 'Athuga'));
      fireEvent.click(
        button(page, item === SVIGRUM_ITEMS[SVIGRUM_ITEMS.length - 1] ? 'Sjá niðurstöður' : 'Næsta')
      );
    }
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });

  it('a second wrong try shows the atom’s diagram with the subshell that differed marked', () => {
    const { container, page, onComplete } = open();
    draw(page, carbonPaired());
    fireEvent.click(button(page, 'Athuga'));
    fireEvent.click(button(page, 'Reyna aftur'));
    fireEvent.click(button(page, 'Athuga'));

    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain(configText(6));
    expect(page.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    // The boxes now hold the atom's diagram, and cannot be changed.
    expect(box(page, P2, 0).getAttribute('aria-label')).toContain('ein rafeind');
    expect(box(page, P2, 1).getAttribute('aria-label')).toContain('ein rafeind');
    expect(box(page, P2, 2).getAttribute('aria-label')).toContain('tómt');
    expect(box(page, P2, 0).disabled).toBe(true);
    const marked = Array.from(container.querySelectorAll('[data-subshell]'))
      .filter((el) => el.textContent!.includes('annað í þinni mynd'))
      .map((el) => el.getAttribute('data-subshell'));
    expect(marked).toEqual(['2p']);

    // The item is not counted.
    fireEvent.click(button(page, 'Næsta'));
    for (const item of SVIGRUM_ITEMS.slice(1)) {
      draw(page, expectedFilling(item.z));
      fireEvent.click(button(page, 'Athuga'));
      fireEvent.click(
        button(page, item === SVIGRUM_ITEMS[SVIGRUM_ITEMS.length - 1] ? 'Sjá niðurstöður' : 'Næsta')
      );
    }
    expect(container.textContent).toContain('5 af 6 rétt');
    expect(onComplete).toHaveBeenCalledWith(5, 6);
  });

  it('a wrong number of electrons is told the number placed, and Hreinsa empties the diagram', () => {
    const { container, page } = open();
    draw(page, expectedFilling(5));
    fireEvent.click(button(page, 'Athuga'));
    expect(verdict(container)).toContain('eru 5 rafeindir');
    expect(verdict(container)).not.toMatch(/(^|\D)6(\D|$)/);
    fireEvent.click(button(page, 'Reyna aftur'));

    fireEvent.click(button(page, 'Hreinsa'));
    expect(container.querySelector('[data-placed]')!.textContent).toContain('0');
    expect(button(page, 'Athuga').disabled).toBe(true);
    expect(button(page, 'Hreinsa').disabled).toBe(true);
  });

  it('starts the next atom with an empty diagram', () => {
    const { container, page } = open();
    draw(page, expectedFilling(6));
    fireEvent.click(button(page, 'Athuga'));
    fireEvent.click(button(page, 'Næsta'));
    expect(container.querySelector('[data-placed]')!.textContent).toContain('0');
    expect(box(page, 0, 0).getAttribute('aria-label')).toContain('tómt');
  });
});
