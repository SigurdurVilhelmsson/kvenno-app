# Útfellingarhvörf

**Status: complete and registered.** Four phases, 103 tests of its own, in `build-games.mjs`, on the
hub, and in the Y1 `Námsleiðin` chain between Stilla efnajöfnur and Takmarkandi.

Phase 5 of the games roadmap. The third of the four confirmed curriculum gaps to close, after
Sýrufastinn (Ka/Kb) and Reynsluformúlur (empirical formula). This one closes **three** absences at
once — electrolyte classification goes to `1-ar/lausnir`, and solubility rules, precipitation and
net ionic equations come here.

## The gap was the largest one measured

`ORPHANED_GAMES_ASSESSMENT.md:322` ran 34 greps in Icelandic and English across all twenty shipped
games: `rafkleyfi` 0 · `raflausn` 0 · `rafleiðni` 0 · `jónast` 0 · `botnfall` 0 · `útfelling` 0 ·
`net ionic` 0 · `áhorfendajón` 0 · `leysnireglur` 0. `(aq)` returned twelve hits, **all Year 3** — so
Year 1 had never seen the notation either.

The near-miss is worth naming, because the two share an Icelandic word and nothing else:
`1-ar/lausnir` does teach `leysni`, but `TemperatureSolubility.tsx` is g/100 g H₂O against
temperature (Brown §13.3, _how much_ dissolves). It never asks _which_ ionic compounds dissolve,
which is §4.2 and is what this game is.

**Net ionic equations were the single largest hole**: absent from all three years. February
specified a fourth level of `jonir-i-lausn` for them and never built it, so what shipped was the
eight equations as post-answer display strings — decoration, not practice
(`docs/FEBRUARY-DECISIONS-RECOVERED.md:234`).

## Where the chapter split put it

The assessment offered two defensible chain positions. The school's own textbook settles it:
electrolytes are **ch. 11** (`ch11/m68781`, solutions) and precipitation is **ch. 4**
(`ch04/m68710`). So precipitation comes first and this node sits after Stilla efnajöfnur, while the
electrolyte phase belongs in Lausnir, further along the chain. Both deliverables, in the order the
book teaches them — which is what February answered when it said "both".

## Why nothing here is stored

Compare the ancestor. `jonir-i-lausn` stored, per reaction, a molecular equation, a net ionic
equation, a product name and an explanation, as four independent strings. Nothing made them agree,
and `ORPHANED_GAMES_ASSESSMENT.md:326` found the consequence: **it tested an Ag₂CrO₄ precipitate
against a six-rule table with no chromate row**, so the question could not be reasoned to at all.

Here a scenario is **two soluble salts and a sentence of context**. Everything else is computed:

| Derived                | From                                            |
| ---------------------- | ----------------------------------------------- |
| the compound's formula | the two ion charges, crossed and reduced        |
| soluble or not         | the school's table, plus the exception list     |
| the molecular equation | ion conservation, solved and reduced            |
| the complete ionic one | splitting every aqueous salt                    |
| the net ionic one      | striking the spectators out of the complete one |
| the spectator ions     | equal amounts on both sides                     |

So the Ag₂CrO₄ defect is not fixed, it is **unwritable**: `solubility()` throws when no rule covers
an anion rather than defaulting, and `precipitation.test.ts` asserts as a property that every anion
in the pool is covered. `react()` also refuses a scenario whose reactants are not both soluble, so
"pour the AgCl solution" cannot be typed either.

This is the pattern `1-ar/reynsluformulur` used for the same class of defect, and the reason to
reach for it is the same: the data is an arithmetic result, not a fact, so it should be computed.

## The solubility table is the book's, not the old game's

Transcribed from `ch04/m68710-segments.is.md`. The old game's six-rule paraphrase differs in four
places, and each difference mattered:

- **no chromate rule at all**, while the game tested a chromate precipitate;
- sulfate exceptions omitted **Ag⁺** and **Hg₂²⁺**;
- hydroxide exceptions included **Ca²⁺**, which the book does not list — Ca(OH)₂ is insoluble here;
- no rule for **F⁻**, acetate, bicarbonate or chlorate.

Adding the fluoride row bought a scenario the old game could not pose: CaF₂, where a normally
soluble anion precipitates with a group-2 cation.

## The answer leak, and why the builder is a tray rather than a text box

`ORPHANED_GAMES_ASSESSMENT.md:326` measured the old Level 3's grader. `normalizeFormula` stripped
only whitespace and state labels — despite a comment claiming more — then did exact string equality
against Unicode-subscript strings, so **six of its eight precipitates were unanswerable from an
Icelandic keyboard**, and the placeholder told the student to type `BaSO₄(s)`. `Level3.tsx:81` then
set `isCorrect = true` on any formula submission at all, so both the score and the accuracy readout
were fiction.

