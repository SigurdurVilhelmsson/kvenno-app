# Nafnakerfið

Chain position 3 in Year 1, between Lotukerfið and Stilla efnajöfnur, and the last game of the
autumn course (EFNA2AT02). The game teaches how an inorganic
compound is named: simple ionic compounds, metals with a variable charge (Roman numerals),
polyatomic ions, and binary molecular compounds with Greek prefixes.

> This file replaced an **unedited scaffold template** on 2026-09-22. The old one was headed
> "Kvennaskólinn Chemistry Game Template", documented a `create-game.sh` that does not exist in this
> repository, and said nothing whatever about this game. Nothing was lost by replacing it.

The name is **Nafnakerfið** on the hub card, the browser tab and the in-game header — Siggi's ruling
of 2026-09-19, held by `packages/shared/i18n/__tests__/game-titles-agree.test.ts`.

**Icelandic only since 2026-12-24** (Siggi's ruling for the nine games that had a language
switcher). The switcher, `useGameI18n`, `src/i18n.ts` and its English and Polish text are gone. The
menu's Icelandic is written in `App.tsx`, the labels in the level components, and each level's name
is a constant its component exports (`LEVEL1_TITLE`), read by the menu card and the level's own bar.
`icelandic-only.test.tsx` holds the menu to Icelandic whatever `kvenno-language` holds in the
browser, and `switcher-earns-its-place.test.ts` keeps the switcher out.

## The shape

An opening, three levels and one practice, none gated (`App.test.tsx` asserts every card is open
from the start). Since 2026-12-22 the game is on the one interface for games (`docs/game-ux-standard.md`):
the section below, _The one interface_, says what that changed.

| Card                     | What it asks                                                                                                                                  | Counted        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Jónapúsl                 | Ions fitted together until their charges cancel, then what a name has to say                                                                  | `Lokið`        |
| 1. Grunnreglur           | Four rule pages with worked examples, then one run: eight elements to call metal or non-metal, and ten multiple-choice questions on the rules | `N af 18 rétt` |
| 2. Frá formúlu til nafns | Twelve formulas in a fixed order, three steps each: pick the type, read how the name is built (support withdrawn per type), type the name     | `N af 12 rétt` |
| 3. Byggja nöfn           | Ten compounds drawn from `data/compounds.ts`; build each name by pressing parts in order                                                      | `N af 10 rétt` |
| Frá nafni til formúlu    | Eight names; pick the two ions and set how many of each (`Æfing`, not a fourth level)                                                         | `N af 8 rétt`  |

Part 1's options are constant in the data (`data/rules.ts`, the right one first) and shuffled per
question in `Level1.tsx`, so it is **not** one of the unshuffled-array defects: `docs/README.md`
lists it among the four look-alikes.

## Jónapúsl, the opening (2026-12-25)

The levels give the rules for a name. Jónapúsl comes before them and shows why there are three
kinds of name. Five pages, nothing counted:

1. **A prediction:** how many `Cl⁻` one `Ca²⁺` needs. The picture shows one of each, with a peg
   (`tappi`) for each positive charge and a hole (`gat`) for each negative one.
2. **Six compounds to make** from Na⁺, Mg²⁺ and Al³⁺ with F⁻ and O²⁻. The line under the pieces
   counts the pegs or holes left over. The way on comes when all six have been made, and what is
   learnt there is that the charges alone settle the ratio, so the name need not say it.
3. **A prediction on brackets:** how kalsíumnítrat is written.
4. **A prediction on the Roman numeral,** with `Cu₂O` and `CuO`.
5. **A prediction on CO and CO₂,** where there are no charges to work the numbers out from. The
   three ways of naming then stand side by side.

What to know before changing it:

- **No formula or name is stored.** `data/jonapusl.ts` takes both from `data/ions.ts`, as Frá nafni
  til formúlu does, and a test holds them to `compounds.ts` where that has the compound.
- **Fluoride and not chloride,** because the book uses aluminium chloride as its example of a metal
  and a non-metal that do not make an ionic compound (`ch02/m68696`).
- **Copper's two oxides and not iron's two chlorides,** because they rule out every way of reading
  the numeral as a count: `Cu₂O` has two copper ions and the numeral one, `CuO` one copper ion and
  the numeral two, and both have one oxide ion. In `FeCl₂` and `FeCl₃` the numeral is also the
  number of chloride ions.
