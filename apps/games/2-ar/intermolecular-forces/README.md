# Millisameindakraftar

Last of the eight Year 2 games in the order the course teaches (`Námsleiðin`), after
VSEPR-rúmfræði. The game teaches the three intermolecular forces the textbook names —
London-kraftar, tvískauts-tvískauts kraftar and vetnistengi — how to tell which act in a
molecule, and how their strength orders boiling point, vapour pressure, viscosity and surface
tension. The menu cites `Kafli 10 — Efnafræði 2e`.

It is one of the three Three.js games, with `2-ar/lewis-structures` and `2-ar/vsepr-geometry`:
Stig 1 can show each molecule in 3D. See [Three.js](#threejs) below before touching the build.

## Structure

Seven `MenuCard`s, none gated. Every section opens with a `SectionBar`; the five that count end
on the shared `ResultScreen` (`N af M rétt`) and show their best count on the card. Progress
lives under the localStorage key `imf-progress`; a level saved in points before counts were kept
shows `Lokið`.

| Card                             | Kind                  | What it holds                                                                             |
| -------------------------------- | --------------------- | ----------------------------------------------------------------------------------------- |
| `Nærmynd`                        | explore, never marked | The vapour above five liquids, molecule by molecule (below)                               |
| `Leysni`                         | predictions           | Six fixed predictions: does this dissolve in water, or in hexane? Marked `Lokið` when run |
| `Stig 1: Greina IMF tegundir`    | level, 10 molecules   | A teaching page, then: tick every force that acts in the molecule                         |
| `Stig 2: Raða eftir eiginleikum` | level, 10 rankings    | 7 by boiling point, one each by vapour pressure, viscosity and surface tension            |
| `Stig 3: Flókin greining`        | level, 10 scenarios   | 3 comparisons, 3 real-world, 2 anomalies, 2 multi-factor, four options each               |
| `Fasabreytingar og fasarit`      | `Æfing`, 10 items     | Heating curves, heats of fusion and vaporisation, the phase diagram (below)               |
| `Samþynningareiginleikar`        | `Æfing`, 10 items     | Raoult's law, boiling and freezing points, osmosis (below)                                |

- **Stig 1** (`components/Level1.tsx`) opens on its teaching page: what the three forces are
  (the card that used to stand on the menu), then the interactive `ForceStrengthAnimation`.
  `Byrja` starts the molecules. Each is a card with the molecule drawn in 2D or 3D and its molar
  mass, three tick boxes (the shared `OptionList` with `multiple`), one `Vísbending` and `Athuga`.
- **Stig 2** (`components/Level2.tsx`) builds an order by tapping compounds out of a pool
  (`Tiltæk efni:`) into numbered places; a table under the places gives each compound's formula
  and molar mass. Pool and table are shuffled per problem and grading compares ids.
- **Stig 3** (`components/Level3.tsx`) is one choice of four per scenario, shuffled, through the
  shared `OptionList`. It is one of the platform's gold-standard levels (real-world scenarios,
  CLAUDE.md): geckos on glass, ice floating, soap bubbles, ethanol against dimethyl ether, HF
  against H₂O.
