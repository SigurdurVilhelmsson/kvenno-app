# Lausnir

Chain position 9 in Year 1, between Takmarkandi and Einingakeðjan. The game teaches molarity,
dilution and mixing of solutions, how solubility depends on temperature, and — in its Rafkleyfi — what a
solute becomes when it dissolves and whether the solution conducts.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing whatever about this game. Nothing was lost by replacing it.

**Icelandic only since 2026-12-24** (Siggi's ruling for the nine games that had a language
switcher). The switcher, `useGameI18n`, `src/i18n.ts` and its English and Polish text are gone. The
menu's Icelandic is written in `App.tsx`. `icelandic-only.test.tsx` holds the menu to Icelandic
whatever `kvenno-language` holds in the browser, and `switcher-earns-its-place.test.ts` keeps the
switcher out.

## Structure

Eight menu cards, none gated: Nærmynd, the practice Rafkleyfi, three numbered parts, Kanna leysni in
front of part 2, the practice Jónir í lausn after part 3 (2026-12-30) and the bench Lausnatilraunin
(2026-12-23, its own section below). Parts 1 to 3 are the original concept → prediction → calculation progression;
Rafkleyfi was added on 2026-09-20.

| Part | Menu name                     | What it asks                                                                              |
| ---- | ----------------------------- | ----------------------------------------------------------------------------------------- |
| –    | Rafkleyfi                     | Teaching page, then classify 15 solutes as sterkur rafkleyfi, veikur or órafkleyft efni   |
| 1    | Styrkur lausnar               | Teaching page, then 6 challenges: a prediction, then a beaker set to a concentration      |
| 2    | Hvað breytir styrk og leysni? | 12 "what happens if…?" multiple-choice scenarios, 5 on concentration and 7 on temperature |
| 3    | Reikna styrk og þynningu      | 10 generated calculations: 4 easy, 4 medium, massaprósenta, mólhlutfall; ppm as Ítarefni  |

**Jónir í lausn** (`src/data/jonir.ts`, `JonirILausn.tsx`) is what the class's spring exams ask and no
part did: how many ions one formula unit gives, the molarity of one ion from the salt's and back,
the moles of an ion in a volume, and an ion's molarity from a weighed salt. Eight items on the
shared `Sections` parts. An item is a salt, an ion and an amount; the answer, slips and working are
derived, and a salt whose charges do not cancel throws. Do not take a salt with its numbers from a
test: tests are confidential.

## The one interface (2026-12-22)

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The chemistry, the numbers and the grading
did not change; what did:

- **The menu** is the site header, one sentence, the `MenuCard`s (five then, six with
  Lausnatilraunin, seven with Kanna leysni), `Af hverju lausnir?`, the
  Námsleiðin and chapter lines, `Fleiri viðfangsefni` and the reset link. The "how it works" box, the
  progress tile, the formula list and the closing "Til hamingju" screen are gone. Each card shows
  its own result: `N af M rétt` for Rafkleyfi and parts 2 and 3 (the best run; a count out of another total is
  not compared), `Lokið` for part 1.
- **Every section screen** opens with `SectionBar` and has no site header. A level ends on its own
  `ResultScreen` and goes back to the menu; part 1 no longer runs on into part 2.
- **Rafkleyfi and parts 2 and 3 are one counted run each** on `usePracticeRun`, `PracticeActions` and the shared
  `PracticeFrame`: choose or type, `Athuga`, and after a wrong first try `Reyna aftur` beside
  `Næsta`. A right second try counts. A first wrong verdict gives the reason for the choice made
  (Rafkleyfi and part 2) or names the slip (part 3) and keeps the answer back; the second prints
  `Rétt svar: …`. Part 2's "after" picture, key idea and summary, and part 3's worked solution,
  show once the answer is known. (The summary went on 2026-12-26: its numbers are in the picture.)
