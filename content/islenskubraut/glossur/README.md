# Glossur — Á þínu máli

A student's own language beside each word on the question card. The student picks it from "Á
þínu máli" on the card page, and the choice is remembered in that browser only. The reasoning is
item 8 of
[`docs/research/islenskubraut-additions/`](../../../docs/research/islenskubraut-additions/README.md),
the best-evidenced addition in it.

A wrong word in a student's own language does more harm than no word, so once the drafts are no
longer live (`DROG_BIRT` in `apps/islenskubraut/src/birting.ts`) **only a language a speaker has
checked reaches students**. Add `?drog` to a card page's address, for example
`/islenskubraut/spjald/dyr?drog`, to see the drafts then.

**While the drafts are live, every language shows, and an unread one says so.** Siggi ruled on
2026-12-24 that machine-drafted glosses show at once, since a word in their own language helps a
newcomer most in the first weeks and nobody on the project reads most of the languages. Each such
file carries `machineNote`, its own words for "machine translation, not yet checked", and the card
page shows that under the picker when the language is picked, followed by the same in Icelandic
for a teacher: `(Vélþýðing sem enginn hefur lesið yfir.)` The build refuses a file with glosses
that is neither approved nor marked.

## The file

One file per language, named by its code (`pl.yaml`, `uk.yaml`, `ar.yaml`):

    name: Polski                # the language's name in itself
    dir: ltr                    # rtl for Arabic, Farsi, Kurdish (Sorani)
    approved: false
    approvedBy: null            # who checked it, when approved
    machineNote: Tłumaczenie maszynowe, jeszcze niesprawdzone
    dictionary: https://polska.arnastofnun.is/pl/leit/{word}
    words:
      feldur: futro
      hátt: głośno
    categories:                 # a chip that means something else on one card
      stadir:
        hátt: wysokie
    questions:                  # a chip that means two things on one card
      farartaeki:
        Útlit:                  # a question's label, or its box: hvar, hver, hvenaer, notagildi
          hátt: wysokie

- **`words`:** a gloss per chip, as the chip is printed.
- **`categories`:** a gloss for one card only, for a chip that means something else there.
  `hátt` is loud on Dýr, and tall on Staðir.
- **`questions`:** a gloss under one question of a card, for a chip that means two things on the
  same card. On Farartæki `hátt` is loud under Hljóð and tall under Útlit; on Matur `sterkt` answers
  the taste question (`mocne`) and the smell one (`mocno`). A question is named by its label, or by
  its box's kind. The question's gloss is read first, then the card's, then the shared one.
- **`dictionary`:** optional. An address with `{word}` where the Icelandic word goes. Each chip then
  gets a link to look it up. A chip of several words is looked up by its last word, which the
  dictionary finds under its headword (`feld` under `feldur`).

- **`machineNote`:** the language's own words for "machine translation, not yet checked". A file
  with glosses needs it until a speaker approves the file; the page stops showing it then, so it
  may stay in the file.

**To approve a language,** a speaker reads every word and you set `approved: true` and `approvedBy`
to their name. The build then fails until every A1 chip has a gloss: the research's "A1 first".
A speaker who writes a file from nothing approves it the same way, so it never needs the note.

**A dictionary alone is enough.** A language with a dictionary and no `words` gives each chip its
link and nothing else. That suits Polish, where Árnastofnun's Icelandic–Polish dictionary has every
chip, written and checked by its editors.

## Polish

`pl.yaml` has a gloss for every chip at every level: the 103 A1 chips, and since 2026-10-18 the 223
that appear only at A2 and B1, which until then showed the dictionary link alone. **They were
drafted by machine translation (Claude) and no speaker has checked them.** The A2 and B1 drafts were
checked against Árnastofnun's dictionary, entry by entry, by the drafter and a second reviewer.

**A chip added to a card needs a Polish gloss in the same change**, or CI fails
(`glossur.test.ts`): a draft is enough, since the file says a machine wrote it. Write it as the
others are: a neuter adjective for `Það er …` (`mjúkt` → `miękkie`),
an adverb for smell (`mocno`), a verb in the person the question asks for, and an idiomatic phrase
for where and when. The research's rule is that machine translation may draft but never
publish. Two ways forward, in `docs/REVIEW-QUEUE.md` C18:

- a Polish speaker checks the glosses, or
- delete `words` and `categories` and approve the dictionary link alone.

## The students' languages (2026-12-24)

`ar.yaml`, `es.yaml`, `ur.yaml`, `uk.yaml`, `ru.yaml` and `vi.yaml`: Arabic, Spanish, Urdu,
Ukrainian, Russian and Vietnamese, the first languages Siggi named for the group. Each glosses the
152 chips the cards offer at A1, **drafted by machine translation (Claude), read by no speaker**.
A2 and B1 chips have no gloss in them yet, so a chip there shows nothing under it.

**An A1 chip added to a card needs a gloss in all six in the same change**, or CI fails
(`glossur.test.ts`). They follow the Polish file's habits, with these of their own:

- Arabic and Urdu verbs say who acts. Under Manneskja's `Hún/Hann ___.` the gloss gives both
  forms in the card's order (`تعمل/يعمل`), as a `categories` override; elsewhere the masculine.
- Where a word differs between countries the gloss gives the commoner one and the other in
  brackets (`carro (coche)`).
- A word for a person gives both forms where the language has them (`profesora/profesor`,
  `вчителька/вчитель`), as the cards do (`há/hár`).
- A right-to-left gloss is set a little larger on the page than a left-to-right one, since Arabic
  script reads smaller at one size.

Who reads each language is `docs/REVIEW-QUEUE.md` C18.

## Not yet

- **A bilingual word list.** The research's printable version of item 2 waits for an approved
  language.
- **More languages.** Each needs its own speaker in the end. Copy one of the six, and write its
  `machineNote` in the language.
