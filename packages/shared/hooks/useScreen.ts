import { useCallback, useEffect, useRef, useState } from 'react';

import {
  captureRun,
  forgetRestoring,
  isFinished,
  restoreRun,
  takeRun,
  writeRun,
} from '../utils/keptRun';

/** What a game's history entry says: the screen, its run, and whether the menu lies under it. */
interface Entry {
  screen: string;
  run: string;
  overMenu: boolean;
}

const newRun = () => Math.floor(performance.now() * 1000).toString(36) + Date.now().toString(36);

/**
 * The browser puts a page it goes back to where it was scrolled, and does so late enough to undo
 * the menu's own move to its next card. So the menu's entry is left without that, and every other
 * entry, and the menu once it is back, keeps it for a reload.
 */
function pushOverMenu(entry: Entry, address: string) {
  window.history.scrollRestoration = 'manual';
  window.history.pushState(entry, '', address);
  window.history.scrollRestoration = 'auto';
}

const addressOf = (screen: string, menu: string) =>
  window.location.pathname + window.location.search + (screen === menu ? '' : `#${screen}`);

function entryNow(screens: readonly string[]): Entry | null {
  const state = window.history.state as Partial<Entry> | null;
  if (typeof state?.screen !== 'string' || !screens.includes(state.screen)) return null;
  return { screen: state.screen, run: state.run ?? newRun(), overMenu: state.overMenu === true };
}

/**
 * The screen a game is on: its menu, or one of its sections. Each section has an address of its
 * own (`…/lotukerfid.html#mynstur`), so a teacher can link to it, the browser's Back button goes
 * from a section to the menu and not out of the game, and a reload stays where it was with the
 * student's run (`useKept`).
 *
 * Back keeps the run, and opening the section again from the menu takes it up where it was, since
 * on a phone Back is easily pressed by accident. The game's own `Til baka`, and a finished run,
 * start it over.
 */
export function useScreen<S extends string>(
  menu: S,
  screens: readonly S[],
  opening: S = menu
): [S, (next: S) => void] {
  const [screen, setShown] = useState<S>(() => {
    const entry = entryNow(screens);
    if (entry) {
      const stored = takeRun(entry.run);
      if (stored) restoreRun(stored);
      window.history.replaceState(entry, '');
      return entry.screen as S;
    }
    const named = window.location.hash.slice(1) as S;
    const first = named !== menu && screens.includes(named) ? named : opening;
    window.history.replaceState({ screen: first, run: newRun(), overMenu: false }, '');
    return first;
  });
  const shown = useRef(screen);
  const latest = useRef(screens);
  latest.current = screens;
  /** A Back of our own is on its way: `Til baka` has already shown the menu. */
  const goingBack = useRef(false);
  /** Runs left with the browser's Back button, by section. */
  const left = useRef(new Map<string, string>());

  const show = useCallback((next: S) => {
    shown.current = next;
    setShown(next);
  }, []);

  useEffect(() => {
    const onPop = () => {
      window.history.scrollRestoration = 'auto';
      if (goingBack.current) {
        goingBack.current = false;
        // A section opened before the browser had gone back gets its entry now.
        if (shown.current !== menu) {
          const entry = { screen: shown.current, run: newRun(), overMenu: true };
          pushOverMenu(entry, addressOf(shown.current, menu));
        }
        return;
      }
      const entry = entryNow(latest.current);
      const named = window.location.hash.slice(1);
      const next = (entry?.screen ??
        (named === '' ? menu : latest.current.find((id) => id === named))) as S | undefined;
      // An address of something else, such as the skip link's.
      if (next === undefined || next === shown.current) return;
      if (shown.current !== menu) {
        const captured = isFinished() ? null : captureRun();
        if (captured) left.current.set(shown.current, captured);
        else left.current.delete(shown.current);
      }
      forgetRestoring();
      const kept = left.current.get(next);
      if (kept) restoreRun(kept);
      left.current.delete(next);
      show(next);
    };
    const save = () => {
      const entry = entryNow(latest.current);
      if (entry) writeRun(entry.run);
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') save();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [menu, show]);

  const goTo = useCallback(
    (next: S) => {
      const from = shown.current;
      if (next === from) return;
      forgetRestoring();
      show(next);
      if (goingBack.current) return;
      const entry = entryNow(latest.current);
      if (next === menu) {
        if (entry?.overMenu) {
          goingBack.current = true;
          window.history.back();
        } else {
          window.history.replaceState(
            { screen: menu, run: newRun(), overMenu: false },
            '',
            addressOf(menu, menu)
          );
        }
        return;
      }
      const kept = left.current.get(next);
      left.current.delete(next);
      if (kept) restoreRun(kept);
      const fromMenu = from === menu;
      const to: Entry = {
        screen: next,
        run: newRun(),
        overMenu: fromMenu || entry?.overMenu === true,
      };
      // One section to the next takes its place, so Back always leads to the menu.
      if (fromMenu) pushOverMenu(to, addressOf(next, menu));
      else window.history.replaceState(to, '', addressOf(next, menu));
    },
    [menu, show]
  );

  return [screen, goTo];
}