- **Part 1** opens on a short teaching page (the note on units, which used to stand over the first
  prediction). Each challenge is a `PredictionStep`, never counted and not a gate, shown on the
  challenge's own numbers in a table, and then the beaker. A beaker that misses is not committed:
  the verdict says which way it is off and `Athuga` stays over a beaker that is still live, so the
  row never says `Reyna aftur`. Only the right concentration is committed, so the level ends
  `Lokið` and has no count.
- **The readout over the controls in part 1 turns yellow and green before `Athuga`.** It is the
  level's instrument, like Stilla efnajöfnur's atom counter, and the one place green shows outside
  a verdict. The "after" boxes of part 2's summary, which stand under a verdict, are blue.
- **Kanna leysni has a menu card and a page of its own** (Siggi, 2026-12-24), in front of part 2:
  an amber card like Nærmynd's, never counted. `KannaLeysni.tsx` is a page to try things on: the
  solubility curves, the substances to pick and the temperature slider, with a line that
  says what is left to try where the button will stand. Once the slider has moved and the gases have been
  looked at (since 2026-12-26), `Byrja` marks the card `Lokið` (`kannaLeysniCompleted` in the saved progress) and opens part 2. After part 1 the menu's
  focus goes to this card, and to part 2 once it is done. On a laptop the chart is on the left and
  the picker, the key idea and `Byrja` on the right, so the page fits 1366 by 768.
- **The grey `Kanna leysni` button stays inside part 2**, since three of the level's hints send the
  student to the curve. It opens the same explorer (`SolubilityExplorer.tsx`) in a dialog, closed
  with `Loka`, and the level holds its state (`useSolubilityExplorer`), so the temperature and the
  substances picked are still there when it is opened again. It does nothing to the count.
- **Part 3: a right answer after the second or third hint is not counted** (Siggi's rule of
  2026-12-23: after a hint that leaves only arithmetic the item is not counted). The second hint
  prints the calculation with the numbers in and the third the answer. The first hint stays free.
  The verdict says so over its reason (`HINT_NOT_COUNTED` in `Level3.tsx`), and the item is not
  among the right ones on the result screen or the card. `hint-cost.test.tsx` holds it, and
  fails when the rule is switched off. **The button says so before the hint opens** (Siggi,
  2026-12-24): the first reads `Vísbending`, the next two `Sýna útreikninginn (svarið telst þá
ekki með)` and `Sýna svarið (svarið telst þá ekki með)`, on the shared `HintButton costs`
  (`NEXT_HINT_COSTS`).
- **Part 3 counts ten problems, and the one in ppm or ppb is Ítarefni** (Siggi, 2026-12-24). The run
  ends `N af 10 rétt`, which is what the menu keeps. The result offers the problem (`Opna ítarefni`),
  marked beside its small heading and never counted, and it leads back to the same result
  (`useRunWithExtras`). None of its hints costs anything, so no button warns, and the formula card
  shows the ppm and ppb lines there alone. A count saved over eleven stays on the card until the
  next run. `extras-marked.test.tsx` holds all of it.
- **On a laptop** the prompt and the verdict are on the left and the control and the action row on
  the right. Part 1's beaker is drawn 160 px tall there, with what is fixed and the live
  calculation beside it. Part 2's question stands with its options at every width. Part 3's
  formula card is beside the problem on a laptop and under it elsewhere; it is no longer fixed to
  the corner of the screen.
- **Focus.** A screen opens with focus on its heading, a new item on its prompt, a verdict on the
  verdict (`Niðurstaða`), `Reyna aftur` on the options or the field. Part 3 no longer puts focus in
  the answer field on opening.
- **Enter in part 3's field waits 400 ms after `Reyna aftur`,** as `Athuga` does. The field keeps
  the answer and gets focus back, so the second press of a double Enter would otherwise check the
  same answer and spend the second try.

`phone-scroll.test.tsx` holds the focus and scroll rules, `level-results.test.tsx` and
`app-progress.test.tsx` the counts, and `e2e/mobile-game-screens.ts` the phone loops.

Part 3 grades at a 2 % relative tolerance (`utils/validation.ts`), and its input is `type="text"`
read through `parseStudentNumber`, so the Icelandic decimal comma works.

