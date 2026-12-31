// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { chargeLines } from '../components/FormalChargeExample';
import { challenges as level1 } from '../data/level1';
import { challenges as level2 } from '../data/level2';
import { challenges as level3 } from '../data/level3';
import { clockPastNextGuard } from './next-guard-clock';
import { check, field, mount, radios, typeCount } from './playthrough';

/**
 * Teach before test (docs/REVIEW-QUEUE.md C6, 2026-10-01). Parts 2 and 3
 * opened on a question; the only worked example, Leiðsögn, was opt-in, offered
 * on molecule 1 alone, and walked through H₂O — the molecule the student then
 * drew. Each level now opens on a worked step about a molecule it never asks for,
 * and since 2026-12-22 part 1 opens on the teaching that used to stand on the menu.
 * Each ends in `Byrja` (docs/game-ux-standard.md).
 */

afterEach(cleanup);
clockPastNextGuard();

describe('Part 1 opens on a teaching page', () => {
  it('that says what a Lewis structure is and how valence electrons are counted', () => {
    const { ui, container } = mount(1);
    // This stood on the menu, above the level cards, until 2026-12-22.
    expect(ui.getByRole('heading', { name: 'Hvað eru Lewis-myndir?' })).toBeTruthy();
    expect(container.textContent).toContain('gildisrafeindir = flokksnúmer − 10');
    expect(container.textContent).toContain('Áttureglan');
    // The first question waits for it.
    expect(field(container)).toBeNull();
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(ui.getByRole('heading', { name: level1[0].title })).toBeTruthy();
    expect(field(container)).not.toBeNull();
  });
});

describe('Part 2 opens on a worked walkthrough', () => {
  const molecules = level2.map((challenge) => challenge.molecule);

  it('of PCl₃, which it never asks the student to draw', () => {
    const { ui, container } = mount(2);
    expect(ui.getByRole('heading', { name: 'Sýnidæmi: PCl₃' })).toBeTruthy();
    expect(molecules).not.toContain('PCl₃');
    expect(molecules).toContain('H₂O');
    // No board until the walkthrough is finished or skipped.
    expect(container.querySelector('svg[aria-label^="Teikniborð"]')).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Sleppa dæminu' }));
    expect(container.querySelector('svg[aria-label^="Teikniborð"]')).not.toBeNull();
  });

  it('that can be worked through to the end, where it leads to the first molecule', () => {
    const { ui, container } = mount(2);
    const on = () => fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));

    typeCount(container, '26');
    check(ui);
    on();
    // The central atom is shown, and nothing asked.
    on();
    typeCount(container, '3');
    check(ui);
    on();
    // Outer atoms first, to eight electrons each: 9 pairs on the three Cl, 1 on P.
    for (let i = 0; i < 9; i++) {
      fireEvent.click(ui.getByRole('button', { name: 'Bæta ótengdu pari við Cl (ytri)' }));
    }
    fireEvent.click(ui.getByRole('button', { name: 'Bæta ótengdu pari við P (miðatóm)' }));
    check(ui);
    expect(container.querySelector('.feedback-panel')?.textContent).toContain('Rétt!');
    on();
    // The octets are checked for the student to read.
    on();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(ui.getByRole('heading', { name: 'Vatn' })).toBeTruthy();
    expect(container.querySelector('svg[aria-label^="Teikniborð"]')).not.toBeNull();
  });
});

describe('Part 3 opens on a worked example', () => {
  it('about CO₂, which it never asks about, as the vokmyndir open on SO₂', () => {
    const { ui, container } = mount(3);
    expect(ui.getByRole('heading', { name: 'Sýnidæmi: koldíoxíð' })).toBeTruthy();
    const molecules = level3.map((challenge) => challenge.molecule);
    for (const m of ['CO₂', 'SO₂']) expect(molecules).not.toContain(m);
    expect(molecules).toContain('CO');
    // The first question waits for it.
    expect(radios(container)).toHaveLength(0);
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(radios(container)).toHaveLength(3);
    expect(ui.getByRole('button', { name: 'Athuga' })).toBeTruthy();
    // The counted half says nothing of vokmyndir, which are Ítarefni.
    expect(container.textContent!.replace(/Formleg hleðsla og vokmyndir/g, '')).not.toMatch(/vok/i);
  });

  it('draws the charges it computes, and they are the book’s', () => {
    const doubled = {
      central: { symbol: 'C', lonePairs: 0 },
      outer: [
        { symbol: 'O', lonePairs: 2, bond: 'double' as const },
        { symbol: 'O', lonePairs: 2, bond: 'double' as const },
      ],
    };
    const tripled = {
      central: { symbol: 'C', lonePairs: 0 },
      outer: [
        { symbol: 'O', lonePairs: 1, bond: 'triple' as const },
        { symbol: 'O', lonePairs: 3, bond: 'single' as const },
      ],
    };
    expect(chargeLines(doubled).map((l) => l.charge)).toEqual([0, 0, 0]);
    expect(chargeLines(tripled).map((l) => l.charge)).toEqual([0, 1, -1]);

    const { ui } = mount(3);
    const triple = ui.getByRole('img', { name: /^O≡C–O/ });
    expect(
      [...triple.querySelectorAll('[data-formal-charge]')].map((g) =>
        g.getAttribute('data-formal-charge')
      )
    ).toEqual(['1', '-1']);
    const double = ui.getByRole('img', { name: /^O=C=O/ });
    expect(double.querySelector('[data-formal-charge]')).toBeNull();
  });
});
