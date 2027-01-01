# pH Títrun

Chain position 6 in Year 3, between Stuðpúðar and Leysnijafnvægi
(`Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis → Sýrufastinn → Stuðpúðar → pH Títrun →
Leysnijafnvægi → Gibbs-orka`, the order the course teaches in since 2026-12-22; `src/App.tsx`). The game teaches acid–base titration: what a
títrunarferill looks like for strong–strong, weak acid–strong base and weak base–strong acid, where
the jafngildispunktur falls and why, how to choose a litvísir, and the arithmetic behind it —
`M₁V₁ = M₂V₂`, Henderson-Hasselbalch and the first equivalence points of fjölvirkar sýrur. The menu
cites `Kafli 14 — Efnafræði 2e`.

## Structure

**Teiknaðu ferilinn** (2026-12-25), the first card on the menu, has the student sketch two curves
before seeing them (its own section below). **Nærmynd** (2026-11-14) is the Explore phase: one
titration shown three ways at once. Then come three levels, none gated, each opened from a card on
the menu. Every screen is built from the shared parts of `docs/game-ux-standard.md` since
2026-12-22 (see _The shared design_ below): each level ends in the shared result screen and there
is no closing screen. The last card, marked `Tilraun`, is the class's lab on this material
(_Ediksýrutilraunin_ below).

| Part | Menu name                       | What it asks                                                                                                                                                                          |
| ---- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `1. Títrunarferlar og litvísar` | A teaching card (`Um hvað snýst títrun?`), then 7 multiple-choice questions: 3 match a curve, 2 read an indicator colour, 2 on curve features                                         |
| 2    | `2. Títrun með litvísi`         | 6 titrations at the bench: choose a litvísir, titrate a sample of unknown concentration to its colour change, then work the concentration out                                         |
| 3    | `3. Styrkur og pH í títrun`     | 9 calculations that count: 2 concentration, 1 volume, 1 Henderson-Hasselbalch ratio, 1 hálfjafngildispunktur, 4 points on one titration curve; then 2 on fjölvirkar sýrur as Ítarefni |

- **Part 1** (`data/level1-challenges.ts`) shuffles each question's options and re-letters them a,
  b, c… by position. A tap picks an option (a radio) and `Athuga` checks it, with a second try.
  The options are the shared `OptionList` (2026-12-23), so they look as in every aligned game:
  semibold, 14 px on a phone and 16 px from 640 px wide. A phone's lists are a little shorter for
  it and a laptop's up to 72 px taller (question 7), with `Athuga` still on screen at 1366 by 657.
  `Vísbending` opens three hints one at a time. **No hint that is offered gives the answer** (Siggi, 2026-12-23: a hint or a first
  verdict never does, in any game). Until then the third hint of questions 1 to 6, and the second
  of question 6, did (`Ef pH < 8,3, þá er fenólftalín á súru formi → litlaust.`); those seven now
  end where the student's own step begins, mostly in a question. `second-try.test.tsx` lists per
  question what would give it away (`GIVES_AWAY`) and fails on a hint, or a first verdict, that
  says it. Question 1 (2026-11-14) offers three small unlabelled curves drawn from the game's own
  titrations (`MiniCurve`), so the student reads the shape; each option's description is for a
  screen reader until the result, then shown. It offered three text descriptions before. Question
  7 is a weak base with a strong acid, NH₃ + HCl: the curve falls, equivalence is below 7, and the
  litvísir is metýlrautt, the one part 2 accepts there (`level1-previews.test.tsx` holds that).
- **Part 2** (`data/level2-puzzles.ts`) runs as a titration in the lab does (2026-11-14, Siggi's
  go-ahead, closing the bench-order item in `docs/REVIEW-QUEUE.md`). Each puzzle draws its sample's
  concentration at random within ±20 % of the stored one, to three figures, keeping equivalence
  between 10 and 50 mL (`randomMolarity`, `concentrationRange`, `sampleOf`); the task says
  `styrkur óþekktur`. The student chooses a litvísir first, pours by +0,05 / +1 / +5 mL or by holding
  a button while the flask shows only that litvísir's colour, records the endpoint when it changes
  (the búretta reading), and calculates the concentration. A puzzle is right when the endpoint is
  within ±0,2 mL of equivalence (stated with the pour controls), the litvísir is acceptable, and the
  concentration is within 2 % of what **the student's own endpoint** gives (`molarityFromEndpoint`).
  The curve is still drawn alongside as far as poured. A wrong first check says which part was
  wrong and `Reyna aftur` reopens only that part on the same sample; the true concentration, the
  equivalence volume and the acceptable litvísar are printed only once the answer is out (see
  _The shared design_). Until 2026-11-14 the concentration was printed, so the titration found
  nothing, and the litvísir was picked after pouring from a flask that had shown pH colours, so no
  endpoint was ever seen. `level2-puzzles.test.ts` holds that the accepted litvísar are the same
  anywhere in the concentration range. Tests pass `drawMolarity` to fix the sample
  (`__tests__/play.tsx` plays a puzzle through the buttons).
- **Part 2's bench** is one SVG, `TitrationApparatus.tsx` (2026-11-14): a stand, the búretta
  clamped to it reading 0 mL at the top and draining as titrant runs, and the keiluflaska under its
  tip on a white tile. `BenchReadings.tsx` beside it lists the búretta reading, the volume in the
  flask, pH and `Eðli`, which follows the pH as printed. Until then a búretta and a flask stood side
  by side, the búretta's scale upside down and filling as it delivered, the flask with no outline.
  The flask takes the chosen litvísir's colour, which passes through its range rather than
  jumping (`getIndicatorColor`), and is colourless before one goes in.
