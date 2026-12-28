import { expect, test, type Page } from '@playwright/test';

import {
  DESCRIBED_REACTIONS,
  label,
} from '../apps/games/1-ar/stilla-efnajofnur/src/data/descriptions';
import { REACTIONS } from '../apps/games/1-ar/stilla-efnajofnur/src/data/reactions';

/**
 * Stilla efnajöfnur: an equation stands on one line. Siggi, 2026-12-26: "equations with four
 * components (for example 2 reactants and two products) break between lines (the last product
 * is on the next line). This is unnecessarily confusing."
 *
 * Played on the built page, since jsdom lays nothing out. Each level poses all its reactions,
 * and each equation is measured at every size below. The described reactions carry states and
 * are longer: on a phone the longest take two lines, and may then break at the arrow only.
 */

const GAME = '/efnafraedi/1-ar/games/stilla-efnajofnur.html';

const SIZES = [
  { name: 'a laptop', width: 1366, height: 768, phone: false },
  { name: 'a tablet', width: 768, height: 1024, phone: false },
  { name: 'a phone', width: 390, height: 664, phone: true },
  { name: 'a small phone', width: 360, height: 640, phone: true },
];

test.use({ viewport: SIZES[0] });

/** Where the open equation's coefficients stand, and how far anything in it runs over. */
const readEquation = (page: Page) =>
  page.evaluate(() => {
    const numbers = [...document.querySelectorAll('[role="spinbutton"]')];
    let row = numbers[0];
    while (!numbers.every((n) => row.contains(n))) row = row.parentElement!;
    const box = row.getBoundingClientRect();
    const past = [...row.querySelectorAll('*')].map((el) => {
      const r = el.getBoundingClientRect();
      return Math.max(r.right - box.right, box.left - r.left);
    });
    const root = document.documentElement;
    return {
      formulas: numbers.map((n) => n.getAttribute('aria-label')!.replace('Stuðull ', '')),
      tops: numbers.map((n) => Math.round(n.getBoundingClientRect().top)),
      over: Math.max(root.scrollWidth - root.clientWidth, ...past),
    };
  });

const lines = (tops: number[]) => new Set(tops).size;

/**
 * Measures the open equation at every size. `left` is its number of reactants where it may
 * break at the arrow on a phone; without it, it may not break at all. Returns its formulas.
 */
async function measure(page: Page, left?: number): Promise<string> {
  await expect(page.getByRole('spinbutton').first()).toBeVisible();
  let written = '';
  for (const { name, width, height, phone } of SIZES) {
    await page.setViewportSize({ width, height });
    const { formulas, tops, over } = await readEquation(page);
    written = formulas.join(' ');
    if (phone && left !== undefined) {
      expect(lines(tops.slice(0, left)), `lines of the reactants, ${written}, ${name}`).toBe(1);
      expect(lines(tops.slice(left)), `lines of the products, ${written}, ${name}`).toBe(1);
    } else {
      expect(lines(tops), `lines of ${written} on ${name}`).toBe(1);
    }
    expect(over, `${written} past its row on ${name}`).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize(SIZES[0]);
  return written;
}

/** Presses a button that ignores a press within 400 ms of appearing (the double-tap guard). */
async function press(page: Page, name: string) {
  const button = page.getByRole('button', { name, exact: true });
  await expect(button).toBeVisible();
  await page.waitForTimeout(450);
  await button.click();
}

for (const [level, difficulty] of [
  ['1. Atómin talin', 'easy'],
  ['2. Fleiri frumefni í jöfnu', 'medium'],
  ['3. Brunajöfnur og lengri jöfnur', 'hard'],
] as const) {
  test(`every equation in ${level} stands on one line`, async ({ page }) => {
    const posed = REACTIONS.filter((r) => r.difficulty === difficulty);
    await page.goto(GAME);
    await page.getByRole('button', { name: level }).first().click();
    // Only part 1 opens on a page that explains the task.
    if (difficulty === 'easy') await press(page, 'Byrja');

    const met = new Set<string>();
    for (let i = 1; i <= posed.length; i++) {
      met.add(await measure(page));
      if (i === posed.length) break;
      await press(page, 'Athuga');
      await press(page, 'Næsta');
    }
    expect([...met].sort()).toEqual(
      posed.map((r) => [...r.reactants, ...r.products].map((m) => m.formula).join(' ')).sort()
    );
  });
}

test('a described equation breaks at the arrow or not at all', async ({ page }) => {
  // With this draw the run poses the four longest: the two that make a salt fall out of a
  // mixture of two salts or bases, and both of sodium with water.
  await page.addInitScript(() => {
    Math.random = () => 0.12;
  });
  await page.goto(GAME);
  await page.getByRole('button', { name: /Frá lýsingu til jöfnu/ }).click();

  const met: string[] = [];
  for (const last of [false, false, false, false, false, true]) {
    const described = page.locator('[data-item-start] p').first();
    await expect(described).toBeVisible();
    const text = await described.textContent();
    const reaction = DESCRIBED_REACTIONS.find((r) => r.description === text)!;
    for (const [side, species] of [
      ['Hvarfefni (vinstra megin)', reaction.reactants],
      ['Myndefni (hægra megin)', reaction.products],
    ] as const) {
      for (const { formula, state } of species) {
        await page
          .getByRole('group', { name: side })
          .getByRole('button', { name: label(formula, state), exact: true })
          .click();
      }
    }
    await press(page, 'Athuga');
    await measure(page, reaction.reactants.length);
    met.push(reaction.id);
    if (last) break;
    await press(page, 'Athuga');
    await press(page, 'Næsta');
  }
  expect(met).toEqual(expect.arrayContaining(['agcl', 'mgoh2', 'na-gufa', 'na-vatn']));
});
