# Jafnvægisfastinn

**Status: complete and registered.** Four phases, 60 tests of its own, in `build-games.mjs`, on the
hub, and second in the Y3 `Námsleiðin` chain — after Gaslögmál and **before** Hliðrun jafnvægis.

The 26th game. It closes the gap `3-ar/leysnijafnvaegi` left behind as the largest one in Year 3:
`equilibrium-shifter` taught equilibrium with **no number anywhere**, so general Kc/Kp and ICE
tables were unbuilt.

## Where it sits, and why that is not a judgement call

The school's own chapter 13 runs in four sections:

| §                                  | Module        | Covered by                   |
| ---------------------------------- | ------------- | ---------------------------- |
| Efnajafnvægi                       | `ch13/m68797` | partly `equilibrium-shifter` |
| **Jafnvægisfastar**                | `ch13/m68798` | **this game**                |
| Tilfærsla jafnvægis (Le Châtelier) | `ch13/m68799` | `equilibrium-shifter`        |
| **Jafnvægisútreikningar**          | `ch13/m68801` | **this game**                |

So the book puts **K before Le Chatelier**, which settles the chain position without a teaching
ruling — the same way the ch. 4 / ch. 11 split settled Útfellingarhvörf against Lausnir's Rafkleyfi.
It also fixes something already shipping: `equilibrium-shifter`'s Q vs K panel argues in terms of a
constant the platform had never defined.

**One deliberate deviation, and it is Siggi's to reverse.** The book puts the ICE calculations
_after_ Le Chatelier, and this game carries them _before_, because splitting one chapter across
three chain nodes with the qualitative one wedged in the middle would fragment it worse than the
ordering costs. ICE needs K and nothing else, so nothing is taught out of dependency order.

## Where the constants came from — a different rule from Ka and Ksp

Siggi's 2026-09-19 ruling is that a constant with no Appendix D row does not ship, and it is what
`syrufastinn` and `leysnijafnvaegi` are held to. **There is no Appendix D table for Kc, in either
book**, and there is a reason: Ka and Ksp are quoted at one standard temperature, while a general
equilibrium constant only means anything beside the temperature it was measured at. Both books
therefore state Kc values inside worked examples.

So the rule here is the spirit rather than the letter: **every constant carries a citation to a
named place in the school's own ch. 13, and `sources.test.ts` fails on one that does not.** If Siggi
would rather supply a Kc table, `src/data/reactions.ts` is the file it replaces.

**Two constants carry no temperature, and that is not an omission to fill in.** The book introduces
the PCl₅ decomposition as holding "under certain conditions" and gives the HCN example as a bare Kc.
Writing a plausible 25 °C into either would put an unsourced number on screen invisibly. Instead
`canConvertToKp` returns false for them, so they never reach the Kc-to-Kp exercise at all — the
consequence is enforced rather than documented.

## ICE in partial pressures

**The four pressure problems run through the same screen as the six concentration ones, and that is
the teaching claim.** Nothing about the method changes when the units do — the engine never knew
what an amount was a measure of — so putting ICE in atm behind its own screen would present it as a
second technique to learn. Part 3 reads its unit and its constant's symbol off the problem and
labels the columns `(M)` or `(atm)` accordingly.

Three things _are_ genuinely different, and each of the four problems exists for one of them:

1. **The constant is a Kp the book states as a Kp.** Nothing is converted. `sources.test.ts`
   requires `basis: 'Kp'` on all four, and separately requires that a Kp-basis constant never reach
   the Kc→Kp exercise — converting a Kp would be arithmetic performed on an answer.
2. **A heterogeneous system loses its solid from K entirely.** NH₄Cl(s) ⇌ NH₃(g) + HCl(g) leaves two
   gases in a 1 : 1 ratio, so each settles at √Kp. **The solid gets no ICE row**, which is the
   textbook convention and is not cosmetic here: the extent is fixed by K, which ignores the solid,
   so a row for it prints an arbitrary number — and went negative when the flask was charged with
   less solid than the extent consumed.
3. **Total pressure is an observable.** Where Δn ≠ 0, `P_total(x) = P_total(0) + Δn·x` exactly, so a
   manometer reads the extent without a single partial pressure being measured;
   `extentFromTotalPressure` inverts it. Where Δn = 0 it reads **nothing at all**, however far the
   reaction has run — Cl₂ + Br₂ ⇌ 2BrCl is in the set for that alone, and the engine **refuses**
   rather than returning a number, because an extent taken from a measurement carrying none is
   invented. The screen says that a pressure gauge does not show whether that reaction runs.

