import { format, resolveConfig } from 'prettier';

import { CREDIT } from './myndir.mjs';

const WARNING = `// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/islenskubraut/
// Regenerate: pnpm islenskubraut:build
//
// Edit the YAML, not this file. A test fails if this file drifts from it.`;

/**
 * The data types, written identically into the app and the server. Until Oct 2026 each kept
 * its own hand-written copy, under different names (`Level` and `CEFRLevel`); the server must
 * not import the Vite app, so generating both is how they stay one definition.
 */
export function renderTypes() {
  return `// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     renderTypes() in scripts/islenskubraut/render.mjs
// Regenerate: pnpm islenskubraut:build
//
// The app and the server each get an identical copy of these types.

export type Level = 'A1' | 'A2' | 'B1';

export interface SubCategory {
  name: string;
  /** Every word in the group, in the order the Orðaforði page prints them. */
  options: string[];
  /** The level a word first appears at, for each word that does not start at A1. */
  startsAt?: Record<string, Level>;
}

const LEVEL_ORDER: Level[] = ['A1', 'A2', 'B1'];

/** The group's words that the Orðaforði page prints at \`level\`: those starting at it or below. */
export function wordsAt(sub: SubCategory, level: Level): string[] {
  const at = LEVEL_ORDER.indexOf(level);
  return sub.options.filter((o) => LEVEL_ORDER.indexOf(sub.startsAt?.[o] ?? 'A1') <= at);
}

export interface SentenceFrame {
  level: Level;
  frames: string[];
}

/** One string per level: a worked example, or a note for the teacher. */
export interface LevelText {
  level: Level;
  text: string;
}

/** Which of the four coloured "Notagildi og samhengi" boxes a question is. */
export type ContextKind = 'hvar' | 'hvenaer' | 'hver' | 'notagildi';

export interface GuidingQuestionAnswer {
  level: Level;
  options: string[];
}

/**
 * A question on the card. A main question has a \`label\`, printed under it; a context
 * question has a \`context\` instead, and prints as a box in its colour. Never both.
 */
export interface GuidingQuestion {
  question: string;
  icon: string;
  label?: string;
  context?: { kind: ContextKind; color: string };
  answers: GuidingQuestionAnswer[];
}

/** Who or what a builder sentence is about: its gender and number decide the rest. */
export type BuilderSubject =
  | { kind: 'words'; words: string; options: string[]; plural?: string[] }
  | { kind: 'word'; word: string }
  | { kind: 'person' };

/** How a word in a builder frame follows the subject. */
export interface BuilderAgreement {
  word: string;
  role: 'NF' | 'ÞF' | 'ÞGF' | 'sögn';
}

export interface BuilderFrame {
  frame: string;
  agree: BuilderAgreement[];
  blank:
    | null
    | { subject: true }
    | {
        words: string;
        options: string[];
        form: 'as-is' | 'agree' | 'ÞF';
        /** A word of the list that takes another form than the blank's. */
        forms?: Record<string, 'as-is' | 'agree' | 'ÞF'>;
      };
  /** Subjects the frame does not fit, which the builder does not offer it with. */
  except?: string[];
}

/** The sentence builder's tags for one level (REVIEW-QUEUE D3, C9). */
export interface Builder {
  level: Level;
  /** A teacher has checked this level's sentences; until then the card page does not link it. */
  confirmed: boolean;
  subject: BuilderSubject;
  frames: BuilderFrame[];
  /** BÍN headwords for forms BÍN reads as two words of the needed class. */
  lemmas?: Record<string, string>;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
  /** A teacher has not read the card yet; the home page leaves it out, except under \`?drog\`. */
  draft?: boolean;
  subCategories: SubCategory[];
  sentenceFrames: SentenceFrame[];
  examples: LevelText[];
  teacherNotes: LevelText[];
  guidingQuestions: GuidingQuestion[];
  builder?: Builder[];
}

/**
 * Whether a category's printed A1 sheets (word list, picture cards) carry pictures: once at
 * least half of the answers on its A1 card have an approved one. With fewer, a picture here and
 * there reads as an unfinished sheet, so the sheet prints none.
 */
export function sheetHasPictures(
  category: Category,
  approved: Record<string, unknown> | undefined
): boolean {
  const words = new Set(
    category.guidingQuestions.flatMap((q) => q.answers.find((a) => a.level === 'A1')?.options ?? [])
  );
  const pictured = [...words].filter((w) => approved?.[w] !== undefined);
  return pictured.length > 0 && pictured.length * 2 >= words.size;
}
`;
}

