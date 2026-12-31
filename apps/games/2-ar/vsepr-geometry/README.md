# VSEPR-rúmfræði

Seventh of the eight Year 2 games in the order the course teaches (`Námsleiðin`), between
Lewis-myndir and Millisameindakraftar. The game teaches how the number of `svæði
rafeindaþéttleika` around a central atom, bonding domains and lone pairs together, fixes a
molecule's electron geometry, its shape and its bond angles; and then `svigrúmablöndun` and
polarity. The menu cites `Kaflar 7–8 — Efnafræði 2e`.

## Structure

Six cards on the menu, none gated: Kanna, the three levels, and the practices Skautuð eða
óskautuð? (Kanna and it since 2026-12-23) and σ- og π-tengi í stærri sameindum (2026-12-28), each
described under a heading of its own below.
Each level opens with a `SectionBar` and ends on the shared `ResultScreen` (`N af M rétt`); the
menu card shows the level's best count, and progress saved before counts were kept shows
`Lokið`. Progress lives under the localStorage key `vsepr-geometry-progress`.

| Part | Menu name                     | What it asks                                                                           |
| ---- | ----------------------------- | -------------------------------------------------------------------------------------- |
| 1    | 1. VSEPR-kenning              | A page with 8 shapes to try, then 8 multiple-choice questions                          |
| 2    | 2. Spá fyrir um lögun         | 10 molecules, 3 counted steps each (count, shape, angle), then an optional reason      |
| 3    | 3. Svigrúmablöndun og skautun | A page on polarity, then 6 counted questions; 10 on hybridization, σ and π as Ítarefni |

- **Part 1** opens on its teaching page (`components/ShapesPage.tsx`, `data/shapes.ts`): what VSEPR
  is, what is counted, then eight shapes to pick from, each with one drawing (`ShapeView`), a line
  on why it looks so, and its counts. `Byrja` starts the questions (`components/Level1.tsx`,
  `data/part1.ts`): the standard's practice loop (`usePracticeRun`, `PracticeActions`, the verdict
  in a `FeedbackPanel`), the options a shared `OptionList` shuffled per question, one `Vísbending`
  each. A question shows the molecule's Lewis formula, and its shape once it is settled.
- **Part 2** (`components/Level2.tsx`, data in `data/molecules.ts`) is one run of 30 steps: for
  each molecule `Telja svæði rafeindaþéttleika` (two count fields), `Velja lögun` and
  `Tengihorn`, each with its own `Athuga`, verdict and second try. The shape step offers only
  the shapes the molecule's domain count allows (`GEOMETRIES_BY_DOMAINS`, the "constrained
  prediction"). The Lewis formula stands beside the first two steps. The molecule's shape
  (`ShapeView`) takes its place once the shape step is settled, right or wrong, since it is that
  step's answer, and the angles are printed on it once the angle step is. After the angle comes
  `Útskýra`: the student may write why the molecule has its shape, `Áfram` shows an example of
  an explanation to compare with, and `Næsta` moves on. Nothing reads the text, so it is never
  counted, and the box may be left empty (Siggi, 2026-12-24: "Optional, model answer after"):
  a line under the question says so (`EXPLANATION_NOTE`), `Áfram` is open from the start, and
  a skipped box is not shown beside the example. Until then `Áfram` opened at ten characters.
- **Part 3 is split since 2026-12-31.** Svigrúmablöndun is taught in EFNA3LÍ05 and not in EFNA2EH05
  (Siggi), so the part opens on the section on skautun alone and counts its six questions
  (`LEVEL3_TAUGHT`, `N af 6 rétt`). The page on svigrúmablöndun, σ and π and the other ten questions
  (`LEVEL3_EXTRAS`) follow the result as Ítarefni, marked and uncounted. Opened with `?ar=3` nothing
  is marked and all sixteen count, in the order below (`Level3`'s `fromYear3`;
  `extras-marked.test.tsx`). The practice σ- og π-tengi í stærri sameindum is marked the same way.