**Read the book's BrCl exercise carefully before reusing it.** Its 0,115 and 0,450 atm are the
pressures _in the mixture_ — equilibrium values, not initial ones — so it is a missing-pressure
question and not an ICE at all. Solving it as an ICE from those two gives a different number
entirely. The shipped problem starts from different pressures for that reason, and the test checks
the book's own question against the K expression directly.

**And the book's H₂S answer is the approximation, not the root.** The exercise says in as many words
to assume the change is negligible, so its 0,0072 atm is the shortcut's number; the exact root is
0,007118, 1,2 % lower. Both round to 0,007 and the 5 % rule passes either way. The test compares
like with like rather than holding the exact root to a figure that was never the exact root — the
same care `3-ar/syrufastinn` needed over `√(Ka·C)` against the quadratic.

## Tengd jafnvægi — coupled equilibria

The book's three operations (`ch13/m68798`): reverse an equation and K becomes 1/K; multiply it
through by n and K becomes Kⁿ; add two equations and the K values multiply.

**None of the three is a new rule, and the box `Hvers vegna?` on the part 1 step shows why.** K is a ratio of
product terms over reactant terms, so swapping the sides inverts the ratio, multiplying the
coefficients raises every term to that power, and adding two equations multiplies the two ratios and
cancels whatever stands on both sides. One fact, three consequences — which is worth more to a
student than three formulas to memorise.

**No new constant was needed.** The three single-operation problems transform a constant the game
already sources, and a transformed K is derived rather than quoted. The two combination problems are
the book's own worked example and its check-your-learning; the worked example's givens were already
in `reactions.ts`, cited to this very passage, and only the cobalt pair is new.

**The route is found, not asserted.** A problem declares the equations the student is handed and the
equation asked about — the question, never the answer — and `findCoupledRoute` searches for the
operations that get from one to the other at module load. A problem whose target is unreachable
throws on import rather than shipping. `1-ar/nafnakerfid` shipped 33 compounds its own answer tray
could not spell, roughly six unanswerable questions per run, and the cure is the same: have the code
prove the route exists rather than have an author assert it.

**Stage one of the exercise is graded by doing it.** The operations a student picks are applied
through the same engine the data uses and the result compared with the target equation, rather than
checked against a stored list of correct choices. The composed equation is on screen the whole time,
so the student is building something and watching it change rather than guessing at a multiple
choice.

**`coupled-task.test.tsx` plays every problem through the real buttons**, and it is not ceremony:
the search allows factors up to six while the screen offers 1, 2 and 3, so a problem needing a
factor of four would be solvable in the data and unanswerable on the screen. The test reads the
offered factors off the card rather than assuming them, and was verified to fail — naming the
problem and the missing factor — when the buttons were cut to 1 and 2.

**Two refusals worth keeping.** A scale factor must be positive: zero deletes the equation and a
negative one is rule 1 in disguise, which would give one operation two spellings. And two constants
measured at different temperatures do not combine at all — K is a function of temperature, so their
product describes no single system, and `addReactions` returns no constant rather than a plausible
one. The cobalt problem is the case that makes this concrete: its target is the water-gas shift
written backwards, which this game also ships at 800 °C. 1/0,64 = 1,56 against 0,14 for the same
equation. Nothing is wrong — that is what "K depends on temperature" means, and the problem says so.

**Adding the cobalt pair changed an exercise nobody was looking at.** `KP_PROBLEMS` is a blanket
filter over every reaction that _can_ be converted, so both cobalt equilibria joined the Kc→Kp task
by default — and both have Δn = 0, taking it from three Δn = 0 cases in eight to five in ten. They
now carry `excludeFromKpExercise`, the same shape as `nafnakerfid`'s `excludeFromNameBuilder`, and
`sources.test.ts` now guards the Δn spread so the next reaction added does not do it silently.

## Why bisection, not algebra

`solveExtent` finds the root of Q(x) = K by bisection on the **extent of reaction**, rather than
special-casing the algebra. Q rises monotonically with extent — running forward drains the
denominator and builds the numerator — and it sweeps 0 to infinity across the feasible range, so
there is exactly one root and bisection always finds it.

The payoff is that stoichiometry stops mattering. N₂ + 3H₂ ⇌ 2NH₃ from 1,0 and 3,0 M is a **quartic**
by hand, though from that 1 : 3 mixture a square root of both sides brings it down to a quadratic,
which is what the screen says; here it is the same call as a 1:1 case, and a test checks the mass
balance across the table. Every textbook restricts its ICE problems to algebra a student can do; this one does not have
to, so part 3 can pose the reaction the chapter is actually about.

Heterogeneous reactions are **refused**, not approximated: a solid does not appear in K, so an ICE
row for one would change and never affect the answer — which is the misconception the topic exists
to remove.

