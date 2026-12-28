/**
 * The problems parts 2 and 3 pose.
 *
 * Generated from `ANSWERABLE_PAIRS` rather than typed out, so a problem can
 * never contradict the engine that grades it — the defect `1-ar/molmassi` shipped
 * (B4), where a printed breakdown disagreed with its own total.
 *
 * Two properties are deliberate and are asserted by `problems.test.ts`:
 *
 *  - **Part 2 is entirely inside the 5 % rule.** The practice phase teaches the
 *    method; meeting the exception while still learning the method teaches
 *    neither.
 *  - **Part 3 is not.** The apply phase includes pairs where the rule fails, so
 *    the check the student was taught in part 2 is the thing that saves them. A
 *    rule that never fires is a rule nobody believes.
 */

import { APPENDIX_D2_BASES } from '@shared/data/appendix-d';
import { formatDecimal, formatScientific } from '@shared/utils';

import {
  KA_FROM_PH_TOLERANCE,
  KA_RELATIVE_TOLERANCE,
  PERCENT_RELATIVE_TOLERANCE,
  PH_TOLERANCE,
  percentDissociation,
  referencePH,
} from '../engine/grade';
import {
  pKa,
  kaFromKb,
  kbFromKa,
  kaFromMeasuredPH,
  solveWeakAcid,
  solveWeakBase,
} from '../engine/ka';
import type { Slip } from '../engine/slips';
import { ANSWERABLE_PAIRS, MONOPROTIC_ACIDS, type WeakAcid } from './acids';

export type ApplyKind = 'pH' | 'ka' | 'kb' | 'pKa' | 'klofnun' | 'basePH' | 'saltPH';

export interface PHProblem {
  id: string;
  acid: WeakAcid;
  concentration: number;
  /** The pH the game quotes — approximation where licensed, exact where not. */
  answer: number;
  /** Klofnunarhlutfall at this pair, in percent. */
  percentDissociated: number;
  /** Whether the 5 % rule licenses the approximation here. */
  approximationValid: boolean;
}

function toProblem(acid: WeakAcid, concentration: number): PHProblem {
  const s = solveWeakAcid(acid.ka, concentration);
  return {
    id: `${acid.id}-${concentration}`,
    acid,
    concentration,
    answer: referencePH(acid.ka, concentration),
    percentDissociated: percentDissociation(acid.ka, concentration),
    approximationValid: s.approximationValid,
  };
}

const ALL = ANSWERABLE_PAIRS.map(({ acid, concentration }) => toProblem(acid, concentration));

/**
 * Part 2: one problem per acid, all inside the 5 % rule, ordered from the most
 * comfortable margin to the tightest — so the last one is nearly at the line
 * and the check starts to feel like it is doing something before part 3 makes it.
 *
 * Decision 106 (a) and (b), 2026-10-23. The set used to be "five evenly spaced"
 * through the sorted pool, which gave three ediksýra problems and ended at
 * 2,65 %, nowhere near the line. The pairs are named here and every number still
 * comes from the engine; the import throws on a pair that is not in the pool or
 * not inside the rule. The last is the tightest valid pair in the pool:
 * maurasýra at 0,100 M, 4,15 %. (Ka/C decides α, and saltpéturssýrlingur at
 * 0,25 M and ediksýra at 0,010 M share maurasýra's 1,8 × 10⁻³, so they tie it;
 * the decision names maurasýra.) `problems.test.ts` holds all of it.
 *
 * No solution is posed twice, here or in part 3, and none is one the game has worked through:
 * Part 1's example is ediksýra at 0,100 M, so part 2's ediksýra is at 0,250 M (2026-12-27).
 */
const PRACTICE_PAIRS: ReadonlyArray<[acidId: string, concentration: number]> = [
  ['fenol', 1.0],
  ['vetnissyanid', 0.25],
  ['ediksyra', 0.25],
  ['propansyra', 0.1],
  ['flussyra', 1.0],
  ['saltpeturssyrlingur', 0.5],
  ['maurasyra', 0.1],
];