- **Leysni** (`components/LeysniScreen.tsx`) is the standard's prediction: `Spá`, `Sjá hvað
gerist`, the beaker, `Spáin stóðst` or `Spáin stóðst ekki`, `Áfram`. Nothing is counted and
  nothing is red.
- **The two practices** share `components/PracticeSection.tsx`: a teaching page with a
  `Kannaðu` widget, `Byrja`, then ten items, a number to type or a choice.

## What matters before touching it

**One interface with every other game (`docs/game-ux-standard.md`, 2026-12-22).**

- **The words and parts are the shared ones.** `Athuga`, `Næsta`, `Reyna aftur`, `Vísbending`,
  `Byrja`, `Áfram` and `Sjá niðurstöður` come from `PracticeActions`, `ActionButton` and
  `HintButton`; `packages/shared/i18n/__tests__/ux-standard.test.ts` lists the game in `ALIGNED`
  and fails on a hand-written one. The game's own controls keep their words, in grey: the 2D/3D
  toggle, the pool, the force picker on the teaching page, Nærmynd's `Fyrra skref`.
- **A first wrong try says what is wrong and keeps the answer back; a right second try counts; a
  second wrong try prints the answer.** What the first verdict says, per section
  (`utils/slips.ts`, with `slips.test.ts` holding each sentence true and free of the key):
  - Stig 1 names the rule a wrong tick breaks (hydrogen bonds without an H on F, O or N; a
    dipole force in a non-polar molecule; London forces left out) and, if a force is missing,
    says only that something is missing. **It gives no count**, against the standard's wording
    for tick boxes: with three forces, "one is missing" is the answer. The ticks stay.
  - Stig 2 says how many compounds stand in the right place, then the problem's hint. The order
    stays; `Reyna aftur` lets the student move compounds. The one problem with two compounds has
    one try, as a two-option item has.
  - Stig 3 gives the chosen option's own reason, which never names the right option; the pick
    is cleared on `Reyna aftur`.
  - A typed number in the practices gets its named slip (a plateau left out, J for kJ, the
    change given as the point, a forgotten van 't Hoff factor, …) or else the method, never the
    number. Text that is no number is asked for again in a `role="alert"` line and uses no try.
- **What draws the answer waits for the settled verdict:** Stig 1's polarity and H-bond badges,
  δ labels, dipole arrow and misconception note (decision 72 kept, moved from "after the check"
  to "after the last check"); Stig 2's boiling-point bars; Stig 3's `Dýpri skilningur`; the
  worked calculation in the practices.
- **Green and red only in the verdict panel.** The hydrogen bond, red until this pass, is teal
  on the teaching page, in the animation and on the menu's reference table. The strength chips
  (`veikur`, `sterkastur`) left the answer controls: they ranked the forces beside the question.
- **`Leysni` is a section of its own.** It was a free pick of twelve solute and solvent pairs
  under Stig 2's rankings, with its own `n/m rétt`. It is now six fixed predictions
  (`PREDICTIONS` in `LeysniScreen.tsx`: salt, oil and ammonia in water; iodine, sugar and
  ethanol in hexane), never counted, and the card shows `Lokið`.
- **No "all done" screen.** `Þú hefur lokið öllum stigum!` went with the standard; the menu
  shows `N af 3 stigum lokið` and each card its own count.
- **Enter in a typed field presses `Athuga` itself** (`PracticeSection.tsx`), so the button's
  guard against a double press after `Reyna aftur` and `Næsta` covers the keyboard: a double
  Enter cannot spend the second try. `phone-scroll.test.tsx` holds it.

**Nothing shown before the answer decides it.**

- **Stig 1's badges and drawing (decision 72, 2026-10-01).** Polarity plus an H bonded to F, O or N
  fully decides which forces act, and the card used to print both beside the question. All of
  them wait for the settled verdict, and the hint is one text for every molecule. The shape, in
  2D and 3D, and the molar mass stay as the route to the answer. `answer-cues.test.tsx` holds it.
- **Stig 2's pool order.** On problems 4, 5, 8, 9 and 10 the data order is the answer, so tapping
  the pool top to bottom was right on half the level. The pool and the table under the places
  are shuffled per problem (`shuffleArray`, memoised on the problem), and grading compares the
  compounds' ids, not positions. `pool-order.test.tsx` fails against no shuffle and against a
  shuffle that graded positions.
- **Stig 3's options are shuffled** per scenario; grading reads the option picked, not its place.

**The drawing has to teach the right chemistry.** The dipole arrow pointed at the δ+ end on every
polar molecule, and the layout put the first-listed atom in the middle (CO₂ as C=O=O, HCl with the
hydrogen in the middle). The arrow is now derived from the δ+ and δ− atoms as drawn
(`src/utils/imfConverter.ts`), and the layout follows the data's positions.
`molecule-drawing.test.tsx` reads the rendered drawing, not the data; `imfConverter.test.ts` holds
the converter.

**Feedback names the mistake made.** Stig 1's misconception note fell through to a molar-mass note
for choosing hydrogen bonds on chloroform and for leaving out London forces on a polar molecule;
it now picks the H-bond or the polar note (`misconception.test.tsx`). A Stig 2 explanation that
says a compound has the lowest or highest molar mass is checked against the masses the problem
shows (`explanations-match-data.test.ts`; problem 2 once contradicted its own table).

**No score, and hints cost nothing.** A right answer was worth 15 points unaided and 8 after the
hint in Stig 1 and 2, 12 against 6 in Stig 3. The charge went on 2026-10-01 (PR #79) and the points
with decision 1 (b) on 2026-10-03 (PR #85). `hint-cost.test.tsx` plays each level with the hint
open and requires the same count; `level-results.test.tsx` holds the shared result screen, the
counts on the menu cards, the best run kept and old points shown as `Lokið`.

**Text: Icelandic, governed terms, a decimal comma.** `icelandic-text.test.tsx` scans the source and
plays every section through, right answers and two wrong tries. What it holds:

- **Molar masses and energy ranges print with a comma** (HCl's `36,5`, London's `0,05 - 40 kJ/mól`),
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
  stays), `ferflötungur` (decision 124), `stök pör` for lone pairs, and `leysni`, which replaced a
  `Leysanleiki` label in the solubility tool.

**Stig 3 content rulings (decision 73, 2026-10-23).** Challenge 6 is `Ediksýra eða asetaldehýð`
(it had named vinegar, used an English `vs.` and a word in neither the book nor the glossary);
challenge 7 dropped an unidentified adjective for ice's structure (`challenge-names.test.ts`); and
challenge 3's "water is heavier" distractor now talks about the mass of a molecule, since a litre of
water is denser than the acetone and petrol the scenario names
(`water-lighter-per-molecule.test.ts`).

**Phone and laptop layout.** The force drawing lays itself out at the container's width below
380 units rather than scaling its labels down (`force-strength-layout.test.tsx`); Stig 2's
boiling-point bars print each temperature outside the clipping bar, which had cut CH₄'s minus
sign off (`boiling-point-labels.test.tsx`). Every section opens at the top of the page with its
`SectionBar` title focused, at every width; a new item arrives with its start and `Athuga` on
screen, and a verdict with `Næsta` (`phone-scroll.test.tsx`, and the loops recorded in
`e2e/mobile-game-screens.ts`). Measured item by item on 2026-12-22:

- **360 by 640 and 390 by 664:** every item of every section fits with its button. Stig 2's
  table prints the molar mass beside the formula on a phone for that.
- **375 by 548 (the small iPhone):** the practices and Leysni fit. In the three levels the
  tallest items do not: three molecules of Stig 1 (CH₄, CCl₄, CHCl₃) open with the top of the
  drawing up to 91 px above the screen, and four rankings of Stig 2 and two scenarios of Stig 3
  leave `Athuga` up to 70 px under it. Their loops are recorded for the two ordinary phones
  and landscape, with the reason beside each.
- **In the build server's font**, which is wider, Stig 3's first scenario was 98 px taller and
  lost `Athuga` at 360 by 640: the card is tighter on a phone for that, and its reveal falls
  back to the card from its title down. Measure in both fonts
  (`FONTCONFIG_FILE=/tmp/fc-ci/fonts.conf`, memory note `local-e2e-in-cloud`).
- **`Reyna aftur` in Stig 1 returns the page to where the molecule arrived** (the card's top,
  then down by the least that shows `Athuga`); left alone the page rested at its foot with the
  drawing above the screen.
- **On a laptop** (1366 by 657 and 1440 by 789, every item measured) the molecule, the places
  and the scenario sit beside their controls (`useIsWide`), and each item has its button and
  its verdict on screen.

**`ForceStrengthAnimation`'s SVG carries `data-live`**, since it moves on every frame;
`scripts/desktop-compare.mjs` masks it. Keep the mark if the drawing is replaced.

**The language switcher was stripped on 2026-09-19**: the game had no `t()` call, and its `i18n.ts`
was deleted. `packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts` lists this game and
fails if either returns.

## Three.js

`vite.config.ts` passes `singleFile: false`, so the build emits `intermolecular-forces.html` plus
`assets/intermolecular-forces/` (a hashed entry, a hashed stylesheet, the deferred 3D chunks and the
bundled label font). **Deploy them together**; the HTML alone cannot boot. Only Stig 1 uses 3D: its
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
src/components/Level1.tsx                Stig 1: teaching page, the 10 molecules, 2D/3D view
src/components/Level2.tsx                Stig 2: the 10 ranking problems
src/components/Level3.tsx                Stig 3: the 10 scenarios
src/components/LeysniScreen.tsx          Leysni: six predictions, PREDICTIONS
src/components/NaermyndScreen.tsx        Nærmynd, with data/naermynd-steps.tsx, engine/naermynd.ts
src/components/PracticeSection.tsx       the practice loop the two Æfing cards share
src/components/FasarScreen.tsx           Fasabreytingar og fasarit: data/fasar.ts, engine/fasar.ts
src/components/LausnirScreen.tsx         Samþynningareiginleikar: data/lausnir.ts, engine/lausnir.ts
src/components/ForceStrengthAnimation.tsx  Stig 1's animated force comparison (data-live)
src/data/vapour-pressure.ts              the book's vapour pressures for Nærmynd
src/utils/imfConverter.ts                Stig 1 molecule data → AnimatedMolecule, dipole derived
src/utils/slips.ts                       what a first wrong verdict says in Stig 1 and Stig 2
src/__tests__/playthrough.tsx            plays any section: right, wrong, second try, twice wrong
src/__tests__/                           second-try, slips, level-results, leysni, hint-cost,
                                         answer-cues, misconception, pool-order, molecule-drawing,
                                         imfConverter, explanations-match-data, challenge-names,
                                         water-lighter-per-molecule, book-electrostatic,
                                         icelandic-text, force-strength-layout,
                                         boiling-point-labels, phone-scroll, naermynd, fasar,
                                         fasar-screen, lausnir, lausnir-screen;
                                         next-guard-clock.ts is a helper
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/intermolecular-forces`): the render tests need the root
config's DOM environment.

