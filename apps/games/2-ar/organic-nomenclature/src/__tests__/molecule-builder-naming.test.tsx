// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { MoleculeBuilder } from '../components/MoleculeBuilder';

/**
 * Part 1's Sameindasmiður names whatever chain the student builds, so every name and formula
 * it prints is something the game teaches. It used to print, for the same chains:
 *
 * - the formula `C₋₄H₁₀`, with a subscript minus before every carbon count;
 * - `ethan` and `octan`, from the English roots, beside part 1's own `etan` and `oktan`;
 * - `3-buten` for a double bond between C3 and C4, against the rule part 2 states ("Númeraðu
 *   keðjuna svo tvítengi/þrítengi fái lægstu tölu") — it is bút-1-en;
 * - `4-metýlpentan` for a branch on C4 of five, which is 2-metýlpentan;
 * - `3-metýl1-buten`, with no hyphen between the branch prefix and the locant;
 * - and a carbon with five or six bonds, since a click cycled any bond to a triple.
 *
 * Expected names are written out here from the textbook (efnafræði 2e, ch. 20), not derived
 * from the code under test. Queries are scoped to the rendered container: the repo runs
 * vitest with retries and no RTL auto-cleanup.
 */

function renderBuilder() {
  const rendered = render(<MoleculeBuilder compact={false} maxCarbons={8} initialCarbons={4} />);
  const ui = within(rendered.container);
  const text = (selector: string) =>
    rendered.container.querySelector(selector)!.textContent!.replace(/\s+/g, ' ').trim();
  return {
    ui,
    name: () => text('.text-2xl.text-center'),
    formula: () => text('span.font-mono'),
    detail: () => text('.mt-2.text-center.text-xs'),
    // Found by symbol or by name, so the naming tests do not depend on the labelling fix
    addCarbon: () => fireEvent.click(ui.getByRole('button', { name: /^(\+|Bæta við kolefni)$/ })),
    removeCarbon: () =>
      fireEvent.click(ui.getByRole('button', { name: /^(-|Fjarlægja kolefni)$/ })),
    bond: (from: number) => ui.getByRole('button', { name: new RegExp(`^Tengið milli C${from} `) }),
    addBranch: (k: number) =>
      fireEvent.click(ui.getByRole('button', { name: `Bæta við metýlhópi á C${k}` })),
  };
}

describe('Sameindasmiður: formula', () => {
  it('writes the carbon count as a plain subscript', () => {
    const b = renderBuilder();
    expect(b.formula()).toBe('C₄H₁₀');
  });
});

describe('Sameindasmiður: names use the stems the game teaches', () => {
  it('names two, three and eight carbons etan, própan and oktan', () => {
    const b = renderBuilder();
    b.removeCarbon();
    expect(b.name()).toBe('própan');
    b.removeCarbon();
    expect(b.name()).toBe('etan');
    for (let i = 0; i < 6; i++) b.addCarbon();
    expect(b.name()).toBe('oktan');
  });

  it('spells the alkyne ending -ýn and the class labels as the textbook does', () => {
    const b = renderBuilder();
    b.removeCarbon();
    b.removeCarbon();
    fireEvent.click(b.bond(1));
    expect(b.name()).toBe('eten');
    expect(b.ui.getByText('Alkeni')).toBeTruthy();
    fireEvent.click(b.bond(1));
    expect(b.name()).toBe('etýn');
  });
});

