// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { KannaScreen } from '../components/KannaScreen';

/**
 * Kanna: three predictions and a bench, met before any rule is stated. A
 * prediction is never a verdict: the outcome is shown whichever option was
 * picked, in the same words, and nothing is counted.
 */

clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = () => {};
  window.scrollBy = () => {};
});

afterEach(() => {
  cleanup();
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));

function predict(option: string | RegExp) {
  pick(option);
  press('Sjá hvað gerist');
}

describe('the bottle on the balance', () => {
  it('cannot be revealed before an option is picked', () => {
    render(<KannaScreen onBack={() => {}} onComplete={() => {}} />);
    const reveal = screen.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement;
    expect(reveal.disabled).toBe(true);
    expect(document.body.textContent).not.toContain('222,4 g');
  });

  it('loses the mass of the gas when it is open: 5,0 g of baking soda gives 2,6 g of CO₂', () => {
    // 5,0 g / 84,01 g/mól = 0,0595 mól; × 44,01 g/mól = 2,62 g.
    expect(((5.0 / 84.01) * 44.01).toFixed(1)).toBe('2.6');
    render(<KannaScreen onBack={() => {}} onComplete={() => {}} />);
    predict(/Minna en 225,0 g/);
    expect(screen.getByRole('img', { name: /Eftir hvarfið sýnir vogin 222,4 g/ })).toBeTruthy();
    expect(document.body.textContent).toContain('Spáin stóðst');
    expect(document.body.textContent).not.toContain('Spáin stóðst ekki');
  });

  it('shows the same outcome after a prediction that did not hold, with no red verdict', () => {
    render(<KannaScreen onBack={() => {}} onComplete={() => {}} />);
    predict(/Meira en 225,0 g/);
    expect(screen.getByRole('img', { name: /Eftir hvarfið sýnir vogin 222,4 g/ })).toBeTruthy();
    expect(document.body.textContent).toContain('Spáin stóðst ekki');
    expect(document.body.textContent).not.toMatch(/Rangt|Ekki rétt/);
    expect(document.querySelector('.feedback-panel')).toBeNull();
  });

  it('keeps its mass when it is closed, and names the law', () => {
    render(<KannaScreen onBack={() => {}} onComplete={() => {}} />);
    predict(/Minna en/);
    press('Áfram');
    expect(screen.getByText('2/4')).toBeTruthy();
    predict(/Nákvæmlega 225,0 g/);
    // Before and after stay side by side, each named.
    expect(screen.getByRole('img', { name: /Fyrir hvarfið sýnir vogin 225,0 g/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Eftir hvarfið sýnir vogin 225,0 g/ })).toBeTruthy();
    expect(document.body.textContent).toContain('massavarðveislulögmálið');
  });
});

describe('the whole of Kanna', () => {
  it('runs prediction, prediction, subscript trap, bench, and reports completion once', () => {
    const onComplete = vi.fn();
    const onBack = vi.fn();
    render(<KannaScreen onBack={onBack} onComplete={onComplete} />);

    predict(/Minna en/);
    press('Áfram');
    predict(/Nákvæmlega/);
    press('Áfram');

    // The subscript trap: changing H₂O to H₂O₂ names another substance.
    expect(screen.getByText('3/4')).toBeTruthy();
    predict(/Já, þá eru jafn mörg atóm/);
    expect(document.body.textContent).toContain('Spáin stóðst ekki');
    expect(document.body.textContent).toContain('vetnisperoxíð');
    expect(document.body.textContent).toContain('Lágstöfunum');
    press('Áfram');

    // The bench: Áfram opens only on the lowest whole numbers.
    expect(screen.getByText('4/4')).toBeTruthy();
    const forward = () => screen.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
    const up = () => screen.getAllByRole('button', { name: /^Hækka stuðul/ });
    const units = () => document.querySelectorAll('[data-molecule-tray] [data-unit]').length;
    expect(forward().disabled).toBe(true);
    expect(units()).toBe(3);

    fireEvent.click(up()[0]); // 2 H₂
    fireEvent.click(up()[2]); // 2 H₂O
    expect(units()).toBe(5);
    expect(forward().disabled).toBe(false);
    expect(screen.getByRole('status').textContent).toMatch(/engri formúlu var breytt/);

    // A doubled set balances the atoms and is still not the answer.
    fireEvent.click(up()[0]);
    fireEvent.click(up()[0]); // 4 H₂
    fireEvent.click(up()[1]); // 2 O₂
    fireEvent.click(up()[2]);
    fireEvent.click(up()[2]); // 4 H₂O
    expect(forward().disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toMatch(/ekki lægstu heilu tölurnar/);

    const down = screen.getAllByRole('button', { name: /^Lækka stuðul/ });
    fireEvent.click(down[0]);
    fireEvent.click(down[0]);
    fireEvent.click(down[1]);
    fireEvent.click(down[2]);
    fireEvent.click(down[2]);
    expect(onComplete).not.toHaveBeenCalled();
    press('Áfram');

    expect(onComplete).toHaveBeenCalledTimes(1);
    // Nothing was counted: the result is completion, not a score.
    expect(document.querySelector('[data-result]')?.textContent).toBe('Lokið');
    expect(screen.queryByRole('button', { name: 'Æfa aftur' })).toBeNull();
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
