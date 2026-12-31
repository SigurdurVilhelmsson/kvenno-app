# Einingakeðjan

Year 1, chain position 10 — the capstone after Lausnir.

A student is given a measurement they can picture (a strip of magnesium ribbon, a teaspoon of
salt, an antacid tablet), a target unit, and a pool of ratios. They build a chain of ratios from
the measurement to the target, press **Athuga**, and watch the units cancel one step at a time.

This is not a replacement for `1-ar/dimensional-analysis`. That game teaches the _mechanic_ on
metric prefixes with no chemistry load, at chain position 1. This one _applies_ it to molar mass,
Avogadro's number, molarity, density and mole ratios from a balanced equation — which is why it
sits at the end of the year, after every one of those has been taught.

## Sets, on the one interface (2026-12-22)

The game follows `docs/game-ux-standard.md`: a menu of `MenuCard`s, a `SectionBar` on every
section, the fixed words on every button, and a `ResultScreen`. A set of chains is not counted, so
it reads `Lokið`; the one counted section is `Getur svarið staðist?`, below. The problems are in
sets (`SETS` in `data/problems.ts`), because the course
reaches them at three different times (`docs/REVIEW-QUEUE.md` C41):

| Set                               | Opens from                   | Problems           | When the course reaches it       |
| --------------------------------- | ---------------------------- | ------------------ | -------------------------------- |
| `2. Keðjur í tveimur skrefum`     | menu card 3                  | A1, A3, A4, A5     | stoichiometry (3.6), two steps   |
| `3. Lengri keðjur með efnajöfnum` | menu card 4                  | B1, B2, B4, B5     | stoichiometry, with an equation  |
| `Keðjur með mólstyrk`             | the `Æfing` card             | A2, L1, B3, L2, B8 | after solutions, a chapter later |
| `Keðjur í títrun`                 | `?sett=titrun`, no menu card | B6, B7             | year 3 (Siggi, 2026-12-22)       |

- **`Keðjur með mólstyrk` opens on a teaching page**, molarity as a ratio with two directions,
  ending `Byrja`. That lesson was one of part 1's three while the game was one block; part 1 now
  teaches molar mass and density, which is all parts 2 and 3 use. L1 and L2 are new problems, and
  B8 (gravimetric, no molarity) is last in the set because the course teaches it with solutions.
- **`Keðjur í títrun` has no card on this menu.** Titration is third-year material, so the two
  titration problems open only at `/efnafraedi/1-ar/games/einingakedjan.html?sett=titrun`, the
  address pH Títrun links to under its part 3 card. **The set's way back leads to pH Títrun**
  (Siggi, 2026-12-24): `← Til baka`, Escape at the board and the result's `Til baka í valmynd`
  all open `/efnafraedi/3-ar/games/ph-titration.html`, since a student reaches the set from that
  menu alone and this game's menu does not show it. The address is `TITRATION_GAME_HREF` in
  `src/leave.ts`, beside `leaveFor`, the one place the game leaves its page from code; a test in
  `sets.test.tsx` stands in for it, since jsdom does not navigate, and holds the address to a
  game the build emits.
- **Kanna's `Áfram` waits for three things to be tried** (a ratio turned over, the wrong molar
  mass placed first, two ratios in a row), listed on the page and ticked as each is done. Until
  2026-12-22 the button was live from the start, so the phase could be passed unread.
- **The board's row is `Athuga`, with `Vísbending` beside it until the hint is open.** An open
  hint stays open while the chain is changed. `Hreinsa keðjuna`, grey, is in the chain's own group.
- **Part 2 predicts, then sees**: `Athuga` asks which unit the chain will end in, the student picks
  one and presses `Sjá hvað gerist`, and the outcome says `Spáin stóðst` or `Spáin stóðst ekki`.
  Until 2026-12-22 a tap on an option committed it; now a pick can be changed before it counts.
- **A repair is picked, then checked with `Athuga`.** A wrong one is told why and asked again with
  `Reyna aftur`; its explanation does not name the right repair. A right one has `Áfram`, which
  brings the board back with the repair made.