- **A set with the right ratio and too many ions** (two Mg²⁺ and two O²⁻) closes, and the line says
  that fewer ions give the same ratio. It does not count as made.
- **A counter at its limit is `aria-disabled`, not `disabled`:** a button that turns off under the
  finger drops focus to the page. The phone check for this page found it.
- It is the first card on the menu, and the one focused there until it or part 1 is done.

`jonapusl.test.ts` holds the data and `jonapusl-screen.test.tsx` plays the section through.

## What matters before touching it

**Level 3's parts come from the name, not the formula.** It used to improvise its parts from element
symbols, and 33 of the 51 compounds in its pool could not be assembled at all — no Roman numeral, no
polyatomic ion, no root for six metals, no elided prefix. `data/naming.ts` now declares the naming
vocabulary once (Greek prefixes, element roots and first-element stems such as `brennisteins-`,
polyatomic ions, Roman numerals) and `segmentName` decomposes a name
back into it with backtracking. `utils/nameParts.ts` builds the tray: the name's own morphemes plus
2, 3 or 4 distractors by difficulty, same kind first. Level 3 grades on case-insensitive string
equality against `compound.name`, with only a Greek prefix's last vowel before `oxíð` folded away
(`utils/nameMatch.ts`), so a name the parts cannot spell is an unanswerable question. The pool is 65 of the 72 compounds; `name-builder.test.ts` pins both numbers.

**Acids and hydrates came from the book, 2026-11-15** (year-1 plan item 13). `ch02/m68698` names
both and the game had neither. Part 3's pool gains the book's nine acids (binary: vetnisklóríðsýra,
vetnisbrómíðsýra, and H₂S(aq), which is `vetnissúlfíð` without the ending since Siggi's
ruling of 2026-12-31; oxo: kolsýra, saltpéturssýra and -sýrlingur, brennisteinssýra
and -sýrlingur, fosfórsýra) and four hydrates (kopar(II)súlfat pentahýdrat and three more), so the
pool is 65. `naming.ts` declares the new parts: `vetnis-` and `saltpéturs-` stems, `sýra` and
`sýrlingur`, and the hydrate words (`pentahýdrat` …) as whole parts that carry their space, so a
built name reads as the book prints it. Only the counts the book's hydrates use are offered; it
writes `þríhýdrat` where this game's prefix for three is `trí`. `acids-hydrates.test.ts` holds the
names to the book's table and each hydrate's prefix to its formula. HF is left out: the book's
`vetnisflúoríðsýra` sits beside the platform's ruled `flússýra`. Name → formula is the third part of
item 13, below.

