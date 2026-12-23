// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { setup, startLevel1, t } from './play';
import { Level1 } from '../components/Level1';

setup();

/**
 * Decision 40 (b). The `Mundu:` card under the metal-or-non-metal questions
 * said metals are groups 1, 2 and 3–12 and non-metals 15–18. Group 1 holds
 * hydrogen, groups 13–14 were missing (Al, Sn and Pb, all asked about in Stig
 * 2–3) and 15–16 hold metals too. The card now says where on the table each
 * sits, with the groups as a guide and its exceptions named. The labels are
 * unchanged.
 */

function card() {
  render(<Level1 t={t} onComplete={vi.fn()} onBack={vi.fn()} />);
  startLevel1();
  return screen.getByRole('heading', { name: 'Mundu:' }).parentElement as HTMLElement;
}

describe('the card on metals and non-metals', () => {
  it('places them on the table, naming hydrogen and the mixed groups', () => {
    const [metals, nonmetals] = [...card().querySelectorAll('.grid > div')].map(
      (d) => d.textContent
    );
    expect(metals).toBe('Málmar: vinstra megin og í miðju (flokkar 1–12, nema vetni)');
    expect(nonmetals).toBe('Málmleysingjar: efst til hægri (flokkar 14–18, að hluta)');
  });

  it('no longer gives the old group lists', () => {
    const text = card().textContent ?? '';
    expect(text).not.toMatch(/(flokkar|h[ó]par) 1, 2/);
    expect(text).not.toMatch(/(flokkar|h[ó]par) 15/);
  });
});