export const PRACTICE_PROBLEMS: PHProblem[] = PRACTICE_PAIRS.map(([acidId, concentration]) => {
  const p = ALL.find((q) => q.acid.id === acidId && q.concentration === concentration);
  if (!p) throw new Error(`Part 2: ${acidId} at ${concentration} M is not an answerable pair`);
  if (!p.approximationValid) throw new Error(`Part 2: ${p.id} is outside the 5 % rule`);
  return p;
}).sort((a, b) => a.percentDissociated - b.percentDissociated);

/** The pairs where the rule fails. Part 3's whole point. */
export const RULE_BREAKING_PROBLEMS: PHProblem[] = ALL.filter((p) => !p.approximationValid).sort(
  (a, b) => a.percentDissociated - b.percentDissociated
);

/**
 * The rule-breakers part 3 actually poses: one pair per acid, the most dilute.
 *
 * Siggi's ruling, 2026-09-22 — one pair per acid. Before it, part 3 appended all
 * twelve, the same template twelve times. **Most dilute, not nearest the line,
 * and that half is not taste:** close to 5 % the gap between √(Ka·C) and the
 * exact root is only −½·log₁₀(1−α) ≈ 0,011, inside `PH_TOLERANCE`, so a student
 * who skipped the check would be marked right — five of the twelve were like that.
 * Taking the largest α per acid keeps every gap well outside the tolerance, which
 * `problems.test.ts` asserts, and still shows the three acids failing by
 * visibly different margins.
 */
export const APPLY_RULE_BREAKERS: PHProblem[] = [
  ...RULE_BREAKING_PROBLEMS.reduce((byAcid, p) => {
    const kept = byAcid.get(p.acid.id);
    if (!kept || p.percentDissociated > kept.percentDissociated) byAcid.set(p.acid.id, p);
    return byAcid;
  }, new Map<string, PHProblem>()).values(),
].sort((a, b) => a.percentDissociated - b.percentDissociated);

export interface ApplyProblem {
  id: string;
  kind: ApplyKind;
  /** The acid the problem is about; absent for the weak-base and salt problems. */
  acid?: WeakAcid;
  concentration: number;
  /**
   * The Ka or Kb whose x/C is the solution's klofnunarhlutfall, for the bar shown
   * after answering. Absent where the answer is a property of a substance rather
   * than of a solution (Kb of a conjugate base, pKa), which gets no bar.
   */
  solutionK?: number;
  /** What the student is asked, in Icelandic. */
  question: string;
  /**
   * The graded value, **always computed from the engine**, never typed in.
   *
   * A hand-entered answer is how a question comes to disagree with its own
   * grader: `apply-ka` originally stored the tidy 1,8 × 10⁻⁵ while asking for Ka
   * from a pH of 2,87, which actually implies 1,84 × 10⁻⁵. A student doing the
   * arithmetic correctly would have been marked wrong.
   */
  answer: number;
  /** How this answer is compared. pH is a log, so it is absolute; the rest are relative. */
  grading: { mode: 'absolute' | 'relative'; tolerance: number };
  /** Unit or format hint shown beside the field. */
  answerHint: string;
  /** The answer as the screen prints it after `Rétt svar:`, with its symbol or unit. */
  answerText: string;
  /** Shown once the answer is out: after a right answer, or with the answer after a second wrong one. */
  explanation: string;
  /**
   * What a first wrong verdict says when the answer typed is none of the slips
   * below: what to do, never what comes out.
   */
  method: string;
  /**
   * The numbers this problem's known mistakes produce, each with what the
   * mistake is. A first wrong verdict names one only when the answer typed is
   * that number (`matchSlip`); any other wrong number — a rounding, a typo —
   * is not diagnosable and gets `method`.
   */
  slips: Slip[];
  approximationValid: boolean;
}

