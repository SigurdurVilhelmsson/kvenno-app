# Takmarkandi hvarfefni og heimtur

Chain position 8 in Year 1, between Útfellingarhvörf and Lausnir. The game covers the whole of the
school textbook's `ch04/m68714`, _Heimtur efnahvarfa_ — which is one module covering two ideas.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing whatever about this game. Nothing was lost by replacing it.

## The shape, and why it changes at part 3

**Parts 1 and 2 count molecules. Part 3 weighs them.** That is the book's own progression: it
introduces the limiting reactant with a picture of grilled cheese sandwiches — 28 slices of bread
and 11 of cheese make 11 sandwiches — and then does the entire calculation in grams, because no
chemist counts molecules.

So the concept is taught as a picture and applied as a calculation. Siggi's 2026-08-29 ruling says
there is no Level 4 and that material of this kind becomes **Apply-phase** content; part 3 is this
game's Apply phase, and that is where percent yield went (his call, 2026-09-22).

| Part | Question                               | Units     |
| ---- | -------------------------------------- | --------- |
| 1    | Which reactant runs out first?         | particles |
| 2    | How often it runs, how much product?   | particles |
| 3    | Limiting → theoretical yield → % yield | **grams** |

Between parts 2 and 3 stands the practice **Byrjun, breyting, lok** (2026-12-30,
`src/data/moltafla.ts`), the mole table that the class work and the spring exams use. Four problems
of four steps: which reactant is limiting and why, the row of changes, the row of what is left, and
the grams made. A problem is an equation and two starting amounts; the rest is derived, and
`tableOf` refuses one in which nothing is left over. The table prints the signs of the change, and a
sign typed as well is ignored. Do not take a problem from a test: tests are confidential.

## Heimtur — what part 3 asks

Three steps per problem, the book's own order:

1. **Which is takmarkandi?** Compare moles ÷ coefficient, not grams. The first problem exists to
   break that misconception on purpose: 4 g of H₂ against 48 g of O₂, and the 4 g runs out first.
2. **Fræðilegar heimtur**, in grams, from the limiting reactant alone.
3. **Prósentuheimtur** = raunheimtur ÷ fræðilegar heimtur × 100.

**The molar masses are printed on screen, deliberately.** Masking them would leave the level
answerable only by someone who had memorised a periodic table, which is not what it assesses.
`1-ar/lotukerfid` shipped the mirror of this mistake — removing an answer leak there removed the
student's only route to the answer, and the route had to be put back on purpose — so
`level3.test.tsx` reads the molar masses off the screen rather than importing them.

## Nothing is stored

A problem gives two reactant masses and a collected mass. The moles, the limiting reactant, the
excess left over, the theoretical yield and the percentage are all derived by
`utils/yield.ts` from the balanced equation and the molar masses.

The reason is `3-ar/buffer-recipe-creator`: it stored masses beside the moles they came from, 13 of
29 problems disagreed with themselves, and on three of the six it served a correct student was
marked wrong while the explanation printed the false arithmetic back.

**A problem whose actual yield exceeds its own theoretical yield throws on import**, and that guard
caught a real mistake while this was being written — the thermite problem was first written at
103 %. A yield above 100 % in a real lab means a wet or impure product, which the book raises as a
thing to notice; a generated one means the data is wrong, and a student cannot tell them apart.

## Molar masses are shared now

`packages/shared/data/elements.ts` holds the atomic masses for the whole platform, and
`packages/shared/utils/formula.ts` parses a formula and weighs it.

Two files used to hold these numbers: `1-ar/molmassi`'s `ELEMENTS` array and `1-ar/reynsluformulur`'s
transcribed copy, held equal by a test. That copy's own comment explained why — "reaching across
into a sibling's data directory is not something this repo does" — which was right about
game-to-game imports and does not reach `packages/shared`, which every game already imports and
which already holds `appendix-d.ts` and `thermo.ts`. A **third** game needing the same numbers is
what made a shared home the obvious answer; a third copy with a third agreement test would not have
been.