## Agreement with the rest of the platform, asserted

- **HCN.** The book's algebra-simplifying example is HCN at Kc = 4,9 × 10⁻¹⁰, which is the same
  number as its sýrufasti, and `3-ar/syrufastinn` ships that from Brown Table D.1. The HCN problem
  in part 3 says that K for the dissociation of an acid is called sýrufasti, so a test holds the two
  files to it.
- **PbCl₂.** The book's first heterogeneous example is `PbCl₂(s) ⇌ Pb²⁺ + 2Cl⁻` with
  Kc = [Pb²⁺][Cl⁻]² — which _is_ a leysnimargfeldi. `3-ar/leysnijafnvaegi` ships that salt. Part 2's
  item on it says so, and points on to that game, which comes later in the course.
- **The five per cent rule.** Same threshold as `syrufastinn` and `leysnijafnvaegi`, which is also
  the book's. Three nodes in one chain with three thresholds would teach that the number is
  arbitrary.

## What building it turned up

- **`equilibrium-shifter`'s Q vs K panel was wrong about pressure**, and had been since it shipped.
  It said "Q eykst" for _any_ pressure increase. Compressing a mixture multiplies every
  concentration by the same factor f, so Q moves by f^Δn — for the Haber process (Δn = −2)
  compression makes Q **fall**, which is exactly why the equilibrium shifts right. Of the 21
  equilibria offering a pressure stress, **10 have Δn < 0 and 4 have Δn = 0, so the sentence was
  wrong on 14 of them** — and it contradicted the bars drawn directly above it, which take their
  widths from the shift direction and were right. Fixed, with
  `equilibrium-shifter/src/__tests__/qk-pressure.test.tsx` driving the real component; it fails
  4 of 5 against the old code.
- **The book has a rounding slip.** Its third water-gas experiment prints Q = 0,48 where the inputs
  give 0,4851, which is 0,49 to two figures. The conclusion (Q < K) is unaffected, but the game
  shows its own computed value, so a test records why the screen and the page differ in the last
  digit.
- **`hvarfkvóti` against `hvarfstuðull`**, and **`afurð` against `myndefni`** — see below.

## Terminology

Both corrections were already governed; nothing was newly ruled. They are in
`governed-terms.test.ts` now, which is what was missing.

| Concept           | Use            | Was                 | Evidence                                       |
| ----------------- | -------------- | ------------------- | ---------------------------------------------- |
| reaction quotient | `hvarfstuðull` | `hvarfkvóti`        | `ordabok.md` already said so; corpus 48 to 5   |
| product           | `myndefni`     | `afurð` at 68 sites | `ordabok.md` already said so; corpus 324 to 92 |

**`hvarfstuðull`:** the book uses it throughout its teaching sections and slips into `hvarfkvóti`
only in its Le Chatelier section — it disagrees with itself the way it does over `nettójónajafna`.
This does not conflict with the `sýrufasti` row's argument that a `-stuðull` names a coefficient
rather than a constant: Q is precisely the quantity that is _not_ constant, so the split is what
makes the pair legible.

**`myndefni` is the bigger change and it moves gender** — `afurð` is feminine, `myndefni` neuter —
so it was not a string swap. Three agreements moved with it: `hversu mikil afurð` → `hversu mikið
myndefni`, `Kerfið eyðir henni` → `Kerfið eyðir því`, `Afurð fjarlægð` → `Myndefni fjarlægt`. The
ban starts at a word boundary on purpose, so `lokaafurð` and `aukaafurð` still pass — the book uses
both, and reserves bare `afurð` for by-products and for produce in the everyday sense.

