# Hliðrun jafnvægis

Chain position 3 of 8 in Year 3, between Jafnvægisfastinn and Sýrufastinn. The node is labelled
**Hliðrun jafnvægis** in the `Námsleiðin` string (the menu in `src/App.tsx`), not by the game's title,
because two adjacent nodes are now about equilibrium. The game teaches Le Chatelier's principle: a
student applies a stress to an equilibrium and predicts which way it shifts, and — since
2026-09-20 — sees the arithmetic behind the answer.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing whatever about this game. Nothing was lost by replacing it.

## Structure

There are no levels. The menu offers two modes over one pool of 30 equilibria
(`src/data/equilibria.ts`), drawn at random from all three difficulty tags (10 beginner, 12
intermediate, 8 advanced); the tag only sets the points a correct answer is worth. Both modes are
one screen, `components/GameScreen.tsx`, and a run of ten questions (`RUN_LENGTH` in
`utils/run.ts`). A question is one stress on one equilibrium.

**The menu's first card is a lab since 2026-12-24**: Jafnvægistilraunin, the class's five glasses
(its own section below). It is not a mode and asks nothing from the pool.

| Mode             | What it asks                                                                                                                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Æfingahamur**  | The student puts a stress on the equilibrium, picks left / none / right and checks it. Two tries, four hints, then the explanation, `Q borið saman við K` and `Hvað gerist eftir álagið?` |
| **Keppnishamur** | The game puts the stress on. 20 seconds a question (`CHALLENGE_SECONDS` in `GameScreen.tsx`), one try, points, a streak and a speed bonus. Opens after five right Æfingahamur answers     |

**The practice mode is `Æfingahamur` since 2026-12-23.** Siggi ruled one name for the practice mode
of every Year 3 game (`docs/REVIEW-QUEUE.md` C27); this game said `Lærdómshamur` until then, and its
lock text `í lærdómshamri`, a hammer's dative, now reads `í æfingaham`. Ids, progress keys and file
names keep `learning`. `icelandic-text.test.ts` fails if the old name returns to the source.

`Q borið saman við K` and `Hvað gerist eftir álagið?` show in Æfingahamur once the answer is out, and
after a wrong answer in Keppnishamur, which shows the second alone after a right one. Hints are free and never change the count, except the fourth, which states the
answer (below). Points and streaks are Keppnishamur's only (mobile-pass decision 1 (b)).