- **A chain that works** has `Næsta` (`Sjá niðurstöður` on the last problem).
- **What left the menu:** the heading `Fjórir áfangar`, the paragraph on what the student will be
  doing and the `Þú lærir` list. The sentence under the header, `Af hverju einingakeðjur?`, the
  Námsleiðin line and the chapter line stay.

## The route before the numbers (2026-12-25)

Two sections beside the chains (`docs/REVIEW-QUEUE.md` C80). A chain asks the student to plan and to
calculate at once; these take one of the two at a time.

**Flæðiritið** (`LeidakortScreen`, `data/leidakort.ts`) stands between parts 1 and 2. Nothing is
counted and it ends `Lokið`. Six pages:

1. A prediction: 1,00 L of petrol weighs 0,69 kg. What does the carbon dioxide from it weigh?
   2,13 kg, since its 0,58 kg of carbon takes up 1,55 kg of oxygen from the air.
2. The map itself, from mL of C₈H₁₈ to g of CO₂. A station is one unit of one substance: two
   columns, one for each substance, and four rows, mL, g, mól and particles. A leg between two
   stations is a ratio. Here every leg is drawn and each station shows its amount once reached.
3. A second prediction: aluminium has the coefficient 4 and its oxide 2. Does 4,0 g of aluminium
   give 2,0 g of oxide?
4. to 6. Three maps with no legs drawn: grams to grams, molecules of a product back to grams of a
   reactant, and grams to millilitres. A leg shows when the student takes it.

- **Any route that gets there is a route.** A longer one, through the particles on both sides, is
  accepted, and the page then names the shortest. A tap on a station that no single ratio reaches
  moves nothing and says why.
- **The legs between the substances run from mól to mól and from particles to particles, never from
  gram to gram.** part 1's last box used to say `aðeins á milli móla`; it now says moles or
  molecules, since the map shows both.
- **The amounts are worked out** from the molar masses and from isooctane's density, 0,692 g/mL,
  which is the book's stand-in for petrol (`ch05/m68727`). The page says so.
- **The name is the book's word** for a chart of the steps in a calculation (`ch04/m68713`), Siggi's
  ruling of 2026-12-25. The files keep the name it was built under, `leidakort`.

**Getur svarið staðist?** (`StenstScreen`, `data/stenst.ts`) stands after part 3 and is counted,
`N af 8 rétt`. The student gets a question and an answer someone else worked out, and says what
holds: `Einingin er röng`, `Efnið er rangt`, `Stærðin er röng` or `Svarið getur staðist`. A page
before the items teaches the three checks in that order on one example.

- **Two answers in eight hold**, and both look wrong at first: a huge number of iron atoms in one
  milligram, and more oxygen than hydrogen by weight. Without them a student could take every odd
  number for an error.
- **The options keep their order**, the order the checks are made in. The right place moves
  between items, and a test holds that each is right twice and never twice in a row.
- **A first wrong try says what holds** in the check the student picked, such as
  `Svarið er í þeirri einingu sem spurt var um.`, never which check fails. The second wrong try
  prints it.
- The wrong answers are worked out from the slip that makes them, such as dividing by Avogadro's
  number instead of multiplying.

## What it fills

`apps/games/1-ar/CURRICULUM_REVIEW.md:190` — "the mole is introduced at position 4 and then
abandoned … mass-to-mass stoichiometry, the most exam-relevant Y1 skill, is practised nowhere."
The February recommendation to add g→mol contexts is still logged as the highest-value open
content item (`:202`), and `docs/plans/2026-08-16-games-roadmap.md:117` lists the mass→mole→mass
bridge as built, lost, and unplaced in any phase. Problems B1–B5 are that bridge.

## The one design decision everything else follows from

**Correctness is derived from the units, never compared against a stored answer key.**

A unit carries a _species_: `mol Mg` and `mol O₂` are different units and do not cancel. Reaching
for the molar mass of the wrong substance is the commonest stoichiometry error, and tagging units
is what makes the engine catch it rather than quietly returning a plausible wrong number. Molarity
tags the solution too (`L NaOH(aq)`), so the molarity of the wrong solution fails the same way.

Three things fall out of this for free:

