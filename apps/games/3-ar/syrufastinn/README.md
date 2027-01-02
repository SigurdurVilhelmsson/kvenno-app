# Sýrufastinn

Year 3, chain position 4 of 8: **Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis → _Sýrufastinn_ → Stuðpúðar → pH Títrun → Leysnijafnvægi → Gibbs-orka**

Phase 5 of `docs/plans/2026-08-16-games-roadmap.md`, the Ka/Kb gap. Started 2026-08-29,
finished 2026-09-03 once the four blocking rulings came in.

**Status: complete and registered.** Kanna, Nærmynd and three parts (`1. Sýrufastajafnan`,
`2. pH veikrar sýru`, `3. Ka, Kb og klofnunarhlutfall`), after the practice Sýrur, basar og pH, in `build-games.mjs`, on the GamesHub card,
and in the `Námsleiðin` chain of all seven sibling Y3 games.

## What it fills, measured

February ruled Ka/Kb a _prerequisite_ of pH Títrun. Measured on 2026-08-29, that is
exactly right, and the shape of the hole is specific:

| Where                        | What it does with Ka                                                                                                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `3-ar/equilibrium-shifter`   | Teaches equilibrium **purely qualitatively.** No `Kc`, no `Kp`, no K values in the data or even in its `types.ts`. `QKComparison.tsx` compares Q and K as _widths of bars_ chosen from the shift direction — there is no number anywhere |
| `3-ar/ph-titration`          | **Computes** with Ka, Kb, `Kw/Ka` and `√(Ka·Ca)` correctly (`utils/ph-calculations.ts:40-105`), and hands the student `pKa` as `challenge.givenData.pKa`                                                                                 |
| `3-ar/buffer-recipe-creator` | Uses Henderson–Hasselbalch, `pH = pKa + log([A⁻]/[HA])`, with pKa given                                                                                                                                                                  |

So the platform went from "equilibrium shifts left or right" straight to "here is pKa,
substitute it". Nothing in between said what Ka **is**. `sýrufasti` — the glossary's own
word for it — had zero occurrences platform-wide.

**Deliberately not done here, and since closed elsewhere:** the scope ruling was the weak-acid
case only, so general Kc/Kp and ICE for arbitrary equilibria were left out. Both landed on
2026-09-20 — `3-ar/jafnvaegisfasti` (Kc, Kp and ICE) and a quantitative pass on
`equilibrium-shifter` — so the table above describes the platform as measured on 2026-08-29.

## The four rulings this was blocked on

Siggi, 2026-09-03:

1. **Kb is `basafasti`.** Now `base dissociation constant;basafasti` in `ordabok.md`.
2. **Percent dissociation is `klofnunarhlutfall`.** Now `percent dissociation;klofnunarhlutfall`.
   Note the near neighbours that make a wrong form tempting: `massaprósenta`,
   `rúmmálsprósenta` and `prósentuheimtur` all use `-prósenta`. This one is built on
   `dissociation;klofnun` instead, deliberately. `governed-terms.test.ts` bans
   `klofnunarprósenta` so nobody "corrects" it.
3. **The title is `Sýrufastinn`**, so the slug is `syrufastinn` and the chain string is fixed.
4. **Grade on the approximation, by the 5 % rule.** See below.

Scope and placement were ruled earlier (2026-08-29): the **weak-acid case only**, placed
immediately after Jafnvægi (the node now labelled Hliðrun jafnvægis) — following the concept it extends rather than sitting next to
the game that consumes it.

## The grading ruling, and why it was the right call

`3-ar/ph-titration` stores `initialPH: 2.87` for 0,100 M ediksýra (`data/titrations.ts:76`)
and `11.13` for 0,100 M ammóníak (`:138`). **Both are `√(Ka·C)` values.** Had this game
taught the exact quadratic and graded 2,88, two adjacent nodes of one chain would have
disagreed about the same beaker — the defect in numbers that the glossary work spent a week
eliminating in words.

So `referencePH` quotes the approximation where the 5 % rule licenses it and the exact root
where it does not, and a test asserts it reproduces both of pH Títrun's stored values.

**Accepting both routes needs no special case, and the arithmetic says why.** Since
`h_exact = h_approx·√(1−α)`, the pH gap is `−½·log₁₀(1−α)`, which under the 5 % rule is at
most **0,0111** — inside the ±0,02 rounding tolerance. A student who solved the quadratic
therefore lands in tolerance automatically. `EXACT_APPROX_MAX_GAP` names that bound and a
test pins `PH_TOLERANCE` above it, because tightening the tolerance below ~0,012 would start
marking correct quadratic solutions wrong.

> An earlier draft of `grade.ts` put that gap at 0,022 — that is `−log₁₀(1−α)`, missing the
> factor of ½ from the square root — and built a second comparison branch on the strength of
> it. The branch was unreachable. The half matters, and the test now carries the derivation
> rather than the assertion.

