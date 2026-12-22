# VSEPR-rúmfræði

Seventh of the eight Year 2 games in the order the course teaches (`Námsleiðin`), between
Lewis-formúlur and Millisameindakraftar. The game teaches how the number of `svæði
rafeindaþéttleika` around a central atom, bonding domains and lone pairs together, fixes a
molecule's electron geometry, its shape and its bond angles; and then `svigrúmablöndun` and
polarity. The menu cites `Kaflar 7–8 — Efnafræði 2e`.

## Structure

Three levels, none gated, picked from the menu's `MenuCard`s. Each level opens with a
`SectionBar` and ends on the shared `ResultScreen` (`N af M rétt`); the menu card shows the
level's best count, and progress saved before counts were kept shows `Lokið`. Progress lives
under the localStorage key `vsepr-geometry-progress`.

| Stig | Menu name                          | What it asks                                                                     |
| ---- | ---------------------------------- | -------------------------------------------------------------------------------- |
| 1    | Stig 1: VSEPR Kenning              | Explore 8 shapes with four widgets, then 8 multiple-choice questions             |
| 2    | Stig 2: Spá fyrir um lögun         | 10 molecules, 3 counted steps each (count, shape, angle), then a written reason  |
| 3    | Stig 3: Svigrúmablöndun og skautun | 16 multiple-choice questions: hybridization, polarity, two centres, σ/π, dipoles |

- **Stig 1** (`components/Level1.tsx`) opens on its teaching page: what VSEPR is, then a shape
  picker (linear through octahedral, each with an example from CO₂ to SF₆), a 2D/3D toggle, and
  four widgets (`ElectronRepulsionAnimation`, `ShapeTransitionAnimation`,
  `BondAngleMeasurement` and a description), which on a phone become tabs (`Fráhrinding`,
  `Lögunarbreyting`, `Tengihorn`, `Lýsing`). `Byrja` starts the questions: the standard's
  practice loop (`usePracticeRun`, `PracticeActions`, the verdict in a `FeedbackPanel`), the
  options a shared `OptionList` shuffled per question, one `Vísbending` each.
- **Stig 2** (`components/Level2.tsx`, data in `data/molecules.ts`) is one run of 30 steps: for
  each molecule `Telja svæði rafeindaþéttleika` (two count fields), `Velja lögun` and
  `Tengihorn`, each with its own `Athuga`, verdict and second try. The shape step offers only
  the shapes the molecule's domain count allows (`GEOMETRIES_BY_DOMAINS`, the "constrained
  prediction"). The 2D/3D view of the molecule and the repulsion animation appear once the
  shape step is settled, right or wrong, since they are its answer; the angle is drawn
  (`components/AngleDiagram.tsx`) once the angle step is settled. After the angle comes
  `Útskýra`: the student writes why the molecule has its shape, `Áfram` shows an example of an
  explanation, and `Næsta` moves on. Nothing reads the text, so it is never counted; `Áfram`
  opens at ten characters (`explanationLongEnough`).
- **Stig 3** (`components/Level3.tsx`) is 4 hybridization, 4 polarity, 2 multi-centre (C₂H₄,
  C₂H₂), 4 σ/π and 2 dipole questions through the same loop, options shuffled per question.
  Once a hybridization question is settled the `HybridizationDiagram` shows which orbitals mix
  into the hybrid set (`HYBRIDIZATION_CONFIGS`).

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

## What matters before touching it

**One interface with every other game (`docs/game-ux-standard.md`, 2026-12-22).**

- **The words and parts are the shared ones.** `Athuga`, `Næsta`, `Reyna aftur`, `Vísbending`,
  `Byrja`, `Áfram` and `Sjá niðurstöður` all come from `PracticeActions`, `ActionButton` and
  `HintButton`; `packages/shared/i18n/__tests__/ux-standard.test.ts` lists the game in `ALIGNED`
  and fails on a hand-written one. The game's own controls keep their words, in grey: the shape
  picker and its tabs, the 2D/3D toggle.
- **A first wrong try says what is wrong and keeps the answer back; a right second try counts; a
  second wrong try prints the answer.** In Stig 1 and 3 every wrong option carries its own
  reason, and a reason that named the right answer was reworded. In Stig 2 the sentence is
  worked out from what was typed or picked (`utils/slips.ts`: electrons counted for pairs, a
  multiple bond counted per bond, the electron geometry given for the shape, the ideal angle
  given where lone pairs press it together, …) and names a slip only when the answer given is
  that slip. `slips.test.ts` holds every sentence to be true and to leave the answer out;
  `second-try.test.tsx` plays all three levels through the buttons.