New in `ordabok.md`: `ICE table;ICE-tafla` (the book's own form, used verbatim),
`homogeneous equilibrium;einsleitt jafnvægi`, `heterogeneous equilibrium;misleitt jafnvægi`.

**Five more with the coupled-equilibria work, all taken from the textbook and none ruled on:**
`coupled equilibria;tengd jafnvægi`, `forward reaction;framhvarf`, `reverse reaction;bakhvarf`,
`reciprocal;umhverfa`, `overall equation;heildarjafna`.

| Concept            | Use                      | Evidence                                                                                           |
| ------------------ | ------------------------ | -------------------------------------------------------------------------------------------------- |
| coupled equilibria | `tengd jafnvægi`         | ch15's **glossary headword, with a definition**; the italicised defining use in both ch13 and ch15 |
| forward / reverse  | `framhvarf` / `bakhvarf` | the book's own glossary definitions in ch13/m68797, teaching prose across six chapters, 20 to 15   |
| reciprocal         | `umhverfa`               | the book's word in the sentence that states rule 1                                                 |

**`andhverfa` was the live defect here, and it is now banned.**
`equilibrium-shifter` said `bakhvarf` in `App.tsx` and `QKComparison.tsx` and `Andhverfa af …` in
`NumbersPanel.tsx`, so one game named the same thing two ways; two more occurrences sat in its
equilibria data, one of them carrying **English** (`Andhverfa Water Gas Shift hvarfsins`) in an
Icelandic string. All four are fixed. The ban is the whole word; `handhverfa` (enantiomer, ch19)
is excluded by the leading word boundary. It had a carve-out for Boyle's inverse proportion in
`3-ar/gas-law-challenge` until 2026-12-25, when that game took the book's `í öfugu hlutfalli`.

**Not settled, and deliberately left:** `umhverfa` has exactly **one** corpus hit, in rule 1's own
sentence. That is the book's word in the place that matters, and `andhverfa` is taken by the
reaction sense, so there is no competitor — but one hit is thin evidence and Siggi may want to look.

## On the shared design since 2026-12-22

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The section names are the game's own, as
Siggi ruled in November. What changed, and what to keep:

- **Every section opens with `SectionBar`** and has no game `Header`, which is on the menu only:
  Kanna (position = the page), part 1 (the step), parts 2 and 3 (the item) and Nærmynd (no
  position: it is one view driven by a slider).
- **Part 2 is one counted section of 25 items over its four tasks**, with one result, `N af 25 rétt`
  (26 until 2026-12-26, when the CS₂ item became part 1's worked example).
  The task chips are grey and open a task out of order. A task's last item reads `Næsta` and opens
  the next task not yet done; the last task left reads `Sjá niðurstöður`. On a small phone a task
  opens with its `Athuga` on screen, and the chips are a short scroll up where both do not fit.
- **Every part 2 item has the practice loop's second try.** A wrong first try gets a reason that does
  not give the answer, with `Reyna aftur` and `Næsta`; a right second try counts; a second wrong
  one prints `Rétt svar: …`. Multiple choice is a radio group checked with `Athuga`
  (`OptionList` in `components/practice.tsx`), with no green or red on the options.
- **The direction question fits its options (Siggi, 2026-12-24).** Part 2's Spá fyrir um stefnu
  offers three (forward, backward, at equilibrium) and asks `Í hvaða átt gengur hvarfið?`; `hvor`
  asks which of two, and it said `Hvora áttina` until then. Part 3's first step offers two and
  keeps `Hvora áttina gengur hvarfið?`. `answer-fields.test.tsx` holds both.
- **Enter does not spend the second try (2026-12-23).** `Reyna aftur` gives the two fields focus
  with the entry still in them. Enter in the number moves to the power of ten and Enter there
  sends the answer, so three quick presses of the key checked the unchanged entry again. Enter is
  now dropped for 400 ms after `Reyna aftur`, as a press on `Athuga` is (`useArmedSince`), for Kp,
  the constant of Tengd jafnvægi and part 3's x (`enter-after-retry.test.tsx`).
- **Tengd jafnvægi has two steps.** The equation must stand before the constant opens, so a wrong
  equation has `Reyna aftur` and no `Næsta`, and a second wrong one sets the operations for the
  student, after which the item does not count. The constant then takes the ordinary row. **This
  replaced decision 95's `Sýna svarið og halda áfram`**, which did the same thing on the first
  wrong try.
- **A part 3 item has three steps, each checked with `Athuga`:** the direction, x, and the five per
  cent rule. The direction and the rule have two options each, so neither has a second try: the
  other option would be the answer. x has one, on a row of `Reyna aftur` alone, since the rule
  needs x; a second wrong x prints it. Where the rule is skipped (no denominator, or a run
  backwards) x is the last step and takes the ordinary row. **An item counts only when every step
  was right**, and part 3 ends in `N af 11 rétt`. Decision 96's direction step was graded but both
  buttons moved on; now it is chosen, then checked.
- **One verdict panel at a time.** When a later step has been checked, the earlier step's reason
  stays as a plain blue line (`Detail`), so a screen never shows a green panel and a red one.
- **Where the direction's verdict stands depends on the layout** (`useColumns` in
  `components/practice.tsx`). In one column it stands between the problem and the table, so the
  table is right above the field for x and both are on screen with a keyboard up. In two columns
  (a phone on its side, and a laptop) the problem and the table are on the left and the step on the
  right, the verdict at its top. A reveal there measures from the step's own column: a span taken
  from the problem cut the verdict off. On a phone on its side `Næsta` stands directly under the
  last verdict, and the worked numbers below it.
- **Kanna ends in `Áfram`**, which opens part 1. On its last page a status line stands where the
  button will be until all four mixtures have been tried
  (`Prófaðu allar fjórar blöndurnar (2/4)`). **Part 1 ends in `Áfram` five times and then
  `Byrja`**, which opens part 2.
- **Nærmynd's play button is grey**: `Spila`, and `Stöðva` while it runs.
- **The menu shows each counted section's result**, `N af M rétt`, and keeps the best count. A
  section finished before this change shows `Lokið`, as do Kanna and part 1. A result is recorded
  when its screen opens; leaving before that records nothing. The storage key is unchanged.
- **The tests play through `src/__tests__/play.tsx`**: one helper per step of each task, so a test
  says what the student does. `aefa-result`, `beita-result` and `menu-results` hold the counts.
- **No recorded path reaches a result screen.** A browser test has 30 seconds, and 25 items do not
  fit in it; the shared `ResultScreen` is replayed in Gaslögmál's paths and counted in the unit
  tests here.
- **Part 1's loop in `e2e/mobile-game-screens.ts` names `main h1` as its prompt**, and the steps
  carry no `data-item-start`. The double-tap check compares the item before and after two presses
  on `Áfram`, so what identifies the item must be the same on every step; what it then holds is
  that the second step is still standing.

## Kanna: the constant is found, not given (2026-12-25)

Kanna used to open on Q and K already printed. It is now four pages, and K is named on the second,
once the student has found it:

1. **A prediction.** Two flasks with the same atoms, one filled with NO₂ and one with N₂O₄. They end
   alike, because the reaction runs both ways.
2. **The search.** Five flasks that end in five different mixtures, and five combinations of the two
   concentrations. One gives the same number in every flask, and `Áfram` comes with it.
3. **A prediction on another reaction,** H₂ + I₂ ⇌ 2HI: which of four fractions holds this time. It
   asks whether the coefficient became a power by chance or by rule.
4. **The four mixtures** of the water-gas reaction, which were the whole of Kanna before.

- **Exactly one combination on each page is constant,** held by `kanna.test.ts`. A power of a
  constant, or the fraction upside down, is constant too, so neither is offered.
- **The others miss by enough to see:** 2,9-fold for the plain fraction and up to 70-fold.
- **A student who works from the printed concentrations gets the printed constant.** They stand to
  four decimals for that reason; with three, some flasks give another second figure.
- **No constant is new.** Both come from `reactions.ts` with their citations, and every
  concentration from the shared solver.
- **The page parts are shared** with Leysnijafnvægi's Hvenær myndast botnfall?: `ExplorePage`,
  `ExploreOnward`, `useExploreOnward` and `Unbroken` in `packages/shared/components/Practice/`.
- **A product below the line now has brackets** wherever the game prints an expression:
  `Kc = [NH₃]² / ([N₂]·[H₂]³)`. It read `[NH₃]² / [N₂]·[H₂]³`, which says something else, and beside
  Kanna's own fractions the two forms would have disagreed. `kcExpression` and `kpExpression` in the
  shared engine do it, so parts 1 to 3 changed with it.
- **Fit, in CI's font:** at 360×640 and 390×664 every page opens with its button on screen. At
  375×548 the first prediction's `Sjá hvað gerist` is 70 px under. At 740×340 it is 254 px under
  and the second prediction's 175 px, while the search and the four mixtures are on screen. On a
  1366×768 laptop every page is whole.

## The clarity review (2026-12-26)

Every screen was read cold, every control pressed, and the pictures shown to two fresh readers, one
before the changes and one after. The questions and the shared rules are in
`docs/game-ux-standard.md`; the new wording is in `docs/REVIEW-QUEUE.md` C84.

- **ICE is taught before it is asked for.** Part 3 opened on an empty ICE table that no page had
  explained. Part 1 has a sixth page, `ICE-taflan`: what the three letters stand for, one table
  worked through to its numbers, and the five per cent rule with one example where x may be dropped
  and one where it may not. Its two reactions are not part 3's, and `ice-example.test.ts` holds that.
- **A constant is written one way.** The same K stood as `0,64`, `6,4 × 10⁻¹` and `6,40 × 10⁻¹` on
  neighbouring screens. `engine/written.ts` writes all of them now, plain from 0,01 up to 1000 and
  with a power of ten outside that, to the figures the book gives. An answer the fields take as
  a number and a power is printed both ways (`0,135 = 1,35 × 10⁻¹`).
- **Every printed line follows from the one above it on a calculator**, held by
  `worked-examples.test.tsx`, which reads the lines off the screens and works them out.
- **No text points back to a game the student has not reached.** Several said "as you saw in Hliðrun
  jafnvægis" or "from Leysnijafnvægi", which both come later. They point on now
  (`Um það er leikurinn Hliðrun jafnvægis`), and a test holds it.
- **The reasons in parts 2 and 3 explain the item**, where many commented on it
  (`Kennslubókardæmið.`, `Sama regla, meiri bókhald.`). One was false: the Haber problem was said to
  be out of reach of pen and paper, and a square root of both sides leaves a quadratic.
- **Kanna's third mixture is its own.** It was the book's second experiment, which parts 2 and 3 ask
  about, so the page gave their answer. The fourth was called `Tífalt þynnra` and is
  `Þynnri hvarfefni`, since it is ten times thinner than only one of the other three.
- **Nærmynd:** the graph's two lines take the colours of the flasks' headings, blue for the one that
  started with hvarfefni and green for myndefni; K is a dashed grey line; the expression for Q
  stands on the screen, which a student opens before any other; and the note says that the counts are
  rounded while Q is not, since 9 · 9 / (11 · 11) is 0,67 and the screen says 0,64.
- **`Kc = [Pb²⁺]·[Cl⁻]²`** where nothing is below the line. It read `… / 1`, beside a sentence that
  said there was no denominator. In the shared engine, so any game that prints one follows.

## Layout

```
packages/shared/engine/equilibrium.ts   the maths; no React, no Icelandic
                                        (shared with `3-ar/equilibrium-shifter`)
src/data/reactions.ts       24 reactions, every constant cited to a module
src/data/problems.ts        7 expression · 6 direction · 7 Kc→Kp · 7 ICE (M) · 4 ICE (atm)
src/data/coupled.ts         5 coupled: 3 single-rule, then the book's 2 combinations
src/data/ice-example.ts     part 1's two worked ICE examples, computed and written line by line
src/engine/written.ts       how a constant, a quotient and an answer are written, in one place
src/engine/naermynd.ts       Nærmynd's two flasks: path, counts and Q at each moment
src/engine/kanna.ts         Kanna's flasks, and what each combination gives in them
src/data/kanna.ts           Kanna's sentences, with the numbers put in from the engine
src/components/             NaermyndScreen, KannaScreen (with KannaViews and KannaMixtures),
                            SkiljaScreen, AefaScreen, BeitaScreen,
                            ScientificInput (the `× 10` answer row, with a ± sign button on touch),
                            practice (the option list, the verdict group, the blue line)
src/__tests__/              the tests, and play.tsx, the helpers they play through
```

## Phones

**The `±` button is what makes the answers typeable on an iPhone.** Every scientific-notation
answer — Kp, the coupled constant, every part 3 extent — is a number field and a power-of-ten field,
both on the decimal keypad, and on iOS that keypad has no minus key. Ten of the eleven part 3
extents and five of the eight Kp answers have a negative power, so without the button a student on
an iPhone could not type the power the field asks for — the only way round was to write the whole
plain decimal into the number field with a power of 0, which nothing on screen suggests.
It shows only on touch screens (`pointer-coarse`); a desktop keyboard has a minus key and the
desktop row is unchanged. `phone-play.test.tsx` plays an answer through it.

The rest is layout, each piece restoring the desktop look at `sm`: phase cards and boxes lose
padding below `sm`; Kanna's mixtures keep start and equilibrium side by side so a preset's result
lands in view; part 1 names only the current step in its progress chips (below `md`, so a phone
held sideways gets one row of chips rather than three); the ICE table's cells do not wrap (so
`0,5 − 2x` never splits) and drop to 13 px below 360 px; and, until the vertical-scroll pass
below replaced it, the game's own `revealTop` / `revealBottom` scrolled the next problem's start and
a checked answer's feedback into view when they were off screen.