`reynsluformulur` re-exports under its old name, so its imports and tests are unchanged. molmassi
keeps its richer array — name, period, group, category beside the mass — and the existing agreement
test still pins it. (That comment cited an `elements-agree.test.ts` which has never existed; the
test is in `reynsluformulur/src/__tests__/problems.test.ts`. Corrected.)

**The parser refuses rather than guesses.** An unknown symbol, a stray character and a zero
subscript all throw. Brackets threw too until 2026-12-23, when Lausnatilraunin in `1-ar/lausnir`
first weighed out `Fe(NO₃)₃`; they are read now, and a bracket that does not pair still throws.

## The Icelandic was ASCII-flattened, and now there is a guard

This game shipped 30 stripped-accent words across its three level components — inconsistently,
inside single sentences:

> `'Deildu fjolda sameinda hvarfefnis med stuðli þess. Lægri talan segir hversu oft hvorfin geta gerst.'`

`stuðli` and `þess` are right; `fjolda` and `med` are not; and `hvorfin` is a misspelling on top of
the flattening (`hvörfin`). This is the defect that cost the Íslenskubraut server copy months of
`Orða{soft hyphen}forði`. `scripts/islenskubraut/load.mjs` has validated the YAML since August and
`no-invisible-characters.test.ts` covers game source for zero-width characters — **neither covered
stripped accents in game source.**

`packages/shared/i18n/__tests__/no-flattened-icelandic.test.ts` now does. Two things about it:

- **It works from a list of known words, not a rule.** There is no way to tell `med` from `með` by
  shape, and a heuristic that guessed would either miss most of them or fire on every English word
  in the file. A list that catches the defect that happened beats a rule that catches nothing.
- **An ASCII identifier is not flattened prose.** Every id in this repo transliterates its Icelandic
  without accents on purpose — `maurasyra`, `flussyra`, `jafnvaegisfasti`'s `'afram'` / `'afturabak'`
  — and renaming them would break stored progress and data lookups. The scan skips a quoted literal
  that is only the word.

**Two other games had it**, which a first pass had missed: `2-ar/redox-reactions` (five `t()`
fallbacks, including both `'Halda afram'` and `'Halda áfram'` in one game) and `1-ar/lausnir` (its
subtitle and a menu label). All fixed.

**"All 30" was not all of them.** The 2026-09 mobile pass found eleven more in this game —
`Sjónræn`, `Stuðull`, `klárast`, `Það`/`það`, `máli` (twice, once as the non-word `maxi`),
`hvarfið átt sér stað`, `mikið`, `færri` — plus the misspelt plural `sameindur` (it is `sameindir`),
`heimtir` for `heimtur`, the split compound `Heildar stig`, and a header title with an English-style
capital, `Takmarkandi Hvarfefni`, against the hub card's `Takmarkandi hvarfefni`. The platform guard
had not caught them because none was on its list; `src/__tests__/icelandic-text.test.tsx` holds
this game to each.

## Terminology

`ordabok.md` already governed the whole family and nothing had ever used it:
`yield;heimtur`, `actual yield;raunheimtur`, `theoretical yield;fræðilegar heimtur`,
`percent yield;prósentuheimtur`.

**The book disagrees with itself here and the glossary settles it.** Inside `ch04/m68714`, the
module title, the learning objectives and the end-of-chapter glossary all use the `heimtur` family
(`Heimtur efnahvarfa`, `fræðileg heimta`, `raunheimtur`, `heimtur í prósentum`), while the running
prose of the percent-yield section says `nýtni` — `fræðileg nýtni`, `prósentunýtni`, 17 times in the
chapter. Resolution order decides it: `ordabok.md` is rule 1 and is not silent, and the book's own
glossary agrees with it.

