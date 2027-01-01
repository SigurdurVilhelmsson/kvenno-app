# Reynsluformúlur

**Status: complete and registered.** Four phases, tests of its own, in `build-games.mjs`, on the
hub, and in the Y1 `Námsleiðin` chain. On the platform's one interface since 2026-12-22
(`docs/game-ux-standard.md`); see "One interface" below.

Phase 5 of the games roadmap, first of the four confirmed curriculum gaps to be built after
Sýrufastinn closed Ka/Kb. Empirical formula was **absent from all three years** — confirmed
independently by the February review and again by `apps/games/1-ar/CURRICULUM_REVIEW.md:125`.

## What it teaches

Percent composition in, formula out — the four columns every textbook prints:

| Dálkur    | What happens                                     |
| --------- | ------------------------------------------------ |
| Massi     | take a 100 g sample, so each percentage is grams |
| Mól       | divide by the element's molar mass               |
| Hlutfall  | divide every mole count by the smallest          |
| Lágstafur | multiply up until every number is whole          |

Then the second half: empirical formula plus a measured molar mass gives the molecular formula.

**The last column is the whole difficulty**, and the February review named the exact failure —
_"Students frequently round 1.5 to 2"_ (`docs/FEBRUARY-DECISIONS-RECOVERED.md:372`). 1,5 is not a
rounding error, it is a halving: the answer is to double everything. Five of the ten compounds
need a multiplier, and part 1 teaches the method on Járn(III)oxíð precisely because its ratios come
out 1 : 1,5. Teaching it on a compound where every ratio is already whole would hide the only hard
part.

## Kanna opens on a crucible (2026-12-25)

Kanna was one page, `Massi er ekki fjöldi`: a list of compounds with the share of the mass and the
number of atoms. It showed that the two differ and took both as given. Four pages now stand before
it, so a student first sees where such numbers come from. Nothing is counted, and it ends `Lokið`.

1. **A prediction:** magnesium ribbon burns to a white powder in a crucible. Does the crucible weigh
   less, the same or more afterwards? The book asks this too (`ch01/m68667`).
2. **`Er allt magnesíumið brunnið?`** The student heats and weighs again, and decides when to stop.
   The lid hides what is left, so only a mass that no longer changes can tell. Stopping while it
   still rises gets a question back, not a verdict, also after the third heating, when all of it has
   burnt but one weighing cannot show that. Then two subtractions give the mass of each element.
3. **A prediction** on a strip twice as long. The wrong answers are the same mass of oxygen and the
   same difference in mass. A third strip and the column `Súrefni á hvert g af Mg` follow, 0,66 g
   for all three, and the name `lögmálið um föst massahlutföll` (`ch02/m68685`).
4. **A prediction** on the number of atoms in a powder that is 60 % magnesium. The bar is then cut
   into ten atoms of each, and the student's own two masses become 0,0100 mól and 0,0100 mól.

Then the page with the compounds, as it was (`CompoundsPage.tsx`).

`src/data/deigla.ts` holds the numbers. The crucible (31,482 g), the strip (0,243 g) and how much
burns in each heating (70 %, 94 %, all of it) are invented; every other number is worked out from
the atomic masses, and the formula comes from the function part 2 uses. Two things are simpler than in
a lab: magnesium also takes up a little nitrogen, which a real run drives off with water, and here
nothing is lost as smoke. Neither is said on screen.

The buttons under the weighings are lab actions. `Hita aftur` is `aria-disabled` after five
heatings, not `disabled`, so the keyboard keeps its place.

## One interface (2026-12-22)

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. What that changed:

- **Menu.** Four `MenuCard`s, one sentence, `Af hverju reynsluformúlur?`, the chain line, the
  chapter line and `Fleiri viðfangsefni`. Three blocks left it: the overview paragraph, the "Þú lærir"
  list and the "Lykilskref" box. The box's `n` line is on the page part 3 opens with. The site
  header shows on the menu only; a section screen has its `SectionBar` and nothing above it.
- **Kanna and part 1 are teaching pages.** Kanna ends in `Áfram`. In part 1 `Áfram` opens the next
  column and `Byrja` opens part 2. "Fyrri súla" is gone: the line said about each opened column stays
  in a list beside the table, so there is nothing to go back for.