/** JSON.stringify, not hand-rolled quoting: an escaping bug is what corrupted this data. */
const literal = (value) => JSON.stringify(value, null, 2);

export function renderSpaCategory(category) {
  return `${WARNING}

import { Category } from '../types';

export const ${category.id}: Category = ${literal(category)};
`;
}

/**
 * The SPA barrel every component imports.
 *
 * Generated as of Sep 2026. It used to be hand-maintained, which made adding a
 * category a three-file edit where forgetting this file failed as a whole-tree
 * deep-equality error that never said "you forgot to register the new category".
 * The ARRAY follows CATEGORY_ORDER in load.mjs, so the taught order lives in
 * exactly one place. The IMPORTS are sorted alphabetically instead, because
 * eslint's import-x/order rule warns otherwise — the two orders differ and that
 * is deliberate, not an oversight.
 */
export function renderSpaIndex(categories) {
  const imports = [...categories]
    .sort((a, b) => a.id.localeCompare(b.id, 'en'))
    .map((c) => `import { ${c.id} } from './categories/${c.id}';`)
    .join('\n');
  const names = categories.map((c) => c.id).join(', ');
  return `${WARNING}

${imports}
import { Category } from './types';

export const categories: Category[] = [${names}];

export function getCategoryById(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}

export type {
  Category,
  ContextKind,
  GuidingQuestion,
  Level,
  LevelText,
  SubCategory,
  SentenceFrame,
} from './types';
`;
}

export function renderServerModule(categories) {
  return `${WARNING}

import type { Category } from '../types/islenskubraut.js';

export const categories: Category[] = ${literal(categories)};

export const categoryIds: string[] = categories.map((c) => c.id);

export function getCategoryById(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}
`;
}

/**
 * The sentence builder's page data: every sentence already built, so the page needs neither the
 * engine nor BÍN's tables. Its word forms come from BÍN, so the file carries BÍN's terms.
 */