**The other concentration units came from the book, 2026-11-15** (year-1 plan item 15). After its
eight molarity problems part 3 poses one each of massaprósenta and mólhlutfall, and one in ppm or
ppb as Ítarefni, from `utils/concentration-units.ts`. The first two are the book's ch03/m68704 (_Aðrar einingar fyrir
styrk lausna_), mole fraction its ch11/m68783. The formula card carries the definitions (ppm and ppb only beside their own problem), and
each problem has its own worked solution (`steps`, which `StepBySolution` renders for any type
without a layout of its own). Each problem also lists its likely slips (`wrongRoutes`): dividing
by the water instead of the solution, grams for moles, dividing by the water's moles alone, a
missing mg → g step, ppm for ppb. `diagnoseAnswer` names the slip when an answer lands on one,
and the generators keep every slip outside the 2 % tolerance (`part3-grading.test.tsx` checks
800 of each). Glucose is held under what dissolves in water; the alcohols and glycerol mix
freely. Every answer stays under the field's 1000 ceiling, so ppb asks at most 800. The book
names ppm both `partar á milljón` (prose) and `milljónustu hlutar` (glossary); the game prints the
symbols and uses the glossary headwords in the problem labels. Wording drafted by Claude.

**The answer it grades against is the exact value of the numbers the question prints (2026-09-23).**
The generators used to store a rounded answer — two significant figures for a mass, up to 5 % off —
so about one `massFromMolarity` problem in eight marked the exact answer wrong. Every answer the game
shows (last hint, worked solution, "Rétt svar") is printed by `formatAnswer` at three significant
figures, which is always inside the tolerance. `__tests__/part3-grading.test.tsx` recomputes each
answer from the question text and fails against the old generators. The moles a hint or worked
solution prints on the way are three significant figures too: at three decimals, a student who
carried `0,014 mol` forward from the page landed 3,6 % off the answer the next line stated.

**Every number a student reads is written with the decimal comma (2026-09-22).** Until then the
field read a comma while the game printed a full stop everywhere else — part 3's generated
questions (`Þú leysir 0.00079 mól …`), hints, worked solutions and "Rétt svar" line, the parts 1 and 2 beaker labels, and the authored part 1/2 text. All of it now goes through `formatDecimal`
from `@shared/utils`, formatted where the string is built (`utils/problem-generator.ts` for part 3).
`__tests__/decimal-comma.test.ts` generates 1 200 problems and renders their worked solutions, scans
the authored text, and bans `.toFixed(` in components; it fails 8 of 8 against the old code. The
worked solutions also stopped printing float noise in M₁ × V₁ products.

## Rafkleyfi

