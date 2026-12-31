# Oxun og afoxun

Fifth of the eight Year 2 games, between Rafeindabygging and Lewis-myndir, in the order the
course teaches them (`App.tsx`, the `Námsleiðin` line; PR 216). The game teaches oxidation numbers, how to tell what is oxidised and reduced in a reaction
and which species is the oxidising or reducing agent, and how to balance a redox equation by the
half-reaction method. Its part 3 is one of the platform's gold-standard levels (`CLAUDE.md`): the
half-reactions are scaffolded one step at a time.

## Structure

The game follows `docs/game-ux-standard.md` since 2026-12-22: a menu of cards, section screens that
open with a `SectionBar`, and the shared result screen. Six cards, none gated (Siggi's ruling,
2026-08-29): Nærmynd, three numbered parts, the class lab Málmatilraunin, and Kerspenna last, since
it is an Ítarefni (the order is Siggi's, 2026-12-28). The menu names the parts from each file's
`LEVELn_TITLE`.

**Icelandic only since 2026-12-24** (Siggi: the switcher and the English and Polish text are
removed from the nine games that had them). `LanguageSwitcher`, `useGameI18n` and `src/i18n.ts`
are gone; the text the game read through `t()` stands in `App.tsx`, `Level1.tsx` and `Level2.tsx`
as the `is` block had it, not as the shorter fallbacks beside the calls (`Frumefni hafa
oxunartölu 0`, where the fallback said `Frumefni = 0`). A student who once chose English or
Polish still has `kvenno-language` saved; nothing reads it here, and `icelandic-only.test.tsx`
holds the menu and part 1 to Icelandic with each value in it. The game is in `STRIPPED` in
`packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts`.

| Card                                   | What it asks                                                                                          |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `Nærmynd`                              | Five steps of zinc in copper(II) sulfate. Nothing graded.                                             |
| `1. Oxunartölur`                       | Two teaching pages, then the oxidation number of one element in 10 formulas, NaCl to Cr₂O₇²⁻          |
| `2. Greina redox-hvörf`                | A teaching page, then 8 reactions × 4 two-option questions (oxast, afoxast, oxarinn, afoxarinn) = 32  |
| `3. Stilla redox-jöfnur`               | A teaching page, then 6 problems × 4 steps = 24: both species, each half's electrons, the multipliers |
| `Málmatilraunin` (`Tilraun`)           | The class lab Tilraun 3 at a bench: a salt solution made up, then metals in salts and in saltsýra     |
| `Jöfnur í súrri lausn` (`Ítarefni`)    | A half to balance by trying, a worked example, then 3 equations × 5 steps = 15                        |
| `Jöfnur í basískri lausn` (`Ítarefni`) | What OH⁻ does to H⁺, a worked example, then 3 equations × 5 steps = 15                                |
| `Kerspenna` (`Ítarefni`)               | Three teaching pages, then ten items on cell potentials, ΔG° and half-reactions in acid               |

Every practice runs on `usePracticeRun` and `PracticeActions`, ends on `ResultScreen`, and records
its best count as the result opens. What a verdict says under `Rangt` is worked out from the answer
given, in `utils/slips.ts`; `slips.test.ts` holds every such sentence to be true and not the
answer.

- **Part 1** reads a `type="number"` field through `parseWholeNumber` (`utils/answers.ts`), which
  accepts a whole number, signed or not, and rejects `-1.5` (a `parseInt` used to round it to -1).
  A wrong first try gets `Reyna aftur` and `Næsta`, and the verdict shows the sum the answer makes
  beside the sum it has to make (`sumSlip`): `Með Cl = +99 er summan (+1) + (+99) = +100, en hún á
að vera 0.` The number stays in the field. A right second try counts; a second wrong one prints
  `Rétt svar: −1` and the sum. Each problem's `terms` and `charge` are data
  (`data/oxidation-numbers.ts`), and a test derives every stored answer from them.
- **Part 2** shuffles the two options per question and grades by the option's text. An option is
  picked and then checked with `Athuga`. With two options there is no second try: a wrong pick
  prints `Rétt svar: …` and the reason at once. The reason for one question never says the next
  question's answer (`reactionReason`). Under the questions stand the four words
  the level asks about (`Lykilhugtök`) and nothing else since 2026-12-26.
- **Part 3** is one counted run of 24 steps, each with one second try. Its identify step is two
  `type="text"` fields read by `matchesSpecies`, which accepts the species as printed (`Cu²⁺`), as
  a phone types it (`Cu2+`) or as the bare symbol, and rejects another charge or the product. The
  electron counts and multipliers are `type="number"` with `inputMode="numeric"`, read by
  `parseWholeNumber`; a count that is not a whole number is asked for again in an alert line and
  uses no try. A first wrong try says which of the two species to look at again
  (`identifySlip`), the charge each side of the half-reaction then carries (`electronSlip`) or the
  electrons each half then moves (`multiplierSlip`). The balanced equation comes under the last
  verdict of step 4, right or wrong, where it used to be a fifth screen.
- **Problem order is fixed in all three levels, deliberately** (exam-style stability; `CLAUDE.md`,
  "Remaining deferred"). Only part 2's option order is shuffled, and Kerspenna's four-option items.
- No running score anywhere (mobile-pass decision 1 (b)); a hint never changes a count (decision
  2 (b)), except a hint that states the answer (below). The menu shows `N af M rétt` per level and
  for Kerspenna, the best run, or `Lokið` for a level finished under the old points format.
  Progress is kept under the localStorage key `redox-reactions-progress`. There is no closing
  screen: the menu, with `3 af 3 hlutum lokið` and its reset, is where a finished game ends.

## What matters before touching it

**Kerspenna and part 3 are extras** (Siggi, 2026-12-23 and 2026-12-31). EFNA2EH05 gives oxidation and
reduction one week, and the class's handout leaves cells and cell potentials for later, so the
Kerspenna card carries the shared mark `Ítarefni` (`extra` on `MenuCard`). It stays and counts as
before. Part 3 carries the mark since 2026-12-31, when Siggi said that balancing redox equations is
in EFNA3RL05; until then the ruling of 23 December held it taught, since the handout's exercise 5
asks for half-reactions. Balancing with H₂O and H⁺ in acid
stayed inside Kerspenna until 2026-12-28; the two practices on whole equations carry the mark too,
since they were made for EFNA3RL05. `extras-marked.test.tsx` holds the mark to those four cards,
and to none of them where the elective's list opened the game.

**Nothing on screen answers a question before it is asked.**

- **Part 2's diagram labelled the answer** (`↑ OXAST` on the species before the first question). The
  two halves are coloured and named only with the second answer, and no electron crosses before that,
  since its direction is the verdict too. `level2-verdict.test.tsx` and `right-count.test.tsx`.
- **Part 2's option order:** the oxidised species came first in six of eight reactions, so the left
  button answered `Hvað oxast?` three times in four. `level2-verdict.test.tsx`.
- **Part 3's placeholder** is `t.d. Na`, which is not the answer to any problem.
  `level3-play.test.tsx`.

**Part 3 can be answered from a phone keyboard.** The identify step once wanted the species in the
form the grader expected; `matchesSpecies` now reads superscripts, subscripts, a caret, a
typographic minus and stray spaces. `answers.test.ts` checks every part 3 species in all forms, and
`level3-play.test.tsx` plays all six problems through the real buttons, including in plain ASCII,
and marks `2,5` electrons wrong where the answer is 2.

**The galvanic cell (`ElectrochemicalCell.tsx`)** is the picture on Kerspenna's first page.

- **Its half-equations come from the engine** (`cellHalves` in `engine/kerspenna.ts`), with the
  electrons matched, so silver reads `2Ag⁺ + 2e⁻ → 2Ag`. An older version hardcoded the electrons
  and got two cells wrong. The voltage is the difference of the book's own E°, rounded once: iron
  and copper make 0,78 V. `cell-readout.test.tsx`.
- **It plays once and stops at its end** (`Spila`, `Stöðva`): the metal at the anóða gives an ion, the
  electrons cross by the wire, an ion is taken up at the katóða. The same three steps stand in words
  beside it and light up in turn. With reduced motion the button goes straight to the end.
- **Its electrons stay in the metal** (`electronAt`): up the anode, along the wire and down into the
  cathode, never through the salt bridge. Each carries a minus sign, since Cu²⁺ is blue too.
- **Terminology:** `galvaníker` (Siggi's ruling, 2026-11-15, replacing `galvaníhlað`) and `anóða` /
  `katóða` with both accents. Platform rows in `governed-terms.test.ts` hold them, and the game's
  `icelandic-text.test.ts` bans English cell names.
- **The `<svg>` carries `data-live`**, so `scripts/desktop-compare.mjs` masks it. Its labels grow in
  viewBox units and stay at least 12 px when the picture shrinks on a phone. `phone-play.test.tsx`.

**Terminology and wording.**

- **`stilla`, not the verb `jafna`** (Siggi's ruling, 2026-08-26). The sweep reached this game as
  well as the Y1 game it was named for, because the same verb balanced half-reactions, atoms,
  oxygen, hydrogen and charge here.
- **`redox-hvarf` is acceptable beside `oxunar-afoxunarhvarf`, always hyphenated** (decision 83,
  2026-10-01); a `governed-terms.test.ts` row bans the solid and open forms.
- **One name per level everywhere** (decision 84, 2026-10-23): `2. Greina redox-hvörf` and
  `3. Stilla redox-jöfnur` on the menu card, the level's bar and its result.
  `icelandic-text.test.ts`.
- **Part 1 asks `í þessu efnasambandi?`, and `í þessari jón?` for Cr₂O₇²⁻** (decision 85), not
  `sameind` of all ten. The ion is read off the charge suffix in its id.
  `level1-question-noun.test.tsx`.
- **Decisions 86 and 87:** part 3's teaching page says `minnsta sameiginlega margfeldi` where an
  English acronym and a non-word stood, and part 1's related-concept chip is `Rafeindaflutningur`,
  replacing a non-word. `icelandic-text.test.ts` holds both among the 27 forms it bans, most from the
  2026-09-23 pass (`hálfhvarf`, `rafeindaflutningur`, `Bæði hálfhvörfin`, `Ímynduð hleðsla`, …),
  and checks the header title matches the tab and the hub card, since `gameTitle` comes from
  `t('menu.title')` where `game-titles-agree.test.ts` cannot see it.
- **Flattened Icelandic in `t()` fallbacks (fixed 2026-09-22).** Five fallbacks had lost their
  accents, and the game shipped one button label both with and without them.
  `packages/shared/i18n/__tests__/no-flattened-icelandic.test.ts` now covers game source.
- **The dichromate ion stays** (part 1's last item, the oxidation number of Cr in Cr₂O₇²⁻). Siggi
  removed K₂Cr₂O₇ from `1-ar/lausnir` on 2026-08-26 because a student was told to weigh it out;
  here it is a paper exercise, and was kept deliberately.

**Counts and focus.** `playthrough.tsx` plays any section through its real buttons with a pick per
item: right, wrong, right on the second try, or wrong twice. `second-try.test.tsx` holds what each
of those shows and counts in all four practices. `right-count.test.tsx` plays each level with some
answers wrong and every hint open and checks the count, part 3's four steps per problem included.
`app-complete.test.tsx` holds the menu after each section: the best count on its card, the three
levels counted in `N af 3 hlutum lokið`, the reset asked twice, and no closing screen.
`focus-and-guard.test.tsx` holds focus moving to the verdict after an answer, back to the field on
`Reyna aftur`, on to the new question on `Næsta`, and every button that appears with the verdict
ignoring a press within 400 ms (`useArmedAfter`).

## Layout

```
src/App.tsx                              menu of cards, level routing, progress, reset
src/components/Level1.tsx                part 1: two teaching pages and the practice
src/components/Level2.tsx                part 2: teaching page and the practice
src/components/Level3.tsx                part 3: teaching page and the four-step balancer
src/components/HeildarjafnaScreen.tsx    whole equations: the page to try things on, the example
src/components/HeildarjafnaPractice.tsx  whole equations: the five steps
src/components/TermSteppers.tsx, CountTable.tsx  the steppers of an equation; atoms and charge counted
src/components/KerspennaScreen.tsx       Kerspenna: its pages, and the practice
src/components/KerspennaPages.tsx        the three teaching pages, Kanna on the second
src/components/NaermyndScreen.tsx        Nærmynd: the five-step particle view
src/components/OpeningPicture.tsx        the two glasses on Nærmynd's opening card
src/components/OxidationStateDisplay.tsx part 2's oxidation numbers and the electrons crossing
src/components/ElectrochemicalCell.tsx   the galvanic cell on Kerspenna's first page
src/components/HalfBox.tsx               the box of one half: oxun orange, afoxun blue
src/data/colors.ts                       the two halves', metals', ions' and solutions' colours
src/data/oxidation-numbers.ts            part 1's rules and 10 problems, each with its terms and charge
src/data/redox-reactions.ts              part 2's 8 reactions and its four question types
src/data/half-reactions.ts               part 3's 6 problems, multipliers and the free hints
src/data/kerspenna.ts, naermynd-steps.tsx  Kerspenna's ten items; Nærmynd's five scenes
src/engine/kerspenna.ts, naermynd.ts     every number those two show
src/data/heildarjofnur.ts                six equations and two worked examples, as skeletons
src/engine/heildarjafna.ts               balances a skeleton in acid and in base, and checks it
src/utils/heildarjafna-texti.ts          what the steps say: hints, slips, worked answers
src/utils/slips.ts                       what a verdict says under Rangt, from the answer given
src/utils/volts.ts                       a potential as it is printed, with its sign
src/utils/answers.ts                     normalizeSpecies, matchesSpecies, parseWholeNumber
src/utils/step-answer.ts                 the answer to one step of part 3, in words
src/utils/redox-balancing.ts             gcd, lcm, calculateMultipliers; imported only by its test
src/__tests__/                           playthrough.tsx and next-guard-clock.ts are helpers;
                                         second-try, slips, right-count, app-complete,
                                         focus-and-guard, phone-play, level1-grading,
                                         level1-question-noun, level2-verdict, level3-play,
                                         kerspenna, kerspenna-screen, naermynd, cell-readout,
                                         heildarjafna, heildarjafna-screen, extras-marked,
                                         answers, half-reactions-data, redox-balancing,
                                         oxidation-rules,
                                         icelandic-text
```

There are no side files. Run the tests from the repo root:
`pnpm exec vitest run apps/games/2-ar/redox-reactions`.

## The drawings (2026-12-26)

Every picture is drawn in the shaded style (`docs/drawing-style.md`, Siggi's ruling). What this
game adds:

- **`src/data/colors.ts` is the one place for colours:** a metal, its ion and its solution look
  alike on every screen. They are the substances' own. Only Cu²⁺ is blue and Fe²⁺ pale green; the
  colourless ions are pale balls and their solution is `CLEAR`, paler than the shared `WATER`,
  since here the question is whether a solution is blue.
- `copperSolution(share)` is the blue at a share of the Cu²⁺ left. Nærmynd's flask, its opening card
  and the tubes of Málmatilraunin all take it.
- An oxidation number is a neutral disc with the number in it. It had the colour of its sign, red or
  blue, which are a verdict's and afoxun's.

## Nærmynd (2026-11-15)

The amber card above the levels opens a particle view of part 3's first problem, zinc in
copper(II) sulfate, built on the template in `docs/particle-view-template.md`. Nothing in it is
graded or stored. Its frame is the standard's since 2026-12-22: the bar `Nærmynd` with the step as
its position, the heading `Sink í koparsúlfatlausn` under it, grey step chips, a grey `Fyrra skref`
and an orange `Áfram`, and `Til baka í valmynd` on the last step. On a laptop the flask and its
amounts sit left and the step's text and buttons right.

- `engine/naermynd.ts` holds the numbers: 50,0 mL of 0,100 M CuSO₄ (5,00 mmól Cu²⁺), the
  extent of reaction ξ in mmól, and E° from `@shared/data/electrode-potentials` (the book's
  m68870). The multipliers and electron counts come from `problems[0]`, not a second copy.
- Each ion stands for 0,50 mmól and is drawn in a fixed place; `countsAt` rounds the amounts,
  and a test holds the drawing to them. Only the plate's surface is drawn: fourteen slots, each
  zinc until a copper atom takes its place.
- The five scenes are data in `data/naermynd-steps.tsx`: the blue solution, the two half-reactions
  with electrons moving through the plate, SO₄²⁻ struck out of the full equation as the meðjón
  (the key and the table say `meðjón` from that scene on, not before), the colourless end with the
  net equation and 1,10 V, and a slider.
- **It opens on one prediction (2026-12-23),** as Millisameindakraftar's does: a zinc plate
  stands in blue copper(II) sulfate until the reaction is over, so what colour is the solution?
  The options are as blue as before, colourless and darker blue; the outcome is the flask at the
  end, every Cu²⁺ gone. It is the shared `PredictionStep`, asked on every opening, never stored
  and never counted. `PREDICTION` in `data/naermynd-steps.tsx`; its amounts are `amountsAt`'s.
  Since 2026-12-26 a picture stands above the question (`OpeningPicture.tsx`): the plate as it goes
  in, and the same glass, grey under a question mark, that opens on the outcome.
- The book's word for the cell potential is `staðalkerspenna` and its symbol there is E°cell
  (ch17/m68823). The view uses both: the symbol was E°ker until 2026-12-29, when Siggi ruled
  for the book's.
- Part 2 said `oxunarefni`/`afoxunarefni` until 2026-11-15. The book's defining module
  (ch04/m68710) marks `oxari` and `afoxari` as its terms, and its prose uses them about 90 to 26,
  so by Siggi's ruling that day (book over game) the level now says `Hvað er oxarinn?`. Both are
  masculine, where `-efni` was neuter. `ordabok.md` carries both and `governed-terms.test.ts`
  bans the `-efni` forms; `andoxunarefni` (an antioxidant) is a different word and passes.

- **On a laptop each scene fills the screen and stays put (2026-12-24).** Siggi found pH Títrun's
  Nærmynd needing a scroll on his laptop, with the page jumping on `Áfram`. Here the table of
  amounts under the beaker was below the fold at 1366 by 657, `Áfram` touched the fold on step 4
  and stood up to 80 px higher or lower from one step to the next.
  It follows the pattern the Year 3 views took that day: the two columns are one grid marked
  `data-scene`, at least as tall as the screen (`min-h-[min(calc(100dvh-1.5rem),40rem)]`), with
  the step row at its foot (`mt-auto`). The scene is brought to the top of the screen as the
  prediction is left and again on each step (`revealTop` with `always`, in `NaermyndScreen.tsx`),
  so the bar, the heading and the step chips scroll off above it and focus goes to the step's
  heading. The card is `max-w-6xl` on a laptop. A phone is unchanged.
  `__tests__/naermynd-laptop.test.tsx` holds the structure and `e2e/naermynd-laptop.spec.ts`
  measures the fit in a browser at 1366 by 657 and 1280 by 593, as for the Year 3 views.
  The beaker is held to the screen's height (`[&>svg]:max-h-[max(10rem,calc(100dvh-21rem))]`), so
  its key and the five amounts stay on screen under it. Measured in Chromium from 1024 by 600 to
  1920 by 969, in the default font and in CI's: every scene whole, the page still and `Áfram` at
  one place on all five steps.

## Whole equations in acid and in base (2026-12-28)

Two practices for EFNA3RL05, weeks 4 and 5 (Siggi's choice "All, in course order"; book ch. 17,
`m68821`). The student writes the whole equation, not one half picked from four.

- **Each opens on a page to try things on.** In acid, BrO₃⁻ → Br⁻ is balanced with steppers for H₂O,
  H⁺ and e⁻ on both sides while a table counts every element and the charge; the box that says why
  the order is O, then H, then charge opens once it balances. In base, OH⁻ is added to both sides of
  ClO⁻ → Cl⁻ until no H⁺ is left. Neither is counted. Then the book's own worked example.
- **An equation is five items.** In acid: the oxari, the two halves, the two factors, the sum. In base
  the halves are balanced as in acid and the last step takes the equation over to base. Every step
  starts from the right answer to the one before it, so one slip costs one step.
- **Nothing is stored but the skeleton** (`data/heildarjofnur.ts`: what each half turns into, and a
  sentence about the reaction). `engine/heildarjafna.ts` balances it and checks atoms and charge on
  both sides at every stage; a skeleton it cannot balance throws on import. A test holds it to the
  book's two worked equations.
- **Any balanced half is right only in lowest numbers and with nothing on both sides.** An equation
  that balances with a common factor, or with water on both sides, is asked for again and uses no
  try. A first wrong verdict names one count that does not match (`equationSlip`) and shows the count
  table for the student's own equation.
- **No equation is one of Brown's exercises or of the class's tests,** which train the same kind of
  task.
- The steppers' buttons are `Fjölga: H₂O hægra megin` and `Fækka: …`; the phone paths press them by
  those names.

**Opened from the Year 3 list (`?ar=3`)** both `Fleiri leikir` links lead back there, the menu names
the sections EFNA3RL05 uses (`YEAR_3_SECTIONS` in `App.tsx`), and no card is marked `Ítarefni`.

## Kerspenna (2026-11-15)

The last card, an `Æfing` marked `Ítarefni`, opens cell potentials and half-reactions in acid (year-2 audit,
Phase 3; book ch. 17, m68821, m68823, m68824). It is not a level: it does not count toward the
three, and its card keeps its best count since 2026-12-22. It opens on three pages
(`KerspennaPages.tsx`): what a galvanic cell is, with the cell to play; E°cell = E°katóða − E°anóða
from the table, the direction of a reaction, ΔG° = −nFE°cell and Kanna, where any two of twelve
half-cells make a cell with the katóða at the higher E° whichever comes first; and the four steps for a
half-reaction in acid, worked on NO₃⁻ → NO. No example on them is an item (`kerspenna.test.ts`). Then ten items on the shared practice loop, ending `N af M
rétt`. A number is typed and stays for the second try; a wrong first number gets the slip where one
can be told and the formula where none can (`formulaOf`). A half-reaction is picked from four,
shuffled, and a wrong pick gets that option's own reason. `Já` or `Nei` has no second try. Text
that is not a number is asked for again and uses no try. `Skýring` leads back
to the page the question rests on, the second or the third.

- **Every key comes from the book's table** (`@shared/data/electrode-potentials`) through
  `engine/kerspenna.ts`: E°cell is a difference of two rows, n the least common multiple of the
  two half-reactions' electrons as the table writes them, sjálfgengt where E°cell > 0, and a
  half-reaction's key is the table's own row. The data stores none of them.
- **Grading.** A potential is right within 0,011 V, so a student working from E° to two decimals
  is right; ΔG° within 1 %. Each graded number refuses 0, its negative, double and half
  (`kerspenna.test.ts`). A wrong number is diagnosed where it can be (`numberSlip`): a reversed
  subtraction, the E° added, n left out, ΔG° in J.
- **`isBalanced`** counts atoms and charge in an equation as written. It passes every row of the
  shared table, and each half-reaction distractor fails it for the reason its feedback gives.
- F is 96 485 C/mól, the book's `Faraday-fastinn` (m68824).

## Málmatilraunin (2026-12-23)

The `Tilraun` card, after part 3, is the class lab _Tilraun 3: Oxunar-afoxunarhvörf og
spennuröð málma_ (EFNA2EH05, March) as a bench (`components/Malmabekkur.tsx`, on the shared
`LabBench`). It is for practising before the lab, with the worksheet's salts, tools and lines. It
is not a level: it is never marked done, and its card keeps the best run
(`malmabekkurCorrect`, `malmabekkurTotal`).

The group picks its salt on the opening page, BaCl₂ or CuCl₂, as the worksheet gives each group
one of the two. That page also shows the worksheet's row of metals and its rule. Then 13 steps:
eleven graded items (`N af 11 rétt`) and two predictions that are not counted.

- **1. hluti**, 100 mL of 0,1 M solution: the molar mass, the grams, three acts at the bench
  (`Vigta saltið`, `Leysa saltið upp`, `Fylla að strikinu`) and why the flask is filled to the
  mark and not with 100 mL of water.
- **2. hluti**, magnesium in both solutions: a prediction, then the explanation by the row, the
  equation, what is oxidised and reduced, and the four oxidation numbers.
- **3. hluti**, Mg, Zn and Cu in 2,0 M saltsýra: a prediction, the explanation, the equation and
  what is oxidised, then one item about two pairs the class does not try (iron in CuCl₂(aq),
  copper in ZnCl₂(aq)).

The Mæliblað is one `LabRecord` with the worksheet's lines and one column, `Skráð`. A line is
written only once it is the group's: a typed line when its item is settled, a glass when its
prediction has been shown.

- **Which pairs react is derived**, from the book's table of standard potentials
  (`@shared/data/electrode-potentials`) in `engine/malmabekkur.ts`: a metal gives electrons to an
  ion whose E° is higher. The table has no Hg or Pt row, and the engine throws for a pair it
  cannot settle. The molar masses come from `ATOMIC_MASSES`, and the grams from them.
- **The row is the worksheet's**, printed as `Virkniröð málma (á vinnuseðlinum: spennuröð málma)`:
  the glossary's word first, the worksheet's beside it once. The arrow `Afoxunarhæfni eykst`
  points towards Li.
- **Grading.** A molar mass is right within 0,25 % and the grams within 0,5 %, each tested from
  both sides. An entry that is no number, or has too few decimals to mark, is asked for again
  under the field and uses no try. The oxidation numbers are read by `parseWholeNumber`, signed or
  not, since a phone's decimal keypad has no sign key. A typed answer stays for the second try,
  and an Enter within 400 ms of `Reyna aftur` is dropped (`useArmedSince`).
- **A first wrong try says what to look at**, never the answer: each wrong option carries its own
  line (`look`), and a typed slip is named where it can be told (the small number left out of the
  sum, the comma a place off, before and after swapped).
- **The salts are weighed as the dihydrates** (Siggi, 2026-12-23): BaCl₂·2H₂O, 244,26 g/mól and 2,44
  g, or CuCl₂·2H₂O, 170,48 g/mól and 1,70 g. The solutions are still written BaCl₂(aq) and
  CuCl₂(aq), and the task says the jar's salt carries crystal water. A molar mass or a mass worked
  out without the water gets a hint that names the slip; a whole number within 1 of the dry molar
  mass is taken as that slip and is not asked again (`docs/REVIEW-QUEUE.md` C43).
- **Glas 2 in 2. hluti shows what the class sees** (Siggi, 2026-12-23): a dark solid on the
  magnesium, the blue colour fading, and bubbles. The prediction's answer notes the bubbles and 3.
  hluti explains them in its equation's answer: CuCl₂(aq) is a slightly acidic solution (the book's
  chapter 14), so some vetnisgas forms beside the copper.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: oxidation numbers with the working, what is oxidised and
reduced in one reaction, and an iron nail against a silver wire. No whole redox equation is
balanced, since that is Ítarefni here. Nothing is counted, so it ends `Lokið`. The screen is shared
(`@shared/components/PaperTasks`). None of it comes from a class test. `paper-tasks.test.tsx` plays
the section and works out every sum again.

## Open

- **Electrolysis and Faraday's laws, batteries and corrosion** are absent (the rest of the
  orphaned `electrochemistry` game's proposal, `apps/games/ORPHANED_GAMES_ASSESSMENT.md`
  recommendation 11). Cell potentials are built: see Kerspenna above.
- **Spontaneous stays `sjálfgengur`** although ch. 17 writes `sjálfsprottið`: Siggi, 2026-11-15,
  with the book's word in its edit plan. The galvanic cell is the book's `galvaníker` since the same
  day.

**Fixed 2026-11-15** (Siggi extended `docs/REVIEW-QUEUE.md` C3 to parts 1 and 3, year-2
audit). A right answer given with a hint open that states it is not counted, and the feedback
says `Vísbendingin gaf svarið, svo svarið telst ekki með.` In part 1 that is the three hints that
end `S þarf að vera +6`, `Mn … +7` and `N … +5` (`hintStatesAnswer`). In part 3 it is the step's
answer behind the free hint (below). Other hints change nothing. `right-count.test.tsx` plays each
level with and without the hints. With the second try (2026-12-22) the rule is the same on either
try, and the hint closes at each new step.

**The button says so before it opens (2026-12-24)** (Siggi, decision card "Make all eleven").
Where the hint states the answer its button reads `Sýna svarið` with `(svarið telst þá ekki
með)` under it (the shared `HintButton` with `costs`). That is three of part 1's ten problems, by
the same `hintStatesAnswer` that decides the count, and every step of part 3.

**Every step of part 3 has a free hint first (2026-12-25)** (Siggi, decision card "Make all ten";
PR #319). `METHOD_HINTS` in `data/half-reactions.ts` has one sentence for each of the four kinds of
step: what to compare, never a number from the problem. `Vísbending` opens it and costs nothing,
and the button then becomes `Sýna svarið`. That stands where the free one stood, so it ignores a
press within 400 ms (`useArmedSince`): the second tap of a double tap would have cost the count.

**`Sýna svarið` opens one step's answer (2026-12-26)** (Siggi, decision card "Accept all four"; PR
#323). It opened one hint for the whole problem until then, so a student who opened it on step 2
had read the answers of steps 3 and 4, and those still counted; two steps had no such button, since
the hint did not state them. `stepAnswer` in `utils/step-answer.ts` is the answer to one step and
nothing about the others, and a second wrong try prints the same lines. All 24 steps offer it, and a
step answered with it open is not counted. `step-answer.test.ts` holds each answer to its own step.
Where that answer writes a number in front (`2H⁺ afoxast`, `2Br⁻ oxast`), the field takes it so
written: it marked `2H⁺` wrong before.

**Fixed 2026-11-15** (year-2 audit, Phase 1). The galvanic cell's E° values come from the book's
table in `packages/shared/data/electrode-potentials.ts` (appendix m68870), to two decimals. Since
2026-12-26 the difference is taken before it is rounded, as in Kerspenna's items: iron and copper make
0,337 − (−0,447) = 0,78 V, where two rounded potentials gave 0,79 V. `cell-readout.test.tsx` holds it.

## The clarity review (2026-12-26)

Every screen was read as a student meets it (`docs/game-ux-standard.md`, "Five questions for every
screen"). What changed here:

- **Oxun is orange and afoxun blue in every box** (`HALF_STYLE`, `HalfBox`). Part 2 had oxun blue in one
  box and red in the panel under it, and red and green are a verdict's.
- **The six rules are in words** (`data/oxidation-numbers.ts`), each with an example, and the menu and
  part 1 show the same short form. Shorthand such as `ox# ↑` is gone.
- **Part 2's two panels moved to Kerspenna.** The cell and the balancer of half-reactions in acid stood
  under questions that use neither, and Kerspenna, which asks about both, had no picture of a cell.
  The balancer told the student to write a half-reaction and had nowhere to write; it is now a worked
  example. Siggi chose this on 2026-12-26 ("Yes, in all three").
- **Part 3's fields stand over their buttons on a laptop** (`Level3.tsx`): the fields were in one column
  and `Athuga` alone at the top of the other.
- **Kerspenna's first item is nickel and copper.** Zinc and copper is the cell on the first page.

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`utils/redox-balancing.ts` is dead.** Nothing outside `__tests__/redox-balancing.test.ts`
  imports it; part 3 compares against the multipliers stored in `data/half-reactions.ts`.
- **The translation keys no component read went with `i18n.ts`** (2026-12-24): `game.*`,
  `intro.mnemonic`, `concepts.halfReaction`, `concepts.electronTransfer` and every level's
  `description` and `details`. Nothing on screen came from them.
