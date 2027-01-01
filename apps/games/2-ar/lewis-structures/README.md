# Lewis-myndir

Sixth of the eight Year 2 games in the order the course teaches (`Námsleiðin`), between Oxun og
afoxun and VSEPR. The game teaches counting valence electrons and the octet rule, drawing Lewis
structures (with the octet exceptions: BF₃, NO, PCl₅, SF₆), and formal charge and resonance
(`formleg hleðsla`, `vokmyndir`). The menu cites `Kafli 7 — Efnafræði 2e`.

## Structure

Three levels, none gated, picked from the menu's `MenuCard`s. Each level opens with a `SectionBar`,
teaches before it asks, and ends on the shared `ResultScreen` (`N af M rétt`); the menu card shows
the level's best count, and progress saved before counts were kept shows `Lokið`. Progress lives
under the localStorage key `lewis-structures-progress`.

| Part | Menu name                       | What it asks                                                                       |
| ---- | ------------------------------- | ---------------------------------------------------------------------------------- |
| 1    | 1. Gildisrafeindir              | A teaching page, then 8 questions: 7 typed counts and 1 choice                     |
| 2    | 2. Teikna Lewis-myndir          | Worked PCl₃ walkthrough, then draw 9 molecules and 3 ions on the board (H₂O … SF₆) |
| 3    | 3. Formleg hleðsla og vokmyndir | Worked CO₂ example, 5 questions on formal charge; vok as Ítarefni                  |

- **Part 1** (`components/Level1.tsx`, data in `data/level1.ts`) is the standard's practice loop:
  `usePracticeRun`, `PracticeActions`, the verdict in a `FeedbackPanel`. A count is read by
  `parseWholeNumber` (`utils/answers.ts`), so `8.5` is not 8; the field stays `type="number"`,
  and a field that holds no whole number is asked for again in a `role="alert"` line and uses
  no try. Its hints are the shared `HintSystem`, four tiers, with `showPointCost={false}`. The
  one choice is the shared `OptionList`, shuffled.
- **Part 2** (`components/Level2.tsx`, data in `data/level2.ts`) is the board in
  `components/LewisDrawingCanvas.tsx`: tap a bond to cycle it, step the lone pairs with +/−,
  then `Athuga`. A wrong check is answered by the rule the drawing breaks
  (`utils/lewisDiagnosis.ts`) and the board stays open, to be changed and checked again as
  often as it takes. After two misses (`MISSES_BEFORE_SOLUTION`) `Sýna lausn` offers the key,
  and a molecule finished with it open is not counted, which the button says before it is
  pressed (`SOLUTION_COSTS`) and the verdict after (`SOLUTION_WAS_OPEN`). A right drawing shows the structure again, with a "Lewis-mynd" /
  "Lögun í þrívídd" switch; that switch is the only place the game mounts the 3D viewer.
