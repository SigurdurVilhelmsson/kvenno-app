# Galvaníker

What a voltmeter shows when two metals stand in two solutions, why, and when it shows nothing. The
student works out the voltage of a cell, its energy, its equilibrium constant and what the
concentrations do to it, and ends on cells that do not work.

**Built 2026-12-28 for EFNA3RL05**, the spring elective, weeks 5 to 8 and 10 (Brown 20.3 to 20.6 and
20.8; the Icelandic book's kafli 17). It is the fourth node of the elective's `Námsleiðin`:
Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun → **Galvaníker**.

## What is on the menu

| Card                        | What the student does                                                                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kanna                       | Predicts a third voltage from two, looks for where the zero of a table could stand until it is clear that it may stand anywhere, and predicts which electrode loses mass. Not counted.        |
| 1. Kerið                    | Which electrode is the anóða, and where the electrons and the ions of the salt bridge go. 8 items.                                                                                            |
| 2. Kerritun                 | Writes a whole cell on one line from pieces, and reads one. 8 items.                                                                                                                          |
| 3. Oxarar og afoxarar       | Ranks both kinds from a table of E°, and says which substances react. 8 items.                                                                                                                |
| 4. Kerspenna, ΔG° og K      | The largest part: voltage, energy and equilibrium constant, forwards and backwards. 9 items.                                                                                                  |
| Hvenær stöðvast kerið?      | Predicts the voltage of a cell half used up, dilutes one side of a styrksker until the rule shows, and says what is left in an empty cell. Opens the way to the Nernst equation. Not counted. |
| 5. Nernst-jafnan            | The voltage at any concentration, and a concentration or a pH from a voltage. 9 items.                                                                                                        |
| 6. Tæring                   | Rust as a cell nobody built, and what protects iron. 6 items.                                                                                                                                 |
| 7. Rafhlöður og efnarafalar | Anode and cathode of a battery, what its size and the number of cells decide, charging, and how a fuel cell differs. 6 items.                                                                 |
| Hvað er að kerinu?          | Seven cells whose meter does not show what was worked out. The student finds the fault. For after the lab class.                                                                              |

## Where the numbers come from

| Data                                                           | Source                                                                                        |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| E° (`@shared/data/electrode-potentials`)                       | The Icelandic book, viðauki L (`m68870`), the table Kerspenna in `2-ar/redox-reactions` reads |
| Voltage, ΔG°, K and Nernst (`@shared/engine/cell`)             | F = 96 485 C/mól, 25 °C and 0,0592 V, as the book uses them                                   |
| Batteries and the fuel cell, their voltages and half-reactions | The Icelandic book, `m68825`                                                                  |
| Rust and how iron is protected                                 | The Icelandic book, `m68826`                                                                  |

**A student works from the two decimals printed beside the task,** so every key does too (`E` in
`engine/ker.ts`), and `ker.test.ts` holds the two ways to the same voltage for every pair used.

**The book's table differs from Brown's Table 20.1.** The class reads Brown, where E° differs by a few
hundredths for some couples. So every task prints the values it is to be solved with.

## Choices

- **No virtual lab.** The class builds a cell of its own from metals, salts and wires, and the trying
  is the point. The game trains the calculation before that lesson and the search for faults after it.
  Nothing in it says how to put a cell together.
- **Kerritun is built from pieces,** since no keyboard has a superscript. States such as (s) and (aq) are
  left out and the page says so. Platína is always among the pieces, whether the cell needs it or not.
  The order of two ions in one solution does not matter.
- **K may be 15 % off and ΔG° 1 %.** A K read from two decimals of a voltage cannot be held closer.
- **The Nernst equation stands with the common logarithm and 0,0592 V,** as in Brown and the book's
  examples. The form with ln is not shown.
- **Batteries have one short part** (Siggi, 2027-01-01), last of the numbered ones. The course plan gives
  them no calculation, so four of its six items are about what happens in the cell.
- **The class's own tests and Brown's exercises are not in the game,** neither the questions nor the
  numbers. They showed what kinds of task to train.

## Other numbers on each run (2027-01-01)

The items with numbers have a second version that comes on the next run, so a second run does not test
memory. Each is written out in the data and held by the same tests as the first. The rule is in
`docs/game-ux-standard.md`, under Leystu á blaði.

## Layout

The game holds the pages and the data. The practice loop (`ItemPractice`), the teaching page before it
(`TaughtSection`) and the picture of a cell (`Cell/GalvanicCell`) are shared, since `3-ar/lotubundnir-eiginleikar`
and `2-ar/redox-reactions` use them too. `components/cells.tsx` draws any two half-cells of
`engine/ker.ts`, `LineBuilder.tsx` is the tray for kerritun, `Ladder.tsx` the potentials on one scale and
`VoltageGraph.tsx` the voltage while a cell runs down.

## Tests

`ker.test.ts` checks the engine against the book's worked cells and accepts and refuses lines of
kerritun. `items.test.ts` checks that every item has one answer, takes it, turns down 0, double and
half of it, and gives nothing away in a first verdict. `sections.test.tsx` and
`kanna-and-menu.test.tsx` play every part through its buttons.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: a galvaníker drawn and labelled, from its voltage to K, and what a scratch does to a protective metal. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C96: the wording, which Claude drafted, and the choices above.
