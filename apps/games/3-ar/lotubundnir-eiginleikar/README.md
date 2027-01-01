# Lotubundnir eiginleikar

Why atoms shrink from left to right, why natríum gives an electron away and klór takes one, and what
an element's place says of its oxide. One number carries all of it: virk kjarnhleðsla, the effective
nuclear charge.

**Built 2026-12-28 for EFNA3RL05**, the spring elective, weeks 2 and 3 (Brown 7.1 to 7.6; the
Icelandic book's kafli 6). It is the first of the games Siggi chose that day ("All, in course
order"), and the first node of the elective's own `Námsleiðin`: Rafeindabygging → **Lotubundnir
eiginleikar** → Oxun og afoxun. It is on the one interface for games from the start.

## What is on the menu

| Card                              | What the student does                                                                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kanna                             | Two predictions on the size of atoms, then a search among four numbers for the one that follows it. Virk kjarnhleðsla is named only when it is found. Not counted.                                                       |
| 1. Virk kjarnhleðsla              | The simple count, protons minus core electrons, for atoms and ions, and what it says of size and ionisation energy. 9 items.                                                                                             |
| 2. Regla Slaters                  | Two items for each of O, Na, Si and K: where the other electrons are, then the number. The page before them works F. Last, why the number alone does not explain K against Na. 9 items.                                  |
| 3. Línurit frá Li til Ar          | The student sets points on the graph by both methods, says where Na lands before setting it, and tells four unnamed lines apart. Then a page to explain the graph in words of their own, beside a model answer. 9 items. |
| 4. Stærð atóma og jóna            | Radii from bond lengths and back, orders of size, metal or nonmetal from how the balls change, isoelectronic ions. 8 items.                                                                                              |
| 5. Jónunarorka og rafeindasækni   | Orders, the jump in a row of ionisation energies, and the places where a subshell breaks the trend. 9 items.                                                                                                             |
| 6. Málmar, málmleysingjar og oxíð | Metallic character from ionisation energy, ionic or molecular oxides, basic or acidic. 9 items.                                                                                                                          |
| Óþekkt frumefni                   | An element found on the periodic table from what is said of its electrons, ions or oxide. 8 items.                                                                                                                       |
| Ljós frá örvuðum rafeindum        | Three predictions and a search for the energy difference behind natríum's yellow. For the flame tests. Not counted.                                                                                                      |

## Where the numbers come from

Nothing a student calculates is stored: `engine/kjarnhledsla.ts` counts both kinds of virk
kjarnhleðsla off the configuration in `@shared/engine/electrons`, and `engine/ljos.ts` turns an
energy into a wavelength with the exact constants.

| Data                                                      | Source                                                                                       |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Ionisation energies, electron affinities (`data/orka.ts`) | The Icelandic book, kafli 6, `m68735`: its two figures, and its table of successive energies |
| Covalent radii printed on screen (`BOOK_RADIUS`)          | The same section                                                                             |
| Covalent radii that only set the size of a ball           | Pyykkö and Atsumi 2009 (`data/radii.ts`), since the book has too few                         |
| Ion radii (`ION_RADIUS`)                                  | Shannon 1976, the source of the two the book gives                                           |
| The more exact line on the graph (`data/clementi.ts`)     | Clementi and Raimondi 1963                                                                   |
| Bond length of ICl                                        | NIST Chemistry WebBook                                                                       |
| Acidic and basic oxides                                   | The Icelandic book, kafli 18, `m68832` and `m68837`                                          |

**Three things the sources get wrong or leave out, so do not "correct" the game from them:**

- **Brown's graph of effective nuclear charge draws Slater's line 0,35 too low.** F stands at 4,9
  there and is 5,2 in the text beside it: the figure counts the electron itself. The line here is
  calculated, and `engine.test.ts` holds F at 5,20.
- **The Icelandic book's figure of electron affinities prints −20 for S,** where every other source
  has about −200, and −30 for Ne. Neither element is asked about in part 5.
- **Slater's own rule treats 1s, d and f electrons apart.** The class does not, so `shells` refuses
  an atom with d electrons rather than giving a number the taught rule does not give.

## Choices

- **Slater's rule follows Brown's chapter 7:** 0,35 in the same shell, 0,85 in the next one in and 1
  further in. A typed value may be 0,05 off.
- **A point on the graph may be 0,3 off,** and it moves in tenths by touch, mouse or arrow keys.
- **The four lines have letters in no order,** and the options stand in theirs, since a graph with
  letters is what a test shows.
- **Nothing marks the student's own explanation.** The page says so, and the model answer opens when
  the student asks for it.
- **An unknown element is right if every statement fits it,** so three elements answer one item and
  three another. A wrong pick is told the first statement it does not fit.
- **The class's own tests and Brown's exercises are not in the game,** neither the questions nor the
  numbers. They showed what kinds of task to train.
- **No flame colour is named but natríum's.** The class finds the others in the lab. The last
  prediction is on a metal without a name.
- **No virtual flame test,** for the same reason: trying is the point of that lab.

## Other numbers on each run (2027-01-01)

The items that name elements have a second version that comes on the next run, so a second run does not test
memory. Each is written out in the data and held by the same tests as the first. The rule is in
`docs/game-ux-standard.md`, under Leystu á blaði.

## Layout

`items.ts` has the four kinds of item (a choice, numbers, an order of size, points on the graph) and
`components/ItemPractice.tsx` plays all of them in the shared practice loop, so a numbered section is
a teaching page (`Teach.tsx`) and a list of items. `ZeffGraph.tsx` draws every graph. A point is a
slider on its element's own line, so the page still scrolls under a finger elsewhere.

## Tests

`engine.test.ts` checks both counts against Brown's worked numbers and against Clementi's.
`items.test.ts` checks that every item has one answer, takes it, turns down 0, double and half of it,
and gives no answer away in a first verdict. `orka-oxid.test.ts` balances every equation and finds
the jump again from the numbers. `othekkt.test.tsx` lists which elements fit each item and tries every
wrong element of the 118. `ljos.test.tsx` allows natríum's light at one setting only.
`sections.test.tsx` and `kanna-and-menu.test.tsx` play the screens through their buttons.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: Slater's rule for two atoms of one period, the graph of virk kjarnhleðsla explained in words, and four ions of one electron count put in order. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C87: the wording, which Claude drafted, and the choices above.