- **Part 3** (`components/Level3.tsx`, data in `data/level3.ts`) asks each question through an
  `OptionList`, shuffled once per item. Every wrong option carries its own reason (its `explanation`),
  which is the first verdict. **Five questions on formal charge are counted; the three on
  vokmyndir follow the result as Ítarefni since 2026-12-31** (Siggi: the class only names them, and
  EFNA3LÍ05 returns to them). The three open on a page of their own, `VokExample.tsx`
  (`LEVEL3_TAUGHT`, `LEVEL3_EXTRAS`; `level3-extras.test.tsx`). One hint per item. Four of the eight leave no chemistry to do
  (`hintSettles` in the data: question 2's fills the numbers into the formula, `'sum'`;
  question 5's and those of the first two on vokmyndir give the answer in other words, `'answer'`), and a right answer given
  with one of those open is not counted, which the verdict says (`HINT_SETTLED`). The other
  four change nothing.

The platform's no-running-score rule took this game as its template: `CLAUDE.md` names it
(commit `a01736c`) as what a new game copies, `levelNCorrect` / `levelNTotal` beside the old
`levelNCompleted`. `resultLabel` is now the shared one from `@shared/components`.

## Tegundir tengja and Grindarorka (2026-12-30)

Two practices right after part 1, for EFNA2EH05, whose class work asks for both and which no game
practised. Six items each; the questions and substances are the game's own, never a test's.

- **Tegundir tengja** (`data/tegundir.ts`): sort substances into jónatengi, skautað and óskautað
  samgilt tengi, compare and order bonds by ΔEN, place δ−, and find the substance with both kinds.
  `kindOf` works the kind out from the atoms: a metal with a nonmetal first, then ΔEN. HF (1,9)
  against MgI₂ (1,3) is there because ΔEN alone does not decide (the book, m68738). C–H is left
  out, since its 0,4 is called both.
- **Grindarorka** (`data/grindarorka.ts`): what it is, its equation, charge against size, and an
  order of four salts that `isWeaker` works out. The sign and values are the book's (m68741),
  positive for taking the solid apart; the page says some books give it as negative.

The menu order is therefore 1, Tegundir tengja, Grindarorka, 2, Kanna, 3, Besta myndin.

## Kanna and Besta myndin (2026-12-23)

Two sections beside the levels, each with its own menu card and `SectionBar`, built for the course's
weeks on Efnatengi (16 March to 10 April; chapter 7 of the Icelandic book). Neither is a level: they
are not part of `N af 3 hlutum lokið`, and their progress is `kannaCompleted`, `bestaCorrect` and
`bestaTotal` (the best run is kept). The menu's order is part 1, part 2, Kanna, part 3, Besta
formúlan.

- **Kanna** (`components/TenginScreen.tsx`, data in `data/tengin.ts`, pictures in
  `components/TenginViews.tsx`) is three predictions on the shared `PredictionStep`, never counted,
  ending `Lokið`. Which C–C bond is shortest; where the C=C bond energy falls beside the single
  bond's and twice it; and what measurements show of the three bonds in the carbonate ion, whose
  Lewis formula has one double bond and two single ones. It stands just before part 3 because its
  last answer (all three bonds are alike) is the reason part 3's vokmyndir are needed. **The numbers
  are the book's**, chapter 7, m68741, the table of bond lengths and bond energies: C–C 1,54 Å and
  345 kJ/mól, C=C 1,34 and 611, C≡C 1,20 and 837, C–O 1,43, C=O 1,23. Each outcome is derived from
  the table (`outcome`, `energyBand`); the carbonate outcome is the book's sentence in m68740, that
  experiments show all three C–O bonds exactly alike. **No measured length is printed for the
  carbonate ion**, since the book gives none, and `tengin.test.ts` holds that. The word is
  `tengjaorka`, Siggi's 2026-11-15 ruling, though this table's heading in the book says
  `tengisorka`.
- **Besta myndin** (`components/BestaScreen.tsx`, data in `data/besta.ts`) is a practice of four
  questions, `N af 4 rétt`. Each shows three drawn Lewis formulas for one species, every atom with
  its octet, and asks which is preferred: SCN⁻, N₂O, NO₂⁻ and ClNO. It opens on a worked example,
  the book's three formulas for koldíoxíð with the four guidelines (m68740, numbered as the book
  numbers them), ending `Byrja`. **Formal charge is all that tells the formulas apart, so the
  charges are the answer:** they are drawn, and listed beside each formula, only with the last
  verdict. A first wrong try is told the charges of the formula chosen and how it falls short
  (`firstMiss`), never which formula is preferred; a right answer and a second wrong try get the
  whole comparison (`comparison`), with the guideline each other formula loses by. The formulas are
  shuffled per question and again on `Æfa aftur`.
