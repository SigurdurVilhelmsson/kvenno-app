# Stuðpúðasmíði

Chain position 5 in Year 3, between Sýrufastinn and pH Títrun, the order the course teaches in
since 2026-12-22 (the chain chip labels this node `Stuðpúðar`). The game teaches buffers through the Henderson–Hasselbalch equation,
pH = pKa + log([A⁻]/[HA]): first as a ratio you can see, then as masses to weigh out, then as
volumes to measure from stock solutions. The menu cites the Icelandic book, `Kafli 14 — Efnafræði 2e`.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing whatever about this game. Nothing was lost by replacing it.

## The shape

| Part | Menu label                        | What the student does                                        | Items |
| ---- | --------------------------------- | ------------------------------------------------------------ | ----- |
| 1    | `1. Hugmyndin`                    | Add and remove acid/base molecules until the pH is on target | 6     |
| 2    | `2. Henderson-Hasselbalch-jafnan` | Direction (more acid or more base?), then ratio, then masses | 5     |
| 3    | `3. Stuðpúði úr stofnlausnum`     | Ratio, then moles, then the volume of each stock solution    | 5     |

Part 1 is a page to try things on: nothing is typed, checked or counted. The way on opens when
[base]/[acid] is inside the task's `targetRatioMin`–`targetRatioMax` band, and the six bands all
contain `10^(pH − pKa)` for their own pKa. Parts 2 and 3 are the calculation, five puzzles of three
steps each, counted. Levels are not gated (the 2026-08-29 ruling); progress is kept under the
`buffer-recipe-creator-progress` key. How each screen works is under _On the shared design_ below.

## Nærmynd: a buffer beside water (2026-11-15)

The first card on the menu, before part 1, is the game's Explore phase: 50 mL of a buffer and 50 mL
of pure water side by side, with the same 1,0 M saltsýra (or natríumhýdroxíð) dripped into both.
Five scenes and a slider; nothing is graded or stored. It is built on the shared particle view
(`@shared/components/ParticleBeaker`, `docs/particle-view-template.md`), Nærmynd in `3-ar/ph-titration`
being the first consumer.

- **The buffer is problem 1 of `data/problems.ts`** (ediksýra at pH 4,74, 0,10 M), the mixture part 1
  opens on, and `engine/naermynd.ts` takes its amounts from `solveBuffer`.
- **The pH is exact**, from the charge balance of the whole solution (`pHAfter`), not from
  Henderson-Hasselbalch, which fails exactly where the scene is going: the buffer running out. The
  scenes print Henderson-Hasselbalch on the particle counts where it holds, and a test holds the two
  within 0,05 there.
- **Nothing is rounded or exaggerated**: 4 particles per mmól makes 10 CH₃COOH, 10 CH₃COO⁻ and
  10 Na⁺, and each particle of reagent 0,25 mL. The H⁺ and OH⁻ water and the buffer hold on their own
  are far below one particle and are not drawn, which the screen says.
- **Capacity is shown, not defined**: the buffer takes 2,5 mL of either reagent, a dashed line on the
  curve marks it, and scene 4 drips past it.

**It opens on one prediction (2026-12-23),** before any scene (`docs/game-ux-standard.md`,
Nærmynd): 1,5 mL of 1,0 M saltsýra is dripped into the buffer and pH only falls from 4,74 to 4,14,
so what became of the H⁺? The options are that they are still free, that asetat took them and
became ediksýra, and that ediksýra took them. **A picture stands above the question since
2026-12-26** (`OpeningPicture.tsx`, `docs/drawing-style.md`): the glass before the acid with its 10
CH₃COOH and 10 CH₃COO⁻, and the glass after it with a question mark, which opens on the outcome,
16 and 4 with no free H⁺. It is the shared `PredictionStep`,
asked on every opening, never stored and never counted. `PREDICTION` in
`data/naermynd-steps.tsx`; its numbers are the engine's. This game's App leaves focus to the
screen it opens, so the screen focuses the bar's title itself (`docs/REVIEW-QUEUE.md` C55).

