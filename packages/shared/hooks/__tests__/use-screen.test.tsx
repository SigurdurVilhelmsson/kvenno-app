import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ResultScreen, usePracticeRun } from '../../components/Practice';
import { captureRun, decodeKept, encodeKept } from '../../utils/keptRun';
import { useKept, useKeptMemo } from '../useKept';
import { useScreen } from '../useScreen';

/**
 * Back goes from a section to the menu, and a reload keeps the run (Siggi, 2026-12-30: "Fix 1, 2
 * and 5 first", the independent review's first finding).
 */

const SCREENS = ['menu', 'hluti', 'kanna'] as const;
type Screen = (typeof SCREENS)[number];

function Hluti({ onBack }: { onBack: () => void }) {
  const run = usePracticeRun(3);
  const [entry, setEntry] = useKept('Hluti.entry', '');
  const order = useKeptMemo('Hluti.order', () => Math.random(), [run.index]);
  if (run.done) return <ResultScreen title="Hluti" onMenu={onBack} />;
  return (
    <div>
      <p data-testid="run">{`${run.index}:${entry}:${order}`}</p>
      <input value={entry} onChange={(e) => setEntry(e.target.value)} />
      <button onClick={run.next}>Næsta</button>
      <button onClick={onBack}>Til baka</button>
    </div>
  );
}

