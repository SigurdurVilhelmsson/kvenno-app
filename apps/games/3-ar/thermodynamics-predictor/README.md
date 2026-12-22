# Varmafræði spámaður

Year 3, chain position 8 of 8, after Leysnijafnvægi (`src/App.tsx`): Gaslögmál →
Jafnvægisfastinn → Hliðrun jafnvægis → Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi →
**Varmafræði**. It was fifth until 2026-12-22, when the line took the order the course teaches
in. The chain string is enforced across all Y3 games by
`3-ar/syrufastinn/src/__tests__/chain-string.test.ts`.

It teaches Gibbs free energy, ΔG° = ΔH° − TΔS°: given ΔH° and ΔS° for a reaction and a
temperature, compute ΔG° and say whether the reaction is `sjálfgengt`, `ekki sjálfgengt` or at
`jafnvægi`, and see how the four sign combinations of ΔH and ΔS decide whether temperature can
change the verdict.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing about this game.

## Structure

One screen per mode, all in `src/App.tsx`; there are no level components.

| Mode                       | What it does                                                                                                                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Menu                       | A static derivation of ΔG = ΔH − TΔS, then a difficulty choice (Auðvelt / Miðlungs / Erfitt, 10 / 12 / 8 problems)                                                                                                                                            |
| Könnun (`discover`)        | Ungraded. A fixed demo reaction (ΔH = −100 kJ/mol, ΔS = −200 J/(mol·K), crossover 500 K) and a 200–1200 K slider; ΔG and its sign update live                                                                                                                 |
| Æfingarhamur (`learning`)  | A round: every problem of the chosen difficulty once, in a random order. Enter ΔG° (kJ/mol) and pick one of three verdicts; the solution then shows the steps and, for scenarios 3–4, the crossover temperature. No points; the round ends with `N af M rétt` |
| ΔG° og K (`gibbsK`)        | ΔG° = −RT ln K in its own screen (`src/components/GibbsKScreen.tsx`): the relation and the book's table, an ungraded ΔG° slider at 298 K with K on a log axis, then seven graded problems one at a time, ending `N af M rétt` (see below)                     |
| Keppnishamur (`challenge`) | Problems drawn at random from the chosen difficulty, with a 90-second timer, a score and a streak, both starting from 0 every run                                                                                                                             |

Grading (`checkAnswer`, `src/App.tsx:184`): ΔG° goes through `isDeltaGCorrect`
(`src/utils/thermo-calculations.ts`), parsed with `parseStudentNumber`, so the decimal comma works
(`type="text"` + `inputMode="decimal"`, `src/App.tsx:927-928`). It is right within **±3 kJ/mol,
but never more than a quarter of |ΔG°|, and never less than 0,1** (`deltaGTolerance`). The quarter
was added on 2026-09-23: a flat ±3 marked `0`, half and double right wherever |ΔG°| < 6, e.g.
Demant → Grafít (−2,9 kJ/mol at 298 K). It bites only below |ΔG°| = 12; a whole-number answer
still passes wherever |ΔG°| ≥ 2. The verdict comes from `getSpontaneity`, which calls
|ΔG| < 1 kJ/mol `jafnvægi`, and the worked solution and Könnun now use the same function, so none
of the three can disagree about a borderline value. Both must be right. Wrong answers get
`buildSpontaneityReasoning()`, a scenario-specific explanation of which term wins.

The temperature slider is live during a problem, so the student can change T and is graded at
whatever T it is set to.

## Before touching it

