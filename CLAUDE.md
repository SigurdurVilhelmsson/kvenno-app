# CLAUDE.md - kvenno.app Unified Monorepo

## Project Overview

**kvenno.app** ("Námsvefur Kvennó") is a multi-track education platform for Kvennaskólinn í Reykjavík (a secondary school in Iceland). This monorepo contains the track-selector landing page, chemistry games, lab report grading tool, Íslenskubraut teaching card generator, and shared component library.

**Primary Language:** Icelandic (all UI text must be in Icelandic)

## Architecture

pnpm monorepo with Vite + React + TypeScript + Tailwind CSS.

```
kvenno-app/
├── apps/
│   ├── landing/          # Front page + chemistry page and year pages (React SPA)
│   ├── islenskubraut/    # Icelandic language teaching cards (React SPA, /islenskubraut/)
│   ├── lab-reports/      # Lab report review: what is met and what is missing (React SPA, paused)
│   └── games/            # 43 chemistry games (single-file HTML, except the 3 Three.js ones)
│       ├── 1-ar/         # 12 games for year 1
│       ├── 2-ar/         # 9 games for year 2
│       └── 3-ar/         # 22 games for year 3
├── packages/
│   └── shared/           # Shared components, hooks, utils, types, i18n
├── server/               # Express backend (Claude AI proxy + PDF generation)
├── scripts/              # Build and deploy scripts
├── content/              # Íslenskubraut content and lab-report criteria (YAML) — source of truth, hand-edited
├── docs/                 # KVENNO-STRUCTURE.md and other docs
├── media/                # Favicons and brand assets
└── dist/                 # Build output (gitignored)
```

## URL Structure

```
/                                      # Front page: three chemistry years, seven Íslenskubraut cards
/efnafraedi/                           # Chemistry page: each year and every game by name
/efnafraedi/{1-ar,2-ar,3-ar}/          # Year page: the year's games as picture tiles
/efnafraedi/nidurstodur                # Mínar niðurstöður: this browser's results, to show or print
/efnafraedi/{val,f-bekkir}/            # On their way — linked from nowhere
/efnafraedi/{1-ar,2-ar,3-ar}/games/    # The same year page — the address the games link back to
/efnafraedi/{year}/games/*.html        # Chemistry games
/efnafraedi/{year}/lab-reports/        # Lab reports SPA (2-ar, 3-ar)
/islenskubraut/                        # Íslenskubraut SPA (category grid)
/islenskubraut/spjald/:flokkur         # Teaching card detail page
/islenskubraut/smidur/:flokkur         # Sentence builder (A1), linked from the card once confirmed
/islenskubraut/smidur                  # Every builder, drafts included, for teachers — linked from nowhere
/islenskubraut/yfirferd                # Teachers' review of every draft, with notes to send back — no student page links here
/islenskubraut/yfirferd/hljod          # Every recording to mark right or wrong — linked only from the review page
/auth/callback                         # MSAL redirect target — serves the 2-ar lab-reports build
```

Legacy URLs (`/1-ar`, `/2-ar`, etc.) redirect to `/efnafraedi/...` via nginx.

## Key Commands

```bash
pnpm install              # Install all dependencies
pnpm build                # Build everything: static site → dist/, backend → server/dist/
pnpm dev:landing          # Dev server for landing page
pnpm dev:islenskubraut    # Dev server for íslenskubraut
pnpm dev:lab-reports      # Dev server for lab reports
pnpm dev:games            # Dev servers for all games
pnpm build:games          # Build only games
pnpm build:landing        # Build only landing
pnpm build:islenskubraut  # Build only íslenskubraut
pnpm islenskubraut:build  # Regenerate the Íslenskubraut TS from content/islenskubraut/*.yaml
                          #   — add --check to fail instead of rewrite (CI)
pnpm islenskubraut:export # Write an .xlsx of the content for a reviewer (--out <file>)
pnpm islenskubraut:import # Read a reviewed .xlsx back into the YAML (--dry-run, --force)
pnpm islenskubraut:bin    # Check every content word against BÍN (--fetch to look up new ones,
                          #   and the sentence builder's inflection tables)
pnpm islenskubraut:smidur # Print every sentence the sentence builder's tags make, for review
pnpm islenskubraut:myndir # Check the A1 pictograms (--fetch to search ARASAAC and download)
pnpm islenskubraut:tenglar # List the card pages' links out (--online to check each address answers)
pnpm islenskubraut:hljod  # Check the recordings, write their review page (--jobs, --record: see hljod/README.md)
pnpm islenskubraut:yfirferd <files> # Read the review files teachers send back (--apply adds their
                          #   verdicts to the record as a new file in hljod/mat/, writes true, false
                          #   or rangt in hljod.yaml from the whole record and runs islenskubraut:build;
                          #   --urskurdur "Nafn" makes Nafn's verdicts rule, --afturkalla stops it;
                          #   with no files after a git merge, it works the values out again and
                          #   resolves a conflict in hljod.yaml or stada.json: see hljod/README.md)
pnpm islenskubraut:spjold # Render the 21 teaching-card PDFs, word lists, talk-to-write and can-do sheets
                          #   and the 18 guessing games into apps/islenskubraut/public/spjold/ (runs before the app's dev
                          #   and build; fails on a card that is not 3 pages, a game or can-do sheet that is
                          #   not 2, or a word list or talk-to-write sheet that is not 1), and A1 picture
                          #   cards for a category with enough approved pictures (an A1 word list with
                          #   pictures may be 2 pages)
pnpm lab-reports:build    # Regenerate the lab-report criteria from content/lab-reports/*.yaml
                          #   — add --check to fail instead of rewrite (CI, and `pnpm build`)
pnpm lab-reports:gatlisti <tilraun> # Print one lab's checklist as Markdown (--skil <id> for one
                          #   hand-in, --kennari to add the rows, their levels and the reference)
pnpm build:lab-reports    # Type-check + build in place (apps/lab-reports/dist, base /lab-reports/)
                          #   — NOT the deployable output; `pnpm build` emits the 2-ar and 3-ar copies
pnpm type-check           # TypeScript check across all packages, and e2e/ (its own tsconfig)
pnpm lint                 # ESLint check
pnpm test                 # Run tests
pnpm test:e2e             # Playwright E2E (incl. the Three.js lazy-load guard)
pnpm check-all            # type-check + lint + format:check — all three pass (2026-09-19).
                          #   The long-standing format:check backlog is cleared; keep it that way
                          #   by running `pnpm format` before committing.
./scripts/deploy.sh       # Get the newest main, install, build and deploy to production
./scripts/traffic.sh      # Fetch the visitor report from the server and open it (--install sets it up)
```

## Design System

**Brand color:** `#f36b22` (kvenno-orange)

All apps use the shared Tailwind preset from `packages/shared/styles/tailwind-preset.ts`:

- `kvenno-orange`: `#f36b22` (primary), `#d95a1a` (dark), `#ff8c4d` (light)
- System font stack, on purpose: `theme.css` and `game-base.css` name `system-ui`. Only Íslenskubraut
  shows DM Sans and Plus Jakarta Sans, bundled from `@fontsource` and named in its own `index.css`.
  No remote stylesheet import, which the CSP refuses (`system-font.test.ts`)
- Card border-radius: 12px, button border-radius: 8px

## Shared Components

`packages/shared/` provides site-wide components:

- **Header** - Accepts `title` (default: "Námsvefur Kvennó"), `authSlot`, and `onInfoClick` (renders the "Upplýsingar" button only when provided). Also accepts `variant` (`'default' | 'game'`), `activeTrack`, `backHref`, `backLabel`, `gameTitle`, and `onBack` — game variant only: the back control becomes a button that calls it instead of a link to `backHref`, so a level screen can carry the same header as its menu and return to it (`2-ar/lewis-structures` does, 2026-10-01). Name the level on the page, not in `gameTitle`, which `game-titles-agree.test.ts` holds to the hub card. **In a game `backHref` is the year's list of games (`/efnafraedi/<year>/games/`) and the link says `Fleiri viðfangsefni`** (2026-12-22), since visitors from a search engine land straight in a game; with `onBack` the default label is `Til baka`. The default variant renders Efnafræði/Íslenskubraut track tabs (`Header.tsx:14-22`); there is **no** "Kennarar" button — it was removed, and `Header.test.tsx:32-36` asserts its absence.
- **MoreGamesLink** - the visible `Fleiri viðfangsefni` link every game menu carries under its Námsleiðin and chapter lines, because the header's link is only an arrow on a phone. `games-link-to-hub.test.ts` holds both links in every game.
- **Breadcrumbs** - "Heim > [Track] > [Section] > [Page]" navigation
- **Footer** - Copyright notice. Accepts optional `department` prop (e.g., "Efnafræðideild") and an optional `subtitle` prop for a second line below the copyright.

Game-specific shared components (gamification chrome stripped from all Y2/Y3 games, April 2026):

- **HintSystem** - Tiered progressive hints
- **FeedbackPanel** - Detailed answer feedback. The "Af hverju?" explanation **opens expanded**
  (Aug 2026); pass `config={{ defaultExpanded: false }}` only where the same text is already visible
  elsewhere on screen. The `misconception` slot renders _outside_ the collapse, so it is the one
  thing a student who reads nothing else still sees — populate it where you can diagnose the
  student's actual answer, and leave it undefined where you cannot
- **InteractiveGraph** - Canvas-based graph with cubic spline interpolation, gradient fills
- **ParticleSimulation** - Physics-based particle visualization with sphere shading, motion trails, speed glow, collision flash
- **AnimatedMolecule** - Ball-and-stick molecular structure renderer
- **DragDropBuilder** - Flexible drag-and-drop interface
- **LineView** (`@shared/components/LineDrawing`, not in the barrel) - an organic molecule as a line
  drawing whose carbons can be pressed, from one line of SMILES: `parseSmiles` and `layoutMolecule` in
  `packages/shared/engine/`. Shared since 2026-12-28 by Lífræn nafnagift and VSEPR-rúmfræði; it can
  carry a word on each carbon, draw in the hydrogens and colour σ and π bonds

Design primitives also exported from the barrel, undocumented above: `Card`, `Button`, `Container`,
`Badge`, `PageBackground`, `SkipLink`, `BottomNav`, `ErrorBoundary`, `Presence`/`FadePresence`
(from `./Transition`), `ResponsiveContainer`, `MoleculeViewer` (2D).
`MoleculeViewer3D` is imported from `@shared/components/MoleculeViewer3D`, deliberately not the barrel.

**Phone primitives (vertical-scroll pass, Sept 2026)** — all phone-only by construction, so a
desktop layout cannot change through them. The recipe book is `packages/shared/styles/README.md`;
read it before using any of these. Design: `docs/plans/2026-09-23-vertical-scroll-design.md`.

- **Tailwind variants** in `styles/theme.css`: `phone:` (under 640 px wide **or** at most 500 px
  tall), `phone-land:` (a phone on its side) and `pin:` (portrait phone, only for the pinned forms
  below). Scripts use the same queries as `PHONE_QUERY`, `PHONE_LAND_QUERY`, `PIN_QUERY` from
  `@shared/utils`. Keep the block form of `@custom-variant` — the comma shorthand silently drops
  the second query, and `phone-variant.test.ts` guards it. Removed headings use `phone:sr-only`,
  never `phone:hidden`; `phone:contents` only on a role-less `div`; CSS `order` only on
  non-focusable blocks.
- **Reveal and focus** in `@shared/utils` (`utils/reveal.ts`): `usableArea()` (the visual viewport
  minus the sticky header and any stuck pin — never read `innerHeight`), `revealSpan(bottom, tops)`
  (the most context from `tops` down to `bottom` that fits, else the verdict at the top; `whole`
  also brings up a verdict whose head shows and whose foot is cut off, as `useExploreOnward` asks),
  `revealTop`, `revealInline` (sideways), `focusTarget`, and the hooks `useScreenTop` (screen
  swap), `useItemTop` (Næsta, to `[data-item-start]`) and `useRevealAfterCommit`. Scrolling is
  phone-only unless `{ anyWidth: true }`, which is for a call replacing an old any-width helper, so
  a desktop user keeps the scroll they had. `utils/desktopReveal.ts` holds the five games' old
  desktop triggers (`revealOnDesktop`, `useItemStart`, `useCommitReveal`, …), kept exactly; a new
  game does not use them.
- **`useIsWide()` / `isWide()` / `WIDE_QUERY`** (`utils/reveal.ts`, 2026-11-19) — Tailwind's `lg`
  and not a phone on its side. For a control rendered beside the view it drives on a laptop rather
  than below it, so a 1366×768 or 1440×900 screen shows both without scrolling (PR #205 and the
  laptop pass after it). False in unit tests, so they see the narrow layout: jsdom has
  answered `matchMedia` since 31.1, and `vitest.setup.ts` takes it away before every test file.
- **`useArmedAfter(ms = 400, key)`** (`utils/armed.ts`) wraps every post-commit Næsta so the
  second tap of a double tap cannot skip the feedback. It grades nothing and shows nothing, so it
  is not a timer in the no-timers sense. **`useArmedSince(ms = 400)`** is the same guard started
  by `mark()` instead of on mount: `PracticeActions` uses it so the `Athuga` that comes back where
  `Reyna aftur` stood drops the second tap of a double tap, which would spend the second try.
- **`TaskStrip` / `PinnedActions`** (`components/PinnedTask/`) wrap the game's own target strip
  and action bar and pin them on a portrait phone only while they take at most 28 % of the
  screen; everywhere else they are `display: contents`. Pinning a screen with a text input throws
  in tests. `PinnedActions`' `status` is values only, never a verdict. **Each use is listed with
  its measurement in `PIN_USES` in `e2e/mobile-vertical.spec.ts`** — no measurement, no pin.
- **`PhoneDisclosure`** — a reference table or formula card that starts closed on a phone and has
  no button at all elsewhere. True reference only, never an explore widget or a scaffold; its
  button text is the block's existing heading.
- **`DragDropBuilder compact`** — denser items and zones on a phone; zone labels become sr-only.
  **`AnimatedMolecule fit`** — on a phone, crops the square to what is drawn and boosts label
  text. **`HintSystem startRevealed`** opens tiers on mount without firing callbacks.

**`bg-kvenno-orange-dark` is not a colour.** The theme defines `kvenno-orange` and
`kvenno-orange-50` … `-900`; there is no `-dark`, and Tailwind emits nothing for an unknown colour.
The games carried 76 such hover states, a focus ring and eight text colours until 2026-10-02, when
they became `-600` and `-700`. **Since 2026-12-30 a button with white text is `-600` (`#c04e0e`,
4,8:1) and `-700` on hover**, as the shared `Button` is, since white on the brand orange is 3,0:1; the
faintest text grey is `warm-500`. `readable-contrast.test.ts` holds both. `packages/shared/styles/__tests__/kvenno-orange-tokens.test.ts` fails on any shade
the theme does not define.

**Removed (Aug 2026):** `ParticleCelebration`/`useParticleCelebration`, `AnimatedBackground`, and
`SoundToggle`/`useGameSounds` were deleted from `packages/shared/`. The April 2026 restructure
stripped them from every game, leaving zero importers. Don't reintroduce celebration, animated
background, or sound chrome into games without a pedagogical reason.

**Removed (2026-12-29, Siggi's ruling in the site text review):** the achievements module, which no
game had imported since the April 2026 restructure: `utils/achievements.ts`, `useAchievements`,
`types/achievement.types.ts`, `AchievementsPanel`, `AchievementBadge` and
`AchievementNotificationPopup`, with their tests. Its text held errors and the words `leikur` and
`stig`. Saved progress may still hold an `achievements` list; nothing reads it.

Shared styles (`packages/shared/styles/`):

- **theme.css** - Tailwind v4 `@theme` tokens: colors, typography, shadows, spring easing curves, glassmorphism tokens, 17 animation keyframes (13 exposed as `--animate-*` utility tokens)
- **game-base.css** - Microinteraction utility classes: `game-btn`, `game-card`, `game-glass`, `game-correct`, `game-wrong`, `game-score-popup`, `game-streak-fire`, `game-stagger`

**Note:** Íslenskubraut uses its own header/footer (different design from the shared components).

## Landing Pages

**Rebuilt 2026-12-26** (Siggi: "Suggest changes that make the pages and tiles more interesting and
organized … Keep it "educational" while interesting for 15-18 year olds"). A game is two clicks from
the front page, where it was four, and the tiles are drawn in the games' own shaded style. What each
page holds is in `docs/KVENNO-STRUCTURE.md` sections 5 and 6.

- **`GamesHub.tsx` is the page of a year.** `/efnafraedi/<year>` and `/efnafraedi/<year>/games/` show
  the same page. Keep the second address: every game's `Fleiri viðfangsefni` links to it.
- **Every game has a drawing of its own** in `apps/landing/src/pictures/`, on a 240 by 160 sheet, by
  `docs/drawing-style.md`. The ground's colour is the year's (`GROUNDS`), so a drawing never sets
  one. `games-hub.test.tsx` fails on a game with no drawing.
- **`lab: true` on a game's card** draws the mark `Tilraun`: the game holds the virtual form of a lab
  the class does.
- **The front page's Íslenskubraut cards** are in `apps/landing/src/config/islenskubraut.ts`, since that
  app is built apart. `front-page-cards.test.ts` holds names, order, colours and pictures to its data
  and refuses a picture nobody has approved. A page that shows ARASAAC's pictograms carries its credit,
  the front page too.
- **Nothing that does not work yet gets a tile.** The tiles for planned tools and the paused lab
  reports are gone; one quiet line names what is on its way.

## Build Output (dist/)

```
dist/
├── index.html                         # Front page SPA
├── assets/                            # Landing JS/CSS
├── media/                             # Favicons
├── efnafraedi/
│   ├── index.html                     # Chemistry page (SPA fallback)
│   ├── 1-ar/
│   │   ├── index.html                 # Year 1 page (SPA fallback)
│   │   └── games/*.html               # Self-contained games (~275-400 KB each)
│   ├── 2-ar/
│   │   ├── index.html
│   │   ├── games/...
│   │   └── lab-reports/               # SPA with assets/
│   ├── 3-ar/
│   │   ├── index.html
│   │   ├── games/...
│   │   └── lab-reports/
│   ├── val/index.html
│   └── f-bekkir/index.html
└── islenskubraut/
    ├── index.html                     # Íslenskubraut SPA
    ├── assets/
    └── spjold/spjald-*.pdf            # The 21 teaching cards, rendered at build time
        spjold/ordalisti-*.pdf         # The 21 word lists beside them, one page each (an A1 list
                                       #   with pictures: one or two)
        spjold/myndaspjold-*-A1.pdf    # Picture cards to cut out, for a category whose A1 pictures
                                       #   are approved (all seven since 2026-12-24)
        spjold/giskaleikur-*.pdf       # The 18 guessing games, two pages each (Skólinn has none)
        spjold/texti-*.pdf             # The 21 talk-to-write sheets, one page each
        spjold/egget-*.pdf             # The 21 can-do sheets: student strips, class checklist
    └── hljod/*.mp3                    # The recordings (591 on 2026-12-29), played only once approved
```

Plus `server/dist/` — the compiled Express backend, emitted outside `dist/` by `pnpm build`
(`scripts/build-all.mjs` step 4b). `scripts/deploy.sh` refuses to deploy without it.

## Server API Endpoints

Express backend at `server/` (port 8000):

- `POST /api/lab-reports/assess` — one hand-in of one lab, read against that lab's criteria
- `GET /health` — Health check

`POST /api/process-document`, which turned a Word file into a PDF for the browser to read, was
removed on 2026-12-24 with the old lab-reports page: the endpoint above converts a Word report
itself.

`GET /api/islenskubraut/pdf` was removed on 2026-10-24: the build renders every card to a static
file under `/islenskubraut/spjold/`, and the app has linked to those since 2026-10-11.

**The `POST` endpoint needs a signed-in user, as its predecessors have since 2026-10-24** (`requireLogin` in `server/src/lib/auth.ts`):
the lab-reports app sends its MSAL ID token (`apps/lab-reports/src/utils/authToken.ts`) and the
server verifies it against `AZURE_TENANT_ID` and `AZURE_CLIENT_ID` in `server/.env`, failing closed
(503) while either is unset. Until then anyone sending the site's `Origin` header could use the
Claude key (`docs/REVIEW-QUEUE.md` D4).

**`POST /api/lab-reports/assess` (2026-12-24) replaces `/api/analyze` and `/api/analyze-2ar`, which
are removed.** Those two passed on whatever prompt the browser sent, so a signed-in user could use
the key for anything, and the browser decided who was a teacher. The code is `server/src/lab-reports/`:

- **The request is a form** (`multipart/form-data`): `lab` and `handIn` (ids from
  `content/lab-reports/`), the file `report` (`.docx`, `.odt` or `.pdf`, 10 MB in all, 40 pages),
  `names`, and with the final report an optional earlier draft as `draft-<hand-in id>`. No prompt is accepted: the
  server builds it from the generated criteria (`prompt.ts`). The server takes no JSON body at all.
- **People's names never leave the server** (Siggi, 2026-12-31: "Build the name swap"). `names`
  holds the author's and the partners', as the student typed them. `names.ts` finds them in every
  case form, and `pages.ts` paints a labelled box (`[Höfundur]`, `[Félagi 1]`) over each on a picture
  of the page. **Claude gets those pictures and the labelled text, never the file**, whose
  properties hold the author's name. A kennitala, an email address, a phone number (`identifiers.ts`,
  known by shape in every spelling its tests list; it asks too often rather than too seldom) or a name that is
  left, or a typed name that is not in the report, stops it: `422` with a `check`, nothing sent,
  no try counted. `assess.ts` puts the names back in the answer. A cover with no place on the page
  throws: it fails closed, so keep it so. A name inside a photo is not found. Test with invented
  names only.
- **A refused request gets ordinary JSON with its status. An accepted one gets `200` and lines of
  JSON** (`application/x-ndjson`): `queued` with how many wait before it, `started`, `waiting`
  every 15 s, then `result` or `error`. The model reads at most four reports at once
  (`LAB_REPORTS_AT_ONCE`); forty may wait.
- **The model answers met, partly or missing for each criterion, with a passage and one
  sentence, and nothing else.** `quotes.ts` looks for each passage in the report's text, and a
  verdict whose passage is not there becomes `unmarked`. A number in a passage must stand in the
  report as quoted. `guard.ts` withholds a sentence that carries a number or an equation side
  from the teacher's reference. `suggest.ts` counts the level for each row of the marking sheet,
  in code. **The criteria name the chemistry, not the wording** (Siggi, 2026-12-25): the prompt says
  that other words, another order, another accepted term or another correct calculation meets one
  just as well. A Word or OpenDocument report is converted with LibreOffice, and its text for the quote
  check is also read with pandoc, since LibreOffice's PDF holds no text for Word equations.
- **A student's answer holds no level, point, row or reference** (`forStudent` in `assess.ts`;
  the tests hold it to a list of allowed keys). **Who is a teacher is decided on the server**, from
  `LAB_REPORTS_TEACHERS` in `server/.env` (sign-in names or account object ids); with the list
  empty everyone is a student.
- **Limits are per signed-in user**: 6 reports a minute and 30 a day for a student, 30 and 600 for
  a teacher. Only a request that reaches the model is counted. Before the sign-in is checked an
  address may send 120 a minute.
- **The call** (`model.ts`) uses `@anthropic-ai/sdk`: Claude Opus 5.6 (`LAB_REPORTS_MODEL` names
  another), adaptive thinking, effort `medium` (`LAB_REPORTS_EFFORT`), a reply schema, the
  server-side fallback for a refusal, streamed. Opus 5.6 needs 30-day data retention on the
  Anthropic account. Nothing of a report is stored or logged on the server, and the uploaded
  file's name goes nowhere: it often holds the student's.
- **Nothing here has met a real report**: the tests stand in for the API, so how well the
  passages are found and how the sentences read is first seen after a deploy (`docs/REVIEW-QUEUE.md` C64).

## Game Design Philosophy (April 2026 restructure)

Games follow a **teach-before-test** structure:

1. **Explore** — Interactive discovery (no right/wrong)
2. **Understand** — Guided explanation connecting observation to chemistry
3. **Practice** — Scaffolded problem-solving with method support
4. **Apply** — Independent problems with feedback

**No scoring, timers, or streaks during learning phases.** Hint usage is never penalized.