**On a laptop a scene is one screen (2026-12-24),** on the pattern of pH Títrun's Nærmynd (its
README has the rules). The two glasses stand on the left, and under them the curve beside the
table of counts, which is open there with each particle's mark in its row; a phone keeps the fold
`Agnir í hvoru glasi`. The title, the slider of the last scene, the text and the step row stand on
the right, the row at the foot of a block as tall as the screen, which every step brings to the
top. Until then the row with `Áfram` ended under a 657 px window from the second scene on, and
the first `Áfram` moved the page.

Tests: `naermynd.test.ts` (the chemistry), `naermynd-screen.test.tsx` (every scene played, the
slider, no decimal point on screen) and `naermynd-laptop.test.tsx` (the laptop's one block);
`e2e/naermynd-laptop.spec.ts` measures it. Wording is drafted by Claude (`docs/REVIEW-QUEUE.md`
C23).

## Two practices beside the levels (2026-12-24)

Two cards marked `Æfing`, on one screen (`components/AefingScreen.tsx`), each one run of the shared
practice loop. The levels teach the ratio and the weighing out; these ask what the levels do not.

| Card                    | Stands             | Asks                                                                                                                                     | Ends          |
| ----------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `Er þetta stuðpúði?`    | before part 1      | eight glasses, each a buffer or not                                                                                                      | `N af 8 rétt` |
| `Stuðpúði eftir pöntun` | last, after part 3 | the pH after an addition (two), which of three buffers holds, and two orders filled in three steps each: the pair, the ratio, the recipe | `N af 9 rétt` |

- **`engine/blanda.ts` works out every reading** from the charge balance of the whole solution, so
  a glass with one form alone, or with no weak pair at all, has a pH as well. Nærmynd's `pHAfter`
  now uses the same balance. Whether a glass is a buffer follows from what is left in it once the
  strong acid or base has reacted (`isBuffer`), so no answer is written down beside the data.
- **`data/aefingar.ts` holds the items and every word.** An item is its givens; its answer, the
  values its usual slips make and the recipe that is printed after a second wrong try are derived
  from them. It throws on import if an addition would use up one of the forms, or if two of an
  order's three pairs would do.
- **A glass has two options, so one try,** and its test is shown with the verdict: the pH before,
  after 1,0 mmól of HCl and after 1,0 mmól of NaOH, beside water's. The second glass is saltsýra
  thinned to the first glass's pH. At 0,10 M the acid would hardly move in the test and would look
  like a buffer.
- **A recipe is tested, not compared.** Many recipes fill an order. `testRecipe` checks the
  starting pH, the change when the acid or base goes in, and the cap on the substances, on the
  readings as they are printed. A wrong recipe is told what its own test showed;
  `Rétt svar, til dæmis: …` prints a model one, which `modelRecipe` finds with room to spare.
- **They are no stig.** Each saves its best count under `results` (`sort`, `order`) and completes
  nothing, so `N af 3 stigum lokið` counts the three levels alone. `Endurstilla` clears them too,
  and the page returns to a practice's card while it has no count.

Tests: `blanda.test.ts`, `aefingar.test.ts`, `aefing-screen.test.tsx`, `aefing-menu.test.tsx`.
Wording and choices for Siggi: `docs/REVIEW-QUEUE.md` C66.

## Nothing in parts 2 or 3 is stored

`engine/buffer.ts` derives the ratio, the moles and the masses from each problem's pKa, target pH,
volume, total concentration and molar masses; `Level2.tsx:65` calls `solveBuffer` and grades against
it at the puzzle's `massTolerance` (±5 %).

Until 2026-09-19 those five numbers were typed into `data/problems.ts`, and 13 of the 29 real problems
then in the pool disagreed with themselves — a correct student was marked wrong on three of the
part 2 puzzles, and the explanation printed the false arithmetic back. The comment at the top of
`engine/buffer.ts` tells the story; the fields are gone from `types.ts` with a note saying why.
`1-ar/takmarkandi`'s README cites this defect as its reason for storing nothing.

**The `phAdjustment` branch is load-bearing.** Problem #25 weighs out _all_ the weak acid and adds
NaOH to make the conjugate base, so its acid mass is the total, not the acid fraction.
`buffer-engine.test.ts` pins both branches against hand-worked values. Note that no part 2 or 3
puzzle currently points at #25; the branch is guarded for the day one does.

**Part 3 followed on 2026-09-23.** It derived its ratio and moles but graded the volumes against
`correctAcidVolume` / `correctBaseVolume` typed into `data/level3-puzzles.ts`, and every hint was typed
by hand. The ammonium puzzle had been worked from pKa 9,25 and only its quoted pKa was moved to 9,26,
so its hints taught `10^(0,25) = 1,78` for a pH − pKa of 0,24, the worked solution printed
`0,0146 mol / 2 M = 7,1 mL` (the division gives 7,3), and 7,6 mL — 4 % from the true volume — was
marked wrong. `solveStockRecipe` in `engine/buffer.ts` now derives the volumes and water, the three
stored fields are gone, and `level3-puzzles.ts` builds its hints and explanations from the same
numbers the way `level2-puzzles.ts` does. The worked solution shows the `mol / M = L` step before
converting to mL. `second-try.test.tsx` plays every puzzle through the real component and checks
the printed working's arithmetic, `printed-answers.test.ts` works the first recipe by hand, and
`slips.test.ts` grades volumes just inside and just outside each puzzle's tolerance.

## Every pKa comes from Brown Appendix D

Siggi's 2026-09-19 ruling: Appendix D is authoritative, and a constant with no Appendix D row does
not ship. `appendix-d-conformance.test.ts` checks every numeric `pKa` field in the game against
`packages/shared/data/appendix-d.ts`, compared at the precision it is written to, with no exemption
list. Problem #30 (a hypothetical `Veikt sýra`, pKa 5.2) is the one value it skips.

- **Corrected that day:** bicarbonate 10.33 → 10.25, benzoic 4.19 → 4.20, citric 4.76 → 4.77,
  ammonium 9.25 → 9.26, formic 3.75 → 3.74. The test pins each and rejects the old value for the
  same acid.
- **TRIS was dropped**, which is why the problem ids skip 13 and 27 and why parts 2 and 3 each
  serve five puzzles, not six (their ids skip 4 and 3 respectively).

## No points, and hints are free (2026-10-03)

Siggi's rulings, mobile-pass decisions 1 (b) and 2 (b). All three levels used to pay 100 points times
the shared `HintSystem`'s tier multiplier, down to 40 with every tier open; the HintSystem showed the
shrinking award as "Stig: x / y", the verdict said "+40 stig", each level kept a running score in its
header (a "Stig" tile in part 1), and the menu showed "N stig" per level beside a Heildarstig total.
All of that is gone: the HintSystem is passed `showPointCost={false}` and no multiplier, and
`hint-cost.test.tsx` plays each level with and without every tier open and requires the same end and
no point on screen.

Until 2026-12-22 no level reported a count of right answers either: none could end on a wrong
answer, since Næsta waited for a right one, so each reported only that it was done. Parts 2 and 3
now count (see _On the shared design_), and part 1, which checks nothing, still ends `Lokið`.
Progress saved before 2026-10-03 carries `levelNScore` and `totalGamesPlayed`; both are ignored, and
a level finished before counts were saved shows `Lokið` on the menu (`level-result.test.tsx`).

## Terminology and name

The word is `stuðpúði` (masculine; compounds on `stuðpúða-`). The naturalised loanword this game
used to carry is banned by `governed-terms.test.ts`, and it survived in the browser-tab `<title>`
until 2026-09-19 because that scan did not read `.html`. Hub card, `<title>` and `gameTitle` now all
say `Stuðpúðasmíði`, held by `game-titles-agree.test.ts`.

The language switcher was stripped on 2026-09-19 (`switcher-earns-its-place.test.ts`); the game
renders hardcoded Icelandic. The unread `En` and `Pl` fields left the data files on 2026-12-27.

## Layout

```
src/App.tsx                               menu, progress (best count per level), chain chip
src/engine/buffer.ts                      solveBuffer, solveStockRecipe, bufferRange
src/engine/slips.ts                       the known mistakes of each step, and what a wrong verdict says
src/engine/naermynd.ts                     Nærmynd's chemistry: exact pH, particle counts
src/engine/blanda.ts                      the pH of any mixture, a buffer or not, an order's test
src/data/aefingar.ts                      the two practices: glasses, orders, slips, every word
src/components/AefingScreen.tsx           the two practices' screen
src/data/naermynd-steps.tsx                Nærmynd's five scenes
src/components/Naermynd.tsx, BufferCurve   Nærmynd's screen and its pH curve
src/types.ts                              BufferProblem (no stored answers)
src/data/problems.ts                      28 problems: the pool parts 2 and 3 draw from
src/data/level1-challenges.ts             6 ratio-band tasks
src/data/level2-puzzles.ts                5 puzzles; hints per step, their numbers derived from solveBuffer
src/data/level3-puzzles.ts                5 puzzles; stock concentrations authored, everything else derived
src/components/StepPractice.tsx           the stepped practice screen parts 2 and 3 share, and ProblemCard
src/components/LevelIntro.tsx             the teaching page parts 2 and 3 open on
src/engine/profun.ts                      the finished buffer's test: pH after an addition, and the capacity
src/engine/worked.ts                      the printed working: each line follows from the line above it
src/components/BufferTest.tsx             `Prófaðu stuðpúðann`, the panel in parts 1 to 3
src/components/                           Level1, Level2, Level3
src/__tests__/                            engine, data, text and played-through tests; play.tsx plays
                                          a level for them
LEVEL1_README.md, PROTOTYPE_SUMMARY.md,   historical notes from the Level 1 prototype;
TEST_LEVEL1.md, VISUAL_COMPARISON.md      they describe files and plans that no longer match
```

## Part 2's hints are derived, like its grading

**Fixed 2026-09-22.** The four hint tiers and the explanation were hand-typed and were not
re-derived when grading moved to `engine/buffer.ts` or when Appendix D moved ammonium to 9,26. On
three of the five puzzles a student who copied the revealed worked solution was marked wrong by
the level that had just revealed it — the formate puzzle (#19) gave ratio 1,78 and acid mass
2,58 g against a grader wanting 1,82 and 1,63 g, with the acid and base moles swapped. Now only
the prose is authored (`topicIs`, `noteIs`); every number comes from the `solveBuffer` the grader
calls. `step-hints.test.ts` reads the ratios and pKa back out of the text and puts them through
the level's own comparison (since 2026-12-22 the hints are per step and stop short of the step's
answer, and the worked solution is printed by the level itself once the answer is out). A puzzle pointing at a `phAdjustment` or `rangeQuestion`
problem throws on import, since the derived sentences describe mixing two salts.

The dead English and Polish copies of part 2's hints went with it — nothing in this game renders
them, and they carried the same wrong numbers. The stale **9,25** in part 1 challenge 6 and part 3
puzzle 5 hint text is corrected to 9,26 too, and `appendix-d-conformance.test.ts` now reads hint
and explanation text for superseded values, not only the numeric fields.

## Decimal comma, everywhere a student reads a number

**Fixed 2026-09-22.** Task text, hints, worked solutions and every number a component formatted
with `toFixed` printed a full stop, beside answer fields that teach the comma. Components now
format through `formatDecimal` from `@shared/utils` (the printing half of `parseStudentNumber`),
and the Icelandic and Polish data strings use the comma; English fields keep their full stop.
`decimal-comma.test.ts` fails on a decimal point in any Icelandic data string and on any
`toFixed` in a component.

## Fixed 2026-09-23, beside the mobile pass

Each has a test that fails against the version before it.

- **Part 1 counted a challenge every time it was checked.** Six taps on "Athuga stuðpúða" finished the
  level from challenge 1 with 600 points. Part 1 has had no check and no count since 2026-12-22;
  `level1-explore.test.tsx` holds that the tap that reaches a target cannot also press `Áfram`.
- **Part 1's last challenge was never seen.** Completion swapped to the menu on the last correct check.
  The level now ends on the shared result screen, like parts 2 and 3.
- **Part 1's live readouts disagreed with its check.** The pH bar said "Fullkomið!" inside ±0,1 pH
  while the check graded the ratio band (5 : 6 on challenge 1 read "Fullkomið!", then "Næstum rétt");
  with one component removed the pH fell back to pKa; and the "Algeng villa" box compared the ratio
  with 1 rather than the challenge's band, so on challenge 2 it told a student with too little base
  that there was too much.
- **Parts 2 and 3 awarded a puzzle twice on a quick double tap**, because an answered step stays live
  while it fades out. Each check now ignores a tap after its step is over (`second-try.test.tsx`).
- **The addition simulator's chemistry.** Water given 0,01 M strong acid read pH 5 (it divided an
  M amount by 1000); the comparison measured the buffer's ΔpH from 7, so an acetate buffer that moved
  0,18 read 2,44 — more than the water — under "Stuðpúðinn verndar pH"; adding base also took the
  amount off the acid total, so neutralisation was counted twice; and the comparison stayed empty until
  something was added. Its "Stuðpúðinn verndar pH" tip now appears
  only when the water's change really is the larger one, so additions that cancel make no claim.
