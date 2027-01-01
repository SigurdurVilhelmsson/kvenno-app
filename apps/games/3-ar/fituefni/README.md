# Fituefni

Fatty acids read from their drawings, the fats they make, the four classes of lipids, and soap.

**Built from 2026-12-29 for EFNA3LÍ05**, the elective on organic chemistry and biochemistry, on
Siggi's choice of 28 December ("All seven, in course order"). The course takes lipids in weeks 10 and
11, from chapter 15 in Timberlake, and makes soap in the same weeks.

It is on the one interface for games (`docs/game-ux-standard.md`) from the start. Its `Námsleiðin`
is the elective's own: Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf → Hendni → Sykrur →
**Fituefni** → Prótein.

## What is on the menu

| Card                | What the student does                                                                                                                                                                                                                                                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hvað bráðnar fyrst? | A prediction (oleic acid or stearic acid?), then a search: the student sets the number of carbons and of double bonds, and each melting point goes onto a graph. Once two lengths and one length with and without a double bond have been compared, the page asks what steers it. A last prediction carries the rule to butter and olive oil. Not counted. |
| 1. Fitusýrur        | An acid is read from its drawing in three rows: saturated or not, how many carbons, its omega number. Then melting points put in order, the omega-6 acid picked out of three drawings, and a table of three fats. 8 items.                                                                                                                                 |
| 2. Þríglýseríð      | A prediction on the water that leaves. The ester bonds are marked on a fat, a fat is taken apart into its three acids, the hydrogen that hardens it is counted, and trans fat is found and explained. 8 items.                                                                                                                                             |
| 3. Flokkar fituefna | A prediction on how phospholipids arrange themselves in water. Then wax, triglyceride, phospholipid and steroid told apart from drawings, what passes a membrane, and HDL from LDL by what they are made of. 8 items.                                                                                                                                      |
| 4. Sápa             | For before and after the soap lab. The NaOH for the class's own batch is worked out in steps and then in one go, then why less is used than that, how soap stands round a drop of fat, and hard water. 8 items.                                                                                                                                            |
| Lestu fituefnið     | The practice: 8 items in mixed order, with other acids, fats and amounts than the parts have.                                                                                                                                                                                                                                                              |

## Little is stored

**A fatty acid is its carbons and where its double bonds are.** `engine/fat.ts` works out the rest:
its kind, its omega number, its formula, the formula of a fat and how much hydrogen the fat takes up.
**`engine/chain.ts`** places the atoms, bent at each cis bond, so a drawing cannot disagree with the
numbers. A test holds each drawing to 120° between its bonds and to chains that do not cross.

**The amounts of the soap lab** come from the class's own molar masses (`tableMolarMass`) and the
formula of the fat. Each known slip is a value of its own and says what went wrong (`data/sapa.ts`).

## Choices

- **No virtual copy of the soap lab.** The section prepares the calculation and explains what was made.
- **An oil is worked out as one fat:** olive oil as triolein and coconut oil as trilaurin. The answer
  is close to what the class's soap calculator gives, and the last question on amounts says why the
  calculator uses a little less.
- **A number takes 1,5 % either way,** so rounding between the steps is no mistake. One rounded further
  is asked for again and spends no try.
- **In a fat the three chains lie flat** so that they do not cross, and the lesson says how a cis bond
  is drawn there.
- **Melting points and compositions** are from OpenStax Organic Chemistry, tables 27.1 and 27.2. The
  melting point of the trans form of oleic acid is the commonly given one, 45 °C.
- **The questions of the class's tests are left out,** and so are the substances they use.

## Layout

`ChainView.tsx` draws an acid, its salt, a fat, a phospholipid and a wax, and `SteroidView.tsx` a
steroid. `EsterMarks.tsx` is the fat whose bonds are pressed, `MeltChart.tsx` the graph and
`pictures.tsx` packed chains, the bilayer, soap round a drop and a particle from the blood.
`tasks.tsx` turns every kind of item into a task, so that a control is the same in a part and in the
practice. The counted sections, the menu's parts and the question answered with a number
(`numberTask`) are in `packages/shared/components/Sections/`.

## Tests

`fat.test.ts` checks the engine and the drawings, `data.test.ts` every item, the amounts and that a
first wrong verdict does not give the answer. `sections.test.tsx` and `kanna-and-menu.test.tsx` play
the screens through their buttons, right and wrong.

## Leystu á blaði (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: A triglyceride put together and judged solid or liquid, the NaOH and the soap of a batch worked out in grams, and how soap takes fat off the hands. Nothing is counted, so it ends `Lokið`. The screen
is shared (`@shared/components/PaperTasks`), and none of it comes from a class test.
`paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

`docs/REVIEW-QUEUE.md` C93: the wording, which Claude drafted, the words to confirm and the choices
above.
