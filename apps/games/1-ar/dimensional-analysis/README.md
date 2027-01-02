# Einingagreining

Chain position 1 of 10 in Year 1, ahead of Lotukerfið (the `Námsleiðin` string in `src/App.tsx`
underlines this node). The game teaches dimensional analysis: that a conversion factor is a fraction
equal to 1, that the unit to be removed goes in the denominator and cancels, how to chain factors,
and — in its practice Markverðir stafir — significant figures, which part 3 checks.

It is **not** `1-ar/einingakedjan` (Einingakeðjan, the last node of the same chain). The names differ
by four letters; the 2026-09-19 session record once confused them.

**Icelandic only since 2026-12-24** (Siggi's ruling for the nine games that had a language
switcher). The switcher, `useGameI18n`, `src/i18n.ts` and its English and Polish text are gone. The
menu's Icelandic is written in `App.tsx`. `icelandic-only.test.tsx` holds the menu to Icelandic
whatever `kvenno-language` holds in the browser, and `switcher-earns-its-place.test.ts` keeps the
switcher out.

## Structure

An opening, three numbered parts and six other sections, none gated (Siggi's ruling, 2026-08-29; `__tests__/no-level-gating.test.ts` scans the
source for any level being opened or locked). There is no timed mode.

| Part | Menu name                | What it asks                                                                                                                                                                                                    |
| ---- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Umreiknistuðlar          | 6 hands-on challenges, no arithmetic: equivalence (1000 mL = 1 L), building a factor, cancelling mL → L, factor orientation km → m, chains mg → kg and klst → s. Each waits until it is solved                  |
| 2    | Stuðlar í keðju          | All 13 problems of `data/problems.ts` in order (4 one-step, then medium and advanced of one or two steps): build the chain from shuffled factors and distractors, by drag or a button list, then type the value |
| –    | Markverðir stafir        | The four counting rules worked, then 6 counting items (buttons 1–5), 5 roundings typed as digits and an optional power of ten, and 5 arithmetic items (buttons 0–4) on the × and + rules                        |
| 3    | Lengri dæmi og villuleit | 8 items drawn from a pool of 27 (`utils/level3Run.ts`), each with an optional written explanation: 9 synthesis, 5 real-world, 4 error analysis, 3 derivation, 3 efficiency, 3 reverse                           |

**Grading.** Typed values are `type="text"` with `inputMode="decimal"` (`DECIMAL_INPUT_PROPS`) and
read with `parseStudentNumber`, re-exported from `src/utils/grading.ts`. Parts 2 and 3 grade on a
**1 % relative tolerance** (`RELATIVE_TOLERANCE` and `isAnswerCorrect` in `grading.ts`); part 3's
real-world items, all five of which set `requireInteger`, take the exact whole number. Part 2 grades
the chain as a multiset of factors, so the right factors in any order are right. Markverðir stafir's roundings
are graded exactly, never within a tolerance, and on value **and** figure count (`checkWritten` in
`Level0SigFigs.tsx`). Part 3's one scientific-notation item (L3-6, the speed of light) takes Markverðir stafir's
two-field row (`WrittenNumberRow`, read strictly by `readWritten`), not one text field.

**Ends and the menu.** Every counted section ends on the shared `ResultScreen` with `N af M rétt`
and the menu card keeps the best run (`recordCount` in `App.tsx`; a count out of another total is
not compared). Part 1 cannot end wrong and ends `Lokið`. Progress is under the localStorage key
`dimensional-analysis-progress` (`useGameProgress` in `App.tsx`): `completed` for part 1 and for
levels finished before counts were kept, whose cards read `Lokið`, `kvardarCompleted` for the
opening, and a `…Correct`/`…Total` pair for Markverðir stafir and parts 2 and 3, the three practices and the bench.

## Shorter, on the units of the course (2027-01-01)