- **Part 3** (`data/level3-challenges.ts`) grades at a 2 % **relative** tolerance, and the five pH
  answers (7 to 11) at an absolute ±0,02 (`isAnswerCorrect`, 2026-11-14; ±2 % of a pH was ±0,1).
  The numbers in this entry are the problems' ids. Ids 4 and 5 are the Ítarefni pair and come
  after the result (2026-12-24), so on screen id 7 is the fifth of nine and ids 8 to 11 the last
  four.
  `Gefið` and `Rétt svar` print to the data's significant figures (`answerDecimals`). Problem 7 gives
  Kₐ and a volume, so the student finds the hálfjafngildispunktur and pKₐ; it used to print the
  answer as the pKₐ in the question. The field is `type="text"` +
  `inputMode="decimal"` read through `parseStudentNumber`, so the decimal comma works. A wrong
  first try is told which known mistake its number is (`data/level3-slips.ts`) or given the
  problem's hint; the final verdict has the explanation and the worked steps under `Útreikningur`,
  open when the answer was printed. A reference panel (`Uppflettitöflur`: a pKₐ table and the key equations) sits under the
  card, closed on a phone (`PhoneDisclosure`). Problems 8 to 11 (2026-11-14) walk one
  titration, since 2026-12-27 20,0 mL of 0,100 M maurasýra with 0,100 M KOH: the initial pH, pH after
  15,0 mL, at equivalence and after 25,0 mL. It was ediksýra with NaOH, the flask part 2 and Nærmynd
  draw, so other pages printed the answers. Each carries `fromCurve`, and
  `level3-grading.test.ts` holds its answer to the game's own `calculatePH` there. The buffer-only
  Henderson-Hasselbalch problem (0,15 M ediksýra, 0,20 M asetat) went then, Siggi leaving it to
  judgement: the 10,0 mL problem asks the same thing inside a titration.

No level shows a running score. Each reports `N af M rétt` to the menu, which shows it on the
level's card; a level finished under the old points format shows `Lokið` (`resultLabel` in
`App.tsx`). Progress is in localStorage under `ph-titration-progress`, keeping the best count
per level. There is no timed or competitive mode.

## The shared design (2026-12-22)

The game was moved onto `docs/game-ux-standard.md` on 2026-12-22; it is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The chemistry, the data and the grading are
unchanged. What Claude drafted or decided on the way is listed for Siggi in
`docs/REVIEW-QUEUE.md` under C33.

- **Menu:** Teiknaðu ferilinn, Nærmynd, the three parts, each with its count or `Lokið`, and the lab, and
  `MenuProgress` (`2 af 3 hlutum lokið`). Coming back from a level or its result puts focus on the next level not done.
- **Under the part 3 card the menu links to `Keðjur í títrun`** (2026-12-23), the titration set of
  the first-year game Einingakeðjan, where the same arithmetic is built as a chain of ratios. The
  set has no card on any menu, so this link is the way in (`?sett=titrun`).
  `chain-practice-link.test.tsx` reads that game's source and fails if the address it opens the
  set at, or the set's title, stops matching the link. It opens in the same tab.
- **Every section screen opens with `SectionBar`**: `Til baka`, the section's name, and in a level
  the position (`3/7`). Nærmynd ends each scene in one orange `Áfram`, with `Fyrra skref` and
  `Spila` in grey beside it.
- **Parts 1 and 3 are the shared practice loop** (`usePracticeRun`, `PracticeFrame`,
  `PracticeActions`). A wrong first try gets a reason and `Reyna aftur` beside `Næsta`; a right
  second try counts; a second wrong try prints `Rétt svar: …`. In part 1 the reason is the
  question's second hint, or its third when two are already open, which is why neither may give
  the answer. In part 3 it is the sentence for
  the known mistake the number is (`data/level3-slips.ts`: volumes the wrong way round, pOH for
  pH, the first equivalence point for the second, and so on), or the problem's hint.
  `level3-slips.test.ts` holds that no slip is graded right, that no two slips of a problem with
  different advice share a number, and that no sentence a first verdict can show contains the
  answer.
- **Part 2 is a lab bench** (`LabBench`, `LabAction`, `LabField`): `Setja litvísinn í flöskuna`,
  the pour buttons and `Skrá endapunkt` are bench actions in sky blue, and the concentration is
  checked with the loop's `Athuga`. The check grades three parts (the litvísir, the endpoint, the
  concentration). A wrong first check names what was wrong in words that give no number, and
  `Reyna aftur` reopens only that: the list of litvísar with the búretta refilled, the titration
  with the litvísir kept, or the field with the entry kept, always on the same sample
  (`drawMolarity` is drawn once per puzzle). A second wrong check prints the equivalence volume
  and the concentration, and the bench then shows `Títrunin þín`: both endpoints, both
  concentrations, the litvísir and where on this curve it changes colour. The hint closes when the
  bench moves to its next step.
- **An entry that is not a number uses no try** (`EntryAlert`), in parts 2 and 3.
- **Each level ends in `ResultScreen`** (`N af 7 rétt`, `N af 6 rétt`, `N af 9 rétt`); the count is
  recorded as the result opens and the menu keeps the best one. There is no closing screen.
