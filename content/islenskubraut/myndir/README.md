# Myndtákn — pictograms for the A1 chips

Every chip a student sees on an A1 card (the answers on the question card, and the words the
sentence builder offers) can carry a pictogram from [ARASAAC](https://arasaac.org), the set made
for language learners and AAC. `myndir.yaml` holds the pairings.

## The workflow

    pnpm islenskubraut:myndir --fetch    # search ARASAAC, choose the best match, download it
    pnpm islenskubraut:myndir            # check, offline, and rewrite the review sheet
    pnpm islenskubraut:myndir --fetch --words "peysa,á veturna"   # search for these chips only

1. `--fetch` searches ARASAAC (in English) for every chip with no `id`, writes the best match into
   `myndir.yaml`, keeps the other matches in `frambod.json`, and saves each chosen picture as
   `apps/islenskubraut/public/myndir/<id>.png`. `--words` limits the search to the chips named.
   ARASAAC is reachable from a cloud session whose environment allows the network (it was on
   2026-11-12); otherwise run this on your own machine.
2. Open `islenskubraut-myndir-yfirlit.html` (in the repo root, not committed). Each chip shows the
   chosen picture and up to six others ARASAAC found, with their numbers.
3. Where a better picture is there, put its number in `id`. Where none fits, change `search`,
   delete `id`, and fetch again.
4. When the picture matches the word, set `approved: true`. A picture that shows the wrong thing
   teaches the wrong word, and no check can tell. **While the drafts are live** (`DROG_BIRT` in
   `apps/islenskubraut/src/birting.ts`) **every chosen picture with a file shows on the site,
   approved or not.** With the switch off, only approved pictures do. **Only approved pictures
   are printed** on the A1 cards (below), whatever the switch says.
5. Run `--fetch` once more to download any pictures you changed, then commit `myndir.yaml`,
   `frambod.json` and `apps/islenskubraut/public/myndir/`.

## People, and words with no picture

ARASAAC draws a person with the skin and hair asked for. An entry may say so:

    kennari:
      search: teacher
      id: 2456
      skin: mulatto
      hair: darkBrown

`skin` is one of `white`, `black`, `mulatto`, `aztec` (ARASAAC's own names; its fifth, `assian`,
draws a pale yellow that reads as a caricature, and a test refuses it). `hair` is one of `blonde`,
`brown`, `darkBrown`, `gray`, `darkGray`, `red`, `black`. Such a picture is drawn to order by
ARASAAC's API and saved under a name that carries the choice,
`2456-skin-mulatto-hair-darkBrown.png` (`pictureFile` in `scripts/islenskubraut/myndir.mjs`). The
students come from many countries, so the people on Manneskja are drawn in at least three skins,
which a test holds.

Where a person has looked and no pictogram shows the word, the entry says `none: true` and has no
`id`. `--fetch` then leaves it alone, and the check does not count it as waiting for a picture.
Four entries say so today: `flatt`, `mjög stórt`, `engin` and `án hjóla`.

## Who has looked at them

- **All 162 are approved** (Siggi): 14 in November 2026, 142 on 2026-12-24, when he went
  through a review sheet of every word beside its picture and marked five, and the last seven
  that afternoon, below. One of the 142 was given to another word the same day.
- **The five he marked were replaced the same day** (`docs/REVIEW-QUEUE.md` C10): `rautt`,
  `grænt`, `hvítt` and `blátt` showed a splash of paint and now show a thing of that colour, as
  November's colours do (a rose, grass, a snowball, a wave), and `úti` showed a ball beside a
  square and now shows two people walking outside.
- **`rófa` and `hali` changed with the tail words.** He noted that a dog's tail is `rófa` and a
  cow's `hali`, and the picture approved for `hali` was an arrow at a dog's tail. So `rófa`, new
  on the Dýr card, took it, and `hali` shows an arrow at a dinosaur's long tail, since ARASAAC
  has no cow's.
- **He was shown those seven beside their words and approved them** (2026-12-24, 15:19).
- The 147 had been fetched on 2026-12-24 and looked at by Claude first, who replaced about 55 of
  ARASAAC's first matches: some showed another thing (a plum for `villt dýr`, a saltworks for
  `í vinnunni`), some a better one was found for.
- Pictures that stand for an idea need the closest look: `hátt` and `lágt` (a volume control),
  `ekkert` (a muted loudspeaker), `beiskt`, `súrt`, `góð` and `vond` (a face), `á kvöldin`,
  `eftir skóla` (an exit), `í frímínútum`, `til að líta vel út`.

The build fails if a chip on an A1 card has no entry here, if an entry is for a chip no card has,
or if an approved picture's file is missing. So adding a chip to a card means adding it here too.
A test also fails where a chosen picture has no file, or a file in the folder is one no entry
names.

`words` is shared by every card. `categories` overrides it where the same chip means something
else on one card: on Staðir, `hátt` is a tall building, while on Dýr it is a loud sound.

## On the printed cards

`pnpm islenskubraut:spjold` prints each approved picture on its A1 card's question page: above
the word under a main question, and beside it in a coloured box. A2 and B1 cards print words
alone, as the site does. An answer with no approved picture prints as before, and the words of
one row still stand on one line.

A card is three pages with or without pictures. The pictures are as large as that allows: the
sizes in `PICTURE_SIZES` (`server/src/lib/islenskubraut-pdf.tsx`) are tried from 40 pt down, and
Matur og drykkur, with six questions, takes 27 pt. A test holds every A1 card to three pages with
**every chosen picture**, approved or not, so approving one never breaks the build.

The page that prints a picture carries ARASAAC's credit above the footer. **A card with a
picture is CC BY-NC-SA 4.0**, as the pictures are: free for the school to print and copy, not for
sale.

**The A1 word list and the picture cards** print pictures only once at least half of the answers
on the category's A1 card have an approved one (`sheetHasPictures`), since a sheet with a picture
here and there reads as unfinished. Until then the word list is the plain list and there are no
picture cards. From then on:

- `ordalisti-<flokkur>-A1.pdf` prints each word's picture before the word. A long list runs onto
  a second page, the back of the same sheet, so its pictures stay 24 pt; a short one keeps one
  page with pictures of 16 pt or more.
- `myndaspjold-<flokkur>-A1.pdf` is new: a card for each A1 word that has a picture, twelve to a
  page, the picture above a dotted line and the word. The card page links it as
  "Myndaspjöld (PDF)" at A1.

Both carry ARASAAC's credit on every page and are CC BY-NC-SA 4.0 like the cards. Tests hold
both to their pages with every chosen picture. The other sheets print no pictures.

## Licence

ARASAAC's pictograms are **CC BY-NC-SA 4.0**, not MIT like the rest of the repo: free for a
school, but not for sale, and anything made with them is shared on the same terms. They are the
property of the Government of Aragón and were created by Sergio Palao. Every page or card that
shows them must say so; the site uses this wording (`CREDIT` in `scripts/islenskubraut/myndir.mjs`):

> Myndtáknin eru eign héraðsstjórnar Aragóníu. Sergio Palao gerði þau fyrir ARASAAC
> (https://arasaac.org), sem dreifir þeim með Creative Commons-leyfinu BY-NC-SA.

The files in `apps/islenskubraut/public/myndir/` are ARASAAC's, unchanged. A person drawn with a
chosen skin and hair is ARASAAC's own drawing too, made by its API.
