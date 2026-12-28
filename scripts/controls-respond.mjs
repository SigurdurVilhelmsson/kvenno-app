#!/usr/bin/env node
/**
 * Every control in a game does something a student can see.
 *
 * Lögmál Hess had a switch, `Sýna saman`, that moved two curves by three units and changed no
 * word: nobody could tell what it did (Siggi, 2026-12-26). Every check at the time played the
 * question and its answer, and none pressed what stands beside them. This opens every recorded
 * screen (`e2e/mobile-game-screens.ts`) on a laptop, presses each control on it once, and fails
 * when the page looks the same as before.
 *
 * **What counts as a change.** Another word on the page, the control's own label included, or
 * another button that can now be pressed or no longer can. An answer option has done its work
 * when it is marked as picked and the screen has a button that commits it. Anything else must
 * move at least MIN_PIXELS outside the control itself: a switch that moves its own knob, or a
 * drawing by a hair, is the fault this looks for.
 *
 * **What is not pressed.** A disabled control; the option already chosen (pressing it again
 * changes nothing, rightly), which must say so with `aria-pressed`, `aria-checked`,
 * `aria-selected` or `aria-current`; the control the recorded steps pressed last, whose answer
 * stands there already, as `Athuga` on an entry that is not a number; and the ways out of a screen
 * in LEAVES. A control is pressed on the first recorded screen that has it otherwise: the same
 * name under the same heading is one control, whatever numbers it carries.
 *
 * A control with a reason to change nothing goes in ALLOWED with that reason.
 *
 * Usage:
 *   pnpm build:games
 *   node scripts/controls-respond.mjs [--game 2-ar/hess-law] [--dist dist] [--jobs 4]
 *        [--part 1/3] [--markdown <file>] [--verbose]
 *
 * Exits 1 when any control changes nothing, 0 when all respond.
 */