The Beita phase therefore has the student **select ions from a tray and set coefficients**, which is
answerable on any keyboard and is graded against a derived answer. Same shape as
`1-ar/nafnakerfid`'s name builder, this repo's precedent for exactly this problem: an input a
student cannot physically produce is not an assessment.

Level 1's leak was separate and just as total — all fifteen descriptions named the category in
words, and the unlit bulb rendered before the answer. That content went to Lausnir, rewritten.

## Terminology

Four terms were missing from `ordabok.md` and all four came out of the school's textbook rather than
being coined. Counts are from the live corpus, excluding its backup tree:

| Term                    | Ruled              | Corpus              |
| ----------------------- | ------------------ | ------------------- |
| net ionic equation      | `nettójónajafna`   | 23 vs 8 two-word    |
| complete ionic equation | `heildarjónajafna` | 6 vs 1              |
| spectator ion           | `meðjón`           | Siggi, 2026-11-14   |
| precipitation reaction  | `útfellingarhvarf` | 9 vs 7 `botnfalls-` |

**One variant is worth Siggi's confirmation and is not blocking**: the book's glossary headwords are
the two-word `nettó jónajafna` and `fullkomin jónajafna`, while its running prose overwhelmingly
writes the solid compounds above. The solid forms were taken because prose frequency is decisive and
because `ordabok.md`'s neighbours (`jónajafna`, `sameindajafna`) are solid. Both forms are the
book's own, so this is a spelling choice, not a coinage.

`útfellingarhvarf` over `botnfallshvarf` follows `ordabok.md`'s existing split: `precipitation;
útfelling` names the process and `precipitate;botnfall` names the solid, so the reaction takes the
first.

Three `governed-terms.test.ts` rows were added, and **none of them guards a form that ships today**.
They guard the file this game was harvested from, because a later port would bring them back — the
`enþalpía`-from-`calorimetry` trap:

- **`rafkleyfi` is masculine.** The old game rendered `Sterkt rafkleyfi` and `Veikt rafkleyfi` on
  every Level-1 answer button; the corpus says `sterkur rafkleyfi` and `sterkir rafkleyfar`. Its
  `Órafkleyfi` is not a word the book uses at all — non-electrolyte is `órafkleyft efni`, an
  adjective plus a noun, which is what `ordabok.md` already carried.
- **`meðjón` (Siggi's ruling, 2026-11-14).** It replaced the textbook's `áhorfendajón`, the term this game shipped with; the linking form there was the genitive plural, never `áhorfandajón`.
  `ORPHANED_GAMES_ASSESSMENT.md:207` writes the wrong one, and Markdown is not scanned.
- **`joðíð`, not `jódíð`.** The corpus is 54 to 0 and the shipped platform was already clean; the
  old game says `jódíð` four times, on the very reaction the book uses as its worked example.

`rafleiðari` and `raflausn` were checked and are **not** banned: the corpus uses both correctly, for
_conductor_ and for _electrolyte solution_. February's ruling was that `rafleiðari` must not be used
to mean electrolyte, not that the word is wrong.

## Layout

```
src/data/ions.ts               ions, charges, and the school's solubility table
src/engine/precipitation.ts    formulas, verdicts, balancing, the three equations
src/data/problems.ts           17 scenarios as ion pairs; 24 drill compounds
src/components/                NaermyndScreen, KannaScreen, SkiljaScreen, AefaScreen, BeitaScreen,
                               ReactionTypesScreen
