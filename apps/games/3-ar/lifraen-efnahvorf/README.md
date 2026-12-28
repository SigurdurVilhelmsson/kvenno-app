# Lífræn efnahvörf

Why an organic reaction happens and what comes out of it. One idea carries the whole game: a pair of
electrons moves from an atom that has one to give to an atom that lacks one.

**Being built from 2026-12-28 for EFNA3LÍ05**, the elective on organic chemistry and biochemistry, on
Siggi's choice of that day ("All seven, in course order"). The game comes in two steps:

- **The first step is here:** electrons, curved arrows and substitution, for weeks 4 and 5.
- **The second is not built:** reactions on a benzene ring, addition to double bonds with Markovnikov's
  rule, oxidation and reduction, radicals and polymers, and the practice `Hvað myndast?`, which
  mixes every type. It is for weeks 5 and 7.

It is on the one interface for games (`docs/game-ux-standard.md`) from the start. Its `Námsleiðin` is
the elective's own: Lífræn nafnagift → VSEPR-rúmfræði → **Lífræn efnahvörf**.

## What is on the menu

| Card                           | What the student does                                                                                                                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hvar eru rafeindirnar?         | Two predictions on what bonds to what, then a search: in four meetings of two substances the student presses the place the new bond's pair comes from. The words `kjarnsækið` and `rafsækið` are given only when all four are found. Not counted. |
| 1. Kjarnsækin og rafsækin efni | A place in a molecule is marked: does it give a pair or take one, and why? The lone pairs are not drawn, so they have to be counted. 10 items.                                                                                                    |
| 2. Sveigðar örvar              | The student draws the arrows by pressing where a pair is and the atom that gets it. `Athuga` then shows what those arrows make, right or wrong, so an arrow that leaves carbon with five bonds is seen to. 8 steps.                               |
| 3. Kjarnsækin skiptihvörf      | One prediction (whose oxygen ends in the water when an ester forms), then: mark the bond that breaks and the atom that takes its place. The product is drawn from the marks. Alcohols, amines, esters and amides. 8 items.                        |
| 4. SN1 og SN2                  | Two predictions and a search: CH₃ groups are added to the carbon that holds the bromine, and the measured rates of the two ways part. Then the names SN1 and SN2, and 9 items on which way, which intermediate and what the rate law says.        |

## Two engines, and nothing drawn by hand

**`engine/push.ts` does what the arrows say.** A scene is atoms with bonds and lone pairs. `push` moves
each pair along its arrow and works out the new bonds, pairs and charges; `overfull` finds an atom
with more than its shell holds. A task therefore stores its arrows and its equation, and
`push.test.ts` checks that the one gives the other. `sceneLayout.ts` places pairs, charges and the
bows of the arrows, so the picture after a step redraws itself.

**`engine/substitute.ts` works the product out from the student's marks**, on the molecules
Lífræn nafnagift reads (`packages/shared/engine/`). It breaks the marked bond, joins the marked atom
and names the result with the same naming engine, so no product and no name is stored. A wrong pair
of marks has no product, and the verdict says which mark is wrong and what that bond or atom is.

## Where the numbers come from

The relative rates in `data/leidir.ts` are from OpenStax Organic Chemistry, sections 11.3 and 11.5.
They stand on a log scale, since they span six powers of ten, and the two ways have a scale each:
the screen says to compare within one column only.

## Choices

- **Marking stands before naming.** Students can finish a name and still not know which bond broke, so
  the practice asks for the bond and the atom, and gives the name.
- **The class's handout is not copied where it is not right.** SN2 is about halogen alkanes here, not
  alcohols, and nothing is alkylated with a chain of three carbons or more. No question or number from
  the class's tests is in the game.
- **No elimination.** The course does not teach it, though it competes with substitution. The items
  are chosen so that substitution is what happens.
- **Items with 2° carbon are not asked which way they go,** since both are possible. The teaching page
  says so, and one item asks only for the degree.
- **The curved arrow starts at a pair or a bond and never at an atom,** and only pairs move here. An
  arrow for a single electron waits for the second step.
- **Hydroxide is written `HO⁻` in a drawing** where the oxygen is the end that bonds, and `OH⁻` in text.

## Layout

`Section.tsx` holds the shape the counted sections share: a teaching page, a practice loop, a result.
`ElectronScene.tsx` draws a scene and takes presses on its atoms and bonds; `ReactionView.tsx` draws
two molecules as line drawings with marks, and what the marks make. `Words.tsx` keeps a chemical
name, a formula or a bond on one line, and writes the N of SN1 as a subscript.

## Tests

`push.test.ts` checks every step for atoms, electrons and charge, and that its arrows give the
products its equation names. `data.test.ts` checks that every item has one right answer, that a wrong
pick's reason does not give it, and that the products carry the names expected of them.
`sections.test.tsx` and `kanna-and-menu.test.tsx` play the screens through their buttons, right and
wrong.

## Open

`docs/REVIEW-QUEUE.md` C90: the wording, which Claude drafted, and the choices above.
