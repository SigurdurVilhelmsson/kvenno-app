# Mólhugtakið

Chain position 5 of 10 in Year 1, between Stilla efnajöfnur and Reynsluformúlur, the order the
spring course teaches in (EFNA2MH03; the hub and the `Námsleiðin` line since 2026-12-22). The game
teaches the mole: summing a molar mass from a formula, then converting between grams, moles,
particles and — for a gas — litres.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing about this game.

The name is **Mólhugtakið** on the hub card, the browser tab and the in-game header — Siggi's
ruling of 2026-09-19, held by `packages/shared/i18n/__tests__/game-titles-agree.test.ts`. The slug
stays `molmassi`.

**Icelandic only since 2026-12-24** (Siggi's ruling for the nine games that had a language
switcher). The switcher, `useGameI18n`, `src/i18n.ts` and its English and Polish text are gone. The
menu's Icelandic is written in `App.tsx`. `icelandic-only.test.tsx` holds the menu to Icelandic
whatever `kvenno-language` holds in the browser, and `switcher-earns-its-place.test.ts` keeps the
switcher out.

## Structure

Levels are not gated; any can be opened from the menu. Above them sits **Kanna** (2026-12-22),
which is not a level and is never counted: four predictions (`PredictionStep`) and then Mólvogin
(`LabBench`), built on the shared standard, `docs/game-ux-standard.md`. It shows `Lokið` on its
card, and the menu sends a student who has done neither Kanna nor part 1 to it.

| Part | Menu title            | What it asks                                                                                                                                | Per run |
| ---- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1    | Mólmassi              | Three teaching screens, then: type the molar mass of a compound (4 easy, 4 medium, 2 hard)                                                  | 10      |
| 2    | Í mól og til baka     | An intro, then seven conversion types cycled: g→mól, mól→g, mól→sameindir, sameindir→mól, mól→atóm of one element, mól→L and L→mól of a gas | 10      |
| 3    | Dæmi í þremur skrefum | Two-step problems from a fixed pool of 15: mass→particles, particles→mass, mass→moles of one element                                        | 8       |

After part 3 stands the practice **Hvar eru flest atóm?** (2026-12-30, `src/data/flestAtom.ts`),
which the class work and the spring exams ask for: eight problems, each with four samples in moles,
grams, particles or litres. The student picks the one with most atoms (or most atoms of one element)
and types its moles of atoms; both must be right. A sample is a formula and an amount, and the
rest is derived. The substance with the most moles is never the answer. Do not copy a set of samples
from a test: tests are confidential. It is built on the shared `Sections` parts.

Part 1 grades at an absolute tolerance by difficulty (0,5 / 1,0 / 2,0 g/mól); parts 2 and 3 grade
at 5 % relative, and each field says so beside its label (`Vikmörk: ±5 %`). A periodic table with
atomic masses is available in all three levels (the grey `Lotukerfið` button under the field); it is
the student's route to the answer, so do not mask it.

**All three levels are on the shared standard since 2026-12-22** (`docs/game-ux-standard.md`): the
menu is four `MenuCard`s, each level opens with `SectionBar`, practises on `usePracticeRun`,
`PracticeFrame`, `PracticeActions` and `FeedbackPanel`, and ends on `ResultScreen`. What that
means here:

- **Two tries.** A wrong first answer gets a reason and `Reyna aftur` beside `Næsta`; a right
  second answer counts; a second wrong one prints the answer. The worked sum (part 1's breakdown,
  part 2's line and part 3's steps, each headed `Útreikningur`) states the answer, so it comes only once the
  answer is out.
- **The first-try reason is worked out from the number given and never prints the answer**
  (`src/utils/slips.ts`). Part 1 reads the formula the wrong ways a student does (crystal water
  left out or counted once, the number after a bracket skipped, subscripts ignored, atomic numbers
  for masses), then tries one atom too many or too few, then says a near miss is near. Part 2 and
  3 carry `slips` on each problem: the numbers the usual mistakes make (a factor the wrong way up,
  the wrong factor, a step left out), each with its sentence, and a power of ten gone astray.
  `distinctSlips` drops a slip that lands on the answer or on another slip, and `slips.test.ts`
  holds every sentence to its number and checks that none prints the answer.
