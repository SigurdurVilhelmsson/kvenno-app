// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HybridPicture } from '../components/HybridPicture';
import { OrbitalsPage } from '../components/OrbitalsPage';
import { blendedText, HYBRIDS, hybridOf } from '../data/hybrids';
import { SHAPE_TABLE } from '../data/molecules';
import { EXAMPLE_NONPOLAR, EXAMPLE_POLAR, LEVEL3_CHALLENGES } from '../data/part3';

/**
 * Part 3's pictures of svigrúmablöndun, and the page the level opens on. The level asked about
 * sp, σ and π without having said what they are: now the page comes first, and it may not answer
 * a question that follows it.
 */

afterEach(cleanup);

/** What a name says was blended: `sp³d²` is one s, three p and two d. */
function named(name: string) {
  const [, p, , d] = /^s(p([²³])?)(d([²³])?)?$/.exec(name)!;
  const count = (part: string | undefined) =>
    !part ? 0 : part.endsWith('³') ? 3 : part.endsWith('²') ? 2 : 1;
  return { s: 1, p: count(p), d: count(d) };
}

describe('svigrúmablöndun', () => {
  it.each(HYBRIDS)('$name: as many orbitals are blended as there are regions', (hybrid) => {
    const { s, p, d } = hybrid.from;
    expect(hybrid.from).toEqual(named(hybrid.name));
    expect(s + p + d).toBe(hybrid.regions);
  });

  it.each(HYBRIDS)('$name: the picture draws what goes in and what comes out', (hybrid) => {
    const { container } = render(<HybridPicture hybrid={hybrid} />);
    const orbitals = Array.from(container.querySelectorAll('[data-orbital]')).map((o) =>
      o.getAttribute('data-orbital')
    );
    for (const kind of ['s', 'p', 'd'] as const) {
      expect(orbitals.filter((o) => o === kind)).toHaveLength(hybrid.from[kind]);
    }
    expect(container.querySelectorAll('[data-lobe]')).toHaveLength(hybrid.regions);
    expect(container.querySelector('[data-hybrid]')?.getAttribute('aria-label')).toContain(
      blendedText(hybrid)
    );
  });

  it.each(HYBRIDS)('$name: its angle is the one the table of shapes gives', (hybrid) => {
    const row = SHAPE_TABLE.find((r) => r.lonePairs === 0 && r.bonding === hybrid.regions)!;
    expect(hybrid.angle).toBe(row.angle);
  });

  it('the answer to each question on it is the blend its regions give', () => {
    for (const { question, regions, options } of LEVEL3_CHALLENGES) {
      if (regions === undefined) continue;
      expect(options.find((o) => o.correct)!.text, question).toBe(hybridOf(regions).name);
    }
  });
});

describe('the page part 3 opens on', () => {
  const page = () =>
    render(
      <OrbitalsPage title="3. Svigrúmablöndun og skautun" onBack={vi.fn()} onStart={vi.fn()} />
    ).container;

  it('explains every word the questions use', () => {
    const text = page().textContent ?? '';
    for (const word of [
      'svigrúmablöndun',
      'blendingssvigrúm',
      'σ-tengi',
      'π-tengi',
      'tvískautsvægi',
      'kautuð',
    ]) {
      expect(text.toLowerCase(), word).toContain(word.toLowerCase());
    }
  });

  it('takes its examples from molecules no question asks about', () => {
    const asked = LEVEL3_CHALLENGES.map((c) => c.formula);
    expect(asked).not.toContain(EXAMPLE_NONPOLAR.formula);
    expect(asked).not.toContain(EXAMPLE_POLAR.formula);
    const text = page().textContent ?? '';
    for (const formula of asked) expect(text, formula).not.toContain(formula);
  });
});
