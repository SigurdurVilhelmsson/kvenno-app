/**
 * PDF generation for Islenskubraut teaching cards.
 * The only copy: the SPA has no PDF code of its own and calls this route.
 */

import { fileURLToPath } from 'node:url';
import ReactPDF, {
  Document,
  Font,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer';
import qrcode from 'qrcode-generator';
import type { ReactElement, ReactNode } from 'react';
import type { Category, GuidingQuestion, Level } from '../types/index.js';
import { sheetHasPictures, wordsAt } from '../types/islenskubraut.js';
import { ARASAAC_CREDIT, myndir, type MyndSkra } from './islenskubraut-myndir.js';

/**
 * Noto Sans, bundled in `server/fonts/` (@fontsource/noto-sans 5.3.0 — SIL Open Font
 * License, `fonts/OFL.txt`). Two things were wrong with the fonts this replaced:
 *
 * - They were URLs on cdn.jsdelivr.net, fetched when the first card was rendered. Any
 *   server that could not reach the CDN answered every download with a 500.
 * - They were the `latin-ext` subset, which starts at U+0100 and so holds neither
 *   A–Z nor a single Icelandic letter (á ð é í ó ú ý þ æ ö are all U+00C0–00FF).
 *   react-pdf silently fell back to Helvetica for every character, so even when the
 *   fetch worked the card was never set in Noto Sans. `latin` covers U+0000–00FF.
 *
 * The path is resolved from this module, and `../../fonts` is `server/fonts` from both
 * `src/lib/` (tsx, vitest) and `dist/lib/` (production), since tsc copies no assets.
 */
const fontPath = (file: string) => fileURLToPath(new URL(`../../fonts/${file}`, import.meta.url));

// react-pdf hyphenates long words at line ends by default, which split words a learner is
// trying to read (`sér-` / `fræðingar`). A word now moves to the next line whole.
Font.registerHyphenationCallback((word) => [word]);

Font.register({
  family: 'NotoSans',
  fonts: [
    { src: fontPath('noto-sans-latin-400-normal.woff'), fontWeight: 'normal' },
    { src: fontPath('noto-sans-latin-700-normal.woff'), fontWeight: 'bold' },
  ],
});

/**
 * Render a document to PDF bytes, every PDF in this file going through here.
 *
 * Each render gets freshly loaded fonts. react-pdf keeps one font object per registered file for
 * the life of the process, and once it has set one document, a later document in the same
 * process can lose a glyph: rendered after its card, a talk-to-write sheet printed `llin` for
 * `Ullin`, on the page and in the text layer, and the cards' `Efniviður` printed as `fniviður`
 * (REVIEW-QUEUE D3). Either document alone renders whole. `Font.reset()` cannot be used: it clears
 * the data but keeps the finished load, so the font never reloads. Clearing both is what works.
 *
 * Renders run one at a time, so a reload never lands in the middle of another document.
 */
let renderQueue: Promise<unknown> = Promise.resolve();

export function renderPdf(doc: ReactElement): Promise<Buffer> {
  const run = renderQueue.then(async () => {
    const family = Font.getRegisteredFonts().NotoSans as unknown as {
      sources: { data: unknown; loadResultPromise: unknown }[];
    };
    for (const source of family.sources) {
      source.data = null;
      source.loadResultPromise = null;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfStream = await ReactPDF.renderToStream(doc as any);
    const chunks: Buffer[] = [];
    for await (const chunk of pdfStream) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
    }
    return Buffer.concat(chunks);
  });
  renderQueue = run.catch(() => undefined);
  return run;
}

/**
 * Pictograms on a printed card: for each answer on the question page that has one, the PNG's
 * path. They are ARASAAC's (CC BY-NC-SA 4.0), so a card that prints one carries `credit`, and
 * only pictures a person has approved are printed (`render-spjold.ts`).
 */
export interface CardPictures {
  /** `files[answer]` is the path of that answer's picture. */
  files: Record<string, string>;
  /** ARASAAC's credit line, printed on the page that shows its pictures. */
  credit: string;
  /**
   * The side of a picture above a main question's answer, in points. Left out, `generatePdf`
   * takes the largest of `PICTURE_SIZES` that keeps the card on three pages.
   */
  size?: number;
}

/**
 * The sizes a card's pictures are tried at, largest first: 30 pt is a little over a centimetre on
 * paper. A card with many questions takes a smaller one, so its question page stays one page.
 */
export const PICTURE_SIZES = [40, 34, 30, 27, 24] as const;

/** A picture beside a context box's answer, from the size above its main answers. */
const contextSize = (size: number) => Math.round((size * 2) / 3);

/**
 * The pictograms' folder: the app's `public/myndir/`, three folders up from `src/lib/` and from
 * `dist/lib/` alike. The cards are rendered where the repository is, at build time.
 */
const PICTURE_DIR = fileURLToPath(
  new URL('../../../apps/islenskubraut/public/myndir/', import.meta.url)
);

/**
 * The pictures to print on a category's card at a level. Only the A1 card has any, as on the
 * web, and by default only approved ones: `pictures` is `myndir` from the generated data, and a
 * test passes `myndirDrog` to hold the cards to three pages with every chosen picture.
 */
export function cardPictures(
  categoryId: string,
  level: Level,
  pictures: Record<string, Record<string, MyndSkra>> = myndir
): CardPictures | undefined {
  if (level !== 'A1') return undefined;
  const chosen = Object.entries(pictures[categoryId] ?? {});
  if (chosen.length === 0) return undefined;
  return {
    files: Object.fromEntries(chosen.map(([chip, file]) => [chip, `${PICTURE_DIR}${file}.png`])),
    credit: ARASAAC_CREDIT,
  };
}

/** The site the printed cards point back to. */
export const SITE = 'https://kvenno.app';

/**
 * The address of a card's own page at a level, where a play button speaks each word, frame and
 * example. The printed card carries it as a code, so a student holding the paper can hear it.
 */
export function cardAddress(categoryId: string, level: Level): string {
  return `${SITE}/islenskubraut/spjald/${categoryId}?stig=${level}`;
}

/**
 * A QR code for `text`: `size` modules a side, and the dark ones as one SVG path on that grid,
 * each run of dark modules in a row a rectangle. One path, so a viewer fills it in one go and
 * leaves no hairline between rows. Error correction M: a crease or a thumb may cover 15 %.
 */
export function qrCode(text: string): { size: number; path: string } {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  let path = '';
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (!qr.isDark(row, col)) continue;
      let end = col;
      while (end + 1 < size && qr.isDark(row, end + 1)) end++;
      const run = end - col + 1;
      path += `M${col} ${row}h${run}v1h-${run}z`;
      col = end;
    }
  }
  return { size, path };
}