**The vertical-scroll pass (2026-09)** put each play loop on one phone screen, with the shared
helpers in `@shared/utils` (`useScreenTop`, `revealSpan`, `focusTarget`, `useArmedAfter`); the
game's own `src/utils/reveal.ts` is gone. What it changed, all phone-only unless it says otherwise.
**The button names in this list are September's;** the section on the shared design above gives
the ones on screen since 2026-12-22, and the guarantees are the same:

- **Every screen swap opens at its heading**, and back on the menu the next phase not yet done is
  brought in and focused.
- **After every commit focus moves to the feedback, never to the next button, at every width**, and
  each next button — "Næsta", "Næsta dæmi", "Ljúka", "Áfram", "Sýna svarið og halda áfram" —
  ignores a press within 400 ms of appearing, so a double tap cannot skip what was just shown. The
  targets are marked `data-focus-target` and paint no ring. Part 1's "Næsta" and "Ljúka" are two
  keyed buttons now, and part 3's Já/Nei block and its feedback are two keyed elements.
- **Part 2's four tabs are a number strip on a phone**, as part 1's steps are; each tab keeps its label
  as its name. Tengd jafnvægi pins the target and the equation being built together under the
  header (`TaskStrip`, design P7) on a portrait phone, with the built equation moved up under the
  target there; a desktop window keeps it under the givens. The strip leaves once the equation
  matches — the constant is typed, and nothing is pinned over a keyboard — and then each given's
  buttons fold into one line naming what was chosen, and the number field is focused.
