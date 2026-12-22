// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { ReactionKindsScreen } from '../components/ReactionKindsScreen';
import {
  COMBUSTION_RULE,
  KIND_EXAMPLE,
  KIND_ITEMS,
  KIND_LABEL,
  KIND_ORDER,
  PRODUCT_ITEMS,
  REACTION_KIND_ITEMS,
  type Kind,
  type ReactionKindItem,
} from '../data/reaction-kinds';
import type { Reaction } from '../data/reactions';
import { checkBalance } from '../utils/balanceChecker';

/**
 * Tegundir efnahvarfa: samruni, niðurbrot and bruni, the three kinds the
 * spring course teaches in 3.2. The data is checked against the chemistry
 * (every equation balances, every declared kind is what the equation is), and
 * the practice is played through the real buttons.
 */

clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = () => {};
  window.scrollBy = () => {};
});

afterEach(() => {
  cleanup();
});

const SUBSCRIPT: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

interface Term {
  coefficient: number;
  formula: string;
  atoms: Record<string, number>;
}

/** `2 KClO₃(s)` → coefficient 2, formula KClO₃, atoms K 1, Cl 1, O 3. */
function parseTerm(text: string): Term {
  const match = text.trim().match(/^(\d+)?\s*([^\s(]+)(?:\((?:s|l|g|aq)\))?$/);
  if (!match) throw new Error(`cannot read "${text}"`);
  const formula = match[2];
  const plain = [...formula].map((ch) => SUBSCRIPT[ch] ?? ch).join('');
  const atoms: Record<string, number> = {};
  for (const [, element, count] of plain.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    atoms[element] = (atoms[element] ?? 0) + Number(count || 1);
  }
  return { coefficient: Number(match[1] ?? 1), formula, atoms };
}

function parseEquation(equation: string): { reactants: Term[]; products: Term[] } {
  const [left, right] = equation.split('→');
  return {
    reactants: left.split(' + ').map(parseTerm),
    products: right.split(' + ').map(parseTerm),
  };
}

function total(terms: Term[]): Record<string, number> {
  const sum: Record<string, number> = {};
  for (const term of terms)
    for (const [element, n] of Object.entries(term.atoms))
      sum[element] = (sum[element] ?? 0) + n * term.coefficient;
  return sum;
}

/** What each kind is, read off the shape of the equation. */
const IS: Record<Kind, (reactants: string[], products: string[]) => boolean> = {
  samruni: (reactants, products) => reactants.length >= 2 && products.length === 1,
  nidurbrot: (reactants, products) => reactants.length === 1 && products.length >= 2,
  bruni: (reactants) => reactants.includes('O₂'),
};

describe('the equations to recognise', () => {
  it.each(KIND_ITEMS.map((item) => [item.id, item] as const))('%s balances', (_id, item) => {
    const { reactants, products } = parseEquation(item.equation);
    expect(total(reactants)).toEqual(total(products));
  });

  it.each(KIND_ITEMS.map((item) => [item.id, item] as const))(
    '%s is every kind it declares and no other',
    (_id, item) => {
      const { reactants, products } = parseEquation(item.equation);
      const is = KIND_ORDER.filter((kind) =>
        IS[kind](
          reactants.map((t) => t.formula),
          products.map((t) => t.formula)
        )
      );
      expect([...item.kinds].sort()).toEqual([...is].sort());
    }
  );

  it.each(KIND_ORDER)('the teaching example of %s balances and is that kind only', (kind) => {
    const { reactants, products } = parseEquation(KIND_EXAMPLE[kind].equation);
    expect(total(reactants)).toEqual(total(products));
    const is = KIND_ORDER.filter((k) =>
      IS[k](
        reactants.map((t) => t.formula),
        products.map((t) => t.formula)
      )
    );
    expect(is).toEqual([kind]);
  });

  it('teaches with examples it does not ask about later', () => {
    const asked = [
      ...KIND_ITEMS.map((item) => parseEquation(item.equation).reactants),
      ...PRODUCT_ITEMS.flatMap((item) =>
        item.type === 'kind' ? [] : [item.reaction.reactants.map((m) => ({ formula: m.formula }))]
      ),
    ].map((side) =>
      side
        .map((t) => t.formula)
        .sort()
        .join('+')
    );
    for (const kind of KIND_ORDER) {
      const example = parseEquation(KIND_EXAMPLE[kind].equation)
        .reactants.map((t) => t.formula)
        .sort()
        .join('+');
      expect(asked).not.toContain(example);
    }
  });

  it('asks about each kind at least once, and once about a reaction that is two', () => {
    for (const kind of KIND_ORDER) {
      expect(KIND_ITEMS.some((item) => item.kinds.includes(kind))).toBe(true);
    }
    expect(KIND_ITEMS.filter((item) => item.kinds.length === 2).map((item) => item.id)).toEqual([
      'vetni',
    ]);
  });

  it('teaches the three kinds Siggi named and no displacement', () => {
    expect(KIND_ORDER.map((kind) => KIND_LABEL[kind])).toEqual([
      'Samrunaefnahvarf',
      'Niðurbrotsefnahvarf',
      'Brunaefnahvarf',
    ]);
  });
});

const withReaction = PRODUCT_ITEMS.filter(
  (item): item is Extract<ReactionKindItem, { reaction: Reaction }> => item.type !== 'kind'
);

describe('the reactions to predict and balance', () => {
  it.each(withReaction.map((item) => [item.id, item] as const))(
    '%s is balanced in the lowest whole numbers',
    (_id, item) => {
      const { reactants, products } = item.reaction;
      const result = checkBalance(
        reactants,
        products,
        reactants.map((m) => m.coefficient),
        products.map((m) => m.coefficient)
      );
      expect(result.isBalanced).toBe(true);
      expect(result.isReduced).toBe(true);
      // Not already balanced at 1, 1, 1: there is something to do.
      const ones = checkBalance(
        reactants,
        products,
        reactants.map(() => 1),
        products.map(() => 1)
      );
      expect(ones.isBalanced).toBe(false);
    }
  );

  const predictions = PRODUCT_ITEMS.filter(
    (item): item is Extract<ReactionKindItem, { type: 'products' }> => item.type === 'products'
  );

  it.each(predictions.map((item) => [item.id, item] as const))(
    '%s offers its answer once, and the answer is what the equation forms',
    (_id, item) => {
      expect(item.options.filter((option) => option === item.right)).toHaveLength(1);
      expect(new Set(item.options).size).toBe(item.options.length);
      expect(item.right).toBe(item.reaction.products.map((m) => m.formula).join(' + '));
      expect(
        IS[item.kind](
          item.reaction.reactants.map((m) => m.formula),
          item.reaction.products.map((m) => m.formula)
        )
      ).toBe(true);
    }
  );

  it('follows every prediction with the same reaction to balance', () => {
    predictions.forEach((item) => {
      const at = PRODUCT_ITEMS.indexOf(item);
      const next = PRODUCT_ITEMS[at + 1];
      expect(next.type).toBe('balance');
      expect(next.type === 'balance' && next.reaction).toBe(item.reaction);
    });
    expect(predictions.map((item) => item.kind).sort()).toEqual([...KIND_ORDER].sort());
  });
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent ?? '';
const RIGHT = /Rétt!/;
const WRONG = /Rangt/;

/** Render the practice past its teaching page. */
function start(onComplete: (correct: number, total: number) => void = () => {}) {
  render(<ReactionKindsScreen onBack={() => {}} onComplete={onComplete} />);
  press('Byrja');
}

function balance(reaction: Reaction) {
  const up = screen.getAllByRole('button', { name: /^Hækka stuðul/ });
  const spinners = screen.getAllByRole('spinbutton');
  [...reaction.reactants, ...reaction.products].forEach((m, i) => {
    while (Number(spinners[i].getAttribute('aria-valuenow')) < m.coefficient)
      fireEvent.click(up[i]);
  });
}

/** Answer the item on screen correctly, with `kindChoice` choosing among a two-kind item's answers. */
function answer(item: ReactionKindItem, kindChoice = 0) {
  if (item.type === 'kind')
    pick(KIND_LABEL[item.kinds[Math.min(kindChoice, item.kinds.length - 1)]]);
  else if (item.type === 'products') pick(item.right);
  else balance(item.reaction);
  press('Athuga');
}

describe('the teaching page', () => {
  it('names the three kinds, each with its sign and an example, before anything is asked', () => {
    render(<ReactionKindsScreen onBack={() => {}} onComplete={() => {}} />);
    const page = document.body.textContent ?? '';
    for (const kind of KIND_ORDER) {
      expect(page).toContain(KIND_LABEL[kind]);
      expect(page).toContain(KIND_EXAMPLE[kind].equation);
    }
    // What a combustion forms is taught here, because it is asked for later.
    expect(page).toContain(COMBUSTION_RULE);
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
    press('Byrja');
    expect(screen.getByText(`1/${REACTION_KIND_ITEMS.length}`)).toBeTruthy();
  });
});

describe('the practice', () => {
  it.each([0, 1])('can be played to a perfect count (two-kind answer %i)', (kindChoice) => {
    const onComplete = vi.fn();
    start(onComplete);

    REACTION_KIND_ITEMS.forEach((item, i) => {
      expect(screen.getByText(`${i + 1}/${REACTION_KIND_ITEMS.length}`)).toBeTruthy();
      answer(item, kindChoice);
      expect(verdict(), item.id).toMatch(RIGHT);
      press(/^Næsta$|Sjá niðurstöður/);
    });

    const n = REACTION_KIND_ITEMS.length;
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(n, n);
    expect(document.querySelector('[data-result]')?.textContent).toBe(`${n} af ${n} rétt`);
  });

  it('cannot be checked before a kind is picked', () => {
    start();
    expect((screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });

  it('keeps the answer back after a first wrong kind, and counts a right second try', () => {
    const onComplete = vi.fn();
    start(onComplete);
    const first = KIND_ITEMS[0];
    const wrong = KIND_ORDER.find((kind) => !first.kinds.includes(kind))!;

    pick(KIND_LABEL[wrong]);
    press('Athuga');
    expect(verdict()).toMatch(WRONG);
    expect(verdict()).not.toMatch(/Rétt svar/);
    // It asks about the kind picked; it does not name the right one.
    expect(verdict()).toContain(`Þú valdir ${KIND_LABEL[wrong].toLowerCase()}.`);
    expect(verdict().toLowerCase()).not.toContain(KIND_LABEL[first.kinds[0]].toLowerCase());

    press('Reyna aftur');
    // The pick is cleared, so the same wrong answer cannot be sent again unread.
    expect(
      screen.getByRole('radio', { name: KIND_LABEL[wrong] }).getAttribute('aria-checked')
    ).toBe('false');
    answer(first);
    expect(verdict()).toMatch(RIGHT);
    press('Næsta');
    REACTION_KIND_ITEMS.slice(1).forEach((item) => {
      answer(item);
      press(/^Næsta$|Sjá niðurstöður/);
    });
    const n = REACTION_KIND_ITEMS.length;
    expect(onComplete).toHaveBeenCalledWith(n, n);
  });

  it('prints the answer after a second wrong kind and does not count it', () => {
    const onComplete = vi.fn();
    start(onComplete);
    const first = KIND_ITEMS[0];
    const wrong = KIND_ORDER.filter((kind) => !first.kinds.includes(kind));

    pick(KIND_LABEL[wrong[0]]);
    press('Athuga');
    press('Reyna aftur');
    pick(KIND_LABEL[wrong[1]]);
    press('Athuga');
    expect(verdict()).toContain(`Rétt svar: ${KIND_LABEL[first.kinds[0]]}`);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();

    press('Næsta');
    REACTION_KIND_ITEMS.slice(1).forEach((item) => {
      answer(item);
      press(/^Næsta$|Sjá niðurstöður/);
    });
    const n = REACTION_KIND_ITEMS.length;
    expect(onComplete).toHaveBeenCalledWith(n - 1, n);
  });

  it('does not answer a first wrong prediction with the products', () => {
    start();
    const at = REACTION_KIND_ITEMS.findIndex((item) => item.id === 'propan');
    REACTION_KIND_ITEMS.slice(0, at).forEach((item) => {
      answer(item);
      press('Næsta');
    });
    const propane = REACTION_KIND_ITEMS[at];
    if (propane.type !== 'products') throw new Error('propan is a prediction');
    pick(propane.options.find((option) => option !== propane.right)!);
    press('Athuga');
    expect(verdict()).toMatch(WRONG);
    expect(verdict()).toContain('brunaefnahvarf');
    expect(verdict()).not.toContain('CO₂');
    expect(verdict()).not.toContain(COMBUSTION_RULE);
  });

  it('starts every equation to balance at 1, also on a new run', () => {
    start();
    const ones = () =>
      screen.getAllByRole('spinbutton').every((el) => el.getAttribute('aria-valuenow') === '1');

    REACTION_KIND_ITEMS.forEach((item) => {
      if (item.type === 'balance') expect(ones(), item.id).toBe(true);
      answer(item);
      press(/^Næsta$|Sjá niðurstöður/);
    });
    press('Æfa aftur');
    expect(screen.getByText(`1/${REACTION_KIND_ITEMS.length}`)).toBeTruthy();
    expect(
      screen.getAllByRole('radio').every((el) => el.getAttribute('aria-checked') === 'false')
    ).toBe(true);
  });
});