/** White around a code, in modules: the standard asks for four. */
export const CODE_QUIET = 4;
/** A code's side on paper with its white edge, in points: a little under two centimetres. */
export const CODE_SIDE = 56;
/** The loudspeaker of the web page's play buttons (`Hlusta.tsx`), so paper and screen agree. */
const SPEAKER =
  'M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.48 4.48 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z';

/**
 * The pictures a category's A1 word list and picture cards print: the approved ones, once at
 * least half of the card's A1 words have one (`sheetHasPictures`), and otherwise none. A test
 * passes `myndirDrog` to hold the sheets to their pages with every chosen picture.
 */
export function sheetPictures(
  category: Category,
  level: Level,
  pictures: Record<string, Record<string, MyndSkra>> = myndir
): CardPictures | undefined {
  if (level !== 'A1' || !sheetHasPictures(category, pictures[category.id])) return undefined;
  return cardPictures(category.id, level, pictures);
}

const styles = StyleSheet.create({
  page: { fontFamily: 'NotoSans', padding: 30, backgroundColor: '#FFFFFF' },
  frontHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  frontHeaderText: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF' },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  // The code is taller than the header's line of text, so it reaches 9 pt into the header's
  // padding above and below. The header keeps its height and nothing under it moves.
  code: { flexDirection: 'row', alignItems: 'center', marginLeft: 12, marginVertical: -9 },
  codeBox: { backgroundColor: '#FFFFFF', borderRadius: 4, marginLeft: 4 },
  // White with the level in the category colour: white text on a white wash fell below 4.5:1.
  levelBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelBadgeText: { fontSize: 14, fontWeight: 'bold' },
  subCategoryBox: {
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    overflow: 'hidden',
  },
  subCategoryHeader: { paddingHorizontal: 10, paddingVertical: 5 },
  subCategoryHeaderText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  subCategoryBody: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  optionTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    marginRight: 4,
    marginBottom: 4,
  },
  optionText: { fontSize: 10 },
  // A chip with a pictogram: the picture stands above its word, and words in one row share a
  // line whether or not they have a picture (`questionBody` aligns the chips at their foot).
  optionTagPicture: { alignItems: 'center' },
  optionPicture: { marginBottom: 1 },
  // The vocabulary page is read across a table once laminated, so its words are larger
  // than the question card's, which has to fit nine questions on one page.
  vocabTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    marginRight: 5,
    marginBottom: 5,
  },
  vocabText: { fontSize: 12 },
  backHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 30,
  },
  sentenceTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 24,
  },
  frameBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    alignItems: 'center',
  },
  frameText: { fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  exampleBox: { backgroundColor: '#F9FAFB', borderRadius: 8, padding: 14, marginTop: 24 },
  exampleLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#6B7280',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  exampleText: { fontSize: 12, color: '#374151' },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 8,
    color: '#6B7280',
  },
  questionBox: {
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    overflow: 'hidden',
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#F9FAFB',
  },
  questionText: { fontSize: 10, fontWeight: 'bold', color: '#1F2937' },
  questionLabel: { fontSize: 8, color: '#6B7280' },
  questionBody: {
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: 3,
  },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 6 },
  dividerLine: { flex: 1, borderBottomWidth: 1, borderBottomColor: '#D1D5DB' },
  dividerText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#6B7280',
    textTransform: 'uppercase',
    paddingHorizontal: 8,
  },
  contextGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  contextCard: { width: '48%', borderRadius: 6, overflow: 'hidden', marginBottom: 4 },
  contextCardHeader: { paddingHorizontal: 8, paddingVertical: 4 },
  contextCardHeaderText: { fontSize: 9, fontWeight: 'bold', color: '#FFFFFF' },
  contextCardBody: { paddingHorizontal: 8, paddingVertical: 4 },
  // One wrapping line rather than one answer per line: a column of thirteen time words
  // is what pushed the A2 and B1 question cards onto a fourth page.
  contextCardOptions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  contextCardOption: { fontSize: 9, fontWeight: 'bold', marginRight: 4, lineHeight: 1.5 },
  // A picture and its word are one box, so a line never breaks between them.
  contextCardPictured: { flexDirection: 'row', alignItems: 'center' },
  contextCardPicture: { marginRight: 2, backgroundColor: '#FFFFFF', borderRadius: 2 },
  // ARASAAC's licence asks for its credit wherever its pictures are shown.
  pictureCredit: {
    position: 'absolute',
    bottom: 32,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 6.5,
    color: '#6B7280',
  },
  questionPageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  questionPageHeaderText: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  questionPageTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
});

interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