## Nærmynd (2026-11-15)

The amber card above the levels opens a particle view of liquids in closed flasks at 20 °C,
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

## Fasabreytingar og fasarit (2026-11-15)

An `Æfing` card after Stig 3 opens a section of its own, not a level: a teaching page (the six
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

A second menu card opens colligative properties, the book's ch. 11.4 (m68783), on the same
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
- **Terms are the book's** where `ordabok.md` differed: `mólbrot` (28 hits; `ordabok.md` said
  `mólhlutfall`, and Year 3's Blöndur already writes `mólbrot`), `osmósa` and
  `osmósuþrýstingur` (37 hits; `ordabok.md` said `himnuflæði` and `flæðiþrýstingur`), and the
  module's title, `Samþynningareiginleikar`. `ordabok.md` now gives the book's forms. Electrolyte
  stays the platform's `rafkleyfi`, and vapour pressure `gufunarþrýstingur`.

## Open

- **The 3D view's no-WebGL panel wording** is drafted by Claude and waits on Siggi
  (`docs/REVIEW-QUEUE.md` D2, the flaky Firefox item). It is shared with Lewis and VSEPR.
- **The old repo's `Level4.tsx` for this game was never carried over** (`ORPHANED_GAMES_ASSESSMENT.md`
  :33). Under the 2026-08-29 ruling there is no Level 4, so any of it would come in as Apply-phase
  content, rebuilt rather than restored.
