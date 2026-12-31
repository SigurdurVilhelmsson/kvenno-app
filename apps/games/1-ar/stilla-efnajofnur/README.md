# Stilla efnajöfnur

Chain position 6 of 10 in Year 1, between Reynsluformúlur and Útfellingarhvörf. The game teaches
balancing a chemical equation with coefficients, by the law of conservation of mass
(`Massavarðveislulögmálið`), and it is one of the platform's gold-standard games for its atom
counter: a table of each element's count on each side that updates as the student steps a
coefficient.

**Icelandic only since 2026-12-24** (Siggi's ruling for the nine games that had a language
switcher). The switcher, `useGameI18n`, `src/i18n.ts` and its English and Polish text are gone. The
menu's Icelandic is written in `App.tsx`, and each level card's two lines in
`components/levelConfigs.tsx` (`title`, `menuDescription`), where `wording.test.ts` reads them.
`icelandic-only.test.tsx` holds the menu to Icelandic whatever `kvenno-language` holds in the
browser, and `switcher-earns-its-place.test.ts` keeps the switcher out.

## Structure

The menu has eight cards: `Kanna`, three levels with the practice `Jafna og mynd` between the first
two, the practices `Frá lýsingu til jöfnu` and `Tegundir efnahvarfa`, and the lab `Vetnistilraunin`.
None is gated; any can be opened from the menu. The three levels are one component,
`components/Level.tsx`, configured per level in `components/levelConfigs.tsx`. Each plays every
equation of its tier once, in a shuffled order, from the 20 in `data/reactions.ts`.

| Part | Menu name                      | What it asks                                                                                                                        |
| ---- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `Atómin talin`                 | A teaching screen (why we balance, a worked H₂ + O₂ example, the method), then 7 equations with two or three elements, stored hints |
| 2    | `Fleiri frumefni í jöfnu`      | 7 equations with three or four elements, stored hints                                                                               |
| 3    | `Brunajöfnur og lengri jöfnur` | 6 equations: two combustions of hydrocarbons, glucose, ammonia, two single displacements; the hint is computed from the live counts |

The student sets each coefficient with `+` and `−` steppers (1 to 9, `EquationEditor.tsx`), so
there is no typed input. `Athuga` grades: right means the atoms balance **and** the coefficients are
the lowest whole numbers (`isBalanced && isReduced`). **Since 2026-12-22 a wrong first try gets a
second** (`usePracticeRun`): the verdict names the element that is off and never the coefficients,
and offers `Reyna aftur` and `Næsta`. A right second try counts; a second wrong one prints the
balanced equation and does not. Part 1 also draws the equation as whole units of each substance
(`MoleculeTray.tsx`), so a student sees that a coefficient adds whole molecules. In part 1 the hint
also highlights the unbalanced rows of the atom counter. Part 2's reaction 13, CaCO₃ → CaO + CO₂, is
balanced as printed, and its hint says so.

**An equation stands on one line (2026-12-26).** Siggi saw the last product of a four-substance
equation fall to a line of its own, on a laptop too, and called it "unnecessarily confusing". Each
formula had a column 44 px wide beside it, with the `+`, the number and the `−`. Now the number
stands in line with its formula and the buttons are centred over and under the two, so a substance
is no wider than what is written of it. The editor measures its own column (`@container`), not the
screen. All 20 equations fit from 360 px up. Of the described ones, which carry states, the longest
take two lines on a phone and then break at the arrow only. `e2e/stilla-equations-one-line.spec.ts`
plays every equation at four sizes, and an equation longer than NaOH + H₂SO₄ → Na₂SO₄ + H₂O has to
pass it. A written equation breaks the same way through the shared `EquationText`.

There is no running score: each level ends on the shared `ResultScreen` (`N af M rétt`,
`Til baka í valmynd`, `Æfa aftur` for a fresh shuffle), and the menu shows `N af M rétt` under each
level played. Progress is saved under `stillaEfnajofnurProgress`.

## One interface (2026-12-22)

This game is the first built on `docs/game-ux-standard.md`: the menu is `MenuCard`s, every section
opens with `SectionBar`, the levels and the practices run on `usePracticeRun` and
`PracticeActions`, and every label is from the standard's table of words (`Athuga`, `Reyna aftur`,
`Næsta`, `Sjá niðurstöður`, `Byrja`, `Áfram`). `ux-standard.test.ts` in `packages/shared` holds it.
Read the standard before adding a screen.

