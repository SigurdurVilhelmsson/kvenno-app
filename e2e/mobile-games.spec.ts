import { test, expect, type Page } from '@playwright/test';

import { GAME_SCREENS } from './mobile-game-screens';
import { runStep } from './screen-steps';

/**
 * Every game, screen by screen, at phone width.
 *
 * The paths in mobile-game-screens.ts were recorded during the 2026-09 mobile
 * pass: for each game, one agent fixed the phone layout and a second replayed
 * every path from a fresh load and confirmed it ends on the screen it names.
 * This spec replays them and asserts the one thing a phone student cannot work
 * around — the page scrolling sideways, which hides the edge of every row —
 * and, since every screen is already open, that no number on it is written
 * with a decimal point (see `decimalPoints`).
 *
 * The step semantics (screen-steps.ts) must stay identical to the harness the
 * paths were verified with: `click` is a button, then a link, then any text
 * containing the label, and every step settles for 200 ms.
 *
 * No touch emulation: Firefox cannot emulate `isMobile`, and overflow is a
 * layout property, so a 360 px mouse viewport measures the same thing.
 */

const PHONE = { width: 360, height: 740 };

/**
 * CI time: replaying all ~290 paths in both browsers took the E2E job from
 * about 2 minutes to 14. Chromium replays every path; Firefox replays each
 * game's menu and every fourth path, spread across all levels rather than only
 * the first screens. Firefox is here for its different text metrics, and a
 * sample on every level still exercises them.
 */
const FIREFOX_EVERY = 4;
const CHROMIUM_ONLY = '@chromium-only';

function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
}

/**
 * Every number on screen, with its context, that is written with a decimal
 * point. Icelandic writes `2,5`, and the games print through `formatDecimal`;
 * a full stop between two digits means one slipped past it. Checked on the
 * text a student sees, so it catches what a source scan cannot: a raw number
 * dropped into a sentence. All ~290 paths showed none on 2026-11-02 (1 554
 * decimals across 20 games, each with a comma).
 *
 * A drawing's labels are read one by one. Chromium's `innerText` gives every
 * SVG `<text>` a line of its own, but Firefox runs neighbouring labels
 * together, so `945` over a bar and `1.` under it read `9451.1794` (found
 * 2026-12-24 in Rafeindabygging's Kanna, when a new state shifted which paths
 * Firefox replays). So the page is read with the labels taken out, and each
 * label that is drawn is read by itself.
 */
function decimalPoints(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const decimal = /.{0,30}\d\.\d.{0,30}/g;
    const labels = [...document.querySelectorAll<SVGElement>('svg text')];
    const drawn = labels.filter((label) => {
      const box = label.getBoundingClientRect();
      return (box.width > 0 || box.height > 0) && getComputedStyle(label).visibility !== 'hidden';
    });
    // A label's own words, without a <title> or <desc> inside it, which no browser draws.
    const own = drawn.map((label) => {
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      let words = '';
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement?.closest('title, desc')) words += node.textContent ?? '';
      }
      return words;
    });
    const before = labels.map((label) => ({
      value: label.style.getPropertyValue('display'),
      priority: label.style.getPropertyPriority('display'),
    }));
    const readRest = () => {
      try {
        for (const label of labels) label.style.setProperty('display', 'none', 'important');
        return document.body.innerText;
      } finally {
        labels.forEach((label, i) => {
          if (before[i].value) {
            label.style.setProperty('display', before[i].value, before[i].priority);
          } else {
            label.style.removeProperty('display');
          }
        });
      }
    };
    const rest = readRest();
    return [rest, ...own].flatMap((text) => [...text.matchAll(decimal)].map((m) => m[0]));
  });
}