- **Part 3's two problems on fjölvirkar sýrur are Ítarefni** (Siggi's rulings, 2026-12-23: the
  polyprotic pair goes beyond EFNA3JL05, and marked items come last in a level and are not
  counted). `extra: true` marks them in `data/level3-challenges.ts`; `LEVEL3_TAUGHT` is the nine
  that count and `LEVEL3_EXTRAS` the two. The level runs on the shared `useRunWithExtras`: nine
  problems, the result, and on it `Opna ítarefni`, which poses H₂SO₃ and H₃PO₄ as `1/2` and
  `2/2`, each with the mark beside its title, the same two tries, nothing counted, and back to
  the same result. No counted problem names a fjölvirk sýra (`level3-extras.test.tsx`). The
  card says `Tvö verkefni um fjölvirkar sýrur fylgja sem ítarefni.` and carries no mark, since
  the level is taught. A count saved over the old eleven stays on the card until the level is
  run again, and that run replaces it whatever its number. The reference tables under the
  problems keep their pKₐ rows for H₂CO₃ and H₃PO₄: they are read for the Henderson-Hasselbalch
  problems too. Measured in CI's font: the result with its offer is whole at 360 × 640,
  390 × 664, 375 × 548 and 1366 × 657, and sideways at 740 × 340 `Opna ítarefni` is 17 px under
  the fold; both Ítarefni problems show their givens, the field and `Athuga` on arrival at the
  three phone sizes, and the verdict with its buttons after a wrong try at all five.
- **A bench action ignores a press in its first 400 ms**, so a test or an e2e path waits after the
  bench opens (`openLevel2` in `__tests__/play.tsx`, `WAIT_GUARD` in the mobile paths).
- **Phones.** On a phone the curve in a part 1 question or verdict is 190 px high and the text
  options not picked fold away under a verdict. Each level reveals its `Athuga` on arrival and its
  buttons after a verdict; a margin that arrives a frame late under reduced motion is why the
  reveal measures again after 80 ms. On a 375 by 548 phone questions 5 and 7 of part 1 still open
  with `Athuga` just under the screen.

**Where the old guards live now.** `completion-screen.test.tsx` went with the screen;
`result-count.test.tsx` holds that no closing screen opens, that a level's count is recorded as its
result opens and that the other levels' counts are untouched. The old part 2 rule that a second go
after the result does not count is now "no second go at a titration once its answer is out", in
`second-try.test.tsx`, with the three retry routes. Every other guard kept its file.

## The drawings

The burette, the flasks, the pH meter and the particles are shaded drawings
(`docs/drawing-style.md`, 2026-12-26). The curves are plain lines on a light ground.

## Nærmynd

25,0 mL of 0,100 M ediksýra titrated with 0,100 M NaOH: titration 5 in `data/titrations.ts` and the
textbook's ch. 14 worked example (equivalence at pH 8,72). Seven scenes, then a slider:
ediksýra í vatni, NaOH leysist upp (Na⁺ named a spectator and drawn faded from then on), OH⁻
hvarfast við ediksýru (full ionic and net ionic equations), hálfjafngildispunktur, stuðpúðinn
tæmist, jafngildispunktur (the reaction of acetate with water, Kb, why pH > 7), eftir jafngildispunkt, and
Kannaðu sjálf/ur. Each scene drips in its NaOH from the last one's volume, so the particles, the
pH readout and the curve move together. Nothing is graded or stored.

- **Every number comes from the game's own curve.** `utils/naermynd.ts` takes the pH from
  `calculateWeakStrongPH` and the species from that pH, so this screen cannot disagree with part 2.
  The scene texts compute what they print (`data/naermynd-steps.tsx`).
- **The particles are amounts on a fixed scale**, 8 per mmól: 20 for the acid, and one Na⁺ and one
  OH⁻ per 1,25 mL of NaOH. Two species are far under one particle at the two volumes whose scenes
  are about them, the ionised acid at the start (0,27) and acetate's OH⁻ at the equivalence point
  (0,002). Exactly there one pair is drawn with a dashed ring and a note says it is exaggerated;
  every other count is the amount rounded. `naermynd.test.ts` holds that the rounded amounts equal
  the counts drawn.
- **The equilibria are drawn as dynamic**: at those two volumes the pair recombines and another
  molecule ionises every few seconds (`flicker` in the shared `@shared/components/ParticleBeaker`).
- **Henderson-Hasselbalch is printed with the particle counts** (`log(5/15)`, `log(10/10)`), and
  agrees with the curve to two decimals except at half-equivalence, where the ICE root is 0,0005
  above pKₐ and the meter shows 4,75. The scene says so (C23 in `docs/REVIEW-QUEUE.md`).
- The particle system (`packages/shared/components/ParticleBeaker/system.ts`, shared since
  2026-11-15) is pure apart from a random source passed in; `naermynd.test.ts` drips a
  whole titration through it and drags a slider at random, checking the counts after each move.
  `naermynd-screen.test.tsx` walks every scene with reduced motion. With reduced motion the view
  does not drift and every change is made at once.
- **H⁺, not H₃O⁺** (Siggi, 2026-11-14): his students know the shorter form, so the ionisation is
  written CH₃COOH ⇌ CH₃COO⁻ + H⁺. Only this screen; the levels are unchanged.
- The moving SVGs carry `data-live` for `desktop-compare`.
- **It is the platform's template for visualisations** (Siggi, 2026-11-14):
  `docs/particle-view-template.md` writes up the design and logic to copy.