## Kanna

The first card on the menu (`KannaScreen.tsx`), four steps and nothing counted. Three predictions
on the shared `PredictionStep`: vinegar and baking soda in an open bottle on a balance (the mass
falls by the 2,6 g of CO₂ that 5,0 g of baking soda gives), the same in a closed bottle (the mass
stays, and the law of conservation of mass is named), and whether H₂ + O₂ → H₂O may be fixed by
writing H₂O₂ (no: that is another substance). Then the student balances that equation by adding
whole units, with the tray and the atom table. `kanna.test.tsx` holds the numbers and the order.

## Jafna og mynd

A practice card between parts 1 and 2 (`JafnaMyndScreen.tsx`, `data/jafna-mynd.ts`,
2026-12-25). Part 1 draws the molecules of each equation as the student sets it, and part 2 no
longer does. This card asks whether the student can read one from the other: a page with what the
coefficient counts and what the subscript counts, then eight items, `N af 8 rétt`. Two ask which
picture shows a substance (3H₂, 2H₂O), three which picture fits an equation, and three which
equation fits a picture.

- **Every wrong option is worked out from a misreading**, none is written by hand: the coefficient
  taken into the molecule (N₂ + H₆ → N₂H₆), the molecules drawn as single atoms, the two numbers
  changed round, the coefficient given to the first atom alone, the coefficients left out, or one
  molecule more than the equation names. So a first wrong try can say what the student's own pick
  shows, and never the answer. After a wrong equation its picture is drawn under the reason, to be
  held against the one in the question. After the second wrong try the verdict still says what the
  student's own pick was, under the right answer (2026-12-26).
- **Only substances made of molecules** are asked about, since a frame is a molecule.
- The options are shuffled each round. A picture's label for screen readers names its frames and
  atoms and neither the formula nor whether it is right.
- The hint is the two rules again and costs nothing.

`MoleculeUnit`, the frame part 1 draws, is used as it is. Its corners became half a row high with
this card, so that a frame whose atoms take two rows keeps every atom inside it; a frame of one row
looks as before. `jafna-mynd.test.ts` and `jafna-mynd-screen.test.tsx` hold the data and the screen.
Wording drafted by Claude (`docs/REVIEW-QUEUE.md` C77).

## Tegundir efnahvarfa

A practice card (`ReactionKindsScreen.tsx`, `data/reaction-kinds.ts`) for section 3.2 of the spring
course: samruni, niðurbrot and bruni, the three kinds Siggi named on 2026-12-22, and no
displacement. A teaching page gives each kind one sign and one example, none of which is asked
about later. Then twelve items: six ask which kind an equation is (one is two kinds, and either is
right), three ask what forms from given reactants, and each of those is followed by the same
reaction to balance. A first wrong try is answered with a question about the choice made, never
with the answer. `reaction-kinds.test.tsx` holds all of it. Wording drafted by Claude
(`docs/REVIEW-QUEUE.md` C29).

## Frá lýsingu til jöfnu

A card under the three levels, badged `Æfing` (2026-11-15, year-1 plan item 17). It is not a
fourth level (Siggi, 2026-08-29), and its count is kept apart. Six of twelve reactions told in
words, from the book's ch04/m68709 (_Að skrifa og stilla efnajöfnur_): its end-of-module
exercises and its sodium-in-water example, with methane for butane, whose 13 O₂ the steppers
(1 to 9) cannot reach, and the platform's `koldíoxíð`. The student first picks the reactants
and products with their states, (s), (l), (g) or (aq), the four the same module introduces.
Each side offers the right substances, each again in its likeliest wrong state, and a decoy
formula (`O` for súrefnisgas, `MgOH` for magnesíumhýdroxíð). A wrong pick names the side, and
for a wrong state the formula, never the right state, so a retry still counts. Then it balances
with the levels' `EquationEditor` and `AtomCounter`; a first wrong set of coefficients gets one
more try and a second shows the balanced equation, as the levels do. An item counts when the substances were right at the first
try and the coefficients are right. `data/descriptions.ts` writes out each formula's atoms,
since some carry brackets, and `from-description.test.tsx` holds them to `parseFormula`, the
coefficients to the atoms, each state to a word in the description, and plays a run to a perfect
count. Wording drafted by Claude.

