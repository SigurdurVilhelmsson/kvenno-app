# One interface for every game and virtual lab

Siggi's ruling, 2026-12-22: all labs and games have one consistent design and UX, so a student
spends attention on the chemistry and none on working out the interface. This file is that design.
A new screen follows it. An existing game is brought to it when it is next reworked, and
`packages/shared/i18n/__tests__/ux-standard.test.ts` holds every game that has been.

It adds to, and does not replace, the phone recipes in `packages/shared/styles/README.md`, the
particle-view template in `docs/particle-view-template.md`, the drawing style in
`docs/drawing-style.md` (every drawing is shaded, Siggi, 2026-12-26) and the rules in `CLAUDE.md` (no scores
or timers in learning phases, `N af M rétt`, scrolling through `@shared/utils`, focus to the
feedback after a commit).

## Why a standard was needed

A count on 2026-12-22 of the 26 games' own source found the same job done several ways:

| Job             | Ways in use                                                                           |
| --------------- | ------------------------------------------------------------------------------------- |
| Commit          | `Athuga` (11 games), `Athuga svar` (12), `Staðfesta` (3), `Senda inn` (1)             |
| Go on           | `Næsta` (9), `Næsta spurning` (13), `Næsta` + a noun (19), `Halda áfram` (3), `Áfram` |
| Hint            | `Vísbending` (18), `Sýna vísbendingu` or `Fá vísbendingu` (10)                        |
| Menu card       | shared `MenuCard` (the 8 year-3 games), solid colour buttons, white cards, own markup |
| Section heading | each game's own markup; no shared part                                                |
| Second try      | present in a few practices, absent in most levels                                     |
| Prediction      | written per game where it exists (14 games use the word)                              |

None of these differences teaches anything.

## The three kinds of screen

A game has a **menu**, **section screens** and a **result**. Nothing else.

### 1. Menu

Top to bottom, always in this order:

