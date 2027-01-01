# Gaslögmál

Chain position 1 in Year 3, before Jafnvægisfastinn. The game teaches the ideal gas law
`PV = nRT` (R = 0,08206 L·atm/(mol·K)) and the special cases that fall out of it when one or more
variables are held constant: Boyle, Charles, Gay-Lussac, the combined gas law and Avogadro.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing whatever about this game. Nothing was lost by replacing it.

## Structure

The menu has Kanna, Nærmynd, the three parts below, `4. Gasblöndur og efnahvörf`, the two labs and
Keppnishamur, with the law and its history in a box ("Hvað segir PV = nRT?") under the cards.
Everything a student is told about progress counts the four parts (`2 af 4 hlutum lokið`). Æfingahamur plays
the chosen level as a round, every question once in a random order (`getPracticeDeck` in
`src/data/questions.ts`); Keppnishamur draws each question at random, with replacement
(`getRandomQuestionForLevel`). Levels are not gated.

| Part | Name                           | Laws                       | Questions | Law-selection step |
| ---- | ------------------------------ | -------------------------- | --------- | ------------------ |
| 1    | `Kjörgaslögmálið`              | `ideal` only               | 13        | skipped            |
| 2    | `Boyle, Charles og Gay-Lussac` | Boyle, Charles, Gay-Lussac | 6         | yes, in practice   |
| 3    | `Fleiri lögmál`                | combined gas law, Avogadro | 4         | yes, in practice   |

Before this, every question was drawn at random from all six laws, which the Y3 review cycle rated
a P3 failure. The iteration-5 restructure split them by law into the three curriculum-ordered levels
above (`LEVEL_LAWS`, `src/data/questions.ts`).

- **Æfingahamur** — no timer, unlimited hints, a "Sýna lausn" panel, and no points or streak. On
  Levels 2 and 3 the student first picks which law applies ("Skref 1 af 2: Hvaða lögmál á við?"); a
  wrong pick is tried again, and a second wrong pick is told the law. A wrong answer gets `Reyna
aftur` and `Næsta`, a right second try counts, and a second wrong try prints the answer. The
  round ends in the shared result screen, `N af M rétt`, and the menu shows each level's best
  round.
- **Keppnishamur** — 90 seconds per question, no law-selection step, no solution panel, every
  hint but the last (which states the answer), points, a streak, and a 50-point bonus for answering
  with more than 60 seconds left. One try, and the answer comes with the verdict. Each run starts
  from 0; the menu shows the best run on the selected level and the longest streak.

The verdict opens under the answer field, on the same screen as the question and its data.
Once the answer is printed it shows the student's and the correct answer, the step-by-step
solution, and an "Af hverju gildir …?" box carrying the law's molecular-level `principleIs` from
`src/types.ts`.

## On the shared design since 2026-12-22

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. What that changed, and what to keep:

- **Every section opens with `SectionBar`** and has no game `Header`: the three levels (bar named
  for the level, position `3/13`), Keppnishamur (`Keppnishamur: Kjörgaslögmálið`, no position), Gasblöndur
  og efnahvörf, Nærmynd (position = the scene), Magnesíumtilraunin (the step of twelve) and
  Blöðrutilraunin (the step of nine).
- **The practice loop is `usePracticeRun` + `PracticeActions` + `FeedbackPanel`**, in the levels
  and in Gasblöndur. No `Athuga`, `Næsta` or `Reyna aftur` button is written by hand; the law step's
  `Athuga`, `Reyna aftur` and `Áfram` are `ActionButton`s, since that step has no `Næsta`.
- **The second try replaced the near-miss retry.** Decision 93 (a) gave `Reyna aftur` only after a
  near miss, on a screen that had printed the answer, so it never counted. Now any wrong first try
  has one, the first verdict withholds the answer, and a right second try counts
  (`second-try.test.tsx`). An answer checked with "Sýna lausn" or either of the last two hints open
  is still left out of the count, and the verdict says so.
- **Enter does not spend the second try (2026-12-23).** `Reyna aftur` gives the field focus with
  the answer still in it, and Enter in the field, or anywhere outside a control, checked it again
  at once: the second press of a double Enter used the second try on the unchanged answer. Enter
  is now dropped for 400 ms after `Reyna aftur`, as a press on `Athuga` is (`useArmedSince`), in
  the levels and in Gasblöndur (`enter-after-retry.test.tsx`).
- **There is no feedback screen.** `FeedbackScreen.tsx` is gone; the verdict is a focus group
  under the field (`#gas-law-verdict`), and the data box shows the answer once the verdict prints
  it. Side by side (from 768 px, and on a phone on its side) `Næsta` sits under the verdict with
  the worked solution below it; in one column the solution is read before `Næsta`.
- **A round is recorded when its result screen opens**, after `Sjá niðurstöður`, not on the last
  answer. Leaving before that records nothing.
- **Two controls are the game's own and grey:** `Sleppa` (past the law step, which is never
  counted) and `Sýna lausn` (opens the worked solution; the answer then does not count).
- **The shortcut letters are off the labels.** Enter, H and S (practice only) still work.
- **Keppnishamur keeps its clock, points, streak and single try.** It takes the bar, the fixed
  words and `PracticeActions` with a run that has no second try and no last item. The clock stops
  while a verdict shows, and each question gets a full clock.