The electrolyte half of February's "both" answer; the precipitation half is `1-ar/utfellingarhvorf`.
The textbook decides which game gets which: precipitation is ch. 4, electrolytes ch. 11. It is a
practice before part 1, not a fourth part (Siggi's rulings, 2026-08-29 and 2026-12-28); the code and
the saved progress call it `level0`, from when it was `Stig 0`.

- **The class is derived, not declared.** Each solute in `data/electrolytes.ts` states what kind of
  substance it is (ionic compound, strong or weak acid or base, molecular compound), and `classOf`
  derives the electrolyte class from that. A solute cannot be labelled strong while its explanation
  calls it a weak acid.
- **Nothing shown before the answer gives it away.** The old game's descriptions named the category,
  and its unlit bulb rendered before the answer — which is itself the picture for `órafkleyft efni`.
  Each solute now carries an `observable` (shown first) and a `why` (shown after), and the bulb draws
  no verdict until an answer is in. `electrolytes.test.ts` greps every observable for classifying
  stems.
- **Terminology:** `rafkleyfi` is masculine (`sterkur rafkleyfi`, `veikir rafkleyfar`), and
  non-electrolyte is an adjective plus a noun, `órafkleyft efni`. The test holds both. See the
  electrolyte row in `CLAUDE.md`'s terminology table before touching any of these strings.

### Nærmynd (2026-11-15)

**Nærmynd** (year-1 plan item 11) is on the particle-view template
(`docs/particle-view-template.md`). It was opened from Rafkleyfi's teaching page until 2026-12-22 and
is a menu card of its own since, as in the other games: 20,0 mL of 0,100 M natríumklóríð, glúkósi
and ediksýra, one beaker at a time and then side by side, each with the conductivity bulb.
`src/utils/naermynd.ts` takes the solutes, their equations and their classes from
`data/electrolytes.ts`, so the bulb is `classify()`'s, and acetic acid's Ka from
`@shared/data/appendix-d`. At ten particles per mmól each beaker holds twenty units; acetic acid's
true ionisation is 0,27 of one, so one pair is drawn with a dashed ring and a note giving the true
value, the template's rule 3. `naermynd.test.tsx` holds the counts and the bulbs. Wording drafted
by Claude, review item C23.

**It opens on one prediction (2026-12-23),** as Millisameindakraftar's does: table salt is
dissolved in water with two electrodes and a bulb in it, so what is in the solution besides the
water molecules? The options are whole NaCl units, the ions Na⁺ and Cl⁻, and uncharged atoms; the
outcome is the NaCl beaker with its bulb lit. **A picture stands above the question since
2026-12-26** (`OpeningPicture.tsx`): the salt in grains, and the beaker with a question mark for
what is in it and for the bulb, which opens on the ions. It is the shared `PredictionStep`, asked on every
opening, never stored and never counted. `PREDICTION` in `data/naermynd-steps.tsx` (C54).

## Lausnatilraunin (2026-12-23)

The `Tilraun` card, last on the menu, is the class lab _Blöndun lausna og fellingarhvarf_
(EFNA2MH03, spring) as a bench (`components/Lausnabekkur.tsx`, on the shared `LabBench`). It is
for practising before the lab, with the worksheet's salts, tools and numbers. It is not a level:
it is never marked done, and its card keeps the best run (`lausnabekkurCorrect`,
`lausnabekkurTotal`).

The group picks its worksheet on the opening page: A, which makes up 100 mL of 0,1 M CuCl₂ and
dilutes it to 250 mL of 0,01 M, or B, 100 mL of 0,1 M Fe(NO₃)₃ diluted to 250 mL of 0,008 M. Then
nine steps: eight graded items (`N af 8 rétt`) and one prediction that is not counted.

- **Lausn 1:** the molar mass of the salt in the jar (170,48 or 404,02 g/mól), the grams to
  weigh (1,70 or 4,04 g),
  three acts at the bench (`Vigta saltið`, `Leysa saltið upp`, `Bæta vatni við`), where the
  curved surface must stand at the mark, and why the flask is filled to the mark and not with
  100 mL of water.
- **Lausn 2:** a prediction of what the added water does to the mól of salt, the volume to take
  from lausn 1 by the worksheet's `M₁ × V₁ = M₂ × V₂` (25 or 20 mL), which tool measures it, three
  acts (`Taka lausn 1 með pípettunni`, `Tæma pípettuna í flöskuna`, `Fylla að strikinu`), the
  molarity of the anion in lausn 2 (0,02 M Cl⁻ or 0,024 M NO₃⁻), and what to do after filling
  past the mark.

The Mæliblað is one `LabRecord` of six lines and one column, `Skráð`. A line is written once it
is the group's: a typed line when its item is settled, a volume when its flask has been filled.
The result screen links to Útfellingarhvörf for the worksheet's last part, the teacher's
precipitation of KI with Pb(NO₃)₂.

- **Every number is derived** (`utils/lausnabekkur.ts`): the formulas, the formula of the salt
  weighed (`weighed`) and the worksheets' four figures each are all that is typed in (`SHEETS`). The
  molar mass is summed from `ATOMIC_MASSES` as the bench prints them, which is why Fe(NO₃)₃·9H₂O is
  404,02 and not the 403,99 of unrounded masses; the tolerance takes both, and 404,00.
  `parseFormula` in `@shared/utils` reads brackets since this bench, for `Fe(NO₃)₃`, and the dot of
  a hydrate since the salts became hydrates.
- **Grading** (`data/lausnabekkur.ts`). A molar mass is right within 0,25 %, the grams within
  0,5 %, and the volume and the ion's molarity within 0,5 %, each tested from both sides. An
  entry that is no number, or rounded too far to mark (`170` for the molar mass), is asked for
  again under the field and uses no try. A typed answer stays for the second try, and an Enter
  within 400 ms of `Reyna aftur` is dropped (`useArmedSince`).
- **A first wrong try says what to look at**, never the answer: each wrong option carries its own
  line (`look`), and a typed slip is named where it can be told (a small number or a bracket left
  out of the sum, the crystal water left out or counted once, the mass of a whole mól, the comma a
  place off, the two volumes swapped, the salt's molarity given for the ion's).
- **The flask is the shared `FlaskView`** (`Practice/LabTools.tsx`), which Málmatilraunin in
  `2-ar/redox-reactions` uses too. Its `hals` stage, the surface in the neck short of the mark,
  is what the question about the mark is asked over. The three necks in that item's options are
  the bench's own (`NeckView`).
- **The words are the worksheet's** where it has one: `strikið` for the mark, `afjónað vatn`,
  `dropateljari`, `pípetta` and `belgur`. The curved surface is called `skálin` in the question
  and named `bjúgflötur`, the glossary's word, in the answer. The worksheet calls its last part
  `fellingarhvarf`; the bench says `útfellingarhvarfið`, the governed term.
- **The salts are weighed as the hydrates** (Siggi, 2026-12-23): CuCl₂·2H₂O and Fe(NO₃)₃·9H₂O. The
  solutions and the ions are still written as the worksheets write them, and the first task says the
  jar's salt carries crystal water. A whole number within 1 of the dry molar mass is taken as the
  water left out and is not asked again. The opening page still shows the worksheet's formula
  (`docs/REVIEW-QUEUE.md` C49).
- **Fit.** Measured in CI's font with wrong answers first, both worksheets: every step shows its
  prompt, its control and its way on without a scroll at 360×640, 390×664, 375×548, 1366×657 and
  1440×789. The bar's title is set a little closer on a phone, since `Lausnatilraunin` was 2 px
  too wide for one line at 360 px. On a phone on its side the items need a scroll.
- **Tests:** `lausnabekkur.test.ts` (the numbers, the grading from both sides, the wording's
  rules) and `lausnabekkur-screen.test.tsx` (the run, the acts, focus, asking again, the record).

## What matters before touching it

**Part 3 generates only physically possible, physically doable problems.**

- **B6 (fixed 2026-08-18):** the generators once produced solutions far more concentrated than the
  substance dissolves — up to 25 M Ca(OH)₂ against a real 0.022 M. Every chemical in
  `data/chemicals.ts` now declares a `maxMolarity`, and the generators clamp to it.
  `problem-generator.test.ts` guards it.
- **Weighing premise (fixed 2026-08-26):** each chemical declares a `form`. The two problem types that
  say "Þú leysir …" (`molarity`, `molarityFromMass`) draw only solids, and only those
  `canBeWeighedOut` confirms give at least 0.1 g across the generator's range — derived, so lowering a
  ceiling drops a substance out by itself. The six liquids and one gas stay in dilution, mixing and
  `massFromMolarity`. The pool is 20 chemicals; **K₂Cr₂O₇ was removed** on Siggi's call (a
  category-1 carcinogen, and this was the one place a student is told to weigh it out).
  `weighable-substances.test.ts` guards both, including that it does not return.
