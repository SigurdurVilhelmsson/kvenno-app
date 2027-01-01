# Leysnijafnvægi

**Status: complete and registered.** An opening search, a page to try salts on, a Nærmynd and three parts, 197 tests of its
own, in `build-games.mjs`, on the hub, and seventh in the Y3 `Námsleiðin` chain, after pH Títrun
and before Gibbs-orka (it was last, after Stuðpúðar, until the line took the course's order on
2026-12-22). On the one interface for games since 2026-12-22: see _On the shared design_ below.

The 25th game, and the **last of Phase 5's four confirmed curriculum gaps**. Ka/Kb closed with
Sýrufastinn, empirical formula with Reynsluformúlur, electrolytes and precipitation with
Útfellingarhvörf and Lausnir's Rafkleyfi. This is the quantitative half of that last one.

## The arc it closes

`1-ar/utfellingarhvorf` answers "will it precipitate?" **by rule** — look the ions up in the
solubility table, say yes or no. This answers the same question **by number**, and they share their
anchor compounds on purpose. A Year-1 student learns AgCl is insoluble. A Year-3 student learns that
"insoluble" means 1,3 × 10⁻⁵ M, which is not zero, and that whether a precipitate actually appears
depends on how concentrated the solutions were.

`ORPHANED_GAMES_ASSESSMENT.md:468` measured the absence: `Ksp`, `samjón`, `leysnimargfeldi` and
`mólleysni` returned **exactly two lines repo-wide, both in `ordabok.md`**. The words were in the
dictionary and in no product. The common-ion effect was touched but never named —
`equilibrium-shifter` runs `AgCl(s) ⇌ Ag⁺ + Cl⁻` with added Ag⁺ as a Le Chatelier stress, so
predicting the left shift _is_ the effect, and `samjón` returns zero in that game.

## Where the constants came from, and the problem underneath

**Until 2026-09-20 no Ksp value on this platform had a source at all.** `appendix-d.ts` carried
Tables D.1 and D.2 only, and Siggi's 2026-09-19 ruling is that a constant with no Appendix D row
does not ship — so this game could not be written. Siggi supplied Table D.3 and it is now
transcribed there.

**The two books disagree here far more than they do on acids, and it is worth knowing.** The school's
Icelandic textbook has its own `Leysnimargfeldi` appendix
(`efnafraedi-2e/02-mt-output/appendices/m68868`). Across the 33 compounds both tables list:

|                   |                                                          |
| ----------------- | -------------------------------------------------------- |
| agree within 30 % | 12                                                       |
| differ by ≥ 3×    | **13**                                                   |
| worst cases       | Ca₃(PO₄)₂ 1538× · PbCrO₄ 1400× · CoCO₃ 714× · BaSO₄ 209× |

Brown wins, by the ruling. But unlike the acid case this has a consequence for students: a BaSO₄
molar solubility computed from one book is **14× the other**, so someone checking the appendix in
the book they can actually read will find the game contradicting it. The pool therefore draws
preferentially from `AGREES_WITH_ICELANDIC_APPENDIX`, and **every salt outside that set carries a
written note saying what the other book says and why it was kept anyway.**

Two rows are deliberately absent. **PbI₂ is not in D.3** — Brown lists six lead salts and no iodide
— so under the ruling that dropped TRIS from Sýrufastinn it cannot carry a Ksp here. That is a pity,
since it is the bright yellow precipitate Útfellingarhvörf opens with; that game is qualitative and
needs no constant, so the arc still joins. **Hg₂I₂'s exponent is illegible in the source page**
(it reads `10⁻¹·¹`), and guessing it was not an option.

## The starred sulfides are a trap, not a data entry

Table D.3's own footnote: the starred rows are for

```
MS(s) + H₂O(l) ⇌ M²⁺(aq) + HS⁻(aq) + OH⁻(aq)
```

so their constant is a **three-species product** `[M²⁺][HS⁻][OH⁻]`, not `[M²⁺][S²⁻]`. Handing CuS to
`molarSolubility` returns √(6 × 10⁻³⁷) — a number with no physical meaning that looks entirely
plausible on screen, and is wrong by twenty orders of magnitude. This is the single easiest way to
ship a wrong answer in the topic.