import { createServer } from 'node:http';
import { appendFileSync, createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from '@playwright/test';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
// Node strips the types from these two .ts modules; both have type-only imports.
const { GAME_SCREENS } = await import(join(repoRoot, 'e2e', 'mobile-game-screens.ts'));
const { runStep } = await import(join(repoRoot, 'e2e', 'screen-steps.ts'));

const { values: args } = parseArgs({
  options: {
    game: { type: 'string', multiple: true },
    dist: { type: 'string', default: join(repoRoot, 'dist') },
    jobs: { type: 'string', default: '4' },
    part: { type: 'string', default: '1/1' },
    chromium: { type: 'string' },
    markdown: { type: 'string' },
    verbose: { type: 'boolean', default: false },
  },
});

const LAPTOP = { width: 1366, height: 768 };

/**
 * Fewer changed pixels than this outside the control is no answer to a press. `Sýna saman`
 * redrew two curves, 6 039 pixels of a page some 1 366 wide, and no one saw what it did.
 */
const MIN_PIXELS = 8000;

/** Buttons that leave the screen. The phone specs hold where they lead. */
const LEAVES =
  /^(← )?Til baka|^Fleiri viðfangsefni|^Næsta$|^Sjá niðurstöður$|^Æfa aftur$|^Reyna aftur$|^Endurstilla$/;

/** What commits an option: pressing the option itself then needs to change no more than its mark. */
const COMMITS = [
  'Athuga',
  'Sjá hvað gerist',
  'Svara',
  'Byrja',
  'Setja litvísinn í flöskuna',
  'Lesa af þrýstimælinum',
];

/** `<game>, <screen>: <name>`: why a press changes next to nothing. */
const ALLOWED = {
  '3-ar/gas-law-challenge, Kanna — ranga reglan, mælingarnar segja annað: Breytist ekki':
    'The second wrong rule meets the same two readings as the first, so the same line answers it.',
};

const CONTROLS =
  'button:not([disabled]):not([aria-disabled=true]), [role=switch], input[type=checkbox], input[type=range], summary, select';

/** Same PRNG as e2e/mobile-vertical-checks.ts, so a run can be repeated. */
const SEED_RANDOM = `
  (() => {
    let s = 0x2f6b2e1d;
    Math.random = () => {
      s |= 0; s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
`;

const REMEMBER_PRESS = `
  addEventListener('click', (event) => {
    window.lastPressed = event.target.closest('button, [role=switch], summary');
  }, true);
`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** A static server for the built games on a free port. */
function serve(dir) {
  const root = resolve(dir);
  if (!existsSync(join(root, 'efnafraedi'))) {
    throw new Error(`${root} does not look like a built dist/ (no efnafraedi/)`);
  }
  const server = createServer((req, res) => {
    const file = resolve(root, `.${decodeURIComponent((req.url ?? '/').split('?')[0])}`);
    if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) =>
    server.listen(0, '127.0.0.1', () =>
      ok({ server, url: `http://127.0.0.1:${server.address().port}` })
    )
  );
}

/** A fresh page on one recorded screen. */
async function open(browser, baseUrl, game, screen) {
  const [year, slug] = game.split('/');
  const context = await browser.newContext({ viewport: LAPTOP, reducedMotion: 'reduce' });
  await context.addInitScript(SEED_RANDOM);
  await context.addInitScript(REMEMBER_PRESS);
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  try {
    await page.goto(`${baseUrl}/efnafraedi/${year}/games/${slug}.html`);
    for (const step of screen.steps) await runStep(page, step);
    // What a verdict or a page brings up ignores a press for 400 ms (`useArmedAfter`).
    await page.waitForTimeout(500);
    return page;
  } catch (error) {
    await context.close();
    throw new Error(`the screen's own steps: ${error.message.split('\n')[0]}`, { cause: error });
  }
}

/** The controls on screen now, in page order: which one, its name, and whether it is the chosen one. */
function controlsOn(page) {
  return page.locator(CONTROLS).evaluateAll((all) =>
    all.map((el, index) => {
      const name = (
        el.getAttribute('aria-label') ||
        (el.matches('input, select') &&
          (el.labels?.[0]?.textContent || el.getAttribute('aria-labelledby'))) ||
        el.textContent ||
        el.type ||
        ''
      )
        .replace(/\s+/g, ' ')
        .trim();
      const said = (attribute) => el.getAttribute(attribute) === 'true';
      const role = el.getAttribute('role');
      const chosen =
        said('aria-pressed') ||
        said('aria-selected') ||
        (el.hasAttribute('aria-current') && el.getAttribute('aria-current') !== 'false') ||
        (role === 'radio' && said('aria-checked'));
      const option =
        role !== 'switch' && el.matches('[role=radio], [role=checkbox], [aria-pressed], select');
      // Pressed last on the way here, so its answer is on the screen already. A switch turns back.
      const repeats = role !== 'switch' && el === window.lastPressed;
      const shown = el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      return { index, name, chosen, option, repeats, shown };
    })
  );
}

/** The heading a control's screen goes by. */
const headingOf = (page) =>
  page.evaluate(() => document.querySelector('h1, h2')?.textContent?.trim() ?? '');

/** Every word on the page that is not the control's own, nor a moving part's, and which buttons are live. */
function otherText(handle) {
  return handle.evaluate((own) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const words = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || own.contains(node) || parent.closest('script, style, [data-live]')) continue;
      if (node.textContent.trim() && parent.checkVisibility()) words.push(node.textContent);
    }
    // A button that can be pressed now, or no longer, is an answer too: `Athuga` after a pick.
    for (const other of document.querySelectorAll('button')) {
      if (other !== own) words.push(other.disabled || other.ariaDisabled === 'true' ? '-' : '+');
    }
    return words.join('\n');
  });
}