- **Answer placeholders were answers.** `t.d. 1.58` was part 2 puzzle 1's ratio, and part 3's
  `t.d. 1.58`, `0.0039`, `0.0061`, `7.76` and `12.24` were its puzzle 1's ratio, moles and volumes —
  with a full stop. They are format-only now (`0,00`), and `rendered-text.test.tsx` checks every
  placeholder against every answer and every printed string for a decimal point.
- **Text:** the raw pKa `4.74`, the `+0.01 M` buttons, the English gloss in "Stuðpúðageta", the
  missing `en` in part 2's direction feedback, `Stuðpúðargeta`, `mólarmassa`, `samoki basinn`,
  "í jafnvægi (1:1)" for equal amounts, `meira sýra en basi`, and split compounds
  (`icelandic-text.test.ts`). The problem contexts parts 2 and 3 print above a task spelt the
  phosphate and acetate buffers with an accent the rest of the game (and the textbook) does not use,
  and two of them were not Icelandic sentences: a non-word for "acidic" and a non-word "side acid"
  region. All eight contexts in `problems.ts` that carried one of these are corrected, including the
  four no puzzle currently shows. The contrast of the flask comparison panel, whose grey text sat at about
  1,6 : 1 on a see-through background, is fixed by making the panel opaque.

## Fixed 2026-11-14: weighing out a gas, and two contexts

