# Kjarnorka

Where the energy of nuclei comes from and how a reactor is held steady. The student weighs loose
particles against the nucleus they make, turns the missing mass into energy, finds the top of the
binding energy curve, and works out why both fission and fusion lead up it.

**Built 2026-12-28 for EFNA3RL05**, the spring elective, week 13 (Brown 21.6 to 21.8; the Icelandic
book's kafli 21, `m68851` and `m68856`). It is the last node of the elective's `Námsleiðin`:
Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun → Galvaníker → Rafgreining → Kjarnahvörf →
Helmingunartími → **Kjarnorka**.

## What is on the menu

| Card                             | What the student does                                                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kanna                            | Lays as many loose protons and neutrons on a balance as each of three nuclei holds, and the loose ones are always heavier. Then two predictions: where the mass went, and whether the same holds when methane burns. Not counted. |
| 1. Massarýrð og bindiorka        | From the mass of an atom in a table to the mass of its nucleus, the defect, and the energy in J a nucleus and kJ a mole. 7 items.                                                                                                 |
| Bindiorkuferillinn               | Measures nuclei one after another until the top of the curve is known, then says from which ends of it energy can be had. Not counted.                                                                                            |
| 2. Bindiorka á hverja kjarnaeind | Which of two nuclei is more stable, by number and off the curve, and why helium stands so high. 6 items.                                                                                                                          |
| 3. Klofnun og samruni            | Telling the two apart, balancing them, and when energy is released. 8 items.                                                                                                                                                      |
| 4. Orka úr kjarnahvarfi          | The energy of one reaction, of a gram and of a reactor's day, beside that of burning methane. 7 items.                                                                                                                            |
| Keðjuhvarfið                     | Changes the amount of fuel until the reaction has died out, held and grown, then doubles a reactor's power with the rods and holds it. Not counted.                                                                               |
| 5. Kjarnaofninn                  | What each part of a reactor does, enriched fuel, what is left when it is switched off, and why there is no fusion plant yet. 7 items.                                                                                             |

## Where the numbers come from

| Data                                                      | Source                                                                                                           |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Masses of 50 atoms (`src/data/masses.ts`)                 | [IAEA Nuclear Data Section](https://nds.iaea.org/livechart), table of ground states, read 2026-12-28             |
| Masses of the proton, neutron and electron, and amu in kg | The Icelandic book, to the figures the student is shown                                                          |
| Heat of combustion of methane                             | Worked out from `packages/shared/data/thermo.ts`                                                                 |
| Half of the heat from inside the Earth is from decay      | KamLAND, _Nature Geoscience_ 4, 647–651 (2011), [doi 10.1038/ngeo1205](https://www.nature.com/articles/ngeo1205) |

**No defect, binding energy or energy of reaction is typed in.** `src/engine/orka.ts` works each one
out from the masses, and the constants are printed with every task to the figures the engine uses, so
a student with a calculator gets the game's own answer.

## Choices

- **The masses in the tables are those of atoms,** as in both books, so the electrons have to be taken
  off to get the nucleus. The first part teaches it in a step of its own. In a reaction the electrons
  cancel, and part 4 says so.
- **Energy in J, not MeV,** as in the class's book. Binding energy a nucleon is printed in
  10⁻¹² J.
- **The balance in Kanna leans far more than it would.** The difference is under one percent, and the
  screen says that the lean is exaggerated.
- **Keðjuhvarfið is a simplified picture:** ten neutrons from four fissions, and the student sees how
  many of them split a nucleus. The numbers are the game's own and stand for no real amount of
  uranium. The same goes for the reactor's power on the second page.
- **Weapons are not in the game.** Critical mass is explained as what keeps a chain reaction going, and
  used in the reactor.
- **The class's own tests and Brown's exercises are not in the game,** neither the questions nor the
  numbers. They showed what kinds of task to train.

## Other numbers on each run (2027-01-01)

The items with numbers have a second version that comes on the next run, so a second run does not test
memory. Each is written out in the data and held by the same tests as the first. The rule is in
`docs/game-ux-standard.md`, under Leystu á blaði.

## Layout

The game holds the pages and the data. `components/Balance.tsx` is the balance in Kanna,
`BindingCurve.tsx` the curve in three of the parts, `MoliPicture.tsx` the fuel and its neutrons,
`AflGraf.tsx` the reactor's power, `ReactorPicture.tsx` the power plant and `HvarfPicture.tsx` a
reaction drawn with its nuclei. The drawn nucleus, the slider with a button at each end and the list of
steps are shared (`Nucleus`, `StepSlider`, `StepsList`).

## Tests

`items.test.ts` checks that every item has one answer, takes it, turns down 0, double and half of it,
and gives nothing away in a first verdict, and holds the masses and energies to each other.
`sections.test.tsx` and `kanna-and-menu.test.tsx` play every part through its buttons.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: from the mass defect to the binding energy, the energy of one reaction beside burning methane, and the curve of binding energy drawn. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C100: the wording, which Claude drafted, and the choices above.