- **Part 3 as the third year sees it** opens on a teaching page (`components/OrbitalsPage.tsx`) in the order its questions
  come: how an atom's orbitals blend, what σ- and π-tengi are, and how the bonds' tvískautsvægi add up. The
  questions (`components/Level3.tsx`, `data/part3.ts`) are 4 hybridization, 4 polarity, 2
  multi-centre (C₂H₄, C₂H₂), 4 σ/π and 2 dipole questions through the same loop, options shuffled
  per question. Once a hybridization question is settled `HybridPicture` shows which orbitals
  blended (`data/hybrids.ts`), and a polarity question draws its arrows added up
  (`SummedMolecule`).

**Grading.** The two count fields are `type="number"`, read by `wholeCount`, so `2.5` is not 2:
a field that holds no whole number is asked for again in a `role="alert"` line and uses no try,
and so is an angle field with no number in it. The angle field is `type="text"`, because
an answer may list several angles: `parseAngles` in `utils/bondAngles.ts` reads the decimal comma
through `parseStudentNumber`, and `gradeBondAngle` accepts each stored angle within
`ANGLE_TOLERANCE` (±2°) — a bent molecule also 103–106° — and refuses any written angle the shape
does not have (`SHAPE_ANGLES`).

**σ- og π-tengi (2026-11-15, year-2 plan Phase 4).** Four questions after the two multi-centre
ones ask what the multiple bonds in the same molecules are made of, from the book's ch. 8.3
(m68746, Margföld tengi): the σ and π counts of ethene (5 and 1) and ethyne (3 and 2), how the
π bond forms (side-by-side overlap of unhybridised p orbitals) and why a double bond does not
rotate. Each wrong option names its slip: a double bond counted as two σ bonds, a triple bond as
three π, the C–C σ bond forgotten. `sigma-pi.test.ts` works each count out from the Lewis
structure the card shows. Terms are the book's prose forms, `σ-tengi` and `π-tengi`; `ordabok.md`
now gives its glossary forms `sigma-tengi` and `pí-tengi`, where it had them unhyphenated.

## Kanna and Skautuð eða óskautuð? (2026-12-23)

Two sections around the levels, built for the course's weeks on Lögun sameinda. Both follow the
book's kafli 7, „Sameindabygging og skautun“ (m68742). All their Icelandic is Claude's draft
(`docs/REVIEW-QUEUE.md` C50).

**Kanna** (`components/KannaScreen.tsx`, `data/kanna.ts`) is the first card: three predictions
through the shared `PredictionStep`, never counted, so the card comes back `Lokið`
(`kannaCompleted`) and Kanna is not one of the three levels the menu counts.

1. **Metan.** The Lewis formula on paper has 90° between its bonds; what is the angle in the
   molecule? The formula stands beside a question mark, which becomes the ferflötungur with its
   109,5°.
2. **Vatn.** Four regions as in methane, two of them lone pairs; what is the H–O–H angle? Methane
   stands beside water with one hydrogen in place and the other anywhere on its arc. The lone pairs
   are named under it and not drawn, since on the drawing they would show which way the bonds are
   pressed.
3. **Rafsvið.** Koldíoxíð and vatn both have two polar bonds; which turns in a field? Both lie
   between two plates with the field off, and then on. The outcome also draws each molecule's
   tvískautsvægi tengjanna and the arrows laid end to end.

Every number is worked out: the tetrahedral angle from the shape's corners, the paper's 90° from
the flat cross, the third outcome by adding the arrows. Only water's 104,5° is the book's
measured value, a constant in the file.

**Skautuð eða óskautuð?** (`components/SkautunScreen.tsx`, `data/skautun.ts`) follows
part 3: eight molecules through the practice loop (`usePracticeRun`, `PracticeActions`,
`OptionList`), `N af 8 rétt`, the best run kept (`skautunCorrect`, `skautunTotal`). It opens on
a page to read: the book's rule, how an arrow is drawn (C–H beside B–F, a short arrow beside a
long one), and the worked pair CO₂ and H₂O, which no question asks. Then each molecule is drawn
in its shape with the book's electronegativities under it, and the same three answers are
offered in the same order: negative at one kind of atom, at the other, or óskautuð.

- **The eight are the molecules the book itself rules on**: HF, H₂S, BF₃, NH₃, CH₄, CH₃Cl,
  PF₅ and SF₆. `skautun-data.test.ts` holds the engine's verdict on each to the book's
  sentence. Do not add a molecule the book does not rule on: the model below was checked on
  these and on nothing else.