- **Part 3 opens each step with what it needs**: the table and Q-against-K with the field for x
  (focused), the value of x with the five per cent question, the verdict with "Næsta dæmi". On the
  SE (375 × 548) the problem above the table is one short scroll up. The table's headings are
  13 px on any phone and may wrap before their unit: held to one line they made the table wider
  than a 320–375 px screen, so it scrolled sideways inside its wrapper.
- Enter in the number field moves to the power of ten, and Enter there checks (`enterKeyHint`).
- On a phone held sideways, the reaction and the mixtures sit beside Kanna's result, each part 2
  problem beside its answer, and part 3's problem and table beside the step.

`phone-scroll.test.tsx` holds the game to this. A desktop window keeps exactly the scrolling it had
(`useCommitReveal`, `useItemStart` and `useRevealTopOnDesktop` in `@shared/utils`); what it gains is focus.

## Nærmynd: two routes to one equilibrium (2026-11-15)

A menu card right after Kanna, before the three parts, graded by nothing and never marked done, following the
particle-view template (`docs/particle-view-template.md`). The water-gas shift at 800 °C, K = 0,64,
runs in two flasks: one from 0,020 M CO and H₂O, one from 0,020 M CO₂ and H₂, at 20 particles per
0,020 M. A Spila button and a time slider move both; beside them Q is traced against time on a log
axis with K dashed, and under each flask an ICE table is read off its particles (Upphaf,
Breyting, Nú, which becomes Jafnvægi once the counts stop changing).