- **Na₂CO₃ is `natríumkarbónat` here**, not `þvottasódi` — that word belongs to the decahydrate in
  `1-ar/molmassi`, whose `compound-names.test.ts` reads this game's source to keep the collision
  closed.

**Part 2's temperature scenarios read the curve the screen draws.**

- **B3 (fixed 2026-08-18):** the gas curves were in g/L under a `g/100 g H₂O` axis, ten times too
  high. The data in `data/solubility.ts` is now one unit throughout, gas values at
  1 atm of the pure gas; `formatSolubility` keeps a small gas value from rendering as `0.0`.
  `solubility-data.test.ts` guards it.
- **The cooling direction (2026-08-27 harvest):** every temperature scenario used to heat. Two were
  added — _Kristöllun við kælingu_ (KNO₃, 100 °C → 20 °C, 168 g crystallises) and _Öfug leysni_
  (CaSO₄, retrograde). `cooling-scenarios.test.ts` recomputes their quoted figures from
  `SOLUBILITY_DATA` rather than trusting the prose. See `HARVEST.md` for why the roadmap's premise for
  this row was false.
- **`getCompound` throws on an unknown formula** (`data/scenarios.ts`). It used to fall back to
  KNO₃, silently drawing the wrong curve under a question.
- **B16 (fixed 2026-08-27):** the concentration scenarios drew the "after" beaker in full at 30 %
  opacity before the student answered. It is now an outline with a question mark until an answer is
  in; `level2-no-answer-leak.test.tsx` renders the level and checks every concentration scenario.
