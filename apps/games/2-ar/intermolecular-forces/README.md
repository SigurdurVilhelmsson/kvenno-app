# Millisameindakraftar

Last of the eight Year 2 games in the order the course teaches (`Námsleiðin`), after
VSEPR-rúmfræði. The game teaches the three intermolecular forces the textbook names —
London-kraftar, tvískauts-tvískauts kraftar and vetnistengi — how to tell which act in a
molecule, and how their strength orders boiling point, vapour pressure, viscosity and surface
tension. The menu cites `Kafli 10 — Efnafræði 2e`.

It is one of the three Three.js games, with `2-ar/lewis-structures` and `2-ar/vsepr-geometry`:
Part 1 can show each molecule in 3D. See [Three.js](#threejs) below before touching the build.

## Structure

Nine `MenuCard`s, none gated, in the order the topic builds (Siggi, 2026-12-28, in place of the
order of 2026-12-24): Kanna and part 1 name the forces, Hvar verkar vetnistengið? practises the one
that is hardest to see, parts 2 and 3 use them, Nærmynd leads into the phase changes, and Leysni and
the Ítarefni on solutions come last. Every section opens with a `SectionBar`; the six that count end on
the shared `ResultScreen` (`N af M rétt`) and show their best count on the card. Progress lives
under the localStorage key `imf-progress`; a level saved in points before counts were kept shows
`Lokið`.

| Card                        | Kind                  | What it holds                                                                             |
| --------------------------- | --------------------- | ----------------------------------------------------------------------------------------- |
| `Kanna`                     | predictions           | Five predictions on boiling points that lead to the hydrogen bond (below). `Lokið`        |
| `1. Greina kraftana`        | level, 10 molecules   | A teaching page, then: tick every force that acts in the molecule                         |
| `Hvar verkar vetnistengið?` | `Æfing`, 8 pairs      | Two drawn molecules: mark the two atoms a hydrogen bond acts between, or none (below)     |
| `2. Raða eftir eiginleikum` | level, 10 rankings    | 7 by boiling point, one each by vapour pressure, viscosity and surface tension            |
| `3. Skýra eiginleika efna`  | level, 10 scenarios   | 3 comparisons, 3 real-world, 2 anomalies, 2 multi-factor, four options each               |
| `Nærmynd`                   | explore, never marked | One prediction, then the vapour above five liquids, molecule by molecule (below)          |
| `Fasabreytingar og fasarit` | `Æfing`, 10 items     | Heating curves, heats of fusion and vaporisation, the phase diagram (below)               |
| `Leysni`                    | predictions           | Six fixed predictions: does this dissolve in water, or in hexane? Marked `Lokið` when run |
| `Samþynningareiginleikar`   | `Ítarefni`, 10 items  | Raoult's law, boiling and freezing points, osmosis (below)                                |

- **Part 1** (`components/Level1.tsx`) opens on its teaching page: the three forces, each with two
  drawn molecules and what draws them together, then their strengths on one scale
  (`ForcePictures.tsx`, `data/forces.ts`). `Byrja` starts the molecules. Each is a card with the molecule drawn in 2D or 3D and its molar
  mass, three tick boxes (the shared `OptionList` with `multiple`), one `Vísbending` and `Athuga`.
- **Part 2** (`components/Level2.tsx`) builds an order by tapping compounds out of a pool
  (`Tiltæk efni:`) into numbered places; a table under the places gives each compound's formula
  and molar mass. Pool and table are shuffled per problem and grading compares ids.
- **Part 3** (`components/Level3.tsx`) is one choice of four per scenario, shuffled, through the
  shared `OptionList`. It is one of the platform's gold-standard levels (real-world scenarios,
  CLAUDE.md): geckos on glass, ice floating, soap bubbles, ethanol against dimethyl ether, HF
  against H₂O.