/** A minus left out of a logarithm: the answer with its sign turned. */
const minusSlip = (answer: number, symbol: string, of: string): Slip => ({
  value: -answer,
  mode: 'absolute',
  text: `Svarið er neikvætt, svo mínusinn gleymdist: ${symbol} = −log ${of}.`,
});

/** Icelandic decimal comma, since that is what the games print and accept. */
const fmt = formatDecimal;

const SUPERSCRIPT: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** `1,8 × 10⁻⁵` — real superscripts, the way the rest of the library prints them. */
const sci = (n: number) => {
  const exp = Math.floor(Math.log10(n));
  const mant = n / Math.pow(10, exp);
  const sup = String(exp)
    .split('')
    .map((c) => SUPERSCRIPT[c] ?? c)
    .join('');
  return `${fmt(mant, 1)} × 10${sup}`;
};

/**
 * Part 3: one of each kind, plus one rule-breaking pair per acid.
 *
 * The rule-breakers come last and are the reason the phase exists: a student who
 * substitutes √(Ka·C) without checking gets them wrong, and the feedback says
 * which check they skipped rather than only that the number is off.
 */
export const APPLY_PROBLEMS: ApplyProblem[] = (() => {
  const out: ApplyProblem[] = [];
  const ediksyra = MONOPROTIC_ACIDS.find((a) => a.id === 'ediksyra')!;
  const propansyra = MONOPROTIC_ACIDS.find((a) => a.id === 'propansyra')!;
  const fenol = MONOPROTIC_ACIDS.find((a) => a.id === 'fenol')!;
  const maurasyra = MONOPROTIC_ACIDS.find((a) => a.id === 'maurasyra')!;

  out.push({
    id: 'apply-ph',
    kind: 'pH',
    acid: propansyra,
    concentration: 0.25,
    solutionK: propansyra.ka,
    question: `Hvert er pH í {0,25 M} lausn af ${propansyra.nameDative} {(Ka = ${sci(propansyra.ka)})?}`,
    answer: referencePH(propansyra.ka, 0.25),
    grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
    answerHint: 'pH, tveir aukastafir',
    answerText: `pH = ${fmt(referencePH(propansyra.ka, 0.25), 2)}`,
    explanation:
      `x = √(Ka · C) = {√(${sci(propansyra.ka)} · 0,25)} = {${formatScientific(solveWeakAcid(propansyra.ka, 0.25).hApprox, 3)} M} ` +
      `og pH = −log x = ${fmt(referencePH(propansyra.ka, 0.25), 2)}. ` +
      `Klofnunarhlutfallið er {${fmt(percentDissociation(propansyra.ka, 0.25), 2)} %}, ` +
      'undir 5 %, svo nálgunina má nota.',
    method: 'Finndu fyrst x = [H⁺] úr Ka og C, og síðan pH = −log x.',
    slips: [
      minusSlip(referencePH(propansyra.ka, 0.25), 'pH', '[H⁺]'),
      {
        value: -Math.log10(propansyra.ka * 0.25),
        mode: 'absolute',
        text: 'Þetta er −log af Ka · C. Það er x², ekki x: kvaðratrótina vantar áður en þú tekur logrann.',
      },
    ],
    approximationValid: true,
  });

  // Not ediksýra at 0,100 M with pH 2,87, which it was until 2026-12-27: Part 1 works that very
  // solution through and names its Ka on every page.
  const KA_C = 0.25;
  const KA_PH = 2.18;
  const measuredX = 10 ** -KA_PH;
  out.push({
    id: 'apply-ka',
    kind: 'ka',
    acid: maurasyra,
    concentration: KA_C,
    solutionK: maurasyra.ka,
    question: `Þú mælir pH = ${fmt(KA_PH, 2)} í {${fmt(KA_C, 3)} M} lausn af óþekktri veikri sýru. Hver er sýrufasti hennar, Ka?`,
    // Computed from the pH the question states, not from the acid's table value: the reading is
    // itself rounded, and the graded answer has to be the one the question implies.
    answer: kaFromMeasuredPH(KA_PH, KA_C),
    grading: { mode: 'relative', tolerance: KA_FROM_PH_TOLERANCE },
    answerHint: 'Ka, þar sem 2,5e-6 er 2,5 × 10⁻⁶',
    answerText: `Ka = {${formatScientific(kaFromMeasuredPH(KA_PH, KA_C), 2)}}`,
    explanation:
      `x = [H⁺] = 10^{−${fmt(KA_PH, 2)}} = {${formatScientific(measuredX, 3)} M}. ` +
      `Ka = x² / (C − x) = {(${formatScientific(measuredX, 3)})²} / {(${fmt(KA_C, 3)} − ${fmt(measuredX, 5)})} = {${formatScientific(kaFromMeasuredPH(KA_PH, KA_C), 2)}}. ` +
      `Þetta er Ka ${maurasyra.nameGenitive}. Svona er sýrufasti fundinn: pH er mælt og Ka reiknað út frá því.`,
    method: 'Byrjaðu á x = [H⁺] = 10^{−pH}. Þá er Ka = {x² / (C − x)}.',
    slips: [
      {
        value: measuredX,
        mode: 'relative',
        text: 'Þetta er [H⁺], ekki Ka. Ka = {x² / (C − x)}, þar sem x er [H⁺].',
      },
    ],
    approximationValid: true,
  });

  // Fenól, not ediksýra: Part 1's last page works out Kb of asetatjón. To two figures the answer
  // is within the 1 % it is graded to, which it is not for every acid (flússýra: 1,47 against 1,5).
  out.push({
    id: 'apply-kb',
    kind: 'kb',
    acid: fenol,
    concentration: 0.1,
    question: `Ka ${fenol.nameGenitive} er {${sci(fenol.ka)}}. Hver er basafasti samoka basans, Kb fyrir ${fenol.conjugateBaseName} (${fenol.conjugateBase})?`,
    answer: kbFromKa(fenol.ka),
    grading: { mode: 'relative', tolerance: KA_RELATIVE_TOLERANCE },
    answerHint: 'Kb, þar sem 2,5e-6 er 2,5 × 10⁻⁶',
    answerText: `Kb = {${formatScientific(kbFromKa(fenol.ka), 2)}}`,
    explanation:
      `Ka · Kb = Kw = {1,0 × 10⁻¹⁴}, svo Kb = Kw / Ka = {${formatScientific(kbFromKa(fenol.ka), 2)}}. ` +
      `${fenol.name} er mjög veik sýra, svo samoka basinn er tiltölulega sterkur: Kb ammóníaks er {${sci(APPENDIX_D2_BASES.ammonia.kb)}}, lægra en þetta.`,
    method: 'Notaðu sambandið Ka · Kb = Kw, með Kw = {1,0 × 10⁻¹⁴}.',
    slips: [
      // Kw − Ka and Ka − Kw are both Ka to every figure a student would type.
      ...[fenol.ka, -fenol.ka].map((value): Slip => ({
        value,
        mode: 'relative',
        text: 'Þetta fæst með frádrætti. Sambandið er margföldun, Ka · Kb = Kw, svo Kb fæst með deilingu.',
      })),
      {
        value: fenol.ka / 1e-14,
        mode: 'relative',
        text: 'Þetta er Ka / Kw, hlutfallið á hvolfi. Deilt er í Kw með Ka.',
      },
    ],
    approximationValid: true,
  });

  // pKa is what pH Títrun and Stuðpúðasmíði hand the student; this is where it is defined.
  out.push({
    id: 'apply-pka',
    kind: 'pKa',
    acid: maurasyra,
    concentration: 0.1,
    question: `Í töflum er oft gefið upp pKa í stað Ka. Hvert er pKa ${maurasyra.nameGenitive} {(Ka = ${sci(maurasyra.ka)})?}`,
    answer: pKa(maurasyra.ka),
    grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
    answerHint: 'pKa, tveir aukastafir',
    answerText: `pKa = ${fmt(pKa(maurasyra.ka), 2)}`,
    explanation:
      `pKa = −log Ka = {−log(${sci(maurasyra.ka)})} = ${fmt(pKa(maurasyra.ka), 2)}. ` +
      `Því sterkari sem sýra er, því hærra er Ka og því lægra er pKa: ${ediksyra.name.toLowerCase()} er veikari og hefur pKa ${fmt(pKa(ediksyra.ka), 2)}, ` +
      `fenól veikast af þessum þremur með pKa ${fmt(pKa(fenol.ka), 2)}.`,
    method: 'pKa er skilgreint eins og pH: pKa = −log Ka.',
    slips: [
      {
        value: -pKa(maurasyra.ka),
        mode: 'absolute',
        text: 'Mínusinn gleymdist: pKa = −log Ka, og fyrir veika sýru er það jákvæð tala.',
      },
    ],
    approximationValid: true,
  });

  // Propansýra at 0,050 M, against apply-ph's 0,25 M, also shows dilution raising the share.
  const klofnunAcid = propansyra;
  const KLOFNUN_C = 0.05;
  const klofnunX = solveWeakAcid(klofnunAcid.ka, KLOFNUN_C).hApprox;
  out.push({
    id: 'apply-klofnun',
    kind: 'klofnun',
    acid: klofnunAcid,
    concentration: KLOFNUN_C,
    solutionK: klofnunAcid.ka,
    question: `Hvert er klofnunarhlutfallið í {${fmt(KLOFNUN_C, 3)} M} lausn af ${klofnunAcid.nameDative} {(Ka = ${sci(klofnunAcid.ka)})?} Svaraðu í prósentum.`,
    answer: percentDissociation(klofnunAcid.ka, KLOFNUN_C),
    grading: { mode: 'relative', tolerance: PERCENT_RELATIVE_TOLERANCE },
    answerHint: '% af sýrunni',
    // The number the explanation's own division gives, so the two lines agree.
    answerText: `${fmt((klofnunX / KLOFNUN_C) * 100, 2)} %`,
    // The sentence is the student's own check, done the book's way, so it divides
    // the x it prints: x_approx / C, 1,61 %. The graded answer stays the exact α
    // (1,60 %), which the relative tolerance admits either way. Decision 105 (a).
    explanation:
      `x = √(Ka · C) = {${formatScientific(klofnunX, 3)} M} og klofnunarhlutfallið er x / C = {${fmt((klofnunX / KLOFNUN_C) * 100, 2)} %}. ` +
      `Í {0,25 M} lausn sömu sýru er það {${fmt(percentDissociation(klofnunAcid.ka, 0.25), 2)} %}: það hækkar við þynningu.`,
    method: 'Finndu x = √(Ka · C) og deildu með C. Svarið er í prósentum.',
    // Each number is the one that mistake produces at this C. An earlier text was
    // written when this problem was fenól at 1,0 M, where x/C is x itself, so
    // "1,3 × 10⁻³ means you forgot the 100" stopped being true when C changed.
    slips: [
      {
        value: percentDissociation(klofnunAcid.ka, KLOFNUN_C) / 100,
        mode: 'relative',
        text: 'Þetta er hlutfallið x / C sem brot. Margfaldaðu með 100 til að fá prósentur.',
      },
      {
        value: klofnunX,
        mode: 'relative',
        text: 'Þetta er styrkurinn x. Klofnunarhlutfallið er x / C sem prósenta, ekki x sjálft.',
      },
    ],
    approximationValid: true,
  });

  // A weak base: the same method with OH⁻ in place of H⁺, then pH = 14 − pOH.
  // Part 1 works 0,10 M ammóníak; this is the same base at another C.
  const ammoniakKb = APPENDIX_D2_BASES.ammonia.kb;
  const BASE_C = 0.25;
  const base = solveWeakBase(ammoniakKb, BASE_C);
  const basePOH = -Math.log10(base.approximationValid ? base.hApprox : base.hExact);
  out.push({
    id: 'apply-base',
    kind: 'basePH',
    concentration: BASE_C,
    solutionK: ammoniakKb,
    question: `Hvert er pH í {${fmt(BASE_C, 2)} M} lausn af ammóníaki, NH₃ {(Kb = ${sci(ammoniakKb)})?}`,
    answer: base.approximationValid ? base.pHApprox : base.pH,
    grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
    answerHint: 'pH, tveir aukastafir',
    answerText: `pH = ${fmt(base.approximationValid ? base.pHApprox : base.pH, 2)}`,
    explanation:
      `{NH₃ + H₂O ⇌ NH₄⁺ + OH⁻}. Sama aðferð og fyrir sýru, nema x er [OH⁻]: ` +
      `x = √(Kb · C) = {${formatScientific(base.hApprox, 3)} M}, pOH = −log x = ${fmt(basePOH, 2)} ` +
      `og pH = 14,00 − pOH = ${fmt(14 - basePOH, 2)}. ` +
      `Aðeins {${fmt(base.fractionDissociated * 100, 2)} %} ammóníaksins hvarfast við vatnið, undir 5 %, svo nálgunina má nota.`,
    method: 'Sama aðferð og fyrir sýru, nema x er [OH⁻]: finndu pOH fyrst og breyttu því svo í pH.',
    slips: [
      {
        value: basePOH,
        mode: 'absolute',
        text: 'Þetta er pOH. x er styrkur OH⁻, svo −log x gefur pOH, og pH = 14,00 − pOH.',
      },
    ],
    approximationValid: base.approximationValid,
  });

  // A salt of a weak base: NH₄⁺ is the conjugate acid of ammóníak, Ka = Kw / Kb.
  // Cl⁻ is the conjugate base of a strong acid and does nothing, a meðjón.
  const SALT_C = 0.2;
  const ammoniumKa = kaFromKb(ammoniakKb);
  const salt = solveWeakAcid(ammoniumKa, SALT_C);
  const saltPH = salt.approximationValid ? salt.pHApprox : salt.pH;
  const kbAsKa = -Math.log10(Math.sqrt(ammoniakKb * SALT_C));
  out.push({
    id: 'apply-salt',
    kind: 'saltPH',
    concentration: SALT_C,
    solutionK: ammoniumKa,
    question:
      `Ammóníumklóríð, NH₄Cl, leysist alveg upp í vatni. Hvert er pH í {${fmt(SALT_C, 2)} M} lausn af því? ` +
      `Kb ammóníaks er {${sci(ammoniakKb)}}.`,
    answer: saltPH,
    grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
    answerHint: 'pH, tveir aukastafir',
    answerText: `pH = ${fmt(saltPH, 2)}`,
    explanation:
      'Klóríðjónin er samoka basi sterkrar sýru, svo hún hefur engin áhrif á pH: hún er meðjón. ' +
      `NH₄⁺ er samoka sýra ammóníaks: {NH₄⁺ ⇌ NH₃ + H⁺}, með Ka = Kw / Kb = {${sci(ammoniumKa)}}. ` +
      `x = √(Ka · C) = {${formatScientific(salt.hApprox, 3)} M} og pH = ${fmt(saltPH, 2)}. ` +
      'Lausn af salti er því ekki endilega hlutlaus: þetta er vatnsrof salta.',
    method:
      'Finndu fyrst hvor jónin hefur áhrif á pH og hvort hún er sýra eða basi. Fastinn hennar fæst úr Ka · Kb = Kw.',
    slips: [
      {
        value: kbAsKa,
        mode: 'absolute',
        text: 'Hér var Kb ammóníaks notaður sem Ka. Ka ammóníumjónarinnar er Kw / Kb.',
      },
      {
        value: 14 - saltPH,
        mode: 'absolute',
        text: 'Hér var NH₄⁺ reiknuð sem basi. Hún gefur frá sér H⁺, svo lausnin er súr.',
      },
      {
        value: 7,
        mode: 'absolute',
        text: 'Lausn af salti er ekki endilega hlutlaus: önnur jónin hér er samoka sýra veiks basa.',
      },
    ],
    approximationValid: salt.approximationValid,
  });

  for (const p of APPLY_RULE_BREAKERS) {
    const s = solveWeakAcid(p.acid.ka, p.concentration);
    out.push({
      id: `apply-break-${p.id}`,
      kind: 'pH',
      acid: p.acid,
      concentration: p.concentration,
      solutionK: p.acid.ka,
      question: `Hvert er pH í {${fmt(p.concentration, 3)} M} lausn af ${p.acid.nameDative} {(Ka = ${sci(p.acid.ka)})?}`,
      answer: p.answer,
      grading: { mode: 'absolute', tolerance: PH_TOLERANCE },
      answerHint: 'pH, tveir aukastafir',
      answerText: `pH = ${fmt(p.answer, 2)}`,
      explanation:
        `Jafnan x² + Ka·x − Ka·C = 0 gefur x = {${formatScientific(s.hExact, 3)} M} og pH = ${fmt(s.pH, 2)}. ` +
        `Klofnunarhlutfallið er x / C = {${fmt((Number(s.hExact.toPrecision(3)) / p.concentration) * 100, 1)} %}, yfir 5 %. ` +
        `Þess vegna má ekki nota nálgunina: √(Ka · C) gefur pH = ${fmt(s.pHApprox, 2)}.`,
      method:
        'Finndu x með nálguninni og athugaðu klofnunarhlutfallið x / C. Sé það yfir 5 % þarf að leysa jöfnuna {x² + Ka·x − Ka·C = 0}.',
      slips: [
        {
          value: s.pHApprox,
          mode: 'absolute',
          text: `Þetta er það sem nálgunin √(Ka · C) gefur. Hún byggir á því að x sé hverfandi miðað við C, en hér er x {${fmt(p.percentDissociated, 1)} %} af C. Leystu jöfnuna {x² + Ka·x − Ka·C = 0}.`,
        },
        minusSlip(p.answer, 'pH', '[H⁺]'),
      ],
      approximationValid: false,
    });
  }

  return out;
})();

