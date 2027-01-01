# Sykrur

How a chain of glucose becomes a ring, how rings are joined, and why one bond gives starch and the
other gives cellulose.

**Built from 2026-12-28 for EFNA3LÍ05**, the elective on organic chemistry and biochemistry, on
Siggi's choice of that day ("All seven, in course order"). The course takes sugars in weeks 8 and 9,
from chapter 13 in Timberlake, right after hendni.

It is on the one interface for games (`docs/game-ux-standard.md`) from the start. Its `Námsleiðin`
is the elective's own: Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf → Hendni → **Sykrur** →
Fituefni → Prótein.

## What is on the menu

| Card              | What the student does                                                                                                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keðjan lokast     | A prediction (how is glucose in water?), then a search: the student presses a carbon in the chain, the OH on it attacks carbon 1, and the ring that comes of it is drawn with its angles. Three rings in, the page asks which rings form. A second prediction is on where the new OH ends, and gives α and β. Not counted. |
| 1. Sykrur í keðju | A chain is classed in three rows: aldósi or ketósi, how many carbons, D or L. 8 items.                                                                                                                                                                                                                                     |
| 2. Sykrur í hring | The student builds a ring from its chain by pressing its carbons, says which chain a ring closed from, and names a ring. Pyranoses and, for ríbósi and frúktósi, furanoses. 8 items.                                                                                                                                       |
| 3. Tvísykrur      | The bond between two rings is named by its form and its two carbons. Which ring can still open? What does water split the sugar into, and does the mixture taste sweeter? 8 items.                                                                                                                                         |
| 4. Fjölsykrur     | A prediction on the shape of a long chain, then a search: the student picks the bond and lengthens the chain, and asks why the β chain is straight. Then amýlósi, amýlópektín, glýkógen and sellulósi. 8 items.                                                                                                            |
| Lestu sykruna     | The practice: 8 items of every kind in mixed order, with two that the parts do not have, the carbon that is attacked and the hendnimiðjur of a ring.                                                                                                                                                                       |

## Three engines, and little stored

**A sugar is its chain.** `data/sugars.ts` gives for each only which side the OH groups stand on, as a
`Fischer` drawing from `packages/shared/engine/fischer.ts`. That engine reads a ketose too, whose
second carbon is C=O.

**`engine/sugar.ts`** works out the rest: aldose or ketose, D or L, the ring a chain closes to with
either form, the name of the bond between two rings, whether the second ring can open, how much water
leaves, and the hendnimiðjur of a ring. So no item says which way an OH points or what a bond is
called, and a test holds each drawing to what is expected of it.

**`engine/haworth.ts`** places the atoms of one ring or two on the page, and **`engine/polymer.ts`**
those of a long chain: a coil of six rings a turn with α, a straight chain with every other ring over
with β, and a branched chain.

## Choices

- **The ring is found, not shown.** The student tries which OH reaches C=O before the word for the
  ring or its forms is given. The angles are those of a flat ring, computed, and the page says that a
  ring of six bends a little.
- **Hydrogens are not drawn in the rings.** Where an OH points is what tells one sugar from another.
  `Lestu sykruna` says so where the hydrogen matters.
- **Every ring is D.** L is read from the chain only.
- **The two forms are α and β,** and the word for such a pair is not given.
- **Three straight chains stand for cellulose,** with the hydrogen bonds between them dashed.
- **Numbers are from OpenStax Organic Chemistry,** chapter 25: the mixture in water, the shares in
  starch, the distance between branches and the sweetness.
- **The questions of the class's tests are left out,** and so are the pairs those questions compare.

## Layout

`RingView.tsx` draws a ring or two from `haworth.ts`, with the near edge thick, and its carbons can be
pressed where the item asks for it. `ChainPictures.tsx` draws the long chains and `BranchPicture.tsx`
the place where a branch begins. `RingOfSize.tsx` is the opening's ring with its angles.
`tasks.tsx` holds the item kinds that both the parts and the practice use. The chain is
`FischerView` in `packages/shared/components/LineDrawing/`, and the counted sections, the menu's
parts and the question on a rule are in `packages/shared/components/Sections/`.

## Tests

`sugar.test.ts` and `polymer.test.ts` check the engines, `data.test.ts` every item and that a first
wrong verdict does not give the answer. `sections.test.tsx` and `kanna-and-menu.test.tsx` play the
screens through their buttons, right and wrong.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: A chain closed into its α and β rings, two rings joined with a named bond, and why cotton and potato starch behave so differently in hot water. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C92: the wording, which Claude drafted, the words to confirm and the choices
above.