/** Pixels that differ between two screenshots outside one box; the page's height counts too. */
function changedPixels(page, before, after, box) {
  return page.evaluate(
    async ([a, b, own]) => {
      const load = async (data) => {
        const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
        return createImageBitmap(blob);
      };
      const [x, y] = await Promise.all([load(a), load(b)]);
      const width = Math.min(x.width, y.width);
      const height = Math.min(x.height, y.height);
      const read = (image) => {
        const context = new OffscreenCanvas(width, height).getContext('2d', {
          willReadFrequently: true,
        });
        context.drawImage(image, 0, 0);
        // The control's own look does not count, its focus ring included.
        if (own) context.clearRect(own.x - 6, own.y - 6, own.width + 12, own.height + 12);
        return context.getImageData(0, 0, width, height).data;
      };
      const [p, q] = [read(x), read(y)];
      let changed = Math.abs(x.height - y.height) * width;
      for (let i = 0; i < p.length; i += 4) {
        const off =
          Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]);
        if (off > 60) changed++;
      }
      return changed;
    },
    [before.toString('base64'), after.toString('base64'), box]
  );
}

const fullPage = (page) => page.screenshot({ fullPage: true, animations: 'disabled' });

async function press(control) {
  const kind = await control.evaluate((el) =>
    el.matches('input[type=range]') ? 'range' : el.tagName.toLowerCase()
  );
  if (kind === 'range') {
    // To the far end from where it stands: a step may be too small to show.
    await control.evaluate((el) => {
      const far = Number(el.max) - Number(el.value) > Number(el.value) - Number(el.min);
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(el, far ? el.max : el.min);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  } else if (kind === 'select') {
    const other = await control.evaluate(
      (el) => [...el.options].findIndex((o, i) => i !== el.selectedIndex && !o.disabled) // the first other one
    );
    if (other >= 0) await control.selectOption({ index: other });
  } else {
    await control.click();
  }
}

/** Presses a control: whether a word changed, or a button came alive, or the control is gone. */
async function pressAndRead(page, index) {
  const control = page.locator(CONTROLS).nth(index);
  await control.scrollIntoViewIfNeeded();
  const own = await control.elementHandle();
  const label = () => own.evaluate((el) => el.getAttribute('aria-label') ?? el.textContent);
  const [words, was] = [await otherText(own), await label()];
  await press(control);
  // The last wait is for a busy machine: a control that answers at once never gets that far.
  for (const wait of [150, 800, 1500]) {
    await page.waitForTimeout(wait);
    if (!(await own.evaluate((el) => el.isConnected))) return true;
    if ((await label()) !== was || (await otherText(own)) !== words) return true;
  }
  return false;
}

/**
 * Presses an option in place: whether it is marked as picked, and either changes a word elsewhere
 * or stands on a screen that can commit it. The words must be at rest first, so that a late answer
 * to the option before is never read as this one's.
 */
async function picks(page, own) {
  const mark = () =>
    own.evaluate(
      (el) => el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed') ?? el.value
    );
  const words = await otherText(own);
  const before = await mark();
  await page.waitForTimeout(60);
  const atRest = (await otherText(own)) === words;
  await press(own);
  await page.waitForTimeout(60);
  if ((await mark()) === before) return false;
  if (atRest && (await otherText(own)) !== words) return true;
  for (const name of COMMITS) {
    if (await page.getByRole('button', { name, exact: true }).first().isVisible()) return true;
  }
  return false;
}

/** The pixels a press changes outside the control, on a page of its own. */
async function pixelsMoved(browser, baseUrl, game, screen, index) {
  const page = await open(browser, baseUrl, game, screen);
  try {
    const control = page.locator(CONTROLS).nth(index);
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    const top = await page.evaluate(() => window.scrollY);
    const before = await fullPage(page);
    await press(control);
    await page.waitForTimeout(900);
    return await changedPixels(page, before, await fullPage(page), { ...box, y: box.y + top });
  } finally {
    await page.context().close();
  }
}

/** Tries again once: on a busy machine a step can run out of time for no fault of the game. */
async function twice(work) {
  try {
    return await work();
  } catch {
    return work();
  }
}

async function pool(jobs, size, work) {
  const queue = [...jobs];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) await work(queue.shift());
    })
  );
}