- **`leysni` is the word for solubility** (Siggi's ruling, 2026-08-27, 19 occurrences swept here).
  Enforced repo-wide by `governed-terms.test.ts`, with a positive assertion in
  `cooling-scenarios.test.ts`.
- **Scenario 6's cold soda (fixed 2026-10-23, decision 59 (a)):** its explanation called cold soda
  `fríðara`, which means prettier. It now reads `Þess vegna helst kalt gos lengur kolsýrt!`;
  `icelandic-text.test.tsx` holds it.

**Flattened Icelandic was found here on 2026-09-22** — the subtitle and a menu label had lost their
accents. Fixed, and `packages/shared/i18n/__tests__/no-flattened-icelandic.test.ts` now covers game
source.

## Layout

```
src/App.tsx                                  menu, level routing, progress (localStorage key lausnirProgress)
src/components/Level0Electrolytes.tsx        Rafkleyfi
src/components/Level1.tsx                    part 1, on the six challenges of data/part1.ts
src/components/Level2.tsx                    part 2, on data/scenarios.ts
src/components/Part2Pictures.tsx             part 2's before and after pictures
src/components/Level3.tsx                    part 3, 10 counted problems and one Ítarefni per set
src/components/NaermyndElectrolytes.tsx      Nærmynd
src/components/OpeningPicture.tsx            the picture on Nærmynd's opening card
src/components/ElectrolyteViews.tsx          the conductivity cell of Rafkleyfi and Nærmynd
src/components/Lausnabekkur.tsx              Lausnatilraunin, the class lab as a bench
src/components/LausnabekkurViews.tsx         its neck, pipette, facts box and worksheet picker
src/components/Beaker.tsx, StyrkurPicture.tsx  part 1's beaker, and the row of beakers on its cards
src/components/SolubilityCurves.tsx          the chart, its slider and what dissolves there
src/components/KannaLeysni.tsx               Kanna leysni, the page behind its menu card
src/components/SolubilityExplorer.tsx        the curves, picker and slider, for the page and part 2's dialog
src/components/FormulaCard.tsx, StepBySolution.tsx  part 3 reference and worked solution
src/data/chemicals.ts                        20 chemicals: molar mass, form, maxMolarity
src/data/electrolytes.ts                     Rafkleyfi solutes, classOf and equationKey
src/data/part1.ts, scenarios.ts              part 1's challenges, part 2's scenarios
src/data/solubility.ts                       SOLUBILITY_DATA and how a figure is read and printed
src/data/lausnabekkur.ts                     the bench's wording, items and grading
src/utils/problem-generator.ts               part 3 generators
src/utils/validation.ts                      input parsing and the 2 % check
src/utils/lausnabekkur.ts                    the bench's numbers, from the two worksheets
src/types.ts
src/__tests__/                               electrolytes, weighable-substances, problem-generator,
                                             solubility-data, cooling-scenarios,
                                             level2-no-answer-leak, level2-results,
                                             level-results, part3-grading, app-progress,
                                             phone-scroll, naermynd, concentration-definition,
                                             icelandic-text, decimal-comma, utils,
                                             lausnabekkur, lausnabekkur-screen, worked-lines
HARVEST.md                                   the 2026-08-27 saturation harvest
LEVEL1_README.md                             April prototype notes; stale, see below
```

Run the tests from the repo root (`pnpm exec vitest run apps/games/1-ar/lausnir`): the Level 2 render
test needs the root config's DOM environment.

## Fixed 2026-11-15 — the year-1 audit (Phase 0 item 2)

- **Part 1 defines concentration as the book does** (ch. 3, `m68703`): `Mólstyrkur = mól / L`,
  where it said concentration was particles over volume. A drawn particle is a scale, not a
  definition, and the play screen now says so beside the beaker (`hver eind = 0,01 mól`). The
  particles are **eindir**, not `sameindir`, in parts 1 and 2, since NaCl has no molecules.
  Sameind and eind decline alike, so nothing around them moved. `concentration-definition.test.tsx`
  holds it.
- **`þynning`, not `útþynning`**, here, on the hub card and in the page description, as
  `ordabok.md` and the book (18 to 0) write it; a `governed-terms.test.ts` row bans the út- form.
- **Part 2's scenario about dissolving more glucose was titled `Bæta við leysiefni`**, a word the
  book uses for solvent as often as for anything; it became `Bæta við uppleystu efni`, and since
  2026-12-29 `Bæta við leystu efni`: Siggi ruled `leyst efni` for a solute that day, and the plain
  participle `uppleyst` stays (`uppleyst í vatni`).
- **Part 2's options carry `aria-pressed`**, so a screen reader hears which one is chosen before
  Athuga. Since 2026-12-22 they are a radiogroup with `aria-checked`, as in every aligned game.
- **`data/facts.ts` is gone**: exported, rendered nowhere, and the last place the game said
  `Avogadros tala`.

## The drawings (2026-12-26)

Every drawing is on `docs/drawing-style.md`. One cell, `ConductivityCell`, stands in Rafkleyfi and in
Nærmynd, on the shared `Beaker` and `LightBulb`. Part 1's beaker is paler or deeper by the
concentration, where it used to darken towards black. In part 2 the glass that is still the question
holds a question mark at full strength, and `WarmedGlass` draws what does not dissolve as
grains on the bottom, or for a gas as bubbles at the surface; a gas used to sink. The pieces stand
where the shared `scatter` puts them, so a picture is the same each time it is drawn.

## The clarity review (2026-12-26)

Every screen was read cold with the five questions of `docs/game-ux-standard.md`. What changed:

- **One dot is one eind, and it is said before it is used.** part 1's page, its predictions and
  part 2's concentration pictures draw the same beaker at the same scale, 0,01 mól a dot. The
  prediction's answer is a row of beakers (`StyrkurPicture`), where it was a table of numbers.
- **Part 2's pictures carry the numbers,** each with a key under it (`PictureKey`), so the table
  that repeated them under the verdict is gone. A heated glass holds the same twenty pieces before
  and after. A gas is scaled to what dissolves in the colder of the two glasses, and
  bubbles are drawn only where the water is warmed. The key names them only once they are drawn,
  since before the answer they would be the answer. A solid lies on the bottom until it dissolves.
- **The conductivity cell has a battery** (`ConductivityCell`), in the drawing and in the text.
  Without one the ions looked like the source of the current.
- **The curves are drawn solids apart from gases,** each group on an axis that fits it
  (`axisTop`). On one axis every gas, and CaSO₄, lay flat on the bottom and could not be read. A
  curve still too low beside the others says so and tells the student what to do.
- **Kanna leysni asks for the slider and the gases** before `Byrja`, and the three things to take
  from it stand on that page alone. In part 2's dialog they gave the answers away.
- **Every printed sum can be followed on a calculator.** `worked-lines.test.ts` works each one out
  again from the numbers printed in it. It found moles rounded too early in the mixing problems, a
  mass printed as `8,6e-7 g` and a sixteen-figure decimal.
- **A class is defined where it is named** in Nærmynd, and Rafkleyfi writes its equations' signs in
  words (`equationKey`). The scene that said saltsýra lights the lamp exactly as brightly as
  natríumklóríð is corrected: it conducts three to four times as well.
- **Lausnatilraunin's drawings follow the acts:** the flask of lausn 1 is `tekid` once the pipette
  has been filled from it, and the salt on the balance has its own colour (`crystals`). The line of
  the Mæliblað that the step fills is lit.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: making up and diluting a solution, what goes wrong with the water added first, and the molarity of the ions of a salt. Nothing is counted, so it ends
`Lokið`. The screen is shared (`@shared/components/PaperTasks`). Every number is worked out from the
ones printed before it, and none comes from a class test. `paper-tasks.test.tsx` plays the section
and works out every sum again.

## Open

- **The gas figures have no recorded source.** Their basis is a total pressure of 1 atm, the water's
  own vapour included, which is why both curves end at 0 where the water boils; the page says so
  since 2026-12-26. The figures at 60 °C fit that basis. Those at 80 °C look high for it (O₂ 0,0018
  where about 0,0014 is expected), so a sourced table would settle them. No question reads them.
- **Molar masses are typed twice** in `data/chemicals.ts` (`molarMass` and `molarMassDisplay`), most
  rounded to whole numbers, so NaCl is 58,5 here and 58,44 in Mólhugtakið. Every rounded value is
  inside part 3's 2 % tolerance. `packages/shared/utils/formula.ts` reads brackets since
  2026-12-23 (`Ca(OH)₂`), so they could be weighed there; Lausnatilraunin already is.
- **Nærmynd fits a 1366 by 768 laptop since 2026-12-24** (Siggi's report on pH Títrun's, the same
  day). With `useIsWide` a scene is one grid, `[data-scene]`, as tall as the window allows and
  never shorter: the beaker, its key, its amounts and the note on the exaggerated pair on the
  left, the title, equation, text and step row on the right, the row at the column's foot. The
  last scene's three beakers keep the full width, over its text and its step row. Each step puts
  the grid's top back under the window's (`revealTop` with `always`), so `Áfram` stands in one
  place. The narrow tree is the old one, piece for piece; `naermynd-laptop.test.tsx` holds the
  parts to their places and `e2e/naermynd-laptop.spec.ts` measures the fit in a browser, at
  1366 by 657 and 1280 by 593 (`docs/REVIEW-QUEUE.md` C34).
- **Part 1 asks the same prediction before each of its three dilution challenges** (C34).
- **Part 3's fallback for an answer 20 to 50 % off** is the general line `FAR_OFF` on every problem
  (`utils/validation.ts`; Siggi, 2026-12-25). `Athugaðu hvort þú breyttir mL í L` stood there until
  then, but a missed mL to L step is a factor of 1000. It is a wrong route now, on the two problem
  types that have the step (`molarityFromMass`, `massFromMolarity`); in dilution and mixing the mL
  cancel. `ml-slip.test.tsx` plays runs of the level and holds both (C34).

**Closed.** The three levels' different points scales went with mobile-pass decision 1 (b),
PR #85: every level reports `N af M rétt`, or completion where it cannot end wrong. Part 1's silent
wrong "Athuga lausn" went with decision 60: it now says which way the concentration is off. And on 2026-10-23 (the
vertical-scroll design's §7.7, settled on Claude's recommendation) part 1 stopped moving on by
itself 2,5 s after a right answer, a timer in a learning phase that took the concept panel away
half-read: the panel stays until `Næsta verkefni` (`Ljúka stigi` on the last task), which ignores a
press within 400 ms of appearing. `phone-scroll.test.tsx` holds it. Since 2026-12-22 those buttons
are the standard's `Næsta` and `Sjá niðurstöður`, and the button under the beaker is `Athuga`.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`LEVEL1_README.md` describes a prototype, not the shipped game.** It refers to an
  `App-Level1-Demo.tsx` that does not exist and to `App.tsx` as "the old calculation game".
- **Dead code:** most of the `GameState` interface in `types.ts` belongs to the pre-restructure
  game. Nothing renders it.
