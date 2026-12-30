# Íslenskubraut content

These six YAML files are the **source of truth** for everything a student reads in
Íslenskubraut — the category grid, the teaching cards, and the generated PDF.

Each file also holds one worked example (`examples`) and one note for the teacher
(`teacherNotes`) per level. The example is printed on the sentence-frame page; the note is shown
on the web page only, since students handle the printed card.

Each question is either a **main question**, with a short `label` printed under it (`Útlit`,
`Lögun`), or a **context question**, with `context: hvar`, `hvenaer`, `hver` or `notagildi`,
which prints as a coloured box under "Notagildi og samhengi". It has one or the other, never
both, and the build refuses a question with neither. The four colours are set once, in
`CONTEXT_COLORS` in `scripts/islenskubraut/load.mjs`.

## Editing directly

Edit the YAML, then run:

    pnpm islenskubraut:build

That regenerates `apps/islenskubraut/src/data/categories/*.ts`,
`apps/islenskubraut/src/data/index.ts` and `server/src/lib/islenskubraut-data.ts`, and the types
both copies share (`apps/islenskubraut/src/data/types.ts`, `server/src/types/islenskubraut.ts`).
**Never edit those files** — they are output, and CI fails if they do not match the YAML.

The printed cards are rendered from the same data on every build, into
`dist/islenskubraut/spjold/`. To look at them after an edit, run `pnpm islenskubraut:spjold` and
open `apps/islenskubraut/public/spjold/`. It refuses a card that runs onto a fourth page.

**The Orðaforði page shows each word from its starting level on.** A word starts at A1 unless
its group lists it under `startsAt`:

```yaml
- id: s4
  name: Útlit
  options:
    - feld
    - gogg
  startsAt:
    gogg: A2
```

Here A1 shows `feld`, and A2 and B1 show both. Write only A2 or B1 there; a word left out starts at
A1. In the spreadsheet the level is the `stig` of each `Valkostur` row.

Adding a whole new category needs one more edit: `CATEGORY_ORDER` in
`scripts/islenskubraut/load.mjs` (the taught order, deliberately not alphabetical). Omitting it is
caught by the test suite, but as a deep-equality failure that does not say "you forgot to
register the new category".

## Editing by spreadsheet

For a reviewer who does not use git:

    pnpm islenskubraut:export                    # islenskubraut-yfirlestur-<date>.xlsx
    pnpm islenskubraut:import <file> --dry-run   # preview the diff, write nothing
    pnpm islenskubraut:import <file>             # apply
    pnpm islenskubraut:build

> **Not ready to send to anyone yet.** Every Icelandic string the reviewer reads in that
> workbook — the instructions, the column headers, the column notes and the Leiðbeiningar tab —
> is placeholder wording that has not been reviewed. It is marked `PLACEHOLDER ICELANDIC` in
> `scripts/islenskubraut/export-xlsx.mjs`. Nobody has opened an exported workbook in Excel yet
> either, so the row-editing steps below are described from the code, not from having done them.

The workbook opens on a Leiðbeiningar tab and has one sheet per category. In a sheet: change
only the shaded columns. Copy a row to add an option, delete a row to remove one, drag a row to
reorder. Import replaces each group wholesale in sheet order, which is what makes all three of
those free.

The `lykill` column is unlocked but should not be edited. It is unlocked only so that a
reviewer who adds a row by inserting a blank one can copy the key down into it — a row with
text and no key is refused, and without that column being editable there would be no way to fix
it in the sheet.

### What import repairs, and what it refuses

Repairs and names: soft hyphens and zero-width characters are stripped, and each one is
reported with its codepoint and the string it came from. That is the character class behind the
corruption described below, so it is never silent.

Repairs without saying so: Unicode normalised to NFC, non-breaking spaces turned into ordinary
ones, whitespace runs collapsed, ends trimmed. These change how a string is stored but not what
it says, and reporting them would bury the stripped characters above in noise.

Refuses the whole run, writing nothing:

- a workbook exported before a later repo edit (re-export rather than passing `--force`, unless
  you know the repo-side change is the one to discard)
- a cell Excel converted to a date, formula, error or boolean — `.text` renders those as
  something plausible that is not what anyone typed
