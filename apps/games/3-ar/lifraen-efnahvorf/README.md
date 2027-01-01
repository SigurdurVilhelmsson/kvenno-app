# Lífræn efnahvörf

Why an organic reaction happens and what comes out of it. One idea carries the whole game: a pair of
electrons moves from an atom that has one to give to an atom that lacks one.

**Built from 2026-12-28 for EFNA3LÍ05**, the elective on organic chemistry and biochemistry, on
Siggi's choice of that day ("All seven, in course order"). Weeks 4 and 5 use the electrons, the
curved arrows and substitution (parts 1 to 4); weeks 5 and 7 use the rest, and the mixed practice
stands before the class's first test.

It is on the one interface for games (`docs/game-ux-standard.md`) from the start. Its `Námsleiðin`
is the elective's own: Lífræn nafnagift → VSEPR-rúmfræði → **Lífræn efnahvörf** → Hendni → Sykrur →
Fituefni → Prótein.

## What is on the menu

| Card                           | What the student does                                                                                                                                                                                                                                                                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hvar eru rafeindirnar?         | Two predictions on what bonds to what, then a search: six substances meet two at a time, and the student finds a partner for each. Then: what does it take for two of them to react? Every rule that fails is met with a pair that breaks it. The words `kjarnsækið` and `rafsækið` are given only when the rule is found. Not counted.         |
| 1. Kjarnsækin og rafsækin efni | A place in a molecule is marked: does it give a pair or take one, and why? The lone pairs are not drawn, so they have to be counted. 10 items.                                                                                                                                                                                                  |
| 2. Sveigðar örvar              | The student draws the arrows by pressing where a pair is and the atom that gets it. `Athuga` then shows what those arrows make, right or wrong, so an arrow that leaves carbon with five bonds is seen to. 8 steps.                                                                                                                             |
| 3. Kjarnsækin skiptihvörf      | One prediction (whose oxygen ends in the water when an ester forms), then: mark the bond that breaks and the atom that takes its place. The product is drawn from the marks. Alcohols, amines, esters and amides. 8 items.                                                                                                                      |
| 4. SN1 og SN2                  | Two predictions and a search: CH₃ groups are added to the carbon that holds the bromine, and the measured rates of the two ways part. Then the names SN1 and SN2, and 9 items on which way, which intermediate and what the rate law says.                                                                                                      |
| 5. Hvörf á bensenhring         | One prediction (what bromine does to the ring), then a search: eight groups, and where the nitro group landed when each was already there. Once all are tried the student says what the ones that send to meta share. Then: choose the group that comes on and mark every place it goes to. 8 items, three of them with two groups on the ring. |
| 6. Álagningarhvörf             | One prediction (HBr and própen), then a search: put H⁺ on either end of three double bonds, compare the two cations, then say which carbon gets the hydrogen. Markovnikov's rule is named only then. Practice: place the hydrogen, say the cation's degree, and the product is drawn. 7 items.                                                  |
| 7. Oxun og afoxun              | A row of four substances where the student reads the bonds of one carbon to O and H and says what happens in every step, one prediction with three glasses of dichromate, then: what forms, and is it oxidation, reduction or neither? 8 items.                                                                                                 |
| 8. Stakeindir og fjölliður     | One prediction (what light does), then the student leads one Cl• through a chain until three CH₃Cl are made, stops it, and lengthens three polymers link by link. 9 items.                                                                                                                                                                      |
| Hvað myndast?                  | The mixed practice: eight reactions from all the parts. First the kind of reaction, then its product, answered with the same control as in the part it comes from. 16 items.                                                                                                                                                                    |

## Six engines, and no product stored

**`engine/push.ts` does what the arrows say.** A scene is atoms with bonds and lone pairs. `push` moves
each pair along its arrow and works out the new bonds, pairs and charges; `overfull` finds an atom
with more than its shell holds. A task therefore stores its arrows and its equation, and
`push.test.ts` checks that the one gives the other. `sceneLayout.ts` places pairs, charges and the
bows of the arrows, so the picture after a step redraws itself.

