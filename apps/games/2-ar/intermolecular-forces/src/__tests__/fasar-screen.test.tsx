// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { FasarScreen } from '../components/FasarScreen';
import { clockPastNextGuard } from './next-guard-clock';
import { FASAR, advance, button, playFasar, radioWith, radios, startFasar } from './playthrough';

/**
 * Fasabreytingar og fasarit: a practice beside the levels, on the one interface for games
 * (docs/game-ux-standard.md). A teaching page with the heating curve, ending `Byrja`, then ten
 * questions through the shared loop: a wrong first try names the slip and keeps the answer
 * back, a second wrong one prints the answer, the working and the book's place.
 *
 * It used to check a choice the moment it was tapped and a number once, and printed
 * `Ekki rétt. Svarið er …` at the first slip.
 *
 * Queries are scoped to each rendered container (the repo runs vitest with `retry: 2` and no
 * RTL auto-cleanup).
 */

clockPastNextGuard();

let unmount: (() => void) | null = null;

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  unmount?.();
  unmount = null;
});

function start() {
  const section = startFasar();
  unmount = section.unmount;
  return section.container;
}

const field = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[aria-label^="Svar í"]')!;
const type = (container: HTMLElement, value: string) =>
  fireEvent.change(field(container), { target: { value } });
const check = (container: HTMLElement) => fireEvent.click(button(container, 'Athuga'));
const buttonTexts = (container: HTMLElement) =>
  [...container.querySelectorAll('button')].map((b) => b.textContent?.trim());
const verdict = (container: HTMLElement) =>
  container.querySelector('[aria-label="Niðurstaða"]')?.textContent ?? '';

describe('Fasabreytingar og fasarit', () => {
  it('opens from the menu with its title focused', () => {
    const rendered = render(<App />);
    unmount = rendered.unmount;
    fireEvent.click(rendered.container.querySelector('[data-level-card="fasar"]')!);
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Fasabreytingar og fasarit');
  });

  it('teaches before it asks: the heating curve holds 0 °C while the ice melts', () => {
    const rendered = render(<FasarScreen onBack={vi.fn()} onComplete={vi.fn()} />);
    unmount = rendered.unmount;
    const view = within(rendered.container);
    expect(rendered.container.querySelector('input[aria-label^="Svar í"]')).toBeNull();
    const slider = view.getByLabelText(/Varmi sem bætt er við/);
    fireEvent.change(slider, { target: { value: '20' } });
    expect(view.getByText(/Hitastig:/).textContent).toMatch(/0 °C.*bráðnar/);
    fireEvent.change(slider, { target: { value: '30' } });
    expect(view.getByText(/Hitastig:/).textContent).toMatch(/0 °C.*bráðnar/);

    fireEvent.click(button(rendered.container, 'Byrja'));
    expect(field(rendered.container)).not.toBeNull();
    expect(rendered.container.textContent).toContain(`1/${FASAR.length}`);
  });

  it('plays all ten right and ends with the count', () => {
    const run = playFasar(() => 'correct');
    expect(run.total).toBe(10);
    expect(run.correct).toBe(10);
    expect(run.result).toContain('10 af 10 rétt');
    expect(run.verdicts.every(([first]) => first.includes('Rétt!'))).toBe(true);
  });

  it('names the slip first, and gives the answer, working and source after a second miss', () => {
    const container = start();
    // The heat of warming alone, without the melting and the boiling.
    type(container, '65,7');
    check(container);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Þú reiknaðir aðeins hitabreytinguna');
    expect(container.textContent).not.toContain('Rétt svar');
    expect(container.textContent).not.toContain('415');
    expect(container.textContent).not.toContain('Heimild:');

    fireEvent.click(button(container, 'Reyna aftur'));
    // The number stays in the field, to be corrected.
    expect(field(container).value).toBe('65,7');
    check(container);
    expect(verdict(container)).toContain('Rétt svar: 415,5 kJ.');
    expect(verdict(container)).toContain('Þú reiknaðir aðeins hitabreytinguna');
    expect(verdict(container)).toContain('Heimild: kafli 10, „Fasabreytingar“');
    expect(buttonTexts(container)).not.toContain('Reyna aftur');
    expect(buttonTexts(container)).toContain('Næsta');
  });

  it('gives the method when a wrong number matches no slip', () => {
    const container = start();
    type(container, '9999');
    check(container);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Leggðu saman varmann á hverjum kafla ferilsins');
    expect(verdict(container)).not.toContain('Rétt svar');
  });

  it('counts a right second try', () => {
    const container = start();
    type(container, '65,7');
    check(container);
    fireEvent.click(button(container, 'Reyna aftur'));
    type(container, '415');
    check(container);
    expect(verdict(container)).toContain('Rétt!');
    expect(verdict(container)).toContain('Heimild:');
  });

  it('asks again for text that is not a number, and takes no try for it', () => {
    const container = start();
    type(container, 'mikið');
    check(container);
    const alert = container.querySelector('[role="alert"]')!;
    expect(alert.textContent).toBe('Skrifaðu svarið sem tölu í kJ, t.d. 12,5.');
    expect(verdict(container)).toBe('');

    // Both tries are still there.
    type(container, '65,7');
    check(container);
    expect(container.textContent).not.toContain('Skrifaðu svarið sem tölu');
    expect(verdict(container)).toContain('Rangt');
    expect(button(container, 'Reyna aftur')).toBeTruthy();
  });

  it('shows the slip of a wrong option, keeps the answer back and clears the choice', () => {
    const container = start();
    type(container, '415');
    check(container);
    advance(container);

    const item = FASAR[1];
    if (item.kind !== 'val') throw new Error('the second question is a choice');
    // Nothing is checked on a tap: the pick waits for Athuga.
    fireEvent.click(radioWith(container, 'Hann eykur hreyfiorku sameindanna'));
    expect(verdict(container)).toBe('');
    check(container);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Meðalhreyfiorka sameindanna');
    expect(verdict(container)).not.toContain('Rétt svar');
    expect(verdict(container)).not.toContain(item.working[0]);

    fireEvent.click(button(container, 'Reyna aftur'));
    expect(radios(container).some((el) => el.getAttribute('aria-checked') === 'true')).toBe(false);
    fireEvent.click(radioWith(container, 'Hann tapast allur út í umhverfið'));
    check(container);
    expect(verdict(container)).toContain(`Rétt svar: ${item.options[0].text}.`);
    expect(verdict(container)).toContain(item.working[0]);
  });

  it('offers the options of a choice in varying order', () => {
    const item = FASAR[1];
    if (item.kind !== 'val') throw new Error('the second question is a choice');
    const first = new Set<string>();
    for (let run = 0; run < 12; run++) {
      const { container, unmount: done } = startFasar();
      type(container, '415');
      check(container);
      advance(container);
      const shown = radios(container).map((el) => el.textContent ?? '');
      expect([...shown].sort()).toEqual(item.options.map((o) => o.text).sort());
      first.add(shown[0]);
      done();
    }
    // The data lists the right option first; the screen must not.
    expect(first.size).toBeGreaterThan(1);
  });
});