export function renderSmidur(entries) {
  return `${WARNING}
//
// The word forms in the sentences below come from BÍN and are released under CC BY-SA 4.0
// (https://creativecommons.org/licenses/by-sa/4.0/). Gögnin eru úr Beygingarlýsingu íslensks
// nútímamáls (BÍN) og eru í eigu Stofnunar Árna Magnússonar í íslenskum fræðum.

import type { Level } from './types';

/**
 * Why a word differs from the card: a pronoun or \`er\` that follows the subject, an adjective that
 * agrees with it, or a noun in the accusative after the frame's \`verb\`.
 */
export type SmidurWhy =
  | { kind: 'fornafn'; case: 'NF' | 'ÞF' | 'ÞGF'; from: string; to: string }
  | { kind: 'sögn'; from: string; to: string }
  | { kind: 'samræmi'; from: string; to: string }
  | { kind: 'þolfall'; from: string; to: string; verb: string };

/** One word of a built sentence; \`changed\` when it differs from the card as printed. */
export interface SmidurWord {
  word: string;
  changed: boolean;
  /** Why it changed, when the grammar changed it. */
  why?: SmidurWhy;
  /** The BÍN word an inflected word is a form of, a key of \`SmidurLevel.tables\`. */
  lemma?: string;
  /** The forms it could have been in its place, the right one among them, for a drill. */
  choices?: string[];
}

/** A word's forms from BÍN, for "Allar myndir orðsins". */
export interface SmidurTable {
  ord: string;
  columns: string[];
  rows: { case: 'NF' | 'ÞF' | 'ÞGF' | 'EF'; forms: string[] }[];
}

/** Who or what the sentence is about, with the gender and number BÍN gives it. */
export interface SmidurSubject {
  text: string;
  gender: 'kk' | 'kvk' | 'hk';
  number: 'ET' | 'FT';
  person: boolean;
}

export interface SmidurFrame {
  frame: string;
  /** The card question whose answers fill the blank; null when the blank takes the subject. */
  question: string | null;
  /** The answers as the card prints them; null when there is nothing to pick. */
  options: string[] | null;
  /** \`sentences[subject][option]\`, with a single option slot when \`options\` is null. */
  sentences: SmidurWord[][][];
  /** Subjects the frame does not fit; the page does not offer it with them, and their slot is empty. */
  except?: string[];
}

export interface SmidurLevel {
  level: Level;
  /** A teacher has checked these sentences (REVIEW-QUEUE C9); until then the card page does not link here. */
  confirmed: boolean;
  /** The card question the subject is picked from; null for a fixed subject or a person. */
  subjectQuestion: string | null;
  subjects: SmidurSubject[];
  frames: SmidurFrame[];
  /** Every inflected word's table, by its BÍN id. */
  tables: Record<string, SmidurTable>;
}

export const smidur: Record<string, SmidurLevel[]> = ${literal(Object.fromEntries(entries))};

export function getSmidur(categoryId: string, level: Level): SmidurLevel | undefined {
  return smidur[categoryId]?.find((s) => s.level === level);
}
`;
}

/**
 * The approved pictograms for the A1 chips, per category and chip, as file names without `.png`:
 * the ARASAAC number, or the number with the skin and hair the person is drawn with
 * (`pictureFile` in `myndir.mjs`). The pictures are in `apps/islenskubraut/public/myndir/`.
 */
export function renderMyndir(pictures, chosen = pictures) {
  return `${WARNING}
//
// Source of the pictures: ARASAAC (https://arasaac.org), CC BY-NC-SA 4.0. ${'`CREDIT`'} in
// scripts/islenskubraut/myndir.mjs is the wording any page showing them must carry.

/**
 * A picture's file in \`public/myndir/\`, without \`.png\`: its ARASAAC number, or the number with
 * the skin and hair it is drawn with.
 */
export type MyndSkra = number | string;

/** \`myndir[categoryId][chip]\` is the file of an approved picture for that chip. */
export const myndir: Record<string, Record<string, MyndSkra>> = ${literal(pictures)};

/**
 * Every chosen picture with its file, approved or not, shown while the drafts are live
 * (\`DROG_BIRT\` in \`src/birting.ts\`).
 */
export const myndirDrog: Record<string, Record<string, MyndSkra>> = ${literal(chosen)};

export const ARASAAC_CREDIT = ${JSON.stringify(CREDIT)};
`;
}

/**
 * The links out from each card page (Meira efni á netinu). Drafts are included, marked
 * `approved: false`, so the card page can show them under `?drog`; it shows only approved ones
 * otherwise.
 */
export function renderTenglar(tenglar) {
  return `${WARNING}

import type { Level } from './types';

export interface Tengill {
  id: string;
  name: string;
  description: string;
  audience: 'nemendur' | 'kennarar';
  levels: Level[];
  /** The link's address on each category's card; a category missing here gets no link. */
  urls: Record<string, string>;
  /** A person has opened the link and agreed with its wording. */
  approved: boolean;
}

export const tenglar: Tengill[] = ${literal(tenglar)};
`;
}

/**
 * "Hvað er þetta?" for the server, which renders it to PDF: every category's game at every level,
 * already resolved, so the server only lays it out.
 */