- **An entry that is no number, or is zero or less, is asked for again** in a `role="alert"` line
  under the field and is not a try.
- **A level is recorded as its result screen opens**, at any count, and the menu keeps the best
  run. That replaced part 2's six-of-ten gate and both `Ljúka stigi` buttons (mobile-pass decision
  42 (c) below is history). Held by `level-recorded.test.tsx`.
- **No field takes focus as a question opens**, so no keyboard covers the question before it is
  read: focus is on the prompt, after `Athuga` on the verdict, after `Reyna aftur` in the field.
  Enter in the field waits 400 ms after `Reyna aftur`, as `Athuga` does (`phone-scroll.test.tsx`).
- **Part 2's card of conversion factors has three lines**, one for each relationship the teaching page
  teaches, the gas factor among them: on a replay, which skips the teaching page, nothing on screen
  gave 22,4 L/mól. In one column the card stands above
  the question, so the question is against the field when a phone's keyboard is up; on a laptop
  the question is read first.

## Before touching it

**Kanna counts by weighing, and every number in it is derived** (`src/data/kanna.ts`, from the
game's own atomic and molar masses). Three things there are load-bearing:

- **The display decides.** A sample "is a mole" when the balance's own readout says `1,00 mól`
  (predictions) or `1,000 mól` (Mólvogin), never by a tolerance beside it. `readsOneMole` compares
  the printed strings, and `kanna.test.ts` holds the window of masses that read a mole for each
  substance, worked out apart from the game, with both sides of each edge.
- **The precisions avoid half-way values.** `formatDecimal` is `toFixed`, which rounds a binary
  half-way case down (`24.305` prints `24,30`). The prediction samples are weighed to 0,1 g (12,0 g
  of carbon, 24,3 g of magnesium), single particles print to three decimals as the periodic table
  does, and Mólvogin shows the particle count to three figures, since the fourth wavers inside the
  window that reads 1,000 mól.
- **A weighing is a lab action, not an answer.** Mólvogin calls nothing right or wrong, keeps focus
  on `Vigta` for the next try and says the reading in a `role="status"` line. It is recorded in
  `e2e/mobile-game-screens.ts` as paths for that reason; the four predictions are loops.

Its compounds take their names from `compounds.ts`, so one substance has one name in the game.

**Molar masses are derived, never authored.** `src/data/compounds.ts` sums every `molarMass` from
the element list and the masses in `src/data/elements.ts`. Until 2026-08-26 they were typed in by
hand from more precise masses than the table the student sees, and 12 of the 29 compounds printed a
breakdown whose lines did not sum to the total beneath them (B4). Guarded by
`breakdown-sums.test.ts`. This game keeps its own richer `elements.ts`; it is held equal to the
platform's `packages/shared/data/elements.ts` by a test in
`1-ar/reynsluformulur/src/__tests__/problems.test.ts`, which reads this file as text — keep the
`symbol: … atomicMass: …` shape its regex parses.

**Compound names (B5).** `Natríumhýdroxíð`, `Þvottasódi` for Na₂CO₃·10H₂O, and every hydrate named
with its water count. `compound-names.test.ts` also reads `1-ar/lausnir`'s source, so `þvottasódi`
names the decahydrate here and nowhere names the anhydrous salt.

**Molar volume (mól↔L), added 2026-08-27.** First-year material, Siggi's correction. The constant is
`STANDARD_MOLAR_VOLUME = 22.4` at `STP_LABEL` (0 °C and 1 atm) — the textbook keeps the pre-1982
definition, and at 1 bar the figure would be 22,7, so the conditions are printed with every
question. Every compound declares a `state` at STP, describing the substance **as this game names
it**, and the molar-volume slots draw only `'gas'`. Water is `vökvi`. HCl was `vökvi` while it was
named `Saltsýra`, the solution; since 2026-10-02 (decisions item 14) it is `Vetnisklóríð`, the
compound, and a gas. Guarded by `gas-volume.test.ts`.

**The subscript question.** `moles_to_element_atoms` draws only compounds with a subscript above
one; on a flat formula it would multiply by 1 and teach that the subscript is decoration. Guarded by
`element-atoms.test.ts`, which also asserts a part 2 run asks all seven types.

**Both levels read their own notation.** parts 2 and 3 print `× 10²³`, and until 2026-08-27 neither
parser could read a superscript back — part 2 graded `3,5 × 10²³` as 3,5, and part 3's
scientific-notation branch was unreachable. Both now use `src/utils/parseAnswer.ts`, which accepts a
decimal comma, superscripts and a trailing unit, and returns `null` rather than a mantissa when part
of the number is not understood. Guarded by `parse-answer.test.ts`. All three answer fields are
`type="text"` with the decimal keypad. **A count of particles is written in two fields** since the
clarity review (2026-12-26), the digits and a power of ten after `× 10`, as Einingagreining writes a
large number: the shared `WrittenNumberRow`. It was one field with the full keyboard and a line on
how to write `2,5e20`, which is calculator shorthand and not how the game or the book writes a
number. `parseCount` joins the two; it reads neither an empty first field nor a power that is not a
whole number. Enter in the digits goes to the power while that is empty. Guarded by
`phone-input.test.ts` and `notation-examples.test.tsx`.

The full history of the Phase 3 harvest is in `HARVEST.md`; the rulings are in the repo's
`CLAUDE.md` and `docs/README.md`.

## Layout

```
index.html                         <title>Mólhugtakið - Kvennaskólinn</title>
src/App.tsx                        menu, progress (key `molhugtakidProgress`), chain string
src/components/KannaScreen.tsx     Kanna: four predictions, then Mólvogin (not counted)
src/components/KannaViews.tsx      what lies on the balance: screws, nuts, heaps; the count table
src/components/Molvog.tsx          the balance that counts moles, and its Mæliblað
src/data/kanna.ts                  Kanna's samples, predictions, readouts and sentences, all derived
src/components/Level1.tsx          teach + molar-mass practice
src/components/Level2.tsx          intro + seven conversion types, each with its slips
src/components/Level3.tsx          fixed two-step problem pool, each with its slips
src/components/AnswerField.tsx     the one answer field of all three levels, and the grey tool button
src/components/CalculationBreakdown.tsx  per-element breakdown shown once part 1's answer is out
src/components/WorkedText.tsx       a worked line, each number in staðalform kept on one line
src/components/PeriodicTable.tsx   the lookup table
src/data/compounds.ts              29 compounds; molar mass derived, state at STP, dative and
                                   genitive name, ionic or molecular
src/data/atomWords.ts              the stem each element takes in `-atóm` (`súrefnisatóm`)
src/data/elements.ts               atomic masses, with period, group and category
src/data/index.ts                  empty
src/utils/calculations.ts          breakdown generator, including hydrates
src/utils/parseAnswer.ts           parseScientificAnswer, and parseCount for the two fields of a count
src/utils/slips.ts                 what a first wrong answer is told: formula misreadings, slips
src/__tests__/                     play.ts (how a test plays the game), breakdown-sums,
                                   compound-names, element-atoms, gas-volume, parse-answer,
                                   phone-input, utils, ionic-particles, level1-teach-and-input,
                                   level2-feedback, name-cases, notation-examples,
                                   periodic-table, wording, level3-varied-answers, kanna,
                                   kanna-screen, and from the move to the standard slips,
                                   second-try, level-results, level-recorded, phone-scroll,
                                   and from the clarity review worked-lines
HARVEST.md                         the 2026-08-27 harvest and the parser defect
LEVEL1_README.md, VISUAL_COMPARISON.md   prototype notes; describe a Level 1 that did not ship
```

## The clarity review (2026-12-26)

Every screen read as a student does who has met only what comes before it (the five questions in
`docs/game-ux-standard.md`). What to keep when touching the game:

- **A worked line follows from the numbers it prints.** part 3 printed
  `2,499 mól × 6,022 × 10²³ = 1,51 × 10²⁴`, which a calculator makes 1,50, and one line in ten of
  part 2's was off in its last figure, since it printed the molar mass to two decimals. Part 2 prints
  all three decimals now, `middleMoles` in `Level3.tsx` gives the middle step as many as the last one
  needs, and a count is printed as the problem holds it (`1,2044 × 10²⁴`). `worked-lines.test.ts`
  works every line out again from its own text.
- **The periodic table's search works in the table**, where it only filtered the list: what does not
  match is dimmed. `Tafla`/`Listi` and `Námundaður massi`/`Nákvæmur massi` are pairs of buttons that show
  which one is in force. The elements of the compound asked about carry a dark ring, and a line says
  so. Cl is 35,5 among the rounded masses, not 35.
- **The molar mass of a hydrate** is said to be a salt with crystal water before it is asked for.
- **`t.d. 18,02` is gone from part 1's field**: it was water's molar mass, an answer.
- **Part 2's three relationships are three factors**, in the same order and words on the teaching page
  and on the card beside the question.

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). Kanna's balances carry
real things: ten screws and ten nuts that can be counted, a heap of several hundred that cannot,
and a boat of each element in its own colour (`KannaViews.tsx`). The heaps of screws and of nuts are
laid out the same way, so two of them compare. The balance is the shared `BalanceView`, and what is
on its pan is drawn in its coordinates: the pan's top is y = 44.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: from grams to a count of atoms, and two tasks that compare samples or explain a number in words. Nothing is counted, so it ends
`Lokið`. The screen is shared (`@shared/components/PaperTasks`). Every number is worked out from the
ones printed before it, and none comes from a class test. `paper-tasks.test.tsx` plays the section
and works out every sum again.

