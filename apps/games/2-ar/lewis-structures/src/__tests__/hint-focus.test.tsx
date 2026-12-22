// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { open } from './playthrough';

// Stig 2's hints open one at a time under the board. Opening the last one
// unmounted the button just pressed, so focus fell to <body> (design P3.5).
// Each hint now takes focus as it opens, as the shared HintSystem's tiers do.

afterEach(cleanup);

describe('lewis-structures Stig 2 hint focus', () => {
  it('focuses each hint as it opens, and never <body>', () => {
    const { ui } = open(2);
    let opened = 0;
    for (;;) {
      // The yellow button every game's hint is asked for with (docs/game-ux-standard.md).
      const button = ui.queryByRole('button', { name: 'Vísbending' });
      if (!button) break;
      button.focus();
      fireEvent.click(button);
      opened++;
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement?.textContent).toContain(`Vísbending ${opened}:`);
    }
    expect(opened).toBe(3);
  });
});
