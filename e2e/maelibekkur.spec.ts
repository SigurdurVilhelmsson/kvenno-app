import { expect, test, type Page } from '@playwright/test';

/**
 * Mælibekkurinn, the measuring bench in Einingagreining, in a real layout:
 * jsdom measures neither text nor scroll. Found on the built page 2026-12-22.
 */

const GAME = '/efnafraedi/1-ar/games/dimensional-analysis.html';

const SIZES = [
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'phone', width: 390, height: 664 },
  { name: 'small phone', width: 360, height: 640 },
];

/** Open the bench as a student does: scroll down the menu to its card and press it. */
async function openBench(page: Page) {
  await page.goto(GAME);
  const card = page.locator('[data-level-card="maelibekkur"]');
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await expect(page.getByRole('heading', { name: 'Mælibekkurinn' })).toBeVisible();
}

/** Through the first prediction, to reading the measuring cylinder. */
async function goToStepTwo(page: Page) {
  await page.getByRole('radio').first().click();
  await page.getByRole('button', { name: 'Sjá hvað gerist' }).click();
  // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Áfram' }).click();
  await expect(page.getByLabel('2 af', { exact: false })).toBeVisible();
}

/**
 * How far the section's title is below the top of the screen; negative when it
 * is cut off. A section has no site header since the game moved onto
 * `docs/game-ux-standard.md` (the header is on the menu only). Where a screen
 * does have the sticky header, the title is measured from under it.
 */
function titleBelowHeader(page: Page) {
  return page.evaluate(() => {
    const header = document.querySelector('header')?.getBoundingClientRect();
    const title = document.querySelector('main h1')!.getBoundingClientRect();
    return title.top - (header ? header.bottom : 0);
  });
}

for (const { name, width, height } of SIZES) {
  test.describe(`Mælibekkurinn, ${name} ${width}×${height}`, () => {
    test.use({ viewport: { width, height } });

    test('opens with its title clear of the header', async ({ page }) => {
      await openBench(page);
      await expect.poll(() => titleBelowHeader(page)).toBeGreaterThanOrEqual(0);
    });

    test('opens Hittni og nákvæmni with its title clear of the header', async ({ page }) => {
      await page.goto(GAME);
      const card = page.locator('[data-level-card="accuracy"]');
      await card.scrollIntoViewIfNeeded();
      await card.click();
      await expect(page.locator('main h1')).toHaveText('Hittni og nákvæmni');
      await expect.poll(() => titleBelowHeader(page)).toBeGreaterThanOrEqual(0);
    });

    test('keeps the title clear of the header on step 2', async ({ page }) => {
      await openBench(page);
      await goToStepTwo(page);
      // The page may still be scrolling smoothly to the new step.
      await page.waitForTimeout(600);
      expect(await titleBelowHeader(page)).toBeGreaterThanOrEqual(0);
    });

    test('shows the whole unit on the measuring cylinder', async ({ page }) => {
      await openBench(page);
      await goToStepTwo(page);
      const outside = await page.locator('[data-cylinder] svg').evaluateAll((drawings) =>
        drawings.flatMap((svg) => {
          const box = svg.getBoundingClientRect();
          return [...svg.querySelectorAll('text')]
            .filter((text) => {
              const r = text.getBoundingClientRect();
              return r.left < box.left || r.right > box.right;
            })
            .map((text) => text.textContent);
        })
      );
      expect(outside).toEqual([]);
    });
  });
}
