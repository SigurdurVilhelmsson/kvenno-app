// @vitest-environment jsdom
/**
 * Which keyboard a phone raises for each typed answer.
 *
 * Every answer in Levels 2 and 3 is a number, often with an Icelandic decimal
 * comma, so the fields ask for the decimal keypad (`inputMode="decimal"`) on a
 * `type="text"` field that keeps the comma. That includes the Level 3 item that
 * asks for scientific notation: it takes the digits and the power of ten in two
 * fields, Markverðir stafir's row, so the decimal keypad serves both — a single field on
 * the full keyboard could hold `1,08 × 10⁹` but was graded as 1,08.
 */

import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { level3Challenges, type Level3Challenge } from '../data/challenges';

const run = vi.hoisted(() => ({ current: [] as Level3Challenge[] }));
vi.mock('../utils/level3Run', () => ({
  LEVEL_3_RUN_LENGTH: 12,
  buildLevel3Run: () => run.current,
}));

/** Each level opens on its teaching page. */
const start = () => fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));

afterEach(cleanup);

describe('answer fields raise the right keyboard', () => {
  it('Level 2 asks for the decimal keypad', () => {
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    start();
    const field = screen.getByPlaceholderText('Sláðu inn svar');
    expect(field.getAttribute('type')).toBe('text');
    expect(field.getAttribute('inputmode')).toBe('decimal');
  });

  it('Level 3 asks for the decimal keypad on a plain numeric item', () => {
    run.current = [level3Challenges.find((c) => c.type === 'synthesis')!];
    render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    start();
    const field = screen.getByPlaceholderText('Sláðu inn svar');
    expect(field.getAttribute('type')).toBe('text');
    expect(field.getAttribute('inputmode')).toBe('decimal');
  });

  it('Level 3 takes scientific notation in two decimal-keypad fields', () => {
    const sci = level3Challenges.find((c) => c.type === 'derivation' && c.scientificNotation);
    expect(sci, 'the pool still has a scientific-notation item').toBeDefined();
    run.current = [sci!];
    render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    start();
    for (const label of ['Svarið þitt', 'Veldisvísir']) {
      const field = screen.getByLabelText(label);
      expect(field.getAttribute('type')).toBe('text');
      expect(field.getAttribute('inputmode')).toBe('decimal');
    }
  });
});