- **The IMF → Lífræn nafnagift link** (functional groups and properties) was planned in February
  and never built (`docs/FEBRUARY-DECISIONS-RECOVERED.md`, "Cross-game integration").

**Fixed 2026-11-15** (year-2 audit, Phase 0): Stig 3 told students the gecko and the soap
bubble were "ekki rafstöðufyrirbæri", against the book (kafli 10), where every intermolecular force
is electrostatic. Those distractors are now `Segulkraftar` and `Sápan límir vatnssameindirnar saman`.
The water–H₂S item taught that S-H forms weak hydrogen bonds; its answer is now that H₂S forms none,
since H must be bonded to F, O or N. Stig 1's London card says London forces grow with molecular
size and can outweigh the others, and the menu's strength grid says its order is the usual one, not
a rule. The strength badges are unchanged. Guarded by `book-electrostatic.test.ts`. The new
wording was drafted by Claude.

**Fixed 2026-11-02**, found writing this file: three Stig 3 titles and four hints kept the English
`vs`. The titles follow decision 73's `Ediksýra eða asetaldehýð` (`Etanól eða dímetýleter`,
`n-Oktan eða 2,2,3,3-tetrametýlbútan`, `HF eða H₂O`), the hints say `og` or `á móti`, and
`icelandic-text.test.tsx` bans `vs`.

**Closed.** The 2026-04 review cycle's "ForceStrengthAnimation is never rendered" flag was wrong
(iteration 2 says so in `apps/games/2-ar/REVIEW_TRACKER.md`): Stig 1's teaching page renders it.
The Three.js bundle the tracker deferred (about 3 MB up front) was split in August 2026.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`src/styles.css` defines classes nothing uses.** Below its three imports, every class it
  declares (`.imf-london`, `.molecule-card`, `.ranking-slot`, `.property-bar`, `.strength-weak`,
  the `animate-*` helpers and the rest) has no user under `src/` (grep, 2026-11-02). Only the
  imports are live.
- **`package.json`'s description is English** ("Intermolecular Force Detective …"). No student
  sees it.
