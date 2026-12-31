# Hvarfhraði

Chain position 6 in Year 2, between Lögmál Hess and Oxun og afoxun. The game teaches what
`hvarfhraði` is and what changes it (concentration, temperature, catalysts, surface area,
collisions), how to read a `hraðalögmál` and the `stig efnahvarfs` from initial-rate data, and how
a `hvarfgangur` of elementary steps, with its `hraðatakmarkandi` step and `milliefni`, gives the
rate law. The menu cites `Kafli 12 — Efnafræði 2e`.

## Structure

The menu is eight cards, in the order the topic builds (Siggi, 2026-12-28): parts 1 and 2, the
practice Arrheniusarjafnan, part 3, the practice
[Orkurit með mörgum skrefum](#orkurit-með-mörgum-skrefum-2026-12-30) and the class lab [Hraðatilraunin](#hraðatilraunin-2026-12-23),
then what EFNA2EH05 does not teach, marked `Ítarefni` (Siggi, 2026-12-30: "14.4 is ítarefni"):
Nærmynd (half-life) and the practice it prepares for, Heildað hraðalögmál. Nothing is gated. Since 2026-12-22 the game follows `docs/game-ux-standard.md`; see
[One interface](#one-interface-2026-12-22) below.

| Part | Menu name               | What it asks                                                                                             |
| ---- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| 1    | `1. Áhrif á hvarfhraða` | Teach screen, then 6 multiple-choice questions with the `Kannaðu sjálf/ur` demos below                   |
| 2    | `2. Hraðalögmál`        | Teach screen, then 6 initial-rate tables: pick the order in [A] (and [B]) from 0, 1, 2 and the unit of k |
| 3    | `3. Hvarfgangur`        | Teach screen, then 8 mechanisms with a multiple-choice question each                                     |

- **Part 1** (`components/Level1.tsx`, data in `data/level1-questions.ts`) opens on a teach
  screen (what a reaction rate is and the four factors, which stood on the menu until
  2026-12-22); under each question sit temperature and Ea sliders driving `MaxwellBoltzmann`,
  `CollisionDemo` and `CatalystEffectDemo`, which keeps one slider of its own, Ea with the
  catalyst (see _The energy panel's tail_ below). A second wrong answer gets a misconception
  line in the shared `FeedbackPanel`.
- **Part 2** (`components/Level2.tsx`, data in `data/level2-questions.ts`) grades the orders and
  the unit of k (asked since 2026-12-30, derived from the overall order by `unitForOrder`), and on
  `Reikna k` (the one challenge marked `asksForRateConstant`) also a typed k: `type="text"` +
  `inputMode="decimal"`, read through `parseStudentNumber` and graded at 2 % relative
  (`RATE_CONSTANT_TOLERANCE`). Once an item is settled it prints `Hraðafasti: k = …`, derived
  from the table.
- **Part 3** (`components/Level3.tsx`, data in `data/level3-questions.ts`) shows each mechanism's
  steps marked slow, fast or fast equilibrium, and asks for the intermediate, the rate-determining
  step, the rate law or the catalyst. **Molecularity since 2026-11-15** (year-2 plan, Phase 4):
  the teach screen has a fourth card, `Sameindatala grunnhvarfs`, and challenges 7 and 8 ask
  for the molecularity and rate law of 2NO + O₂ → 2NO₂ and whether the decomposition of
  cyclobutane could be one unimolecular step, both the book's examples (kafli 12, Hvarfgangar,
  m68794). `molecularity.test.ts` derives each correct rate law from its step's reactants.

A wrong first try gets `Reyna aftur` beside `Næsta`, and a right second try counts (below). Each
level ends on the shared result screen and reports `N af M rétt` to the menu, which keeps the best
run, or shows `Lokið` for a level saved in points before counts were kept. Progress is in
localStorage under `kinetics-progress`. There is no timed mode.

## What matters before touching it

**Part 3's options are shuffled, and grading must look in the shuffled list (fixed 2026-08-26).**
The correct option was first in the data on all six challenges of the time, so "pick the top one" scored full
marks. The options now shuffle in a `useMemo` keyed on the challenge index, as part 1's always did.
The trap: the shuffle reassigns the option `id`s a/b/c/d by position (they were the visible
letters until 2026-12-22), and the id a student clicks no longer names the same entry in
`challenge.options`.
The check therefore reads `shuffledOptions`. `__tests__/option-order.test.tsx` plays every
challenge twice and fails against no shuffle and against a shuffle graded on the original array.
Part 1's data also has the correct option in a fixed place and shuffles at render the same way —
not a defect (`docs/README.md`).

**The problem order is deliberately not shuffled.** The six challenges of each level come in data
order, for exam-style stability (`CLAUDE.md`, "Kinetics/Redox problem order shuffle"). That is a
choice about the order of problems, not about the place of the right option within one, and it
does not generalise to other games.

**Stored arithmetic is derived or checked.**

- Part 2 printed a stored k, and `Flóknari tilfelli` showed 50 M⁻²s⁻¹ where its own rows give 5.
  k is now `rateConstantOf` (`data/level2-questions.ts`), from the challenge's first row.
  `__tests__/rate-constants.test.tsx` checks the shown k against every row of every table, that
  each table fits a single rate law, and that the k field rejects 0, double, half and `NaN`. The k
  field itself is decision 82 (a), 2026-10-01: `Reikna k` used to ask for k and grade only the
  orders.
- Two part 3 cards printed an overall equation their steps do not add up to (the ozone card, and
  the iodide-catalysed card at half scale). `__tests__/mechanisms.test.ts` adds up every
  mechanism, checks that a step's arrow, colour and label agree on whether it is an equilibrium,
  and holds the Cl₂ pre-equilibrium to `[Cl] = √(K[Cl₂])`.
- The half-life line for a zero-order reaction beside `ConcentrationTimeGraph` said the opposite of
  the formula beside it. The page now prints two half-lives in a row, and `__tests__/half-life.test.tsx`
  holds them to t₁/₂ at each order.

**A hint never changes a result.** part 1 gave 20 for a right answer and 10 once the hint was
open — a real penalty, the shape `2-ar/hess-law` carried until 2026-08-26 — and points went from
every level with mobile-pass decision 1 (b) on 2026-10-03. `__tests__/hint-cost.test.tsx` plays
part 1 with and without every hint; `__tests__/right-count.test.tsx` plays all three with some
answers wrong and checks the count and the absence of any running score.

**No hint in part 1 states the answer** (Siggi's ruling of 2026-12-23 on what a hint may give
away: where the hint shown stated the answer, an earlier and weaker one is shown;
`docs/REVIEW-QUEUE.md` C3, C35). Each question carries four tiers
(`topic`, `strategy`, `method`, `solution`) and the level shows one, through `shownHint` in
`data/level1-questions.ts`: `method`, except where a question says `hintTier`. The catalyst,
surface-area and collision-theory questions say `'strategy'`, since their `method` tier is the
right option in other words; the collision question's `strategy` gave the answer too and was
written anew. `__tests__/level1-hints.test.tsx` holds a pattern of what each right option says
and fails if a shown hint matches it, or if a question carries a `hintTier` it does not need.

**There is no closing screen (2026-12-22).** `Til hamingju! Þú hefur lokið öllum stigum!` used
to open after part 3 whatever else was done, and from 2026-11-02 only once all three were
complete. A game now has a menu, section screens and a result, nothing else: each level ends on
its own result screen, and `__tests__/app-complete.test.tsx` fails if the old screen returns.

**Terminology, from mobile-pass decision 81** and enforced platform-wide by
`governed-terms.test.ts`: `hraðalögmál` for the rate law and `hraðatakmarkandi` for the
rate-determining step (2026-10-01, `ordabok.md` corrected to the book for the first), and
`stig efnahvarfs` / `heildarstig` for reaction order (2026-10-03). The last waited for decision 1,
so that `stig` would not mean level, points and order on one screen; it is neuter (`hvert er
stigið`), and question text uses the book's `stig með tilliti til A`. The rate-law rows read
`Stig í [A]:` (REVIEW-QUEUE C3, wording confirmed).

**Everything a student reads is checked by playing it.** `__tests__/screen-text.test.tsx` plays
all three levels right, wrong and through both kinds of second try with hints open, the menu, a
result screen and the demos at
several settings, and also scans every string in the question data. It fails on a decimal point,
JavaScript exponent notation, English in the Icelandic UI (`Rate`, `Catalyst`, `Order`, `RDS`,
`vs` and others), literal markdown, a bare English gloss outside the book's `(e. …)` form
(decision 6 (c)), known misspellings, and forms `ordabok.md` replaces (it names
`hvarfgangur`, `milliefni`, `grunnskref`, `árekstrakenning`, `jafnvægisfasti`). Numbers that run to
10⁻¹⁵ % print through `utils/format.ts` (`__tests__/format.test.ts`: no mantissa of ten);
`keepFormulasWhole` stops a rate law such as `k[NO][Br₂]` breaking across lines on a phone
without changing its text (`__tests__/keep-formulas-whole.test.tsx`); and part 1's feedback no
longer shows literal `**Hugtak:**` (`__tests__/level1-feedback.test.tsx`).

**Demos.** The catalyst energy diagram keeps both peaks inside the plot across its Ea range, keeps
the catalysed Ea below the uncatalysed one, and names every slider (`__tests__/demos.test.tsx`).
The collision demo's `Árekstrar á sekúndu` counter changes every run, so it carries `data-live` and
`scripts/desktop-compare.mjs` masks it; a new animated readout needs the same mark.
The collision demo keeps its particles between renders and shows the AB a reaction makes; see
_The collision demo_ below.

**The language switcher was stripped on 2026-09-19.** The game had no `t()` call and no `i18n.ts`
is left; `switcher-earns-its-place.test.ts` lists it among the stripped games and fails if the
switcher returns. All text is hardcoded Icelandic.

**Phones.** `__tests__/phone-scroll.test.tsx` holds the shared reveal and focus rules: a screen
swap opens at the top with the section's name focused, focus goes to the verdict after `Athuga`,
the row after a check ignores a press within 400 ms, opening a hint focuses the hint, and
`Reyna aftur` focuses the control again.

## One interface (2026-12-22)

The game was moved onto `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`.

- **Menu** (`App.tsx`): shared `MenuCard`s (Nærmynd amber, the three parts in the position colours,
  the two practices as `Æfing` cards that show their best counts), then `Lykilformúlur`, `Af hverju
hvarfhraði?`, the course line and the reset, through shared `MenuProgress`. The teaching box
  that stood on the menu is part 1's teach screen.
- **Section screens** open with `SectionBar` and carry no game header. A teach screen ends in
  `Byrja`.
- **The practice loop** is `usePracticeRun` + `PracticeActions` + `FeedbackPanel` in all three
  levels and in Heildun. A wrong first try says what is wrong and keeps the answer back: the
  chosen option's own reason (parts 1 and 3, `choiceReason` from `@shared/components`), which
  part to look at again and the hint (part 2, with marks but no values), the slip or the formula
  (Heildun). A second wrong try prints `Rétt svar: …`, the concept or the rate law, and offers no
  third. `__tests__/second-try.test.tsx` and `__tests__/heildun-screen.test.tsx` hold it.
- **Options** are the shared `OptionList` (`packages/shared/components/Practice`): a radio group,
  the chosen one orange, no letters and no colour marks on the options. `Reyna aftur` clears the choice; in part 2 and for a typed answer it keeps what was
  entered, to be corrected.
- **Heildun** picks a choice and then checks it with `Athuga`, like a typed answer; it used to
  commit on the click.
- **Nærmynd** follows the pattern Gaslögmál's set the same day: the bar says `Nærmynd` with the
  step as its position, the topic (`Helmingunartími`) is the heading under it, the step chips are
  neutral grey, and the row is a grey `Fyrra skref` and the orange `Áfram`, with `Til baka í
valmynd` on the last step. `__tests__/naermynd-screen.test.tsx`.
- **Laptop.** parts 2 and 3 set the data or mechanism beside the controls from `lg`, and Nærmynd
  sets the flasks beside the step's text and `Áfram` (`useIsWide`). Measured in Chromium at
  1366 by 657 and 1440 by 789: every verdict and action row is on screen, and only part 1's
  second wrong verdict, the longest, scrolls the question's title off.
- **Two titles gave the answer away** and were renamed: part 2's `Núllta stigs hvörf` is
  `Mettað ensím` and `Annars stigs hvörf` is `Niðurbrot NO₂`. The sentence about saturated
  enzymes moved from the description to the explanation.

## Layout

```
src/App.tsx                            menu, progress (localStorage key kinetics-progress)
src/main.tsx, src/styles.css
src/components/Level1.tsx              part 1: teach screen, questions, MISCONCEPTIONS, the demos
src/components/MaxwellBoltzmann.tsx    part 1 energy distribution and fraction above Ea
src/components/CollisionDemo.tsx       part 1 particle simulation (shared ParticleSimulation)
src/components/CatalystEffectDemo.tsx  part 1 energy diagram with and without a catalyst
src/components/Level2.tsx              part 2: teach screen, order buttons, k field
src/components/ConcentrationTimeGraph.tsx  Heildun's [A] against t for orders 0, 1, 2
src/components/Level3.tsx              part 3: teach screen, mechanisms, shuffled options
src/components/HeildunScreen.tsx       the two practices: teach screens, items, slips, working
src/components/NaermyndScreen.tsx      Nærmynd: the opening card and the five steps
src/components/HalvingViews.tsx        Its drawings: the card's three glasses, the scenes' two
src/components/Hradabekkur.tsx         Hraðatilraunin: the class lab's screen
src/components/HradabekkurViews.tsx    its glass over the cross, the two glasses on its predictions,
                                       clock and small tables
src/data/hradabekkur.ts                its five times, items, predictions, grading
src/data/level1-questions.ts           6 questions
src/data/level2-questions.ts           6 tables, rateConstantOf, rateConstantMatches
src/data/level3-questions.ts           8 mechanisms
src/utils/format.ts                    formatSignificant, formatPercent, formatFactor
src/utils/keep-formulas-whole.tsx      no-wrap spans for bracketed rate laws
src/__tests__/                         option-order, rate-constants, mechanisms, half-life,
                                       hint-cost, right-count, second-try, app-complete, screen-text,
                                       format, keep-formulas-whole, level1-feedback, demos,
                                       phone-scroll, heildun-screen, naermynd-screen,
                                       hradabekkur, hradabekkur-screen, hradabekkur-host;
                                       playthrough.tsx and next-guard-clock.ts are helpers
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/kinetics`): the render tests need the root config's DOM
environment.

## Nærmynd (2026-11-15)

The amber card before Heildað hraðalögmál, marked `Ítarefni`, opens a particle view of half-life, built on the template in
`docs/particle-view-template.md`. Nothing in it is graded or stored.

- **Two glasses side by side**, shaded drawings since 2026-12-26 (`docs/drawing-style.md`,
  `components/HalvingViews.tsx`). The first is the book's decomposition of H₂O₂ (ch12/m68791):
  1,000 M, halving every 6,00 klst., so 32 → 16 → 8 → 4 particles. The second is a zero-order
  reaction made up for the comparison, with the same start and the same first half-life, and the
  screen says so (`Efnið A er ekki til: það er ímyndað, til samanburðar.`): the two agree at 6 klst. and the zero-order flask is empty at 12.
- `engine/rate-laws.ts` holds the integrated rate laws and the half-life formulas.
  `ConcentrationTimeGraph.tsx` draws from them too, so the graph and the flasks cannot compute
  different answers. `engine/naermynd.ts` turns them into counts on a fixed
  scale (one particle per 1/32 of the start), rounded.
- Each particle has a fixed place and a fixed turn to react, so a time always draws the same
  picture. The caption under each flask gives the half-life from what is left: fixed at first
  order, shrinking at zero order.
- Scenes are data in `data/naermynd-steps.tsx`. The misconception it targets is that the second
  half takes as long as the first and then the reaction is over.
- **It opens on one prediction (2026-12-23),** as Millisameindakraftar's does: half of the H₂O₂ is
  left after 6,0 klst., so how much after another 6,0? The options are nothing, an eighth and a
  quarter; the outcome is the first-order flask at one and at two half-lives, 16 and 8 of 32. It
  is the shared `PredictionStep`, asked on every opening, never stored and never counted.
  `PREDICTION` in `data/naermynd-steps.tsx`; its numbers are `firstOrderAt`'s.
- **The card carries a picture (2026-12-26),** after Siggi found it "just plain text": three
  glasses on a line of time, with 32 molecules, 16, and a question mark that opens on 16 and fades
  to 8 once the prediction is in. It is the model for the other introduction cards.

- **On a laptop each scene fills the screen and stays put (2026-12-24).** Siggi found pH Títrun's
  Nærmynd needing a scroll on his laptop, with the page jumping on `Áfram`. This view showed its
  flasks whole at 1366 by 657, but `Áfram` stood up to 88 px higher or lower from one step to the
  next, with the length of the step's text.
  It follows the pattern the Year 3 views took that day: the two columns are one grid marked
  `data-scene`, at least as tall as the screen (`min-h-[min(calc(100dvh-1.5rem),40rem)]`), with
  the step row at its foot (`mt-auto`). The scene is brought to the top of the screen as the
  prediction is left and again on each step (`revealTop` with `always`, in `NaermyndScreen.tsx`),
  so the bar, the heading and the step chips scroll off above it and focus goes to the step's
  heading. The card is `max-w-6xl` on a laptop. A phone is unchanged.
  `__tests__/naermynd-laptop.test.tsx` holds the structure and `e2e/naermynd-laptop.spec.ts`
  measures the fit in a browser at 1366 by 657 and 1280 by 593, as for the Year 3 views.
  Measured in Chromium from 1024 by 600 to 1920 by 969, in the default font and in CI's: every
  scene whole on screen, the page still and `Áfram` at one place on all five steps.

## Arrheniusarjafnan and Heildað hraðalögmál (2026-11-15, parted 2026-12-30)

Two practices on one screen, `HeildunScreen` with a `part` (year-2 audit, Phase 3). Neither is a
level: they do not count toward the three. They were one practice of ten items until Siggi ruled
that Brown's 14.4 is beyond the course, while the activation energy is taught.

- **Arrheniusarjafnan** (book ch. 12.5, m68793): the two-point equation on its teach screen, then
  three items. Progress in `arrheniusCorrect` and `arrheniusTotal`.
- **Heildað hraðalögmál** (ch. 12.4, m68791), marked `Ítarefni`: the three integrated laws, which
  plot is straight and the half-lives, and a panel to move [A]₀ at each order (only at first order
  does the half-life stay put), then seven items. It keeps the old progress fields, so a count out
  of ten from before stands on its card until the next run replaces it (`bestCorrect`).

`extras-marked.test.tsx` holds the marks. Nothing links here from the elective EFNA3RL05, so no
address takes the mark off.

- **The numbers are the book's**: cyclobutane, butadiene, H₂O₂, cyclopropane, N₂O₅, HI and
  acetaldehyde, each item citing its example or exercise. The data says which formula answers
  it; the key comes from `engine/rate-laws.ts` (`timeToLeave`, `kFromHalfLife`,
  `activationEnergy`, beside the laws the graph and Nærmynd already share). `heildun.test.ts`
  holds every key to the answer the book prints where it prints one.
- **Grading.** Within 1 %, or 3 % for an activation energy so the book's two-figure answers
  pass (it gives HI's Ea as 1,8 × 10⁵ J/mól from the same two points that give 185 kJ/mól).
  Every graded number refuses 0, its negative, double and half. A wrong number is diagnosed
  where it can be: 80 % taken as what is left, the first-order formula on a second-order
  reaction, Ea in J or with log for ln.
- Terms are the book's: `heildaða hraðalögmálið`, `helmingunartími`, `virkjunarorka`,
  `hraðafasti`, `Arrheniusarjafnan`, which part 1 now writes too (it said `Arrhenius jafnan`).
- **Molecularity** (the rate law of an elementary step) is the one ch. 12 gap the plan listed that
  this does not cover. It is queued as a small follow-up.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`components/BladScreen.tsx`, `data/bladaverkefni.ts`): a rate law and k
with its unit, an energy profile to draw, and a reason in words. The class's tests ask for all three
and no other section can mark them. The student opens the model answer, ticks what the paper shows
and ends on `Lokið` with a list of what was not ticked. Nothing is graded, counted or saved past the
run. The numbers are the game's own, never a test's. This was the sample Siggi
judged before the other games of the two courses got theirs.

## Orkurit með mörgum skrefum (2026-12-30)

A practice after part 3 (`components/OrkuritScreen.tsx`, on the shared `Sections` parts), since the
weekly plan and the class work ask for energy profiles of reactions in several steps and part 1's
demo draws one hump. One teaching page and eight items: how many steps, where the milliefni is,
where the virkjaður komplex is, the slow step, its Ea, ΔH with its sign, what a catalyst saves, and
the curve that fits a description. Progress in `orkuritCorrect` and `orkuritTotal`.

- **A profile is the energies of its turning points** (`data/orkurit.ts`), and steps, Ea, the slow
  step and ΔH are worked out from them. The numbers are the game's own. `orkurit.test.tsx` holds
  every profile to one slow step whose top is also the highest, so that both ways of choosing it
  agree.
- **A first wrong verdict names the kind of slip**, never the place or the number.

## Hraðatilraunin (2026-12-23)

The last card on the menu, marked `Tilraun`, is the class lab Tilraun 2, _Hraði efnahvarfa_
(EFNA2EH05), as a bench built on `docs/game-ux-standard.md`: thiosulfate and saltsýra are poured
together over a cross, the time until the cross is gone is taken, and the five lines of the
worksheet's table give the hraðalögmál and k. It is not a level: never marked done, counted toward
nothing, and the menu shows only its best run (`hradabekkurCorrect`, `hradabekkurTotal`).

- **The Mæliblað is the worksheet's table**: `[S₂O₃²⁻]`, `Lausn nr.`, `[H⁺]`, `Lausn nr.`,
  `Tími (s)`, `1/t (s⁻¹)` and `k`, five lines and a `Meðaltal` row. Concentrations and solution
  numbers are given, as on the paper. The student times lines 1, 3 and 5; lines 2 and 4 come from
  the two predictions; the cells fill as the items are answered.
- **Seven graded items and two predictions** (`BENCH_ITEMS`, `PREDICTIONS` in
  `data/hradabekkur.ts`): 1/t for line 1; a prediction for doubled thiosulfate; the order in
  S₂O₃²⁻ from lines 1, 2 and 3; which lines show the effect of H⁺; a prediction for doubled acid;
  the order in H⁺ from lines 2, 4 and 5; the hraðalögmál; k for line 2; the mean of the five k.
  The practice loop is the shared one (`usePracticeRun`, `PracticeActions`): a second try, the
  worked answer after a second miss, `N af 7 rétt`. A prediction is never counted.
- **Both predictions have a picture since 2026-12-26** (`TwoRunsPicture`, `docs/drawing-style.md`):
  the line already timed and the line asked about, each a glass on its cross seen from above, with
  its ions as balls, one for every 0,0125 M. The second glass's time is a question mark until the
  student has said.
- **Only the five times are stored** (138, 71, 34, 68 and 66 s, invented: REVIEW-QUEUE C39).
  1/t, the ratios, the orders, k and the mean are derived, so the law the bench reports is the law
  its own readings give: `hraði = k[S₂O₃²⁻]`, k = 0,146 M⁻¹s⁻¹. `hradabekkur.test.ts` recomputes
  every answer, holds each tolerance between what rounding moves an answer and the nearest wrong
  method, and checks that every typed item rejects 0, double, half and `NaN`.
- **k uses the concentration in the table**, the bottle's, as the worksheet's table has it, and 1/t
  stands for the rate, so its unit prints as M⁻¹s⁻¹ and the screen says why. Siggi kept all three as
  built on 2026-12-23 (H⁺ at order zero too), with one line added where k is worked out
  (`HALVED_NOTE`): equal portions are mixed, so the glass holds half of each concentration.
- **A first wrong verdict never gives the answer.** A typed item gets the slip it shows (the time
  itself, a minute's worth, the product, the wrong line, too few figures); a choice gets what is
  wrong with that choice (the shared `choiceReason`, on the shared `OptionList`).
- **An entry that is no answer uses no try.** An empty field, text that is not a number (`1/138`)
  or a value that is not above zero is asked for again in a line under the field (the shared
  `EntryAlert`), as the standard says. The judges return `invalid` for these and the screen leaves
  the run alone. A real slip, the time itself or too few figures, is a try.
- **The clock runs 15 ms to the second**, so line 1 takes about two seconds, and the screen says
  the clock is faster than the classroom's. The cross clouds by one CSS transition and carries
  `data-live`. With reduced motion the reading comes at once. The timer is cleared on unmount.
- **Once a line of an order question is timed, the table of its three lines replaces the glass
  and the clock**, and the two order explanations say only what to read off that table. With the
  glass kept, the question was 61 px too tall for a 375 by 548 phone and its verdict ended below
  a 1366 by 768 laptop screen.
- **It opens at the top of the page at every width**, like every screen of the game: its card
  is last on a menu taller than a laptop screen.
- The worksheet's first half, making the six solutions (grams of Na₂S₂O₃, the dilutions), is not
  on the bench. Its words `hraðajafna` and `k-fasti` are the governed `hraðalögmál` and
  `hraðafasti` here.

Files: `components/Hradabekkur.tsx` (the screen), `components/HradabekkurViews.tsx` (the glass
over the cross, the clock, the small tables), `data/hradabekkur.ts`, and the tests
`hradabekkur.test.ts` (data and grading), `hradabekkur-screen.test.tsx` (the screen played through)
and `hradabekkur-host.test.tsx` (the card and the section in `App.tsx`). Its phone paths and loops
are the `Hraðatilraunin` block in `e2e/mobile-game-screens.ts`.

## Open

Nothing that is a defect. The questions waiting on Siggi are in REVIEW-QUEUE C35.

## The energy panel's tail (2026-12-24)

Mobile-pass decision 80, ruled (b) by Siggi on 2026-12-24 (PR #288). At real scale the
share of molecules above Ea runs from about 2 % (500 K, Ea = 20) down to 10⁻¹⁴ % (250 K, Ea = 80),
so the green shading under the curve was a sliver at the hottest setting and nothing at the rest.

- **`MaxwellBoltzmann.tsx` draws an inset of the tail**, from Ea to Ea + 12 kJ/mól
  (`INSET_SPAN`). Its left edge stands on the Ea line, a green mark under the energy axis shows
  the stretch it covers, and a dashed line joins the two. Only the height is magnified, by a
  whole power of ten (`tailPower`: the largest that keeps the curve inside the frame), and the
  frame says which, `× 10⁴`. The sentence under the readout says the same in words, and so does
  the drawing's `aria-label`.
- **The inset is the panel's own curve.** It calls the same `maxwellBoltzmann` as the main plot
  and uses the main plot's scale times the power of ten; `demos.test.tsx` holds a point of the
  inset, divided by the magnification, to the main curve's point at the same energy, and holds
  the curve inside the frame at 42 settings of the two sliders.
- **`CatalystEffectDemo.tsx` follows part 1's two sliders.** It used to copy the temperature and
  Ea once, on mount, and carry sliders of its own, so the screen had two temperature sliders that
  disagreed. It keeps one, `Virkjunarorka með hvata`, and a line that says where the other two values come
  from.
- **Only one share is on screen (2026-12-26).** The energy panel prints the share of molecules above
  Ea, the area under the curve: `% sameinda hafa næga orku (E ≥ Ea)`. The catalyst demo used to print
  `e^(−Ea/RT)` too, a few times smaller at the same setting, under nearly the same words. It now
  prints only the ratio of the two rates: `Með hvatanum er hvarfið um N sinnum hraðara við T K.`
- Nothing here moves on every frame, so nothing new is marked `data-live`.

## The clarity review (2026-12-26)

Every screen read as a student does who has met only what comes before it (the five questions in
`docs/game-ux-standard.md`). What to keep when touching the game:

- **Every symbol is explained on the teaching page before it is asked about:** Δ, [ ] and t in part 1,
  `upphafshraði` in part 2, ⇌ and K in part 3, `[A]₀`, `t½`, ln, A and R in Heildun.
- **The rate from a species** (`−Δ[hvarfefni]/Δt = Δ[myndefni]/Δt`) holds when the coefficients are 1, and
  the page says so, since Nærmynd opens on 2H₂O₂ → 2H₂O + O₂.
- **Part 2 asks about the substances in its own equation.** Each table carries them
  (`substances` and `equation` in `data/level2-questions.ts`), and `rate-constants.test.tsx` checks that
  the two agree. The rows are still called `Stig í [X]:`, wording Siggi confirmed (C3).
- **`OrderTable`** is the one place that says what doubling and tripling a concentration does at each
  order; the teaching page and the method box draw the same table.
- **The graph of concentration against time stands in Heildað hraðalögmál** (Siggi, 2026-12-26, decision
  card "Move it"). It stood under part 2's puzzles, where nothing had said what a half-life is. It is
  now the picture of the page's one exploration, `Kannaðu sjálf/ur: helmingunartíminn`, beside its
  order buttons and sliders, so there is one set of controls and not two.
- **Its axes stand still** (0 to 2 M, 0 to 60 s), so a curve moves when a slider does. They used to follow
  the sliders, and the curve then stayed where it was while the numbers on the axes changed.
- **It draws all three curves at all times,** the chosen one bold, with a point where a half and a
  quarter are left. The switch for the half-life only took two thin lines away, and the other two
  curves used to come once an answer was printed, which nothing explained.
- **The catalyst demo's `Sýna hreyfingu` is gone.** It moved a dot along the curve and said nothing.
- **Colour.** In part 3 only the slow step stands out, with a dark border, since that is what the
  level asks about; red, green and yellow steps looked like verdicts. The three order curves are told
  apart by colour and mean nothing else.
- **A worked line can be followed on a calculator:** kt is printed exactly, a value in standard form
  stands in brackets when something is divided by it, and Ea is printed in J/mól before kJ/mól.
- **In Hraðatilraunin** the first item gives the reaction and says why the cross goes, and the item on k
  says why 1/t may stand for the rate and where its unit comes from. The concentrations are still
  the table's, as on the worksheet (Siggi, 2026-12-23).

## The collision demo (2026-12-24)

Two older faults in `Árekstrarhermun`, found while reading the laptop comparison of the change
above and fixed with it (PR #288). Neither came from that change.

- **The particles started over about once a second.** `CollisionDemo.tsx` writes its particle
  list in the JSX, so every render hands the shared `ParticleSimulation` a new array, and the
  simulation spawned all thirty again whenever the array was a new one. The demo renders once a
  second for `Árekstrar á sekúndu`, and at every render of part 1. The simulation now compares the list
  by what it says (`particlesKey` in `ParticleSimulation.tsx`), so a render leaves the particles
  where they are. A new temperature or a new width still starts them over, as before.
- **A reaction made two particles vanish.** `reaction.products` was never read: A and B were
  removed and nothing was added, so the `AB` of the legend never appeared and the box slowly
  emptied. `reactionProducts` (`ParticleSimulation/reaction.ts`) puts the product where the pair
  met, with the pair's momentum; with two products each takes a reactant's place.
- **`Hvörf` is the number of AB on screen**, read through `onParticleCountChange`. It was a tally
  kept beside the simulation, which went on counting product that a restart had taken away.
- Tests: `packages/shared/components/__tests__/particle-simulation.test.tsx` counts the random
  draws of a spawn across renders (it fails against the old simulation, 270 draws for 90) and
  holds `reactionProducts`; `__tests__/collision-demo.test.tsx` holds the reaction the demo poses
  and where `Hvörf` comes from.
- **Why the laptop comparison showed it.** `scripts/desktop-compare.mjs` seeds one random stream,
  which the demo and the shuffle of part 1's options share. The restart drew 90 numbers about
  every second, so the order of the options depended on timing, and `part 1 — niðurstaða` read
  `1 af 6 rétt` in one run and `2 af 6 rétt` in the next. The demo now draws only when a
  collision has enough energy.
- The shared hook `useParticleSimulation` is used by no app and was left alone.

**The scale was drawn again on 2026-12-25** (Siggi, decision card "Make all ten"; PR #319). A
collision reacted when the pair's energy, in the simulation's units, reached the number on the Ea
slider itself, so `Hvörf` stayed at 0 unless a student pushed both sliders to the corner.
`utils/collision-scale.ts` now holds the two numbers that decide it: how many simulation units one
kJ/mól is (`ENERGY_PER_KJ`) and the share of collisions turned the right way (`RIGHTLY_TURNED`). Its
comment has the measured table; in the first minute on a laptop, a mean of 40 runs:

| T     | Ea = 20 | 40  | 60  | 80  |
| ----- | ------- | --- | --- | --- |
| 250 K | 8,8     | 0,8 | 0,0 | 0,0 |
| 350 K | 11,3    | 4,8 | 0,7 | 0,0 |
| 500 K | 12,9    | 9,3 | 4,3 | 1,2 |

- **It is a picture and not a calculation**, and the demo says so on screen
  (`COLLISION_SCALE_NOTE`): in a gas at 350 K a far smaller share of collisions reacts, which the
  energy panel beside it prints.
- **The box keeps its temperature.** A reaction is a merge of two particles into one, which takes
  energy out of the box, so the gas cooled and the reactions stopped. `holdTemperature` in the
  shared `ParticleSimulation/reaction.ts` gives it back to the particles that are left.
- **A new Ea starts the demo over**, so the count belongs to the setting on screen.
- `__tests__/collision-scale.test.tsx` plays the real component with seeded draws and holds the
  order: more when it is hotter, fewer with a higher Ea, a few at the starting setting.

**Fixed 2026-11-15** (year-2 audit, Phase 0). Part 1 said a collision must have the energy to
`rjúfa tengsl`; a bond is `tengi`. Part 2's bromate challenge holds [H⁺] fixed, and its
explanation now says the reaction is second order in H⁺, so the k worked from the table is
k[H⁺]². Part 2's order buttons carry `aria-pressed`. `audit-2026-11-15.test.ts` holds all three.
The new wording was drafted by Claude. The rate tables' mixed figures (P2 in the plan) are still
open.

**Closed.** The part 3 option order (2026-08-26), the hint penalty, the running score (decision 1
(b)), the k field (decision 82), the terminology of decision 81, and the closing screen, all above.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **The demos under part 1's questions stated three answers, and their captions now wait for
  the verdict** (found 2026-12-24; ruled by Siggi the same day, decision card "Make all
  eleven"). `Gagnvirk hermun` is on screen while the question is open, and its captions said
  what the right option says on question 3 (`MaxwellBoltzmann.tsx`: more molecules with enough
  energy when it is hotter), question 4 (`CatalystEffectDemo.tsx`: a catalyst lowers Ea by
  another path, and by how many kJ/mól, with the list `Mikilvægt að vita`) and question 6
  (`CollisionDemo.tsx`: enough energy and the right orientation). `CAPTIONS_STATE_ANSWER` in
  `Level1.tsx` names the demo held back on each of the three, each demo takes `captions`, and
  the sentences come back with the last verdict, a second try included. The pictures, sliders
  and readouts stay, and the other demos keep their captions. `level1-hints.test.tsx` holds it.
  **On question 4 the whole demo waits since 2026-12-25** (Siggi, "Make all ten"; PR #319): its
  diagram draws a lower Ea with the catalyst, which answers the question with no caption at all.
  A card with the demo's heading says that it opens after the answer (`CATALYST_DEMO_WAITS`), and
  `CatalystEffectDemo` no longer takes `captions`.
- **Part 2's `Reikna k` opens `Þú veist nú stig efnahvarfsins`**, though the student still picks
  the orders from the table.

- **Part 1 shows one hint tier of four** (`shownHint`, above); the other three are never
  rendered.
- **Unused question types:** `KineticsChallenge` allows `'slider'` and `'ordering'` with
  `sliderConfig` and `orderItems`; every question is `'multiple_choice'` and no component reads
  the other two.
- **`compareTemperature`** on `MaxwellBoltzmann` is passed by nothing.
- **Most of `styles.css` is dead.** Its custom classes (`rate-graph`, `graph-line`,
  `energy-profile`, `molecule`, `rate-law-builder`, `order-button`, `mechanism-step`, `catalyst`,
  `intermediate`, `animate-fade-in`, `animate-draw` and the rest) appear in no component; only its
  `animate-pulse` rule is reached, and that redefines Tailwind's utility of the same name.
