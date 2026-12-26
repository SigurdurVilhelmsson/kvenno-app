// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import App from '../App';
import { EnergyLadder, LADDER } from '../components/EnergyLadder';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { configPuzzles } from '../data/electron-configs';
import { puzzles } from '../data/quantum-numbers';
import { atomConfig } from '../engine/gildi';

/**
 * What the clarity review changed in this game (2026-12-26, `docs/REVIEW-QUEUE.md` C84), held so
 * that it does not slip back. A reader who saw the pictures alone took the quantum number l for
 * a capital i or a one, could not read the energy picture, and met `Z`, `Aufbau` and svigrúm
 * without a word on what they are.
 */

clockPastNextGuard();

let cleanup: (() => void) | null = null;
const show = (element: React.ReactElement) => {
  const { container, unmount } = render(element);
  cleanup = unmount;
  return { container, ui: within(container) };
};
afterEach(() => {
  cleanup?.();
  cleanup = null;
  localStorage.clear();
});

/** Every l that stands alone on the page, outside the italic that sets it apart. */
function bareL(container: HTMLElement): string[] {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const found: string[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent ?? '';
    if (walker.currentNode.parentElement?.closest('i, style')) continue;
    if (/(?<![\p{L}\d])l(?![\p{L}\d])/u.test(text)) found.push(text);
  }
  return found;
}

describe('the quantum number l', () => {
  it('is set in italic wherever it stands alone: the menu, the pages, the items, the verdicts', () => {
    const menu = show(<App />);
    expect(bareL(menu.container)).toEqual([]);
    cleanup?.();

    const { container, ui } = show(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const press = (name: string) => fireEvent.click(ui.getByRole('button', { name }));
    const looked: number[] = [];
    const look = () => {
      expect(bareL(container)).toEqual([]);
      looked.push(container.querySelectorAll('i').length);
    };
    look();
    press('Áfram');
    look();
    press('Áfram');
    look();
    press('Byrja');
    for (let i = 0; i < puzzles.length; i++) {
      look();
      fireEvent.click(ui.getAllByRole('checkbox')[0]);
      press('Athuga');
      look();
      if (ui.queryByRole('button', { name: 'Reyna aftur' })) {
        press('Reyna aftur');
        press('Athuga');
        look();
      }
      const next = ui.queryByRole('button', { name: 'Næsta' });
      if (next) fireEvent.click(next);
    }
    // Every screen that was looked at does carry the letter.
    expect(Math.min(...looked)).toBeGreaterThan(0);
  });
});

describe('the energy picture', () => {
  it('sets the subshells one above the other in the order they fill', () => {
    const { container } = show(<EnergyLadder />);
    const heights = LADDER.map((name) =>
      Number(container.querySelector(`[data-subshell="${name}"] rect`)!.getAttribute('y'))
    );
    expect([...heights].sort((a, b) => b - a)).toEqual(heights);
    // The order is the one the game's own configurations are written in.
    const krypton = atomConfig(36).map((s) => `${s.n}${'spdf'[s.l]}`);
    const byFilling = configPuzzles.find((p) => p.element === 'Kr')!.orbitalOrder;
    expect([...krypton].sort()).toEqual([...byFilling].sort());
    expect(LADDER.slice(0, byFilling.length)).toEqual(byFilling);
  });

  it('says in the same order what it shows, on the page that explains 4s before 3d', () => {
    const { container } = show(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const text = container.textContent ?? '';
    expect(text).toContain(LADDER.join(' → '));
    expect(text).toContain('4s fyllist á undan 3d');
    expect(text).toContain('Nafnið er þýskt og merkir uppbygging');
  });
});

describe('the shell tables', () => {
  it('count the orbitals of each shell: n², in subshells of 1, 3 and 5', () => {
    const { container, ui } = show(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    for (const n of [2, 3]) {
      fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
      const rows = Array.from(container.querySelectorAll(`[data-shell-table="${n}"] tbody tr`));
      const cells = rows.map((row) => Array.from(row.children, (cell) => cell.textContent!));
      expect(cells.map(([, subshell]) => subshell)).toEqual(
        ['s', 'p', 'd'].slice(0, n).map((kind) => `${n}${kind}`)
      );
      for (const [, , ml, count] of cells) expect(ml.split(', ')).toHaveLength(Number(count));
      expect(cells.reduce((sum, [, , , count]) => sum + Number(count), 0)).toBe(n * n);
      expect(container.textContent).toContain(`rúmar því ${2 * n * n} rafeindir`);
    }
  });
});

describe('the atomic number', () => {
  it('is called sætistala over the questions, never Z', () => {
    const { container, ui } = show(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(container.textContent).toContain(`Sætistala ${configPuzzles[0].atomicNumber}`);
    expect(container.textContent).not.toMatch(/\bZ ?=/);
  });
});
