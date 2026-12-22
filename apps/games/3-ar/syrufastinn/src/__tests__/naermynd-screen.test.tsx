// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { STEPS } from '../data/naermynd-steps';
import { SCENE_ACID, strongPH, weakCounts, weakPH } from '../engine/naermynd';

/**
 * Nærmynd walked through with reduced motion: each scene shows the pH and the
 * ions of its glasses, and nothing on screen writes a decimal point.
 */

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduced-motion'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  })) as never;
});

afterEach(cleanup);

const comma = (n: number) => n.toFixed(2).replace('.', ',');

function expectNoDecimalPoint(where: string) {
  expect(document.body.textContent, `${where}: text`).not.toMatch(/\d\.\d/);
  for (const el of document.querySelectorAll('[aria-label]')) {
    expect(el.getAttribute('aria-label'), `${where}: aria-label`).not.toMatch(/\d\.\d/);
  }
}

describe('Nærmynd: hversu mikið klofnar?', () => {
  it('walks every scene with the pH and ions of its glasses', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    STEPS.forEach((step, i) => {
      expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(`${i + 1}. ${step.title}`);
      const images = screen.getAllByRole('img');
      expect(images).toHaveLength(step.glasses.length);
      step.glasses.forEach((g, k) => {
        const pH = g.strong ? strongPH(g.c) : weakPH(SCENE_ACID, g.c);
        expect(images[k].getAttribute('aria-label')).toContain(`pH ${comma(pH)}`);
        if (!g.strong) {
          expect(images[k].getAttribute('aria-label')).toContain(
            `${weakCounts(SCENE_ACID, g.c).A} F⁻`
          );
        }
      });
      expectNoDecimalPoint(step.title);
      // The bar says which scene this is, and one orange button goes on.
      expect(document.querySelector('[aria-label*=" af "]')?.textContent).toBe(
        `${i + 1}/${STEPS.length + 1}`
      );
      expect(screen.queryByRole('button', { name: 'Til baka í valmynd' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    });
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(
      `${STEPS.length + 1}. Kannaðu sjálf/ur`
    );
  });

  it('opens with the section bar, and ends on the way back to the menu', () => {
    const onBack = vi.fn();
    render(<NaermyndScreen onBack={onBack} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Nærmynd');
    // The first scene has no scene before it.
    expect(
      (screen.getByRole('button', { name: 'Fyrra skref' }) as HTMLButtonElement).disabled
    ).toBe(true);
    for (let i = 0; i < STEPS.length; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
    // The last scene: no further scene, so the orange button leaves.
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fyrra skref' }));
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(
      `${STEPS.length}. ${STEPS[STEPS.length - 1].title}`
    );
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps green and red out of the scenes', () => {
    // They are the verdict's colours (docs/game-ux-standard.md), and no scene has one.
    render(<NaermyndScreen onBack={() => {}} />);
    for (let i = 0; i <= STEPS.length; i += 1) {
      for (const el of document.querySelectorAll('[class]')) {
        expect(el.getAttribute('class'), `scene ${i + 1}`).not.toMatch(
          /\b(?:bg|text|border)-(?:green|red|emerald)-/
        );
      }
      if (i < STEPS.length) fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
  });

  it('lets the student choose an acid and a concentration', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: `${STEPS.length + 1}. Kannaðu sjálf/ur` }));
    fireEvent.change(screen.getByLabelText('Veik sýra'), { target: { value: 'ediksyra' } });
    fireEvent.click(screen.getByRole('button', { name: '0,010 M' }));
    expect(screen.getByText(/lausn af ediksýru/)).toBeTruthy();
    expectNoDecimalPoint('explore');
  });
});