const asked = args.game ?? Object.keys(GAME_SCREENS);
const unknown = asked.filter((game) => !GAME_SCREENS[game]);
if (unknown.length) {
  console.error(`No recorded screens for ${unknown.join(', ')}`);
  process.exit(2);
}

// Every third game, or whatever part of them is asked for.
const [part, parts] = args.part.split('/').map(Number);
const games = asked.filter((_, at) => at % parts === part - 1);

const { server, url } = await serve(args.dist);
const browser = await chromium.launch({ executablePath: args.chromium });
const size = Number(args.jobs);
const dead = [];
const broken = [];
let pressed = 0;

for (const game of games) {
  const screens = GAME_SCREENS[game];
  const seen = new Set();
  // The screens take their controls in the recorded order, whichever opens first, so that every
  // run presses the same control on the same screen.
  const turns = screens.map(() => Promise.withResolvers());
  let count = 0;
  await pool([...screens.keys()], size, async (at) => {
    const screen = screens[at];
    const where = `${game}, ${screen.name}`;
    let page;
    try {
      page = await twice(() => open(browser, url, game, screen));
      const heading = await headingOf(page);
      const controls = await controlsOn(page);
      const fresh = [];
      await turns[at - 1]?.promise;
      for (const control of controls) {
        const key = `${heading}|${control.name.replace(/[\d,]+/g, '#')}`;
        const spent = control.chosen || control.repeats || LEAVES.test(control.name);
        if (!control.shown || spent || seen.has(key)) continue;
        seen.add(key);
        fresh.push(control);
      }
      turns[at].resolve();
      count += fresh.length;
      // Options first and all on one page, since picking one leaves the others where they are. They
      // are taken hold of before the first press: a pick may wake or put out another button, and
      // the number a control had in the list is then its neighbour's.
      const options = new Map();
      for (const { option, index } of fresh) {
        if (option) options.set(index, await page.locator(CONTROLS).nth(index).elementHandle());
      }
      const rest = [];
      for (const control of fresh) {
        const own = options.get(control.index);
        if (!own || !(await picks(page, own).catch(() => false))) rest.push(control);
      }
      let touched = fresh.some((control) => control.option);
      for (const { index, name } of rest) {
        const short = name.slice(0, 60);
        try {
          const responds = await twice(async () => {
            if (touched) {
              await page.context().close();
              page = await open(browser, url, game, screen);
            }
            touched = true;
            return pressAndRead(page, index);
          });
          if (responds) continue;
          const pixels = await twice(() => pixelsMoved(browser, url, game, screen, index));
          if (args.verbose) console.log(`  ${pixels} px  ${where}: ${short}`);
          if (pixels >= MIN_PIXELS || ALLOWED[`${where}: ${name}`]) continue;
          dead.push(`${where}: \`${short}\` (${pixels} pixels)`);
        } catch (error) {
          broken.push(`${where}, ${short}: ${error.message.split('\n')[0]}`);
        }
      }
    } catch (error) {
      broken.push(`${where}: ${error.message.split('\n')[0]}`);
    } finally {
      turns[at].resolve();
      await page?.context().close();
    }
  });
  pressed += count;
  console.log(`${game}: ${count} controls on ${screens.length} screens`);
}

await browser.close();
server.close();

const lines = [
  `## Controls that respond`,
  '',
  `${pressed} controls pressed in ${games.length} ${games.length === 1 ? 'game' : 'games'}. ` +
    `${dead.length} changed nothing a student can see.`,
  ...dead.map((line) => `- ${line}`),
  ...(broken.length ? ['', `Not reached (${broken.length}):`, ...broken.map((b) => `- ${b}`)] : []),
];
console.log(`\n${lines.join('\n')}`);
if (args.markdown) appendFileSync(args.markdown, `${lines.join('\n')}\n`);
process.exit(dead.length || broken.length ? 1 : 0);
