/**
 * Ethers, esters, amines, amides and cis/trans in Stig 3 (year-2 plan, Phase 4; Siggi,
 * 2026-11-15). The book teaches each in kafli 20 (m68846–m68849) and the platform named none of
 * them. These tests hold the new items to what the book says and to their own claims: where an
 * explanation says two compounds are isomers, their molecular formulas are counted here.
 */
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { clockPastGuards } from './play';
import { LEVEL3_CHALLENGES, Level3 } from '../components/Level3';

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
  /** The three pages' text and their group cards, read on the way to the questions. */
  function readPages() {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    const pages: { text: string; cards: string[] }[] = [];
    for (let page = 0; page < 3; page++) {
      pages.push({
        text: container.textContent ?? '',
        cards: [...container.querySelectorAll('[data-group-card]')].map((card) =>
          card.getAttribute('data-group-card')!
        ),
      });
      if (page === 2) {
        expect(ui.getByRole('img', { name: /cis-bút-2-en.*trans-bút-2-en/ })).toBeTruthy();
        expect(ui.getByRole('button', { name: 'Byrja' })).toBeTruthy();
      } else {
        fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
      }
    }
    return pages;
  }

  it('teach the four new groups and then cis and trans before the questions', () => {
    const [first, second, third] = readPages();
    expect(first.cards).toHaveLength(4);
    expect(second.cards).toHaveLength(4);
    for (const [i, name] of ['Eter', 'Ester', 'Amín', 'Amíð'].entries()) {
      expect(second.cards[i].startsWith(name), name).toBe(true);
    }
    // An ether is named with a prefix, where the other groups have a suffix.
    expect(second.text).toContain('Forskeyti');
    expect(third.cards).toEqual([]);
    expect(third.text).toContain('cis-bút-2-en');
    expect(third.text).toContain('trans-bút-2-en');
    expect(third.text).toMatch(/ekki um tvítengi/);
  });

  it('spell karbónýl as the book does', () => {
    const text = readPages()
      .map((page) => page.text)
      .join(' ');
    expect(text).toContain('Karbónýlhópur');
    expect(text).not.toMatch(/karbonýl/i);
  });
});