test.describe('The decimal-point check', () => {
  test.use({ viewport: PHONE });

  /** Bars as Rafeindabygging's Kanna draws them: the energy over each bar, its number under it. */
  const drawing = (labels: string) => `<!doctype html><html lang="is"><body>
    <p>Jónunarorka í kJ/mól, 2,5 sinnum hærri.</p>
    <svg viewBox="0 0 240 80" width="240" height="80" role="img" aria-label="Súlurit">
      <title>Súla 9.9</title>
      <g><text x="10" y="20">945</text><text x="10" y="60">1.</text></g>
      <g><text x="70" y="20">1794</text><text x="70" y="60">2.</text></g>
      <g><text x="130" y="20">2736</text><text x="130" y="60" style="display: inline">3.</text></g>
      <text x="190" y="20" style="display: none">4.5</text>
      <text x="190" y="40" visibility="hidden">5.5</text>
      <text x="190" y="60"><title>Skýring 6.5</title>4837</text>
      ${labels}
    </svg>
    <p>Fyrir neðan myndina.</p>
  </body></html>`;

  test('reads a drawing label by label, in every browser', async ({ page }) => {
    await page.setContent(drawing(''));
    // No label holds a decimal point, though "945" + "1." + "1794" would read as one if joined;
    // a hidden label and a title are not on screen and are not read.
    expect(await decimalPoints(page)).toEqual([]);
    // The check leaves the page as it found it.
    const display = await page.evaluate(() =>
      [...document.querySelectorAll<SVGElement>('svg text')].map((label) => label.style.display)
    );
    expect(display).toEqual(['', '', '', '', '', 'inline', 'none', '', '']);
  });

  test('still finds a decimal point in a label and in a sentence', async ({ page }) => {
    await page.setContent(
      drawing('<text x="130" y="40">2.5</text>').replace(
        'Fyrir neðan myndina.',
        'Massinn er 3.5 g.'
      )
    );
    const found = await decimalPoints(page);
    expect(found).toHaveLength(2);
    expect(found.some((text) => text.includes('3.5 g'))).toBe(true);
    expect(found).toContain('2.5');
  });
});

test.describe('Games at phone width', () => {
  test.describe.configure({ mode: 'parallel' });
  test.use({ viewport: PHONE });

  for (const [game, screens] of Object.entries(GAME_SCREENS)) {
    const [year, slug] = game.split('/');
    const url = `/efnafraedi/${year}/games/${slug}.html`;

    test(`${game}: menu fits and the back link is a 44 px target`, async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState('networkidle');

      expect(
        await horizontalOverflow(page),
        `Horizontal overflow on ${game} menu`
      ).toBeLessThanOrEqual(1);
      expect(await decimalPoints(page), `Decimal point on ${game} menu`).toEqual([]);

      const back = await page
        .locator('header a')
        .first()
        .evaluate((el) => {
          const b = el.getBoundingClientRect();
          return { width: b.width, height: b.height };
        });
      expect(back.width).toBeGreaterThanOrEqual(44);
      expect(back.height).toBeGreaterThanOrEqual(44);
    });

    for (const [i, screen] of screens.entries()) {
      // Firefox replays every FIREFOX_EVERY-th path (and every menu), Chromium
      // all of them: see the firefox project's grepInvert in playwright.config.ts.
      // The sample goes by a path's place in its game's list, so a path added in
      // the middle changes which of the later ones Firefox replays.
      const tag = i % FIREFOX_EVERY === 0 ? [] : [CHROMIUM_ONLY];
      test(`${game}: ${screen.name}`, { tag }, async ({ page }) => {
        // A path that plays a whole run to its result screen has a hundred steps or more, and
        // every step settles for 200 ms before the next: such a path gets the time its steps
        // take on top of the usual 30 s. A short path is unchanged but for a second or two.
        test.setTimeout(30_000 + screen.steps.length * 400);
        await page.goto(url);
        await page.waitForLoadState('networkidle');
        for (const step of screen.steps) await runStep(page, step);

        expect(
          await horizontalOverflow(page),
          `Horizontal overflow on ${game} — ${screen.name}`
        ).toBeLessThanOrEqual(1);
        expect(await decimalPoints(page), `Decimal point on ${game} — ${screen.name}`).toEqual([]);
      });
    }
  }
});
