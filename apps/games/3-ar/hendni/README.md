# Hendni

Why some molecules exist in two forms that are each other's mirror image, how to find the carbon that
makes them so, and what difference it makes.

**Built from 2026-12-28 for EFNA3LÍ05**, the elective on organic chemistry and biochemistry, on
Siggi's choice of that day ("All seven, in course order"). The course takes hendni in week 7, after
the reactions and right before the sugars, which are written with the drawing part 2 ends on.

It is on the one interface for games (`docs/game-ux-standard.md`) from the start. Its `Námsleiðin`
is the elective's own: Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf → **Hendni** → Sykrur →
Fituefni → Prótein.

## What is on the menu

| Card                   | What the student does                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sameind og spegilmynd  | Two predictions: can the mirror image be turned so that it lies on the molecule? CH₂BrCl can and CHBrClF cannot. Then the student builds molecules of their own by pressing the balls, turns the mirror image and tries all twelve positions. Two molecules in, the page asks when it never works. The words `hendin`, `hendnimiðja` and `handhverfur` are given only at the right rule. Not counted. |
| 1. Fjórir ólíkir hópar | One carbon in a line drawing is marked, and the student says how many of its four groups differ: 2, 3 or 4. The answer takes the molecule apart into its groups. Groups that start alike and part further out, a hydrogen that is not drawn, and rings, where the two ways round are two groups. 8 items.                                                                                             |
| 2. Hendnimiðjur        | The student marks every hendnimiðja in a molecule, or says there is none. Seven line drawings, the last of them mentól, then the class's kind of drawing for alanín, ríbósi and glúkósi. 10 items.                                                                                                                                                                                                    |
| 3. Handhverfur         | One prediction (ibuprofen's two forms in the body), then eight pairs: the same molecule, handhverfur or neither? The first three are balls the student can turn, the next three one carbon in a flat drawing, the last two whole sugars. Two questions on what tells handhverfur apart: polarised light, and a protein that is itself hendið. 10 items.                                               |

## Three engines, and no answer stored

**`packages/shared/engine/chirality.ts` finds the groups on a carbon and says which are the same.** Two
groups are the same when the molecule can be laid over itself with the carbon in its place and the
one group on the other, which holds for a ring as well. So no item says how many groups differ or
which carbons are hendnimiðjur. A carbon whose two groups differ only by being each other's mirror
image is not covered, and no item has one.

**`packages/shared/engine/fischer.ts` reads a drawing with crosses** as a molecule, and tells whether
two of them are the same, mirror images or neither, by counting exchanges at each cross.
`FischerView` in `packages/shared/components/LineDrawing/` draws it with bonds as wedges, broad
towards the reader, so that the picture says what lies in front. Sykrur uses both.

**`engine/tetra.ts` turns four balls about a carbon.** A molecule is the list of its groups by place,
so a turn moves the groups and a mirror exchanges left and right. All twelve positions are tried by
the button of that name, and "never" on the screen rests on that.

## Choices

- **Turning before counting.** The student meets a pair that will not lie together before the rule of
  the four groups is said.
- **No R and S.** The course plan and the handout do not have them, and the pairs are compared by
  turning and by exchanges.
- **The drawing with crosses is introduced here,** in two sentences, where the sugars of the next week
  need it. It is called `Fischer-teikning`, a word Claude drafted.
- **Molecules with several hendnimiðjur are only compared as whole drawings.** That two sugars can
  differ at one cross and be neither the same nor handhverfur is said, but the word for such a pair is
  not given.
- **Ibuprofen and penicillin** are the two examples of what handhverfur do in the body. In ibuprofen the
  body turns the one form slowly into the other, and the screen says so.
- **The molecules in the class's tests are left out,** and no question or number from them is in the
  game.

## Other numbers on each run (2027-01-01)

Parts 1 and 2 (part 3, Handhverfur, has one set) have a second version that comes on the next run, so a second run does not test
memory. Each is written out in the data and held by the same tests as the first. The rule is in
`docs/game-ux-standard.md`, under Leystu á blaði.

## Layout

The shape the counted sections share, the menu's parts and the question on a rule (`RuleQuestion`) are
in `packages/shared/components/Sections/`. `TetraView.tsx` draws one molecule of balls and
`TetraPair.tsx` two of them with the mirror between. `GroupBoxes.tsx` is the molecule taken apart, and
`DrugPicture.tsx` the prediction's picture.

## Tests

`tetra.test.ts` checks the twelve positions and that a mirror image fits when two balls are alike and
never when all differ. `data.test.ts` runs the engines on every item and holds the counts, the
centres and the pairs to what is expected of them, and that a first wrong verdict does not give the
answer. `sections.test.tsx` and `kanna-and-menu.test.tsx` play the screens through their buttons, right
and wrong.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: Chirality centres found in three molecules drawn from their names, a pair of mirror images drawn as crosses, and why two mirror images can smell different. R and S are not asked for. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C91: the wording, which Claude drafted, the word `Fischer-teikning` and the
choices above.
