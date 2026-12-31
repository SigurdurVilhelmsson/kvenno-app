# Útfellingarhvörf

**Status: complete and registered.** Four phases, a particle view and a practice, over 300 tests of its
own, in `build-games.mjs`, on the hub, and in the Y1 `Námsleiðin` chain.

Phase 5 of the games roadmap. The third of the four confirmed curriculum gaps to close, after
Sýrufastinn (Ka/Kb) and Reynsluformúlur (empirical formula). This one closes **three** absences at
once — electrolyte classification goes to `1-ar/lausnir`, and solubility rules, precipitation and
net ionic equations come here.

## The gap was the largest one measured

`ORPHANED_GAMES_ASSESSMENT.md:322` ran 34 greps in Icelandic and English across all twenty shipped
games: `rafkleyfi` 0 · `raflausn` 0 · `rafleiðni` 0 · `jónast` 0 · `botnfall` 0 · `útfelling` 0 ·
`net ionic` 0 · `áhorfendajón` 0 · `leysnireglur` 0. `(aq)` returned twelve hits, **all Year 3** — so
Year 1 had never seen the notation either.

The near-miss is worth naming, because the two share an Icelandic word and nothing else:
`1-ar/lausnir` does teach `leysni`, but `TemperatureSolubility.tsx` is g/100 g H₂O against
temperature (Brown §13.3, _how much_ dissolves). It never asks _which_ ionic compounds dissolve,
which is §4.2 and is what this game is.

**Net ionic equations were the single largest hole**: absent from all three years. February
specified a fourth level of `jonir-i-lausn` for them and never built it, so what shipped was the
eight equations as post-answer display strings — decoration, not practice
(`docs/FEBRUARY-DECISIONS-RECOVERED.md:234`).

## Where the chapter split put it

The assessment offered two defensible chain positions. The school's own textbook settles it:
electrolytes are **ch. 11** (`ch11/m68781`, solutions) and precipitation is **ch. 4**
(`ch04/m68710`). So precipitation comes first and this node sits after Stilla efnajöfnur, while the
electrolyte phase belongs in Lausnir, further along the chain. Both deliverables, in the order the
book teaches them — which is what February answered when it said "both".

## Why nothing here is stored

Compare the ancestor. `jonir-i-lausn` stored, per reaction, a molecular equation, a net ionic
equation, a product name and an explanation, as four independent strings. Nothing made them agree,
and `ORPHANED_GAMES_ASSESSMENT.md:326` found the consequence: **it tested an Ag₂CrO₄ precipitate
against a six-rule table with no chromate row**, so the question could not be reasoned to at all.

Here a scenario is **two soluble salts and a sentence of context**. Everything else is computed:

| Derived                | From                                            |
| ---------------------- | ----------------------------------------------- |
| the compound's formula | the two ion charges, crossed and reduced        |
| soluble or not         | the school's table, plus the exception list     |
| the molecular equation | ion conservation, solved and reduced            |
| the complete ionic one | splitting every aqueous salt                    |
| the net ionic one      | striking the spectators out of the complete one |
| the spectator ions     | equal amounts on both sides                     |

So the Ag₂CrO₄ defect is not fixed, it is **unwritable**: `solubility()` throws when no rule covers
an anion rather than defaulting, and `precipitation.test.ts` asserts as a property that every anion
in the pool is covered. `react()` also refuses a scenario whose reactants are not both soluble, so
"pour the AgCl solution" cannot be typed either.

This is the pattern `1-ar/reynsluformulur` used for the same class of defect, and the reason to
reach for it is the same: the data is an arithmetic result, not a fact, so it should be computed.

## The solubility table is the book's, not the old game's

Transcribed from `ch04/m68710-segments.is.md`. The old game's six-rule paraphrase differs in four
places, and each difference mattered:

- **no chromate rule at all**, while the game tested a chromate precipitate;
- sulfate exceptions omitted **Ag⁺** and **Hg₂²⁺**;
- hydroxide exceptions included **Ca²⁺**, which the book does not list — Ca(OH)₂ is insoluble here;
- no rule for **F⁻**, acetate, bicarbonate or chlorate.

Adding the fluoride row bought a scenario the old game could not pose: CaF₂, where a normally
soluble anion precipitates with a group-2 cation.

## The answer leak, and why the builder is a tray rather than a text box

`ORPHANED_GAMES_ASSESSMENT.md:326` measured the old Level 3's grader. `normalizeFormula` stripped
only whitespace and state labels — despite a comment claiming more — then did exact string equality
against Unicode-subscript strings, so **six of its eight precipitates were unanswerable from an
Icelandic keyboard**, and the placeholder told the student to type `BaSO₄(s)`. `Level3.tsx:81` then
set `isCorrect = true` on any formula submission at all, so both the score and the accuracy readout
were fiction.