## Vetnistilraunin

The last card on the menu, marked `Tilraun` (2026-12-24): the class lab _Verkleg æfing 5,
Framleiðsla vetnis_ (EFNA2MH03, spring), whose written work is two equations to balance. A strip
of magnesíum in 2 M saltsýra in glas A, the gas collected over water in glas B and lit with a
match, then let rise into a dry glas C. Nothing is measured in this lab, so nothing is typed.
Nine steps, eight of them counted (`N af 8 rétt`), built on the shared `LabBench`, `LabRecord`,
`LabAction`, `OptionList`, `PredictionStep`, `usePracticeRun` and `PracticeActions`.

| Step | What it asks                                                                                        |
| ---- | --------------------------------------------------------------------------------------------------- |
| 1    | Which of kopar, sink, silfur and járn release vetni: every one that applies, with the row on screen |
| 2    | Balance Mg + HCl → MgCl₂ + H₂                                                                       |
| 3    | Three acts set the lab up; then which substances are the hvarfefni and which the myndefni           |
| 4    | The ions in MgCl₂                                                                                   |
| 5    | Where the magnesíum is after the reaction                                                           |
| 6    | One act fills glas B; then why the vetni rises to the top of it and pushes the water out            |
| 7    | Three acts test the gas with a match; then balance H₂ + O₂ → H₂O                                    |
| 8    | A prediction, not counted: glas C is turned above glas B. Where is the vetni a few seconds later?   |
| 9    | What the móða inside glas C is, and why glas B showed none                                          |

- **Nothing is typed in as an answer** (`utils/vetnisbekkur.ts`). Whether a metal releases vetni
  comes from the book's electrode potentials in `@shared/data/electrode-potentials`, and a test
  holds the worksheet's printed row to them. The coefficients of both equations are found by
  `balance`, which searches with the game's own `checkBalance`, so the key cannot disagree with
  the grader, and an equation the steppers (1 to 9) cannot balance throws on import. The salt's
  ions come from the metal's couple and the formula being neutral. The `14 sinnum léttari` of the
  prediction's explanation is the molar mass of N₂ over that of H₂. Kvikasilfur and platína stand
  in the row as the worksheet prints it and are never asked about: the shared table has no row
  for them.
- **Every word is in `data/vetnisbekkur.ts`**: the items, the acts, the lines the lab says after
  each act, the Mæliblað, the labels of the drawings and the verdict lines. The screen is
  `components/Vetnisbekkur.tsx` and the drawings `components/VetnisbekkurViews.tsx`. Code names
  keep `bekkur`; a student reads `tilraun` (Siggi, 2026-12-24).
- **The two balancing steps use the levels' own `EquationEditor` and `AtomCounter`**, each with
  `embedded`, which drops the card the part draws around itself so that the equation stands in the
  lab's apparatus panel and the counter beside it on a laptop. The option defaults to off, so the
  levels and both practices are as they were.
- **A first wrong try says what is wrong with the student's own answer and never the answer.**
  Step 1 says which way the marks are off and never which metal; a choice says where to look; an
  equation says which atoms do not add up (`buildUnbalancedDiagnostic`), and a balanced equation
  that is not in lowest whole numbers has a line of its own. `Reyna aftur` keeps the marks and the
  coefficients and clears a single choice.
- **The worksheet's words are named once** (Siggi, 2026-12-23): `virkniröð málma` beside the
  sheet's word for the row, and `magnesíum` beside the sheet's shorter spelling. The sheet's word
  for an ionic compound is a form the glossary guard refuses anywhere in a game, so the screen
  says `jónaefni` alone and `vetnisbekkur.test.ts` says why.
- **Fit**, measured in CI's font with wrong answers first: every step shows its prompt, its control
  and its way on at 360 by 640, 390 by 664 and 1366 by 657. At 375 by 548 all do but step 2, whose
  `Athuga` is 68 px under the screen on arrival, so its loop does not list that phone. The right
  option of step 6 is two lines long on purpose: with a third the item no longer fits that phone.