They carry `hydrolytic: true` in D.3, the pool throws if one is ever added, and **two** tests hold
it: one that no shipped salt is flagged, and one that the flags are still on the ten rows that need
them — because without the second, dropping the flags would make the first pass vacuously.

## Why nothing is stored

A salt is a formula and a name. Its Ksp is read from `appendix-d.ts`; the molar solubility, the Ksp
expression, the dissolution equation, the common-ion result, Q and every precipitation threshold are
computed. The old `solubility-equilibrium` stored 21 answer keys beside the data they came from —
the assessment recomputed them and they were sound, but the PbI₂ pair had **already drifted**
(9,8 × 10⁻⁹ in the table against 8,8 × 10⁻⁹ derived at `problems.ts:285`). One drift is the whole
argument.

## Three defects in the old game that shaped this one

- **A grader that could not read its own output.** `Level2.tsx:48` did `.replace(/10/g, 'e')`, so
  the format the game advertised at `:279` parsed to its mantissa, the plain-decimal form parsed to
  0, and an Icelandic comma parsed to 1. Here the answer is entered as **mantissa and exponent in
  two fields**, which is typeable on any keyboard — and which also lets the feedback say which half
  is wrong, where a merged box could only say "wrong". An earlier version of this line said "right
  digits, wrong power of ten" is what forgetting the 4 in 4s³ looks like. It is not: dropping the 4
  changes the digits (by ∛4 for a 1:2 or 2:1 salt), and so does a square root taken for a cube root.
- **The dilution pre-computed away.** `Level3.tsx:92-98,244-249` did the mixing arithmetic on all six
  items and left a binary button, removing the only step students get wrong. Here the diluted
  concentrations appear only after the prediction is committed, and one problem mixes 25 mL with
  75 mL so that halving is not the answer.
- **Fractional precipitation posed only where the shortcut worked.** `Level3.tsx:372` printed both
  Ksp values on cards where the two compounds shared a stoichiometry, so "lowest Ksp first" was the
  whole answer. The shipped Mohr problem is the opposite case: AgCl has a Ksp **150× larger** than
  Ag₂CrO₄ and precipitates first anyway, which is exactly why the red indicator works.

## Two findings from building it

- **`precipitationOrder` had `x` and `y` swapped.** For 1:1 salts the two are equal and it looked
  correct; for Ag₂CrO₄ it returned 1,2 × 10⁻⁸ instead of 1,1 × 10⁻⁵ and duly reported the chromate
  precipitating first — inverting the one result the task exists to teach. The function now requires
  an explicit `sharedIon` rather than inferring anything.
- **The common-ion approximation is not always safe here.** The textbook move is to drop the salt's
  own contribution next to the added ion. For PbCl₂ that is wrong by **53 %**, because its molar
  solubility is 1,6 × 10⁻² M and the salt supplies more of the common ion than a 0,010 M solution
  does. A first draft of the test asserted the approximation held across the whole pool; it does
  not. `commonIonApproximationIsSafe` now applies the **same 5 % threshold Sýrufastinn uses**, so a
  student meets one convention rather than two, and the shipped problems are held to it.

## Terminology

All four terms were ruled in February and had **zero occurrences** until now — decided, never
adopted. The corpus confirms every one: `mólarleysni` 33 hits against 0 for `mólleysni`,
`samjónahrif` 6, and the appendix title is `Leysnimargfeldi`.

| Concept                  | Term              |
| ------------------------ | ----------------- |
| solubility product       | `leysnimargfeldi` |
| molar solubility         | `mólarleysni`     |
| common ion effect        | `samjónahrif`     |
| fractional precipitation | `hlutfelling`     |

**The symbol stays `Ksp`.** The Icelandic appendix titles itself `Leysnimargfeldi` and writes the
symbol `K_lm` once, but the book's running text uses `K_sp` **81 times**. So the Icelandic word
names the concept and the international symbol names the constant — exactly the arrangement
`sýrufasti` and Ka already have.

## Layout