- **It opens on one prediction (2026-12-23),** before any scene (`docs/game-ux-standard.md`,
  Nærmynd): at the equivalence point of ediksýra titrated with NaOH, is pH under 7, exactly 7 or
  over 7? The card draws two flasks (`OpeningPicture.tsx`, 2026-12-26): ediksýra at the start, and a
  question mark at 25,00 mL that opens on what is there, pH 8,72: only CH₃COO⁻ and Na⁺ are left,
  and one CH₃COOH and one OH⁻ are drawn exaggerated with a dashed ring, as the scenes draw them. It is the
  shared `PredictionStep`, asked on every opening, never stored and never counted. `PREDICTION` in
  `data/naermynd-steps.tsx`; the pH is `pHAt`'s. This game's App leaves focus to the screen it
  opens, so the screen focuses the bar's title itself (`docs/REVIEW-QUEUE.md` C55).
- **On a laptop a scene is one screen (2026-12-24).** Siggi found that the opening needed
  scrolling up and down on a laptop and that the screen jumped on `Áfram`: the text stood under
  the drawings with the step row below both, so no scene fitted a 1366 by 768 screen, and the
  first scene opened higher on the page than the ones after it. Where `useIsWide` holds, the scene
  is now a grid marked `data-scene`. The flask and the curve stand on the left with one table
  under them, whose column heads carry the particles' marks, so the separate key is gone. The
  title, the equations, the text and the step row stand on the right, the row at the foot of a
  block as tall as the screen (`min-h-[min(calc(100dvh-1.5rem),40rem)]`). The screen opens with
  that block at its top and every step puts it back there (`revealTop` with `always`), so the
  bar, the heading and the scene chips are above the screen and `Áfram` stands in one place. No
  scene may be taller than the block: a taller one changes the page's height and moves the
  buttons. The card is `max-w-7xl` there. Under 1340 px the two columns are even and the table is
  a size smaller, and under 1280 px each mark stands over its name. A phone and a tablet keep
  the old order. Measured at nine sizes from 1024 by 700 to 1920 by 953, in the local font and
  the wider one CI uses: no step moves the page, the way on is whole on screen and nothing stands
  outside its column. `naermynd-laptop.test.tsx` holds the structure and
  `e2e/naermynd-laptop.spec.ts` the fit at 1366 by 657 and 1280 by 593, for all six Year 3
  Nærmynd views. The five others follow this pattern; each README says what stands where.

## Teiknaðu ferilinn (2026-12-25)

A practice before the levels, tone `aefing`, `data-level-card="ferill"`: the rulings and the wording
that wait for Siggi are in `docs/REVIEW-QUEUE.md`, C67. It is no stig, so `N af 3 stigum lokið` does
not count it; its best run is saved as `ferillCorrect` and `ferillTotal`.

1. **Two sketches.** Six points for ediksýra, then for saltsýra (25,0 mL of 0,100 M, up to 50 mL of
   0,100 M NaOH). A point is a slider on the graph: a tap on its line, a drag or the arrow keys set
   it, in halves of a pH unit. `Sjá hvað gerist` draws the curve over the sketch and says where the
   two are furthest apart. Nothing is graded.
2. **Eight items** on the ediksýra curve at 0, 12,5, 25,0 and 35,0 mL (`N af 8 rétt`): what is in
   the flask, as particles in three glasses, then which equation gives the pH there. The student's
   own sketch stays on the graph. `Æfa aftur` goes past the sketches and keeps it.

**What to know before changing it:**

- Every number is worked out in `utils/ferill.ts`. The curves are the exact charge balance; the
  printed values are the methods' own, as in part 3. The two part by 0,0005 at
  12,5 mL (4,7452 and 4,7447), where two decimals round apart, so the graph prints one.
- One particle is 0,125 mmól, so the acid is 20. The start's glass has no H⁺: 1,3 % is less than
  one particle, and the reason says so.
- The result of a sketch and the instructions before it carry their own `key`. Under reduced motion
  the shared stylesheet gives every property a 0,01 ms transition, so a reused element took its
  padding one frame late and the reveal measured it too short.
- The graph swallows the click that ends a drag. A finger's drag has none, so the flag is cleared at
  the next `pointerdown`; without that the next tap did nothing.
- On a phone lying on its side the first sketch's button is 16 px under, and on 375×548 the first
  item's `Athuga` 56 px, so those loops do not list them.

## Ediksýrutilraunin: the class lab Tilraun 4 (2026-12-24)

The last card on the menu, marked `Tilraun`: the class lab _Títrun ediksýru með NaOH_ (Tilraun 4
of EFNA3JL05). A group makes its own NaOH solution, titrates an ediksýra of unknown strength
twice, first with a litvísir and then with a pH meter in the glass, draws the títrunarferill and
reads the jafngildispunktur and pKₐ off it. The card stands last because the lab uses what the
three levels teach. It is no level: finishing it completes none of the three, and it keeps its
own best run. Its open choices and its wording are `docs/REVIEW-QUEUE.md` C63.