From the Year-3 development plan (`/mnt/project-files/3-ar-throun/`).

- **Part 2 no longer asks for a mass of ammonia.** Its third puzzle (problem 17) wanted grams of
  NH₃ to weigh out, a gas. It is now the carbonate buffer (problem 12, NaHCO₃ and Na₂CO₃ at
  pH 9,80), whose two salts are solids; `weighable.test.ts`. Part 3 keeps the ammonium buffer,
  made from stock solutions by volume.
- **Problem 11's context** said phosphate is the blood's second buffer after bicarbonate and in
  the next sentence that it keeps the pH inside cells. Phosphate is the main buffer inside cells;
  in blood, bicarbonate and the proteins matter more. It says so now, in all three languages.
- **Problem 12's context** described swimming pools at pH 7,2–7,8 beside a buffer made at 9,80.
  It now describes the buffer it is.

## Fixed 2026-10-23, mobile-pass decisions 117–119

- **The ammonium buffer keeps the `-m` of `ammóníum`** (decision 117 (a)): `ammóníumstuðpúði` at
  all nine sites in the data, as every `ammóníum-` word in the textbook writes it (57 hits, no
  `ammóníu-` stem) and as this game's own `ammóníumklóríð` already did. A platform row in
  `governed-terms.test.ts` (`buffer / ammonium buffer`) bans the form without it.