**How far K moves with temperature is Ítarefni** (Siggi's ruling, 2026-12-23). Which way heating
or cooling shifts an equilibrium is taught and is what the game asks; the size of the change in K
(van 't Hoff) goes beyond EFNA3JL05. So the part `Hve mikið breytist K?` of the panel
carries the shared mark beside its heading; which way K moves stands above it without one. A
temperature change it has no number for (`kUnknown`) says so and gets no mark. The panel is never
counted, so the mark is all there is (`qk-panel.test.tsx`).

## On the shared design since 2026-12-22

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The mode names are the game's own. What
changed, and what to keep:

- **A mode opens with `SectionBar`** (`← Til baka`, the mode's name, `3/10`) and has no game
  `Header`, which is on the menu only.
- **Æfingahamur is a run of ten questions that ends in `N af 10 rétt`.** It used to have no end:
  the student left when they liked and the menu showed that sitting. The equilibria of a run are
  drawn without repeats (`drawRun`). `Næsta` is the next question on a new equilibrium.
  **`Prófa annað álag`**, the game's own grey button, is the next question on the same
  equilibrium, with the stresses already asked taken off the list; it uses one of the ten. It is
  not offered on the last question or when no stress is left.
- **The answer is three radios and `Athuga`** (`DirectionChoice` in `components/practice.tsx`).
  A tap on an answer used to be final. The pick is orange; no option turns green or red.
- **A second try.** A wrong first verdict gives `methodHint` as its reason, which says how to
  decide and never which way (`hints.test.ts` and `second-try.test.tsx` hold that for every stress
  of every equilibrium), with `Reyna aftur` and `Næsta`. A right second try counts. A second wrong
  one prints `Rétt svar: til hægri →.` and the explanation.
- **Everything that draws the answer waits for it:** the explanation, `Q borið saman við K`,
  `Hvað gerist eftir álagið?`, the ring round the side that grows, the arrow between the sides and
  the mixture's third frame. After a first wrong try none of them
  shows.
- **`Vísbending`** opens the four tiers one at a time in a yellow box (topic, strategy, method,
  answer; `hintTiers` in `utils/hints.ts`). The first three never change the count. The fourth
  states the answer, so a right answer checked with it open is not counted and the verdict says so
  (Siggi, 2026-10-23). Its button says that before it opens (Siggi, 2026-12-24):
  `Sýna svarið (svarið telst þá ekki með)`, the shared `HintButton`'s words (`costs="answer"`),
  where the first three say `Vísbending`. The run still has ten questions; the count is out of ten.
- **A counted right answer is a finished problem** (decision 101 (a)), added as it is given, so
  five of them open Keppnishamur whether or not the run is finished.
- **The run is recorded when its result screen opens**, and the menu keeps the best run as
  `N af 10 rétt` under `equilibrium-shifter-laerdomshamur`. Leaving a run early records nothing.
  A sitting saved before this change was not ten questions and shows as `Lokið`.
- **Keppnishamur keeps its clock, points, streak and single try**, with the shared bar, radios and
  buttons: the answer is picked and checked with `Athuga`, the verdict prints the answer and
  `+N stig`, the clock stops while a verdict shows and **nothing moves on by itself**. A round
  shows its position (`3/10`) and ends in the result screen, `N af 10 rétt`, with
  `Stig: N · Besta röð: M` under it. Running out of time is a wrong answer that says
  `Tíminn rann út.` The old screen moved on six seconds after an answer and three after a timeout,
  with `Næsta strax →` to hurry it; that machinery went wrong three ways in September and is gone.
- **Green and red are the verdict panel's only.** The arrow and the ring round the side that
  grows are indigo for either direction, and so is Q in the panel. It used
  to be green for a shift to the right and red for one to the left, so a right answer could stand
  over a red conclusion.
- **Where `Næsta` stands.** In Æfingahamur in one column the explanation is read before `Næsta`,
  which is 1 000 to 1 900 px below the verdict on a phone (the reading is the point, phone design
  §5). A first wrong try has nothing to read, so its buttons are right under the verdict. Beside
  the reaction (a laptop, a phone on its side), and in Keppnishamur at every width, `Næsta` stands
  under the verdict and the reading below it.
- **On a laptop the reaction and its pictures are on the left and the task on the right**
  (`useBeside`), so at 1366 by 768 the question, the verdict and `Næsta` are on one screen for all
  30 equilibria.
- **Focus.** After `Athuga` it is on the verdict group, never on `Næsta`. A stress chosen puts it
  on the question, `Reyna aftur` on the answers, `Prófa annað álag` on the stress list, the last
  hint on the hints, `Næsta` on the new equation. The stress buttons, `Prófa annað álag` and the
  shared row drop a press within 400 ms of appearing.
- **The tests play through `src/__tests__/play.tsx`**, with `Math.random` pinned to 0 so a run
  meets the equilibria in the order of the data. `learning-count`, `challenge-round`,
  `second-try`, `learning-feedback` and `screen-anchoring` hold what is above.
- **Not recorded in `e2e/mobile-game-screens.ts`:** Keppnishamur (it opens after five right
  answers, which no recorded path can promise) and the result screens (ten questions away). The
  equilibrium is random, so a recorded step never depends on which answer is right.

## Jafnvægistilraunin: the class lab Tilraun 2 (2026-12-24)

The first card on the menu, marked `Tilraun`: the class's demonstration _Jafnvægi í efnahvörfum_
(Tilraun 2 of EFNA3JL05), in which the teacher shifts `Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq)` in five
tilraunaglös. Siggi ruled it the game's opening on 2026-12-24. It is no mode: it draws nothing
from the pool, keeps its own result and does not count toward Keppnishamur's gate. Its open
choices and its wording are `docs/REVIEW-QUEUE.md` C61.

- **Twelve steps: eight counted items and four predictions**, in the worksheet's order, ending
  `N af 8 rétt`. First the grams of KSCN in 100 mL of 0,002 M (0,019 g; the worked answer says so
  little cannot be weighed, so the teacher dilutes a stronger solution, as Siggi ruled) and the
  grams of the iron salt as its jar holds it, `Fe(NO₃)₃·9H₂O` (8,08 g; the worksheet tells the
  class to read the jar). Then the particles in the KSCN solution, the particle that gives the
  red colour, Q against K just after glass 3's drops, the white precipitate in the glass kept
  aside, why glass 4 shifted though `Ag⁺` is not in the equation, and the sign of ΔH read off
  glass 5. What happens in each of glasses 2 to 5 is predicted before it is seen, and no
  prediction is counted. The worksheet's third sum, the silver salt, stands in the second one's
  worked answer (1,70 g).
- **Five acts in three labs**, each a `LabAction`: the KSCN solution poured and a little kept
  aside, the drops of iron solution and the five glasses, silver nitrate into the glass kept
  aside. The student does what the teacher does in the lesson.
- **Every number is derived** in `engine/jafnvaegisbekkur.ts`: the mól from the worksheet's
  volume and mólstyrkur, the molar masses from the class's table through the shared
  `tableMolarMass` (404,02 g/mól for the iron salt, the value Lausnatilraunin prints), and the
  grams from the two.
- **Which way a glass goes is asked of the game's own function**: `calculateShift` on the entry
  of `data/equilibria.ts` that has the lab's equation, with the silver salt as a reactant taken
  out. So the lab and Æfingahamur cannot answer differently about one flask, and the sign of ΔH
  is that entry's too. Its −20 kJ/mól is stored and unsourced, so the lab uses the sign and
  prints no number.
- **How a glass looks is not worked out.** No constant the platform may ship gives a colour
  (AgSCN has no row in Appendix D, and the book gives no ΔH for the reaction), so the glasses
  are drawn in fixed shades and the Mæliblað writes their words: `rauðgul` for the reference,
  `dökkrauð`, `ljósgul`, and `nær litlaus` with a white precipitate. The shades are invented and
  wait on Siggi.
- **Words.** The governed word with the worksheet's once: `hliðrun jafnvægis`
  (`breyting á jafnvægisstöðu`) and `kristalvatn` (`kristallavatn`). The salts the book does
  not name are `kalíumþíósýanat` and `silfurþíósýanat`, on its `þíósýanatjón`. A salt is
  `auðleyst` or `torleyst`.
- **Marking** is the shared `judgeTarget`: either mass may be 2 % off (so a whole `8` g counts
  for the iron salt), an entry it cannot read or one rounded too far (`0,02` g of KSCN) is asked
  for again with no try used, a known slip is named (the crystal water left out, the volume in
  mL, mól given for grams, a whole litre, a division by the molar mass) and so is a comma a
  place off. The last item has two options and so one try.
- **The best run is saved apart**, under `equilibrium-shifter-tilraun` (`LAB_KEY` in `App.tsx`).
  The card shows it, the menu's `Endurstilla` clears it, and a run saved under another count of
  items shows as `Lokið`.
- **The screen is the shared lab run.** `Jafnvaegisbekkur.tsx` builds a `LabRunConfig` and hands
  it to `LabRun` from `@shared/components` with the props App gives it, spread, so the wrapper
  names neither `onBack` nor the counted `onComplete` (`ux-standard.test.ts` reads files one by
  one). The run was written for Gaslögmál's two labs and moved to `packages/shared` when this
  game needed it, with `utils/labRun.ts` (the marking) and `utils/labNumbers.ts` (rounding as on
  paper, the table's molar masses). The game frames its own screens, so the run takes no `page`.
- **Fit.** Measured in CI's font with wrong answers first: every step shows its prompt, its
  control and its way on without a scroll at 360×640, 390×664, 375×548 and 1366×657. On a phone
  on its side the items need a scroll, so its loops leave that size out.
- **Tests:** `jafnvaegisbekkur.test.ts` (the sums worked out a second way, the glasses against
  the game's own function, the run's order, the wording's rules, the marking from both sides),
  `jafnvaegisbekkur-screen.test.tsx` (the run, the acts, the Mæliblað, focus, asking again, the
  predictions) and `jafnvaegisbekkur-menu.test.tsx` (the card, the saved result, the reset, the
  gate left alone). `playLab.tsx` holds the helpers the last two share.

## What matters before touching it

**Two engines, and the split is deliberate.** `src/utils/le-chatelier.ts` gives the direction and
is the original qualitative engine. `src/engine/stress.ts` says how far, by computing: it drives
the shared solver in `packages/shared/engine/equilibrium.ts`, which `3-ar/jafnvaegisfasti` also
imports, so two adjacent games cannot compute different answers about the same flask. A test in
`numbers.test.ts` holds the two engines to the same direction on every stress the numbers can
compute.

**The topic is one distinction, and `stress.ts` is arranged around it.** Every stress but
temperature moves **Q** and leaves K alone; heating or cooling moves **K itself** (van 't Hoff,
`shiftConstantWithTemperature` in `packages/shared/data/thermo.ts`) and leaves the mixture where it
is.

**`kUnknown` is not `inert`, and must not be merged into it.** A temperature stress on a system with
no reference temperature or no derivable ΔH leaves K and the mixture unmoved — numerically the same
as a catalyst, and the opposite in meaning. `StressOutcome` carries both flags, and
`qk-panel.test.tsx` and `numbers.test.ts` hold them apart.

**22 of the 30 systems carry a sourced constant; 8 carry none, each with a written reason.**
`src/data/constants.ts` takes acids, bases and Ksp from `@shared/data/appendix-d`, gas-phase Kc
from the ch. 13 citations `jafnvaegisfasti` already carries, the two complex ions from the
Icelandic book's appendix K (`m68869`, Siggi's ruling 103, 2026-10-23: Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺ at
Kf = 8,9 × 10², and the copper ammine written coming apart, so `Kd = 1/Kf`), and a reaction
written backwards takes `1/K` rather than a second lookup. Appendix K states no temperature, so the
complex ions' temperature stresses say K moves without saying how far. `numbers.test.ts` asserts
the count of unsourced systems is exactly eight, so quietly supplying one fails. Starting mixtures (`STARTING_MIXTURES`) are the
problem, not the answer; every equilibrium mixture shown is computed.

**ΔH is derived, and the stored value is held equal to it.** `derivedEnthalpy` sums the Icelandic
book's formation enthalpies (`packages/shared/data/thermo.ts`, appendix `m68865`) for the 20
reactions the table covers, and `numbers.test.ts` requires `thermodynamics.deltaH` to match to one
decimal. This is what makes the HI defect unwritable: the game shipped +53 kJ/mol for
H₂(g) + I₂(g) ⇌ 2HI(g), which is the enthalpy with **solid** iodine, so both temperature stresses
were answered backwards on a beginner system. It is now −9,48 (`equilibria.ts:54`). `thermo.ts` is
the other book, not Brown, and has not been checked against Brown; two values moved by more than
rounding (N₂O₄ ⇌ 2NO₂ to 55,3, CaCO₃ ⇌ CaO + CO₂ to 191,6) without changing a sign.

**The panel's pressure sentence depends on the sign of Δn.** Compressing multiplies every gas
concentration by f, so Q moves by f^Δn. The panel used to say Q rises for every pressure
increase — wrong on 14 of the 21 systems offering a pressure stress, and contradicting its own
bars. `utils/quotient.ts` words it now, and `qk-panel.test.tsx` drives the real component.

**Six slots are two reactions repeated, on purpose.** The Haber process appears four times and the
contact process twice, each with its own framing and name; acetic acid appears twice as two
different equations (bare proton against hydronium). `numbers.test.ts` pins all of it so nobody
"fixes" it and it cannot grow.

**Terminology already swept here** — see the CLAUDE.md table before editing any string. The reverse
reaction is `bakhvarf` (id 18 is `Bakhvarf vatnsgashvarfsins`), the buffer system is
`Stuðpúðakerfi`, and Q is `hvarfstuðull`; `governed-terms.test.ts` bans the old forms.

## Layout

```
src/App.tsx                       the menu, the saved progress, which screen is open
src/components/GameScreen.tsx     a run of ten questions, in either mode, and its result
src/components/practice.tsx       the three answers as radios; when the task sits beside the reaction
src/utils/run.ts                  the run's length, its draw of equilibria, Keppnishamur's draw of a stress
src/utils/hints.ts                the four hint tiers; the method tier is the first wrong verdict's reason
src/data/equilibria.ts            the 30 equilibria, with stored ΔH held to the derived value
src/data/constants.ts             sourced K per system, the eight unsourced reasons, starting mixtures
src/data/index.ts                 data exports
src/engine/stress.ts              what a stress does to Q, K and the mixture
src/utils/le-chatelier.ts         the qualitative shift and its explanations
src/components/Species.tsx        each side of the reaction as its molecules and ions
src/utils/quotient.ts             what the stress does to Q or K, in words, for the panel
src/utils/numbers.ts              how a number and ΔH are printed
src/components/QKPanel.tsx        Q compared with K: the fraction, the axis, the table, the source
src/components/QKAxis.tsx         the axis: where Q and K stand after the stress
src/engine/mixture.ts             particle counts per frame, from applyStress, on one scale
src/components/MixtureView.tsx    the mixture's particles, three frames
src/components/Jafnvaegisbekkur.tsx       Jafnvægistilraunin: the configuration for Tilraun 2
src/components/JafnvaegisbekkurViews.tsx  its beaker, the glass kept aside and the five glasses
src/engine/jafnvaegisbekkur.ts    its sums, and each glass by the game's own function
src/data/jafnvaegisbekkur.ts      its items, predictions, slips, marking and every word
src/types.ts, src/styles.css, src/main.tsx
src/__tests__/                    le-chatelier, numbers, qk-panel, screen-anchoring,
                                  learning-count, challenge-round, second-try, learning-feedback, hints, ruled-names, mixture,
                                  mixture-view, icelandic-text; play.tsx is the
                                  helper; jafnvaegisbekkur, -screen and -menu, with playLab.tsx
```

**On a phone (2026-09-23).** Everything below `sm` is a phone layout and `sm:`/`md:` restore the
desktop one, which was checked pixel-identical at 1280 and 768. Four choices are not obvious:

- **Reactants and products stay side by side at every width.** Stacking them put "left" above
  "right", and the whole game is about which way the equilibrium moves. Below `md` each molecule is
  an inline-block so a long side wraps between molecules.
- **Where the page goes (`@shared/utils`, vertical-scroll pass 2026-09).** A new equilibrium
  (`useItemTop`) or screen scrolls its top back into view when it is above the viewport, at every
  width. On a phone only: the task comes straight after the reaction and the particle picture
  follows it (CSS `order`, which moves only the pictures); choosing a stress brings `Athuga` on
  screen with as much of the reaction above it as fits, and «Prófa annað álag» brings the card's
  top back; a new hint keeps `Athuga` on screen; on its side the card
  is two columns. After `Athuga`, at every width, `Næsta` is brought on screen with the verdict
  where both fit, and otherwise the verdict is put at the top and the student reads down. The
  menu and the game fade into each other (`FadePresence`), which mounts the new one a render
  later, so `App.tsx` runs the swap's steps as the new root attaches, and without setting state.
- **The numbers table scrolls sideways inside its own box** where a row of scientific notation is
  wider than the phone (most systems at 320 px). At 360 px a value in standard form breaks before
  its × instead, since a hidden last column held the new equilibrium. The species column is
  pinned (`.table-pin`) and a shadow marks the
  hidden right edge (`.table-scroll-cue`), both in `styles.css`. The note under the table sits
  outside the scrolling box, so it does not scroll out of view with the numbers.
- **Q and K on the axis are always the same distance apart** (`QKAxis.tsx`), so two long numbers
  would meet between them: the outer one then starts at the edge of the picture.

The shared pieces it depends on: `packages/shared/engine/equilibrium.ts`,
`packages/shared/data/thermo.ts`, `packages/shared/data/appendix-d.ts`. `MIGRATION-SUMMARY.md` is a
historical record of the port from the old HTML game and is out of date on most specifics.

## The particles in the mixture (2026-11-15)

The generic picture that sat under the equation (twenty orange R and twenty purple P, five moving
one way or the other once the answer was in) is gone. It drew the same thing for every system and
every stress, so it showed the conclusion rather than the mixture. In its place `MixtureView`
draws the real species in K on one fixed scale per system, from `engine/mixture.ts`, which takes
every amount from `applyStress` (the same numbers as the table below it):

- **Three frames:** in equilibrium, the instant after the stress, the new equilibrium. The third
  appears only once the student has answered, since it is the answer. Where K's new value cannot
  be computed (no reference temperature) the view stops at the second frame, rather than drawing
  the old equilibrium as the new one.
- **Particles are amounts, concentration times volume.** Compressing the vessel keeps the counts
  and narrows the box; the shift that follows is what changes them. A temperature change leaves
  the second frame identical to the first, and says that K moved, not the mixture.
- **The largest species is 20 particles; the smallest must be at least 2,** or the system is not
  drawn. That keeps 13 of the 22 systems with a constant: the gas-phase industrial ones, iron
  thiocyanate and phosphoric acid. The weak acids (their H⁺ is about a hundredth of the acid), NO
  and N₂O₄ ⇌ 2NO₂ would need exaggerating, which this view does not do, so they show no particles,
  and neither do the eight systems without a constant. `mixture.test.ts` holds the list.
- Counts are rounded to whole particles, so a small shift can stay under one particle; the caption
  says so where the third frame equals the second.
- Learning mode picks a system at random, so the e2e paths see the view only when they land on one
  of the 13.

## Fixed 2026-11-14: two temperature answers backwards, and a hint that gave the answer

From the Year-3 development plan (`/mnt/project-files/3-ar-throun/`).

- **Ammonia in water (id 9) and phosphoric acid (id 27) offer no temperature stress**, as acetic
  acid does not. Id 9 stored ΔH = −3 kJ/mól and id 27 +5, and standard tables give the opposite
  sign for both (+3,6 and −7,95; Kb and pKa₁ both rise with temperature), so the game graded both
  of id 9's temperature stresses and id 27's heating backwards. The book has no row for either, so
  no value can be sourced; the stored numbers now carry the standard-table sign, with a comment
  saying where it came from. Id 27 gained "remove H⁺" so it still has two stresses.
- **The «Aðferð» hint tier no longer names the direction.** It ended every stress with the answer
  ("Hliðrun til hægri (færri mól)", "Kerfið eyðir því → hliðrun til vinstri") while only the
  solution tier counts as giving it away. It now says how to decide (count gas moles, write heat
  into the equation, which side the species stands on). `utils/hints.ts`, held by `hints.test.ts`
  for every stress the game offers.
- **Hemoglobin binds O₂(aq)**, not O₂(g), and offers no pressure stress: there is no gas in blood
  to compress.
- **Id 10 is `Leysni silfurklóríðs`**: its equation is the dissolving, not a precipitation.
- **The hub card says `lögmál Le Chateliers`**, which this game's own text test already required.
- **Not changed: id 24 keeps H₃O⁺.** It is written with hydronium on purpose, beside id 8 with a
  bare proton (`numbers.test.ts`). Siggi's H⁺ ruling of 2026-11-14 was for Nærmynd; whether it
  reaches this pair is a question for him.

## Fixed 2026-10-23: acetic acid's heating stress, and the names

- **Acetic acid offers no temperature stress** (mobile-pass decision 102 (b)). Id 8 stored an
  unsourced ΔH = +5 kJ/mól and answered heating as a shift, while id 24, the same reaction written
  with hydronium, stored 0; the literature value is near 0. Id 8's heating stress is gone, and the
  stored value stays: the book's table of species in water, transcribed 2026-10-23, has no row
  for CH₃COOH(aq) or CH₃COO⁻(aq), so option (a) has nothing to source it from.
  `ruled-names.test.ts`.
- **The names are ruled** (decision 104). Ids 6 and 22 are `Járn-þíósýanatflókajón` and
  `Kopar-ammóníakflókajón`, and id 22's description says `tenglaskipti`. Id 17 is
  `Hvarf metans og vatnsgufu`, the textbook's phrase (`ch13/m68801`). Ids 23 and 27, each one
  reaction, are named for their equations: `Bruni kolefnis í kolmónoxíð` and
  `Fyrsta klofnunarþrep fosfórsýru`. The principle is `lögmál Le Chateliers` throughout the
  Icelandic, as the book has it, and the Æfingahamur card's last bullet reads `Útskýrð svör`.
  Id 1's name (decision 15), `Snertiferlið` (17) and `Vatnsgashvarfið` (19) were already applied.
  `ruled-names.test.ts` holds the names, and `icelandic-text.test.ts` bans the old forms.

## Fixed 2026-10-23: the Keppnishamur gate opens

The card promises Keppnishamur opens after five problems in Æfingahamur, and the menu counts
them as «Verkefni kláruð», but only the end of a Keppnishamur round wrote that count, so the gate
in front of Keppnishamur could never open. (The menu says `Rétt svör` since 2026-12-26.) On 2026-09-19 Siggi ruled that the gate stays; on
2026-10-23 Siggi ruled what it counts (mobile-pass decision 101 (a)): each right Æfingahamur answer
the sitting counts adds one. A repeat the game had already shown, and a wrong answer, add nothing.
A Keppnishamur round still adds its right answers. `learning-count.test.tsx` plays five right
answers and opens Keppnishamur.

## Fixed 2026-10-23: the fourth hint tier gives the answer

Item 1 as applied, call 3/7, Siggi 2026-10-23. The fourth tier of Æfingahamur's hints prints
`Rétt svar: …` with the explanation, so an answer given with it open is one the game had already
shown: it is not counted in the sitting's `N af M rétt` and adds nothing to `problemsCompleted`,
right or wrong. A right one says so under the verdict:
`Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.` (the sentence `gas-law-challenge`
uses for its last hint). Tiers 1–3 stay free (decision 2). The tiers close with each new stress,
so a fourth tier opened on one stress does not reach the next. Keppnishamur has no hints.
`learning-count.test.tsx` holds it in its run of ten (question 6). Since 2026-12-22 the count is
out of the run's ten questions, so such an answer lowers the result by one instead of leaving the
total one short.

## Fixed 2026-09-23 (after the phone pass)

Each has a test that fails against the version before it.

- **Keppnishamur skipped questions.** The automatic advance (six seconds after an answer, three
  after a timeout) was a bare `setTimeout` that nothing cancelled, so «Næsta strax →» moved on and
  the timer moved on again, unanswered; «← Til baka» did not stop it either, so it later fired into
  Æfingahamur. It also ran a stale handler, so a round ended by the timer saved one correct answer
  too few. It was made one cancellable timer then. **Since 2026-12-22 there is no automatic
  advance at all** (above): only `Næsta` moves on, and `challenge-round.test.tsx` holds that
  nothing fires by itself, that leaving stops the clock and that a round saves every right answer.
- **«+N stig!» disagreed with the score** by the streak bonus of the answer itself; it now shows the
  points that were added.
- **Æfingahamur showed points and a streak**, against the no-scoring-during-learning rule. They now
  appear in Keppnishamur only. `learning-feedback.test.tsx`.
- **English inside the Icelandic feedback.** `calculateShift` got Icelandic steps beside the
  English ones, and since 2026-12-26 has the Icelandic alone.
- **ΔH** is printed with a decimal comma and `kJ/mól` in the pill and in the explanations, as the
  numbers under it already did.
- **Terms settled by `ordabok.md`** replaced ungoverned ones across the game: `útvermið`/`innvermið`
  (was `varmalosandi`/`varmabindandi`), `varmi` for heat, `virkjunarorka`, `sameind`, `framhvarf`/
  `bakhvarf`, `sjálfjónun`, `klofnun`, `niðurbrot`, `útfelling`, `botnfall`, `flókajón`,
  `misleit hvötun`, `stuðpúðakerfi` (the id-21 description said `blóðpufferkerfi`, which escapes
  the platform ban because it has no accent), and `dívetnissúlfíð` for H₂S (ruled 2026-12-31). Grammar and
  spelling fixes with them. `icelandic-text.test.ts` holds every one.

## No settings panel since 2026-12-26

This game alone had a panel `Aðgengisval` under every screen, with high contrast and a text size.
Siggi ruled that it goes (2026-12-26): a control that stands in one game of 26 is read as part of
that game's chemistry, and every browser offers both for every page. A choice saved while the panel
was there is no longer read. `icelandic-only.test.tsx` holds it.

## Icelandic only since 2026-12-24

Siggi ruled that the nine games that still had a choice of language lose it, so every game is in
Icelandic only. This game had two controls: the switcher in the menu's header and a list
`Tungumál` in the settings panel. Both are gone, with `src/i18n.ts` (193 lines; its English and
Polish blocks were never read past seven accessibility labels, which fell back to Icelandic in
every language). What the choice did change was the feedback: with English or Polish chosen the
game showed the equilibrium's English name and description and the English explanation, steps and
molecular view. It now reads the Icelandic fields always.

A student who once chose another language, here or in another game, still has `kvenno-language`
stored. Nothing here reads it. `icelandic-only.test.tsx` plays a question with `en` and with `pl`
stored and expects the Icelandic name, description and explanation, and no language control; the
game is in `STRIPPED` in `packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts`.

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). **Each system is drawn as
the molecules and ions it is made of** (`components/Species.tsx`), one drawing for each unit the
equation counts, so the atoms on the left can be counted against those on the right. Until then a
system was a row of emoji: a test tube stood for methanol, acetic acid and phosphoric acid alike.

- The shapes are the shared `SmallMolecule`'s, found by the formula (`readFormula` splits off the
  charge, which is printed under the drawing and not on it). Hemoglobin is four lobes with an O₂ on
  each.
- `species.test.tsx` holds that every system can be drawn and has the same atoms on both sides. A
  system with a new substance needs its shape added in
  `packages/shared/components/Shaded/SmallMolecule.tsx`.
- The mixture view draws the same molecules, turned at random, at one scale in all three frames.
- Jafnvægistilraunin's beaker and five glasses are glass seen from the side, in the fixed shades the
  Mæliblað names.

## The clarity review (2026-12-26)

Every screen was read cold, every control pressed, and the pictures shown to two fresh readers, one
before the changes and one after. The questions and the shared rules are in
`docs/game-ux-standard.md`; the new wording is in `docs/REVIEW-QUEUE.md` C84.

- **One panel compares Q with K, where there were two that disagreed.** The bars under the verdict
  took their widths from the direction alone and a second panel below them printed the numbers, so
  the bars looked like amounts and were none. `Q borið saman við K` (`QKPanel.tsx`)
  now opens on the fraction, since nobody can say what a stress does to Q without it, and names what
  the fraction leaves out. An axis shows which of the two moved and which way the shift brings Q
  back, and says that it does not show how much. The table of concentrations, the K at the new
  temperature and the source follow. `qk-panel.test.tsx` holds words, axis and numbers to each other
  for every stress of every system.
- **`Hvað gerist eftir álagið?` is one list of three steps** (`reasoningIs`): which of the two
  reactions the stress speeds up or slows down, what that does to the amounts, and when it is over.
  It replaced `Rökstuðningur:` and `Sameindasjónarhorn:`, which told the same story twice, the
  second as a row of arrows.
- **Every number is printed one way.** One ΔH stood as −197,78 over the equation and as −198 in
  the panel under it. `utils/numbers.ts` prints them all.
- **ΔH stands only where the student can heat or cool the system.** Acetic acid's dissociation is in
  the pool twice, with a stored +5 and a stored 0.
- **The stresses say what is done:** `Auka þrýsting: rúmmálið helmingað`, which is what the numbers
  assume, and the third hint no longer counts the moles of gas for the student.
- **Hvarfefni are blue and myndefni green**, as in every game; they were blue and pink. Útvermið is
  ▼ red and innvermið ▲ blue. The side that grows has an indigo ring and an arrow with the word
  `hliðrun` under the ⇌.
- **The 30 descriptions say something about the reaction.** Several were the name again
  (`Bakhvarf vatnsgashvarfsins.`) or said nothing of it (`Flókin samtenging hvarfa í brennsluferli.`). The English ones nothing showed are gone.
- **The menu tells what a shift is before the first question**, and `Lykilformúlur` has the formula
  it promised.
- **In Jafnvægistilraunin** the white solid lies in the foot of the glass. It was three loose balls,
  which both readers took for bubbles.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: four changes with a written reason for each, the sign of ΔH read from a colour, and why industry runs a reaction hot.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **The eight unsourced systems** (hemoglobin, the two with nothing on one side of K, five gas
  reactions the book gives no number for) have no source on the platform. The two complex ions
  were sourced from `m68869` on 2026-10-23.
- **Most aqueous temperature stresses stay directional.** `thermo.ts` has carried every (aq) row
  of the book's `m68865` since 2026-10-23 (Siggi's ruling). That derives ΔH for water's
  autoionisation (+55,83, was 56) and AgCl dissolving (+65,4, was 65), but the book has no row for
  the weak acids, ammonia, SCN⁻ or the complex ions in water, so ids 6, 8, 9, 21, 22, 24 and 27
  keep a stored, unsourced ΔH, and the panel says that K has no new number when one is heated.
  Ids 8, 9, 24 and 27 offer no temperature stress, so their ΔH is stored and not shown. Id 8's +5
  and id 24's 0 are the same chemistry, and disagree until a source is ruled on.