- a row carrying text with no `lykill`
- a `lykill` that does not name a real place in the content, or a group emptied entirely

Notes left in the `athugasemd` column are written to `_athugasemdir-YYYY-MM.md`, for the pull
request rather than into the content. A second import in the same month overwrites that file.

## Checking words against BÍN

    pnpm islenskubraut:bin            # check, offline
    pnpm islenskubraut:bin --fetch    # look up words not checked before, then check

Every word in these files is looked up in BÍN-kjarninn, the Árni Magnússon Institute's
inflection database (https://bin.arnastofnun.is/). The answers are saved in
`bin/ordmyndir.json`, so the check itself never goes online. Run `--fetch` after adding words.

The check fails on a word BÍN does not know. Usually that is a misspelling: fix it in the
category file. Sometimes it is a real word BÍN-kjarninn does not carry, such as a rare
compound. List that one in `bin/ekki-i-bin.yaml` with the reason you checked it.

BÍN's data is CC BY-SA 4.0, not MIT like the rest of the repo: `bin/README.md` has the terms
and the attribution wording.

**What it cannot catch: a real word in the wrong place.** It asks only whether BÍN knows the
form. The first run (2026-10-09) passed `mjallar` and `súðar` in the animal-sound list, because
both are real forms — the genitives of `mjöll` (snow) and `súð` — where a cat `mjálmar` and a
bee `suðar`. Read the words for sense as well.

## The sentence builder

Each file ends with a `builder:` section: for A1, what a student's sentence can be about and,
for each frame on the card, which answers fill its blank and in what form. The page at
`/islenskubraut/smidur/<flokkur>` builds every sentence from those tags and BÍN's inflection
tables (`bin/beygingar.json`). `/islenskubraut/smidur` lists all six, drafts included, so you can
try each one before signing it off; no page on the site links to that list. To read every sentence
it makes:

    pnpm islenskubraut:smidur

**The card page links to the builder only once a teacher has checked it.** After reading the
sentences for a category, add `confirmed: true` under its level:

```yaml
builder:
  A1:
    confirmed: true
    subject: …
```

Until then the page still works at its address, marked as a draft, so it can be tried out.

Two keys mend a frame that reads wrong with some words; add them to the frame as it stands.
`except` leaves a frame out for the subjects listed, so `Maður borðar það ___.` is not offered
about a drink. Every subject must still fit at least one frame. `forms` fills one word of the
blank differently from the rest, so `þögult` agrees with the subject while `hátt` and `lágt` stay
as written. The two frames as they are in `matur.yaml` and `farartaeki.yaml`:

```yaml
- frame: Maður borðar það ___.
  agree:
    það: ÞF
  words: Hvenær er þetta notað?
  except:
    - drykkur
- frame: Það hljómar ___.
  agree:
    Það: NF
  words: Hvaða hljóð gefur það frá sér?
  forms:
    þögult: agree
```

Adding a word to a list the builder uses needs `pnpm islenskubraut:bin --fetch` before the build
will pass, since the builder takes every form from BÍN and never guesses one.

## Pictures on the A1 chips

Every A1 chip can carry an ARASAAC pictogram, and every chip needs an entry in
`myndir/myndir.yaml`, or the build fails. Pictures show only once a person has approved them.
The workflow and the licence are in [`myndir/README.md`](myndir/README.md).

## Links out from the card pages

Each card page ends with "Meira efni á netinu", a list of resources elsewhere: picture dictionaries,
dictionaries, courses and teaching materials. They are in `tenglar/tenglar.yaml`, and a link
shows only once you have approved it. To review the drafts, add `?drog` to a card page's address.
How to add and approve a link is in [`tenglar/README.md`](tenglar/README.md).

## Why this exists

Until August 2026 the content lived in TypeScript object literals, duplicated by hand between
the SPA and the server. The server copy drifted and shipped corrupted Icelandic onto the PDFs
students were handed — `Orðaforði` rendered as `Orda<soft hyphen>fordi`, `Þessi` as `Þssi`, and
`rannsóka` and `Undirbuníngur`, neither of which is a word. It went unnoticed for months
because nobody could read the content in that form.
