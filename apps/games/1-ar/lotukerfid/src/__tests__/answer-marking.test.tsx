import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { bySymbol, cell, check, next, options, question, retry, start, verdict } from './play';
import { Level1 } from '../components/Level1';
import { Level3 } from '../components/Level3';
import { nameInSentence } from '../data/elements';

// The action row ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

/**
 * A pick is marked where the student made it, in orange, and nothing outside
 * the verdict panel is coloured right or wrong (`docs/game-ux-standard.md`).
 *
 * Until 2026-12-22 one tap answered: a wrong option turned red and the right
 * one green, and a wrong cell was ringed red. Now a tap picks, `Athuga`
 * commits, and the answer is told in the verdict's words. It is ringed in the
 * table, in blue, only once it is out: after a right answer or a second wrong
 * one.
 */

afterEach(cleanup);

const RIGHT_OR_WRONG = /bg-(red|green)-|border-(red|green)-|ring-(red|green)-/;

describe('Stig 1 name-by-symbol', () => {
  it('outlines the option picked, colours none right or wrong, and clears a wrong pick on Reyna aftur', () => {
    let checked = 0;
    // A run carries three name-by-symbol questions; two runs is plenty.
    for (let run = 0; run < 2; run++) {
      render(<Level1 onBack={() => {}} onComplete={() => {}} />);
      start();

      for (let i = 0; i < 10; i++) {
        const symbol = question().match(/táknið (\S+)\?/)?.[1];
        if (!symbol) {
          fireEvent.click(cell(1));
          check();
          next();
          continue;
        }
        const answer = bySymbol(symbol);
        const wrong = options().find((b) => b.textContent !== answer.name)!;
        fireEvent.click(wrong);
        expect(wrong.getAttribute('aria-checked')).toBe('true');
        expect(wrong.className).toMatch(/border-kvenno-orange/);
        // A pick is not an answer: nothing is said until Athuga.
        expect(verdict()).toBeNull();

        check();
        expect(verdict()!.textContent).toContain('Rangt');
        // The first verdict says what the pick is, and not what the answer is.
        expect(verdict()!.textContent).toContain(`${wrong.textContent} hefur táknið`);
        expect(verdict()!.textContent).not.toContain(answer.name);
        expect(verdict()!.textContent).not.toContain(nameInSentence(answer));
        for (const option of options()) {
          expect(option.disabled).toBe(true);
          expect(option.className).not.toMatch(RIGHT_OR_WRONG);
        }

        retry();
        expect(verdict()).toBeNull();
        expect(options().every((o) => o.getAttribute('aria-checked') === 'false')).toBe(true);
        expect(options().every((o) => !o.disabled)).toBe(true);

        // A second wrong try prints the answer, in words.
        fireEvent.click(options().find((b) => b.textContent !== answer.name)!);
        check();
        expect(verdict()!.textContent).toContain(`Rétt svar: ${nameInSentence(answer)}`);
        for (const option of options()) expect(option.className).not.toMatch(RIGHT_OR_WRONG);
        checked++;
        next();
      }
      cleanup();
    }
    expect(checked).toBe(6);
  });
});

describe('Stig 3 identify-by-particles', () => {
  it('rings the cell picked in orange and the answer in blue once it is out, never in red', () => {
    let checked = 0;
    for (let run = 0; run < 2; run++) {
      render(<Level3 onBack={() => {}} onComplete={() => {}} />);
      start();

      for (let i = 0; i < 12; i++) {
        const z = Number(question().match(/hefur (\d+) róteind(?:ir)? og/)?.[1]);
        if (!z) {
          fireEvent.change(document.querySelector('#lotukerfid-answer')!, {
            target: { value: '1' },
          });
          check();
          next();
          continue;
        }
        const wrongZ = z === 1 ? 2 : 1;
        fireEvent.click(cell(wrongZ));
        expect(cell(wrongZ).getAttribute('aria-pressed')).toBe('true');
        expect(cell(wrongZ).className).toMatch(/ring-kvenno-orange/);
        expect(verdict()).toBeNull();

        check();
        expect(verdict()!.textContent).toContain('Rangt');
        // The first verdict names the cell picked, and leaves the answer unmarked.
        expect(verdict()!.textContent).toContain(`sem hefur sætistöluna ${wrongZ}.`);
        expect(cell(z).className).not.toMatch(/ring-sky-600/);
        expect(document.querySelector('[class*="ring-red"], [class*="ring-green"]')).toBeNull();

        retry();
        // The wrong pick is cleared and the table is open again.
        expect(cell(wrongZ).getAttribute('aria-pressed')).toBe('false');
        expect(cell(wrongZ).disabled).toBe(false);

        fireEvent.click(cell(wrongZ));
        check();
        expect(cell(z).className).toMatch(/ring-sky-600/);
        expect(document.querySelector('[class*="ring-red"], [class*="ring-green"]')).toBeNull();
        checked++;
        next();
      }
      cleanup();
    }
    expect(checked).toBe(4);
  });

  it('a right pick is told so in the verdict and keeps its orange ring', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    start();
    for (let i = 0; i < 12; i++) {
      const z = Number(question().match(/hefur (\d+) róteind(?:ir)? og/)?.[1]);
      if (z) {
        fireEvent.click(cell(z));
        check();
        expect(verdict()!.textContent).toContain('Rétt');
        expect(cell(z).className).toMatch(/ring-kvenno-orange/);
        expect(document.querySelector('[class*="ring-red"]')).toBeNull();
        return;
      }
      fireEvent.change(document.querySelector('#lotukerfid-answer')!, { target: { value: '1' } });
      check();
      next();
    }
    throw new Error('no identify-by-particles question in the run');
  });
});