**No `governed-terms.test.ts` row**, because no wrong form ships — `nýtni` has zero occurrences
platform-wide — the same treatment `brunaefnahvarf` and `niðurbrot` got.

**One variant is unconfirmed and is Siggi's call, not blocking:** `ordabok.md` writes
`prósentuheimtur` while the book's glossary headword is the two-word `heimtur í prósentum`. Same
question, same shape, as `nettójónajafna` against `nettó jónajafna`. The glossary's own form was
taken.

## Þrjár blöðrur, the opening (2026-12-25)

The menu's first card, before part 1. Part 1 states the rule and then asks for it; nothing asked a
student first what happens when there is more of one reactant. Five pages, nothing counted, so it
ends `Lokið`:

1. **Predict three flasks.** 50 mL of acid in each, 1, 4 and 6 strips of magnesium. B and C blow
   their balloons up equally: the acid ran out in both.
2. **A flask to set beside C.** More strips change nothing, more acid gives a larger balloon. The
   way on opens when a larger balloon has been seen and three settings tried, so a lucky first press
   does not end the page. Then the two terms: `takmarkandi hvarfefni` and `umframmagn`.
3. **Predict 6 H₂ and 4 O₂.** H₂ runs out first, though there are more of it.
4. **The table** `Í byrjun`, `Breyting`, `Í lokin` for N₂ + 3H₂ → 2NH₃ from 2 N₂ and 9 H₂. The
   student sets how many times it runs. Three times leaves `−1` N₂, which is drawn as missing. Here
   N₂ runs out, of which there are fewer, so no rule about the count alone survives both pages.
5. **Predict 10 g of each,** hydrogen and oxygen. The grams do not tell either: the oxygen runs out
   and 8,7 g of the hydrogen are left.

**What is derived.** The molecules come from `calculateCorrectAnswer`, the grams from
`solveMassYield`, the functions parts 1 to 3 use. The balloon is the gas at 20 °C and 1 atm from
R = 0,08206 (ch09/m68751). A strip is 0,010 mol of magnesium and the acid 1,2 M, so 50 mL use up
three strips; both numbers are chosen for the page and neither is on screen, since molarity comes
later in the course. `src/__tests__/blodrur.test.ts` holds all twelve settings to sums done by hand.

**The colour of the liquid says one thing:** yellow while there is acid left, blue once it is used
up. The line under each flask says the same in words.

## On the one interface (2026-12-23)

Parts 1 to 3 and the menu follow `docs/game-ux-standard.md`, so the game is in `ALIGNED`
(`packages/shared/i18n/__tests__/ux-standard.test.ts`) whole, the bench below included. What a
student meets:

- **The menu** is four `MenuCard`s: `1. Hvort klárast fyrst?`, `2. Hve mikið myndast?`,
  `3. Heimtur í grömmum` and Ál og kopar. Each level's card shows its best `N af M rétt`. The
  old `Framvinda` box and the list `Hvað lærir þú?` are gone: the cards say both. A level is
  recorded as its result opens, so leaving from the result loses nothing.
- **Part 1** opens on one teaching page that ends `Byrja`, then eight choices of two. A choice of
  two has no second try (the standard: a second try would only be the other option), so a wrong
  pick is told at once which reactant runs out and why, with both divisions.
- **Part 2** is eight typed counts, by turns how often the reaction can run and how many particles
  of product form. A wrong first answer is told the slip its number makes (the higher quotient
  taken, the count not divided by the coefficient, the times not multiplied by the product's
  coefficient), else the method, and gets `Reyna aftur` beside `Næsta`. The second wrong answer
  prints the answer and the worked sum (`Útreikningur`). An entry that is not a whole number above
  zero is asked for again under the field and uses no try.