- **Part 2 is one counted run of 13 compounds**: the three of prósentusamsetning, then the ten
  reynsluformúlur, ending in `N af M rétt`. It was two screens, each with its own buttons. Every
  column is a step committed with `Athuga`:
  - a column that is not the last must be right before the next opens, so a wrong one has
    `Reyna aftur` and no `Næsta`; a right one opens the next at once, under a line that says so
    (`Dálkurinn Mól er réttur.`). The line stays while that column is open, checked or not: taking it
    away at `Athuga` moved the fields under the student's finger, which the phone check for a
    double tap caught;
  - the last column ends the compound as every practice item ends: `Rétt!` or `Rangt`, one second
    try, then the answer and `Næsta`;
  - the two tiers of decisions item 46 (b) are kept: a first wrong try marks the wrong fields and
    gives the column's hint, a second prints `rétt: x` beside them. A typed number cannot be found by
    trying, so a column that must be right prints its values too, which the standard now says.
  - a compound counts when no column had its values printed. "Beint í reynsluformúluna" still skips
    the first three; they are then not counted, out of 13.
- **Part 3 is one counted run of 4**, the molecular formulas. The three combustion analyses are
  Ítarefni (2026-12-31, below), on `useRunWithExtras` and `PracticeActions`. A wrong first try says what went wrong and
  does not give the answer; the working comes with a right answer and after a second wrong one. It
  opens on a short teaching page, since levels are not gated and part 3 can be opened first: how `n`
  is found. What a combustion analysis measures has a page of its own, which the Ítarefni open on.
- **One frame for both** (`PracticeFrame`, in `packages/shared/components/Practice/` since
  Útfellingarhvörf became its second user): prompt, control, verdict, action row. On a laptop the
  prompt is on the left with the verdict under it and the control and action row on the right, so
  every verdict and its buttons show at 1366 by 768 and `Næsta` is where `Athuga` was. On a phone on
  its side the verdict opens across both columns.
- **Results are counted.** The menu cards show `N af M rétt` for parts 2 and 3 (the best run),
  `Lokið` for Kanna and part 1 and for a save made before counts were kept.

A double tap on `Reyna aftur` used to be able to check the same wrong numbers a second time, since
`Athuga` takes its place with the fields still filled; both screens guard `Athuga` for 400 ms after
it (`phone-reveal.test.tsx`).

The Icelandic written for this is Claude's draft and waits on a teacher's read
(`docs/REVIEW-QUEUE.md` C34).

## Percent composition first, and the book's own examples (2026-11-15)

Siggi's ruling on the year-1 plan (decision 3): percent composition is drilled here, as the first
part of part 2, because that is the book's order. `ch03/m68702` opens with it and then turns it round
to find a formula. It asks two columns, filled one at a time like the empirical table: the grams
of each element in one mole, then each as a percent of the molar mass. Its three compounds are the
book's: ammonia (82,24 % N), iron(III) oxide (69,9 % Fe) and aspirin (C₉H₈O₄), and like everything
else here they are written as formulas, with every number derived (`src/data/percent.ts`). It is
not gated: "Beint í reynsluformúluna" goes straight to the table.

The same pass added the book's other worked examples where the game lacked them: koldíoxíð in part 2,
díklórheptaoxíð as a problem given in **grams** (5,31 g Cl and 8,40 g O, which gives Cl₂O₇ after a
×2; Siggi confirmed the name), and nikótín in part 3. A grams problem skips the sum-to-100 check
(`deriveEmpirical(…, { grams: true })`) and says "sýni sem inniheldur" instead of a percentage.

## Brunagreining in part 3 (2026-11-15)

Siggi's Phase 4 ruling on the year-1 plan: combustion analysis (book ch04/m68716) goes here, as
part 3's second part, after the molecular formulas. The masses of CO₂ and H₂O give the masses of C
and H, and the rest is the table part 2 drilled. The book's three problems: pólýetýlen (CH₂),
pólýstýren (CH) and naftalen, where only CO₂ is given, hydrogen is the sample's mass less the
carbon's, and the molar mass makes C₅H₄ into C₁₀H₈ (`src/data/combustion.ts`). The student writes
the formula as two counts; the grader names three slips (forgetting the two H per water, giving
the empirical formula where the molecular one is asked, swapping the counts), and the worked steps
show after a right answer or a second wrong one (`beitaItems.ts`).

