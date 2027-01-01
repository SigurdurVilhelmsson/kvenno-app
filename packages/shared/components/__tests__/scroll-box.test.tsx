import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ScrollBox } from '../Practice';

/** A box 300 px wide round a table of the given width, with the browser's measuring stood in for. */
function open(tableWidth: number) {
  let measure = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        measure = callback;
      }
      observe() {}
      disconnect() {}
    }
  );
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(tableWidth);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  const { container } = render(
    <ScrollBox label="Mælingar">
      <table />
    </ScrollBox>
  );
  act(() => measure());
  return container.firstElementChild as HTMLElement;
}

describe('a box round a wide table', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('can be reached and is named while the table is wider than it', () => {
    const box = open(420);
    expect(box.tabIndex).toBe(0);
    expect(box.getAttribute('role')).toBe('region');
    expect(box.getAttribute('aria-label')).toBe('Mælingar');
  });

  it('is no stop when the whole table shows', () => {
    const box = open(300);
    expect(box.hasAttribute('tabindex')).toBe(false);
    expect(box.hasAttribute('role')).toBe(false);
  });
});
