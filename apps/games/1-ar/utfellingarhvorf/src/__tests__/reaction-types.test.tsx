import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { ReactionTypesScreen } from '../components/ReactionTypesScreen';
import {
  COMBUSTION_TOO,
  REACTION_ITEMS,
  TYPE_LABEL,
  TYPE_ORDER,
  TYPE_SIGN,
  type ReactionType,
} from '../data/reaction-types';

clockPastNextGuard();

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('reaction types (book ch04/m68710)', () => {
  it('every kind appears at least twice, and the items are not grouped by kind', () => {
    for (const t of TYPE_ORDER) {
      expect(REACTION_ITEMS.filter((i) => i.type === t).length).toBeGreaterThanOrEqual(2);
    }
    for (let i = 1; i < REACTION_ITEMS.length; i++) {
      expect(REACTION_ITEMS[i].type).not.toBe(REACTION_ITEMS[i - 1].type);
    }
  });

  it('every precipitation item forms a solid from two solutions', () => {
    for (const item of REACTION_ITEMS.filter((i) => i.type === 'utfelling')) {
      const [left, right] = item.equation.split('→');
      expect(left.match(/\(aq\)/g)?.length).toBe(2);
      expect(right).toMatch(/\(s\)/);
    }
  });

  it('every item that forms a solid without being precipitation says why', () => {
    for (const item of REACTION_ITEMS) {
      const right = item.equation.split('→')[1];
      if (item.type !== 'utfelling' && /\(s\)/.test(right)) expect(item.note).toBeTruthy();
    }
  });
});

/**
 * The practice on the one loop (`docs/game-ux-standard.md`, 2026-12-22): a page
 * that says what the four kinds are, then one equation at a time. A wrong
 * first try is told what the chosen kind looks like and asked whether that is
 * here, never the answer; the second wrong try prints it.
 *
 * Queries are scoped to the rendered container (vitest runs with `retry: 2`
 * and no RTL auto-cleanup).
 */
describe('the practice', () => {
  const mount = () => {
    const onComplete = vi.fn();
    const view = render(<ReactionTypesScreen onComplete={onComplete} onBack={() => {}} />);
    return { ...view, onComplete, ui: within(view.container) };
  };
  const panel = (root: HTMLElement) => root.querySelector('.feedback-panel')?.textContent ?? '';
  const other = (type: ReactionType) => TYPE_ORDER.find((t) => t !== type)!;
  const pick = (root: HTMLElement, type: ReactionType) => {
    const ui = within(root);
    fireEvent.click(ui.getByRole('radio', { name: TYPE_LABEL[type] }));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
  };
  const leave = (root: HTMLElement) => {
    const ui = within(root);
    fireEvent.click(
      ui.queryByRole('button', { name: 'Sjá niðurstöður' }) ??
        ui.getByRole('button', { name: 'Næsta' })
    );
  };

  it('opens on a page that says what each kind looks like, and asks nothing yet', () => {
    const { container, ui, unmount } = mount();
    expect(ui.getByRole('heading', { level: 1, name: 'Hvers konar hvarf?' })).toBeTruthy();
    for (const t of TYPE_ORDER) {
      expect(container.textContent).toContain(TYPE_LABEL[t]);
      expect(container.textContent).toContain(TYPE_SIGN[t]);
    }
    expect(ui.queryByRole('radio')).toBeNull();

    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(ui.getAllByRole('radio')).toHaveLength(TYPE_ORDER.length);
    expect(container.textContent).toContain(REACTION_ITEMS[0].equation);
    expect(ui.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    unmount();
  });

  it('a wrong first try asks about the kind that was chosen, and does not give the answer', () => {
    const { container, ui, unmount } = mount();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    const item = REACTION_ITEMS[0];
    const wrong = other(item.type);
    pick(container, wrong);

    expect(panel(container)).toContain('Rangt');
    expect(panel(container)).toContain(`${TYPE_LABEL[wrong]}: ${TYPE_SIGN[wrong]} Sést það hér?`);
    expect(panel(container)).not.toContain('Rétt svar:');
    expect(panel(container)).not.toContain(TYPE_LABEL[item.type]);
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    // "Reyna aftur" clears the choice and returns focus to the kinds.
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    const group = ui.getByRole('radiogroup', { name: 'Hvers konar hvarf?' });
    expect(document.activeElement).toBe(group);
    expect(group.querySelector('[aria-checked="true"]')).toBeNull();
    unmount();
  });

  it('tells a student who calls a combustion redox that it is that too, and not which kind it is', () => {
    const { container, ui, unmount } = mount();
    expect(container.textContent).toContain(COMBUSTION_TOO);
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    for (const item of REACTION_ITEMS) {
      if (item.type === 'bruni') {
        pick(container, 'redox');
        expect(panel(container)).toContain('Þetta er líka redox-hvarf');
        expect(panel(container)).not.toContain('Sést það hér?');
        expect(panel(container)).not.toContain(TYPE_LABEL.bruni);
        break;
      }
      pick(container, item.type);
      leave(container);
    }
    unmount();
  });

  it('plays every item: a right second try counts, a second wrong try prints the answer', () => {
    const { container, ui, onComplete, unmount } = mount();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    const n = REACTION_ITEMS.length;

    REACTION_ITEMS.forEach((item, i) => {
      expect(container.textContent).toContain(`${i + 1}/${n}`);
      expect(container.textContent).not.toMatch(/\d+ af \d+ rétt/);
      if (i === 0) {
        // Wrong twice: the answer is printed, and there is nothing to try again.
        pick(container, other(item.type));
        fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
        pick(container, other(item.type));
        expect(panel(container)).toContain(`Rétt svar: ${TYPE_LABEL[item.type]}.`);
        expect(panel(container)).toContain(TYPE_SIGN[item.type]);
        expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
        leave(container);
        return;
      }
      if (i === 1) {
        pick(container, other(item.type));
        fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
      }
      pick(container, item.type);
      expect(panel(container)).toContain('Rétt!');
      expect(panel(container)).toContain(TYPE_SIGN[item.type]);
      if (item.note) expect(panel(container)).toContain(item.note);
      leave(container);
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(n - 1, n);
    expect(container.textContent).toContain(`${n - 1} af ${n} rétt`);
    expect(ui.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(container.textContent).toContain(`1/${n}`);
    expect(container.textContent).toContain(REACTION_ITEMS[0].equation);
    unmount();
  }, 30_000);
});