function Game() {
  const [on, goTo] = useScreen<Screen>('menu', SCREENS);
  if (on === 'hluti') return <Hluti onBack={() => goTo('menu')} />;
  if (on === 'kanna') return <button onClick={() => goTo('hluti')}>Áfram</button>;
  return (
    <div>
      <h1>Valmynd</h1>
      <button onClick={() => goTo('hluti')}>Hluti</button>
      <button onClick={() => goTo('kanna')}>Kanna</button>
    </div>
  );
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const run = () => screen.getByTestId('run').textContent;
const type = (value: string) =>
  fireEvent.change(screen.getByRole('textbox'), { target: { value } });
/** The browser's own Back, or ours, which answers a moment later. */
const settled = () => act(() => new Promise((done) => setTimeout(done, 30)));
async function browserBack() {
  History.prototype.back.call(window.history);
  await settled();
}
async function browserForward() {
  window.history.forward();
  await settled();
}
/** The page goes and comes again: the history entry and the store are all that is left of it. */
function reload() {
  const entry: unknown = window.history.state;
  const address = window.location.href;
  window.dispatchEvent(new Event('pagehide'));
  cleanup();
  window.history.replaceState(entry, '', address);
  render(<Game />);
}

beforeEach(() => {
  Reflect.deleteProperty(window.history, 'back');
  window.history.pushState(null, '', '/leikur.html?ar=1');
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('the browser’s Back button', () => {
  it('goes from a section to the menu, and the section is there again with its run', async () => {
    render(<Game />);
    press('Hluti');
    expect(window.location.hash).toBe('#hluti');
    expect(window.location.search).toBe('?ar=1');
    press('Næsta');
    type('4,2');
    const before = run();
    await browserBack();
    expect(screen.getByText('Valmynd')).toBeTruthy();
    expect(window.location.hash).toBe('');
    press('Hluti');
    expect(run()).toBe(before);
  });

  it('leaves where the menu stands to the menu, and nothing else', async () => {
    // The browser would put the menu back where it was scrolled, over its move to the next card.
    const push = History.prototype.pushState;
    let onMenuEntry: unknown;
    vi.spyOn(window.history, 'pushState').mockImplementation((...args) => {
      onMenuEntry = window.history.scrollRestoration;
      push.apply(window.history, args);
    });
    render(<Game />);
    press('Hluti');
    expect(onMenuEntry).toBe('manual');
    expect(window.history.scrollRestoration).toBe('auto');
    window.history.scrollRestoration = 'manual';
    press('Til baka');
    await settled();
    expect(window.history.scrollRestoration).toBe('auto');
  });

  it('gives the run back with Forward too', async () => {
    render(<Game />);
    press('Hluti');
    press('Næsta');
    const before = run();
    await browserBack();
    await browserForward();
    expect(run()).toBe(before);
  });

  it('leads to the menu from a section opened out of another', async () => {
    render(<Game />);
    press('Kanna');
    press('Áfram');
    expect(window.location.hash).toBe('#hluti');
    await browserBack();
    expect(screen.getByText('Valmynd')).toBeTruthy();
  });

  it('does not take up a finished run', async () => {
    render(<Game />);
    press('Hluti');
    for (let i = 0; i < 3; i++) press('Næsta');
    expect(screen.getByRole('heading', { name: 'Hluti' })).toBeTruthy();
    await browserBack();
    press('Hluti');
    expect(run()).toMatch(/^0:/);
  });
});

describe('the game’s own Til baka', () => {
  it('starts the section over, and leaves no entry to press Back through', async () => {
    render(<Game />);
    const entries = window.history.length;
    press('Hluti');
    press('Næsta');
    press('Til baka');
    expect(screen.getByText('Valmynd')).toBeTruthy();
    await settled();
    expect(window.location.hash).toBe('');
    press('Hluti');
    expect(run()).toMatch(/^0:/);
    expect(window.history.length).toBe(entries + 1);
  });

  it('stands a section opened before the browser had gone back', async () => {
    render(<Game />);
    press('Hluti');
    press('Til baka');
    press('Kanna');
    await settled();
    expect(window.location.hash).toBe('#kanna');
    await browserBack();
    expect(screen.getByText('Valmynd')).toBeTruthy();
  });
});

describe('a reload', () => {
  it('keeps the item, what was typed and what was drawn', () => {
    render(<Game />);
    press('Hluti');
    press('Næsta');
    type('4,2');
    const before = run();
    reload();
    expect(run()).toBe(before);
    // The next item draws afresh.
    press('Næsta');
    expect(run()).not.toBe(before);
  });

  it('gives a run back once: a page it breaks opens as new the next time', () => {
    render(<Game />);
    press('Hluti');
    press('Næsta');
    window.dispatchEvent(new Event('pagehide'));
    expect(sessionStorage.length).toBe(1);
    reload();
    expect(sessionStorage.length).toBe(0);
  });

  it('starts afresh in a new visit to the same address', () => {
    render(<Game />);
    press('Hluti');
    press('Næsta');
    window.dispatchEvent(new Event('pagehide'));
    cleanup();
    window.history.replaceState(null, '', '/leikur.html#hluti');
    render(<Game />);
    expect(run()).toMatch(/^0:/);
  });
});

describe('an address', () => {
  it('opens its section, and Til baka then leads to the menu', async () => {
    window.history.replaceState(null, '', '/leikur.html#hluti');
    render(<Game />);
    expect(run()).toMatch(/^0:/);
    press('Til baka');
    await settled();
    expect(screen.getByText('Valmynd')).toBeTruthy();
    expect(window.location.pathname).toBe('/leikur.html');
  });

  it('that names no section opens the menu', () => {
    window.history.replaceState(null, '', '/leikur.html#main-content');
    render(<Game />);
    expect(screen.getByText('Valmynd')).toBeTruthy();
  });

  it('written over the open page changes the section, and the skip link’s does not', async () => {
    render(<Game />);
    window.location.hash = '#main-content';
    await settled();
    expect(screen.getByText('Valmynd')).toBeTruthy();
    window.location.hash = '#hluti';
    await settled();
    expect(run()).toMatch(/^0:/);
  });
});

describe('what is kept', () => {
  it('comes back as it was, sets, maps, undefined and NaN too', () => {
    const value = {
      a: [1, null, undefined, NaN],
      s: new Set(['x']),
      m: new Map([[1, { deep: new Set([2]) }]]),
    };
    expect(decodeKept(JSON.parse(JSON.stringify(encodeKept(value))))).toEqual(value);
  });

  it('is never half of a run: a function in one value drops them all', () => {
    expect(() => encodeKept({ f: () => 1 })).toThrow();
    expect(() => encodeKept(<p>x</p>)).toThrow();
  });
});

describe('a draw kept by its chance', () => {
  const Drawn = ({ item }: { item: number }) => {
    const options = useKeptMemo(
      'Drawn.options',
      () => ITEMS.map((option) => ({ option, by: Math.random() })).sort((a, b) => a.by - b.by),
      [item]
    );
    return (
      <p data-testid="drawn">
        {options.map(({ option }) => option.label)}
        {options.every(({ option }) => ITEMS.includes(option)) && ' same'}
      </p>
    );
  };
  const ITEMS = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, label: <b key={id}>{id}</b> }));

  it('comes back in its order, with labels in markup and the very same items', () => {
    const page = () => screen.getByTestId('drawn').textContent;
    window.history.replaceState(null, '', '/leikur.html#hluti');
    const Page = () => {
      useScreen<Screen>('menu', SCREENS);
      return <Drawn item={0} />;
    };
    render(<Page />);
    const before = page();
    expect(before).toMatch(/^[a-f]{6} same$/);
    const entry: unknown = window.history.state;
    window.dispatchEvent(new Event('pagehide'));
    expect(sessionStorage.length).toBe(1);
    cleanup();
    window.history.replaceState(entry, '', window.location.href);
    render(<Page />);
    expect(page()).toBe(before);
  });
});

describe('two states of one name', () => {
  it('keep nothing: half a run would open with the wrong half', () => {
    const One = () => {
      useKept('Tvö.sama', 1);
      return null;
    };
    const { unmount } = render(<One />);
    expect(captureRun()).not.toBeNull();
    unmount();
    render(
      <>
        <One />
        <One />
      </>
    );
    expect(captureRun()).toBeNull();
  });
});
