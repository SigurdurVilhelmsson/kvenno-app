# Prótein

Amino acids and their side chains, their charge at each pH, peptides, and how a protein folds and
comes apart.

**Built from 2026-12-29 for EFNA3LÍ05**, the elective on organic chemistry and biochemistry, on
Siggi's choice of 28 December ("All seven, in course order"). The course takes amino acids and
proteins in weeks 11 to 13, from chapter 16 in Timberlake, "skipping the enzymes" (Siggi, 28
December), so nothing here is about enzymes.

It is on the one interface for games (`docs/game-ux-standard.md`) from the start. Its `Námsleiðin`
is the elective's own: Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf → Hendni → Sykrur →
Fituefni → **Prótein**.

## What is on the menu

| Card                       | What the student does                                                                                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keðja í vatni              | The student turns a chain of eight beads in water, bead by bead, until as few yellow sides as possible face the water. The page then asks where the yellow ones ended. Two predictions carry the rule on: a protein in a membrane, and one with a yellow patch on its surface. Not counted. |
| 1. Amínósýrur              | The side chain is marked on a drawing, four amino acids are sorted into non-polar, polar, acidic and basic, the one that is not chiral is picked, then the L form, and why glycine is a solid. 8 items.                                                                                     |
| 2. Hleðsla og pH           | A search: the student sets pH and sees alanine, lysine or another amino acid change its charge, until the rule can be named. Then forms and charges at a given pH, electrophoresis, and why milk clots at pH 4,6. 8 items.                                                                  |
| 3. Peptíð                  | A prediction on how many substances two amino acids can make. Peptide bonds are marked, a tripeptide is read, one is found among three drawings, and masses, bonds, water and charge are counted. 8 items.                                                                                  |
| 4. Umbrot og afmyndun      | A prediction on what happens when an egg is boiled. Then what holds two side chains together, which level of structure a picture shows, and what heat, acid and a perm do to a protein. 10 items.                                                                                           |
| Frá amínósýru til próteins | The practice: 8 items in mixed order, with other amino acids and peptides than the parts have.                                                                                                                                                                                              |

## Little is stored

**An amino acid is its groups and their pKₐ values** (`data/aminos.ts`). `engine/amino.ts` works out
the rest: which form there is most of at a pH, its charge, its pI, the mass of a peptide and the
charge of a peptide. A verdict, a picture and a sentence about one molecule therefore cannot
disagree. **`engine/drawing.ts`** places the atoms of an amino acid or a peptide of any length from
the names of its side chains, and **`engine/fold.ts`** folds the chain of the opening and counts
which sides face the water.

## Choices

- **pKₐ values and masses** are from OpenStax Organic Chemistry, table 26.1, and pI is worked out
  from them. Timberlake's table may differ by a tenth.
- **The charge leaves out SH in cysteine and OH in tyrosine,** so no item asks for the charge of
  either. Histidine is never drawn, only its pI is used.
- **Cysteine and tyrosine count as polar.** Books differ on both, so no item asks which class they
  are in.
- **The chain of the opening is a model:** eight beads in a plane, turned at right angles. It can be
  brought down to three yellow sides in four turns, and the page offers to show one way after ten.
- **An item on a drawing never asks for something the drawing hides:** the two ends carry their
  charges at pH 7, as in a cell.
- **Proline** is only named in one answer, since it is the exception in a helix.
- **The questions of the class's tests are left out.**

## Layout

`PeptideView.tsx` draws one amino acid or a peptide, `Pressable.tsx` the same drawing with parts or
bonds to press, `FoldView.tsx` the chain of the opening, `ChargeSearch.tsx` the search in part 2 and
`pictures.tsx` the egg, the membrane, the levels of structure and the pairs of side chains.
`tasks.tsx` turns every kind of item into a task, so that a control is the same in a part and in the
practice. The counted sections, the menu's parts and the question answered with a number
(`numberTask`) are in `packages/shared/components/Sections/`.

## Tests

`engine.test.ts` checks the charges, pI, masses, drawings and the fold, `data.test.ts` every item and
that a first wrong verdict does not give the answer. `sections.test.tsx` and
`kanna-and-menu.test.tsx` play the screens through their buttons, right and wrong.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: A tripeptide drawn from its three-letter name, an amino acid followed from low to high pH, and fish that turns white in lime juice. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C94: the wording, which Claude drafted, the words to confirm and the choices
above.