- **Nothing about a formula is typed in.** `utils/formalCharge.ts` computes every charge from the
  drawing (`chargeLines`, shared with part 3's worked example), and `preferred` ranks the three by
  the book's guidelines: all zero (1), the smallest charges (2), then the negative charge on the
  more electronegative atom (4). Guideline 3 never decides between formulas of three atoms and is
  shown but not applied. `besta-data.test.ts` holds each question to have one preferred formula,
  every candidate to have all its octets and the species' electron count, and the preferred one to
  be listed first in the data and never first on screen by rule. An atom with no electronegativity
  in the table makes the comparison refuse rather than guess.
- **Layout.** On a laptop the formulas stand beside the action row, the verdict and the folded
  guidelines (`useIsWide`), so nothing scrolls before a verdict at 1366 by 657. On a phone the
  guidelines are a `PhoneDisclosure` under the card.

## The clarity review (2026-12-26)

Every screen was read with the five questions of `docs/game-ux-standard.md`, every control pressed,
and the pictures shown to a reader who had not seen the game. The wording is listed for Siggi in
`docs/REVIEW-QUEUE.md` C84. What to keep:

- **A Lewis formula is shown before it is asked about.** part 1's page draws F₂ with
  `LewisLegend`, the one place that says what a line and two dots stand for; a finished drawing in
  part 2 uses the same legend. Its examples (F₂, NO₃⁻, NH₄⁺) are not among the level's questions.
- **No letters for the formal charge.** `ChargeFormula` writes it in words on the page part 3 opens
  on and in the reference card. `icelandic-text.test.ts` bans `FC =` and `Σ`.
- **Atoms that share a symbol are numbered `nr. 1`, `nr. 2`,** on the board, on the steppers and in the
  solution, never with a subscript: H₂ is a molecule. `numberAt` places the number, and
  `lewis-layout.test.ts` holds it clear of every dot, bond and symbol.
- **The walkthrough shows a number once the student has found it.** The counter says `?` for the total
  until step 1 is right, and step 3 does not name the number of bonds it asks for.
- **An atom does not want anything.** The texts say what it has and what it lacks.

## What matters before touching it

**One interface with every other game (`docs/game-ux-standard.md`, 2026-12-22).**

- **The words and parts are the shared ones.** `Athuga`, `Næsta`, `Reyna aftur`, `Vísbending`,
  `Byrja`, `Áfram`, `Sjá niðurstöður` all come from `PracticeActions`, `ActionButton` and
  `HintButton`; `packages/shared/i18n/__tests__/ux-standard.test.ts` lists the game in `ALIGNED`
  and fails on a hand-written one. The game's own controls keep their words, in grey: `Hreinsa`,
  `Sýna lausn`, `Sleppa dæminu`, the Lewis-mynd / Lögun í þrívídd switch.
- **A first wrong try says what is wrong and keeps the answer back; a right second try counts; a
  second wrong try prints the answer.** In part 1 the sentence is worked out from the number
  typed (`utils/slips.ts`: the group number, the atomic number, each element counted once, the
  charge left out or taken the wrong way, …) and names a slip only when the number given is that
  slip. `slips.test.ts` holds every sentence to be true and to leave the answer out;
  `level1-data.test.ts` and `level3-data.test.ts` recompute every stored answer from the
  question's own numbers; `second-try.test.tsx` plays both levels through the buttons.
- **Part 3's two-option question has no second try**, since the second try could only be the
  other option. No option is ever coloured right or wrong.
- **Part 2 is the one place without `Reyna aftur` and `Næsta` after a wrong check.** A drawing is
  not an answer given once: the board stays live under its verdict and `Athuga` checks it again.
  The count is of molecules drawn right without the solution open. Listed for Siggi in
  `docs/REVIEW-QUEUE.md` C35.
- **The walkthrough speaks the same words**: `Athuga` where a step has an answer, `Reyna aftur`
  after a wrong one (a second wrong try prints the answer with its reason), `Áfram` between
  steps and `Byrja` at the end. Its lone-pair counter is shared by the atoms of one symbol, so
  PCl₃'s three Cl take nine pairs, and the printed answer says so: `Cl 9 pör alls (3 á hvert
atóm)`.
- **No "Til hamingju" screen.** The menu shows `N af 3 hlutum lokið` and the reset.
- **Colour.** Green and red are in the verdict panel and nowhere else: the electron counter is
  teal when every electron is placed and amber when there are too many, and an atom that
  differs from the opened solution is marked amber (it was red).
- **On a laptop the view sits beside its controls** (`useIsWide`): the walkthrough's structure
  beside the step, the board (sticky) beside the lone-pair steppers, which go two to a row
  from five outer atoms up, so `Athuga` is on screen at 1366 by 657 for all nine molecules.
  A verdict or an opened solution that ends under the window is brought into view at every
  width, on a laptop down to the `Athuga` under it, and each new molecule starts with the
  level's bar in view.

**No score, and hints are free.**

- **Mobile-pass decisions 1 (b) and 2 (b), ruled for this game 2026-09-30.** part 1 had paid
  `15 × hintMultiplier` and shown the cost; part 3 paid 15 without its hint and 8 with it, silently;
  part 2's walkthrough paid a +5 that replays could earn without limit (decision 66). All three now
  count right answers flat. `__tests__/hint-cost.test.tsx` plays parts 1 and 3 with and without
  every hint that leaves the chemistry to do and requires the same `8 of 8`;
  `__tests__/part2-feedback.test.tsx` holds part 2's count, including that a molecule solved
  with "Sýna lausn" open does not count.

**One way to draw a Lewis structure (`docs/REVIEW-QUEUE.md` C6, ruled 2026-09-30).**

- The game drew a molecule five ways — coloured balls on the board, the shared ball-and-stick
  renderer after it, no lone pairs in the walkthrough, a single atom with stacked bonds in part 3
  (water read as a double bond), and resonance forms as monospace text. Every screen now takes its
  coordinates from `utils/lewisLayout.ts` and draws with `components/LewisStructure.tsx`: element
  symbols, bond lines, dot pairs, circled formal charges, in the book's flat layout. Geometry is
  VSEPR's job, so the layout claims no shape. `lewis-layout.test.ts` checks it as properties over
  every shape the board can produce; `one-renderer.test.tsx` holds each screen to it.
- **The board's picture was wrong while its grading was right.** HCl's three pairs on Cl drew as
  one, H₂O never showed more than two, NO's odd electron was never drawn
  (`utils/lonePairs.ts`, `lone-pair-drawing.test.tsx`).
- **A formal charge of 0 printed as `+0`** in part 3 (fixed PR #70); `chargeText` in
  `lewisLayout.ts` writes charges as the book does.

**Teach before test (C6, done 2026-10-01, PR #72; part 1 on 2026-12-22).** part 1 opens on a
page that says what a Lewis structure is and how valence electrons are counted, ending in
`Byrja`. Part 2 opens on the walkthrough (`LewisGuidedMode`) for PCl₃, and part 3 on
`FormalChargeExample`: the book's own O=C=O against O≡C–O (SO₂ for vok is on the Ítarefni's page,
`VokExample`), every number
computed from the drawings. Neither level asks about those molecules. `teach-before-test.test.tsx`
holds all three; `__tests__/playthrough.tsx` is how other tests step past the teaching and play a
level (`correct`, `wrong`, `second`, `twice`).

**Answer leaks closed.**

- Part 2's wrong-drawing feedback used to print the key (`… → ætti að vera …`), which a student
  could copy back. It now names the rule broken (`lewis-diagnosis.test.ts` asserts the key never
  appears); the key is behind "Sýna lausn" after a second miss.
- Part 1's element table printed C = 4 under the question about carbon and cut off before Cl
  (decision 65). The level now shows the rule (flokkar 1–2, flokkar 13–18, He). The menu deliberately
  keeps its table.
- Part 1 printed the per-atom breakdown under "how many in total?"; it now appears with the
  feedback. OH⁻'s breakdown printed `+1` under "Hleðsla"; it now shows the −1 being subtracted
  (`level1-grading.test.tsx`, which also fails if `4.5` is graded as 4).
- Part 3 held the correct option second on 6 of 8 items and first on the other two;
  `option-order.test.tsx` holds the shuffle and that grading follows the option, not the slot.

**The walkthrough had no way forward after a wrong answer**, passed both H₂O pairs on H as right,
and read a typed 0 as empty. `guided-mode.test.tsx` plays it through its buttons.

**Chrome (C6, and the one interface since 2026-12-22).** The site `Header` is on the menu only;
every level screen opens with a `SectionBar`, whose `← Til baka` returns to the menu and whose
title names the level. `gameTitle` is held to the hub card by
`packages/shared/i18n/__tests__/game-titles-agree.test.ts` (`Lewis-myndir`, also the `<title>`).
Every action is kvenno-orange (`-600` on hover); green and red mean only right and wrong; icons
are lucide.

**Terminology (decision 20's Lewis part, PR #72, and the 2026-09-23 sweep).** `eintengi` /
`tvítengi` / `þrítengi`, `formleg hleðsla`, `vokmynd` / `vokblendingur`, `áttuhvolf`, `ofgild sameind`
for an expanded octet, `Samgild tengi`, `ótengt rafeindapar` / `ótengd pör`, `ferflötungslaga`,
`Nitur`. Expanded octets are explained by the central atom's size, not by d-orbitals
(decision 7). `__tests__/icelandic-text.test.ts` bans each old form and English inside Icelandic
lines; several are platform rows in `packages/shared/i18n/__tests__/governed-terms.test.ts`. Single
pairs are counted in the singular through `pairCount` (`1 par`, `2 pör`).

**Phones.** `phone-play.test.tsx` holds where the page and focus go: focus to the verdict group
after a check, never to `Næsta`, which the shared `PracticeActions` guards against a double tap.
The board crops to the molecule on a phone (`COMPACT_BOARD_QUERY`) and widens each bond's hit
strip; its action bar (`Hreinsa`, `Athuga`, with the electrons left as status) is a
`PinnedActions` listed in `PIN_USES` in `e2e/mobile-vertical.spec.ts`. After a wrong check on a
phone the verdict is revealed and focused every time, an unchanged drawing too: focus left on the
pinned `Athuga` made the browser scroll the bar to its place in the page. Every question of parts 1 and 3 fits 360 by 640 and 375 by 548 with its `Athuga`, measured in the wider font CI draws
`system-ui` with; on the smallest portrait phone part 3 draws its picture at most 150 px tall.
Renaming a label the e2e paths in `e2e/mobile-game-screens.ts` click means updating them in the
same change.

**The 3D view (see `CLAUDE.md`: "Three.js code-split", "drei barrel follow-up", "3D labels
fixed").** This is one of the three games built with `singleFile: false` (`vite.config.ts`): it
emits `lewis-structures.html` plus `assets/lewis-structures/` (a hashed entry, a hashed
stylesheet, the deferred `MoleculeViewer3D-*` chunk and its bundled label font), and the HTML alone
does not boot. `components/Level2.tsx` imports `MoleculeViewer3DLazy` from
`@shared/components/MoleculeViewer3D` — never the eager viewer, whose static import would put
Three.js back in the entry. Lewis is the game that showed the bundler's own chunking can do the
same: on 2026-10-25 an unrelated viewer change moved a module its entry needs into the Three.js
chunk. `scripts/check-lazy-3d.mjs` now fails `pnpm build` on that, and
`e2e/threejs-lazy-loading.spec.ts` asserts Three.js is not fetched on first load;
`e2e/threejs-labels.spec.ts` checks the label font ships in the deferred chunk. A new 3D test waits
on the viewer's `aria-busy`, not on the canvas.

## Layout

```
src/App.tsx                          menu (MenuCard), progress, Námsleiðin
src/data/level1.ts, level2.ts, level3.ts   the questions, molecules and their reasons
src/components/Level1.tsx            part 1: teaching page, 8 questions, HintSystem
src/components/Level2.tsx            part 2: PCl₃ walkthrough, 9 molecules and 3 ions, 3D switch
src/components/Level3.tsx            part 3: worked example, 5 questions, 3 Ítarefni, shuffled options
src/components/LewisDrawingCanvas.tsx  the part 2 board, its diagnosis and "Sýna lausn"
src/components/LewisGuidedMode.tsx   the step-by-step walkthrough part 2 opens on
src/components/FormalChargeExample.tsx  the worked example part 3 opens on
src/components/VokExample.tsx        the page part 3's Ítarefni on vokmyndir open on
src/components/TenginScreen.tsx      Kanna: three predictions on measured bonds
src/components/TenginViews.tsx       Kanna's pictures: lengths, energies, the carbonate ion
src/components/TegundirScreen.tsx    Tegundir tengja: teaching page, six questions
src/components/GrindarorkaScreen.tsx Grindarorka: teaching page, six questions
src/components/TengiMyndir.tsx       the two practices' pictures
src/data/tegundir.ts, grindarorka.ts their items; kinds and orders are worked out
src/components/BestaScreen.tsx       Besta myndin: worked example, four questions
src/data/tengin.ts                   the book's bond table and Kanna's three predictions
src/data/besta.ts                    the four species, their candidates, the guidelines
src/utils/formalCharge.ts            formal charges from a drawing; ranking by the guidelines
src/components/LewisStructure.tsx    the one pen: bonds, symbols, dots, charge badges
src/utils/lewisLayout.ts             the one geometry every structure is drawn from
src/utils/lonePairs.ts               where central lone pairs sit; pairCount
src/utils/lewisDiagnosis.ts          what a wrong drawing breaks, said without the key
src/utils/slips.ts                   what a wrong count in part 1 is, said without the answer
src/utils/answers.ts                 parseWholeNumber
src/utils/usePhoneLand.ts            a phone on its side
src/utils/lewisConverter.ts          Lewis data → shared Molecule, for the 3D viewer
src/__tests__/                       second-try, slips, level1-data, level3-data, hint-cost,
                                     hint-reveals-answer, part2-feedback, one-renderer,
                                     lewis-layout, lone-pair-drawing, lewis-diagnosis,
                                     teach-before-test, level1-grading, option-order,
                                     guided-mode, hint-focus, phone-play, icelandic-text,
                                     lewisConverter, tengin, tengin-screen, besta-data,
                                     besta-screen, sections-host
