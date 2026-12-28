// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Level1 } from '../components/Level1';

/**
 * The menu explained a name before part 1 did, and it used to explain it differently: three
 * cards called the bond type the `Stofn` and the suffix a functional group, where part 1 teaches
 * that the suffix is the bond type (`-an`, `-en`, `-ýn`) and never mentions a stem (decisions
 * item 90). The cards were cut to the two parts part 1 teaches, with part 1's meaning for each.
 *
 * Since the move to the shared design (2026-12-23) a menu holds its cards and no teaching
 * (`docs/game-ux-standard.md`), so the two cards open part 1 instead and are said once.
 */

afterEach(cleanup);

describe('what a name is made of', () => {
  it('opens part 1: forskeyti for the carbons, viðskeyti for the bonds, no stofn', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const cards = [...container.querySelectorAll('[data-name-parts] > div')].map((card) =>
      [...card.children].map((c) => c.textContent)
    );
    expect(cards).toEqual([
      ['Forskeyti', 'Fjöldi kolefna'],
      ['Viðskeyti', 'Tegund tengja'],
    ]);
    expect(container.textContent).toContain('Hvað er IUPAC-nafnakerfið?');
    expect(container.textContent).not.toMatch(/Stofn/);
  });

  it('is not on the menu, which holds the cards and no table', () => {
    const { container } = render(<App />);
    expect(container.querySelector('[data-name-parts]')).toBeNull();
    expect(container.querySelector('table')).toBeNull();
    expect(container.textContent).not.toContain('Hvað er IUPAC-nafnakerfið?');
    expect(container.textContent).not.toMatch(
      /Forskeyti \((kolefnisfjöldi|fjöldi kolefna)\)|Stofn/
    );
  });
});
