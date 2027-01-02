# Lab report criteria

What a lab report is read against. These files are the only place the criteria are written. The
grading tool, the checklist a student is handed and the teacher's marking view all read them, so
they cannot drift apart.

```
content/lab-reports/
├── skyrsla.yaml            the report standard: every lab's report is read against it
└── tilraunir/
    ├── orka.yaml           one sheet per lab: what that lab adds to the standard
    ├── hradi.yaml
    ├── oxun-afoxun.yaml
    ├── jafnvaegi.yaml
    ├── hlutleysing-syru.yaml
    └── titrun-ediksyru.yaml
```

After any edit:

```bash
pnpm lab-reports:build            # check the files and regenerate what the tool reads
pnpm lab-reports:gatlisti orka    # print one lab's checklist, to read what you changed
```

`pnpm lab-reports:build` refuses a file it cannot read as intended and says where. CI runs it with
`--check`, so an edit that was not regenerated fails there instead of reaching students.

## How a report is marked

The school marks a report on the sheet _Skýrslur fyrirgjöf_: twelve rows, each with named levels
(`Lítið`, `Töluvert`, `Fullnægjandi`), 100 points in all. A teacher picks a level for each row.

The tool does not give points. For each criterion it says **met**, **partly** or **missing**, quotes
the report, and writes one sentence to the student. Code then counts the criteria a row rests on
and **suggests** one of that row's own levels. The teacher sets the level; the suggestion is only
where they start.

So there are no points on a criterion, and nothing to keep in balance when one is added.

Three things are checked in code and not left to the model (`server/src/lab-reports/`):

- **Every passage it quotes is looked for in the report.** If the passage is not there, the
  criterion is **unmarked**: the student is told the tool could not say, and the teacher sees what
  the model claimed. A number in a quoted passage must stand in the report as quoted.
- **A sentence to the student never carries the answer.** One that holds a number or an equation
  side from `kennari.vidmid` is withheld. So write the accepted values there with their numbers,
  as the sheets do.
- **A student never gets a level, a point or a line of `kennari.vidmid`.** Who is a teacher is
  decided on the server.

## The standard: `skyrsla.yaml`

Three parts.

**`kaflar`** are the report's chapters, from _Leiðbeiningar fyrir skýrslugerð í efnafræði_. Each
has `atridi`, its rules:

| Key                      | Meaning                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `id`                     | A name for the rule, lower-case with hyphens. Rows and lab sheets refer to it                  |
| `texti`                  | The rule, as a student reads it on the checklist                                               |
| `skyring`                | Optional. A line of explanation printed under the rule                                         |
| `ur_tilraun: lidir`      | The lab sheet lists the parts (which concepts, which calculations). Each part is judged alone  |
| `ur_tilraun: vidmid`     | The lab sheet gives a list to compare with (the tools and substances). The rule is judged once |
| `metur: kennari`         | Only a teacher can judge it (own words, sources, understanding). The tool leaves it alone      |
| `adeins_endurgjof: true` | The tool judges it and tells the student, but no row of the marking sheet rests on it          |

**`skil`** are the three hand-ins and the chapters each holds: the draft of the theory chapter, the
draft of the results chapter, and the whole report.

**`fyrirgjof`** are the marking sheet's twelve rows, with the sheet's own names, levels and points:

| Key               | Meaning                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `skil`            | The hand-in the row is set at                                                              |
| `byggir_a`        | What the row rests on: a chapter (`tilgangur`) or one rule (`heild/undirskrift`)           |
| `midad_vid`       | For the two `Lagfæra` rows: the draft the final report is read beside                      |
| `kennari: true`   | A row only the teacher sets (`Skila lokaskýrslu`, which is the Turnitin hand-in)           |
| `threp`           | The levels, lowest first: `heiti`, `stig`, and for some a `lagmark`                        |
| `threp[].lagmark` | The share of the row's criteria a report must meet for that level to be suggested (0 to 1) |

### How a level is suggested

A met criterion counts 1, a partly met one ½, a missing one 0. The share is their sum over the
number of criteria the row rests on.

