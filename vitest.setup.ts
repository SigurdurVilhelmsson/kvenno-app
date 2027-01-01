import { beforeEach } from 'vitest';

/**
 * Runs before every unit test file.
 *
 * jsdom has answered `window.matchMedia` since 31.1, for a window of 1024 by 768. Every layout
 * hook (`useIsWide`, `isPhone`, …) reads that as a laptop, while the unit tests were written for
 * one column, which is what a browser without `matchMedia` gets. So it is taken away again here. A
 * test of another layout sets its own `matchMedia`, as it always has.
 */
if (typeof window !== 'undefined') Reflect.deleteProperty(window, 'matchMedia');

/**
 * A game keeps the section on screen in the browser's history (`useScreen`), and jsdom has one
 * history for a whole file. Each test starts on a page just opened. `back()` answers at once: the
 * real one answers a task later, which would reach into the next test. A test of the real one
 * takes this away (`use-screen.test.tsx`).
 */
if (typeof window !== 'undefined' && window.history) {
  // A test that puts a game up again after `cleanup()` means a new visit, not a reload. A game
  // taken down lets go of `pagehide`, and nothing else does.
  const remove = window.removeEventListener.bind(window);
  window.removeEventListener = (type: string, ...rest: [EventListenerOrEventListenerObject]) => {
    remove(type, ...rest);
    if (type === 'pagehide') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };
  beforeEach(() => {
    // A test may put a bare `window` of its own in place of jsdom's.
    if (!window.history) return;
    window.history.replaceState(null, '', window.location.pathname);
    window.sessionStorage.clear();
    // A section keeps which questions it posed last (`useVersions`), and the next test would be
    // given the other set.
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith('kvenno-utgafur:')) window.localStorage.removeItem(key);
    }
    window.history.back = () => {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      window.dispatchEvent(new PopStateEvent('popstate'));
    };
  });
}