**Ítarefni since 2026-12-31** (Siggi: "Mark the three as ítarefni"), since EFNA2MH03 does not teach
it. Part 3 ends `N af 4 rétt` over the molecular formulas and the result offers the three, with
their teaching page first, marked and never counted. Nothing before the result mentions them. A count
saved over the old seven gives way to the next run (`bestCorrect`). The card keeps its name,
`3. Sameindaformúla og bruni`. `beita-extras.test.tsx` holds it.

## Where the content came from, and what was wrong with it

Harvested from `hlutfallsgreining` in the frozen `namsbokasafn-leikir`. The roadmap's instruction
was literally **"fix three data defects before porting anything"**, and
`ORPHANED_GAMES_ASSESSMENT.md:338` named them. All three were re-verified by arithmetic before
anything was ported — two of Phase 3's four harvest rows had turned out to have false premises — and
this time the assessment was right on all three:

| Item    | What was wrong                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `l2-1`  | Labelled hydrogen peroxide, carried **water's** percentages (11,19 / 88,81 → H₂O). Its key `HO` was right; the percentages were not. |
| `l2-5`  | N 35,00 / H 5,04 / O 59,96 reduce to **N₂H₄O₃**; the stored key said `NH₂O₃` — the 1,5-rounded-to-2 mistake frozen into the answer.  |
| `l2-10` | Mg 28,83 / P 22,04 / O 49,13 reduce to 1,667 : 1 : 4,316. The stored `Mg₃(PO₄)₂` was unreachable.                                    |

`l2-2` and `l2-8` were byte-identical, labelled easy and hard. One of them is here.

**One correction to the assessment.** It says `l2-10`'s percentages "reduce to no whole-number
formula at all". They do reduce: ×3 gives 5 : 3 : 12,95, within 0,4 % of Mg₅P₃O₁₃. The arithmetic
works and the chemistry does not, which an engine that only knows arithmetic cannot tell apart — so
`MAX_SUBSCRIPT` is what rejects it, not the tolerance. The assessment's conclusion was right either
way.

## Why the data cannot carry that class of defect again

**Compounds are written as formulas, never as percentages.** A formula is a fact about a compound; a
percentage is an arithmetic result. `percentComposition` derives the percentages and
`deriveEmpirical` derives the key back from them, both at module load. So:

- a percentage cannot be mistyped, because nobody types one — that is `l2-1` and `l2-10` made
  impossible rather than fixed;
- a key cannot disagree with its own question, because there is no stored key — that is `l2-5`.

`problems.test.ts` re-derives all of it independently, and asserts the general property behind
`l2-5`: **no answer may be the 1,5-rounded-up formula.** It reproduces the wrong answer explicitly
and checks we do not ship it.

## The answer leak, and why this is a rebuild rather than a port

`ORPHANED_GAMES_ASSESSMENT.md:334` is blunt about the old game: **"Level 3's scaffold _is_ the
answer leak, so removing it deletes the level's only support."** It rendered
`({empiricalFormula}) × {multiplier} = {molecularFormula}` below a still-live input; 18 of its 30
items exposed the answer before commit, and submit-garbage-then-copy was the highest-scoring
strategy.

The fix the assessment proposed (`:544`) is what part 2 is: the step table **inverted into a live table
the student fills column by column**. Nothing is shown before it is earned, a column unlocks only
when the previous one is right, and the feedback names the column that went wrong rather than only
the formula.

## Guards on the data

- **`deriveEmpirical` throws** rather than returning a formula it cannot justify: fewer than two
  elements, percentages that do not sum to 100, no whole-number reduction up to ×6, or subscripts
  past 12.
- **The atomic masses come from `@shared/data/elements`**, which `src/data/elements.ts` re-exports
  under its old name. It used to be a second copy; `problems.test.ts` still compares `molmassi`'s
  array against it and fails on disagreement. Two copies of the same numbers is how B4 happened.
- **The Y1 chain test lives in `1-ar/einingakedjan/src/__tests__/chain-string.test.ts`**, not here,
  and was extended to nine games by this change. Worth knowing: CLAUDE.md said that test "does not
  exist yet" while it did, so a duplicate was written here before the full suite pointed at the
  original. Deleted. Its whitespace handling models how JSX renders the markup rather than merely
  collapsing it, which is load-bearing — a rewrap can delete a space the chain needs.

## Other numbers on each run (2027-01-01)

