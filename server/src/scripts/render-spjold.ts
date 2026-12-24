/**
 * Render every Íslenskubraut teaching card to a static PDF.
 *
 *   pnpm --filter kvenno-server spjold [outDir]
 *
 * Each card depends only on its category and level, so all 18 are rendered once at build time
 * and served as files; the app links to them. Until Oct 2026 the backend rendered a card on
 * every download, and each backend failure was a download failure (PRs #87–#89).
 *
 * Writes to `apps/islenskubraut/public/spjold/` by default, which Vite serves in dev and copies
 * into `dist/islenskubraut/spjold/` on build. The folder is generated and gitignored.
 *
 * A card that does not print on exactly three pages fails the build: the printed card is
 * vocabulary, sentence frames and questions, one sheet each, and a fourth page splits a
 * question card from its answers.
 *
 * The A1 card's question page prints the pictograms a person has approved
 * (`content/islenskubraut/myndir/myndir.yaml`), as large as its three pages allow, with ARASAAC's
 * credit. A card with such a picture is CC BY-NC-SA 4.0, as the pictures are.
 *
 * Beside each card goes its word list (`ordalisti-*.pdf`), the words new at that level with a
 * column for the student's own language and four review boxes. It must fit on one page.
 *
 * Once at least half of a category's A1 words have an approved pictogram (`sheetPictures`), its
 * A1 word list prints them, and may then take a second page, the back of the same sheet. The
 * category also gets picture cards to cut out (`myndaspjold-*-A1.pdf`), twelve to a page.
 *
 * And, for each category with one, the guessing game (`giskaleikur-*.pdf`): the cards to cut out
 * and the questioner's sheet, one page each. And its talk-to-write sheet (`texti-*.pdf`), one page,
 * and its can-do strips with the teacher's checklist (`egget-*.pdf`), one page each.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { categories } from '../lib/islenskubraut-data.js';
import { giskaleikur } from '../lib/islenskubraut-giskaleikur.js';
import { egget } from '../lib/islenskubraut-egget.js';
import { texti } from '../lib/islenskubraut-texti.js';
import {
  LEVELS,
  PICTURE_CARDS_PER_PAGE,
  cardPictures,
  eggetFileName,
  generateEggetPdf,
  generateGiskaleikurPdf,
  generateMyndaspjoldPdf,
  generateOrdalistiPdf,
  generateTextiPdf,
  giskaleikurFileName,
  generatePdf,
  myndaspjoldFileName,
  ordalistiFileName,
  pdfPageCount,
  pictureCardWords,
  sheetPictures,
  spjaldFileName,
  textiFileName,
} from '../lib/islenskubraut-pdf.js';

const DEFAULT_OUT = fileURLToPath(
  new URL('../../../apps/islenskubraut/public/spjold', import.meta.url)
);
const outDir = resolve(process.argv[2] ?? DEFAULT_OUT);

// Cleared first, so a card whose category was removed or renamed does not linger.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const wrong: string[] = [];
let pictured = 0;
const pictureSheets: string[] = [];
for (const category of categories) {
  for (const level of LEVELS) {
    const file = spjaldFileName(category.id, level);
    const pictures = cardPictures(category.id, level);
    if (pictures) pictured += Object.keys(pictures.files).length;
    const pdf = await generatePdf(category, level, pictures);
    const pages = pdfPageCount(pdf);
    if (pages !== 3) wrong.push(`${file}: ${pages} pages`);
    writeFileSync(resolve(outDir, file), pdf);

    // The A1 sheets' pictures: none until at least half of the category's A1 words have one.
    const sheetFiles = sheetPictures(category, level);
    const listFile = ordalistiFileName(category.id, level);
    const list = await generateOrdalistiPdf(category, level, sheetFiles);
    const listPages = pdfPageCount(list);
    if (listPages > (sheetFiles ? 2 : 1)) {
      wrong.push(`${listFile}: ${listPages} pages, not ${sheetFiles ? 'one or two' : '1'}`);
    }
    writeFileSync(resolve(outDir, listFile), list);

    if (sheetFiles) {
      const cardsFile = myndaspjoldFileName(category.id);
      const cards = await generateMyndaspjoldPdf(category, sheetFiles);
      const cardsPages = pdfPageCount(cards);
      const expected = Math.ceil(
        pictureCardWords(category, sheetFiles).length / PICTURE_CARDS_PER_PAGE
      );
      if (cardsPages !== expected) wrong.push(`${cardsFile}: ${cardsPages} pages, not ${expected}`);
      writeFileSync(resolve(outDir, cardsFile), cards);
      pictureSheets.push(category.id);
    }

    const game = giskaleikur[category.id];
    if (game) {
      const gameFile = giskaleikurFileName(category.id, level);
      const gamePdf = await generateGiskaleikurPdf(category, level, game.levels[level]);
      const gamePages = pdfPageCount(gamePdf);
      if (gamePages !== 2) wrong.push(`${gameFile}: ${gamePages} pages, not 2`);
      writeFileSync(resolve(outDir, gameFile), gamePdf);
    }

    const sheet = texti[category.id];
    if (sheet) {
      const textFile = textiFileName(category.id, level);
      const textPdf = await generateTextiPdf(category, level, sheet.levels[level]);
      const textPages = pdfPageCount(textPdf);
      if (textPages !== 1) wrong.push(`${textFile}: ${textPages} pages, not 1`);
      writeFileSync(resolve(outDir, textFile), textPdf);
    }

    const can = egget[category.id];
    if (can) {
      const canFile = eggetFileName(category.id, level);
      const canPdf = await generateEggetPdf(category, level, can.levels[level]);
      const canPages = pdfPageCount(canPdf);
      if (canPages !== 2) wrong.push(`${canFile}: ${canPages} pages, not 2`);
      writeFileSync(resolve(outDir, canFile), canPdf);
    }
  }
}

if (wrong.length > 0) {
  console.error(
    `Íslenskubraut: every card must print on three pages, every word list and talk-to-write\n  sheet on one (an A1 word list with pictures on one or two), every guessing game and can-do\n  sheet on two, and picture cards twelve to a page.\n  ${wrong.join('\n  ')}`
  );
  process.exit(1);
}
console.log(
  `Íslenskubraut: ${categories.length * LEVELS.length} cards, word lists, guessing games, talk-to-write and can-do sheets written to ${outDir}`
);
console.log(`  The A1 cards print ${pictured} approved picture(s) from ARASAAC.`);
console.log(
  pictureSheets.length > 0
    ? `  A1 word lists with pictures, and picture cards: ${pictureSheets.join(', ')}.`
    : "  No A1 word list prints pictures and no picture cards are made yet: fewer than half of any\n  category's A1 words have an approved picture."
);