- **Part 3** opens on one page (below) and is then one run of fifteen steps: five problems, each the limiting reactant (a choice, one
  try), the theoretical yield and the percent yield (typed, two tries each). The chip over the
  card says `Dæmi 2 af 5 · Skref 3 af 3`. What a step found stays on the card for the next step,
  which works from it, so a student who missed step 1 still works step 2 from the right reactant.
  Each step's final verdict brings its own `Útreikningur`, and the last step's the whole
  calculation; the separate review page between problems is gone. The result counts steps, `N af 15 rétt`.
- **The reasons live in `utils/slips.ts`**, one function per step (`pickSlip`, `countSlip`,
  `limitingPickSlip`, `theoreticalSlip`, `percentSlip`). Each computes the wrong numbers the known
  slips make from the problem itself and answers the one the student typed. `slips.test.ts` holds
  that no reason states an answer, that each reason is given for the mistake it names and for no
  other number, and that every graded step rejects zero, double, half and a word. A slip that
  lands on the right answer is dropped (`vatn`: the mass worked without the mole ratio is the
  right mass, since the ratio is 1 : 1).
- **`AnswerField`** (`components/AnswerField.tsx`) is part 3's field: the label on the field's
  row, the decimal comma read by `parseStudentNumber`, Enter as `Athuga`, and the line that asks
  again.
- **Fit.** On a phone the method box of part 2 stands above the counts, so the counts are
  directly over the field, and the reactant cards are close-set so five balls stand in a row at
  360 px. The data a number is typed from and its field are at most 334 px apart, inside the
  352 px a keyboard leaves. On a laptop the method box stands over the field and the worked
  solution under the action row, beside the verdict, so nothing in parts 1 or 2 scrolls at 1366 by
  768 and part 3 scrolls only to read the worked calculation. Played with wrong answers on every
  item at 360 by 640, 390 by 664, 375 by 548, 740 by 340, 1366 by 657 and 1440 by 789. Known
  limits, all in `docs/REVIEW-QUEUE.md` C47: at 375 by 548 part 2's first item opens with `Athuga`
  about 20 px under the screen and part 3's last verdict leaves `Næsta` up to 22 px under; on a
  phone on its side a shown answer is a short scroll.

Tests: `level1.test.tsx`, `level2.test.tsx` and `level3.test.tsx` play each level through the real
buttons (`play.ts` holds the helpers), `level-recorded.test.tsx` holds the menu and what is saved,
`slips.test.ts` the reasons and the grading. The phone paths and loops are the level screens of
the `1-ar/takmarkandi` block in `e2e/mobile-game-screens.ts` (`TAK_*`, `takChoiceLoop`,
`takTypedLoop`, `takRetryLoop`).

## Ál og kopar (2026-12-22)

The fourth card on the menu, marked `Tilraun`, is the class lab _Verkleg æfing: Takmarkandi þáttur_
(EFNA2MH03) as a bench built on `docs/game-ux-standard.md`: a group weighs out kopar(II)klóríð and
ál, dissolves the salt in 100 mL of water, puts the ál in and fills in the worksheet's table, from
grams to moles, to the limiting reactant and back to the grams left in the glass. It is not a
level: never marked done, counted toward nothing, and the menu shows only its best run
(`alOgKoparCorrect`, `alOgKoparTotal`).

- **It opens on the worksheet's table of groups** (`GroupPicker`): six groups, each with its mass of
  ál and of the salt, and the student picks their own before `Byrja`. The salt is the limiting
  reactant for groups 1, 2 and 5 and ál for groups 3, 4 and 6, so a class sees both cases three
  times. **Group 3 weighs 2,50 g of the salt** where the sheet printed before 2026-12-24 says
  2,00 g (Siggi, 2026-12-24: with the dihydrate, 2,00 g made the salt its limiting reactant). It
  is the close one: 0,00927 mól of ál against 0,0147 mól of the salt, of which about 5 % is left
  (0,0147 − 0,0139 = 0,0008 mól). So its prediction's answer says the glass is still blue-green
  but very light (`predictionFor`, under a tenth of the salt left), and what is left of its salt
  is right as 0,14 g, the table's line, or as 0,13 g, what a student who carries every digit gets
  (`judgeEndMasses`: a mass is also right when it is the mass of an amount the line above takes).