## Open

- **Kanna's wording and choices** await Siggi: `docs/REVIEW-QUEUE.md` C36.
- **The levels' drafted sentences and the choices made in moving them to the standard** await
  Siggi: `docs/REVIEW-QUEUE.md` C34, Mólhugtakið.
- **Percent composition** goes into Reynsluformúlur as an Æfa step (Siggi, 2026-11-15), not here.

**Fixed 2026-12-22 — sucrose's cases.** `nameDative` and `nameGenitive` were `súkrósa/sykri` and
`súkrósa/sykurs`, so parts 2 and 3 asked about `… g af súkrósa/sykri`. Both are `súkrósa`, and
`name-cases.test.tsx` fails on a slash in any name form.

**Fixed 2026-11-15 — the year-1 audit (Phase 0 item 4).** `Avogadro-talan` and `Avogadro-tölu`
are `tala Avogadros` and `tölu Avogadros`, as the book writes them, with a `governed-terms.test.ts`
row; and sucrose is `Súkrósi`, not `Súkrósi/Sykur`, since the name is read inside sentences. The
legend's `Eðallofttegundir` entry left this list: it was ruled `eðalgas` on 2026-10-23 and swept.

**Fixed 2026-10-23 — the mobile-pass decisions.**

- **Part 3 marked itself complete on reaching its summary, 0 of 8 included** (decision 42, option
  (c)): `next()` called `onComplete` on the last question. The summary now ends as part 1's does,
  `Reyna aftur` beside `Ljúka stigi` at any score and `Til baka í valmynd` below, behind the same
  400 ms guard, and only `Ljúka stigi` records the level, with its `N af 8 rétt`, and returns to the
  menu. A threshold would have made the tick a grade (`level3-completion.test.tsx`;
  `level3-summary.test.tsx` and `level-results.test.tsx` now press the button). **Replaced
  2026-12-22:** the level is recorded as the shared result screen opens, at any count, and both
  test files became `level-recorded.test.tsx`.