**Applied to every game on 2026-10-03 (mobile-pass decision 1 (b), PR #85).** No level shows a
running score; each ends `N af M rétt` and the menu shows that per level. A right answer counts
after a retry, except one the game had already printed. A level that cannot end wrong reports
completion instead. Old saved points show `Lokið`. Points live only in the timed Keppnishamur
modes, and each run starts at 0. `apps/games/2-ar/lewis-structures` (commit `a01736c`) is the
template: `levelNCorrect`/`levelNTotal` beside the old fields, and `resultLabel`. A new game
follows it.

Gold standard games: Stilla efnajöfnur (real-time atom counter), IMF Level 3 (real-world scenarios), Redox Level 3 (scaffolded half-reactions), Buffer Level 1 (visual ratio builder).

### Restructure status (April 2026)

**mighty-mixing-puffin plan — all phases completed:**

- Phase 1: Teaching intros added to all games that tested before teaching (Y1-Y3)
- Phase 2: Hint penalties removed from Y1 **code**, DA L2 prediction disabled, DA L3 scoring simplified. **This line used to claim "all", and used to claim Y1 was clean in "code + UI text" — both measured false.** **Finished 2026-08-26 across all four stragglers**, so no game now charges for a hint: `1-ar/dimensional-analysis` (two phantom strings), `3-ar/gas-law-challenge` (a phantom string, never rendered), `2-ar/hess-law` (a **real** penalty, 20 unaided against 10, now a flat 20), and `3-ar/ph-titration` — where the recorded claim that all three levels "apply a multiplier" held for **Level 1 only**: L2 and L3 awarded a flat 100 and 20 while _displaying_ "(50 stig)" and "(10 stig)", so they were phantom. L1's was real, via the shared `HintSystem` tier multiplier (1.0/0.8/0.6/0.4/0.4), and is now a flat 100. Each of the four carries a test that fails if the penalty returns. **"No game now charges" was false again:** the 2026-09-23 mobile pass found `2-ar/lewis-structures` (L1 via the `HintSystem` multiplier, L3 15 → 8, silently) and `3-ar/buffer-recipe-creator` (all three levels) still charging. Lewis was fixed 2026-09-30 — flat counts, no running score, guarded by its `hint-cost.test.tsx`; buffer followed on 2026-10-03 (decision 2 (b), PR #85), guarded by its own `hint-cost.test.tsx`, so no game now charges for a hint
- Phase 3-4: Real-world "Af hverju?" context cards + curriculum chain positions added to all 20 games
- Phase 5a: Stilla efnajöfnur reload fix + L3 hints, Nafnakerfid L3 explanations
- Phase 5b: Lewis Structures L2 interactive SVG drawing canvas, VSEPR L2 constrained prediction + L3 hybridization diagram, pH Titration L2 equivalence point marking, Lausnir L1 static beaker

Plan file: `mighty-mixing-puffin.md` — the April 2026 restructure, phases 1 through 5b. **Lost; see below.**

> **This file is lost. The summary above is the entire surviving record of this work.** Searched
> exhaustively 2026-08-27, after 2026-08-26 had already found it missing from this checkout. It is
> absent from `git log --all` and from every remote branch; from the file trees of all seven active
> GitHub repos; from this machine, from the Windows profile beside it, and from the production
> server; and `~/.claude/plans/`, the directory this file used to cite, does not exist on any of
> them. All 48 hits across the Claude session transcripts and file-history are _references to the
> path_ — never the content. No session on any machine here ever read or wrote it.
>
> Both plan names are cloud-session names, so the one place left to look is Siggi's own session
> history on claude.ai; nobody else can reach it. **The earlier instruction to "commit it into
> `docs/plans/` from the machine that has it" is retired — no such machine exists.** Do not cite
> this file as a source. When you learn something about this work, extend the summary above; that
> is now the primary record, not a stand-in for one.

**logical-wandering-llama iterative review cycle:**

- **Y1 (7 games):** Iterations 1-4 complete (Apr 2026). Tracker: `apps/games/1-ar/REVIEW_TRACKER.md`.
- **Y2 (8 games):** Iterations 1-5 complete (Apr 2026). Zero FAIL ratings at iter 5. Tracker: `apps/games/2-ar/REVIEW_TRACKER.md`.
- **Y3 (5 games):** Iterations 1-4 complete + cross-iter design work (Apr 2026). Gas Law P3 restructured into 3 curriculum-ordered levels. Tracker: `apps/games/3-ar/REVIEW_TRACKER.md`.

**Shared-component accessibility additions (Apr 2026):**

- `@shared/components/MoleculeViewer3D` is keyboard-accessible: arrow keys rotate (±5°), `+`/`−` zoom, `R` resets. The outer `<div>` is focusable with `role="application"` and an Icelandic aria-label. Used by VSEPR, IMF, Lewis.
- `@shared/components/DragDropBuilder` supports touch drag-and-drop: `onTouchMove` previews the zone under the finger via `document.elementFromPoint`, `onTouchEnd` commits through the same pipeline as mouse drops. Used by Organic Nomenclature (Y2 L2) and Dimensional Analysis (Y1 L2).

**Deferred-work pass (Apr 2026, commit `6e26c0c`):** shipped 4 of 8 items.

- ✅ Gas Law `App.tsx` extraction — 1022 → 279 lines; new `MenuScreen`/`GameScreen`/`FeedbackScreen` under `apps/games/3-ar/gas-law-challenge/src/components/`
- ✅ pH Titration `TitrationCurve` responsive — ResizeObserver in `TitrationCurve.tsx`, shrinks to container width
- ✅ Organic L2 branched molecules — 3 new entries (2-metýlprópan, 2-metýlbútan, 3-metýlpentan) with explicit positions via extended `organicConverter.ts`; drag-drop auto-disables when branched
- ✅ Buffer L2/L3 `BufferCapacityVisualization` — wired into completion explanation screens in both levels
  (merged with the two flasks into one panel, `BufferTest`, 2026-12-27)

**Three.js code-split (Aug 2026):** VSEPR, Lewis, and IMF now load ~380–400 KB up front instead
of ~2.9 MB. See the drei follow-up below for the deferred payload's final size.

Two causes, both needed fixing — the earlier diagnosis blamed only the second:

1. `packages/shared/components/MoleculeViewer3D/index.ts` statically re-exported the eager
   `MoleculeViewer3D` from the same barrel games import `MoleculeViewer3DLazy` from. That static
   edge put Three.js in the entry chunk and silently defeated the lazy boundary (Rollup's only
   signal was an `INEFFECTIVE_DYNAMIC_IMPORT` warning). Removing it is what actually splits the bundle.
2. `vite-plugin-singlefile` re-inlines dynamic chunks, so step 1 buys nothing while it is on.
   `createGameViteConfig` now takes `singleFile` (default `true`); those three games pass `false`.

Consequences: the three games are no longer single portable files — each is `{game}.html` plus
`assets/{game}/`, which holds the entry `{game}-[hash].js`, the stylesheet `{game}-[hash].css`
and the deferred chunks; copying only the HTML ships a game that cannot boot. **Since 2026-10-02 the
entry and stylesheet are hashed.** Until then they sat beside the HTML as a fixed `{game}.js` and
`{game}.css`, and nginx's `.js`/`.css` location caches every such file for a year as immutable
(`server/nginx-site.conf`), so a redeploy could serve a returning visitor a year-old entry bundle.
The game HTML is not year-cached, so it names the current files. Single-file games are unchanged:
their entry and stylesheet are inlined and the names never reach the server. `scripts/build-games.mjs` clears `assets/<game>/` before each build, since
`emptyOutDir: false` would otherwise accumulate stale hashed chunks.
`e2e/threejs-lazy-loading.spec.ts` guards the boundary — verified to fail when cause 1 is reintroduced.
**A third cause, found 2026-10-25: the bundler's own chunking.** Rolldown places modules the entry
shares with the deferred viewer wherever it likes, and a change that only removed drei's `<Html>`
from the viewer folded React into the Three.js chunk, so Lewis loaded Three.js on every page open.
`createGameViteConfig` now gives React (`react`, `react-dom`, `scheduler`) a `codeSplitting` group of
its own in split games, which also makes Rolldown emit a separate `rolldown-runtime` chunk.
`scripts/check-lazy-3d.mjs` runs inside `pnpm build` and fails it if any chunk a first page load
fetches holds Three.js, printing every game's chunks and what it fetches, so CI's Build job catches
this in a minute rather than the E2E job in thirty.

**drei barrel follow-up (Aug 2026):** deferred payload halved again, 2601 KB → 1004 KB per game.

The cause was not the `import { OrbitControls, Text, Html } from '@react-three/drei'` in
`MoleculeViewer3D.tsx` — that import is fine and tree-shakes correctly. It was
`MoleculeViewer3DLazy`'s dependency probe doing `await import('@react-three/drei')`, which pulled
the whole barrel (1.6 MB, incl. `hls.js` and `@mediapipe/tasks-vision`) into the graph purely to
test that it resolved. Removing that one line is the entire saving.

Deep drei imports were measured as an alternative and are **not needed** — byte-identical result.
Avoid them: drei ships no `exports` map, so paths like `web/Html` vs `core/Html` are unguaranteed
across upgrades.

The probe itself was kept (it costs ~13 KB). Without it a failed chunk leaves the Suspense fallback
spinning silently: `React.lazy` rejections don't reach Suspense, and the games' only `ErrorBoundary`
wraps the whole `App`, so an uncaught throw blanks the entire game instead of one panel. Its
messages are now Icelandic — note `Sæki`, not `Hleð`, since `hleðsla` means electric charge here.
**A browser that refuses WebGL 2 is the other way the view fails** (found 2026-10-25, Firefox on
CI): Three.js throws while rendering, so the probe cannot see it. `MoleculeViewer3DLazy` wraps the
viewer in its own `ErrorBoundary` with a panel message, and `molecule-viewer-3d-error.test.tsx`
holds it. Playwright's Firefox forces WebGL on (`webgl.force-enabled`), since the runner sometimes
blocks it, and on runs where it has no GL driver at all the lazy-load test accepts that panel, in
Firefox only and only after the browser logged that it could not create a WebGL context.
**The loading text is not drei `<Html>` since 2026-10-25.** `<Html>` renders through a React root
of its own, and when the scene stopped suspending drei removed that root's node before unmounting
it, so every first 3D view threw "removeChild … not a child of this node" (found on the live site).
`LoadingFallback` is now an ordinary overlay in the viewer's wrapper, shown while `aria-busy` is
true, and the canvas's own Suspense fallback is `null`. `molecule-viewer-3d-loading.test.tsx`
fails if `<Html>` comes back.

**3D labels fixed (Oct 2026) — the 3D view could not load under the CSP in `nginx-site.conf`.** The atom
labels are drei `<Text>`, which is troika-three-text, and it failed twice over
(`docs/REVIEW-QUEUE.md` C5):

1. With no `font` it fetched per-character font data from `cdn.jsdelivr.net`, and `<Text>`
   suspends until that answers. The game-HTML CSP in `server/nginx-site.conf` says
   `connect-src 'self'`, so wherever that config is live it never answered for anyone — not only on
   networks that block the CDN. (`deploy.sh` does not install that file. Production serves it:
   checked 2026-10-18, the live header matches `nginx-site.conf` exactly.)
2. It built glyphs in a Web Worker that loads its code with `importScripts(blob:…)`, which the same
   CSP's `script-src` refuses. A bundled font alone does not fix the view; this is the second half.

The fix is in `MoleculeViewer3D.tsx`: a bundled Roboto Bold woff (Latin subset, OFL, 21 KB, beside
the component in `fonts/`) passed as `font`, and `configureTextBuilder({ useWorker: false })`. No
CSP change was needed. The font is emitted under `assets/{game}/` with a hash, referenced only from
the deferred viewer chunk, so it costs nothing until a 3D view opens. Non-CSS assets go there
because `createGameViteConfig`'s `assetFileNames` sends them there, beside the hashed entry and
stylesheet.

**The other 3D tests could not see this**: they waited for a `<canvas>`, which appears at once, with
the loading text showing for good. The viewer now sets `aria-busy` until its scene has
mounted, and `e2e/threejs-labels.spec.ts` waits for that, serving the CSP lifted from
`nginx-site.conf` and refusing every off-site request. It fails against no fix and against each
half of the fix alone. **Wait on `aria-busy`, not on the canvas,** in any new 3D test.

**The viewer's troika-three-text must be the copy drei loads** (found 2026-12-23, Dependabot PR
#213). `configureTextBuilder` sets the copy of the module it is called on, and drei's `<Text>`
draws with drei's own dependency. A grouped update moved `packages/shared` to 0.54.0 while drei
10.7.9 asks for `^0.52.4`; pnpm installed both, the worker came back and the 3D view stopped
loading under the CSP. So `troika-three-text` in `packages/shared/package.json` follows drei's
version by hand, `.github/dependabot.yml` ignores it, and
`packages/shared/components/__tests__/one-troika.test.ts` fails when the lockfile holds two.

Remaining deferred (all need a decision, not code):

- **The language switcher — SETTLED 2026-12-24, Siggi's ruling: "Remove it: Icelandic only".**
  Every game is in Icelandic only. The switcher and the English and Polish text went from the last
  nine games (PRs 280, 284 and 285), and the shared parts with them once nothing imported them:
  `LanguageSwitcher`, the hooks `useGameI18n` and `useI18n`, and `is.json`, `en.json` and `pl.json`
  beside `ordabok.md`, which no build copied and no address served. Write a game's Icelandic where
  it is shown. `packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts` holds every game,
  read from disk, to it (its `STRIPPED` is now all of them): no switcher, no translation hook, no
  `src/i18n.ts`, a page that declares `lang="is"`, and nothing that reads the saved choice. **A
  browser may still hold `kvenno-language` set to `en` or `pl`; nothing reads it**, and each of the
  nine games has an `icelandic-only.test.tsx` that plays it with each value saved.
  `game-titles-agree.test.ts` fails on a `gameTitle` passed as anything but a string. This closes
  the Hess Polish sign-off too. History: all 20 games with translation wiring rendered a switcher
  until 2026-09-19, when the eight that routed nothing through `t()` were stripped, and the three
  title-only games followed on 2026-10-02 (decisions item 4); `docs/i18n-coverage.md` has the
  counts as they stood. Notes below that speak of a game's `t()`, its `pl` block or its switcher
  are from before.
- **Kinetics/Redox problem order shuffle** — deliberately skipped (exam-style stability). **Do not generalise this to other games:** several ship an unshuffled array where the answer is positionally predictable, which is a different problem. See `docs/README.md`.
- **Level 4, and whether levels are gated — SETTLED 2026-08-29, Siggi's ruling: levels are not gated, and there is no Level 4.** The dead gating vocabulary was stripped the same day: 93 strings across 16 files — 84 `locked:` in 14 game `i18n.ts` files (2 levels × 3 languages each), 6 `completeLevel1First`/`completeLevel2First` in `1-ar/nafnakerfid`, and 3 `common.locked` in `packages/shared/hooks/useGameI18n.ts`, which no prior note mentioned. Zero consumers before removal, verified. **The earlier note said the keys sat under `menu.levels.*.locked`; they were at top-level `levels.*.locked`** — grep `locked:` rather than a path if this ever recurs. Level-4 material from the old repo becomes **Apply-phase** content, not a fourth level. **Not covered by this ruling and deliberately left:** `3-ar/equilibrium-shifter/src/App.tsx:419-421` gates _Keppnishamur_, a timed and scored challenge mode, behind 5 completed problems. That is a mode gate, not a level gate, and it is live rather than dead. **Ruled separately: it stays (2026-09-19), and counts right Lærdómshamur answers (2026-10-23, decision 101 (a)).** **The practice mode is `Æfingahamur` since 2026-12-23** (Siggi: one name for it in every Year 3 game, `docs/REVIEW-QUEUE.md` C27); notes that say `Lærdómshamur` are from before.

Plan file: `logical-wandering-llama.md` — the Y1/Y2/Y3 iterative review cycle. **Lost; see below.**

> **This file is lost, exactly as `mighty-mixing-puffin.md` is** — see the search record under the
> April 2026 restructure above (2026-08-27: absent from git, from GitHub, from every machine here,
> and from `~/.claude/plans/`, which does not exist). The summary above is the entire surviving
> record of the review cycle. Do not cite this file as a source; extend the summary instead.

### Game inventory

**Year 1:** dimensional-analysis, lotukerfid, nafnakerfid, molmassi, reynsluformulur, stilla-efnajofnur, utfellingarhvorf, takmarkandi, lausnir, einingakedjan, upprifjun-mol, upprifjun-efni
**Year 2:** hess-law, kinetics, lewis-structures, vsepr-geometry, intermolecular-forces, organic-nomenclature, redox-reactions, rafeindabygging, upprifjun-orka
**Year 3:** ph-titration, gas-law-challenge, jafnvaegisfasti, equilibrium-shifter, syrufastinn, thermodynamics-predictor, buffer-recipe-creator, leysnijafnvaegi, upprifjun-jafnvaegi, and for the elective EFNA3RL05 lotubundnir-eiginleikar, galvaniker, rafgreining, kjarnahvorf, helmingunartimi, kjarnorka; and for the elective EFNA3LÍ05 lifraen-efnahvorf, hendni, sykrur, fituefni, protein; and the electives' reviews upprifjun-rafefni, upprifjun-lifraen

**2027-01-01, Siggi's answers to the morning list** (`docs/REVIEW-QUEUE.md` C116): `equilibrium-shifter`
is now `Hliðrun jafnvægis` (was Jafnvægisstjóri) and `thermodynamics-predictor` `Gibbs-orka` (was
Varmafræði spámaður); folders and addresses are unchanged. `3-ar/galvaniker` has a part on batteries
and fuel cells, `3-ar/helmingunartimi` one on radiation dose, and `1-ar/dimensional-analysis` is
shorter, on the units of the course. Notes below that give its counts, or a game its old name, are from before.

**Two of them are mixed reviews (2026-12-30), one for each spring course:** `1-ar/upprifjun-mol`
(EFNA2MH03) and `2-ar/upprifjun-orka` (EFNA2EH05), each with a set for the practice exam and one for
the final. `ReviewSection` in `packages/shared/components/Sections/` asks one item of every topic in a
new order and links what was missed to the section that practises it. A review stands last on the
hub and is no step of the `Námsleiðin` line; the two `chain-string.test.ts` hold that. The class's tests
set the kinds of task only: no question or number is copied from them.
Since 2027-01-01 the two electives have one each, `3-ar/upprifjun-rafefni` (EFNA3RL05, a set for each of its
three chapter tests) and `3-ar/upprifjun-lifraen` (EFNA3LÍ05, two sets). `Leystu á blaði` stands in all
eleven elective games too. `useSections` takes that screen as its fourth argument.
**The two autumn courses got the same on 2027-01-01** (`docs/REVIEW-QUEUE.md` C118): the reviews
`1-ar/upprifjun-efni` (EFNA2AT02, three sets) and `3-ar/upprifjun-jafnvaegi` (EFNA3JL05, two), `Leystu á blaði` in
every game (`2-ar/rafeindabygging` has its own set at `?ar=1`), and six practices for what the tests ask: three
in `1-ar/nafnakerfid`, two in `3-ar/syrufastinn`, one in `3-ar/leysnijafnvaegi`.

### Curriculum chains

```
Y1: Einingagreining → Lotukerfið → Nafnakerfið → Stilla efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni → Útfellingarhvörf → Lausnir → Einingakeðjan
Y2: Lögmál Hess → Lífræn nafnagift → Hvarfhraði → Rafeindabygging → Oxun og afoxun → Lewis-myndir → VSEPR → Millisameindakraftar
Y3: Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis → Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → Gibbs-orka
EFNA3RL05: Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun → Galvaníker → Rafgreining → Kjarnahvörf → Helmingunartími → Kjarnorka
EFNA3LÍ05: Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf → Hendni → Sykrur → Fituefni → Prótein
```

**All three years run in the order the courses teach in, not the book's (2026-12-22).** Siggi ruled
that the first-year courses keep their order when the Icelandic book replaces Brown, so the hub and
every `Námsleiðin` line follow the course plans: EFNA2AT02 in the autumn (the first three Y1 games)
and EFNA2MH03 in the spring, which opens on balancing equations, EFNA2EH05 for Y2, and EFNA3JL05
for Y3, where buffers come before titration and thermodynamics last. The ruling was for year 1;
years 2 and 3 follow their plans on the same reasoning (`docs/REVIEW-QUEUE.md` C32). The chapter
each menu cites is still the Icelandic book's, so the numbers under the lines do not run in order.
The Y1 hub shows its games under the two course names. Each year's `chain-string.test.ts` also
holds the line to the hub's card order; the Y3 one maps the three nodes whose label is not the
card's title. Notes below that place a game "between" two others in a chain describe the book's
order at the time they were written.

**The third-year elective EFNA3RL05 has a line of its own (2026-12-28).** Siggi chose "All, in course
order" for its new games: Lotubundnir eiginleikar, then a section on whole redox equations in
`2-ar/redox-reactions`, Galvaníker, Rafgreining, Kjarnahvörf, Helmingunartími and Kjarnorka, one PR
each. The Year 3 page therefore shows its games under two headings, as Year 1 does, and
`3-ar/syrufastinn`'s `chain-string.test.ts` holds each heading's games to their own line. The
elective's line starts and goes on in second-year games, which keep their own line. Brown's
exercises and the class's tests for that course are kinds of task to train, never text or numbers
to copy. Its labs (flame tests, a galvanic cell, a demonstration of the students' own) get no
virtual copy, since the trying is their point.
The heading also carries the two second-year games the elective uses, Rafeindabygging and Oxun og
afoxun, as cards with `year: '2-ar'` that open the game with `?ar=3`; both `Fleiri viðfangsefni` links then
lead to the Year 3 list and the menu names the sections the elective uses. Opened that way Oxun og
afoxun marks nothing `Ítarefni`.

**The elective EFNA3LÍ05 has a line of its own too (2026-12-29).** It runs in both terms, on organic
chemistry and then on biochemistry (Timberlake, chapters 13, 15 and 16, "skipping the enzymes").
Siggi chose "All seven, in course order" on 2026-12-28: four sections in `2-ar/organic-nomenclature`
and one in `2-ar/vsepr-geometry`, then the new games Lífræn efnahvörf, Hendni, Sykrur, Fituefni and
Prótein, one PR each. They share `packages/shared/components/Sections/`: a counted section with its
teaching page, a task answered by a choice or a number, the question a search leads to, and the
menu's cards. A new game of that kind is data, drawings and an `App.tsx`. What an organic molecule
does is worked out from its structure (`packages/shared/engine/`), so no product or name is typed
in. The class's tests, which Siggi sent, are never copied from, and its handout on reactions has
errors that `docs/REVIEW-QUEUE.md` C90 points to. Its heading also carries the two second-year games
it begins on, Lífræn nafnagift and VSEPR-rúmfræði, opened with `?ar=3` as EFNA3RL05's two are.

**One game stands on two years' lists (2026-12-24), and since 2026-12-28 on the elective's too.** EFNA2AT02 ends on rafeindaskipan, so the
Year 1 hub carries a card for the second-year `Rafeindabygging`, last under that course (Siggi,
2026-12-23). The card has `year: '2-ar'` in `GamesHub.tsx` and opens the game with `?ar=1`; the
game then sends both `Fleiri viðfangsefni` links to the Year 1 list and names on its menu the sections
that course uses (`year-1-visit.test.tsx`). Cr and Cu in part 3, which that course leaves out, are
then Ítarefni: they come after `N af 6 rétt`, marked and not counted (Siggi, 2026-12-25;
`year-1-exceptions.test.tsx`). The card is no node of the Year 1 `Námsleiðin` line.
`games-link-to-hub.test.ts` and Year 1's `chain-string.test.ts` read `year:` off the card, and
`apps/landing/src/__tests__/games-hub.test.tsx` holds where each card leads.

## Development Guidelines

### One interface for every game and lab: `docs/game-ux-standard.md`

**Read it before building or reworking any game screen** (Siggi, 2026-12-22: all labs and games get
one consistent design, so a student thinks about the chemistry and not the interface). It fixes the
three kinds of screen, the words on every button, the colours and the order on the page, and the
shared parts in `packages/shared/components/Practice/` build them:

- `MenuCard` (menu), `SectionBar` (every section screen), `ResultScreen` (`N af M rétt`).
  A card's `tone` says what it is: `kanna`, `naermynd`, `aefing`, `tilraun` or the section's number.
  `MenuCard` itself writes the kind's word and the icon of three of them (🔎 Kanna, 🔬 Nærmynd,
  🧪 Tilraun), so a game passes no `eyebrow`, and an `icon` only for a section or a practice
  (2026-12-26).
- **No `Stig`, and no `leikur`** (Siggi, 2026-12-28). A part is named for what it teaches; only the
  parts that build on each other are numbered, `1.` to `4.` from the top of the menu, and Kanna,
  Nærmynd, a practice, an experiment and Keppnishamur carry no number. Kanna and then Nærmynd stand
  right before the part they prepare for, each part is followed by its practices, then the class
  labs, `Ítarefni`, and Keppnishamur last. A game is a `viðfangsefni`. The rules are in the
  standard, under Menu; `section-names.test.tsx` opens each menu and holds them. **The code and the
  saved progress keep the old names** (`level1`, `skilja`, `Level0SigFigs`), so nobody loses a
  result, and notes below that say `Stig N`, `Skilja`, `Æfa` or `Beita` are from before:
  `docs/REVIEW-QUEUE.md` C86 has each old name beside the new one.
- **What means what** (clarity review, Siggi, 2026-12-26): the standard has one table for the cards,
  the colours of particles and quantities, and how things are written (`2H₂O`, no space), and five
  questions to ask of every screen before it ships. `InfoBox` is the box on an explanation page:
  plain, blue `Mundu` or amber `Athugaðu`, and no other colour. All 26 games were brought to it
  (`docs/REVIEW-QUEUE.md` C84). A menu starts over through `MenuReset`, which asks first.
  `CoreParts titles={…}` around a menu's cards marks the ones to take first with `Aðalatriði`
  (all six courses since 2027-01-01; `core-parts.test.tsx` holds the approved lists).
  `MenuCard extra` draws the mark `Ítarefni` (`ExtraMark`; the word is `EXTRA_LABEL`, one constant)
  on a section the course does not teach, and `ExtraMark` stands beside the heading of such an item
  inside a section. A marked card counts as any other. Marked items inside a counted section are
  its last, come after its result and are not counted (Siggi, 2026-12-23): `useRunWithExtras`
  runs the two parts and `ResultScreen onExtras` offers them (`Opna ítarefni`), so part 2 of
  `2-ar/hess-law` ends `N af 6 rétt` and part 3 of `2-ar/organic-nomenclature` `N af 11 rétt`.
  Which sections are extras is Siggi's ruling, and the standard lists them. For EFNA2MH03 (ruled
  2026-12-24), the problem in ppm or ppb in part 3 of `1-ar/lausnir` (`N af 10 rétt`) and, ruled 2026-12-31, the
  three problems on brunagreining in part 3 of `1-ar/reynsluformulur` (`N af 4 rétt`). For EFNA2EH05,
  Kerspenna and the two practices on whole equations in `2-ar/redox-reactions` (the practices are
  Claude's reading, `docs/REVIEW-QUEUE.md` C95), Samþynningareiginleikar in `2-ar/intermolecular-forces`,
  Nærmynd and Heildað hraðalögmál in `2-ar/kinetics` (2026-12-30; Arrheniusarjafnan is taught),
  the two Born-Haber puzzles in `2-ar/hess-law` and, in part 3 of `2-ar/organic-nomenclature`,
  eter, amín, amíð and cis and trans, whose pages also come after the result (2026-12-23). Each
  has a test, `extras-marked.test.tsx` or `born-haber.test.tsx`.
  Ruled 2026-12-31, since the electives teach them: part 3 of `2-ar/redox-reactions`, the three
  questions on vokmyndir in part 3 of `2-ar/lewis-structures` (`N af 5 rétt`), and
  svigrúmablöndun, σ- and π-tengi in `2-ar/vsepr-geometry` (part 3 ends `N af 6 rétt`; opened with
  `?ar=3` it is sixteen questions, unmarked).
  For EFNA3JL05 (built 2026-12-24): the two problems on fjölvirkar sýrur in part 3 of
  `3-ar/ph-titration` (`N af 9 rétt`); the two orders of precipitation in part 3 of
  `3-ar/leysnijafnvaegi` (`N af 6 rétt`; the whole part is marked since 2027-01-01) and Nærmynd's Mohr scene; and in
  `3-ar/equilibrium-shifter` the numbers panel where it puts a number on how far K moves with
  temperature. After a heading's words the chip takes `afterWords`, which reads a comma before it.
- `usePracticeRun` + `PracticeActions`: the practice loop. A wrong first try gets `Reyna aftur` and
  `Næsta`, a right second try counts, a second wrong try prints the answer. Never write an
  `Athuga`, `Næsta` or `Reyna aftur` button by hand.
- **Hints and first verdicts, one rule in every game** (Siggi, 2026-12-23): a first wrong verdict
  may say what is wrong with the student's own answer and never gives the answer; a hint that
  leaves only arithmetic, or states the answer, keeps a right answer from counting, and the verdict
  says so in one of three fixed sentences the standard lists (`ux-standard.test.ts` holds them).
- `OptionList`: the options of a choice (`multiple` for every one that applies). The pick is
  orange, nothing is coloured right or wrong, and `choiceReason` words the reason under the verdict.
  Short answers in columns take `centered` and `large`; a class for alignment, size or weight in
  `optionClassName` loses to the option's own (Tailwind's rule order), and the guard fails on one.
- **`useScreen`, `useKept` and `useKeptMemo`** (`@shared/hooks`, 2026-12-30): every section has an
  address (`#<section>`), Back goes to the menu and a reload keeps the run. Hold a run's state with
  `useKept('Level2.problems', …)`, never `useState`. Two states of one name on screen at once lose
  the whole run, so a part that can stand twice does not use a fixed name; compare kept values by id.
- **`ResultScreen` shows first tries and lists what did not count** (2026-12-30), with
  `Æfa bara þetta`; `usePracticeRun` keeps the record. The count itself is unchanged.
- **`useVersions`** (2027-01-01): other numbers or substances on each run of a counted section. Give
  a `CountedSection` `versions="<name>"` and an `ItemPractice` item `versions`; each version is
  written out and tested, never random, and the first visit always shows the first ones.
- `PredictionStep`: predict, then see (`Spá`, `Sjá hvað gerist`, `Áfram`). Never counted.
- `ExplorePage`, `ExploreOnward` and `useExploreOnward`: a page to try things on, where the student
  searches for a rule and it is named only once found. `Unbroken` keeps the part of a sentence in
  braces on one line (`{0,0162 M}`), and `EquationText` breaks a written equation at its arrow and
  nowhere else (Siggi, 2026-12-26). `Segments` is the row or column of buttons such a page is set
  with (a volume, a room's temperature, the rule the student settles on).
- `LabBench`, `LabRecord`, `LabAction`: a virtual experiment. Its `Mæliblað` carries the columns of
  the paper worksheet the class fills in, and it uses that lab's substances and tools.
  **A student reads `tilraun`, never `bekkur`** (Siggi, 2026-12-24): a lab screen named for what it
  measures ends in `-tilraunin` (`Varmatilraunin`), a sentence says `í tilrauninni`, and "bench"
  stays the word in English prose and in code names (`LabBench`, `Varmabekkur.tsx`).
  `LabField` is a field row and `BalanceView` the one balance every bench weighs on
  (`Practice/LabTools.tsx`); a tool a second bench needs moves there, as `FlaskView`, the
  mæliflaska, did. `BalanceView` takes a `load`, a drawing of the game's own for the pan (screws,
  a heap of carbon). `LabRecord` takes `dense` for a table of four or more number columns: closer
  on a phone, a laptop unchanged. **Every bench asks again, with no try used, for an entry that is
  not a number** (Siggi, 2026-12-23): the function that marks the entry returns `ask`, and the
  bench shows the line in an `EntryAlert` under the fields. `LabField` and `ScientificInput` act
  once on an Enter key held down. **A lab that is a procedure and then questions on what was
  seen is a `LabRunConfig` handed to the shared `LabRun`** (`Practice/LabRun.tsx`, 2026-12-24),
  with a typed number marked by `judgeTarget` in `@shared/utils/labRun` and a molar mass added up
  from the class's table by `tableMolarMass` in `@shared/utils/labNumbers`.
- **The school's lab salts are hydrates** (Siggi, 2026-12-23): a bench weighs `CuCl₂·2H₂O`,
  `BaCl₂·2H₂O` or `Fe(NO₃)₃·9H₂O` and says the jar's salt carries crystal water, while the
  solution and the equation keep the worksheet's formula. A molar mass or a mass worked out
  without the water gets a hint that names the slip.