export function renderGiskaleikurServer(games) {
  return `${WARNING}

import type { Level } from '../types/islenskubraut.js';

export interface GiskaAnswer {
  question: string;
  chips: string[];
}

export interface GiskaItem {
  name: string;
  answers: GiskaAnswer[];
}

export interface Giskaleikur {
  /** A teacher has checked the descriptions; until then the card page does not link the PDF. */
  confirmed: boolean;
  levels: Record<Level, GiskaItem[]>;
}

export const giskaleikur: Record<string, Giskaleikur> = ${literal(games)};
`;
}

/** Which categories have a guessing game, and whether a teacher has confirmed it. */
export function renderGiskaleikurApp(games) {
  const flags = Object.fromEntries(
    Object.entries(games).map(([id, g]) => [id, { confirmed: g.confirmed }])
  );
  return `${WARNING}

/** \`giskaleikur[categoryId].confirmed\`: the card page links the game's PDF only when true. */
export const giskaleikur: Record<string, { confirmed: boolean }> = ${literal(flags)};
`;
}

/**
 * "Frá tali til texta" for the server, which renders it to PDF: each category's model text at
 * every level, already split into plain text and gaps from the card's words.
 */
export function renderTextiServer(texts) {
  return `${WARNING}
//
// The gaps were found with BÍN's lookups (content/islenskubraut/bin/ordmyndir.json, CC BY-SA 4.0).

import type { Level } from '../types/islenskubraut.js';

/** A run of the model text, or a gap where the card's word was. */
export type TextiPart = { text: string } | { gap: string };

export interface TextiStage {
  /** The stage's name, printed beside it: \`Flokkun\`, \`Lýsing\`, … */
  name: string;
  parts: TextiPart[];
}

export interface TextiLevel {
  /** The kind of text: \`Lýsing\`, \`Skýrsla\`, \`Samanburður\`, … */
  genre: string;
  stages: TextiStage[];
  /** Every gap's word, in lower case and alphabetical order. */
  bank: string[];
}

export interface Texti {
  /** A teacher has read the texts; until then the card page does not link the PDF. */
  confirmed: boolean;
  levels: Record<Level, TextiLevel>;
}

export const texti: Record<string, Texti> = ${literal(texts)};
`;
}

/** Which categories have a sheet, and whether a teacher has confirmed it. */
export function renderTextiApp(texts) {
  const flags = Object.fromEntries(
    Object.entries(texts).map(([id, t]) => [id, { confirmed: t.confirmed }])
  );
  return `${WARNING}

/** \`texti[categoryId].confirmed\`: the card page links the sheet's PDF only when true. */
export const texti: Record<string, { confirmed: boolean }> = ${literal(flags)};
`;
}

/**
 * The recordings the card page can play, by the text as printed. Drafts are included, marked
 * `approved: false`, so the page plays them under `?drog`; it plays only approved ones otherwise.
 */
export function renderHljod(clips, voice) {
  return `${WARNING}

/** A recording of a text on the card, in \`public/hljod/\`. */
export interface Hljod {
  file: string;
  /** A person has listened to it and agrees. */
  approved: boolean;
  /** A teacher heard it as wrong (\`rangt\`): it never plays for students, drafts live or not. */
  rejected?: boolean;
  /**
   * The version of its audio, put in its address (\`?v=\`), so a browser fetches a recording made
   * again rather than replaying a copy it kept of the old one.
   */
  v?: string;
}

/** The voice the clips were made with, credited wherever they play. */
export const HLJOD_VOICE = ${JSON.stringify(voice.trim())};

export const hljod: Record<string, Hljod> = ${literal(clips)};
`;
}

/** "Ég get…" for the server, which renders the strips and the class checklist to PDF. */
export function renderEggetServer(egget) {
  return `${WARNING}

import type { Level } from '../types/islenskubraut.js';

export interface Egget {
  /** A teacher has read the statements; until then the card page does not link the PDF. */
  confirmed: boolean;
  /** Three or four statements per level, each starting \`Ég get\`. */
  levels: Record<Level, string[]>;
}

export const egget: Record<string, Egget> = ${literal(egget)};
`;
}

