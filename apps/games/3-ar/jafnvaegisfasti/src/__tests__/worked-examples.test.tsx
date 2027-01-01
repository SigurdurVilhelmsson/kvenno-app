import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { kcExpression } from '@shared/engine/equilibrium';

import { SkiljaScreen } from '../components/SkiljaScreen';
import { COUPLED_PROBLEMS } from '../data/coupled';
import { TABLE_K } from '../data/ice-example';
import { BEITA_PROBLEMS, EXPRESSION_PROBLEMS, KP_PROBLEMS } from '../data/problems';
import { written } from '../engine/written';

/**
 * Part 1 teaches on examples that parts 2 and 3 do not ask about. Until 2026-12-27 three of its
 * expressions, its Kp and two of its transformed constants were graded answers two screens later.
 */
const pages: string[] = [];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance', 'Date'] });
  pages.length = 0;
  render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
  for (let step = 0; step < 6; step += 1) {
    pages.push((document.body.textContent ?? '').replace(/\s+/g, ' '));
    if (step === 5) break;
    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
  }
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Part 1's worked examples are not the questions after it", () => {
  it('reaches all six pages', () => {
    expect(pages).toHaveLength(6);
    expect(pages[5]).toContain('ICE-tafla: hvar endar blandan?');
  });

  it('writes out no expression part 2 asks for', () => {
    const all = pages.join('\n').replace(/\s/g, '');
    for (const p of EXPRESSION_PROBLEMS) {
      expect(all, p.id).not.toContain(kcExpression(p.reaction).replace(/\s/g, ''));
    }
  });

  it('works out no Kp and no transformed K part 2 asks for', () => {
    for (const p of KP_PROBLEMS) expect(pages[2], p.id).not.toContain(written(p.kp, 3));
    for (const p of COUPLED_PROBLEMS) {
      expect(pages[4], p.id).not.toContain(`= ${written(p.result.constant!.value, 2)} `);
    }
  });

  it('solves no table part 3 asks for', () => {
    const start = { CO: 0.09, 'H₂O': 0.09, 'CO₂': 0, 'H₂': 0 };
    for (const p of BEITA_PROBLEMS) {
      if (p.reaction.constant!.value !== TABLE_K) continue;
      expect(p.initial, p.id).not.toEqual(start);
    }
    expect(BEITA_PROBLEMS.map((p) => p.initial)).not.toContainEqual({
      'N₂': 0.1,
      'O₂': 0.1,
      NO: 0,
    });
  });
});

describe('the game leans on nothing taught after it', () => {
  it('names a later game only to say what that game is about', () => {
    const src = join(__dirname, '..');
    const files = ['components', 'data'].flatMap((dir) =>
      readdirSync(join(src, dir)).map((name) => join(src, dir, name))
    );
    const text = files
      .map((file) => readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))
      .join('\n')
      .replace(/\s+/g, ' ');
    const named = text.match(
      /.{0,30}\b(?:Hliðrun jafnvægis|Sýrufastinn|Stuðpúðasmíði|pH Títrun|Leysnijafnvægi|Gibbs-orka)\b/g
    );
    expect(named?.length).toBeGreaterThan(0);
    for (const mention of named ?? [])
      expect(mention).toMatch(/um (?:það|hann|þær|hana) er viðfangsefnið /i);
  });
});