- **Part 3's mass-to-molecules answers were nearly all the same number** (decision 43, option
  (b)). Five of its six problems (36 g H₂O, 88 g CO₂, 117 g NaCl, 34 g NH₃, 64 g O₂) were two moles
  each, so all five came to 1,20 × 10²⁴, and a student who noticed could answer without
  calculating. Water, CO₂ and NaCl now weigh 27 g, 110 g and 175,5 g — 1,5, 2,5 and 3 mól — and the
  answers are still derived. NH₃ and O₂ stay at 2 mól, the ruling naming only the three. The worked
  step now prints the mass as the question does, so 175,5 keeps its comma
  (`level3-varied-answers.test.ts`).
- **`magnefnafræði`** in the menu's "Af hverju mólmassi?" card, in neither `ordabok.md` nor the
  textbook, is now `hlutfallaefnafræði`, the ruled word for stoichiometry (decision 44, option
  (a)): grams to moles opens Brown ch. 3. Feminine and indeclinable in the singular, so `allrar
hlutfallaefnafræði` is a pure swap (`wording.test.ts`).

**Fixed 2026-09-23 — non-layout defects found in the phone pass.** Each has a test that failed
against the previous commit.

- **Part 3's summary was unreachable.** The last `Sjá niðurstöðu` called `onComplete`, whose App
  handler also switched to the menu. Level 3's `onComplete` now only records the level
  (`level3-summary.test.tsx`, since 2026-12-22 `level-recorded.test.tsx`).