- **The simulator past buffer capacity** (decision 118 (a), the textbook treatment). A used-up
  component was floored at 0,001 M, so the pH stalled near pKa ± 2 while the water kept falling.
  Past exhaustion the pH now comes from the excess strong acid or base, or from the weak acid or
  base left where that sets more H⁺ or OH⁻ (at the point one runs out); while both remain it is
  Henderson–Hasselbalch, held between those two limits. The curve's marker stops at the edge of
  the plot. `profun.test.ts` checks 2,87 at exhaustion, 1,30 and 1,00 past it,
  12,70 on the base side, and a pH that falls at every step.
- **Part 2's flask comparison says what was added** (decision 119): a caption, "Eftir að 0,01 mól
  af sterkri sýru er bætt við 1 L", read from the panel's own props. Since 2026-12-27 the student adds
  it in `BufferTest`, whose line says what has gone in.

## On the shared design (2026-12-22)

The game follows `docs/game-ux-standard.md`, and `ux-standard.test.ts` holds it there. The level
names are its own (Siggi's November ruling). What that changed:

- **Menu.** The site header is on the menu only. Parts 2 and 3 show their best count as
  `N af 5 rétt`; part 1 shows `Lokið`, as does a level finished before counts were saved.
- **Every section** opens with the shared `SectionBar`: `← Til baka`, the level's name and the
  position (`2/5`).
- **Part 1 is a page to try things on.** Grey buttons add and remove molecules, the pH and the
  ratio are read live, and a blue line where `Áfram` stands says which way the pH lies from the
  target. `Áfram` opens once the mixture is on target, with what that shows. There is no
  `Athuga`, no hint and no verdict, and after the six tasks the result screen says `Lokið`. Each
  task opens off its target (`startMixture`, five of each wherever that is not the answer), so
  there is always something to change. The level used to grade the ratio with `Athuga stuðpúða`,
  show the target band, and carry tiered hints; the hint fields are gone from the data.
- **Parts 2 and 3 open on a teaching page** ending `Byrja` (part 2 had none), then run five puzzles
  on `usePracticeRun`, ending in the shared result screen. Both use `StepPractice`:
  - A puzzle is three steps, each worked from the one before. The first two have to stand before
    the next opens: a wrong answer has `Reyna aftur` and no `Næsta`, and a second wrong answer
    prints the step's answer with its working and opens the next step.
  - The last step has the loop's own row: `Reyna aftur` and `Næsta` after a wrong first try,
    `Rétt svar: …` with the whole working after a second.
  - **A puzzle counts when every step was right before its answer was printed**, on a first or a
    second try. A right last step worked from a printed answer says that the puzzle does not count.
  - Only the step just checked shows a verdict panel. A step that stands stays as one blue line
    with its value, above the step that uses it.
  - `Vísbending` opens the step's hints one at a time. They cost nothing and never give the step's
    answer (`step-hints.test.ts`); the old fourth tier, the worked solution, is printed by the level
    once the answer is out.
  - A step that asks which of three (higher, equal, lower) is the shared `OptionList`
    (2026-12-23), the option look of every aligned game. On a phone the row is 4 px shorter; a
    laptop's has not moved. The words are centred by a class on the label itself: one handed to
    the option through `optionClassName` loses to the shared part's own left alignment, which
    comes later in the stylesheet (`second-try.test.tsx` holds it).
- **A first wrong verdict never gives the answer.** It names the mistake where the numbers typed
  are ones a known mistake makes (`engine/slips.ts`: the ratio upside down, the difference instead
  of the power, e for 10, moles for grams, the two fields swapped, an even split, litres for
  millilitres, multiplying by the stock concentration), and otherwise says which number is too
  high or too low. `slips.test.ts` holds that each slip is itself graded wrong, matches only its
  own mistake, and that no first verdict contains the answer.
- **An entry that is not a positive number** is asked for again in a line under the fields and
  uses no try. Placeholders and that line's examples are never an answer
  (`rendered-text.test.tsx`).
- **Nærmynd** has the bar with the scene's position, grey chips, grey `Fyrra skref` and `Spila`
  (the scene's drip again; the label lost its `aftur`, a word the standard keeps for `Æfa aftur`),
  orange `Áfram`, and `Til baka í valmynd` on the last scene.
- **Colour.** Green and red are the verdict's alone. The buffer's readings are violet and the
  water's sky blue, on every screen of the game. The weak acid is blue and its base green, as
  everywhere (since 2026-12-27; they were amber and indigo in part 1).
- **On a laptop** part 1 has the molecules beside the buttons, and parts 2 and 3 put the problem and
  the steps that stand beside the step being worked, so the verdict and its buttons are on screen
  at 1366 by 657. **On a phone** a step with two fields has them side by side, each under its
  label, and the method box is set close, so the numbers a step is typed from stay above a
  keyboard (360 by 640, in the local font and CI's). On the smallest phone (375 by 548) the first
  puzzle moves just far enough to show `Athuga`, and part 1 brings `Áfram` into view when the
  target is reached, as it does on a phone on its side.

Tests: `second-try.test.tsx` (the loop, the count, the teaching pages), `slips.test.ts`,
`step-hints.test.ts`, `printed-answers.test.ts`, `level1-explore.test.tsx`, `hint-cost.test.tsx`,
`level-result.test.tsx` (the menu), `screen-focus.test.tsx`, `rendered-text.test.tsx`. Wording
and choices for Siggi: `docs/REVIEW-QUEUE.md` C33.

## The drawings (2026-12-26)

Shaded, as every drawing in the games (`docs/drawing-style.md`). The two flasks that compared the
buffer with water went on 2026-12-27, when `BufferTest` took their place (below).

## The clarity review (2026-12-26)

Siggi asked of every game whether its text and pictures explain themselves, whether there is room for
misunderstanding, and whether the same thing means the same everywhere. `docs/game-ux-standard.md` has
the five questions; the new sentences are in `docs/REVIEW-QUEUE.md` C84. What changed here:

- **Two panels became one, `Prófaðu stuðpúðann`** (`BufferTest.tsx`, `engine/profun.ts`). One drew the
  capacity curve under the title `β (stuðpúðageta) vs pH`, without a unit, and hid the comparison with
  water behind a button. The other set two flasks under every question of part 2, beside a buffer the
  student had not worked out yet. The one panel has buttons for a strong acid and a strong base, the pH
  of the buffer and of water before and after, what is left of each form, and the capacity curve with
  its axis named and its height said in words. **It opens only once the buffer is made:** when the
  target is reached in part 1, and after a puzzle's last step in parts 2 and 3 (`second-try.test.tsx`).
  It stands at one place in the tree at every width, so what was added survives a turned phone.
- **The amounts are one number on every line.** The buttons add moles to 1 L, the bars show the moles
  left and the curve counts mmól in 1 L, so the parts can be checked against each other
  (`profun.test.ts`, `buffer-test.test.tsx`).
- **Every printed sum follows on a calculator from the line above it** (`engine/worked.ts`,
  `worked-lines.test.tsx`). The moles were carried on with more digits than the line showed.
- **Powers are printed as powers.** The hints and the working said `10^(pH − pKa)`. The shared `Powers`
  (`packages/shared/components/Practice/Powers.tsx`) raises the exponent, and a screen reader hears it
  in words.
- **The hints stop before the student's own numbers** (`step-hints.test.ts`). Some had set the item's own numbers into the formula, which by the standard keeps a right answer from counting. The first hint of
  each step says instead what `[Basi]/[Sýra]` counts, or how `10ˣ` is found on a calculator.
- **`stofnlausn sýrunnar`** for the coinage `sýrubirgð`. Part 3's card on the menu and its teaching page say what a stofnlausn is.
- **Part 1 says what a ball is:** 0,01 mól in 1 L. The acid is blue and the base green there and in
  every other section. The three reminders under the task are the shared `Mundu` box.
- **Contexts that said nothing are gone** (`Lítillega súr asetatstuðpúði`, or that a buffer was for a
  research laboratory). Each puzzle's line tells between which pH values that buffer is useful.
- **The curve in Nærmynd has a key,** and a change of reagent starts two fresh glasses: they were
  reset with every particle glowing as though it had just reacted.
- **A recipe's test says whose recipe it is** (`Þín uppskrift prófuð`, or `Uppskriftin í svarinu
prófuð` after a second wrong try, when the model's readings are shown).

Two fresh readers, given the pictures alone, looked at the game before and after. Every control was
pressed, and each changes something a student can see.

## Other numbers on each run (2027-01-01)

Parts 2 and 3 and Stuðpúði eftir pöntun pose a second set on `Æfa aftur` (`LEVEL2_ROUNDS`,
`LEVEL3_ROUNDS`, `ORDER_ROUNDS`). The problems behind it are numbers 31 to 37 in `data/problems.ts`:
the first ones' buffers, with their pKa and their sentence, at another pH and in another amount.
Part 1, Er þetta stuðpúði? and the three buffers A, B and C keep one version.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: which mixtures are buffers and why, the salt a buffer needs, and a buffer that takes up base.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **On the smallest phone after a printed answer** the next step's `Athuga` is under the screen:
  the page stops at the printed working, which is read first.
