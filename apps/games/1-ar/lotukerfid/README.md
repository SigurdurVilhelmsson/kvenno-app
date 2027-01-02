# Lotukerfið

Chain position 2 of 10 in Year 1, between Einingagreining and Nafnakerfið. The game teaches how to
read the periodic table: finding an element by name or by position, telling metals from non-metals,
the main groups and the three periodic trends, and counting the protons, neutrons and electrons of
an atom.

## Structure

The menu opens on Atómsmiðjan and the practice Smíðað eftir pöntun (below), then part 1, then
Mynstrið (below), then parts 2 and 3. None is gated; any can be opened from the menu. Each part opens with a teaching screen and
then plays a fixed number of generated questions. The last card, marked `Tilraun`, is the class
lab Frumefnatilraunin (below).

| Part | Menu name                            | What it asks                                                                                                                                                                                          |
| ---- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `Atómbygging`                        | 12 questions: 2 each of protons, electrons, neutrons (typed) and identify-by-particles (tap the cell) from the 36 elements of periods 1–4, electrons in an ion, and average atomic mass from isotopes |
| 2    | `Þekkja frumefni`                    | 10 questions from all 42 elements: 4 find-by-name and 3 find-by-position (tap the cell), 3 name-by-symbol (four options)                                                                              |
| 3    | `Flokkar og lotubundnir eiginleikar` | 10 multiple-choice: 4 classify (`málmur` / `málmleysingi` / `hálfmálmur`), 2 order three elements by `meðalatómmassi`, 2 group properties (of 4), 2 periodic trends (of 12)                           |

The two trend questions in a part 3 run come from different trend types (`atómradíus`,
`jónunarorka`, `rafneikvæðni`), and the two group questions are drawn without repeating.

**Icelandic only since 2026-12-24** (Siggi's ruling for the nine games that had a language
switcher). The switcher, `useGameI18n`, `src/i18n.ts` and its English and Polish text are gone. The
menu's Icelandic is written in `App.tsx`. `icelandic-only.test.tsx` holds the menu to Icelandic
whatever `kvenno-language` holds in the browser, and `switcher-earns-its-place.test.ts` keeps the
switcher out.

**The game is on the one interface for every game (`docs/game-ux-standard.md`, 2026-12-22).** The
menu is `MenuCard`s under one sentence; each level opens with `SectionBar` (the site header is
on the menu only), a teaching page ending `Byrja`, the practice loop on `usePracticeRun` and
`PracticeActions`, and the shared `ResultScreen`.

- **A pick, then `Athuga`.** A tap on a cell or an option picks it (ringed in orange) and can be
  changed; nothing is checked until `Athuga`. Part 1's counts and average mass are typed. Before
  the rework a tap on a cell was the answer.
- **Two tries.** A wrong first try gets `Reyna aftur` and `Næsta` and a reason that does not give
  the answer (below); a right second try counts; a second wrong try prints the answer. A part 3
  trend question has two options and so one try.