- **Tests:** `vetnisbekkur.test.ts` (the chemistry and the words) and
  `vetnisbekkur-screen.test.tsx` (the screen played through), and twenty screens in the game's
  block of `e2e/mobile-game-screens.ts`, nine of them loops. The best run is saved as
  `vetniCorrect` and `vetniTotal`, and the card is never marked done.
- **Open:** `docs/REVIEW-QUEUE.md` C59 lists the choices and every drafted sentence for Siggi.

## What matters before touching it

**The name and the identifier (2026-09-24).** The verb for balancing an equation is `stilla`
(Siggi's ruling, 2026-08-26; the governed-terms row bans the old verb in the forms that shipped),
and the game was renamed for it in August. On 2026-09-24 the identifier followed: the folder, the
URL and the progress key moved from the old `jafna-jofnur` names.

- `server/nginx-site.conf` 301-redirects `/efnafraedi/1-ar/games/jafna-jofnur.html` to
  `stilla-efnajofnur.html`; confirmed live on 2026-10-18 (`docs/REVIEW-QUEUE.md`, section A).
  **Keep the redirect**: links in old class material outlive any deploy.
- `App.tsx` passes `['jafnaJofnurProgress']` as `useGameProgress`'s `legacyKeys`, so progress saved
  under the old key is carried over once and the old key removed
  (`packages/shared/hooks/__tests__/useGameProgress.test.ts`, "legacy keys").
- The same name is on the hub card, the tab title and the menu header, which
  `packages/shared/i18n/__tests__/game-titles-agree.test.ts` holds.

**B12 — a doubled answer is not an answer (fixed 2026-08-26).** `4H₂ + 2O₂ → 4H₂O` balances, and
the old check said `Rétt!`. `checkBalance` in `utils/balanceChecker.ts` now returns `isReduced`
beside `isBalanced`, the level requires both, and a balanced but unreduced set gets its own
feedback (`Atómin standast á, en stuðlarnir eru ekki í lægstu heilu tölum …`) rather than a bare
`Rangt`. The game also has to say the rule before grading it: part 1's banner reads `Notaðu lægstu
heilu tölurnar sem ganga upp.` (over the equation since 2026-12-26; the other screens say
`Stilltu efnajöfnuna með lægstu heilu tölunum.` there), and since 2026-10-23 (decisions item 49 (b)) the parts 2 and 3
menu descriptions carry the same sentence, since a student can start at either.
`balance-checker.test.ts` was this game's first test file; it also checks that all 20 stored
answer keys balance, are reduced and reject their own double. `wording.test.ts` holds the menu
sentence.

**Part 3's hint agrees with the grader.** It is computed from the live counts, and it used to look
only at the atom balance, so on a doubled set it said the equation looked balanced and sent the
student to `Athuga`, which marked it wrong — spending their one attempt. It now says what is still
wrong. `hint-agrees-with-grader.test.tsx` plays every part 3 equation through the real steppers.

**A wrong answer gets a reason (2026-08-27).** `diagnoseMisconception` fills the `FeedbackPanel`
misconception slot from the coefficients the student set: nothing changed (what a coefficient
does, and that the subscripts must never change), only one side changed where the other needs a
coefficient, an element counted in one molecule but not another on the same side, and the
diatomic parity trap. It says nothing where it cannot read the answer, and nothing about a
balanced but unreduced set. The subscript word is `lágstafur` (decisions item 13, 2026-10-23).
`misconception.test.ts` guards it.

**The method teaches the book's order (decisions item 48 (c), 2026-10-02).** part 1's `Aðferð til
að stilla` used to list a fixed order that put súrefni before vetni, while reaction 8's hint said
`stilltu súrefni síðast`, as the textbook does. It now teaches the principle: elements in one
substance per side first, those in several (usually súrefni and vetni) last, a free element such as
O₂ allra síðast. `method-order.test.tsx` checks the list against every hint.

**Wording.** `wording.test.ts` scans the game's own source for what the platform guard could not
see here: conjugated and bare forms of the old verb, a non-word participle, a pronoun that did not
agree with neuter element names, `viðbrögð` for a reaction, a coined word for a displacement, and bare `skiptihvarf` without its qualifier (`einfalt` /
`tvöfalt`, Siggi's ruling 2026-08-29). It also holds the menu to the data: part 3's description
says `einföld skiptihvörf`, which reactions 17 and 18 are, and no language may claim a double
displacement; and the learning path's element counts (`2–3`, `3+`) must match parts 1 and 2.

**Phones.** On a short portrait phone (the SE, at most 600 px tall) the `Athuga | Vísbending` row
is wrapped in `PinnedActions`; its measurement is the `stilla-efnajofnur` entry in `PIN_USES`,
`e2e/mobile-vertical.spec.ts`. After `Athuga` focus moves to the feedback, and `Næsta` ignores a
press within 400 ms (`phone-scroll.test.tsx`).

## Layout

```
src/App.tsx                       menu, chain string, progress (stillaEfnajofnurProgress,
                                  legacy key jafnaJofnurProgress)
src/components/Level.tsx          the one level: equation, atom counter, Athuga, hint, feedback
src/components/levelConfigs.tsx   per-level title, hint source, part 1's intro and banner
src/components/EquationEditor.tsx coefficient steppers, 1 to 9
src/components/AtomCounter.tsx    the live count table
src/data/reactions.ts             20 reactions: 7 easy, 7 medium, 6 hard, answer coefficients
src/utils/balanceChecker.ts       checkBalance, coefficientsAreReduced, the diagnostic and
                                  misconception text
src/__tests__/                    balance-checker, hint-agrees-with-grader, method-order,
                                  misconception, phone-scroll, wording;
                                  next-guard-clock.ts is a helper
```

Run the tests from the repo root: `pnpm exec vitest run apps/games/1-ar/stilla-efnajofnur`.

## The clarity review, 2026-12-26

Every screen was read against the five questions in `docs/game-ux-standard.md` (Siggi's ask of the
same day), every control pressed, and the pictures alone given to a reader who had not seen the
code. No control was dead. What changed:

- **Every balancing screen says what to do over the equation.** parts 2 and 3 opened on an
  equation of ones with no instruction. `utils/balanceWords.ts` holds the sentences all the
  screens share, among them `TASK` and `NOT_REDUCED`.
- **An answer is printed as the balanced equation** (`RightEquation.tsx`), where it was a list of
  numbers to be matched with the formulas. An equation that is balanced with ones alone says so.
- **Part 1's teaching page defines `stuðull`** and marks its three steps as steps. Its boxes had
  four colours that meant nothing; it now has one `InfoBox`, `Mundu`.
- **Coefficients are written against the formula** (`2H₂O`) in every section, as the book does.
- **Frá lýsingu til jöfnu** says to pick all the substances, each in the right state, and a wrong
  pick is told whether a substance is missing, does not belong or stands in two states.
- **Vetnistilraunin** says under each picture what stands in glas A and glas B, prints the key to
  (s), (l), (g) and (aq) under the Mæliblað, and marks the line being written.
- **Jafna og mynd** keeps the student's own misreading in the verdict after the second try.
- **The atoms in a frame** stand with the one that holds the others in the middle (`atomsInFrame`):
  H O H and not H H O, which a reader took for two bonded H.

New wording is listed in `docs/REVIEW-QUEUE.md` C84.

## Fixed 2026-11-15

The two "Af hverju" cards said atoms only change their `tengsl`, a relationship; a bond is `tengi`,
and the sentence now says the atoms `raðast bara saman á nýjan hátt` (year-1 audit, Phase 0 item
5). `wording.test.ts` bans the old phrase.

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). Vetnistilraunin's
set-up is one still picture, tube A with its stopper and hose, the beaker of water and tube B on its
head in it, and the bench says in words what happens between two of them
(`VetnisbekkurViews.tsx`). The molecules in the tray are balls in the colours all the games give the
elements.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: balance and count the atoms in a table, equations from a description, and a drawing of the molecules. Nothing is counted, so it ends
`Lokið`. The screen is shared (`@shared/components/PaperTasks`). Every number is worked out from the
ones printed before it, and none comes from a class test. `paper-tasks.test.tsx` plays the section
and works out every sum again.

## Open

- **The counter can be chased.** The August review noted the atom counter is never gated, so a
  student can press `+` toward the smaller number until every row turns green without reasoning
  (`apps/games/1-ar/CURRICULUM_REVIEW.md:209`). No ruling.
- **Phone smoke test** on a real phone, Stilla efnajöfnur among the games named:
  `docs/REVIEW-QUEUE.md`, section A.
