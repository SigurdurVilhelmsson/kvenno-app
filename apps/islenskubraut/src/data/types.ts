// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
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

/** The group's words that the Orðaforði page prints at `level`: those starting at it or below. */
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
 * A question on the card. A main question has a `label`, printed under it; a context
 * question has a `context` instead, and prints as a box in its colour. Never both.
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
  /** A teacher has not read the card yet; the home page leaves it out, except under `?drog`. */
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