- **Twelve steps: eleven counted items and one prediction**, in the worksheet's order, ending
  `N af 11 rétt`. The grams of NaOH for 250 mL of 0,10 M (1,00 g), the exact concentration from
  what the balance showed (0,102 M), the NaOH used as the búretta's two readings give it
  (21,35 mL), the acid's concentration by the litvísir (0,0871 M), which particles of the acid
  are in the glass at pH 2,90, the jafngildispunktur read off the curve (21,25 mL), the
  concentration by the pH meter (0,0867 M), how far the two methods are apart (0,5 %), where on
  the curve `[CH₃COOH] = [CH₃COO⁻]`, the pH read there (4,74, so pKₐ) and why the glass is basic
  at the jafngildispunktur. Before the second titration's curve is drawn the student predicts
  where the pH stands after 16,0 mL (5,22: the flat stretch is a stuðpúði), and the prediction
  is not counted. The worksheet's questions on why no litvísir is needed with a meter and on
  the other litvísar stay on paper; the result screen says so.
- **Nine acts in four labs**, each a `LabAction`: weighing the NaOH and filling the mæliflaska;
  rinsing and filling the búretta, measuring the sample with a belgpípetta and titrating until
  the pink stays; a new sample in a bikarglas with the pH meter in it; then 0,5 mL at a time
  through the jump and 5 mL past it.
- **Three quantities are invented** and stand in `READINGS` (`utils/ediksyrubekkur.ts`): the
  acid on the shelf (0,0870 M), what the group weighed (1,02 g) and where the búretta stood
  (0,50 mL). Everything else is worked out from them and from the worksheet's quantities, each
  step from the steps before it as the Mæliblað prints them, so a worked answer can be followed
  on a calculator from the record alone.
- **Every pH is the game's own `calculateWeakStrongPH`**, with Kₐ from the shared Appendix D
  table, so the lab's curve is the one part 2 and Nærmynd draw. The litvísir titration ends at
  the first reading of the búretta, in its steps of 0,05 mL, at which the glass has reached the
  pH where fenólþalín turns in the game's own `data/indicators.ts`. The pH meter's table has
  the worksheet's steps: 1,0 mL at a time, 0,5 mL at a time once within 5 mL of the first
  titration's end, to 5 mL past it. The meter has no error of its own, so the pKₐ read off the
  curve lands on the table's 4,74.
- **The two methods give two answers**, 0,0871 M and 0,0867 M, because the curve is read between
  readings 0,5 mL apart while the búretta is read to 0,05 mL. The result screen says what the
  shelf's acid was, and that is the only place the value is shown.
- **The curve is drawn only as far as the group has measured.** Its axes are fixed (0 to 27 mL,
  pH 0 to 14). The prediction shows it to 2 mL and, once seen, to 16 mL; the second titration
  draws it to 16 and 22 mL; the questions after it show it whole. A dashed line marks 10,6 mL
  for the pKₐ reading and 21,25 mL for the last question, and none for the question that asks
  where the half-way point is. For the two read-off items a strip of the group's own readings
  stands beside the curve on a laptop and under it on a phone (`ReadingStrip`). The drawings are
  the lab's own (`EdiksyrubekkurViews.tsx`), smaller than part 2's apparatus so a step fits a
  phone.
- **Words.** The governed word with the worksheet's once: `að strikinu` (`að marki`),
  `fenólþalín` (`fenólþalein`), `stuðpúði` (`buffersvæði`) and `samoka basi`
  (`tilsvarandi basi`). `H⁺`, not `H₃O⁺`. A student reads `tilraun`; `bekkur` stays in file
  names.
- **Marking** is the shared `judgeTarget`. A typed value may be off by 2 % (the grams), 0,5 %
  (the NaOH concentration), 0,2 % (either acid concentration, so the two methods are told apart)
  or 5 % (the percentage, which is right over either concentration). An entry the screen cannot
  read, or one rounded too far (`0,1` M, `21,4` mL, an acid concentration to two figures), is
  asked for again with no try used. A known slip is named without the answer: mL used as litres,
  mól for grams, the whole litre, the mass for the concentration, the other titration's volume,
  a third figure lost to early rounding, a comma a place off. **A value read off the curve is
  right anywhere between the two readings that bracket it** (21,0 to 21,5 mL; pH 4,69 to 4,77),
  and the Mæliblað records the middle of the jump and the interpolated pH, which the later sums
  use.
- **The right option stands third, second and first** in the three choice items: the shared lab
  run does not shuffle, so the data varies the place.
- **The best run is saved with the game's progress** (`tilraunCorrect`, `tilraunTotal` in
  `ph-titration-progress`). The card shows it, the menu's `Endurstilla` clears it, and the line
  `N af 3 stigum lokið` counts levels only. Back from the lab, focus returns to the lab's own
  card, where its result is, and not to the next level.
- **The screen is the shared lab run.** `Ediksyrubekkur.tsx` builds a `LabRunConfig` and hands
  it to `LabRun` from `@shared/components` with the props App gives it, spread, as
  Jafnvægistilraunin in Hliðrun jafnvægis and Gaslögmál's two labs do. `data/ediksyrubekkur.ts`
  holds every word and marking rule.
- **Fit, measured in CI's font with wrong answers first:** at 360 by 640, 390 by 664 and 375 by
  548 every state of the run has its task, its control, its verdict and its way on on screen
  (tightest 8 px), and at 1366 by 657 too (22 px), where the group's readings stand beside the
  curve. On a phone on its side the first item and the prediction need a scroll, so no loop
  lists 740 by 340. The búretta is drawn 80 px wide on a phone: at 96 px the item on the
  volume used was 8 px too tall for the room a keyboard leaves at 360 by 640.