- **The Mæliblað is the worksheet's table**: a column for each of Al, CuCl₂, AlCl₃ and Cu and the
  rows `Massi í byrjun (g)`, `Mólmassi (g/mól)`, `Í byrjun (mól)`, `Breyting (mól)`,
  `Mól í lokin (mól)` and `Massi í lok (g)`. The worksheet writes its units in square brackets;
  the bench writes them in parentheses, as every Mæliblað does. Once the equation is stilled, its
  coefficients stand over the columns. A row fills as its item is answered. A note under the
  table (`data-record-note`) says the salt was weighed as CuCl₂·2H₂O, so the mass and the molar
  mass in the CuCl₂ column are with the crystal water.
- **Four lab actions, in the worksheet's order** (`LAB_STEPS`): weigh the salt, dissolve it, weigh
  the ál, put the ál in. They belong to the second item, which asks what settles on the ál, so the
  student has seen the glass before any number is asked for.
- **Nine graded items and one prediction** (`itemsFor`, `predictionFor` in `data/alOgKopar.ts`): the
  equation, built with a stepper under each formula; what settles on the ál; the molar masses of
  CuCl₂·2H₂O and AlCl₃; moles at the start; which reactant limits; moles used; moles formed; moles
  of the reactant in excess left; the three masses in the glass at the end. The practice loop is the
  shared one (`usePracticeRun`, `PracticeActions`): a second try, the worked answer after a second
  miss, `N af 9 rétt`. The prediction stands once the limiting reactant is known: what the glass
  looks like next lesson, which the worksheet asks the class to look at. It is never counted.
- **Only the six groups' masses are stored**, as the balance shows them. The coefficients are found
  from the formulas (`balance`), the molar masses from `packages/shared/data/elements.ts`, and
  every later line from the values as the Mæliblað prints them, so each line on screen can be
  redone by hand from the one above it. `al-og-kopar.test.ts` writes out all six groups' tables
  and holds the bench to them, checks that the masses at the end and the crystal water of the
  salt that reacted add up to the masses weighed, and checks that every typed item rejects 0,
  double, half and a word.
- **Tolerances** (`TOLERANCE`, `MOLAR_TOLERANCE`): a calculated answer may be 3 % off. Carrying
  every digit through moves an answer by up to 0,5 % and a line rounded to two figures moves it
  further, while the nearest wrong method, the yield worked from the reactant in excess, is 5,7 %
  off, in group 3. What is left of group 3's salt is the one answer outside this (above). A molar
  mass is held to 0,25 %: that takes a sum rounded to one decimal, or made from atomic masses with
  fewer digits, and is far inside the nearest slip, a chlorine atom or a water molecule too few.
- **A first wrong verdict never gives the answer.** The equation names the elements that do not
  agree, with the count on each side. A typed item gets the slip it shows: the two numbers
  swapped between the fields, the comma in the wrong place, a subscript left out of a molar mass,
  the crystal water left out or counted once, moles worked from the molar mass without it,
  the reactants taken 1 : 1, the amounts worked from the reactant in excess; and it says first
  which of its numbers are already right. A choice gets what is wrong with that choice
  (`choiceReason`).
- **An entry that cannot be marked is asked for again and uses no try** (`EntryAlert`,
  `role="alert"`): text that is not a number, and a number rounded too far to tell right from
  wrong (`COARSE_MOLES`, `COARSE_GRAMS`, `COARSE_MOLAR`).