Parts 2 and 3, the Ítarefni problems too, have a second version that comes on the next run, so a second run does not test
memory. Each is written out in the data and held by the same tests as the first. The rule is in
`docs/game-ux-standard.md`, under Leystu á blaði.

## Layout

The code and the saved progress call the three parts `skilja`, `aefa` and `beita`: until 2026-12-28 the
cards said Skilja, Æfa and Beita.

```
src/engine/empirical.ts       the four columns; no React, no Icelandic
src/data/elements.ts          atomic masses, re-exported from @shared/data/elements
src/data/problems.ts          compounds as formulas; percentages and keys derived
src/data/percent.ts           percent composition, the book's three compounds
src/data/deigla.ts            the crucible: weighings, strips and Kanna's three predictions
src/data/combustion.ts        combustion analysis, the book's three hydrocarbons
src/components/               KannaScreen, SkiljaScreen, AefaScreen, BeitaScreen
src/components/DeiglaViews    the crucible on its balance, the strips and the powder as a bar
src/components/CompoundsPage  Kanna's last page, the list of compounds
src/components/aefaItems.ts   part 2's 13 tables as data: columns, prompts, hints, what was found
src/components/beitaItems.ts  part 3's 4 problems and 3 Ítarefni, how each is judged and what its feedback says
src/components/MolarMasses    the molar masses a problem is worked out from
src/components/FormulaFields  the C and H count fields of a combustion answer
src/__tests__/play.ts         how the tests play parts 2 and 3, through the fields and buttons
src/__tests__/clarity         what the clarity review found, held in place
```

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). Kanna's first four
pages show the crucible: open with the magnesium strip in it and its lid beside it, and with the lid on once it
has been heated (`DeiglaViews.tsx`). The lid hides what is left unburnt, which is what the page is
about. The strips' table and the mass bar keep a question mark until the student has said.

## The clarity review (2026-12-26)

The review of all games (`docs/REVIEW-QUEUE.md` C84) read every screen as a student who meets
empirical formulas here for the first time. `clarity.test.tsx` holds what it found:

- The word `reynsluformúla` was explained nowhere. It is now, on the menu, in Kanna and in part 1.
- Part 1's first column holds grams and was headed `Prósenta`. It is `Massi`, and the arithmetic of
  each column stands under its line (on a phone only the newest column's).
- parts 2 and 3 divided by molar masses the screen did not give. `MolarMasses` lists them, from the
  shared table the answers are worked out with.
- Part 2's numbers had no headings, and a table's column was a `súla`; the other games say `dálkur`.
- **The worked combustion analyses follow on a calculator.** They were printed from unrounded values, so
  0,000164 / 0,000165 stood as 0,996. `combustionSteps` now works each line out from the numbers it
  has printed, three significant figures each, trailing zeros kept.
- A compound's sentence no longer speaks of the method before it is taught. `Compound.found` is said
  under part 2's answer where the sentence for Kanna would not do, and `Compound.written` is the
  formula as people write it (`NH₄NO₃`), which a test holds to the counts.
- FeO₂ was called a compound that does not exist. It does, at very high pressure, so the text says
  that it is the wrong formula for rust.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: mass percentages from a formula, a molecular formula from percentages, and a slip to find. Nothing is counted, so it ends
`Lokið`. The screen is shared (`@shared/components/PaperTasks`). Every number is worked out from the
ones printed before it, and none comes from a class test. `paper-tasks.test.tsx` plays the section
and works out every sum again.

## Open

- Nothing is open in the game itself. Percent composition is drilled in part 2 and combustion
  analysis in part 3 (both 2026-11-15, above); this list named both as missing until 2026-12-22.
- **A phone on its side** shows a first wrong try with its buttons on one screen; the answer after a
  second wrong try is longer, and `Næsta` is then a short scroll below it.

The paragraphs below record earlier fixes. The labels they quote (`Næsta súla`, `Áfram í Skilja`,
`Lágstafasúlan`, the "Lykilskref" box) were the game's own until 2026-12-22.

Fixed 2026-09-23, each held by `feedback-text.test.tsx`: Part 3's "Þitt n gaf …" line called the
right formula wrong for a fractional n (1,5 on HO rounded back to H₂O₂ at the measured mass) and now
appears only for a whole n; Kanna named one element as having "the most atoms" in H₂O₂ and NaCl,
where the counts tie; and part 2's verdict built its column compounds by pasting `súlan` onto the
label, which got the genitive of `vísitala` and `hlutfall` wrong. The same line in part 3 also no
longer names a formula for an n too large to write (`1e21` printed H₁₂₁O₁₂₁). And "Áfram í Skilja"
and "Áfram í Æfa" now open the phase they name instead of the menu, as `1-ar/utfellingarhvorf`'s do;
held by `phase-flow.test.tsx`.

Fixed 2026-10-23, each held by `subscript-word.test.tsx`: the subscript column is `Lágstafur`, the
textbook's word (`ch03/m68702`, the empirical-formula module), not `Vísitala` (decisions item 13,
option a) — in part 1, part 2, the menu, the `Lágstafur fyrir …` aria-labels and the path in
`e2e/mobile-game-screens.ts`. The noun moved from feminine to masculine, so part 2's verdict says
`Lágstafasúlan` and its hint `Lágstafirnir eru hlutföllin sjálf`. And the menu's "Lykilskref" box no
longer uses `n` for two quantities (item 47, option a): the moles line reads `mól = massi / mólmassi`,
leaving `n` to the molecular multiplier, as part 3 uses it.

