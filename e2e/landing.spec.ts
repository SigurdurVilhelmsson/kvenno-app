import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

const h1 = (page: Page) => page.locator('h1');
const YEARS = [
  { id: '1-ar', label: '1. ár' },
  { id: '2-ar', label: '2. ár' },
  { id: '3-ar', label: '3. ár' },
];

test.describe('Front page', () => {
  test('shows both tracks, chemistry by year and Íslenskubraut by card', async ({ page }) => {
    await page.goto('/');
    await expect(h1(page)).toHaveText('Hvað ætlar þú að æfa?');

    const chemistry = page.getByRole('region', { name: 'Efnafræði' });
    for (const { label } of YEARS) {
      await expect(chemistry.getByRole('link', { name: label })).toBeVisible();
    }
    const cards = page.getByRole('region', { name: 'Íslenskubraut' });
    await expect(cards.getByRole('link', { name: 'Dýr' })).toBeVisible();
  });

  // The pictures belong to Íslenskubraut, which is built apart from this page. A missing one is
  // answered with that app's HTML and a 200, so only a drawn picture shows it is there.
  test('draws every pictogram', async ({ page }) => {
    await page.goto('/');
    const pictures = page.getByRole('region', { name: 'Íslenskubraut' }).locator('img');
    await expect(pictures).toHaveCount(7);
    for (const picture of await pictures.all()) {
      await expect
        .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  });

  test('is two clicks from a game', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('region', { name: 'Efnafræði' })
      .getByRole('link', { name: '3. ár' })
      .click();
    await page.waitForURL('**/efnafraedi/3-ar');
    await page.getByRole('link', { name: /Sýrufastinn/ }).click();
    await page.waitForURL('**/efnafraedi/3-ar/games/syrufastinn.html');
    await expect(page).toHaveTitle(/Sýrufastinn/);
  });

  test('opens an Íslenskubraut card', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('region', { name: 'Íslenskubraut' })
      .getByRole('link', { name: 'Matur og drykkur' })
      .click();
    await page.waitForURL('**/islenskubraut/spjald/matur');
    await expect(h1(page)).toContainText('Matur og drykkur');
  });

  test('leads to the whole of chemistry', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Öll viðfangsefni' }).click();
    await page.waitForURL('**/efnafraedi');
    await expect(h1(page)).toHaveText('Efnafræði');
  });
});

test.describe('Chemistry page', () => {
  for (const { id, label } of YEARS) {
    test(`opens the page of ${label}`, async ({ page }) => {
      await page.goto('/efnafraedi');
      await page.getByRole('region', { name: label }).getByRole('link', { name: label }).click();
      await page.waitForURL(`**/efnafraedi/${id}`);
      await expect(h1(page)).toHaveText(`Efnafræði, ${label}`);
    });
  }

  test('opens a game straight from its name', async ({ page }) => {
    await page.goto('/efnafraedi');
    await page.getByRole('link', { name: 'Lögmál Hess' }).click();
    await page.waitForURL('**/efnafraedi/2-ar/games/hess-law.html');
  });
});

test.describe('Year page', () => {
  test('is the list of games, at both of its addresses', async ({ page }) => {
    for (const url of ['/efnafraedi/2-ar', '/efnafraedi/2-ar/games/']) {
      await page.goto(url);
      await expect(h1(page)).toHaveText('Efnafræði, 2. ár');
      await expect(page.locator('main a[href*="/games/"][href*=".html"]')).toHaveCount(9);
    }
  });

  test('leads from one year to another', async ({ page }) => {
    await page.goto('/efnafraedi/1-ar');
    const years = page.getByRole('navigation', { name: 'Ár', exact: true });
    await expect(years.getByRole('link', { name: '1. ár' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    await years.getByRole('link', { name: '2. ár' }).click();
    await page.waitForURL('**/efnafraedi/2-ar');
    await expect(h1(page)).toHaveText('Efnafræði, 2. ár');
  });

  test('breadcrumbs lead up to chemistry and home', async ({ page }) => {
    await page.goto('/efnafraedi/1-ar');
    const crumbs = page.getByLabel('Brauðmolaslóð');
    await crumbs.getByRole('link', { name: 'Efnafræði' }).click();
    await page.waitForURL('**/efnafraedi');
    await crumbs.getByRole('link', { name: 'Heim' }).click();
    await page.waitForURL(/\/$/);
    await expect(h1(page)).toHaveText('Hvað ætlar þú að æfa?');
  });

  test("a game's way back leads to its year", async ({ page }) => {
    await page.goto('/efnafraedi/2-ar/games/hess-law.html');
    await page.getByRole('link', { name: 'Fleiri viðfangsefni' }).last().click();
    await page.waitForURL('**/efnafraedi/2-ar/games/');
    await expect(h1(page)).toHaveText('Efnafræði, 2. ár');
  });
});

// jsdom computes no colours, so the unit tests' axe run has no contrast check.
for (const url of ['/', '/efnafraedi', '/efnafraedi/1-ar', '/efnafraedi/2-ar']) {
  test(`${url} has no WCAG AA violations`, async ({ page }) => {
    await page.goto(url);
    await expect(h1(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual(
      []
    );
  });
}
