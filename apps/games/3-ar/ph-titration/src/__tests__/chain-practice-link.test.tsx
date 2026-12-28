// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { stubBrowser } from './play';
import App from '../App';

/**
 * Under the Stig 3 card the menu links to the titration set of the first-year
 * game Einingakeðjan, where the same arithmetic is built as a chain of ratios.
 * That set has no card on any menu: this link is the way in. So the link is
 * held to that game's source, the address to the one it opens the set at and
 * the text to the title the set carries, and a change there fails here.
 */

const here = dirname(fileURLToPath(import.meta.url));
const chainGame = readFileSync(join(here, '../../../../1-ar/einingakedjan/src/App.tsx'), 'utf8');

beforeAll(stubBrowser);
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const line = () => document.querySelector('[data-chain-practice]') as HTMLElement;
const link = () => line().querySelector('a') as HTMLAnchorElement;

describe("the menu's link to the titration chains", () => {
  it('stands right under the Stig 3 card', () => {
    render(<App />);
    const card = document.querySelector('[data-level-card="level3"]')!;
    expect(line()).not.toBeNull();
    expect(card.compareDocumentPosition(line()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Nothing a student can press stands between the card and the line.
    const controls = [...document.querySelectorAll('button, a')];
    expect(controls.indexOf(link())).toBe(controls.indexOf(card) + 1);
  });

  it('says what the link is for, in a sentence the link finishes', () => {
    render(<App />);
    expect(line().textContent).toBe(
      'Æfðu útreikninginn skref fyrir skref í viðfangsefninu Einingakeðjan: Keðjur í títrun'
    );
  });

  it('opens the set at the address Einingakeðjan reads', () => {
    render(<App />);
    const address = new URL(link().getAttribute('href')!, 'https://kvenno.app');
    expect(address.pathname).toBe('/efnafraedi/1-ar/games/einingakedjan.html');

    const [, key, value] = chainGame.match(/\.get\('(\w+)'\) === '(\w+)'/)!;
    expect([...address.searchParams.entries()]).toEqual([[key, value]]);
  });

  it("carries the set's own title", () => {
    render(<App />);
    const title = chainGame.match(/const TITRATION_TITLE = '([^']+)'/)![1];
    expect(link().textContent).toBe(title);
  });

  it('is a link of this page, so the back button returns to the menu', () => {
    render(<App />);
    expect(link().hasAttribute('target')).toBe(false);
  });
});
