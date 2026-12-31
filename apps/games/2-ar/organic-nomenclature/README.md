# Lífræn nafnagift

Chain position 2 of 8 in Year 2, between Lögmál Hess and Hvarfhraði, the order the course teaches
in (EFNA2EH05; the hub and the `Námsleiðin` line since 2026-12-22). The game teaches IUPAC naming
of hydrocarbons in the textbook's Icelandic stems (efnafræði 2e, ch. 20): the prefix counts the
carbons of the longest chain (`met-` … `dek-`), the ending names the bond (`-an`, `-en`, `-ýn`),
a number places a multiple bond or a methyl group, and then eight functional groups (`-ól`, `-al`,
`-on`, `-sýra`, the ether's `alkoxý-`, `-at`, `-amín`, `-amíð`) and cis and trans.

## How names are written

**Siggi's ruling, 2026-12-23: "Use the IUPAC numbering and hyphen rules, and the Icelandic
endings, per the booklet."** The booklet is the class's naming handout for the IUPAC week
(_Lífræn efnafræði – Nafnakerfið (2. bekkur), styttri útgáfa_, EFNA2EH05). Read as three rules,
applied in every section, and an exception to "the book's form wins":

| Rule                                                                 | The game prints                                                            | Not                                                 |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------- |
| A number stands directly before the part of the name it places       | `bút-1-en`, `pent-2-ýn`, `própan-1-ól`, `cis-bút-2-en`, `4-metýlpent-1-en` | the textbook's `1-búten`, `1-própanól`              |
| A hyphen stands only between a number and a letter                   | `2-metýlpentan`, `2,2-dímetýlbútan`                                        | the booklet's `2-metýl-pentan`, which IUPAC has not |
| The ketone's ending is `-on` and the ester's `-at`, as the booklet's | `própanon`, `metýletanat`, `etýlmetanat`                                   | the textbook's `própanón`, `metýletanóat`           |

- **One function writes the numbered form**: `numbered(stem, locant, ending)` in
  `src/utils/naming.ts`. The Sameindasmiður's names come from it (`nameChain`), and so does the
  name part 2's builder shows as it is put together. The names in the data files are written
  out, and `name-form.test.ts` holds every printed name and every teaching text to the three
  rules.
- **A typed name is right in either form.** `readName` takes the number before the ending or in
  front, and a side group with or without a hyphen, so `bút-1-en`, `1-búten` and
  `2-metýl-própan` are all read (`name-check.test.ts`). A student who learnt the textbook's form
  is not marked wrong for it.
- **Part 2's parts stand in the order the name is written**: `Forskeyti`, `Staðsetning`,
  `Viðskeyti`, and the number's chip is `-1-`, with the hyphen it carries on each side.
- **A name on a teaching page is kept on one line.** A name written with hyphens breaks at one
  where a line ends, and at 360 px part 2's second worked example closed on `pent-2-` with `en`
  below it. The names that close part 2's three worked examples, and those in the running text
  of part 3's cis and trans page and of Byggja sameindir's page, sit in a `whitespace-nowrap`
  span.
- **So is a name inside a verdict's explanation** (Siggi, 2026-12-25). The explanation stays a
  plain string (`feedback.explanation`), and `WholeNames` draws it as the panel's
  `explanationView`, with every word that has a number at a hyphen on one line
  (`whole-names.test.tsx`). A new verdict does the same.
- **Not ruled, so as before**: the family word `Ketón` on part 3's card and in its options (the
  booklet writes both `keton` and `ketón`), the common names (`asetón`, `metýlasetat`), the
  stems (`nónan`, where the booklet has `nonan`), and the ester as one word (the booklet
  writes `Etýl-4-etýl-hexanat`, with a hyphen IUPAC does not have). `docs/REVIEW-QUEUE.md` C53.

## Structure

On the one interface for games since 2026-12-23 (`docs/game-ux-standard.md`). The menu holds one
sentence, fifteen cards, `Af hverju lífræn nafnagift?`, the `Námsleiðin` and chapter lines and the
way to start over. Three levels, none gated, and eight practices, each beside the level it
exercises (Siggi, 2026-12-24): Byggja sameindir and the five on hydrocarbons after part 2, the two
on the families with oxygen after part 3. Those eleven stand under two headings (Siggi, 2026-12-25):
`Vetniskolefni` over the first eight and `Virknihópar` over the last three. Four more came on
2026-12-28 under a third, `Framhald í EFNA3LÍ05` (the section of that name below). The table is in the
menu's order.

| Card                                          | Teaching pages                                                                                       | What it asks                                                                                                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `1. Forskeyti og viðskeyti`                   | What a name is made of and the ten prefixes; the three endings; a chain to change (`Sameindasmiður`) | 10 questions, a choice each                                                                                                          |
| `2. Alkanar, alkenar og alkýnar`              | The three naming rules, each with a worked example that is not asked later                           | 15 drawn molecules to name (3 alkanes, 5 alkenes, 4 alkynes, then 3 branched alkanes), by parts or by typing                         |
| `Byggja sameindir` (Æfing)                    | A name read part by part (`hex-2-en`, not one of the ten)                                            | 10 names to build as a chain: the number of carbons and the bond at each place                                                       |
| `Lengsta keðjan` (Æfing)                      | Two predictions                                                                                      | Five branched skeletons: mark the chain, number it, name it (its own section below)                                                  |
| `Ólíkir hliðarhópar` (Æfing)                  | One prediction                                                                                       | Six line drawings with two kinds of side group: mark the chain, number it, build the name (its own section below)                    |
| `Hringir` (Æfing)                             | One prediction                                                                                       | Six line drawings with a ring: mark the ring or the chain, number it, build the name (the same section)                              |
| `Tvítengi og þrítengi` (Æfing)                | One prediction                                                                                       | Six line drawings with a tvítengi or a þrítengi: mark the chain it is in, number it, build the name (its own section below)          |
| `Bensen` (Æfing)                              | One prediction                                                                                       | Six line drawings with a benzene ring, as the parent or as `fenýl` (the same section)                                                |
| `3. Fimm virknihópar`                         | Four functional groups, then the ester                                                               | 11 counted questions, a choice each, on the five taught families; then, opened from the result, 7 `Ítarefni` questions (below)       |
| `Alkóhól, aldehýð og ketón` (Æfing)           | One prediction                                                                                       | Six line drawings with an OH group or C=O: mark the chain or ring the group is on, number it, build the name (its own section below) |
| `Karboxýlsýrur og esterar` (Æfing)            | One prediction                                                                                       | Six line drawings of acids and esters, the last two with a second group named `hýdroxý` or `oxó` (the same section)                  |
| `Halógenar og greinóttir hliðarhópar` (Æfing) | Two predictions                                                                                      | Six line drawings with a halogen or a side group that is itself branched (_Framhald í EFNA3LÍ05_, below)                             |
| `Eterar, amín og amíð` (Æfing)                | Three predictions                                                                                    | Six line drawings with oxygen or nitur in the chain or on it (the same section)                                                      |
| `Cis, trans, E og Z` (Æfing)                  | Four predictions                                                                                     | Eight items on the two forms at a tvítengi and on a ring (the same section)                                                          |
| `Frá nafni til byggingar` (Æfing)             | One page: a name read from its end                                                                   | Eight names, each built on a chain or a ring (the same section)                                                                      |