**What the grader deliberately does not claim.** Across most of the pool the two roots agree
to well inside tolerance, so a correct answer is _not_ evidence of which method the student
used. `PHGrade` therefore exposes `approximationValid` — a property of the problem, always
known — and nothing that purports to identify the route. Feedback may say the rule held; it
may not say the student approximated.

## Two defects found and fixed while building the Apply set

Both were in problems I had just written, and both are shapes this repo has shipped before.

- **A question that disagreed with its own grader.** `apply-ka` asked for Ka given
  pH = 2,87 in a 0,100 M solution (since 2026-12-27 it is pH 2,18 in 0,250 M), and stored the tidy table value 1,8 × 10⁻⁵. The stated pH
  actually implies **1,84 × 10⁻⁵** — 2,5 % away, outside the 1 % tolerance. A student doing
  the arithmetic correctly would have been marked wrong. The answer is now computed by
  `kaFromMeasuredPH` from the pH the question states.
- **A tolerance that accepted zero.** `apply-klofnun` originally asked for fenól's
  klofnunarhlutfall at 1,0 M — **0,0011 %** — under an absolute ±0,1 percentage-point
  tolerance, which accepts a bare `0`. That is B13 exactly. Klofnunarhlutfall is now graded
  relatively and the question was moved to a solution where the answer is a number a student can
  reason about (propansýra at 0,050 M today, 1,60 %).

`problems.test.ts` guards both, and each was verified to fail against the pre-fix code.
The general guard is `never lets a tolerance admit a trivially wrong answer`, which asserts
no problem accepts `0`, double, half, or `NaN` — a property, rather than trust in the choice
of comparison mode.

A related tolerance finding, now encoded: **Ka back-calculated from a two-decimal pH cannot
be graded at 1 %.** Ka ∝ [H⁺]², so ±0,005 in pH is 2·ln10·0,005 = **2,3 %** in Ka before the
student rounds anything. `KA_FROM_PH_TOLERANCE` is 5 %.

## The data

**Ka values are Brown et al., _Chemistry: The Central Science_, Appendix D, 25 °C** — the
textbook the platform already cites by name on `buffer-recipe-creator`'s menu, and the source
whose acetic-acid Ka `ph-titration` is already computing with.

**Verified 2026-09-19.** Siggi supplied Tables D.1 and D.2 directly and every Ka here matches
D.1 exactly, so the earlier "not verified against the school's own copy" caveat is retired.
That check also settled the two disagreements that had kept acids out — HNO₂ (4,5 against a
competing 5,6 × 10⁻⁴) and HCN (4,9 against 6,2 × 10⁻¹⁰) — and both are now in the pool, which
is **nine acids, seven of them monoprotic**.

`appendix-d-conformance` lives inside `ka.test.ts`: its `D1` record must list every acid in
the pool, so a new acid cannot be added without stating the Appendix D row it came from.

Every Icelandic name either already ships elsewhere on the platform or carries the ruling that
established it; `nameEstablished` records which, and a test requires it non-empty.

### Names decline, so the data carries the cases

`WeakAcid` has `nameDative` and `nameGenitive` beside `name`. Icelandic needs the dative after
`af` (`lausn af ediksýru`, `af fenóli`, `af vetnissýaníði`) and the genitive after `samoka basa`,
and the pool spans all three genders — a rule that got `-sýra` right would still print
`af vetnissýaníð`.

This was a live defect until HNO₂ and HCN arrived: the templates interpolated
`name.toLowerCase()`, so the part 2 screen and every part 3 rule-breaker read `lausn af flússýra`.
It was invisible while every acid was a feminine `-sýra` and obvious the moment a neuter and a
masculine joined them. Two tests in `problems.test.ts` now hold the templates to the declined
forms; both were verified to fail against the old interpolation.

### Names the platform could not agree on — all ruled, 2026-09-19

This section used to list three acids kept out of the pool because the platform spelled them
more than one way, plus two strays. **All five were ruled and swept in the same week**, and each
now has a row in `governed-terms.test.ts`, so the wrong forms cannot come back:

| Acid     | Ruled              | Was also shipped as                                            |
| -------- | ------------------ | -------------------------------------------------------------- |
| HF       | `flússýra`         | `Flúorsýra`, `flúorsýru` — **two words inside one game**       |
| HNO₃     | `saltpéturssýra`   | `saltpétursýru` (one `s`), `salpeturssýru` (no `t`, no accent) |
| H₃PO₄    | `fosfórsýra`       | `fosforsýru` — a missed site of the 2026-08-26 B5 ruling       |
| H₂SO₄    | `brennisteinssýra` | `brennisteinsýru` (one `s`)                                    |
| C₆H₅COOH | `bensósýra`        | `Benzoesýru`, `Benzoesýrustuðpúði`                             |