- **Where each flask ends is `solveExtent`'s root and nothing else.** Both flasks hold the same
  atoms, so both end at 11 CO, 11 H₂O, 9 CO₂ and 9 H₂, with Q = K.
- **How fast is not in the book.** The path is mass action with kf/kr = K (`K_FORWARD`), which
  settles on the same root, on a time axis with no units; the screen says so. A test holds the
  integrated end within 0,5 % of the root, and the last instant is the root itself.
- **At equilibrium the particles keep changing places**, one of each species going and another
  appearing every 1,8 s, so both reactions are seen to continue while the counts hold. With reduced
  motion nothing plays by itself and the particles do not fade.
- **It opens on one prediction (2026-12-23),** before the flasks (`docs/game-ux-standard.md`,
  Nærmynd): a closed flask at 800 °C holds only the products, CO₂ and H₂; what does it hold at
  equilibrium? The options are only CO₂ and H₂ as at the start, all four, and only CO and H₂O.
  A picture stands above the question since 2026-12-26 (`OpeningPicture.tsx`): the flask as it is
  filled, and the same flask at equilibrium with a question mark in it, which the outcome opens on
  11 CO, 11 H₂O, 9 CO₂ and 9 H₂. It is the shared `PredictionStep`, asked on every opening, never
  stored and never counted.
  `PREDICTION` is in `data/naermynd-prediction.ts`, a file of its own since this Nærmynd has no
  scenes file; its counts are `countsAt`'s (`docs/REVIEW-QUEUE.md` C55).
- **On a laptop the view is one screen (2026-12-24).** Its play button stood half under the fold
  of a 1366 by 768 laptop, with both tables and the text below it. Where `useIsWide` holds, the
  view is one block marked `data-scene`: the equation, then three columns (each flask over its own
  table, and the Q graph over the slider, the key and `Til baka í valmynd`), then the text and the
  note on the scale. The screen opens with that block at its top, which leaves the bar above the
  screen, so on a laptop the block carries its own way back; the thread that holds the standard
  agreed to that (2026-12-24). A phone and a tablet are unchanged. At 1280 by 593 in the wider
  font CI uses, the note on the scale ends at the fold, so the browser check holds every part a
  student works with to the screen and not that line.