```
src/engine/ksp.ts              the maths; no React, no Icelandic
src/data/salts.ts              16 salts, every constant read from Appendix D.3
src/data/problems.ts           10 solubility · 6 common-ion · 6 mixing · 2 fractional
src/engine/botnfall.ts         the opening search's numbers: sixteen glasses, four ways to sort them
src/data/botnfall.ts           every word of the opening search
src/engine/naermynd.ts          Nærmynd's numbers: AgCl saturated, common ion, mixing, Mohr
src/data/naermynd-steps.tsx     Nærmynd's four scenes, as data
src/components/                BotnfallScreen, BotnfallViews (its drawings), NaermyndScreen,
                               KannaScreen, SkiljaScreen, AefaScreen, BeitaScreen,
                               ScientificInput (the answer row, with the `±` key) and
                               Sci (a number held on one line)
src/__tests__/                 197 tests — ksp.test.ts, answers.test.tsx, both-books.test.ts, stated-claims.test.ts,
                               screens.test.tsx, second-try.test.tsx, phase-flow.test.tsx,
                               phone-play.test.tsx, phone-scroll.test.tsx, decimal-comma.test.tsx,
                               naermynd.test.ts, naermynd-screen.test.tsx and the three botnfall
                               tests; play.tsx is the driver they share (it plays by label and
                               role, as a student does)
```

## On a phone

Part 2's answers are typed as a number and a power of ten, and every one has a **negative** power.
Both fields raise the decimal keypad, and on an iPhone that keypad has no minus key — so until
2026-09-23 a student on an iPhone could not enter a single part 2 answer. `ScientificInput` adds a
`±` key beside the power on touch screens only, the same control and label as
`3-ar/jafnvaegisfasti`'s; `phone-play.test.tsx` plays an answer through it. The rest of the phone
pass was layout: scientific numbers are held on one line (`Sci`), so `1,8 × 10⁻¹⁰` never breaks
at its `×`, and panels that set two numbers side by side stack below `sm`.

**Each play loop fits a phone screen (vertical-scroll pass, 2026-09).** Scrolling and focus go
through the shared helpers in `@shared/utils` (`useScreenTop`, `revealSpan`,
`useRevealAfterCommit`, `useArmedAfter`); the game's own `src/utils/reveal.ts` is gone.

- Every screen opens at its top with its name focused, at any width, and back on the menu the next
  phase not yet done is on screen and focused. On a phone the menu shows its cards first,
  with the overview paragraph after them; in landscape they are 2 × 2.
- Kanna: the salts are a grid of four on a phone (three below 360 px, six on its side). Picking
  one brings its card on screen with the list and moves focus to the card. Letting go of the
  slider — its `change`, never while the finger is still dragging — brings in the bars through
  `Áfram`, on a laptop too, since the first move is what brings that button. On its side, the salt
  card and the slider sit side by side.
- Part 1: each `Áfram` focuses the new rung and, on a phone, brings it in down to the button.
- Parts 2 and 3 are laid out by the shared `PracticeFrame`: after `Athuga`, focus goes to the
  verdict (a group labelled `Niðurstaða`), and as much as fits of problem → answer → verdict →
  `Næsta` is brought in. `Næsta` and `Reyna aftur` ignore a press within 400 ms of appearing, and
  `Athuga` one within 400 ms of `Reyna aftur`, so a double tap can neither skip the verdict nor
  spend the second try. Enter in the number moves to the power of ten; Enter there checks. On a
  laptop the problem and the verdict are on the left and the answer and its buttons on the right;
  on a phone on its side the problem sits beside the answer.

## On the shared design (2026-12-22)

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The parts are named for what they teach
since 2026-12-28 (`1. Frá Ksp til mólarleysni`, `2. Reikna mólarleysni og Ksp`, `3. Botnfall þegar
lausnum er blandað`), and the card this file calls Kanna is `Hve mikið leysist?`; the buttons, the bar and the result are the shared ones.

- **The site header is on the menu only.** Every section opens with `SectionBar`: `← Til baka`,
  the section's name and, in part 1, part 2, part 3 and Nærmynd, where the student is (`3/10`). The
  game's own `BackButton` is gone.