- **Leysni** (`components/LeysniScreen.tsx`) is the standard's prediction: `Spá`, `Sjá hvað
gerist`, the beaker, `Spáin stóðst` or `Spáin stóðst ekki`, `Áfram`. Nothing is counted and
  nothing is red.
- **The two typed practices** (Fasabreytingar og fasarit, Samþynningareiginleikar) share
  `components/PracticeSection.tsx`: a teaching page with a `Kannaðu` widget, `Byrja`, then ten
  items, a number to type or a choice.
- **Kanna** (`components/KannaScreen.tsx`) and **Hvar verkar vetnistengið?**
  (`components/VetnistengiScreen.tsx`) came on 2026-12-23 and have sections of their own below.

## What matters before touching it

**One interface with every other game (`docs/game-ux-standard.md`, 2026-12-22).**

- **The words and parts are the shared ones.** `Athuga`, `Næsta`, `Reyna aftur`, `Vísbending`,
  `Byrja`, `Áfram` and `Sjá niðurstöður` come from `PracticeActions`, `ActionButton` and
  `HintButton`; `packages/shared/i18n/__tests__/ux-standard.test.ts` lists the game in `ALIGNED`
  and fails on a hand-written one. The game's own controls keep their words, in grey: the 2D/3D
  toggle, the pool, Nærmynd's `Fyrra skref`.
- **A first wrong try says what is wrong and keeps the answer back; a right second try counts; a
  second wrong try prints the answer.** What the first verdict says, per section
  (`utils/slips.ts`, with `slips.test.ts` holding each sentence true and free of the key):
  - Part 1 names the rule a wrong tick breaks (hydrogen bonds without an H on F, O or N; a
    dipole force in a non-polar molecule; London forces left out) and, if a force is missing,
    says only that something is missing. **It gives no count**, against the standard's wording
    for tick boxes: with three forces, "one is missing" is the answer. The ticks stay.
  - Part 2 says how many compounds stand in the right place, then the problem's hint. The order
    stays; `Reyna aftur` lets the student move compounds. The one problem with two compounds has
    one try, as a two-option item has.
  - Part 3 gives the chosen option's own reason, which never names the right option; the pick
    is cleared on `Reyna aftur`.
  - A typed number in the practices gets its named slip (a plateau left out, J for kJ, the
    change given as the point, a forgotten van 't Hoff factor, …) or else the method, never the
    number. Text that is no number is asked for again in a `role="alert"` line and uses no try.
- **What draws the answer waits for the settled verdict:** part 1's polarity and H-bond badges,
  δ labels, dipole arrow and misconception note (decision 72 kept, moved from "after the check"
  to "after the last check"); part 2's boiling-point bars; part 3's `Dýpri skilningur`; the
  worked calculation in the practices.
- **Green and red only in the verdict panel.** The hydrogen bond, red until this pass, is teal
  on the teaching page and on the menu's reference table. The strength chips
  (`veikur`, `sterkastur`) left the answer controls: they ranked the forces beside the question.
- **`Leysni` is a section of its own.** It was a free pick of twelve solute and solvent pairs
  under part 2's rankings, with its own `n/m rétt`. It is now six fixed predictions
  (`PREDICTIONS` in `LeysniScreen.tsx`: salt, oil and ammonia in water; iodine, sugar and
  ethanol in hexane), never counted, and the card shows `Lokið`.
- **No "all done" screen.** `Þú hefur lokið öllum stigum!` went with the standard; the menu
  shows `N af 3 hlutum lokið` and each card its own count.
- **Enter in a typed field presses `Athuga` itself** (`PracticeSection.tsx`), so the button's
  guard against a double press after `Reyna aftur` and `Næsta` covers the keyboard: a double
  Enter cannot spend the second try. `phone-scroll.test.tsx` holds it.

**Nothing shown before the answer decides it.**

- **Part 1's badges and drawing (decision 72, 2026-10-01).** Polarity plus an H bonded to F, O or N
  fully decides which forces act, and the card used to print both beside the question. All of
  them wait for the settled verdict, and the hint is one text for every molecule. The shape, in
  2D and 3D, and the molar mass stay as the route to the answer. `answer-cues.test.tsx` holds it.
- **Part 2's pool order.** On problems 4, 5, 8, 9 and 10 the data order is the answer, so tapping
  the pool top to bottom was right on half the level. The pool and the table under the places
  are shuffled per problem (`shuffleArray`, memoised on the problem), and grading compares the
  compounds' ids, not positions. `pool-order.test.tsx` fails against no shuffle and against a
  shuffle that graded positions.
- **Part 3's options are shuffled** per scenario; grading reads the option picked, not its place.

**The drawing has to teach the right chemistry.** The dipole arrow pointed at the δ+ end on every
polar molecule, and the layout put the first-listed atom in the middle (CO₂ as C=O=O, HCl with the
hydrogen in the middle). The arrow is now derived from the δ+ and δ− atoms as drawn
(`src/utils/imfConverter.ts`), and the layout follows the data's positions.
`molecule-drawing.test.tsx` reads the rendered drawing, not the data; `imfConverter.test.ts` holds
the converter.

**Feedback names the mistake made.** part 1's misconception note fell through to a molar-mass note
for choosing hydrogen bonds on chloroform and for leaving out London forces on a polar molecule;
it now picks the H-bond or the polar note (`misconception.test.tsx`). A part 2 explanation that
says a compound has the lowest or highest molar mass is checked against the masses the problem
shows (`explanations-match-data.test.ts`; problem 2 once contradicted its own table).

**No score, and hints cost nothing.** A right answer was worth 15 points unaided and 8 after the
hint in parts 1 and 2, 12 against 6 in part 3. The charge went on 2026-10-01 (PR #79) and the points
with decision 1 (b) on 2026-10-03 (PR #85). `hint-cost.test.tsx` plays each level with the hint
open and requires the same count; `level-results.test.tsx` holds the shared result screen, the
counts on the menu cards, the best run kept and old points shown as `Lokið`.

**Text: Icelandic, governed terms, a decimal comma.** `icelandic-text.test.tsx` scans the source and
plays every section through, right answers and two wrong tries. What it holds:

- **Molar masses and energy ranges print with a comma** (HCl's `36,5`, London's `0,05 til 40 kJ/mól`),
  through `formatDecimal`; no section's rendered text may contain a digit, a full stop and a
  digit.
- **No English**: the forces carried English subtitles, and an undefined English acronym for the
  dispersion force appeared once.
- **HCl and HF are `Vetnisklóríð` and `Vetnisflúoríð`** (decision 14, 2026-10-02): the game had
  named them by their solutions' names beside the pure compounds' boiling points. This is a
  per-game ban in the test, not a platform row, since the solution names are right elsewhere.
- **Vapour pressure is `gufunarþrýstingur`** (decision 18, four sites, one in capitals), and
  `tvískaut` for dipole, `tengi` for a chemical bond, `skautunarhæfni`, `eðlismassi`, `jónaefni`,
  and the masculine `leysir` for a solvent, among its 32 banned patterns.
- **Platform rows that swept this game** (`governed-terms.test.ts`): `London-kraftar` and
  `London-dreifikraftar` hyphenated (decision 74, about 15 sites; the bare label `London`
  stays), `ferflötungur` (decision 124), `ótengd pör` for lone pairs, and `leysni`, which replaced a
  `Leysanleiki` label in the solubility tool.

**Part 3 content rulings (decision 73, 2026-10-23).** Challenge 6 is `Ediksýra eða asetaldehýð`
(it had named vinegar, used an English `vs.` and a word in neither the book nor the glossary);
challenge 7 dropped an unidentified adjective for ice's structure (`challenge-names.test.ts`); and
challenge 3's "water is heavier" distractor now talks about the mass of a molecule, since a litre of
water is denser than the acetone and petrol the scenario names
(`water-lighter-per-molecule.test.ts`).

**Phone and laptop layout.** part 2's boiling-point bars print each temperature outside the clipping bar, which had cut CH₄'s minus
sign off (`boiling-point-labels.test.tsx`). Every section opens at the top of the page with its
`SectionBar` title focused, at every width; a new item arrives with its start and `Athuga` on
screen, and a verdict with `Næsta` (`phone-scroll.test.tsx`, and the loops recorded in
`e2e/mobile-game-screens.ts`). Measured item by item on 2026-12-22:

- **360 by 640 and 390 by 664:** every item of every section fits with its button. Part 2's
  table prints the molar mass beside the formula on a phone for that.
- **375 by 548 (the small iPhone):** the practices and Leysni fit. In the three levels the
  tallest items do not: three molecules of part 1 (CH₄, CCl₄, CHCl₃) open with the top of the
  drawing up to 91 px above the screen, and four rankings of part 2 and two scenarios of part 3
  leave `Athuga` up to 70 px under it. Their loops are recorded for the two ordinary phones
  and landscape, with the reason beside each.
- **In the build server's font**, which is wider, part 3's first scenario was 98 px taller and
  lost `Athuga` at 360 by 640: the card is tighter on a phone for that, and its reveal falls
  back to the card from its title down. Measure in both fonts
  (`FONTCONFIG_FILE=/tmp/fc-ci/fonts.conf`, memory note `local-e2e-in-cloud`).
- **`Reyna aftur` in part 1 returns the page to where the molecule arrived** (the card's top,
  then down by the least that shows `Athuga`); left alone the page rested at its foot with the
  drawing above the screen.
- **On a laptop** (1366 by 657 and 1440 by 789, every item measured) the molecule, the places
  and the scenario sit beside their controls (`useIsWide`), and each item has its button and
  its verdict on screen.

**The language switcher was stripped on 2026-09-19**: the game had no `t()` call, and its `i18n.ts`
was deleted. `packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts` lists this game and
fails if either returns.

## Three.js

`vite.config.ts` passes `singleFile: false`, so the build emits `intermolecular-forces.html` plus
`assets/intermolecular-forces/` (a hashed entry, a hashed stylesheet, the deferred 3D chunks and the
bundled label font). **Deploy them together**; the HTML alone cannot boot. Only part 1 uses 3D: its
`2D`/`3D` toggle renders `MoleculeViewer3DLazy`, imported from
`@shared/components/MoleculeViewer3D`, never the components barrel. Three.js loads only when a
student opens the 3D view.

What guards that, all shared with Lewis and VSEPR and written up in CLAUDE.md (the Three.js
code-split, drei barrel and 3D labels sections):

- `scripts/check-lazy-3d.mjs` runs inside `pnpm build` and fails if any chunk a first page load
  fetches holds Three.js.
- `e2e/threejs-lazy-loading.spec.ts` checks the boundary in a browser; `e2e/threejs-labels.spec.ts`
  serves the production CSP, refuses off-site requests and waits for the viewer's `aria-busy` to
  clear, so the atom labels must render. **Wait on `aria-busy`, not on the canvas**, in any new 3D
  test.
- A browser that refuses WebGL gets a panel message inside the viewer instead of losing the whole
  game (`molecule-viewer-3d-error.test.tsx` in the shared package).

The viewer's hint reads `Dragðu til að snúa; klíptu eða skrunaðu til að stækka` (decision 8, one
wording for both devices, in all three 3D games).

## Layout

```
src/App.tsx                              menu (MenuCards), progress (localStorage key imf-progress)
src/main.tsx, src/styles.css
src/components/Level1.tsx                part 1: teaching page, the 10 molecules, 2D/3D view
src/components/Level2.tsx                part 2: the 10 ranking problems
src/components/Level3.tsx                part 3: the 10 scenarios
src/components/LeysniScreen.tsx          Leysni: six predictions, PREDICTIONS
src/components/KannaScreen.tsx           Kanna: five predictions, data/hydrides.ts
src/components/KannaPictures.tsx, Alcohol.tsx  the pictures on Kanna's cards
src/components/HydrideGraph.tsx          Kanna's graph of boiling point against period
src/components/LeysniPicture.tsx         what goes into the glass, and what comes of it
src/components/OpeningPicture.tsx        the bubble on Nærmynd's opening card
src/components/VetnistengiScreen.tsx     Hvar verkar vetnistengið?: data/vetnistengi.ts,
                                         engine/vetnistengi.ts