- **Names in sentences take their case from the data** — `nameDative` after `af`, `nameGenitive`
  after `Mólmassi` — and atoms are compound words from `atomWords.ts`. The templates had read
  `af Köfnunarefni`, `af vatn`, `Mólmassi Vatn er`, `Súrefni-atóm` and `súrefni-atómi`. Part 3's
  hydrogen problem said `mól af vetni`, which reads as moles of H₂; it now says `vetnisatómum` like
  the others (`name-cases.test.tsx`).
- **A salt is counted in formula units.** part 2 asked for the `sameindir` in a mole of NaCl. Every
  compound now declares `ionic`, held to its formula by `ionic-particles.test.ts`, and part 3's
  `particleWord` is derived from it rather than written per problem.
- **Part 2's atoms-of-an-element summary did not cancel**: `(atóm af frumefninu / 1 mól) × (atóm /
1 mól)` leaves atoms squared. It is now `(mól af frumefninu / 1 mól)`, as the worked line was.
- **Part 2 printed each worked solution twice** — expanded under "Af hverju?" and in the
  `Útreikningur` box. The panel now starts closed (CLAUDE.md's rule for text visible elsewhere),
  and the box keeps the steps' line break. An unreadable answer now says `Ógilt gildi` instead of
  doing nothing (`level2-feedback.test.tsx`).
- **The unit is `g/mól` throughout**, as the textbook writes it (79 to 0). Also: the legend's
  `Hliðarmálmar` and `Málmleysingjar` (`ordabok.md`), `atómmassaeiningum` for a non-word, and seven
  grammar slips (`wording.test.ts`); and the detail panel's `×` is named `Loka nánari upplýsingum`
  (`periodic-table.test.tsx`).
- **The notation examples were answers.** part 3's field said `t.d. 1,2e24 eða 22,0`, and its help
  line and error repeated `1,2e24` — the answer, within the 5 % tolerance, to five of its six
  mass-to-molecules problems, while `22,0` g is CO₂'s particles-to-mass answer. Part 2's help line
  and error said `1,2e24` too, the key whenever a run drew 2 mól. Both levels now say `2,5e20` and
  `12,5`, below every count either level asks for (`notation-examples.test.tsx`).
- **Part 1's water example did not add up**: `2,016 + 16,00 = 18,015` is the total with O at
  15,999, not the 16,00 on the same screen. It now reads `18,02`, as the part 2 intro and the field's
  placeholder do. And part 1, like part 2, ignored an answer it could not read (`≈ 18`); it now says
  `Ógilt gildi` (`level1-teach-and-input.test.tsx`).

**Fixed 2026-09-23 — phones.** part 2's decimal keypad could not write the Avogadro-scale answers
two of its seven question types ask for (see above). The periodic table keeps 56px cells below `md`
and scrolls sideways inside its own box, with the whole modal scrolling and the header and element
detail pinned; at 360px the 18-column grid had been 16px-wide cells with 8px masses. Part 1's
formula headline starts smaller for long formulas (`formulaSizeClass`), since at `text-5xl` every
hydrate split mid-formula.

**Fixed 2026-09-22 — decimal comma.** Every number the game prints goes through `formatDecimal` or
`formatScientific` from `@shared/utils`: part 2's worked solutions (molar mass to two decimals, so
HCl no longer shows as `36.458000000000006 g`; `fmt` now writes `1,204 × 10²⁴`), part 3's steps
and `fmtSci` (`× 10²²` in superscripts, which `parseScientificAnswer` reads back), the part 1
feedback, breakdown and periodic table, and the placeholders and hints. Guarded by
`src/__tests__/decimal-comma.test.ts`.