- **No cell or option is coloured right or wrong.** Green and red are the verdict panel's. Once the
  answer is out its cell is ringed in blue, and what a question masks (part 3's colours or masses,
  part 1's masses) stays masked until then, so a second try cannot be read off the table.
- **One counted run per level.** `SectionBar` shows the position (`3/10`), the level ends
  `N af M rétt` with `Til baka í valmynd` and `Æfa aftur` (a fresh draw), and the result is recorded
  as that screen opens. The menu card keeps the best run; a level finished before runs were counted
  shows `Lokið`. Progress is saved under `lotukerfidProgress`.
- Part 1's typed counts are `type="number"` read through `parseStudentNumber` and must equal the
  key exactly; the field is on the count allow-list in
  `packages/shared/utils/__tests__/decimal-input.test.ts`. Text that is not a number is asked for
  again in a `role="alert"` line and uses no try.

`second-try.test.tsx` plays each level through the loop, and `phone-scroll.test.tsx` holds where
focus and the page go at each step.

## Atómsmiðjan and Smíðað eftir pöntun (2026-12-25)

Part 1 asks for the protons, neutrons and electrons of an atom, and nothing in the game let a
student change them. These two sections stand first on the menu.

**Atómsmiðjan** (`data-level-card="atom"`, never counted, ends `Lokið`). Three predictions add one
particle each to kolefni-12: a proton (another element), a neutron (only the mass number), an
electron (only the charge). Then the student has the plus and minus buttons and looks for four
things on a list: another element, an isotope of carbon, a cation and an anion. The way on comes
once all four are found.

**Smíðað eftir pöntun** (`data-level-card="pontun"`, `N af 8 rétt`). An order in words and an atom to
start from, usually the wrong one: `Smíðaðu jón með 10 rafeindir, hleðsluna 3+ og massatöluna 27.`
The readouts of Atómsmiðjan are not shown, since they would answer the order. Two tries; the
student's atom stays as it was after `Reyna aftur`.

- **An atom is its three counts** (`utils/atom.ts`), and everything on screen is worked out from
  them: element, atomic number, mass number, charge, symbol and shells. Nothing is stored twice.
- **The first twenty elements only,** which is where the shells fill 2, 8, 8, 2.
- **An order lists what it asks for** (`asks` in `data/atomsmidja.ts`), and a test tries every atom
  the buttons can make to hold that exactly one fits. A first wrong try is told about the first of
  the asks it misses, in the counts of the atom the student made, never the one ordered.
- **The hint is the three definitions,** which leave the work to do, so it costs nothing.
- **Counts take the singular again at 21** (`21 nifteind`), which the neutrons can reach. `countOf`
  and `countAgainst` write every count.
- **A line on the list becomes a new node when it is met** (its `key`). Under reduced motion the
  bold of a reused one comes a frame late, and the line it wraps onto pushed `Áfram` off a phone
  held sideways.

`atomsmidja.test.ts` holds the arithmetic, the wording and the orders;
`atomsmidja-screen.test.tsx` plays both sections through the menu.

## Mynstrið (2026-12-25)

The levels ask a student to read the periodic table, and nothing said why it has the shape it has.
Mynstrið (`data-level-card="mynstur"`, never counted, ends `Lokið`) stands before part 2, and in it
the student builds the table from two numbers: the atomic mass, and how many hydrogen atoms one
atom binds.

| Page | What the student does                                                                      |
| ---- | ------------------------------------------------------------------------------------------ |
| 1    | Lays sixteen elements out in rows of 5, 6, 7 or 8; at 7 every column agrees                |
| 2    | Adds arsen, selen and bróm, leaving 0, 1 or 2 places empty before them; at 2 all three fit |
| 3    | Predicts what the element missing under kísill is like, and germaníum is put there         |
| 4    | Predicts where argon belongs, though it is heavier than kalíum: the eðalgös, by sætistala  |
| 5    | Predicts how many electrons kalíum has in its outer shell, which is why a column agrees    |

- **The pattern is worked out, not stored** (`data/mynstrid.ts`). `matchingColumns` and `fitting`
  read the game's own elements, so a page cannot claim that a column agrees when it does not. The
  tests try every length and every number of gaps the student is offered.
- **The noble gases are left out of the first three pages,** as they were unknown in 1869. With
  them the rows are eight long, so do not add them to page 1.
- **The ten hliðarmálmar are left out, and the page says so,** since they would break the pattern on page 2.
- **Hydrogen and helium are not in the table.** Hydrogen is what the others are counted by.
- **A tick under a column is the only mark on the table,** and means that the lower numbers agree, not that the
  choice is right. The key says so, and the cells are coloured by the number
  of hydrogen atoms, which each cell also prints.
- **The lower number in a cell changes on the last page** from hydrogen atoms to electrons in the
  outer shell, and the upper one on page 4 from atomic mass to atomic number. The line under the
  table says which is which, and each cell says it to a screen reader.

`mynstrid.test.ts` holds the pattern and the numbers in the sentences;
`mynstrid-screen.test.tsx` plays the section through the menu.

## Frumefnatilraunin (2026-12-24)

The class lab _Frumefnin og lotukerfið_ of EFNA2AT02, last on the menu
(`data-level-card="frumefni"`, best run saved as `frumefniCorrect` and `frumefniTotal`). Fifteen
steps: fourteen counted items (`N af 14 rétt`) and one prediction.

| Steps  | What the student does                                                                  |
| ------ | -------------------------------------------------------------------------------------- |
| 1 to 9 | Names what is in a numbered glass by picking its cell in the periodic table            |
| 10     | Marks every málmleysingi of the nine, which fills the Mæliblað's last column           |
| 11     | Picks the other one of the nine that shares a flokkur with blý                         |
| 12, 13 | Sorts five of them into boxes A to D by lustre and 1 to 4 by heft (the worksheet's C)  |
| then   | Predicts where kolefni and brennisteinn stand in the periodic table, set against kopar |
| 14     | Says what the small table and the periodic table show together                         |

- **Files:** `data/frumefnabekkur.ts` holds every word and every rule,
  `components/Frumefnabekkur.tsx` the screen and `components/FrumefnabekkurViews.tsx` its
  drawings (the glass, the list of nine, the rows of boxes, the small table). Code names keep
  `bekkur`; a student reads `tilraun`.
- **The levels are not touched.** The screen uses `TableFrame` and `PeriodicTable` through the
  props they had, so a glass is answered as part 2 is: a pick on the table, then `Athuga`.
- **Where an element stands and what kind it is come from `data/elements.ts`,** never from a
  second list. The pair that shares a flokkur is found, and the file refuses to load unless
  exactly one pair of the nine does. What is seen and felt in each glass is invented and waits on
  the teacher (`docs/REVIEW-QUEUE.md` C62).
- **Part C is marked by rules, not by one order,** since the worksheet lets elements share a
  box. A first wrong row is told the first rule it breaks, in the student's own boxes; a second
  wrong try prints one row that is right.
- **A first wrong pick is told about the element picked,** as a handbook describes it, to set
  beside the glass. Item 10's first verdict says only which way the marks are off: what to look
  for is its hint, and a verdict that repeated it was too tall for a phone on its side.
- **A glass left after one wrong try is still written on the Mæliblað,** because the later
  items read the whole table.
- **In a phone check the table is named by its card** (`[data-table-card]`). The table is a grid
  as wide as its scroll box, so once that box has scrolled sideways the grid's own box is off
  screen while its cells are on it.

`frumefnabekkur.test.ts` holds the data and the rules, `frumefnabekkur-screen.test.tsx` plays the
screen, and thirteen states stand last in the game's list in `e2e/mobile-game-screens.ts`.

The tables are drawn by `components/PeriodicTable.tsx`, one shared 18-column table: part 2 and part
1's identify-by-particles take the answer as a pick on it, and part 3 shows it as a non-interactive
locator. Below `md` it scrolls sideways inside its own box.

**One column or two (the shared `TableFrame`).** On a laptop (`useIsWide`) and on a phone on its
side (`usePhoneOnSide`) the table has the right column to itself and the question, the control, the
verdict and the action row are on the left, so `Athuga`, the verdict and `Næsta` are on screen with
the table at 1366 by 768. Elsewhere there is one column: the table between the question and the
options, or under the action row for a typed question. What had to give for the laptop:

- The table is `sticky` on a laptop. The longest part 1 verdicts make the left column taller than
  the window; the page then moves up to about 160 px to the action row and the table stays put.
- Part 2's element card (number, mass, category) is printed under the verdict in one column only.
  Beside the table the answer is ringed in the table itself, with the same data in its cell.
- A caption that says what is masked sits in the table's empty block (periods 1 to 3, groups 3 to 12) from `md` up (`note` on `PeriodicTable`), and the legend keeps its height while hidden, so
  the table does not grow when the answer comes out.
- Options are set closer on a laptop (`dense` on `Choices`).

On a phone the first question, a pick and a verdict each bring `Athuga` or `Næsta` on screen where
it was under the fold; a part 3 question still opens with its options one scroll below the table.

## What matters before touching it

**Neutrons are counted from a named nuclide, never from the rounded mass.**

- **Fixed by Phase 1 (2026-08-18):** part 1 taught `round(atomicMass) − Z` as the method, which
  is false wherever the rounded average names a nuclide that is not the most abundant one. Every
  element in `data/elements.ts` now carries a `massNumber` (NIST, cross-checked against CIAAW).
  Live keys changed for Ni, Cu, Zn, Ga, Ge, Se and Br. `data-integrity.test.ts` pins all eleven
  elements where rounding is wrong (Ag, Ba, Hg and Pb too, outside the draw pool) and checks the
  other 31 against the rounded mass, so a positional slip in the data shows.
- **The question names the isotope** (`Hversu margar nifteindir hefur kopar-63 (Cu-63)?`), decided
  2026-08-18: with the rounding rule gone, the mass number had no other route onto the screen. The
  hint and the intro both say the mass number is the number in the isotope's name, not the
  `meðalatómmassi` printed on the table.

**Part 3's table does not answer its own question (B15, 2026-08-27).** Whichever datum the question
asks about is masked until the answer is out, so also under a first wrong try (2026-12-22): category
colours for classify and group questions, masses for order-by-mass. The caption says which is
hidden. `level2-no-answer-leak.test.tsx` guards it.

- **Masking the masses left the order-by-mass items answerable only by the rule the intro teaches**
  (mass rises with `sætistala`), and inside the period 1–4 pool Ar/K and Co/Ni break that rule.
  `makeOrderQuestion` builds each triple so it cannot contain an inverted pair (`hasMassInversion`),
  and the intro names both exceptions. The second test in `level2-no-answer-leak.test.tsx` holds it.
- **The options do not give the answer away either** (2026-09-23): the right group-property option
  was the only one carrying a group number; the wrong orderings never led with the heaviest
  element; and a run could ask the same group question twice. `level2-options.test.ts` guards all
  three.

**Periodic trends came from the 2026-08-27 harvest.** Twelve comparisons, four per trend, are in
`data/trends.ts`; every pair shares a period or a group, since the rules the level teaches do not
settle a diagonal comparison. `trends.test.ts` derives each answer from the two elements' positions
rather than reading the stored key, refuses a diagonal pair, and pins the two corrected terms
(`atómradíus`; `virk kjarnhleðsla` as the cause, not the nuclear force). See `HARVEST.md`.

**A wrong answer gets a reason (2026-08-27).** `utils/misconceptions.ts` fills the `FeedbackPanel`
misconception slot: part 1 reads the number typed (mass number given for protons, protons given for
neutrons, and so on), part 2 reads where the wrong tap landed (same `lota`, same `flokkur`, the
neighbouring cell), and part 3 names the confusion each question type invites. Each returns
`undefined` when it cannot read the answer. `misconceptions.test.ts` guards it.

**The reason under a first wrong try never gives the answer (2026-12-22)**, since a second try
follows. Part 2 names the cell picked and where it stands, or what the name picked is the symbol of
(`firstTryText` in `Level1.tsx`); part 3 gives the rule for the kind of question
(`level2FirstTry`), and its misconception text, which lists the metalloids, waits for the answer;
part 1 says what the number given shows, or the rule (`firstTryText` in `Level3.tsx`), and four
texts in `misconceptions.ts` that printed `A − Z` now say it in words. The worked answer, the
particle counts and the isotope table come with the answer. `first-try.test.ts` builds every
question many times over and reads the reason for every likely wrong answer.

**An opened hint stays until the question is left, and nothing in the question changes at
`Athuga`.** What disappears at `Athuga` moves everything under it, under a thumb.

**Fixed 2026-09-23, each with a test:**

- Part 1 read its field with `parseInt`, so `6.5` graded as `6` and was marked right; the templates
  also put a nominative name where the sentence needed another case, and wrote `1 róteindir`
  (`level3-answers.test.tsx`, which checks number agreement for every element in the pool).
- Names inside sentences were capitalised (`Hvar er Natríum (Na) …`). `nameInSentence` lowers them
  (`names-in-sentences.test.ts`).
- Every number on screen goes through `formatDecimal`: table cells, part 2's element card and part
  3's order explanation printed a decimal point (`decimal-comma.test.tsx`).
- Part 1's intro put the `sætistala` at the bottom of a cell and the mass at the top, the reverse of
  the table it draws (`table-reading.test.tsx`).
- Part 2's name-by-symbol and part 1's identify-by-particles did not mark the student's wrong pick
  (`answer-marking.test.tsx`; since 2026-12-22 it holds the orange pick and the blue answer cell).

**Terminology.** `icelandic-text.test.ts` scans the game's own source for the words found here on
2026-09-23 (a second word for proton, a coined word for the relative atomic mass, `g/mól` for a
number the textbook gives in amu, phrases that do not agree, and others), each with what to write
instead. The platform rows cover the rest: `sætistala`, `hvolf` (the old word swept here
2026-08-27), `hliðarmálmur`, `málmleysingi`, `eðalgas` (neuter: `Eðalgös` in the legend and the
intro), `nitur`, and `Tregur málmur` / `Tregir málmar` (decision 21, 2026-10-02). **The two letters in a
cell's corner are never the symbol of an element** (`CATEGORY_ABBR`, 2026-12-26): `Al`, `Tm`, `La` and `Ac`
were, and are `Ak`, `Tr`, `Ln` and `An`. The legend calls the plain non-metals `Aðrir málmleysingjar`, since part
3 counts halogens and noble gases as málmleysingjar too (decision 35); `table-reading.test.tsx`
checks the legend against `getClassification`.

**Ions and average atomic mass came from the book, 2026-11-15** (year-1 plan item 12). Both are
in `ch02/m68692` and neither was anywhere in the game. Part 1 now asks for the electrons in an ion
(`data/ions.ts`: the ions the main groups form, named as `1-ar/nafnakerfid` names them, the count
derived as Z − charge) and for an average atomic mass (`data/isotopes.ts`: the book's own samples,
boron, solar-wind neon, magnesium, chlorine and copper, with its numbers as printed and the answer
derived). The average is typed with a decimal comma (`DECIMAL_INPUT_PROPS`), counted right within
0,02 amu, which takes the book's `10,8` for boron and rejects the plain mean, the commonest mass
number, a sum not divided by 100, and the table's 20,18 for the solar-wind neon. **The table's masses
are hidden on that question until it is answered**, since the table prints the very number asked
for, as part 3 hides them for order-by-mass. `isotopes-ions.test.ts` holds all of it.

## Layout

```
src/App.tsx                      menu, chain string, best run per level (key lotukerfidProgress)
src/components/Level1.tsx        part 2 (the code and the saved progress keep the old numbers): generateQuestions, hint, first-try and feedback text
src/components/Level2.tsx        part 3: the four generators, GROUP_QUESTIONS, masking
src/components/Level3.tsx        part 1: particle questions, typed or picked answers, first-try text
src/components/TeachingPage.tsx  a level's teaching page: SectionBar, card, Byrja
src/components/Choices.tsx       the options as a radiogroup
src/components/PeriodicTable.tsx the shared table, legend, sideways scroll on a phone
src/components/AtomsmidjaScreen.tsx  Atómsmiðjan: three predictions, then the workshop
src/components/PontunScreen.tsx  Smíðað eftir pöntun: the eight orders
src/components/AtomViews.tsx     the atom drawn, its symbol and numbers, the steppers
src/components/MynstridScreen.tsx  Mynstrið: two pages to try things on, three predictions
src/components/PatternTable.tsx  the table the student lays out, with ticks and gaps
src/components/Frumefnabekkur.tsx, FrumefnabekkurViews.tsx  Frumefnatilraunin, the class's lab
src/data/elements.ts             42 elements with massNumber, categories, labels, nameInSentence
src/data/trends.ts               TREND_INFO and the 12 TREND_QUESTIONS
src/data/ions.ts                 the 12 ions part 1 asks about
src/data/isotopes.ts             the book's five isotope samples and averageMass
src/data/atomsmidja.ts           wording, predictions, finds and orders of the two atom sections
src/data/mynstrid.ts             the pattern worked out from the elements, and the wording
src/data/frumefnabekkur.ts       the lab's samples and wording
src/utils/atom.ts                an atom as three counts: element, mass number, charge, shells
src/utils/misconceptions.ts      the misconception text for all three levels, level2FirstTry
src/__tests__/                   answer-marking, atomsmidja, atomsmidja-screen, data-integrity,
                                 decimal-comma, first-try, frumefnabekkur,
                                 frumefnabekkur-screen, icelandic-only, icelandic-text,
                                 isotopes-ions, level2-no-answer-leak, level2-options,
                                 level3-answers, misconceptions, mynstrid, mynstrid-screen,
                                 names-in-sentences, phone-scroll, second-try, table-reading,
                                 trends; next-guard-clock.ts and play.ts are helpers
HARVEST.md                       the 2026-08-27 periodic-trends harvest; current
```

Run the tests from the repo root: `pnpm exec vitest run apps/games/1-ar/lotukerfid`.

## The drawings (2026-12-26)

The atom, the nine glasses of Frumefnatilraunin and what lies in them are shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling).
A lump has a lit face, a strip and a nail a bright edge, and iodine and sulfur lie as
grains, each in the element's own colour (`FrumefnabekkurViews.tsx`). The number of a glass stands
beside it in words, never on it. The periodic tables are tables and keep their flat colours.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: protons, neutrons and electrons counted, massatala told from atómmassi, and the ion an element forms from its place in the table.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **What the move to the one interface left for Siggi** is in `docs/REVIEW-QUEUE.md` C34, under
  Lotukerfið: the drafted reasons, two tries where there was one, the element card in one column
  only, and the fit on a laptop and a small phone.
- **The options are the game's own `Choices`**, written before a shared option list was on main.
  Move to the shared one when it is there.
- **Two August review findings with no ruling**, both in `apps/games/1-ar/CURRICULUM_REVIEW.md`:
  the 42-element table has no Sn or Xe, while `1-ar/nafnakerfid`, the next node, asks for SnO₂ and
  XeF₄ (`:221`); and the table is an answer widget or a locator, never something to explore (`:208`,
  now partly out of date, since part 1's identify-by-particles takes a tap).

**Closed.** The legend's plurals were built by appending to the singular and read as non-words
(fixed 2026-08-27, `docs/README.md`); the empty period-7 row was kept as a placeholder strip on a
phone (`docs/REVIEW-QUEUE.md`, vertical-scroll item 3, settled 2026-10-23); and the table's `role="grid"` with no rows became a
labelled group of buttons (2026-10-02, PR #82, checked in `table-reading.test.tsx`).

## Leftovers

Not recorded anywhere else; found while writing this file.

- **The `lanthanide` and `actinide` categories have no element**, so `Lantaníð`, `Aktiníð` and
  their colours and cell abbreviations are never drawn; the legend leaves them out. Decisions item
  21 records the labels as unused.

## The clarity review (2026-12-26)

Every screen was read cold with the five questions of `docs/game-ux-standard.md`. What changed:

- **The table numbers its lotur** (`data-period`), as it always numbered its flokkar. Part 2 asks by both.
- **The rule for a kind is the staircase of hálfmálmar,** with metals to the left of it and below it. "Left
  and middle" is wrong for ál, gallíum and blý, which are in the pool.
- **What a teaching page works through is not asked:** vetni in part 3's kinds, and in part 1 kolefni
  (`WORKED_ELEMENT`), Na⁺ and O²⁻ (`WORKED_IONS`) and bór (`WORKED_SAMPLE`). `level3-answers.test.tsx` holds it.
- **A hint carries the rule it refers to.** part 3's sent the student to a page that was closed by then.
- **The example in part 1's hint for nifteindir is kolefni-13,** since no question's answer is 13. With
  kolefni-12 it printed the answer for natríum-23 (`first-try.test.ts` found it).
- **Atómsmiðjan's line is about the atom on screen,** worked out on every press, so it cannot speak of one the
  student has left.
- **On a phone** the drawing's note stands under the workshop's list, since the first prediction fills the screen.
