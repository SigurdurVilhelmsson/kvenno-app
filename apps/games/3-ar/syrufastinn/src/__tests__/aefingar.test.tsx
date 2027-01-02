// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { withVersions, type PracticeItem } from '@shared/components';

import App from '../App';
import { RODUN_ITEMS } from '../data/rodun';
import { startOf, UPPHAF_ITEMS } from '../data/upphafsstyrkur';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Raðaðu sýrum eftir Ka and Frá pH til upphafsstyrks (2027-01-01): what the course's tests ask and
 * no section did. The answers stand here as worked by hand.
 */
clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});
afterEach(cleanup);

const flat = (items: readonly PracticeItem[]) => items.flatMap(withVersions);
const rightOption = (item: PracticeItem) =>
  item.kind === 'choice'
    ? item.options.filter(({ correct }) => correct).map(({ text }) => text)
    : [];

describe('the answers', () => {
  it('orders the acids by the constants of Appendix D', () => {
    const orders = flat(RODUN_ITEMS).flatMap((item) => (item.kind === 'order' ? [item.order] : []));
    expect(orders).toEqual([
      ['C₆H₅OH', 'CH₃COOH', 'HF'],
      ['HCN', 'CH₃CH₂COOH', 'HCOOH'],
    ]);
  });

  it('takes the answer with two figures, as the verdict prints it', () => {
    for (const item of flat(UPPHAF_ITEMS)) {
      if (item.kind !== 'number') continue;
      for (const { answer, percent } of item.fields) {
        const off = Math.abs(Number(answer.toPrecision(2)) / answer - 1) * 100;
        expect(off, item.id).toBeLessThanOrEqual(percent ?? 0);
      }
    }
  });

  it('has one right option in each question, the one a chemist picks', () => {
    const picked = Object.fromEntries(
      flat([...RODUN_ITEMS, ...UPPHAF_ITEMS])
        .filter(({ kind }) => kind === 'choice')
        .map((item) => [item.id, rightOption(item)])
    );
    expect(picked).toEqual({
      'rodun-2': ['HNO₂'],
      'rodun-2b': ['C₆H₅OH'],
      'rodun-styrkur': ['Ka breytist ekki'],
      'rodun-styrkur-2': ['Saltsýra, því hún klofnar öll'],
      'rodun-4': ['CN⁻'],
      'rodun-4b': ['C₆H₅O⁻'],
      'rodun-5': ['HCOOH'],
      'rodun-5b': ['HNO₂'],
      'rodun-6': ['HY'],
      'rodun-6b': ['HZ'],
      'upphaf-sami': ['Ediksýrulausnin'],
      'upphaf-sami-2': ['Í ediksýrulausninni'],
    });
  });

  it('finds the starting concentration a pH came from', () => {
    const answers = Object.fromEntries(
      flat(UPPHAF_ITEMS).flatMap((item) =>
        item.kind === 'number' ? [[item.id, Number(item.fields[0].answer.toPrecision(3))]] : []
      )
    );
    expect(answers).toEqual({
      'upphaf-h': 0.00229,
      'upphaf-h-2': 0.00417,
      'upphaf-sam': 0.406,
      'upphaf-sam-2': 0.97,
      'upphaf-hcn': 0.0742,
      'upphaf-fenol': 0.0485,
      'upphaf-massi': 13.4,
      'upphaf-massi-2': 5.24,
      'upphaf-basi': 0.281,
      'upphaf-basi-2': 0.0812,
    });
  });

  it('takes the answer of a student who leaves the small x out', () => {
    for (const item of flat(UPPHAF_ITEMS)) {
      if (item.kind !== 'number' || item.id.startsWith('upphaf-h')) continue;
      const { answer, percent } = item.fields[0];
      if (item.id.startsWith('upphaf-massi')) continue;
      const k = {
        sam: 1.3e-5,
        'sam-2': 1.8e-5,
        hcn: 4.9e-10,
        fenol: 1.3e-10,
        basi: 1.8e-5,
        'basi-2': 1.8e-5,
      }[item.id.replace('upphaf-', '')]!;
      // Solved for x again, and then without it.
      const x = (-k + Math.sqrt(k * k + 4 * k * answer)) / 2;
      expect(startOf(x, k)).toBeCloseTo(answer, 6);
      expect(Math.abs((x * x) / k - answer) / answer, item.id).toBeLessThan(percent! / 100);
    }
  });
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
it.each(['rodun', 'upphaf'])('%s opens from the menu with its page, then the practice', (id) => {
  render(<App />);
  fireEvent.click(document.querySelector(`[data-phase-card="${id}"]`)!);
  press('Byrja');
  expect(document.body.textContent).toContain('1/6');
});