## On a phone

Built for 360 × 740 first; from `sm` up every screen keeps its desktop layout. The vertical-scroll
pass (`docs/plans/2026-09-23-vertical-scroll-design.md` §4) then fitted each play loop to one screen
at 360 × 640 and 390 × 664, with every change behind `phone:` or `phone-land:`:

- **The menu shows all four cards on the first screen.** Back from a phase, the next one not yet
  done is focused, and on a phone brought into view.
- **Kanna's crucible pages show their button on arrival** at 360 × 640, 390 × 664, 375 × 548 and
  1366 × 657. On a phone on its side the first prediction needs a scroll of about 165 px and the
  other two about 80 and 50 px.
- **Kanna: choosing a compound shows the list, the table and its sentence together**, so the next
  compound is a tap away with no scroll. On the SE only the table and the sentence fit, and the
  list's first rows are one scroll up. On a phone on its side the table and the sentence sit side
  by side under the list. Focus moves to the sentence, so a screen reader hears the finding.
- **Kanna's mass bar sits under the percentage below `sm`**, and in that half-width column on its
  side. Beside it, the atom-count column — the one the screen is about — was pushed out of a
  clipping box and never seen on a phone.
- **Part 1's table scrolls sideways from the fourth column at 360 px** (the third at 320 px). Five
  numeric columns do not fit a phone, and no narrower wording exists. The element column is pinned
  while it scrolls, and `Áfram` scrolls the table to the column it just added, so the new column is
  on screen with the element it belongs to. On a phone the page shows the heading, the table, the
  lines about its columns and any note down to the button; focus moves to the newest line. The
  heading stands over the table, under the sentence that says what was measured, so that it is
  still on screen from the third column on. Part 1 keeps one column on its side: in a half-width
  column the table would scroll sideways as it does in portrait.
- **Part 2 keeps one column per step**, the model the design holds the other games to. On a phone on
  its side the compound sits beside the fields, and the verdict opens across both.
- **After a check, focus goes to the verdict, never to the button that follows it**; when a right
  column opens the next one, to the new step. That button is a new element, not `Athuga`
  relabelled, and `Næsta`, `Reyna aftur`, `Áfram`, `Byrja` and the `Athuga` that follows
  `Reyna aftur` ignore a press within 400 ms of appearing, so a double tap cannot skip what the
  check just said. `Reyna aftur` puts focus back in the first field that was wrong.
- **Enter answers**: in part 3's field, and in part 2's last field (the fields before it move on to the
  next). The phone keyboard's key reads "next" or "done" to match. Within 400 ms of `Reyna aftur`
  Enter checks nothing, as `Athuga` does: the fields keep their answers and focus is back in one,
  so the second press of a double Enter would otherwise spend the second try
  (`enter-after-retry.test.tsx`, `phone-reveal.test.tsx`).
- **Scrolling goes through `@shared/utils`.** The game's own `src/utils/reveal.ts` is gone. A
  desktop window keeps exactly what it did — the same trigger and the same landing, at any width —
  through `revealOnDesktop` in `@shared/utils`, which only decides and leaves the scrolling to the shared
  helpers. `phone-reveal.test.tsx` holds both.
