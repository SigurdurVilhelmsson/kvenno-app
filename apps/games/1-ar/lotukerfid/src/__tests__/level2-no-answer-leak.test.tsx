import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { clockPastNextGuard } from './next-guard-clock';
import { check, next, options, question, retry, start } from './play';
import { Level2, generateQuestions } from '../components/Level2';
import { ELEMENTS } from '../data/elements';

// The action row ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

/**
 * B15: "every Level 2 question is answerable from the reference table rendered
 * beneath it". The table stays — it is how a student locates an element — but
 * the datum the current question asks about is masked until the answer is out,
 * then revealed so they can check themselves.
 *
 * Since 2026-12-22 a wrong first try is followed by a second, so "out" is no
 * longer "answered": the datum stays masked under a first wrong verdict, or the
 * second try would be read off the table.
 */

function periodicGrid() {
  return screen.getByRole('group', { name: 'Lotukerfið' });
}

/** The legend a student can read: on screen, and not the hidden copy that holds its space. */
function legend(): HTMLElement | null {
  const label = screen.queryByText(/Al — Alkalímálmar/);
  return label && !label.closest('[aria-hidden="true"]') ? label : null;
}

describe('Lotukerfið Level 2 does not answer its own questions', () => {
  it('masks the datum under test until the answer is out', () => {
    render(<Level2 onBack={() => {}} onComplete={() => {}} />);
    start();

    const seen = { classify: false, group: false, order: false, underFirstVerdict: 0 };

    for (let i = 0; i < 10; i++) {
      const text = question();
      const isClassify = /málmur, málmleysingi eða hálfmálmur/.test(text);
      const isGroup = /Hvað er sameiginlegt/.test(text);
      const orderMatch = text.match(/eftir vaxandi meðalatómmassa: (.+)\.$/);

      const masked = () => {
        if (isClassify || isGroup) {
          // The legend spells out every category name, and each cell carries a
          // two-letter category badge. Neither may be readable.
          expect(legend()).toBeNull();
          expect(within(periodicGrid()).queryByText('Eð')).toBeNull();
        }
        if (orderMatch) {
          for (const name of orderMatch[1].split(/, | og /).map((n) => n.trim())) {
            const el = ELEMENTS.find((e) => e.name.toLowerCase() === name);
            expect(el, `unknown element name in prompt: ${name}`).toBeDefined();
            // Exactly as the cell prints it — with the decimal comma. Searching
            // for a full stop would find nothing and pass on a leaking table.
            const mass = formatDecimal(el!.atomicMass, 1);
            expect(
              within(periodicGrid()).queryByText(mass),
              `mass ${mass} for ${el!.symbol} is readable before the answer is out`
            ).toBeNull();
          }
        }
      };

      seen.classify ||= isClassify;
      seen.group ||= isGroup;
      seen.order ||= !!orderMatch;
      masked();

      fireEvent.click(options()[0]);
      masked();
      check();

      if (screen.queryByRole('button', { name: 'Reyna aftur' })) {
        // A first wrong try: the table still hides what the second try is about.
        seen.underFirstVerdict++;
        masked();
        retry();
        masked();
        fireEvent.click(options()[0]);
        check();
      }

      // The answer is out: the table is whole again.
      expect(legend()).not.toBeNull();
      next();
    }

    // A run is 4 classify, 2 order, 2 group and 2 trend questions, so all
    // three masked types are certain to have appeared.
    expect(seen.classify && seen.group && seen.order).toBe(true);
    // Eight of the ten have three or four options, and the first one was taken
    // each time: a run with no first wrong try is one in several thousand.
    expect(seen.underFirstVerdict).toBeGreaterThan(0);
  });

  it('never asks for an ordering that contradicts the rule it teaches', () => {
    // Ar(18) is heavier than K(19), and Co(27) than Ni(28), because atomic
    // mass is a weighted average over isotopes. With the masses masked such an
    // item would be unanswerable by the taught rule, so the generator must not
    // produce one.
    const bySymbol = new Map(ELEMENTS.map((e) => [e.symbol, e]));
    let orderQuestions = 0;

    for (let run = 0; run < 400; run++) {
      for (const q of generateQuestions()) {
        if (q.type !== 'order-by-mass') continue;
        orderQuestions++;
        const chosen = q.highlightSymbols
          .map((s) => bySymbol.get(s)!)
          .sort((a, b) => a.atomicNumber - b.atomicNumber);
        for (let i = 1; i < chosen.length; i++) {
          expect(
            chosen[i - 1].atomicMass <= chosen[i].atomicMass,
            `${chosen[i - 1].symbol} is heavier than ${chosen[i].symbol} despite the lower sætistala`
          ).toBe(true);
        }
      }
    }

    expect(orderQuestions).toBe(800);
  });
});