The HF ruling is the one to remember: it went **against platform frequency**, which stood 3 to 1
the other way. Counting occurrences is not how this is decided.

HNO₂ and HCN were a different problem — not two spellings but none. `ordabok.md` had no entry
for either acid or either conjugate base, so they waited on the four terms Siggi ruled the same
day: `saltpéturssýrlingur`, `nítrítjón`, `vetnissýaníð` (`blásýra`), `sýaníðjón`. They carry no
banned form, because nothing had ever spelled them wrong — nothing had spelled them at all.

## Guards on the data

- **`protons`** keeps polyprotic acids out of every calculation, the `lausnir` `form` /
  `molmassi` `state` pattern: the data declares what it is, so the generator cannot pose a
  question the engine answers wrongly.
- **`isAnswerable(acid, concentration)`** applies the same discipline to the _pair_.
  `solveWeakAcid` neglects water's own H⁺, and at 0,1 M fenól that is 2,8 % of the total —
  the pH the game would grade is not the pH the solution has. Fenól at 1,0 M is fine; below
  that it is refused. 10 of 49 pairs are rejected, and a test asserts the guard rejects
  something so it cannot quietly become vacuous.

The part 2 set is entirely inside the 5 % rule; the part 3 set is not, and its rule-breakers are
real pairs from the pool (HF, maurasýra and saltpéturssýrlingur at the lower concentrations),
not contrived. A rule that never fires is a rule nobody believes.

### Part 3: one rule-breaking pair per acid

**Siggi's ruling, 2026-09-22, built the same day.** Adding HNO₂ had taken part 3 from 12 problems
to 16, twelve of them one generated template differing only in acid and concentration. It now
poses **seven**: the four hand-written problems (pH, Ka, Kb, klofnunarhlutfall) and one
rule-breaker per acid — `APPLY_RULE_BREAKERS` in `src/data/problems.ts`. **Eight since
2026-11-15:** a fifth hand-written problem asks for maurasýra's pKa (3,74), graded to ±0,02 like
a pH.

### pKa is defined here

**2026-11-15, the Year-3 development plan's Phase 4.** pH Títrun and Stuðpúðasmíði hand the
student pKa as given data, and until now no game said what it is. Part 1's Sýrufastinn step now
states `pKa = −log Ka` with ediksýra's value computed from its Ka (4,74) and says it is the same
number on a logarithmic scale; part 3's pKa problem checks it, with a misconception for the dropped minus sign.
Held by `problems.test.ts` (`pKa`).

**Which pair per acid was not in the ruling, and the grader decided it: the most dilute.** Near
the 5 % line the gap between √(Ka·C) and the exact root is only about 0,011 in pH, inside
`PH_TOLERANCE` (±0,02), so a student who skipped the check was **graded correct** — while the
misconception text told them they had used the approximation. Five of the twelve old rule-breakers
were like that. The three kept are HF at 0,010 M (22,9 %, gap 0,056), saltpéturssýrlingur at
0,010 M (19,1 %, gap 0,046) and maurasýra at 0,010 M (12,6 %, gap 0,029), so the three still fail
by visibly different margins. `problems.test.ts` asserts one pair per rule-breaking acid, that it
is the most dilute, and that the approximate answer is rejected on every rule-breaker part 3 poses.

### Weak bases and salt hydrolysis, 2026-11-15 (Year-3 plan, Phase 4)

Kb had one item, a constant to compute, and no solution of a base was ever solved. Part 1 now has a
sixth step, **Basar og sölt**: NH₃ + H₂O ⇌ NH₄⁺ + OH⁻ worked at 0,10 M to pH 11,13, the value
`ph-titration` stores for the same solution, then natríumasetat (basísk, 8,87), ammóníumklóríð
(súr, 5,13) and natríumklóríð (hlutlaus), each ion named as a meðjón or a samoka sýra or basi, with
Ka · Kb = Kw as the bridge. Part 3 gains two problems, so it poses ten:

- `apply-base`: pH of 0,25 M ammóníak (11,33), with a misconception for answering pOH.
- `apply-salt`: pH of 0,20 M ammóníumklóríð (4,98), with misconceptions for using Kb as Ka (2,72),
  treating NH₄⁺ as a base (9,02) and assuming a salt is neutral (7). A test holds each named number
  to being graded wrong.

Kb of ammóníak is Appendix D.2's, read from `packages/shared/data/appendix-d.ts`. `ApplyProblem`
now carries `solutionK` (the constant whose x/C the bar shows) and an optional `acid`, since the two
new problems are about a base. The Icelandic of the step and both problems was drafted by Claude.

### Kanna and part 3, 2026-11-15 (Year-3 development plan, Sýrufastinn P1)

