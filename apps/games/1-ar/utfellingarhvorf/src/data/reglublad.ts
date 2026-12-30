/**
 * Reglublaðið: the solubility rules, written by the student from the glasses
 * of the pouring bench before the book's table is shown (`1. Leysnireglur og jónajöfnur`, its first
 * part; `docs/game-ux-standard.md`, "A control that stays live").
 *
 * The bench pours seventeen pairs of solutions. Every salt in a bottle was
 * seen dissolved, and every new pair either stayed dissolved or fell out as a
 * solid. Sorted by the ion they share, those salts are the evidence for a rule
 * of the form the book's table uses: what a family of salts does as a rule,
 * and the partner ions that make an exception.
 *
 * **Nothing here stores a rule or a verdict.** The evidence is read off
 * `SCENARIOS`, the reactions the bench itself pours. A rule the student builds
 * is checked against every salt of its family, so it is right because it
 * accounts for what was seen, not because it matches a stored answer. Two
 * rules always account for everything (one for each word, with the other's
 * followers as its exceptions), and the sheet takes the one that needs fewer
 * exceptions.
 *
 * A family where the two need equally many is left off the sheet: the bench
 * does not settle it. Today that is the fluorides (one salt each way) and the
 * hydroxides (two each way), which the student meets in the book's table
 * beside their own sheet. `reglublad.test.ts` pins which rows are on the sheet,
 * so a change to the bench's glasses that moves one is seen.
 */

import type { Salt } from '../engine/precipitation';
import { ANIONS, CATIONS, SOLUBILITY_RULES, type Ion, type SolubilityRule } from './ions';
import { SCENARIOS } from './problems';

/** One salt the bench showed, and what it did in water. */
export interface Seen {
  salt: Salt;
  dissolved: boolean;
}

/** Every salt of the bench's glasses, once: the bottles, and the new pairs. */
function collect(): Seen[] {
  const seen = new Map<string, Seen>();
  const note = (salt: Salt, dissolved: boolean) => {
    const before = seen.get(salt.formula);
    if (before && before.dissolved !== dissolved) {
      throw new Error(`Reglublað: ${salt.formula} is both dissolved and a solid on the bench`);
    }
    if (!before) seen.set(salt.formula, { salt, dissolved });
  };
  for (const { reaction } of SCENARIOS) {
    for (const bottle of reaction.reactants) note(bottle, true);
    const solids = new Set(reaction.precipitates.map((p) => p.formula));
    for (const made of reaction.products) note(made, !solids.has(made.formula));
  }
  return [...seen.values()];
}

export const EVIDENCE: Seen[] = collect();

/** A rule as the student builds it: the word, and the partner ions that reverse it. */
export interface BuiltRule {
  soluble: boolean;
  /** Formulas of partner ions. */
  exceptions: string[];
}

/** The salts of one row of the book's table, as the bench showed them. */
export interface Family {
  /** The book's row these salts belong to. */
  rule: SolubilityRule;
  /** Which ion of a salt makes it a member. */
  side: 'cation' | 'anion';
  /** The row's ions that the bench showed. */
  ions: Ion[];
  /** The heading: `Klóríð (Cl⁻) og joðíð (I⁻)`. */
  name: string;
  /** The subject of the rule sentence: `Klóríð og joðíð`. */
  subject: string;
  /** The family's salts, in the order of their partner ions. */
  seen: Seen[];
  /** The ions on the other side of those salts: what an exception can name. */
  partners: Ion[];
  /** For each word, the rule that accounts for every salt, where one does. */
  fits: { soluble: BuiltRule | null; insoluble: BuiltRule | null };
  /** The one of the two with fewer exceptions; none when they tie or neither fits. */
  answer: BuiltRule | null;
}

const isCation = (formula: string) => CATIONS.some((c) => c.formula === formula);
const POSITION = new Map([...CATIONS, ...ANIONS].map((i, at) => [i.formula, at]));
const inTableOrder = (a: Ion, b: Ion) => POSITION.get(a.formula)! - POSITION.get(b.formula)!;

/**
 * What the salts of each anion are called, in the plural, as the book's table
 * writes them. A test holds every word to the table's own text.
 */
