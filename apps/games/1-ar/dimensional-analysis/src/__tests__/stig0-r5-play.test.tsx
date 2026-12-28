// @vitest-environment jsdom
/**
 * Markverðir stafir's rounding step, played through the real screen to its last item.
 *
 * r5 asks for 60,221 to two significant figures, whose printed answer is
 * `6,0 × 10¹`. The shipped grader read that printed answer back with
 * `parseStudentNumber`, which stops at the `×` and returns 6 — so `6,0`, a
 * tenth of the answer, was marked Rétt, while `6,0e1` was marked wrong.
 * (So was `60,`, then two figures by the game's trailing-comma rule; since
 * decision 32 (b), 2026-10-23, rule 4 follows the book and `60,` is one.) A phone's decimal keypad cannot type `×` or `e`,
 * so on a phone the only answer the step accepted was the wrong one.
 *
 * Queries are scoped to the rendered container: the repo runs vitest with
 * `retry: 2`, and a failed attempt's DOM would otherwise make every document-wide
 * query ambiguous (see `docs/README.md`).
 */
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Level0SigFigs } from '../components/Level0SigFigs';
import { COUNT_ITEMS, ROUND_ITEMS } from '../data/sigfig-items';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

afterEach(cleanup);

/** Click through the rules and the counting part to the first rounding item. */
function playToRounding() {
  const { container } = render(<Level0SigFigs onComplete={vi.fn()} onBack={vi.fn()} />);
  const view = Object.assign(within(container), { container });
  fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
  for (let i = 0; i < COUNT_ITEMS.length; i++) {
    fireEvent.click(view.getByRole('radio', { name: '1' }));
    fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
  }
  return view;
}

type View = ReturnType<typeof playToRounding>;

function answer(view: View, digits: string, power?: string) {
  fireEvent.change(view.getByLabelText('Svarið þitt'), { target: { value: digits } });
  if (power !== undefined) {
    fireEvent.change(view.getByLabelText('Veldisvísir'), { target: { value: power } });
  }
  fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
}

/** The shared panel prints its icon before the word, so the text is searched. */
const says = (view: View, text: string) => view.container.textContent!.includes(text);

/** Answer r1–r4 correctly, as written, and stop on r5. */
function playToR5() {
  const view = playToRounding();
  for (const item of ROUND_ITEMS.slice(0, -1)) {
    answer(view, item.answer);
    expect(says(view, 'Rétt!'), `${item.id} ${item.answer}`).toBe(true);
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
  }
  expect(view.getByText(/60,221/)).toBeTruthy();
  return view;
}