On a laptop the view sits beside its controls (`useIsWide`), so the verdict and `Næsta` are on
screen at 1366 by 768. `packages/shared/i18n/__tests__/ux-standard.test.ts` holds the games in its
`ALIGNED` list to the standard, and every game is in it since 2026-12-23, when
`1-ar/takmarkandi`'s three levels joined its bench. A new game joins the list as it is built; one
screen of a game not yet in it would join `ALIGNED_FILES`, which is empty. A new screen in a game
in `ALIGNED` needs no line there: in `2-ar/hess-law` Kanna, the
practice Frá grömmum í kJ (2026-12-30, from a mass to ΔH) and the benches Varmatilraunin and Tvær
leiðir, the second Hess's law with NaOH and saltsýra, beyond the class worksheet; Hraðatilraunin,
the class's rate lab, and the practice Orkurit með mörgum skrefum (2026-12-30, energy profiles of
several steps) in `2-ar/kinetics`; Ál og kopar in `1-ar/takmarkandi`, the class's
limiting-reactant lab, group by group, and the practice Byrjun, breyting, lok (2026-12-30, the
class's mole table filled in row by row); in `1-ar/molmassi` the practice Hvar eru flest atóm?
(2026-12-30, four samples compared by their moles of atoms); in `2-ar/organic-nomenclature` the practice Lengsta keðjan,
where the student marks and numbers the longest chain, and the six practices from the class's
naming booklet (Ólíkir hliðarhópar, Hringir, Tvítengi og þrítengi, Bensen, Alkóhól, aldehýð og
ketón, Karboxýlsýrur og esterar), where a line drawing is named part by part, and four more under
the menu heading `Framhald í EFNA3LÍ05`, for the third-year elective (2026-12-28: Halógenar og
greinóttir hliðarhópar; Eterar, amín og amíð; Cis, trans, E og Z; Frá nafni til byggingar); in
`2-ar/lewis-structures` Kanna, three
predictions on measured bonds, the practice Besta myndin, where the student picks the
preferred of three Lewis formulas, and Tegundir tengja and Grindarorka (2026-12-30, the kind of a
bond from its atoms, and what decides lattice energy); in `2-ar/vsepr-geometry` Kanna, three predictions on bond
angles and on which molecule turns in a field, the practice Skautuð eða óskautuð?, where the
student adds the tvískautsvægi of a molecule's bonds in its shape, and σ- og π-tengi í stærri sameindum
(2026-12-28, for EFNA3LÍ05), where each carbon of a line drawing is marked sp³, sp² or sp and the
bonds of the whole molecule are counted; in `2-ar/intermolecular-forces` Kanna, five
predictions on boiling points that lead to the hydrogen bond, the practice Hvar verkar
vetnistengið?, where the student marks the two atoms a hydrogen bond acts between, and one
prediction before Nærmynd's scenes, as every game's Nærmynd has since 2026-12-23 (the other ten
are those of `2-ar/kinetics`, `2-ar/redox-reactions`, `1-ar/utfellingarhvorf`, `1-ar/lausnir` and
the six year-3 games that have one); Kanna in `1-ar/molmassi`, four predictions on
counting by weighing, then Mólvogin, a balance that counts moles (a weighing there is a lab
action, so focus stays on `Vigta`); Kanna in `2-ar/rafeindabygging`, six predictions on ionisation
energies, with the practice Svigrúmsmyndir, where the student fills the boxes by Hund's rule, and Blokkir
lotukerfisins, where the student walks all 118 elements until the s, p, d and f blocks are found
and then reads configurations off the table both ways (for the elective EFNA3RL05),
and Jónir og eðalgös (2026-12-30), which ions have a noble gas's rafeindaskipan;
Málmatilraunin in `2-ar/redox-reactions`, the class's lab on the row of metals, salt by salt, and the
practices Jöfnur í súrri lausn and Jöfnur í basískri lausn, where a whole redox equation is balanced
in five steps with the substances' own steppers (for the elective EFNA3RL05); in
`1-ar/utfellingarhvorf` five predictions before the pouring in Kanna, Reglublaðið, where the student
writes the solubility rules from the bench's salts, and Hvað er í glösunum?, unmarked glasses named
by pouring; Lausnatilraunin in `1-ar/lausnir`, the class's lab on making up and diluting a
solution, worksheet A or B, and the practice Jónir í lausn (2026-12-30, the ions a dissolved salt
gives and their molarity); in `3-ar/gas-law-challenge` Magnesíumtilraunin, the review lab the
course opens with (magnesíum burnt and in saltsýra), and Blöðrutilraunin, the class's lab on
matarsódi in edik, where the CO₂ is counted from the balloon alone (Siggi, 2026-12-23: the air in
the bottle was there beforehand), both configurations of the shared lab run; on the same run,
in `3-ar/equilibrium-shifter`, Jafnvægistilraunin, the class's demonstration of one equilibrium
shifted in five glasses, each glass predicted before it is seen;
Vetnistilraunin in `1-ar/stilla-efnajofnur`, the class's lab on magnesíum in saltsýra, where
nothing is measured and the two equations are balanced with the levels' own steppers;
Frumefnatilraunin in `1-ar/lotukerfid`, the autumn's lab on nine elements in numbered glasses,
each named by its cell in the levels' own periodic table, and five of them sorted by lustre and
heft; on the lab run again, Ediksýrutilraunin in `3-ar/ph-titration`, the class's titration
of ediksýra with a litvísir and then with a pH-mælir, where the jafngildispunktur and pKₐ are
read off the group's own curve; in `3-ar/syrufastinn` the practice Sýrur, basar og pH, which
stands before the four phases: the chapter's first half (róteindir and samoka pör, Kw, the pH
scale, strong acids and bases) as seventeen items in four taught parts; and in
`3-ar/buffer-recipe-creator` the practices Er þetta stuðpúði?, eight glasses each tested with acid
and base once the student has said, and Stuðpúði eftir pöntun, where the student's own recipe is
tested against an order; and in `3-ar/ph-titration` the practice Teiknaðu ferilinn, where two
titration curves are sketched before they are seen and eight items ask what is in the flask at
four places and which equation gives its pH; and in `3-ar/leysnijafnvaegi` the opening search
Hvenær myndast botnfall?, sixteen mixed glasses sorted by one number after another until the
product parts them, and the border closed in on before Ksp is named; and Kanna in
`3-ar/jafnvaegisfasti`, where the student finds the one fraction that gives the same number in
five flasks before it is called K; and Kanna in `3-ar/gas-law-challenge`, where the student reads a
pressure gauge at settings of their own and a rule opens only on two readings between which one
quantity alone doubled; and the opening Gerist það af sjálfu sér? in
`3-ar/thermodynamics-predictor`, six pages from processes that happen by themselves, by way of four
particles in two boxes, to the total entropy and then ΔG, and the practice Formerki ΔS, twelve
equations whose sign of ΔS is read from the moles of gas and checked against the book's S°; and in
`1-ar/lotukerfid` the opening Atómsmiðjan, where one particle at a time is added to kolefni-12 and
the student sees what changes, the practice Smíðað eftir pöntun, eight atoms and ions built to an
order, and Mynstrið, where the student lays the elements out by mass until those that behave alike
share a column; and in `1-ar/nafnakerfid` the opening Jónapúsl, where ions fit together only when
their charges cancel, and the student works out what a name has to say; and in
`1-ar/dimensional-analysis` the opening Tveir kvarðar, where the student measures strips in cm and
in inches until one sum is the same for all of them, which is the conversion factor, and the
practice Stærri eða minni tala?, where the size of an answer is judged before it is worked out;
and in `1-ar/stilla-efnajofnur` the practice Jafna og mynd, where the student picks the picture of
molecules that fits an equation, or the equation that fits a picture; and in `1-ar/takmarkandi` the
opening Þrjár blöðrur, where more magnesium blows a balloon no larger once the acid is used up, and
neither the count of molecules nor the grams tells what runs out; and in `1-ar/reynsluformulur`
Kanna's first four pages, where magnesium is burnt in a crucible until its mass stands still and
two weighings give the formula; and in `1-ar/einingakedjan` Flæðiritið, a map of units and
substances where the student finds the route before any number, and the practice Getur svarið
staðist?, where an answer is judged by its unit, its substance and its size; and in
`3-ar/lotubundnir-eiginleikar` Kanna, where the student looks for the one number that follows the
size of atoms and only then hears that it is virk kjarnhleðsla, the graph the student sets the
points on and then reads with its lines unnamed, Óþekkt frumefni, where any element that fits every
statement is right, and Ljós frá örvuðum rafeindum, where natríum's yellow light is found by
changing an energy difference; and in `3-ar/galvaniker` Kanna, where the student finds that the zero
of a table of voltages may stand anywhere, Hvenær stöðvast kerið?, where one side of a styrksker is
diluted until the second term of the Nernst equation shows, and Hvað er að kerinu?, seven cells whose
fault the student finds; and in `3-ar/rafgreining` Kanna, where the student raises a power supply
against a galvaníker until the electrons turn, and Hvað ræður massanum?, where a spoon is silvered at
different currents and times until two ways give the same mass; and in `3-ar/kjarnahvorf` Kanna, where
four elements are given neutrons until each has a stable nucleus and the belt of stability is drawn, and
Úranröðin, where the student takes uranium to lead one decay at a time, in any order; and in
`3-ar/helmingunartimi` Kanna, where the student guesses which of three marked nuclei goes first, sees
that nobody can tell, and still finds the same 56 s from every start on the curve, and Klukkan í
berginu, where uranium turns to lead until the crystal is like each of three found ones; and in `3-ar/kjarnorka`
Kanna, where loose protons and neutrons always weigh more than the nucleus made of just as many,
Bindiorkuferillinn, where the student measures one nucleus after another until the top of the curve is
found, and Keðjuhvarfið, where the amount of fuel and then the rods decide whether the reaction dies
out, holds or grows. The standard's table
_Which games follow it_ says what each game holds. A timed Keppnishamur and a Nærmynd take the
same bar and buttons, and the standard says what each keeps.

**`1-ar/einingakedjan` poses its problems in sets (2026-12-22)**, since the course reaches them at
three times: parts 2 and 3 for stoichiometry, `Keðjur með mólstyrk` beside them for after
solutions, and the two titration chains only at `?sett=titrun`, the address a third-year game
links to (titration is third-year material; Siggi, 2026-12-22). That set's `Til baka` leads back
to pH Títrun, the one game that links to it (2026-12-24). No set is counted, so each ends
`Lokið`; the one counted section is the practice `Getur svarið staðist?`. Its README has the
table.

### Adding a new game

1. Create `apps/games/[year]/[game-name]/` following existing game pattern
2. Add entry to `scripts/build-games.mjs` games array
3. Add a game card to `yearGamesConfigs` in `apps/landing/src/pages/GamesHub.tsx` (title, description, and `slug` matching the build-games.mjs output name), at the place the course teaches it; year 1 lists its cards under its two courses. The number on a tile and the counts on the front page follow from the list. Give the game a drawing in `apps/landing/src/pictures/` (one shape or scene a student recognises the game by, listed in `PICTURES` in its `index.tsx`), and `lab: true` if it holds the class's lab
4. Update the `Námsleiðin` chain string in every sibling game's `App.tsx` for that year (`src/components/MenuScreen.tsx` for gas-law-challenge and thermodynamics-predictor)
   and put the book chapter under the new game's own chain line, `Kafli N — Efnafræði 2e` (the
   Icelandic book's numbering, not Brown's; Siggi, 2026-11-15). `menu-cites-book.test.ts` holds
   every menu to it
   and `<MoreGamesLink href="/efnafraedi/<year>/games/" />` under that, the same address as the
   Header's `backHref` (`games-link-to-hub.test.ts`)
5. **Give the game one name and use it in all three places** — the hub card in step 3, the
   `<title>` in `index.html` (suffixed `- Kvennaskólinn`), and the `gameTitle` on the `Header`.
   **`packages/shared/i18n/__tests__/game-titles-agree.test.ts` enforces it**, with the hub card as
   the source of truth since it is the only one of the three a student reads before choosing the
   game. It also bans `Gas Law Challenge` by name and the `| Kvennaskólinn` suffix form.
   **No game is exempt from the header check since 2026-12-22.** `2-ar/rafeindabygging` was, while
   it set `gameTitle` per screen; its sections now open with a `SectionBar` that names them, and
   the test's `HEADER_EXEMPT` is empty

   The test exists because **10 of the 22 games disagreed with themselves** on 2026-09-19 — details
   in `docs/plans/2026-09-19-session-record.md`. All are now fixed. Three were more than drift:
   `gas-law-challenge` said `Gas Law Challenge` in English at four student-facing sites;
   `buffer-recipe-creator`'s tab read `Púfferuppskrift`, a term banned since August; and two games
   carried two different names outright. **Siggi ruled those two on 2026-09-19 — `Mólhugtakið` for
   `molmassi` and `Nafnakerfið` for `nafnakerfid`, the hub-card name in both cases.** That ruling is
   what made the test writable: it needs to know which name is right, and a test cannot settle a
   naming question, only hold one that is settled

### Every drawing is shaded: `docs/drawing-style.md`

**Read it before drawing anything in a game** (Siggi, 2026-12-26: "Go with the shaded drawing and
update all graphics in the games accordingly"). Glass, liquids, metals, atoms and particles are
drawn with the paints and pieces in `packages/shared/components/Shaded/` (`ball`, `liquid`,
`metal`, `Beaker`, `SmallMolecule`), lit from the upper left. Graphs and formulas keep their
notation, on a light ground, never a dark one. An introduction card that asks for a prediction
carries a picture that stops where the question starts (`Unknown`) and opens on the outcome. A
gradient on a `<line>` draws nothing: use `Stick`.

### Adding a visualisation (particle view, animation)

**Start from `docs/particle-view-template.md`** — Siggi's ruling, 2026-11-14: Nærmynd in
`3-ar/ph-titration` is the template for visualisation modules. Its core rules: numbers from the
game's own function, never a second calculation; particles as amounts on a fixed scale, rounded;
exaggerate only where a scene is about something too small to see, and say so on screen; scenes as
data; no grading. If a second game needs the particle system, move it to `packages/shared` rather
than copying it.

### Phones (2026-09)

Every game screen was made playable at 360 px by touch in September 2026. What that leaves behind:

- **Touch defaults live in `packages/shared/styles/game-base.css`**, in the `base` and `utilities`
  layers so any utility class still wins: `overflow-wrap: break-word` on `body`,
  `touch-action: manipulation` on every control, `min-width: 0` on form fields, and 16 px field
  text on touch so iOS does not zoom on focus. Do not repeat them per game. A mid-word break at
  360 px is a layout defect to fix, not something to live with.
- **Touch-only growth uses `pointer-coarse:`** (`pointer-coarse:min-h-11`,
  `pointer-coarse:py-3 pointer-coarse:-my-3`), which leaves desktop pixel-identical; `sm:`/`md:`
  are for layout. Hover effects are gated to `(hover: hover) and (pointer: fine)`.
- **`e2e/mobile-games.spec.ts` replays every path in `e2e/mobile-game-screens.ts`** at 360 px
  and fails on sideways page scroll; Chromium runs all ~290 paths, Firefox a sample (each menu and
  every fourth path). The paths click **visible labels and accessible names**, so renaming a
  button, link, tab or heading a path clicks — a terminology sweep included — means updating the
  path in the same change.

**Vertical scroll (2026-09-29) — the unit is the play loop, not the page.** Only 17 of 316 recorded
screens fit 360×640 whole, and that is fine: teaching pages stay a deliberate scroll (design §5).
What must fit is the **loop** — the prompt, the control, the verdict and Næsta — at 360×640 and
390×664 with no manual scroll, the SE 375×548 and landscape 740×340 being stretch targets. All 26
games were migrated; the design's Outcome section has the before→after per game. The rules:

- **Every scroll goes through `@shared/utils`.** `packages/shared/i18n/__tests__/no-local-scroll.test.ts`
  fails on any `scrollIntoView`/`scrollTo`/`scrollBy`, `scrollTop =` or `innerHeight` in game
  source, and on any game file named for reveal or scroll. Its allow-list is **empty**; keep it so.
- **After a commit focus moves to the feedback group** (`role="group"`, `tabIndex=-1`,
  `aria-labelledby` the verdict), never to Næsta and never to `<body>`. Athuga and Næsta are
  always separate elements, and Næsta is guarded by `useArmedAfter`. This runs at every width, so
  focus is the one deliberate desktop change.
- **`e2e/mobile-vertical.spec.ts` holds every `loop` recorded in `e2e/mobile-game-screens.ts`**
  (a `LoopCheck`: `prompt`, `action`, `answer`, `verdict`, `next`, optional `together`,
  `viewports`, `typed`, `teachingFeedback`, …) to those guarantees — action on screen, verdict and
  Næsta on screen after a raw tap, double Enter and double tap never skip, pins never hide focus,
  no pins on typed screens, landscape usable. **A `LoopCheck` names its elements by visible label
  and accessible name, so renaming a label a loop uses means updating the loop in the same
  change**, exactly as for the paths above. The checks live in `e2e/mobile-vertical-checks.ts`.
  A path step `{ query: '?sett=titrun' }` loads the game again with that query string, for a
  screen opened by its address, and a loop whose steps leave the screen part-way through an item
  says `midItem`, which holds arrival to the prompt being on screen (2026-12-22).
- **Every control changes something a student can see** (2026-12-27).
  `node scripts/controls-respond.mjs [--game <year>/<game>]` opens every recorded screen on a
  laptop, presses each control once and fails on one that changes no word and next to nothing in the
  picture, as Lögmál Hess's `Sýna saman` did. CI's `controls` job runs it as a gate, on the games
  the PR touches (`scripts/touched-games.sh`). A button with nothing to do yet is `disabled`, or
  `aria-disabled` where pressing it would take the focus away; a chosen option says so with
  `aria-pressed` or `aria-checked`. A control with a reason to change nothing goes in `ALLOWED`
  with the reason.
- **Desktop must not move.** `scripts/desktop-compare.mjs --base <base dist> --head dist` serves
  both builds and replays every recorded state and loop at 1280×800: geometry and full-page PNGs
  must be identical (a pixel off by at most 16/255 in every channel is anti-aliasing, noted and
  not counted), `scrollY` after each commit must match, and focus changes are reported (focus
  falling to `<body>` fails). A difference that is not a focus move is a defect, not a note — do
  not mask it away. **It runs on every PR since 2026-10-03** as the `desktop-compare` CI job:
  the base's games are built in the same job, the comparison covers the games the PR touches
  (all of them when it touches shared code, `e2e/`, `scripts/` or the build), and the result is the
  job summary plus a `desktop-compare` artifact of PNGs. **It is a report, not a gate** — a
  content change moves desktop geometry on purpose — so read the summary on any PR that should
  not touch the desktop. **Mark anything that moves on every frame `data-live`** (a simulation, a
  live counter): the script masks it and compares only its box, as it does a canvas. Comparing a
  build with itself found six (kinetics' collision counter, IMF's force animation, VSEPR's two
  shape animations, redox's running galvanic cell, buffer's pulsing flasks — the last are SVG
  `<animate>`, which the script now strips before capture instead). A new animation without the mark shows up as a difference on
  every PR that touches its game.

### Lab-report criteria

**Edit `content/lab-reports/` only** (since 2026-12-24, Siggi's ruling: "Yes, build the first three
steps" of the redesign, after the TypeScript checklists "became very cumbersome"). The workflow is
written up for a teacher in [`content/lab-reports/README.md`](content/lab-reports/README.md).

- `skyrsla.yaml` is the report standard: the chapters and rules of the school's _Leiðbeiningar
  fyrir skýrslugerð í efnafræði_, the three hand-ins (draft of the theory chapter, draft of the
  results chapter, the whole report) and the twelve rows of the marking sheet _Skýrslur fyrirgjöf_
  with the sheet's own levels and points.
- `tilraunir/<id>.yaml` is one lab, about forty lines: the concepts, equations, measurements,
  calculations and questions its worksheet asks for, and under `kennari.vidmid` the accepted
  values and rulings, which a student never sees. **Adding a lab is that one file.**
- `scripts/lab-reports/load.mjs` validates and resolves them, and
  `server/src/lib/lab-reports-data.ts` and `apps/lab-reports/src/data/labs.ts` are **generated;
  never edit them by hand**. CI's lint job and `pnpm build` run `--check`. The app's module is
  sent to every browser, so it holds what the printed checklist holds and no more: no row of the
  marking sheet, no level or point, nothing of `kennari.vidmid`, and not which criteria are
  counted (`scripts/lab-reports/__tests__/checklist.test.ts` holds it to that).
- **No criterion carries points.** The tool is to say met, partly or missing for each criterion;
  code counts the criteria a row rests on and suggests one of that row's own levels (`lagmark` on a
  level is the share needed); the teacher sets the level. A rule with `metur: kennari` is never
  judged by the tool, and one with `adeins_endurgjof: true` is judged but counted in no row. The
  loader refuses a rule that is neither counted nor marked, rows whose top levels do not make 100,
  and a row that rests on nothing in a lab.
- The sheets keep the worksheets' words (`nýtni`, `tilsvarandi`, `gaslíkingin`,
  `mólarleysnivarmi`), which the 2026-12-23 ruling holds until the worksheets change.
- **No student's report, name or mark goes in the repository**, as an example or as a test.

**The page (`apps/lab-reports`, 2026-12-24) is one flow for every year, on that endpoint.** It is
still behind the pause (`LAB_REPORTS_PAUSED` in `src/config/paused.ts`), which waits on
`docs/REVIEW-QUEUE.md` D4. No lab lives in the app's source: the TypeScript experiment files, the
prompt builders and the two year-specific pages are gone.