**Frá nafni til formúlu, 2026-11-15** (item 13's third part): part 3 the other way round, on a
card of its own under the three levels, badged `Æfing`. It is not a fourth level (Siggi,
2026-08-29), and its count is kept apart from the levels'. The student reads a name, picks its
cation and anion from four each (the same metal at its other charge is always one of the four),
and sets how many of each with steppers. The total charge shows as they go, as Stilla efnajöfnur
counts atoms. What is graded is the ions and the lowest whole numbers. `data/ions.ts` holds the
ions and derives every formula from the two charges. Its pool is every simple ionic compound in
`compounds.ts` whose name and formula one ion pair spells (40), and it throws on import if one
does not. Fe₃O₄ (two charges) and Mn₂O₇ (Mn(VII) is no ion a student meets) are left out, as are
the hydrates. Feedback names the first thing wrong. A charge that does not cancel is said
without the counts. Until 2026-12-22 the lowest-ratio verdict printed the formula, so a retry after
it did not count (decision 1 (b)); it now says only that the lowest whole numbers are used, and a
right second try counts as everywhere else. `name-to-formula.test.tsx` holds the formulas to
`compounds.ts` and plays a run to a perfect count. Wording drafted by Claude.

**Exclusion is declared, not inferred.** `excludeFromNameBuilder` sits on the seven compounds that
are a single indivisible word — the trivial names (H₂O, NH₃, CH₄) and the four diatomic elements.
It replaced a filter that matched a parenthetical in Fe₃O₄'s old name, which meant correcting that
name would silently have changed the question set. Fe₃O₄ is now `Járn(II,III)oxíð` and in the pool.

**B5, the wrong names, fixed 2026-08-26.** P₄O₁₀ lacked its tetra- prefix, cobalt was misspelled,
Fe₃O₄ carried a descriptive label rather than a nomenclature name, sulfur's root in `naming.ts` was
not an Icelandic word (it is now `súlfíð`), and PCl₅ lacked the accent on `Fosfór`.
`compound-names.test.ts` guards all of them, and checks that molecular names carry the prefixes
their formulas require.

**Levels 1 and 2 hardcode their own examples** (`data/rules.ts` and `data/challenges.ts` since
2026-12-22, the components before). That is how the `Fosfór` correction was first only
half-applied: it reached `compounds.ts` and not the levels. The duplication is deliberate, since
the examples carry per-level teaching text, so `compound-names.test.ts` checks agreement instead:
any formula both a level and `compounds.ts` know must be spelled the same in both. **If you fix a
name in `compounds.ts`, grep the other two data files too.**

**Level 2 no longer prints the answer (B14).** Step 2 used to end with the finished name and Step 3
repeated it above the input. `supportLadder` now fades support per compound type: the first item of
a type is worked in full, the second blanks each transformation (`súrefni → ?`), later ones show
only the pattern. `level2-no-answer-leak.test.tsx` holds it.

**`Kalíumdíkrómat` stays.** K₂Cr₂O₇ was removed from `1-ar/lausnir` on 2026-08-26, where a student
is told to weigh it out; here naming it is a paper exercise, so it is kept deliberately.

### When adding a compound

1. Add it to `COMPOUNDS` in `src/data/compounds.ts` with a formula, name, type, category and
   difficulty.
2. Run the tests. If its name needs a morpheme `naming.ts` does not declare, `name-builder.test.ts`
   fails and names it — add the morpheme there, not a special case in the builder. The same file
   fails on a morpheme nothing uses, so do not declare speculative ones.
3. Only set `excludeFromNameBuilder` for a name that genuinely has no parts;
   `compound-names.test.ts` lists exactly which formulas are excluded and will need updating.
4. Update the counts `name-builder.test.ts` asserts (pool size and excluded count).
5. Check the name against `packages/shared/i18n/ordabok.md` and the textbook before inventing one.

## Layout

```
src/App.tsx                     menu (MenuCard), best results, Námsleiðin chain string
src/data/compounds.ts           72 compounds: part 3's pool and Frá nafni til formúlu's
src/data/naming.ts              the naming morphemes and segmentName
src/data/ions.ts                the ions and the formulas they make (Frá nafni til formúlu)
src/data/rules.ts               part 1: the four rules, the eight elements, the ten questions,
                                and the reason under each wrong option
src/data/challenges.ts          part 2: the twelve compounds, the type names, supportLadder,
                                the Greek prefixes, nameKey and foldLetters
src/utils/nameParts.ts          part 3's tray, distractors, pool selection
src/utils/nameMatch.ts          the prefix-vowel fold parts 2 and 3 grade with
src/utils/nameSlips.ts          part 2: what a wrong first name is told
src/utils/builderSlips.ts       part 3: what a wrong first build is told
src/utils/nameToFormula.ts      Frá nafni til formúlu: judgeFormula, nudgeVerdict, explainVerdict
src/utils/editDistance.ts       the table behind "Þú varst nálægt" and the one-letter slip
src/utils/dropEarlyClicks.ts    drops a tap on a fresh verdict (the second half of a double tap)
src/components/Choices.tsx      the game's radiogroup, until the shared option list is on main
src/components/Level1.tsx       rule pages, then the run of 18
src/components/Level2.tsx       type, worked step, name
src/components/Level3.tsx       name builder
src/components/NameToFormula.tsx  ions and counts
src/__tests__/play.ts           how a test plays the game: the fixed buttons and each frame
src/__tests__/                  App, level-results, first-try, second-try, phone-scroll,
                                name-to-formula, level2-*, level3-*, compound-names,
                                name-builder, name-parts, acids-hydrates, data, worked-examples,
                                icelandic-text, mobile-interaction, level1-groups-card
```

## The one interface (2026-12-22)

The game moved onto `docs/game-ux-standard.md`, and is in `ALIGNED` in
`packages/shared/i18n/__tests__/ux-standard.test.ts`. The chemistry and the data are unchanged; the
loop each section runs is the shared one (`usePracticeRun`, `PracticeFrame`, `PracticeActions`,
`FeedbackPanel`, `SectionBar`, `ResultScreen`). The rulings this needed are listed for Siggi in
`docs/REVIEW-QUEUE.md` C34.

- **Menu.** Four `MenuCard`s; each shows its best run as `N af M rétt` once played, recorded as the
  result screen opens. The "Framvinda" box is gone: the cards say it. A best run saved from the old ten-question part 1 (`N af 10 rétt`) stays on its card until the level is played again, and is not compared with a run of 18.
- **Part 1** is one run of 18. The eight elements used to be an uncounted warm-up before the
  questions; they are now its first eight items. A tap picks and `Athuga` checks. An element has
  two options, so its verdict gives the answer and there is no second try. A rule question has
  four: a wrong first choice gets the reason that option is wrong (`reasons` in `data/rules.ts`,
  never the answer), `Reyna aftur` and `Næsta`; a right second choice counts; a second wrong one
  prints the answer, one sentence on why (`solution`) and the common mistake: the rule's own, or the
  question's where it is about something else (`misconception`).
- **Part 2** is three steps a compound on one frame. The type is asked until it is right
  (`Reyna aftur`, no `Næsta`, the type never printed), and a compound whose type took more than two
  tries does not count, which the verdict under its name says. The 1,5 s pause after the type and
  the `Ég skil` button are gone: the worked step opens at once and ends `Áfram`. The name has two
  tries: `nameSlip` says what is wrong with the first (a Roman numeral missing or not belonging, a
  Greek prefix on an ionic compound, which half is right, one letter off), and the second wrong try
  prints the name. The field no longer takes focus when its step opens, so a phone's keyboard does
  not cover the formula; `Reyna aftur` returns focus to it. An opened hint stays through the
  verdict.
- **Part 3** has two tries. A wrong first build is told the first rule it breaks (`builderSlip`:
  order, hydrate word, acid rule, Roman numeral, Greek prefixes, polyatomic ion, elements), never
  the name, and the parts stay for `Reyna aftur`. The name, its rule, the compound's `why` and "Þú
  varst nálægt" come with the final verdict. `Hreinsa` returns the parts to the tray as dealt; it
  used to deal a new tray, which showed by comparison which parts were distractors. A part pressed
  hands focus to the part that took its place, so a keyboard user is not sent back to the top.
- **Frá nafni til formúlu** has two tries; the ions are radios and what was set stays for `Reyna
aftur`. No first verdict prints an ion or the formula (`nudgeVerdict`).
- **No option, part or ion is coloured right or wrong**: the pick is an orange outline, and green
  and red are the verdict panel's alone. The third rule's colour is teal, since green would read as
  "right".
- **What a first wrong verdict may say is held by tests**: `first-try.test.ts` runs every wrong
  option, some thirty wrong names a compound and every one-part slip of every name in the pool, and
  fails on a sentence that contains the answer.

## Phones and laptops: where the page lands and where focus goes

`PracticeFrame` does the revealing and the focus moves for all four sections, at every width: a new
item or step opens with its prompt on screen and focus on it; `Athuga` moves focus to the verdict
(`role="group"`, named `Niðurstaða`), never to `Næsta`; `Reyna aftur` returns it to the options,
the field or the name being built. `Athuga` and `Næsta` each ignore a press within 400 ms of
appearing, and a tap on a fresh verdict is dropped (`dropEarlyClicks`), so a double tap neither
skips the verdict nor folds "Af hverju?" shut. `phone-scroll.test.tsx` holds what this game adds
around the frame, and `e2e/mobile-game-screens.ts` carries a loop for each section.

- **One frame serves part 2's three steps, and it reads a change in `retries` as `Reyna aftur`.**
  Pass the count on every step: left off the worked step it went 1, 0, 1 after a wrong type, and
  the name step opened with focus in the field and the keyboard up.
- Every loop fits 360 by 640 and 375 by 548 with no scroll, and 1366 by 768 with the options
  beside the prompt. The deliberate scroll is part 2's worked step for a molecular compound on a
  phone, where the Greek-prefix table follows the breakdown; it ends `Áfram`.
- On a phone the options, the tray or the ion controls give their place to the verdict once
  `Athuga` is pressed (`phone:hidden`), and `Reyna aftur` brings them back.
- **A phone on its side** gets the frame's two columns. The verdict and its buttons are on screen
  in every section, but before it `Athuga` is a short scroll (30 to 100 px) under the options of
  part 2's type step, the tray of part 3 and the counts of Frá nafni til formúlu. Part 2's four
  types go in one column there (`phoneTwoUp` is for a phone held upright): two to a row in half the
  width broke every label over three lines. Part 3's recorded loop is held to "stays usable" there
  for that reason.
- **The recorded result paths are long** (part 1 plays eighteen items, part 2 twelve compounds of
  three steps), so `e2e/mobile-games.spec.ts` gives a path the time its steps take on top of the
  usual 30 s.
- Each section opens at the top of the page at every width (`useScreenTop` with `anyWidth`), and
  back on the menu focus goes to the first level not yet done.

## Fixed 2026-12-23 — two word rulings

Siggi ruled both on 2026-12-23, each the book's word, and `icelandic-text.test.ts` holds them.

- **A group of the periodic table is `flokkur`.** The hints, the `Mundu:` card, a rule's description
  and one wrong option with its reason said the other word, 17 times in all: `Í flokki 1
(alkalímálmar)`, `(flokkar 1–12, nema vetni)`, `Járn er í flokki 2`. Both words are masculine, so
  only the noun moved. The reason for that wrong option said the group's number in one word built on
  the old noun; it now reads `flokksnúmer er ekki í nöfnum efna`, the book's word (four times in its
  passages on ion charges; neuter, `flokksnúmerið`, `flokksnúmerinu`). The other word stays where it
  is an ordinary one, a group of atoms that makes a polyatomic ion (part 2's type step, two of part
  3's slip sentences), so the test bans it only before a group's number or joined to `númer`.
- **A hydrocarbon is `vetniskolefni`.** Methane's line read as the simplest carbohydrate; it is now
  `Einfaldasta vetniskolefnið`. The book keeps the shorter word for carbohydrates, and the game
  names none, so the test bans that word here outright. Narrow it before a sugar joins the
  compounds.

## Fixed 2026-11-15 — the year-1 audit's terms

The audit (`/mnt/project-files/1-ar-throun/throunaraaetlun-2026-11-15.md`, Phase 0 item 1) found
the game's class names disagreeing with `ordabok.md` and the textbook, and Siggi ruled that the game
prints the book's own forms (ch02/m68698):

- **`jónaefni`, not `jónefni`** (about 65 sites, the Level 2 type buttons included), **`jónatengi`**
  for an ionic bond and **`samgilt tengi`** for a covalent one (neuter, so `samgild tengi` in the
  plural). Each is now a `governed-terms.test.ts` row.
- **A molecular compound is `sameindaefni`**, where Levels 1 and 2 said `Sameind`, matching Level 3.
  The internal category id `sameind` in `data/compounds.ts` is never shown and was left.
- **Oxide prefixes keep their vowel**: Díniturtetraoxíð, Díniturpentaoxíð, Díklórheptaoxíð,
  Tetrafosfórdekaoxíð. `naming.ts` no longer declares elided oxide parts, so Level 3 builds these
  from `tetra` + `oxíð`. The elided spelling is still graded right in Levels 2 and 3
  (`utils/nameMatch.ts`). `compound-names.test.ts` fails on a printed elided name.
- **NaHCO₃ is `Natríumbíkarbónat`**, as the book names it, and `bíkarbónat` replaces
  `vetniskarbónat` among the polyatomic ions.

## Fixed 2026-10-23 — the mobile-pass decisions

- **Level 2 accepted a name typed without its Icelandic letters in silence** (decision 36, option
  (c)). `foldLetters` still folds `ó` to `o`, `ð` to `d` and so on, so `Kaliumbromid` is right and
  counts, but where only that fold makes it match the verdict reads `Rétt — en skrifaðu
Kalíumbrómíð`: a phone keyboard types every Icelandic letter, and silent acceptance taught the
  flattened form. Case, spaces and brackets still never count (`level2-icelandic-letters.test.tsx`).
- **Level 3 accepted only the elided prefix** (decision 37). The tray can offer `tetra` and `oxíð`
  beside `tetroxíð` (under 1 % of trays for N₂O₄, N₂O₅, Cl₂O₇ and P₄O₁₀), and the textbook
  (`ch02/m68698`) accepts both forms, but a student who built `Díniturtetraoxíð` was told they were
  close and shown the `a` in red. `handleCheck` now folds the prefix vowel with Level 2's fold,
  which moved to `utils/nameMatch.ts` so both levels share it (`level3-prefix-elision.test.tsx`).
- **Level 3's info line gave answers away** (decision 38, option (a)). `compound.info` printed under
  the formula before the student built anything, and on 20 of the 59 compounds it stated the charge
  or the ion being asked for (`Kóbalt +2` over Co(NO₃)₂; `Ammóníum (NH₄⁺) + Klóríð`, the whole
  answer, over NH₄Cl). It is split, as `lausnir` split its own: `observable`, shown before the
  answer, and `why`, shown under it once the name is checked. NaOH and Fe₂O₃ keep a part before
  (`Sterkur basi`, `Ryð`). The four ions Levels 1–2 never teach, for which the line was the only
  route — ammóníum, fosfat, vetniskarbónat, díkrómat — are on the rules panel's `Fjölatóma jónir`
  line, and Fe₃O₄ keeps `blanda Fe²⁺ og Fe³⁺` before the answer, as ruled
  (`level3-info-leak.test.tsx`).
- **The menu's `Af hverju nafnakerfið?` card** said `Sama nafn, sama efni — óháð tungumáli`, while
  the game teaches `Natríumklóríð`, not `sodium chloride`. It now reads `Sama kerfi, sama efni — á
hvaða tungumáli sem er` (decision 41; `App.test.tsx`).
- **The warm-up's `Mundu:` card** said metals are groups 1, 2 and 3–12 and non-metals 15–18: hydrogen
  is in group 1, groups 13–14 were missing (Al, Sn and Pb, all used in Levels 2–3, among them), and
  15–16 hold metals too. It now says where on the table each sits, `vinstra megin og í miðju
(flokkar 1–12, nema vetni)` and `efst til hægri (flokkar 14–18, að hluta)`, under the same labels
  (decision 40, option (b); `level1-groups-card.test.tsx`; the word for a group is the 2026-12-23
  ruling's, above).

## Fixed 2026-09-23

- **The menu's score denominators.** The stored score is points — 10 per Level 1 question over 10
  questions, 5 + 10 per Level 2 item over 12 items — but the menu divided it by the question count,
  so a perfect run read `100/10` and `180/12`. Each level now exports its maximum
  (`LEVEL1_MAX_SCORE` = 100, `LEVEL2_MAX_SCORE` = 180) and the menu divides by that.
  `level-max-score.test.tsx` plays a perfect run of each level and holds the export to it.
- **Level 1's dead hint multiplier** is gone. It was initialised and reset to 1.0 but never lowered,
  and the quiz shows no hints, so it charged nothing; `onComplete` now reports 0 hints used.
- **`mónó-`.** Levels 1 and 2 taught the Greek prefix without its accents while Level 3's tray, built
  from `PREFIXES` in `data/naming.ts`, offers `mónó` — as does the textbook's prefix table
  (`ch02/m68698`). `icelandic-text.test.ts` holds Level 2's prefix table to `PREFIXES`.
- **Icelandic that was wrong**, each held by `icelandic-text.test.ts`: the neuter `forskeyti` declined
  as masculine (`grísk forskeyti`), `forskeyti` mistyped as "the president", `hliðarmálmur` for
  transition metal (`ordabok.md`), `halógenar`, split compounds (`klóratóm`, `súlfatjón`,
  `nítratjón`, `hýdroxíðjón`, `Heildarstig`), agreement in five Level 3 info lines, the English
  `rust`, two info lines that were not Icelandic words at all (SO₂, XeF₄), `tvíefnasamband` for the
  book's term, and Level 3's "letters that differ" sentence.
- **Level 3's rule after a variable-charge answer** said only `málmleysingi-íð`, so after
  Kopar(II)súlfat and the three nitrates it described an anion the name does not have. It now carries
  the same polyatomic-ion sentence the plain ionic rule always had (`level3-rule-text.test.ts`).
- **Level 3's "Þú varst nálægt" highlighting** compared the names position by position, so one
  missing or extra character painted every letter after it red — `)nítrat` for a student who built
  `Járn(II)nítrat` — under a note saying red marks what differs. It now aligns the two through the
  edit-distance table, marking only the wrong character or a `·` where one is missing
  (`level3-near-miss.test.tsx`, including every single edit of every name in the pool).
- **Level 2's Enter key** submitted a whitespace-only answer the disabled button would not, and
  marked it wrong (`level2-blank-answer.test.tsx`).
- **Level 2 marked `Díniturtetraoxíð` wrong.** Step 2 builds N₂O₄ as `dí + nitur + tetra + oxíð`,
  and the textbook's naming section (`ch02/m68698`) says students may keep the prefix's last vowel
  before a vowel or drop it, but the grader took only `Díniturtetroxíð`. A student who followed the
  steps exactly was marked wrong under a summary that printed the very parts they had joined.
  `normalizeAnswer` now folds the two forms together (`level2-prefix-elision.test.tsx`).

## The clarity review (2026-12-26)

Every screen was read as a student meets it (Siggi's ask; `docs/game-ux-standard.md`, _Five questions
for every screen_). What it changed, and what to keep:

- **A worked example is never the answer to a question of its own level.** The rule pages of part 1
  worked MgO, CuO and Na₂SO₄, which three of its questions ask for, and part 3's rules panel, open
  beside the question, printed names from its own pool.
  `worked-examples.test.tsx` holds both. The panel's compounds stand outside `COMPOUNDS`, so adding one
  of them to the pool fails the test.
- **A rule says how, not only that.** The page on variable charge now finds the charge from the negative
  ions, and part 2's parts and part 3's `why` lines show the same sum. Before, `(III)` was stated.
- **Part 2 shows the rule and then the parts.** The type used to be named three times on one screen
  under two names. `steps` is `{ nameParts, builtFrom }`; `builtFrom` is for the verdict only.
  No hint names the type or the answer.
- **Part 1's three hint tiers per question were never shown** and are gone. `solution` is what is
  shown once the answer is out.
- **One colour, one kind of part in all three levels:** forskeyti orange, fjölatóma jón teal, hleðsla
  purple. The key above part 3's tray lists only the kinds dealt.
- **Part 1's memo does not say `-íð`,** since two questions ask for it; part 2's and 3's do.
- `borðsalt` is `matarsalt`, the book's word.

## The drawings (2026-12-26)

Jónapúsl's pieces are shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling). They still say
which ions lie there and whether they close, and never the formula, since a page may ask for it. Two
prediction cards have a picture of the substances themselves: the red and the black powder of the
two copper oxides on a watch glass (`OxideHeap`), which open on their ions, and the molecules CO and CO₂ (`CarbonOxide`), which open
on their names.

## Three practices for EFNA2AT02's tests (2027-01-01)

`components/Aefingar.tsx` holds three counted sections, each with versions for the next run: `Jónaefni
eða sameindaefni?` (`data/flokkun.ts`), `Ensk heiti` (`data/enska.ts`: names typed in English and names read)
and `Frá sameindaformúlu til reynsluformúlu` (`data/reynsluformula.ts`). They train kinds of task the class's
tests ask for and the three parts do not. A typed answer is the shared `textTask`. No formula set or question
comes from a test.

## Leystu á blaði, and the core parts (2027-01-01)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: a formula from two ions, three ways of naming, and names in Icelandic and English.
Nothing is counted, so it ends `Lokið`. The screen is shared (`@shared/components/PaperTasks`), and none
of it comes from a class test. `paper-tasks.test.tsx` plays the section and works out every sum again.
The cards marked `Aðalatriði` are those Siggi approved for the autumn course; `core-parts.test.tsx` holds them.

## Open

- **Two endings on one compound are not offered as a slip in part 2**: a name with the right metal
  and `-at` for `-íð` is told to look at the non-metal's ending, which is right, but a name that is
  wrong in two places is told only the first.