/** Which categories have can-do statements, and whether a teacher has confirmed them. */
export function renderEggetApp(egget) {
  const flags = Object.fromEntries(
    Object.entries(egget).map(([id, e]) => [id, { confirmed: e.confirmed }])
  );
  return `${WARNING}

/** \`egget[categoryId].confirmed\`: the card page links the strips' PDF only when true. */
export const egget: Record<string, { confirmed: boolean }> = ${literal(flags)};
`;
}

/**
 * The students' own languages beside the chips. Drafts are included, marked \`approved: false\`, so
 * the card page shows them under \`?drog\` and while the drafts are live, each under its
 * \`machineNote\`; it offers only approved languages otherwise.
 */
export function renderGlossur(glossur) {
  return `${WARNING}

/** One language: its glosses per card and chip, and a dictionary that looks a word up by URL. */
export interface Glossur {
  /** The language's code, for the \`lang\` attribute: \`pl\`, \`uk\`, \`ar\`. */
  code: string;
  /** The language's name in itself: \`Polski\`. */
  name: string;
  dir: 'ltr' | 'rtl';
  /** A speaker has read every word; until then it shows under \`?drog\` or while drafts are live. */
  approved: boolean;
  approvedBy: string | null;
  /**
   * The language's own words for "machine translation, not yet checked". The card page shows it
   * under the picker while the language is not approved.
   */
  machineNote: string | null;
  /** An address with \`{word}\` where the Icelandic word goes. */
  dictionary: string | null;
  /** \`words[categoryId][chip]\`: the gloss of a chip on that card. */
  words: Record<string, Record<string, string>>;
  /**
   * \`questions[categoryId][question][chip]\`: a chip that means something else under one question
   * of the card, read before \`words\` (\`sterkt\` to the taste and in the nose on Matur). A question
   * is named by its label (\`Útlit\`), or by its box's kind (\`hvar\`, \`hver\`, \`hvenaer\`, \`notagildi\`).
   */
  questions: Record<string, Record<string, Record<string, string>>>;
}

export const glossur: Glossur[] = ${literal(glossur)};
`;
}

/**
 * The listening page's data (\`/islenskubraut/yfirferd/hljod\`): every clip with where it appears,
 * whether it is approved, and what a speech recogniser heard in it. Only the teachers' review
 * pages import it, and they load on their own, so the card pages never carry it.
 */
export function renderHlustun(clips) {
  return `${WARNING}
//
// What the recogniser heard comes from content/islenskubraut/hljod/hlustun.json (hljod/hlustun.py).

import type { Level } from './types';

/** Where a text is on the cards; \`level\` is null on the vocabulary page: see \`startsAt\`. */
export interface HlustunPlace {
  category: string;
  level: Level | null;
  where: string;
}

export interface HlustunClip {
  text: string;
  file: string;
  /** A hash of the audio: a verdict given to another version is for a recording since remade. */
  v: string;
  approved: boolean;
  /** Heard as wrong (\`rangt\` in hljod.yaml): students never hear it. */
  rejected?: true;
  places: HlustunPlace[];
  /** What the voice was told to say, where it is not the text as printed (\`Hún eða Hann er …\`). */
  say?: string;
  /** What the recogniser heard, and how much it differs from the text (0 is a match). */
  heard?: string;
  score?: number;
}

export const hlustun: HlustunClip[] = ${literal(clips)};
`;
}

/**
 * Format with the repo's prettier config.
 *
 * lint-staged runs `prettier --write` on commit, so unformatted output would be
 * rewritten the moment it was staged and `--check` would then report STALE
 * forever against identical content. A permanently red check is worse than none.
 */
export async function prettify(source, filepath) {
  const options = (await resolveConfig(filepath)) ?? {};
  return format(source, { ...options, filepath });
}