describe('Markverðir stafir, r5 — sixty to two significant figures', () => {
  it('does not accept the digits without their power of ten', () => {
    const view = playToR5();
    answer(view, '6,0');
    expect(says(view, 'Rétt!')).toBe(false);
    expect(says(view, 'Rangt')).toBe(true);
    expect(view.getByText(/Athugaðu veldisvísinn/)).toBeTruthy();
  });

  it('keeps the answer back on a first wrong try and prints it on the second', () => {
    const view = playToR5();
    answer(view, '6,0');
    // Neither the answer nor the note that quotes it.
    expect(says(view, '6,0 × 10¹')).toBe(false);
    expect(view.queryByText(/regla 4/)).toBeNull();
    fireEvent.click(view.getByRole('button', { name: 'Reyna aftur' }));
    // Focus returns to the digits, which still hold what was typed.
    const digits = view.getByLabelText('Svarið þitt') as HTMLInputElement;
    expect(document.activeElement).toBe(digits);
    expect(digits.value).toBe('6,0');
    fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
    expect(says(view, 'Rétt svar: 6,0 × 10¹.')).toBe(true);
    expect(view.getByText(/Staðalform sker úr/)).toBeTruthy();
    expect(view.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it.each([
    ['6,0', '1'],
    ['0,60', '2'],
  ])('accepts %s × 10^%s, typable on a phone keypad', (digits, power) => {
    const view = playToR5();
    answer(view, digits, power);
    expect(says(view, 'Rétt!')).toBe(true);
  });

  it('marks 60, as one figure and says the comma changes nothing', () => {
    // Decision 32 (b): the book calls a whole number's trailing zeros
    // ambiguous and assumes they do not count. A comma with nothing after it
    // does not settle that, so `60,` was correct before and is not now.
    const view = playToR5();
    answer(view, '60,', '');
    expect(says(view, 'Rétt!')).toBe(false);
    expect(view.getByText(/ekki skrifuð með 2 markverðum stöfum/).textContent).toContain(
      'Komma aftast, án tölustafa á eftir, breytir engu'
    );
    expect(view.queryByText(/Námundunin sjálf stemmir ekki/)).toBeNull();
  });

  it('names the precision, not the rounding, when sixty is written to one figure', () => {
    const view = playToR5();
    answer(view, '60', '');
    expect(view.getByText(/ekki skrifuð með 2 markverðum stöfum/)).toBeTruthy();
    expect(view.queryByText(/Námundunin sjálf stemmir ekki/)).toBeNull();
  });

  it('says why the printed answer is in standard form, in the book’s terms', () => {
    // Rule 4 as the book frames it (decision 32 (b)): the trailing zero of
    // `60` is ambiguous and so not counted, and standard form settles it. The
    // note used to say a written comma would make it count.
    const view = playToR5();
    answer(view, '6,0', '1');
    const note = view.getByText(/regla 4/);
    expect(note.textContent).toContain('6,0 × 10¹');
    expect(note.textContent).toMatch(/óvíst/);
    expect(note.textContent).toMatch(/Staðalform sker úr/);
    expect(note.textContent).not.toMatch(/nema komma sé skrifuð/);
    // It names the notation by the ruled word, `staðalform` (decision 33), and
    // not by the coinage the old note used, which had no corpus hits.
    expect(note.textContent).not.toMatch(/veldisrithátt|vísindarithátt/i);
  });

  it('both fields raise the decimal keypad', () => {
    const view = playToR5();
    for (const label of ['Svarið þitt', 'Veldisvísir']) {
      const field = view.getByLabelText(label);
      expect(field.getAttribute('type')).toBe('text');
      expect(field.getAttribute('inputmode')).toBe('decimal');
    }
  });
});

describe('Markverðir stafir rounding step — entering a power of ten', () => {
  it('reaches a negative power with the sign button, which an iPhone keypad needs', () => {
    const view = playToRounding();
    answer(view, ROUND_ITEMS[0].answer); // r1
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    // r2 is 0,00457 — as 4,57 × 10⁻³, the minus from the button.
    fireEvent.change(view.getByLabelText('Svarið þitt'), { target: { value: '4,57' } });
    fireEvent.click(view.getByRole('button', { name: 'Skipta um formerki á veldisvísi' }));
    fireEvent.change(view.getByLabelText('Veldisvísir'), {
      target: { value: `${(view.getByLabelText('Veldisvísir') as HTMLInputElement).value}3` },
    });
    expect((view.getByLabelText('Veldisvísir') as HTMLInputElement).value).toBe('-3');
    fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
    expect(says(view, 'Rétt!')).toBe(true);
  });

  it('sends an unreadable entry back for editing instead of using up the question', () => {
    const view = playToRounding();
    answer(view, '1,2 × 10³'); // the printed form, typed into one field
    expect(says(view, 'Rangt')).toBe(false);
    expect(view.getByText(/ekki hægt að lesa sem tölu/)).toBeTruthy();
    // Still answerable, and no try was spent: fix it and the verdict is Rétt.
    answer(view, '1,2', '3');
    expect(view.queryByText(/ekki hægt að lesa sem tölu/)).toBeNull();
    expect(says(view, 'Rétt!')).toBe(true);
  });
});

describe('Markverðir stafir rounding step — the empty field gives nothing away', () => {
  it('shows no item answer as a placeholder, on any item', () => {
    // r3 asks for 2,5 to three figures; the shipped placeholder `t.d. 2,50` was
    // its answer, shown on the empty field before the student typed anything.
    const view = playToRounding();
    for (const current of ROUND_ITEMS) {
      for (const label of ['Svarið þitt', 'Veldisvísir']) {
        const hint = view.getByLabelText(label).getAttribute('placeholder') ?? '';
        expect(hint, `${current.id}: ${label} models a number`).not.toMatch(/\d/);
        for (const item of ROUND_ITEMS) {
          expect(hint.replace(/\s/g, ''), `${label} shows ${item.id}'s answer`).not.toContain(
            item.answer.replace(/\s/g, '')
          );
        }
      }
      answer(view, 'x'); // unreadable, so the item stays open…
      answer(view, current.answer.split('×')[0].trim(), current.answer.includes('×') ? '1' : '');
      fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    }
  });
});