src/__tests__/                 the engine, the data, the graders, and the screens played through
src/__tests__/beita-play.ts    how the tests play a Beita scenario, through the options and buttons
```

The engine is exercised over **every** soluble pairing in the pool, not just the shipped scenarios —
several hundred reactions, each checked for atom balance, charge balance, reduced coefficients, and
a net ionic equation containing no spectator. A new ion is therefore tested the moment it is
declared.

## On the one interface (2026-12-22)

The game follows `docs/game-ux-standard.md` and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The chemistry, the data and the engine were
not touched; what changed is the frame round them.

- **The menu is one sentence and six `MenuCard`s**: Nærmynd, the four phases and the practice
  `Hvers konar hvarf?`. The site `Header` is on the menu only. Every section screen opens with
  `SectionBar`. The overview paragraph and the "Þú lærir" list left the menu; the "Lykilskref" box
  is on Beita's opening page.
- **Kanna** pours with a `LabAction` (`Helltu saman`) and ends in `Áfram`. **Skilja** climbs its
  ladder with `Áfram` and ends in `Byrja`. **Nærmynd** has grey scene chips, a grey `Fyrra skref`
  and an orange `Áfram`, and its last scene says `Til baka í valmynd`.
- **Æfa is a counted run of ten compounds** on `usePracticeRun` and `PracticeActions`, ending in
  `ResultScreen`. A wrong first try says which of the two answers to look at again and never the
  answer, `Reyna aftur` clears only the wrong one, and a right second try counts. A second wrong
  try prints the verdict with the rule and its exceptions.
- **Beita is a counted run of all seventeen scenarios**, each in up to three steps on the shared
  `PracticeFrame`. The two questions with two options (does a precipitate form, which compound)
  have to be right before the next opens: answered wrong, the student is told why and gets
  `Reyna aftur` and no `Næsta`, and the scenario is then not counted, since a second try at two
  options cannot be wrong. Where nothing precipitates that first question is the whole scenario, so
  it has one try. The equation has the standard's two tries: `equationSlip` says whether a meðjón
  was chosen, an ion is missing or the coefficients are off, and a second wrong try prints the
  equation. What the steps behind settled stays over the question (`✓ Botnfall myndast.`).
- **`Hvers konar hvarf?`** opens on its teaching page (`Byrja`) and is a counted run on the same
  parts, four options to a question.
- **`PracticeFrame` moved to `packages/shared/components/Practice/`** with this game, its second
  user. A new item or step comes up whole where it fits: the prompt down to the action row.
- **On a laptop** (1366 by 768 and 1440 by 900) Kanna, Æfa, Beita and the kinds practice show
  the verdict and its buttons with nothing scrolled. Nærmynd still scrolls there
  (`docs/REVIEW-QUEUE.md` C34).

Wording drafted and choices made on the way: `docs/REVIEW-QUEUE.md` C34.

## On a phone

Built for 360 × 740 first; from `sm` up every screen keeps its desktop layout. The vertical-scroll
pass (`docs/plans/2026-09-23-vertical-scroll-design.md` §4) then fitted each play loop to one screen
at 360 × 640 and 390 × 664, with every visible change behind `phone:`, `phone-land:` or `pin:`:

- **The menu is the shared `MenuCard`s**, close-set on a phone. Back from a phase, the next one not
  yet done is focused, and on a phone brought into view.
- **Kanna: after a pick or a pour, the pairs, the beakers and the result share the screen**, so
  the next pair is a tap away with no scroll. The pairs go three to a row with their formulas
  stacked (that markup exists only on a phone), and the beakers are smaller. On the SE only the
  beakers and the result fit. On a phone on its side the pairs sit beside the beakers and the
  result. After a pour, focus moves to the result.
- **Skilja keeps its ladder.** On a phone `Áfram` shows the rung it opened down to the button, and
  focus moves to the rung. The net ionic equation's box under the last rung is teaching, read in
  full, so `Byrja` may be a scroll below it.
- **Æfa: the first question sits inside the compound's card, and "Athuga" is pinned to the foot of
  a portrait phone** (design P8: after compaction the compound to "Athuga" is still 578–598 px
  against 558 px of screen under the compound's top; a choice screen, no text input). The bar has
  to be a direct child of the task card, which bounds it. It leaves with "Athuga" on the check, so
  it never covers the feedback. The rules keep their text; all but the last two show
  above the bar at 360 × 640. On a phone on its side the compound and its question sit beside the
  rules.
- **Beita: the four ions go two to a row**, so the build step fits under the scenario. On the
  equation step the line of ions in the glass is left out on a phone and the settled lines share
  one row. Each new question takes focus and comes up whole. On the smallest phone (375 × 548) the
  one scenario whose equation takes five ions leaves `Athuga` 12 px under the fold.
- **After a check, focus goes to the feedback, never to the button that follows it**, and that
  button is a new element, not the one pressed. `Næsta`, `Reyna aftur`, `Áfram`, `Byrja` and
  Beita's options ignore a press within 400 ms of appearing, and so does `Athuga` after
  `Reyna aftur`, so a double tap cannot skip what the check just said, answer the next question
  unread or spend the second try.
- **Scrolling goes through `@shared/utils`.** The game's own `src/utils/reveal.ts` is gone. A
  desktop window keeps exactly what it did — the same trigger and the same landing, at any width —
  through `revealOnDesktop` in `@shared/utils`, which only decides and leaves the scrolling to the shared
  helpers. `phone-reveal.test.tsx` holds both.

## Nærmynd

A menu card above the four phases opens **Nærmynd** (2026-11-15, year-1 plan item 10): the game's
`pbno3-ki` scenario particle by particle. 25,0 mL of 0,100 M Pb(NO₃)₂ in a beaker, 0,200 M KI
added in portions of 1,00 mmól, five scenes and a slider that goes one portion past the point where
the lead runs out. Nothing is graded or stored.

- **The equations are `react()`'s.** `src/engine/naermynd.ts` reads the scenario from
  `data/problems.ts`, so the molecular, complete ionic and net ionic equations, the solubility rule
  quoted and the meðjónir are the ones Skilja and Beita show for the same pair. The I⁻ per PbI₂
  (2) comes from the net ionic equation, not from a constant.
- **Particles are amounts on a fixed scale**, two per mmól, each in a fixed place
  (`2-ar/redox-reactions`' form of the template), and `naermynd.test.tsx` holds every count to the
  rounded amount and the amounts to conservation of lead, iodide and charge.
- **The meðjónir are drawn faded** from the scene that names them, and struck through in the
  complete ionic equation.
- **The mass of precipitate** (1,15 g at the end) uses `molarMassOf` from `@shared/utils`.
- **The precipitate is drawn as PbI₂ units on the floor**; the screen says the solid really forms as
  a yellow cloud that settles. The liquid rises as the KI solution is added (25,0 to 55,0 mL),
  and the table states the volume (Siggi, 2026-11-15).

Wording drafted by Claude; review item C23 in `docs/REVIEW-QUEUE.md`.

## Its Year-3 sibling

Ksp was the sibling gap, and `3-ar/leysnijafnvaegi` closed it on 2026-09-20. This game asks the
qualitative question ("does a precipitate form, by rule?", Brown 4.2); that one asks the
quantitative one ("by Q vs Ksp?", 17.6), and the two share anchor compounds on purpose. One anchor
does not cross: PbI₂, this game's worked example, has no Appendix D row, so Leysnijafnvægi carries
no Ksp for it — see its README.

## Fixed 2026-11-15

Æfa's two choice groups, the verdict and the deciding rule, are select-then-check, and colour was
the only cue to what was chosen before Athuga. Both carried `aria-pressed` from then (year-1 audit,
Phase 0 item 6) and are radio groups with `aria-checked` since 2026-12-22
(`aefa-chosen.test.tsx`).

## Hvers konar hvarf? (2026-11-15)

Siggi's Phase 4 ruling on the year-1 plan: classifying reactions (book ch04/m68710, the module this
game follows) is taught here, recognition only. A practice card beside the phases, not a fifth
phase: nine equations, each an útfellingarhvarf, sýru-basa hvarf, redox-hvarf or brunaefnahvarf
(`src/data/reaction-types.ts`, `ReactionTypesScreen.tsx`). No oxidation numbers are worked and no pH
is computed. The items are picked to catch the look-alikes: a solid forming from a metal and a
solution (Cu + AgNO₃) or from two elements is redox, a solid dissolving in acid (Mg(OH)₂) is
acid–base, a metal in acid (Zn + HCl) is redox, and a combustion is also redox, which its note says.
A test holds that every non-precipitation item forming a solid carries a note. The run ends
`N af M rétt`, kept as `flokkarCorrect`/`flokkarTotal`; since 2026-12-22 a wrong first try gets
`Reyna aftur`, a right second try counts, and a second wrong try shows the answer uncounted. `brunaefnahvarf` is `ordabok.md`'s (Siggi, 2026-08-27) where the
book writes `brunahvarf`; `sýru-basa hvarf` is the book's.

## Open

- **Precipitate colours are named in prose, not rendered** in Kanna, whose beaker has three states (Nærmynd draws PbI₂ yellow). The colours
  a student actually sees are in the context sentences instead;
  `solubility-equilibrium/src/data/compounds.ts` in the frozen `namsbokasafn-leikir` repo has colour
  data for twenty compounds if that is ever wanted.
- **Acetate, bicarbonate and chlorate are in the book's table but not in the ion pool.** Nothing
  needs them yet, and each would need a name ruling before it could be rendered.

Ruled 2026-10-23 (decisions item 50, option a): **which rule "decides" a group-1 carbonate,
chromate, phosphate or sulfide.** Æfa asks "Hvaða regla ræður því?" and accepts every row whose own
statement settles the compound (`decidingRules` in `src/engine/precipitation.ts`) — so NaNO₃ takes
the group-1 row or the nitrate row, and KCl and NaF likewise. The carbonate row for Na₂CO₃ (and the
same for K₂CrO₄, Na₃PO₄ and (NH₄)₂S) stays rejected, although BaSO₄ is graded right through the
sulfate row's exception: that row's face states the opposite verdict, and the drill's point is that
group 1 always wins. Held by `aefa-rule-grading.test.tsx`, which fails if the anion row is accepted.