- **Kanna** says `Dragðu sleðann til að halda áfram.` in a status line until the slider has moved, and then
  shows `Áfram`, which opens part 1. **Part 1**'s rungs end in `Áfram` and the last in `Byrja`,
  which opens part 2; the note on samjónahrif opens with the last rung.
- **Part 2** is one run of ten on `usePracticeRun` and `PracticeActions`, ending in `ResultScreen`
  (`N af 10 rétt`). A wrong first answer gets its reason without the answer (the two slips of
  decision 120, or which half of the entry is off) and `Reyna aftur` with the entry kept; a right
  second try counts; a second wrong one prints `Rétt svar: …`. The note on the ratio comes only
  with the answer. An empty or unreadable entry is asked again and uses no try.
- **Part 3** counts its six mixing problems (`N af 6 rétt`). The two orders of precipitation
  are Ítarefni (Siggi's rulings, 2026-12-23: hlutfelling with the Mohr titration goes beyond
  EFNA3JL05, and marked items come last and are not counted). The phase runs on the shared
  `useRunWithExtras`: six problems, the result, and on it `Opna ítarefni`, which poses the Mohr
  pair and the order of three as `1/2` and `2/2` under the heading `Hlutfelling` with the mark,
  nothing counted, and back to the same result (`beita-extras.test.tsx`). **The whole part
  is marked `Ítarefni` since 2027-01-01** (Siggi: the course ends at 17.4, before precipitation by
  Q), on its card and on two of the menu's `Þú lærir` lines; it counts as before. A count saved over the old eight stays on the
  card until the phase is run again. A tap picks (`Já, Q > Ksp` and `Nei, Q < Ksp` are
  radios, the shared `OptionList` since 2026-12-23 and 44 px tall where they were 52, their words
  centred by a class on the label itself, since one handed to the option loses to the shared
  part's own left alignment; a salt in an
  order is a pressed chip showing its place) and `Athuga` checks. An item with
  two possible answers (yes or no, and the Mohr pair) has one try, and the working comes with the
  verdict. The order of three has a second try: the first verdict gives the method, never an order
  or a threshold. The reminder to dilute stands beside the options, outside the problem's box: the
  phone checks read the problem before and after a double tap, and a line that goes at `Athuga`
  looked to them like a new problem.
- **The menu** shows each counted section's best count and `Lokið` for Kanna and part 1. Progress
  saved before the counts shows `Lokið` for parts 2 and 3 too.
- **Green and red are the verdict's.** Nærmynd's chips, buttons and panels are neutral and the mark
  for Q past Ksp is amber. The particles keep their colours (chloride green, Ag₂CrO₄ brick red).

**Where the guards live now.** `second-try.test.tsx` holds that no first wrong verdict in part 2 or on
the order of three contains the answer (it failed 6 of 15 with the one-try rule and the withheld
answer taken out), the second tries, and the counts. `screens.test.tsx` keeps the checks it had
(empty bars, the two books, the empty-field example, the slips of decision 120) and plays them
through `Athuga`. `phase-flow.test.tsx` holds where each finish goes, the best count on the menu
and old saved progress. `phone-scroll.test.tsx` holds focus and reveals. Three of its tests held a
desktop window still: feedback moved only when it ran past the bottom edge, working taller than
the window came up to its first line, and `<main>` came back only when its top had scrolled away.
They are replaced by any-width ones, since the shared frame reveals at every width and a section
opens at its top. The two-column laptop layout is not rendered in these tests (`useIsWide` is
false in jsdom); its fit was measured in a browser, below. The recorded phone paths are in
`e2e/mobile-game-screens.ts`: 38 of them, six with a play loop, and the order of three, the
tallest item, has a loop of its own. Part 3's result with its offer and the first Ítarefni item
have paths of their own since 2026-12-24.

