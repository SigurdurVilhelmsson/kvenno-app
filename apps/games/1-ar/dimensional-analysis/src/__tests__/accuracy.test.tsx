import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { Accuracy, hint } from '../components/Accuracy';
import { ACCURACY_ITEMS, VERDICT_LABEL, explain, verdictOf } from '../data/accuracy';

describe('hittni og nákvæmni, against the book (ch01/m68690)', () => {
  const v = (id: string) => verdictOf(ACCURACY_ITEMS.find((i) => i.id === id)!);

  it("derives the book's verdicts on the dispensers", () => {
    // "skammtari nr. 1 sé nákvæmur … en ekki réttur", nr. 2 "betri réttleika … verri
    // nákvæmni", nr. 3 "bæði rétt … og nákvæmlega".
    expect(v('s1')).toBe('nakvaemni');
    expect(v('s2')).toBe('hittni');
    expect(v('s3')).toBe('baedi');
  });

  it("matches the book's archery answers and the end-of-section sets", () => {
    expect(v('w')).toBe('baedi');
    expect(v('x')).toBe('nakvaemni');
    expect(v('y')).toBe('hvorugt');
    expect(v('p')).toBe('nakvaemni');
    expect(v('g')).toBe('baedi');
  });

  it('every verdict but neither is a numeric set or a target the student can check', () => {
    const verdicts = new Set(ACCURACY_ITEMS.map(verdictOf));
    expect(verdicts.size).toBe(4);
  });

  it('explains with a decimal comma', () => {
    for (const item of ACCURACY_ITEMS) expect(explain(item)).not.toMatch(/\d\.\d/);
  });

  it('a hint names the half that was wrong without the verdict', () => {
    expect(hint('baedi', 'nakvaemni')).toMatch(/Skoðaðu hittnina/);
    expect(hint('baedi', 'hittni')).toMatch(/Skoðaðu nákvæmnina/);
    expect(hint('baedi', 'hvorugt')).toMatch(/bæði/);
  });
});

describe('the Hittni og nákvæmni practice', () => {
  clockPastNextGuard();

  const choose = (label: string) => fireEvent.click(screen.getByRole('radio', { name: label }));
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

  it('plays every item on the shared practice loop and ends on the result screen', () => {
    const onComplete = vi.fn();
    const { container } = render(<Accuracy onComplete={onComplete} onBack={() => {}} />);
    ACCURACY_ITEMS.forEach((item, i) => {
      const right = verdictOf(item);
      expect(container.textContent).toContain(`${i + 1}/${ACCURACY_ITEMS.length}`);
      if (i === 0) {
        // A wrong first try is told which half to look at again, never the answer.
        const wrong = right === 'hvorugt' ? 'baedi' : 'hvorugt';
        choose(VERDICT_LABEL[wrong]);
        press('Athuga');
        expect(container.textContent).toContain('Rangt');
        expect(container.textContent).toContain(hint(wrong, right));
        expect(container.textContent).not.toContain('Rétt svar:');
        press('Reyna aftur');
        expect(document.activeElement?.getAttribute('role')).toBe('radiogroup');
        // The wrong choice is cleared, so `Athuga` waits for a new one.
        expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
        // A second wrong try prints the answer and its reason, and only `Næsta` is left.
        choose(VERDICT_LABEL[wrong]);
        press('Athuga');
        expect(container.textContent).toContain(
          `Rétt svar: ${VERDICT_LABEL[right]}. ${explain(item)}`
        );
        expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      } else {
        choose(VERDICT_LABEL[right]);
        press('Athuga');
        expect(container.textContent).toContain('Rétt!');
        expect(container.textContent).toContain(explain(item));
      }
      press(i + 1 < ACCURACY_ITEMS.length ? 'Næsta' : 'Sjá niðurstöður');
    });
    const n = ACCURACY_ITEMS.length;
    expect(onComplete).toHaveBeenCalledWith(n - 1, n);
    expect(container.textContent).toContain(`${n - 1} af ${n} rétt`);
    expect(screen.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Æfa aftur' })).toBeTruthy();
  });

  it('a right second try counts', () => {
    const onComplete = vi.fn();
    render(<Accuracy onComplete={onComplete} onBack={() => {}} />);
    ACCURACY_ITEMS.forEach((item, i) => {
      const right = verdictOf(item);
      if (i === 0) {
        choose(VERDICT_LABEL[right === 'hvorugt' ? 'baedi' : 'hvorugt']);
        press('Athuga');
        press('Reyna aftur');
      }
      choose(VERDICT_LABEL[right]);
      press('Athuga');
      press(i + 1 < ACCURACY_ITEMS.length ? 'Næsta' : 'Sjá niðurstöður');
    });
    expect(onComplete).toHaveBeenCalledWith(ACCURACY_ITEMS.length, ACCURACY_ITEMS.length);
  });
});