- **A shape step with two options has no second try** (BF₃, SF₆, XeF₄), since the second try
  could only be the other option, and CO₂'s has one option. No option is ever coloured right or
  wrong; green and red are in the verdict panel and nowhere else.
- **Views that draw the answer come with the settled verdict**: Stig 2's molecule and angle
  diagram, Stig 3's hybridization diagram, its `Hugtakaútskýring` and the polarity example for
  the molecule on screen. Stig 1's misconception note shows only with the printed answer.
- **Stig 2's steps are one run.** Each has `Athuga`, its own verdict and a second try; a step
  used to have one try, checked with `Athuga svar` and left with `Næsta skref`. The count is
  still out of 30.
- **No "Til hamingju" screen**, and "Hvað er VSEPR?" moved from the menu to Stig 1's teaching
  page. The menu shows `N af 3 stigum lokið` and the reset.
- **On a laptop the view sits beside its controls** (`useIsWide`): Stig 1's picture beside the
  question, Stig 2's molecule beside the step, Stig 3's formula, and after the verdict its
  hybridization diagram, beside the question. Every question then shows its verdict and `Næsta`
  at 1366 by 657 without scrolling. Every level opens at its top at every width, with its name
  focused, and a verdict or a new item that ends under the window is brought into view at every
  width.