- **Tests:** `ediksyrubekkur.test.ts` (the numbers, worked a second way),
  `ediksyrubekkur-run.test.ts` (the run's order, the wording's rules, the curve's stages, the
  marking from both sides), `ediksyrubekkur-screen.test.tsx` (the run, the acts, the Mæliblað,
  the curve at each step, focus, asking again, the prediction) and
  `ediksyrubekkur-menu.test.tsx` (the card, the saved result, the reset, the levels left
  alone). `playLab.tsx` holds the helpers the last two share.

## What matters before touching it

**The pH maths had a unit error, and the curve start is now checked against the data.**

- **The `/1000` defect (fixed 2026-08-18, Phase 1):** `utils/ph-calculations.ts` divided a molarity
  already in mol/L by 1000, so 0,100 M ediksýra started at pH 4,37 instead of the game's own 2,87,
  and every weak-acid curve started about 1,5 units off. `ph-calculations.test.ts` asserts that every
  titration starts at its declared `initialPH`. HF's stored 2,08 disagreed with √(Ka·C) and was
  pinned with `it.fails` until 2026-11-14, when it became 2,00 like the other weak acids'.
- **The buffer region no longer uses Henderson-Hasselbalch from the first drop (2026-09-23).** It
  diverges there: one 0,05 mL drop took HF from pH 2,00 to 0,21. It now solves the buffer's ICE table
  (`conjugatePairIon`). `ph-calculations.test.ts` steps every titration in 0,05 mL drops over 60 mL
  and fails if the pH ever moves against the titrant.
- **The initial pH is deliberately the √(Ka·C) approximation.** The stored `initialPH: 2.87`
  (ediksýra) and `11.13` (ammóníak) in `data/titrations.ts` are both √(Ka·C) values, and
  `3-ar/syrufastinn` grades on the approximation by the 5 % rule so that the two adjacent nodes agree
  about the same beaker. Its `grade.test.ts` and `ka.test.ts` hold the same two numbers (as
  constants; they do not import this game). Do not "correct" the initial pH to the exact root.

**Every constant is Appendix D's, and the bank holds only what a level serves (2026-10-23).**

- Mobile-pass decision 115 (a) deleted seven titrations nothing rendered — among them benzoic and
  phosphoric acids at constants that were not Appendix D's, sulfurous acid, which has no Appendix D
  row, and the polyprotic pH branches, which fell to −∞ or NaN. Six remain, ids 1, 2, 5, 6, 7 and 9,
  one per part 2 puzzle. `titration-data.test.ts` holds that the bank equals the puzzles' titrations,
  that none is polyprotic, that every Ka and Kb is an Appendix D row
  (`packages/shared/data/appendix-d.ts`), that each curve is a finite number everywhere on the
  búretta, and that each `bestIndicator` is one part 2 accepts.
- **Part 3's pKₐ table (`Algeng pKₐ gildi` in `Level3.tsx`) is the student's route to the answer.** Six of its nine
  values once came from another book; all nine now round Appendix D's constants (HF 3,17; HCOOH
  3,74; CH₃COOH 4,74; H₂CO₃ 6,37 and 10,25; H₃PO₄ 2,12, 7,21 and 12,38; NH₄⁺ 9,26). **No test reads
  this table** — check a change against `appendix-d.ts` by hand.
- Part 3's polyprotic problems (H₂SO₃ and H₃PO₄) are stoichiometry only and need no constant.

**Part 2 grades by the rule part 1 teaches.**

- **Each puzzle states the flask it serves (2026-09-23).** Four of the six task sentences named a
  different titration from the one drawn and graded (puzzle 2 asked for ediksýra and served a
  strong-acid curve). `level2-puzzles.test.ts` parses each sentence and compares it with the
  titration.
- **The acceptable litvísar are derived, not listed.** `acceptableIndicatorsFor` takes every
  litvísir whose whole colour change falls within 0,1 mL of the equivalence volume on the curve
  (`colourChangeWindow`), and throws on import if none does. That is the textbook's rule
  (`ch14/m68809`), ruled by Siggi on 2026-11-14; it
  replaced decision 113 (a) of 2026-10-23, which took the litvísar whose range contains the
  equivalence pH as printed, and so refused fenólftalín for HCl + NaOH and accepted only
  þýmólblátt for HF. The result now says where on the curve the chosen litvísir changes colour.
  `level2-puzzles.test.ts` pins the accepted set per puzzle, walks the curve itself to check it, and
  checks that each explanation names exactly the accepted ones.
- **The litvísir cards no longer say which titration each suits (decision 114 (c)).** That answered
  half the task in the list a student chooses from. The description now shows after the result,
  beside the verdict, and was reworded where it contradicted the grader. `indicator-choice.test.tsx`
  holds both.
- **The equivalence star is derived** (`TitrationCurve.tsx`): it sits at `calculatePH` of the
  equivalence volume, not at the stored `equivalencePH`, which for HF was 0,11 above the curve.
- **Touch:** the hold-to-pour button uses pointer events and stops on `pointercancel` (it once poured
  on to 60 mL when the browser cancelled a hold).
  `touch-controls.test.tsx`.
- **`TitrationCurve` shrinks to its container** through a `ResizeObserver` (Aug 2026 deferred-work
  pass), capped at 600 px wide with a 240 px minimum height. jsdom has no `ResizeObserver`, which is
  why the render tests stub one.

**No hint costs anything.**

