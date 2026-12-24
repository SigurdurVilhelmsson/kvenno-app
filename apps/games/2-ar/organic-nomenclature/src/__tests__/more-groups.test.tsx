/**
 * Ethers, esters, amines, amides and cis/trans in Stig 3 (year-2 plan, Phase 4; Siggi,
 * 2026-11-15). The book teaches each in kafli 20 (m68846–m68849) and the platform named none of
 * them. These tests hold the items to what the book says and to their own claims: where an
 * explanation says two compounds are isomers, their molecular formulas are counted here.
 *
 * Of these the course teaches the ester alone; ethers, amines, amides and cis and trans belong
 * to the elective course (Siggi, 2026-12-23), so their pages and questions are the level's
 * Ítarefni, opened from its result. `extras-marked.test.tsx` holds the marks and the count.
 */
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LEVEL3_CHALLENGES, LEVEL3_ITEMS, Level3 } from '../components/Level3';
import { answerThrough, clockPastGuards } from './play';

/** Atoms in a condensed formula such as CH₃CH₂OCH₂CH₃ or (CH₃)₂NH; one level of brackets. */
function atoms(formula: string): Record<string, number> {
  const plain = formula.replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080));
  const count = (text: string, times: number, into: Record<string, number>) => {
    for (const [, el, n] of text.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
      into[el] = (into[el] ?? 0) + (n ? Number(n) : 1) * times;
    }
  };
  const out: Record<string, number> = {};
  const rest = plain.replace(/\(([^)]*)\)(\d*)/g, (_, inner: string, n: string) => {
    count(inner, n ? Number(n) : 1, out);
    return '';
  });
  count(rest, 1, out);
  return out;
}

const byId = (id: number) => {
  const c = LEVEL3_CHALLENGES.find((x) => x.id === id);
  if (!c) throw new Error(`no challenge ${id}`);
  return c;
};

// A teaching page's button ignores a press within 400 ms of its page opening.
clockPastGuards();

describe('the new items', () => {
  it('ask about each of the four groups and about cis and trans', () => {
    const answers = LEVEL3_CHALLENGES.map((c) => c.correctAnswer);
    expect(answers).toEqual(
      expect.arrayContaining([
        'Eter (C–O–C)',
        'Amíð (-CONH₂)',
        'etoxýetan',
        'metýletanat',
        'dímetýlamín',
        'cis-bút-2-en',
        'pent-2-en',
      ])
    );
    expect(LEVEL3_CHALLENGES.filter((c) => c.type === 'isomer')).toHaveLength(3);
  });

  it('offer four different options, the answer among them', () => {
    for (const c of LEVEL3_CHALLENGES) {
      expect(new Set(c.options).size, `challenge ${c.id}`).toBe(4);
      expect(c.options, `challenge ${c.id}`).toContain(c.correctAnswer);
    }
  });

  it('name compounds that have the formula asked about', () => {
    // CH₃CH₂OCH₂CH₃ and bútan-1-ól, CH₃CH₂CH₂CH₂OH, are both C₄H₁₀O, as challenge 13 says.
    expect(atoms(byId(13).formula!)).toEqual(atoms('CH₃CH₂CH₂CH₂OH'));
    expect(atoms(byId(13).formula!)).toEqual({ C: 4, H: 10, O: 1 });
    // Dímetýlamín and etýlamín, CH₃CH₂NH₂, are both C₂H₇N, as challenge 15 says.
    expect(atoms(byId(15).formula!)).toEqual(atoms('CH₃CH₂NH₂'));
    expect(atoms(byId(15).formula!)).toEqual({ C: 2, H: 7, N: 1 });
    // Metýletanat and its reversed distractor, etýlmetanat (HCOOCH₂CH₃), are isomers too:
    // the name, not the formula, says which way round the ester is.
    expect(atoms(byId(14).formula!)).toEqual(atoms('HCOOCH₂CH₃'));
  });

  it('say amide, not amine, where the nitrogen sits on a carbonyl carbon', () => {
    const amide = byId(12);
    expect(amide.formula).toMatch(/CONH₂$/);
    expect(amide.options).toContain('Amín (-NH₂)');
  });
});

describe('the teaching pages', () => {
  interface Page {
    heading: string;
    text: string;
    cards: string[];
  }
  /**
   * The level's four pages, read on the way through it: the two taught ones, then, past the
   * eleven questions and the result, the two of the Ítarefni.
   */
  function readPages(): Page[] {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    const read = (): Page => ({
      heading: container.querySelector('h2')?.textContent ?? '',
      text: container.textContent ?? '',
      cards: [...container.querySelectorAll('[data-group-card]')].map((card) =>
        card.getAttribute('data-group-card')!
      ),
    });
    const pages = [read()];
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    pages.push(read());
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    answerThrough(ui, container, LEVEL3_ITEMS.length);
    fireEvent.click(ui.getByRole('button', { name: 'Opna ítarefni' }));
    pages.push(read());
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(ui.getByRole('img', { name: /cis-bút-2-en.*trans-bút-2-en/ })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Byrja' })).toBeTruthy();
    pages.push(read());
    return pages;
  }

  it('teach the four groups and the ester, and the rest as Ítarefni after the result', () => {
    const [first, ester, extras, isomers] = readPages();
    expect(first.cards).toHaveLength(4);
    expect(ester.heading).toBe('Ester');
    expect(ester.cards).toHaveLength(1);
    expect(ester.cards[0].startsWith('Ester')).toBe(true);
    expect(extras.heading).toContain('Eter, amín og amíð');
    for (const [i, name] of ['Eter', 'Amín', 'Amíð'].entries()) {
      expect(extras.cards[i].startsWith(name), name).toBe(true);
    }
    expect(extras.cards).toHaveLength(3);
    // An ether is named with a prefix, where the other groups have a suffix.
    expect(extras.text).toContain('Forskeyti');
    expect(isomers.cards).toEqual([]);
    expect(isomers.text).toContain('cis-bút-2-en');
    expect(isomers.text).toContain('trans-bút-2-en');
    expect(isomers.text).toMatch(/ekki um tvítengi/);
  });

  it('spell karbónýl as the book does', () => {
    const text = readPages()
      .map((page) => page.text)
      .join(' ');
    expect(text).toContain('Karbónýlhópur');
    expect(text).not.toMatch(/karbonýl/i);
  });
});
