// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  advance,
  begin,
  builtName,
  check,
  clockPastGuards,
  nameField,
  place,
  position,
  verdictText,
} from './play';
import { Level2, molecules } from '../components/Level2';

/**
 * Every molecule Stig 2 offers in the drag builder must be buildable from the parts it offers.
 *
 * The builder concatenated the chip labels, which then read in English roots, so the
 * two-carbon chip + `-an` built `ethan`, and the grader, comparing against `etan`, marked it
 * wrong — etan, eten and etýn had no correct build at all, and a student who did everything
 * right on three of the first eight molecules was told "Rangt". The built name now takes the
 * stem the answer is spelled with, which is how the textbook and this level's own answer key
 * write it, and since decision 89 (2026-10-23) the chips show that stem too: `et-`, `próp-`,
 * `bút-`. Since 2026-12-23 the parts themselves are graded (the carbons, the bond, the
 * number), by the rule that reads a typed name.
 *
 * The parts for each molecule are written out here rather than derived, so the test does not
 * grade itself. Molecules 13–15 are branched and their names are typed, so the walk stops
 * at 12. Queries are scoped to the rendered container: the repo runs vitest with retries and
 * no RTL auto-cleanup.
 */

clockPastGuards();
afterEach(cleanup);

const BUILDS: { name: string; parts: [label: string, zone: string][] }[] = [
  {
    name: 'etan',
    parts: [
      ['et-', 'zone-prefix'],
      ['-an', 'zone-suffix'],
    ],
  },
  {
    name: 'bútan',
    parts: [
      ['bút-', 'zone-prefix'],
      ['-an', 'zone-suffix'],
    ],
  },
  {
    name: 'hexan',
    parts: [
      ['hex-', 'zone-prefix'],
      ['-an', 'zone-suffix'],
    ],
  },
  {
    name: 'eten',
    parts: [
      ['et-', 'zone-prefix'],
      ['-en', 'zone-suffix'],
    ],
  },
  {
    name: 'própen',
    parts: [
      ['próp-', 'zone-prefix'],
      ['-en', 'zone-suffix'],
    ],
  },
  {
    name: 'bút-1-en',
    parts: [
      ['bút-', 'zone-prefix'],
      ['-1-', 'zone-position'],
      ['-en', 'zone-suffix'],
    ],
  },
  {
    name: 'bút-2-en',
    parts: [
      ['bút-', 'zone-prefix'],
      ['-2-', 'zone-position'],
      ['-en', 'zone-suffix'],
    ],
  },
  {
    name: 'etýn',
    parts: [
      ['et-', 'zone-prefix'],
      ['-ýn', 'zone-suffix'],
    ],
  },
  {
    name: 'própýn',
    parts: [
      ['próp-', 'zone-prefix'],
      ['-ýn', 'zone-suffix'],
    ],
  },
  {
    name: 'bút-1-ýn',
    parts: [
      ['bút-', 'zone-prefix'],
      ['-1-', 'zone-position'],
      ['-ýn', 'zone-suffix'],
    ],
  },
  {
    name: 'pent-2-ýn',
    parts: [
      ['pent-', 'zone-prefix'],
      ['-2-', 'zone-position'],
      ['-ýn', 'zone-suffix'],
    ],
  },
  {
    name: 'pent-1-en',
    parts: [
      ['pent-', 'zone-prefix'],
      ['-1-', 'zone-position'],
      ['-en', 'zone-suffix'],
    ],
  },
];

describe('Stig 2 drag builder: every unbranched molecule can be built correctly', () => {
  it('accepts the right parts for all twelve, and shows the name they spell', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    for (const [index, build] of BUILDS.entries()) {
      expect(position(container)).toBe(`${index + 1}/${molecules.length}`);
      for (const [label, zoneId] of build.parts) place(container, label, zoneId);
      expect(builtName(container), `molecule ${index + 1}`).toBe(build.name);
      check(ui);
      expect(verdictText(container), build.name).toMatch(/Rétt!/);
      // The name stays under the verdict as it was built.
      expect(builtName(container), `molecule ${index + 1}`).toBe(build.name);
      advance(ui);
    }
    // The thirteenth is branched: no parts, a field to type in.
    expect(container.querySelector('[data-drop-pool]')).toBeNull();
    expect(nameField(container)).not.toBeNull();
  });

  it('offers a number only where the name has one', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    for (const build of BUILDS) {
      const numbered = build.parts.some(([, zone]) => zone === 'zone-position');
      expect(!!container.querySelector('[data-zone-id="zone-position"]'), build.name).toBe(
        numbered
      );
      for (const [label, zoneId] of build.parts) place(container, label, zoneId);
      check(ui);
      advance(ui);
    }
  });
});