- **Any valid path solves.** Two commutative ratios can be placed in either order. The older game
  compares the chain against a `correctPath` array, so it marks one order wrong and then
  misattributes it to an inverted factor (`CURRICULUM_REVIEW.md:125`, B11).
- **The diagnosis is computed, not authored**, so the wording on screen can never describe a
  different error than the one the chain actually made.
- **Authoring a problem is a start quantity, a target unit and a card pool.** `expectedValue` in
  `data/problems.ts` exists only so the test suite can check the engine against the chemistry; the
  game never reads it.

## Other decisions worth knowing

- **Pool cards are equivalences, not fractions.** `24,31 g Mg = 1 mol Mg` is a fact; which way up
  to write it is the student's decision when they place it. That makes "the ratio is upside down"
  a move inside the game rather than a different card they should have picked.
- **A bad step is not blocked.** The chain runs, the nonsense unit (`g Mg·g Mg / mol Mg`) is
  rendered, and only then does the game ask what needs fixing. Letting a student build the wrong
  artefact and look at it is the strongest teaching moment in Year 1
  (`CURRICULUM_REVIEW.md:159`); an up-front block tells them they are wrong before they have felt
  why.
- **No number is ever typed.** The student builds the path; the engine computes the value. This
  keeps the game on one skill and sidesteps two shipped defects it would otherwise inherit — B9
  (`parseFloat` rejects the Icelandic decimal comma) and B13 (an absolute 0,01 tolerance).
- **Significant figures are not graded.** The older game demands them and teaches them nowhere
  (`CURRICULUM_REVIEW.md:54`).
- **Hints are free and never counted.** Guarded by a test that fails if a cost string appears.
- **No scoring, timers or streaks.**
- **A prediction comes before the chain runs in part 2.** Which unit survives? It is what
  stops the phase being beatable by shuffling cards until the game turns green. The correct answer
  is what the student's _own chain_ produces, not the target — predicting your own broken chain is
  worth crediting. The chain is shown, read-only, beside the question; until 2026-09-23 it was
  not, and the question told the student to look at a chain that was off screen.
- **A card prints exactly the value the engine multiplies by** (`formatStated`), not a rounding of
  it. Until 2026-09-23 cards showed `6,02 × 10²³`, `106`, `100,1` and `159,7` while the engine used
  `6,022 × 10²³`, `105,99`, `100,09` and `159,69`, so a hand check of B3 or A4 missed the printed
  answer in the last digit. Computed results still round to four figures (`formatNumber`).
- **The fix-it question is shuffled.** `correctionPrompt` lists the options in a fixed order per
  branch; `ChainBuilder` shuffles them once per prompt, as it does the pool and the prediction
  options.
- **A chain that stops short is told how many cards it still needs, counted in its own pool**
  (`stepsToTarget`). Until 2026-09-23 it was always told "eitt hlutfall í viðbót", which was false
  after the first card of every three- and four-step problem, and after any wrong turn.
- **B4's ethanol is in a small bottle (fixed 2026-10-23, decision 62 (a)).** The scenario put
  25,0 mL of ethanol in one dose of hand sanitiser, about ten times a pump's worth. It now reads
  `Í lítilli flösku af handspritti eru um 25,0 mL af etanóli`, every number kept;
  `problems.test.ts` holds it.