- **Fixed 2026-08-26:** part 1 scaled its award by the shared `HintSystem`'s tier multiplier
  (1,0 / 0,8 / 0,6 / 0,4), so all four tiers cut 100 points to 40. Parts 2 and 3 awarded a flat 100
  and 20 while their banners said "(50 stig)" and "(10 stig)" after a hint — phantom penalties.
  Since decision 1 (b) (2026-10-03) there are no points at all, and since 2026-12-22 the game no
  longer uses `HintSystem`: each level opens its hints with the shared `HintButton`.
  `hint-cost.test.tsx` plays each of the three levels with and without every hint open and expects
  the same full count both ways;
  `result-count.test.tsx` covers the counts of all three levels, the menu and the result screen.
- **Part 1's misconception note belongs to the option picked (decision 112, 2026-10-23, and the
  clarity review).** Every wrong answer used to say pH does not always go to 7; then each question had
  one note, which fitted one of its wrong options. Now each wrong option of questions 1, 2, 5, 6 and 7
  carries its own (`mistake` in `data/level1-challenges.ts`) and 3 and 4 none. It is worded as the
  mistake, since the panel prints it after `Algeng villa:`, and gives the answer away, so it shows only
  with a printed answer, never with a first wrong try. The options are shuffled and lettered anew, so
  the note is looked up among the options on screen. `misconception.test.tsx`.

**Everything a student reads is Icelandic, with a decimal comma.**

- **Decimal comma (2026-09-23):** the game printed `0.100 M`, `+0.05 mL`, `Rétt svar: 0.13` and every
  readout with a full stop. Numbers now go through `formatDecimal`. `decimal-comma.test.ts` scans the
  Icelandic data fields and the canvas labels and bans `toFixed` and raw stored numbers in
  components; `play-through.test.tsx` plays every question of every level and fails on a decimal
  point on screen or a counter past the total.
- **The data is in Icelandic only.** Its English twins, which no screen showed, went on 2026-12-27; the
  fields keep their names (`questionIs`, `labelIs`, `taskIs`, `titleIs`).
- **Acid and reagent names:** HF is `flússýra` — Siggi's ruling, 2026-09-19, which went against
  platform frequency; this game had said both spellings at once — and HNO₃ `saltpéturssýra`, both
  `governed-terms.test.ts` rows. `Saltsýra` (not with a doubled s) and `Ammóníak` (with its acute)
  are held locally by `chemical-names.test.ts`, since `ordabok.md` names no reagents.