- **Kanna predicts before it observes.** The question "Hvað heldurðu að Ka-dálkurinn sýni?" used to
  come after the table already showed the Ka column, which answered it. The column now shows `?`
  until the student has guessed. Held by `wording.test.tsx` (`hides the Ka column …`).
- **Part 3's klofnunarhlutfall is no longer read off an earlier explanation.** It asked about 0,100 M
  ediksýra, the solution whose [H⁺] = 1,3 × 10⁻³ M apply-ka's explanation had just printed, so the
  answer was 1,3 % by reading. It now asks about propansýra at 0,050 M (1,60 %), which against
  apply-ph's 0,25 M (0,72 %) also shows dilution raising it. Ediksýra is in two of the five hand
  problems rather than three. Held by `problems.test.ts` (`does not ask the klofnunarhlutfall of a
solution an earlier explanation solved`).
- The five local `toFixed` formatters are now `formatDecimal`.

### Part 2: one problem per acid, ending at the line

**Decision 106 (a) and (b), 2026-10-23.** Part 2 used to take "five evenly spaced" problems through
the sorted pool, which gave three ediksýra problems and ended at 2,65 %, nowhere near the line its
comment promised. It now poses **seven**, one per acid, from fenól at 1,0 M (0,0011 %) to the
tightest valid pair in the pool, maurasýra at 0,100 M (4,15 %). **Since 2026-12-27** ediksýra is at
0,250 M and propansýra at 0,100 M, so that no solution in the game is posed twice or worked through
before it is asked. The pairs are named in
`PRACTICE_PAIRS`; every number still comes from the engine, and the import throws on a pair that
is not answerable or not inside the rule. α depends only on Ka/C, so saltpéturssýrlingur at
0,25 M and ediksýra at 0,010 M tie maurasýra's 4,15 %; the decision named maurasýra.
`problems.test.ts` holds one problem per eligible acid, the ascending order and the last pair.

## Nærmynd: how much dissociates (2026-11-15)

A card between Kanna and part 1 opens a particle view, built on the shared one
(`@shared/components/ParticleBeaker`, `docs/particle-view-template.md`). It is not a phase, is never
marked done and grades nothing.

- **Scenes 1 and 2:** flússýra at 1,0, 0,10 and 0,010 M, each glass holding the same 40 molecules in
  more water. The ions are the exact fraction dissociated times 40, rounded: 1, 3 and 9. Flússýra
  was chosen because its fraction is big enough to draw honestly at every step, so **nothing is
  exaggerated** (ediksýra would show none at 1,0 M). Scene 2 reads Ka back from each glass, the same
  three times, and explains the rise by Q falling below Ka on dilution.
- **Scene 3:** HCl beside flússýra, both 0,10 M: 40 H⁺ and 40 Cl⁻ against 3 H⁺ and 3 F⁻.
- **Kannaðu sjálf/ur:** any acid in `EXPLORABLE_ACIDS` at any concentration `isAnswerable` allows,
  beside HCl of the same strength. Where the ions round to none, the text says so.
- **The equilibrium is shown as dynamic without exaggerating anything:** every few seconds one
  molecule ionises while a free H⁺ rejoins another F⁻ (`exchange` in the shared system), so the
  counts never change.

**It opens on one prediction (2026-12-23),** before any scene (`docs/game-ux-standard.md`,
Nærmynd): flússýra at 1,0 M, where 2,6 % of the molecules have dissociated, is diluted tenfold, so
what share has dissociated then? The options are a smaller share, the same share since the acid is
the same, and a larger share. A picture stands above the question since 2026-12-26 (`OpeningPicture.tsx`): the 1,0 M
solution with its 40 molecules, and a second glass with a question mark in it, which the outcome
opens on the same 40 molecules, 3 of them dissociated. The second glass is drawn fuller but not ten
times as full, and the caption says so. It is the shared `PredictionStep`, asked on every opening,
never stored and never counted.
`PREDICTION` in `data/naermynd-steps.tsx`; its numbers are the engine's (`docs/REVIEW-QUEUE.md`
C55).

**On a laptop a scene is one screen (2026-12-24),** on the pattern of pH Títrun's Nærmynd (its
README has the rules). The card is `max-w-7xl` there and the glasses take two thirds of it, with
the key and the note on the scale under them; the title, the slider and live text of the last
scene, the text and the step row stand in the last third, the row at the foot of a block as tall
as the screen, which every step brings to the top. The glasses are drawn taller on a laptop
(`ParticleBeaker`'s `height` 400 for three glasses and 300 for two, where a phone has 220 and
260): the drawing's width is fixed, so a taller glass keeps the particles their size and fills
the column.