- **`GameScreen` owns a level's state**, keyed by a run id in `App.tsx`, which keeps only the
  menu, the routing and the saved progress. Gasblöndur's result is saved as `progress.blondur` and
  shows on its menu card.
- **On a small phone a question opens with `Athuga` on screen.** The bar, the question, its data,
  the field and `Athuga` are a few pixels taller than a 375 by 548 screen, more in a wide font, so
  each question that opens on its answer brings `Athuga` up with as much above it as fits, and the
  bar is what scrolls away (`question-opens-with-athuga.test.tsx`). The first one waits for the
  menu's fade, since the menu is still in the page above it until then. **The browser tests run in
  DejaVu Sans on CI, which is wider than the font of a cloud session:** a screen that fits here by
  12 px did not fit there. Every question of the three levels was measured at 375 by 548 in that
  font (`FONTCONFIG_FILE` pointing at a file that maps `system-ui` to DejaVu Sans). One part 2
  question is ten lines long and cannot fit, and the deck is shuffled, so the part 2 loop in
  `e2e/mobile-game-screens.ts` leaves that size to part 3, which is the same screen.

## Kanna: the gas laws from the student's own readings (2026-12-25)

The game used to give PV = nRT on its menu and ask for it from the first question. Kanna is now the
first card, and the law is its last line. Six pages (`components/KannaScreen.tsx`), nothing graded,
nothing counted; it ends `Lokið`.

1. **A prediction:** a closed syringe is pushed in to half its volume at a constant temperature.
2. **Volume and amount.** A cylinder with a pressure gauge, three volumes (10, 20, 40 L) and three
   amounts (0,5, 1, 2 mól). The student sets both, reads, and keeps a log. A rule can only be chosen
   once the log holds **two readings between which that quantity alone doubled** (`pairFor`). A
   reading in which both changed supports nothing, and the page says so: 20 L with 1 mól and 40 L
   with 2 mól give the same pressure, the very pair that would teach the wrong thing. A wrong rule
   is answered with the two readings that contradict it, and may be changed at once. Boyle is named
   when both rules are found.
3. **Temperature.** Three more readings at fixed V and n, from −73 to 327 °C, as points; the line
   through them comes with the third.
4. **A prediction:** where does that line meet zero? It is then drawn on to −273 °C, dashed, since
   a real gas condenses first, and kelvin starts there. In kelvin the doubling holds again.
5. **A prediction:** which of four expressions gives the same number in every reading?
6. **Everything free,** the gas too (He, N₂, CO₂). P·V / (n·T) is 0,082 in every row. Once each of
   the four has been changed from where it stood, the number is named R and the rules one equation.

What to keep:

- **Every pressure is `solveGasLaw`'s**, the calculator the levels grade with, so a reading cannot
  disagree with a level. `kanna.test.ts` holds that one of the four expressions, and only one, is
  constant over the three readings shown and over all 27 settings, and that the other three differ
  in the two figures printed.
- **The gauge shows `P = ?` until the setting is read.** The needle is hidden too.
- **Focus stays on the control that was pressed** (`focusStays` in the phone paths), and what a
  reading opens is brought on screen under the log.
- **The temperatures are chosen so that the gas stays a gas:** on the last page 300 K is the lowest,
  since CO₂ at 200 K and these pressures would not.

## Blöðrutilraunin (2026-12-24)