1. `Header variant="game"` with the game's one name.
2. One sentence on what the game is for.
3. The cards, all `MenuCard`, named and placed as the next section says:
   - the explore step, `tone="kanna"`, and Nærmynd, `tone="naermynd"`, both amber;
   - the parts, `tone={1}` to `{4}` (blue, green, purple, orange), by the number they carry;
   - practice beside the parts: `tone="aefing"`;
   - a virtual experiment tied to a class lab: `tone="tilraun"`.

   The word and the icon of the four kinds are `MenuCard`'s own: the table under
   [What means what](#what-means-what) says what each stands for.

4. `Af hverju …?`, the Námsleiðin line, the chapter line and under them the link `Fleiri viðfangsefni`
   (`MoreGamesLink`), to the year's list of games. A game that another year's list carries too
   (`2-ar/rafeindabygging`, opened from Year 1's list with `?ar=1`) leads back to the list the
   student came from, from both links.
5. The way to start over, `MenuReset`: `Endurstilla`, which asks `Eyða framvindu?` before it clears. In
   Years 2 and 3 it ends the progress line (`MenuProgress`), which counts the numbered parts,
   `2 af 3 hlutum lokið`; in Year 1, where each card says its own
   result, it stands alone.

#### What a card is called, and where it stands

Siggi's ruling, 2026-12-28. The sections were called `Stig 1` to `Stig 3`, from when the games gave
points, two games had a `Stig 0`, and six said `Skilja`, `Æfa`, `Beita`. None of those names told a
student what was behind the card. Now:

- **A part is named for what it teaches** (`Hve mikið myndast?`, `Frá formúlu til nafns`), never for
  its place, its difficulty or what the student does there. No card says `Stig`, `Skilja`, `Æfa`,
  `Beita`, `Hugtök` or `Erfitt`.
- **Only the parts that build on each other carry a number**, counted from 1 down the menu, and the
  colour follows the number: blue, green, purple, orange, and from the fifth part blue again. Kanna,
  Nærmynd, a practice, an experiment and Keppnishamur carry none. A topic that nothing after it
  builds on is a practice, as Markverðir stafir and Rafkleyfi are, so no menu starts at 0.
- **The order is the order a student learns in.** Kanna first, then Nærmynd, each right before the
  part it prepares for: the student predicts before the game shows. Then the numbered parts, each
  followed by its own practices, then the class labs, then what is marked `Ítarefni`, and
  Keppnishamur last. A practice the parts themselves build on stands before the first of them
  (Sýrur, basar og pH in Sýrufastinn).
- **Two Kanna cards in one game need names of their own** (`Atómsmiðjan` and `Mynstrið`), and no two
  cards on a menu have the same name.
- **A game is a `viðfangsefni`, never a `leikur`**, on every page: `Fleiri viðfangsefni`.

The bar of the screen a card opens says the card's name, number included. A sentence that points at
a part says `í 2. hluta`. The code keeps the names it had (`level1`, `skilja`, `Level0SigFigs`), and
so does saved progress, so that nobody loses a result when a card is renamed or moved.
`packages/shared/i18n/__tests__/section-names.test.tsx` opens every menu and holds the names, the
numbers, the colours and the bars to this.

A card shows its result as the chip `MenuCard` draws: `N af M rétt`, or `Lokið` where the section
cannot end wrong. The chip is green only for `Lokið` and a full count, since green means right; a
part of it is grey, and `0 af M rétt` has no tick.

The parts a student should take first when time is short carry the mark `Aðalatriði`, an orange
outline beside the title, and one line above the cards says what it means (Siggi, 2026-12-31). The
menu's cards stand inside `<CoreParts titles={…}>`, which names them by title, so the order of the
cards does not change. The list is Siggi's, course by course, and
`packages/shared/i18n/__tests__/core-parts.test.tsx` holds every menu to it: two to five cards in
a game (one in Rafeindabygging for EFNA3RL05), never all of them, and never one marked `Ítarefni`.
A second-year game opened with `?ar=3` marks what that elective takes there. The autumn courses
EFNA2AT02 and EFNA3JL05 mark nothing until their weekly plans are in, and the two reviews mark
nothing, since every card there is one.

A section that goes beyond the course the game is taught in stays in the game and carries the mark
`Ítarefni`: `extra` on its `MenuCard` draws the shared `ExtraMark` chip beside the title, grey on
white so that it is not read as a result. Where only some items of a section go beyond the course,
each of them carries the same chip beside its heading and the card carries none. Straight after
a heading's or a line's words the chip takes `afterWords`, so that a screen reader says a comma
between them (`Hlutfelling, Ítarefni`) and not the two as one word. The word stands in one
constant, `EXTRA_LABEL` (`packages/shared/components/GameMenu/ExtraMark.tsx`), and which sections
are extras is Siggi's ruling, course by course.

A marked card counts as any other card. Marked items inside a counted section are not in its count
(Siggi, 2026-12-23: "Each level counts its taught items only … The Ítarefni items follow, marked,
and a student may stop before them."). They are the section's last items in the data. The taught
items make the run, which ends `N af M rétt` over them alone, and the result offers the rest
(`useRunWithExtras` for the two runs, `onExtras` on `ResultScreen` for the offer). Opened, they run
with their own position (`1/2`), marked, never counted, and lead back to the same result.

| Game            | Marked `Ítarefni` (EFNA2MH03)                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------- |
| Lausnir         | the problem in ppm or ppb, after part 3's `N af 10 rétt` (ruled 2026-12-24)                         |
| Reynsluformúlur | the three problems on brunagreining and their page, after part 3's `N af 4 rétt` (ruled 2026-12-31) |

| Game                 | Marked `Ítarefni` (ruled 2026-12-23, EFNA2EH05)                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Oxun og afoxun       | the cards Kerspenna, Jöfnur í súrri lausn, Jöfnur í basískri lausn and, ruled 2026-12-31, part 3                                                              |
| Lewis-myndir         | the three questions on vokmyndir and their page, after part 3's `N af 5 rétt` (ruled 2026-12-31)                                                              |
| VSEPR-rúmfræði       | svigrúmablöndun, σ- and π-tengi: ten questions and their page, after part 3's `N af 6 rétt`, and the card σ- og π-tengi í stærri sameindum (ruled 2026-12-31) |
| Millisameindakraftar | the card Samþynningareiginleikar                                                                                                                              |
| Lögmál Hess          | the two Born-Haber puzzles, after part 2's `N af 6 rétt`                                                                                                      |
| Lífræn nafnagift     | eter, amín, amíð and cis and trans, after part 3's `N af 11 rétt`                                                                                             |
| Hvarfhraði           | the cards Nærmynd (half-life) and Heildað hraðalögmál (ruled 2026-12-30; Arrheniusarjafnan is taught)                                                         |

| Game              | Marked `Ítarefni` (ruled 2026-12-23, EFNA3JL05)                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| pH Títrun         | the two problems on fjölvirkar sýrur, after part 3's `N af 9 rétt`                                 |
| Leysnijafnvægi    | part 3 (ruled 2027-01-01), and its two orders of precipitation after `N af 6 rétt`; Nærmynd's Mohr |
| Hliðrun jafnvægis | the numbers on how far K moves with temperature, in the numbers panel                              |

One game stands on two years' lists, and there the course decides: `Rafeindabygging` opened from
Year 1's list (`?ar=1`) marks Cr and Cu in part 3, which EFNA2AT02 leaves out, and asks them after
`N af 6 rétt` (Siggi, 2026-12-25). Opened from Year 2's list they are two of the eight counted.
Opened from the Year 3 list (`?ar=3`), under EFNA3RL05, `Oxun og afoxun` marks nothing: that course
teaches whole equations and cells. `VSEPR-rúmfræði` opened the same way, under EFNA3LÍ05, marks
nothing either, and part 3 is then one run of sixteen questions, svigrúmablöndun first.

Each of these games has a test that holds the mark to those places and off every other.
Lífræn nafnagift's four belong to the elective course on organic and biochemistry. They need
teaching of their own, so their two pages come after the result as well, each marked at its
heading, before the seven questions. A counted question shows nothing of the Ítarefni: not in its
options, not in a reason, and not in the table under it.

A view that is never counted takes the mark and nothing else: a Nærmynd scene beyond the course
carries it at its heading and at its place in the row of scenes (Mohr-títrun in Leysnijafnvægi),
and a panel carries it beside its heading while it shows what goes beyond the course (the numbers
panel of Hliðrun jafnvægis after heating or cooling, where it puts a number on the change in K;
which way the equilibrium shifts is taught and is not marked).

### 2. Section screen

Every section screen starts with `SectionBar`: `← Til baka` on the left, the section's name in the
middle, the position `3/7` on the right and a thin progress line under them. The back control is
always in that place and always says `Til baka`. A screen with no position to show (a teaching
page, a timed run) leaves the position and the line out. A section screen carries no game `Header`:
the bar is the one way back, and the menu holds `Fleiri viðfangsefni`. On a narrow phone a name with a
word of 17 letters or more (`Magnesíumtilraunin`, `Samþynningareiginleikar`) takes a line of its own
under the other two, so that no word breaks in the middle; the bar is as tall as it was with the
word broken.

A section opens at the top of the page at every width. A menu is often taller than a laptop screen,
and a section opened from its lower cards would keep the menu's scroll and start with its bar above
the screen. The game's `App.tsx` passes `anyWidth` to `useScreenTop` for every screen but the menu;
the way back to the menu does not move a laptop.

A set or a single item may be opened by the game's address, for a link from another game or for a
teacher who wants one item on the board: `?sett=titrun` in Einingakeðjan, `?stig=2&nr=7` in Lögmál
Hess. An item opened so is that item alone under the same bar, with its place in the section. It
counts nothing, saves nothing to the game's progress and ends `Lokið`. An address the game cannot
read opens its menu, as no address does.

**Every section has an address, and nothing a student has done is lost by accident** (Siggi's
"Fix 1, 2 and 5 first", 2026-12-30). A game holds its screen with `useScreen`, so a section's
address is the game's with the section's name after a `#`. The browser's Back button goes from a
section to the menu, not out of the game. A reload, or a phone that put the tab to sleep, comes back
to the same item with the same options and tries. A section left with Back goes on where it was when
it is opened again; one left with `← Til baka`, or finished, starts over. For that:

- Everything a section knows of the student's run is held by `useKept`, and what was drawn by chance
  (an order of options) by `useKeptMemo`, each under a name of its own: `Level2.problems`. What only
  moves on screen stays in `useState`.
- **No two states on screen at once may share a name.** Then nothing of the run is kept. So a part
  that can stand twice on a screen holds its state with `useState`, or takes its name from the
  screen that uses it.
- A kept value is plain data and comes back as a copy. Compare by id, never with `===`.
- It lives in that tab only (`sessionStorage`), and a new version of the game starts runs over.

Under the bar a section is one of six things.

**A teaching page.** Text and pictures, ending in one orange button: `Byrja` when practice follows,
`Áfram` when another page follows. A practice that can be opened before its topic has been taught
opens with one (teach before test). A practice in parts has one before each part: the first ends
in `Byrja`, and a page that stands between the items of one run ends in `Áfram`, since `Byrja`
there would read as a new start, and shows no position in the bar. On a laptop a teaching page
stands in two columns where that shows it whole with its button. A page whose point is to try
things (Kanna) shows a line where the button will stand, saying what is left to try
(`Prófaðu allar fjórar blöndurnar (2/4)`), and the button once all of it has been tried. Its own
controls are grey, and nothing on it is graded.
Where the student searches for something, the way on comes with the find and then stays while they
look at the rest. What was found is said in the neutral blue panel, and a name or a symbol for it
(a constant, a law) is given there and not before. Focus stays on the control that was pressed.
`ExplorePage` lays such a page out and `ExploreOnward` is the panel with its `Áfram`. `Segments`
is the control it is set with: grey buttons in a row, or one under another where the words are
long, with the one in force in orange. A value that cannot be set just now stays in its place,
dimmed (`disabled` on the option), so that the row does not change under the student's finger.

**A prediction** (`PredictionStep`). The student is asked what will happen before seeing it:

1. the eyebrow `Spá`, the question, two to four options;
2. `Sjá hvað gerist`, enabled once an option is picked;
3. what happens, shown by the game, with `Spáin stóðst` or `Spáin stóðst ekki` in the neutral blue
   panel, and one or two sentences of why;
4. `Áfram`.

A prediction is never counted and never red. It can be changed until `Sjá hvað gerist` is pressed.
One that stands inside a counted practice is asked on the first round of a visit, and `Æfa aftur`
goes past it: a second round should not open on a question whose outcome was just shown.
Where the outcome has a before and an after, both stay on screen, each named. Where the outcome is
the set-up's own picture with the answer drawn in (a graph that gains its last point), `setup` is
given as a function of whether the outcome shows, so one picture stands where two would, and the
picture that poses the question never holds the answer. Once the outcome shows, a phone keeps only
the option that was picked.

On a laptop (`useIsWide`) what happens is shown on the left and the question on the right, as a lab
bench shows its apparatus beside its controls, so `Áfram` comes where `Sjá hvað gerist` was. The
set-up stays above the outcome. A prediction with no set-up says `Hér sést hvað gerist þegar þú
hefur spáð.` on the left until then. `PredictionStep` sets its own width, so the screen around it
is a `max-w-4xl` frame.

A phone held sideways has two columns as well, the other way round: the question with its set-up on
the left, the options and the button on the right, so `Sjá hvað gerist` is on screen when the
question is. What happened comes under the question, and `Áfram` stands level with its end. An
outcome taller than the screen is shown from its top, on any phone.

**A sketch as a prediction** (Teiknaðu ferilinn in `3-ar/ph-titration`). Where the outcome is a
curve, the student draws it first: a point on each of a few marked lines, set by a tap, a drag or
the arrow keys. It keeps the rest of a prediction: the eyebrow `Spá`, `Sjá hvað gerist` once every
point is set, the blue panel, `Áfram`, never counted and never red. The curve is drawn over the
sketch, which stays, and the panel says where the two are furthest apart in place of `Spáin
stóðst`, since a sketch is seldom simply right.

**A practice loop** (`usePracticeRun`, `PracticeActions`, `FeedbackPanel`). One item at a time:

1. the prompt, marked `data-item-start`;
2. the control;
3. `Athuga`, with `Vísbending` beside it where the item has a hint;
4. the verdict in a `FeedbackPanel`, inside the group focus moves to. The panel prints the verdict
   itself, `Rétt!` or `Rangt`; the text under it gives the reason and does not repeat the verdict;
5. after a wrong first try: `Reyna aftur` and `Næsta`. The first verdict says what is wrong and does
   not give the answer. A second wrong try prints the answer and leaves `Næsta` alone;
6. after the last item `Næsta` reads `Sjá niðurstöður`.

A right answer on the second try counts. One given after the answer was printed does not (mobile-pass
decision 1 (b)). `usePracticeRun` holds that rule so no game writes it again.

**What a first verdict and a hint may give away** (Siggi, 2026-12-23, for every game: "A first
verdict may show what is wrong with the student's own answer, never the answer itself. After a hint
that leaves only arithmetic the item is not counted."). Hold a screen to two tests:

1. _The first wrong verdict._ It may say what the student's own answer comes to or which rule it
   breaks: the sum their coefficients give, the slip their number fits, how many ticks are wrong.
   It never prints the answer, and never a value the answer is read straight off.
2. _A hint._ One that names the method, the formula or the next step costs nothing and changes no
   count. One that leaves only arithmetic (the item's own numbers set into the formula) or states
   the answer counts as the answer shown: a right answer after it is still `Rétt!`, is not counted,
   and the verdict says so in one of the three sentences under [The words](#the-words).
   The button that opens such a hint says so first (Siggi, 2026-12-24): `HintButton` with
   `costs="arithmetic"` reads `Sýna útreikninginn (svarið telst þá ekki með)` and with
   `costs="answer"` `Sýna svarið (svarið telst þá ekki með)`, where an ordinary hint's reads
   `Vísbending`. Once one such hint is open the item is already uncounted, so a later tier's button
   may go back to `Vísbending`.

`Athuga` comes back where `Reyna aftur` stood, so `PracticeActions` drops a press on it for 400 ms
after `Reyna aftur`: the second tap of a double tap would otherwise check the unchanged answer again
and spend the second try. A row built from `ActionButton` does the same with `useArmedSince`. So
does Enter in a field that keeps its answer and gets focus back: `mark()` in `onRetry`, and
`guard(check)` on the key. A key held down repeats, and the repeats would check an item, go on and
check the next: `LabField` and `ScientificInput` take the first press only, and a handler a game
writes for Enter asks `isEnterPress(event)` from `@shared/utils`, which is false for a repeat.

Where the control is a choice it is an `OptionList`: the option picked is marked in orange and can
be changed until `Athuga`, `Reyna aftur` clears it, and no option is ever coloured right or wrong,
so a first wrong verdict cannot show the answer. With `multiple` the options are tick boxes for
"every one that applies", and the ticks stay for the second try: the verdict names the rule a
wrong tick breaks and counts the ticks wrong and the options missing, and points at none of them,
since a tick is either there or not. A typed answer stays in its field for the second try, to be
corrected. Text the game cannot read as an answer at all is asked for again in a line under the
field and uses no try.

Options start at the left edge of their box. Short answers set in columns (a number, a symbol, one
word, a drawing) are centred with `centered` and set at 18 px with `large`. Alignment, size and
weight are never handed to the option as classes through `optionClassName`: the option sets them
itself, and of two classes for one property the later one in the stylesheet wins, so `text-center`
there leaves the words at the left edge. Bare padding loses the same way to the option's own
`px-3 py-2`: `p-3` changes nothing, nor does `py-1`. A larger one (`py-3`) or one under a variant
(`phone:py-1`, `sm:p-4`) wins. `ux-standard.test.ts` fails on a class that would lose, in any game.

A question with two options has no second try, since the second try could only be the other
option: a wrong pick prints `Rétt svar: …` and the reason at once, and the row is `Næsta` alone
(`run={{ ...run, canRetry: false }}`). Where a problem is worked in several steps that each have an
answer (name the species, count the electrons, find the multipliers), every step is an item of the
one run, so the bar counts steps and the result is `N af M rétt` over all of them; what the steps
build (the balanced equation) comes under the last step's final verdict. A level whose steps are
checked one by one counts its steps, however long that makes the run (Siggi, 2026-12-24: part 3 of
Oxun og afoxun ends `N af 24 rétt`, part 2 of VSEPR-rúmfræði `N af 30 rétt`, part 3 of Takmarkandi
hvarfefni `N af 15 rétt`).

**A box for the student's own words** (part 3 of Einingagreining, part 2 of VSEPR-rúmfræði). Where
a level asks for an explanation nothing can mark, the box is never required and never counted, and
the line under it says so (`Þú mátt sleppa þessu. Enginn metur textann, …`). The action row is open
with the box empty. After the verdict the screen shows something to hold the words against, whether
the box was filled or not: the worked solution in Einingagreining, an explanation written for the
molecule in VSEPR-rúmfræði (Siggi, 2026-12-24).

The order on the page is always prompt, control, verdict, action row. A control with a view of its
own (an equation and its atom table) is not put inside the prompt's card, so it has the full width
of a phone. On a laptop such a control sits on the left and the table, the verdict and the action
row on the right, so all of them show at 1366 by 768 and `Næsta` is where `Athuga` was. An item whose
control is fields or a list of choices is laid out by `PracticeFrame`, which puts the prompt on the
left with the verdict under it and the control and the action row on the right. Under a prompt made
tall by a picture the verdict can end below the screen; the frame then moves the page by the least
that shows it.

An item answered on, or read from, a periodic table is laid out by `TableFrame`, beside
`PracticeFrame`: the table has a column to itself on a laptop. `ElementTable` is the table of all
118 elements (symbols alone, so that it fits a phone), and Lotukerfið has its own with numbers and
masses.

An answer given on a view (a cell of the periodic table in Lotukerfið) is a pick like an option: a
tap picks the cell, with an orange ring, the pick can be changed, and nothing is checked before
`Athuga`. No cell is coloured right or wrong; once the answer is out its cell has a blue ring. What
the view hides so as not to answer the question stays hidden until then, so a second try is not read
off it. A view that needs most of a screen's width has the right column to itself on a laptop, with
the prompt, the verdict and the action row on the left, and stays in place (`sticky`) where a long
verdict moves the page.

A control that stays live (a beaker set to a target concentration in Lausnir) is committed only
when it is right. A miss is a `Rangt` verdict that says which way it is off and goes when the control
moves; the row keeps `Athuga` and has no `Reyna aftur`, since nothing was closed. Such a section
cannot end wrong, so it ends `Lokið`.

A board the student builds on (the chain of ratios in Einingakeðjan) stays live in the same way.
`Athuga` runs what is on the board. A chain that reaches the target gets `Rétt!` and `Næsta`. One that does not
gets `Rangt` with the reason, and under it a question on what to repair: its options are checked
with `Athuga`, a wrong one is told why and asked again with `Reyna aftur`, and a right one has
`Áfram`, which brings the board back with the repair made. A set of such problems ends `Lokið`.

An item with two steps (pick the substances, then balance them) commits each step with `Athuga` and
gives each one second try. A step that must be right before the next opens has `Reyna aftur` and no
`Næsta`, built from `ActionButton`; its answer is not printed, since the next step shows it. A typed
step is the exception, since a number cannot be found by trying: its second wrong try prints the
values beside the fields, and the item is then not counted (Reynsluformúlur's table, column by
column; x in part 2 of Sýrufastinn, which the pH is then worked from; the first two of the three
steps in parts 2 and 3 of Stuðpúðasmíði). A right step opens the next at once, with a line saying so
(`Massasúlan er rétt.`).

A step with two options has one try, since the other option is the answer and a second try would
hand it over. It is checked once with `Athuga`, the verdict gives the reason, and answered wrong
the item is not counted. What follows depends on the next step. Where it is worked from the choice,
the student sets the choice right with `Reyna aftur` before it opens; otherwise it opens under the
verdict (the direction and the five per cent question in part 3 of Jafnvægisfastinn). Where such a
step is the whole item, the answer comes with the verdict (part 3 of Útfellingarhvörf).

A typed number's first wrong verdict names the mistake where the number is one a known mistake
makes (the square root left out, the minus forgotten, pOH given for pH), and the method otherwise.
Neither gives the answer, and a test holds that. An entry that is not a number at all (an empty
field, text the game cannot read, or zero where the quantity cannot be zero) is asked for again in
a line under the field and uses no try (`EntryAlert`). `Verdict`, `VerdictDetail`, `EntryAlert` and
`useRetryFocus` in `Practice/StepParts.tsx` are the parts a stepped item is built from, and
`useColumns` says when the problem stands beside the step being worked.

How close a typed number must be stands beside its label (`Vikmörk: ±5 %`). A worked answer under a
verdict is a `VerdictDetail` headed `Útreikningur`, and each of its lines gives the printed result on
a calculator: a middle result carries as many figures as the next line needs (`worked-lines.test.ts`
in Mólhugtakið works every line out from its own text). A final answer carries as many figures as its
data, so one worked from a Ka, a Kb, a Ksp or a pH has two, and its steps three (Siggi, 2027-01-02).

An item that many answers fill (a recipe for an ordered buffer, in Stuðpúðasmíði) is tested by the
game and not compared with a stored answer. The first wrong verdict says what the test of the
student's own answer showed, and the answer printed after a second one is an example:
`Rétt svar, til dæmis: …`.

An item of several steps counts only when every step was right. It shows one verdict panel at a
time: once a later step has been checked, the earlier step's reason stays as a plain blue line. On
a phone a verdict that explains a table stands over the table, so the table is right above the
field the next answer is typed in, and both are on screen with a keyboard up.

A section with several tasks (part 2 of Jafnvægisfastinn has four) is one run. The bar counts over all
of its items, the task chips are grey and can be opened in any order, and there is one result
screen. A task's last item reads `Sjá niðurstöður` only when the other tasks are done; otherwise
it reads `Næsta` and opens the next task.

**A timed mode** (Keppnishamur). A game's timed, scored mode keeps what makes it a competition:
the clock, the points and the streak, one try at each item, and the answer printed with the verdict.
The rest is the practice loop. The bar is named for the mode and the part, without its number
(`Keppnishamur: Kjörgaslögmálið`), and shows no position, since a run has no last item. The buttons are `PracticeActions` with a
run that has no second try and no last item, so the row is `Athuga`, then `Næsta` alone. There is
no result screen: the points are on screen all the way and the menu keeps the best run. Points,
clocks and streaks appear nowhere else.

A timed round of a fixed length is the one difference (the ten questions in Hliðrun jafnvægis): its bar
shows the position, its last `Næsta` reads `Sjá niðurstöður`, and it ends in the result screen
with the round's points on a line under the count. The clock stops while a verdict shows, and
nothing in a timed mode moves on by itself: a screen that changes without a press is an interface
of its own. Running out of time is a wrong answer whose reason says so.

**A question the student sets up** (Æfingahamur in Hliðrun jafnvægis). Where the student first
chooses what to do to the system, the choices are a grey list under the system. Choosing one
replaces the list with the question, its answers and `Athuga`, and focus moves to the question. A
game's button for the next question on the same material (`Prófa annað álag`) is grey, stands
under the action row and uses one of the run's items. Everything that draws the answer (a
highlighted side, an arrow, a later frame of a picture, a panel of numbers) waits until the answer
is out, so a first wrong verdict cannot be read off the screen around it. A picture that shows a
direction does it in the game's own colours, never in green or red.

**A lab bench** (`LabBench`, `LabRecord`). A virtual experiment has three regions, always in this
order on a phone and with the controls beside the apparatus on a laptop:

1. the apparatus: what the student would see on the bench;
2. the controls: what the student would do with their hands;
3. `Mæliblað`: the record, a table with **the columns of the paper worksheet the class fills in**,
   in the worksheet's words. A cell is empty until the student has measured or worked it out.

Something the student does with their hands (weigh, pour, read off) is a `LabAction`: a sky-blue
button named by the act (`Vigta ílátið`), one at a time, in the order of the worksheet's procedure.
It is guarded like `Næsta`, so a double tap cannot do two steps. The acts in one place are one
button that is renamed (`armKey`, never a `key` that remounts it), so focus stays on it from one act
to the next. When the last act opens the fields, focus moves to the group that holds them. A field
the student fills in is one row: the quantity's name, the field, the unit. The label names the
quantity alone.

The row is `LabField`. A balance is the shared `BalanceView` (`Practice/LabTools.tsx`), so every
bench weighs on the same one; a tool a second bench needs moves there too, as the mæliflaska did
(`FlaskView`, with a stage for each point of making up a solution). A bench that weighs
something of its own (screws, a heap of carbon) draws it and passes it as `load`. A bench with two
records (the worksheet's table and its `Úrvinnsla`) gives the second a `caption`, and each table is
named by its heading. A record with four or more number columns passes `dense`, which sets it
closer on a phone and leaves a laptop as it was. A step that is worked out from numbers, with no
tool to show, puts those numbers and the formulas where the apparatus was and passes
`apparatusLabel`.

A graded bench passes its verdict and its action row to `LabBench` as `feedback` and `actions`. On
a phone the verdict follows the fields. On a laptop it opens under the apparatus, so the action row
does not move and `Næsta` is where `Athuga` was.

A bench whose apparatus is itself the record (the table of tests in `Hvað er í glösunum?`, a row
for each glass and a column for each labelled solution) keeps what an act gave in the cell where it
was done and has no `Mæliblað` beside it. The answer to a row is chosen at the row's end, beside
the evidence it is read from. While a verdict stands between the two tries the bench takes no act;
`Reyna aftur` opens it again with everything kept. Once the answer is out the table shows it, every
cell, with the ones never tried marked as such, and the act leaves the controls. On a laptop what
the verdict would say at length then stands in the controls' column, so the verdict under the table
stays on a 1366 by 768 screen.

Every bench asks again, with no try used, for an entry it cannot read: an empty field or letters
(Siggi, 2026-12-23). The function that marks the entry returns `ask` with the line to show, the
bench draws it in an `EntryAlert` under the fields and leaves the run alone, and typing takes the
line away. A number, however wrong, is marked and uses a try.

**A lab that is a procedure and then questions on what was seen** is the shared lab run
(`LabRun`, `Practice/LabRun.tsx`), and the game writes only a `LabRunConfig`: the items (typed
fields or options), the acts that lead to an item, the predictions and the item each stands
before, the lines of the `Mæliblað` and when each is written, what to draw at each stage, and
how a typed item is marked. The run supplies the bar, the acts, the sheet of facts beside a sum
(`LabFacts`), the tools' row (`LabToolRow`), the practice loop, the predictions, asking again
and the result, so four labs in three games read and behave as one: Magnesíumtilraunin and
Blöðrutilraunin in `3-ar/gas-law-challenge`, Jafnvægistilraunin in `3-ar/equilibrium-shifter` and
Ediksýrutilraunin in `3-ar/ph-titration`.
`utils/labRun.ts` marks a typed number one way for all of them (`judgeTarget`: an entry it cannot
read or one rounded too far is asked for again, a known slip is named, a comma a place off is
named), and `utils/labNumbers.ts` rounds as on paper and adds up a molar mass from the class's
table (`tableMolarMass`). An item with two options gets one try. The options are not shuffled: a
run is short, and the phone paths pick by place. The game's wrapper hands the run the props its
App gives it, spread (`<LabRun config={CONFIG} {...events} />`).

A bench built for a class lab uses that lab's substances, tools and amounts. Where the worksheet and
`ordabok.md` use different words, the bench uses the glossary's word and names the worksheet's once
(Siggi, 2026-12-23), and the difference goes to `docs/REVIEW-QUEUE.md`.

**What a student reads calls it a `tilraun`, never a `bekkur`** (Siggi, 2026-12-24: in a school
`bekkur` reads first as a class, and his worksheets call each lab a `Tilraun`). A lab screen named
for what it measures ends in `-tilraunin`: `Mælitilraunin`, `Varmatilraunin`, `Hraðatilraunin`,
`Málmatilraunin`, `Lausnatilraunin`. The word is feminine, so a sentence says `í tilrauninni` and
`Tilraunin fylgir þínum hópi.` A screen with a name of its own keeps it (`Ál og kopar`,
`Tvær leiðir`, `Mólvogin`). "Bench" stays the English word in this document and in the code
(`LabBench`, `Varmabekkur.tsx`, `data-level-card="varmabekkur"`), which no student reads. Every lab
card keeps the eyebrow `Tilraun`, also where its title ends in the same word, so the menu marks
labs one way.

**Nærmynd** (`docs/particle-view-template.md`). The bar says `Nærmynd` and its position is the
scene. The numbered scene chips stay under the heading, in neutral grey. The row under the view is
a grey `Fyrra skref` and the orange `Áfram`; on the last scene the orange button is `Til baka í
valmynd`. Nothing in a Nærmynd is graded. A Nærmynd that is one view driven by a slider, with no
scenes, has the bar without a position, and its play button is grey: `Spila`, and `Stöðva` while it
runs (Jafnvægisfastinn). A Nærmynd opens on one prediction (`PredictionStep`) about what its view
will show, with the misconception it targets among the options: it is asked on every opening,
stored nowhere, and its `Áfram` leads to the first scene. All eleven games with a Nærmynd have one
since 2026-12-23. The picture of what happened is the view's own drawing at the state asked about,
at most about 190 px tall, so the sentence under it stays on a phone on its side. Where a game's
App leaves focus to the screen it opens, the prediction's screen focuses the bar's title itself.
On a laptop (`useIsWide`) a scene stands in two columns, the view on the left and its text and
the step row on the right, so a scene shows whole at 1366 by 768 and the page does not jump at
`Áfram` (Siggi's report of 2026-12-24 on pH Títrun's Nærmynd). Jafnvægisfastinn's one-view
Nærmynd also carries the orange `Til baka í valmynd` under its controls there.

**Leystu á blaði** (`PaperSection` in `@shared/components/PaperTasks`; Siggi, 2026-12-31: "3 tasks
per game look right"). Three tasks the student solves on paper, for what a game cannot mark:
working shown in full, a drawing, a reason in words. `Sjá lausnina` opens a model answer and a
checklist of three to five lines, each something that can be seen on the paper. Nothing is counted
or graded, so it ends `Lokið` and names what was not ticked; the line `Merkt við 2 af 5` over the
list only says how many are. The card is `PaperCard`. Numbers are
the game's own, each worked out from the ones printed before it, and never from a class test.
A calculation task has two or three versions, written out rather than drawn at random so every answer
can be read; the next one stands there once the answer to the last has been seen. A drawing or an
explanation has one. A polarity arrow is drawn beside its bond, never on it.
`paper-tasks.test.tsx` plays every one and works out every sum of the answers again.

**Other numbers on each run** (Siggi, 2027-01-01: "Start on 9 and 10"). A counted section whose
questions are fixed would otherwise test memory the second time. An item that is worked out from
numbers, or from a named substance, has two or three versions, written out as in Leystu á blaði and
held by the same tests as the first. `useVersions(section, answered)` keeps in the browser which
version comes next; it moves on once one answer has been given, so leaving at once costs nothing.
`Æfa aftur` brings the next versions and `Æfa bara þetta` the same ones, since those are the
questions that went wrong. The first visit always shows the first versions, which is what the phone
checks play. The versions train the same point and fail in the same way, so a hint and a first
wrong verdict are worked out from the numbers too. A `CountedSection` takes `versions="<name>"`, an
`ItemPractice` item takes `versions`, and the page that opens such a section says that other numbers
come next time. An item whose point is one particular case keeps one version. A section that
mounts its run anew for `Æfa aftur` passes `run.repeating` as the third argument instead of calling
`renew`.

### 3. Result

`ResultScreen`: the section's name, `N af M rétt`, then `Til baka í valmynd` (orange) and
`Æfa aftur` (grey). The result is recorded when the screen opens. There is no separate button to
"finish" a section.

**The result says what the student can do alone** (2026-12-30). A right second try still counts in
`N af M rétt`, and a line under it says how many were right at the first try. Under the buttons
stands the list `Þetta gekk ekki upp`: every item that did not count, by its question, and
`Æfa bara þetta`, which runs those items again. That run changes no result and says so.
`usePracticeRun` keeps the record, so a section gets all of this by handing its run to
`ResultScreen`. A section may name an item in its own words with `question`, where the prompt is a
picture or the same for every item; else the words marked `data-item-start` are used. An experiment
passes `repeats={false}`: it lists what went wrong and offers no repeat of single items. Predictions
and Ítarefni items are in neither line.

Where Ítarefni items follow a counted section, a box under the two buttons carries the chip, one
sentence saying that what follows is beyond the course and not in the result, and the button
`Opna ítarefni`. Coming back from those items records nothing new.

A menu keeps a section's best run among runs over the same number of items (`bestCorrect`). A run
saved over another number of items, as those of Lögmál Hess's part 2 were before its Ítarefni puzzles left the count,
shows as it was saved and is replaced by the next run. A game that keeps its best run by share
clears such a count instead, since a later run might never replace it: the card of Lífræn nafnagift's part
3 shows `Lokið` for a run saved over eighteen questions, until the next run.

## The words

One word for one job, in every game.

| Job                                   | Word                                   |
| ------------------------------------- | -------------------------------------- |
| Commit an answer                      | `Athuga`                               |
| Try the same item again               | `Reyna aftur`                          |
| The verdict                           | `Rétt!` / `Rangt`                      |
| Go to the next item                   | `Næsta`                                |
| Leave the last item                   | `Sjá niðurstöður`                      |
| Ask for a hint                        | `Vísbending`                           |
| Leave a section                       | `← Til baka`                           |
| Leave the game for the list of games  | `Fleiri viðfangsefni`                  |
| Leave a result                        | `Til baka í valmynd`                   |
| Run a section again                   | `Æfa aftur`                            |
| Run again only what did not count     | `Æfa bara þetta`                       |
| Start practice after a teaching page  | `Byrja`                                |
| Go on inside teaching or a prediction | `Áfram`                                |
| Go back one scene in a Nærmynd        | `Fyrra skref`                          |
| Run a view by itself, and stop it     | `Spila` / `Stöðva`                     |
| Commit a prediction                   | `Sjá hvað gerist`                      |
| A prediction that held, or did not    | `Spáin stóðst` / `Spáin stóðst ekki`   |
| The result                            | `N af M rétt`, or `Lokið`              |
| The record on a lab bench             | `Mæliblað`                             |
| The kind of a card, over its title    | `Kanna`, `Nærmynd`, `Æfing`, `Tilraun` |
| Beyond the course                     | `Ítarefni`                             |
| Open a section's Ítarefni items       | `Opna ítarefni`                        |

No label carries an arrow except `← Til baka`. No label names the thing it acts on (`Athuga`, not
`Athuga svar`; `Næsta`, not `Næsta efnajafna`): the screen already says what the item is.
`Fyrra skref` is one exception, so that it cannot be taken for `← Til baka`. `Opna ítarefni` is the
other: a result screen has no item on it to say what would open.

A right answer that is not counted because of a hint says so in one of three sentences, word for
word, beside whatever else the verdict says:

- `Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.` The hint set the numbers into the
  formula.
- `Vísbendingin gaf svarið, svo svarið telst ekki með.` The hint stated the answer.
- `Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.` The last of several tiers did.

`ux-standard.test.ts` fails on any other sentence in a game that says a hint kept an answer from
counting.

The button that opens such a hint warns first, in one of two wordings the shared `HintButton`
carries (`costs`):

- `Sýna útreikninginn (svarið telst þá ekki með)` before a hint that leaves only arithmetic.
- `Sýna svarið (svarið telst þá ekki með)` before a hint that states the answer.

The guard lists the games that said one of the three sentences before this was ruled and do not
warn yet (`WARNING_OWED`); a game leaves the list when its button takes `costs`.

A control only one game has keeps that game's word (`Sleppa` past the law step in Gaslögmál, `Sýna
lausn` under its answer field). It is grey, never orange, and the game's README says what it does
to the count.

## The colours

- Orange is the one primary action on a screen: `Athuga`, `Næsta`, `Byrja`, `Áfram`, `Sjá hvað
gerist`. A ground under white text is `kvenno-orange-600` (4,8:1), and `-700` under the pointer.
  The brand's own orange is for the site's name, borders and marks: white on it is only 3,0:1.
- The faintest grey for text is `warm-500`. `warm-400` is for a disabled button and nothing else
  (`readable-contrast.test.ts` holds both, since 2026-12-30).
- Yellow is help and a second try: `Vísbending`, `Reyna aftur`.
- Grey is a second way that is not help: `Æfa aftur`, `Fyrra skref`, a game's own `Sleppa`.
- Green and red appear only in a verdict, through `FeedbackPanel`.
- Blue panels are something to take in: the rule on an explanation page, a prediction's outcome,
  where a screen being tried out stands.
- Sky blue is something done with the hands at a bench (`LabAction`).
- Menu colours follow position, as `MenuCard` sets them.
- Grey on white with a grey border is the mark `Ítarefni`, on a card or beside a heading, and the
  button `Opna ítarefni` under a result.

## What means what

From the clarity review (Siggi, 2026-12-26: "Is the interface consistent so everything "means the
same" in each game?"). A word, a colour, an icon or a sign has one meaning, the same in every game.
The menus hold to it since that day. The colours inside the games are brought to it game by game,
each with its own review; `docs/REVIEW-QUEUE.md` C84 says which are done.

**The cards on a menu.** `MenuCard` carries the word and the icon, so a game cannot choose its own,
and `ux-standard.test.ts` fails on a menu that writes 🔎, 🔬 or 🧪 itself.

| Card                   | Icon                 | What it is                                                                                   |
| ---------------------- | -------------------- | -------------------------------------------------------------------------------------------- |
| `Kanna` (`kanna`)      | 🔎                   | The student tries things or predicts, and finds a rule. Nothing is counted: it ends `Lokið`. |
| `Nærmynd` (`naermynd`) | 🔬                   | What the particles do, scene by scene. Not counted.                                          |
| A numbered section     | one of its own topic | Taught and then practised, in the order the course takes it. Counted, `N af M rétt`.         |
| `Æfing` (`aefing`)     | one of its own topic | Practice beside the sections. Counted.                                                       |
| `Tilraun` (`tilraun`)  | 🧪                   | A lab the class does, with its worksheet's table. Counted.                                   |

The kind stands as a word over the title, unless the title already says it. A card whose title is
a question (`Gerist það af sjálfu sér?`) is a Kanna by what it does, not by its name.

**The box on an explanation page** is `InfoBox`, and there are three:

| Box       | Heading    | What stands in it                             |
| --------- | ---------- | --------------------------------------------- |
| No colour | its own    | Ordinary text, a worked example, an equation  |
| Blue      | `Mundu`    | The rule to take away. One on a page, or two  |
| Amber     | `Athugaðu` | An exception, or a mistake that is often made |

Four boxes in four colours that mean nothing teach a student to look for a meaning. Green and red
stay with the verdict, so a true sentence is never set in green. The one exception is a live check
such as the count of atoms in Stilla efnajöfnur, which turns green when the two sides agree.

**Particles and quantities.** A picture may use other colours for things not on this list, and says
so in its key.

| What                                  | Colour     |
| ------------------------------------- | ---------- |
| Hvarfefni                             | blue       |
| Myndefni                              | green      |
| Weak acid (HA)                        | blue       |
| Its base (A⁻)                         | green      |
| H⁺                                    | red        |
| OH⁻                                   | purple     |
| Meðjónir (Na⁺, Cl⁻)                   | grey, pale |
| Oxun, and the anóða it happens at     | orange     |
| Afoxun, and the katóða it happens at  | blue       |
| Rafeind                               | blue       |
| Róteind                               | red        |
| Nifteind                              | grey       |
| Heat given off (útvermið), arrow down | red        |
| Heat taken in (innvermið), arrow up   | blue       |

Oxun is never red and afoxun never green, since those two are the verdict's.

**How things are written.**

- A coefficient stands right before its formula, as the book writes it: `2H₂O`, not `2 H₂O`. A count
  of atoms has a space: `4 H og 2 O`.
- An answer that is an equation is printed as the equation, never as a list of its coefficients.
- A quantity has its symbol and its unit the first time a screen shows it, and an axis has both.
- `(s)`, `(l)`, `(g)` and `(aq)` have a key on the screen they first stand on.
- Shorthand from code or from a teacher's notes (`ox# ↑`, `min(a, b)`, `vs`, `per`) is written out.

## Five questions for every screen

Asked of each screen in the clarity review, and of a new screen before it ships. Read it as a
student does who has met only what comes before it.

1. **Read cold.** Is it clear what this is, what to do and what it shows? Is every name, symbol and
   abbreviation explained?
2. **Pictures.** Are there axis names, units and a key? Does the picture agree with the text and
   the numbers?
3. **Controls.** Does the label say what the control does, and does pressing it change something
   that matters?
4. **Misunderstanding.** What wrong idea could a student take away?
5. **Sameness.** Does each word, colour, icon and sign mean what the tables above say?

The pictures alone, shown to somebody who has not read the code, answer the first one best.

## Checklist for a new or reworked screen

- [ ] The five questions above are answered, and every control has been pressed.
- [ ] The screen is recorded in `e2e/mobile-game-screens.ts`, so that CI presses its controls too:
      `node scripts/controls-respond.mjs --game <year>/<game>` fails on one that changes nothing a
      student can see. A button with nothing to do yet is `disabled`, or `aria-disabled` where it
      had focus.
- [ ] Colours, icons and signs are the ones under What means what. A box on an explanation page is
      an `InfoBox`.
- [ ] Menu cards are `MenuCard`, each named for its topic, numbered and placed as above.
- [ ] A section or item the course does not teach carries `Ítarefni` (`extra`, `ExtraMark`), once
      Siggi has ruled that it is one. Marked items inside a counted section come last, behind its
      result, and are not counted (`useRunWithExtras`).
- [ ] The screen opens with `SectionBar`, at the top of the page on a laptop as on a phone.
- [ ] Every label is from the table of words.
- [ ] Practice runs on `usePracticeRun` and `PracticeActions`, and ends in `ResultScreen`.
- [ ] No `Athuga`, `Næsta` or `Reyna aftur` button is written by hand.
- [ ] The game holds its screen with `useScreen`, and a run survives a reload in the middle of an
      item, after a verdict too (`useKept`, one name for each state).
- [ ] The result lists the items that did not count, each by words that say which it was.
- [ ] A choice is an `OptionList`, picked first and committed with `Athuga`.
- [ ] The reason under a verdict does not repeat it, and a first wrong verdict does not give the
      answer.
- [ ] A hint that leaves only arithmetic, or states the answer, keeps the item from counting, and
      the verdict says so in one of the three fixed sentences. Its button warns first
      (`HintButton costs`).
- [ ] A bench asks again, with no try used, for an entry that is not a number.
- [ ] A view the student should think about first is behind a `PredictionStep`.
- [ ] An experiment is a `LabBench` whose `Mæliblað` has the worksheet's columns.
- [ ] On a 1366 by 768 laptop the view, the verdict and the action row are on screen together.
- [ ] An equation stands on one line. Where its column is too narrow it breaks at the arrow, never
      before the last product (Siggi, 2026-12-26). `EquationText` does that for a written one.
- [ ] A heading under the menu cards (`Af hverju …?`) is an `h2`, since the cards have no heading.
      So is a heading over a group of them, where a menu has more cards than read as one list
      (Lífræn nafnagift's fifteen stand under `Vetniskolefni`, `Virknihópar` and
      `Framhald í EFNA3LÍ05`).
- [ ] The phone loop fits (`e2e/mobile-game-screens.ts`), and the game is in `ALIGNED` in
      `ux-standard.test.ts`.

## Which games follow it

<!-- prettier-ignore -->
| Game                        | State on 2026-12-22                                                        |
| --------------------------- | -------------------------------------------------------------------------- |
| `1-ar/stilla-efnajofnur`    | Aligned: menu, Kanna, three parts, Jafna og mynd, both later practices, Vetnistilraunin (class lab). |
| `1-ar/reynsluformulur`      | Aligned: menu, Kanna (a crucible, then the compounds), three parts. |
| `1-ar/takmarkandi`          | Aligned: menu, Þrjár blöðrur, three parts (the third as one run of 15 steps), Byrjun, breyting, lok after the second, Ál og kopar. |
| `1-ar/utfellingarhvorf`     | Aligned: menu, Kanna, Nærmynd, three parts, Hvað er í glösunum?, Hvers konar hvarf? |
| `1-ar/lausnir`              | Aligned: menu, Nærmynd, Rafkleyfi, three parts, Kanna leysni, Jónir í lausn, Lausnatilraunin (class lab). |
| `1-ar/dimensional-analysis` | Aligned: menu, Tveir kvarðar (where a conversion factor comes from), three parts, Stærri eða minni tala?, Hittni og nákvæmni, Markverðir stafir, Hitastig, Mælitilraunin. |
| `1-ar/einingakedjan`        | Aligned: menu, Kanna, three parts, Flæðiritið (the route from unit to unit before the numbers), Keðjur með mólstyrk and one more set opened by its address, Getur svarið staðist?. |
| `1-ar/lotukerfid`           | Aligned: menu, Atómsmiðjan (an atom changed one particle at a time), Smíðað eftir pöntun, Mynstrið (the table built by the student), three parts, Frumefnatilraunin (class lab). |
| `1-ar/nafnakerfid`          | Aligned: menu, Jónapúsl (ions fitted together), three parts, Frá nafni til formúlu, Jónaefni eða sameindaefni?, Ensk heiti, Frá sameindaformúlu til reynsluformúlu. |
| `1-ar/molmassi`             | Aligned: menu, Kanna (four predictions, Mólvogin), three parts, Hvar eru flest atóm?. |
| `1-ar/upprifjun-efni` | The mixed review for EFNA2AT02: three sets on the shared `ReviewSection`. |
| `3-ar/upprifjun-jafnvaegi` | The mixed review for EFNA3JL05: two sets on the shared `ReviewSection`. |
| `1-ar/upprifjun-mol`        | Aligned from the start (2026-12-30): two mixed practices for EFNA2MH03's exams, one item of each topic in a new order, with links to what was missed. |
| `2-ar/hess-law`             | Aligned: menu, Kanna, Varmamælingar, three parts, Frá grömmum í kJ, Tengjaorka, the two benches. |
| `2-ar/organic-nomenclature` | Aligned: menu, three parts, Byggja sameindir, Lengsta keðjan, six drawn naming practices, four for EFNA3LÍ05. |
| `2-ar/kinetics`             | Aligned: menu, three parts, Arrheniusarjafnan after the second, Orkurit með mörgum skrefum after the third, Hraðatilraunin (class lab), then Nærmynd and Heildað hraðalögmál as `Ítarefni`. |
| `2-ar/rafeindabygging`      | Aligned: menu, Kanna, three parts, Svigrúmsmyndir, Gildisrafeindir, Jónir og eðalgös, Blokkir lotukerfisins (all 118 elements). |
| `2-ar/redox-reactions`      | Aligned: menu, Nærmynd, three parts, Málmatilraunin (class lab), Jöfnur í súrri lausn and Jöfnur í basískri lausn (whole equations, a step at a time), Kerspenna. |
| `2-ar/lewis-structures`     | Aligned: menu, three parts (walkthrough, board), Kanna, Besta myndin, Tegundir tengja, Grindarorka. |
| `2-ar/vsepr-geometry`       | Aligned: menu, Kanna, three parts (part 2 one run), a polarity practice, σ- og π-tengi í stærri sameindum (line drawings, for EFNA3LÍ05). |
| `2-ar/intermolecular-forces` | Aligned: menu, Kanna, three parts, Hvar verkar vetnistengið?, Nærmynd, Fasabreytingar og fasarit, Leysni, Samþynningareiginleikar. |
| `2-ar/upprifjun-orka`       | Aligned from the start (2026-12-30): the same two practices for EFNA2EH05's exams. |
| `3-ar/gas-law-challenge`    | Aligned: menu, Kanna (the laws from the student's own readings), Nærmynd, four parts, the first three in Keppnishamur too, Magnesíumtilraunin and Blöðrutilraunin (class labs). |
| `3-ar/jafnvaegisfasti`      | Aligned: menu, Kanna (a search for the constant), Nærmynd, three parts (part 2 has four tasks and one count). |
| `3-ar/equilibrium-shifter`  | Aligned: menu, Jafnvægistilraunin (class lab), Æfingahamur and Keppnishamur, each a run of ten. |
| `3-ar/syrufastinn`          | Aligned: menu, the practice Sýrur, basar og pH, Kanna, Nærmynd, three parts (part 2 asks x, then pH), Raðaðu sýrum eftir Ka, Frá pH til upphafsstyrks. |
| `3-ar/buffer-recipe-creator` | Aligned: menu, Nærmynd, three parts (the first a page to try on, the others in steps), two practices. |
| `3-ar/ph-titration`          | Aligned: menu, Teiknaðu ferilinn, Nærmynd, three parts (the second a lab bench), Ediksýrutilraunin (class lab). |
| `3-ar/leysnijafnvaegi`       | Aligned: menu, Hvenær myndast botnfall?, Hve mikið leysist?, Nærmynd, three parts (the third `Ítarefni`), Leysni í g/L og Ksp úr pH. |
| `3-ar/lotubundnir-eiginleikar` | Aligned from the start (2026-12-28): menu, Kanna (a search for the number that follows the size of atoms), 1. Virk kjarnhleðsla, 2. Regla Slaters, 3. Línurit frá Li til Ar (points placed, lines told apart), 4. Stærð atóma og jóna, 5. Jónunarorka og rafeindasækni, 6. Málmar, málmleysingjar og oxíð, Óþekkt frumefni (an element found on the periodic table), Ljós frá örvuðum rafeindum (uncounted). |
| `3-ar/galvaniker` | Aligned from the start (2026-12-28): menu, Kanna (two voltages add up to a third, and the zero may stand anywhere), 1. Kerið, 2. Kerritun (a cell written on one line from pieces), 3. Oxarar og afoxarar, 4. Kerspenna, ΔG° og K, Hvenær stöðvast kerið? (a styrksker diluted until its rule shows, uncounted), 5. Nernst-jafnan, 6. Tæring, 7. Rafhlöður og efnarafalar, Hvað er að kerinu? (seven cells with a fault). |
| `3-ar/rafgreining` | Aligned from the start (2026-12-28): menu, Kanna (a power supply raised until the electrons turn, then molten salt against salt water), 1. Rafkerið, 2. Vatnslausnir (what reacts, read from a table of E°), Hvað ræður massanum? (a spoon silvered until two ways give the same mass, uncounted), 3. Frá straumi til massa, 4. Rafhúðun og ál. |
| `3-ar/kjarnahvorf` | Aligned from the start (2026-12-28): menu, Kanna (neutrons added until four elements have a stable nucleus, then two predictions on decay), 1. Kjarnajöfnur, 2. Stöðugir kjarnar, 3. Tegundir sundrunar, Úranröðin (uranium to lead one decay at a time, uncounted), 4. Geislasundrunarraðir, 5. Frumefnabreytingar. |
| `3-ar/helmingunartimi` | Aligned from the start (2026-12-28): menu, Kanna (chance in one nucleus and order in 400, the same half-life from every start on the curve, then a prediction on old nuclei), 1. Helmingað í huganum, 2. Reiknað með sundrunarstuðli, 3. Virkni og mælingar, 4. Aldur með kolefni-14, Klukkan í berginu (uranium turned to lead until three crystals are dated, uncounted), 5. Aldur bergs, 6. Geislaskammtur. |
| `3-ar/kjarnorka` | Aligned from the start (2026-12-28): menu, Kanna (loose particles against three nuclei on a balance, then two predictions on where the mass went), 1. Massarýrð og bindiorka, Bindiorkuferillinn (nuclei measured until the top of the curve is found, uncounted), 2. Bindiorka á hverja kjarnaeind, 3. Klofnun og samruni, 4. Orka úr kjarnahvarfi, Keðjuhvarfið (critical mass, and rods that hold a reactor steady, uncounted), 5. Kjarnaofninn. |
| `3-ar/thermodynamics-predictor` | Aligned: menu, Gerist það af sjálfu sér? (from entropy to ΔG), Formerki ΔS (the sign read from the moles of gas), ΔG° og hitastig, four parts, Keppnishamur. |
| `3-ar/lifraen-efnahvorf`     | Aligned: menu, Hvar eru rafeindirnar? (two predictions, a search), Kjarnsækin og rafsækin efni, Sveigðar örvar (arrows the student draws), Kjarnsækin skiptihvörf, SN1 og SN2, Hvörf á bensenhring, Álagningarhvörf, Oxun og afoxun, Stakeindir og fjölliður, and the practice Hvað myndast? (kind, then product). |
| `3-ar/hendni`                | Aligned: menu, Kanna (two predictions, a search on molecules of the student's own), Fjórir ólíkir hópar, Hendnimiðjur (marked on the drawing), Handhverfur (two drawings compared). |
| `3-ar/sykrur`                | Aligned: menu, Keðjan lokast (a chain closed by the student), Sykrur í keðju, Sykrur í hring (rings built from the chain), Tvísykrur, Fjölsykrur (a chain lengthened with either bond), and the practice Lestu sykruna. |
| `3-ar/fituefni`              | Aligned: menu, Hvað bráðnar fyrst? (two predictions, a search on melting points), Fitusýrur (a drawing read in three rows), Þríglýseríð (bonds marked, a fat taken apart), Flokkar fituefna, Sápa (typed amounts for the soap lab), and the practice Lestu fituefnið. |
| `3-ar/protein`               | Aligned: menu, Keðja í vatni (a chain folded bead by bead, two predictions), Amínósýrur (a part of the drawing marked), Hleðsla og pH (a search on charge), Peptíð (bonds marked, a peptide read in three rows), Umbrot og afmyndun, and the practice Frá amínósýru til próteins. |
| `3-ar/upprifjun-rafefni`     | Aligned from the start (2027-01-01): three mixed practices, one for each chapter test of EFNA3RL05. |
| `3-ar/upprifjun-lifraen`     | Aligned from the start (2027-01-01): two mixed practices, one for each chapter test of EFNA3LÍ05. |

A game with no row has not been moved: a year-3 game among them carries the shared menu cards
(`MenuCard`, 2026-11-17) and nothing more. The table has a row per game and no count of the rest,
so that two pull requests adding a game each do not both rewrite one line.

The rest are aligned in the order the courses teach them, each when its own changes are built, so a
game changes once and not twice.

## Wording drafted by Claude

`Sjá hvað gerist`, `Spáin stóðst`, `Spáin stóðst ekki`, `Hér sést hvað gerist þegar þú hefur spáð.`,
`Mæliblað`, `Æfa aftur` and the eyebrow `Tilraun` were drafted on 2026-12-22 and wait for a
teacher's read (`docs/REVIEW-QUEUE.md` C29). `Fyrra skref` without its arrow and the bar title
`Keppnishamur: …` came with Gaslögmál the same day (C33), and each Year-3 game's new wording
is listed in its own block there. `Ítarefni` for material beyond the course is Siggi's word
(2026-12-23, C51); `Opna ítarefni` and the sentence above it on a result were drafted the same day
(C51).
