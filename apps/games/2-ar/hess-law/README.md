# Lögmál Hess

Chain position 1 of 8 in Year 2, before Lífræn nafnagift, the order the course teaches in
(EFNA2EH05; the hub and the `Námsleiðin` line since 2026-12-22). The game teaches that
`vermi` (ΔH) is an `ástandsfall`: what happens to ΔH when an equation is reversed or multiplied,
how equations combine to reach a target, and how a reaction's ΔH° follows from formation enthalpies
(`myndunarvermi`). The menu credits Kafli 5 of Brown et al.

## Structure

On the one interface for games since 2026-12-23 (`docs/game-ux-standard.md`). The menu is nine
`MenuCard`s, in the order the topic builds (Siggi, 2026-12-28): Kanna, Varmamælingar, part 1, Frá
grömmum í kJ (2026-12-30), parts 2 and 3,
Tengjaorka and the two benches, Varmatilraunin and Tvær leiðir, each described further down.
Varmamælingar comes before ΔH, as in the book's chapter 5, and Tengjaorka after part 3, whose ΔH
from formation enthalpies it is measured against. None is gated. Every section
opens under a `SectionBar`, with no game header, and the counted ones end on the shared
`ResultScreen`.

| Part | Menu name                          | What it asks                                                                                 |
| ---- | ---------------------------------- | -------------------------------------------------------------------------------------------- |
| 1    | `1. Formerki ΔH og reglurnar tvær` | Teaching page, then 6 choices on ΔH signs, reversing and multiplying                         |
| 2    | `2. Jöfnur lagðar saman`           | 6 puzzles and 2 Ítarefni ones: choose, reverse (`Snúa við jöfnu`) and scale (×1–3) equations |
| 3    | `3. ΔH úr myndunarvermi`           | Teaching page, then 6 ΔH°f calculations, one of them worked backwards                        |

- **Part 1** (`components/Level1.tsx`, data in `data/challenges.ts`) draws one equation per item in
  an energy diagram and asks a choice on the shared `OptionList`. Item 1 has two options, so it
  has no second try and a wrong pick prints `Rétt svar: …` at once; items 2 to 6 have four. A
  wrong first try gets the reason its own option carries (`choiceReason`), which never names the
  right option, and `Reyna aftur` clears the pick. The answer, its reason and the common mistake
  (`MISCONCEPTIONS`) come with the second wrong try. Items 2 to 4 carry the two rules as a tool
  on the drawn equation (`Snúa við`, `Margfalda með n`), and its ΔH follows. On item 4, which
  needs both rules, the tool is live until the item is checked (`tool: 'live'` in the data). On
  items 2 and 3 one press printed the answer's number, so there it opens with the last verdict,
  to try the rule on (`tool: 'afterVerdict'`; Siggi, 2026-12-24). `tool.test.tsx` holds the two
  apart: a tool is live before the try only where no single press prints the right option. The
  options are shuffled at render (`shuffleArray`, memoised on the item), so the data's
  fixed order is not a defect. A panel (`StatePathComparison`, `Ástandsfall: tvær leiðir,
sama ΔH`) sits under every item as a worked example: one formation reaction in one step and in
  two, every step as an equation with its ΔH, summed like an addition on paper, beside a diagram
  of the levels. There is no way back to an earlier item.
