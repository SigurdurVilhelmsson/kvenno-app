# Rafgreining

What a power supply can force a cell to do. The student sees a galvaníker turned round, works out
what forms in a molten salt and in a solution, finds what the mass on a spoon follows, and counts
electrons from the current to the grams and back.

**Built 2026-12-28 for EFNA3RL05**, the spring elective, week 10 (Brown 20.9; the Icelandic book's
kafli 17, `m68827`). It is the fifth node of the elective's `Námsleiðin`: Rafeindabygging →
Lotubundnir eiginleikar → Oxun og afoxun → Galvaníker → **Rafgreining**.

## What is on the menu

| Card                     | What the student does                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kanna                    | Raises a power supply against a cell of sink and kopar until the electrons turn, and predicts what forms in molten NaCl and then in NaCl dissolved in water. Not counted.                               |
| 1. Rafkerið              | Which electrode is which, where the ions go and what forms in a molten salt. 8 items.                                                                                                                   |
| 2. Vatnslausnir          | Whether the salt or the water reacts, read from a table of E°. 9 items.                                                                                                                                 |
| Hvað ræður massanum?     | Silvers a spoon at three currents for three times until two different ways give the same mass, and predicts the copper in a second cell on the same current. Opens the way to `Q = I · t`. Not counted. |
| 3. Frá straumi til massa | The largest part: mass, time, current, a gas, an ion's charge and how much of the current did the work. 9 items.                                                                                        |
| 4. Rafhúðun og ál        | How a spoon is connected, what becomes of the silver in raw copper, and why ál is made from molten súrál. 8 items.                                                                                      |

## Where the numbers come from

| Data                                              | Source                                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| E° (`@shared/data/electrode-potentials`)          | The Icelandic book, viðauki L (`m68870`), the table Galvaníker reads                |
| Charge, moles and grams (`engine/rafgreining.ts`) | `Q = I · t = n(e⁻) · F`, F = 96 485 C/mól                                           |
| Molar masses (`@shared/data/elements`)            | The site's own table, to the two decimals printed beside each task                  |
| Litres of gas in a mole                           | 22,4 L at 0 °C and 1 atm, as `1-ar/molmassi` teaches it                             |
| Chlorine from salt water against the table        | The Icelandic book, `m68827`, which says both gases form at ordinary concentrations |

**Every key is worked out from what stands on the screen,** so a student who types the printed numbers
into a calculator gets the key. The figures in the tasks are the game's own.

## Choices

- **A spoon to silver is the only thing to try out,** and it is a search and no lab: two choices, a
  picture and a table. The class has no lab on this week's subject.
- **What reacts in water is read from E° at staðalaðstæður,** as in both books. The Icelandic one
  calls such a voltage a rough estimate, since no real cell stands there, so the tasks keep to ions
  with a clear gap to water.
- **Yfirspenna has no name in the game.** Chloride stands as the one exception, with the reason in a
  sentence: oxygen forms so slowly. The task on it says that the salt water is saturated, since a
  weak solution gives both gases.
- **An answer may be 2 % off.** The size of F and the molar masses are printed beside every task.
- **The class's own tests and Brown's exercises are not in the game,** neither the questions nor the
  numbers. They showed what kinds of task to train.

## Other numbers on each run (2027-01-01)

The items with numbers have a second version that comes on the next run, so a second run does not test
memory. Each is written out in the data and held by the same tests as the first. The rule is in
`docs/game-ux-standard.md`, under Leystu á blaði.

## Layout

The game holds the pages and the data. The practice loop (`ItemPractice`), the teaching page before it
(`TaughtSection`), the uncounted pages (`UncountedPages`), the table of E° (`PotentialTable`) and the
drawing of a galvaníker (`Cell/GalvanicCell`) are shared. `components/RafkerPicture.tsx` draws one
rafker, or two in a row, from what each electrode is made of and what has formed on it, and
`AlverPicture.tsx` a cell in a smelter.

## Tests

`rafgreining.test.ts` checks the engine against the book's worked examples and holds every key to the
numbers printed beside it. `items.test.ts` checks that every item has one answer, takes it, turns down
0, double and half of it, and gives nothing away in a first verdict. `sections.test.tsx` and
`kanna-and-menu.test.tsx` play every part through its buttons.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: a rafker drawn and labelled, the mass a current lays down, and the time a mass takes. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C97: the wording, which Claude drafted, and the choices above.
