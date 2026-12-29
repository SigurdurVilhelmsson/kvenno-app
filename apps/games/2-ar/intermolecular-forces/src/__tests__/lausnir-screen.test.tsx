// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { LausnirScreen } from '../components/LausnirScreen';
import { clockPastNextGuard } from './next-guard-clock';
import { LAUSNIR, advance, button, playLausnir, radioWith, startLausnir } from './playthrough';

/**
 * Samþynningareiginleikar: a practice beside the levels, on the one interface for games
 * (docs/game-ux-standard.md). A teaching page with the particle picture, ending `Byrja`, then
 * the questions through the shared loop: a wrong first try names the slip and keeps the answer
 * back, a second wrong one prints the answer, the working and the book's place.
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
  const section = startLausnir();
  unmount = section.unmount;
  return section.container;
}

const field = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[aria-label^="Svar í"]')!;
const type = (container: HTMLElement, value: string) =>
  fireEvent.change(field(container), { target: { value } });
const check = (container: HTMLElement) => fireEvent.click(button(container, 'Athuga'));
const verdict = (container: HTMLElement) =>
  container.querySelector('[aria-label="Niðurstaða"]')?.textContent ?? '';

describe('Samþynningareiginleikar', () => {
  it('opens from the menu with its title focused', () => {
    const rendered = render(<App />);
    unmount = rendered.unmount;
    fireEvent.click(rendered.container.querySelector('[data-level-card="lausnir"]')!);
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Samþynningareiginleikar');
  });

  it('teaches before it asks: NaCl moves the freezing point twice as far as sucrose', () => {
    const rendered = render(<LausnirScreen onBack={vi.fn()} onComplete={vi.fn()} />);
    unmount = rendered.unmount;
    const view = within(rendered.container);
    expect(rendered.container.querySelector('input[aria-label^="Svar í"]')).toBeNull();
    const reading = () => view.getByText(/^Eindir í hverju kg/).textContent ?? '';
    expect(reading()).toMatch(/frostmark [−-]1,86 °C/);
    fireEvent.click(view.getByRole('button', { name: 'NaCl' }));
    expect(reading()).toMatch(/frostmark [−-]3,72 °C/);

    fireEvent.click(button(rendered.container, 'Byrja'));
    expect(field(rendered.container)).not.toBeNull();
    expect(rendered.container.textContent).toContain(`1/${LAUSNIR.length}`);
  });

  it('plays every question right and ends with the count', () => {
    const n = LAUSNIR.length;
    const run = playLausnir(() => 'correct');
    expect(run.total).toBe(n);
    expect(run.correct).toBe(n);
    expect(run.result).toContain(`${n} af ${n} rétt`);
    expect(run.verdicts.every(([first]) => first.includes('Rétt!'))).toBe(true);
  });

  it('names the slip first, and gives the answer, working and source after a second miss', () => {
    const container = start();
    // The lowering of the vapour pressure, not the pressure itself.
    type(container, '0,036');
    check(container);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Þetta er lækkun gufunarþrýstingsins');
    expect(verdict(container)).not.toContain('Rétt svar');
    expect(verdict(container)).not.toContain('0,142');
    expect(container.textContent).not.toContain('Heimild:');

    fireEvent.click(button(container, 'Reyna aftur'));
    expect(field(container).value).toBe('0,036');
    check(container);
    expect(verdict(container)).toContain('Rétt svar: 0,142 atm.');
    expect(verdict(container)).toContain('Heimild: kafli 11, „Samþynningareiginleikar“');
  });

  it('gives the method when a wrong number matches no slip', () => {
    const container = start();
    type(container, '9999');
    check(container);
    expect(verdict(container)).toContain('Lögmál Raoults: P = X(leysis) · P°.');
    expect(verdict(container)).not.toContain('Rétt svar');
  });

  it('asks again for text that is not a number, and takes no try for it', () => {
    const container = start();
    type(container, 'lítið');
    check(container);
    expect(container.querySelector('[role="alert"]')!.textContent).toBe(
      'Skrifaðu svarið sem tölu í atm, t.d. 12,5.'
    );
    expect(verdict(container)).toBe('');
    type(container, '0,036');
    check(container);
    expect(button(container, 'Reyna aftur')).toBeTruthy();
  });

  it('keeps the answer back after a wrong choice, and waits for Athuga', () => {
    const container = start();
    const at = LAUSNIR.findIndex((item) => item.kind === 'val');
    for (let i = 0; i < at; i++) {
      const item = LAUSNIR[i];
      if (item.kind !== 'tala') throw new Error('a number is expected before the first choice');
      type(container, item.answer);
      check(container);
      expect(verdict(container), item.id).toContain('Rétt!');
      advance(container);
    }
    const item = LAUSNIR[at];
    if (item.kind !== 'val') throw new Error('a choice is expected');
    const wrong = item.options[1];
    fireEvent.click(radioWith(container, wrong.text));
    expect(verdict(container)).toBe('');
    check(container);
    expect(verdict(container)).toContain('Rangt');
    if (wrong.slip) expect(verdict(container)).toContain(wrong.slip);
    expect(verdict(container)).not.toContain('Rétt svar');
    expect(verdict(container)).not.toContain(item.working[0]);
  });
});