- `src/pages/ReportsPage.tsx`: the student picks the lab (those of the year the build is for,
  read from `VITE_BASE_PATH`), what is handed in (the three hand-ins) and the file, types the names
  to hide (the author's is filled in from the account), sees that
  lab's checklist for that hand-in before anything is sent, then where the review stands, then
  the result chapter by chapter.
- **A result is words, never a number**: `Komið`, `Að hluta`, `Vantar`, `Ekki metið` and
  `Kennari metur` (`src/review/words.ts`), with the passage of the report a verdict rests on, and
  every result says it is no grade (`NOT_GRADE`). `Ekki metið` is a criterion whose passage the
  server could not find in the report, so it is the reader's to judge.
- **Which answer came is the server's say** (`view`). A teacher's adds `TeacherPanel`: a suggested
  level for each row of the marking sheet, how its criteria fell, and the lab's reference; the
  teacher can switch to what the student would see. The page cuts a student's answer down to the
  parts a student may have (`asStudentSees`) before it shows or keeps it, whatever was sent.
- **`Skoðaðu þetta fyrst`** (`src/review/parts/NamesCheck.tsx`) is what a `422` with a `check`
  opens: each thing the server noticed is hidden (`Fela`) unless the reader says `Má standa`, and the
  report goes again with the answers (`src/review/names.ts`). Nothing typed there is kept. A file from
  Apple's Pages is refused before it is sent, with the way to export it.
- `src/review/assess.ts` sends the form and reads the server's lines. **Files go under a neutral
  name** (`report.docx`), since a file's own name often holds the student's. The browser reads no
  file: pdf.js and its 1,2 MB worker are gone, and the site's CSP no longer names the CDN it came
  from.
- `src/review/history.ts` keeps a student's reviews in that browser, twenty for each account
  (`lab-report-review:<id>`); a teacher's answer is about somebody else's report and is never
  kept. A student's results from before the rewrite (`grading_session:`) are listed and shown
  without their points, which followed no marking sheet.
- **Who is a teacher is no longer a build setting**: `VITE_TEACHER_EMAILS` and `VITE_APP_MODE`
  are gone, and `LAB_REPORTS_TEACHERS` in `server/.env` decides.
- **Nothing here has met a real sign-in or a real report**: the tests stand in for both. Open
  choices and what to check after the first deploy: `docs/REVIEW-QUEUE.md` C64.

### Adding a new track

1. Add a section to `apps/landing/src/pages/Home.tsx` and a tab to the shared `Header` and `BottomNav`
2. Create app in `apps/[track-name]/`
3. Add to `pnpm-workspace.yaml` and root `package.json` scripts
4. Add build step to `scripts/build-all.mjs`
5. Add SPA location to `server/nginx-site.conf`

### Updating shared components

1. Edit in `packages/shared/`
2. All apps pick up changes immediately (workspace dependency)
3. Run `pnpm type-check` to verify no breakage

### Íslenskubraut content

**The drafts are live, and stay live when the site goes into use in January 2027 (Siggi's
ruling, 2026-12-24; his call of 2026-11-12 was for the time before that).**
`DROG_BIRT = true` in `apps/islenskubraut/src/birting.ts` shows every draft to everyone, unmarked,
except a recording heard as `rangt`; `useDrog()` in `src/drog.ts` gives a page `show`, `marks`
and `asked`, and `?drog` still marks drafts for a reviewer. Every "only approved" or "only once
confirmed" rule below describes the site with the switch off, which the tests hold by mocking
`../birting`; `drog-live.test.tsx` holds it on. Approval is still recorded only in the YAML and on
`/islenskubraut/yfirferd`. The teachers read during the term, and the switch goes off once A1 is
approved (`docs/REVIEW-QUEUE.md` A, C57).

**Edit `content/islenskubraut/*.yaml` only.** Those seven files are the source of truth. Both
TypeScript copies are generated from them and must never be hand-edited. The editing workflow —
directly, or by spreadsheet — is written up for a human in
[`content/islenskubraut/README.md`](content/islenskubraut/README.md); what follows is the
architecture behind it.

```bash
pnpm islenskubraut:build           # regenerate both consumers from the YAML
pnpm islenskubraut:build --check   # exit 1 if either is stale (CI-friendly)
```

- `content/islenskubraut/{dyr,matur,farartaeki,manneskja,stadir,klaednadur}.yaml` — source of truth,
  hand-edited, plain YAML a teacher can read without knowing TypeScript. Each also carries one
  worked example (`examples`) and one teacher note (`teacherNotes`) per level; until Oct 2026 those
  were hard-coded twice, in `SpjaldPreview.tsx` and the PDF renderer. The note is shown on the web
  page only, never printed on the card students handle. Each question declares its role: a
  main question has a `label` (`Útlit`), a coloured context box has `context: hvar|hvenaer|hver|notagildi`,
  never both; until Oct 2026 both renderers inferred it from the question's emoji. The four
  colours are `CONTEXT_COLORS` in `scripts/islenskubraut/load.mjs`. **Each Orðaforði word has a
  starting level** (`startsAt` under its group, A1 when unlisted; `wordsAt` in the generated
  `types.ts`), so that page grows from A1 to B1 as the Spurningaspjald does. Until 2026-11-12 the
  groups had no level and the page was the same at every level; the levels were drafted by
  Claude against the _Íslenska fyrir útlendinga_ curricula (2008, 2011), which level topics and
  functions rather than words, and await a teacher (`docs/research/islenskubraut-stig/`,
  `docs/REVIEW-QUEUE.md` C22)
- `apps/islenskubraut/src/data/categories/*.ts` — **generated; never edit by hand**
- `apps/islenskubraut/src/data/types.ts` and `server/src/types/islenskubraut.ts` — **generated,
  identical; never edit by hand**. `renderTypes()` in `scripts/islenskubraut/render.mjs` is the
  one definition; the server used to keep its own copy, with `CEFRLevel` for `Level`
- `server/src/lib/islenskubraut-data.ts` — **generated; never edit by hand**. The Express server
  renders the teaching-card PDFs and must not import the Vite/React app, which is why a second copy
  exists at all

Both generated files open with an `AUTO-GENERATED FILE — DO NOT EDIT BY HAND` header naming the
source directory and the regenerate command.

**Adding a category is a two-file edit** (it was three until 2026-09-19):

1. `content/islenskubraut/<id>.yaml` — the content
2. `CATEGORY_ORDER` in `scripts/islenskubraut/load.mjs` — the taught order, deliberately not
   alphabetical

`apps/islenskubraut/src/data/index.ts` was the third step and is **now generated** by
`renderSpaIndex` in `scripts/islenskubraut/render.mjs`, so `pnpm islenskubraut:build` writes it and
`--check` fails if it is stale. It carries the same DO-NOT-EDIT header as the other generated files.
Its **array** follows `CATEGORY_ORDER` while its **imports** are sorted alphabetically — the two
orders differ deliberately, because `import-x/order` warns otherwise.

Omitting step 2 is still caught only as a whole-tree deep-equality failure that does not say "you
forgot to register the new category."

**What guards the content:**

- `scripts/islenskubraut/load.mjs` validates every string on load and refuses to generate from bad
  input: empty strings, invisible characters (soft hyphen, zero-width space, BOM and friends), and
  ASCII-flattened Icelandic
- `scripts/islenskubraut/__tests__/generated-matches-yaml.test.ts` — the generated modules agree
  with each other and still ship all seven categories in taught order
- `apps/islenskubraut/src/data/__tests__/server-copy-in-sync.test.ts` — the two generated copies
  stay byte-identical in content and expose the same category ids

**Why this exists.** Until Aug 2026 the two copies were hand-mirrored and had drifted for months.
The server copy — the one students actually read on the printed card — had lost every Icelandic
character in places (`Orðaforði` → `Orda­fordi`, with a U+00AD soft hyphen wedged mid-word,
invisible in an editor), rendered `Þessi` as `Þssi`, and taught `rannsóka` and `Undirbuníngur`,
neither of which is a word. The client copy had its own defect the server did not: `stuttt` at 14
sites. A `// Auto-generated` header claimed a generator that did not exist, which is precisely why
nobody re-derived the file. The deeper cause was that the content lived in nested TypeScript object
literals no Icelandic teacher could read, let alone proofread — which is what moving to YAML fixes.

**Excel round-trip (Aug 2026), so a reviewer who does not use git can proofread the content in a
spreadsheet:**

```bash
pnpm islenskubraut:export                  # islenskubraut-yfirlestur-<date>.xlsx (--out overrides)
pnpm islenskubraut:import <file> --dry-run # preview: per-category diff, writes nothing
pnpm islenskubraut:import <file>           # rewrite the YAML, then run islenskubraut:build
```

The workbook is a Leiðbeiningar tab, one sheet per category, and a hidden `_meta` sheet carrying a
sha256 per YAML file — import refuses a workbook exported before a later repo edit unless you pass
`--force`, and refuses the whole run rather than writing the categories that were still current. The
default export path is gitignored. Reviewer comments in the `athugasemd` column are collected into
`content/islenskubraut/_athugasemdir-YYYY-MM.md` for the PR; they never enter the content.

Import refuses, rather than repairs, anything it cannot read as text: a cell Excel coerced to a date
or formula, and a row carrying text with no `lykill`. It strips invisible characters and NFC-
normalises silently but reports every one. `scripts/islenskubraut/rows.mjs` (row mapping) and
`review.mjs` (sheet → rows, category → YAML) are the pure halves both commands share.

**BÍN check (2026-10-08; first live run 2026-10-09).** `pnpm islenskubraut:bin` looks up every word of
the content in BÍN-kjarninn (`https://bin.arnastofnun.is/api/beygingarmynd/<form>`) and fails on
one BÍN does not know, unless `content/islenskubraut/bin/ekki-i-bin.yaml` accepts it with a
reason. Only `--fetch` goes online; the answers, with each lemma's word class, gender and the tags
the form carries, are saved in `content/islenskubraut/bin/ordmyndir.json`, which the check reads.
`bin.mjs` is the pure half; `bin-check.mjs` re-runs itself with `NODE_USE_ENV_PROXY=1` when
`HTTPS_PROXY` is set, since Node's `fetch` ignores the proxy otherwise. **The live API answers a
form it does not know with HTTP 200 and `{"0":""}`**, which its documentation does not mention;
the parser was written before the host was reachable and threw on it until the first run. That
run fixed four words and left eight unknown, five after three were removed
(`docs/REVIEW-QUEUE.md` D2, D3), and **it cannot
catch a real word in the wrong place**: `mjallar` and `súðar` passed as genitives of `mjöll` and
`súð` in a list of animal sounds. **CI runs the check since 2026-12-24** (Siggi's ruling, C57), in
the lint job after the generated-data check and with no network: a word never looked up fails
it, so a new word needs `--fetch` and its answer committed, or an entry in `ekki-i-bin.yaml`.
The same day BÍN knew or a person had accepted every word, 1029 of 1029. C7 holds the one open
ruling.
**`ordmyndir.json` is CC BY-SA 4.0, not MIT** (licence supplied 2026-10-09): BÍN's terms forbid
changing the data and require naming it as from Beygingarlýsing íslensks nútímamáls, owned by
Stofnun Árna Magnússonar í íslenskum fræðum. The file carries that in `_heimild`/`_leyfi`, and
`content/islenskubraut/bin/README.md` has the wording any page or PDF showing the forms must use.

**Sentence builder, data and engine (2026-10-11; the student page is a second PR).** Each YAML
carries a `builder: { A1: … }` section: the subject (a word list the student picks from, a fixed
`word`, or `person: true` for hún/hann), and per card frame which words follow the subject
(`agree`: `NF`/`ÞF`/`ÞGF` pronoun, `sögn` for `er`/`eru`) and how the blank is filled (`as-is`,
`agree` for an adjective, `ÞF` for a noun). `loadBuilder` in `load.mjs` refuses a frame the card
does not print, so editing a frame breaks the build rather than the builder. **A word list taken
from an Orðaforði group holds only the words that group starts at or below the builder's level**
(2026-12-29, Siggi's "remove from A1"), so an A1 builder offers no A2 word. The tags were
**drafted by Claude and await confirmation** (`docs/REVIEW-QUEUE.md` C9). The forms come from BÍN,
never from rules: `pnpm islenskubraut:bin --fetch` also saves each needed word's whole inflection
table in `content/islenskubraut/bin/beygingar.json` (same CC BY-SA terms as `ordmyndir.json`),
and `scripts/islenskubraut/smidur.mjs` reads them. **It never guesses:** a word BÍN reads as two
words of the needed class (`sætt`: `sær` or `sætur`) must be named under `lemmas`, and a missing
form is an error. Two nouns spelled alike are named with their gender, `egg: egg (hk)`
(2026-12-24). `pnpm islenskubraut:smidur` prints every sentence the tags make, for review.
**The tables were fetched on 2026-10-11 and `smidur.test.ts` builds every sentence from them**, so
adding a builder word or tag without running `--fetch` fails CI rather than shipping a gap.
**The student page is `/islenskubraut/smidur/:flokkur` (`SmidurPage.tsx`, lazy-loaded).**
`pnpm islenskubraut:build` builds every sentence into `apps/islenskubraut/src/data/smidur.ts`
(generated, **CC BY-SA** since its forms are BÍN's, and the build fails on any sentence BÍN cannot
complete), so the browser gets neither the engine nor the tables. Each word that differs from the
card as printed is marked and underlined. **The card page links to it only for a level whose YAML
says `confirmed: true`** — a teacher's sign-off (C9); until then the page works at its URL under a
"Drög" note. The page carries BÍN's attribution, as its licence requires. **`/islenskubraut/smidur`
(`SmidurListi.tsx`) lists all six builders, drafts included, for a teacher reviewing them**; nothing
on the site links to it, and `SmidurListi.test.tsx` fails if anything does.

**Pictograms on the A1 chips (2026-10-11), from ARASAAC — CC BY-NC-SA 4.0, not MIT.**
`content/islenskubraut/myndir/myndir.yaml` gives every A1 chip (question answers and the sentence
builder's words) an English search word, the chosen pictogram `id` and `approved`; `words` is
shared and `categories` overrides a chip that means something else on one card (`hátt` is loud on
Dýr, tall on Staðir). `pnpm islenskubraut:myndir --fetch` searches ARASAAC, fills `id` with the
best match, keeps the rest in `frambod.json`, downloads to `apps/islenskubraut/public/myndir/` and
writes the review sheet `islenskubraut-myndir-yfirlit.html`; ARASAAC answers from a cloud session
whose environment allows the network. **Only `approved: true` pictures reach students** with the
draft switch off, through the generated `apps/islenskubraut/src/data/myndir.ts`, and every page
showing one carries ARASAAC's credit. **The build fails** on a chip with no entry, an entry for no
chip, or an approved picture with no file — adding an A1 chip means adding its entry. **All 166
entries have been looked at since 2026-12-24** (Siggi's ruling: fetch, show, print once approved):
162 have a picture, every one approved (Siggi went through them the same day; the five he
marked were replaced, `rófa` and `hali` changed with the tail words on Dýr, and he approved
those seven that afternoon), and four say `none: true`, a person's finding that no
pictogram shows the word, which `--fetch` leaves alone. A new or replaced picture starts
unapproved. Six came with the site text review on 2026-12-29 (`á landi`, `á sjó/vatni`,
`í lofti`, `kennir`, `eldar`, `syngur`) and Siggi approved them that evening, so all 165 are
approved (`docs/REVIEW-QUEUE.md` C104). **An entry may name `skin` and `hair`**, and
ARASAAC then draws that person; the file's name carries the choice
(`2456-skin-mulatto-hair-darkBrown.png`, `pictureFile` in `myndir.mjs`), so a picture in the
generated data is a number or such a name (`MyndSkra`). Manneskja's people are drawn in at least
three skins, which a test holds, with one that fails on a chosen picture with no file. **The
printed A1 card carries the approved pictures** on its question page, never an unapproved one,
with ARASAAC's credit, so such a PDF is CC BY-NC-SA too: `cardPictures` and `PICTURE_SIZES` in
`server/src/lib/islenskubraut-pdf.tsx` (the largest of five sizes that keeps the card on three
pages), from the generated `server/src/lib/islenskubraut-myndir.ts`, the app's `myndir.ts` under
another name. A test holds every A1 card to three pages with every chosen picture. Workflow
and licence: `content/islenskubraut/myndir/README.md`. Open items: `docs/REVIEW-QUEUE.md` C10.

**A code on the printed card (2026-12-24, Siggi's ruling, C57).** The first two pages of every
card carry a QR code in the header, beside the loudspeaker of the web's play buttons and with no
words, since a beginner cannot read an instruction. It opens the card's own page at that level
(`cardAddress` in `server/src/lib/islenskubraut-pdf.tsx`), where the recordings play. `qrCode`
draws it as one path from `qrcode-generator`'s grid, and the code reaches into the header's
padding so that no page's layout moved. The tests read every code back with `jsqr` and hold the
address to the app's base path, route and `stig` parameter. The question page has none: its
header is too low for a code that scans well, and a taller one would cost the pictures a size.

**Links out from the card pages, "Meira efni á netinu" (2026-10-16; the heading said "Fleiri úrræði" until 2026-12-29).**
`content/islenskubraut/tenglar/tenglar.yaml` lists resources elsewhere per level and audience
(nemendur, kennarar), with one address for every card or one per category. Examples are Bildetema's
Icelandic edition, one theme per card, the Icelandic–Polish dictionary and MEMM's materials list.
`pnpm islenskubraut:build` validates it into `apps/islenskubraut/src/data/tenglar.ts`.
`FleiriUrraedi.tsx` shows **only `approved: true` links**, and `?drog` on a card page shows the
drafts too. `pnpm islenskubraut:tenglar --online` checks every address still answers. It is
not part of the build, so a site being down does not block a deploy. **All ten links are
approved since 2026-12-24** (Siggi, C57); a new link starts `approved: false`. Open items: C11.

**Word lists, "Orðalisti" (2026-10-16).** Beside each card, `pnpm islenskubraut:spjold` renders
`ordalisti-<flokkur>-<stig>.pdf`. It is one A4 page of the words **new** at that level: the
level's answers that the level below does not print, so A2 and B1 stay about 30 words rather than 90. Each word has a line for the student's own language and four boxes for review on days 1, 3,
7 and 14. `newWordsAt` and `createOrdalistiDocument` are in `server/src/lib/islenskubraut-pdf.tsx`.
The build fails on a list longer than one page. The card page links it as "Orðalisti (PDF)".
**Every PDF is rendered through `renderPdf`, which reloads the fonts for each document.**
react-pdf keeps one font object per file for the life of the process, and a document rendered
after another dropped capitals from the page: the cards printed `fniviður` for `Efniviður`, and a
word list lost the `s` of `syndir` (`docs/REVIEW-QUEUE.md` D3, fixed 2026-10-16). Each document
alone was whole, which is why it would not reproduce. Do not call `ReactPDF.renderToStream`
directly; a test counts the glyphs drawn after a card and fails without the reload.
The wording is C12.

**Pictures on the A1 word list, and picture cards, "Myndaspjöld" (2026-12-24, Siggi's ruling,
C57).** Paper prints approved pictures only, and a sheet with a picture here and there reads as
unfinished. So `sheetHasPictures` (generated into both `types.ts` copies by `renderTypes()`) says
a category's A1 sheets print pictures only once **at least half of the answers on its A1 card
have an approved one**; `sheetPictures` in `server/src/lib/islenskubraut-pdf.tsx` is that rule for
the renderer. All seven categories pass since Siggi approved the pictures on 2026-12-24 (C10);
a new category prints neither until its own pictures are approved. The A1 word list prints each
word's picture before the word, with ARASAAC's credit. A list that would need pictures under 16 pt on
one page runs onto a second, the back of the same sheet, at 24 pt, so the build allows such a
list two pages and every other list one. `myndaspjold-<flokkur>-A1.pdf`
(`createMyndaspjoldDocument`) is a card per A1 word that has a picture, twelve to a page: the
picture above a dotted line and the word, so the word can be cut off and matched again. The
build fails unless its pages are the cards divided by twelve, rounded up. The card page links
"Myndaspjöld (PDF)" at A1 by the same rule and from the approved pictures alone, never from the
pictures the page shows while the drafts are live (`picture-cards.test.tsx`), since the build has
made no file otherwise. Tests hold every list to two pages and every card sheet to its pages
with **every chosen picture**, so approving one never breaks the build. In react-pdf a text placed
below the page's content area (the credit, the footer) must be `fixed`, or it moves to a page of
its own. The sheet's title and its one line of instruction were drafted by Claude (C57).

**Guessing game, "Hvað er þetta?" (2026-10-16).** An information-gap game per level, for a card
that has a file (six of the seven since 2026-12-29, when Skólinn's came off on Siggi's ruling; the
card page and the render cope with a card that has none):
`giskaleikur-<flokkur>-<stig>.pdf`, two A4 pages, cut-out cards that each name a thing in the card's
own answer words, and a question sheet with the card's questions, the candidates to cross out and
the level's frames. `content/islenskubraut/giskaleikur/<flokkur>.yaml` lists the things, the level
each starts at and its chips per question. `scripts/islenskubraut/giskaleikur.mjs` checks each file
against its card and resolves each level's game in **that level's words only**. **The build fails**
on a chip the card does not print, a chip that is the answer, fewer than four things, a thing
described by fewer than three questions, or two things described identically. The render fails on a
game that is not two pages; one of more than ten things prints its cards three abreast (Dýr has
twelve since 2026-12-24). The build generates `server/src/lib/islenskubraut-giskaleikur.ts` (the
resolved games) and `apps/islenskubraut/src/data/giskaleikur.ts` (the `confirmed` flags). The card
page links "Hvað er þetta? (PDF)" **only once a file says `confirmed: true`**, or under `?drog`. The
items and the rules text were drafted by Claude (C13). Workflow:
`content/islenskubraut/giskaleikur/README.md`.

**Talk-to-write sheets, "Frá tali til texta" (2026-10-16).** One page per card and level,
`texti-<flokkur>-<stig>.pdf`, in four steps: say it with the frames, read a model text with each
stage named, fill a gapped copy from a box of words, write your own.
`content/islenskubraut/texti/<flokkur>.yaml` holds a genre and named stages per level.
**Nobody marks the gaps:** `scripts/islenskubraut/texti.mjs` takes out each word BÍN reads as a form of
a noun, adjective or verb the card offers at that level (`hönskum` for `hanskar`), and each
multi-word chip as printed, once each. That is why the BÍN check (`pnpm islenskubraut:bin`) now also
reads the texts, and **the build fails on a text word never looked up**, so run `--fetch` after an
edit. It also fails on fewer than four gaps or two stages. The texts were checked with Greynir and
GreynirCorrect on 2026-10-16, run by hand and not part of the build. The card page links
"Frá tali til texta (PDF)" only once confirmed, or under `?drog`. Drafted by Claude (C14). Workflow:
`content/islenskubraut/texti/README.md`.

**Recordings, "Hlustaðu" (2026-10-16).** Every word, frame and worked example on the card page has a
play button once its recording is approved. There were 567 MP3s in `apps/islenskubraut/public/hljod/` (591 on 2026-12-29),
each named by a hash of its text (`clipName` in `scripts/islenskubraut/hljod.mjs`), so an edited text
needs a new one. They are **synthesised**: Reykjavík University's Talrómur C voice (CC BY 4.0) with
ice-g2p for pronunciation, by `scripts/islenskubraut/hljod/talgerving.py`. That is a Python 3.10
setup on a teacher's machine, never in CI. `content/islenskubraut/hljod/hljod.yaml` lists each clip
`true`, `false` or `rangt` (heard as wrong); **only `true` plays for students**, `?drog` plays the
rest (`DrogContext` in `Hlusta.tsx`), and the card page credits the voice whenever a clip plays.
**`stada.json` beside it is the tools' record** of each clip's audio version and its value for that
audio (`syncState` in `hljod.mjs`), written by `pnpm islenskubraut:hljod --record` and
`pnpm islenskubraut:yfirferd --apply`, never by hand. A replaced file, or a `true` with no record,
sets its clip back to `false`, and **the build fails while the record is out of date**
(`stateProblems`), so an approval is always for the audio approved. `scripts/build-all.mjs` runs
`build.mjs --check` before building the app, so `pnpm build` and `deploy.sh` refuse stale data too.
**It also fails where `hljod.yaml` disagrees with the teachers' verdicts in the record
(`hljod/mat/`)** on the audio as it is now (below), which a hand edit or a git merge can leave, **on any
`true` the record does not back with an approval of the audio as it is now** (`unbacked` in
`approvals`: a `true` carried in by a merge, across a remake or by hand cannot be told from a real
one, so only a verdict approves), and on an approved clip with no file. A text with no
clip simply has no button, so editing a card never needs the Python setup. `hlustun.py` transcribes each clip back with RU's wav2vec2 recogniser to sort the
review pages; it flags eleven of 567 over 20 % (C15). It merges into
`content/islenskubraut/hljod/hlustun.json`, which is committed, since the build turns it into
`src/data/hlustun.ts` for the listening page, with each clip's audio hash (`clipVersion`); each
reading carries the hash it heard, and one of other audio is dropped. Tiro's TTS
service, which the research named, is gone. Workflow: `content/islenskubraut/hljod/README.md`.
**`server/nginx-site.conf` gives `/islenskubraut/hljod/` its own location** (2026-10-16): a missing
clip is a 404, not the app's HTML with a 200, and clips are sent `Cache-Control: no-cache`, since a
remade one keeps its name. That is not enough: Firefox replays its own copy for a while after a
reload whatever the header says, so every page asks for a clip at `?v=<version>`, the version
`hljod.ts` carries for it (`clipsForApp`). `deploy.sh` does not install the config
(REVIEW-QUEUE A).

**Can-do statements, "Ég get…" (2026-10-16).** `content/islenskubraut/egget/<flokkur>.yaml` gives three
or four statements per level, each starting `Ég get` (`scripts/islenskubraut/egget.mjs` refuses one
that does not). `egget-<flokkur>-<stig>.pdf` has two pages: four strips for students to rate themselves
(_ekki enn_, _með hjálp_, _sjálf/ur_) and the teacher's class checklist, which says it is not for
grading. Nothing is stored. The BÍN check reads the statements. The card page links "Ég get… (PDF)"
only once confirmed, or under `?drog`. Drafted by Claude (C16); the research's "A1 · 1. stig" card
labels wait on a ruling there.

**Visible grammar on the sentence builder (2026-10-16).** `buildWords` in `smidur.mjs` builds a
sentence word by word, and each word the grammar decides carries `why`: a pronoun or `er` following
the subject, an adjective agreeing with it, or a noun in the accusative after the frame's verb. An
inflected word also carries its BÍN `lemma` and the `choices` it could have been. `buildSentence` is
that joined, and its output is unchanged. `smidur.ts` gains each level's `tables` (`wordTable`).
`Malfraedi.tsx` turns these into a line of reason per underlined word, "Allar myndir orðsins" and an
"Æfing" drill with no score. **A multi-word chip is split into words** (`á morgnana`), because
`markChanges` compares the sentence with the card word by word, and one token for the chip unmarked
every change after it. Wording is C17; it goes live with the builder (C9).

**Students' own languages, "Á þínu máli" (2026-10-16).** `content/islenskubraut/glossur/<code>.yaml`
is one language: glosses per chip, per-card `categories` overrides for a chip that means something
else on one card (`hátt`), per-question `questions` overrides for one that means two things on one
card (`sterkt` to the taste and in the nose on Matur, `hátt` loud and tall on Farartæki), `dir` for
right-to-left, and an optional `dictionary` address with `{word}`. `scripts/islenskubraut/glossur.mjs` refuses a gloss for a chip no card prints, and **an
approved language must name `approvedBy` and gloss every A1 chip**, unless it is a dictionary alone.
The card page's picker (`Mal.tsx`) offers approved languages only, drafts under `?drog`, and
remembers the choice in `localStorage`. `pl.yaml` is machine-drafted and glosses every chip at every level (A2 and B1
since 2026-10-18, when most of them showed the dictionary link alone), with Árnastofnun's
Icelandic–Polish dictionary linked per word (C18). **A new chip needs a Polish gloss in the same
change**, or `glossur.test.ts` fails; a draft is enough. **Six more languages are machine-drafted
at A1 since 2026-12-24** (`ar`, `es`, `ur`, `uk`, `ru`, `vi`: the students' first languages, 152
chips each), and Siggi ruled they show at once while the drafts are live. So **a file with
glosses that no speaker has approved must carry `machineNote`**, its own words for "machine
translation, not yet checked", which the page shows under the picker when that language is picked
(`MalNote`), with `(Vélþýðing sem enginn hefur lesið yfir.)` after it for a teacher. **A new A1
chip needs a gloss in all six too.** Arabic and Urdu verbs say who acts, so under Manneskja's
`Hún/Hann ___.` their gloss gives both forms. Who reads each language is C18.

**Skólinn, the seventh category (2026-10-16), and draft categories.** `content/islenskubraut/skolinn.yaml`
is the language of school: things in the bag, subjects, instructions (`lestu`, `berðu saman`,
`rökstyddu`), where, who and when. Its B1 frames follow WIDA's four key uses (recount, explain,
argue, discuss), and its B1-only question "Námsorð" holds the twelve most frequent nouns, verbs and
adjectives of LÍNO-2, in MÍNO order. LÍNO-2 is Sigríður Ólafsdóttir and Auður Pálsdóttir's list,
CC BY 4.0, `hdl.handle.net/20.500.12537/307`. **A category file may say `draft: true`:** the home
grid leaves it out except under `?drog`, and its card page carries a "Drög" note. `review.mjs` keeps
the key through a spreadsheet round trip. **A category file has no comment header**, since
`import.test.ts` renders each byte for byte. Drafted by Claude (C19). **Adding a category now also
means** entries in `myndir/myndir.yaml` for its A1 chips (the build fails without), and, because tests
expect one per category, a file each in `texti/` and `egget/` (a guessing game in `giskaleikur/` is
optional; the tests' `WITH_GAME` lists the cards that have one), glosses in every
glossary language (every chip in `pl.yaml`, the A1 chips in the other six), and Bildetema's address
in `tenglar/tenglar.yaml`.

**Teachers' review pages (2026-10-16).** `/islenskubraut/yfirferd` (`Yfirferd.tsx`) lists every
card's items (card, word list, guessing game, talk-to-write, can-do, builder, recordings, links,
glosses) with each one's state, links that open the drafts as students would see them and as they
print, and a note box. `/islenskubraut/yfirferd/hljod` (`YfirferdHljod.tsx`) plays every recording
with `Rétt`/`Rangt`, the recogniser's doubts first, and lists one card or one level alone
(`?stig=A1`: the recordings a student first meets at that level, `firstLevel`), since the teachers
read A1 first (2026-12-24, C57). **No server holds a review:** it is kept in the
teacher's browser (`src/yfirferd/store.ts`, `localStorage`, read back when another tab writes it
and never written back: only a change made in that tab is written) until they clear it, though
Safari on iOS drops it after seven days unvisited, which the page says, and sent,
once the teacher has typed a name, as a downloaded file or copied text. Each verdict carries the
hash of the audio it was given to and when it was given, and a verdict taken back is kept as such.
`pnpm islenskubraut:yfirferd <files> [--urskurdur "Nafn"] [--apply]`
(`scripts/islenskubraut/yfirferd-check.mjs`; `yfirferd.mjs` is the pure half) prints the notes
and every change. **`--apply` adds the files' verdicts to the committed record of every verdict
given, as a new file in `content/islenskubraut/hljod/mat/`** (`mat.mjs`), gives every
recording with a verdict on its current audio the value all the record's verdicts give it together
(`true` heard as right and never wrong, `rangt` the other way, `false` otherwise), and runs the
build, so the generated `hljod.ts` and `hlustun.ts` are committed with it and CI's `--check`
passes. So the values come from every file ever applied, on any machine; the files, gitignored
since they carry names, can be deleted once applied and their notes read. **The record is a
folder of files that are only ever added**, each named by its time and a hash of what it holds and
never changed after, so git never has two versions of one to merge: no merge, rebase or
cherry-pick can take a side of it. A `git revert`, a `merge -s ours` or a restore can still take a
file out, so the build and the scripts refuse while a file `HEAD`'s history added is missing
(`missingRecordFiles` in `mat.mjs`, from `git log --full-history -m --diff-filter=A`, so a file a
merge commit added counts too), naming the commit to restore it from. **What that cannot see:** a
commit dropped from history (`git rebase --skip`, a `drop` in `rebase -i`, `git reset`) takes its
files with nothing left to say they were there, so the tools warn when a rebase or cherry-pick
stops on a commit adding one (`skipWarning`), and `--apply` refuses to add a file while a merge,
rebase, cherry-pick or revert is open, since a later rebase that flattens a merge drops what the
merge added; and a shallow clone sees no further back than its oldest commit (`shallowNote`), so
CI's lint job, which runs `--check`, fetches the whole history. That replaced a single `mat.json` on
2026-10-17, after five review passes found ways a merge of it lost a teacher's "wrong" (taking a
side, rebases, older entries under one key, rulers). `foldRecord` joins the files, in any order:
per `[text][reviewer][audio version]` the latest entry counts (at one moment, the one that approves
least), so a verdict on one recording of a text survives one on the next; a ruling, or one taken
back (`--afturkalla`), is an entry with a time, the latest counting; every `--urskurdur` is
recorded, and one is refused on a machine whose clock is not past the reviewer's latest ruling, so
each is later than the one before it on every machine. Files are written through
Prettier, so the commit hook leaves them alone. It names nobody: a reviewer is a hash of the random
id the page gives each browser (`newId` in `store.ts`, reset by `Hreinsa allt`) and the name typed,
so two teachers who type one name stay two, as do two sharing one browser, and a file without an id
is refused. Each entry also keeps a hash of the browser alone (`browserOf`), since the page keeps
one mark per recording per browser: a later withdrawal or "wrong" from it under another name cancels
its earlier "right", so a teacher who retypes her name can still take a mark back.
It keeps what was wrong with a recording, never the notes on the cards. The result does not depend
on file order; an earlier design that compared verdict times with decision times lost a
late-arriving "wrong" silently, and one that read only the files passed let a machine holding fewer
files approve what another had heard as wrong. **After a git merge, rebase or cherry-pick that
touched them, run `--apply` with no files, before `git add`**: `hljod.yaml` or `stada.json` held
unmerged, markers or none, or added or committed with markers where git can say what they came
from (`canMergeAgain` and `mergeSides` in `scripts/islenskubraut/git.mjs`: a merge, cherry-pick,
rebase or revert open, a rebase only while git's `rebase-merge` folder exists since 2.43 leaves
`REBASE_HEAD` behind, or the merge `HEAD` that committed them; not a replayed merge or a side
already holding markers), is merged again (`mergeThreeWay` per
recording, a clash going to `false`, the real merge bases standing in for a criss-cross one), and
every value is worked out again from the record; the rest of `hljod.yaml` is as git merged it, ours
where it conflicted, and the report lists every change from `HEAD`, what students hear now. Taking a
side of either file whole can lose a hand-written `rangt` but cannot let a recording a teacher heard
as wrong play: the record holds every verdict, and the build refuses any value it does not give.
A ruler's verdict (`--urskurdur`, a name on one browser's files, in any case, and no other's)
settles a recording, every verdict it overrules is printed, and **the record keeps who rules**, so
a ruling outlasts the run that made it; of several rulings the latest decides. Per recording, a
reviewer's latest verdict counts, by their browser's clock, and editing what is wrong gives it a new
time. A page left open across a deploy that remade a recording would stamp the old version: the
listening page hashes what a clip's address holds when it plays (`versionOf` in `Hlusta.tsx`, the
same hash as `clipVersion`) and takes no verdict or note on one that differs, nor over a verdict
this browser gave other audio since the clip last played here (`blocked` in `YfirferdHljod.tsx`),
so a stale tab cannot overwrite a newer one. A play locks its row until its check is back; only the
latest play's check counts, and one that fails leaves what an earlier one found. What plays found is
kept outside the page (`src/yfirferd/heard.ts`), so leaving it within the app and coming back does
not forget a remade recording; only a reload does. The lock is `aria-disabled`, so a button that locks under the teacher's finger keeps focus. The report lists, uncounted, a
verdict on other audio given after the current one was judged, unless a later ruling decides it. Without `--apply` the command says
which files `--apply` would write, a new file of the record included. A download's name carries its time and the
start of the browser's id, so none share one, and the copied text (`Afrita sem texta`) always
carries the file's data between marker lines (`DATA_START` in `store.ts` and `yfirferd.mjs`), as
base64 in lines of 64, which an email's wrapping, `> ` quoting or non-breaking spaces leave
readable, with a `Vistist sem` line naming the file to save it as. An email with several copies
gives every one (`reviewData` returns a list). The page writes the file's `format`, the script refuses any other, and a test
holds the two constants equal. No page a student can reach links to either
page; they link to each other, and `Yfirferd.test.tsx` fails if any other file in the app quotes
their routes. A lazy page whose chunk a deploy removed reloads once (`lazyPage` in
`App.tsx`), and a page opened by a link opens at its top. A reload, a restored tab or back/forward
returns the two review pages to their place (`useKeepScroll` in `src/yfirferd/scroll.ts`, keyed by
the history entry in `sessionStorage`), which the browser alone cannot do for a page that loads
after it has tried. An entry made by a `#card` link gets a key of its own, and a page being left
never writes the next page's scroll as its place. This is the first review cycle's route, rather than
the workbook below, because the workbook carries only the card text and its instructions are
unfinished. Wording is C20.

**The builder has two keys for a frame that reads wrong with some words (2026-10-16):** `except`
leaves a frame out for the subjects listed, and `forms` fills one word of the blank in a form other
than the blank's. `loadBuilder` refuses an `except` on a fixed or person subject, one that leaves a
subject with no frame, a `forms` entry equal to the blank's own form, and `forms` on a frame with
no blank or a subject blank. Both are C9's drafted fixes.

**UNFINISHED, blocking any review by spreadsheet:** every reviewer-facing Icelandic string in
the workbook — the instruction block, the six column headers, the six column cell notes and the
Leiðbeiningar tab — is placeholder wording drafted by Claude and never reviewed. It is marked
`PLACEHOLDER ICELANDIC` in `scripts/islenskubraut/export-xlsx.mjs`. **Do not send an export to a
colleague until Siggi has rewritten it.** The instructions tell a reviewer how to add, delete and
reorder rows, so misleading wording produces a workbook the importer then refuses. Tracked in the
plan's "Unfinished — required before the first real review cycle" section, along with the fact that
nobody has yet opened an exported workbook in real Excel. **Siggi ruled on 2026-12-24 that
the teachers' review goes through the review pages only**, so the workbook stays unfinished
(`docs/REVIEW-QUEUE.md` C57).

### Deployment

```bash
./scripts/deploy.sh            # newest main, pnpm install, pnpm build, rsync, restart backend
./scripts/deploy.sh --dry-run  # the same up to the build, then only shows what would be copied
./scripts/deploy.sh --as-is    # ships this checkout as it stands, without getting main
```

`deploy.sh` gets the newest main, runs `pnpm install` and `pnpm build` itself, so there is nothing to
do first (since 2026-12-26, when a deploy from a checkout nobody had pulled put the day before's
version up again). It refuses a checkout that is on another branch, has uncommitted changes or
holds a commit that is not in main on GitHub; `--as-is` ships such a checkout on purpose.
`scripts/__tests__/deploy.test.ts` runs the script with stand-ins for `pnpm`, `rsync` and `ssh`.

**Visitor numbers** (2026-12-27): `./scripts/traffic.sh` fetches and opens the report GoAccess makes on
the server from nginx's own log; `--install` sets it up there. The pages carry no tracking, the report
is not on the web, and no visitor's address reaches GoAccess, since many visitors are students
(`docs/DEPLOYMENT.md`, "Visitor numbers").

`deploy.sh` runs on a dev machine and pushes over SSH. It does **not** install
`server/nginx-site.conf`: copy that to the server and run `sudo nginx -t && sudo systemctl reload nginx`
yourself whenever it changes.

## Open checks and decisions live in `docs/REVIEW-QUEUE.md`

Every hand check (device, screen reader, post-deploy) and every ruling waiting on Siggi is listed
there, each pointing to where its detail lives. When you finish one, tick it with the date and the
PR. When you find a new one, add it there as well as wherever else you write it up. A ruling that
exists only in a PR description or a session transcript gets lost.

## Auditing a year's games: `docs/game-audit-process.md`

The process run on Year 3 in November 2026 (Siggi, 2026-11-15): audit each game as pH Títrun
was, propose animations only where they teach, list the curriculum's gaps, write a plan, then work
it one PR at a time. Year 3's leftover gap projects are `docs/REVIEW-QUEUE.md` C25.

## Before changing a game, read `docs/README.md`

Three August-2026 review documents supersede the older per-game reviews and the year `REVIEW_TRACKER.md` files. They carry `file:line` citations and were adversarially verified:
`apps/games/1-ar/CURRICULUM_REVIEW.md` · `apps/games/ORPHANED_GAMES_ASSESSMENT.md` · `docs/FEBRUARY-DECISIONS-RECOVERED.md`

**Fixed by Phase 1 (2026-08-18)** — ph-titration's `/1000`, lotukerfið's neutron rule, the
dimensional-analysis speed-of-light key, and rafeindabygging's constant answer index.
**Fixed by Phase 1b (2026-08-18)** — B3 (Lausnir gas solubility), B8 (Takmarkandi generator), B6
(impossible molarities). Each has a test. Do not re-report any of these as live; details are in
`docs/README.md`.
**Fixed 2026-08-26** — the dimensional-analysis phantom hint penalty, in **both** places it was
advertised. The recorded fix ("deleting `:593-595` is the whole fix") was one short: the hint
_button_ said `(kostar 15% af einkunn)` as well, a second phantom penalty that disagreed with the
first. Guarded by `1-ar/dimensional-analysis/src/__tests__/hint-cost.test.ts`.

**Fixed 2026-08-26** — Lausnir's weighing premise. Each chemical now declares a `form`, and the two problem types that say "Þú leysir …" draw only solids that can be weighed out. The liquids and the one gas keep their dilution, mixing and massFromMolarity problems, which is where diluting concentrated acid from stock belongs. **The recorded note was right about the seven substances and wrong about the masses:** only `Ca(OH)₂` reached milligrams (16 mg floor, against a 0.81 g ceiling set by its 0.022 M saturation); `K₂Cr₂O₇` bottomed out at 1.44 g, comfortably weighable. Guarded by `1-ar/lausnir/src/__tests__/weighable-substances.test.ts`.

**`K₂Cr₂O₇` removed from lausnir 2026-08-26**, on Siggi's call — the pool is now 20 chemicals. Not a numbers defect: Cr(VI) is a category-1 carcinogen many Icelandic schools no longer stock, and lausnir is the one place a student is told to weigh it out and dissolve it. It is deliberately **kept** in `1-ar/nafnakerfid` (naming `Kalíumdíkrómat`) and `2-ar/redox-reactions` (the oxidation number of Cr in `Cr₂O₇²⁻`), which are paper exercises needing no bottle on the shelf. The test asserts it does not return.

**Fixed 2026-08-26 — the last two Tier-0 items, B5 and B12; the correctness list is now empty.**

- **B5, wrong compound names.** `nafnakerfid`: P₄O₁₀ `Fosfordekoxíð` → `Tetrafosfórdekoxíð`, Co(NO₃)₂ `Kóbolt` → `Kóbalt`, Fe₃O₄ `Járnoxíð (blandað)` → `Járn(II,III)oxíð`, PCl₅ `Fosfor-` → `Fosfór-`, and `naming.ts:25`'s non-word sulfur root `brennisteinið` → `súlfíð`. `molmassi`: `Natrímhýdroxíð` → `Natríumhýdroxíð`, `Vatnaglas hýdrat` → `Þvottasódi` (vatnsgler is sodium _silicate_), and the three remaining hydrates now carry their water count. Fe₃O₄'s old name **doubled as Level 3's filter flag** (`Level3.tsx:102` matched `(blandað)`), so compounds now declare `excludeFromNameBuilder` instead. The `þvottasódi` collision is resolved with it: `lausnir`'s anhydrous Na₂CO₃ (106 g/mol) is `Na₂CO₃ (natríumkarbónat)`, leaving the word for the decahydrate alone. Guarded by `compound-names.test.ts` in both games — the molmassi one reads lausnir's source, so the collision cannot come back.
- **B12, non-reduced coefficients.** `checkBalance` returns `isReduced` next to `isBalanced` and the level requires both, so `4H₂ + 2O₂ → 4H₂O` is no longer correct. The review's finding was that the convention is never checked **or mentioned**, so the instructions now state it and balanced-but-unreduced gets its own feedback instead of a bare "Rangt". Guarded by `1-ar/stilla-efnajofnur/src/__tests__/balance-checker.test.ts` — this game's **first** tests, which is how B12 survived four review iterations; it also verifies all 20 answer keys are balanced and reduced.
- **B4 and B13 were fixed earlier the same day** (PR #30), each with a test: `molmassi` derives every molar mass from `elements.ts` so a breakdown cannot disagree with its own total, and `dimensional-analysis` grades on a 1% relative tolerance through `src/utils/grading.ts`, which also reads the Icelandic decimal comma.

**Fixed 2026-08-26 — Nafnakerfið's Level 3 name builder.** 33 of the 51 compounds in its pool could not be assembled from the parts it offered, so they could never be marked correct — roughly six unanswerable questions per ten-question run. The parts were improvised from element symbols and could not express a Roman numeral, a polyatomic ion, six of the metals, or an elided prefix. `src/data/naming.ts` now declares the naming vocabulary and `segmentName` decomposes a name back into it, so the parts come from the name itself; `src/utils/nameParts.ts` holds the tray and pool logic. Fe₃O₄ returned to the pool (52 of 59; the seven excluded are the trivial names and bare elements). Three tests guard it, all verified to fail against the old builder — `name-builder`, `name-parts`, and `level3-answerable.test.tsx`, which renders the component and plays five full runs to a perfect score. **When adding a compound**, if its name needs a morpheme that is not declared, `name-builder.test.ts` fails and names it.

**Fixed 2026-08-26 — the two unshuffled option arrays.** `2-ar/kinetics` L3 put the correct option first in all 6 challenges, `2-ar/organic-nomenclature` L3 in 6 of 10; both now shuffle in a `useMemo` keyed on the challenge index, the idiom four other levels already used including kinetics' own L1. Kinetics' option `id`s double as the visible letters, so the shuffle reassigns them a/b/c/d by position — and `checkAnswer` therefore had to move to `shuffledOptions`, since the clicked id no longer identifies the same entry in the original array. An `option-order.test.tsx` in each game plays every challenge twice over; both fail against no shuffle, and the kinetics one also against that half-done fix. **Four other games still look constant in the data but shuffle at render — see `docs/README.md` before "fixing" a fifth.**

**mol↔L landed 2026-08-27, in `1-ar/molmassi`** — the gap Phase 3 found and then mis-filed as
Year-3 material. Level 2 asks it in both directions and the intro teaches it as a **fourth** key
relationship beside mass↔mól and mól↔eindir.

- The constant is **22,4 L/mól at STP, and STP is 273,15 K and 1 atm.** The school's textbook states
  it, notes that IUPAC moved standard pressure to 1 bar in 1982, and then says plainly it keeps the
  older definition. At 1 bar it is 22,7, so the conditions are printed with every question and a
  test asserts they never separate from the number. Term: `staðalmólrúmmál`.
- **`compounds.ts` now declares a `state` at STP on every compound** (`'gas' | 'vökvi' | 'fast'`),
  and the molar-volume question draws only gases. Without it the question would ask what volume a
  mole of table salt occupies — the same class of defect as `lausnir` asking a student to weigh out
  a gas. `state` describes the substance **as this game names it**, which is why `H₂O` is `vökvi`.
- **Ruled 2026-10-02 (decisions item 14):** `molmassi` named `HCl` `Saltsýra`, which is HCl(aq) —
  a solution, with no molar volume — while quoting 36,46 g/mol, the compound's molar mass, so HCl
  was kept out of molar-volume questions. It is now **`Vetnisklóríð`**, a gas at STP, and in the
  molar-volume pool. `saltsýra` and `flússýra` stay wherever the solution is meant.

**Phase 3 of the games roadmap landed 2026-08-27** — the harvest out of the frozen
`namsbokasafn-leikir`. All four rows, each with a `HARVEST.md` beside the game it touched:
25 real-world scenarios into `1-ar/dimensional-analysis`, periodic trends into `1-ar/lotukerfid`
(a fourth question type in Level 2), the subscript conversion and the superscript parser into
`1-ar/molmassi`, and the cooling direction into `1-ar/lausnir`.

**Two of the four roadmap rows had false premises**, and this is where the correction lives:
`saturation.ts`'s curves were **already shipped, digit for digit**, plus two gases the old file
never had — there was nothing to swap; and `avogadro.ts`'s g↔mol and mol↔particles already
shipped too, while **mol↔L is in neither harvested file**. That gap is real, and it is a **Year-1**
gap — Siggi's correction, 2026-08-27, replacing this file's earlier claim that it belonged with the
Year-3 gas laws, which was inferred from where the platform mentioned molar volume rather than from
the course. It is now taught in `1-ar/molmassi`. `conversionChains.ts` was deliberately not ported: `1-ar/einingakedjan` is
that file as a game, with species-tagged ratios.

**Checking harvested data against the shipped graders found four defects in shipped code**, listed
in `docs/README.md`. The largest: `molmassi` printed `× 10²³` at students and neither level's parser
could read a superscript back, so a correct answer graded as its mantissa.

**Three terminology questions the harvest raised were ruled on 2026-08-27 and are now in the table
above, enforced by `governed-terms.test.ts` like the rest:** `atómradíus`, `leysni` and `hvolf`.
The first two were applied with the harvest; `hvolf` was swept afterwards and is the one that moves
grammatical gender, so read its row before touching any string containing it.

**Phase 4 of the games roadmap landed 2026-08-27** — the four answer leaks (B14–B17), the
`FeedbackPanel` collapse, the repo-wide decimal-comma pass (B9/B10) and the empty misconception
slots. **Level gating is the one item still open, and it is a decision, not code.**

Two things from it worth knowing before touching a game:

- **Any field whose answer can be non-integer must be `type="text"` + `inputMode="decimal"`, never
  `type="number"`** — the browser eats the Icelandic decimal comma before your code runs, and no
  normalising downstream recovers it. Parse with `parseStudentNumber` from `@shared/utils`. Count
  fields (protons, electrons, molecules, coefficients) keep `type="number"`;
  `packages/shared/utils/__tests__/decimal-input.test.ts` allow-lists them by what they count and
  fails on anything new.
- **Removing an answer leak often removes the student's only route to the answer.** Masking the
  atomic masses on Lotukerfið L2 left its order-by-mass items answerable only by the rule the level
  teaches — and Ar/K and Co/Ni inside its own draw pool contradict that rule. Check for this every
  time; the route has to be put back deliberately.

**Three live defects were found doing Phase 4, none of them on the reviews' lists** — the details are
in `docs/README.md`. The largest: **B5's `Fosfór` correction was only half-applied**, reaching
`nafnakerfid/src/data/compounds.ts` but not Levels 1 and 2, which hardcode their own worked examples
and both still taught and **graded** `Fosforpentaklóríð`. A student writing the corrected name in
Level 2 was marked wrong. If you fix a name in a game's data file, grep the components too.

**Phase 5 opened 2026-09-03 with `3-ar/syrufastinn` — Sýrufastinn, the Ka/Kb node.** It is the
21st game, and the first new Y3 game since the April restructure. Four phases (Kanna, Skilja, Æfa,
Beita) on the `1-ar/einingakedjan` model, 76 tests. Read
`apps/games/3-ar/syrufastinn/README.md` before touching it; what matters platform-wide:

- **The gap it filled was real and specific.** `equilibrium-shifter` teaches equilibrium with **no
  number anywhere** — `QKComparison.tsx` compares Q and K as bar widths chosen from the shift
  direction — while `ph-titration` and `buffer-recipe-creator` both _compute_ with Ka and hand the
  student `pKa` as given data. Nothing said what Ka is, and `sýrufasti` had zero platform hits.
- **Grading is on the approximation, by the 5 % rule — Siggi's ruling, 2026-09-03**, and it is what
  keeps the chain consistent: `ph-titration` stores `initialPH: 2.87` and `11.13`
  (`data/titrations.ts:76,138`) and **both are `√(Ka·C)` values.** Grading the exact quadratic would
  have had two adjacent nodes disagree about the same beaker. A test asserts the new game reproduces
  both stored values.
- **The exact root is accepted too, with no second comparison, and the arithmetic is why.**
  `h_exact = h_approx·√(1−α)`, so the pH gap is `−½·log₁₀(1−α)` ≤ **0,0111** under the 5 % rule —
  inside the ±0,02 tolerance. **An earlier draft of that file wrote the gap as `−log₁₀(1−α)` =
  0,0223, missing the factor of ½, and built an unreachable branch on it.** If you touch
  `PH_TOLERANCE`, note it may not go below ~0,012 without marking correct quadratic solutions wrong.
- **Two defects were found in problems written the same day, both familiar shapes.** A question
  disagreed with its own grader (it asked for Ka from pH = 2,87 but stored the tidy table value
  1,8 × 10⁻⁵ instead of the 1,84 × 10⁻⁵ that pH implies — outside a 1 % tolerance), and a percentage
  question carried an absolute ±0,1 pp tolerance on an answer of 0,0011 %, which accepts a bare `0`
  — B13 exactly. **New general rule now encoded as a test:** every graded problem must reject `0`,
  double, half and `NaN`. Assert the property; do not trust the choice of comparison mode.
- **A tolerance note worth reusing:** Ka back-calculated from a two-decimal pH cannot be graded at
  1 %. Ka ∝ [H⁺]², so ±0,005 in pH is 2·ln10·0,005 = **2,3 %** in Ka before the student rounds
  anything.
- **`chain-string.test.ts` now enforces the `Námsleiðin` chain across all six Y3 games**, and that
  every game `build-games.mjs` emits has an entry. Step 4 of "Adding a new game" was written down
  and never checked. **The Y1 equivalent now exists too** —
  `1-ar/einingakedjan/src/__tests__/chain-string.test.ts`, added 2026-09-19, and the Y2 one is
  `2-ar/rafeindabygging/src/__tests__/chain-string.test.ts`, added 2026-10-01 when the Y2 chain
  moved from English labels to the hub-card names; this line said it did
  not for the rest of that day, which is how a tenth game nearly shipped with a duplicate of it.
  Its whitespace handling models how JSX renders the markup rather than merely collapsing it, and
  that is load-bearing: a rewrap can delete a space the chain needs.
- **CLAUDE.md's own Y3 chain line said `Púfferar`** — a banned form, fixed here. It survived the
  August sweep because `governed-terms.test.ts` scans `.tsx?` only, so no Markdown is covered.
  `docs/FEBRUARY-DECISIONS-RECOVERED.md:118` had explicitly named this line as part of that fix.

**Opened by it and now closed — the five acid names the platform spelled more than one way.** All
ruled 2026-09-19, swept, and each given a `governed-terms.test.ts` row: **HF** `flússýra` (was also
`Flúorsýra`/`flúorsýru`, two words inside `ph-titration` alone), **HNO₃** `saltpéturssýra` (was also
`saltpétursýru` and `salpeturssýru`), **H₃PO₄** `fosfórsýra` (the accentless `fosforsýru` at
`equilibrium-shifter/data/equilibria.ts:856` was a missed site of the B5 ruling, not a new
question), **H₂SO₄** `brennisteinssýra` (was `brennisteinsýru` in `2-ar/hess-law`), and **benzoic**
`bensósýra` (was `Benzoesýru`/`Benzoesýrustuðpúði`). `ordabok.md` had carried **no acid names at
all** before this; it now carries these five. **The HF ruling went against platform frequency**,
which stood 3 to 1 the other way — occurrence counts are evidence, not the decision.

**Still open in Phase 5, deliberately untouched:** `equilibrium-shifter` is still entirely
qualitative. The scope ruling was the weak-acid case only, so general Kc/Kp and ICE for arbitrary
equilibria remain unbuilt.

**Sýrufastinn's Ka values are now verified — 2026-09-19.** Siggi supplied Brown et al. Tables D.1
(acids) and D.2 (bases) directly, so the "not checked against the school's own copy" caveat is
retired: **all six Ka values in `3-ar/syrufastinn/src/data/acids.ts` match D.1 exactly.** Two
rulings came out of that check and are **decided but not yet built**:

- **Appendix D is authoritative** where shipped data disagrees with it — Siggi's ruling,
  2026-09-19. See the buffer/pH-titration corrections tracked in `docs/README.md`.
- **Drop any problem whose constant is not in Appendix D** — Siggi's ruling, 2026-09-19, **applied
  the same day**. **TRIS** was the case: absent from Brown entirely and shipped at two different pKa
  values (7.82 and 8.06) from an unrecorded source. Problems #13 and #27 are gone, along with the one
  Level 2 and one Level 3 puzzle that used #13, so **both levels now serve 5 puzzles rather than 6**.
  `appendix-d-conformance.test.ts` asserts TRIS does not return and carries **no exemption list** —
  apply the same test to anything new: a constant with no Appendix D row does not ship.
- **Sýrufastinn's pool: 6 → 9, all three additions ruled and shipped 2026-09-19.** D.1 settled the
  Ka disagreements that had excluded two of them — HNO₂ is 4,5 × 10⁻⁴ (against a competing
  5,6 × 10⁻⁴) and HCN is 4,9 × 10⁻¹⁰ (against 6,2 × 10⁻¹⁰) — after which what blocked them was
  naming, not chemistry: `ordabok.md` had no entry for nitrous acid, the nitrite ion, hydrocyanic
  acid or the cyanide ion, and coining them is what this file's own rule forbids. **Siggi ruled the
  four terms the same day: `saltpéturssýrlingur` (HNO₂), `nítrítjón` (NO₂⁻), `vetnissýaníð`
  (`blásýra`, HCN) and `sýaníðjón` (CN⁻)**, all now in `ordabok.md`. They get **no
  `governed-terms.test.ts` row**, because no wrong form ships — nothing on the platform said these
  words at all — the same treatment `brunaefnahvarf` and `niðurbrot` got. The near miss is already
  covered: the nitric-acid row's `/saltpétursýr/i` catches a future one-`s` `saltpétursýrlingur`
  without touching the correct double-`s` form. **The nitric-acid row did need one carve-out**,
  found by the test rather than by inspection: its accentless ban `/saltpetur/i` matched the acid's
  own **id**, `saltpeturssyrlingur`, because every id in that data file transliterates its Icelandic
  name without accents (`maurasyra`, `ediksyra`, `flussyra`). The ban is now
  `/saltpetur(?!ssyrlingur)/i`, and a dedicated test probes the carve-out from both sides — an
  exemption wider than intended stops enforcing a ruling silently. **HF needed no new term:** `flússýra` was ruled that
  day and `flúoríð` already ships six times in `1-ar/nafnakerfid`. HF and HNO₂ both break the 5 %
  rule across much of the range (HF: 2,6 % at 1,0 M to 22,9 % at 0,01 M), which is deliberate — the
  Beita phase exists to cover pairs where the approximation fails.
- **Beita is trimmed — Siggi's ruling, 2026-09-22: one rule-breaking pair per acid.** It had grown
  to 16 problems, twelve of them one generated template. It now poses 7: the four hand-written
  problems plus `APPLY_RULE_BREAKERS` in `3-ar/syrufastinn/src/data/problems.ts`, the **most dilute**
  pair of HF, maurasýra and saltpéturssýrlingur. **Most dilute is load-bearing, not taste:** near the
  5 % line the √(Ka·C) answer is within `PH_TOLERANCE` of the exact root, so on five of the old twelve
  a student who skipped the check was graded correct. `problems.test.ts` asserts the approximate
  answer is rejected on every rule-breaker posed — keep that if the selection ever changes.
- **Adding those two acids exposed a grammar defect in the game's question templates**, and the
  fix is the pattern to copy. The templates interpolated `acid.name.toLowerCase()` after `af`,
  which governs the dative, so Æfa and every Beita rule-breaker read `lausn af flússýra`. It was
  invisible while every acid in the pool was a feminine `-sýra` and unmissable once a neuter
  (`vetnissýaníð`) and a masculine (`saltpéturssýrlingur`) joined. `WeakAcid` now carries
  `nameDative` and `nameGenitive`; two tests in `problems.test.ts` hold the templates to them and
  were verified to fail against the old interpolation. **This is the concrete case behind this
  file's standing warning that a term swap in Icelandic is not a string swap** — if a data file
  feeds names into sentence templates, the cases belong in the data.

**Stig 0 — Markverðir stafir — landed 2026-09-19, in `1-ar/dimensional-analysis`.** Siggi's ruling:
significant figures live **inside Einingagreining**, not in a game of their own.

- **Einingagreining is `1-ar/dimensional-analysis`** (`GamesHub.tsx:31`), **not `1-ar/einingakedjan`**,
  which is `Einingakeðjan` (`GamesHub.tsx:66`). The 2026-09-19 session record first wrote the wrong
  one; the names differ by four letters and sit next to each other in the Y1 chain. Corrected there.
- **The gap was real and this game was the right home for it:** `Level3.tsx:167-169` already counts
  a student's significant figures and shows a red panel when they are wrong, and `challenges.ts`
  asks for "3 markverðum stöfum" in the problem text — so a student met the rule first as a mark
  against them. **The roadmap's open question of whether Levels 1–2 also grade on it is now
  settled: they do not mention significant figures at all.** Every occurrence in the game is in
  `Level3.tsx` or the data it reads, and the L3 check is feedback-only —
  `calculateCompositeScore` takes four scores and this is not one of them.
- **`utils/sigfigs.ts` works on the written string, never on a `number`,** and that is the subject
  rather than fussiness: `1200`, `1200,0` and `1,200 × 10³` are one quantity written to two, five
  and four significant figures, and a float cannot tell them apart. **Rule 4 follows the book since
  2026-10-23 (decision 32 (b)):** a whole number's trailing zeros are ambiguous, settled by standard
  form and otherwise not counted, so a trailing comma changes nothing (`1200,` is two, `60,` one).
  The game used to count them after a comma (`1200,` four).
- **`roundToSigFigs` verifies its own output and falls back to scientific notation.** A round-trip
  property test found the case: **60,221 to two significant figures cannot be written in plain
  decimal at all**, because a whole number's trailing zero does not count (rule 4), so `60` claims
  one figure. It prints `6,0 × 10¹`, and Stig 0 says why. 455 round-trip cases are asserted.
- **Grading a written answer compares the value _and_ the figure count.** `2,5` and `2,50` are the
  same number and different answers; checking value alone would accept the exact mistake the step
  exists to correct.
- **Exact conversion factors carry unlimited significant figures** and are passed as `null`, so
  `2,50 g × (1000 mg / 1 g)` keeps three. Without that a student would cap every unit conversion at
  the figures in `1000` — which is why this belongs in Einingagreining and not beside it.

**A soft hyphen got into the new Icelandic content while it was being written**, and is the reason
`packages/shared/i18n/__tests__/no-invisible-characters.test.ts` now exists. `ónákvæmasta` carried a
U+00AD mid-word: invisible in an editor, survives review, breaks search and screen readers. This is
the defect that cost the Íslenskubraut server copy months of `Orða{soft hyphen}forði`;
`scripts/islenskubraut/load.mjs` has validated the YAML since August, but **game and app source was
never covered**, which is exactly where the new one landed. The scan covers `.ts`, `.tsx`, `.html`,
`.yaml` and `.md` under the app and shared roots. **Exactly two occurrences are allowed**, both
verified: a U+200D joiner inside an emoji in `dimensional-analysis/data/challenges.ts`, and a U+00A0
in `numbers.test.ts`, which tests that `parseStudentNumber` copes with one. A third test asserts the
allow-list is not stale.

**Phase 5 continued 2026-09-19 with `1-ar/reynsluformulur` — Reynsluformúlur, the empirical-formula
node.** The 23rd game, and the second of Phase 5's four confirmed curriculum gaps to close after
Sýrufastinn. Empirical formula was absent from all three years. Read
`apps/games/1-ar/reynsluformulur/README.md`; what matters platform-wide:

- **It sits between Mólmassi and Stilla efnajöfnur** (Brown ch. 3), so the Y1 chain is nine nodes
  and every sibling's `Námsleiðin` string changed. Four of the nine wrap it across lines with a JSX
  `{' '}`, which is why doing this by eye does not scale.
- **The roadmap said "fix three data defects before porting anything", and all three were
  re-verified by arithmetic first** — two of Phase 3's four harvest rows had had false premises.
  This time `ORPHANED_GAMES_ASSESSMENT.md:338` was right on all three: `l2-1` carried water's
  percentages under hydrogen peroxide's name, `l2-5`'s stored key `NH₂O₃` was the 1,5-rounded-to-2
  mistake frozen into the answer (the data reduces to N₂H₄O₃), and `l2-10`'s numbers made the stored
  `Mg₃(PO₄)₂` unreachable.
- **One correction to that assessment:** `l2-10`'s percentages do _not_ "reduce to no whole-number
  formula at all". ×3 gives 5 : 3 : 12,95, within 0,4 % of Mg₅P₃O₁₃ — the arithmetic works and the
  chemistry does not, which an engine that only knows arithmetic cannot tell apart. `MAX_SUBSCRIPT`
  is what rejects it, not the tolerance.
- **The whole class of defect is now structurally impossible, not merely fixed.** Compounds are
  written as **formulas**; `percentComposition` derives the percentages and `deriveEmpirical`
  derives the key back from them. Nobody types a percentage, so `l2-1` and `l2-10` cannot recur; no
  key is stored, so `l2-5` cannot. **This is the pattern to copy for any game whose data is an
  arithmetic result rather than a fact.**
- **The old game's Level 3 scaffold _was_ its answer leak** — it printed `(empirical) × n =
molecular` below a live input, and 18 of 30 items exposed the answer before commit. The Æfa phase
  is the assessment's own proposed fix: the step table inverted into a live one the student fills
  column by column, nothing shown before it is earned, and feedback that names the column.

**Fixed 2026-09-19 — `buffer-recipe-creator` Level 2 graded against its own broken arithmetic.**
`data/problems.ts` stored `correctAcidMass`, `correctBaseMass`, `correctAcidMoles`, `correctBaseMoles`
and `ratio` per problem. `data-integrity.test.ts` checked the stored `ratio` against `10^(pH − pKa)`
and it always passed — but nothing checked that the moles followed from the ratio, or the masses
from the moles, and **13 of the 29 real problems had at least one that did not** (worst: #15's base
mass was `totalConcentration × molarMass`, 21.29 g, where `baseMoles × molarMass` is 11.36 g). Level 2
grades entered masses at ±5 %, so on **three of the six problems it served** a correct student was
marked wrong and the explanation then printed the false multiplication back. **Fixed by deriving** —
`engine/buffer.ts` computes all of it and the five fields are gone from the type and the data, the
same cure B4 got in `molmassi`. Level 3 was never affected; it already derived at runtime.
**`phAdjustment` is the branch to preserve if you touch this:** problem #25 weighs out _all_ the weak
acid and adds NaOH, and that model lived only in the stored numbers because `Level2.tsx` never read
the flag — deriving with the standard formula would have broken the one problem whose data was right.

**Constants are sourced, 2026-09-19 — Siggi's ruling: Appendix D is authoritative, and a constant
with no Appendix D row does not ship.** `packages/shared/data/appendix-d.ts` transcribes the Brown
et al. Tables D.1 and D.2 rows the platform uses;
`buffer-recipe-creator/src/__tests__/appendix-d-conformance.test.ts` asserts every pKa in that game
traces to one, **compared at the precision it is written to** (`7.2` is a fair one-decimal rounding of
7.2076; `10.33` is simply another book). Six values were corrected: bicarbonate 10.33 → **10.25**
(19,7 % in the required ratio), benzoic 4.19 → **4.20** in two games, citric 4.76 → **4.77**, ammonium
9.25 → **9.26**, formic 3.75 → **3.74** in two games plus hint text in three languages, and
`ph-titration/components/Level3.tsx:370`'s **student-facing reference table, where six of nine values
came from another book**. That last is the one to remember: the table is the student's route to the
answer, so check reference tables and not just data. **Formic is the internal proof** — it shares the
mantissa 1,8 with acetic, so their pKa values differ by exactly 1,000 (3,7447 and 4,7447); the
platform rounded one to 4,74 and the other to 3,75, which cannot both be right.

**Phase 5 continued 2026-09-20 with the Year-1 chapter-4 hole, shipped as BOTH deliverables** —
`1-ar/utfellingarhvorf` (Útfellingarhvörf, the 24th game) **and** Stig 0 — Rafkleyfi inside
`1-ar/lausnir`. February answered the "new game or new level?" question with _both_, and Siggi
confirmed it. This was the largest absence the August review measured: 34 greps across all twenty
shipped games returned zero for `rafkleyfi`, `botnfall`, `útfelling`, `leysnireglur` and
`áhorfendajón`, and `(aq)` appeared only in Year 3. What matters platform-wide:

- **The school's textbook settled the chain positions, so no teaching decision was needed.**
  `ORPHANED_GAMES_ASSESSMENT.md:330` offered two defensible placements and flagged it as a call for
  Siggi. The chapter numbers answer it: precipitation is **ch. 4** (`ch04/m68710`) and electrolytes
  are **ch. 11** (`ch11/m68781`), so Útfellingarhvörf sits after Stilla efnajöfnur and the
  electrolyte content goes later, in Lausnir. **The Y1 chain is now ten nodes.**
- **It is Stig 0 in Lausnir, not Stig 4**, because Siggi ruled on 2026-08-29 that there is no
  Level 4. The shape copies `1-ar/dimensional-analysis`'s Stig 0 exactly, including that its
  Icelandic is **hardcoded inside a game that otherwise uses `t()`** — writing the `pl` block would
  mean coining Polish chemistry terms against no glossary, and `useGameI18n`'s `t()` already falls
  back to Icelandic for a missing key.
- **The derive-don't-store pattern again, and it retired a whole defect class.** A scenario is two
  soluble salts and a sentence; the formulas, solubility verdicts, coefficients, all three equations
  and the spectator ions are computed. So the ancestor's worst defect is **unwritable** rather than
  fixed: it tested an Ag₂CrO₄ precipitate against a rule table with **no chromate row**, and
  `solubility()` now throws when no rule covers an anion, with a property test over the whole pool.
  `react()` likewise refuses a scenario whose reactants are not both soluble. The engine is
  exercised over **every** soluble pairing — several hundred reactions — for atom balance, charge
  balance, reduced coefficients and a net ionic equation containing no spectator.
- **Transcribe the table from the book, not from the old game.** Its six-rule paraphrase differed
  from `ch04/m68710` in four places: no chromate rule at all, sulfate exceptions missing Ag⁺ and
  Hg₂²⁺, a hydroxide exception for Ca²⁺ the book does not list, and no F⁻ row.
- **An input a student cannot physically produce is not an assessment.** The old grader compared raw
  strings against Unicode subscripts, so **six of its eight precipitates were unanswerable from an
  Icelandic keyboard**, and it set `isCorrect = true` on any submission at all. Beita has the
  student build the equation by selecting ions from a tray — the `1-ar/nafnakerfid` name-builder
  shape, which is this repo's precedent for exactly this problem.
- **Both answer leaks in the old Level 1 were structural and both are fixed by splitting a field.**
  All fifteen descriptions named the category, and the **unlit bulb rendered before the answer** —
  which is itself the picture for `órafkleyft efni`. `Solute` now carries an `observable` (shown
  first, and a test greps it for every classifying stem) and a `why` (shown after), and the bulb
  draws no verdict until an answer is in. **That test caught one of my own strings**: HCl's
  observable said `lyktarsterk`, which contains `sterk`.
- **Four terms were missing from `ordabok.md` and all four came out of the textbook, not from
  coinage** — `nettójónajafna` (23 vs 8 two-word), `heildarjónajafna` (6 vs 1), `áhorfendajón`
  (6 vs 0) and `útfellingarhvarf` (9 vs 7 `botnfalls-`). **One variant wants Siggi's confirmation
  and is not blocking:** the book's glossary headwords are the two-word `nettó jónajafna` and
  `fullkomin jónajafna` while its prose writes both solid. The solid forms were taken; both are the
  book's own, so this is spelling, not coinage.
- **Three `governed-terms` rows were added and none guards a form that ships today.** They guard the
  file this game was harvested from, which is the `enþalpía`-from-`calorimetry` trap: `rafkleyfi` is
  **masculine** (the old game said `Sterkt`/`Veikt rafkleyfi` on every answer button, and its
  `Órafkleyfi` is not a word the book uses — non-electrolyte is `órafkleyft efni`, an adjective plus
  a noun); `áhorfendajón` takes the genitive-plural link, not `áhorfanda-`; and `joðíð`, not
  `jódíð`. **`rafleiðari` and `raflausn` were checked and deliberately NOT banned** — the corpus
  uses both correctly, for _conductor_ and for _electrolyte solution_. February's ruling was that
  `rafleiðari` must not be used to **mean** electrolyte, not that the word is wrong.
- **Still open, and named in the new README:** Ksp is the sibling gap — this game is the qualitative
  question ("does a precipitate form, by rule?", Brown 4.2) and `solubility-equilibrium` is the
  quantitative one (Q vs Ksp, 17.6). They share anchor compounds, and the Ksp terminology has been
  ruled and unused since February.

**Phase 5 is complete — `3-ar/leysnijafnvaegi` landed 2026-09-20, closing the last of the four
confirmed curriculum gaps.** Ka/Kb, empirical formula, electrolytes/precipitation and now Ksp. It is
the 25th game and the quantitative half of the arc `1-ar/utfellingarhvorf` opened: that one answers
"will it precipitate?" by rule, this one by number, and they share anchor compounds deliberately.
What matters platform-wide:

- **Appendix D.3 now exists in `packages/shared/data/appendix-d.ts`** — Siggi supplied the page on
  2026-09-20. **Until then no Ksp value on the platform had a source at all**, which is precisely why
  this game could not be built earlier: the 2026-09-19 ruling says a constant with no Appendix D row
  does not ship.
- **The school's two books disagree about Ksp far more than about acids, and this is the thing to
  know before touching the data.** The Icelandic textbook has its own `Leysnimargfeldi` appendix
  (`efnafraedi-2e/02-mt-output/appendices/m68868`). Of the 33 compounds both list, **13 differ by
  3× or more** — Ca₃(PO₄)₂ by 1538×, PbCrO₄ by 1400×, BaSO₄ by 209× — and only 12 agree within 30 %.
  Brown wins by the ruling, but **a BaSO₄ molar solubility differs 14-fold between the books**, so a
  student checking the Icelandic appendix finds the game contradicting it. The pool prefers the
  agreeing compounds and every divergent one carries a written note. **Do not "correct" a Ksp against
  the Icelandic appendix** — read the note first.
- **Table D.3's starred sulfides are not ordinary rows.** The footnote gives their equilibrium as
  `MS(s) + H₂O(l) ⇌ M²⁺ + HS⁻ + OH⁻`, so the constant is a three-species product and **not**
  `[M²⁺][S²⁻]`. Computing a molar solubility for CuS as √Ksp is wrong by twenty orders of magnitude
  and looks entirely plausible. They carry `hydrolytic: true`, the pool throws on one, and two tests
  hold it — the second asserts the flags are still set, without which the first passes vacuously.
- **PbI₂ has no Appendix D row, so it cannot carry a Ksp on this platform** — the same treatment TRIS
  got in `syrufastinn`. It is Útfellingarhvörf's opening scenario, but that game is qualitative, so
  the arc still joins.
- **Two defects were found by building, not by inspection.** `precipitationOrder` had `x` and `y`
  swapped: correct for 1:1 salts, and for Ag₂CrO₄ it inverted the Mohr result the task exists to
  teach. And **the common-ion approximation is not universally safe** — for PbCl₂ it is out by 53 %,
  because its molar solubility (1,6 × 10⁻² M) exceeds the common ion added. That now uses **the same
  5 % threshold as `syrufastinn`**, so students meet one convention, not two.
- **The symbol stays `Ksp` while the word is `leysnimargfeldi`.** The Icelandic appendix writes
  `K_lm` once in its own title; the book's running text writes `K_sp` **81 times**. Same arrangement
  as `sýrufasti` and Ka. All four February Ksp terms are now in use for the first time, and the
  corpus confirms each: `mólarleysni` 33 against `mólleysni` 0, `samjónahrif` 6.
- **A text-scanning guard cannot tell a use from a mention, and that bit three times in one day.**
  `governed-terms.test.ts` and `decimal-input.test.ts` scan source _including comments_, so a
  comment explaining why a banned form is avoided fails the test it is explaining. It happened in
  `lausnir`'s electrolyte data, in this game's salt data (the Icelandic for seashells trips the
  `hvolf` ban, as `skeljabrot` already did), and in its Æfa screen. **Write the explanation without
  writing the banned string**, and say that is what you are doing.
- **The iodide ban was widened the same day it was written.** `/jódíð/i` caught only the d-spelling;
  the old Ksp game uses `Blýjóðíð` and `Silfurjóðíð`, with the correct ð and an accented ó, and
  sailed straight through. Both wrong forms carry the accented ó and the correct `joðíð` does not,
  so the ban is now `/jó[ðd]íð/i`. Same class of miss as the accentless `anoða` and `stuð` against
  `stuðl`.

**Phase 5's follow-on landed 2026-09-20 — `3-ar/jafnvaegisfasti`, Jafnvægisfastinn, the Kc/Kp and
ICE node.** The 26th game, and it closes what Leysnijafnvægi named as the largest remaining Y3 gap:
`equilibrium-shifter` taught equilibrium with **no number anywhere**. Read
`apps/games/3-ar/jafnvaegisfasti/README.md`; what matters platform-wide:

- **The Y3 chain is now eight nodes, and the new one sits SECOND — before Le Chatelier, not after.**
  The school's chapter 13 runs Efnajafnvægi → **Jafnvægisfastar** → Tilfærsla jafnvægis →
  **Jafnvægisútreikningar**, so the book puts K before Le Chatelier and the chapter numbering
  settles the position without a teaching ruling, exactly as ch. 4 against ch. 11 settled
  Útfellingarhvörf against Lausnir's Stig 0. It also repairs something already shipping:
  `equilibrium-shifter`'s Q vs K panel argues from a constant the platform had never defined.
  **One deliberate deviation, reversible and Siggi's:** the book puts ICE _after_ Le Chatelier and
  this game carries it _before_, rather than splitting one chapter across three chain nodes.
- **`equilibrium-shifter`'s node label changed from `Jafnvægi` to `Hliðrun jafnvægis`** — the book's
  own chapter-abstract wording, and the verb the game itself already used throughout. With two
  equilibrium nodes adjacent, `Jafnvægi` no longer distinguishes them. The game's title, slug and
  hub card are untouched.
- **The Appendix D ruling has no Kc analogue, and this is the substitute.** Siggi's 2026-09-19
  ruling — a constant with no Appendix D row does not ship — cannot apply here: **neither book has a
  Kc appendix**, because Ka and Ksp are quoted at one standard temperature while a general
  equilibrium constant only means anything beside the temperature it was measured at. Both books
  state Kc inside worked examples. So every constant carries a **citation to a named place in
  ch. 13**, and `sources.test.ts` refuses one without. If a Kc table is wanted instead,
  `src/data/reactions.ts` is the file it replaces.
- **Two constants carry no temperature and none was invented.** The book introduces the PCl₅
  decomposition as holding "under certain conditions" and gives the HCN example as a bare Kc.
  Writing a plausible 25 °C into either would have put an unsourced number on screen invisibly, so
  `canConvertToKp` returns false for them and they never reach the Kc-to-Kp exercise. **The
  consequence is enforced rather than documented** — which is the pattern to copy whenever a datum
  is genuinely absent rather than merely unrecorded.
- **The ICE solver bisects on the extent of reaction instead of special-casing the algebra.** Q rises
  monotonically with extent and sweeps 0 to infinity across the feasible range, so there is one root
  and bisection always finds it — for **any** stoichiometry. That is why the Beita phase can pose
  N₂ + 3H₂ ⇌ 2NH₃, whose ICE algebra is a quartic. Heterogeneous reactions are **refused**, not
  approximated: a solid is not in K, so an ICE row for one would change and never affect the answer.
- **A live defect was found in `equilibrium-shifter` while doing this, and it had shipped since the
  game was written.** `QKComparison.tsx` said **"Q eykst" for any pressure increase**. Compressing
  multiplies every concentration by the same factor f, so Q moves by f^Δn — for the Haber process
  (Δn = −2) compression makes Q **fall**, which is why the equilibrium shifts right. Of the 21
  equilibria offering a pressure stress, **10 have Δn < 0 and 4 have Δn = 0, so the sentence was
  wrong on 14 of them** — and it **contradicted the bars drawn directly above it**, which take their
  widths from the shift direction and were correct. Guarded by `qk-pressure.test.tsx`, which drives
  the real component and fails 4 of 5 against the old code. The panel renders in learning mode and
  after every wrong answer, so students met it.
- **Two terminology corrections, neither of them a new ruling — both were already in `ordabok.md`
  and nothing enforced them.** `hvarfkvóti` → **`hvarfstuðull`** for the reaction quotient (glossary
  already said so; corpus 48 to 5, and the 5 are all in the book's own Le Chatelier section, so the
  book disagrees with itself as it does over `nettójónajafna`), and `afurð` → **`myndefni`** for a
  reaction product at **68 sites across five games** (glossary already said so; corpus 324 to 92).
  Both now have `governed-terms.test.ts` rows. **`myndefni` moves gender** — `afurð` is feminine,
  `myndefni` neuter — so three agreements moved with it: `hversu mikil afurð` → `hversu mikið
myndefni`, `Kerfið eyðir henni` → `Kerfið eyðir því`, `Afurð fjarlægð` → `Myndefni fjarlægt`. The
  ban starts at a word boundary deliberately, so the book's own `lokaafurð` and `aukaafurð` pass; it
  reserves bare `afurð` for by-products and for produce in the everyday sense.
- **A lowercase grep is not a sweep.** The first pass of that rename used `grep "\bafurð"` and
  missed **16 capitalised occurrences** — `Afurðir:` at the start of a label, and one `AFURÐAR` in
  caps. `governed-terms.test.ts` matches case-insensitively and caught every one. Grep with `-i`, or
  let the guard find them.
- **`formatScientific` and `gradeScientific` moved to `@shared/utils`.** `leysnijafnvaegi` wrote
  them for Ksp and this game needs the identical printer and grader; a second copy is how two games
  come to round differently. `leysnijafnvaegi/src/engine/ksp.ts` re-exports them, so its imports and
  tests are unchanged.
- **The book has a rounding slip, recorded rather than reproduced.** Its third water-gas experiment
  prints Q = 0,48 where its own inputs give 0,4851, which is 0,49 to two figures. The conclusion is
  unaffected (Q < K either way) but the game shows its computed value, so a test says why the screen
  and the page differ in the last digit.

**Still open after it, and named in the new README — two of the four have since been closed:**
`equilibrium-shifter` is no longer the largest Y3 gap but is still entirely qualitative **(closed
2026-09-20, below)**; K's own temperature dependence (van 't Hoff) is unbuilt **(closed the same
day, in `equilibrium-shifter`)**; ICE in partial pressures works in the engine but no problem poses
it **(closed 2026-09-20, below)**; and the book's coupled-reaction rules (reverse → 1/K, multiply by
n → Kⁿ, add → multiply) are not covered — **also closed 2026-09-20, below. All four are now done.**

**`3-ar/equilibrium-shifter` is no longer qualitative — 2026-09-20.** The gap Jafnvægisfastinn's
README named as the largest one left in Y3. The game still asks the same question and the
qualitative engine is untouched; what changed is that the answer now carries the arithmetic behind
it. What matters platform-wide:

- **The equilibrium engine moved to `packages/shared/engine/equilibrium.ts`**, imported by both Y3
  nodes. Two adjacent games describing the same flask must not compute different answers about it —
  the same reasoning that moved `formatScientific` to `@shared/utils` the day before.
- **The engine's rule for what it refuses changed, and the second consumer is why.** It was
  "homogeneous only", which was right for Jafnvægisfastinn and too strict once a weak base in water
  needed solving: `NH₃(aq) + H₂O(l) ⇌ NH₄⁺ + OH⁻` is not homogeneous, but the water is a solvent
  whose amount K's own derivation already divides out. The rule is now **K must have a species on
  each side**, which still refuses `CaCO₃(s) ⇌ CaO(s) + CO₂(g)` — there K is just `[CO₂]` and there
  is no extent to solve for — and admits the solvent case. A test drives both.
- **Twenty of the thirty systems carry a sourced constant; ten carry none, by name, with a written
  reason each.** Nothing was newly sourced: the acids, bases and Ksp come from `appendix-d.ts`, the
  gas-phase Kc values from the ch. 13 citations Jafnvægisfastinn already carries, and a reaction
  written backwards takes `1/K` rather than a second lookup — a test asserts the reciprocal pair
  multiplies to 1. The ten without are the complex-ion and hemoglobin systems, the two where K has
  nothing on one side, and five the book puts no number on. **The count is asserted**, so quietly
  supplying one is a failure rather than an improvement nobody reviewed. **Since 2026-10-23 it is
  22 and 8** (decision 103): the two complex ions take Kf from the Icelandic book's appendix K
  (`m68869`), Fe³⁺ + SCN⁻ at 8,9 × 10² and the copper ammine as `Kd = 1/Kf`, with no temperature,
  since the appendix states none.
- **`packages/shared/data/thermo.ts` is new, and is NOT a second `appendix-d.ts`.** It transcribes
  the **Icelandic** book's `m68865` formation enthalpies, for a quantity Brown's Appendix D does not
  cover — so the 2026-09-19 "Appendix D is authoritative" ruling does not reach it, and nothing in
  it has been checked against Brown. Given how far the two books diverged on Ksp, that caveat is
  written into the file rather than left to memory. Two values already differ by more than rounding:
  N₂O₄ ⇌ 2NO₂ (55,3 against a stored 58) and CaCO₃ ⇌ CaO + CO₂ (191,6 against 178). Neither changes
  a sign, so no answer moved.
- **A second live defect in this game, and it did change answers.** It shipped ΔH = **+53 kJ/mol**
  for `H₂(g) + I₂(g) ⇌ 2HI(g)` — which is the enthalpy of `H₂(g) + I₂(s) → 2HI(g)`, a **different
  equation from the one it writes, draws and counts gas moles for**. For gaseous iodine the reaction
  is mildly **exothermic** at −9,5 kJ/mol, so the game answered **both temperature stresses
  backwards** on a beginner-level system. Found by deriving ΔH rather than by reading it.
- **ΔH is now derived from the formation enthalpies for all twenty reactions the table covers, and
  the stored value is held equal to the derived one by a test.** Not "agrees in sign" — one number,
  not two. That is what makes the I₂ defect unwritable rather than merely fixed, and it is the
  `1-ar/reynsluformulur` pattern applied to enthalpy.
- **Van 't Hoff is built, which closes the item the Jafnvægisfastinn README left open.** Heating or
  cooling now moves **K itself** while leaving the mixture alone; every other stress moves **Q** and
  leaves K alone. That one distinction is the topic, and the code is arranged around it.
- **"Cannot say how much" is kept distinct from "nothing happens", and that distinction is
  load-bearing.** A temperature change with no reference temperature or no derivable ΔH leaves K and
  the mixture both unmoved — numerically identical to a catalyst, and the opposite in meaning.
  Collapsing them would tell a student a heater and a catalyst do the same thing, which is precisely
  the misconception this game exists to remove. `StressOutcome` carries `kUnknown` beside `inert`
  and a test holds them apart on the same equilibrium.
- **`Bufferkerfi` → `Stuðpúðakerfi`**, and the buffer row's ban now also matches `/bufferkerfi/i`.
  The August sweep banned only the naturalised `púffer`, so the bare English loanword survived in
  two student-facing Icelandic strings. The ban names that exact compound rather than bare `buffer`,
  which is correct English and appears legitimately in dozens of comments and test names.
- **Six of the thirty slots are two reactions repeated, and that is deliberate** — the Haber process
  four times, the contact process twice, each copy framing a different question, with different
  names to match. Pinned by a test for the same reason `docs/README.md` pins the four look-alike
  option arrays: so nobody "fixes" it and so it cannot quietly grow.

**Still open here:** eight systems carry no constant (hemoglobin, the two with nothing on one side,
five the book puts no number on); the two complex ions were sourced from `m68869` on 2026-10-23.
**`thermo.ts` carries every (aq) row of `m68865` since 2026-10-23** (Siggi's ruling), save the two
garbled mercury rows; it reaches water's autoionisation (+55,83) and AgCl dissolving (+65,4), both
the same sign as before. The book has no row for the weak acids, ammonia or the complex ions in
water, so the other aqueous systems keep a stored, unsourced ΔH and stay directional, and acetic
acid keeps no temperature stress (decision 102 (b)).

**ICE in partial pressures is built — 2026-09-20, in `3-ar/jafnvaegisfasti`.** The last thing the
engine could do that nothing posed. Four problems in the Beita phase, sourced to ch. 13 like the
rest. What matters platform-wide:

- **The pressure problems run through the same screen as the concentration ones, and that is the
  teaching claim.** Nothing about the method changes when the units do — the engine never knew what
  an amount measured — so a separate screen would present ICE in atm as a second technique to learn.
  `BeitaScreen` reads a `unit` and a `constantSymbol` off the problem and labels its columns `(M)`
  or `(atm)`. The Icelandic moves with it: the 5 % rule is stated against `upphafsstyrknum` or
  `upphafsþrýstingnum`, and Q is read from `upphafsstyrkjunum` or `upphafsþrýstingunum`.
- **A solid gets no ICE row, and that is not cosmetic.** `iceTable` now omits every species outside
  K. The extent is fixed by K, which ignores the solid, so a row for it prints an arbitrary number —
  and NH₄Cl(s) ⇌ NH₃ + HCl went **negative** when the flask was charged with less solid than the
  extent consumed. A row that can go negative with nothing wrong is a row that should not be shown.
- **Total pressure is an observable, and where Δn = 0 it observes nothing.** `P_total(x) =
P_total(0) + Δn·x` exactly, so `extentFromTotalPressure` inverts a manometer reading without a
  single partial pressure being measured. Where Δn = 0 it **throws** rather than returning a number,
  and Cl₂ + Br₂ ⇌ 2BrCl is in the set for that alone: the instrument is not broken, there is simply
  nothing to measure, and the screen says so.
- **`solveExtent`'s refusal was narrowed twice, each time by a real consumer**, and the reasoning is
  written into the file so it is not tightened back. It is now "nothing in K on **either** side",
  which still refuses `CaCO₃(s) ⇌ CaO(s) + CO₂(g)` — K is just `[CO₂]` and there is no extent to
  solve for — while admitting NH₄Cl, which the book poses and which solves to √Kp per gas. The real
  obstacle there was never the rule but an **unbounded bracket**; the bisection now expands its
  bracket before it starts.
- **Two of the book's own exercises must not be reused as they look.** Its BrCl question gives 0,115
  and 0,450 atm as the pressures _in the mixture_ — equilibrium values, so it is a missing-pressure
  question and not an ICE, and solving it as one gives a different number entirely. And its H₂S
  answer, 0,0072 atm, is the **approximation** (the exercise says to assume the change is
  negligible); the exact root is 0,007118. Both round to 0,007 and the 5 % rule passes either way,
  so the test compares like with like — the same care `3-ar/syrufastinn` needed over `√(Ka·C)`
  against the quadratic.
- **A Kp-basis constant never reaches the Kc→Kp exercise**, enforced by `sources.test.ts`:
  converting a Kp the book already states as a Kp is arithmetic performed on an answer. Three of the
  four new reactions also carry no temperature, for the same reason `pcl5` and `blasyra` do not —
  the book states them without one, and inventing a plausible 25 °C would put an unsourced number on
  screen invisibly.

**Tengd jafnvægi — coupled equilibria — landed 2026-09-20, in `3-ar/jafnvaegisfasti`.** The last of
the four items that game's README opened, and the end of the Y3 equilibrium arc. What matters
platform-wide:

- **The three operations are one fact, and the teaching step says so.** Reverse an equation and K
  becomes 1/K; multiply it through by n and K becomes Kⁿ; add two and the K values multiply. All
  three fall out of K being a ratio of product terms over reactant terms — swapping the sides
  inverts the ratio, multiplying the coefficients raises every term to that power, adding
  multiplies the ratios and cancels what stands on both sides. Three formulas to memorise is the
  worse version of this.
- **No new constant was needed, and that is the point of where the problems came from.** The three
  single-operation problems transform a constant the game already sources — a transformed K is
  derived, not quoted — and the two combination problems are the book's own worked example and its
  check-your-learning. Only the cobalt pair is new data, cited like everything else.
- **The route is found, not asserted.** A problem declares the equations handed to the student and
  the equation asked about, never the answer, and `findCoupledRoute` searches for the operations at
  module load. **A problem whose target is unreachable throws on import rather than shipping** —
  `1-ar/nafnakerfid`'s 33 unspellable compounds are what that guard is for, and an author's
  assertion that a problem is solvable is not evidence that it is.
- **A test plays every problem through the real buttons, and it earned its place.** The search
  allows factors up to six while the screen offers 1, 2 and 3, so a problem needing four would be
  solvable in the data and unanswerable on screen. `coupled-task.test.tsx` reads the offered factors
  off the card rather than assuming them, and was verified to fail — naming the problem and the
  missing factor — with the buttons cut to 1 and 2.
- **Two constants at different temperatures do not combine, and the engine returns nothing rather
  than something plausible.** K is a function of temperature. The cobalt problem makes it concrete:
  its target is the water-gas shift written backwards, which the same game ships at 800 °C, and
  1/0,64 = 1,56 against 0,14 for the identical equation. Not a contradiction — the definition.
- **Adding two reactions changed an exercise nobody was looking at.** `KP_PROBLEMS` is a blanket
  filter over everything convertible, so both cobalt equilibria joined the Kc→Kp task by default,
  and both have Δn = 0 — taking it from three Δn = 0 cases in eight to five in ten. They now carry
  `excludeFromKpExercise`, the same shape as `nafnakerfid`'s `excludeFromNameBuilder`, and
  `sources.test.ts` guards the Δn spread so the next one is caught rather than noticed. **Watch for
  this whenever a data file feeds a derived set: adding a row is not a local change.**
- **Five terms, all taken from the textbook, none needing a ruling** — `tengd jafnvægi` is ch15's
  **glossary headword with a definition** and the italicised defining use in two chapters;
  `framhvarf`/`bakhvarf` are the book's own glossary definitions in ch13/m68797 and its teaching
  prose across six chapters; `umhverfa` is its word in the sentence stating rule 1; `heildarjafna`
  is its word for the combined equation.
- **`andhverfa` was a live one-game-two-words defect, at four sites.** `equilibrium-shifter` said
  `bakhvarf` in two files and `Andhverfa af …` in a third, and its equilibria data carried two more
  — one of them **English inside an Icelandic string**, `Andhverfa Water Gas Shift hvarfsins`. All
  four fixed. The ban is the whole word, and `handhverfa` (enantiomer) is excluded by the leading
  word boundary. It had a carve-out for `andhverfu hlutfalli` in `3-ar/gas-law-challenge` until
  2026-12-25, when that game took the book's words for Boyle's law: an inverse proportion is
  `í öfugu hlutfalli` there, 24 times to 0.
- **Ruled 2026-10-02 (decisions item 19):** the water-gas reaction is the compound
  `vatnsgashvarf`, which `equilibrium-shifter` had been harmonised to from `jafnvaegisfasti` because
  a genitive compound cannot be split; the corpus has neither form. A `governed-terms` row bans the
  split. Also thin: `umhverfa` has exactly
  one corpus hit, in the sentence that matters and with no competitor, but one hit is one hit.

**Prósentuheimtur landed 2026-09-22, in `1-ar/takmarkandi`** — Siggi's placement, and the book
settles it: `ch04/m68714` is one module, _Heimtur efnahvarfa_, covering limiting reactant **and**
percent yield as one continuous calculation in grams. What matters platform-wide:

- **Stig 1 and 2 count molecules; Stig 3 now weighs them.** That is the book's own progression — it
  introduces the limiting reactant with grilled-cheese sandwiches and then does the whole thing in
  grams, because no chemist counts molecules. The concept is taught as a picture and applied as a
  calculation, which is what an Apply phase is for and where the 2026-08-29 no-Level-4 ruling sends
  this material. **Siggi's call, 2026-09-22**, between that, a bridge from molecules, and a fourth
  section.
- **Atomic masses are shared now: `packages/shared/data/elements.ts`.** Two files held them —
  `1-ar/molmassi`'s `ELEMENTS` array and `1-ar/reynsluformulur`'s transcribed copy — and
  reynsluformulur's own comment explained why: "reaching across into a sibling's data directory is
  not something this repo does". **That was right about game-to-game imports and does not reach
  `packages/shared`**, which every game already imports and which already holds `appendix-d.ts` and
  `thermo.ts`. A third game needing the numbers is what made the shared home obvious; a third copy
  with a third agreement test would not have been. reynsluformulur re-exports under its old name so
  its imports and tests are unchanged, and molmassi's richer array is still pinned by the existing
  test. **That test is in `reynsluformulur/src/__tests__/problems.test.ts`** — the comment citing an
  `elements-agree.test.ts` named a file that has never existed, now corrected.
- **`packages/shared/utils/formula.ts` parses a formula and weighs it, and refuses rather than
  guesses.** An unknown symbol, a stray character and a zero subscript all throw. **Brackets are
  read since 2026-12-23** (`Fe(NO₃)₃`, for Lausnatilraunin in `1-ar/lausnir`): the number after a
  closing bracket multiplies what is inside. A bracket that does not pair still throws. **The dot
  of a hydrate is read since the same day** (`CuCl₂·2H₂O`; `formulaParts` gives the salt and its
  water apart): the number after the dot is written on the line and counts the whole part.
- **The import guard caught my own bad data.** A problem whose actual yield exceeds its theoretical
  yield throws on import, and the thermite problem was first written at 103 %. A real over-100 %
  yield means a wet or impure product, which the book raises; a generated one means the data is
  wrong, and a student cannot tell them apart.
- **`ordabok.md` already governed the whole family and nothing had ever used it** — `yield;heimtur`,
  `actual yield;raunheimtur`, `theoretical yield;fræðilegar heimtur`, `percent yield;prósentuheimtur`.
  **The book disagrees with itself here and the glossary settles it:** inside `ch04/m68714` the
  title, the learning objectives and the end-of-chapter glossary all use the `heimtur` family, while
  the running prose of the percent-yield section says `nýtni` — 17 times in the chapter. Rule 1
  decides it, `ordabok.md` not being silent, and the book's own glossary agrees. **No
  `governed-terms.test.ts` row**, since `nýtni` has zero platform occurrences. **Unconfirmed and
  Siggi's, not blocking:** `ordabok.md` writes `prósentuheimtur` where the book's glossary headword
  is the two-word `heimtur í prósentum` — the same question as `nettójónajafna`.

**ASCII-flattened Icelandic was shipping in three games, and there is now a guard — 2026-09-22.**
This is the Íslenskubraut defect found live in game source. `1-ar/takmarkandi` had **30** stripped-accent
words across its three level components, inconsistently, inside single sentences: `'Deildu fjolda
sameinda hvarfefnis med stuðli þess … hvorfin geta gerst.'`, where `stuðli` and `þess` are right,
`fjolda` and `med` are not, and `hvorfin` is a misspelling on top of the flattening.

- **The existing guards did not cover this.** `scripts/islenskubraut/load.mjs` has validated the
  YAML since August and `no-invisible-characters.test.ts` covers game source for zero-width
  characters — **neither covered stripped accents in game source**, which is exactly where the next
  one was. `packages/shared/i18n/__tests__/no-flattened-icelandic.test.ts` now does.
- **It works from a list of known words, not a rule**, and that is deliberate: nothing distinguishes
  `med` from `með` by shape, so a heuristic either misses most of them or fires on every English
  word in the file. A list that catches the defect that happened beats a rule that catches nothing.
  Extend the list when a new one appears.
- **An ASCII identifier is not flattened prose.** Every id in this repo transliterates its Icelandic
  without accents on purpose — `maurasyra`, `flussyra`, `jafnvaegisfasti`'s `'afram'`/`'afturabak'`
  — and renaming them would break stored progress and data lookups. The scan skips a quoted literal
  that is only the word.
- **A first pass claimed takmarkandi was the only game with this, and that was wrong.** The guard
  found `2-ar/redox-reactions` (five `t()` fallbacks, and it shipped both `'Halda afram'` and
  `'Halda áfram'` in one game) and `1-ar/lausnir` (its subtitle and a menu label). It also caught
  **three capitalised `Hvorfin`** my own case-sensitive sweep had missed — _a lowercase grep is not
  a sweep_, the same lesson the `afurð` rename recorded.
- **Two of its first hits were false positives of my own making**, both the use-versus-mention trap:
  a comment explaining why a banned attribute is avoided, and my `'rett'` outcome identifiers. Write
  the explanation without writing the string.

**Eight game READMEs were an unedited scaffold template, and none is now — 2026-09-22.**
`1-ar/takmarkandi` was found first; the audit that followed found seven more byte-identical copies —
`1-ar/lausnir`, `1-ar/molmassi`, `1-ar/nafnakerfid`, `3-ar/buffer-recipe-creator`,
`3-ar/equilibrium-shifter`, `3-ar/gas-law-challenge`, `3-ar/thermodynamics-predictor` — each headed
"Kvennaskólinn Chemistry Game Template" and documenting a `create-game.sh` that does not exist. All
eight now describe their game, and `packages/shared/i18n/__tests__/no-scaffold-readmes.test.ts`
fails if the template returns. **Every game has a README since 2026-11-02** (PR #137 wrote the
twelve that had none; the test does not require one). Each records the defects found while writing
it under `## Open`. The older side files beside some READMEs (`LEVEL1_README.md`, `VISUAL_COMPARISON.md`,
`PROTOTYPE_SUMMARY.md`, `TEST_LEVEL1.md`, `MIGRATION-SUMMARY.md`) are prototype notes, stale on most
specifics — read the README, not them.

**The audit found live defects, so "no known live defects" no longer holds.** Each new README's
`## Open` section carries the detail. Verified directly against the code:

- **`3-ar/gas-law-challenge` Level 1 — the default level — showed English. Fixed 2026-09-22.** All
  13 ideal-gas questions carried English `hints` and `solution.steps`, and every question rendered
  `scenario_en` under the Icelandic. All translated, `scenario_en`/`nameEn` removed, the question
  text moved to the decimal comma, and the law renamed `Kjörgaslögmálið` per `ordabok.md`; guarded by
  `icelandic-text.test.ts` and a `governed-terms` row. Question 14's mL answer was labelled `L`; fixed the
  same day by `answerUnit`, which takes the unit the question states the variable in, guarded by
  `answer-unit.test.ts`. Numbers formatted on screen moved to `formatDecimal` the same day, guarded by its `decimal-comma.test.ts`.
- **`3-ar/equilibrium-shifter`'s Keppnishamur could never be unlocked — fixed 2026-10-23.** The
  gate needs `problemsCompleted >= 5`, and that count was written only at the end of a challenge
  round. Siggi ruled that each counted right Lærdómshamur answer adds one (decision 101 (a)),
  guarded by `learning-count.test.tsx`.
- **`3-ar/thermodynamics-predictor` id 25 stored ΔH = −137 kJ/mol for C + ½O₂ → CO — fixed
  2026-09-22.** That was CO's ΔG°f; its ΔH°f is −110,5, so the game showed ΔG° = −163,8 instead of
  −137,2. Now −110,5, guarded by `co-enthalpy.test.ts`, which also checks the game's ΔG° at 298 K
  lands on ΔG°f(CO). **Since 2026-10-03 (decision 9 (a), PR #85)** the game's ΔH comes from
  `packages/shared/data/thermo.ts` for the 25 reactions the book's table reaches, ids 12 and 21
  included (191,6 and −55,3); the five it cannot reach are pinned by `formation-enthalpy.test.ts`.
  `2-ar/hess-law` reads the same table, so its Level 3 CaCO₃ answer is the book's +191,6. ΔS is
  still the game's own.
- **`3-ar/buffer-recipe-creator` Level 2's hint tiers were not derived with the rest — fixed
  2026-09-22.** On three of five puzzles a student who copied the revealed solution was marked
  wrong. Every number in the hints and explanation now comes from `solveBuffer`, guarded by
  `level2-hints.test.ts`; the stale ammonium 9,25 is gone from all three levels' text, and
  `appendix-d-conformance.test.ts` now scans hint text as well as numeric fields.
- **`1-ar/nafnakerfid` Level 2 strips accents before comparing**, so the recorded claim that it
  graded the corrected `Fosfór` spelling wrong is overstated — it accepted both, and accepts any
  accentless name.

**`formatDecimal` now exists in `@shared/utils`, beside `parseStudentNumber`** — the printing half
of the decimal-comma pass, added 2026-09-22. Four games now print every number a student reads with
a comma, each guarded by its own `decimal-comma.test.ts`: `3-ar/buffer-recipe-creator`,
`3-ar/gas-law-challenge`, `1-ar/molmassi` (which also lost its float noise — HCl's molar mass had
shown as `36.458000000000006 g` — and prints Avogadro-scale values through `formatScientific`) and
`1-ar/lausnir`. **Every game was audited on 2026-11-02, and none shows a decimal point.** Nine
games carry a `decimal-comma.test.ts` by now (the four above, plus `lotukerfid`, `jafnvaegisfasti`,
`leysnijafnvaegi`, `ph-titration` and `thermodynamics-predictor`); the rest print through a local
`fmt` that swaps the comma in, or print no decimals. Replaying every path in
`e2e/mobile-game-screens.ts` found 1 554 decimals on screen across 20 games, all with a comma, and
`e2e/mobile-games.spec.ts` now fails on any screen whose text has a full stop between two digits.
The one trap found was latent: molmassi's moles-of-atoms worked solution printed the raw `mass`,
whole numbers today, and now prints `massLabel`. English fields (`hintsEn`, `…En`, the `en`
blocks) keep their full stop, and so do factor strings the data tests multiply out
(`dimensional-analysis`' `1 míla / 1.609 km`, printed through `withDecimalComma`). Use
`formatDecimal` rather than a new local `fmt`.

Reported by the audit and recorded in the READMEs, not independently re-verified: ungoverned
terms in `thermodynamics-predictor` (enthalpy loanword in t-spelling, four names for entropy).
The audit's other three reports are closed: points and streaks in practice modes and
`nafnakerfid`'s wrong menu score denominators went with decision 1 (PR #85), and `lausnir`'s dead
`needScore` strings are gone, as is its unused `utils/scoring.ts`. Two
misspellings in `equilibrium-shifter` (`hvarfstuðullinn` with a stray `a`, `efni` with an accent)
were fixed with the audit.

The former "`challenges.ts:354` is unsatisfiable" claim was retired Aug 2026 by executing `Level3`'s grading path — see `docs/README.md`. Do not reinstate it.

The current work order for these lives in `docs/plans/2026-08-16-games-roadmap.md`.

## Icelandic terminology is governed, not chosen per-game

`packages/shared/i18n/ordabok.md` is the authority — it was moved into the shared library deliberately. When a term is disputed, resolve in this order:

1. `packages/shared/i18n/ordabok.md`
2. `namsbokasafn-efni`, the school's textbook corpus (`grep -roi "<stem>[a-uáéíóúýþæö]*" --include=*.md . | wc -l`). **Corrected 2026-09-20: it IS reachable from a cloud session** — `git clone https://github.com/SigurdurVilhelmsson/namsbokasafn-efni.git` works through the git proxy, and the 2026-09-20 rulings were all taken from it that way. This line used to say it was a local checkout only, and that claim cost earlier sessions rulings they could have made themselves. **Two cautions when you clone it.** Grep `books/efnafraedi-2e/02-mt-output/` and nothing else: the tree also holds `.backup-*` directories whose hits double-count (`nettójónajafna` reads 28 across the whole clone and 23 in the live text). And the book can disagree with itself — its glossary headwords are `nettó jónajafna` and `fullkomin jónajafna` while its prose writes both solid; prefer running prose and say which you took
3. Ask Siggi — only where both are silent or they disagree

**Applied 2026-08-26 (roadmap Phase 2) and now enforced by a test.** All eight terms below are
corrected in the shipped source, and `packages/shared/i18n/__tests__/governed-terms.test.ts` fails
if a banned form reappears anywhere under `apps/games`, `apps/landing/src`, `apps/islenskubraut/src`
or `packages/shared/components` — including in text no screen currently renders, since a wrong term
parked there ships the moment someone wires it up. (The games' own translation blocks, where most
such text lived, went on 2026-12-24.)

**It scans `.html` as well as `.tsx?`, since 2026-09-19.** The tsx-only scan had never read a game's
`index.html`, which holds the browser-tab `<title>` — so `3-ar/buffer-recipe-creator` shipped
**`Púfferuppskrift`** in the one string every student's browser tab shows, straight through the
August `stuðpúði` sweep. Fixed to `Stuðpúðasmíði`, matching its hub card and in-game header, and the
widened scan is verified both ways. **Markdown is still not covered**, which is the same blind spot
that let this file's own Y3 chain line say `Púfferar` until September.

| Concept               | Use           | Never                                  | Grammar note                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------- | ------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| atomic number         | `sætistala`   | `atómnúmer`, `raðtala`                 | Feminine, where `atómnúmer` was neuter — nom `sætistala`, def. `sætistalan`, acc. def. `sætistöluna`, dat. `sætistölu`. Determiners change with it (`þeim atómnúmeri` → `þeirri sætistölu`)                                                                                                                                                                                                                                    |
| enthalpy              | `vermi`       | `skammtavarmi`, `enþalpía`, `entalpía` | **Not masculine, whatever this note said until 2026-09-23** — the book agrees it as a neuter (`gufunarvermið`, `hátt brunavermi`, gen. `-vermis`), so check agreement when swapping it in. `enþalpía` is an old-repo `calorimetry` coinage — do not import it if that game is ported; `entalpía` is its t-spelling, found in `thermodynamics-predictor`                                                                        |
| spontaneous           | `sjálfgengur` | `sjálfspyrjandi`, `sjálfviljugur`      | `sjálfgengur` (m) / `sjálfgeng` (f, and n.pl) / `sjálfgengt` (n)                                                                                                                                                                                                                                                                                                                                                               |
| spontaneity           | `sjálfgengi`  | `sjálfviljugheit`, `sjálfvilji`        | Neuter, where `sjálfviljugheit` was being treated as feminine — its adjectives change too (`er röng` → `er rangt`)                                                                                                                                                                                                                                                                                                             |
| cathode               | `katóða`      | `kaþóða`                               | Same declension; the correction is only þ → t. `anóða` was already correct                                                                                                                                                                                                                                                                                                                                                     |
| buffer                | `stuðpúði`    | `púffer`                               | Masculine, where `púffer` was neuter in some strings — adjectives change (`Súrt púffer` → `Súr stuðpúði`). Compounds take the genitive stem `stuðpúða-`: `stuðpúðalausn`, `stuðpúðageta`, `stuðpúðasvæði`. Plural `stuðpúðar`                                                                                                                                                                                                  |
| balance (an equation) | `stilla`      | `jafna` (as a verb)                    | **Siggi's ruling, 2026-08-26** — `ordabok.md` was silent and the platform shipped both words. `að stilla efnajöfnu`, `Stilltu jöfnuna`, `stillt efnajafna`, `óstillt efnajafna`. The Y1 game is now **Stilla efnajöfnur**. Unrelated and correct: the **noun** `jafna` (an equation), `jafnvægi` (equilibrium), `jafnast út` (to cancel out), `þrýstijafnaður` (pressurised)                                                   |
| carbon dioxide        | `koldíoxíð`   | `koltvísýringur`                       | **Siggi's ruling, 2026-08-26** — `ordabok.md` was silent and the platform shipped both words: `nafnakerfid` taught `koldíoxíð`, nine other games said `koltvísýringur`. Neuter, where `koltvísýringur` was masculine, so the cases change with it: acc. `koldíoxíð`, dat. `koldíoxíði`, gen. `koldíoxíðs` / def. `koldíoxíðsins`. **Unrelated:** `kolsýringur` is CO, not CO₂ — and CO is now `kolmónoxíð` (2026-10-02, below) |

| atomic radius | `atómradíus` | `atómgeisli` | **Siggi's ruling, 2026-08-27**, agreeing with `ordabok.md` (`atomic radius;atómradíus`) and the corpus (23 vs **0**). Both masculine, so agreement is unaffected. `atómgeisli` was an old-repo coinage that arrived with the periodic-trends harvest |
| solubility | `leysni` | `leysigeta`, `leysanleiki` | **Siggi's ruling, 2026-08-27**, agreeing with `ordabok.md` (`solubility;leysni`) and the corpus (260 vs **0**). Both feminine, and `leysni` does not decline in the singular oblique cases, so nothing around it moves — the easiest swap in this table. The adjective for soluble has the row below |
| soluble / insoluble | `auðleystur` / `torleystur` | `leysanlegur`, `óleysanlegur` | **Siggi's ruling, 2026-12-24** ("Auðleyst is the official translation of soluble, and torleyst is the official translation of insoluble"), keeping `ordabok.md` (`soluble;auðleystur`, `insoluble;torleystur`) against the book's solubility table and against the games, which said `leysanleg-` 31 times and `óleysanleg-` 18 in `1-ar/utfellingarhvorf`, `1-ar/lausnir` and `3-ar/leysnijafnvaegi`. Both decline as participles and agree with what they describe: `auðleystur` (m), `auðleyst` (f and n), plural `auðleystir` / `auðleystar` / `auðleyst` — `sölt eru auðleyst`, `hýdroxíð eru torleyst`, `AgCl er torleyst`; comparative `auðleystari`, superlative `auðleystastur`. An option label is `Auðleyst` or `Torleyst`. **Not a string swap everywhere:** `torleyst` says a salt dissolves with difficulty, not that it does not dissolve, so `3-ar/leysnijafnvaegi`'s line that the Year 1 word "is not quite true" became `Það leysist samt, bara mjög lítið`. The ban is the old stem, so it also catches the negated word and compounds. **Unrelated and left alone:** the noun `leysni` and the verb `leysast upp` |
| electron shell | `hvolf` | `skel`, `rafeindaskel`, `undirskel` | **Siggi's ruling, 2026-08-27**, agreeing with `ordabok.md` (`shell;hvolf`) and the corpus (133 `hvolfi` + 33 `gildishvolf` vs 7 `skelja`). **Neuter, where `skel` was feminine — the largest agreement change in this table.** `fulla ystu skel` → `fullt ysta hvolf`; `í ystu skel` → `í ysta hvolfi`; `fullrar ystu skeljar` → `fulls ysta hvolfs`; `allar skeljar fylltar` → `öll hvolf fyllt`. Declension: `hvolf` / `hvolf` / `hvolfi` / `hvolfs`, plural `hvolf` / `hvolf` / `hvolfum` / `hvolfa`. **Unrelated and left alone:** `skeljabrot` (seashell fragments) in `nafnakerfid` **Electrons are `á` a shell (Siggi, 2026-12-29):** `rafeindirnar á ysta hvolfinu`, `Rafeindir á hvolfum: 2, 8, 1`, `rafeindapör á gildishvolfi`, in every game; the examples above with `í` are from before. A subshell or an orbital belongs to a shell and keeps `í` (`4s er í fjórða hvolfi`) |
| stoichiometry | `hlutfallaefnafræði` | `stökjómetría`, `Stökefnafræði`, `stækifræði` | **Siggi's ruling, 2026-08-27** — `ordabok.md` was silent and the platform shipped **three** words for one concept, the widest split yet found: `stökjómetría` on the hub card every student passes through (`GamesHub.tsx:57`) and in `1-ar/takmarkandi`, `Stökefnafræði` in `2-ar/hess-law`'s chain chip, `stækifræði` in `1-ar/stilla-efnajofnur`'s subtitle. Feminine, and like `efnafræði` it does **not** decline in the singular — nom/acc/dat/gen all `hlutfallaefnafræði` — so this is the one ruling in this table that is a pure string swap in every case. Now `stoichiometry;hlutfallaefnafræði` in `ordabok.md` |
| anode / cathode | `anóða` / `katóða` | `kaþóða`, **`anoða`**, **`katoða`** | **Extended 2026-08-27.** The original `kaþóða` → `katóða` ruling banned only the þ-for-t spelling and recorded that "`anóða` is already correct". It was not: the **accentless** `anoða` and `katoða` survived in `2-ar/redox-reactions`'s `ElectrochemicalCell.tsx:377` aria-label precisely because no banned form matched them. Both vowels carry an acute, and compounds keep it (`fórnaranóða`). Declension is unaffected — this is spelling only |
| galvanic cell | `galvaníker` | `galvaníhlað`, `galvanískur klefi`, `galvaníklefi` | **Siggi's ruling, 2026-11-15: the book's `galvaníker`, replacing `galvaníhlað`.** Both are neuter (dat `galvaníkeri`, gen `galvaníkers`), so nothing around it moves; what follows is the history of the August ruling it replaces. **Siggi's ruling, 2026-08-27** — `ordabok.md` was silent on this one, though it already carried three sibling cells (`electrolytic cell;rafker`, `half-cell;hálfker`, `fuel cell;efnarafall`). **The compound absorbs the adjective**, so any `galvanísk-` form is now wrong: not `Galvanískur klefi` but `Galvaníhlað`. Neuter, where `klefi` was masculine — nom/acc `galvaníhlað`, dat `galvaníhlaði`, gen `galvaníhlaðs`. All four shipped strings read `Galvanísk klefi`, which was ungrammatical even on the old noun. **See the electrochemical cell row below:** `Rafefnaklefi` at `ElectrochemicalCell.tsx:380` was ruled on two days later, and bare `klefi` is now banned outright |
| electrochemical cell | `rafefnahlað` | `rafefnaklefi`, and bare `klefi` | **Siggi's ruling, 2026-08-29**, completing the pair with `galvaníhlað`. The one shipped use was `Rafefnaklefi` in the SVG `<title>` of `ElectrochemicalCell.tsx:380` — **the same diagram whose `aria-label` four lines above says `Galvaníhlað`**, so the component named one picture two ways. Neuter, like `galvaníhlað`: nom/acc `rafefnahlað`, dat `rafefnahlaði`, gen `rafefnahlaðs`. Bare `klefi` is now banned outright, since no chemistry term on the platform uses it. **Settled, do not re-raise:** `ordabok.md` keeps `electrolytic cell;rafker` and `half-cell;hálfker` on the `-ker` pattern — Siggi's ruling, 2026-08-29. So the genus is `-hlað` while one of its two species is `-ker`, and that is deliberate, not drift. Neither `-ker` term ships today; when electrochemistry content grows, use them as the official glossary gives them |
| combustion reaction | `brunaefnahvarf` | — | **Siggi's ruling, 2026-08-27.** Distinct from the existing `combustion;bruni`, which names the process; `brunaefnahvarf` names the reaction type. Nothing shipped is wrong, so there is no banned form and no test row yet — the glossary entry is there for the Phase 5 content that will need it |
| decomposition | `niðurbrot` | — | **Siggi's ruling, 2026-08-27**, beside the existing `decomposition reaction;niðurbrotsefnahvarf`. Neuter. The one shipped use (`hess-law/src/i18n.ts:97`, `fyrir niðurbrot kalsíumkarbónats`) already agrees with it. No banned form, so no test row |
| synthesis / synthesis reaction | `samruni` / `samrunaefnahvarf` | — | **Siggi's ruling, 2026-08-29**, completing the five reaction-type names. Nothing shipped uses either, so no banned form and no test row. **Note the neighbour:** `ordabok.md` already carries `nuclear fusion;kjarnasamruni`, which is the same root qualified — `samruni` alone is synthesis, `kjarnasamruni` stays nuclear fusion |
| single / double displacement | `einfalt skiptihvarf` / `tvöfalt skiptihvarf` | — | **Siggi's ruling, 2026-08-29.** Nothing shipped uses either. **The qualifier is load-bearing:** `ordabok.md` already carries `substitution;skiptihvarf`, so bare `skiptihvarf` means substitution and only the qualified forms name the displacement reactions. Do not shorten either in prose |
| acid dissociation constant | `sýrufasti` | `sýrustuðull` | **Siggi's ruling implicit in the 2026-09-03 Ka/Kb rulings**, and `ordabok.md` already carried `acid dissociation constant;sýrufasti`. Masculine — nom `sýrufasti`, acc/dat/gen `sýrufasta`, def. `sýrufastinn`. Had **zero** occurrences platform-wide until `3-ar/syrufastinn` shipped: the platform used Ka in three games without ever naming it. The `-fasti` pattern is the platform-wide one (`jafnvægisfasti`, `hraðafasti`, `myndunarfasti`, `klofningsfasti vatns`); a `-stuðull` names a coefficient, not a constant. **The ban stops at `stuð`, not `stuðl`** — `stuðull` is `stuð`+`ull` in the nominative and `stuðl-` only in the oblique cases, so the shorter stem would have missed the commonest form (found by probing, and the same class of miss as the accentless `anoða`). A lookahead exempts `maurasýrustuðpúði` / `sítrónusýrustuðpúði` in `buffer-recipe-creator`, where the match is only the seam between an acid name's genitive and `stuðpúði` |
| base dissociation constant | `basafasti` | `basastuðull`, `basaklofningsfasti` | **Siggi's ruling, 2026-09-03**, completing the pair. Masculine, same declension as `sýrufasti`. Now `base dissociation constant;basafasti` in `ordabok.md`, where there had been no entry at all. **Do not build it from `klofningsfasti`:** that name is taken by `klofningsfasti vatns` (Kw), and reusing it for Kb would name two different constants the same thing |
| percent dissociation | `klofnunarhlutfall` | `klofnunarprósenta`, `sundrunarhlutfall`, `sundrunarprósenta`, **`jónunarprósenta`** | **Siggi's ruling, 2026-09-03.** Neuter — nom/acc `klofnunarhlutfall`, dat `klofnunarhlutfalli`, gen `klofnunarhlutfalls`, def. `klofnunarhlutfallið`. **Read this row before 'correcting' it:** `ordabok.md`'s near neighbours `mass percentage;massaprósenta`, `volume percentage;rúmmálsprósenta` and `percent yield;prósentuheimtur` all use `-prósenta`, so `klofnunarprósenta` looks like the consistent form. It is not the ruling — this one is built on the existing `dissociation;klofnun`. `jónunarprósenta` is banned for a different reason: it is what the February old-repo game `ka-kb-jafnvaegi` called its Level 3 (`docs/FEBRUARY-DECISIONS-RECOVERED.md:280`), so it arrives with that game if it is ever ported — the same trap as `enþalpía` from `calorimetry` |
| electrolyte | `rafkleyfi` (m) / `órafkleyft efni` | **`Sterkt rafkleyfi`**, **`Veikt rafkleyfi`**, **`Órafkleyfi`** | **Taken from the textbook, 2026-09-20** — `ordabok.md` already carried both `electrolyte;rafkleyfi` and `nonelectrolyte;órafkleyft efni`, and the corpus settles the gender the glossary does not state. **Masculine**: `sterkur rafkleyfi` (9 corpus hits), `sterkir`/`veikir rafkleyfar`, dat. sg. def. `rafkleyfanum`. The old repo's `jonir-i-lausn` said `Sterkt`/`Veikt rafkleyfi` on **every Level-1 answer button**. Non-electrolyte is an **adjective plus a noun**, not a noun: `órafkleyft efni`, `órafkleyf efni` in the plural — the old file's `Órafkleyfi` is not a word the book uses. **Nothing wrong ships**; the row guards the harvest source. **Deliberately not banned:** `rafleiðari` (a conductor — the corpus uses it for the conductor/semiconductor/insulator trio) and `raflausn` (an electrolyte solution, e.g. the acid in a battery). February's ruling was that `rafleiðari` must not be used to _mean_ electrolyte |
| spectator ion | `meðjón` | `áhorfendajón`, `áhorfandajón`, `áhorfsjón` | **Siggi's ruling, 2026-11-14**, replacing `áhorfendajón`, which had been taken from the textbook on 2026-09-20 (corpus 6 to 0). `ordabok.md` now carries `spectator ion;meðjón`. Feminine like `jón`: nom `meðjón`, acc. def. `meðjónina`, dat. pl. `meðjónum`, gen. pl. `meðjóna`, pl. `meðjónir`, def. pl. `meðjónirnar`. Swept the same day in `1-ar/utfellingarhvorf`, `3-ar/ph-titration`'s Nærmynd and the 2-ar `hlutleysing_syru` lab-report rubric, which said `áhorfsjón`. Notes elsewhere in this file that say `áhorfendajón` record the September ruling and are history |
| iodide | `joðíð` | `jódíð` | **2026-09-20**, and this one was already right everywhere it shipped — `nafnakerfid`, `kinetics` and `equilibrium-shifter` all say `joðíð`, and the corpus is **54 to 0**. The row exists solely because the old repo's `jonir-i-lausn` says `jódíð` four times and it lands on **the very reaction the textbook uses as its worked example**, PbI₂. Spelling only; no agreement change |
| net ionic equation | `nettójónajafna` | — | **Taken from the textbook, 2026-09-20.** Feminine weak, like `jafna`: nom `nettójónajafna`, obl. sg. `nettójónajöfnu`, def. `nettójónajafnan`, pl. `nettójónajöfnur`, dat. pl. `nettójónajöfnum`. Nothing shipped used the concept at all, so there is no banned form and no test row. **One variant is unconfirmed and is Siggi's call:** the book's _glossary headword_ is the two-word `nettó jónajafna`, while its _running prose_ is 23 to 8 for the solid compound. The solid form was taken, matching `ordabok.md`'s `jónajafna` and `sameindajafna`. Same question, same answer, for `heildarjónajafna` (6 to 1 against the glossary's `fullkomin jónajafna`) |
| precipitation reaction | `útfellingarhvarf` | — | **2026-09-20**, resolving a split the corpus itself carries: `útfellingarhvarf` 9, `botnfallshvarf` 7. `ordabok.md`'s existing pair decides it — `precipitation;útfelling` names the **process** and `precipitate;botnfall` names the **solid**, so the reaction is built on the first. Neuter, like `efnahvarf`: nom/acc `útfellingarhvarf`, dat `útfellingarhvarfi`, gen `útfellingarhvarfs`, pl. `útfellingarhvörf`. Nothing shipped used either word, so no banned form and no test row — but **do not shorten it to `botnfallshvarf`**, which is the form the old repo's game used |
| product | `myndefni` | **`afurð`** (bare) | **2026-09-20, and nothing was newly ruled** — `ordabok.md` has said `product;myndefni` all along and the corpus agrees **324 to 92**, but the platform shipped `afurð` at **68 sites across five games** (`equilibrium-shifter` 33, `hess-law` 18, `kinetics` 8, `takmarkandi` 8, `einingakedjan` 1) and `myndefni` at 3. **Feminine to NEUTER, so this is not a string swap** — nom/acc/dat `myndefni`, gen `myndefnis`, pl. `myndefni`/`myndefni`/`myndefnum`/`myndefna`, def. sg. `myndefnið`. Three agreements moved with the noun: `hversu mikil afurð` → `hversu mikið myndefni`, `Kerfið eyðir henni` → `Kerfið eyðir því` (a pronoun standing for the noun), `Afurð fjarlægð` → `Myndefni fjarlægt`. **The ban starts at a word boundary on purpose:** the book's own `lokaafurð`, `aukaafurð`, `brunaafurðir` and `klofnunarafurðir` are correct and still pass — it reserves bare `afurð` for by-products and for produce in the everyday sense. `lokafurð` (missing an `a`, 0 corpus hits against 5) was corrected to `lokaafurð` at the same time |
| reaction quotient | `hvarfstuðull` | `hvarfkvóti` | **2026-09-20**, and also already governed: `ordabok.md` carried `reaction quotient;hvarfstuðull` while `equilibrium-shifter`'s `QKComparison.tsx` said `hvarfkvóti`. Corpus **48 to 5** — and note _where_ the 5 are: the book uses `hvarfstuðull` throughout its teaching sections (`ch13/m68798`, `ch13/m68801`, including the glossary definition of `jafnvægisfasti`) and slips into `hvarfkvóti` only in its Le Chatelier section, so it disagrees with itself exactly as it does over `nettójónajafna`. Running prose in the section that defines the term wins. **This does not conflict with the `sýrufasti` row's `-fasti` against `-stuðull` argument** — Q is precisely the quantity that is _not_ constant, so the split is what makes the pair legible: `jafnvægisfasti` for K, `hvarfstuðull` for Q. Masculine: `hvarfstuðull` / `hvarfstuðul` / `hvarfstuðli` / `hvarfstuðuls`, def. `hvarfstuðullinn`. The `ordabok.md` headword was `reaction Quotient` with a stray capital and is now lowercase, matching every other entry |
| reverse reaction | `bakhvarf` (og `framhvarf`) | **`andhverfa`** um efnahvarf | **Taken from the textbook, 2026-09-20**; `ordabok.md` was silent and now carries `forward reaction;framhvarf` and `reverse reaction;bakhvarf`. The pair is the book's own **glossary definition** wording (`ch13/m68797` defines `jafnvægi` and `afturkræft efnahvarf` with it) and its teaching prose across six chapters, **20 hits to 15**; `andhverft hvarf` appears 4 times, all inside end-of-chapter problems in one module. The pair also reads as a pair: `fram-` against `bak-`. Neuter, like `efnahvarf`: `bakhvarf` / `bakhvarf` / `bakhvarfi` / `bakhvarfs`. **This was live, not a precaution** — `3-ar/equilibrium-shifter` said `bakhvarf` in `App.tsx` and `QKComparison.tsx` and `Andhverfa af …` in `NumbersPanel.tsx`, plus two more in its equilibria data, one carrying **English** (`Andhverfa Water Gas Shift hvarfsins`) inside an Icelandic string. **Read the regex before narrowing it:** the ban is the whole word, and `handhverfa` (enantiomer, ch19) is excluded by the leading word boundary. **An inverse proportion is `öfugt hlutfall`** (`í öfugu hlutfalli`, the book 24 to 0); `3-ar/gas-law-challenge` said `andhverfu hlutfalli` behind a carve-out until 2026-12-25. A first draft matched only `andhverf-` followed by a reaction or `af`, and it missed two of the four shipped sites. **Unrelated and separate:** `umhverfa` is the reciprocal of a **number**, which is what a reversed reaction's K is, and is the book's word in the sentence that states that rule |
| ideal gas law | `kjörgaslögmálið` | `lofttegundalögmál` (as in `Tilvalin lofttegundalögmál`) | **2026-09-22, not a new ruling** — `ordabok.md` has carried `ideal gas law;kjörgaslögmálið` and `ideal gas;kjörgas` all along, and `3-ar/jafnvaegisfasti` already wrote `kjörgas-`, while `3-ar/gas-law-challenge` said `Tilvalin lofttegundalögmál` at four sites including its Stig 1 heading. Neuter and definite: nom/acc `kjörgaslögmálið`, dat `kjörgaslögmálinu`, gen `kjörgaslögmálsins`. The ban is on the compound, not on `tilvalin`, which is an ordinary adjective |
| tetrahedron | `ferflötungur` / `ferflötungslaga` | `fjórflötungur` | **2026-09-23, rule 1**: `ordabok.md` gives both (`tetrahedral;ferflötungur`, `tetrahedral;ferflötungslaga`), and so does the book's own glossary — the headword in `ch07/m68742`, the VSEPR module, is `ferflötungur`, whose paragraphs write `fer-` 19 times to 8. **Confirmed by Siggi 2026-10-23**, though the corpus overall is 84 `fjór-` to 57 `fer-`, and that module's one inline term marker is `fjórflötunga`. Masculine either way, so the sweep of `vsepr-geometry` and `intermolecular-forces` was a prefix swap |
| lone pair / bonding pair | `ótengt rafeindapar` / `tengt rafeindapar` | `stakt par`, `stök pör`, `óbundin rafeindapör`, `einstæð pör`, `tengipör` | **Siggi's ruling, 2026-12-29** (site text review): "lone pair = ótengt rafeindapar / bonding pair = tengt rafeindapar", the textbook's ruling set of 2026-12-14. It replaces the row of 2026-09-23, which took `stakt rafeindapar` from the book's running text; the edited book still writes `stök` and `óbundin rafeindapör`, and both are banned. **The adjective moves every case:** `ótengt par`, `ótengd pör`, `ótengdu pari`, `ótengdum pörum`, `ótengdra para`, `ótengda parið`. The electrons follow: `tengdar rafeindir`, `ótengdar rafeindir`, never `bundnar` and `óbundnar` (held per game in Lewis-myndir, since `bundin` also means held by the nucleus). About 295 places swept |
| Lewis structure | `Lewis-mynd` | `Lewis-formúla`, `Lewis-bygging` | **Siggi's ruling, 2026-12-29**: the textbook's word (290 to 13 in the edited book). The Year 2 game is **Lewis-myndir** (hub card, tab title, every `Námsleiðin` line; its folder and address stay `lewis-structures`), its second part `Teikna Lewis-myndir`, its practice `Besta myndin`. Feminine: `Lewis-mynd`, def. `Lewis-myndin` / `-myndina` / `-myndinni`, pl. `Lewis-myndir` / `-myndum` / `-mynda`. Inside the game bare `mynd` stands for it. **Unrelated:** `Lewis-tákn` (one atom's dots) and `formúla` for a chemical formula. Notes in this file that say `Lewis-formúlur` or `Besta formúlan` are from before |
| bond dipole moment | `tvískautsvægi efnatengis` | `tengisvægi` | **Siggi's ruling, 2026-12-29**: "tvískautsvægi efnatengis (or tvískautsvægi for short, when the context is clear)", correcting `ordabok.md`. Written in full wherever the molecule's own `tvískautsvægi` is on the same screen: `tvískautsvægi tengisins`, `tvískautsvægi tengjanna`, `tvískautsvægi tengjanna þriggja`. Only `tengi` declines |
| electron-pair geometry / molecular structure | `rúmfræði rafeindapara` / `sameindabygging` | `rafeindalögun`, `sameindarlögun` | **Siggi's ruling, 2026-12-29**, the textbook's pair. `rúmfræði rafeindapara` is always indefinite, as in the book (75 hits, none definite). `sameindabygging` is feminine: `sameindabyggingin`, `sameindabygginguna`, `sameindabyggingunni`. Bare `lögun` stays |
| bent | `boginn` | `beygður` (for a molecule's shape) | **Siggi's ruling, 2026-12-29**, correcting `ordabok.md`. The shape and its option read `Bogin`, agreeing with `sameindabygging` or `sameind`, as the book writes it. Held per game in VSEPR-rúmfræði: a fatty acid's chain is still `beygð` in Fituefni |
| mole, as a unit | `mól` — `g/mól`, `kJ/mól`, `J/(mól·K)`, `mól/L` | `mol` in Icelandic text | **2026-09-23, from the textbook**, which never writes the symbol any other way: `kJ/mól` 127 to 0, `g/mól` 79 to 0, a number then `mól` 203 to 0 (count `*-segments.is.md` only — `ch05`'s `(b)`/`(c)`/`(d)` variant copies inflate these). `molmassi` and `equilibrium-shifter` had moved already; about 220 sites swept in the rest, including unit data a game prints (`einingakedjan`'s ratio cards, `gas-law-challenge`'s unit labels). **English and Polish text keep `mol`**, so the test row only reads lines carrying an Icelandic letter |
| proton | `róteind` | `prótón`, `Fjölprótón-` | `ordabok.md` and the corpus, 241 to 1. Polyprotic acids are `fjölvirk` / `tvívirk` / `þrívirk sýra` (`polyprotic acid;fjölvirk sýra`). A protonated indicator has `tekið við róteind`; do not coin `róteindaform` |
| noble gas | `eðalgas` | `eðallofttegund` | **2026-09-23, rule 1**: `ordabok.md` (`noble gas;eðalgas`) and the book's own glossary headword (`ch02/m68695`) agree; its paragraphs say `eðallofttegund` 38 to 19 and its inline term marker is `eðallofttegundir` — the book disagreeing with itself, settled as `prósentuheimtur` was. **Confirmed by Siggi 2026-10-23.** `lotukerfid` said both (`Eðalgös` in Stig 1, `eðallofttegundir` in Stig 2) and `molmassi`'s legend the second. **Feminine to NEUTER:** plural `eðalgös`, def. `eðalgösin`, dat. `eðalgösum` — `eðalgösin eru óvirk`. `P-málmar` became `tregir málmar` on 2026-10-02 (decisions item 21) |
| ammonium buffer | `ammóníumstuðpúði` | `ammóníustuðpúði` | **Mobile-pass decision 117 (a), 2026-10-23.** Every `ammóníum-` word in the book keeps the `-m` (57 hits, no `ammóníu-` stem); `buffer-recipe-creator` said `ammóníustuðpúð-` at nine sites. Masculine like `stuðpúði`, so it is spelling only and no ending moves |
| bond energy | `tengjaorka` | `tengisorka`, `tengiorka` | **Siggi's ruling, 2026-11-15**, keeping `ordabok.md`'s word although the book writes `tengisorka` (about 45 hits): an explicit exception to his rule that the book wins. Feminine weak: `tengjaorka`, `tengjaorku`, def. `tengjaorkan`. First used in `2-ar/hess-law`'s Varmamælingar og tengjaorka |
| atom | `atóm` | `frumeind` | **Siggi's ruling, 2026-12-25**, correcting `ordabok.md`, which said `frumeind`; the corpus is 3957 to 393. **Feminine to NEUTER:** `flest atóm`, `jafnmörg atóm`, `tvö vetnisatóm`, `hálft atóm`, `eitt atóm á móti einu`. The glossary's compounds `frumeindasvigrúm`, `frumeindalíkan` and `frumeindatákn` were not ruled on, and the ban leaves them alone |
| expression (mathematics) | `stæða` | — | **Siggi's ruling, 2026-12-25**, against the book, which writes `segð`: "Segð is the translation for expression in computer science. In mathematics, the translation for expression is stæða." So K's fraction is a `stæða` in `3-ar/jafnvaegisfasti` and `3-ar/gas-law-challenge`. No banned form: no game says `segð` |

**Also given platform rows on 2026-09-23, none a new ruling** — each was already in `ordabok.md` and
had been fixed inside one game only: `rafeindapar` (the misspelling `rafeindarapar`), `samoka` (it
does not decline: not `samoki basinn`), `hvarfgangur` (not `hvarfgangsháttur`), `rafeindaskipan`
(not `rafeindauppsetning`), `hliðarmálmur` (not `skiptimálmur`), `málmleysingi` (not `ómálmur`),
`myndunarvermi` (not `myndunarvarmi`) and `útvermið`/`innvermið` (not `exóþerm`/`endóþerm`). Two
of them, `hvarfgangur` and `rafeindaskipan`, survived only on the games-hub cards, which no
per-game pass owned; `hub-card-wording.test.ts` now also holds the grammar there that no glossary
row can express.

**Year-2 bonding and geometry vocabulary got platform rows on 2026-10-01** (decision 20, swept in
`lewis-structures` and `vsepr-geometry`): `svigrúmablöndun` (not `blendni`), `svæði
rafeindaþéttleika` (not `rafeindasvið`; shortened to `svæði`, never `svið`), `vegasalt` (not
`Sjáldruslögun`), `ferningslaga flatt`, `þríhyrningslaga flatt`, `þríhyrningslaga pýramídi`,
`formleg hleðsla` (not `formhleðsla`) and `vokmynd` (not `samsvörunarformúla`). The bipyramid is the
book's `þríhyrndur tvípýramídi`. **`svæði rafeindaþéttleika` declines only in `svæði`** — `með
fjórum svæðum rafeindaþéttleika`. Bond-sense `tengsl` → `tengi` is banned per game, not
platform-wide, because `tengsl` also means a relationship.

**Three more on 2026-10-01, each correcting `ordabok.md` to the textbook** (decisions 63, 81, 83):
`aðalskammtatala` and `aukaskammtatala` (not the glossary's old `höfuðskammtatala` and
`hliðarskammtatala`), `hraðalögmál` (not `hraðajafna`; neuter, so `í hraðalögmálinu`) and
`hraðatakmarkandi` (not `hraðaákvarðandi`). `redox-hvarf` is ruled acceptable beside
`oxunar-afoxunarhvarf`, always hyphenated. `London-kraftar` and `London-dreifikraftar` are hyphenated, as the
book always writes them (decision 74); the open form is a platform row. Reaction order is `stig efnahvarfs` /
`heildarstig` since 2026-10-03, applied with decision 1 once `stig` stopped meaning points in
`kinetics` (neuter: `hvert er stigið`); the old `röð hvörfunar` forms are a platform row.

**Decision 12, 2026-10-03:** `umreikningsstuðull` (not `umbreytingarstuðull`; same declension;
**`umreiknistuðull` since 2026-12-29**, below) and
`styttast út` for cancelling units and terms (not `strikast út`; it agrees in number, `einingin
styttist`, `einingarnar styttast`). `strika út` may only name an on-screen
strike-through; Einingagreining's `Strika út` button, the one example, went with decision 29 (a)
on 2026-10-23. Both are platform rows.

**Four more on 2026-10-02, Siggi's rulings from the review tracker** (decisions 11, 15, 16, 39):
`nitur` for nitrogen, not `köfnunarefni` (neuter: `nitur`/`nitri`/`niturs`; compounds take the bare
stem, `nituratóm`, `nituroxíð`, `niturbinding`); `kolmónoxíð` for CO, not `kolsýringur` (masculine
to neuter, so `með kolmónoxíði`, `brennsla kolmónoxíðs`); and `fjölatóma jón` / `einatóma jón`,
correcting `ordabok.md`'s `fjölfrumeinda`/`einfrumeinda` to the book. All three are platform rows.
The progress caption is `Stigum lokið` (`lokið` governs the dative), held by
`progress-caption.test.ts`.

**Seven more the same day** (decisions 14, 17, 18, 19, 21, 33): `vetnisklóríð` and `vetnisflúoríð`
where the pure compound is meant (`saltsýra`/`flússýra` stay for the solutions, so this is a
per-game ban in `intermolecular-forces`, not a platform row); `snertiferlið` for the contact process;
`gufunarþrýstingur` for vapour pressure, as `ordabok.md` already said and **against** the corpus
(126 to 5) — Siggi's call; the compound `vatnsgashvarf`; `tregur málmur` / `tregir málmar` for a
post-transition metal (both words decline); `lantaníð` / `lantaníðar` and `aktiníð` / `aktiníðar`,
correcting the glossary's `lanþaníð`; and `staðalform` for scientific notation, which also means
standard state in the book. All but the first are platform rows. **Þ does not case-fold in grep**:
the vapour-pressure sweep missed an all-capitals `GUFUÞRÝSTINGI` that the JavaScript guard caught.

**Sixteen more on 2026-12-29, Siggi's rulings from the site text review** (the second term sweep,
`docs/REVIEW-QUEUE.md` C102): `leyst efni` for a solute, not `uppleyst efni`, and its particles are
`leystar eindir` (the plain participle stays: `uppleyst í vatni`, `óuppleyst`); `mólhlutfall`, not
`mólbrot`, correcting the glossary (the ratio of two coefficients is then `hlutfall stuðlanna`);
`himnuflæði` and `flæðiþrýstingur`, not `osmósa` and `osmósuþrýstingur`; `Born-Haber-hringur`
(masculine: `hringurinn`, `hringnum`); `tvígild sýra` for a binary acid, not `tvíundarsýra`;
`litskiptabil` for an indicator's colour-change interval; `fenólþalín`, the medical glossary's
spelling, against the textbook's with `ft` (the worksheet's own `fenólþalein` is quoted once in
`3-ar/ph-titration`); `raftroð` everywhere, not `rafskaut` (neuter: `raftroðið`, `raftroðin`,
`raftroðanna`); `logri`, with `náttúrlegur logri` for ln; `efnismagn`; `ammóníak` with both acutes;
`stofnlausn`; `dívetnisfosfat` and `vetnisfosfat`; an atom `tekur við rafeindum`; `bikarglas`, not
`bikar`; `vog`, not `vigt` (things are still sold `eftir vigt`, and the verb `vigta` stays); and a
solution is `þynnri` or `með hærri styrk`, two alike are `með sama styrk`, never `daufari`,
`sterkari`, `þéttari` or `jafnsterkar` (`sterkari` is still said of acids, bases, forces and bonds).
All are platform rows; `beaker` and `laboratory balance` name inflected forms only, since `bikar` is
an id in several games.

**Twelve more the same day, the third term sweep** (`docs/REVIEW-QUEUE.md` C102):
`umreiknistuðull`, the physics glossary's word, replacing decision 12's `umreikningsstuðull`
(masculine as before: `umreiknistuðlar`, `umreiknistuðli`); `eind` for a particle or a drawn dot,
never `ögn` (`eindir`, `eindirnar`, `einda`, `eindum`; `leystar eindir`, `gaseindir`,
`efniseindir`). Two things keep `ögn`: a lipoprotein in `3-ar/fituefni`, which the guard's row
leaves out by folder (`allowedIn`, the one such exemption, held by a test), and `ögn` for a
little. Ids spelled `agnir` stay. `grindarmynd` for a skeletal structure, not `beinagrindarmynd`
or `línuteikning`; `brunagreining`, not `brunaefnagreining`; the family words `alkani`, `alkeni`
and `alkýni` (masculine weak, as the book declines them: `alkana`, `alkenar`), while a compound's
name keeps the booklet's form (`etan`, `bút-2-en`); `jákvætt hlaðinn` and `neikvætt hlaðinn`,
with `jákvæð` and `neikvæð hleðsla`, never `plúshlaðinn`, `mínushlaðinn`, `plúshleðsla` or
`mínushleðsla`; `númerun`, not `númering`; `vinnuseðill` for a worksheet, not `verkseðill`, also
inside `(á vinnuseðlinum: …)`; `leitni` for a trend and `afstaða` for the orientation of a
collision (`með réttri afstöðu`), where `stefna` stays the direction of a reaction; and the
official element names (https://www.visindavefur.is/svar.php?id=89909): `liþíum`, `teknetíum`,
`gallíum`, never `litíum`, `teknetín` or `gallín`. All but `leitni` and `afstaða` are platform
rows.

**Four more on 2026-12-31, Siggi's corrections to the paper tasks**, swept in every game and all
platform rows: `dívetnissúlfíð` for H₂S, not `brennisteinsvetni` or `vetnissúlfíð` (which names only
H₂S(aq), in Nafnakerfið's acids, without the ending `sýra`); `toppur` for the
peak of an orkurit, not `tindur`; `þéttað form` for the condensed electron configuration (`[Ne] 3s²`);
and `áttuhvolf` for the octet, against the book (feminine to NEUTER: `ná áttuhvolfi`, `áttuhvolfið
gengur fyrir`). The rule itself is still `áttureglan`.

**Organic names follow the class booklet since 2026-12-23** (Siggi: "Use the IUPAC numbering and
hyphen rules, and the Icelandic endings, per the booklet"; the booklet is the naming handout for
EFNA2EH05's IUPAC week). A number stands directly before the part it places (`bút-1-en`,
`pent-2-ýn`, `própan-1-ól`, `cis-bút-2-en`, `3-metýlbút-1-en`), a hyphen stands only between a
number and a letter (`2-metýlpentan`, not the booklet's `2-metýl-pentan`), and a ketone ends in
`-on` and an ester in `-at` (`própanon`, `metýletanat`). This is the one place the booklet wins
over the textbook, which writes `1-búten`, `-ón` and `-óat`. `2-ar/organic-nomenclature` is the
only game that prints such names: `numbered` in its `utils/naming.ts` writes them,
`name-form.test.ts` holds every printed name to the three rules, and a typed name is still right
in the textbook's form. Not ruled, so unchanged: the family word `Ketón`, the stem `nón-` and
common names such as `asetón` (`docs/REVIEW-QUEUE.md` C53). A name built this way declines on its
last part: `í bút-2-eni`.

`sjálfvirkur` has zero hits and is not the word for spontaneous; do not grep for it.

The `stilla` rename swept the game (6 files), the `Námsleiðin` chain string in every
Y1 sibling, `apps/landing/src/pages/GamesHub.tsx`, and — beyond the Y1 game Siggi named —
`2-ar/redox-reactions`, where the same verb balanced half-reactions, atoms, oxygen, hydrogen and
charge. Fixing one game and not the other would have reproduced the one-platform-two-words defect
the glossary exists to prevent; say so if that was not wanted.

**The identifier followed on 2026-09-24, Siggi's call.** The August sweep left the folder, URL slug
and progress key as `jafna-jofnur` / `jafnaJofnurProgress` so as not to break links or wipe progress.
They are now `apps/games/1-ar/stilla-efnajofnur`, `/efnafraedi/1-ar/games/stilla-efnajofnur.html`
and `stillaEfnajofnurProgress`, with both costs paid for rather than accepted:
`server/nginx-site.conf` 301-redirects the old URL, and `useGameProgress` takes a `legacyKeys`
argument that carries saved progress over from `jafnaJofnurProgress` once and removes it. **Keep
the redirect**; links in old class material outlive any deploy. The same two steps apply to any
future game rename.

The `hvolf` ruling swept 43 occurrences across five games — `1-ar` lotukerfið (including the freshly
harvested `trends.ts`), and `2-ar` rafeindabygging, Lewis, VSEPR. It is the ruling this file's
closing warning was written about: **almost none of the 43 was a string swap.** `skel` is feminine
and `hvolf` is neuter, so `full ysta skel` became `fullt ysta hvolf`, `í ystu skel` became `í ysta
hvolfi`, `vegna fullrar ystu skeljar` became `vegna fulls ysta hvolfs`, and `allar skeljar fylltar`
became `öll hvolf fyllt`. Two strings were already ungrammatical before the change and are now
right by accident: `mörg rafeindaskel` (neuter agreement on a feminine noun) and
`Fullfyllt d-skel ... er sérlega stöðugt`. Two more were wrong for an unrelated reason and were
fixed with them: `nota d-undirskeljum` takes the accusative, not the dative.

The `leysni` ruling swept 20 occurrences: 19 in `1-ar/lausnir`, the one game whose whole subject it
names, plus a `Leysanleiki` label in `2-ar/intermolecular-forces`. One phrase needed rewriting
rather than substitution — `skoðaðu leysigetu feril` was already ungrammatical and is now
`skoðaðu leysniferilinn`. `atómradíus` swept only the harvested `trends.ts`: the coinage had no
foothold in shipped code.

The `koldíoxíð` ruling swept 18 occurrences across all three years — `1-ar` einingakedjan, lausnir
and molmassi; `2-ar` IMF, Lewis, Hess and VSEPR; `3-ar` gas-law. Five are prose and needed the
neuter case rather than a string swap: `gefur frá sér koldíoxíð`, `massa koldíoxíðsins`, `mól af
koldíoxíði`, `myndast koldíoxíð og vatn`, `massa koldíoxíðs`. The one ASCII mock-up that names it
(`molmassi/VISUAL_COMPARISON.md`) was re-padded so the box still lines up.

**What the test cannot do.** It matches strings, so it cannot check agreement. Replacing a banned
term in Icelandic is not a string swap — three of the six above change grammatical gender, which
moves the adjectives and determiners around them. A future fix that swaps only the noun will pass
the test and still read wrong to a student.

Decided in advance, with nothing yet to correct: the Ksp family (`leysnimargfeldi`, `samjónahrif`, `mólarleysni`, `hlutfelling`). Solubility equilibria are absent platform-wide — all four return zero real hits (roadmap Phase 5). Use these terms when the content lands; do not coin new ones.

Full table with citations in `docs/FEBRUARY-DECISIONS-RECOVERED.md`.

Do not invent Icelandic chemistry terms. A game written in April 2026 re-committed an error that had been fixed in February, because nothing enforces the glossary.

## Important Notes

- **Icelandic UI:** All user-facing text must be in Icelandic
- **KVENNO-STRUCTURE.md:** The master design document lives at `docs/KVENNO-STRUCTURE.md`
- **Most games build to single HTML files** via `vite-plugin-singlefile` (~275-400 KB each). The three
  Three.js games (VSEPR, Lewis, IMF) opt out via `singleFile: false` and emit `{game}.html` +
  `assets/{game}/` (a hashed entry, a hashed stylesheet and the deferred chunks), which must be
  deployed together. See `docs/bundle-sizes.md`.
- **Lab reports need 2 builds:** One for `/efnafraedi/2-ar/lab-reports/` and one for `/efnafraedi/3-ar/lab-reports/`
- **Server needs system deps:** `pandoc` and `libreoffice`, to read a Word report
- **API key security:** Claude API key lives in `server/.env` (never committed), proxied through Express backend
- **Legacy redirects:** Old root-level chemistry URLs (`/1-ar`, `/2-ar`, etc.) redirect to `/efnafraedi/...` via nginx