- Share 0: the lowest level.
- Otherwise the highest level whose `lagmark` the share reaches. `lagmark: 0.5` is at least half,
  `lagmark: 1` is every criterion met.
- A level with no `lagmark` is suggested as soon as anything is met.

An **unmarked** criterion counts 0. Where the row would reach a higher level if every unmarked
one turned out met, the teacher is shown that level too, as the most the row can be.

The two `Lagfæra` rows count only the criteria that were **not** met in the draft. One that is met
now counts 1. One that was missing and is partly met now counts ½. One that stands where it stood
counts 0. If the draft had nothing to fix, the top level is suggested. The draft is read again
beside the final report, since nothing is stored; without the draft's file nothing is suggested
for these two rows.

To move a line, change a `lagmark`. To change what a row rests on, change its `byggir_a`. The build
refuses rows whose top levels no longer add up to 100.

## A lab sheet: `tilraunir/<id>.yaml`

About forty lines. The file name is the lab's `id`.

```yaml
id: orka
ar: 2 # the year
afangi: EFNA2EH05
numer: 1 # the lab's number in the course
heiti: Orka í efnahvörfum
vinnusedill: Tilraun 1, Orka í efnahvörfum (ΔH) # how a report should cite the worksheet

fraedikafli: # a chapter id from skyrsla.yaml
  hugtok: # a rule of that chapter that says ur_tilraun
    - mólarleysnivarmi
    - varmi (q) og eðlisvarmi
  jofnur:
    - q = Cs · m · ΔT

lokaord:
  atridi: # the lab's own rules for a chapter, beside the standard's
    - Rætt er um handhitapokann, efnahvarfið í honum og ΔH þess.

kennari:
  vidmid: # for the teacher and the tool only; never shown to a student
    - Viðurkenndur mólarleysnivarmi er −44,27 kJ/mól fyrir NaOH.
```

- Under a chapter, a key is a rule of the standard that says `ur_tilraun`. Any other key is refused,
  so a misspelt one cannot be dropped in silence.
- `atridi` under a chapter adds rules for this lab only. It is allowed only where a row of the
  marking sheet rests on the whole chapter, so that an added rule is counted: today every chapter
  but `framkvaemd` and `heild`.
- `kennari.vidmid` holds accepted values, common slips and rulings. The tool reads it when it
  judges. It is left out of the students' checklist and of everything the student's page receives.
- Use the worksheet's own words. If the worksheet says `nýtni`, so does the sheet. This binds the
  sheet and not the student: the tool is told that another accepted term, another order or another
  correct calculation meets a line just as well.
- An entry may carry a line of explanation: write `- texti: …` with `skyring: …` under it.

### Adding a lab

1. Copy the sheet of a lab from the same course to `tilraunir/<id>.yaml` and rewrite it from the
   new lab's worksheet.
2. `pnpm lab-reports:build`, and fix what it reports.
3. `pnpm lab-reports:gatlisti <id> --kennari`, and read the result as a student would.

Nothing else has to be registered. At the next build the lab stands on the page of its year
(`ar` in the sheet), where a student sees its checklist before handing anything in.

## The checklist

```bash
pnpm lab-reports:gatlisti                           # the labs and the hand-ins
pnpm lab-reports:gatlisti orka                      # the whole report, for a student
pnpm lab-reports:gatlisti orka --skil drog-fraedikafla
pnpm lab-reports:gatlisti orka --kennari            # with the rows, their levels and the reference
```

It prints Markdown, which pastes into a document as a list with boxes.

## What the tool never judges

- Whether the report is the student's own work, whether sources are retold and cited, and whether
  the student understands what is written. The guidelines settle these by an oral explanation;
  they are `metur: kennari`.
- Whether the report was handed in through Turnitin (`kennari: true`).
- Whether a table or a graph would have helped. The guidelines say it does not always apply, so
  there is no rule for it.

## What must not go in these files

No student's name, report or mark. A real report is personal data and does not belong in the
repository, not as an example and not as a test.