/** The tinted background and border of an answer tag, from its text colour. */
function tint(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function LevelBadge({ level, color }: { level: Level; color: string }) {
  return (
    <View style={styles.levelBadge}>
      <Text style={{ ...styles.levelBadgeText, color }}>{level}</Text>
    </View>
  );
}

/**
 * The card's code, with a loudspeaker beside it in place of words: a beginner cannot read an
 * instruction yet, and the web page's play buttons carry the same sign.
 */
function CardCode({ categoryId, level }: { categoryId: string; level: Level }) {
  const { size, path } = qrCode(cardAddress(categoryId, level));
  const span = size + 2 * CODE_QUIET;
  return (
    <View style={styles.code}>
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Path d={SPEAKER} fill="#FFFFFF" />
      </Svg>
      <View style={styles.codeBox}>
        <Svg
          width={CODE_SIDE}
          height={CODE_SIDE}
          viewBox={`${-CODE_QUIET} ${-CODE_QUIET} ${span} ${span}`}
        >
          <Path d={path} fill="#000000" />
        </Svg>
      </View>
    </View>
  );
}

function QuestionBlock({
  question,
  level,
  categoryColor,
  pictures,
  size,
}: {
  question: GuidingQuestion;
  level: Level;
  categoryColor: string;
  pictures: Record<string, string>;
  size: number;
}) {
  const answers = question.answers.find((a) => a.level === level);
  if (!answers || answers.options.length === 0) return null;
  const tag = {
    ...styles.optionTag,
    borderColor: tint(categoryColor, 0.25),
    backgroundColor: tint(categoryColor, 0.05),
  };

  return (
    <View style={styles.questionBox} wrap={false}>
      <View style={styles.questionHeader}>
        <Text style={styles.questionText}>{question.question}</Text>
        <Text style={styles.questionLabel}>{question.label ?? ''}</Text>
      </View>
      <View style={styles.questionBody}>
        {answers.options.map((option, i) => (
          <View key={i} style={pictures[option] ? { ...tag, ...styles.optionTagPicture } : tag}>
            {pictures[option] && (
              <Image
                src={pictures[option]}
                style={{ ...styles.optionPicture, width: size, height: size }}
              />
            )}
            <Text style={{ ...styles.optionText, color: categoryColor }}>{option}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ContextCard({
  question,
  level,
  color,
  pictures,
  size,
}: {
  question: GuidingQuestion;
  level: Level;
  color: string;
  pictures: Record<string, string>;
  size: number;
}) {
  const answers = question.answers.find((a) => a.level === level);
  if (!answers || answers.options.length === 0) return null;

  return (
    <View style={{ ...styles.contextCard, backgroundColor: tint(color, 0.08) }} wrap={false}>
      <View style={{ ...styles.contextCardHeader, backgroundColor: color }}>
        <Text style={styles.contextCardHeaderText}>{question.question}</Text>
      </View>
      <View style={styles.contextCardBody}>
        {/* Each answer is its own box, so a line breaks between answers, never inside one,
            and no separator is left dangling at a line's start or end. */}
        <View style={styles.contextCardOptions}>
          {answers.options.map((option, i) => {
            const word = (
              <Text key={i} style={{ ...styles.contextCardOption, color }}>
                {i < answers.options.length - 1 ? `${option} ·` : option}
              </Text>
            );
            return pictures[option] ? (
              <View key={i} style={styles.contextCardPictured}>
                <Image
                  src={pictures[option]}
                  style={{ ...styles.contextCardPicture, width: size, height: size }}
                />
                {word}
              </View>
            ) : (
              word
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function createSpjaldDocument(
  category: Category,
  level: Level,
  pictures?: CardPictures
): ReactElement {
  const files = pictures?.files ?? {};
  const size = pictures?.size ?? PICTURE_SIZES[0];
  // The credit only where a picture is printed: an answer on this card and level that has one.
  const pictured = category.guidingQuestions.some((q) =>
    q.answers.find((a) => a.level === level)?.options.some((option) => files[option])
  );
  const sentenceFrame = category.sentenceFrames.find((sf) => sf.level === level);
  const example = category.examples.find((e) => e.level === level)?.text ?? '';
  const vocabTag = {
    ...styles.vocabTag,
    borderColor: tint(category.color, 0.25),
    backgroundColor: tint(category.color, 0.05),
  };
  // Which questions are coloured context boxes is declared in the YAML (`context:`).
  const mainQuestions = category.guidingQuestions.filter((q) => !q.context);
  const contextQuestions = category.guidingQuestions.filter((q) => q.context);
  const footerText = `Íslenskubraut — Kvennaskólinn í Reykjavík — ${category.name} ${level}`;
  const footer = <Text style={styles.footer}>{footerText}</Text>;
  // The first two pages carry the code. The question page's header is too low for one that
  // scans well, and a taller header there would cost the pictures a size.
  const headerRight = (
    <View style={styles.headerRight}>
      <LevelBadge level={level} color={category.color} />
      <CardCode categoryId={category.id} level={level} />
    </View>
  );

  return (
    <Document>
      {/* Page 1: Vocabulary */}
      <Page size="A4" style={styles.page}>
        <View style={{ ...styles.frontHeader, backgroundColor: category.color }}>
          <Text style={styles.frontHeaderText}>{category.name.toUpperCase()}</Text>
          {headerRight}
        </View>
        {/* Each group shows the words up to this level; a group with none yet is left out. */}
        {category.subCategories
          .map((sub) => ({ name: sub.name, options: wordsAt(sub, level) }))
          .filter((sub) => sub.options.length > 0)
          .map((sub, index) => (
            <View key={index} style={styles.subCategoryBox} wrap={false}>
              {/* The full colour, not a faded one: white text on 80 % fell below 4.5:1. */}
              <View style={{ ...styles.subCategoryHeader, backgroundColor: category.color }}>
                <Text style={styles.subCategoryHeaderText}>{sub.name}</Text>
              </View>
              <View style={styles.subCategoryBody}>
                {sub.options.map((option, i) => (
                  <View key={i} style={vocabTag}>
                    <Text style={{ ...styles.vocabText, color: category.color }}>{option}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        {footer}
      </Page>

      {/* Page 2: Sentence frames */}
      <Page size="A4" style={styles.page}>
        <View style={{ ...styles.backHeader, backgroundColor: category.color }}>
          <Text style={styles.frontHeaderText}>{category.name.toUpperCase()}</Text>
          {headerRight}
        </View>
        <Text style={styles.sentenceTitle}>Setningarammar</Text>
        {sentenceFrame?.frames.map((frame, index) => (
          <View
            key={index}
            style={{ ...styles.frameBox, borderColor: tint(category.color, 0.25) }}
            wrap={false}
          >
            <Text style={{ ...styles.frameText, color: category.color }}>{frame}</Text>
          </View>
        ))}
        <View style={styles.exampleBox}>
          <Text style={styles.exampleLabel}>Dæmi</Text>
          <Text style={styles.exampleText}>{example}</Text>
        </View>
        {/* No teacher note: students handle the printed card. The note is on the web page. */}
        {footer}
      </Page>

      {/* Page 3: Question card */}
      <Page size="A4" style={styles.page}>
        <View style={{ ...styles.questionPageHeader, backgroundColor: category.color }}>
          <Text style={styles.questionPageHeaderText}>{category.name.toUpperCase()}</Text>
          <LevelBadge level={level} color={category.color} />
        </View>
        <Text style={styles.questionPageTitle}>Spurningaspjald</Text>
        {mainQuestions.map((q, i) => (
          <QuestionBlock
            key={i}
            question={q}
            level={level}
            categoryColor={category.color}
            pictures={files}
            size={size}
          />
        ))}
        {contextQuestions.length > 0 && (
          <>
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Notagildi og samhengi</Text>
              <View style={styles.dividerLine} />
            </View>
            <View style={styles.contextGrid}>
              {contextQuestions.map(
                (q, i) =>
                  q.context && (
                    <ContextCard
                      key={i}
                      question={q}
                      level={level}
                      color={q.context.color}
                      pictures={files}
                      size={contextSize(size)}
                    />
                  )
              )}
            </View>
          </>
        )}
        {pictured && pictures && <Text style={styles.pictureCredit}>{pictures.credit}</Text>}
        {footer}
      </Page>
    </Document>
  );
}

/** The three levels every category is printed at. */
export const LEVELS: readonly Level[] = ['A1', 'A2', 'B1'];

/** Every answer on the card at a level, as printed: the words a student meets there. */
function answersAt(category: Category, level: Level): string[] {
  return category.guidingQuestions.flatMap(
    (q) => q.answers.find((a) => a.level === level)?.options ?? []
  );
}

export interface WordGroup {
  question: string;
  words: string[];
}

/**
 * The words new on the card at a level: its answers that the level below does not print, each
 * once, under the first question that offers it. A2 and B1 repeat most of the level below, so a
 * sheet of every answer would grow to ninety rows by B1. A student keeps each level's sheet.
 */
export function newWordsAt(category: Category, level: Level): WordGroup[] {
  const below = LEVELS[LEVELS.indexOf(level) - 1];
  // `gamall/gömul` and `gömul/gamall` are one word written two ways on different questions.
  const key = (w: string) => w.split('/').sort().join('/');
  const seen = new Set((below ? answersAt(category, below) : []).map(key));
  return category.guidingQuestions
    .map((q) => {
      const words = (q.answers.find((a) => a.level === level)?.options ?? []).filter((w) => {
        if (seen.has(key(w))) return false;
        seen.add(key(w));
        return true;
      });
      return { question: q.question, words };
    })
    .filter((g) => g.words.length > 0);
}

/** The days a word is reviewed on: spaced, not massed (docs/research/islenskubraut-additions/). */
export const REVIEW_DAYS = [1, 3, 7, 14] as const;

const listStyles = StyleSheet.create({
  // The footer sits 20 pt from the bottom; the last row must stop above it.
  page: { paddingTop: 24, paddingBottom: 36 },
  // With pictures the credit stands above the footer, in two lines.
  picturedPage: { paddingBottom: 54 },
  // The word, the writing line and the boxes: all of a row but its picture.
  rest: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 8,
  },
  headerText: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', marginBottom: 3 },
  instructions: { fontSize: 9, color: '#374151', marginBottom: 8, lineHeight: 1.35 },
  headRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderBottomWidth: 1.5,
    paddingBottom: 3,
    marginBottom: 2,
  },
  headText: { fontSize: 8, fontWeight: 'bold', color: '#374151' },
  // Regular weight, as are the words: in bold, react-pdf writes `y` into the PDF's text layer
  // wrongly, and dropped the `s` of `syndir` from the page outright.
  group: { fontSize: 7.5, color: '#4B5563', marginTop: 2.5 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: 13.5,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
  },
  word: { width: '32%', fontSize: 10.5, lineHeight: 1.2, paddingBottom: 1.5 },
  own: {
    width: '42%',
    marginRight: '4%',
    marginBottom: 2.5,
    borderBottomWidth: 0.75,
    borderBottomColor: '#9CA3AF',
    height: 10,
  },
  days: { width: '22%', flexDirection: 'row', justifyContent: 'space-between' },
  dayHead: { width: 14, fontSize: 8, fontWeight: 'bold', color: '#374151', textAlign: 'center' },
  box: { width: 10, height: 10, borderWidth: 0.75, borderColor: '#6B7280', margin: 2 },
});

/** The rows a word list's first page holds under its title, in points, and its two pages. */
const LIST_ONE_PAGE = 600;
const LIST_TWO_PAGES = 1300;
/** The smallest picture a list prints: the smallest on the card, a little over half a centimetre. */
const LIST_PICTURE_MIN = 16;

/**
 * Orðalisti: one A4 page per category and level, for a student to keep. Each word new at the
 * level, a line to write it in their own language, and four boxes to tick when they review it.
 * The own-language column gives part of what first-language glosses give, with no translations
 * to source or check.
 *
 * With `pictures` (the A1 list, once its pictures are approved: `sheetPictures`) each word that
 * has one prints it before the word, and the list carries ARASAAC's credit. A picture needs a
 * taller row than a word does, so a long list then runs onto a second page, the back of the
 * same sheet, instead of shrinking its pictures past reading.
 */
export function createOrdalistiDocument(
  category: Category,
  level: Level,
  pictures?: CardPictures
): ReactElement {
  const groups = newWordsAt(category, level);
  const files = pictures?.files ?? {};
  const pictured = groups.some((g) => g.words.some((w) => files[w]));
  // A short list gets taller rows, so there is room to write; a long one still fits one page.
  const lines = groups.reduce((n, g) => n + g.words.length + 0.75, 0);
  // Past about forty rows (Klæðnaður and Matur at A1, since every colour and garment moved there)
  // the words step down a size so the list still fits.
  const dense = !pictured && lines > 40;
  // Pictures: the credit takes 18 pt of each page, and a row is 2 pt taller than its picture.
  const room = LIST_ONE_PAGE - 18;
  const onePage = room / lines >= LIST_PICTURE_MIN + 2;
  const rowHeight = pictured
    ? Math.min(26, (onePage ? room : LIST_TWO_PAGES - 36) / lines)
    : Math.min(24, Math.max(dense ? 11 : 13.5, LIST_ONE_PAGE / lines));
  const pictureSize = Math.min(24, rowHeight - 2);
  const wordSize = dense ? { fontSize: 9.5, lineHeight: 1.1, paddingBottom: 1 } : {};
  // A box with its margin is 14 pt tall and the writing line 12.5, more than a dense row, so
  // both shrink with it.
  const boxSize = dense ? { width: 9, height: 9, margin: 1 } : {};
  const ownSize = dense ? { height: 9, marginBottom: 1.5 } : {};
  // On every page, since a list with pictures may have two.
  const footer = (
    <Text style={styles.footer} fixed>
      {`Íslenskubraut — Kvennaskólinn í Reykjavík — ${category.name} ${level} — orðalisti`}
    </Text>
  );
  const pictureColumn = { width: pictureSize + 6, height: pictureSize };
  return (
    <Document>
      <Page
        size="A4"
        style={{ ...styles.page, ...listStyles.page, ...(pictured ? listStyles.picturedPage : {}) }}
      >
        <View style={{ ...listStyles.header, backgroundColor: category.color }}>
          <Text style={listStyles.headerText}>{category.name.toUpperCase()}</Text>
          <LevelBadge level={level} color={category.color} />
        </View>
        <Text style={listStyles.title}>Orðalisti</Text>
        <Text style={listStyles.instructions}>
          {level === 'A1' ? 'Orðin á spjaldinu.' : `Ný orð á spjaldinu á stigi ${level}.`} Skrifaðu
          hvert orð á þínu tungumáli. Rifjaðu orðin upp eftir 1, 3, 7 og 14 daga og merktu við í
          hvert sinn.
        </Text>
        <View style={{ ...listStyles.headRow, borderBottomColor: category.color }}>
          {pictured && <View style={{ width: pictureColumn.width }} />}
          <View style={listStyles.rest}>
            <Text style={{ ...listStyles.headText, width: '32%' }}>Orð</Text>
            <Text style={{ ...listStyles.headText, width: '46%' }}>Á mínu tungumáli</Text>
            <View style={listStyles.days}>
              {REVIEW_DAYS.map((d) => (
                <Text key={d} style={listStyles.dayHead}>
                  {`${d}.`}
                </Text>
              ))}
            </View>
          </View>
        </View>
        {groups.map((g) => (
          <View key={g.question}>
            {/* A question is not left at the foot of a page with its words over the leaf. */}
            <Text style={listStyles.group} minPresenceAhead={pictured ? rowHeight + 4 : undefined}>
              {g.question}
            </Text>
            {g.words.map((w) => (
              <View key={w} style={{ ...listStyles.row, minHeight: rowHeight }} wrap={false}>
                {pictured && (
                  <View style={pictureColumn}>
                    {files[w] && (
                      <Image src={files[w]} style={{ width: pictureSize, height: pictureSize }} />
                    )}
                  </View>
                )}
                <View style={listStyles.rest}>
                  <Text style={{ ...listStyles.word, ...wordSize, color: category.color }}>
                    {w}
                  </Text>
                  <View style={{ ...listStyles.own, ...ownSize }} />
                  <View style={listStyles.days}>
                    {REVIEW_DAYS.map((d) => (
                      <View key={d} style={{ ...listStyles.box, ...boxSize }} />
                    ))}
                  </View>
                </View>
              </View>
            ))}
          </View>
        ))}
        {pictured && pictures && (
          <Text style={styles.pictureCredit} fixed>
            {pictures.credit}
          </Text>
        )}
        {footer}
      </Page>
    </Document>
  );
}

/** Picture cards on a page: three across and four down, each about 6 by 5,5 cm. */
export const PICTURE_CARDS_PER_PAGE = 12;

/** The title and the one line of instruction on a sheet of picture cards. */
export const PICTURE_CARDS_TITLE = 'Myndaspjöld';
export const PICTURE_CARDS_INSTRUCTIONS =
  'Klipptu spjöldin út. Klipptu orðið frá myndinni við punktalínuna og paraðu saman mynd og orð.';

/** The words of a category's picture cards: its A1 words that have a picture, in list order. */
export function pictureCardWords(category: Category, pictures: CardPictures): string[] {
  return newWordsAt(category, 'A1')
    .flatMap((g) => g.words)
    .filter((w) => pictures.files[w]);
}

const cardStyles = StyleSheet.create({
  // The credit stands above the footer on every page, in two lines.
  page: { paddingTop: 24, paddingBottom: 54 },
  // A row of three cards, never split over two pages.
  row: { flexDirection: 'row', marginBottom: 8 },
  card: {
    width: '32%',
    height: 158,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9CA3AF',
    borderRadius: 6,
    alignItems: 'center',
  },
  picture: { width: 100, height: 100, marginTop: 8 },
  // Where the word is cut from its picture, for matching the two again.
  cut: {
    alignSelf: 'stretch',
    marginTop: 8,
    borderTopWidth: 1,
    borderTopStyle: 'dotted',
    borderTopColor: '#9CA3AF',
  },
  wordBox: { flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingHorizontal: 6 },
  word: { fontSize: 15, lineHeight: 1.2, textAlign: 'center' },
});

/**
 * Myndaspjöld: a category's A1 words as cards to cut out, each a picture with its word under a
 * dotted line, so the word can be cut off and matched to its picture again. Only the pictures
 * given are printed (`sheetPictures`: the approved ones), twelve cards to a page, and every
 * page carries ARASAAC's credit. A word with no picture has no card.
 */
export function createMyndaspjoldDocument(
  category: Category,
  pictures: CardPictures
): ReactElement {
  const words = pictureCardWords(category, pictures);
  const pages: string[][] = [];
  for (let i = 0; i < words.length; i += PICTURE_CARDS_PER_PAGE) {
    pages.push(words.slice(i, i + PICTURE_CARDS_PER_PAGE));
  }
  const footerText = `Íslenskubraut — Kvennaskólinn í Reykjavík — ${category.name} A1 — myndaspjöld`;
  return (
    <Document>
      {pages.map((page, index) => (
        <Page key={index} size="A4" style={{ ...styles.page, ...cardStyles.page }}>
          {index === 0 && (
            <>
              <View style={{ ...listStyles.header, backgroundColor: category.color }}>
                <Text style={listStyles.headerText}>{category.name.toUpperCase()}</Text>
                <LevelBadge level="A1" color={category.color} />
              </View>
              <Text style={listStyles.title}>{PICTURE_CARDS_TITLE}</Text>
              <Text style={listStyles.instructions}>{PICTURE_CARDS_INSTRUCTIONS}</Text>
            </>
          )}
          {[0, 3, 6, 9]
            .filter((start) => start < page.length)
            .map((start) => (
              <View key={start} style={cardStyles.row} wrap={false}>
                {page.slice(start, start + 3).map((word, i) => (
                  <View key={word} style={{ ...cardStyles.card, marginRight: i === 2 ? 0 : '2%' }}>
                    <Image src={pictures.files[word]} style={cardStyles.picture} />
                    <View style={cardStyles.cut} />
                    <View style={cardStyles.wordBox}>
                      <Text style={{ ...cardStyles.word, color: category.color }}>{word}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          {/* `fixed`: the credit starts below this page's content area, and react-pdf moves
              such a text to a page of its own unless it is fixed to the page it stands on. */}
          <Text style={styles.pictureCredit} fixed>
            {pictures.credit}
          </Text>
          <Text style={styles.footer} fixed>
            {footerText}
          </Text>
        </Page>
      ))}
    </Document>
  );
}

const gameStyles = StyleSheet.create({
  title: { fontSize: 16, color: '#1F2937', marginBottom: 3 },
  instructions: { fontSize: 9, color: '#374151', marginBottom: 8, lineHeight: 1.35 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: {
    width: '48.5%',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9CA3AF',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 6,
  },
  name: { fontSize: 14, lineHeight: 1.2, marginBottom: 2 },
  answer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  question: { fontSize: 7, color: '#4B5563', lineHeight: 1.2 },
  chips: { fontSize: 8.5, lineHeight: 1.2 },
  heading: { fontSize: 10, color: '#1F2937', marginTop: 10, marginBottom: 4 },
  line: { fontSize: 10, color: '#374151', lineHeight: 1.5 },
  candidates: { flexDirection: 'row', flexWrap: 'wrap' },
  candidate: { width: '33%', flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  box: { width: 11, height: 11, borderWidth: 0.75, borderColor: '#6B7280', marginRight: 6 },
});

export interface GameAnswer {
  question: string;
  chips: string[];
}
export interface GameItem {
  name: string;
  answers: GameAnswer[];
}

/**
 * "Hvað er þetta?": the information-gap game for a card at a level (docs/research/
 * islenskubraut-additions/, item 3). First the cards to cut out, one per thing, each describing
 * it in the card's own words; partner A draws one. Last the sheet partner B keeps: the rules, the
 * questions to ask, the things to cross off, and the card's frames for answering in a sentence.
 * Every text is regular weight, as on the word lists (see `listStyles.group`).
 */
export function createGiskaleikurDocument(
  category: Category,
  level: Level,
  items: GameItem[]
): ReactElement {
  const header = (
    <View style={{ ...listStyles.header, backgroundColor: category.color }}>
      <Text style={listStyles.headerText}>{category.name.toUpperCase()}</Text>
      <LevelBadge level={level} color={category.color} />
    </View>
  );
  const footer = (
    <Text style={styles.footer}>
      {`Íslenskubraut — Kvennaskólinn í Reykjavík — ${category.name} ${level} — Hvað er þetta?`}
    </Text>
  );
  const asked = category.guidingQuestions
    .map((q) => q.question)
    .filter((q) => items.some((i) => i.answers.some((a) => a.question === q)));
  const frames = category.sentenceFrames.find((f) => f.level === level)?.frames ?? [];
  const page = { ...styles.page, ...listStyles.page };
  // Ten cards fit the page two abreast at every level. A longer game goes three abreast, so
  // the cards to cut out stay on one page (Dýr has twelve since Dec 2026).
  const cardWidth = items.length > 10 ? '32%' : gameStyles.card.width;

  return (
    <Document>
      <Page size="A4" style={page}>
        {header}
        <Text style={gameStyles.title}>Hvað er þetta? Spjöld</Text>
        <Text style={gameStyles.instructions}>
          Klippið spjöldin út og leggið þau á hvolf. Nemandi A dregur eitt spjald og sýnir það
          engum. Hin blaðsíðan er fyrir nemanda B.
        </Text>
        <View style={gameStyles.grid}>
          {items.map((item) => (
            <View key={item.name} style={{ ...gameStyles.card, width: cardWidth }} wrap={false}>
              <Text style={{ ...gameStyles.name, color: category.color }}>{item.name}</Text>
              {item.answers.map((a) => (
                <View key={a.question} style={gameStyles.answer}>
                  <Text style={gameStyles.question}>{`${a.question} `}</Text>
                  <Text style={{ ...gameStyles.chips, color: category.color }}>
                    {a.chips.join(', ')}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
        {footer}
      </Page>

      <Page size="A4" style={page}>
        {header}
        <Text style={gameStyles.title}>Hvað er þetta? Spurningablað</Text>
        <Text style={gameStyles.instructions}>
          Leikurinn er fyrir tvo. Nemandi A dregur spjald og segir ekki hvað er á því. Nemandi B
          spyr spurninganna hér fyrir neðan, einnar í einu. A svarar í heilli setningu með orðunum á
          spjaldinu. B strikar yfir það sem getur ekki verið rétt. Þegar B veit svarið spyr B: „Er
          þetta …?“ Svo skiptið þið um hlutverk.
        </Text>
        <Text style={gameStyles.heading}>Spurningar</Text>
        {asked.map((q) => (
          <Text key={q} style={gameStyles.line}>
            {`• ${q}`}
          </Text>
        ))}
        <Text style={gameStyles.heading}>Hvað getur það verið?</Text>
        <View style={gameStyles.candidates}>
          {items.map((item) => (
            <View key={item.name} style={gameStyles.candidate}>
              <View style={gameStyles.box} />
              <Text style={gameStyles.line}>{item.name}</Text>
            </View>
          ))}
        </View>
        {frames.length > 0 && (
          <>
            <Text style={gameStyles.heading}>Svaraðu svona</Text>
            {frames.map((f) => (
              <Text key={f} style={gameStyles.line}>
                {f}
              </Text>
            ))}
          </>
        )}
        {footer}
      </Page>
    </Document>
  );
}

/** The file a guessing game is saved as, beside the cards in `spjold/`. */
export function giskaleikurFileName(categoryId: string, level: Level): string {
  return `giskaleikur-${categoryId}-${level}.pdf`;
}

/** A guessing game's PDF bytes. */
export async function generateGiskaleikurPdf(
  category: Category,
  level: Level,
  items: GameItem[]
): Promise<Buffer> {
  return renderPdf(createGiskaleikurDocument(category, level, items));
}

const textStyles = StyleSheet.create({
  title: { fontSize: 15, color: '#1F2937', marginBottom: 2 },
  step: { fontSize: 11, marginTop: 9, marginBottom: 2 },
  instructions: { fontSize: 8.5, color: '#4B5563', marginBottom: 4, lineHeight: 1.3 },
  frame: { fontSize: 9.5, color: '#374151', lineHeight: 1.4 },
  stage: { flexDirection: 'row', marginBottom: 3 },
  stageName: { width: '20%', fontSize: 8, lineHeight: 1.5, paddingRight: 6 },
  stageText: { width: '80%', fontSize: 10, color: '#1F2937', lineHeight: 1.5 },
  bank: {
    borderWidth: 0.75,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 5,
    fontSize: 9.5,
    lineHeight: 1.4,
  },
  writeLine: { borderBottomWidth: 0.5, borderBottomColor: '#9CA3AF', height: 20 },
});

/** One stage of a model text, run or gap: what `islenskubraut-texti.ts` stores. */
export type TextPart = { text: string } | { gap: string };
export interface TextSheet {
  genre: string;
  stages: { name: string; parts: TextPart[] }[];
  bank: string[];
}

/** How many lines a student gets for their own text in step 4. */
export const WRITE_LINES = 5;

/**
 * "Frá tali til texta": the talk-to-write sheet for a card at a level (docs/research/
 * islenskubraut-additions/, item 4), one A4 page in four steps. Say it with the card's frames;
 * read the model text, each stage named beside it; fill the same text with the card's words
 * taken out, from a box of them; write your own. Regular weight throughout, as on the word lists.
 */
export function createTextiDocument(
  category: Category,
  level: Level,
  sheet: TextSheet
): ReactElement {
  const frames = category.sentenceFrames.find((f) => f.level === level)?.frames ?? [];
  const color = { color: category.color };
  let gapNumber = 0;
  const stage = (name: string, body: ReactNode) => (
    <View key={name} style={textStyles.stage} wrap={false}>
      <Text style={{ ...textStyles.stageName, ...color }}>{name}</Text>
      <Text style={textStyles.stageText}>{body}</Text>
    </View>
  );

  return (
    <Document>
      <Page size="A4" style={{ ...styles.page, ...listStyles.page }}>
        <View style={{ ...listStyles.header, backgroundColor: category.color }}>
          <Text style={listStyles.headerText}>{category.name.toUpperCase()}</Text>
          <LevelBadge level={level} color={category.color} />
        </View>
        <Text style={textStyles.title}>{`Frá tali til texta: ${sheet.genre}`}</Text>

        <Text style={{ ...textStyles.step, ...color }}>1. Segðu frá</Text>
        <Text style={textStyles.instructions}>
          Veldu eitthvað á spjaldinu og segðu félaga þínum frá því. Notaðu rammana.
        </Text>
        {frames.map((f) => (
          <Text key={f} style={textStyles.frame}>
            {f}
          </Text>
        ))}

        <Text style={{ ...textStyles.step, ...color }}>2. Lestu</Text>
        <Text style={textStyles.instructions}>
          Lestu textann. Hver hluti hans segir eitthvað ákveðið og nafnið stendur við hann.
        </Text>
        {sheet.stages.map((s) =>
          stage(
            s.name,
            s.parts.map((p) => ('gap' in p ? p.gap : p.text))
          )
        )}

        <Text style={{ ...textStyles.step, ...color }}>3. Fylltu í</Text>
        <Text style={textStyles.instructions}>
          Brjóttu blaðið svo að textinn hér fyrir ofan sjáist ekki. Fylltu í eyðurnar með orðunum í
          rammanum.
        </Text>
        <Text style={{ ...textStyles.bank, borderColor: category.color }}>
          {/* A non-breaking space inside each entry, so `villt dýr` never splits across lines. */}
          {sheet.bank.map((w) => w.replace(/ /g, '\u00a0')).join('   ·   ')}
        </Text>
        {sheet.stages.map((s) =>
          stage(
            s.name,
            s.parts.map((p) => {
              if (!('gap' in p)) return p.text;
              gapNumber += 1;
              return `(${gapNumber}) ____________`;
            })
          )
        )}

        <Text style={{ ...textStyles.step, ...color }}>4. Skrifaðu</Text>
        <Text style={textStyles.instructions}>
          Skrifaðu tvær til fimm setningar um eitthvað annað á spjaldinu. Notaðu rammana í 1. hluta.
        </Text>
        {Array.from({ length: WRITE_LINES }, (_, i) => (
          <View key={i} style={textStyles.writeLine} />
        ))}

        <Text style={styles.footer}>
          {`Íslenskubraut — Kvennaskólinn í Reykjavík — ${category.name} ${level} — Frá tali til texta`}
        </Text>
      </Page>
    </Document>
  );
}

/** The file a talk-to-write sheet is saved as, beside the cards in `spjold/`. */
export function textiFileName(categoryId: string, level: Level): string {
  return `texti-${categoryId}-${level}.pdf`;
}

/** A talk-to-write sheet's PDF bytes. */
export async function generateTextiPdf(
  category: Category,
  level: Level,
  sheet: TextSheet
): Promise<Buffer> {
  return renderPdf(createTextiDocument(category, level, sheet));
}

const canStyles = StyleSheet.create({
  title: { fontSize: 15, color: '#1F2937', marginBottom: 2 },
  instructions: { fontSize: 8.5, color: '#4B5563', marginBottom: 6, lineHeight: 1.3 },
  strip: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9CA3AF',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  stripHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  stripTitle: { fontSize: 10 },
  name: { fontSize: 8, color: '#4B5563' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 20 },
  statement: { flex: 1, fontSize: 9.5, color: '#1F2937', lineHeight: 1.3, paddingRight: 6 },
  rating: { width: 46, alignItems: 'center' },
  ratingHead: { width: 46, fontSize: 7, color: '#4B5563', textAlign: 'center' },
  box: { width: 11, height: 11, borderWidth: 0.75, borderColor: '#6B7280' },
  legend: { fontSize: 9, color: '#1F2937', lineHeight: 1.4 },
  table: { marginTop: 8, borderTopWidth: 0.75, borderLeftWidth: 0.75, borderColor: '#9CA3AF' },
  tr: { flexDirection: 'row' },
  td: {
    borderRightWidth: 0.75,
    borderBottomWidth: 0.75,
    borderColor: '#9CA3AF',
    height: 22,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  th: { fontSize: 8, color: '#374151' },
});

/** The three self-ratings on a student's strip, from not yet to on my own. */
export const RATINGS = ['ekki enn', 'með hjálp', 'sjálf/ur'] as const;
/** Rows on the class checklist, one per student. */
export const CHECKLIST_ROWS = 22;

/**
 * "Ég get…": the can-do statements for a card at a level (docs/research/islenskubraut-additions/,
 * item 6). Page 1 is four strips to cut apart, one per student, each statement with the three
 * self-ratings. Page 2 is the teacher's class checklist with the same statements, ticked while a
 * student talks about the card. Neither is a grade, and the checklist says so.
 */
export function createEggetDocument(
  category: Category,
  level: Level,
  statements: string[]
): ReactElement {
  const header = (
    <View style={{ ...listStyles.header, backgroundColor: category.color }}>
      <Text style={listStyles.headerText}>{category.name.toUpperCase()}</Text>
      <LevelBadge level={level} color={category.color} />
    </View>
  );
  const footer = (
    <Text style={styles.footer}>
      {`Íslenskubraut — Kvennaskólinn í Reykjavík — ${category.name} ${level} — Ég get…`}
    </Text>
  );
  const page = { ...styles.page, ...listStyles.page };
  const strip = (n: number) => (
    <View key={n} style={canStyles.strip} wrap={false}>
      <View style={canStyles.stripHead}>
        <Text style={{ ...canStyles.stripTitle, color: category.color }}>
          {`Ég get… · ${category.name} · ${level}`}
        </Text>
        <Text style={canStyles.name}>Nafn: ______________________</Text>
      </View>
      <View style={canStyles.row}>
        <Text style={canStyles.statement}> </Text>
        {RATINGS.map((r) => (
          <Text key={r} style={canStyles.ratingHead}>
            {r}
          </Text>
        ))}
      </View>
      {statements.map((st) => (
        <View key={st} style={canStyles.row}>
          <Text style={canStyles.statement}>{st}</Text>
          {RATINGS.map((r) => (
            <View key={r} style={canStyles.rating}>
              <View style={canStyles.box} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
  const nameWidth = 130;
  const cellWidth = (535 - nameWidth) / statements.length;

  return (
    <Document>
      <Page size="A4" style={page}>
        {header}
        <Text style={canStyles.title}>Ég get…</Text>
        <Text style={canStyles.instructions}>
          Klippið blaðið í fjóra miða, einn fyrir hvern nemanda. Lestu hverja setningu og merktu við
          það sem passar núna. Þetta er ekki próf.
        </Text>
        {[1, 2, 3, 4].map(strip)}
        {footer}
      </Page>

      <Page size="A4" style={page}>
        {header}
        <Text style={canStyles.title}>Ég get… Gátlisti kennara</Text>
        <Text style={canStyles.instructions}>
          Hlustaðu á nemanda tala um spjaldið og skrifaðu H (með hjálp) eða S (sjálf/ur) í reitinn.
          Listinn er til að fylgjast með framförum, ekki til einkunnar.
        </Text>
        {statements.map((st, i) => (
          <Text key={st} style={canStyles.legend}>
            {`${i + 1}. ${st}`}
          </Text>
        ))}
        <View style={canStyles.table}>
          <View style={canStyles.tr} fixed>
            <View style={{ ...canStyles.td, width: nameWidth }}>
              <Text style={canStyles.th}>Nafn</Text>
            </View>
            {statements.map((st, i) => (
              <View key={st} style={{ ...canStyles.td, width: cellWidth, alignItems: 'center' }}>
                <Text style={canStyles.th}>{`${i + 1}.`}</Text>
              </View>
            ))}
          </View>
          {Array.from({ length: CHECKLIST_ROWS }, (_, r) => (
            <View key={r} style={canStyles.tr}>
              <View style={{ ...canStyles.td, width: nameWidth }} />
              {statements.map((st) => (
                <View key={st} style={{ ...canStyles.td, width: cellWidth }} />
              ))}
            </View>
          ))}
        </View>
        {footer}
      </Page>
    </Document>
  );
}

/** The file the can-do strips are saved as, beside the cards in `spjold/`. */
export function eggetFileName(categoryId: string, level: Level): string {
  return `egget-${categoryId}-${level}.pdf`;
}

/** The can-do strips' PDF bytes. */
export async function generateEggetPdf(
  category: Category,
  level: Level,
  statements: string[]
): Promise<Buffer> {
  return renderPdf(createEggetDocument(category, level, statements));
}

/** The file a category's picture cards are saved as, beside the cards in `spjold/`. */
export function myndaspjoldFileName(categoryId: string): string {
  return `myndaspjold-${categoryId}-A1.pdf`;
}

/** A category's picture cards as PDF bytes. */
export async function generateMyndaspjoldPdf(
  category: Category,
  pictures: CardPictures
): Promise<Buffer> {
  return renderPdf(createMyndaspjoldDocument(category, pictures));
}

/** The file a word list is saved as, beside the cards in `spjold/`. */
export function ordalistiFileName(categoryId: string, level: Level): string {
  return `ordalisti-${categoryId}-${level}.pdf`;
}

/** A word list's PDF bytes. */
export async function generateOrdalistiPdf(
  category: Category,
  level: Level,
  pictures?: CardPictures
): Promise<Buffer> {
  return renderPdf(createOrdalistiDocument(category, level, pictures));
}

/**
 * The file a card is saved as. The build writes each card under this name and the app links
 * to it (`DownloadButton.tsx` builds the same name), so a download keeps it.
 */
export function spjaldFileName(categoryId: string, level: Level): string {
  return `spjald-${categoryId}-${level}.pdf`;
}

/** Pages in a rendered PDF: each page object, not the `/Pages` tree that holds them. */
export function pdfPageCount(pdf: Buffer): number {
  return pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;
}

/**
 * Generate a PDF buffer for a teaching card.
 * @param category - The category data
 * @param level - The CEFR level (A1, A2, B1)
 * @param pictures - The pictograms to print on the question page, if any
 * @returns A Buffer containing the PDF bytes
 */
export async function generatePdf(
  category: Category,
  level: string,
  pictures?: CardPictures
): Promise<Buffer> {
  const render = (p?: CardPictures) => renderPdf(createSpjaldDocument(category, level as Level, p));
  if (!pictures || pictures.size !== undefined) return render(pictures);
  // The largest pictures the card's three pages hold. The last size is returned whatever its page
  // count, so a card that fits at none of them fails the caller's page check, as any other does.
  let pdf = await render({ ...pictures, size: PICTURE_SIZES[0] });
  for (const size of PICTURE_SIZES.slice(1)) {
    if (pdfPageCount(pdf) === 3) break;
    pdf = await render({ ...pictures, size });
  }
  return pdf;
}
