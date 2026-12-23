// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { begin, builtName, check, clockPastGuards, place, verdictText } from './play';
import { Level2 } from '../components/Level2';

/**
 * Stig 2's name builder mirrors the shared DragDropBuilder's zones in its own `zoneState`,
 * which is what the "Nafnið sem þú byggir" preview and the grader both read. It used to
 * update that mirror only on a drop, so a part taken back out — dragged or tapped back to
 * the pool — stayed in the built name: returning `-en` from próp- + -en still showed and
 * graded "própen". Phones made this the common case, because tap-to-place (tap the part, tap
 * the pool) is how a student undoes a choice there.
 *
 * The builder is driven with clicks, which is the tap-to-place path the shared component
 * gives every input method. Queries are scoped to the rendered container: the repo runs
 * vitest with retries and no RTL auto-cleanup.
 */

clockPastGuards();
afterEach(cleanup);

function openNameBuilder() {
  const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
  const ui = within(container);
  begin(ui);
  const zone = (id: string) => container.querySelector(`[data-zone-id="${id}"]`) as HTMLElement;
  const pool = container.querySelector('[data-drop-pool]') as HTMLElement;
  return { ui, zone, pool, container };
}

describe('Stig 2 name builder: a part taken back out leaves the built name', () => {
  it('drops a suffix returned to the pool from the preview', () => {
    const { zone, pool, container } = openNameBuilder();
    place(container, 'próp-', 'zone-prefix');
    place(container, '-en', 'zone-suffix');
    expect(builtName(container)).toBe('própen');
    // Tap the placed part, then the pool: the tap-to-place way to take it back.
    fireEvent.click(within(zone('zone-suffix')).getByRole('button', { name: '-en' }));
    fireEvent.click(pool);
    expect(within(pool).getByRole('button', { name: '-en' })).toBeTruthy();
    expect(builtName(container)).toBe('próp');
  });

  it('checks nothing while a part is missing, so a removed part is never graded', () => {
    const { ui, zone, pool, container } = openNameBuilder();
    const athuga = () => ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(athuga().disabled).toBe(true);
    place(container, 'et-', 'zone-prefix');
    expect(athuga().disabled).toBe(true);
    place(container, '-an', 'zone-suffix');
    expect(athuga().disabled).toBe(false);
    // Take the prefix back out before checking: the name on screen is `an`, not a name.
    fireEvent.click(within(zone('zone-prefix')).getByRole('button', { name: 'et-' }));
    fireEvent.click(pool);
    expect(builtName(container)).toBe('an');
    expect(athuga().disabled).toBe(true);
    check(ui);
    expect(verdictText(container)).toBe('');
  });

  it('keeps the swapped-in part when a full zone is replaced', () => {
    const { ui, zone, container } = openNameBuilder();
    place(container, 'et-', 'zone-prefix');
    place(container, '-en', 'zone-suffix');
    // Placing into a full single-part zone swaps: the old part returns to the pool
    // (onRemove) and the new one lands (onDrop) — the mirror must end on the new one.
    place(container, '-an', 'zone-suffix');
    expect(within(zone('zone-suffix')).getByRole('button', { name: '-an' })).toBeTruthy();
    expect(builtName(container)).toBe('etan');
    // And that is what is graded: the first molecule is etan.
    check(ui);
    expect(verdictText(container)).toMatch(/Rétt!/);
  });
});