The part 3 therefore has the student **select ions from a tray and set coefficients**, which is
answerable on any keyboard and is graded against a derived answer. Same shape as
`1-ar/nafnakerfid`'s name builder, this repo's precedent for exactly this problem: an input a
student cannot physically produce is not an assessment.

Level 1's leak was separate and just as total — all fifteen descriptions named the category in
words, and the unlit bulb rendered before the answer. That content went to Lausnir, rewritten.

## Terminology

Four terms were missing from `ordabok.md` and all four came out of the school's textbook rather than
being coined. Counts are from the live corpus, excluding its backup tree:

| Term                    | Ruled              | Corpus              |
| ----------------------- | ------------------ | ------------------- |
| net ionic equation      | `nettójónajafna`   | 23 vs 8 two-word    |
| complete ionic equation | `heildarjónajafna` | 6 vs 1              |
| spectator ion           | `meðjón`           | Siggi, 2026-11-14   |
| precipitation reaction  | `útfellingarhvarf` | 9 vs 7 `botnfalls-` |

**One variant is worth Siggi's confirmation and is not blocking**: the book's glossary headwords are
the two-word `nettó jónajafna` and `fullkomin jónajafna`, while its running prose overwhelmingly
writes the solid compounds above. The solid forms were taken because prose frequency is decisive and
because `ordabok.md`'s neighbours (`jónajafna`, `sameindajafna`) are solid. Both forms are the
book's own, so this is a spelling choice, not a coinage.

`útfellingarhvarf` over `botnfallshvarf` follows `ordabok.md`'s existing split: `precipitation;
útfelling` names the process and `precipitate;botnfall` names the solid, so the reaction takes the
first.

Three `governed-terms.test.ts` rows were added, and **none of them guards a form that ships today**.
They guard the file this game was harvested from, because a later port would bring them back — the
`enþalpía`-from-`calorimetry` trap:

- **`rafkleyfi` is masculine.** The old game rendered `Sterkt rafkleyfi` and `Veikt rafkleyfi` on
  every Level-1 answer button; the corpus says `sterkur rafkleyfi` and `sterkir rafkleyfar`. Its
  `Órafkleyfi` is not a word the book uses at all — non-electrolyte is `órafkleyft efni`, an
  adjective plus a noun, which is what `ordabok.md` already carried.
- **`meðjón` (Siggi's ruling, 2026-11-14).** It replaced the textbook's `áhorfendajón`, the term this game shipped with; the linking form there was the genitive plural, never `áhorfandajón`.
  `ORPHANED_GAMES_ASSESSMENT.md:207` writes the wrong one, and Markdown is not scanned.
- **`joðíð`, not `jódíð`.** The corpus is 54 to 0 and the shipped platform was already clean; the
  old game says `jódíð` four times, on the very reaction the book uses as its worked example.

`rafleiðari` and `raflausn` were checked and are **not** banned: the corpus uses both correctly, for
_conductor_ and for _electrolyte solution_. February's ruling was that `rafleiðari` must not be used
to mean electrolyte, not that the word is wrong.

## Layout

The code and the saved progress call the three parts `skilja`, `aefa` and `beita`: until 2026-12-28 the
cards said Skilja, Æfa and Beita.

```
src/data/ions.ts               ions, charges, and the school's solubility table
src/engine/precipitation.ts    formulas, verdicts, balancing, the three equations
src/data/problems.ts           17 scenarios as ion pairs; 24 drill compounds
src/data/kanna.ts              Kanna's five predictions, every outcome derived from the engine
src/data/reglublad.ts          part 1's rule sheet: the bench's salts by rule, and the rule they fit
src/data/litir.ts              the colours of the solutions and the solids, for the drawings
src/data/glosin.ts             Hvað er í glösunum?: three puzzles, every test's outcome derived
src/components/                NaermyndScreen, KannaScreen (the predictions, then KannaBench, the
                               pouring; KannaViews draws both), SkiljaScreen (Reglublad, its
                               table page, then SkiljaLadder, the three equations), AefaScreen,
                               BeitaScreen, GlosinScreen, ReactionTypesScreen