- **Nothing about an answer is stored.** A molecule is atoms on the corners of a shape
  (`utils/dipoles.ts`, `SHAPE_SITES`). A bond's tvískautsvægi is a vector along the bond toward
  the more electronegative atom, as long as the difference; the molecule is polar when the
  vectors' sum is not zero, and the negative end is where the sum points. The options, the
  right answer, the reason and both drawings come from that.
- **The model is the book's rule and no more.** An arrow's length is the electronegativity
  difference, not a measured moment, and a lone pair adds nothing of its own. That settles
  whether the arrows cancel and where they point for these eight. It cannot rank two polar
  molecules (NH₃ beside NF₃), and nothing here asks it to.
- **Electronegativities are shared**: `packages/shared/data/electronegativity.ts`, the book's
  one-decimal Pauling values from its figure in m68738, which Lewis-myndir's formal-charge
  reasoning now reads too. A value that is not in the book's figure does not go in.
- **The arrows are the answer, so they come with the last verdict only.** A first wrong try is
  told what the chosen answer claims and how to test it (`firstMiss`), with no number and no
  word on whether the arrows were turned or added wrongly, since with three options either
  would name the answer. The settled verdict draws each bond's arrow on the molecule and, for
  two bonds or more, the arrows laid end to end (`MomentSum`): a closed figure for óskautuð,
  an orange sum arrow otherwise.
- **Drawings** (`components/DipoleViews.tsx`) are SVG, not the 3D viewer: bonds in the page as
  lines, toward the reader as wedges, away as dashes; CO₂'s double bonds; lone pairs as dots.
  A molecule's own scale gives its largest bond moment the longest arrow a bond holds, which is
  all a sum needs; two drawings meant to be compared share one scale (`scaleOf` of both), so on
  the opening page B–F's arrow is five times C–H's. Each drawing carries a sentence for a
  screen reader (`drawingLabel`, `sumLabel`), with the arrows only once drawn.
- **On a phone** the settled verdict keeps only the chosen option and hides the question
  (`phone:sr-only`), so the drawing, its sum, the verdict and `Næsta` share the screen. **On a
  laptop** the molecule is on the left and the question, options and verdict on the right.

**Fit, measured 2026-12-23 in CI's font.** At 360 by 640 and 390 by 664 every molecule opens
with its drawing, the options and `Athuga` on screen, and shows its verdict with `Næsta` after a
check; klórmetan's settled drawing has 6 px of its top above a 360 by 640 screen. At 375 by 548
`Athuga` is on screen on arrival and the settled drawing is partly above the screen on the
taller shapes. On a phone on its side (740 by 340) a molecule needs a scroll to reach `Athuga`.
At 1366 by 657 and 1440 by 789 everything fits.

Kanna fits 360 by 640, 390 by 664, 375 by 548, 1366 by 657 and 1440 by 789 whole: each prediction
opens with its options and `Sjá hvað gerist` on screen, and each outcome ends with `Áfram` on
screen. Two choices make it so. Methane's paper formula stands beside its text at every width, which
a 375 by 548 phone needs. And on a phone on its side the field step's two summed drawings stand side
by side (`phone-land:grid-cols-2`), so the sentence under them is on screen after the prediction;
`Sjá hvað gerist` and `Áfram` are a short scroll away there, as on every screen of that size.