**Measured, in the local font and CI's wider one:** at 360 × 640 and 390 × 664 every part 2 problem
and part 3 item shows its prompt through `Athuga` on arrival, and every verdict with its buttons.
At 375 × 548 the Mohr pair's verdict leaves `Næsta` about 24 px under the screen. At 1366 × 768
parts 2 and 3 show the verdict and `Næsta` without scrolling; the working under the Mohr pair's
verdict runs 80 to 100 px under the window, which the frame leaves to a scroll. Measured again
on 2026-12-24 with the heading `Hlutfelling` over the two orders (24 px): the same at every size,
the 24 px at 375 × 548 included. Part 3's result with its offer is whole at 360 × 640, 390 × 664,
375 × 548 and 1366 × 657; sideways at 740 × 340 `Opna ítarefni` is 17 px under the fold.

## Hvenær myndast botnfall?: the search before the law (2026-12-25)

The first card on the menu (`data-phase-card="botnfall"`, eyebrow `Æfing`). Every other page of the
game starts from Ksp = [Ag⁺][Cl⁻]; this one lets the student find that it is a **product**, and then
how large it is. It is Explore: nothing is graded or counted, it is none of the three parts, and it
ends `Lokið` and goes on to Kanna. Five pages:

1. **A prediction.** Two clear solutions, one with Ag⁺ and one with Cl⁻, and a salt the first-year
   rule calls `torleyst`: does it always come down? Two glasses answer, equal in both ions, one
   cloudy at 10⁻² M and one clear at 10⁻⁶ M.
2. **Sixteen glasses**, 10⁻², 10⁻⁴, 10⁻⁶ and 10⁻⁸ M of each ion. Four by hand, then the rest at once.
3. **Sorted by one number at a time:** the sum, [Ag⁺], the product, the ratio. A number decides if no
   column holds both kinds of glass. Only the product manages it, and only it opens the way on.
4. **Where the border lies.** [Ag⁺] is held at 1,0 × 10⁻⁵ M and the student closes in with twelve
   values of [Cl⁻], on a ruler of the product. When 1,6 and 2,0 × 10⁻⁵ M are both tested nothing is
   left between them, and Ksp is named.
5. **A prediction with a hundred times more Ag⁺**, which is the common-ion effect Kanna goes on with.

Two things worth knowing before changing it:

- **The spacing of the grid is load-bearing.** On neighbouring powers of ten (10⁻³ to 10⁻⁶ M) the
  _sum_ also parts cloudy from clear, so a student could settle on the wrong number with every glass
  in agreement. `botnfall.test.ts` holds that no number but the product does it at any cut.
- **Ksp is never written in `engine/botnfall.ts`.** A glass is cloudy when the product is above the
  game's own `AGCL.ksp`. The Icelandic book's 1,6 × 10⁻¹⁰ falls in the same gap of the search, so no
  glass changes between the books.

The precipitate is drawn alike in every cloudy glass, and the page says that it would hardly be seen
where one ion is scarce. Tests: `botnfall.test.ts`, `botnfall-screen.test.tsx`,
`botnfall-menu.test.tsx`. What waits on Siggi is REVIEW-QUEUE C68.

## Nærmynd: the ions behind Ksp (2026-11-15)

A menu card after Kanna, before the three parts, graded by nothing and never marked done, following the
particle-view template (`docs/particle-view-template.md`). Four scenes, all on silver salts:

1. **Mettuð lausn:** AgCl on the bottom of a glass, a few ions in solution, drifting. The text gives
   s = √Ksp and says how far the picture exaggerates: one Ag⁺ per 4,1 million water molecules.
2. **Samjón bætt við:** the same glass in 0,010 M NaCl. Solubility falls about 750-fold (the exact
   root from `solubilityWithCommonIon`), and the picture keeps one Ag⁺ where the first scene had three, saying that the real
   difference is much larger.
3. **Tvær lausnir blandaðar:** 50 mL each of AgNO₃ and NaCl at a chosen concentration, the dilution
   done first, and a Q meter on a log axis that tips past Ksp. The four offered concentrations are
   each at least a factor of 3 from the line (`naermynd.test.ts`), so neither book's Ksp flips them.
