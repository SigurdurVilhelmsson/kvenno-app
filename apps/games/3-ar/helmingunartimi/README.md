# Helmingunartími

How fast radioactive nuclei decay, and what that makes it possible to date. The student sees that one
nucleus goes by chance and four hundred by rule, halves in the head, calculates with ln, and dates
wood and rock.

**Built 2026-12-28 for EFNA3RL05**, the spring elective, week 12 (Brown 21.4 and 21.5; the Icelandic
book's kafli 21, `m68854` and `m68858`). It is the seventh node of the elective's `Námsleiðin`:
Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun → Galvaníker → Rafgreining → Kjarnahvörf →
**Helmingunartími**.

## What is on the menu

| Card                           | What the student does                                                                                                                                                                                                                                           |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kanna                          | Guesses which of three marked nuclei goes first in a sample of 400, twice, and sees that nobody can tell while half of the sample is always gone after 56 s. Finds the same 56 s from three starts on the curve, and predicts how old nuclei fare. Not counted. |
| 1. Helmingað í huganum         | Whole half-lives, forwards and backwards, and one half-life read off a graph. 8 items.                                                                                                                                                                          |
| 2. Reiknað með sundrunarstuðli | k = 0,693/t½ and ln(N/N₀) = −kt for a time that is not a whole number of half-lives. 8 items.                                                                                                                                                                   |
| 3. Virkni og mælingar          | Decays a second, the Geiger counter, background and tracers. 8 items.                                                                                                                                                                                           |
| 4. Aldur með kolefni-14        | The age of wood, bone and linen, and what carbon-14 cannot date. 8 items.                                                                                                                                                                                       |
| Klukkan í berginu              | Lets time pass over a crystal of uranium until it is like each of three found ones, then predicts what lead that was there from the start does to the age. Not counted.                                                                                         |
| 5. Aldur bergs                 | The age of a rock from what is left and what has formed, in moles and in grams. 7 items.                                                                                                                                                                        |
| 6. Geislaskammtur              | From the energy a tissue takes up (Gy) to the harm it does (Sv), the old units, and what makes the dose smaller. 7 items.                                                                                                                                       |

## Where the numbers come from

| Data                                                                                              | Source                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Half-lives (`src/engine/sundrun.ts`)                                                              | The Icelandic book, appendix `m68871`; flúor-18 from `m68854`                                                                                                                  |
| Teknetíum-99m, 6,0 klst.                                                                          | IAEA Live Chart of Nuclides, read 2026-12-28. The book's appendix prints 8,01 klst., in the English original too, which is an error                                            |
| Radon is low in Icelandic houses                                                                  | [Geislavarnir ríkisins, GR 14:01](https://rafhladan.is/bitstream/handle/10802/32079/GR-1401Styrkur-radons-i-husum-a-Islandi.pdf?sequence=1): the mean is 13 Bq/m³              |
| The oldest rock in Iceland, about 16 million years                                                | Moorbath, Sigurdsson and Goodwin, "K-Ar ages of the oldest exposed rocks in Iceland", 1968, [doi 10.1016/0012-821x(68)90035-6](<https://doi.org/10.1016/0012-821x(68)90035-6>) |
| Gy, Sv, rad, rem and RBE (10 for alfa, 2 for neutrons, 1 for beta and gamma), and 620 mrem a year | The Icelandic book, `m68858`                                                                                                                                                   |

**Every key is worked out by `src/engine/sundrun.ts` from the half-life,** and the samples in the tasks
are made up for the game.

## Choices

- **The RBE values are the book's.** Radiation protection uses 20 for alfa, so every task prints the value
  it is to be solved with.
- **Chance first.** The sample in Kanna is drawn by lot each time, so two students see two samples and
  the same half-life. Its pictures are marked `data-live`.
- **The letter k,** as in Brown, the class's tests and Hvarfhraði. The Icelandic book writes λ and
  N = N₀e^(−λt), and the teaching page of part 2 says so.
- **ln(N/N₀) = −kt is given, not derived.** It is the first-order law the students know from Hvarfhraði.
- **Activity stands for N** wherever a ratio is taken, since that is what a counter gives.
- **Rúbidíum-87 is named and not calculated with:** the book has 4,7 · 10¹⁰ years and the IAEA
  4,97 · 10¹⁰.
- **Kalíum-40 is named and not calculated with:** only about 11 % of it becomes argon-40.
- **Úran-235 is used in Klukkan í berginu,** since three of its half-lives fit in the age of the Earth.
  The calculations use úran-238 and þóríum-232.
- **The class's own tests and Brown's exercises are not in the game,** neither the questions nor the
  numbers. They showed what kinds of task to train.

## Layout

The game holds the pages and the data. `components/Kjarnar.tsx` draws a sample as rows of balls, whole
or decayed, in Kanna and on the teaching page of part 1; `DecayGraph.tsx` is the curve, in Kanna and
in the task that reads a half-life off it; `BergKristall.tsx` is the crystal. `StepSlider.tsx` is a
slider with a button at each end, so that a value can be hit one step at a time on a phone.

## Tests

`items.test.ts` checks that every item has one answer, takes it, turns down 0, double and half of it,
and gives nothing away in a first verdict, and holds the half-lives to each other and to the table of
nuclides. `sections.test.tsx` and `kanna-and-menu.test.tsx` play every part through its buttons, the
sample in Kanna with the lot fixed.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: what is left after a time, an age by carbon-14, and a decay curve drawn. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C99: the wording, which Claude drafted, and the choices above.