**Tests.** `dipoles.test.ts` (the engine), `skautun-data.test.ts` (the eight against the book,
the options, the first-try sentences, Kanna's data), `dipole-views.test.tsx` (the drawings),
`skautun-screen.test.tsx` (the practice through its buttons, on a phone and a laptop),
`kanna-screen.test.tsx` and `menu-sections.test.tsx` (the two cards and what they store). The
phone paths are the constants `VSEPR_KANNA_*` and `SKAUTUN_*` in `e2e/mobile-game-screens.ts`:
they pick an answer by its words, so a reworded option means updating them.

## σ- og π-tengi í stærri sameindum (2026-12-28)

The last card, a practice for the third week of the elective EFNA3LÍ05, whose students are given
larger molecules as line drawings, mark each carbon's svigrúmablöndun and count the σ and π bonds
(Siggi, 2026-12-28; `docs/REVIEW-QUEUE.md` C89). Part 3 asks the same two questions of etene and
etýn alone. `components/BondsScreen.tsx`, `data/bonds.ts`, `utils/bonding.ts`. The Year 3 list carries
the game under that course and opens it with `?ar=3`: both links then lead back there and the menu
names the two sections the course uses (`YEAR_3_SECTIONS`; `year-3-visit.test.tsx`).

- **It opens on a prediction and a page of rules**, the first time in a visit: how many σ bonds has
  própen, whose drawing shows two carbon–carbon bonds and no hydrogen? The outcome draws the six
  hydrogens in and colours the bonds. The page then has the two rules: regions round a carbon to
  sp³, sp² and sp, and eintengi, tvítengi and þrítengi to σ and π.
- **Six molecules, two items each, one run of twelve** (`N af 12 rétt`, the best run kept as
  `bondsCorrect` and `bondsTotal`): própanon, bút-1-en-3-ýn, própa-1,2-díen, sorbínsýra, límónen
  and parasetamól, in that order. The third is the trap, a carbon with two double bonds, which
  is sp. The names come before their use and never say what the bonds are.
- **Marking.** The student picks `sp³`, `sp²` or `sp` and presses the carbons that have it. `Athuga`
  opens once every carbon is marked, and the marks stay for the second try. A first wrong verdict
  says how many are wrong and what slip they show (every line counted, or the hydrogens forgotten),
  not which carbon.
- **Counting.** The right marks stay on the drawing and two whole numbers are typed. What is not a
  whole number is asked for again and uses no try. **A wrong number of σ bonds draws the hydrogens
  in** for the second try, since forgetting them is the slip of the whole section; a wrong number
  of π bonds alone does not. The last verdict colours every line, σ dark and π blue.
- **Nothing about a molecule is stored but its structure**, one line of SMILES. The marks, both
  counts, every slip and every reason are worked out from it. `bonding.test.ts` holds them to counts
  made by hand and to the rule that a molecule of n atoms and r rings has n − 1 + r σ bonds.
- **A benzene ring is written with its three double bonds** (`C1=CC=CC=C1`), so that there is
  something to count. `countBonds` refuses one drawn with a circle.
- **The line drawing is shared with Lífræn nafnagift** since this section:
  `packages/shared/components/LineDrawing`, with `molecule.ts`, `moleculeLayout.ts` and
  `moleculeWords.ts` in `packages/shared/engine`. New for this use are the words on the carbons
  (`tags`), the hydrogens (`hydrogens="room"` keeps the space for them, so the drawing stands still
  when they come) and the coloured bonds (`kinds`). A carbon bonded to four others is too crowded
  for its neighbours' hydrogens, so do not pose one.

**Fit, measured 2026-12-28 in CI's font.** At 360 by 640 and 390 by 664 every item has its
question, drawing, control and `Athuga` on screen, and the verdict with `Næsta` after a check;
límónen's drawing is the tallest, and its settled count has the name above the screen. At 375 by
548 and on a phone on its side the taller items need a short scroll. On a 1366 by 768 laptop
nothing scrolls.

**Tests.** `bonding.test.ts` (the engine, the six molecules, every slip), `bonds-screen.test.tsx`
(the practice through its buttons, and the menu), and for the drawing
`packages/shared/components/__tests__/line-drawing.test.tsx` and
`packages/shared/engine/__tests__/moleculeLayout.test.ts`. The phone paths are the constants
`BONDS_*` in `e2e/mobile-game-screens.ts`.

## What matters before touching it

**One interface with every other game (`docs/game-ux-standard.md`, 2026-12-22).**

- **The words and parts are the shared ones.** `Athuga`, `Næsta`, `Reyna aftur`, `Vísbending`,
  `Byrja`, `Áfram` and `Sjá niðurstöður` all come from `PracticeActions`, `ActionButton` and
  `HintButton`; `packages/shared/i18n/__tests__/ux-standard.test.ts` lists the game in `ALIGNED`
  and fails on a hand-written one. The game's own controls keep their words: the shape picker,
  `Teikning` and `Lögun í þrívídd`, `Spila` and `Stöðva`.
- **A first wrong try says what is wrong and keeps the answer back; a right second try counts; a
  second wrong try prints the answer.** In parts 1 and 3 every wrong option carries its own
  reason, and a reason that named the right answer was reworded. In part 2 the sentence is
  worked out from what was typed or picked (`utils/slips.ts`: electrons counted for pairs, a
  multiple bond counted per bond, the electron geometry given for the shape, the ideal angle
  given where lone pairs press it together, …) and names a slip only when the answer given is
  that slip. `slips.test.ts` holds every sentence to be true and to leave the answer out;
  `second-try.test.tsx` plays all three levels through the buttons.
- **A shape step with two options has no second try** (BF₃, SF₆, XeF₄), since the second try
  could only be the other option, and CO₂'s has one option. No option is ever coloured right or
  wrong; green and red are in the verdict panel and nowhere else.
- **Views that draw the answer come with the settled verdict**: part 1's shape, part 2's
  shape and then its angles, part 3's blend or arrows, its `Hugtakaútskýring` and the polarity
  example for the molecule on screen. Part 1's misconception note shows only with the printed answer.
- **Part 2's steps are one run.** Each has `Athuga`, its own verdict and a second try; a step
  used to have one try, checked with `Athuga svar` and left with `Næsta skref`. The count is
  still out of 30.
- **No "Til hamingju" screen**, and "Hvað er VSEPR?" moved from the menu to part 1's teaching
  page. The menu shows `N af 3 hlutum lokið` and the reset.
- **On a laptop the view sits beside its controls** (`useIsWide`): part 1's picture beside the
  question, part 2's molecule beside the step, part 3's formula, and after the verdict its
  drawing, beside the question. Every question then shows its verdict and `Næsta`
  at 1366 by 657 without scrolling. Every level opens at its top at every width, with its name
  focused, and a verdict or a new item that ends under the window is brought into view at every
  width.

**No score, and hints are free (mobile-pass decision 1 (b), applied 2026-10-03, PR #85).**
Every level showed `{score} stig`, part 1 paid 15 × a hint multiplier, and the menu summed the
levels into a total. Now a level counts right answers, a hint changes nothing, and part 2 counts
its three graded steps. The one exception is part 2's second angle hint, `horn nálægt …`, which
states the answer: a right angle after it is not counted and the verdict says
`Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.` Since
2026-12-24 that hint's button says so before it opens (Siggi, decision card "Make all eleven"):
`Sýna svarið` with `(svarið telst þá ekki með)` under it, the shared `HintButton` with `costs`.
(`docs/REVIEW-QUEUE.md` C3, 2026-10-23). `__tests__/level-results.test.tsx` holds all of it, and
that the menu keeps a level's best run. The game once had a completion screen, which followed
part 3 alone and congratulated a student who had played only that; it is gone.

**Part 2's angle step.**

- It read numbers with `/[\d.]+/`, so `107,6` split into 107 and 6 and `90 120` glued into 90120;
  every angle on screen was printed with a full stop, and the field's placeholder showed the answer
  to three of the ten molecules. `bond-angle-grading.test.tsx` and `bond-angles.test.ts` hold the
  reading; `icelandic-text.test.ts` fails on any angle written with a decimal point.
- **Decision 70:** the grader asked only whether the stored angles appeared, so
  `90 104,5 107 109,5 120 180` was right for every molecule. `SHAPE_ANGLES` holds the ideal VSEPR
  set per shape; the see-saw and T-shape keep the ideal bipyramid angles, confirmed by Siggi
  2026-10-23.
- **Decision 71:** the angle hint gave the number at once. The first press of `Vísbending` names
  the electron geometry and asks what its angles are; a second press gives the angle.

**Part 2's count step grades domains (decision 67).** CO₂'s key is 2, so a field labelled for
bonding pairs marked a student who counted four wrong. The fields are `Tengisvæði` and `Stök pör`,
the feedback reads `2 tengisvæði og 2 ótengd pör`, and the hint says a single, double or triple bond
is one domain. `level2-feedback.test.tsx` holds this and five more fixes, among them a hint that
gave carbon in CO₂ two valence electrons, `1 ótengd pör`, and XeF₄'s lone pairs said to shrink an
angle that stays 90°.

**Part 1's questions gave answers away.** The picture's accessible name was the shape's name, the
correct option alone carried an English gloss, a wrong answer showed a "Rétt!" under "Rangt", and
every wrong answer got the same misconception note (`level1-quiz.test.tsx`). The three explore
widgets each copied the picked shape into state once, so they stayed on the first shape; the
clarity review replaced them with one drawing, and `phone-scroll.test.tsx` picks a shape and holds that the drawing follows.

**Part 3** rendered options in data order, with the answer at b in six of twelve and at d in none;
its polarity card also listed water's answer under the question about water
(`level3-options.test.tsx`). SF₆'s distractor was sp³d² in complex-ion notation, graded wrong while
its explanation called the two the same (decision 68, now `sp³d³`), and the NF₃ against NH₃
explanation contradicted itself (decision 69, rewritten in Brown's δ− convention). Both are held by
`icelandic-text.test.ts`.

**Terminology (decision 20's VSEPR part, 2026-10-01).** `svigrúmablöndun`, `svæði
rafeindaþéttleika` (shortened to `svæði`, never `svið`), the glossary's shape names
(`Þríhyrningslaga flatt`, `Þríhyrningslaga pýramídi`, `Vegasalt`, `Ferningslaga flatt`), the book's
`Þríhyrndur tvípýramídi`, `Ferflötungur` (confirmed by Siggi 2026-10-23), `ótengt par` / `ótengd pör`,
and `tengi` for a bond. Decision 6 (c) removed the English shape subtitles, glosses and the pair
abbreviations; decision 7 replaced the d-orbital account in part 2's PCl₅ and SF₆ explanations with
the central atom's size. `__tests__/icelandic-text.test.ts` bans each old form, scanning comments
too; eight of the terms are also platform rows in
`packages/shared/i18n/__tests__/governed-terms.test.ts`. `svæði rafeindaþéttleika` declines only in
`svæði` (`með fjórum svæðum rafeindaþéttleika`).

**The language switcher was stripped on 2026-10-02** (decisions item 4): the game translated only
its title and description. `switcher-earns-its-place.test.ts` lists it, and the game is outside the
open `useGameI18n` question.

**A drawing is marked `data-live` while it plays** (`RegionView`), so `scripts/desktop-compare.mjs`
masks it and compares only its box. It stands still until `Spila` is pressed. A new animation without
the mark shows up as a difference on every PR that touches the game.

**Phones and focus.** `phone-scroll.test.tsx` holds where the page and focus go: a level opens at
its top with its name focused, a new item brings its card back, a verdict takes focus (never
`Næsta`), and `Reyna aftur` returns focus to the control. On a phone each new question or step
also brings `Athuga` on screen, with the card above it or, when the card is taller than the
screen, with the question above it; the card's top comes back in one jump there (`instant`), so
that reveal measures the page at rest. Measured 2026-12-22 at 360 by 640 and 375 by 548: every
question and step has its control and `Athuga` on screen as it opens, and its verdict with
`Næsta` after a check. Part 2's drawn molecule opens above a settled shape step and is cut off
there on a phone until the angle step. Picking a shape on part 1's page brings the drawing into view
with the picker where both fit, at every width. Renaming a label the e2e paths in
`e2e/mobile-game-screens.ts` click means updating them in the same change; the three practice
loops and part 2's three steps are each a `LoopCheck` there.

**The 3D view (see `CLAUDE.md`: "Three.js code-split", "drei barrel follow-up", "3D labels
fixed").** This is one of the three games built with `singleFile: false` (`vite.config.ts`): it
emits `vsepr-geometry.html` plus `assets/vsepr-geometry/` (a hashed entry, a hashed stylesheet, the
deferred `MoleculeViewer3D-*` chunk and its bundled label font), and the HTML alone does not boot.
Parts 1 and 2 import `MoleculeViewer3DLazy` from `@shared/components/MoleculeViewer3D`, never the
eager viewer, whose static import would put Three.js back in the entry. `scripts/check-lazy-3d.mjs`
fails `pnpm build` if a first page load fetches Three.js. This game carries the browser guards:
`e2e/threejs-lazy-loading.spec.ts` checks Three.js is absent on load and arrives once a 3D view
opens, and `e2e/threejs-labels.spec.ts` loads the view under the CSP lifted from
`server/nginx-site.conf` and waits for the viewer's `aria-busy` to clear. Both reach the view by
clicking `part 1` and `Lögun í þrívídd`, so renaming either breaks them.

## Layout

```
src/App.tsx                              menu, progress, resultLabel, Námsleiðin
src/components/ShapesPage.tsx            part 1's teaching page: the eight shapes to try
src/components/ShapeView.tsx             a shape drawn: RegionView with Spila, or the 3D viewer
src/components/Level1.tsx                part 1: the 8 questions
src/components/LewisFormula.tsx          the Lewis formula beside a question
src/components/Level2.tsx                part 2: the run of 30 steps, hints, the written reason
src/components/OrbitalsPage.tsx          part 3's teaching page
src/components/HybridPicture.tsx         orbitals blending, and the σ and π overlaps
src/components/Level3.tsx                part 3: six questions and ten Ítarefni
src/components/KannaScreen.tsx           Kanna: three predictions, never counted
src/components/SkautunScreen.tsx         Skautuð eða óskautuð?: the opening page and the eight molecules
src/components/BondsScreen.tsx           σ- og π-tengi í stærri sameindum: the prediction, the rules, the run
src/components/DipoleViews.tsx           the molecule drawings, the arrows, MomentSum, the legend
src/data/shapes.ts, part1.ts             part 1's eight shapes and eight questions
src/data/lewis.ts                        the Lewis formulas drawn beside the questions
src/data/hybrids.ts, part3.ts            the five blends, and part 3's sixteen questions
src/data/molecules.ts                    part 2's ten molecules, GEOMETRIES_BY_DOMAINS, SHAPE_TABLE, wholeCount
src/data/kanna.ts                        Kanna's three steps, the angles worked out
src/data/skautun.ts                      the eight molecules, the options, firstMiss, the reasons
src/data/bonds.ts                        the six molecules, the prediction, every slip and reason
src/utils/bonding.ts                     svigrúmablöndun and σ and π counts from a structure
src/utils/dipoles.ts                     SHAPE_SITES, bondMoments, polarity: the bonds' tvískautsvægi added up
src/utils/regions.ts                     REGION_SHAPES: corners, angles and the run Spila plays
src/utils/slips.ts                       part 2's first-wrong sentences: countSlip, shapeSlip, angleSlip
src/utils/bondAngles.ts                  parseAngles, SHAPE_ANGLES, gradeBondAngle
src/utils/vseprConverter.ts              shape data → shared Molecule, for 2D and 3D
src/__tests__/                           level-results, second-try, slips, level1-quiz,
                                         level2-feedback, level2-grading, bond-angle-grading,
                                         bond-angles, level3-options, sigma-pi, regions, shape-view,
                                         hybrids, lewis-formula, phone-scroll, icelandic-text,
                                         vseprConverter, dipoles, skautun-data, dipole-views,
                                         skautun-screen, kanna-screen, menu-sections, bonding,
                                         bonds-screen
src/__tests__/play.ts, next-guard-clock.ts   test helpers (play.ts: correct, wrong, second, twice)
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/vsepr-geometry`): the render tests need the root config's
DOM environment.

## The drawings (2026-12-26)

Shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). The pictures on Kanna's
three cards are `KannaPictures.tsx`. Every molecule in a shape is drawn by `MoleculeDrawing` (`DipoleViews.tsx`), from the shape's own
corners, so a bond and a lone pair stand where the arrangement puts them. Wedges and dashed bonds
are the book's notation and are kept.

## The clarity review (2026-12-26)

The five questions of `docs/game-ux-standard.md`, asked of every screen (`docs/REVIEW-QUEUE.md` C84
has the wording). The one drawing in place of the panels is Siggi's choice of the same day ("Yes, in all
three").

- **One drawing for one idea.** part 1's page had three widgets under tabs that showed the same
  regions three ways, with colours, arrows and a slider nobody explained; part 2 had an animation and
  an angle diagram beside the molecule. `RegionView` now shows the lone pairs, the angles and, on
  `Spila`, the regions pushing each other into place. It is drawn from `REGION_SHAPES`, and
  `regions.test.ts` holds that every angle printed is the angle drawn, that the regions only move apart while they spread, and that lone pairs then press the bonds together.
- **A question shows the picture its answer is read from.** part 2 drew the Lewis formula in typewriter text, where three of the ten joined a lone pair to the atom with a stroke that read as a bond, and part 1 had none. `LewisFormula` draws every valence electron, and `lewis-formula.test.tsx` counts them.
- **Part 3 teaches before it asks.** It opened on a question about `sp³`, with a reference table under it as the only help. `OrbitalsPage` explains the three ideas; its example molecules, BeF₂ and OF₂, are asked about
  nowhere.
- **`tvískautsvægi efnatengis` is one bond's (`tvískautsvægi tengisins`, `tengjanna`), `tvískautsvægi sameindarinnar` the whole molecule's** (Siggi, 2026-12-29; until then the bond's was a one-word compound). The questions used the second
  for both.
- **`Algeng villa:` names a slip.** part 1's notes gave a rule under that heading.
- **Part 3's SF₆ question** says why d-orbitals are needed and for which elements, `í 3. lotu eða
neðar`; it said `3. röð`.
- **`í einu plani`** for a flat arrangement, the book's word; the game also said `slétta`.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: three molecules of one electron-pair geometry, polarity
from shape, and why an angle shrinks. No svigrúmablöndun, since that is Ítarefni here. Nothing is
counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`). None of it
comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.

## Open

Also open, tracked elsewhere: the hand checks in `docs/REVIEW-QUEUE.md` B, and the no-WebGL panel's
wording (D2), shared by the three 3D games.

Open since Kanna and Skautuð eða óskautuð? (2026-12-23, `docs/REVIEW-QUEUE.md` C50):

- **The last wrong verdict prints `Rétt svar:` and the answer with no full stop** before the
  reason on the next line.
- **A phone on its side and a 375 by 548 phone** need a short scroll in the practice (the fit
  paragraph above); both are stretch sizes.
- **The menu's reference tiles got `phone:px-1`**, since `Þríhyrningslaga flatt` broke mid-word
  at 360 px in CI's font. That was on main before these sections.

Waiting on Siggi since the move to the one interface (`docs/REVIEW-QUEUE.md` C35, the
VSEPR-rúmfræði block): the reworded reasons and the slip sentences, which Claude drafted; the
line that says the written reason may be skipped; and the reference tables that stay open beside
the questions on a laptop. Ruled 2026-12-24 and closed there: the written reason is optional,
CO₂'s shape step keeps its one option and counts, the run stays 30 steps, and part 3 keeps
sp³d² for SF₆ with its hints.

**Fixed 2026-11-02**, found writing this file: CO₂ and SO₂ were drawn with single bonds; they
are now O=C=O and, as Lewis-myndir's first vokmynd, O=S–O (`MULTIPLE_BONDS` in
`utils/vseprConverter.ts`, `vseprConverter.test.ts`). Part 2's count step read `2.5` as 2 and
its explanation step marked a 10–20 character answer `Rangt` after Athuga allowed it
(`wholeCount`, `level2-grading.test.tsx`; the length check went with the optional box on
2026-12-24). The menu and part 3 said
`Þríhyrnd` for trigonal planar; they say `Þríhyrningslaga flatt`, and `icelandic-text.test.ts`
bans the bare form.

**Fixed 2026-11-15** (year-2 audit, Phase 0; Siggi's ruling that the book wins where it and the
games disagree). The T shape is `T-laga`, the book's label (8 to 1), not `T-lögun`; part 3's
ethyne is `etýn` (book 4 to 2, and Lífræn nafnagift's `-ýn`), not `Etín`; and the game is
`VSEPR-rúmfræði`, one hyphenated compound, on the hub card, the `<title>` and the header. Both
terms are in `ordabok.md` and have `governed-terms.test.ts` rows.

**Closed.** Decisions 1, 6, 7 (part 2), 8 (`klíptu eða skrunaðu`), 20, 67, 68, 69, 70 and 71 are
applied, and the bond-angle scale (D1) is fixed. The three-domain bent card was once reported as a
defect and retracted on 2026-10-02 (`docs/REVIEW-QUEUE.md`).

## Leftovers

Not recorded anywhere else; found while writing this file.

- **Shape data lives in several places:** `SHAPES` (`data/shapes.ts`), `GEOMETRIES_BY_DOMAINS` and
  the molecules (`data/molecules.ts`), `HYBRIDS`, `REGION_SHAPES` and `SHAPE_ANGLES`. The tests hold
  them to each other (`regions.test.ts`, `hybrids.test.tsx`).