- **Every section opens with `SectionBar`** (`← Til baka`, the section's name, `3/10`) and no game
  `Header`, starts at the top of the page at every width, and ends on the shared `ResultScreen`
  (`N af M rétt`, `Til baka í valmynd`, `Æfa aftur`). The result is recorded when that screen
  opens. There is no screen for having finished all three levels (`no-closing-screen.test.tsx`).
- **Teaching pages end in one orange button**: `Áfram` when another page follows, `Byrja` when the
  questions do. It ignores a press within 400 ms of its page opening, so a double tap turns one
  page. Part 1's chain page shows `Prófaðu að breyta fjölda kolefna og tengi (n/2)` where the
  button will stand until both of its controls have been used (`teaching-pages.test.tsx`).
- **The loop is the shared one** (`usePracticeRun`, `PracticeActions`): `Athuga`; a wrong first
  try gets `Reyna aftur` and `Næsta`; a right second try counts; a second wrong try prints
  `Rétt svar: …`. Focus goes to the verdict after `Athuga`, to the control after `Reyna aftur` and
  to the item after `Næsta` (`focus.test.tsx`); a second press of a double press does nothing
  (`double-press.test.tsx`).
- **Parts 1 and 3 are one screen**, `ChoiceLevel.tsx`: an `OptionList`, the options in a new
  order each run, and under the verdict the reason for the option picked (`choiceReason`). Every
  option of every question has a reason of its own, a full sentence that does not name the
  answer: part 1's are worked out from the tables (`quizReason`), part 3's wrong ones are written
  per option text (`WRONG_OPTION_REASONS`, and the data throws on a wrong option without one).
  `choice-reasons.test.tsx` holds both. A wrong choice is cleared for the second try.
- **Part 2 judges a name by its parts** (`src/utils/nameCheck.ts`): the chain's carbons, the kind
  of bond, the bond's number, a side group and its number. A built name and a typed one are read
  into the same parts, so `bút-1-en`, `1-buten` and `1-BÚTEN` are all bút-1-en. The first verdict
  on a wrong name says which part to look at again and never the count, the ending or the number
  (`nameHint`); the second prints the name and how it is put together (`explainName`). The name
  stays for the second try, as built or as typed. **Typed text that is no name of this kind is
  asked for again and uses no try** (`EntryAlert`). `name-check.test.ts`.
- **`Vísbending` says where to look, never a part of the name** (2026-12-24, by Siggi's rule of
  2026-12-23 on hints). Until then each of part 2's molecules carried its own hint, and most
  were the name in two parts (`2 kolefni + eintengi = et + an`); Byggja sameindir's read the name
  out (`próp = 3 kolefni, an = eintengi`), which is the chain to build. Both sections now take
  the hint from `hintFor` in their own file: part 2 has three sentences (a plain chain, a chain
  that takes a number, a branched one) and Byggja sameindir two (a name with a number, a name
  without), each naming the rule and what to count. No item carries a `hint` of its own, so a
  new one cannot bring a hint that names it. The count is untouched: a hint that leaves the
  chemistry to do costs nothing. What the old hints said still comes after the verdict
  (`explainName`), and 2-metýlprópan's remark on sharing bútan's formula moved there
  (`remark`). `hints.test.tsx` holds every hint to no digit, no name and no part of one.
- **Byggja sameindir compares the chain** and accepts one built from the other end
  (`isSameUnbranchedChain` in `src/utils/naming.ts`). The first verdict on a wrong chain says which
  of three things does not fit the name (carbons, bonds, the bond's place: `buildSlips`); the
  second says the structure in words and reads the name part by part. The chain stays for the
  second try and stands under the verdict, where it cannot be changed. Its card shows the name
  only: the formula it used to print gave the number of carbons away.
- **Grey controls change no count.** The mode toggle of part 2 (`Skrifa nafnið í staðinn`),
  the chain's `−`, `+` and `Endurstilla`, and `Vísbending` (yellow, as help is) can be used any number
  of times. Green and red appear only in a verdict: the chain's bonds are grey, sky and purple, and
  part 2's parts differ in colour only to be told apart.
- **The menu shows `N af M rétt` per card**, the best run kept as a right/total pair compared by
  ratio (`better` in `src/App.tsx`). A level saved in points before mobile-pass decision 1 (b)
  shows `Lokið`. Progress lives under the localStorage key `organic-nomenclature-progress`;
  `Endurstilla` asks for confirmation.
- **Byggja sameindir had no card of its own until 2026-12-23**: it was the second of two modes
  behind part 2 and its result was saved as part 2's. `src/utils/progress.ts` moves such a result
  once (`LAYOUT = 2`): a saved part 2 result out of 10 was a Byggja run, so it goes to the new
  card and part 2 stays done, shown as `Lokið`; a result out of 15 stays where it is.
  `progress.test.ts`.
- **A laptop** (`useIsWide`) puts the question, molecule or name on the left and the control, the
  verdict and the action row on the right, so all of it is on screen at 1366 by 768. In part 2's
  drag mode that takes the phone's form of the parts and of the name as built: with a chip inside
  a card for each part the pool stood in three rows, and the lower edge of `Athuga` was 2 to 90 px
  under a 1366 by 657 window as every molecule opened. The parts now stand in two rows and the
  name is one line.

## Lengsta keðjan (2026-12-22)

The fourth menu card, an `Æfing` on the shared standard (`docs/game-ux-standard.md`): the one skill
the levels never asked for. Every branched molecule in part 2 is drawn with its longest chain in a
straight row, so a student could name all of them without ever having to find the chain.

- **Two predictions first, never counted** (`PredictionStep`). A skeleton whose longest chain
  turns a corner: 4, 5 or 6 carbons? Then one molecule numbered from each end: `4-metýlpentan` or
  `2-metýlpentan`?
- **Five drawings, three steps each.** `1. Keðja`: tap the carbons of the longest chain on the
  skeleton. `2. Númer`: tap the end the numbering starts from. `3. Nafn`: put the name together
  from three rows of chips (numbers, side group, chain). A step must be right before the next
  opens, so the first two give `Reyna aftur` until it is, with a reason that names what was marked
  and never the answer. The name follows the standard: a wrong first try gets `Reyna aftur` and
  `Næsta`, a second wrong try prints the name.
- **What counts.** An item counts when the name is right (first or second try), the chain took at
  most two tries and the numbering one: the numbering is a choice of two ends, so a second try is
  given away. The run ends in `N af M rétt`, and the menu keeps the best run (`chainCorrect`,
  `chainTotal` in the saved progress).
- **Nothing is stored that can be derived.** A drawing is a few lines of text
  (`src/data/skeletons.ts`). `src/utils/skeleton.ts` finds every longest chain, the side groups on
  it, the numbers from each end and the name; `src/utils/nameTray.ts` builds the chip rows and
  every sentence of feedback from that. The eight practice drawings were chosen so that the longest
  straight row is shorter than the longest chain, every longest chain a student can trace gives the
  same name, and the two ends number differently; `skeletons.test.ts` holds all three, and the data
  file throws on import if a drawing breaks the last two or needs a chip the tray does not offer. A
  run is five of the eight, the first always the same T, the rest mirrored at random, so the first
  item can be recorded for the phone tests and the others cannot.
- **A side group is a `hliðarhópur`** in every sentence, the book's glossary word (m68846, 29
  hits); this game may not say `grein` for one (`icelandic-text.test.tsx`, Siggi 2026-10-01). The
  section's card says `Greinóttir alkanar`, which is the book's adjective and passes.
- **It fits a phone and a laptop.** Each drawing is at most five carbons across and three down
  (`skeletons.test.ts`). On a phone the name step draws the skeleton small and hides the chip
  rows' headings from the eye, and the chips go away once the name is checked, so the verdict and
  `Næsta` are on screen at 360 by 640. On a laptop the drawing sits left and the controls right.
  The section has no game `Header`: it opens with `SectionBar`, as every section screen does.

The wording was drafted by Claude (`docs/REVIEW-QUEUE.md` C37).

## Ólíkir hliðarhópar and Hringir (2026-12-23)

The fifth and sixth menu cards, both `Æfing`, and the first of the topics the class's naming
booklet teaches and the game lacked (Siggi's ruling, 2026-12-23: "All of it, hydrocarbons first";
`docs/REVIEW-QUEUE.md` C56, which also lists what the booklet's own examples get wrong). Alkenes,
alkynes, dienes and benzene are the next two cards, and the five families with numbers and
precedence the two after part 3 (both below).

- **The molecule is drawn as the booklet draws it**: a `grindarmynd` (Siggi, 2026-12-29; the book's ch. 20 says `beinagrindarmynd`)
  for a line drawing. Each corner and each end of a line is a carbon and no hydrogen is drawn; the
  opening of each practice says so. `LineView` draws it (`packages/shared/components/LineDrawing`
  since 2026-12-28, when VSEPR-rúmfræði needed the same drawings), and a carbon that can be pressed is a
  button 44 px across (`data-atom`), with a spoken label that says which carbons it is joined to.
- **One prediction first, never counted** (`PredictionStep`). Ólíkir hliðarhópar: a numbered chain
  with a methyl group on carbon 2 and an ethyl group on carbon 4, `2-metýl-4-etýlhexan`,
  `4-etýl-2-metýlhexan` or both? Hringir: a ring of six with a chain of two on it,
  `hringhexýletan`, `etýlhringhexan` or `oktan`?
- **Six molecules in a fixed order, three steps each**, the steps of Lengsta keðjan
  (`NamePracticeScreen.tsx`). `1. Keðja` (in Hringir `Hringur eða keðja`): mark the carbons the
  name is built on. `2. Númer`: press the end that gets the number 1; on a ring, carbon 1 and then
  the carbon beside it that gets 2, since a ring has a direction as well as a start. `3. Nafn`:
  fill the name's parts from left to right, each from three to five chips (`data-chip`). A step
  must be right before the next opens. One side group alone on a ring has no numbering step, and
  its number part offers `engin tala`.
- **Each practice runs from the plain case to the ones its rule is for.** Ólíkir hliðarhópar: the
  alphabet (`4-etýl-3-metýlheptan`), two numberings a student must tell apart
  (`5-etýl-2-metýlheptan`, `3-etýl-5-metýlheptan`), then `dí-`, which the alphabet ignores
  (`4-etýl-2,2-dímetýlhexan`, `4-etýl-2,4-dímetýlhexan`, `4,4-díetýl-2-metýlhexan`). Hringir: no
  number (`metýlhringpentan`), the lowest numbers round a ring (`1,2-dímetýlhringpentan`,
  `1-etýl-3-metýlhringhexan`, `1-metýl-4-própýlhringhexan`, `1,1,3-trímetýlhringhexan`), and last
  a ring that is itself the side group because the chain has more carbons
  (`3-hringbútýlhexan`). The order is fixed, so a second run poses the same six.
- **What counts.** An item counts when the name is right (first or second try), the chain or ring
  took at most two tries and the numbering one, or two on a ring. The run ends in `N af 6 rétt`
  and the menu keeps the best run (`naming.groups`, `naming.rings` in the saved progress).
- **No name is stored.** A molecule is one line of SMILES in `src/data/naming-practice.ts`.
  `packages/shared/engine/molecule.ts` reads a small subset (`C`, brackets, ring digits, `=`, `#`, aromatic
  `c`) and refuses the rest; `packages/shared/engine/iupac.ts` names it (`nameMolecule`: the parent, every
  numbering that is right, the name's parts); `moleculeLayout.ts` beside it places the carbons;
  `src/utils/nameSlots.ts` builds the name's parts, the chips offered for each and every sentence
  of feedback. `naming-practice.test.ts` holds each molecule to a name written out by hand.
- **The engine's rules.** The parent is the chain with the most multiple bonds, then the longest;
  a ring is the parent when it has more carbons than the longest chain. Numbers go by the first
  point of difference, and where two numberings give the same numbers, the group first in the
  alphabet takes the lower. Side groups are cited in the Icelandic alphabet, `dí-`, `trí-` and
  `tetra-` not counted. The name is written by the booklet's rules (above): a hyphen only between
  a number and a letter, and `hring` joined to what it closes (`hringhexan`, `3-hringbútýlhexan`;
  `name-form.test.ts` fails on `hring-hexan` and on `1-etýl-3-metýl-hringpentan`).
- **What the engine refuses, so no practice can pose it.** A molecule throws on import where a
  ring and a chain have the same number of carbons, where two longest chains carry a different
  number of side groups (`3-etýl-2-metýlpentan`: the rule that picks the chain with more groups is
  not built), and on a branched side group, a fused ring, an allene or a chain over ten carbons.
- **A first wrong verdict names the part to look at and never the answer**: the chain is too
  short, the ring was left out, these numbers are not the lowest, the side groups are not in the
  alphabet's order, a number is written where every place is the same. The second prints the name
  with the rule behind each part.
- **It fits a phone and a laptop.** A drawing is at most 328 px wide with its carbons 44 px apart
  or more (`naming-practice.test.ts`); in the name step it is drawn at three quarters. At 360 by
  640 and 390 by 664 every state of both practices is whole on screen, wrong answers included. On
  a laptop the question stands over the drawing on the left and the answer on the right. The
  numbers are in C56.
- **Tests.** `iupac.test.ts` (the booklet's own hydrocarbon names among them), `layout.test.ts`,
  `naming-practice.test.ts`, `name-slots.test.ts`, `line-view.test.tsx`,
  `name-practice-screen.test.tsx` (each practice played to `6 af 6 rétt` and through every kind of
  wrong answer; helpers in `name-play.ts`), `naming-menu.test.tsx`. Seventeen phone screens are
  recorded in `e2e/mobile-game-screens.ts` (`NAFN_GROUPS`, `NAFN_RINGS`, `nafnPast`).

The wording was drafted by Claude (`docs/REVIEW-QUEUE.md` C56).

## Tvítengi og þrítengi and Bensen (2026-12-23)

The seventh and eighth menu cards, both `Æfing`, on the same screen, engine and three steps as the
two above (`BONDS_PRACTICE`, `BENZENE_PRACTICE` in `src/data/naming-practice.ts`). What they add:

- **One prediction first.** Tvítengi og þrítengi: a chain of five with a methyl group and a
  tvítengi at one end, `2-metýlpent-4-en`, `4-metýlpent-1-en` or both? The tvítengi decides the
  numbering, before any side group. Bensen: a ring of six with a ring drawn inside it and one
  methyl group, `metýlhringhexan`, `metýlbensen` or `fenýlmetan`?
- **The six of Tvítengi og þrítengi**: one tvítengi on a chain (`3-etýlpent-1-en`), a tie the side
  group settles (`2-metýlhex-3-en`), a þrítengi (`4,4-dímetýlpent-2-ýn`), two tvítengi
  (`3-metýlhexa-1,4-díen`), one of each (`hex-1-en-3-ýn`) and a ring (`3-metýlhringhexen`), where
  the tvítengi is always between carbons 1 and 2 and so needs no number.
- **The six of Bensen**: one side group and no number (`etýlbensen`), the lowest numbers round the
  ring (`1,4-dímetýlbensen`, `1-etýl-3-metýlbensen`, `1-bútýl-3-etýlbensen`), then a chain with
  more carbons than the ring, which makes the ring the side group `fenýl` (`4-fenýlheptan`,
  `4-fenýl-2-metýlheptan`).
- **Step 1 asks for the longest chain the tengi is in**, and says so. A chain as long that leaves
  it out gets its own first hint (`bond-out` in `traceParent`): the tengi is not in the chain
  marked. A molecule's `bondCount` words the question, the status and the hints, so two tvítengi
  read in the plural and an en-ýn names both.
- **A tengi's number is a part of the name of its own**, in front of its ending (`Tala tengis`;
  `Tölur tengja` where one ending carries two numbers). `engin tala` is offered there as in every
  number part, so `3-etýlpenten` is a wrong name with a hint. The endings offered are `an`, `en`,
  `díen` and `ýn`, and the hint under a wrong ending states the rule for all four.
- **A ring's name may write its 1** (Siggi, 2026-12-25): `3-metýlhringhex-1-en` and
  `2-metýlhringpentan-1-on` count beside `3-metýlhringhexen` and `2-metýlhringpentanon`, since
  IUPAC's preferred names write it (P-31, `3-bromocyclohex-1-ene`). The game prints the
  booklet's form, and the verdict tells a student who wrote the 1 that it may stand there. The
  slot carries the second pick (`also` in `nameSlots.ts`); ask `isRightPick` or `isRightName`
  whether a pick is right, never `=== slot.right`. A side group alone on a ring gets no number.
- **Every stem of a diene carries its `a`** (`penta`, `hexa`, `hepta`), so the spelling
  `hexa-1,4-díen` is never what an item grades. The booklet writes dienes both ways and the
  ruling on which is open (C56).
- **A benzene ring is never named before the student names it.** The drawing shows it as the
  booklet does, a ring of six with a ring inside. The questions, the status lines and the spoken
  descriptions say `hringurinn` and `hringur sem minni hringur er teiknaður inni í`; the stems offered
  are `hex`, `hringhex` and `bensen`, the side groups `hringhexýl` and `fenýl`. The menu card and
  the section's title do say Bensen, and the card's description says what the drawn ring is, so
  the name is met as a heading and still has to be chosen. `name-slots.test.ts` and
  `name-practice-screen.test.tsx` fail on either name in a description or a prompt.
- **Two writers of a name, one form.** `numbered()` in `utils/naming.ts` writes the names of
  parts 1 to 3 from a stem, one number and an ending, and was not widened for a diene. The drawn
  practices' names are written by the engine's `joinParts` (`packages/shared/engine/iupac.ts`) from the parts the
  structure gives. `name-form.test.ts` holds both to the three rules of the ruling of 2026-12-23,
  so a name of either writer that breaks the form fails there.
- **The rule where the two IUPAC editions differ.** The engine takes the chain with the most
  multiple bonds and then the longest, the rule schools teach (1993). The 2013 recommendations
  put length first. Every molecule here is one where both give the same chain, and
  `naming-practice.test.ts` holds that (`longestChain`), so neither reading marks a student wrong.
- **Tests.** `name-slots.test.ts` (twelve on tengi and benzene), `name-practice-screen.test.tsx`
  (each practice played to `6 af 6 rétt`, the tengi left out of the chain, a number left off, the
  ring named as a hring of six), `name-form.test.ts` (every name the engine builds for a practice
  is in the ruled form; `fenýl-` and `hexýl-` joined the hyphen ban), `naming-menu.test.tsx`.
  Eighteen phone screens are recorded (`NAFN_BONDS`, `NAFN_BENZENE`).

The wording was drafted by Claude (`docs/REVIEW-QUEUE.md` C56).

## Alkóhól, aldehýð og ketón and Karboxýlsýrur og esterar (2026-12-24)

The tenth and eleventh menu cards, both `Æfing`, after part 3, which teaches the families: the
booklet's five families with oxygen, on the same screen, engine and three steps as the four above
(`ALCOHOLS_PRACTICE`, `ACIDS_PRACTICE` in `src/data/naming-practice.ts`). With them everything the
ruling of 2026-12-23 asked for is built. What they add:

- **Oxygen in the drawing.** `parseSmiles` reads `O`. `LineView` writes `O` and `OH` as letters
  where the atom is (`[data-oxygen]`) and draws C=O with two lines. Only a carbon can be pressed.
  Each opening adds the one new rule of the drawing, that O is oxygen and that hydrogen is drawn
  only in an OH group (`DRAWING_RULE_OXYGEN`).
- **The engine reads the group the name ends on** (`readFamilies` in `packages/shared/engine/families.ts`): OH on a
  carbon is an alkóhól, C=O inside a chain or a ring a ketón, C=O at the end of a chain an
  aldehýð, COOH a karboxýlsýra, and COOH with a carbon in place of its hydrogen an ester. Where
  two different groups meet, the one later in the booklet's order (alkóhól, ketón, aldehýð, ester,
  karboxýlsýra) gives the ending, and the other is named in front as `hýdroxý` or `oxó`. The chain
  is the longest one the group is on, the group's own carbon counted, and the group gets the
  lowest number before any side group does.
- **Three words kept apart.** A `virknihópur` is any of the groups: the glossary's word, with the
  booklet's `virki hópurinn` named once in the first opening. The one the name ends on is the
  `aðalhópur`, the booklet's word for it, which the first opening introduces. One that gives way
  is a `hliðarhópur`, as every substituent is in this game.
- **One prediction first.** Alkóhól, aldehýð og ketón: a chain of five with OH near one end and a
  methyl group near the other, `2-metýlpentan-4-ól`, `4-metýlpentan-2-ól` or both? The group
  decides the numbering. Karboxýlsýrur og esterar: an ester of four carbons, `própýlmetanat`,
  `metýlprópanat` or `bútanat`? The name has two parts, and the part C=O is in comes last.
- **The six of Alkóhól, aldehýð og ketón**: an alcohol (`bútan-2-ól`), one whose side group gets
  the higher number (`3-metýlbútan-1-ól`), two OH groups (`bútan-1,2-díól`), C=O at the end of a
  chain (`2-metýlbútanal`), in a ring (`2-metýlhringpentanon`) and, last, inside a chain with an
  OH group that gives way (`4-hýdroxýpentan-2-on`).
- **The six of Karboxýlsýrur og esterar**: two acids (`bútansýra`, `3-metýlbútansýra`), two esters
  (`etýletanat`, `etýl-2-metýlprópanat`), then an acid with an OH group (`3-hýdroxýbútansýra`) and
  one with C=O (`4-oxópentansýra`), both of which give way to the acid.
- **Step 1 asks for the longest chain the aðalhópur is on.** A chain that leaves the group's
  carbon out gets its own first hint (`group-out` in `traceParent`), which also says that the
  carbon of C=O or COOH counts in the chain. Carbons marked on both sides of an ester's oxygen
  are told that the oxygen cuts the chain in two (`across-oxygen`). As before, the chain's length
  is said only at the second wrong try.
- **Step 2 is skipped where the name writes no number at all** (`bútansýra`, `etýletanat`): the
  first step leads straight to the name.
- **The name has up to three new parts.** After the chain's own ending come the group's number
  (`Tala aðalhóps`, `Tölur aðalhópa` for the diol) and its ending (`Aðalhópur`); an ester's name
  opens on the group beyond the oxygen (`Hópur við súrefnið`). `engin tala` is always among the
  numbers, so `bútan-1-al` is a wrong name with a hint that says why no number is written (on a ring
  the 1 may stand: above). All five endings are offered wherever there is room, so the tray does not
  give the family away: five chips at most, and with two or three OH groups the ester's ending makes
  room for `díól` and `tríól`. Where the molecule has an OH group or C=O as a side group, both
  `hýdroxý` and `oxó` are offered.
- **A first wrong name never says the name or singles out the right chip.** The hint under a
  wrong ending is the rule for all five endings, and where two different groups meet it adds
  their order. The second verdict prints the name and says where each part comes from
  (`explainName`). Held by `name-slots-families.test.ts` and the last section of
  `name-practice-families.test.tsx`.
- **What is left out, on purpose.** Every parent has at most eight carbons, so the stem for nine,
  which the booklet and the book spell differently, is never printed. The booklet's two names
  that cite their side groups out of the alphabet's order, and its `fenýl-etanal` without a
  number, are not posed (C56). No molecule has both oxygen and a tvítengi, a þrítengi or a benzene
  ring. `naming-practice.test.ts` holds all of it, and that the booklet's own rule (lowest sum)
  numbers every molecule the same way.
- **It fits a phone and a laptop** as the four above do: whole at 360 by 640 and 390 by 664 and on
  both laptop sizes in every state, wrong answers included. The numbers are in C56.
- **Tests.** `name-slots-families.test.ts` (the chain the group is on, the numbering, the slots and
  their chips, every hint, the explanation, the spoken descriptions),
  `name-practice-families.test.tsx` (each practice played to `6 af 6 rétt` through its real
  buttons, each kind of wrong answer, the words each part of the name is called by),
  `naming-practice.test.ts` (the order of the families, the second group last, the number written
  only where the place is not given), and `naming-menu.test.tsx` and `level-results.test.tsx` for
  the eleven cards and their order. Sixteen phone screens are recorded (`NAFN_ALCOHOLS`,
  `NAFN_ACIDS`). On each card's last molecule the button after the verdict is `Sjá niðurstöður`,
  which a recorded loop there has to name.

The wording was drafted by Claude (`docs/REVIEW-QUEUE.md` C56).

## Framhald í EFNA3LÍ05 (2026-12-28)

The last four cards, for the first two weeks of the third-year elective EFNA3LÍ05 on organic
chemistry and biochemistry (Siggi, 2026-12-28: "All seven, in course order"; this is the first of
the seven). The elective's naming booklet is the second-year one with four chapters more. They
stand last on the menu under the course's name, so that a second-year student sees where their own
part ends, and carry no `Ítarefni`: that mark is for a second-year section, and here the heading
says whose the cards are.

**The Year 3 list carries the game too since 2026-12-29**, first under EFNA3LÍ05, and opens it with
`?ar=3`. Both links then lead back to that list and the menu names what the course uses
(`YEAR_3_SECTIONS`; `year-3-visit.test.tsx`). Nothing else differs: part 3's Ítarefni keep their
mark, since the four cards here teach the same things with a count.

**Halógenar og greinóttir hliðarhópar** and **Eterar, amín og amíð** are the drawn practices' own
screen, engine and three steps (`HALOGENS_PRACTICE`, `AMINES_PRACTICE`). What they add:

- **A prediction may stand before any molecule** (`before` on an opening in
  `NamingOpenings.tsx`), so a new idea is met where it is first needed. A second run poses none.
- **The reader takes `F`, `Cl`, `Br` and `N`**, and `packages/shared/engine/families.ts` (`utils/oxygen.ts` until
  then) reads amín and amíð beside the oxygen families. An eter's smaller half with its oxygen is a
  side group (`metoxý`, `etoxý`).
- **Branched side groups have the booklet's names**, `ísóprópýl` and `tert-bútýl`, and no other: the
  engine refuses the rest. The alphabet reads `ísóprópýl` under `í` and `tert-bútýl` under `b`.
- **`N` is a number like the others** in the name's form: a hyphen between it and a letter, a comma
  between it and a number (`N,3-dímetýlbútanamíð`).

**Cis, trans, E og Z** (`FormsScreen.tsx`, `data/forms-practice.ts`, `utils/spatial.ts`) is eight
items, a prediction before every second one:

- Two on double bonds and two on rings: which of four molecules have two forms, then which of four
  drawings shows the one named. A ring is drawn from the side, with the groups up or down.
- Four where cis and trans run out. The student presses the group that has priority on each carbon
  and then picks Z or E. A right priority with a wrong letter gets no second try, since only the
  other letter is left.
- **Every name, answer and reason is worked out from what stands where.** `comparePriority` goes out
  one step from the first atoms and compares the sets, which settles every item here. It throws on
  a tie it cannot settle.
- **The words are `cis-hverfa` and `trans-hverfa`, and `hefur forgang`** for priority.

**Frá nafni til byggingar** (`StructureScreen.tsx`, `data/structure-practice.ts`,
`utils/structure.ts`) is the other way round: a name is given and the molecule is built.

- A chain or a ring of three to seven carbons, a tvítengi along it, and eight groups to hang on a
  carbon. A press puts the picked group on, and the same press again takes it off, so there is no
  button to start over. A press that would give a carbon five bonds is refused and says so.
- **What is built becomes the line `parseSmiles` reads**, so the drawing, the name and the check rest
  on the same atoms. `sameMolecule` compares the two as graphs, so counting from either end is
  right, and so is a methyl group built as the end of the chain.
- **A first wrong structure is told its own name**, to hold against the name asked for. The engine
  has no name for some of what can be built, and then the first part of the name that does not fit
  is said instead.
- **No structure in a name is stored**: the eight are chains with groups on them, and the engine
  writes the names.

**Tests.** `naming-practice.test.ts`, `iupac-families.test.ts`, `name-slots-families.test.ts` and
`name-practice-screen.test.tsx` for the first two, `spatial.test.ts` and `forms-screen.test.tsx`
for the third, `structure.test.ts` and `structure-screen.test.tsx` for the fourth. Twenty-seven phone
screens are recorded (`NAFN_HALOGENS`, `NAFN_AMINES`, `formsTo`, `structureTo`).

The wording and the choices are in `docs/REVIEW-QUEUE.md` C88.

## What matters before touching it

**Part 3's options are shuffled (fixed 2026-08-26).** The correct answer sat first in the data on 6
of the 10 challenges, and the options rendered in data order. They now shuffle in a `useMemo` in
`ChoiceLevel.tsx` keyed on the question and the run, so the list holds still while the student
reads. An option carries its `correct` flag and its reason with it, so reordering is safe here,
unlike `2-ar/kinetics`, whose option ids double as the visible letters. `option-order.test.tsx`
plays every question and fails against no shuffle and against a re-shuffle on every render; see
`docs/README.md` for the pair of fixes.

**Branched molecules (April 2026 deferred-work pass).** part 2's last three molecules are
2-metýlprópan, 2-metýlbútan and 3-metýlpentan, which exercise the longest-chain rule.
`src/utils/organicConverter.ts` gives every atom an explicit position, the branches above the main
chain. **The drag builder has no branch parts, so a branched molecule opens in typing mode** and
the mode toggle is disabled (with a visible note on touch screens, where a disabled button's
tooltip never shows). `molecule-drawing.test.tsx` measures every part 2 drawing for overlapping
atoms, branched ones included (the overlap recorded in `docs/REVIEW-QUEUE.md` D1 no longer
reproduces). The reason under a branched molecule's verdict adds each `metýlhópur` and its position
and says the prefix counts the longest chain, not every carbon (decision 92);
`branched-explanation.test.tsx`.

**The drag builder is the shared `DragDropBuilder`, with touch.** Parts can be dragged, dropped by
touch, or placed by tapping, and on a phone it runs `compact`. Two defects were the game's own:

- **Etan, eten and etýn had no correct build.** The chips read in English roots and the built name
  concatenated them, so the grader saw a spelling no answer key used. The built name now takes the
  textbook stem from `CHAIN_STEMS`, and the chips show it too. `drag-builder-answers.test.tsx`
  builds each of the 12 unbranched molecules from parts written out by hand.
- **A part taken back out stayed in the built name**, because the game's mirror of the zones
  updated only on a drop. Tap-to-place makes this the common case on a phone.
  `name-builder-remove.test.tsx`.

Part 2's drag mode no longer pins its action row (2026-12-23). It was a `PinnedActions` while the
molecule and `Athuga` were 625 to 747 px apart on a 360×640 phone. With the mode switch moved under
the action row they are 561 to 615 px apart there and 509 to 599 px at 390×664, measured for all
twelve unbranched molecules in the wide font the checks draw with, so they are on screen together
and the pin's entry in `PIN_USES` is gone. On a 375×548 phone they are not: there each molecule
opens on the parts down to `Athuga`, with the top 37 to 67 px of the molecule's card, the
question's heading, above the screen. The drawing, the parts, the slots and `Athuga` are on
screen together, which the pinned row did not give: it lay over the slots. The phone checks hold
the loop at 360×640 and 390×664, and no longer at 375×548.

**The textbook's stems everywhere (decision 89 (a), 2026-10-23).** part 1 taught the English roots
and then spelled every name with the Icelandic stems, so its own sums did not add up; part 2's
chips, hints and explanations and the menu's prefix table did the same. `book-stems.test.tsx` holds
the rendered text and the game's `icelandic-text.test.tsx` bans the English roots in source. The
chip ids keep their old spelling (`prefix-eth`): they are not shown, and the e2e paths select
chips by them.

**Byggja and the Sameindasmiður name what is built, by the game's own rule.**

- **Numbering from the other end is the same molecule.** A double bond between C3 and C4 of four
  carbons is bút-1-en; Byggja marked it wrong and the builder printed `3-buten`. Both now go
  through `src/utils/naming.ts`, which numbers so the multiple bond gets the lowest number, then
  the branches. `build-from-name.test.tsx` and `molecule-builder-naming.test.tsx`, whose expected
  names are written out from the textbook.
- **The builder allows one multiple bond at most** (decision 91 (a), 2026-10-01). It once named
  CH₂=CH–CH=CH₂ as the butene with one double bond and let a carbon reach five or six bonds; a
  refused click now says why.
- **Every bond button had the same accessible name**; each now says which carbons it joins and
  the bond it holds (`Tenging 2–3: tvítengi. Smelltu til að breyta.`), `build-from-name.test.tsx`.

**Feedback names the part that is wrong.** The drag builder chose its misconception note by which
zones were filled, and Byggja sent a double bond built for a triple to the position note. Both
compare the parts now (`wrongParts` in `src/utils/nameCheck.ts`, `buildSlips` in
`StructureFromNameChallenge.tsx`); `misconception-diagnosis.test.tsx`.

**A name is explained once, where part 1 opens** (decision 90 (a), 2026-10-01): two cards,
`Forskeyti` (fjöldi kolefna) and `Viðskeyti` (tegund tengja). A third card had called the bond type
the stem and the ending a functional group. The cards stood on the menu, with a table of prefixes
under the level cards, until 2026-12-23: a menu holds no teaching, so they are part 1's first page
now. `menu-explainer.test.tsx`.

**No score.** Every level and Byggja showed a `Stig: N` pill, part 2 paid 10, 5 or 2 by attempt,
and the menu summed a total. Decision 1 (b), PR #85: `level-results.test.tsx` plays each section
(part 2 by parts and by typing, with and without the hint) and checks the counts, a right second
try counted, no score on the way, the best run kept as a pair, and old points shown as `Lokið`.

**Text: the book's words.** `icelandic-text.test.tsx` holds `virknihópur` for functional group
(decision 125, replacing a word the textbook does not use), names with their accents (`própan`,
`bútýn`, the ending `-ýn`), neuter `forskeyti`/`viðskeyti`, masculine `alkan`, `metýlhópur` for a
branch (Siggi, 2026-10-01), `Hvaða formúlu hefur X?`, no subscript minus and no English on the
part 3 cards.

**The language switcher was stripped on 2026-09-19**: the game had no `t()` call, and its `i18n.ts`
was deleted. `packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts` lists this game and
fails if either returns.

**One name, three places.** The hub card, the `<title>` (`Lífræn nafnagift - Kvennaskólinn`) and
the `Header`'s `gameTitle` on the menu agree, held by `game-titles-agree.test.ts`. The `Námsleiðin` chain in
`src/App.tsx` is held by `2-ar/rafeindabygging/src/__tests__/chain-string.test.ts`.

## Layout

```
src/App.tsx                                menu, which section is open, saved results
src/main.tsx, src/styles.css
src/components/ChoiceLevel.tsx             the screen of parts 1 and 3: teaching pages, choices
src/components/Level1.tsx                  part 1: its pages, its ten questions and their reasons
src/components/MoleculeBuilder.tsx         part 1's Sameindasmiður (up to 8 carbons, methyl branches)
src/components/Level2.tsx                  part 2: the rules page and the 15 molecules
src/components/StructureFromNameChallenge.tsx  Byggja sameindir (the 10 names)
src/components/Level3.tsx                  part 3: pages, 11 counted and 7 Ítarefni questions
src/components/ChainScreen.tsx             Lengsta keðjan: two predictions, five items of three steps
src/components/SkeletonView.tsx            a carbon skeleton as a picture or as pressable carbons
src/data/skeletons.ts                      the two prediction drawings, the eight practice drawings
src/components/NamePracticeScreen.tsx      the eight drawn practices: predictions, six items each
src/components/NamingOpenings.tsx          every prediction of the drawn practices
src/components/FormsScreen.tsx             Cis, trans, E og Z: eight items; FormsOpenings.tsx, its predictions
src/components/ShapeView.tsx               a tvítengi or a ring as it stands in space; the priority picker
src/components/StructureScreen.tsx         Frá nafni til byggingar: the page, the tools, the drawing
src/data/naming-practice.ts                the eight practices' molecules, one line of SMILES each
src/data/forms-practice.ts                 the eight items on forms and every sentence about them
src/data/structure-practice.ts             the eight names to build, what a press does, the verdicts
src/utils/nameCheck.ts                     a name read into parts, which parts are wrong, the reasons
src/utils/progress.ts                      the saved results and the one-time move of Byggja's
src/utils/skeleton.ts                      longest chain, side groups, numbering and name of a drawing
src/utils/nameTray.ts                      the chip rows and every sentence of Lengsta keðjan's feedback
packages/shared/engine/families.ts      the groups with oxygen or nitur and which one the name ends on
src/utils/spatial.ts                       which forms a molecule has, their names, which group has priority
src/utils/structure.ts                     a structure built from a name, and whether two are the same
packages/shared/engine/iupac.ts         the name of a molecule worked out from its structure
src/utils/nameSlots.ts                     the parts of a name, the chips for each, the feedback
src/utils/naming.ts                        CHAIN_STEMS, chain naming and numbering, bond rules
src/utils/organicConverter.ts              part 2 molecule → AnimatedMolecule, explicit positions
@shared/components/LineDrawing             a line drawing as a picture or as pressable carbons
@shared/engine/molecule.ts                 a line of SMILES read into atoms and bonds
@shared/engine/moleculeLayout.ts           where each carbon of a line drawing stands
@shared/engine/moleculeWords.ts            a carbon of the drawing in words, for a screen reader
src/__tests__/                             teaching-pages, choice-reasons, name-check, focus,
                                           double-press, menu-and-sections, no-closing-screen,
                                           progress, level-results, option-order,
                                           drag-builder-answers, name-builder-remove,
                                           build-from-name, molecule-builder-naming,
                                           branched-explanation, molecule-drawing, organicConverter,
                                           misconception-diagnosis, menu-explainer, book-stems,
                                           icelandic-text, more-groups, propanol-locant, skeletons,
                                           name-tray, chain-screen, chain-menu, name-form, iupac,
                                           naming-practice, name-slots,
                                           name-practice-screen, naming-menu, whole-names, spatial,
                                           forms-screen, structure, structure-screen;
                                           play.ts, chain-play.ts and name-play.ts are helpers
```

There are no side files. Run the tests from the repo root
(`pnpm exec vitest run apps/games/2-ar/organic-nomenclature`): the render tests need the root
config's DOM environment.

**Ethers, esters, amines, amides and cis/trans (2026-11-15, year-2 plan Phase 4).** part 3 has
four more cards (`Eter`, `Ester`, `Amín`, `Amíð`), a card on cis and trans with cis- and
trans-bút-2-en drawn side by side, and eight more challenges (ids 11–18). The names were the
book's: `metoxýetan` and `etýlmetýleter`, `etoxýetan` and `díetýleter` (m68847), `metýlasetat`
(m68848), `metýlamín`, `dímetýlamín`, `etanamíð` and `asetamíð` (m68849). Three follow the
ruling of 2026-12-23 instead (_How names are written_, above): the ester is `metýletanat`, where
the book has the ending `-óat`, and the alkenes are `cis-bút-2-en` and `pent-2-en`, where the book
puts the number in front (m68846). An ether has no ending, so its card says
`Forskeyti` for `alkoxý-`. **Isomer is `hverfa`**, as `ordabok.md` says; the book writes
`ísómera` in its prose and `hverfa` in its exercises, so rule 1 settles it. `karbonýl` became the book's `karbónýl` (34 to 0) on the part 3 cards. Two explanations
say two compounds share a formula (`etoxýetan` and `bútan-1-ól`, `dímetýlamín` and `etýlamín`);
`more-groups.test.tsx` counts the atoms. Organic reactions (addition, substitution,
esterification) are deferred, as Siggi chose. The wording was drafted by Claude.

**Part 3 counts eleven questions; eter, amín, amíð and cis and trans are `Ítarefni`
(2026-12-24).** Siggi, 2026-12-23: "The ethers, amines, amides and cis/trans are added in the
elective course on organic and biochemistry", and marked items come "last in the level, not
counted". So the level is in two parts, on the shared `useRunWithExtras` and `ResultScreen
onExtras`, as part 2 of `2-ar/hess-law` is:

- **Taught:** two pages (`Virknihópar` with alkóhól, aldehýð, ketón and karboxýlsýra, then
  `Ester`), then the eleven questions on those five families (ids 1 to 10 and 14), ending
  `N af 11 rétt`. Nothing of the Ítarefni shows before the result: no option, no reason and no
  cell of the table under the questions, which lists five groups there. That is why question
  14's fourth option is `própansýra`, the ester's own hverfa, where it was an ether.
- **Ítarefni:** the result offers it (`Opna ítarefni`). Two pages, each with the mark at its
  heading (`Eter, amín og amíð`, `Cis og trans`), then seven questions numbered `1/7` to `7/7`
  with the mark on the line above the question (ids 11 to 13 and 15 to 18), and the table with
  all eight groups. They lead back to the same result and record nothing. `Æfa aftur` runs the
  eleven again with no page to read.
- **In the data** a group or a challenge says `extra: true`; `LEVEL3_ITEMS` and
  `LEVEL3_EXTRA_ITEMS` are the two parts, and `ChoiceLevel` takes the second as `extras` (pages,
  items and its own reference table). Part 1 passes none and is unchanged.
- **A count saved over eighteen questions is dropped** (`movedProgress`, `LAYOUT = 3`): the card
  shows `Lokið` until the level is run again. This game keeps its best run by share (`better` in
  `App.tsx`), so `16 af 18` would otherwise outlast every later run below `10 af 11`.
- `extras-marked.test.tsx` holds all of it: which ids are in which part, that no counted
  question names an Ítarefni family, the marks, the two tables, the result's offer, and that the
  Ítarefni reports no second result.

## The clarity review (2026-12-26)

Every screen read as a student does who has met only what comes before it (the five questions in
`docs/game-ux-standard.md`). What to keep when touching the game:

- **How many lines a bond has is the answer here.** `AnimatedMolecule` drew the two sticks of a
  double bond touching at the size part 2 uses, and the light along each made one bar with streaks.
  The empty space between sticks follows their width now (`BOND_STYLES` in the shared
  `molecule.constants.ts`, held by `multiple-bonds.test.tsx`), and a stick's light is faint enough
  that a single bond is one line.
- **One colour per bond everywhere:** grey, sky, purple, in the builder, in Byggja sameindir and in the
  drawn molecules. The drawn ones had a green glow behind both and drew both in blue.
- **A place is a carbon:** `á kolefni 2`, never `á stað 2`, on screen and in a bond's accessible name
  (`Tengið milli C1 og C2: eintengi.`).
- **The hydrogens are missing from the pictures,** and every screen that sets a picture beside a formula
  says so on the formula's own line, where it costs a phone no height.
- **Part 3 shows structure before it asks about it.** `GroupDrawing.tsx` writes the example out with its
  bonds, the group in the teal of the ending. A formula on one line hides that –CHO has a C=O.
- **A dash is a bond, a hyphen is part of a name:** `–OH` and `-ól`. The items' options and
  `WRONG_OPTION_REASONS` are keyed by those strings.
- **No option from a section the student has not met.** part 1's quiz offered `própanal` and `etanal`.

## The drawings (2026-12-26)

The ball-and-stick chains are shaded, as every drawing in the games is (`docs/drawing-style.md`, Siggi's ruling), on a light
ground. The balls carry letters, so they take the paints made for that (`components/balls.ts`),
which keep the letters' contrast. The line drawings are the book's notation and are unchanged.

## Leystu á blaði (2026-12-31)

Three tasks solved on paper (`data/bladaverkefni.ts`, `components/BladScreen.tsx`), then a model
answer and a checklist the student ticks: three drawings from a name, the three substances C₅H₁₂,
and three wrong names to correct. Nothing is counted, so it ends `Lokið`. The screen is shared
(`@shared/components/PaperTasks`). None of it comes from a class test. `paper-tasks.test.tsx` plays
the section and works out every sum again.

## Open

- **The old repo's `Level4.tsx` for this game was never carried over** (`ORPHANED_GAMES_ASSESSMENT.md`
  :33). Under the 2026-08-29 ruling there is no Level 4, so any of it would come in as Apply-phase
  content, rebuilt rather than restored.
- **The Millisameindakraftar → Lífræn nafnagift link** (functional groups and properties) was
  planned in February and never built (`docs/FEBRUARY-DECISIONS-RECOVERED.md`, "Cross-game
  integration").

**Fixed 2026-11-15** (year-2 audit, Phase 0). Part 3 asked for the formula of `PRÓPANÓL`, a
name that fits the alcohol with its OH on carbon 2 too. It asks for the one on carbon 1, with
CH₃CH(OH)CH₃ as a distractor, and the other options carry the number as well: `PRÓPAN-1-ÓL` and
`própan-1-ól` since 2026-12-23, where the book puts the number in front (kafli 20). The hub card
names part 3's functional groups (`virka hópa`). `propanol-locant.test.ts` holds both. The new
wording was drafted by Claude.

**Closed.** The April review cycle's deferred items for this game are done: branched molecules in
part 2 (above), touch for the drag builder (the shared component's, CLAUDE.md), and the move to
`useGameProgress` (`apps/games/2-ar/REVIEW_TRACKER.md`). The closing screen, which once opened
after part 3 whatever else was played, is gone since 2026-12-23: a finished section leads back to
the menu from its own result (`no-closing-screen.test.tsx`).

## Leftovers

Not recorded anywhere else; found while writing this file.

- **`src/styles.css` defines classes nothing uses.** Below its three imports, every class it
  declares (`.carbon-atom`, `.carbon-chain`, `.double-bond`, `.alcohol`, `.ketone`,
  `.chemical-name`, `.animate-pulse-subtle` and the rest) has no user under `src/` (grep,
  2026-11-02).
- **Part 1's quiz had a `Minnisblað`** open under every question: the first six prefixes and the
  three endings with their bonds, which is the answer to six of its ten questions outright. It is
  gone since 2026-12-23: the two tables are the level's first two pages
  (`docs/REVIEW-QUEUE.md` C35).
- **`Level1.tsx` keeps its own `prefixes` table** (carbons, prefix, example, formula) beside
  `CHAIN_STEMS` in `src/utils/naming.ts`, which everything else reads. `book-stems.test.tsx` and
  `icelandic-text.test.tsx` catch an English root in either, not a disagreement between them.
