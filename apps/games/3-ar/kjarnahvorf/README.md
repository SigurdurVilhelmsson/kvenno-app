# Kjarnahvörf

What keeps a nucleus together, and what becomes of one that does not hold. The student finds the
belt of stability, writes nuclear equations, judges how a nucleus decays, takes uranium to lead and
fires particles at nuclei.

**Built 2026-12-28 for EFNA3RL05**, the spring elective, week 11 (Brown 21.1 to 21.3; the Icelandic
book's kafli 21, `m68851` to `m68856`). It is the sixth node of the elective's `Námsleiðin`:
Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun → Galvaníker → Rafgreining →
**Kjarnahvörf**.

## What is on the menu

| Card                    | What the student does                                                                                                                                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kanna                   | Gives kolefni, kalsíum, tin and blý neutrons until each has a stable nucleus, sees the belt of stability, and predicts what a nucleus above the belt does and what is left when an alpha particle is gone. Not counted. |
| 1. Kjarnajöfnur         | How a nucleus and a particle are written, and that both sums hold in an equation. 9 items.                                                                                                                              |
| 2. Stöðugir kjarnar     | The ratio n/p, even numbers and the magic numbers, on nuclei to judge. 8 items.                                                                                                                                         |
| 3. Tegundir sundrunar   | How a nucleus decays from where it stands on the chart, and what stops each kind of radiation. 9 items.                                                                                                                 |
| Úranröðin               | Takes úran-238 to blý-206 one decay at a time, in any order, and finds that the counts always come out the same. Then predicts whether the series can end at blý-208. Not counted.                                      |
| 4. Geislasundrunarraðir | Counts the decays between two nuclei from the mass numbers and then the atomic numbers. 6 items.                                                                                                                        |
| 5. Frumefnabreytingar   | A particle is fired at a nucleus: the full equation, the short form and why a slow neutron gets in. 7 items.                                                                                                            |

## Where the numbers come from

| Data                                                                 | Source                                                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Which nuclei are stable (`@shared/data/nuclides`)                    | IAEA Live Chart of Nuclides, read 2026-12-28                                                                        |
| How each of the game's radioactive nuclei decays                     | The same                                                                                                            |
| The rules on n/p, even numbers, magic numbers and the kinds of decay | The Icelandic book, `m68851`, `m68852` and `m68854`                                                                 |
| What stops alpha, beta and gamma radiation                           | The Icelandic book, `m68858`                                                                                        |
| Flúor-18 made in Iceland for the jáeindaskanni                       | [Decode](https://www.decode.is/jaeindaskanni/), [Læknablaðið](https://www.laeknabladid.is/tolublod/2015/09/nr/5602) |

**Every nucleus and equation is written by `@shared/engine/nuclei` from its name,** `U-238`, so no
atomic number is typed by hand. `items.test.ts` puts each answer in place of its question mark and
adds up both sums, and holds every claim on stability to the table.

## Choices

- **Stability comes before decay.** The student finds the belt first, so that each kind of decay is
  seen as a way back to it.
- **The chart has protons across and neutrons up,** as Brown's does. The Icelandic book has them the
  other way. The class reads Brown's figure.
- **The table has 266 stable nuclei,** where the books say about 265. Tables differ on the few with
  half-lives too long to measure.
- **Úranröðin takes any order.** Nature's order is drawn afterwards. Taking the steps in another order
  shows why the counts can be worked out: only an alpha decay lowers the mass number.
- **The worked example of a series is neptúníum-237,** which has died out on Earth. The series of
  úran-235 is Brown's exercise and is not counted in the game.
- **Alpha, beta and gamma stand as α, β and γ** in the short form of a reaction and where three kinds
  of radiation are put in order, and as words everywhere else.
- **Half-life waits for the next game.** One item, on radíum in old rock, gives the time and asks for
  the reason, not for a calculation.
- **The class's own tests and Brown's exercises are not in the game,** neither the questions nor the
  numbers. They showed what kinds of task to train.

## Other numbers on each run (2027-01-01)

The items with numbers or a named nucleus have a second version that comes on the next run, so a second run does not test
memory. Each is written out in the data and held by the same tests as the first. The rule is in
`docs/game-ux-standard.md`, under Leystu á blaði.

## Layout

The game holds the pages and the data. `NuclideText`, which puts the mass number over the atomic
number, is shared, and `Unbroken` and `FormulaLine` print through it, so a nuclide in any sentence is
written as in a book. `components/KjarnaKort.tsx` is the chart of nuclei, in every part that has one,
and `NucleusPicture.tsx` draws nuclei as heaps of balls: not for counting, so the number of protons is
written beside a large one.

## Tests

`packages/shared/engine/__tests__/nuclei.test.ts` checks the engine against the book's examples and
the series in nature. `items.test.ts` checks that every item has one answer, takes it, turns down 0,
double and half of it, and gives nothing away in a first verdict. `sections.test.tsx` and
`kanna-and-menu.test.tsx` play every part through its buttons.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: whole nuclear equations, how many alpha and beta decays a series holds, and which way an unstable nucleus goes. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C98: the wording, which Claude drafted, and the choices above.