- **Part 2** (`components/Level2.tsx`, data in `data/puzzles.ts`) is a control that stays live,
  in the standard's sense: only a combination that builds the target is committed. It grades on
  the equation the chosen cards build (`reachesTarget` in `utils/equation-math.ts`), not on the
  summed ΔH. **A wrong check is a `Rangt` verdict, not a spent try**: it prints the equation the
  cards add up to (`sumEquations` adds them as set, strikes what stands on both sides and lists
  each side in the target's order), names the first thing that differs (`firstMismatch`: a species
  on the wrong side, one left over, one missing, a wrong coefficient) and underlines it; it never
  says which card to turn or scale. The verdict goes when a card changes, and the row keeps
  `Athuga`. **In puzzles 1 and 2 the sum follows the cards** (`LIVE_SUM_PUZZLES`; Siggi,
  2026-12-24: "Puzzles 1 and 2 show the sum forming as the student reverses and multiplies the
  steps. From puzzle 3 it shows only after Athuga lausn, so the student sums on paper as in an
  exam."). There it is a value and never a verdict: nothing in it is underlined until a wrong
  check names a term. It is drawn once: on a laptop under the target, where it stays when the
  verdict comes; narrower, under the cards while the student works and inside the verdict once
  there is one. On a phone it is brought on screen with the cards above it
  (`useRevealAfterCommit`, focus left on the card); it is not in a pin, since the two pins use
  168 px of the 179 px a 640 px screen allows. From puzzle 3 the sum is not shown before a
  check, for the reason decision 76 hid the target line in the drawing: a live sum would say
  the target is reached. Puzzle 3 says so once (`SUM_NOW_WAITS`). The two Ítarefni puzzles never
  show it early, and the target line waits for a solved puzzle in every puzzle. A solved puzzle
  closes its cards, draws the target line in the staircase (`EnergyPathwayDiagram`) and counts,
  however many checks it took. **Two grey controls are this game's own.** `Hreinsa` puts every card back as it came and
  changes no count. `Sleppa` appears after the first wrong check of a puzzle and goes on to the
  next one: the passed puzzle is not counted right, so the level ends `N af 6 rétt` with N the
  taught puzzles solved. It ignores a press within 400 ms of the wrong check, so a double tap on
  `Athuga` cannot land on it. The level is forward only; one puzzle can be opened by its address
  (below). On a portrait phone the target strip and
  the action row are `TaskStrip` / `PinnedActions`. `level2-summed-equation.test.tsx`,
  `level2-grading.test.tsx` and `level2-target-line.test.tsx` hold all of it.
  **Puzzles 7 and 8 are the book's Born-Haber cycle for CsF** (kafli 7, m68741; 2026-11-15):
  sublimation, half the F₂ bond energy, ionisation energy, electron affinity and the formation
  enthalpy, each card naming its step (`Equation.step`). Puzzle 7 finds the lattice energy, the
  book's 756,9 kJ/mól; puzzle 8 runs the cycle the other way to find the electron affinity.
  Their numbers come from kafli 7, not the formation table, so each carries `source` and
  `formation.test.ts` leaves them to `born-haber.test.tsx`.
  **Both are extras** (Siggi, 2026-12-23): EFNA2EH05 does not teach the cycle, so each carries
  `extra` and the shared mark `Ítarefni` beside its heading (`ExtraMark`). The part 2 card carries
  none, since six of its eight puzzles are taught.
  **The two are not counted and come after the result** (Siggi, 2026-12-23: "Each level counts its
  taught items only: Hess part 2 ends N af 6 rétt. The Ítarefni items follow, marked, and a
  student may stop before them."). The level runs in two parts on the shared `useRunWithExtras`:
  the six taught puzzles end on the `ResultScreen` with `N af 6 rétt`, which is recorded then.
  Under its two buttons a box with the mark offers the rest (`Opna ítarefni`). Opened, the two
  puzzles run with their own position (`1/2`, `2/2`), are never counted, and lead back to the
  same result. `Æfa aftur` starts the six again. The menu keeps the best run among runs over the
  same number of puzzles (`bestCorrect`), so a count saved as `N af 8` shows as saved until the
  next run replaces it. `level2-extras.test.tsx` holds it.
- **Part 3** (`components/Level3.tsx`) asks for the reaction's ΔH° on five items and for ΔH°f(CO) on the
  fourth. The input is `type="text"` + `inputMode="decimal"` read through `parseStudentNumber`,
  graded at 2 % relative (`ANSWER_TOLERANCE`, `utils/hess-calculations.ts`). What was typed stays
  in the field for the second try. A first wrong number is told the slip it matches
  (`formationSlip` in `utils/slips.ts`: the sign, the two sums added, the coefficients left out,
  the products' sum alone, n × ΔH°f on the item worked backwards) or, matching none, the way back
  into the calculation (`formationMethod`); neither prints the answer. A second wrong number
  prints `Rétt svar`, the slip, what was typed with the allowed margin in the item's unit, and the
  working. An entry that is not a number is asked again and uses no try. A `±` key beside the field
  (touch screens only) flips the sign, since an iPhone's decimal keypad has no minus and five of
  the six answers are negative.

Each level reports `N af M rétt` on its result screen and on its menu card, or `Lokið` for a level
saved in points before counts were kept; the menu keeps the best run. A right second try counts.
Under the cards the menu says `N af 3 hlutum lokið`. There is no closing screen: the last level
ends on its own result like the others (`no-closing-screen.test.tsx`). Progress is in localStorage
under `hess-law-progress`. There is no timed mode.

## What matters before touching it

**Every enthalpy comes from the book's table (mobile-pass decision 9 (a), 2026-10-03, PR #85).**

- The game reads `packages/shared/data/thermo.ts`, the Icelandic textbook's appendix m68865, through
  `formationEnthalpy` (`utils/hess-calculations.ts`), which throws for a species the book has no
  row for. Until then it kept a table of its own from another book: CaCO₃ was −1206,9 where the
  student's book gives −1220,0, so part 3 marked a student who looked it up wrong by 13 kJ. Part 3's
  CaCO₃ answer is now the book's +191,6, and glucose left the reference table (no row).
- Part 3 derives every `calculate` answer from the ΔH°f values it prints beside it (`challenges`
  in `Level3.tsx`). Part 2 prints each equation's ΔH to one decimal and each target is the sum of
  what is printed; part 1 rounds its real reactions to whole kJ (methane −891).
  `__tests__/formation.test.ts` holds all three levels to the shared table.
- **The worked explanations are typed, not derived.** Each part 3 challenge's `explanation`, and
  challenge 4's `description`, in `Level3.tsx` carry the numbers as text. They agree with the
  derived answers today (checked 2026-11-02), but no test compares them, so a change to
  `thermo.ts` must be carried into those strings by hand.

**A hint never changes a result.** part 3 used to award 20 for an unaided answer and 10 once the
hint was open, and its button said `(-10 stig)` — a real penalty, not a phantom one. It became a
flat 20 on 2026-08-26 (Siggi's call), and points went from every level with mobile-pass decision
1 (b) on 2026-10-03. `__tests__/hint-cost.test.tsx` plays each level twice, once opening every
hint, and requires the same count; it also checks the hint button, the shared `Vísbending`,
advertises no price.
`__tests__/level-results.test.tsx` holds the counting rules above and the absence of any running
score.

**Part 2 grades the equation, not the number.** On puzzle 5, 3 × (S + O₂ → SO₂) with
2 × (S + 3/2O₂ → SO₃) reversed also sums to −99,0 kJ, because 4 × 297 = 3 × 396, yet builds
S + 2SO₃ → 3SO₂; the level used to accept it. `__tests__/puzzles.test.ts` holds every stored
solution to its target, and `__tests__/level2-grading.test.tsx` drives that wrong combination
through the real level.

**Answer leaks closed.**

- Part 1 challenges 5 and 6 printed the asked-for ΔH on the drawn equation; challenge 5 also showed
  −110 against its own −111. The value now reads `?` until the answer is out, and challenge 5's
  state-path example (which writes out the same step) is withheld until then (decision 77).
  `__tests__/level1-shown-deltah.test.tsx`.
- Part 2 drew the target as a `Markmið` line as soon as a card was chosen, so a student could steer
  onto it. It appears only once the puzzle is solved (decision 76; until 2026-12-23 after any
  check). `__tests__/level2-target-line.test.tsx`.
- Part 3's reverse challenge printed the asked-for ΔH°f in its own table, and both workspace
  totals left ΔH° one subtraction away. The unknown and both totals read `?` until the answer
  is out, so through a first wrong try too; the n × ΔH°f terms stay (decision 75).
  `__tests__/level3-display.test.tsx`.

**Wording.** `__tests__/icelandic-text.test.ts` bans the forms this game shipped until 2026-09-23 —
English and loan words for exo- and endothermic and for enthalpy (the glossary's `útvermið`,
`innvermið`, `vermi`, `myndunarvermi`), a list of grammar slips, and part 1's old claim that the
order of reversing and multiplying matters (it does not: both only scale ΔH). It also requires the
decimal comma in every Icelandic string. `__tests__/state-path-panel.test.tsx` does the same for the
state-path panel. Part 1's concept chips (decision 78) left with the move onto the one
interface; `icelandic-text.test.ts` still bans the two coined ones. Platform-wide rulings that
landed here, enforced by `governed-terms.test.ts`: `myndefni` for a product (18 occurrences in this
game's source now), `brennisteinssýra` with the double s (this game was the one that wrote it with a single s; it now
appears in part 2 puzzle 5),
`Snertiferlið` for the contact process with the English gloss dropped (decision 17), `Kolmónoxíð`
for CO (decision 16), and `styttast út` for terms that cancel (decision 12). Part 2's card no
longer promises an `Útskýrðu rökstuðning` step it does not have (decision 79).

**Laptops.** part 2 has a layout of its own from a laptop up (`useIsWide`, 2026-12-23): the
cards with the action row under them on the left; on the right, in a column that follows the
page, the target, the staircase with the running ΔH in its title row, and the verdict with the
summed equation (in puzzles 1 and 2 the summed equation stands under the target from the first
card on, and the verdict holds its panel alone). That column is kept shorter than a 1366 by 768
screen (the drawing takes
`dense` and a height worked out from the room there is, the cards take `dense` too), so on six
of the eight puzzles everything is on screen at once and nothing in the left column moves when
the drawing or the verdict comes and goes. The two Born-Haber puzzles have five cards, which
scroll under the column. Until then the target sat above both columns and the staircase was 500
px tall, so choosing a card pushed `Athuga` a screen down and the target off the top. In the
document the action row still follows the verdict, as focus does.

**Phones.** part 2's staircase lays itself out at its box's width below the desktop size
(`__tests__/diagram-layout.test.tsx`), and part 1's diagram of two routes is drawn 300 units wide,
so a phone shows its 12 px type at about that size; opening a hint focuses the hint rather than `<body>`
(`__tests__/hint-focus.test.tsx`); the part 2 card is a group whose select control is a real
toggle button, not a `role="button"` holding buttons (REVIEW-QUEUE D1, PR #79).

## One puzzle by its address (2026-12-24)

Both levels are forward only, so until this a teacher who wanted puzzle 7 on the board reached
it by a wrong check and `Sleppa` six times. Siggi ruled on 2026-12-24 that an address opens one
puzzle of parts 1 or 2:

```
/efnafraedi/2-ar/games/hess-law.html?stig=1&nr=3    part 1, the third item (1 to 6)
/efnafraedi/2-ar/games/hess-law.html?stig=2&nr=7    part 2, the seventh puzzle (1 to 8)
```

- `puzzleFromAddress` (`src/utils/puzzle-address.ts`) reads it once, when the game opens. An
  address that names no puzzle the level has is no visit, and the menu opens as always.
- Part 2's numbers follow `PUZZLE_ORDER`: the six puzzles the level counts, then the two
  Ítarefni ones, so the Born-Haber puzzles are 7 and 8.
- The level then runs that puzzle alone (`only` on `Level1` and `Level2`): no teaching page,
  the same tries, hints and verdicts, and the puzzle's own place on the bar (`3/6`, or `1/2`
  for an Ítarefni puzzle).
- **It is not the level's run.** Nothing is counted, `onComplete` is not called and the menu
  card keeps what it had. The button after the puzzle reads `Sjá niðurstöður`, as after any
  last item, and the result says `Lokið`. `Æfa aftur` opens the same puzzle again.
- **What a puzzle shows goes by its place in the level, never by the run's count:** in part 2
  the sum forms with the cards in puzzles 1 and 2 and waits for the check from puzzle 3, and
  puzzle 3 carries the sentence that says so, opened alone or met in the level. A second way
  to open a puzzle must keep to that.
- `← Til baka` leads to the game's menu and ends the visit: a level opened from the menu is
  the whole level. No page links to these addresses.

`puzzle-address.test.tsx` holds all of it, and two phone paths open a puzzle this way.

## Layout

```
src/App.tsx                          menu of MenuCards, progress (localStorage key hess-law-progress)
src/main.tsx, src/styles.css
src/components/Level1.tsx            part 1: teaching page, 6 choices, the turn-and-scale tool
src/components/StatePathComparison.tsx  part 1 panel: one reaction in one step and in two
src/components/Level2.tsx            part 2: equation cards, the live check, Hreinsa and Sleppa
src/components/EnergyPathwayDiagram.tsx part 2 staircase drawing
src/components/Level3.tsx            part 3: teaching page, 6 items defined inline, ΔH°f table
src/components/HeatPractice.tsx      the screen Varmamælingar, Frá grömmum í kJ and Tengjaorka share: teaching page, problems, result
src/components/Varmamaelingar.tsx, FraGrommum.tsx, Tengjaorka.tsx        each section's name, teaching page and summary
src/components/KannaScreen.tsx, KannaViews.tsx           Kanna
src/components/Varmabekkur.tsx, VarmabekkurApparatus.tsx Varmatilraunin
src/components/TvaerLeidir.tsx, TvaerLeidirViews.tsx     Tvær leiðir
src/data/challenges.ts               part 1 items, each option with its own reason
src/data/state-paths.ts              the panel's three examples, each ΔH worked out
src/data/puzzles.ts                  part 2 puzzles, equations and stored solutions
src/data/varmamaelingar.ts, gromm.ts, tengjaorka.ts, heat-problem.ts  the three sections' problems and their type
src/engine/varmi.ts                  the book's specific heats and bond energies, and what follows from them
src/data/kanna.ts, varmabekkur.ts, tvaer-leidir.ts       the three newer screens' numbers
src/utils/hess-calculations.ts       formationEnthalpy, reference table, 2 % check, sums
src/utils/equation-math.ts           parseSide, netChange, reachesTarget, sumEquations, firstMismatch
src/utils/slips.ts                   what a first wrong number is told in part 3 and the two practices
src/utils/sum-text.ts, kj-label.ts, formula-display.ts   printing: the sum, kJ labels, CO2(g) → CO₂(g)
src/utils/sign.ts                    toggleSign for the ± key
src/utils/puzzle-address.ts          the puzzle an address asks for (?stig=2&nr=7)
src/__tests__/                       level-play.ts is the shared play helper; second-try, focus,
                                     slips, level-results, hint-cost and no-closing-screen hold the
                                     one interface; the rest are named for what they hold
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/hess-law`): the render tests need the root config's DOM
environment.

## Varmamælingar and Tengjaorka (2026-11-15, two cards since 2026-12-28)

Two menu cards marked `Æfing`, on one screen (`components/HeatPractice.tsx`). They were one card,
Varmamælingar og tengjaorka, until Siggi approved the split on 2026-12-28: heat in and out belongs
before ΔH, and bond energies need formation enthalpies to be compared with. Each opens on a teaching
page and ends in `Byrja`, then runs the practice loop the parts use: the typed number stays for a
second try, a first wrong number is told its slip or, matching none, the relation its topic rests on
(`heatMethod`), and the second prints the answer and the worked steps. Each ends `N af M rétt`,
which its card keeps (the best run), and neither counts among the three parts.

- **Varmamælingar** (`data/varmamaelingar.ts`): the page has q = m·c·ΔT, the calorimeter and an
  ungraded page to try, a hot metal dropped into water. Seven problems, from ch05/m68724 and
  ch05/m68726 (coffee-cup and bomb calorimeters).
- **Tengjaorka** (`data/tengjaorka.ts`): the page says what a bond energy is and how bonds are
  counted, with H₂ + Cl₂ → 2HCl worked out. Six problems from ch07/m68741: its two worked reactions
  and four of the exercises after the chapter. The last, ethene burnt, is the one where the
  estimate is far off (−1055 kJ against −1323 kJ from formation enthalpies), and its working says
  why: the bonds in CO₂ are stronger than the average C=O.
- `engine/varmi.ts` holds the book's specific heats and average bond energies; every answer, worked
  step and slip is built from the stated quantities, and a test holds each answer to the one the
  book prints or that its tables give.
- Calorimetry answers carry a sign: q(hvarf) = −q(lausn). The commonest slip, the sign flipped,
  is named in the first verdict, as are a forgotten bomb, the 50 g of one solution, a C=O read
  for carbon monoxide's C≡O and a bond counted once too few. A slip's text never holds the answer
  (`slips.test.ts`).
- **A result saved before the split** was out of the ten problems together and fits neither card,
  so both say `Lokið` until they are played (`practiceResult` in `App.tsx`).
- **Term:** bond energy is `tengjaorka`, as `ordabok.md` says (Siggi, 2026-11-15), although the
  book writes `tengisorka`. `governed-terms.test.ts` bans the book's form.

## Innri orka: varmi og vinna (2027-01-01)

The course plan asks for the signs of q and w and for ΔU = q + w, and the game trained only the sign
of the heat. The practice stands after Kanna: a page with the four ways energy crosses the system's
edge, then eight items (`data/innri-orka.ts`, on the shared `CountedSection`). Two ask for both
signs at once, two for ΔU, two for the one that is missing, one for a gas formed in an open beaker
and one for a closed cylinder. The sign of w is the book's (m68727): positive when the surroundings
do work on the system. The four calculations have two versions, and every slip's sentence is
derived. Work is not calculated as −PΔV, which the book leaves to its chapter on thermodynamics.

## Frá grömmum í kJ (2026-12-30)

An `Æfing` right after part 1, on the same screen as the two above (Siggi, 2026-12-30: the course
gaps his weekly plans showed). EFNA2EH05 works from a mass to the heat of a reaction in its first
weeks, and part 1 multiplies an equation by moles only.

- **The page** says that ΔH belongs to the equation as written, gives the route mass, moles, kJ, and
  has a mass to set for two fuels, never marked.
- **Six problems** (`data/gromm.ts`): a coefficient of 1, of 4, an innvermið reaction, the mass of a
  product, an equation that has to be turned round, and the way back from kJ to grams. They are the
  game's own, not the book's or a test's.
- Every ΔH comes from `@shared/data/thermo` and every molar mass from the formula. The slips named
  are a turned sign, a mass never turned into moles and a coefficient left out.
- **The `±` key** came to all three practices with it: an iPhone's decimal keypad has no minus.

## Kanna (2026-12-22)

The first menu card. The course spends its first three weeks on the book's chapter 5 from the
beginning (system and surroundings, heat and work, internal energy), and the game used to start
at ΔH. Kanna is five predictions on the shared `PredictionStep`, never counted, ending `Lokið`:

| Step         | The student predicts                                              | What it shows                                |
| ------------ | ----------------------------------------------------------------- | -------------------------------------------- |
| `handhitari` | whether the system has more or less energy once it has cooled     | heat leaves the system: q < 0, `útvermið`    |
| `bakstur`    | what moves between a cold pack and an ankle                       | cold does not flow: q > 0, `innvermið`       |
| `tvo-glos`   | which cup warms more, 100 g or 200 g of water given the same heat | heat is not temperature: q = c × m × ΔT      |
| `bokhald`    | q of the reaction, given what the water took up                   | q(kerfi) = −q(umhverfi)                      |
| `vir`        | what bending a wire does to its temperature                       | work changes internal energy too: ΔU = q + w |

- **Words are the book's** (m68724, m68726, m68727): `kerfi`, `umhverfi`, `innri orka`, `varmi`,
  `vinna`, `fyrsta lögmál varmafræðinnar`, `kaldur bakstur`, `handhitari`.
- **The two steps with numbers are worked out** from the worksheet's 4,18 J/(g·°C) in
  `data/varmabekkur.ts`, so Kanna and the bench agree (`data/kanna.ts`, `kanna.test.ts`).
- **It names no reaction.** The class lab's first part has the students find the hand warmer's
  reaction from its contents, and the bench asks which way the temperature goes for each salt.
- **Pictures** are `components/KannaViews.tsx`: each system in its surroundings with a q or w arrow,
  two cups before and after, and the ledger's cup over its small table (_The drawings_ below).

Drafted wording and the open rulings: `docs/REVIEW-QUEUE.md` C31.

## Varmatilraunin (2026-12-22)

The card after Tengjaorka, `Tilraun`, opens the class lab Tilraun 1 — Orka í efnahvörfum, 2. hluti, as a
bench on the shared standard (`docs/game-ux-standard.md`): dissolve about 4 g of NaOH, then about
10,0 g of NH₄NO₃, in 100 mL of water in a weighed 250 mL beaker. Ten counted items, five for each
salt, and three predictions that are never counted. It ends `N af M rétt` and completes no level.

- **The worksheet is the source.** The `Mæliblað` has its table's columns, the second record,
  `Úrvinnsla`, its working-out, and the constants are its own: 4,18 J/(g·°C) for the solution, 0,84
  for the glass, and the accepted values −44,27 and +25,69 kJ/mól. Varmamælingar uses the
  book's 4,184, so the two screens differ in the fourth figure on purpose.
- **Nothing is stored that can be worked out.** `data/varmabekkur.ts` holds what a student reads
  off a tool (two balance readings, the salt's mass, the start temperature) as the text the tool
  shows, and derives the rest in the order the student does, from the printed numbers. A test
  redoes each step from what the screen prints.
- **The readings are invented**, from the accepted value less a share of the heat that an open
  beaker exchanges with the room (`HEAT_EXCHANGED`, 8 %). They rise or fall to one extreme and
  drift back, so the last reading is not the answer, and the measured value is about 8 % short of
  the accepted one, which is what the open-beaker prediction is about.
- **Grading** is 2 % relative on worked-out values (`TOLERANCE`): rounding to two or three figures
  along the way moves an answer by up to 1,6 %, and the nearest wrong method, the water's mass for
  the solution's, is 3,9 % off. Each judge names the slip it can recognise in a first-try hint and
  never prints the answer there. The percentage counts by size, with either sign.
- **Words.** The worksheet says `mólarleysnivarmi` and `hvarfvarmi`; the game says
  `upplausnarvermi`, the book's word, and names the worksheet's once. `docs/REVIEW-QUEUE.md` C30.
- **Left out:** the worksheet's first part (the hand warmer), which is a discovery task for the
  class. The runs with acid that make Hess's law at the bench are the next card, Tvær leiðir.
- **The beaker is drawn to its marks.** `BeakerView` takes the `volume` in the beaker and draws the
  surface at that mark, so 100 mL stands at the 100 mL line. Until Tvær leiðir it stood at the
  200 mL line whatever was in it.

## Tvær leiðir (2026-12-22)

The last card, `Tilraun`: Hess's law at the bench, with the same 4,10 g of NaOH.
Leið A is two steps, hvarf 1 (NaOH dissolved in 100 mL of water, which is Varmatilraunin's first
run and stands on the `Mæliblað` from the start) and hvarf 2 (that solution neutralised with 60 mL
of 2,0 M saltsýra). Leið B is hvarf 3: the solid straight into the same water and acid. Eight
counted items and two predictions that are never counted. It ends `N af M rétt` and completes no
level.

- **It goes beyond the worksheet.** Tilraun 1 dissolves NaOH and NH₄NO₃ and stops; the two runs
  with acid are this game's addition, the usual school experiment for the law. The constants, the
  table's columns and the working-out are still the worksheet's, taken from `data/varmabekkur.ts`.
- **The order is the point.** The student measures hvarf 2, then adds its ΔH to hvarf 1's to say
  what hvarf 3 must give (`ΔH₃`, asked with the three equations and the picture of the two routes
  on screen), and only then measures hvarf 3 and takes the difference in per cent. Nothing on
  screen prints a number the student is about to be asked for: the second prediction's reveal is
  two bars to scale, with the sum's number and none for hvarf 3.
- **The readings are invented, from table values.** Hvarf 2 from the book's formation enthalpies
  (H⁺ + OH⁻ → H₂O, −55,83 kJ/mól, `reactionEnthalpy` in `@shared/data/thermo`), hvarf 3 from that
  plus the worksheet's −44,27, since vermi is a state function. What makes the routes differ a
  little is the heat that passes to the room, in two assumed numbers: 8 % where a solid dissolves
  (`HEAT_EXCHANGED`, as in Varmatilraunin) and 4 % where two solutions are mixed and the highest
  temperature is the first one read (`MIX_EXCHANGED`). With one share for all three runs the two
  routes would agree to the digit, which no bench does. The measured values come out −40,7, −53,7
  and −92,1 kJ/mól, so the sum is −94,4 and the direct route is 2,4 % short of it.
- **Other assumptions:** the 60 mL of acid weigh 61,90 g (2,0 M saltsýra is about 1,03 g/mL), and
  both solutions end at 165,60 g, so the routes end in the same beaker. The acid is in excess
  (0,12 mól against 0,1025), and the enthalpy items give both amounts and hint at the wrong one.
- **Grading** is the same 2 % on worked-out values. `ΔH₃` names the difference, the mean and one
  step taken alone. `Munur` is right within 0,05 of a percentage point, on either value as the
  base: a looser window would take half of a 2,4 % difference for the answer.
- **Per mole of NaOH throughout.** Hvarf 2 is written as the net ionic equation, and its ΔH is per
  mole of the NaOH that reacts, so the three values add.
- **Each ΔH is printed once on the `ΔH₃` item**, by the picture of the two routes. The list above
  it names the three reactions and no values: with both, `Athuga` was off a 360 by 640 phone and
  the verdict half off a laptop. On the last item the picture stands first, so the two numbers
  and the formula are next to the field.
- `tvaer-leidir.test.ts` redoes every number from what the screen prints and holds each wrong
  method to its hint; `tvaer-leidir-screen.test.tsx` plays the screen. Drafted wording and the
  rulings: `docs/REVIEW-QUEUE.md` C38.

**Every section starts at the top of the page at any width (2026-12-22).** The menu is taller
than a laptop screen, and a section opened from its lower cards kept the menu's scroll, its title
bar above the screen (`anyWidth` on the app's `useScreenTop`; `section-hosts.test.tsx`).

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). Each of Kanna's five
cards and of the two benches' predictions has a picture that stops where its question starts:

- **System and surroundings** (`SystemView` in `KannaViews.tsx`): the book's drawing with the thing
  itself in place of the circle. A hand warmer lies in a hand, a cold pack on an ankle, and a wire is
  bent between two fists. The system is named in green, and the arrow for the heat or the work that
  crosses is drawn only once the prediction is in.
- **The two cups** stand to scale: twice the water stands twice as high, and the thermometers read
  before the reaction until the student has said.
- **The ledger's cup** shows what the water took up and asks for the reaction's q.
- **The benches** (`VarmabekkurApparatus.tsx`): the 250 mL beaker with a thermometer whose column
  follows the temperature, and the open beaker, which shows where heat leaves it afterwards.

The energy diagrams of parts 1 and 2 are graphs and keep their plain lines, on a light ground now.

## The clarity review (2026-12-26)

Siggi asked that every word and picture explain itself and mean the same in every game
(`docs/game-ux-standard.md`, "What means what"; `docs/REVIEW-QUEUE.md` C84). What it left here:

- **ΔH of an equation as written is in kJ, everywhere.** `kJ/mól` is for one mole of a substance:
  ΔH°f, a bond energy, and what the benches find. Part 1 wrote kJ/mól over an equation it had just
  doubled. A reaction's own value is `ΔH°`, as the book writes it, not `ΔH°rxn`.
- **ΔH is red and points down for útvermið, blue and up for innvermið**, in part 1's diagram and in
  part 2's staircase (`EnergyPathwayDiagram`). The staircase was one blue line, down steps too,
  beside a key that says blue is innvermið. Each arrow is one card, by the number on the card
  (`data-step`), its axis is named `Heildar-ΔH (kJ)` and carries round marks, and it has no `Σ = …`.
  Its numbers are printed as the cards print them (`kjLabel`).
- **Part 1's diagram names each level with the equation as it is set**, doubled when it is doubled.
  Where the picture would answer the question it stops at the start level with a `?`.
- **`Notation` lowers the f of ΔH°f** in the texts of part 3, which are plain strings.
- **Ammonia's one-step arrow** is 46 kJ on a scale of 1 170, so the gap it crosses is drawn a second
  time, enlarged, in a frame (`data-lens`). The arrows themselves stay to scale.
- **The mistakes of part 1** (`MISCONCEPTIONS`) name the mistake. They stated the rule, under a label
  that says `Algeng villa`.
- **Each bench says what `Lokahiti` is** where it asks for it: the reading furthest from the start.
  The readings turn back, and the last one was as likely a guess. It also says where q(heild) came
  from, and what a minus in `Munur` means.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: two given equations combined into a third, ΔH° from
myndunarvermi and then the heat from a mass, and a calorimeter measurement. Nothing is counted, so
it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`). None of it comes from a
class test. `paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

- **Icelandic only since 2026-12-24** (Siggi: the switcher and the English and Polish text are
  removed from the nine games that had them), which closes the old question here and the Polish
  block's wait for a teacher. `LanguageSwitcher`, `useGameI18n` and `src/i18n.ts` are gone. The
  switcher only ever changed part 3's play screen, so each part 3 challenge in `Level3.tsx` now
  carries its own `title`, `description`, `hint` and `explanation`, the `is` block's text word for
  word, and the level's labels are written where they are shown. A student who once chose English
  or Polish still has `kvenno-language` saved; nothing reads it here, and
  `icelandic-only.test.tsx` holds the menu and part 3 to Icelandic with each value in it. The
  game is in `STRIPPED` in `packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts`.

**Fixed 2026-11-15** (year-2 audit, Phase 0). Part 3 challenge 4 gave ΔH° for
S + O₂ → SO₂ and asked for ΔH°f(SO₂), which is the same number, so it printed its answer. It is now
2CO + O₂ → 2CO₂ with ΔH° = −566,0 kJ, twice the book's combustion enthalpy of CO (−283,0,
kafli 5, m68727). The student works ΔH°f(CO) = −110,5 back from it and ΔH°f(CO₂).
`level3-display.test.tsx` holds it. The diagrams printed every ΔH to a whole kJ, so part 2
puzzle 3's staircase read −1367 beside a card saying −1366,8, and part 1's state-path panel
showed −394 and −111. Their labels now keep one decimal where the value has one
(`utils/kj-label.ts`, `kj-label.test.tsx`). Methane, which the plan first named for challenge 4,
was not used: challenge 1 is methane's combustion and prints ΔH°f(CH₄). The new wording was
drafted by Claude.

**Fixed 2026-12-26** (Siggi, from the live page). The panel under part 1 named its routes
`Bein leið`, `Gegnum CO`, `Gegnum H₂O(g)` and `Gegnum atóm` with no equation in sight, so the middle
one read as making water by way of water. The numbers were right and the vapour was meant, but the
steps' equations stood in the data and were never printed. Its switch, `Sýna saman`, moved two of
the graph's lines by three units and did nothing else, `−393,5` was cut off at the graph's edge, and
each step's ΔH stood at a point whose height was the running sum. Now both routes are always on
screen and written out, and the switch is gone. `data/state-paths.ts` holds the three examples and
works every ΔH out from `@shared/data/thermo`, which gained rows for the lone atoms N(g) and H(g).
Ammonia's way round has two steps now, all bonds broken and then all made, where it had three, so
every example is one step against two. `state-paths.test.ts` holds the steps to their sum as
equations and as printed numbers, and `state-path-panel.test.tsx` what the panel shows. The wording
was drafted by Claude.

**Closed.** The hint penalty (2026-08-26), the formation-enthalpy source (decision 9), the running
score (decision 1 (b)), and decisions 75–79, all above. The closing screen opened after part 3 whatever else was played (found and fixed 2026-11-02); the screen itself left on 2026-12-23, since the standard has no "all done" screen. Part 2 puzzle 4's hint called NO a `millistig`; it says `milliefni` since 2026-11-02, and `icelandic-text.test.ts` bans the other word.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **The translation keys nothing read went with `i18n.ts`** (2026-12-24): `game.*`, `intro.*`,
  `levels.level1.*`, `levels.level2.*`, `progress.*`, `formulas.*` and `credits`. Only
  `levels.level3.name` and `level3.*` were on screen, and those are in `Level3.tsx` now.
- **Part 1 shows one hint tier of four.** Each challenge carries `TieredHints` (`topic`,
  `strategy`, `method`, `solution`), and the level renders `hints.method` only.
- **`'compare'`** in part 3's `Challenge['type']` union is used by no challenge.