src/__tests__/next-guard-clock.ts, playthrough.tsx   test helpers
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/lewis-structures`): the render tests need the root config's
DOM environment.

## The drawings (2026-12-26)

Kanna's three cards have pictures, shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling), in
`TenginViews.tsx`. They are balls and sticks and no Lewis formulas, since the questions are about
measured bonds, one stick for each shared pair:

- **Bond lengths:** three bonds under each other from one line, the second atom a question mark. The
  outcome puts each atom at its measured distance, to scale.
- **Bond energies:** bars on one scale with a line at the single bond's energy and one at twice
  that. The double bond's bar is open until the student has said.
- **The carbonate ion:** one Lewis formula with the lengths it gives, beside the ion as it is
  measured, three question marks that become three oxygens at one distance. No length is printed on
  the ion, since the book gives none.

Every Lewis formula in the levels and in Besta myndin is notation and is drawn as the book prints
it.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: two Lewis-myndir with the electron count, formal charge on
two orders of the same atoms, and grindarorka in words. No vokmyndir, since those are Ítarefni here.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`). None
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum
again.

## Open

- **Rulings and wording for Siggi** from the move onto the one interface are in
  `docs/REVIEW-QUEUE.md` C35, under Lewis-myndir: the board checked any number of times,
  which of part 3's hints settle the answer (Claude's judgement), the sentences drafted for
  wrong tries.