/**
 * The solutions parts 2 and 3 ask about. Kanna's meter does not offer them: maurasýra at
 * 0,010 M read 2,90 there, and that is the answer to one of part 3's problems.
 */
const POSED = new Set([
  ...PRACTICE_PROBLEMS.map((p) => p.id),
  ...APPLY_PROBLEMS.flatMap((p) =>
    p.acid && p.solutionK ? [`${p.acid.id}-${p.concentration}`] : []
  ),
]);

/** One acid at every concentration no problem asks about, for Kanna's constant-Ka table. */
export function exploreSeries(acid: WeakAcid): PHProblem[] {
  return ALL.filter((p) => p.acid.id === acid.id && !POSED.has(p.id)).sort(
    (a, b) => b.concentration - a.concentration
  );
}

/** Acids the Kanna phase may offer — those with enough concentrations to show a trend. */
export const EXPLORABLE_ACIDS = MONOPROTIC_ACIDS.filter((a) => exploreSeries(a).length >= 3);

export { pKa };

/**
 * Grade an Apply answer by the rule the problem itself declares.
 *
 * One entry point, so a screen cannot invent its own comparison and drift from
 * the data — the `1-ar/dimensional-analysis` lesson, where `handleSubmit` and
 * `getDetailedFeedback` each computed the answer and could disagree.
 */
export function gradeApply(problem: ApplyProblem, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const { mode, tolerance } = problem.grading;
  return mode === 'absolute'
    ? Math.abs(value - problem.answer) <= tolerance
    : Math.abs(value - problem.answer) <= Math.abs(problem.answer) * tolerance;
}
