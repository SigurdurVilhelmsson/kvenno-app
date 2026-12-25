import { expect, test, type Page } from '@playwright/test';

/**
 * Nærmynd on a laptop, in a real layout: a whole scene on one screen, and a step
 * that does not move the page.
 *
 * Siggi, 2026-12-24: the titration introduction needed scrolling up and down on a
 * laptop, and the screen jumped on the next button. The scene's text stood under
 * its drawings with the step buttons below both, so no scene fitted, and the first
 * scene opened higher on the page than the ones after it.
 *
 * On a laptop a scene is now one block, marked `data-scene`: the drawings on the
 * left, and the title, the text and the way on beside them. The block is as tall
 * as the screen and is brought to its top, so the step buttons stand in one place
 * from scene to scene. jsdom measures neither, which is why this is a browser
 * check; each game's `naermynd-laptop.test.tsx` holds the structure.
 *
 * The sizes are what a browser leaves of the screen: a 1366×768 laptop, and a
 * 1280×720 one (a 1920×1080 screen at 150 %, the usual Windows setting).
 */

const SIZES = [
  { width: 1366, height: 657 },
  { width: 1280, height: 593 },
];

interface SteppedView {
  /** `<year>/<slug>`, as the game is built. */
  game: string;
  /** How many scenes follow the opening prediction. */
  scenes: number;
  /** The menu's way in, where the button's name does not find it. */
  open?: string;
}

/**
 * Every Nærmynd that is walked scene by scene. A view joins the list when its
 * scene is a `data-scene` block with the numbered `h3` and the way on inside it.
 */
const STEPPED: SteppedView[] = [
  { game: '1-ar/utfellingarhvorf', scenes: 5 },
  { game: '1-ar/lausnir', scenes: 4, open: '[data-level-card="naermynd"]' },
  { game: '3-ar/ph-titration', scenes: 8 },
  { game: '3-ar/buffer-recipe-creator', scenes: 6 },
  { game: '3-ar/gas-law-challenge', scenes: 4 },
  { game: '3-ar/syrufastinn', scenes: 4 },
  { game: '3-ar/leysnijafnvaegi', scenes: 4 },
  { game: '2-ar/kinetics', scenes: 5 },
  { game: '2-ar/redox-reactions', scenes: 5 },
  { game: '2-ar/intermolecular-forces', scenes: 5, open: '[data-level-card="naermynd"]' },
];

/** Jafnvægisfastinn's Nærmynd is one view with a slider, not a row of scenes. */
const ONE_VIEW = '3-ar/jafnvaegisfasti';

const address = (game: string) => `/efnafraedi/${game.replace('/', '/games/')}.html`;

/** From the menu through the opening prediction, to the first scene. */
async function openNaermynd(page: Page, game: string, open?: string) {
  await page.goto(address(game));
  const way = open ? page.locator(open) : page.getByRole('button', { name: 'Nærmynd' }).first();
  await way.scrollIntoViewIfNeeded();
  await way.click();
  await page.getByRole('radio').first().click();
  await page.getByRole('button', { name: 'Sjá hvað gerist' }).click();
  // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Áfram', exact: true }).click();
  await expect(page.locator('[data-scene]')).toBeVisible();
}

/**
 * Which of the named parts of the scene are not whole on screen, with how far
 * each is out, and where the page stands. `parts` maps a name to a selector
 * inside the scene; the scene itself is always measured.
 */