4. **Mohr-títrun:** a slider over log[Ag⁺]. White AgCl comes down at 1,8 × 10⁻⁸ M and red Ag₂CrO₄
   only at 1,1 × 10⁻⁵ M, from `precipitationOrder`, when 99,8 % of the chloride has precipitated.
   This scene is Ítarefni (`extra: true` in `data/naermynd-steps.tsx`, 2026-12-24): its heading
   and its place in the row of scenes carry the mark. Nærmynd counts nothing, so that is all.

**Every picture is exaggerated, which this topic cannot avoid.** In the two still scenes the ions carry a dashed ring, and the scene says there are far fewer. In the other two a ball stands for a
share or an amount, and the line under the picture says which: 7 of each ion in all in the mixing, 0,001 M
a ball in the Mohr titration.
The spectators Na⁺ and NO₃⁻ are drawn pale, without a ring, and named `meðjón`.

**It opens on one prediction (2026-12-23),** before any scene (`docs/game-ux-standard.md`,
Nærmynd). By the solubility rules AgCl is „torleyst“; 50 mL of 1,0 × 10⁻⁵ M AgNO₃ is poured
into as much NaCl of the same strength: does AgCl come down? The options are nearly all of it, a
small part of it, and none. The outcome is none, since Q = 2,5 × 10⁻¹¹ is below Ksp = 1,8 × 10⁻¹⁰.
A picture stands above the question since 2026-12-26 (`OpeningPicture.tsx`): the two solutions with
their ions, and the beaker they are poured into with a question mark in it, which the outcome opens
on scene 3's glass after mixing (`mix-picture.ts`), with no solid. A phone keeps the sentence on the
solubility rules above it and leaves the volumes to the picture. It is the shared `PredictionStep`, asked
on every opening, never stored and never counted. `PREDICTION` in `data/naermynd-steps.tsx` takes
its concentration from the scene's own list and Q from the engine (`docs/REVIEW-QUEUE.md` C55).

**On a laptop a scene is one screen (2026-12-24),** on the pattern of pH Títrun's Nærmynd (its
README has the rules). The card is `max-w-6xl` there. The glass stands on the left, beside its
controls in the two scenes that have them (the mixing and the Mohr titration) and alone in the
two still ones; the title, with its `Ítarefni` mark on the Mohr scene, the text and the step row
stand on the right, the row at the foot of a block as tall as the screen, which every step brings
to the top. `naermynd-laptop.test.tsx` holds the block and `e2e/naermynd-laptop.spec.ts` measures
it.

## Fixed 2026-11-14: verdicts that flipped in the Icelandic book

From the Year-3 development plan (`/mnt/project-files/3-ar-throun/`). Part 3 shows Brown's Ksp
beside each mixing problem, so a student working on screen was never graded wrongly; one who
checked the constant in the school's own appendix (`m68868`) got the opposite verdict on three of
the six. The two BaSO₄ problems precipitated by Brown (1,1 × 10⁻¹⁰) and not by the Icelandic book
(2,3 × 10⁻⁸), and the close call on SrCO₃ was 3 % under Brown's Ksp and 29 % over the book's
7 × 10⁻¹⁰. The BaSO₄ problems are now ten times more concentrated, the close call is AgBr (both
books 5,0 × 10⁻¹³, Q at 0,85 of it), and CaF₂ moved to Q = 5,5 Ksp so one problem still has a
small ratio. `packages/shared/data/appendix-d.ts` gained `ICELANDIC_APPENDIX_KSP` for the salts in the pool (16 of them since 2026-12-27), and `both-books.test.ts` holds every mixing verdict and both precipitation orders to
it, at least 10 % from the line in both books. The Mohr context gave both factors (150-fold by Brown, 18-fold by the Icelandic book) until the clarity review dropped them.

## Fixed 2026-10-23, mobile-pass decisions 120 and 121

- **Part 2 names the two slips this topic is known for** (decision 120 (b)). For a 1:2 or 2:1 salt,
  a molar solubility within 2 % of √Ksp is told it took the square root, which holds only for
  1:1, and one within 2 % of ∛Ksp that the 4 in Ksp = 4s³ was forgotten. Since 2026-12-22 the
  line is the reason in the shared `FeedbackPanel` under `Rangt`, on the first wrong try and the
  second; until then it sat under the screen's own feedback card as "Algeng villa".
  `solubilitySlip` in `engine/ksp.ts` decides it; `ksp.test.ts` holds the
  engine and `screens.test.tsx` plays both slips, and a plain wrong answer, through the screen.