export const SALTS_OF: Record<string, string> = {
  'NO₃⁻': 'nítröt',
  'Cl⁻': 'klóríð',
  'Br⁻': 'brómíð',
  'I⁻': 'joðíð',
  'F⁻': 'flúoríð',
  'OH⁻': 'hýdroxíð',
  'SO₄²⁻': 'súlföt',
  'CO₃²⁻': 'karbónöt',
  'CrO₄²⁻': 'krómöt',
  'S²⁻': 'súlfíð',
  'PO₄³⁻': 'fosföt',
};

/** `a`, `a og b`, `a, b og c`. */
export function listed(parts: string[], last = 'og'): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} ${last} ${parts[parts.length - 1]}`;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The ion on the other side of a family's salt. */
export function partnerOf(family: Pick<Family, 'side'>, salt: Salt): Ion {
  return family.side === 'anion' ? salt.cation : salt.anion;
}

function build(rule: SolubilityRule): Family {
  const side = isCation(rule.ion) ? 'cation' : 'anion';
  const covered = [rule.ion, ...rule.alsoCovers];
  const memberOf = (salt: Salt) => (side === 'anion' ? salt.anion : salt.cation);
  const members = EVIDENCE.filter((s) => covered.includes(memberOf(s.salt).formula));

  // The anions of a row in the order the row names them, so the heading reads
  // as the book's row does. The cations of the first row as the table lists
  // them: Na⁺, K⁺, then NH₄⁺.
  const ions = [
    ...new Map(members.map((s) => [memberOf(s.salt).formula, memberOf(s.salt)])).values(),
  ].sort((a, b) =>
    side === 'anion' ? covered.indexOf(a.formula) - covered.indexOf(b.formula) : inTableOrder(a, b)
  );

  const partners = [
    ...new Map(members.map((s) => [partnerOf({ side }, s.salt).formula, s])).values(),
  ]
    .map((s) => partnerOf({ side }, s.salt))
    .sort(inTableOrder);

  // As a formula is written: by its cation, then by its anion.
  const seen = [...members].sort(
    (a, b) => inTableOrder(a.salt.cation, b.salt.cation) || inTableOrder(a.salt.anion, b.salt.anion)
  );

  // A partner whose salts all did one thing can be named as an exception. One
  // whose salts did both cannot, and then no rule of this form fits.
  const uniform = partners.every((p) => {
    const states = members.filter((s) => partnerOf({ side }, s.salt) === p).map((s) => s.dissolved);
    return states.every((d) => d === states[0]);
  });
  const fit = (soluble: boolean): BuiltRule | null =>
    uniform
      ? {
          soluble,
          exceptions: partners
            .filter((p) =>
              members.some((s) => partnerOf({ side }, s.salt) === p && s.dissolved !== soluble)
            )
            .map((p) => p.formula),
        }
      : null;
  const fits = { soluble: fit(true), insoluble: fit(false) };

  let answer: BuiltRule | null = null;
  if (fits.soluble && fits.insoluble) {
    const [a, b] = [fits.soluble.exceptions.length, fits.insoluble.exceptions.length];
    if (a < b) answer = fits.soluble;
    if (b < a) answer = fits.insoluble;
  }

  const name =
    side === 'anion'
      ? capital(listed(ions.map((i) => `${SALTS_OF[i.formula]} (${i.formula})`)))
      : `Sölt með ${listed(
          ions.map((i) => i.formula),
          'eða'
        )}`;
  const subject = side === 'anion' ? capital(listed(ions.map((i) => SALTS_OF[i.formula]))) : name;

  return { rule, side, ions, name, subject, seen, partners, fits, answer };
}

/** Every row of the book's table, in the book's order, with what the bench showed of it. */
export const FAMILIES: Family[] = SOLUBILITY_RULES.map(build);

/** The rows the bench settles: the student writes these, in the book's order. */
export const SHEET: (Family & { answer: BuiltRule })[] = FAMILIES.filter(
  (f): f is Family & { answer: BuiltRule } => f.answer !== null
);

/** The rows it does not: they are read in the book's table. */
export const OFF_SHEET: Family[] = FAMILIES.filter((f) => f.answer === null);

/** What a built rule says of one of the family's salts: does it dissolve? */
export function predicts(family: Family, built: BuiltRule, salt: Salt): boolean {
  const reversed = built.exceptions.includes(partnerOf(family, salt).formula);
  return reversed ? !built.soluble : built.soluble;
}

export type Judgement =
  | { kind: 'right' }
  /** It accounts for every salt, with more exceptions than the other word needs. */
  | { kind: 'reversed'; exceptions: number; other: number }
  /** It says the wrong thing of some salts: how many, of each list. */
  | { kind: 'breaks'; solidCalledSoluble: number; dissolvedCalledInsoluble: number };

/** A built rule against every salt of its family. */
export function judge(family: Family, built: BuiltRule): Judgement {
  let solidCalledSoluble = 0;
  let dissolvedCalledInsoluble = 0;
  for (const s of family.seen) {
    const says = predicts(family, built, s.salt);
    if (says && !s.dissolved) solidCalledSoluble += 1;
    if (!says && s.dissolved) dissolvedCalledInsoluble += 1;
  }
  if (solidCalledSoluble > 0 || dissolvedCalledInsoluble > 0) {
    return { kind: 'breaks', solidCalledSoluble, dissolvedCalledInsoluble };
  }
  const other = built.soluble ? family.fits.insoluble : family.fits.soluble;
  const mine = built.exceptions.filter((e) => family.partners.some((p) => p.formula === e)).length;
  if (other && mine > other.exceptions.length) {
    return { kind: 'reversed', exceptions: mine, other: other.exceptions.length };
  }
  return { kind: 'right' };
}

/** The word of a rule, agreeing with `sölt` and with every plural in `SALTS_OF`. */
export const WORD = { soluble: 'auðleyst', insoluble: 'torleyst' } as const;

/**
 * The rule as a sentence, in the form of the book's rows: what the salts are,
 * then the exceptions. With no word chosen yet the sentence has a gap.
 */
export function ruleSentence(
  family: Family,
  built: { soluble: boolean | null; exceptions: string[] }
): string {
  const word = built.soluble === null ? '___' : built.soluble ? WORD.soluble : WORD.insoluble;
  const named = family.partners.map((p) => p.formula).filter((f) => built.exceptions.includes(f));
  const start = `${family.subject} eru ${word}.`;
  if (named.length > 0) {
    return `${start} ${named.length === 1 ? 'Undantekning' : 'Undantekningar'}: ${listed(named)}.`;
  }
  // With nothing chosen yet, the student has not said that there are no exceptions.
  return built.soluble === null ? start : `${start} Engar undantekningar.`;
}

/**
 * What a miss says: which of the two lists the rule gets wrong and for how many
 * salts, or that it should be turned round. It names no salt and no ion, so the
 * student finds them in the two lists.
 */
export function missLine(judgement: Exclude<Judgement, { kind: 'right' }>): string {
  if (judgement.kind === 'reversed') {
    const { exceptions, other } = judgement;
    return `Reglan þín passar við öll söltin í listunum, en undantekningarnar eru ${exceptions}. Sé reglunni snúið við eru þær ${
      other === 0 ? 'engar' : other
    }. Regla á að þurfa sem fæstar undantekningar.`;
  }
  const { solidCalledSoluble: solid, dissolvedCalledInsoluble: dissolved } = judgement;
  // `ætti eitt salt`, `ættu 2 sölt`: the verb and the noun follow the count.
  const clause = (count: number, did: [one: string, many: string], should: string) =>
    count === 1
      ? `ætti eitt salt sem ${did[0]} að ${should}`
      : `ættu ${count} sölt sem ${did[1]} að ${should}`;
  const clauses: string[] = [];
  if (solid > 0) {
    clauses.push(clause(solid, ['myndaði botnfall', 'mynduðu botnfall'], 'leysast upp'));
  }
  if (dissolved > 0) {
    clauses.push(clause(dissolved, ['leystist upp', 'leystust upp'], 'mynda botnfall'));
  }
  const said = clauses
    .map((c, at) => `${at === 0 ? 'Eftir reglunni þinni' : 'Eftir henni'} ${c}.`)
    .join(' ');
  return `${said} Berðu regluna saman við listana tvo.`;
}

/** The book's row says more than the bench showed: more ions, or more exceptions. */
export function bookSaysMore(family: Family): boolean {
  const { rule, ions, answer } = family;
  if (ions.length < 1 + rule.alsoCovers.length) return true;
  return rule.exceptions.some((e) => !(answer?.exceptions ?? []).includes(e));
}