describe('Sameindasmiður: numbering gives the lowest locants', () => {
  it('numbers a double bond from the nearer end, and says which end', () => {
    const b = renderBuilder();
    fireEvent.click(b.bond(3));
    expect(b.name()).toBe('bút-1-en');
    expect(b.detail()).toBe('Tvítengi á kolefni 1 (talið frá C4)');
  });

  it('leaves a symmetric chain numbered from C1', () => {
    const b = renderBuilder();
    fireEvent.click(b.bond(2));
    expect(b.name()).toBe('bút-2-en');
    expect(b.detail()).toBe('Tvítengi á kolefni 2');
  });

  it('gives a branch the lower of its two locants', () => {
    const b = renderBuilder();
    b.addCarbon();
    b.addBranch(4);
    expect(b.name()).toBe('2-metýlpentan');
  });

  it('numbers for the multiple bond first, and joins the side group to the chain with no hyphen', () => {
    const b = renderBuilder();
    // Double bond at C3=C4 and a branch on C2: counted from C4 the bond is 1 and the branch 3
    fireEvent.click(b.bond(3));
    b.addBranch(2);
    expect(b.name()).toBe('3-metýlbút-1-en');
    expect(b.formula()).toBe('C₅H₁₀');
  });
});

describe('Sameindasmiður: no carbon gets a fifth bond', () => {
  it('skips a bond type that would overfill a carbon, and offers no branch there', () => {
    const b = renderBuilder();
    b.removeCarbon();
    fireEvent.click(b.bond(1));
    fireEvent.click(b.bond(1));
    // Matched with or without accents, so this test fails for the valence defect alone
    expect(b.name()).toMatch(/^pr[oó]p[yý]n$/);
    expect(b.formula()).toMatch(/^C₋?₃H₄$/);

    // C2 already has four bonds (three to C1, one to C3): C2–C3 can only stay single
    fireEvent.click(b.bond(2));
    expect(b.bond(2).getAttribute('aria-label')).toMatch(/eintengi/);
    expect(b.formula()).toBe('C₃H₄');
    expect(b.ui.queryByRole('button', { name: 'Bæta við metýlhópi á C2' })).toBeNull();
  });

  it('still lets a double bond sit beside a single one and a branch', () => {
    const b = renderBuilder();
    b.addBranch(2);
    fireEvent.click(b.bond(1));
    expect(b.name()).toBe('2-metýlbút-1-en');
    expect(b.formula()).toBe('C₅H₁₀');
    // A triple bond would give C2 five bonds, so the next click returns it to single
    fireEvent.click(b.bond(1));
    expect(b.name()).toBe('2-metýlbútan');
  });
});

describe('Sameindasmiður: the carbon-count buttons say what they do', () => {
  it('names the add and remove buttons', () => {
    const b = renderBuilder();
    expect(b.ui.getByRole('button', { name: 'Bæta við kolefni' })).toBeTruthy();
    expect(b.ui.getByRole('button', { name: 'Fjarlægja kolefni' })).toBeTruthy();
  });
});

/**
 * A second multiple bond was allowed and only one was named: CH₂=CH–CH=CH₂ showed as
 * the butene with one double bond (decisions item 91). The level teaches alkenes and alkynes, and the book has no
 * Icelandic for diynes or enynes, so the builder now holds a molecule to one multiple bond and
 * says why when a click is refused.
 */
describe('Sameindasmiður: one multiple bond', () => {
  it('refuses a second double or triple bond, and says why', () => {
    const b = renderBuilder();
    fireEvent.click(b.bond(1));
    expect(b.name()).toBe('bút-1-en');
    expect(b.ui.getByRole('status').textContent).toBe('');

    fireEvent.click(b.bond(3));
    expect(b.bond(3).getAttribute('aria-label')).toMatch(/: eintengi\./);
    expect(b.name()).toBe('bút-1-en');
    expect(b.ui.getByRole('status').textContent).toMatch(/eitt tvítengi eða eitt þrítengi/);
  });

  it('allows it again once the first is single, and clears the note', () => {
    const b = renderBuilder();
    fireEvent.click(b.bond(1));
    fireEvent.click(b.bond(3));
    // double → triple → single
    fireEvent.click(b.bond(1));
    fireEvent.click(b.bond(1));
    fireEvent.click(b.bond(3));
    expect(b.name()).toBe('bút-1-en');
    expect(b.bond(3).getAttribute('aria-label')).toMatch(/: tvítengi\./);
    expect(b.ui.getByRole('status').textContent).toBe('');
  });
});