- **After a wrong turn, the shortest repair counts as right (fixed 2026-10-23, decision 61 (a)).**
  `correctionPrompt` used to diagnose from the failing step alone: a clean chain that stopped short
  was always told to add a card, and an upside-down card always told to flip. On B1,
  `g Mg → mól Mg → mól O₂` was told to add three more cards, which works only by doubling back,
  and an overshoot (`g MgO → kg MgO`) was told removal moved it away from the target. Now the
  wrong-unit branch compares `stepsToTarget` from the chain's end with it after dropping the last
  card, and marks _Fjarlægja síðasta hlutfallið_ right when that is shorter; a tie keeps _Bæta við
  hlutfalli aftast_ (no shipped pool has one). An upside-down card is worth flipping only if,
  flipped, it is on a shortest route; otherwise removing it is right, including a card placed after
  the chain had reached the target. Every explanation is chosen by the same comparison, so
  `Þá færirðu þig lengra frá markinu` and `Hlutfallið sjálft er rétt valið` appear only where they
  are true. Choosing the removal on a clean chain takes its last card off
  (`ChainBuilder`'s `applyFix`). `shortest-repair.test.ts` plays every part 3 distractor, and every
  broken chain of up to three cards on every problem, against an independent count of the cards
  left to place; `correction-and-prediction.test.tsx` plays the B1 case on the board.

## Layout

The code and the saved progress call the three parts `skilja`, `aefa` and `beita`: until 2026-12-28 the
cards said Skilja, Æfa and Beita.

```
src/
├── engine/units.ts    # UnitToken, Quantity, Equivalence, applyRatio, cancellation, formatting
├── engine/chain.ts    # solveChain, correctionPrompt, predictionOptions
├── data/ratios.ts     # the equivalence pool, grouped by kind
├── data/problems.ts   # 15 problems and SETS, which says which set poses each
├── data/leidakort.ts  # The map's journeys, legs, amounts and its two predictions
├── data/stenst.ts     # The eight answers to judge, and what is said after a wrong try
└── components/        # The menu lives in App.tsx; ExploreScreen, UnderstandScreen,
                       # LeidakortScreen (with LeidakortViews), StenstScreen, SolutionsSet
                       # (the molarity page, then its set) and ChainBuilder are the screens;
                       # Lesson is one ratio taught both ways up; UnitText holds a unit and its
                       # substance on one line inside prose; ChainRow is the chain as built, one
                       # sideways-scrolling row on a phone
```

## On a phone

The vertical-scroll pass (`docs/plans/2026-09-23-vertical-scroll-design.md`, §4). Every change is
behind `phone:`, `phone-land:` or `pin:`, or a script check of the same queries, so a desktop window
renders as before.

- **The chain is one row** (`ChainRow`) that scrolls sideways, with faded edges where it has more,
  and scrolls to each new card. Its height no longer grows with the chain.
- **Every set's board, on a portrait phone:** the chain is pinned at the top of the screen
  (`TaskStrip`) and the actions, `Athuga` and `Vísbending`, follow the pool and pin to the foot of
  the screen (`PinnedActions`). They move in the DOM, not by CSS `order`, so the tab order is what
  is seen. A new card no longer jumps the page up to the chain. On a phone on its side nothing
  pins; the chain and the pool sit side by side. Measured 2026-12-22: 136 px together, 20 to 25 %
  of the screen (`PIN_USES` in `e2e/mobile-vertical.spec.ts`).
- **Kanna** has no pinned strip: with the result under it, the strip would pass the 28 % budget and
  never pin. The chain, its result and _Hreinsa keðjuna_ are brought in after each card, and on a
  phone the three suggestions follow the intro.
- **After each tap focus moves** to what changed (the prediction, its feedback, the worked
  solution, the correction, the explanation of a fix, the verdict, the new problem), never to the
  button that follows. That button ignores a press within 400 ms of appearing (`useArmedAfter`), so a
  double tap cannot skip what the first tap brought up. The correction shows the step that broke the
  chain together with the fixes.
- **The board is guarded too, once the student comes back to it** (after `Áfram` under a repair
  or `Næsta`): the pinned bar sits where those buttons were, and without the
  guard the second tap of a double tap ran the chain just repaired, unread.
- **The repair on the smallest phone (375×548):** the verdict that says why the chain failed stays
  on screen with the repairs, and under both `Athuga` ends 20 px below the screen. It fits 360×640
  and 390×664 whole. The recorded loop leaves the SE out, with this reason.

## Tests

`pnpm vitest run apps/games/1-ar/einingakedjan`. (This line used to give a count, which went stale
twice; the suite is the count.)

The load-bearing ones are in `__tests__/problems.test.ts`:

- every problem is **exhaustively searched** for solutions from its own pool; the shortest must
  match `expectedSteps`, and **every** solution found must produce the same value, which is the
  claim the no-answer-key design rests on;
- **mass is conserved across all four balanced equations** using the molar masses in the pool, so
  a wrong molar mass fails the suite;
- every problem must offer a distractor that cancels nothing at step one;
- `mm-NaCl` is 58,44, agreeing with `1-ar/molmassi` rather than the 58,5 shipped by `lausnir` and
  the older `dimensional-analysis` (`CURRICULUM_REVIEW.md:192`).

## Note on i18n

This game ships hardcoded Icelandic with no `useGameI18n` wiring and no `LanguageSwitcher`,
deliberately. CLAUDE.md's rule is Icelandic-only UI, and the dead-i18n question across the other
20 games is an open decision — this game does not add a 21st case to it. If that decision lands on
"finish wiring", this game gets wired then, along with everything else.

## Fixed 2026-11-15

Avogadro's number is `tala Avogadros`, as the textbook writes it, on the ratio cards (`source` and
the legend's kind label) and in two hints, where the game said `Avogadro-tala` (year-1 audit,
Phase 0 item 4). A `governed-terms.test.ts` row holds it.