- **The data is stored, not derived, and unsourced.** Each of the 30 problems in
  `src/data/problems.ts` carries a hand-typed `deltaH` and `deltaS`. The game does **not** use
  `packages/shared/data/thermo.ts`. Where that file can derive ΔH° (it transcribes the Icelandic
  book's appendix `m68865`), most stored values agree within rounding — methane, water, CO, NO,
  Haber, contact, steam reforming, PCl₅, vaporisation of water. Three did not: one is fixed
  (see **Fixed**), two are **Open**.
- **What the tests check.** `data-integrity.test.ts` checks required fields, unique ids, and that
  each problem's `scenario` (1–4) matches the signs of its ΔH and ΔS. `thermo-calculations.test.ts`
  checks the formula and the ±1 kJ/mol equilibrium band. `grading.test.ts` asserts the ΔG°
  grader rejects `0`, half, double and `NaN` for every problem at every slider temperature.
  `decimal-comma.test.tsx` plays all 30 problems to their solution and reads the whole screen for a
  decimal point, a `-0` or a double minus. **Nothing checks a value against a source**, so a wrong
  number with the right sign passes.
- **The i18n switcher was stripped on 2026-09-19** (`docs/i18n-coverage.md`); there is no
  `i18n.ts` and no `useGameI18n`. The Icelandic is hardcoded in `App.tsx`.
- **Terminology** is governed by `packages/shared/i18n/ordabok.md` and the table in `CLAUDE.md`
  (`vermi`, `sjálfgengur`, `sjálfgengi`). Since 2026-09-23 the game follows it for enthalpy
  (`vermi`, `vermibreyting`), entropy (`óreiða`, and the textbook's `óreiðubreyting`), and
  exo/endothermic (`útvermið` / `innvermið`); `icelandic-text.test.tsx` holds those. Five names
  are still Siggi's call — see **Open** — and `governed-terms.test.ts` matches strings only, so it
  cannot catch agreement.
- **Some reactions repeat:** water vaporisation at 298 K and 373 K (ids 5, 13), the Haber process
  three times (11, 23, 24) and the contact process twice (16, 30), each with a different default
  temperature or task. Nothing records whether that was intended.

## Layout

```
index.html                           <title>Varmafræði spámaður - Kvennaskólinn</title>
src/App.tsx                          all four modes, grading, graph data, feedback
src/components/EntropyVisualization.tsx   before/after particle picture of ΔS, via ParticleSimulation
src/components/TugOfWar.tsx               ΔH° against −TΔS° as bars, ΔG° their sum
src/data/problems.ts                 30 problems: reaction, ΔH, ΔS, default T, scenario, difficulty
src/data/index.ts                    re-export
src/types.ts                         Problem, GameMode, Spontaneity
src/utils/thermo-calculations.ts     calculateDeltaG, getSpontaneity, crossoverTemperature,
                                     isDeltaGCorrect, deltaGAxisHalfRange
src/utils/sign.ts                    toggleSign, behind the ± button (see Phones)
src/utils/format.ts                  formatRounded: formatDecimal that never prints -0
src/utils/deck.ts                    practiceDeck: the order of an Æfingarhamur round
src/components/GibbsKScreen.tsx      ΔG° og K: Skilja and Kanna, then Æfa as a screen of its own
src/data/gibbs-k.ts                  its six problems and where each number comes from
src/utils/gibbs-k.ts                 kFromDeltaG, deltaGFromK, kJPerDecade, the graders and slips
src/__tests__/                       data-integrity, thermo-calculations, co-enthalpy, phone-play,
                                     grading, answer-checking, decimal-comma, graph-range,
                                     crossover, icelandic-text, points-in-keppnishamur-only
                                     (play-helpers.tsx drives the game for them)
```

## Phones

**The `±` button is what makes a negative ΔG° typeable on an iPhone.** The ΔG° field raises the
decimal keypad, as the decimal-comma rule requires, and on an iPhone that keypad has no minus key —
while 18 of the 30 problems have a negative ΔG° at their default temperature. The button flips the
sign of whatever is in the field. It shows only on touch screens (`pointer-coarse`); a desktop
keyboard has a minus key and the desktop row is unchanged. `phone-play.test.tsx` plays a negative
answer through it.

Where the screen lands, since the menu and the solution are long on a phone: a new mode and
"Næsta spurning" open at the top, and once an answer is checked — or the challenge timer runs out —
the verdict box is scrolled into view when its first line is off screen, after the answer card has
left. It does nothing when the verdict is already visible.

On touch screens the temperature sliders are 44 px tall, all of it draggable (the 8 px track is the
track pseudo-element, drawn in the middle; padding would not do, since a drag that starts in an
input's padding does not move the thumb), with a 28 px thumb, and `<sub>` has a 12 px floor, both in
`src/styles.css` under `(pointer: coarse)`. The rest is
layout, each piece restoring the desktop look at `sm`: cards lose padding; the ΔH and ΔS cards stack
in Könnun and in the problem card; the progress stats become rows; the graph legend is one column;
the entropy before/after panels stack at full size instead of shrinking side by side; the challenge
stats take a row of their own; and Könnun's two buttons stack.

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
- **Two names settled — fixed 2026-10-23 (mobile-pass decision 110, in part).** Könnun called the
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
  taught. Könnun keeps the live readout. `answer-hidden.test.tsx` holds it.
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
    unfolding at 332 K was "JAFNVÆGI" in Skref 3 and "Ekki sjálfgengt" in the feedback. And Könnun
    called ΔG = 0 at 500 K "Ekki sjálfgengt — ΔG > 0", at the one temperature its own "Hvað sést?"
    list calls equilibrium. Both now use `getSpontaneity`.
  - **A crossover temperature was shown where there is none.** The game took T = |ΔH°/ΔS°| for
    every problem, so the absolute value invented one wherever ΔH° and ΔS° have opposite signs
    and ΔG° never reaches 0. Demant → Grafít (id 15) was given an `Umbreytingarhitastig` of 576 K
    and told in red that 298 K was "undir T_cross", and its graph drew a "ΔG = 0" point at 576 K,
    3,8 kJ/mol off its own line; the ATP problem (id 27) had the same at 571 K. Now
    `crossoverTemperature` returns nothing unless the quotient is positive
    (`crossover.test.tsx`).
  - **The ΔG° graph was empty for methane combustion and photosynthesis**, whose lines lie outside
    the fixed ±500 kJ/mol axis (ΔG° ≈ −800 and +2870). The axis now widens to ±1000, ±2000, ±5000 …
    only when the line needs it (`deltaGAxisHalfRange`, `graph-range.test.tsx`).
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

## ΔH° against −TΔS° (2026-11-15)

`TugOfWar` draws the two terms of ΔG° as bars on one axis, green left of zero (favours a
spontaneous reaction) and red right of it, with ΔG° their sum below. As the temperature slider
moves, ΔH° stays put and −TΔS° grows, and the crossover temperature is where the two bars are equal
and opposite. The scale is fixed per reaction over 200–1200 K, so a bar changes length only when its
value does. It sits under the slider in Könnun, and in a problem once the answer is checked, since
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
−ΔG°), kilojoules left unconverted, or log₁₀ for ln. One attempt each, since a wrong answer
shows the working. **`ScientificInput` moved to `packages/shared/components` with this**, as the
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

## Open

- **ΔS° is checked against the book since 2026-11-14** (`STANDARD_ENTROPY` in `thermo.ts`, the
  S° column of `m68865`; `standard-entropy.test.ts`). Six are out of its reach: ice (twice),
  glucose, the protein, ATP, and CaCO₃. ATP was sourced elsewhere on 2026-11-15: ΔH° −20,5 kJ/mol
  by calorimetry (Gajewski, Steckler & Goldberg, J. Biol. Chem. 261, 12733, 1986) and ΔS° 32 from the book's
  ΔG° = −30 kJ (m68819), replacing an unsourced −20 and 35 (`atp-values.test.ts`). CaCO₃'s row in the book disagrees with itself, so its 161 is
  unsourced. Photosynthesis's −210 is about −255 by standard tables (glucose is not in the
  book).