Tests: `naermynd.test.ts`, `naermynd-screen.test.tsx` and `naermynd-laptop.test.tsx` (the
laptop's one block); `e2e/naermynd-laptop.spec.ts` measures it. Wording is drafted by Claude
(`docs/REVIEW-QUEUE.md` C23).

## Sýrur, basar og pH: the practice before the parts (2026-12-24)

Kanna and the three parts start at Ka. What the course teaches before that, the first half of the chapter
(EFNA3JL05, 21 September to 16 October), had no game: who gives a proton and who takes one,
samoka pör, water's own ions and Kw, the pH scale, and what sets a strong acid apart from a weak
one. The card `Sýrur, basar og pH` is that practice. It stands first on the
menu (Siggi, 2026-12-28; until then after Nærmynd), with the eyebrow `Æfing`, since the rest builds
on it. It is none of the three parts that `N af 3 hlutum lokið` counts, and its best run stands on
its own card as `N af 17 rétt`.

One run, in the chapter's order:

| Part | Teaching page                        | Items | What they ask                                             |
| ---- | ------------------------------------ | ----- | --------------------------------------------------------- |
| 1    | `Sýra gefur róteind, basi tekur við` | 1–5   | who gives and takes, samoka basi and sýra, pairs          |
| 2    | `Vatn gefur sjálft H⁺ og OH⁻`        | 6–8   | Kw: [OH⁻] in an acid, [OH⁻] from [H⁺], súr or basísk      |
| 3    | `pH-kvarðinn`                        | 9–13  | pH by eye, pH, [H⁺] from pH, [OH⁻] from pH, a hundredfold |
| 4    | `Sterkar sýrur og sterkir basar`     | 14–17 | pH of HCl and of KOH, which acids are strong, why         |

- **Two predictions, never counted** (the shared `PredictionStep`). Before part 1: saltsýra at
  pH 4,00 thinned tenfold again and again, with the option that it passes 7 and turns basic; the
  outcome is a table of six pH values that stop short of 7 and the same six on the pH scale.
  Before part 4: 25,0 mL each of 0,10 M saltsýra and 0,10 M ediksýra, which needs more NaOH; the
  outcome is that both need 25,0 mL. They are asked on the first round of a visit only:
  `Æfa aftur` on the result keeps the four teaching pages and goes past the predictions.
- **A teaching page stands before each part,** so nothing is asked before it is taught. The first
  ends in `Byrja`, the other three, which stand inside the run, in `Áfram`. A page has no position
  in the bar; an item has. The formulas of parts 2 to 4 stay above their items.
- **Three kinds of item** on the shared practice loop (`usePracticeRun`, `PracticeActions`,
  `OptionList`): nine choices, two where every right one is marked, six typed numbers.
  `Reyna aftur` keeps what was picked, marked or typed.
- **A first wrong try is never told the answer.** A wrong option is asked a question about itself
  (`look`), a wrong set of marks is told only which way it is off, and a typed number is told the
  slip it is when it is a known one (the other ion's value, a forgotten minus, `ln` for `log₁₀`,
  pOH for pH, Kw multiplied where it should be divided) and the method otherwise.
- **An empty field or one that is no number is asked for again** in a line under the field and
  spends no try.
- **The scientific answers** ([OH⁻], [H⁺]) are typed with `e`, as in parts 2 and 3, with the
  game's `ScientificKeys` beside the field on a touch screen.
- **Tilraun 3 is the setting of two items:** the hvarf of ediksýra with bíkarbónat opens the run,
  and a pH paper that reads 6 after the reaction gives [OH⁻]. The reading is invented. The
  worksheet's word for a samoka basi, `tilsvarandi basi`, is named once, on the first teaching
  page.
- **No number is typed twice.** `engine/grunnur.ts` holds the arithmetic (`pOf`, `otherIon`,
  `strongAcidH`, which counts water's own H⁺ so the thinned acid stops short of 7, and the rest);
  `data/grunnur.tsx` states what is given and derives every answer, worked solution and option
  from it. The weak acid's pH is the game's own `referencePH` (`engine/grade.ts`), so 0,10 M
  ediksýra reads pH 2,87 here as in part 2.
- **Back on the menu** the page returns to this card while the practice has no count yet, and to
  the next phase once it has. `App.tsx` opens every section through `openSection` for that.
- **Fit.** In CI's font every item shows its prompt with `Athuga` on arrival, and the verdict with
  the way on after a commit, at 360 by 640, 390 by 664, 375 by 548 and 1366 by 657 (tightest
  8 px). The teaching pages scroll on a phone, by design, and stand in two columns on a laptop so
  each shows whole with its button. On a phone on its side several items need one scroll, so no
  loop lists that size.

Tests: `grunnur.test.ts` (the engine, every derived number, that the right option does not keep
one place, that no first verdict holds its answer, that every typed item rejects nothing, double,
half, a minus sign and what is no number), `grunnur-screen.test.tsx` (the whole run played right
and wrong, the two tries, the entry asked again, the predictions asked once) and
`grunnur-menu.test.tsx` (the card, its count, the parts' count unchanged, where the menu
returns). Phone paths: 21 states at the end of the game's list in `e2e/mobile-game-screens.ts`,
seven of them loops. Every word is drafted by Claude (`docs/REVIEW-QUEUE.md` C65).

## Layout

```
src/engine/ka.ts              equilibrium maths; no React, no Icelandic
src/engine/grade.ts           the grading ruling, and the tolerances it implies
src/data/acids.ts             acids, with protons / nameEstablished / answerability guards
src/data/problems.ts          the sets of parts 2 and 3, generated from the engine
src/engine/slips.ts           the mistakes a wrong x or pH is read as, and what each is told
src/engine/naermynd.ts         Nærmynd's particle counts, pH and Ka read back
src/data/naermynd-steps.tsx    Nærmynd's three scenes
src/engine/grunnur.ts         Kw, pH and pOH, strong acids and bases: the arithmetic before Ka
src/data/grunnur.tsx          Sýrur, basar og pH: its predictions, teaching pages and seventeen items
src/engine/measure.ts         what Kanna's pH meter reads, and Ka worked out from the reading as printed
src/components/               ExploreScreen, UnderstandScreen, PracticeScreen, ApplyScreen, KlofnunBar,
                              ScientificKeys, NaermyndScreen, GrunnurScreen,
                              GrunnurPictures, PhKvardi, Prose
src/__tests__/                ka, grade, problems, slips, second-try, chain-string, phone-input,
                              phone-scroll, phase-flow, wording; `play.tsx` plays parts 2 and 3 for them;
                              grunnur, grunnur-screen, grunnur-menu
```

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). Both predictions
of Sýrur, basar og pH have a picture (`GrunnurPictures.tsx`), on one fixed scale of particles: the
same glass thinned tenfold again and again, with the pH of all but the first asked for, and the two
acids side by side with `? mL NaOH` under each. Nærmynd's glasses and its card are described above.

## On the shared design (2026-12-22)

The game follows `docs/game-ux-standard.md`, and `ux-standard.test.ts` holds it there. The section
names are its own (Siggi's November ruling). What that changed:

- **Menu.** The site header is on the menu only. Parts 2 and 3 show their best count as
  `N af M rétt`, and `Lokið` for a section finished before counts were saved.
- **Every section** opens with the shared `SectionBar`: `← Til baka`, the section's name, and the
  position (`2/7`) where there is one. The game's own back button is gone.
- **Kanna** is three stages. Measure three solutions (a line says how many are left, then `Áfram`),
  guess what the Ka column will show in the shared prediction step (`Sjá hvað gerist`, never
  counted), then the table with Ka in it and what it means. The guess is asked once: another acid
  measured afterwards shows its Ka column at once.
- **Part 1** is six steps behind grey chips, each ending in one orange `Áfram`, the last in
  `Byrja`.
- **Part 2** is a run of seven on `usePracticeRun`, ending in the shared result screen. x comes first
  and has to stand before anything else opens: a wrong x has `Reyna aftur` and no `Næsta`, and a
  second wrong x prints it with its working. Then the check on x (step 2, read) and the pH field
  (step 3) open together. A problem counts when both numbers were right before either was printed.
- **Part 3** is a run of ten with a second try and `Rétt svar: …` after a second wrong answer.
- **A first wrong verdict never gives the answer.** It names the mistake where the number typed is
  one a known mistake makes (`engine/slips.ts` for part 2, each problem's `slips` for part 3), and the
  method otherwise. `slips.test.ts` holds that every slip is itself graded wrong, matches only its
  own mistake, and that no first-verdict text contains the answer. Part 3's old "if your answer
  was…" paragraphs became these.
- **An entry that is not a number** (empty, unreadable, or not above zero for x) is asked for again
  in a line under the field and uses no try.
- **Nærmynd** has the bar with the scene's position, grey chips, grey `Fyrra skref`, orange
  `Áfram`, and `Til baka í valmynd` on the last scene.
- **Colour.** Green and red are the verdict's alone. The dissociation bar is indigo under the five
  per cent line and amber over it, and the teaching boxes are neutral.
- **On a laptop** every section starts at its top, parts 2 and 3 put the problem beside the step
  being worked, and each state of both fits 1366 by 657 without scrolling (three open hints move
  the page 19 px). On a phone a right x leaves the problem on screen with the check and the pH
  field, at 360 by 640 and 375 by 548 in both the local font and CI's.

## The clarity review (2026-12-26)

Siggi asked of every game whether its text and pictures explain themselves, whether there is room for
misunderstanding, and whether the same thing means the same everywhere. `docs/game-ux-standard.md` has
the five questions; the new sentences are in `docs/REVIEW-QUEUE.md` C84. What changed here:

- **Kanna's table can be worked through by hand.** The meter read pH to two decimals, and Ka worked out
  from that reading by a student is 1,7 × 10⁻⁵ for ediksýra at 0,100 M where the column said 1,8. It
  reads three decimals now, and `engine/measure.ts` works out [H⁺] from the reading and Ka from C and
  that [H⁺], each rounded as it is printed (`kanna-table.test.ts`). HA, C, x and Ka are explained
  above the table, and the share dissociated in each solution stands on one scale under it.
- **The dissociation bar runs from 0 to 25 %,** with its ends and the 5 % line labelled. It ran to 10 %,
  so part 3's three rule-breakers (12,6, 19,1 and 22,9 %) all filled it to the end, and a line of small
  print had to say what the scale was.
- **No worked example is a graded answer.** Part 1 works ediksýra at 0,100 M through, and part 3 asked
  for the Ka of that solution and for Kb of asetatjón, which stood on part 1's last page. They are now
  maurasýra at 0,250 M, measured as pH 2,18, and Kb of the ion of fenól. Part 2's
  ediksýra is at 0,250 M. `problems.test.ts` (`poses no solution twice …`).
- **No page prints an answer that part 2 or part 3 asks for.** Kanna's meter leaves out the solutions parts 2 and 3 ask
  about (`exploreSeries`; `kanna-table.test.ts`), and it opens on ediksýra, which part 1 works through.
  Nærmynd's two dilution scenes print the share dissociated and no pH: the pH of flússýra at 1,0 and
  0,010 M is what parts 2 and 3 ask for (`showsPH` in `naermynd-steps.tsx`). `Kannaðu sjálf/ur` still shows the pH of whatever the student
  sets there.
- **Part 1 says what its letters mean.** The ICE table's name, HA, A⁻, C, x, `≪` and `≈` are explained
  where they first stand; pKa has a box of its own; the step on the exact solution compares ediksýra at
  0,100 M with 0,0010 M, where the approximation is 0,03 out.
- **Part 2's last hint sets the numbers in,** so it is marked and the problem is not counted
  (`HintButton costs="arithmetic"`, the ruling of 2026-12-23). The placeholders and the lines for an
  unreadable entry no longer show a number that is an answer.
- **`−log`, not `−log₁₀`,** with one sentence on the third teaching page of Sýrur, basar og pH saying
  that log is `tugalogrinn`, the key on the calculator. Powers are written as powers (`10^−pH`), not
  `10 í veldinu −pH`.
- **`Prose`** prints a sentence with the number, its power of ten and its unit on one line, and a
  written root or fraction in braces unbroken. `proseText` is the same sentence without the marks.
- **Cl⁻ in the particle views is pale grey,** the colour of a meðjón in every game
  (`packages/shared/components/ParticleBeaker`), so pH Títrun and Stuðpúðasmíði have it too.

## Playing on a phone

**The answer fields keep the decimal keypad, and two keys make up what it lacks.** Part 2's first
step and part 3's Ka and Kb are answered in scientific notation — the placeholder and the hints
show `2,5e-4` and `2,5e-6`, which is what `parseStudentNumber` reads — but a phone's decimal
keypad has no `e`, and an iPhone's has no minus either. Without them the only route to part 3's Kb
(7,7 × 10⁻⁵, and 5,6 × 10⁻¹⁰ then) was typing the zeros. `ScientificKeys` puts an `e` key and a `−` key beside those
fields on touch screens only (`pointer-coarse:`), inserting at the caret without taking focus from
the field, so the keypad stays up. Desktop is unchanged. `phone-input.test.tsx` plays part 2's x and
part 3's Ka and Kb through the keys, and asserts that every scientific answer in the game can be
keyed with keypad characters plus those two.

**Each play loop fits a phone screen (vertical-scroll pass, 2026-09).** Scrolling and focus go
through the shared helpers in `@shared/utils` (`useScreenTop`, `useItemTop`, `revealSpan`,
`useCommitReveal`, `useArmedAfter`, `useArmedSince`); the game's own `src/utils/reveal.ts` is gone.

- Every screen opens at its heading, and back on the menu the next phase not yet done is on screen
  and focused. On a phone the menu shows its cards first, with the overview paragraph after
  them.
- Kanna: after each measurement the concentration buttons stay on screen with the table and the
  bar, and focus moves to the table (the button just pressed turns disabled). The third brings
  `Áfram` in with the table. The guess opens at its question, and the stage after it at what the
  Ka column means.
- Part 1: a new step opens at its top with focus on it. On a phone the six step buttons are one
  row from 360 px up, the current one named and the others numbered, each keeping its full name
  for a screen reader.
- Parts 2 and 3: the field and the `e`/`−` keys share a row on a portrait phone, with `Athuga`
  under them. After a check, as much as fits from the problem through `Reyna aftur`/`Næsta` is
  brought in, and focus moves to the verdict, never to the button. `Næsta` ignores a press within
  400 ms of appearing, and `Athuga` one within 400 ms of `Reyna aftur`, so a double tap cannot
  skip the verdict or spend the second try.
- A desktop window keeps what the old helper did there, at any width: feedback or a first table
  row that opened within 48 px of the bottom edge is brought in, and a part 1 step whose top went
  under the header comes back. `phone-scroll.test.tsx` holds both.

## Fixed 2026-10-23

From `docs/plans/2026-09-23-mobile-pass-decisions.md`:

- **105 (a) — the check sentence divides the x it prints.** Part 2's 5 % check printed
  `x = 1,14e-3 M úr 0,100 M lausn. Klofnunarhlutfallið er 1,13 %`, the exact root's α beside the
  approximate x, and part 3's klofnun explanation did the same (1,3 × 10⁻³ M, then 1,33 %). Both
  sentences now print x_approx / C (1,14 %, 1,34 %), the student's own check done the book's way;
  the bar, the 5 % verdict and the graded answer keep the exact α. Held by `wording.test.tsx`
  (`divides the x it prints in the check sentence …`) and `problems.test.ts` (`divides the x it
prints when it states the klofnunarhlutfall`).
- **106 (a) and (b)** — part 2, above. Held by `problems.test.ts`.
- **107 (a) — the menu no longer says pKa was met earlier.** pH Títrun and Stuðpúðar come after
  this game, so the overview then read `Í pH Títrun og Stuðpúðum færðu pKa gefinn upp í dæmum. Hér
kemur talan sjálf: …` (gone since the menus of 2026-12-26). Held by `wording.test.tsx` (`does not say pKa was met earlier …`).
- **108 — constants at the source's figures.** Part 2 printed `Ka = 1,80e-5`, part 1
  `x = 1,333e-3 M` and Kanna's table `4,90 × 10⁻¹⁰`. Ka is now `formatScientific` to Appendix D's
  two figures everywhere, as part 3 prints it; computed x to three, the figures part 2's x step grades
  to. The e-form stays only where it models what to type: the placeholder, the x part 2's feedback
  says to enter, and the x the 5 % check echoes back. Held by `wording.test.tsx` (`constants as
the source gives them`).

## Two practices for EFNA3JL05's tests (2027-01-01)

`Raðaðu sýrum eftir Ka` (`data/rodun.ts`) and `Frá pH til upphafsstyrks` (`data/upphafsstyrkur.ts`), counted,
with a second version on the next run. Every constant is Appendix D's.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: the pH of a weak acid in full, Ka and Kb from a measured pH, and a drawing of a strong and a weak acid.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Tests

They check the engine against literature values rather than against itself: the exact root
satisfies `x² + Ka·x − Ka·C = 0`; the approximation always overestimates `[H⁺]`;
`approximationValid` flips exactly at 5 %; `Ka·Kb = Kw` for every acid; `kaFromMeasuredPH`
round-trips; non-physical inputs throw rather than returning `NaN`; the quoted pH reproduces
pH Títrun's stored 2,87 and 11,13; every Apply problem accepts its own answer and rejects zero,
double, half and `NaN`; every number in student-facing text uses the Icelandic decimal comma; and
`chain-string.test.ts` asserts all eight Y3 games print the same `Námsleiðin` and that every game
the build script emits has an entry — which nothing enforced before.

`wording.test.tsx` holds the on-screen sentences to the numbers beside them. Each case was wrong
on screen until 2026-09-23: Part 2's pH misconception described the opposite mistake (a forgotten
minus gives a _negative_ number, and the slot now names it only when the answer is negative); part 2's
x misconception told every wrong answer, a merely rounded one included, that it had forgotten the
square root (it now names that only for Ka · C, and "C itself" only for C); part 2's check printed fenól's 0,0011 % as `0,00 %` above a bar saying 0,0011 %; part 1 called 2,87 and 2,88
"sama svar"; part 3 wrote `10⁻²·⁸⁷` with the multiplication dot as its decimal separator; four
strings put `nálgunin` in the nominative before `má nota`; Kanna called the most dilute solution
the weakest; the menu said vinegar is "örfá prósent" dissociated, where the engine gives under
one percent; part 3's klofnun misconception said 1,3 × 10⁻³ meant a forgotten ×100, which was true
only while that problem was fenól at 1,0 M (at 0,100 M, x · 100 is 0,13, not 1,33); and apply-ka's
explanation, shown to right and wrong answers alike, told every student what "your calculation"
gave.

The suite carries no count here: the two this file used to state had both gone stale.