## Titration and gravimetric analysis in part 3 (2026-11-15)

Siggi's Phase 4 ruling on the year-1 plan: quantitative analysis (book ch04/m68716) goes into this
game as chains, not a game of its own. Part 3 gains three of the book's problems: its titration
worked example (35,23 mL of 0,250 M NaOH to mól HCl), its end-of-section titration (the volume of
0,0105 M HBr for 125 mL of 0,0100 M Ca(OH)₂, four steps) and its gravimetric worked example
(0,6168 g BaSO₄ to grams of MgSO₄). The last division, by the sample's volume or mass, is not a
ratio card, so each `why` gives it with the book's result (0,176 M; 69,9 %). Each problem carries a
distractor a wrong turn can take (`mm-CaOH2`, `jafna-BaSO4-BaNO32`), which
`shortest-repair.test.ts` requires. Combustion analysis went to Reynsluformúlur.

Since 2026-12-22 the three are not in part 3: the two titrations are the set `Keðjur í títrun`,
opened by its address for year 3, and the gravimetric problem is last in `Keðjur með mólstyrk`.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: a chain from grams to grams, one to a count of molecules, and a chain turned the wrong way to find and mend. Nothing is counted, so it ends
`Lokið`. The screen is shared (`@shared/components/PaperTasks`). Every number is worked out from the
ones printed before it, and none comes from a class test. `paper-tasks.test.tsx` plays the section
and works out every sum again.

## The clarity review (2026-12-26)

Every screen read with the five questions of `docs/game-ux-standard.md`. The new Icelandic is listed
in `docs/REVIEW-QUEUE.md` C84.

- **`Prófa aðra leið` is gone.** Each of the fifteen problems has one shortest route in its pool,
  so the button promised a way that is not there. A test counts the routes.
- **The answer is rounded to what the measurement can bear**, `8,29 g` from 5,00 g of magnesium
  where it printed `8,289 g`. The steps above it keep a fourth figure (`formatAnswer`,
  `answerFigures`), and a line under the answer says so. Each printed step is worked from the number
  printed above it (`asPrinted`), so the solution can be followed on a calculator; a test does it for
  every problem, and moved B2 from 4,60 g to 4,50 g.
- **Kanna says to turn a card over only where that helps.** It said so of every card that cancelled
  nothing, also the molar mass of another substance, which cancels nothing either way up. The rule
  the three suggestions lead to stands under `Mundu` once all are tried. On a laptop the words
  stand beside the chain, so all of it fits one screen.
- **Flæðiritið colours a column by its role**, blue for a hvarfefni and green for a myndefni, with
  the word under the formula. It was sky for wherever the route started, so methane's map had the
  product in the colour the other maps gave the reactant. The first map says what each ratio is
  worth as it is walked. Its two marks are `Byrjun` and `Markið`, the board's own words.
- **The bar of the unknown mass is empty until the student has predicted.** A dashed box as long as
  the track suggested the answer `Meira`.
- **Wrong:** ethanol does not float on water, it mixes with it; part 1 said it floats.
  5,00 g of magnesium ribbon is a roll, not a piece.
- A prefix card says what its prefix means and that it holds for every substance, and the molarity
  page explains `(aq)`. Coefficients stand right before their formulas.