- **Kanna and Besta myndin** wait on Siggi in `docs/REVIEW-QUEUE.md` C48: all their Icelandic,
  where Kanna stands on the menu, and the name `Besta myndin`. On a phone on its side both
  sections need a scroll to the action, as every Kanna does.
- **Hand checks** in `docs/REVIEW-QUEUE.md` B: whether a screen reader announces part 2's
  wrong-drawing note twice, and Siggi playing the game on a phone.
- **The no-WebGL panel's wording** (`Þrívíddarsýn er ekki tiltæk`), shared by all three 3D games,
  waits on Siggi in `docs/REVIEW-QUEUE.md` D2.
- **On a phone part 2's `Vísbending` is under the lone-pair steppers**, below the fold for the
  larger molecules, as the old hint button was. The pinned bar holds `Hreinsa` and `Athuga` and
  has no room for a third button.
- **The walkthrough's lone-pair step does not fit 375 by 548** (about 607 px): the structure,
  the counters and `Athuga` are a short scroll there. It fits 360 by 640.
- **A lone-pair stepper that disables itself under the finger drops focus to `<body>`** (the
  `+` at an atom's last pair). It did before this pass too.

**Closed.** All four C6 rulings (teach before test, one renderer, chrome, terms) were done by
2026-10-01. Decisions 1, 2, 7, 8 (`klíptu eða skrunaðu`), 20, 65 and 66 are applied. The language
switcher and the dead `i18n.ts` went on 2026-09-19 (`switcher-earns-its-place.test.ts`), so this
game is outside the open `useGameI18n` question. C1 item 5 accepted one scroll for SF₆, PCl₅ and
BF₃ on part 2 rather than changing the board.

**Fixed 2026-11-15** (Siggi extended `docs/REVIEW-QUEUE.md` C3 to this level, year-2 audit). A
right answer in part 1 given after the hint tier that states it is not counted, and the feedback
says `Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.` That tier is the fourth, the
worked solution, except on questions 2 and 7, where the third already gives the answer
(`revealsAt: 3`, and the line starts `Vísbendingin gaf svarið`). `hint-reveals-answer.test.tsx`
holds it; `hint-cost.test.tsx` still requires 8 of 8 with the first two tiers open.

**Extended to part 3 on 2026-12-24** (Siggi, 2026-12-23, decision card: "After a hint that leaves
only arithmetic the item is not counted"). Until then part 3's hint changed nothing, though
`FC = 6 − (4 óbundnar + ½ × 4 bundnar)` left one sum to do. The level now reports the answers
that count (`correctCount − uncounted`), so with every hint open a perfect run ends `4 af 8
rétt`. Which hints settle the answer was judged by one test, whether any chemistry is left to
do; `hint-reveals-answer.test.tsx` holds the four flags, both sentences and the count, and
fails on a hint of the filled-in form that is not flagged `'sum'`.

**The button says so before it opens (2026-12-24)** (Siggi, decision card "Make all eleven": a
hint that makes the answer uncounted says so on its button). Until then only the verdict said
it, afterwards. In part 3 the four hints' button is the shared `HintButton` with `costs`
(`HINT_COSTS`): `Sýna útreikninginn` on question 2 and `Sýna svarið` on questions 5, 6 and 8,
each with `(svarið telst þá ekki með)` under it; the other four still say `Vísbending`. In part
1 the tier that states the answer carries the same line under its name (`costsAtTier` on the
shared `HintSystem`: the fourth tier, the third on questions 2 and 7), and no other tier does.
In part 2 `Sýna lausn` carries `(myndin telst þá ekki með)`. `hint-reveals-answer.test.tsx`
and `part2-feedback.test.tsx` hold the words to the same data that decides the count.

The numbers above are from before 2026-12-31, when the three questions on vokmyndir left the count
(the part now ends `N af 5 rétt`).

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`createDiatomic`** in `utils/lewisConverter.ts` is exported and used only by
  `lewisConverter.test.ts`; no component calls it.