The second `Tilraun` card on the menu, after Magnesíumtilraunin, is the class lab _Tilraun 3,
Hlutleysing sýru með gasmyndun_ (EFNA3JL05) as a bench (`components/Blodrubekkur.tsx`, a
configuration of the game's lab run, below). It is for practising before the lab, with the
worksheet's bottle, edik, matarsódi and balloon. It is not a level, and its card keeps the best
run (`progress.blodrubekkur`).

Nine steps: eight graded items (`N af 8 rétt`) and one prediction that is not counted.

- **Before the reaction:** the grams in 0,05 mól of NaHCO₃ (4,20 g), three acts at the bench
  (`Hella edikinu í flöskuna`, `Vigta matarsódann`, `Setja blöðruna á stútinn`), which reactant
  runs out (the matarsódi: 0,0500 mól against 0,067 mól of ediksýra in 100 mL of 4 % edik), the
  day's pressure in atm (1003 hPa is 0,990 atm) and the volume the most possible CO₂ would take in
  the room (1,22 L at 21 °C).
- **The prediction:** how large the balloon gets, with the 450 mL of air above the edik named
  in the set-up. It comes out smaller than 1,22 L, and the explanation says the air was in the
  bottle beforehand.
- **After it:** one act (`Mæla ummál blöðrunnar`, 39,0 cm), the balloon's radius and volume as
  a sphere (6,21 cm and 1,00 L), the mól of CO₂ in it (0,0410 mól), the prósentuheimtur (82,0 %)
  and where the uncertainty is largest (the tape).

**Only the balloon counts** (Siggi, 2026-12-23: the bottle's 450 mL was air before the reaction
and is left out). The printed worksheet still says to add it, so the item's own line says why
the bench does not, and adding it is a named slip.

- **Every number is derived** (`engine/blodrubekkur.ts`): the worksheet's figures (`WORKSHEET`),
  three invented readings (`READINGS`: 39,0 cm, 1003 hPa, 21 °C) and the tools' steps (`STEP`)
  are all that is typed in. Each step is worked from the steps before it **as the Mæliblað prints
  them**, so a student who copies the Mæliblað lands on the printed answer. K = °C + 273, the
  game's own rule, and R is the game's 0,08206.
- **Grading** (`data/blodrubekkur.ts`, `judge`). The grams and the pressure are right within
  0,5 %, the radius within 1 %, the volumes and the mól within 1,5 %, and the prósentuheimtur
  within one percentage point. The unrounded chain and the chain with 273,15 are both right. An
  entry that is no number, or rounded too far to mark, is asked for again under the field and
  uses no try (`EntryAlert`). A typed answer stays for the second try, and an Enter within 400 ms
  of `Reyna aftur` is dropped (`useArmedSince`).
- **A first wrong try says what to look at**, never the answer: a typed slip is named where it
  can be told (the molar mass for the mass, hPa or kPa for atm, °C for kelvin, mL or cm³ for
  litres, the ummál or the þvermál for the radius, the air added, the fraction for the percentage,
  the comma a place off), and each wrong option has its own line.
- **The Mæliblað** is one `LabRecord` of eight lines and one column, `Skráð`. A line is written
  once it is the group's: the mass when the balance has shown it, a typed line when its item is
  settled, the ummál when the tape has been read.
- **The words are the games'**, and the worksheet's are named once each (Siggi, 2026-12-23):
  `kjörgaslögmálið` where the sheet says `gaslíkingin`, `prósentuheimtur` where it says `nýtni`.
- **Left out:** the worksheet's pH readings before and after, and its questions on the equation
  and the samoka pair. The result screen says the class does those in the lesson.
- **The screen must not measure the page on mount.** App swaps screens through `FadePresence`,
  so the menu is still in the page above the bench for about 200 ms. The bench reveals nothing
  until an item changes (`shownItem`).
- **Fit.** Measured in CI's font with wrong answers first: every step shows its prompt, its
  control and its way on without a scroll at 360×640, 390×664, 375×548 and 1366×657. The bottle's
  drawing is cropped while the balloon hangs limp, which is what makes the prediction fit the
  small phone. On a phone on its side the items need a scroll.
- **Tests:** `blodrubekkur.test.ts` (the numbers worked out a second way, the grading from both
  sides, every slip, the wording's rules) and `blodrubekkur-screen.test.tsx` (the run, the acts,
  the Mæliblað, focus, asking again, the prediction).

## Magnesíumtilraunin (2026-12-24)

The first `Tilraun` card on the menu, after Gasblöndur og efnahvörf, is the class lab _Tilraun 1,
Upprifjun með athugunum_ (EFNA3JL05), the review the course opens with (Siggi, 2026-12-24: the
review set becomes a card in this game, not on the hub). It is for practising before the lab,
with the worksheet's magnesíumborði, flame, saltsýra and match. It is not a level, and its card
keeps the best run (`progress.magnesiumbekkur`).

Twelve steps: eleven graded items (`N af 11 rétt`) and one prediction that is not counted.

- **The burning:** three acts (`Klippa um 2 cm af borðanum`, `Halda bútnum í logann`,
  `Láta öskuna á úrgler`), the equation of the burning (a choice of four), the sign of ΔH, the
  prediction of what the ash does in water (it stays, since MgO is torleyst), and which substance
  is oxidised.
- **In the acid:** the coefficients of `Mg + HCl → MgCl₂ + H₂` typed into four fields; two acts
  (`Mæla 5,0 mL af saltsýru í mæliglasi`, `Hella sýrunni í tilraunaglas`); the most magnesíum
  the acid can take and the length of ribbon that is (0,122 g and 7,6 cm); three acts with the
  group's own piece (2,1 cm); the mól in it and [Mg²⁺] in the solution (0,00138 mól and 0,28 M).
- **The gas and the rest:** how to show the gas is vetni, one act (`Bera logandi eldspýtu að opi
glassins`), the equation of vetni burning, which particles the acid holds, the mL of 12,0 M
  acid for 500 mL of 2,0 M (83 mL) and what kind of reaction magnesíum in acid is.

- **Every number is derived** (`engine/magnesiumbekkur.ts`): the worksheet's quantities
  (`WORKSHEET`), the one invented reading (`READINGS`: the piece is 2,1 cm) and the four
  reactions are all that is typed in. The ratio of acid to metal is read from the equation's own
  coefficients, each step is worked from the steps before it **as the Mæliblað prints them**, and
  a test holds every equation balanced and in lowest whole numbers.
- **Grading** (`data/magnesiumbekkur.ts`, `judge`). A typed number is right within 2 % (the
  dilution within 1 %, so 84 mL is right beside 83). An entry that is no number, or rounded too
  far to mark (`0,1` g, `8` cm, `0,001` mól, `0,3` M), is asked for again under the field and uses
  no try. The coefficients are asked for again when one is no whole number of 1 or more; a
  balanced equation that is not in lowest whole numbers is wrong, with its own line.
- **A first wrong try says what to look at**, never the answer: a typed slip is named where it
  can be told (one HCl for each Mg, mL for litres, the mól for the grams, the grams for the mól,
  a division turned round, the acid's own strength, the water for the acid), a wrong equation
  gets the atoms that do not add up in the student's own equation and never a coefficient, and
  each wrong option has its own line.
- **The Mæliblað** is one `LabRecord` of nine lines and one column, `Skráð`: what was seen at the
  flame, the ash in water, the acid, the longest piece, the group's piece, what happened in the
  acid, [Mg²⁺], the match and the dilution.
- **The words are the games'**, and the worksheet's are named once each (Siggi, 2026-12-23):
  `magnesíum` where the sheet says `magníum`, `vermibreyting` where it says `hvarfavarmi`, `megn
saltsýra` where it says `óþynnt`. `Torleyst` is the sheet's word and the glossary's.
- **Left out of the count:** the worksheet's questions answered in free words (what is seen, why
  the charge is 2+, what M stands for, how the acid is neutralised, which ions mark acidic and
  basic solutions, whether magnesíum is hvarfgjarn). The short ones stand in the worked answers,
  and the result screen says the class talks through the rest in the lesson.
- **Fit.** Measured in CI's font with wrong answers first: every step shows its prompt, its
  control and its way on without a scroll at 360×640, 390×664, 375×548 and 1366×657. On a phone on
  its side the items need a scroll, so its loops leave that size out.
- **Tests:** `magnesiumbekkur.test.ts` (the numbers worked out a second way, the equations, the
  grading from both sides, every slip, the wording's rules) and `magnesiumbekkur-screen.test.tsx`
  (the run, the acts, the Mæliblað, focus, asking again, the prediction).

## One lab run for both lab screens (2026-12-24)

Magnesíumtilraunin and Blöðrutilraunin are the same screen with different contents. That screen
is `LabRun`: the section bar, the acts at the bench (`LabAction`), the item with its fields or
options, the numbers beside it (`LabFacts`), the prediction, the Mæliblað, the verdict and the
result. `labRun.ts` holds what the labs share: the types of an item, a lab and a prediction, the
marking of a typed number (`judgeTarget`: unreadable and too coarse are asked again, a known slip
is named, a comma a place off is named) and the fixed sentences. `labNumbers.ts` rounds as on
paper, reads a formula's atoms and adds up a molar mass from the class's table.

**All three are in `packages/shared` since 2026-12-24**, when Jafnvægistilraunin in
`3-ar/equilibrium-shifter` became the third lab on the run: `components/Practice/LabRun.tsx`
(with `LabToolRow` and `LabFacts`), `utils/labRun.ts` and `utils/labNumbers.ts`. They were
written here that morning and moved whole; this game's two labs kept their words, numbers, tests
and phone paths.

- **A lab screen of this game is a `LabRunConfig`**: its title, items, labs, prediction, record
  lines, what to draw at each stage and how to mark an item. `Magnesiumbekkur.tsx` and
  `Blodrubekkur.tsx` build one each and hand it to `LabRun` with the props App gives them,
  spread (`<LabRun config={CONFIG} {...events} />`), so the wrapper names neither `onBack` nor
  the counted `onComplete`: `ux-standard.test.ts` reads files one by one and asks any file that
  names them for a `SectionBar` and a `ResultScreen`.
- **Options are not shuffled**, here or in the other labs: a run is short and is played once or
  twice, and the phone paths pick options by their place.
- **A third lab screen** (the titration, if it comes here) is a new data file, a new engine and
  a views file.
- **A change to the run is a change to three labs in two games.** Run this game's
  `magnesiumbekkur` and `blodrubekkur` tests, the `jafnvaegisbekkur` tests of Hliðrun jafnvægis, the
  shared `lab-run` and `lab-numbers` tests and both games' phone checks.

## Before touching it

- **Points and streaks are Keppnishamur's only** — mobile-pass decision 1 (b), ruled platform-wide.
  A practice answer counts towards `N af M rétt` when it is right, on the first or the second try,
  unless "Sýna lausn" or the last hint (both print the answer) or the hint before it (the
  substitution, which leaves only arithmetic) was open when it was checked. Progress saved
  before the change held one score both modes added to; it is not read, so a level shows no result
  until a round of it is played again.
  `points-in-keppnishamur-only.test.tsx` holds all of this.
- **An ordinary hint costs nothing; one that reveals makes the answer uncounted.** Every question
  has four hints: the law, the rearranged formula, the substitution with every number in its place,
  and the answer. The first two never change a count. The last states the answer (Siggi,
  2026-10-23) and the third leaves only arithmetic (Siggi, 2026-12-23, one rule in every game), so
  a right practice answer given with either open is not counted and the verdict says which:
  `Vísbendingin sýndi útreikninginn, …` or `Síðasta vísbendingin gaf svarið, …`. `hintReveal` in
  `src/utils/gas-calculations.ts` is the rule and `last-hint-reveals-answer.test.tsx` holds it,
  with the data: the third hint must hold every number the law needs and no earlier one may.
  **The button says so before the hint opens** (Siggi, 2026-12-24): for the third it reads
  `Sýna útreikninginn (svarið telst þá ekki með)` and for the fourth
  `Sýna svarið (svarið telst þá ekki með)`, where the two free ones say `Vísbending`. The words
  are the shared `HintButton`'s (`costs`), fed by the same `hintReveal`, so the button and the
  verdict cannot disagree. The
  warning is a second, smaller line in the button: on a phone the row beside `Athuga` grows from
  48 px to 104 (the third, four lines at 360 px in CI's font) or 80 (the fourth), and stays on
  screen at 360 by 640, 390 by 664, 375 by 548 and 740 by 340; on a laptop it is 64.
  **`Sýna lausn` carries the same warning** (Siggi, 2026-12-25), since a right answer checked with
  the worked solution open is not counted either: `Sýna lausn (svarið telst þá ekki með)`, from the
  shared `HINT_COST_WORDS`, each time it is closed, and `Fela lausn` alone while it is open. The
  button is 52 px high on a phone.
  **Keppnishamur offers only the two free hints** (it offered three until 2026-12-24); its points
  come from accuracy only, 100 within tolerance, 150 within 1 %, plus the time bonus (`finish` in
  `src/components/GameScreen.tsx`). A phantom "hints cost points" string lived in the old
  `i18n.ts` and went with it (see `docs/README.md`).
- **The language switcher was stripped on 2026-09-19** — the game had zero `t()` calls, and the
  `i18n.ts` is gone. `switcher-earns-its-place.test.ts` lists this game and fails if it returns.
- **One name, three places:** the hub card, the `<title>` and the `Header`'s `gameTitle` all say
  `Gaslögmál`, enforced by `game-titles-agree.test.ts`. The old English title appeared at four
  student-facing sites until 2026-09-19 and is banned by name; do not reintroduce it, including in
  new UI copy.
- **Everything a student reads is Icelandic, with a decimal comma.** Until 2026-09-22 all 13 part 1
  questions — the default level — carried English hints and worked solutions, and every question
  printed an English copy of its scenario under the Icelandic one. Both are gone (the `scenario_en`
  and `nameEn` fields with them), and `src/__tests__/icelandic-text.test.ts` fails on English
  vocabulary or a decimal point in any question string or `GAS_LAW_INFO` field. The law is
  `Kjörgaslögmálið`, as `ordabok.md` has it; `governed-terms.test.ts` bans the old
  `lofttegundalögmál` compound. Numbers formatted at render time — the given values, the revealed
  answer and the feedback screen — go through `formatDecimal` from
  `@shared/utils` since 2026-09-22 (they printed a full stop until then);
  `src/__tests__/decimal-comma.test.ts` fails on a `toFixed`, a raw `{….value}` or a raw `{R}` in
  `App.tsx` or any component.
- **The `Námsleiðin` chain lives in `src/components/MenuScreen.tsx`**, not `App.tsx` as in the
  sibling games. `3-ar/syrufastinn/src/__tests__/chain-string.test.ts` reads it from there.
- **An inverse proportion is `í öfugu hlutfalli`**, the book's words (24 times). The game said
  `andhverfu hlutfalli` until 2026-12-25, which the book never does, and `governed-terms.test.ts`
  now bans that word outright.
- **The answer field is `type="text"` + `inputMode="decimal"`** and is parsed with
  `parseStudentNumber`, so an Icelandic decimal comma is read. Grading is an absolute `±tolerance`
  per question (`checkAnswer`, `src/utils/gas-calculations.ts`).
- **The answer's unit comes from the question, not the variable.** `answerUnit` in
  `src/utils/gas-calculations.ts` uses the unit the question states the sought variable in — V₂ in
  V₁'s unit — and falls back to `getUnit` for the ideal-gas questions, which never state it. Question
  14 is the reason: its syringe is in mL and its answer is stored in mL, but the field was labelled
  `L` until 2026-09-22, so a student who converted to match the label was marked wrong.
  `answer-unit.test.ts` holds every answer label to the unit its worked solution ends in.

## Layout

```
index.html                      <title>Gaslögmál - Kvennaskólinn</title>
src/App.tsx                     menu, routing between sections, saved progress
src/types.ts                    GasLawQuestion, GAS_LAW_INFO (six laws), R
src/data/questions.ts           23 questions, LEVEL_LAWS, level pools, the practice round
src/data/levels.ts              the three levels' names, for the menu and the section bar
src/utils/gas-calculations.ts   solveGasLaw, checkAnswer, calculateError, units, names
src/components/MenuScreen.tsx   intro, level picker, modes, Námsleiðin chain
src/components/GameScreen.tsx   one level in either mode: law step, answer, hints, verdict,
                                clock, keyboard (Enter / H / S), result
src/components/BlondurScreen.tsx     Gasblöndur og efnahvörf: teaching page, eight problems
src/components/NaermyndScreen.tsx    Nærmynd: one cylinder, four scenes
src/components/KannaScreen.tsx       Kanna: three predictions and three pages of readings
src/components/KannaViews.tsx        its cylinder with the gauge, its logs and its graph
src/engine/kanna.ts                  its settings, the pairs that show a rule, the expressions
src/data/kanna.ts                    every word of it
(packages/shared) components/Practice/LabRun.tsx   the lab screen both labs are configurations
                  of, with the tools' row and the fact sheet beside an item
(packages/shared) utils/labRun.ts      a lab's types, the marking of a typed number, fixed sentences
(packages/shared) utils/labNumbers.ts  rounding as on paper, a formula's atoms, a molar mass
src/components/Magnesiumbekkur.tsx   Magnesíumtilraunin: the configuration for Tilraun 1
src/components/MagnesiumbekkurViews.tsx  its flame, glasses, ruler and match
src/engine/magnesiumbekkur.ts        its numbers and equations, from the worksheet's quantities
src/data/magnesiumbekkur.ts          its items, slips, grading and every word
src/components/Blodrubekkur.tsx      Blöðrutilraunin: the configuration for Tilraun 3
src/components/BlodrubekkurViews.tsx its bottle with the balloon and its tools
src/engine/blodrubekkur.ts           the bench's numbers, each from the worksheet's figures
src/data/blodrubekkur.ts             its items, slips, grading and every word
src/components/GivenStates.tsx       what a question states, in one state or two, and the gas drawn
src/components/GasCylinder.tsx       the cylinder with its stimpill, Nærmynd's and the questions'
src/components/OverWater.tsx         gas collected over water, on Gasblöndur's teaching page
src/__tests__/gas-calculations.test.ts
src/__tests__/icelandic-text.test.ts
src/__tests__/answer-unit.test.ts
src/__tests__/answers-derive.test.ts          every stored answer re-derived from its question
src/__tests__/answer-display.test.tsx         a printed answer is one the grader accepts
src/__tests__/given-states.test.tsx           the data box and its drawing show only what the
                                              question gives
src/__tests__/challenge-timer-and-keys.test.tsx
src/__tests__/icelandic-grammar.test.tsx
src/__tests__/points-in-keppnishamur-only.test.tsx   practice counts, Keppnishamur points
src/__tests__/second-try.test.tsx                    Reyna aftur in practice, not in Keppnishamur
src/__tests__/enter-after-retry.test.tsx             Enter just after Reyna aftur checks nothing
src/__tests__/screen-scroll.test.tsx                 where focus goes after each step
src/__tests__/last-hint-reveals-answer.test.tsx      the last two hints are not counted, and their
                                                     button says so before it opens
src/__tests__/blodrubekkur.test.ts                   the lab's numbers and grading
src/__tests__/blodrubekkur-screen.test.tsx           the lab played through
src/__tests__/magnesiumbekkur.test.ts                Tilraun 1's numbers, equations and grading
src/__tests__/magnesiumbekkur-screen.test.tsx        Tilraun 1 played through
src/__tests__/kanna.test.ts                          Kanna's readings, pairs and expressions
src/__tests__/kanna-screen.test.tsx                  Kanna played through
```

## Fixed 2026-11-14: scenarios with wrong physics, and the kinetic picture

From the Year-3 development plan (`/mnt/project-files/3-ar-throun/`). No answer changed.

- **Question 17** put a car tyre at constant pressure (Charles), while question 19 treats a tyre
  as the constant-volume container it is. It is a balloon left in a hot car now.
- **Question 19** says the pressure is the total pressure: a tyre gauge reads about 1 atm less,
  and Gay-Lussac's law holds only for the total.
- **Question 8** was 268 K (−5 °C) at 100 m depth in the sea, colder than liquid seawater gets. It
  is a diving cylinder lying on a quay in frost.
- **Question 9** put air at −30 °C in a climber's lungs; it asks about 5,0 L of the outside air,
  and its hint says 40 % of sea level rather than "a third".
- **Question 6** heated a balloon "from 300 K", a value the ideal-gas question never used.
- **Question 12** said spacecraft are kept at 0,7 atm; the shuttle was lowered to it before a
  spacewalk, and the scenario says so.
- **The principle texts and the menu** called pressure the number of collisions and temperature
  the speed. Pressure is how often and how hard the particles hit each square metre, and T
  measures their mean kinetic energy; heating makes the collisions both more frequent and harder.
  `scenario-physics.test.ts`.

## °C to convert, and answers to the figures of their data (2026-12-24)

Siggi ruled both on 2026-12-24, from the audit plan's findings: "°C → K is never practised" and
six answers stored to three figures from two-figure data. He also ruled that **the levels stay in
atm**: torr and kPa are in Gasblöndur og efnahvörf.

- **Eight of the 23 questions state their temperature in °C**: 1, 6, 9 and 10 (part 1), 16 and 18
  (part 2), 20 and 21 (part 3). The data keeps the kelvin the law needs and adds the stated value,
  `T: { value: 310, unit: 'K', celsius: 37 }`, by the game's own K = °C + 273. The scenario, the
  data box (`t = 37 °C`, `statedGiven` in `src/utils/given.ts`) print the °C and **nothing prints
  the kelvin before the answer**; lower-case `t` is °C and `T` kelvin, as in Gasblöndur. One of the two free hints says to convert, without
  doing it, and the worked solution opens with `T = 37 + 273 = 310 K`. Questions 17 and 19 ask for a temperature and keep
  their kelvin with the °C in brackets. `celsius-given.test.tsx`.
- **Which ones:** those whose kelvin ended in a zero (300, 310, 400, 450 K), where the figures of
  a whole number cannot be counted, and those whose scenario spoke in °C already. A whole °C plus
  273 is good to the unit, so 27 °C gives 300 K with three figures.
- **A first verdict names the slip.** An answer within 5 % of what the question's °C give when
  they go into the law unconverted gets `Hitastigið var notað í °C. Í gaslögmálunum er T alltaf í
kelvinum: K = °C + 273.` in place of `Athugaðu útreikninga þína.`, and keeps the answer back
  (`isCelsiusSlip` in `src/utils/derive.ts`). A temperature below zero makes the slip negative;
  the field takes no negative number, so its size is what is recognised.
- **Every two-state question carries its second state in the data** (`second`), which the slip
  and the derivation need, and which the data box prints since 2026-12-26 (`Fyrir`, `Eftir`).
  `answers-derive.test.ts` holds each second-state value to the scenario's wording.
- **Every printed answer has the figures of its least precise given.** `deriveAnswer` works the
  answer from the question's own numbers and the test holds the stored `answer` to that value
  rounded: 3,8 L, 0,21 mól, 3,7 atm, 4900 L, 35 L and 8,6 L where three figures stood. Where a
  two-figure answer would read badly (a temperature, a pressure just under 1 atm) the data states
  a third figure instead and the answer stands: 1,00 atm, 0,200 mól, 25,0 L. The worked solution
  and the last hint show the calculator's number and then the rounded one with the reason
  (`V = 3,816 L ≈ 3,8 L`; `Minnsti fjöldi markverðra stafa í gögnunum er tveir …`).
- **The grader still takes the calculator's number.** `tolerance` stays about 2 % of the printed
  answer, and the test holds that the unrounded value, and it written to three and to four
  figures, is right on every question, and that nothing, half, double and a tenth off are wrong.
  "Within 1 %" for the praise and Keppnishamur's 150 points is measured against the nearer of the
  printed and the unrounded value.
- **The data box prints each value as the question states it**, by its label, and the answer as the
  worked solution prints it. `given-states.test.tsx` holds that nothing there is longer than the
  question's own figures.
- **Question 6's 150 mól is the one whole number with a trailing zero left.** Its 1,0 atm has two
  figures, so the answer has two however 150 is read, and it is printed `4900 L`, with
  `4,9 × 10³ L` in the worked solution.

## Wrong answers that say what went wrong (2027-01-01)

Number 10 on the independent review's list: parts 1 to 4 knew one mistake, °C for kelvin, and said
`Farðu aftur yfir útreikningana.` to every other. `slipsFor` in `src/utils/derive.ts` now works out
the number each common mistake gives, from the question's own data: R = 8,314 with atm and L, R left
out, the equation or the ratio the wrong way round, one change left out of the combined law, litres
for mL, and a temperature answered in °C. `slipText` in `GameScreen.tsx` has the sentences. They say
what is wrong with the student's number and never give the answer.

- A slip within 10 % of the right answer is not named, since it cannot be told from a rounding.
- In question 20 (20 °C to −20 °C) °C used and the temperature left out both give 10. The second is
  named, since a student who used °C has a minus sign, which the field refuses.
- `slips.test.ts` holds every slip of every question apart from the answer and from each other.

## The drawings (2026-12-26)

Shaded, as every drawing in the games (`docs/drawing-style.md`). Nærmynd's cylinder is
`GasCylinder.tsx`, one drawing for the scenes, the opening card and the questions. The gauges are
dials in a metal casing. The two lab runs
use the shared `Balloon`, `Burner`, `Flame`, `Tongs` and `Tube`. The graphs keep their plain lines.

## The clarity review (2026-12-26)

Every screen was read cold, with Siggi's five questions (`docs/game-ux-standard.md`). What changed:

- **The questions show both states.** The moving particle view beside each question
  (`GasLawSimulator.tsx`) drew only the state before the change, so on parts 2 and 3 it stood still
  while the question asked about what came after, and on part 1 it printed the data box a second
  time. It is replaced by `GivenStates.tsx` inside `Gefnar upplýsingar`: `Fyrir` and `Eftir` with
  `P₁`, `V₁`, `P₂` and the quantity asked about as `?`, and the gas drawn in Nærmynd's cylinder in
  each state. Volumes and the number of circles are in proportion between the two states, and the
  asked one opens only with the answer.
- **Every question names its container and ends in a question.** Nineteen of the 23 stories are
  reworded; no number, answer or tolerance changed.
- **Brackets in the formulas:** `V = nRT/P` stands, but `n = PV/(RT)` and `T = PV/(nR)`, since
  `PV/RT` can be typed into a calculator as `PV/R · T`.
- **Nærmynd says what its bars compare.** They are headed `Breyting frá upphafsstöðunni`, carry a
  mark at the start value and are named for what they are (how often, how hard, and the product).
  Quantities that are held say `breytist ekki`. The graph has axis names and tick numbers.
- **Gasblöndur draws the gas collected over water** (`OverWater.tsx`), and its teaching page goes
  law, mixture, water, reactions, in the shared boxes.
- **In a lab, a line of the Mæliblað is marked only while the question is about it** (shared
  `LabRun`), and the balloon lab's question on uncertainty marks none, since the mark gave the
  answer away.
- **The first wrong pick of `PV = nRT` says why it cannot be used** (one state, and here there are
  two), without naming the law that can.
- **A lab's table heading keeps its letters** (shared `LabRun`): `PV = nRT` read as `PV = NRT` in
  capitals.
- **Fit.** The two-state box is 13 px text on a phone, so `P₂ = 0,50 atm` stays inside its card at
  360 px. The two states stand above each other between 768 and 1024 px, where the
  column is narrow. Every question of the three levels fits 375 by 548 in CI's font but the car tyre of
  part 2, which is ten lines long.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: the gas an equation gives, two gases in one flask, and why doubling °C does not double the pressure.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **Nærmynd, an Explore screen (decision 94, reopened 2026-11-15).** Until then the first thing
  after the menu was a graded question; Siggi had skipped a manipulable pre-game view on
  2026-10-23. The menu now opens Nærmynd (`components/NaermyndScreen.tsx`, numbers from
  `engine/naermynd.ts`, scenes in `data/naermynd-steps.tsx`): one cylinder with a stimpill and four
  scenes, Boyle (push the stimpill), Charles (heat, the stimpill free under a weight, with V against
  t in °C carried to alkul at −273,15 °C), Gay-Lussac (heat, the stimpill locked) and Avogadro (add
  gas). Each starts at 1,00 mól, 300 K and 1,00 atm, holds two quantities fixed and marks them; one
  circle is 0,050 mól, which the screen states. Two bars split P/P₀ into hits on the stimpill per
  second and the push of each hit, the kinetic model's factors, and `naermynd.test.ts` holds their
  product equal to the gauge. Nothing is graded. The Icelandic was drafted by Claude.
- **Nærmynd opens on one prediction (2026-12-23),** before any scene (`docs/game-ux-standard.md`,
  Nærmynd): 1,00 mól under a free stimpill at 1,00 atm is heated from 27 °C to 54 °C, so the number
  on the thermometer doubles; what does the volume do? The options are that it doubles, that it
  grows by 9 %, and that it does not change. A picture stands above the question since 2026-12-26
  (`OpeningPicture.tsx`): the cylinder before the heating at 24,6 L, and the heated one with a
  question mark where the stimpill would be, which opens on 26,8 L beside a broken line where it
  stood. It is the shared
  `PredictionStep`, asked on every opening, never stored and never counted. `PREDICTION` in
  `data/naermynd-steps.tsx`; every number is `stateAt`'s. This game's App leaves focus to the
  screen it opens, so the screen focuses the bar's title itself (`docs/REVIEW-QUEUE.md` C55).
- **On a laptop a Nærmynd scene is one screen (2026-12-24),** on the pattern of pH Títrun's Nærmynd
  (its README has the rules). Three columns: the cylinder, with the graph to alkul under it in the
  Charles scene; the scene's control, the gauge, the live readings and the two kinetic bars; and
  the title, the text and the step row, the row at the foot of a block as tall as the screen,
  which every step brings to the top. The cylinder is one size in all four scenes there
  (`Cylinder`'s `fit`), since a scene taller than the others moved the page by 29 px in a window
  of 1440 by 789. `naermynd-laptop.test.tsx` holds the block and `e2e/naermynd-laptop.spec.ts`
  measures it.
- **Gasblöndur og efnahvörf, the Phase 4 gap (Siggi's pick, 2026-11-15).** The game stopped at one
  gas. A menu card now opens `components/BlondurScreen.tsx`: Lögmál Daltons, mólhlutfall (ruled 2026-12-29; `mólbrot` until then), gas safnað
  yfir vatni and volumes in reactions, then a mixture to explore (three sliders, a stacked bar of
  partial pressures, mole fractions), then eight graded problems ending `N af M rétt`. All eight
  are the book's own, from ch. 9 module m68752, and `data/blondur.ts` builds each answer, worked
  step and slip from its stated quantities through `engine/blondur.ts`; the water vapour pressures
  are the book's table, 18–30 °C. A wrong answer that matches a known slip (°C for K, torr for atm,
  H for H₂, the wrong coefficient, forgetting the water vapour) says so. Graded to 1 %; every
  problem rejects 0, double and half (`blondur.test.ts`). These problems give temperatures in °C
  and pressures in torr and kPa, which the levels still do not (C24). The Icelandic was drafted by
  Claude.

**Closed 2026-10-23 (Item 1 as applied, call 3/7, Siggi 2026-10-23).** In Æfingahamur the last
hint states the answer, and a right answer given with it open still counted, so four presses of H
on every question finished a round with a full count. It now counts as a revealed answer, as "Sýna
lausn" does: the round's count leaves it out and the feedback says `Síðasta vísbendingin gaf
svarið, svo svarið telst ekki með.` The earlier hints stay free (decision 2).
`last-hint-reveals-answer.test.tsx` holds it, and checks that in every question only the last hint
holds the answer.

**Closed 2026-10-23 (the Keppnishamur follow-up, Siggi: "use your recommendations").** In
Keppnishamur four presses of H gave the answer and took 150 points plus the 50-point time bonus.
It now offers every hint but the last, as it already offered no "Sýna lausn"; the hints it does
offer stay free, so there is no points penalty. `hintsOffered` in `src/utils/gas-calculations.ts`
sets the limit for the button and the H key alike, and `last-hint-reveals-answer.test.tsx` holds
both.

**Closed 2026-10-23, replaced 2026-12-22.** A near miss said "Næstum rétt! Reyndu aftur." on a
screen that offered only the next question (mobile-pass decision 93). In Æfingahamur it then came
with a `Reyna aftur` button (option (a)) whose retry never counted, since the feedback screen had
printed the answer. The shared second try replaced it on 2026-12-22 (above). Keppnishamur has no
retry, so there a near miss reads `Næstum rétt, en utan vikmarka.` (option (b)).
`second-try.test.tsx` holds both.

**Closed 2026-10-03.** Score, streak and "Besta röð" showed in practice too, and both modes added
to one saved score. Points now stay in Keppnishamur and practice ends with `N af M rétt` (decision 1
(b)).

**Closed 2026-09-23.** Stored answers are now re-derived from their questions
(`answers-derive.test.ts`), which found questions 2 and 11 worked with R = 0,0821: 0,211 → 0,212
and 0,946 → 0,945. The simulator no longer prints the answer before it is given, or invents
P = 0, n = 0 and T = 300 K for what a part 2/3 question leaves unstated. The printed answer is the
worked solution's own number (question 9 showed `0,08`, which the grader rejected). The challenge
clock ends the question once when it runs out, answer or not; Enter no longer overrides a focused
button, H and S typed into the answer field are no longer taken as shortcuts, and the time bonus
reads the clock at submission. The answer label names temperature `hitastig`, as `ordabok.md`
does, and question 11 no longer asks a qualitative question ("Hvað gerist við loftþrýsting …?")
above a field that grades one pressure.