src/components/PairView.tsx              two drawn molecules, atoms to mark, the dashed bond
src/components/NaermyndScreen.tsx        Nærmynd, with data/naermynd-steps.tsx, engine/naermynd.ts
src/components/PracticeSection.tsx       the practice loop the two Æfing cards share
src/components/FasarScreen.tsx           Fasabreytingar og fasarit: data/fasar.ts, engine/fasar.ts
src/components/LausnirScreen.tsx         Samþynningareiginleikar: data/lausnir.ts, engine/lausnir.ts
src/components/ForcePictures.tsx         part 1's page: the three forces drawn, and their strengths
src/data/forces.ts                       the three forces' words, examples and strengths
src/utils/worked.ts                      the pieces of a worked calculation
src/data/vapour-pressure.ts              the book's vapour pressures for Nærmynd
src/utils/imfConverter.ts                part 1 molecule data → AnimatedMolecule, dipole derived
src/utils/slips.ts                       what a first wrong verdict says in parts 1 and 2
src/__tests__/playthrough.tsx            plays any section: right, wrong, second try, twice wrong
src/__tests__/                           second-try, slips, level-results, leysni, hint-cost,
                                         answer-cues, misconception, pool-order, molecule-drawing,
                                         imfConverter, explanations-match-data, challenge-names,
                                         water-lighter-per-molecule, book-electrostatic,
                                         icelandic-text, clarity, worked-lines,
                                         boiling-point-labels, phone-scroll, naermynd, fasar,
                                         fasar-screen, lausnir, lausnir-screen, extras-marked,
                                         hydrides, kanna-screen, vetnistengi-engine,
                                         vetnistengi-screen;
                                         next-guard-clock.ts is a helper
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/intermolecular-forces`): the render tests need the root
config's DOM environment.

## The drawings (2026-12-26)

Every picture is drawn in the shaded style (`docs/drawing-style.md`, Siggi's ruling), and each of
the twelve prediction cards has one that stops where its question starts:

- **Kanna:** the four hydrides of group 14 on their molar masses (`GROUP_14_MASSES`, the worked
  example's), the graph with a question mark in steps 2 and 3 as before, the two alcohol and ether
  molecules with `Suðumark ?`, and two water molecules with the covalent bond at 100 % and the
  hydrogen bond at `?` (`KannaPictures.tsx`, `Alcohol.tsx`).
- **Leysni:** the substance, the solvent, and the glass they are put into (`LeysniPicture.tsx`),
  which opens on one even liquid, a layer on top, or a solid on the bottom. The looks are per item.
- **Nærmynd:** the bubble (`OpeningPicture.tsx`).

A molecule is drawn by
`SmallMolecule` or, larger and with its lone pairs, by `AnimatedMolecule`.

## Nærmynd (2026-11-15)

The amber card before Fasabreytingar og fasarit opens a particle view of liquids in closed flasks at 20 °C,
built on the template in `docs/particle-view-template.md`. Nothing in it is graded or stored.

- **The misconception it targets:** that boiling breaks the molecule, water into H₂ and O₂. The
  molecules are drawn whole in the liquid, in the vapour and in the bubbles of boiling water.
- **Every pressure is the book's,** in `data/vapour-pressure.ts` with a test: the four alcohols
  from the table in ch10/m68768 (20 °C by its header, though its summary line says 25 °C), and
  water from appendix m68863 (2,33 kPa at 20 °C, 101,3 kPa at 100 °C). The book prints no
  number for diethyl ether or methane, so the plan's water-against-methane pair became water
  against the alcohols; methane is a gas at 20 °C and has no vapour pressure to compare.
- The vapour holds one molecule per kPa, rounded (`engine/naermynd.ts`), and the screen says the
  real vapour is far thinner than the liquid. The liquid is drawn the same for every substance.
- The book spells the term without `-nar-`; the platform's word is `gufunarþrýstingur`
  (decision 18), and the comment in the data file avoids quoting the book's spelling, which the
  term guards would refuse.
- **It opens on one prediction (2026-12-23):** what is inside the bubbles of boiling water? The
  options are the elements (H₂ and O₂), air, water vapour and nothing; the outcome is the flask
  of boiling water with whole molecules in its bubbles, and then the five scenes as before. It
  is the shared `PredictionStep`, asked on every opening, never stored and never counted, and
  the card carries no result before or after. `PREDICTION` in `data/naermynd-steps.tsx`.
  Since 2026-12-26 a picture stands above the question, one bubble of the boiling water in close
  view with a question mark in it, and it opens on whole molecules.

- **On a laptop each scene fills the screen and stays put (2026-12-24).** Siggi found pH Títrun's
  Nærmynd needing a scroll on his laptop, with the page jumping on `Áfram`. Here step 3's four
  alcohols stood two by two with the lower pair under the fold at 1366 by 657, and `Áfram` stood
  up to 116 px higher or lower from one step to the next.
  It follows the pattern the Year 3 views took that day: the two columns are one grid marked
  `data-scene`, at least as tall as the screen (`min-h-[min(calc(100dvh-1.5rem),40rem)]`), with
  the step row at its foot (`mt-auto`). The scene is brought to the top of the screen as the
  prediction is left and again on each step (`revealTop` with `always`, in `NaermyndScreen.tsx`),
  so the bar, the heading and the step chips scroll off above it and focus goes to the step's
  heading. The card is `max-w-6xl` on a laptop. A phone is unchanged.
  `__tests__/naermynd-laptop.test.tsx` holds the structure and `e2e/naermynd-laptop.spec.ts`
  measures the fit in a browser at 1366 by 657 and 1280 by 593, as for the Year 3 views.
  The four alcohols stand in one row from 1280 px wide (`xl`), where the view takes three fifths
  of the card, so the series reads left to right; on a narrower laptop they stay two by two and
  each flask is held to half the screen's height. Measured in Chromium from 1024 by 600 to 1920
  by 969, in the default font and in CI's: every scene whole, the page still and `Áfram` at one
  place on all five steps.

## Kanna (2026-12-23)

The first card, built for the course's week on millisameindakraftar: five predictions that lead
from the size trend to the hydrogen bond before part 1 asks which forces act. Each is the shared
`PredictionStep`; nothing is counted, and the card says `Lokið` once all five are made
(`kannaDone`).

1. **Group 14.** How does the boiling point change from CH₄ to SnH₄? It rises with each: London
   forces grow with the molecule.
2. **Water.** The graph shows H₂S, H₂Se and H₂Te and extends their trend to a question mark where
   H₂O should boil. Does water follow it? It boils far above.
3. **NH₃ and HF.** The same for groups 15 and 17. Neither follows its trend, and the answer
   names the hydrogen bond for the first time.
4. **Ethanol and dimethyl ether.** One formula and one molar mass; which boils higher? Ethanol,
   since an oxygen atom is not enough: an H must be bound to N, O or F. The two pairs are drawn,
   one with a dashed hydrogen bond and one without.
5. **Strength.** A hydrogen bond beside a covalent bond: far weaker, which is why boiling leaves
   the molecules whole. It hands over to Nærmynd's bubbles.

- **Every number is the book's and is derived on screen** (`data/hydrides.ts`,
  `hydrides.test.ts`). The book gives the hydrides' boiling points as points on three graphs
  (ch10/m68761), so the graph draws them as read to about 5 °C and **prints none of them**. What
  is printed is what the book's text states as a number: NH₃ at −33 °C, HF at 19,5 °C, water at
  100 °C, the trend values (−120, −80, −110 °C), the two isomers' boiling points from the
  module's worked example, and the 5 to 10 % of a covalent bond's strength. „Um 180 gráðum ofar“
  is the difference, rounded to ten.
- **The graph that poses a question never holds its answer.** Steps 2 and 3 draw the three heavy
  hydrides and the dashed trend; the lightest is added only in the outcome, and `setup` is the
  function form of `PredictionStep`'s prop, so one graph stands where two would
  (`kanna-screen.test.tsx` holds both).
- **„Hýdríð“ is the book's word** (ten modules use it, ch10/m68761 among them) and is not in
  `ordabok.md`; the first step says what it means.

## Hvar verkar vetnistengið? (2026-12-23)

A practice after part 1 (`tone="aefing"`). Each of eight items draws two molecules as skeletons
(`PairView`): the student taps the two atoms a hydrogen bond acts between, or `Ekkert
vetnistengi myndast hér`, then `Athuga`. It is the standard's practice loop (`usePracticeRun`,
`PracticeActions`), ends `N af 8 rétt`, and the card keeps the best run.

- **The pairs, in a fixed order:** water and water, HF and HF, methane and water (none),
  ammonia and ammonia, methanol and water, dimethyl ether and itself (none), dimethyl ether and
  water (the ether can take a bond it cannot give), ammonia and water.
- **Nothing is stored about where a bond can act.** `engine/vetnistengi.ts` works it out from
  the atoms and bonds by the book's rule: a giver is an H whose one bond is to N, O or F, and a
  taker is an N, O or F atom with a lone pair left over (valence electrons less bonds). Every
  right pair of atoms is accepted, in either order. `assertWhole` throws on import for a drawn
  molecule whose atoms do not have their usual number of bonds.
- **A first wrong try names the slip and never the place** (`slipOf`, `SLIP_TEXT`): a bond can
  form here, the two atoms are bound to each other (a covalent bond), both are in one molecule,
  neither is an H on N, O or F, both are hydrogens, the H marked is on a carbon, the other atom
  has no lone pair. The dashed bond is drawn only with the settled verdict, and a right answer
  whose atoms do not face each other in the drawing gets a line saying the molecules turn.
- **The drawings show which atom is bound to which, not the shape.** `CH₃` is one cell. Two
  atoms that are chemically alike (the two hydrogens of a water molecule) share an accessible
  name, so tests and phone paths select atoms by `data-atom`.
- **Fit, in CI's font, wrong answers on every item:** at 360×640 and 390×664 the prompt, the
  drawing, `Athuga`, the verdict and the way on are on screen with no scroll, and so at
  375×548; a laptop at 1366×657 shows the drawing beside the controls with no scroll.

## Fasabreytingar og fasarit (2026-11-15)

An `Æfing` card after Nærmynd opens a section of its own: a teaching page (the six
phase changes, the heating curve, the phase diagram) with an ungraded Kanna, then ten items on the
shared practice loop, second tries included, ending `N af M rétt`; the card keeps the best count. Year-2 plan, Phase 4: the book's ch. 10.3 (m68768,
Fasabreytingar) and 10.4 (m68769, Fasarit), which no game covered.

- **Kanna is a heating curve** of 100 g of ice from −20 °C to 120 °C, with a slider for the heat
  added. The marker stops on each plateau while the readout moves grams from ice to water or from
  water to steam, which is the point: the heat goes into the forces between molecules, not into
  the temperature. `engine/fasar.ts` (`heatSteps`, `stateAfter`) works it out.
- **Every number key is derived**, from the constants the book's own worked example uses for water
  (2,09, 4,184 and 1,84 J/(g·°C); 6,01 and 40,67 kJ/mól). The five numeric items are the book's
  135 g heating curve (416 kJ), its 94,0 g cooling (68,7 kJ), its 422 g exercise (1125 kJ),
  TiCl₄'s melting (13,0 kJ) and ethanol's ΔH(gufunar) by Clausius-Clapeyron (41,4 kJ/mól).
  `fasar.test.ts` holds each to the book within 1 % and refuses 0, the negative, double and half.
- **Slips are named**: a plateau left out (melting or boiling), only the m·c·ΔT parts, the cooling
  answer given negative, mass for moles, J for kJ and log for ln.
- **The phase diagram is drawn not to scale**, as the book draws it. The five choice items ask why
  the temperature stands still, which change is exothermic, water below its triple point, dry ice
  at 1 atm and ice under pressure.
- **Terms.** `bræðsluvermi` is the book's word (6 hits), where `ordabok.md` says
  `bráðnunarvermi` (no hits); the screen uses the book's, by the 2026-11-15 rule, and `ordabok.md`
  now does too. The rest agree: `gufunarvermi`, `þurrgufun`, `fasarit`, `þrípunktur`,
  `markpunktur`, `storknun`, `hélun`. Vapour pressure stays `gufunarþrýstingur`, Siggi's ruling
  against the book.

## Samþynningareiginleikar (2026-11-15)

**An extra** (Siggi, 2026-12-23): EFNA2EH05 teaches the forces and the phase changes with phase
diagrams, not colligative properties, so this card carries the shared mark `Ítarefni` (`extra` on
`MenuCard`). It stays and counts as before. Fasabreytingar og fasarit is taught and carries no mark.
`extras-marked.test.tsx` holds both.

The last menu card opens colligative properties, the book's ch. 11.4 (m68783), on the same
pattern: a teaching page (particles count, Raoult's law, ΔTb and ΔTf, osmosis) with an ungraded
Kanna (sucrose, NaCl or CaCl₂ in water at a chosen molality), then ten items. It sits here, after vapour
pressure, rather than in Year 1's Lausnir, because it follows from the vapour view and needs
molality (Siggi's go-ahead on the year-2 Phase 4 recommendations, 2026-11-15).

- **The eight numeric items are the book's**: Raoult's law for glycerol in ethanol (0,142 atm) and
  urea in water (23,4 torr), benzene's boiling point at 0,33 m (80,9 °C), iodine in chloroform
  (62,91 °C), nitrobenzene's freezing point at 1,85 m (−9,3 °C), glucose's osmotic pressure
  (7,6 atm), sea water (−2,1 °C, i = 2) and CaCl₂ (−0,208 °C, i = 3). `engine/lausnir.ts` holds
  the book's table of Kb and Kf.
- **A boiling or freezing point is graded on its change**, within 5 %: 1 % of 80 °C would pass
  benzene's own boiling point. A vapour pressure is graded within 0,5 %, so the pure solvent's
  is refused (23,7 against 23,4 torr). `lausnir.test.ts` checks both.
- **Slips named**: the change given as the point, a forgotten van 't Hoff factor, the pressure drop
  given as the pressure, mass fraction for mole fraction, and °C for kelvin.
- **Terms.** The section first took the book's words where `ordabok.md` differed. **Siggi ruled
  three of them back on 2026-12-29** (site text review): a mole fraction is `mólhlutfall`,
  osmosis is `himnuflæði` and its pressure `flæðiþrýstingur`, and the solute's particles are
  `leystar agnir`. `governed-terms.test.ts` holds each. The module's title stays the book's
  `Samþynningareiginleikar`. Electrolyte
  stays the platform's `rafkleyfi`, and vapour pressure `gufunarþrýstingur`.

## The clarity review (2026-12-26)

The five questions of `docs/game-ux-standard.md`, asked of every screen (`docs/REVIEW-QUEUE.md` C84
has the wording). The drawings in place of the moving panel are Siggi's choice of the same day ("Yes, in
all three").

- **One drawing for each force, and one chart.** part 1's page had three cards of text and then a
  second panel that said the same with an animation, a picker and a strength bar with no scale. `ForcePictures.tsx` draws two molecules for each force and one chart in kJ/mól.
- **No abbreviation the game does not explain:** `IMF`, `H-tengi`, `TMB`, `M=18` and `(CH₂)ₙ` are gone.
- **Two signs, two lines.** A dotted line is a hydrogen bond and a dashed one carries a graph's
  trend on; both were dashed.
- **A bond is grey.** The shared drawing coloured a polar bond blue with no key, which also hinted
  at the answer; `polar` is gone from the shared bond type. The dipole arrow stands beside the
  molecule, clear of the atoms, and says which end it points to.
- **The hints and the pictures give no answer.** Three of part 2's hints named the order or the
  compound at its end, and part 3
  printed the two alkanes' boiling points beside the question which is higher.
- **What a question needs stands with it.** The typed practices give the constants and molar masses
  after `Gefið:`, and the page teaches the equation the vaporisation item uses.
- **Every worked line follows on a calculator** from the digits printed (`utils/worked.ts`,
  `worked-lines.test.ts`), and `clarity.test.ts` holds the words above.
- **Statements put right:** a soap bubble does not show water's high surface tension, which soap
  lowers (it is a drop of water now), and not every ionic compound dissolves in water.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: three boiling points ranked, a hydrogen bond drawn, and
the halogens' states. Nothing is counted, so it ends `Lokið`. The screen is shared
(`@shared/components/PaperTasks`). None of it comes from a class test. `paper-tasks.test.tsx` plays
the section and works out every sum again.

## Open

- **Kanna, Hvar verkar vetnistengið? and Nærmynd's prediction are Claude's drafts**
  (`docs/REVIEW-QUEUE.md` C52): every sentence, whether the graphs may print the readings the
  book gives only as points, the word `hýdríð`, and whether Nærmynd should ask its prediction
  every time. On the small 375×548 phone Kanna's first three steps need a scroll of 14 to 92 px to
  reach `Sjá hvað gerist`; 360×640 and 390×664 fit whole. On a phone on its side the first step's
  graph (drawn 320 px wide there) and Nærmynd's flask fill the screen once the outcome shows, with
  `Spáin stóðst` a short scroll below, so the phone checks of those two name the picture as the
  outcome, as Rafeindabygging's do.
- **The 3D view's no-WebGL panel wording** is drafted by Claude and waits on Siggi
  (`docs/REVIEW-QUEUE.md` D2, the flaky Firefox item). It is shared with Lewis and VSEPR.
- **The old repo's `Level4.tsx` for this game was never carried over** (`ORPHANED_GAMES_ASSESSMENT.md`
  :33). Under the 2026-08-29 ruling there is no Level 4, so any of it would come in as Apply-phase
  content, rebuilt rather than restored.
- **The link from this game to Lífræn nafnagift** (functional groups and properties) was planned in February
  and never built (`docs/FEBRUARY-DECISIONS-RECOVERED.md`, "Cross-game integration").

**Fixed 2026-11-15** (year-2 audit, Phase 0): part 3 told students the gecko and the soap
bubble were "ekki rafstöðufyrirbæri", against the book (kafli 10), where every intermolecular force
is electrostatic. Those distractors became `Segulkraftar` and one on soap, which the clarity review replaced.
The water–H₂S item taught that S-H forms weak hydrogen bonds; its answer is now that H₂S forms none,
since H must be bonded to F, O or N. Part 1's London card says London forces grow with molecular
size and can outweigh the others, and the menu's strength grid says its order is the usual one, not
a rule. Guarded by `book-electrostatic.test.ts`. The new
wording was drafted by Claude.

**Fixed 2026-11-02**, found writing this file: three part 3 titles and four hints kept the English
`vs`. The titles follow decision 73's `Ediksýra eða asetaldehýð` (`Etanól eða dímetýleter`,
`n-Oktan eða 2,2,3,3-tetrametýlbútan`, `HF eða H₂O`), the hints say `og` or `á móti`, and
`icelandic-text.test.tsx` bans `vs`.

The Three.js bundle the 2026-04 tracker deferred (about 3 MB up front) was split in August 2026.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`package.json`'s description is English** ("Intermolecular Force Detective …"). No student
  sees it.