function measure(page: Page, parts: Record<string, string>) {
  return page.evaluate((selectors) => {
    const scene = document.querySelector('[data-scene]');
    const out: string[] = [];
    const check = (name: string, el: Element | null | undefined) => {
      if (!el) {
        out.push(`${name}: not found`);
        return;
      }
      const box = el.getBoundingClientRect();
      if (box.top < -0.5) out.push(`${name}: ${Math.round(-box.top)} px above the screen`);
      if (box.bottom > window.innerHeight + 0.5) {
        out.push(`${name}: ${Math.round(box.bottom - window.innerHeight)} px under the screen`);
      }
    };
    check('scene', scene);
    for (const [name, selector] of Object.entries(selectors)) {
      if (selector.startsWith('button=')) {
        const words = selector.slice('button='.length).split('|');
        const button = [...(scene?.querySelectorAll('button') ?? [])].find((b) =>
          words.includes((b.textContent ?? '').trim())
        );
        check(name, button);
      } else {
        for (const el of scene?.querySelectorAll(selector) ?? []) check(name, el);
        if (!scene?.querySelector(selector)) check(name, null);
      }
    }
    const sideways = document.documentElement.scrollWidth - window.innerWidth;
    if (sideways > 0) out.push(`the page scrolls ${sideways} px sideways`);
    return { out, scrollY: Math.round(window.scrollY) };
  }, parts);
}

/** The parts of a stepped scene: its title and its one orange way on. */
const SCENE_PARTS = { title: 'h3', 'the way on': 'button=Áfram|Til baka í valmynd' };

for (const { width, height } of SIZES) {
  test.describe(`Nærmynd on a laptop, ${width}×${height}`, () => {
    test.use({ viewport: { width, height } });

    for (const { game, scenes, open } of STEPPED) {
      test(
        `${game}: every scene is whole on screen and no step moves the page`,
        { tag: '@chromium-only' },
        async ({ page }) => {
          await openNaermynd(page, game, open);
          const title = page.locator('[data-scene] h3').first();
          let first: number | null = null;

          for (let scene = 1; scene <= scenes; scene += 1) {
            await expect(title).toHaveText(new RegExp(`^${scene}\\.`));
            await expect
              .poll(async () => (await measure(page, SCENE_PARTS)).out, {
                message: `scene ${scene}: what is not whole on screen`,
              })
              .toEqual([]);

            const { scrollY } = await measure(page, SCENE_PARTS);
            if (first === null) first = scrollY;
            // The opening scene and every one after it stand at one place on the page.
            await expect
              .poll(async () => (await measure(page, SCENE_PARTS)).scrollY, {
                message: `scene ${scene}: where the page stands`,
              })
              .toBe(first);

            const next = page.getByRole('button', { name: 'Áfram', exact: true });
            if (scene < scenes) {
              await page.waitForTimeout(450);
              await next.click();
            } else {
              // The last scene's way on leads back to the menu.
              await expect(next).toHaveCount(0);
              await expect(
                page.locator('[data-scene]').getByRole('button', { name: 'Til baka í valmynd' })
              ).toBeVisible();
            }
          }
        }
      );
    }

    test(
      `${ONE_VIEW}: the flasks, the tables, the slider and the way back are on one screen`,
      { tag: '@chromium-only' },
      async ({ page }) => {
        await openNaermynd(page, ONE_VIEW);
        const parts = {
          'a table': 'table',
          'the slider': 'input[type="range"]',
          'the play button': 'button=Spila|Stöðva',
          'the text': '[aria-live="polite"]',
          'the way back': 'button=Til baka í valmynd',
        };
        // The scene here ends in a line of small print about the scale, which may
        // stand at the fold; every part a student works with is held to the screen.
        const held = async () =>
          (await measure(page, parts)).out.filter((line) => !line.startsWith('scene:'));
        await expect.poll(held, { message: 'what is not whole on screen' }).toEqual([]);
        expect((await measure(page, {})).out.filter((line) => line.includes('above'))).toEqual([]);

        const { scrollY } = await measure(page, parts);
        await page.locator('[data-scene]').getByRole('button', { name: 'Spila' }).click();
        await page.waitForTimeout(600);
        expect((await measure(page, parts)).scrollY, 'playing does not move the page').toBe(
          scrollY
        );
        await expect.poll(held, { message: 'what is not whole on screen, playing' }).toEqual([]);
      }
    );
  });
}