Siggi's yes to shortening the game. Part 2 went from 17 problems to 10 and part 3 from 12 of 41 to
8 of 27; Hitastig went from eight items to six. The kitchen, sport and travel scenarios, in miles,
ounces and cups, are gone. In their place are nm, µm, µg, cm³ and g/cm³. Part 3 keeps the pharmacy
items and two on density, and all six kinds of item still come up in every run. Tveir kvarðar keeps
its inches, since the factor is what the student finds there. **Three everyday problems came back the
same evening** (Siggi: two or three, as the class sheet on einingagreining uses them): a price per kilo,
miles and pounds, all in part 2, which is 13 problems. History notes below give the counts
as they stood.

## The one interface (2026-12-22)

The whole game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The data, the engines and what counts as a
right value did not change, with the one exception named under part 3. What did:

- **The site header is on the menu only.** Every section opens with `SectionBar`, starts at the
  top of the page at any width, and ends on its own `ResultScreen`.
- **Every practice loop is `usePracticeRun`, `PracticeActions` and the shared `PracticeFrame`:**
  `Athuga`, and after a wrong first try `Reyna aftur` beside `Næsta`. A right second try counts. A
  first wrong verdict gives a reason and never the answer; a second prints `Rétt svar: …`.
- **Enter in a field waits 400 ms after `Reyna aftur`,** as `Athuga` does (Markverðir stafir's written number,
  part 2's answer, Hitastig). The field keeps the answer and gets focus back, so the second press
  of a double Enter would otherwise check it again and spend the second try
  (`enter-after-retry.test.tsx`, `phone-scroll.test.tsx`).
- **Markverðir stafir** is one counted run of 16 (6 counts, 5 roundings, 5 arithmetic items) after its
  teaching page. It was three parts with a `Svara` button and one try. A first wrong count is told
  which kind of digit to look at again; the rule it broke and the answer come with the second.
- **Part 1** keeps its six hands-on challenges, each solved before the next, so it ends `Lokið`.
  Its result screen lists what the level taught. Hints open with `Vísbending`.
- **Part 2** is a counted run of the 13 problems. The chain and the number stay on screen, locked,
  under the verdict. The second wrong try prints the chain: `Rétt svar: 500 mg × (1 g / 1000 mg) =
0,5 g.` The 80 % mastery sentence is gone.
- **Part 3** is a counted run of 8. The composite score (answer, method, explanation length,
  efficiency) and its mastery line are gone, and with them `scoreExplanation` and
  `calculateCompositeScore`: an item is right or it is not. **An efficiency item now counts only
  with the shortest path chosen and the right number**; before, the number alone carried most of
  the score. A reverse item, whose choice is between two routes, has one try. The worked solution
  opens once the answer is known.
- **Part 3's written explanation is optional** (Siggi, 2026-12-24). The box stays, `Athuga` needs
  only the answer, and Enter in the answer field checks it (it used to move to the box). Nothing
  reads the words and nothing is counted; the line under the box says so, and that the solution
  follows to compare with (`EXPLANATION_NOTE` in `Level3.tsx`). Every kind of item shows a worked
  solution after its last verdict: a reverse item, which had none, prints the factors of the route
  that works. One hint that printed the item's own division was reworded (L3-SPORT-1).
- **Hitastig and Hittni og nákvæmni** are counted runs of eight on the same parts.
- **Colours.** Orange is the next step, yellow is help, green and red are a verdict, blue is
  information. The game keeps its own code for a fraction, blue over green, in the factor blocks
  and the unit view, and part 1's challenge views keep their colours.
- **On a laptop** the prompt and the verdict are on the left and the control and the action row on
  the right, and every item fits a 1366 by 768 screen before it is answered. Part 2 is wider than
  the other sections there (`max-w-6xl`), its factors and its unit view are close-set
  (`UnitCancellationVisualizer`'s `dense`), and the chain's drop zone is as tall empty as filled.
  A part 3 efficiency item has its paths under the question, with each path's steps in a row.
  After `Athuga` the frame moves the page by the least that shows the verdict.

## Tveir kvarðar and Stærri eða minni tala? (2026-12-25)

The levels say that a conversion factor is a fraction equal to 1 and that the unit to be removed
stands below the line. Two sections come before that and beside it. Their choices, all of their
Icelandic and the hand checks are in `docs/REVIEW-QUEUE.md` C76.

**Tveir kvarðar** is the opening, first on the menu (`components/KvardarScreen.tsx`,
`KvardarViews.tsx`, `data/kvardar.ts`). Nothing is counted and it ends `Lokið`. Four pages:

1. a prediction: 250 mL of water read in dL, is the number larger or smaller;
2. four strips on a ruler with centimetres above and inches below. The student reads at least three
   and tries `cm − tommur`, `cm × tommur` and `cm / tommur`; only the last is the same number for
   all of them, and that number is the factor (`holds` in the data file decides);
3. a prediction: the length is multiplied by the factor, does the strip get longer. The units
   cancel in the sum shown after it;
4. a prediction on a thermometer with °C and K, where the **difference** is constant and the ratio
   is not, so there is no factor. A student who has just learnt to look for one meets the case
   where there is none, and `Hitastig` is named as its practice.

The factor is printed nowhere before the student has found it, in words or in a picture's label
(`kvardar.test.ts`, `kvardar-screen.test.tsx`).

**Stærri eða minni tala?** is a practice between parts 1 and 2 (`components/SizeFirst.tsx`,
`data/staerd.ts`): eight measurements and up to four answers each, of which one can be right. The
student says which **without working it out**, from two questions taught first: which unit is
larger, and by how much. It ends `N af 8 rétt`.

- The wrong answers are worked out from the factor, not stored: the factor the wrong way up, and a
  misremembered factor both ways. So the first verdict knows which question to ask again
  (`slipText`), and it never says whether the number grows.
- The options stand from the smallest to the largest. The right one is on every place across the
  run and nowhere in more than half of the items (`staerd.test.ts`).
- The hint is the two questions again. They do not leave only arithmetic, so the answer counts.
- In the last item cm³ and mL are one volume, so the number does not change.

## Mælitilraunin (2026-12-22)

The last card on the menu, badged `Tilraun`: a virtual version of the spring course's Tilraun 1,
Eðlismassi, to do before the lab (`components/Maelibekkur.tsx`, `MaelibekkurApparatus.tsx`,
`data/maelibekkur.ts`). It is the first screen built on the shared `LabBench` of
`docs/game-ux-standard.md`, and its two `Mæliblað` tables carry **the columns of the paper
worksheet**, in the worksheet's words.

Fourteen steps, twelve of them counted:

1. a prediction: read a cylinder from above, level or below (`PredictionStep`, not counted);
2. read the larger cylinder, which only counts with the eye level with the surface;
3. the smallest division and the uncertainty (± half of it) of the ruler, both cylinders and the
   balance, filling the worksheet's first table;
4. a prediction: does a balance that is not zeroed spoil a mass found by difference (not counted);
5. water, aluminium, copper and lead: three lab actions each (`LabAction`), then the mass, the
   volume and the density, graded on the value **and** on the figures the measurements allow
   (`gradeWritten`, with Markverðir stafir's `sigFigsAfterMultiply` and `decimalPlacesAfterAdd`);
6. the error of the aluminium result against the listed value, by the worksheet's formula;
7. two unit conversions from the worksheet's questions (g/cm³ to g/L and to kg/m³).

Every number shown is derived in `data/maelibekkur.ts` from the readings (`massOf`, `volumeOf`,
`densityOf`, `errorOf`); nothing is stored as an answer. A wrong first try gets a second, as in
every practice on the standard. The drawings take their scale lines from the same data
(`scaleLines`), so a picture cannot disagree with the division asked for. `maelibekkur-data.test.ts`
and `maelibekkur.test.tsx` hold it, the second by playing the bench through its buttons. The
readings are invented to be plausible and the wording is Claude's (`docs/REVIEW-QUEUE.md` C29).

**The menu is `MenuCard`s since the same day**, in the order Siggi approved on 2026-12-28: `Tveir
kvarðar` badged `Kanna`, part 1 and the practice `Stærri eða minni tala?`, part 2, the practices
`Hittni og nákvæmni` and `Markverðir stafir`, part 3, the practice `Hitastig`, then the bench. What a
measurement is worth, and how it is written, so comes before part 3, which calculates with measured
numbers and checks their figures. Markverðir stafir was `Stig 0` and stood before part 1, where nothing
uses it; the code and the saved progress still call it `level0`.

## Markverðir stafir

Added 2026-09-19 on Siggi's ruling that significant figures live **inside Einingagreining**, not in a
game of their own. The gap was specific: part 3 already showed a red panel for a wrong figure count
and `challenges.ts` asked for "3 markverðum stöfum", while nothing taught the rule. Levels 1 and 2
do not mention significant figures at all.

- **`utils/sigfigs.ts` works on the written string, never on a `number`.** `1200`, `1200,0` and
  `1,200 × 10³` are one quantity written to two, five and four figures; a float cannot tell them
  apart. `countSigFigs` throws on input that is not a number rather than returning 0.
- **Rule 4 follows the book since 2026-10-23 (decision 32 (b)).** A whole number's trailing zeros
  are ambiguous, settled by standard form and otherwise not counted, so a trailing comma changes
  nothing (`1200,` is two, `60,` one). The game used to count them after a comma. Count item c5 is
  now `4,500 × 10³`, the standard-form partner of c4's `4500`.
- **`roundToSigFigs` checks its own output and falls back to standard form.** 60,221 to two figures
  cannot be written plainly — `60` claims one — so r5's answer is `6,0 × 10¹`. A property test
  round-trips 455 cases (`sigfigs.test.ts`).
- **The answer is digits plus an optional power of ten** (`ScientificEntry`, the platform's
  two-field shape), with a `±` button on touch screens because an iPhone decimal keypad has no
  minus. The shipped grader read the printed `6,0 × 10¹` back through `parseStudentNumber`, got 6,
  and marked `6,0` right for sixty. `stig0-r5-play.test.tsx` plays the step to r5 to hold it.
- **Exact factors carry unlimited figures** and are passed to `sigFigsAfterMultiply` as `null`, so
  `2,50 g × (1000 mg / 1 g)` keeps three (item a3) — the reason this belongs in this game.
- **Every answer is derived from the engine, never typed** (`data/sigfig-items.ts`), and
  `sigfig-items.test.ts` re-derives each one, checks the button ranges, and rejects 0, double, half
  and nonsense on every rounding item.
- **Terms.** `staðalform` for scientific notation (decision 33, 2026-10-02); the game's two earlier
  coinages carry a `governed-terms.test.ts` row.

## What matters before touching it

**Parts 2 and 3 grade what the student actually writes.**

- **B13 and half of B9 (fixed 2026-08-26).** An absolute 0,01 tolerance let `0` pass on L2-7's
  0,005 kg, and `parseFloat` read `0,5` as 0. Both lived in one expression; `grading.ts` replaced it.
  `grading.test.ts` guards both.
- **B11 (fixed, confirmed by Siggi 2026-10-23, decision 126).** Position-by-position comparison
  marked a reordered right chain wrong (`usesRightFactors` in `Level2.tsx`). `level2-feedback.test.tsx`.
- **Part 3 counted the decimal comma as a digit** in its own second counter, so `0,125` was four
  figures. It now counts with `utils/sigfigs.ts`; `utils/scoring.ts` only re-exports it under the old
  name. `level3-grading.test.tsx` holds that, the two-field scientific item, what the submit button
  requires per type, and the shuffled choices.
- **The full stop as a thousands separator (decision 5 (b)+(d), 2026-10-02).** A lone `1.300` reads as
  1,3; Markverðir stafir and part 2, whose answers pass 1000, say so via `dotReadAsDecimalNote` (wording settled
  2026-10-23). `thousands-dot.test.tsx`.

**The part 3 data is checked against its own graders** (`challenge-data.test.ts`).

- **The speed of light (Phase 1, 2026-08-18).** L3-6 was keyed 1,08 × 10¹², a thousand times too
  high, and the wrong value leaked through the placeholder. `data-integrity.test.ts`. The old claim
  that L3-12 was unsatisfiable was retired in August by executing the grader; do not reinstate it.
- **L3-10 (2026-08-27).** It offered an inverted factor as a slow-but-valid path, and later marked
  two paths efficient. Efficient now means the minimum step count, as L3-3 already did.
- **B17 (2026-08-27).** Efficiency buttons printed `⚡ Skilvirkt` and the step count; the feedback
  settles it now. The reverse and efficiency choices are shuffled per item.
- **Precision the givens carry (decision 34, 2026-10-23).** L3-12 now gives `0,500 mól`; L3-COOK-2
  asks for no figure count. Each declared count must be writable and accepted.
- **Real-world items (2026-08-27)** were graded with `parseInt`, so `requireInteger` decided nothing, and their
  authored `explanation` was never rendered. `level3-realworld.test.tsx`.

**The February harvest, 2026-08-27.** 25 scenarios from `namsbokasafn-leikir` `dc5e614`, five each
in `eldhús`, `apótek`, `verkfræði`, `íþróttir` and `ferðalög`, took the pool from 16 to 41. Three
had significant-figure counts their own key could not have, one key was unreachable, and the
Icelandic needed rewriting. `HARVEST.md` is the record. A run seeds one item of each of the six
types and spreads settings (`level3-run.test.ts`); header, bar and mastery all count the run
(`level3-run-length.test.tsx`).

**No hint costs anything, and nothing says it does.** Level 3 advertised two different phantom
penalties, on the hint panel and on its button; neither was applied (fixed 2026-08-26).
`hint-cost.test.ts` scans the game's source for penalty wording. Part 3's running average in its
header, `Meðal: N%`, went with decision 1 (b)
(`no-running-score.test.tsx`). Decision 30 (b) took method credit away from explanation length;
since 2026-12-22 there is no method credit at all (`level3-loop.test.tsx`).

**Part 1 was rebuilt around its challenge components.** C5 and C6 share one component, which kept
C5's finished state; C1 and C2 looped on their success effect; timers marked the next challenge
solved (`level1-run.test.tsx`). The auto-hint counts wrong tries only (decision 24 (a),
`level1-auto-hint.test.tsx`); a block over itself reads `= 1` in red (decision 25 (a),
`level1-fraction-verdict.test.tsx`); chain factors are shuffled (`level1-option-order.test.tsx`).

**Part 2 has squared and cubed units (2026-11-15, year-1 plan item 14).** L2-16 (m² → cm²) and
L2-17 (m³ → cm³) follow book ch01/m68683: the factor is the length factor squared or cubed
(`10000 cm² / 1 m²`, `1000000 cm³ / 1 m³`). Each carries its own `distractors`, the unsquared
factor among them, which `generateDistractors` offers first, so the slip the problem is about is
always on the tray. Both are medium.

**Hitastig, a practice beside the levels (2026-11-15, year-1 plan item 14).** Converting between
°C, K and °F, from book ch01/m68683: twelve numbers the book itself converts or states, six per run: four between °C and K, one to °F and one from it
(`src/data/temperature.ts`, `src/components/Temperature.tsx`). Temperature is the chapter's one
conversion that is not a factor (°C and °F do not share a zero, y = mx + b), so it is not a chain
and not a level: the menu shows it as a dashed `Æfing` card, with the latest run as `N af M rétt`
under `temperatureCorrect`/`temperatureTotal` (the best run since 2026-12-22), and it marks nothing completed. Answers are derived,
graded within ±0,5 degree (so 273 for 273,15 passes), and each slip the equations invite (forgetting
the +32, dividing instead of multiplying, adding in the wrong order, subtracting 273,15 the wrong
way) is named by the number it gives (`wrongRoutes`). The worked steps show after a right answer or
a second wrong one. There is no third try.

**Hittni og nákvæmni, a second practice (2026-11-15, the rest of item 14).** Siggi's ruling: `hittni`
is accuracy (how close to the true value) and `nákvæmni` is precision (how close repeated
measurements are to one another), now in `ordabok.md`. Book ch01/m68690 uses other words in places
(`réttvísi`, `réttleiki`, and a glossary that gives `nákvæmni` the accuracy sense), which is why the
ruling was needed. Eight items, all the book's: archers W, X and Y, the three cough-syrup dispensers
and two end-of-section sets (`src/data/accuracy.ts`, `src/components/Accuracy.tsx`). A set's verdict
is derived from its mean against the true value and its spread against a stated limit, and the
feedback prints both. A first wrong answer is told what the two words mean and to look at both
again (`FIRST_WRONG`); until 2026-12-24 it named the half that was misjudged, which left one option
of four (Siggi's ruling that day).

**Part 2's chain is one chain.** Drag mode and the button list keep one record, a factor sent back
to the pool leaves the graded path, and the next problem starts clean in one render
(`level2-mode-switch`, `level2-return-to-pool`, `level2-next-problem`). The visualiser splits
compound units such as `km/klst` and cancels pair by pair (`unit-cancellation.test.tsx`).

**Every number on screen has a decimal comma.** part 1, the unit blocks, part 2's feedback and
part 3's cards print through `formatDecimal`, and part 3's prompts are written with commas. Factor
strings stay in the data as `1 míla / 1.609 km` (the data tests multiply them out) and are printed
through `withDecimalComma` in `Level3.tsx`.
`level1-decimal-comma`, `unit-block`, `level2-feedback` and `level3-decimal-comma` hold it.

**Terms.** `umreiknistuðull` since 2026-12-29 (Siggi, site text review; it was `umreikningsstuðull`
by decision 12 of 2026-10-03), `styttast út` since that decision, the strike-out
button removed by decision 29 (a), and the English `Factor-label aðferð` chip dropped (decision 26).
`challenges.ts` holds the one allowed U+200D, inside the cook emoji that opens L3-COOK-1's prompt
(`no-invisible-characters.test.ts`).

**`e2e/mobile-game-screens.ts` clicks this game by its visible labels**, so renaming a button or
heading means updating its paths in the same change.

## Layout

```
src/App.tsx                          menu, level routing, progress, Námsleiðin; the only t() calls
src/components/Level0SigFigs.tsx     Markverðir stafir; also exports checkWritten and WrittenNumberRow
src/components/Level1Conceptual.tsx  part 1, running the four challenge components
src/components/challenges/           Equivalence, FactorBuilding, Cancellation, Orientation;
                                     challengeData.ts holds the 6 challenges
src/components/Level2.tsx            part 2: chain builder, grading
src/components/Level3.tsx            part 3: run, per-type grading, worked solutions
src/components/Temperature.tsx, Accuracy.tsx   the two practices
src/components/Maelibekkur.tsx, MaelibekkurApparatus.tsx   the bench
src/components/UnitBlock.tsx         UnitBlock, ConversionFactorBlock, EquivalenceDisplay
src/components/UnitCancellationVisualizer.tsx  part 2's cancelling picture
src/components/BalanceScale.tsx, UnitTile.tsx  imported nowhere
src/data/sigfig-items.ts             Markverðir stafir rules and items, answers derived
src/data/problems.ts                 the 13 part 2 problems
src/data/challenges.ts               the 27-item part 3 pool
src/data/conversionFactors.ts        imported only by unitConversion.ts and the barrel
src/data/index.ts, utils/index.ts    barrels nothing imports
src/utils/sigfigs.ts                 counting, rounding, readWritten, toggleSign
src/utils/grading.ts                 1 % tolerance, applyFactorPath, the thousands-dot note
src/utils/level3Run.ts               drawing a run of 8
src/utils/scoring.ts                 the figure counter under its old name, nothing else
src/utils/unitConversion.ts          imported only by utils.test.ts
src/__tests__/                       41 test files; Markverðir stafir: sigfigs, sigfig-items, stig0-r5-play;
                                     part 1: level1-*; part 2: level2-*, unit-cancellation;
                                     part 3: level3-*, challenge-data, data-integrity;
                                     shared: grading, thousands-dot, hint-cost,
                                     no-level-gating, no-running-score, unit-block,
                                     answer-keyboard, phone-scroll, a11y, utils;
                                     next-guard-clock.ts is a helper, not a test
HARVEST.md                           the 2026-08-27 harvest; current, one line superseded
EVALUATION.md                        a pre-restructure design note; stale
```

Run the tests from the repo root (`pnpm exec vitest run apps/games/1-ar/dimensional-analysis`): the
render tests need the root config's DOM environment.

## Fixed 2026-11-15 — the year-1 audit (Phase 0 item 3)

- **Part 2's L2-13 asked for a second conversion it did not have** (`… og síðan aftur í mL með
öðru gildi`). It and L2-14 were also one-step problems in the advanced tier, easier than the
  medium ones before them. L2-13 is now kg → g → mg and L2-14 s → mín → klst.
- **L2-1 said the package showed a concentration (`styrk`) in g**; it shows the mass.
- **Markverðir stafir's rounding items r1, r4 and r5 blamed the instrument** for digits it displayed. An
  instrument that shows a digit measures it; the book's reason to round is a calculation
  (`m68690`), so each is now a calculated value limited by its least precise input.
- `level2-problem-wording.test.ts` holds all of it, and checks that every part 2 chain carries the
  start unit to the target unit.

## The drawings (2026-12-26)

The tools are shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling): the measuring cylinder, the
ruler, the glass and the thermometer with two scales. The scale lines still come from the tool's own
data. Every prediction card has a picture that stops where its question starts:

- **Tveir kvarðar** shows the glass with its mL scale alone, and the dL scale beside it once the
  student has said how it will read (`KvardarViews.tsx`). The strips are cut from coloured paper.
- **Mælitilraunin**'s card on the height of the eye (`SightPicture` in `MaelibekkurApparatus.tsx`)
  draws the line of sight from above and leaves open where it meets the scale; the outcome draws all
  three heights of the eye, each with its reading.

## The clarity review (2026-12-26)

Every screen was read by the five questions in `docs/game-ux-standard.md`; the new sentences are in
`docs/REVIEW-QUEUE.md` C84. What not to undo:

- **The balance in part 1** (`VolumeBalance.tsx`) goes down on the side of the fuller glass, and a
  step the glass has no room for is grey. It tipped towards the empty glass before.
  `volume-balance.test.tsx`.
- **A choice in part 3 has one right answer.** L3-1 and L3-3 had two. `challenge-data.test.ts`.
- **A chip in part 3 names one of the three kinds** the first page explains (`TYPE_LABELS`); the other
  problems carry none.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: a speed changed in two steps, a metal found from its density, and the mistake in someone else’s working.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **The drafted sentences and the choices made on the shared design** await Siggi:
  `docs/REVIEW-QUEUE.md` C34, Einingagreining.

**Closed.** Decisions 22 (part 2's prediction wording), 23 (part 1 reports completion), 27
(`Skipta í hnappalista` / `Skipta í keðjusmíð`), 28 (a wrong part 2 answer shows the right value)
and 31 (part 3's summary, then part 2's) are applied. REVIEW-QUEUE C2 item 2 kept drag as the part 2
default. HARVEST.md's line that significant figures are taught nowhere was overtaken by Markverðir stafir.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **Dead code.** `utils/unitConversion.ts` (from the removed prediction step) and `data/conversionFactors.ts` are
  reachable only through `utils/index.ts` and `data/index.ts`, which nothing imports.
- **Stale comments.** `utils/grading.ts` and `thousands-dot.test.tsx` still call
  `dotReadAsDecimalNote` a draft awaiting Siggi's wording, settled 2026-10-23;
  `no-running-score.test.tsx` says part 3's count waits on items 30 and 31, both applied;
  `utils/sigfigs.ts` cites `Level3.tsx:167-169` for the significant-figure check, now near `:303`;
  a comment in `challenges.ts` points to "the harvest note in the game's README", which is
  `HARVEST.md`.
- **Stale test scaffolding.** `a11y.test.tsx` mocks `useProgress`, `useAchievements` and two
  achievement components the game never imports; `utils.test.ts` names tests for keyword scoring
  that `scoreExplanation` does not do.
- **`EVALUATION.md` describes the game before the restructure**: a prediction step in Level 2, a
  15 % hint penalty, gating at five of six, and two terms since swept by decision 12.