**`engine/substitute.ts` works the product out from the student's marks**, on the molecules
Lífræn nafnagift reads (`packages/shared/engine/`). It breaks the marked bond, joins the marked atom
and names the result with the same naming engine, so no product and no name is stored. A wrong pair
of marks has no product, and the verdict says which mark is wrong and what that bond or atom is.

**Four more work the same way**, each on the shared molecules. `ring.ts` finds the groups on a
benzene ring, where they send the next one, and puts it there; two groups that disagree are
refused, so no item can hold one. `addition.ts` puts H on one end of a double bond and reads the
cation's degree off the other. `redox.ts` finds the carbon that reacts and takes it as far as the
agent goes. `radicals.ts` says what a radical makes of what it meets, and writes a polymer's
repeating unit from the monomer. A nitro group is one atom to the line drawings, `NO₂`, since its
own bonds never take part.

**A task is one object** (`Task` in `packages/shared/components/Sections/`): the question, the control, what is right, what a
wrong entry gets told. `swapTask`, `ringTask`, `addTask`, `redoxTask` and `choiceTask` each make one
from an item of the data. That is what lets the mixed practice use every part's own control.

## Where the numbers come from

The relative rates in `data/leidir.ts` are from OpenStax Organic Chemistry, sections 11.3 and 11.5.
They stand on a log scale, since they span six powers of ten, and the two ways have a scale each:
the screen says to compare within one column only.

The shares of ortó, meta and para in `data/bensen.ts` are from the same book, table 16.1 in section
16.4 (nitration). The bond energies in the light prediction are the Icelandic book's.

## Choices

- **Kanna's search asks which substances react, not where a pair stands** (Siggi, 2026-12-29). Until
  then the student pressed the place that gives the pair, in four meetings. Most of them held one
  atom with a lone pair, so there was nothing to choose. Each of the three that give reacts here with
  each of the three that take, and no other two of the six do.
- **Marking stands before naming.** Students can finish a name and still not know which bond broke, so
  the practice asks for the bond and the atom, and gives the name.
- **The class's handout is not copied where it is not right.** SN2 is about halogen alkanes here, not
  alcohols, and nothing is alkylated with a chain of three carbons or more. No question or number from
  the class's tests is in the game.
- **No elimination.** The course does not teach it, though it competes with substitution. The items
  are chosen so that substitution is what happens.
- **Items with 2° carbon are not asked which way they go,** since both are possible. The teaching page
  says so, and one item asks only for the degree.
- **The curved arrow starts at a pair or a bond and never at an atom,** and only pairs move along
  one. Part 8 shows a single electron as a dot and draws no half arrows, which the course does not
  use.
- **Rings whose two groups disagree are not asked about.** They do react, and the group that gives
  the ring electrons decides, but the handout says otherwise and Siggi has not ruled on it.
- **CH₃ is never put on a ring that holds a group sending to meta,** since that reaction does not run.
- **The dichromate glasses are a prediction, not a bench.** The colours are named and no amounts are.
- **The mixed practice asks for the kind before the product.** Knowing which kind it is decides what
  to look for, and a wrong kind gets a question back about these two substances.
- **Hydroxide is written `HO⁻` in a drawing** where the oxygen is the end that bonds, and `OH⁻` in text.

## Layout

The shape the counted sections share (a teaching page, a practice loop, a result) and the menu's
parts are in `packages/shared/components/Sections/`, since the elective's other games use them too.
`ElectronScene.tsx` draws a scene and takes presses on its atoms and bonds; `ReactionView.tsx` draws
two molecules as line drawings with marks, and what the marks make.

## Tests

`push.test.ts` checks every step for atoms, electrons and charge, and that its arrows give the
products its equation names. `data.test.ts` runs the other engines on every item and checks that it has one right answer, that a wrong
pick's reason does not give it, and that the products carry the names expected of them.
`sections.test.tsx` and `kanna-and-menu.test.tsx` play the screens through their buttons, right and
wrong.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: Four reactions finished, an electrophilic addition taken step by step with both cations, and SN1 set beside SN2 with energy profiles. Products and names come from the game's own engines. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C90: the wording, which Claude drafted, and the choices above.