src/__tests__/                 the engine, the data, the graders, and the screens played through
src/__tests__/beita-play.ts    how the tests play a part 3 scenario, through the options and buttons
src/__tests__/reglublad-play.ts  how the tests write a rule and walk the rule sheet
```

The engine is exercised over **every** soluble pairing in the pool, not just the shipped scenarios —
several hundred reactions, each checked for atom balance, charge balance, reduced coefficients, and
a net ionic equation containing no spectator. A new ion is therefore tested the moment it is
declared.

## On the one interface (2026-12-22)

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The chemistry, the data and the engine were
not touched; what changed is the frame round them.

- **The menu is one sentence and seven `MenuCard`s**: Nærmynd, the four phases and the two
  practices, `Hvað er í glösunum?` (since 2026-12-23, below) and `Hvers konar hvarf?`. The site
  `Header` is on the menu only. Every section screen opens with
  `SectionBar`. The overview paragraph, the "Þú lærir" list and the "Lykilskref" box left the menu.
- **Kanna** opens on five predictions (the shared `PredictionStep`, since 2026-12-23, below), then
  pours with a `LabAction` (`Helltu saman`) and ends in `Áfram`. **Part 1** opens on the
  rule sheet (since 2026-12-23, below), then climbs its ladder with `Áfram` and ends in `Byrja`.
  **Nærmynd** has grey scene chips, a grey `Fyrra skref`
  and an orange `Áfram`, and its last scene says `Til baka í valmynd`.
- **Part 2 is a counted run of ten compounds** on `usePracticeRun` and `PracticeActions`, ending in
  `ResultScreen`. A wrong first try says which of the two answers to look at again and never the
  answer, `Reyna aftur` clears only the wrong one, and a right second try counts. A second wrong
  try prints the verdict with the rule and its exceptions. **The first question has two options,
  so it has one try** (Siggi, 2026-12-24): a compound whose first try had that answer wrong is not
  counted, since the second try at it can only pick the other option. `Reyna aftur` still stands,
  as at a two-option step in part 3, and a right second try is told it is not counted
  (`SECOND_TRY_NOT_COUNTED`). A first try with only the rule wrong is unchanged
  (`aefa-second-try.test.tsx`).
- **Part 3 is a counted run of all seventeen scenarios**, each in up to three steps on the shared
  `PracticeFrame`. The two questions with two options (does a precipitate form, which compound)
  have to be right before the next opens: answered wrong, the student is told why and gets
  `Reyna aftur` and no `Næsta`, and the scenario is then not counted, since a second try at two
  options cannot be wrong. Where nothing precipitates that first question is the whole scenario, so
  it has one try. The equation has the standard's two tries: `equationSlip` says whether a meðjón
  was chosen, an ion is missing or the coefficients are off, and a second wrong try prints the
  equation. What the steps behind settled stays over the question (`✓ Botnfall myndast.`).
- **`Hvers konar hvarf?`** opens on its teaching page (`Byrja`) and is a counted run on the same
  parts, four options to a question.
- **`PracticeFrame` moved to `packages/shared/components/Practice/`** with this game, its second
  user. A new item or step comes up whole where it fits: the prompt down to the action row.
- **On a laptop** (1366 by 768 and 1440 by 900) Kanna, part 2, part 3 and the kinds practice show
  the verdict and its buttons with nothing scrolled. **Nærmynd too since 2026-12-24** (Siggi's
  report on pH Títrun's, the same day): with `useIsWide` a scene is one grid, `[data-scene]`, as
  tall as the window allows and never shorter, with the beaker and the amounts on the left and
  the title, equations, slider, text and step row on the right, the row at the column's foot.
  The table is open and is the key there: each particle's row carries its mark. Each step calls
  `revealTop(sceneRef.current, { anyWidth: true, always: true })`, and the wrapper does it
  `instant` after its `useScreenTop` when the scenes open, so `Áfram` stands in one place and
  nothing needs scrolling. The narrow tree is the old one, piece for piece.
  `naermynd-laptop.test.tsx` holds the parts to their places and `e2e/naermynd-laptop.spec.ts`
  measures the fit in a browser, at 1366 by 657 and 1280 by 593 (`docs/REVIEW-QUEUE.md` C34).

Wording drafted and choices made on the way: `docs/REVIEW-QUEUE.md` C34.

## Kanna opens on predictions (2026-12-23)

Kanna let a student pour and look. It now asks first: five glasses are called before they are
poured, and the free pouring of the seventeen pairs comes after them, as step 6 of 6 in the
`SectionBar`. Nothing is counted and the menu says `Lokið` whatever was picked.

The five build one idea, that **a precipitate is a new pairing of the ions in the glass**, and each
after the first can be reasoned from the ones before it (`src/data/kanna.ts`):

1. AgNO₃ + NaCl: two clear solutions give a solid. The solid is not named yet.
2. Which two of the four ions made it? The answer shows all four pairings and what each does in
   water: the two the bottles held were dissolved, and of the two new ones only AgCl is not.
3. AgNO₃ + KCl: the same solid again, with another ion beside the chloride.
4. NaCl + KNO₃: nothing, since both new pairs have been seen dissolved.
5. Pb(NO₃)₂ + KI: KNO₃ can be ruled out, but whether lead and iodide hold together cannot be told
   from the glasses so far. The explanation says so, and that is what part 1's table is for.

**Every outcome, option and explanation is derived** from `react()` and `solubility()`, so a
prediction cannot disagree with the bench after it or with part 2's grading. The one stored fact per
glass is its solid's colour, named in words (`Hvítt`, `Gult`) beside the drawing that shows it.
`kanna.test.ts` holds the chemistry as facts (AgCl, PbI₂), that each outcome is among its options,
and that what an explanation says was seen earlier really was on screen earlier; reordering the
glasses fails it. `kanna-screen.test.tsx` plays the section through its buttons.

No rule is named: the words are `botnfall`, `fast efni`, `tær lausn`, `leysist upp`. The third
glass, AgNO₃ + KCl, is not among the bench's seventeen pairs; the other three are, and a test holds
them to the same reactions.

The pouring bench is `KannaBench`, the old `KannaScreen` without a bar of its own. Its words, its
gate (one glass of each kind poured before `Áfram`) and its phone layout are unchanged.

## Part 1 opens on the rule sheet (2026-12-23)

Part 1 used to show the three equations with the book's solubility table folded under them, so a
student met the rules as a list to learn. It now opens on **Reglublaðið**: the salts the bench's
seventeen glasses showed, sorted by the book's rules, and the student writes the rule each group
follows before the book's table is shown. Then comes the table page, then the three equations as
before. One bar counts all nine pages. Nothing is counted and the menu says `Lokið`.

**The evidence is read off the scenarios** (`src/data/reglublad.ts`). Every reactant of a glass
dissolved, since it was a clear solution; each of the two new pairings either precipitated or stayed
dissolved. That is 40 salts. A salt is listed with every group one of its ions puts it in: Na₂CO₃
is a group-1 salt and a carbonate, and it is what makes Na⁺ the carbonates' exception.

**A rule is a word and its exceptions**: `auðleyst` or `torleyst`, and the partner ions it does
not hold with. The right rule is the one that accounts for every salt of the group with the fewest
exceptions, worked out from the salts and never stored. Five of the book's seven rows come out of
the bench with one right answer, and they are the book's:

| Group                                       | Rule the bench gives       |
| ------------------------------------------- | -------------------------- |
| Salts with Na⁺, K⁺ or NH₄⁺                  | soluble, no exception      |
| Nitrates                                    | soluble, no exception      |
| Chlorides and iodides                       | soluble, but Ag⁺ and Pb²⁺  |
| Sulfates                                    | soluble, but Ba²⁺ and Sr²⁺ |
| Carbonates, chromates, phosphates, sulfides | insoluble, but Na⁺ and K⁺  |

**Fluorides and hydroxides are not asked.** The bench shows one fluoride of each kind and two
hydroxides of each kind, so either word needs as many exceptions as the other and no rule can be
written from them. `SHEET` and `OFF_SHEET` are that split, computed. A new scenario that tips one of
them joins the sheet by itself, and `reglublad.test.ts` then fails where it pins the five.

**A miss does not close the rule.** `Athuga` judges it against every salt of the group (`judge`). A
rule that calls some salts wrong gets `Rangt` and how many of each list it gets wrong, never which
salts or ions. A rule that accounts for all of them the long way round (the other word, with every
partner but the real exceptions listed) is told that turning it round needs fewer. The verdict goes
when the rule is changed, the row keeps `Athuga`, and there is no `Reyna aftur`: the standard's live
control (`docs/game-ux-standard.md`, "A control that stays live"). When the rule is right the
sentence the student built stands as the rule, and `Næsta` opens the next group.

**The table page sets the student's five sentences beside the book's seven rows**, and says which
of the book's rows reach further than the bench did (`bookSaysMore`: bromide, Hg₂²⁺, Ca²⁺ and the
rest). The two rows the bench leaves open show their salts and why no rule came of them.

The words of a rule are the glossary's, `auðleyst` and `torleyst` (Siggi, 2026-12-24); the book's
table and this game until then said `leysanleg` and `óleysanleg`. The item
is laid out by the shared `PracticeFrame`, which is why an item is not remounted between groups: the
frame reveals and focuses a new item only when its key changes on a mounted frame.

`SkiljaScreen` holds the one `SectionBar` of its three sections (`skiljaBar`, `SKILJA_PAGES`) and hands
it to each part, which places it at the top of its own frame at the page it is on. So the parts
cannot disagree on the title, the way back or the count of pages.

**The written sentence carries `transition-none`, and it is needed.** With reduced motion the site
gives every element a transition of 0,01 ms (`theme.css`), so a box leaving `phone:sr-only` keeps
that state's margin and border for one frame. The sentence was a line shorter in that frame on a
360 px phone, the frame measured the page then, and `Næsta` ended 22 px below the screen on the
last rule. Found by the phone tests in one of two fonts; `reglublad-screen.test.tsx` holds the
class.

Tests: `reglublad.test.ts` (the evidence, the five rules as facts, the judge from both sides, the
sentences), `reglublad-screen.test.tsx` (the section played through its controls, the table page,
part 1 as a whole). Re-entering part 1 plays the sheet again; it keeps no record of its own.

## Hvað er í glösunum? (2026-12-23)

The last thing the Year 1 review advised for this game: the rules put to use on glasses that have
lost their labels. It is a practice card of its own on the menu, after the three parts, and a bench
in the terms of `docs/game-ux-standard.md`. Three puzzles, each counted right or wrong, `N af 3
rétt`.

A puzzle names the solutions that stand in the glasses, one in each, and puts two or three labelled
solutions on the bench. The student picks a cell of the table (a glass and a labelled solution),
pours with `Helltu saman`, sees a cloudy sample or a clear one, and says at the end of each row what
the glass holds. `Athuga` marks the names.

| Puzzle | In the glasses                     | Labelled solutions  | What differs |
| ------ | ---------------------------------- | ------------------- | ------------ |
| 1      | NaCl, Na₂CO₃, NaNO₃                | AgNO₃, CaCl₂        | the anion    |
| 2      | Pb(NO₃)₂, Ba(NO₃)₂, Mg(NO₃)₂, KNO₃ | KI, Na₂SO₄, Na₂CO₃  | the cation   |
| 3      | Ba(NO₃)₂, MgCl₂, MgSO₄, Na₂SO₄     | BaCl₂, NaOH, Na₂CO₃ | both         |

The third also turns on two pairs that look as if they should be solids and dissolve, both shown
on Kanna's bench: Ba(OH)₂, the exception in the hydroxide row, so the barium glass stays clear with
NaOH while both magnesium glasses cloud; and MgSO₄, which stands dissolved in a glass though BaSO₄
falls out.

**Nothing but the ions is written down** (`src/data/glosin.ts`). What every test gives comes from
`react()`, so a puzzle cannot disagree with the table the student wrote rules from in part 1.
`buildPuzzle` refuses, as the file loads, a puzzle in which two solutions answer every test alike
and one with a labelled solution that does the same to every glass. Silver is kept away from
sulfate and hydroxide: the table calls both insoluble, and in a real glass the first often stays
clear and the second turns brown.

**A test never names the solid.** Until the answer is out a cell shows a cloudy glass or a clear
one, as a real one would, and the status line says `botnfall myndast` or `ekkert botnfall`. Which
solid it is, is what the student has to work out.

**Which glass holds what is worked out from how many runs this browser has finished**
(`arrangement`), with no chance in it: never the listed order, a new one each run, and the same one
every time for the same run, so a test and a phone path can say what glass B holds. The count is
`glosinRounds` in the saved progress. The glasses of a run stay put though the count goes up as the
result opens.

**The two tries, and what each says.** A solution named for two glasses is asked about again and
uses no try. A first wrong naming hears how many glasses are right and never which; `Reyna aftur`
opens the bench again with the names and the tests kept, so the student can pour more. Once the
answer is out (right, or wrong twice) **the table is the answer**: every cell shows what its test
gives, the ones never poured with a dashed border and the legend `ekki prófað`, each row ends in
what the glass held with `þitt svar: X` under it where the student said X, and the pouring leaves
the bench. The verdict lists the solid each labelled solution gives (`solidsByReagent`).

**Tests are counted and never scored.** `Prófanir: n` stands under the table. A right answer is
told how many tests it used and how many always suffice when each is chosen well:
`testsThatAlwaysSuffice` searches for it (3, 5 and 5), it is not stored. Testing every glass with
every labelled solution takes 6, 12 and 12.

**On a laptop the solids stand beside the table**, in the controls' column over `Næsta`, where the
pouring was. Under the table they made the verdict too tall for a 1366 by 768 screen, whose page is
657 px high. A row is 40 px under a mouse and 44 px under a finger (`ROW`).

The table's first column is one letter wide on a phone, so its heading `Glas` is left to screen
readers there: printed, it broke as `Gla` and `s`. A name is chosen in a `<select>`, whose text the
shared touch rule sets at 16 px, which is why puzzle 3's labelled solution is BaCl₂ and not the
nitrate: the shorter formula heads a narrow column.

The book's table is folded under the bench (`Leysnireglurnar`, `components/Leysnireglur.tsx`), the
same one as under part 1's ladder and under part 3's scenarios.

Tests: `glosin.test.ts` (the puzzles as facts, every cell against the engine, the two refusals, the
deal, the judge, the fewest tests), `glosin-screen.test.tsx` (the bench played through its cells,
selects and buttons, both tries, the settled table, the laptop layout, the run and the menu).
Forty-four faults were seeded one at a time; three got through and each has a test now. The one
left changes no result (a shortcut in the search).

Wording, choices and limits: `docs/REVIEW-QUEUE.md` C46.

## On a phone

Built for 360 × 740 first; from `sm` up every screen keeps its desktop layout. The vertical-scroll
pass (`docs/plans/2026-09-23-vertical-scroll-design.md` §4) then fitted each play loop to one screen
at 360 × 640 and 390 × 664, with every visible change behind `phone:`, `phone-land:` or `pin:`:

- **The menu is the shared `MenuCard`s**, close-set on a phone. Back from a phase, the next one not
  yet done is focused, and on a phone brought into view.
- **Kanna's predictions fit a portrait phone whole**: the glasses, the question, the options and
  `Sjá hvað gerist`, and after it the picked option, what happened, why, and `Áfram`. On a phone on
  its side the options are a short scroll below the glasses (`docs/REVIEW-QUEUE.md` C44).
- **Kanna's bench: after a pick or a pour, the pairs, the beakers and the result share the
  screen**, so the next pair is a tap away with no scroll. The pairs go three to a row with their formulas
  stacked (that markup exists only on a phone), and the beakers are smaller. On the SE only the
  beakers and the result fit. On a phone on its side the pairs sit beside the beakers and the
  result. After a pour, focus moves to the result.
- **Part 1's rule sheet fits a portrait phone whole**: the two lists of salts, the word, the
  partner ions and `Athuga`, with nothing scrolled, at 360 × 640 and 390 × 664. To make room the
  controls read as the sentence (`Klóríð og joðíð eru` over the two words, `nema með` over the
  ions), so the written-out sentence is left to screen readers until the rule is right; then it
  takes the controls' place over the verdict and `Næsta`. After a miss the verdict, the ions and
  `Athuga` are on screen, and on the two tallest groups the top of the lists is a short scroll up.
  On the SE the first and third groups open with `Athuga` a short scroll down. The table page is a
  page to read.
- **`Hvað er í glösunum?` fits a portrait phone whole**, at 360 × 640 and 390 × 664: the task, the
  table, `Helltu saman` and `Athuga` on opening, and after `Athuga` the table, the verdict and its
  buttons. The legend, the status line and the column headings are closer set there. On the SE the
  first puzzle opens with `Athuga` 5 px under the fold, and after a verdict on a four-glass puzzle
  the top of the table is a short scroll up. On a phone on its side the pouring and `Athuga` are a
  scroll down, and so is the foot of a settled verdict.
- **Part 1 keeps its ladder.** On a phone `Áfram` shows the rung it opened down to the button, and
  focus moves to the rung. The net ionic equation's box under the last rung is teaching, read in
  full, so `Byrja` may be a scroll below it.
- **Part 2: the first question sits inside the compound's card, and "Athuga" is pinned to the foot of
  a portrait phone** (design P8: after compaction the compound to "Athuga" is still 578–598 px
  against 558 px of screen under the compound's top; a choice screen, no text input). The bar has
  to be a direct child of the task card, which bounds it. It leaves with "Athuga" on the check, so
  it never covers the feedback. The rules keep their text; all but the last two show
  above the bar at 360 × 640. On a phone on its side the compound and its question sit beside the
  rules.
- **Part 3: the four ions go two to a row**, so the build step fits under the scenario. On the
  equation step the line of ions in the glass is left out on a phone and the settled lines share
  one row. Each new question takes focus and comes up whole. On the smallest phone (375 × 548) the
  one scenario whose equation takes five ions leaves `Athuga` 12 px under the fold.
- **After a check, focus goes to the feedback, never to the button that follows it**, and that
  button is a new element, not the one pressed. `Næsta`, `Reyna aftur`, `Áfram`, `Byrja` and
  part 3's options ignore a press within 400 ms of appearing, and so does `Athuga` after
  `Reyna aftur`, so a double tap cannot skip what the check just said, answer the next question
  unread or spend the second try.
- **Scrolling goes through `@shared/utils`.** The game's own `src/utils/reveal.ts` is gone. A
  desktop window keeps exactly what it did — the same trigger and the same landing, at any width —
  through `revealOnDesktop` in `@shared/utils`, which only decides and leaves the scrolling to the shared
  helpers. `phone-reveal.test.tsx` holds both.

## Nærmynd

The menu card after Kanna opens **Nærmynd** (2026-11-15, year-1 plan item 10): the game's
`pbno3-ki` scenario particle by particle. 25,0 mL of 0,100 M Pb(NO₃)₂ in a beaker, 0,200 M KI
added in portions of 1,00 mmól, five scenes and a slider that goes one portion past the point where
the lead runs out. Nothing is graded or stored.

- **The equations are `react()`'s.** `src/engine/naermynd.ts` reads the scenario from
  `data/problems.ts`, so the molecular, complete ionic and net ionic equations, the solubility rule
  quoted and the meðjónir are the ones parts 1 and 3 show for the same pair. The I⁻ per PbI₂
  (2) comes from the net ionic equation, not from a constant.
- **Particles are amounts on a fixed scale**, two per mmól, each in a fixed place
  (`2-ar/redox-reactions`' form of the template), and `naermynd.test.tsx` holds every count to the
  rounded amount and the amounts to conservation of lead, iodide and charge.
- **The meðjónir are drawn faded** from the scene that names them, and struck through in the
  complete ionic equation.
- **It opens on one prediction (2026-12-23),** as Millisameindakraftar's does: once all the lead
  has fallen out, what is in the liquid over the precipitate, besides water? The options are
  nothing, K⁺ and NO₃⁻, and Pb²⁺ and I⁻, none of them naming the meðjónir; the outcome is the
  beaker at the point where the lead runs out. It is the shared `PredictionStep`, asked on every
  opening, never stored and never counted. `PREDICTION` in `data/naermynd-steps.tsx`; its
  formulas and amounts are the engine's. **A picture stands above the question since 2026-12-26**
  (`OpeningPicture.tsx`): the two solutions with their ions, and the beaker they are poured into,
  with the solid on its bottom and a question mark in the liquid until the prediction is in. The
  counts are `countsAt`'s, and every I⁻ of the KI solution is one per K⁺.
- **The mass of precipitate** (1,15 g at the end) uses `molarMassOf` from `@shared/utils`.
- **The precipitate is drawn as PbI₂ units on the floor**; the screen says the solid really forms as
  a yellow cloud that settles. The liquid rises as the KI solution is added (25,0 to 55,0 mL),
  and the table states the volume (Siggi, 2026-11-15).

Wording drafted by Claude; review item C23 in `docs/REVIEW-QUEUE.md`.

## Its Year-3 sibling

Ksp was the sibling gap, and `3-ar/leysnijafnvaegi` closed it on 2026-09-20. This game asks the
qualitative question ("does a precipitate form, by rule?", Brown 4.2); that one asks the
quantitative one ("by Q vs Ksp?", 17.6), and the two share anchor compounds on purpose. One anchor
does not cross: PbI₂, this game's worked example, has no Appendix D row, so Leysnijafnvægi carries
no Ksp for it — see its README.

## Fixed 2026-11-15

Part 2's two choice groups, the verdict and the deciding rule, are select-then-check, and colour was
the only cue to what was chosen before Athuga. Both carried `aria-pressed` from then (year-1 audit,
Phase 0 item 6) and are radio groups with `aria-checked` since 2026-12-22
(`aefa-chosen.test.tsx`).

## Hvers konar hvarf? (2026-11-15)

Siggi's Phase 4 ruling on the year-1 plan: classifying reactions (book ch04/m68710, the module this
game follows) is taught here, recognition only. A practice card beside the phases, not a fifth
phase: nine equations, each an útfellingarhvarf, sýru-basa hvarf, redox-hvarf or brunaefnahvarf
(`src/data/reaction-types.ts`, `ReactionTypesScreen.tsx`). No oxidation number is worked or named
(the notes say which atom gives electrons, since 2026-12-26) and no pH is computed. The items are picked to catch the look-alikes: a solid forming from a metal and a
solution (Cu + AgNO₃) or from two elements is redox, a solid dissolving in acid (Mg(OH)₂) is
acid–base, a metal in acid (Zn + HCl) is redox, and a combustion is also redox, which the teaching
page, its note and the first verdict on `Redox-hvarf` say.
A test holds that every non-precipitation item forming a solid carries a note. The run ends
`N af M rétt`, kept as `flokkarCorrect`/`flokkarTotal`; since 2026-12-22 a wrong first try gets
`Reyna aftur`, a right second try counts, and a second wrong try shows the answer uncounted. `brunaefnahvarf` is `ordabok.md`'s (Siggi, 2026-08-27) where the
book writes `brunahvarf`; `sýru-basa hvarf` is the book's.

## The drawings (2026-12-26)

Shaded, as `docs/drawing-style.md` says. Nærmynd's glass is the shared `Beaker`, its ions `token`
balls in the colours of `data/naermynd-colors.ts` and its PbI₂ units yellow `Crystal`s. Kanna's
glasses are the same `Beaker`, and **they show the real colours since then**: a blue CuSO₄ solution,
black CuS, red-brown Fe(OH)₃. `data/litir.ts` holds them, the words beside the glass name them too,
and `litir.test.ts` holds the two to each other. A glass with a precipitate also differs in shape, by
the layer on its bottom and the grains above it. The marks of Hvað er í glösunum? are the shared
`GlassMark`, always with a white solid, since its colour would name some of the glasses.

## The clarity review (2026-12-26)

Every screen was read cold with the five questions of `docs/game-ux-standard.md`. What changed:

- **Part 3's opening page asks the scenario's own three questions,** in the words the scenario uses
  (`QUESTION`), each with the way to its answer. It had four steps in other words, and one of them
  pointed at rules the section did not show.
- **The book's rules are one component,** `components/Leysnireglur.tsx`, closed under part 1's
  ladder, every scenario of part 3 and Hvað er í glösunum?. There were two copies of the table, and
  part 3 had none. It says what Hg₂²⁺ is. **Part 2 has none on purpose:** there the rules are the answers.
- **Part 2's rule options end `, með undantekningum.` where they have exceptions** (`optionText`).
  `Torleyst` beside `Súlföt (SO₄²⁻) eru auðleyst.` read as two answers that could not both be right.
  Which ions the exceptions are is still the student's to know. Every verdict names the half that
  was right, and a group-1 or NH₄⁺ salt whose anion's row was picked is told why that row is not it.
- **`context` says what is seen, and nothing else** (`data/problems.ts`). Kanna prints it before
  any rule or equation is taught, and part 3 after the verdict, so it uses neither `auðleyst` nor
  `meðjón` and never points at another part of a screen. `problems.test.ts` holds the words. Part 3
  leaves it out where it would say what the verdict just said.
- **Hvers konar hvarf? speaks of electrons given and taken,** not of `oxunartala`, which the first
  year has not met, and its coefficients stand against the formula (`2KI`).
- **Part 1:** the last box is the shared `InfoBox`, not a green one, since green is a verdict's
  colour; the crossed-out ions are said to be crossed out; the rule sheet's sentence no longer says
  `Engar undantekningar.` before the student has chosen a word.
- **Hvað er í glösunum?:** the key's glasses stand on the cells' own colours, and a wrong name reads
  `þitt svar: NaCl`.
- **Nærmynd:** the slider opens on a whole mmól (`IODIDE_FREE_START`), since at 2,5 the picture
  rounded both the lead left and the lead fallen out up and showed one too many. M, mmól, (aq) and
  (s) are explained in the first scene. A crossed-out equation breaks at its arrow only. The
  prediction gives no amounts, since the scenes that explain mmól come after it, and `meðjón`
  stands in the key and the table from the third scene, which says what it means.
- **A rule's exceptions are a list,** `Undantekningar: Ag⁺, Pb²⁺ og Hg₂²⁺.`, in the book's table
  (`exceptionText`) and in the rule the student builds (`ruleSentence`).
- **The steppers in part 3 are `aria-disabled` at a limit,** so a tap at the limit does not drop focus.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: the three equations of one reaction, which mixtures precipitate and why, and a drawing of the glass. Nothing is counted, so it ends
`Lokið`. The screen is shared (`@shared/components/PaperTasks`). Every number is worked out from the
ones printed before it, and none comes from a class test. `paper-tasks.test.tsx` plays the section
and works out every sum again.

## Open

- **Acetate, bicarbonate and chlorate are in the book's table but not in the ion pool.** Nothing
  needs them yet, and each would need a name ruling before it could be rendered.

Ruled 2026-10-23 (decisions item 50, option a): **which rule "decides" a group-1 carbonate,
chromate, phosphate or sulfide.** part 2 asks "Hvaða regla ræður því?" and accepts every row whose own
statement settles the compound (`decidingRules` in `src/engine/precipitation.ts`) — so NaNO₃ takes
the group-1 row or the nitrate row, and KCl and NaF likewise. The carbonate row for Na₂CO₃ (and the
same for K₂CrO₄, Na₃PO₄ and (NH₄)₂S) stays rejected, although BaSO₄ is graded right through the
sulfate row's exception: that row's face states the opposite verdict, and the drill's point is that
group 1 always wins. Held by `aefa-rule-grading.test.tsx`, which fails if the anion row is accepted.