- **Kanna says where the two books disagree** (decision 121). Every salt carrying a
  `divergenceNote` (AgI, Ag₂CrO₄, CaCO₃, BaSO₄) shows `Íslenska kennslubókin gefur annað Ksp. Hér er notað gildið úr ensku kennslubókinni (Brown).` under its card; the others do not (`screens.test.tsx`).

## The drawings (2026-12-26)

Shaded, as `docs/drawing-style.md` says. Nærmynd's glass is the shared `Beaker`, its ions `token`
balls in the colours of `data/naermynd-colors.ts` and its solids shared `Crystal`s. The ions lie
where `scatter` puts them, clear of each other, and drift to new places as before. The marks of
Hvenær myndast botnfall? (the shared `GlassMark`) are small shaded glasses: a clouded one is darker, with white
grains and a white layer, so the two kinds still differ in greyscale. The scales keep their notation.

## The clarity review (2026-12-26)

The five questions of `docs/game-ux-standard.md`, asked of every screen, with two fresh readers who saw
only pictures. The new wording is in `docs/REVIEW-QUEUE.md` C84.

- **All ten of part 2's answers stood in Kanna,** which listed every salt with its Ksp and its solubility to three
  figures. Part 1 works Ag₂CrO₄ out too, and Nærmynd and the opening search give AgCl's.
  Kanna now lists the eleven salts it has something to say about and prints solubility to one figure
  (`um 1 × 10⁻⁵ M`), and part 2 poses salts and directions no page before it answers. CuCO₃ and NiCO₃ joined
  the pool for that, with both books' constants. `answers.test.tsx` holds it.
- **A two-figure answer is right.** Some answers rounded to two figures lie outside 2 % of the exact number, so
  a student who rounded as asked could be marked wrong. `gradeAnswer` takes either, and so does the
  check for the two known slips.
- **Every verdict has its working,** under `Útreikningur`, and each printed line follows on a calculator from
  the line above. Part 2 gave only the formula, and part 3 printed
  Q without saying how it came about.
- **Pictures agree with the numbers beside them.** The mixing scene draws seven of each ion whatever the
  strength, so what comes down is a share that can be counted; it drew ten of each where some came down
  and five where none did. The Mohr scene draws ten balls of each ion, 0,001 M a ball.
- **The scales say what they show:** `lograkvarði`, what one mark on it is worth, and [Ag⁺][Cl⁻] on the Q meter.
  On a phone Kanna's first two and last two marks had run together.
- **Words.** The page that opened with a promise ("if you can do this one you can do them all") says what the
  steps are; Hlutfelling says what the word means before it asks for an order; the menu's formulas say what
  their letters are.

Left as they were: Nærmynd's colours, part 3's question of which way round Q and
Ksp stand, and the reminder to dilute.

## Other questions on each run (2027-01-01)

`SOLUBILITY_ROUNDS` and `MIXING_ROUNDS` in `data/problems.ts` hold a second set, posed on
`Æfa aftur`. In part 2 six of the ten are new; the rule that no earlier page prints an answer leaves
few salts to ask about from s to Ksp, so four come again. In part 3 all six mixtures are new and four
of the verdicts are turned round, each the same in both books. The Ítarefni orders keep one version.

## Leysni í g/L og Ksp úr pH (2027-01-01)

A counted practice (`data/gramm.ts`) for two kinds of task in EFNA3JL05's tests, with a second version on the
next run. Every Ksp is Appendix D's. Part 3 is marked `Ítarefni` since the same day (Siggi): the
course's plan ends at solubility.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: from Ksp to grams in a litre, pure water against a salt solution, and which of two salts dissolves better.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **Selective precipitation is only posed as ordering, not as a separation yield.** "How much of the
  first ion is left when the second starts to come down" is the question a real separation asks, and
  it is not here.
- **No temperature dependence.** Every constant is at 25 °C, and the game says so but never uses it.