- **`icelandic-text.test.ts` lists 33 wrong forms this game shipped**, each with its
  source: `samoka` does not decline, `títrunarferill`, `fjölvirk sýra`, `búretta`, the textbook's
  spellings of the litvísar, `keiluflaska`, `hálfjafngildispunktur` and `litvísir`
  (decision 116 and Siggi's `litvísir` ruling, both 2026-10-23), among others. **One has moved
  since:** Siggi ruled `fenólþalín` on 2026-12-29, the medical glossary's spelling, so the game
  writes it with þ, an indicator changes colour over its `litskiptabil`, and the test bans the
  textbook's spelling with ft. It scans comments
  too, so explain a banned form without writing it.
- **The language switcher was stripped on 2026-09-19.** The game's one `t()` call was a template
  literal falling back to the same Icelandic for five part 3 badge labels (`challengeTypeLabels`,
  `Level3.tsx`), and the `i18n.ts` went with it. `switcher-earns-its-place.test.ts` lists this game
  and fails if the switcher returns.

**Focus and phones.** After a check, focus goes to the feedback group, never to `Næsta`, and `Næsta`
drops a press within 400 ms (`useArmedAfter`), as `Athuga` does after `Reyna aftur`; opening a hint
focuses it, in all three levels. After `Reyna aftur` focus goes to what was reopened: the options,
the field, or in part 2 the heading of the list of litvísar, the pour buttons or the field.
`screen-anchoring.test.tsx` and `hint-focus.test.tsx`. The mobile paths in
`e2e/mobile-game-screens.ts` click visible labels in this game, so renaming a button means updating
them in the same change.

**There is no Level 4.** The old repository had one here (18 problems: Ka, polyprotic and curve
interpretation, per `docs/FEBRUARY-DECISIONS-RECOVERED.md`), never ported. By the 2026-08-29 ruling,
such material would become Apply content inside the existing levels.

## Layout

```
src/App.tsx                       menu, level routing, progress (ph-titration-progress)
src/components/Naermynd.tsx        Nærmynd: scenes, playback, slider, readouts
src/components/ProgressCurve.tsx  Nærmynd's curve, drawn as far as the NaOH added
src/components/FerillScreen.tsx   Teiknaðu ferilinn: the sketches, the eight items, the result
src/components/FerillGraph.tsx    its graph: the points, the sketch, the curves, a marked place
src/components/FlaskGlass.tsx     a flask's content as particles, with a count of each
src/data/ferill.ts                its words, items and slips
src/utils/ferill.ts               its curves, the flask at each place, the worked values
src/components/NaOHDissolve.tsx   Nærmynd's NaOH(s) → Na⁺ + OH⁻ loop
src/data/naermynd-steps.tsx        Nærmynd's seven scenes
src/utils/naermynd.ts              Nærmynd's chemistry and particle counts
src/types.ts                      Titration, Indicator and the difficulty/indicator unions
src/components/Level1.tsx         part 1: teaching page, 7 questions, TitrationCurvePreview (in
                                    question 5's prompt; with the answer on a "which curve"
                                    question; never on 3, 4, 6)
src/components/Level2.tsx         part 2, a LabBench: choose, titrate, calculate
src/components/Level3.tsx         part 3: 9 counted problems, 2 as Ítarefni, the Uppflettitöflur panel
src/components/TitrationApparatus.tsx  part 2 bench: stand, búretta, keiluflaska (one SVG)
src/components/BenchReadings.tsx  part 2 readings beside it; phCharacter
src/components/IndicatorSelector.tsx  part 2 list of 5 litvísar, no descriptions
src/components/TitrationCurve.tsx part 2 curve on InteractiveGraph, ResizeObserver
src/components/Symbols.tsx        text with powers raised, Kb and Kw with the letter lowered, and a
                                    number kept on one line with its unit
src/utils/curve-colours.ts        the one set of colours every curve is drawn with
src/data/titrations.ts            the 6 titrations parts 1 and 2 draw
src/data/indicators.ts            5 litvísar, isIndicatorAppropriate, getIndicatorColor
src/data/level1-challenges.ts     part 1 questions
src/data/level2-puzzles.ts        part 2 puzzles, printedEquivalencePH, acceptableIndicatorsFor
src/data/level3-challenges.ts     part 3 problems
src/data/level3-slips.ts          part 3: the numbers its known mistakes give, and what each is
src/data/index.ts                 barrel; imported by nothing
src/utils/ph-calculations.ts      the three titration types' pH, curve generator, pH colour
src/__tests__/                    data: ph-calculations, titration-data, level2-puzzles,
                                    level3-grading, level3-slips, naermynd, chemical-names,
                                    icelandic-text, decimal-comma
                                  rendered: play-through, second-try, result-count, hint-cost,
                                    misconception, indicator-choice, level1-previews, hint-focus,
                                    screen-anchoring, touch-controls, apparatus, naermynd-screen,
                                    ferill-screen, ferill-menu (and ferill, its numbers)
                                  play.tsx: the driver the rendered tests share
```

No side files. Run the tests from the repo root, since the render tests need the root config's DOM
environment: `pnpm exec vitest run apps/games/3-ar/ph-titration`.

## The clarity review (2026-12-26)

Siggi asked of every game whether its text and pictures explain themselves, whether there is room for
misunderstanding, and whether the same thing means the same everywhere. `docs/game-ux-standard.md` has
the five questions; the new sentences are in `docs/REVIEW-QUEUE.md` C84. What changed here:

- **Part 3's curve problems have a titration of their own.** Their four pH values stood printed in
  Nærmynd, in `Teiknaðu ferilinn` and in part 1 (`level3-grading.test.ts` holds the new ones to the
  game's own curve). Their titles name the place on the curve; they said `Títrunarferill 1/4` with no
  curve on the screen.
- **A wrong option gets its own note** in part 1, and the points on a curve are explained before a
  question uses their names, `hálfjafngildispunktur` with them.
- **One set of colours for the curves** (`utils/curve-colours.ts`): the curve, the equivalence point, the
  half-way point and the endpoint. Each screen had its own.
- **A litvísir's two colours are labelled by pH** (`undir 4,4`, `yfir 6,2`). They said `Súr` and `Basísk`,
  which is wrong of metýlrautt: it is yellow at pH 6,5.
- **`Halda inni til að hella` pours 0,1 mL at a single press.** It did nothing until held, and under the
  answer part 2 now says when the student also poured past the colour change.
- **Powers and constants are printed as they are written by hand** (`Symbols.tsx`, on the shared
  `Powers`), and every worked line follows on a calculator from the line above it.
- **The shared lab run prints a verdict's powers raised too** (`LabRun.tsx`), for every lab on it.
- **Nærmynd's particles glow only when they react.** On a jump between scenes every particle glowed as
  though it had just been exchanged.
- **`Teiknaðu ferilinn` has the game's page and margins,** and a key for the student's own sketch.

Two fresh readers, given the pictures alone, looked at the game before and after. Every control was
pressed, and each changes something a student can see.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: three places on a curve, two curves drawn on one pair of axes, and a concentration found by titration.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

Nothing open in part 2 since 2026-11-14.

**Also fixed 2026-11-14:** part 1 no longer tells a student after one right answer that they
understand titration curves; the formula card stopped claiming polyprotic acids, which no level
titrates; the litvísir cards
carry `aria-pressed` and name their colours to a screen reader; and `calculatePH` throws on a
titration with no Ka or pKa instead of inventing 1 × 10⁻⁵ or 9,0.

**Closed.** Running scores went with decision 1 (b), PR #85. The hint penalties went on
2026-08-26. The Y3 review cycle's items for this game — no teaching before part 1's questions, and an
undisclosed part 2 tolerance — are fixed by the intro card and the `Leyfilegt svigrúm` line. The
switcher question was settled for this game by stripping it (2026-09-19). The closing screen, which
from 2026-11-02 opened only when the level just finished completed the set, went on 2026-12-22 with
the shared result screen; `result-count.test.tsx` holds that none opens.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`data/index.ts` has no importer.**
- **Unused data and helpers:** `getTitrationsByDifficulty` and `getRandomTitration` in
  `data/titrations.ts` are never called. Each titration's `equivalencePH`, `halfEquivalencePH` and
  `difficulty` are read by no component (the curve derives its own values), and `initialPH` only by
  the test above. `equivalencePH` is held to the curve by `titration-data.test.ts` since 2026-11-14
  (HF said 8,08 and formic acid 8,35 against 7,97 and 8,28).
- **Part 3 problems 4 and 5 carry an `equivalencePointIndex`** that nothing reads (their
  `titrationId`s, naming the deleted polyprotic titrations, went on 2026-11-14).
