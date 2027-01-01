# Gibbs-orka

Year 3, chain position 8 of 8, after Leysnijafnvægi (`src/components/MenuScreen.tsx`): Gaslögmál →
Jafnvægisfastinn → Hliðrun jafnvægis → Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi →
**Gibbs-orka**. It was fifth until 2026-12-22, when the line took the order the course teaches
in. The chain string is enforced across all Y3 games by
`3-ar/syrufastinn/src/__tests__/chain-string.test.ts`. On the one interface for games since
2026-12-23: see _On the shared design_ below, which is the place to start.

It teaches Gibbs free energy, ΔG° = ΔH° − TΔS°: given ΔH° and ΔS° for a reaction and a
temperature, compute ΔG° and say whether the reaction is `sjálfgengt`, `ekki sjálfgengt` or at
`jafnvægi`, and see how the four sign combinations of ΔH and ΔS decide whether temperature can
change the verdict.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing about this game.

## Structure

`src/App.tsx` is a small switch: the menu, or one section. Each section is a component of its own
and opens with the shared `SectionBar`.

| Section                                                     | What it does                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Menu (`MenuScreen`)                                         | A `MenuCard` for Gerist það af sjálfu sér?, Formerki ΔS, ΔG° og hitastig, the three levels (`1. Reikna ΔG°`, `2. Hvörf úr iðnaði og náttúru`, `3. Hvað segir ΔG° okkur?`; 10 / 12 / 8 problems) and `4. ΔG° og K`, each counted one with its best `N af M rétt`, and Keppnishamur's three buttons with their records; under them a static derivation of ΔG = ΔH − TΔS |
| Gerist það af sjálfu sér? (`SjalfgengiScreen`)              | Ungraded, since 2026-12-25. Six pages from processes that happen by themselves to ΔG (see _Gerist það af sjálfu sér?_ below)                                                                                                                                                                                                                                          |
| ΔG° og hitastig (`KonnunScreen`), called Kanna in this file | Ungraded. A fixed demo reaction (ΔH = −100 kJ/mól, ΔS = −200 J/(mól·K), crossover 500 K) and a 200–1200 K slider; ΔG and its sign update live. `Byrja`, which opens part 1, comes once the slider has been past the crossover                                                                                                                                         |
| Formerki ΔS (`FormerkiScreen`)                              | Counted, since 2026-12-25. Twelve equations: read the change and the sign of ΔS from the moles of gas (see _Formerki ΔS_ below)                                                                                                                                                                                                                                       |
| A level (`GameScreen`, `learning`)                          | One run on `usePracticeRun`: every problem of the level once, in a random order. Type ΔG° (kJ/mól), pick one of three verdicts, `Athuga`. Two tries; the answer, the steps, the two bars and the graph's point come with the answer. Ends in `ResultScreen`                                                                                                           |
| ΔG° og K (`GibbsKScreen`)                                   | ΔG° = −RT ln K: a teaching page (the relation, the book's table, an ungraded ΔG° slider at 298 K with K on a log axis) ending in `Byrja`, then one run of seven with two tries, ending in `ResultScreen` (see below)                                                                                                                                                  |
| Keppnishamur (`GameScreen`, `challenge`)                    | Problems drawn at random from the chosen level, 90 seconds each, one try, a score and a streak that start from 0 every run. No end and no result screen; the menu keeps the best run                                                                                                                                                                                  |

Grading (`check` in `src/components/GameScreen.tsx`): ΔG° goes through `isDeltaGCorrect`
(`src/utils/thermo-calculations.ts`), parsed with `parseStudentNumber`, so the decimal comma works
(`type="text"` + `inputMode="decimal"`). It is right within **±3 kJ/mól,
but never more than a quarter of |ΔG°|, and never less than 0,1** (`deltaGTolerance`). The quarter
was added on 2026-09-23: a flat ±3 marked `0`, half and double right wherever |ΔG°| < 6, e.g.
Demant → Grafít (−2,9 kJ/mól at 298 K). It bites only below |ΔG°| = 12; a whole-number answer
still passes wherever |ΔG°| ≥ 2. The verdict comes from `getSpontaneity`, and the worked solution
and Kanna use the same function, so none of the three can disagree about a borderline value. Both
parts must be right. An entry that is not a number is asked again and uses no try.

**The temperature.** A level asks at the temperature the slider shows, which starts at the
problem's own. From the first `Athuga` until the answer is out the slider is fixed, so the second
try is at the question the verdict was about; after that it moves again and the bars and the graph
follow it. Keppnishamur asks at the problem's own temperature and shows no slider.

## Before touching it

- **The levels' data is stored and held to the book.** Each of the 30 problems in
  `src/data/problems.ts` carries a hand-typed `deltaH` and `deltaS`. Since 2026-10-03 the ΔH of
  every reaction the book's table reaches equals what `packages/shared/data/thermo.ts` derives
  (`formation-enthalpy.test.ts`); the few it cannot reach are pinned in the same test. The opening
  Gerist það af sjálfu sér? stores no result at all: it reads that file and works its numbers out.
- **What the tests check.** `data-integrity.test.ts` checks required fields, unique ids, and that
  each problem's `scenario` (1–4) matches the signs of its ΔH and ΔS. `thermo-calculations.test.ts`
  checks the formula and the equilibrium band. `grading.test.ts` asserts the ΔG°
  grader rejects `0`, half, double and `NaN` for every problem at every slider temperature.
  `decimal-comma.test.tsx` plays all 30 problems to their solution and reads the whole screen for a
  decimal point, a `-0` or a double minus. `formation-enthalpy.test.ts`, `standard-entropy.test.ts`,
  `co-enthalpy.test.ts` and `atp-values.test.ts` hold the values the book or a paper reaches; the
  ones out of their reach are under **Open**, and for those a wrong number with the right sign
  passes. The tests that play the screens are listed under _On the shared design_.
- **The i18n switcher was stripped on 2026-09-19** (`docs/i18n-coverage.md`); there is no
  `i18n.ts` and no `useGameI18n`. The Icelandic is hardcoded in the components.
- **Terminology** is governed by `packages/shared/i18n/ordabok.md` and the table in `CLAUDE.md`
  (`vermi`, `sjálfgengur`, `sjálfgengi`). Since 2026-09-23 the game follows it for enthalpy
  (`vermi`, `vermibreyting`), entropy (`óreiða`, and the textbook's `óreiðubreyting`), and
  exo/endothermic (`útvermið` / `innvermið`); `icelandic-text.test.tsx` holds those. Five names
  are still Siggi's call — see **Open** — and `governed-terms.test.ts` matches strings only, so it
  cannot catch agreement.
- **Some reactions repeat:** water vaporisation at 298 K and 373 K (ids 5, 13), and the Haber
  process at 500 K and 298 K (11, 23), where the verdict turns. Two exact repeats went on
  2027-01-01: id 24 was Haber at 500 K again and is now the burning of ammonia, and id 30 was the
  contact process again and is now ammonium nitrate dissolving, innvermið and still sjálfgengt.

## Layout

```
index.html                           <title>Gibbs-orka - Kvennaskólinn</title>
src/App.tsx                          the switch between the menu and a section, and saved progress
src/levels.ts                        the three levels' names, ThermoProgress, isBetter
src/components/MenuScreen.tsx        the menu: the cards, Keppnishamur's buttons, the reading under them
src/components/SjalfgengiScreen.tsx  Gerist það af sjálfu sér?: its six pages
src/components/SjalfgengiViews.tsx   what they show: the boxes, the table of arrangements, the account
src/components/KonnunScreen.tsx      Kanna
src/components/FormerkiScreen.tsx    Formerki ΔS: the teaching page, the run of twelve, its result
src/components/FormerkiViews.tsx     what it shows: the moles of gas as balls, S° as bars, the scale
src/components/GameScreen.tsx        a level and Keppnishamur: the run, the tries, the clock, the verdict
src/components/ProblemParts.tsx      what a problem's screen is built from: the problem card with its
                                     temperature, the graph, the worked solution, the reference card
src/components/GibbsKScreen.tsx      ΔG° og K: the teaching page, the run of seven, its result
src/components/EntropyVisualization.tsx   the gas before and after the problem's own reaction
src/components/TugOfWar.tsx               ΔH° against −TΔS° as bars, ΔG° their sum
src/data/problems.ts                 30 problems: reaction, ΔH, ΔS, default T, scenario, difficulty
src/data/sjalfgengi.ts               every word of Gerist það af sjálfu sér?
src/data/gibbs-k.ts                  ΔG° og K's seven problems and where each number comes from
src/data/formerki.ts                 Formerki ΔS: the twelve equations and every word of the section
src/data/index.ts                    re-export
src/types.ts                         Problem, GameMode, Spontaneity
src/utils/thermo-calculations.ts     calculateDeltaG, getSpontaneity, crossoverTemperature,
                                     isDeltaGCorrect, deltaGAxisHalfRange
src/utils/entropy-account.ts         the system's, the surroundings' and the total entropy change
src/utils/two-boxes.ts               the arrangements of particles in two boxes
src/utils/entropy-sign.ts            the change an equation shows, the sign it gives ΔS, and the
                                     mistakes a wrong reading is
src/utils/reaction-entropy.ts        the moles of gas a reaction starts and ends with, and why ΔS°
                                     has its sign
src/utils/slips.ts                   the mistakes a wrong ΔG° can be read as, and their sentences
src/utils/gibbs-k.ts                 kFromDeltaG, deltaGFromK, kJPerDecade, the graders and slips
src/utils/sign.ts                    toggleSign, behind the ± button (see Phones)
src/utils/format.ts                  formatRounded: formatDecimal that never prints -0
src/utils/deck.ts                    practiceDeck: the order of a level's run
src/__tests__/                       549 tests in 26 files; play.tsx is the driver the screen tests
                                     share (it plays by label and role, as a student does)
```

## Phones

**The `±` button is what makes a negative ΔG° typeable on an iPhone.** The ΔG° field raises the
decimal keypad, as the decimal-comma rule requires, and on an iPhone that keypad has no minus key —
while 18 of the 30 problems have a negative ΔG° at their default temperature. The button flips the
sign of whatever is in the field. It shows only on touch screens (`pointer-coarse`); a desktop
keyboard has a minus key and the desktop row is unchanged. `phone-play.test.tsx` plays a negative
answer through it.

Where the screen lands: every section opens at its top with its name focused, at any width. A
level and ΔG° og K are laid out by the shared `PracticeFrame`: the next problem comes in at its
card, and after `Athuga` focus goes to the verdict (a group labelled `Niðurstaða`) and as much as
fits of problem, answer, verdict and `Næsta` is brought in. `Næsta` and `Reyna aftur` ignore a
press within 400 ms of appearing, and `Athuga` one within 400 ms of `Reyna aftur`, so a double tap
can neither skip the verdict nor spend the second try. A level's first problem is moved by the
least that shows it whole, down to `Athuga`. On a 375 by 548 phone the card and `Athuga` are taller
than the screen, so there it is shown from the problem's name down, and only the card's two labels
are above the screen.

On touch screens the temperature sliders are 44 px tall, all of it draggable (the 8 px track is the
track pseudo-element, drawn in the middle; padding would not do, since a drag that starts in an
input's padding does not move the thumb), with a 28 px thumb, in `src/styles.css` under
`(pointer: coarse)`. The rest is
layout, each piece restoring the desktop look at `sm`: cards lose padding; the ΔH and ΔS cards stack
in Kanna and in the problem card; the progress stats become rows; the graph legend wraps in rows;
the two boxes of gas stand one above the other; and
Keppnishamur's clock, points and streak are three chips in a row above the problem.

## On the shared design (2026-12-23)

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The section names are its own (Siggi's
November ruling); the buttons, the bar and the result are the shared ones. The notes under
**Fixed** below describe the screens as they were when each fix was made; where they name a button
or a mode this section replaced, this section is the current one.

- **The site header is on the menu only.** Every section opens with `SectionBar`: `← Til baka`,
  the section's name and, in a level and in ΔG° og K's run, where the student is (`3/10`).
  `App.tsx` was 1 600 lines holding every mode; it is a switch now, and each section is a file.
- **A level is the shared practice loop**, and the mode's old name, Æfingarhamur, is gone from the
  screen: the bar says `1. Reikna ΔG°`. The source note of two ΔG° og K problems named it until 2026-12-27; it says `eins og í 2. hluta` now. The answer has two parts, ΔG° typed and one of three
  radios (`Sjálfgengt`, `Jafnvægi`, `Ekki sjálfgengt`) on the shared `OptionList`, each centred by a
  class on its label (one handed to the option loses to the shared part's own left alignment, and
  on a phone the words sat 3 px left of centre until 2026-12-23). A wrong first `Athuga` says which part is
  off and never either answer: for a wrong verdict the rule for reading the sign of ΔG°
  (`SIGN_RULE`); for a wrong ΔG° the mistake the number is, where it is one of four
  (`src/utils/slips.ts`: ΔS° left in J, T in °C, TΔS° added, the sign), and otherwise the method.
  `Reyna aftur` keeps the problem, the temperature and the part that was right, which is locked.
  A right second try counts; a second wrong one prints `Rétt svar: ΔG° = … kJ/mól, ….` with the
  reasoning. The level ends in `ResultScreen` (`N af M rétt`) and the menu keeps the best count.
- **The scaffold stays** (mobile-pass decision 109 (c)): the formula with the problem's numbers in
  place, `ΔG° = (ΔH) − (T)(ΔS/1000)`, stands above the field, and the field finishes the line. So
  the field has no visible label of its own; its accessible name is `ΔG° við N K í kJ/mól`.
  Nothing that shows the answer stands before it: the bars, the graph's point, the worked steps
  and which side of the crossover the temperature is on all come with the answer.
- **The temperature is part of the problem card**, with its slider. It is free before the first
  `Athuga`, fixed until the answer is out (`Læst frá fyrsta svari þar til lausnin birtist.`), and free
  again after, when the bars and the graph follow it. Keppnishamur shows the temperature as a
  plain row with no slider, where it used to show a disabled one.
- **Keppnishamur keeps what a timed mode keeps**: the clock, points, the streak, one try, and the
  answer with the verdict. Its bar says `Keppnishamur: Reikna ΔG°` and has no position, since a run has
  no end. A right answer shows `+N stig`.
- **Kanna** says what is left to try in a status line (`Dragðu sleðann þar til hvarfið hættir að
vera sjálfgengt.`) until the slider has been past 500 K, and then shows `Byrja`, which opens
  part 1. On a phone the ΔG line and the two bars stand above the slider, so the thumb is under
  everything it moves.
- **ΔG° og K** is a teaching page ending in `Byrja` (`Áfram` when a round is under way), a run of
  seven with two tries, and `ResultScreen`. Its first wrong verdict is the slip it always named
  (the sign, kilojoules, log for ln), a power of ten that is off while the digits are right, or the
  method; the working comes with the answer. The grey link `Skýring og sleði` goes back to the
  teaching page in the middle of a round. The menu keeps its best count, which it did not before.
- **Green and red are the verdict's.** The bars that favour or oppose a spontaneous reaction are
  teal and amber (`FAVOUR`, `OPPOSE` in `TugOfWar.tsx`), the menu's ΔH and ΔS headings amber and
  violet, and the three radios carry no tick or cross: a picked one is ringed orange. The four
  scenario chips are teal (always spontaneous), amber (never), and indigo and violet for the two
  that depend on temperature (`src/styles.css`); they were green, red, amber and blue.

- **The crossover temperature has no symbol of its own (Siggi, 2026-12-25).** It was a `T` with the
  English subscript _cross_; the word `umbreytingarhitastig` stands beside every formula now, so the
  formula is plain `T = ΔH° / ΔS°`, on the menu, in the formula card and in Skref 4, and the graph's
  dashed line says `T = 461 K`. With the answer the last line of the card reads `500 K er yfir umbreytingarhitastiginu` (`undir`, or `við umbreytingarhitastigið (jafnvægi)`),
  short enough to stay one line at 360 px. The graph's legend called ΔH° `Y-skurður`, and then `Skurðpunktur við y-ás: ΔH°`, until the clarity review: the axis stands at 200 K, so the line does not meet it there. `crossover.test.tsx` and `icelandic-text.test.tsx` hold the words.
- **The three verdicts fit beside the ΔG° field on a laptop.** They did not until 2026-12-25:
  `Ekki sjálfgengt` stood 22 px outside its card at 1366 px (57 in CI's wider font), and in a window
  of 1024 to 1180 px the page scrolled sideways. In the row each verdict takes the width of its
  longest word (`RADIO_OPTIONS_BESIDE` in `GameScreen.tsx`), and where the card is too narrow for
  the row they stand under the field. `e2e/game-interactions.spec.ts` holds it at both widths.

**Where the guards live now.** `second-try.test.tsx` holds what each first verdict says, that no
first verdict on any of the 30 problems contains the answer, what is locked on the second try, the
counts, and that an unreadable entry uses no try. `slips.test.ts` holds the four mistakes and that
a number the grader marks right is never read as one (methane's combustion at 310 K, where the
Celsius mistake lands inside the tolerance). `answer-hidden.test.tsx` holds decision 109: what
waits for the answer, the scaffold, and Keppnishamur's fixed temperature. `answer-checking.test.tsx`
holds the grading and the clock; `points-in-keppnishamur-only.test.tsx` that a level scores
nothing; `gibbs-k-screen.test.tsx` ΔG° og K's page, run and result; `phone-play.test.tsx` the `±`
key, focus and reveals; `decimal-comma.test.tsx` and `icelandic-text.test.tsx` every printed number
and the wording, over every component. The two-column laptop layout is not rendered in these tests
(`useIsWide` is false in jsdom); its fit was measured in a browser. The recorded phone paths are in
`e2e/mobile-game-screens.ts`: 52 of them, 15 with a play loop, counting the two sections added on
2026-12-25.

**One shared change came with it.** On a laptop `PracticeFrame` puts the space between the prompt
and the verdict under it on the verdict's own group, as a top margin, where the prompt gained a
bottom margin when the verdict arrived. With reduced motion a margin that changes on an element
already on the page lands a frame after the reveal, and this game's first verdict ended 8 px under
a 1366 by 768 laptop's window on 16 of its 30 problems. A flex gap was tried first and does not
do: it does not collapse with a margin the prompt's last line carries, and the desktop comparison
found Lausnir's part 2 verdict 16 px lower. With the margin, the 263 laptop screens of the nine
other games on the frame match main exactly.

**Measured, in the local font and CI's wider one:** at 360 × 640 and 390 × 664 all 30 problems show
the problem through `Athuga` on arrival (590 px at most) and every first verdict with its buttons;
the formula line is 26 px above the field, so a keyboard leaves both in view. At 375 × 548 a level
opens with `Athuga` on screen (it was 70 to 90 px under it until the first problem was shown from
its name down); the next problems come in at the card's top, with `Athuga` on screen or, where the
problem's name takes two lines, under 20 px below it. On a phone on its side the
question and `Athuga` fit; the answer with its bars and steps is taller than the screen, in a level
and in Keppnishamur, and `Næsta` is a flick down. At 1366 × 768 and 1440 × 900 a level, Keppnishamur,
Kanna and ΔG° og K show the problem, the answer card, the verdict and `Næsta` without scrolling;
the worked steps under the verdict are read by scrolling.

## Fixed

- **Id 17, steam reforming, is `Hvarf metans og vatnsgufu` — 2026-10-23 (decision 110, Siggi's
  word).** It was `Gufumyndun`, which reads as vapour formation. The name is the textbook's phrase
  (ch. 13, m68801), as `equilibrium-shifter` already uses. `icelandic-text.test.tsx` holds it.
- **The Erfitt prompts read as graded tasks — fixed 2026-10-23 (mobile-pass decision 111 (b)).**
  Ids 23–30 told the student to compute K, use Hess's law or ΔG° = −nFE°, or predict a melting
  point, under the heading `Áskorun`, while the grader checks only ΔG° and the verdict. The box is
  now `Til umhugsunar (ekki metið):` and every prompt is a question to think about (drafted
  wording). Grading them, option (a), waits on ΔG° = −RT ln K returning to the formula card.
  Since 2026-11-15 the relation is taught and graded in ΔG° og K (below). Siggi's call that
  day: the prompts stay ungraded, and ids 23, 24 and 27 (`inGibbsK`) say they are worked and
  graded there; ATP's is the seventh problem.
  `icelandic-text.test.tsx` (`the Erfitt prompts`) holds it.
- **Two names settled — fixed 2026-10-23 (mobile-pass decision 110, in part).** Kanna called the
  crossover temperature `þveragahitastig` and the game `Umbreytingarhitastig`; both now say
  `umbreytingarhitastig`. Id 27 `ATP vatnsrofhvarfun` is `Vatnsrof ATP`, built on the glossary's
  `vatnsrof`. Both are rows in `icelandic-text.test.tsx`.
- **The answer was on screen before the student answered — fixed 2026-10-23 (mobile-pass
  decision 109 (c)).** The "Við núverandi hitastig" panel printed the ΔG° asked for and its
  verdict beside the question, the graph's point at the slider's temperature carried the same ΔG°
  as its label and the verdict as its colour, and the T_cross box said in green or red which side
  of T_cross the slider stood. Since the answer is graded at the slider's temperature, a
  Keppnishamur player could also slide a scenario 3 or 4 problem to T_cross and answer `0` /
  Jafnvægi. All four now wait for "Athuga svar", and Keppnishamur's slider is fixed at the
  problem's temperature (`Í keppni er hitastigið fast.`, drafted wording). The substituted line
  `ΔG° = (ΔH°) - (T)(ΔS°)` stays, ending `= ?`, as the scaffold, and so do the line on the graph
  and T_cross itself: reading a sign off the line and comparing T with T_cross is the reasoning
  taught. Kanna keeps the live readout. `answer-hidden.test.tsx` holds it.
- **Points and streaks are Keppnishamur's only — fixed 2026-10-03 (mobile-pass decision 1 (b)).**
  Score and streak accrued in Æfingarhamur too, and the stored score was never reset, so
  Keppnishamur's "Stig" was a lifetime total including practice and `Hæsta stig` always equalled
  it. Keppnishamur now scores from 0 every run; Æfingarhamur scores nothing and ends each round
  with `N af M rétt`, and the menu shows each difficulty's best round and Keppnishamur record. The
  old `score`, `highScore`, `bestStreak` and `problemsCompleted` mixed the modes and are not read.
  `points-in-keppnishamur-only.test.tsx` holds it.
- **Id 25, C(s) + ½O₂(g) → CO(g), stored ΔG°f(CO) as its ΔH — fixed 2026-09-22.** It carried
  −137 kJ/mol, CO's Gibbs energy of formation; the enthalpy of formation is −110,5. Because the
  game computes ΔG° = ΔH − TΔS, it subtracted TΔS from a number that already had it subtracted and
  showed ΔG° = −163,8 at 298 K. The verdict was right by luck — ΔH < 0 and ΔS > 0 make it
  spontaneous at every temperature — but every number was wrong. `co-enthalpy.test.ts` holds ΔH to
  `thermo.ts` and checks that the game's own ΔG° at 298 K lands on ΔG°f(CO), −137,2.
- **Fixed 2026-09-23, each guarded by a test that failed against the code before it:**
  - **Practice mode became unplayable after one timed-out challenge.** Entering a mode calls
    `startNewProblem` in the same click as `setMode`, so its `mode === 'challenge'` check read the
    screen being left and never reset the clock; the time-out did not check the mode either. So
    the clock stayed at 0 and every Æfingarhamur problem opened already marked "Tíminn rann út!",
    and a second Keppnishamur run inherited the first run's remaining seconds. Now every new
    problem gets 90 s and only Keppnishamur can time out (`answer-checking.test.tsx`).
  - **A half-right answer was boxed in green.** The box looked for `Rétt` in the message, and
    both half-right messages say "Rétt svar: …". It now reads whether the answer was right.
  - **"Spurning N" was the stored count of correct answers plus one**, so it stood still on a
    wrong answer and opened at "Spurning 8" on a return visit. It now counts this run's questions.
  - **The ΔG° grader accepted `0`, half and double** for small ΔG° — see Grading above.
  - **The worked solution disagreed with the grader at |ΔG°| = 1** (`≤ 1` against `< 1`): protein
    unfolding at 332 K was "JAFNVÆGI" in Skref 3 and "Ekki sjálfgengt" in the feedback. And Kanna
    called ΔG = 0 at 500 K "Ekki sjálfgengt — ΔG > 0", at the one temperature its own "Hvað sést?"
    list calls equilibrium. Both now use `getSpontaneity`.
  - **A crossover temperature was shown where there is none.** The game took T = |ΔH°/ΔS°| for
    every problem, so the absolute value invented one wherever ΔH° and ΔS° have opposite signs
    and ΔG° never reaches 0. Demant → Grafít (id 15) was given an `Umbreytingarhitastig` of 576 K
    and told in red that 298 K was "undir T_cross", and its graph drew a "ΔG = 0" point at 576 K,
    3,8 kJ/mol off its own line; the ATP problem (id 27) had the same at 571 K. Now
    `crossoverTemperature` returns nothing unless the quotient is positive
    (`crossover.test.tsx`).
  - **The ΔG° graph was empty for methane combustion and photosynthesis**, whose lines lie outside the fixed ±500 kJ/mol axis (ΔG° ≈ −800 and +2870). The axis widened for them, and since the clarity review it fits every line, from ±5 up (`deltaGAxisHalfRange`, `graph-range.test.tsx`).
  - **Every number printed a full stop** — the placeholder, stored ΔH°/ΔS°, the live panel, the
    solution, the feedback, `R` and `E°`. Rounding printed `273 K (-0°C)`; Skref 2 printed a negative
    TΔS bare (`-283 - -25.9`); and ΔS° = 3,3 J/(mol·K) was converted to `0.003` kJ/(mol·K), so the
    steps did not reproduce their own total.
  - **Icelandic:** English (`Óreiða (Entropy)`, `solid → liquid → gas`), grammar (`tvær
drifkraftir`, `ræður orkuáhrifin`, `Byrja æfingarhamur`, `Fjögur Atburðarás`, `Lofttegundir
hvarf`, `Bræðsla ís`, `Próteín (felltur)`, `við háum hita`), spelling (`óreguáhrif`,
    `vetnisproxíðs`, `örstaður`, which the textbook calls `örástand`), the name `Dímun NO₂`, which
    is in neither the glossary nor the textbook (the book writes `tvíliðun NO₂` for this very
    reaction), and the menu's promise of `vísbendingar` in a mode that has no hints.

## Gerist það af sjálfu sér? (2026-12-25)

The game began at ΔG = ΔH − TΔS and never said why that number decides anything. This is the first
card on the menu, and it ends where the levels begin. Nothing is graded, and the card
says `Lokið`. Its reasoning is the book's chapter 16.1 to 16.4.

1. **Hvað gerist ef við bíðum?** Six processes, marked and then shown. Four happen, and among them
   heat goes out, in, or nowhere, so no rule about heat fits all four.
2. **Fjórar agnir, tveir kassar.** A press moves a particle to the other box and the table collects
   the arrangements. The way on comes with the sixth even split, so the student has seen one
   against six before entropy is named.
3. **A prediction:** how often a hundred particles all stand on the left.
4. **Ísinn og herbergið.** One mole of ice in rooms at −10, 0 and +10 °C. The ice's own entropy
   change is the same in all three, so the total is what decides, which is the second law.
5. **A prediction:** the cold pack, which cools its surroundings and dissolves all the same.
6. **Ein tala um kerfið.** The same table for five processes with a column more, times −T, and its
   three rows get their names: −TΔS, ΔH and ΔG.

What to know before touching it:

- **One account for every number.** `utils/entropy-account.ts` holds the heat, the system's entropy
  change and the temperature of each process; the surroundings' share, the total and the energy
  column are worked out from them. The ice is the book's 6,00 kJ, the three reactions come from
  `packages/shared/data/thermo.ts`, which gained ammonium nitrate and its two ions for this.
- **The ice's entropy change is its heat over 273,15 K, 22,0 J/K, where the book prints 22,1.** With
  the book's rounding the total at 0 °C would be +0,1 and not zero, on the page that says ice and
  water are in equilibrium there.
- **Splitting water is called `Klofnun` on its button** because `Vatn klofnar` was wider than the
  button on a 360 px phone.
- `data/sjalfgengi.ts` holds the words, and `Reply` keeps two lines free under each question, so an
  answer that comes and goes does not move the options.
- Fit, in CI's font: every page shows its button on arrival at 360×640, 390×664, 375×548 and
  1366×657. On a phone on its side (740×340) pages 2 and 3 show `Áfram` after a scroll of 148 and 85
  px, and page 5 its `Sjá hvað gerist` after 36 px.

`__tests__/sjalfgengi.test.ts` holds the account to the book, the sorting to the thermodynamics and
the wrong rules to a counterexample on the page; `sjalfgengi-screen.test.tsx` plays the six pages.

## Formerki ΔS (2026-12-25)

A counted practice, after Kanna and before the levels. The levels hand the student ΔS° as a
number; nothing asked where its sign comes from. The book teaches it: count the moles of gas, then
look for a solid that melts, dissolves or forms.

- **A teaching page, then twelve equations.** The page shows the book's S° for seven substances as
  bars, with the solids and the liquid far under the gases, and the three questions in the order
  they are asked. Each equation then takes two answers checked together: which change it shows (five
  options) and what that says of ΔS (`ΔS > 0`, `ΔS < 0`, `Erfitt að spá`). It counts only when both
  are right, on the first or the second try.
- **Nothing is stored that can be worked out.** An item is an equation, a name and one sentence.
  The right change and sign come from `changeOf` and `signOf` in `src/utils/entropy-sign.ts`, and
  the value printed after the answer from S° in `packages/shared/data/thermo.ts`. Three rows were
  added there for it, from the same table (m68865): AgCl(s), C₆H₆(l) and Ag⁺(aq).
  `formerki.test.ts` holds that every equation balances and that the sign read agrees with the
  sign of the table's value wherever the reading gives one.
- **Equal moles of gas is `Erfitt að spá`.** The book says the change is then small and hard to
  foresee. The set holds one that comes out small and plus (N₂ + O₂, +24,8), one that is likewise
  plus (H₂ + Cl₂, +20,0) and one that is minus (CH₄ + 2 O₂ with water as vapour, −5,3), so the
  numbers show why.
- **Two equations differ in one letter:** methane burnt to water vapour and to liquid water, −5,3
  against −242,9 J/(mól·K). The state symbols decide, not the substances.
- **Left out on purpose.** Heating a substance, since no equation shows it. C + O₂ → CO₂, whose
  value is +2,9: equal moles of gas and a solid that goes, so both readings are arguable.
- **The particles are drawn for the first four only,** one ball for each mole of gas, and then the
  student counts from the equation alone.
- **A first wrong verdict** says which of the two parts is off and what the student's own reading
  missed (`changeSlip`), never the change or the sign. The hint is the three questions again and
  costs nothing.
- **The result** puts all twelve values on one scale by kind of change: those where the moles of
  gas change are all past 118 J/(mól·K), the rest under 44.

`formerki-screen.test.tsx` plays it. **Measured in CI's font:** `Athuga` is on screen as every
equation opens at 360 × 640 and 390 × 664, and the verdict with `Næsta` after every answer; at
375 × 548 the first is 90 px under it and the third and fourth 16 px, because of the drawing; on a
phone on its side `Athuga` is one scroll down. At 1366 × 657 all of it fits.

## ΔH° against −TΔS° (2026-11-15)

`TugOfWar` draws the two terms of ΔG° as bars on one axis, teal left of zero (favours a
spontaneous reaction) and amber right of it (green and red until 2026-12-23), with ΔG° their sum
below. As the temperature slider
moves, ΔH° stays put and −TΔS° grows, and the crossover temperature is where the two bars are equal
and opposite. The scale is fixed per reaction over 200–1200 K, so a bar changes length only when its
value does. It sits under the slider in Kanna, and in a problem once the answer is checked, since
it shows ΔG° itself. Its sum is `calculateDeltaG` (`tug-of-war.test.tsx`). The screen says ΔH° and
ΔS° are taken as independent of temperature, the plan's P1 note. The worked line's hyphen-minus
became a minus sign (`ΔG° = ΔH° − TΔS°`).

## ΔG° og K (2026-11-15)

The game stopped at the sign of ΔG°, and its Erfitt prompts mentioned K without anything teaching
it (plan, P1). ΔG° og K is reached from the menu and teaches ΔG° = −RT ln K (m68819, "Frjáls
orka og jafnvægi"): R = 8,314 J/(mól·K) as the book prints it, ΔG° in J/mól, Kp for gases, and
the book's own table of ΔG° against K. The slider shows that K moves tenfold for every
RT ln 10 = 5,7 kJ/mól at 298 K.

Æfa poses seven problems, every answer computed:

| Problem                 | Given                                             | Answer             |
| ----------------------- | ------------------------------------------------- | ------------------ |
| N₂O₄ ⇌ 2NO₂, 298 K      | ΔG° = 2,8 kJ/mól, from the ΔfG° of `m68865`       | Kp = 0,32 (book's) |
| AgCl ⇌ Ag⁺ + Cl⁻, 298 K | ΔG° = 55,7 kJ/mól, from the ΔfG° of `m68865`      | Ksp = 1,7 × 10⁻¹⁰  |
| Haber, 298 K            | ΔH°, ΔS° of problem 11, through `calculateDeltaG` | Kp = 5,0 × 10⁵     |
| Haber, 700 K            | the same                                          | Kp = 2,9 × 10⁻⁴    |
| Acetic acid, 298 K      | Ka = 1,8 × 10⁻⁵ (Appendix D)                      | ΔG° = 27,1 kJ/mól  |
| H₂ + I₂ ⇌ 2HI, 673 K    | Kc = 50 (m68798, as `jafnvaegisfasti` quotes it)  | ΔG° = −21,9 kJ/mól |

K is typed as a number and a power of ten in the shared `ScientificInput`, graded within 5 %;
ΔG° within 1 %, at least 0,1 kJ/mól. Both reject `0`, half, double and `NaN`
(`gibbs-k.test.ts`). A wrong answer is named where it is one of three slips: the sign (1/K, or
−ΔG°), kilojoules left unconverted, or log₁₀ for ln. It was one attempt each, with the working
shown at once; since 2026-12-23 there are two, and the working comes with the answer.
**`ScientificInput` moved to `packages/shared/components` with this**, as the
third game to need it; `jafnvaegisfasti` and `leysnijafnvaegi` re-export it from their old paths.

## Fixed 2026-11-14: PCl₅'s entropy and the equilibrium band

From the Year-3 development plan (`/mnt/project-files/3-ar-throun/`).

- **ΔS° comes from the book where it can.** The appendix that gives ΔHf° (`m68865`) also gives
  S°; `thermo.ts` now carries `STANDARD_ENTROPY` for the species this game writes. Every stored
  ΔS° agreed within rounding except PCl₅ → PCl₃ + Cl₂, stored 140 where the book gives 170,5,
  which moves its crossover from 628 K to 516 K. At its default 500 K it is still not
  spontaneous (ΔG° = +2,7 kJ/mol).
- **"Jafnvægi" now means close to the crossover temperature.** It was |ΔG°| < 1 kJ/mol whatever
  the reaction, which for freezing water covered 228–318 K, so ice at −45 °C was graded as at
  equilibrium. The band is half a per cent of |ΔH°|, at most 1 kJ/mol, which is the same as
  being within half a per cent of T_cross (`equilibriumBand`).

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). The two boxes of the
opening are glass and their particles balls. Its two prediction cards have a picture each
(`SjalfgengiPictures.tsx`): a hundred particles on the left with the question over them, which open
on both boxes, and a crystal of ammonium nitrate in water with six of each ion, which opens on the
same twelve spread through the water. Every place comes from a fixed rule, so a particle never jumps
between two drawings. Formerki ΔS draws its moles of gas as the same balls.

## The clarity review (2026-12-26)

The five questions of `docs/game-ux-standard.md`, asked of every screen, with two fresh readers who saw
only pictures. The new wording is in `docs/REVIEW-QUEUE.md` C84.

- **The entropy picture is of the problem's own reaction.** Every problem with ΔS° > 0 showed one picture
  and one text, of particles that start to move about, also where a solid dissolves or a gas splits,
  and it said nothing Formerki ΔS had not contradicted. It now draws the reaction's moles of gas before
  and after, four balls for each, and says why ΔS° has its sign, by the same reading as Formerki ΔS
  (`utils/reaction-entropy.ts`, `reaction-entropy.test.ts`). Where there is no gas nothing is drawn.
- **The graph fits its reaction.** The axis was ±500 kJ/mól or more for every problem, so ice melting was a
  line along zero. It now runs from ±5 up, has its unit, and marks zero. The key said that the line meets
  the y-axis at ΔH°, but the axis stands at 200 K; it says what the slope is and where the line would
  meet 0 K.
- **No grey example is an answer.** The example in ΔG° og K's first problem, 3,2 × 10⁻¹, was its answer, and
  the levels' −33,5 was graded right in one of part 3's problems. `examples-are-no-answers.test.ts` holds
  every example to every problem.
- **Signs that were wrong or unexplained.** `ΔH<<0` stood among the four cases, nothing said how near zero counts
  as jafnvægi, and ΔG° stood beside ΔG with no word on the ring. The menu's untidy room is gone, since
  entropy is not untidiness and the opening teaches what it is.
- **Names say what happens.** Four problems of part 3 were named for a method the game does not ask for
  (`Hitastigsháð K`, `Rafefnafræðileg tenging`); they are named for the reaction, as the others.
- **Kanna's explanation waits for what it explains.** `Hvað sést?` opens once the slider has been past 500 K.
- **The last page of the opening says at what temperature it works,** beside each verdict, and why the sum is
  multiplied by −T.
- **Right answers of K come in the form the fields take:** `Kp = 0,32 (3,2 × 10⁻¹)`.

Left as they were, being Siggi's rulings: the filled-in formula, the line and the umbreytingarhitastig before
the answer (decision 109 (c)), the temperature locked between the tries, the six pages of the opening and
the names of the sections.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: the temperature where a reaction turns, a cold pack that cools by itself, and what ΔG° says of the equilibrium.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **The protein problem's words (2026-12-24).** Siggi gave `umbrotið` for a folded protein and
  `óumbrotið` for an unfolded one (`afmyndað` too, which can also mean misfolded), and spells the
  word `prótein`, as the textbook mostly does. The reaction line follows him:
  `Prótein (umbrotið) → Prótein (óumbrotið)`. The name `Prótein verður óumbrotið` and the
  `Til umhugsunar` question are Claude's draft from those two words and wait on his read
  (`docs/REVIEW-QUEUE.md` C33). `icelandic-text.test.tsx` holds the reaction line and keeps the
  earlier forms out. On a phone the line takes two rows, so this problem is 24 px taller than
  the others.
- **ΔS° is checked against the book since 2026-11-14** (`STANDARD_ENTROPY` in `thermo.ts`, the
  S° column of `m68865`; `standard-entropy.test.ts`). Six are out of its reach: ice (twice),
  glucose, the protein, ATP, and CaCO₃. ATP was sourced elsewhere on 2026-11-15: ΔH° −20,5 kJ/mol
  by calorimetry (Gajewski, Steckler & Goldberg, J. Biol. Chem. 261, 12733, 1986) and ΔS° 32 from the book's
  ΔG° = −30 kJ (m68819), replacing an unsourced −20 and 35 (`atp-values.test.ts`). CaCO₃'s row in the book disagrees with itself, so its 161 is
  unsourced. Photosynthesis's −210 is about −255 by standard tables (glucose is not in the
  book).