- Tests: `naermynd.test.ts` (the path, Q monotone toward K from both sides, conservation, the shared
  end), `naermynd-screen.test.tsx` and `naermynd-laptop.test.tsx` (the laptop's one block); e2e
  paths `Nærmynd — upphaf` and `Nærmynd — jafnvægi`, and `e2e/naermynd-laptop.spec.ts`.

## Fixed 2026-11-14: the 1846 % line, and air as molarities

From the Year-3 development plan (`/mnt/project-files/3-ar-throun/`).

- **The backward part 3 problem skips the five per cent question.** Tilraun 2 runs backwards from
  a mixture holding every species, which is not the case the shortcut is taught for, and the
  engine gives it no approximate x. The screen still asked the question and then measured the
  change against the reactants, which a backward run forms: "Stærsta breytingin er 1846,06 % af
  upphafsstyrknum". It now goes from x to the verdict with the reason, as the problem with no
  denominator does. `largestRelativeChange` in the shared engine measures the species a run uses
  up, the products when it runs backwards (`equilibrium.test.ts`, `beita-direction.test.tsx`).
- **The nitric oxide problem says what its numbers are.** It starts N₂ at 0,781 M and O₂ at
  0,21 M and called them "hlutföll andrúmsloftsins", mole fractions written as molarities; air at
  2000 °C is far thinner. Δn = 0, so the fraction that becomes NO is the same either way, and the
  context now says so.

## The drawings (2026-12-26)

Shaded, as `docs/drawing-style.md` says. Nærmynd's two flasks and the opening card's are the shared
`GasBox`, their molecules balls in the colours of `data/naermynd-colors.ts`; Kanna's two flasks are
the shared `ConicalFlask`, with NO₂ as a brown tint as deep as its amount. The graph of Q keeps its
notation.

## Other numbers on each run (2027-01-01)

Hvert stefnir hvarfið?, the ICE tables of part 4 and the ones in pressures each have a second set of
amounts (`again` in `data/problems.ts`, `*_ROUNDS`), posed on `Æfa aftur`. Every direction is the
opposite of the first run's, and every 5 % verdict the same, so an item trains what it trained. The
Kc to Kp items, the coupled equilibria and the solid in the ICE set keep one version.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: what stands in the fraction, from a measurement to Kc and Kp, and which way a mixture goes.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **The ICE ordering above** — the book puts the calculations after Le Chatelier and this game puts
  them before. Reversible by splitting the game in two, if Siggi would rather follow the book.
- **No temperature dependence of K itself.** The game states each constant's temperature and never
  varies it. Van 't Hoff now exists, in `3-ar/equilibrium-shifter` and in the shared engine, so this
  is no longer a gap on the platform — but this game does not use it.

**Closed 2026-10-23** (mobile-pass decisions 95, 96, 97, 98 and 99):

- **The NH₄Cl problem no longer asks a 5 % question it has no answer to** (decision 97 (a), Siggi's
  ruling). Kp = P(NH₃)·P(HCl) has no denominator and both gases start at 0 atm, so the step asked
  whether x may be dropped from a denominator that does not exist and marked `Nei` wrong. Where no
  reactant is in K the step is skipped, and the verdict reads
  `Hér er enginn nefnari — x² = Kp er leyst nákvæmlega og engin nálgun þarf.`
  `beita-no-denominator.test.tsx` holds it, and holds any future such problem to the sentence.

- **Tengd jafnvægi's first stage has a way out** (decision 95). A wrong `Athuga jöfnuna` now
  offers `Sýna svarið og halda áfram`, as stage two and part 3 do. It sets the givens to the route
  the data found and opens the constant, so the student still computes K. `coupled-task.test.tsx`
  holds it.
- **Part 3's direction step is graded, and one problem runs backwards** (decision 96 (a) and (b)).
  The Q-against-K line opens with `Rétt.` or `Ekki rétt.`; both buttons still move on. The book's
  Tilraun 2 (`ch13/m68798`, the worked example on predicting the direction, which says it runs
  backwards) is now a concentration problem, served fifth: the water-gas mixture part 2's direction
  task serves second, with K at 800 °C as the game already cites it. On it the change column reads
  `+x` for the reactants and `−x` for the products, and x is asked for as a size, since the
  engine's extent is signed. `beita-direction.test.tsx` holds both.
- **The bromine expression's note** says what K is beside `Kc = [Br₂]` (decision 98):
  `Vökvinn dettur út og K er einfaldlega styrkur gufunnar — skrifað sem Kp er það gufunarþrýstingurinn.`
  The decision's wording said `gufuþrýstingurinn`; decision 18 ruled `gufunarþrýstingur`, which
  `governed-terms.test.ts` enforces, so that word follows the later ruling.
- **K and Q are neuter throughout** (decision 99, Siggi's ruling): `K örsmátt`, `K svo lítið`,
  `K stórt`, `Kp örsmátt` and `Stórt Kp` in `src/data/problems.ts`, `K er háð` in part 1 and
  `coupled.ts`, `K verður lítið`, `K er marklaust`, and `Kc og Kp … tengd` on the menu. A pass
  earlier the same day had made them masculine, on the recommendation, before the ruling.
  `k-gender.test.ts` holds it.