- **So is an amount left over that was rounded a line too soon** (`ROUNDED_EARLY`; Siggi,
  2026-12-24). Where the amount at the start and the amount used are close, rounding either to
  two figures before subtracting moves the answer far outside the tolerance: hópur 3 has
  0,0147 − 0,0139 = 0,0008 mól, and with the amount used taken as 0,014 it is 0,0007. That is
  the right method, so `roundedEarly` in `judgeLeft` asks for it again with a line that names the
  rounding and never the answer. It is general, not a list: any group's difference with one or
  both terms at two figures, matched to half the last printed digit. It names 0,0112 in hópur 2,
  0,0007, 0,0011 and 0,0010 in hópur 3, 0,0070 in hópur 4 and 0,0170 in hópur 5; in hópur 1 and
  6 such an answer is inside the tolerance and simply right. The named slips (the start, the
  amount used, their sum, the other reactant's amount) are checked first and keep their hints.
  Only the amount is treated so: the mass under it already takes the mass of any amount the
  line above took as right.
- **The glass never names the solid before the student has.** `BeakerView` shows the blue-green
  solution and a red-brown solid on the ál, and its text says what is seen. The prediction shows
  two glasses, `Núna` and `Í næstu kennslustund`, the second only once the student has chosen.
- **Fit.** The Mæliblað has four number columns, which a 360 px phone cannot hold at the shared
  padding, so `LabRecord` takes an optional `dense` (phone-only classes; a laptop is unchanged).
  Beside each typed item stand only the lines of the Mæliblað the answer is worked out from
  (`DataTable`, "Af mæliblaðinu"), directly above the fields, so the pair is at most 352 px tall
  with the keyboard up. On a laptop the tools and the Mæliblað sit beside the controls
  (`useIsWide`). Replayed for groups 1 and 3, right answers and wrong-twice, at 360 by 640,
  390 by 664, 375 by 548, 1366 by 657 and 1440 by 789, in the CI font and the session's: no
  item's `Athuga`, verdict or `Næsta` off screen, no sideways scroll.
- **The salt is weighed as the dihydrate** (Siggi, 2026-12-23): `WEIGHED_SALT` is CuCl₂·2H₂O,
  kopar(II)klóríð díhýdrat, 170,48 g/mól. The equation and the mole lines keep CuCl₂, as the
  worksheet writes it, and the status line and the note under the Mæliblað say what was on the
  balance. The masses at the end fall short of the masses weighed by the crystal water of the salt
  that reacted, and the last worked answer says so (`massTotals`). Group 3's 2,50 g of salt (above)
  followed from it, so that three groups again have each reactant limiting; what that leaves open
  is in `docs/REVIEW-QUEUE.md` C40.
- The worksheet's title says `takmarkandi þáttur`. The bench's own text says
  `takmarkandi hvarfefni`, the governed term and the game's name, and keeps the worksheet's title
  only where it names the worksheet.

Files: `components/AlOgKopar.tsx` (the screen), `components/AlOgKoparViews.tsx` (the group table,
the equation builder, the atom table, the beaker, the small tables, the options),
`data/alOgKopar.ts`, and the tests `al-og-kopar.test.ts` (data and grading),
`al-og-kopar-screen.test.tsx` (the screen played through) and `al-og-kopar-host.test.tsx` (the card
and the section in `App.tsx`). Its phone paths and loops are the `Ál og kopar` block in
`e2e/mobile-game-screens.ts`.

## Layout

```
packages/shared/data/elements.ts    atomic masses, the platform's single source
packages/shared/utils/formula.ts    parse a formula, weigh it
src/utils/calculations.ts           the molecule-count maths for part 1-2
src/utils/yield.ts                  the mass maths for part 3, which an answer is compared with
src/utils/worked.ts                 the same calculation as it is printed, to four figures a line
src/data/reactions.ts               20 reactions
src/data/yieldProblems.ts           5 mass problems; only the givens are written down
src/utils/slips.ts                  what each wrong answer is told, per step
src/data/alOgKopar.ts               the class lab: six groups' masses, items, grading
src/data/blodrur.ts                 the opening: flasks, the setting, the table, 10 g of each
src/components/                     Level1, Level2, Level3, YieldIntro, YieldWork, AnswerField,
                                    Molecule, AlOgKopar, AlOgKoparViews, BlodrurScreen,
                                    BlodrurViews
src/__tests__/                      data-integrity, yield, worked-lines, slips, level1, level2, level3,
                                    level-recorded, phone-scroll, icelandic-text, particle-word,
                                    reactions-balanced, al-og-kopar (three files), blodrur (two)
```

## Fixed 2026-11-15

Two of the `hard` reactions no level draws yet were wrong as written: `S₈ + 12O₂ → 8SO₃` (sulfur
burns to SO₂; SO₃ needs the contact process's catalyst) and `P₄ + 5O₂ → 2P₂O₅`, where the book and
Nafnakerfið write P₄O₁₀. They are now `S₈ + 8O₂ → 8SO₂` and `P₄ + 5O₂ → P₄O₁₀`, and
`reactions-balanced.test.ts` holds every reaction in the pool to its atoms, which nothing did
before (year-1 audit, Phase 0 item 7).

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). A balloon in Þrjár
blöðrur is a sphere, so its radius goes as the cube root of the gas in it, and what was not used up
lies in the flask (`BlodrurViews.tsx`). Ál og kopar's beaker holds crumpled pieces of foil, the
blue-green solution and what the reaction leaves (`AlOgKoparViews.tsx`); its label says what is seen
and never names the solid before the student has.

## The clarity review (2026-12-26)

Every screen was read cold with the five questions of `docs/game-ux-standard.md`. What changed:

- **Part 3 opens on a page of its own** (`YieldIntro.tsx`). The level asked for `fræðilegar heimtur`
  and `prósentuheimtur` without saying what either is. The page says why grams become moles, gives
  the three words one line each and works one example, copper in oxygen, which is none of the five
  problems and whose limiting reactant is the heavier one.
- **Every printed line follows from the one above it on a calculator** (`utils/worked.ts`,
  `YieldWork.tsx`, `worked-lines.test.ts`). The table said `H₂: 2,02 g/mól` and the calculation used
  2,016, so `9,00 g ÷ 2,02 g/mól` was 4,464 mól on screen and 4,455 on a calculator. Molar masses and
  results are now to four figures, each carried on as printed. An answer is still compared with the
  unrounded `solveMassYield`.
- **Each step brings its own working.** It came only after the last of the three, so a student who
  missed the limiting reactant was told `Rétt svar: H₂.` and met the reason two steps later.
- **Part 2 shows the method for the question it asks.** One box gave the whole method on every item,
  and the line under the question said `Reiknaðu: min(Mg ÷ 3, N₂ ÷ 1)`. The box now carries the one
  step asked for, and the line says what one run uses up: `Í hvert skipti eyðast 3 Mg og 1 N₂.`
- **One verb:** a reactant `klárast`. It was `eyðist`, `rennur út` and `klárast` for one event, and
  `eyðast` is now only what a run uses up. One reaction is `hvarfið`, never the plural.
- **Þrjár blöðrur** has a key for the liquid's colour (`sýra eftir`, `sýran búin`) and for the
  molecules that are gone (`búin`) or missing (`vantar`), names the number under a balloon
  (`vetni: 720 mL`) and says that `umframmagn` means some of it is left.
- **Ál og kopar** writes division as `÷`, says what kristalvatn is where its molar mass is asked for,
  and what `fræðilegar heimtur` are in its last answer. `Skrifaðu efnajöfnu hvarfsins og stilltu
hana.` is `Stilltu efnajöfnu hvarfsins.`, since the equation is given.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: the mole table, percent yield in grams, and why the smaller mass need not run out first. Nothing is counted, so it ends
`Lokið`. The screen is shared (`@shared/components/PaperTasks`). Every number is worked out from the
ones printed before it, and none comes from a class test. `paper-tasks.test.tsx` plays the section
and works out every sum again.

## Open

**Fixed 2026-09-23**, each guarded since 2026-12-23 by `level1.test.tsx`, `level2.test.tsx`,
`level3.test.tsx` or `level-recorded.test.tsx`, which replaced the three test files of the old
screens. Part 1's answer alternated left, right, left, … on every run
(`CURRICULUM_REVIEW.md:198`), so it could be scored in full without reading; which side is
limiting is now half each way in a shuffled order. Playing parts 1 or 2 again from its result
replayed the identical set whose answers had just been shown; it now draws a new one, the
`lotukerfid`/`molmassi`/`lausnir` idiom. Part 3's `Athuga` graded an empty step as wrong and
printed the answer; it now waits for a choice or a number, and Enter submits a typed answer. A
part 3 finished with nothing right is recorded as played all the same.

**Also fixed the same day, guarded by `yield.test.ts`:** the `vatn` review text printed 2 mol of
hydrogen against 1,5 mol of oxygen and then said the mole count decides which runs out — where the
reactant with more moles is the limiting one. It now says the mole count divided by the coefficient
decides, with the two quotients. Only that clause changed.

**Fixed 2026-10-23, Siggi's rulings on the 2026-09-23 decisions:**

- **Decision 55 (a): part 1 now poses the item its own misconception text is about.** Three items a
  run put the limiting reactant on the side with more molecules — 6 H₂ against 4 O₂, 3 times
  against 4 — drawn from the 2:1 reactions, whose larger coefficient is always on the left, so the
  half-each-way split still holds (February's fix, `FEBRUARY-DECISIONS-RECOVERED.md:358`).
  `level1.test.tsx` holds 2–3 such items in every run.
- **Decision 56 (a): `natriumklorid` was re-weighed, 46 g of Na against 60 g of Cl₂, so the
  heavier mass is the limiting one.** "Pick the smaller number" now passes step 1 on two problems
  of five (`vatn`, `magnesiumoxid`), not three. Its context, which said the chlorine was in excess
  `þótt klórgasið sé miklu þyngra`, now gives the moles and the quotients that make the chlorine
  limiting. `vatn` keeps its masses: it is the problem where comparing moles alone picks wrong, and
  `yield.test.ts` guards that lesson. A wrong step-1 pick is now answered by which reactant was
  picked (`limitingPickSlip` in `utils/slips.ts`): the lighter mass is told a lighter reactant
  can be in excess, a heavier one with fewer moles to divide by the coefficient, and a heavier one
  with more moles keeps the old sentence. `slips.test.ts` and `level3.test.tsx` hold it.
- **Decision 57 (a), B7: parts 1 and 2 count `eindir`, not `sameindir`.** They counted Mg, Na, K,
  Ca, Zn and Cu, atoms that react to ionic formula units, as molecules. The neutral `eindir`
  (`particle;eind`) now covers every particle the two levels count, H₂ and O₂ included, so the
  word never depends on the species: the reactant cards (`6 eindir`), each ball's accessible name
  (`Mg eind`, in `Molecule.tsx`), and `fjölda einda` in part 1's method and the two levels'
  questions and feedback. Part 3 weighs in grams and never named the particles. The `Molecule`
  component keeps its name, which no student reads. `particle-word.test.tsx` plays both levels and
  fails on `sameind` in their text or aria-labels.

**Siggi's calls, found in the same pass and deliberately not changed:**

- **Percent composition and combustion analysis are the neighbours**, both unbuilt. The book puts
  percent composition in ch. 3 with Mólmassi and Reynsluformúlur, and combustion analysis in
  ch04/m68716 (_Megindleg efnagreining_) — so neither belongs here, and both have a chapter that
  places them without a ruling.
- **The game ships hardcoded Icelandic.** Its language switcher and `i18n.ts` were removed on
  2026-10-02 (decisions item 4), so it is outside the undecided i18n question.