**No score, and hints are free (mobile-pass decision 1 (b), applied 2026-10-03, PR #85).**
Every level showed `{score} stig`, Stig 1 paid 15 × a hint multiplier, and the menu summed the
levels into a total. Now a level counts right answers, a hint changes nothing, and Stig 2 counts
its three graded steps. The one exception is Stig 2's second angle hint, `horn nálægt …`, which
states the answer: a right angle after it is not counted and the verdict says
`Tengihornið er …. Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.`
(`docs/REVIEW-QUEUE.md` C3, 2026-10-23). `__tests__/level-results.test.tsx` holds all of it, and
that the menu keeps a level's best run. The game once had a completion screen, which followed
Stig 3 alone and congratulated a student who had played only that; it is gone.

**Stig 2's angle step.**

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

**Stig 2's count step grades domains (decision 67).** CO₂'s key is 2, so a field labelled for
bonding pairs marked a student who counted four wrong. The fields are `Tengisvæði` and `Stök pör`,
the feedback reads `2 tengisvæði og 2 stök pör`, and the hint says a single, double or triple bond
is one domain. `level2-feedback.test.tsx` holds this and five more fixes, among them a hint that
gave carbon in CO₂ two valence electrons, `1 stök pör`, and XeF₄'s lone pairs said to shrink an
angle that stays 90°.

**Stig 1's questions gave answers away.** The picture's accessible name was the shape's name, the
correct option alone carried an English gloss, a wrong answer showed a "Rétt!" under "Rangt", and
every wrong answer got the same misconception note (`level1-quiz.test.tsx`). The three explore
widgets each copied the picked shape into state once, so they stayed on the first shape
(`widgets-follow-selection.test.tsx`). The bond-angle diagram's scale put the tick for a at a, so
BF₃'s bond pointed at "60°" (`bond-angle-ticks.test.tsx`, `docs/REVIEW-QUEUE.md` D1).

**Stig 3** rendered options in data order, with the answer at b in six of twelve and at d in none;
its polarity card also listed water's answer under the question about water
(`level3-options.test.tsx`). SF₆'s distractor was sp³d² in complex-ion notation, graded wrong while
its explanation called the two the same (decision 68, now `sp³d³`), and the NF₃ against NH₃
explanation contradicted itself (decision 69, rewritten in Brown's δ− convention). Both are held by
`icelandic-text.test.ts`.

**Terminology (decision 20's VSEPR part, 2026-10-01).** `svigrúmablöndun`, `svæði
rafeindaþéttleika` (shortened to `svæði`, never `svið`), the glossary's shape names
(`Þríhyrningslaga flatt`, `Þríhyrningslaga pýramídi`, `Vegasalt`, `Ferningslaga flatt`), the book's
`Þríhyrndur tvípýramídi`, `Ferflötungur` (confirmed by Siggi 2026-10-23), `stakt par` / `stök pör`,
and `tengi` for a bond. Decision 6 (c) removed the English shape subtitles, glosses and the pair
abbreviations; decision 7 replaced the d-orbital account in Stig 2's PCl₅ and SF₆ explanations with
the central atom's size. `__tests__/icelandic-text.test.ts` bans each old form, scanning comments
too; eight of the terms are also platform rows in
`packages/shared/i18n/__tests__/governed-terms.test.ts`. `svæði rafeindaþéttleika` declines only in
`svæði` (`með fjórum svæðum rafeindaþéttleika`).

**The language switcher was stripped on 2026-10-02** (decisions item 4): the game translated only
its title and description. `switcher-earns-its-place.test.ts` lists it, and the game is outside the
open `useGameI18n` question.

**Two animations are marked `data-live`** — `ElectronRepulsionAnimation` and
`ShapeTransitionAnimation` move on every frame, so `scripts/desktop-compare.mjs` masks them and
compares only their boxes. A new animation without the mark shows up as a difference on every PR
that touches the game.

**Phones and focus.** `phone-scroll.test.tsx` holds where the page and focus go: a level opens at
its top with its name focused, a new item brings its card back, a verdict takes focus (never
`Næsta`), and `Reyna aftur` returns focus to the control. On a phone each new question or step
also brings `Athuga` on screen, with the card above it or, when the card is taller than the
screen, with the question above it; the card's top comes back in one jump there (`instant`), so
that reveal measures the page at rest. Measured 2026-12-22 at 360 by 640 and 375 by 548: every
question and step has its control and `Athuga` on screen as it opens, and its verdict with
`Næsta` after a check. Stig 2's drawn molecule opens above a settled shape step and is cut off
there on a phone until the angle step. `utils/tabletBand.ts` is left with one use: between a
phone and `md`, Stig 1's details panel opens under the fold and is brought into view as it always
was. Renaming a label the e2e paths in
`e2e/mobile-game-screens.ts` click means updating them in the same change; the three practice
loops and Stig 2's three steps are each a `LoopCheck` there.

**The 3D view (see `CLAUDE.md`: "Three.js code-split", "drei barrel follow-up", "3D labels
fixed").** This is one of the three games built with `singleFile: false` (`vite.config.ts`): it
emits `vsepr-geometry.html` plus `assets/vsepr-geometry/` (a hashed entry, a hashed stylesheet, the
deferred `MoleculeViewer3D-*` chunk and its bundled label font), and the HTML alone does not boot.
Stig 1 and 2 import `MoleculeViewer3DLazy` from `@shared/components/MoleculeViewer3D`, never the
eager viewer, whose static import would put Three.js back in the entry. `scripts/check-lazy-3d.mjs`
fails `pnpm build` if a first page load fetches Three.js. This game carries the browser guards:
`e2e/threejs-lazy-loading.spec.ts` checks Three.js is absent on load and arrives once a 3D view
opens, and `e2e/threejs-labels.spec.ts` loads the view under the CSP lifted from
`server/nginx-site.conf` and waits for the viewer's `aria-busy` to clear. Both reach the view by
clicking `Stig 1`, `Línuleg` and `3D`, so renaming any of those breaks them.

## Layout

```
src/App.tsx                              menu, progress, resultLabel, Námsleiðin
src/components/Level1.tsx                Stig 1: GEOMETRIES (8), teaching page and tabs, 8 questions inline
src/components/Level2.tsx                Stig 2: the run of 30 steps, hints, the written reason
src/components/Level3.tsx                Stig 3: 16 questions inline, HybridizationDiagram
src/components/AngleDiagram.tsx          Stig 2: the angle drawn once the angle step is settled
src/components/ElectronRepulsionAnimation.tsx  repulsion widget (data-live)
src/components/ShapeTransitionAnimation.tsx    shape-change widget (data-live)
src/components/BondAngleMeasurement.tsx  bond-angle diagram and its scale
src/data/molecules.ts                    Stig 2's ten molecules, GEOMETRIES_BY_DOMAINS, wholeCount
src/utils/slips.ts                       Stig 2's first-wrong sentences: countSlip, shapeSlip, angleSlip
src/utils/bondAngles.ts                  parseAngles, SHAPE_ANGLES, gradeBondAngle
src/utils/vseprConverter.ts              shape data → shared Molecule, for 2D and 3D
src/utils/tabletBand.ts                  Stig 1's details reveal between a phone and md
src/__tests__/                           level-results, second-try, slips, level1-quiz,
                                         level2-feedback, level2-grading, bond-angle-grading,
                                         bond-angles, bond-angle-ticks, level3-options, sigma-pi,
                                         widgets-follow-selection, phone-scroll, icelandic-text,
                                         vseprConverter
src/__tests__/play.ts, next-guard-clock.ts   test helpers (play.ts: correct, wrong, second, twice)
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/vsepr-geometry`): the render tests need the root config's
DOM environment.

## Open

Found 2026-11-02, a ruling for Siggi (`docs/REVIEW-QUEUE.md` C21):

- **Stig 3 question 4 (SF₆) still gives d-orbitals as the reason**, in its hint
  (`Þetta krefst d-svigrúma.`) and explanation, and writes `3. röð` where the game elsewhere says
  `3. lotu`.
  Decision 7 reached Stig 2 only; whether it reaches the sp³d / sp³d² hybridization model is
  Siggi's call.

Also open, tracked elsewhere: the hand checks in `docs/REVIEW-QUEUE.md` B, and the no-WebGL panel's
wording (D2), shared by the three 3D games.

Waiting on Siggi since the move to the one interface (`docs/REVIEW-QUEUE.md` C35, the
VSEPR-rúmfræði block): the reworded reasons and the slip sentences, which Claude drafted; the
written reason staying in Stig 2 although nothing reads it; CO₂'s shape step, which offers one
option; and the reference tables that stay open beside the questions on a laptop.

**Fixed 2026-11-02**, found writing this file: CO₂ and SO₂ were drawn with single bonds; they
are now O=C=O and, as Lewis-formúlur's first vokmynd, O=S–O (`MULTIPLE_BONDS` in
`utils/vseprConverter.ts`, `vseprConverter.test.ts`). Stig 2's count step read `2.5` as 2 and
its explanation step marked a 10–20 character answer `Rangt` after Athuga allowed it
(`wholeCount`, `explanationLongEnough`, `level2-grading.test.tsx`). The menu and Stig 3 said
`Þríhyrnd` for trigonal planar; they say `Þríhyrningslaga flatt`, and `icelandic-text.test.ts`
bans the bare form.

**Fixed 2026-11-15** (year-2 audit, Phase 0; Siggi's ruling that the book wins where it and the
games disagree). The T shape is `T-laga`, the book's label (8 to 1), not `T-lögun`; Stig 3's
ethyne is `etýn` (book 4 to 2, and Lífræn nafnagift's `-ýn`), not `Etín`; and the game is
`VSEPR-rúmfræði`, one hyphenated compound, on the hub card, the `<title>` and the header. Both
terms are in `ordabok.md` and have `governed-terms.test.ts` rows.

**Closed.** Decisions 1, 6, 7 (Stig 2), 8 (`klíptu eða skrunaðu`), 20, 67, 68, 69, 70 and 71 are
applied, and the bond-angle scale (D1) is fixed. The three-domain bent card was once reported as a
defect and retracted on 2026-10-02 (`docs/REVIEW-QUEUE.md`).

## Leftovers

Not recorded anywhere else; found while writing this file.

- **The sp³ hybridization diagram draws its top lobe over its `4× sp³` label** (the wide
  layout's fixed `viewBox`, at every width from `sm` up).
- **Stig 1's hints carry four tiers and show one.** Each question's `hints` has `topic`,
  `strategy`, `method` and `solution`, but the level renders only `hints.topic`.
- **`widgets-follow-selection.test.tsx`** says the shape cards carry an English subtitle; decision
  6 removed it, and the test picks cards by their Icelandic names.
- **Shape data lives in seven places:** `GEOMETRIES` (Level 1), `GEOMETRIES_BY_DOMAINS` and the
  molecules (`data/molecules.ts`), `HYBRIDIZATION_CONFIGS` (Level 3), `BOND_ANGLES`, the two
  animations' configs, and `SHAPE_ANGLES`. `apps/games/2-ar/REVIEW_TRACKER.md` deferred
  consolidating it in April.
