# Rafeindabygging

Chain position 4 in Year 2, between Hvarfhraði and Oxun og afoxun (`App.tsx`, the `Námsleiðin`
line, in course order since 2026-12-22). The game
teaches the electronic structure of atoms from Brown ch. 6: the four quantum numbers and which
combinations are allowed, writing an electron configuration in Aufbau order with Hund's rule, and
the noble-gas shorthand, including the Cr and Cu exceptions.

## Structure

The menu is seven cards: Kanna, three numbered parts, none gated (Siggi's ruling, 2026-08-29), the practice
Svigrúmsmyndir after part 2, and the practices Gildisrafeindir og jónir, Jónir og eðalgös (2026-12-30)
and Blokkir lotukerfisins last. Kanna and Svigrúmsmyndir came on 2026-12-23; see
[Kanna and Svigrúmsmyndir](#kanna-and-svigrúmsmyndir-2026-12-23) below. Blokkir lotukerfisins came
on 2026-12-28; see [Blokkir lotukerfisins](#blokkir-lotukerfisins-2026-12-28).
Since 2026-12-22 the game follows `docs/game-ux-standard.md`; see
[One interface](#one-interface-2026-12-22) below. Each level opens with teaching pages before its
eight graded items.

| Part | Menu name                   | What it asks                                                                                            |
| ---- | --------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1    | `1. Skammtatölur`           | Three teaching pages, then 8 puzzles: tick every valid (l, mₗ, mₛ) for a given n among 4 or 5 options   |
| 2    | `2. Rafeindaskipan`         | Intro, then type the configuration of 8 elements (H, C, N, O, Na, Cl, Fe, Kr); an orbital diagram after |
| 3    | `3. Lotukerfi og rafeindir` | Intro, then pick the noble-gas shorthand of 8 elements (Ca, Ti, Cr, Cu, Br, Sr, Fe, Se) from 4 options  |

- **Part 1** is right only when every valid combination is ticked and every invalid one left alone.
  The options are the shared `OptionList` with `multiple`: tick boxes (`role="checkbox"`).
- **Part 2** reads a `type="text"` field through `normalizeConfig` (`data/electron-configs.ts`),
  which strips spaces, commas, semicolons and a caret before an exponent and reads superscripts as
  digits, so `1s2, 2s2`, `1s^2 2s^2` and `1s² 2s²` are one answer. Order is graded: the subshells
  must come in filling order (decision 64 (a), below). There is no decimal and no count field.
- **Part 3** grades the option's text, not its position. The card over the question marks Cr
  and Cu `⚠️ Undantekning`, in amber, only once the last verdict is out (`markedException`;
  Siggi, 2026-12-24): before, the mark stood there while the question was open, and it is the
  one thing the item asks the student to notice. `level3-feedback.test.tsx` holds it.
- A wrong first try gets `Reyna aftur` beside `Næsta`, and a right second try counts (below). Each
  section ends on the shared result screen and reports `N af M rétt` to the menu, which keeps the
  best run, or shows `Lokið` for a level finished under the old points format (`resultLabel` from
  `@shared/components`); there is no running score anywhere (mobile-pass decision 1 (b)). Progress
  is kept under the localStorage key `rafeindabygging-progress`.

**The header names the game, on the menu only.** Until 2026-12-22 this was the one game exempt from
`game-titles-agree.test.ts`, because it set the shared `Header`'s `gameTitle` per screen
(`Skammtatölur — Kennsla`, `Rafeindasmíð`, `Eðalgasstytting — Kennsla`, …). Section screens now open
with a `SectionBar` that names the section as its menu card does, and the test's `HEADER_EXEMPT`
is empty.

## One interface (2026-12-22)

The game was moved onto `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`.

- **Menu**: `MenuCard`s, the practice on an `Æfing` card that records its best count, the
  `📐 Skammtatölur` reference, `Af hverju rafeindabygging?`, the course line, then `MenuProgress`.
  The box `Hvað er rafeindabygging?` moved from the menu to the first page of part 1.
- **Section screens** open with `SectionBar` (name, `← Til baka`, position `3 af 8` in practice).
  A teaching page ends in one orange button: `Áfram` to the next page, `Byrja` into practice.
- **The practice loop** is `usePracticeRun` with `PracticeActions` and the shared `FeedbackPanel`
  in all four sections: `Athuga`, then `Rétt!` or `Rangt`; a wrong first try shows `Reyna aftur`
  and `Næsta`; a second wrong try prints `Rétt svar: …`; the last item's `Næsta` reads
  `Sjá niðurstöður`.
- **No option is coloured right or wrong**, so a first wrong try cannot read the answer off the
  screen. Green and red appear only in the verdict panel; the teaching tiles that were green and
  red are teal and amber.
- **What a first wrong try is told is worked out from the answer given**, in `utils/slips.ts`,
  and never contains the key (`slips.test.ts`):
  - Part 1 names the rule a ticked combination breaks and counts how many break it, and counts the
    valid ones missing (`brokenRuleLines`, `missingLine`). It points at no option: a tick is there
    or not, so naming a wrong tick would be the answer. The ticks stay for the second try. The
    second wrong verdict lists the valid combinations and each invalid tick with its own numbers
    (`quantumSlip`).
  - Part 2: a subshell written twice, one over capacity, the electron count, the Aufbau order, or
    the right count in the wrong subshells (`configSlip`). What was typed stays in the field.
    Text that is not a configuration at all (a noble-gas shorthand, words) is asked for again in
    a line under the field and uses no try (`unreadableConfig`). The orbital diagram draws the
    answer, so it comes with a right answer or the second wrong one.
  - Part 3: the core is the noble gas after the element or an earlier one than the nearest, a
    subshell over capacity, the wrong electron count, p started before d is full, an exception
    filled the regular way, s left empty or half full (`shorthandSlip`). All 24 wrong options in
    the data get one of these. The choice is cleared for the second try.
  - Gildisrafeindir og jónir: the slip stored with the option chosen, as before.
- **No "Til hamingju" screen.** A level ends on its result, which leads to the menu.
  `completion.test.tsx`.

Tests: `second-try.test.tsx` (the loop and what each try prints, all four sections),
`slips.test.ts`, `right-count.test.tsx`, `completion.test.tsx`, `phone-scroll.test.tsx`; the
helper is `playthrough.tsx`. Open questions from this pass are in `docs/REVIEW-QUEUE.md` C35.

## What matters before touching it

**Every answer has to be found by reading, not by position.**

- **Part 3's constant answer index (Phase 1, 2026-08-18):** the correct option sat at `options[0]`
  on all eight puzzles. The data now spreads it and `Level3.tsx` shuffles per question at render.
  `data-integrity.test.ts` checks the answer is offered, is not always in one slot, and that every
  puzzle has four distinct options.
- **Part 1 listed every valid combination before every invalid one**, and drew them in data order,
  so ticking the first two or three passed all eight. It now shuffles per question, and the
  grader reads the shuffled list (the half a careless fix leaves out; see the kinetics note in
  `docs/README.md`). `level1-options.test.tsx` guards both, and that mₛ prints `+½` / `−½`, not the
  decimal point it once printed.

**The teaching matches the textbook (Efnafræði kafli 6.4).**

- **The noble-gas core is the one before the element, not the nearest.** For Cu, Se and Br the
  nearest is krypton, and `[Kr] …` is a distractor on all three, so the intro's old rule led to a
  wrong answer on three of eight questions. The feedback also called bromine's `4s² 3d¹⁰ 4p⁵` its
  valence electrons; it has seven, `4s² 4p⁵`, since a filled d subshell counts as core.
  `level3-feedback.test.tsx`, plus `data-integrity.test.ts`, which checks every key against the
  preceding noble gas and that it accounts for every electron.
- **Part 2's orbital diagram follows Hund's rule** (`hundFilling` in `utils/electrons.ts`). It used
  to draw carbon's 2p² as one pair and two empty boxes, above an explanation saying the opposite.
  `level2-feedback.test.tsx` and `electrons.test.ts`.
- **Part 2's keys are derived-checked:** `data-integrity.test.ts` rebuilds each `correctConfig`
  from its orbital counts, checks the counts sum to Z, and that no subshell is overfilled.

**Part 2's feedback says what is wrong, not just that it is.**

- **The electron-count hint read the grader's spaceless copy**, so `1s2 2s2` for hydrogen was
  counted as 22 electrons. It now counts what the student typed (`countElectrons`), and its
  Icelandic was fixed with it (`Þig vantar`, `1 rafeind`, `aukalega`). `level2-feedback.test.tsx`.
- **Decision 64 (a), 2026-10-01:** filling order stays the only accepted form, but an answer with
  the right subshells in the wrong order now says which comes first: `Réttar rafeindir, en skrifaðu
í Aufbau-röð: 4s fyllist á undan 3d.` (`firstOutOfOrder`). `level2-feedback.test.tsx` and
  `electrons.test.ts`. This also answers the February note that the 4s/3d order in shorthand was a
  convention never picked: part 2 grades filling order, and part 3 writes 4s before 3d throughout.

**Terminology.** `icelandic-text.test.ts` scans the source, `index.html` and comments, so write an
explanation of an avoided form without writing the form. It holds, among others,
`rafeindaskipan` for electron configuration, `einsetulögmál Paulis`, `spuni`, `undirhvolf` for a
subshell, `fráhrinding`, the `-íum` element names (the February review found two ending `-ín`),
`dreifast` (not the non-word the February review found three times) and `hávísir` for a
superscript (decision 13 (a), 2026-10-23). Platform-wide rows in `governed-terms.test.ts`
cover the rest:

- **`hvolf`** for an electron shell (Siggi's ruling, 2026-08-27). It is neuter where the old word
  was feminine, so the sweep here moved adjectives too; see the row in `CLAUDE.md` before touching
  any string with it.
- **`aðalskammtatala` and `aukaskammtatala`** for n and l (decision 63, 2026-10-01), correcting
  `ordabok.md`'s old pair to the book's. Both appear in the menu's `📐 Skammtatölur` reference.
- **`nitur`** for nitrogen (decision 15, 2026-10-02).

**The Y2 chain lives here.** `src/__tests__/chain-string.test.ts` (2026-10-01) holds the
`Námsleiðin` line in all eight Y2 games to the hub-card names and checks that every 2-ar game
`scripts/build-games.mjs` emits has an entry, so a ninth Y2 game fails here until its chain is
added. Its whitespace handling models JSX rendering, which matters when Prettier rewraps the line.

**i18n was stripped (decisions item 4, 2026-10-02).** The game had one `t()` call, the title, so
its `LanguageSwitcher` translated nothing a student reads past the header. The switcher and
`i18n.ts` are gone, and `switcher-earns-its-place.test.ts` lists the game so they stay gone.

**Phones (2026-09).** Every screen and every next item starts at the top at any width, focus moves
to the verdict after `Athuga`, and `Næsta` ignores a press within 400 ms (`useArmedAfter`).
`phone-scroll.test.tsx`. On a phone part 2's diagram draws a pair side by side, ↑↓, halving each
box's height (`styles.css`); REVIEW-QUEUE C1 item 6 settled that desktop keeps its stacked layout.

## Layout

```
src/App.tsx                     menu, level routing, progress
src/components/KannaScreen.tsx  Kanna: six predictions on ionisation energies
src/components/KannaViews.tsx   its bars, its chart of first ionisation energies, subshell boxes
src/components/Level1.tsx       part 1: three teaching pages, then the tick boxes
src/components/QuantumPages.tsx   those three pages; OrbitalShapes.tsx draws the first one's shapes
src/components/QuantumText.tsx  the italic l and a configuration that stays on one line
src/components/Level2.tsx       part 2: intro, typed configuration, orbital diagram with the answer
src/components/EnergyLadder.tsx   the intro's drawing of the subshells' energies, 1s to 5s
src/components/Level3.tsx       part 3: intro, multiple choice, valence feedback
src/components/SvigrumScreen.tsx  Svigrúmsmyndir: the rules, then six diagrams to fill
src/components/SvigrumViews.tsx   the fifteen boxes, as buttons
src/components/GildiScreen.tsx  Gildisrafeindir og jónir: teaching page with Kanna, ten questions
src/components/BlokkirScreen.tsx  Blokkir lotukerfisins: the walk, the rule page, ten items
src/components/BlokkirViews.tsx   the walk's card and a configuration in the blocks' colours
src/data/quantum-numbers.ts     part 1's 8 puzzles
src/data/electron-configs.ts    part 2's 8 elements and normalizeConfig
src/data/periodic-configs.ts    part 3's 8 elements, shorthand and options
src/data/gildi.ts               the practice's ten items and their options
src/data/jonunarorka.ts         the book's ionisation energies and Kanna's six steps
src/data/svigrum.ts             Svigrúmsmyndir's six atoms, its rules page and first-try sentences
src/data/blokkir.ts             the walk's and the rule page's words, and which elements are asked
src/engine/gildi.ts             valence electrons, Lewis symbols and ions; configurations come from
                                @shared/engine/electrons
src/engine/blokkir.ts           short forms, squares counted, reading and judging what is written
src/engine/svigrum.ts           the boxes, a tap, the expected filling from Z, which rule is broken
src/utils/electrons.ts          countElectrons, firstOutOfOrder, hundFilling, rafeindir,
                                formatQuantum, valenceOf, readSubshells
src/utils/slips.ts              what is wrong with an answer, worded from the answer itself
src/utils/progress.ts           Progress
src/styles.css                  orbital boxes and the configuration field, phone variants
src/__tests__/                  data-integrity, electrons, gildi, slips, second-try, right-count,
                                completion, level1-options, level2-feedback, level3-feedback,
                                gildi-screen, phone-scroll, example-not-an-answer,
                                icelandic-text, chain-string, jonunarorka, kanna-screen,
                                svigrum, svigrum-screen, opening-host, clarity, blokkir,
                                blokkir-screen; playthrough.tsx and next-guard-clock.ts are helpers
```

There are no side files. Run the tests from the repo root:
`pnpm exec vitest run apps/games/2-ar/rafeindabygging`.

## Gildisrafeindir og jónir (2026-11-15)

The `Æfing` card after part 3 opens the bridge to Lewis-myndir, the one February's spec
asked for (year-2 audit, Phase 3). It is not a level: it does not count toward `N af 3 hlutum
lokið`, though its card shows the best count since 2026-12-22. Its teaching page has valence and core electrons (book ch. 6, m68734), Lewis symbols (ch. 7,
m68739) and the configurations of ions (m68734, "Rafeindaskipan jóna"); an ungraded Kanna takes
any main-group element of periods 2–4 to its configuration, valence electrons, Lewis symbol and
usual ion; the practice asks ten questions on the shared loop, ending `N af M rétt`.

- **Nothing is stored per element.** `engine/gildi.ts` builds a configuration from Z in Aufbau
  order, with Cr and Cu as part 3 teaches them, and agrees with every part 3 key up to krypton
  (`gildi.test.ts`). An ion is made from its atom: electrons leave from the highest n, and within
  it the highest l, which is the book's rule for a main-group atom and for a transition metal
  alike (Fe²⁺ is `[Ar] 3d⁶`). The book's worked ions are tests.
- **Valence electrons are the highest n**, so bromine has seven; a filled d subshell below counts
  as core, as `valenceOf` already said for part 3. Transition metals are refused rather than
  given a count.
- **A Lewis symbol puts one dot on each side before any side takes two**, the book's figure of
  period 3. Each symbol is an SVG whose accessible name reads the dots (`5 punktar: eitt par og
þrír stakir`).
- **The ten items' keys come from the engine**; the data holds only the options, and every wrong
  option carries what it would mean (`15 er sætistala fosfórs`, `Þetta er Fe²⁺`, `3d fylltist
síðast, en hliðarmálmur missir 4s-rafeindirnar fyrst`). Options shuffle per question.
- Terms are the book's: `gildisrafeind`, `kjarnarafeind`, `Lewis-tákn`, `katjón`, `anjón`.

## Jónir og eðalgös (2026-12-30)

The practice after Gildisrafeindir og jónir (`src/data/edalgos.ts`, `EdalgosScreen.tsx`), because
EFNA2EH05's class work asks which ions have a noble gas's rafeindaskipan and the game only asked for
one ion's skipan at a time. Seven items: the ion sulfur forms, the gas an ion matches, three items
where every fitting ion is ticked (argon, xenon, helíum), an element found from its ion, and the ion
that matches no gas (Zn²⁺). What an ion matches is worked out by `nobleOf` from the shared engine. A
first wrong verdict speaks of an ion the student ticked, or says that more fit, and never names one
that is missing. Do not take a question from a test: tests are confidential.

## Kanna and Svigrúmsmyndir (2026-12-23)

Two sections added for the course's weeks on chapter 6, both on the one interface. The game used
to open on the rules for filling shells; these give the evidence first and then let the student
apply Hund's rule by hand. The drafted Icelandic and the open rulings are in
`docs/REVIEW-QUEUE.md` C42.

**Kanna** is the first card, before part 1. Six predictions with the shared `PredictionStep`,
nothing counted, and the card shows `Lokið` once the last is seen:

1. kalíum: how its second ionisation energy compares with its first;
2. kalsíum: at which electron its large jump comes;
3. an unnamed element X, shown as six bars: which group it is in;
4. liþíum after helíum, 5. bór after beryllíum, 6. súrefni after nitur: whether the first
   ionisation energy is higher or lower than the element before.

- **The numbers are the book's and nothing is computed from a model** (`data/jonunarorka.ts`):
  three rows of the table „Síðari jónunarorka fyrir valin frumefni“ (kalíum, kalsíum, arsen; ch. 6,
  m68735) and elements 1 to 20 of its figure of first ionisation energies, rounded to tens.
  Scandium, gallium and germanium are left out of the table on purpose: in gallium and germanium
  the largest ratio between neighbours is not after the valence electrons, so "the big jump" would
  teach the wrong reading. X is arsen, the one remaining row with a jump to read.
- **Where the jump comes is derived**, not stored: `jumpAfter` finds the largest ratio, and the
  group options for X are built around it. `jonunarorka.test.ts` holds the falls in the chart to
  the two kinds the steps explain (a new shell after a noble gas; a new subshell or the first
  pairing).
- **Each picture shows only what has been predicted.** The chart of elements 1 to 20 grows step
  by step and is whole only at the last one, so no answer is on screen before its question.

**Svigrúmsmyndir** is an `Æfing` card after part 2, which teaches the order of filling. It is not
a level: the menu shows its best `N af 6 rétt` and it does not count toward `N af 3 hlutum lokið`.

- **Fifteen boxes, 1s to 3d, in filling order** (`engine/svigrum.ts`). A tap puts one electron in
  a box, a second pairs it, a third empties it. Each box is a button whose accessible name says
  its subshell, its place and what it holds (`2p, svigrúm 2 af 3: ein rafeind`).
- **Six atoms**: kolefni, nitur, súrefni, brennisteinn, kalíum, járn. The expected filling comes
  from Z by the Aufbau order and Hund's rule; nothing is stored per atom. The engine refuses
  króm and kopar, whose exceptions are part 3's, and any atom that needs 4p, which has no box.
- **Which orbital of a subshell holds an electron does not matter**: a filling is compared per
  subshell as counts of empty, single and paired boxes, so two single electrons in any two 2p
  boxes are right.
- **A first wrong try is told which rule the diagram breaks and never where**: the number of
  electrons, `Aufbau-reglan` or `regla Hunds` (`slipOf`). The diagram is kept for the second try.
  A second wrong try shows the atom's diagram in the same boxes, with the subshells that differed
  marked in amber and named for a screen reader.
- **`svigrúmsmynd` is the book's word** (17 hits in chapter 6) and is in `ordabok.md` since this
  change, as `orbital diagram;svigrúmsmynd`.

Both screens bring no page of their own; `App.tsx` hosts them in its section frame. Progress
gained `kannaCompleted`, `svigrumCorrect` and `svigrumTotal`. On the menu a student who has not
begun lands on Kanna; one who finished part 1 before Kanna existed lands on the next level
(`opening-host.test.tsx`).

## On the Year 1 list too (2026-12-24)

EFNA2AT02, the first year's autumn course, ends on rafeindaskipan: subshell and noble-gas
notation, predicting ions and very simple Lewis symbols, with no quantum numbers. Siggi ruled on
2026-12-23 that the Year 1 list of games "gets a card for Rafeindabygging under EFNA2AT02 that
opens the same game and names the sections first-years use". The card is in
`apps/landing/src/pages/GamesHub.tsx` (`year: '2-ar'`) and opens the game with `?ar=1`.

The game is the same one, with the same seven cards and the same saved results. The address
changes three things:

- **The way back.** The header's link and `Fleiri viðfangsefni` under the course line lead to the Year
  1 list, where the student came from (`gamesList`). Opened any other way they lead to Year 2's.
- **One line on the menu**, under its opening sentence: `YEAR_1_SECTIONS` names Rafeindaskipan,
  Lotukerfi og rafeindir and Gildisrafeindir og jónir as that course's material.
- **Cr and Cu in part 3 are Ítarefni** (Siggi, 2026-12-25), since that course leaves them out.
  `Level3` takes `exceptionsAsExtras`: the opening page says nothing of the exceptions, the run
  is the six other elements and ends `N af 6 rétt`, and the result offers the rest. Opened, a
  page of its own explains the exceptions and Cr and Cu follow, marked and not counted. The
  card's text on the menu leaves the exceptions out too (`YEAR_1_LEVEL3`).

The menu keeps the best run among runs over the same number of elements (`bestCorrect`). A run
over six replaces a saved one over eight, and the other way round, so `7 af 8` never turns into
`7 af 6`.

`year-1-visit.test.tsx` holds the first two, and that any other address leaves the game as it
was; `year-1-exceptions.test.tsx` holds the third. The
shared `games-link-to-hub.test.ts` reads the card off the hub and expects this game's source to
name both lists. Not changed for a first-year: the `Námsleiðin` line and the chapter under it
are Year 2's, and Kanna, part 1 and Svigrúmsmyndir carry no mark (accepted by Siggi 2026-12-25,
`docs/REVIEW-QUEUE.md` C32). Gildisrafeindir og jónir still asks for Cu²⁺, `[Ar] 3d⁹`, which comes
out the same whether or not a student knows that Cu is an exception.

**The Year 3 list carries the game too since 2026-12-28**, first under the elective EFNA3RL05, and
opens it with `?ar=3`. Two things change: both links lead back to the Year 3 list, and the menu
says `YEAR_3_SECTIONS`, that the levels are a review and Blokkir lotukerfisins is what the course
adds. Cr and Cu are counted, as in Year 2.

## Blokkir lotukerfisins (2026-12-28)

Built for the third-year elective EFNA3RL05, whose first week reviews chapter 6 with elements the
levels never reach: they stop at strontíum. It is the last card on the menu, after Gildisrafeindir
og jónir (the names and order Siggi approved on 2026-12-28). It has three parts:

1. **The walk.** The whole periodic table, with nothing on it but symbols. Each square is one
   electron more than the one before, and the card under the table says where that electron went.
   A square visited takes its block's colour. The walk is done once the first and the last square
   of all four blocks are found, since those two give a block's width; only then does the screen
   say that a block is as wide as its subshell holds electrons.
2. **The rule**, on osmíum, which the practice never asks for, with silfur as the exception.
3. **Ten items, both ways:** write the short form of an element (three), find the
   square of a configuration (three), find one element for a pattern of valence electrons (two),
   and last the two exceptions Mo and Au. `N af 10 rétt`; opened from Year 1 it is `N af 8 rétt`,
   and the two exceptions follow the result as Ítarefni, as Cr and Cu do in part 3.

What matters before touching it:

- **Nothing about an element is typed in but its exceptions.** The names and places are in
  `packages/shared/data/periodic-table.ts` (all 118, with the official names Siggi ruled on for the
  book on 2026-11-20), and the configurations in `packages/shared/engine/electrons.ts`, which was
  this game's own `engine/gildi.ts` until this section went past krypton. `blokkir.ts` holds which
  elements are asked about and nothing of their answers.
- **The f rows run from La to Yb and Ac to No, as in Brown**, which the elective reads. Then every
  square is one electron and the blocks are 2, 6, 10 and 14 wide. The Icelandic book keeps La and
  Ac in group 3; the rule page says so and how to count there.
- **Elements the sources disagree on are never asked** (`UNSETTLED` in the engine), and neither is
  one that the course's own exercises work with.
- **The order of the subshells is free.** `6s² 4f⁴` and `4f⁴ 6s²` are both right, since books differ.
  Part 2 grades the order; there the filling order is what is asked.
- **A square on a phone is about 18 by 24 px**, since the shape of the whole table is the subject
  and must be on one screen. Under the table stand four arrows of 44 px (`TableSteps`) that move
  the pick from where the finger put it.
- **The table is `ElementTable`** in `packages/shared/components/ElementTable/`, for the elective's
  other games too, and the practice is laid out by `TableFrame`, which moved from Lotukerfið to
  `Practice/`.

`blokkir.test.ts` holds the items, the counting and every sentence on a wrong answer, and
`blokkir-screen.test.tsx` plays the screen. Six states stand last in the game's list in
`e2e/mobile-game-screens.ts`. Wording and open choices: `docs/REVIEW-QUEUE.md` C85.

## The drawings (2026-12-26)

Kanna's cards have pictures, shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling), in
`KannaAtoms.tsx`: atoms that lose one electron each, with the energy it takes under them.

- **Where the electrons lie is a haze until the student has said,** and opens into shells. Kanna's
  numbers are the evidence for shells and subshells, so no picture may show one before the
  prediction it belongs to. The electrons in 2p get a colour of their own from the
  outcome of bór's card, where 2p is the answer.
- **The electron counts come from the configuration** the game already holds, and the energies from
  `data/jonunarorka.ts`.
- **Element X keeps its chart** and no picture, since the six bars are the question.
- On a phone 600 px tall or less the picture is smaller and has no key under it, so the options and
  the button stay on screen.

The boxes of Svigrúmsmyndir and the levels' diagrams are notation and are unchanged.

## The clarity review (2026-12-26)

Every screen was read cold, with the five questions of `docs/game-ux-standard.md`, by the author and
by two readers who saw only the pictures. The new Icelandic is in `docs/REVIEW-QUEUE.md` C84.

- **Part 1 opens on what an orbital is.** The page showed four coloured tiles with the names of the
  numbers and never said what a `svigrúm` is or looks like. It has the shapes now
  (`OrbitalShapes.tsx`, shaded: one s orbital and the three p of a shell), then the four numbers
  with what each tells and which values it takes. The pages for n = 2 and n = 3 are tables worked
  out from n (`QuantumPages.tsx`).
- **l is italic everywhere** (`QuantumText.tsx`), since an upright l reads as 1 or I. `Config` keeps
  a configuration on one line.
- **Part 2 has an energy ladder** (`EnergyLadder.tsx`), 1s to 5s with 4s and 3d marked, and
  the reason 4s fills first. The order of filling was a line of text. The boxes are drawn as in the
  verdict, so the diagram after an answer is not the first the student sees.
- **Worked examples are never a graded answer,** in all four sections: flúor in part 2, kóbalt in
  part 3, kalíum, arsen, gallíum and kóbalt in Gildisrafeindir og jónir. `example-not-an-answer`
  holds it. The graded elements are listed in the table above.
- **A valence electron is defined** where the word first stands, and a transition metal's d electrons
  count as valence electrons in both places that say so (part 3's verdict and Gildisrafeindir og
  jónir), as in the book.
- **Colours that meant nothing are gone** from the teaching pages: boxes are plain, blue `Mundu` or
  amber `Athugaðu`. In Kanna's pictures and the levels an element that is chosen is orange, as every
  choice is.

`clarity.test.tsx` holds the ladder's order to the order the grader uses, the tables to their n and
the pages to the names they must explain.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: the electrons of phosphorus with Hund's rule, which sets
of quantum numbers are possible, and why calcium forms Ca²⁺. Nothing is counted, so it ends `Lokið`.
The screen is shared (`@shared/components/PaperTasks`). None of it comes from a class test. `paper-
tasks.test.tsx` plays the section and works out every sum again.

Opened from the Year 1 list (`?ar=1`) the section poses `PAPER_TASKS_YEAR_1` instead, for EFNA2AT02, and the
menu marks that course's core parts (2027-01-01).

## Open

- **Energy ordering has little practice.** Why 4s fills before 3d is a teaching panel in part 2;
  since 2026-12-23 Svigrúmsmyndir asks it by hand for kalíum and járn, and nothing asks why.
  February's five-level table is in `docs/FEBRUARY-DECISIONS-RECOVERED.md`; its bridge to Lewis is
  the practice Gildisrafeindir og jónir.

**Fixed 2026-11-02**, found writing this file: part 2's input label, placeholder and format note,
and the menu card, gave oxygen's configuration as the example while oxygen is one of the answers.
The example is boron now (`1s2 2s2 2p1`), held by `example-not-an-answer.test.tsx`; the intro's
worked example of oxygen is teaching and unchanged.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`apps/games/2-ar/REVIEW_TRACKER.md`** still describes this game's April state (for example the
  ten-call `normalizeConfig` and the hint wording since corrected); `docs/README.md` says those
  trackers are superseded. Nothing in it is a live item.
