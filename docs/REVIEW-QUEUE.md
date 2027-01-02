# Review queue

**One list of every open check and decision.** It was started on 2026-09-29, after PRs #65, #66
and #67 shipped the mobile pass, the vertical-scroll rollout and the jafna-jofnur rename.

- Each entry points to where its full detail lives. This file is the index; the linked documents
  hold the reasoning.
- **Keep it current.** When an item is done, tick it and add the date and the PR or commit. When a
  session finds something that needs a check or a ruling, add it here as well as wherever else it
  is written up. `CLAUDE.md` points here.

Sections A and B are checks someone has to do by hand. C is rulings for Siggi. D is work that
needs no ruling, only time.

**Íslenskubraut's drafts are live (Siggi's call, 2026-11-12), and stay live when the site goes
into use in January 2027 (his ruling, 2026-12-24, C57).**
`DROG_BIRT` in `apps/islenskubraut/src/birting.ts` shows every draft to everyone: Skólinn on the
grid, the guessing games, talk-to-write and can-do sheets, the sentence builders, every recording
not heard as wrong, the links, the machine-drafted glosses in seven languages (each under a note
in the language that a machine wrote it) and every chosen picture with a file. The site
does not mark them; `?drog` still does. **Nothing below is approved by this.** What a teacher has
approved is still the YAML flags (`approved`, `confirmed`, `draft`, `hljod.yaml`) and the review
page's states, and the C items stay open. **Set `DROG_BIRT` to `false` once A1 is approved**
(below, in A).

---

## A. After the 2026-09-29 deploy

- [x] **Old game URL redirects** — done 2026-10-18, after the deploy carrying PR #107 with the
      nginx config installed: `curl -I https://kvenno.app/efnafraedi/1-ar/games/jafna-jofnur.html`
      returns 301 to `stilla-efnajofnur.html`.
  - `scripts/deploy.sh` does **not** install the nginx config. If you get a 200, copy
    `server/nginx-site.conf` over the live site file, then run
    `sudo nginx -t && sudo systemctl reload nginx`.
  - The live file is `/etc/nginx/sites-available/kvenno.app` (Siggi, 2026-10-25), as every doc
    says.
- [x] **Visitor report, set up once** (PR #360): Siggi ran the install on the server 2026-12-27, and
      the first report was read there the same day.
- [x] **Visitor report, counted again without the scraper** (PR #360): Siggi ran the recount on the
      server 2026-12-27. 90 days went from 1,668 visitors to 659; those from Google (55) and Inna (41)
      stayed as they were.
- [ ] **Phone smoke test.** On a phone, play one question of a few games, e.g. Stilla efnajöfnur,
      Mólhugtakið and Lögmál Hess.
  - Expect question → answer → feedback → Næsta with little or no scrolling.
  - After Næsta, the next item should open at its top.
- [x] **Hard-refresh the three 3D games** — moot, checked 2026-10-18: the live HTML of all three
      names a hashed entry (`assets/vsepr-geometry/vsepr-geometry-<hash>.js`), so PR #82 is
      deployed. The original check: hard-refresh them on a device that visited before the
      deploy. Their `{game}.js` entry file has a fixed name and nginx caches it for a year, so a
      returning browser can run the old bundle. See D for the lasting fix. **Moot from the deploy
      that carries PR #82**: the entry is hashed there, so new HTML names a file no browser has
      cached.
- [x] **Íslenskubraut recordings and review pages, after the deploy that carries them** — done
      2026-10-18 (PR #107), apart from the device check below. Deployed, with the nginx config
      installed. Checked from a cloud session: the live app's assets are the ones `main`
      builds; all 524 recordings answer 200 `audio/mpeg` with `Cache-Control: no-cache`, and
      `0000000000000000.mp3` a 404; all 105 PDFs under `spjold/` answer 200 `application/pdf`; both
      review pages load. The game pages also send the CSP in `server/nginx-site.conf` exactly.
      Before sending colleagues to review (C20), the check was:
  - Install `server/nginx-site.conf` as above. It gives `/islenskubraut/hljod/` its own location
    (2026-10-16): without it a missing recording is answered with the app's HTML and a 200, and
    a remade one can be served from a browser's cache.
  - `curl -I https://kvenno.app/islenskubraut/hljod/<a file in apps/islenskubraut/public/hljod>`
    should return 200 with `audio/mpeg`, and `…/hljod/0000000000000000.mp3` a 404.
  - Open https://kvenno.app/islenskubraut/yfirferd on a phone and a laptop. Every PDF link should
    open a PDF, and a recording on `/islenskubraut/yfirferd/hljod` should play.
- [x] **Refuse compressed request bodies at nginx, after the deploy that carries the 2026-10-23
      hardening (D4)** — done, checked 2026-12-25 (the PR carrying this tick): the check below
      prints 415, and the answer is nginx's own page, so the config's copy is live. The backend
      refuses them itself from that deploy; the nginx copy also covers a backend left on an
      unpatched Node.
  - Install `server/nginx-site.conf` as above: its `/api/` location now answers a request
    carrying a `Content-Encoding` other than `identity` with 415.
  - Check: `printf '{}' | gzip | curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'Origin: https://kvenno.app' -H 'Content-Type: application/json' -H 'Content-Encoding: gzip' --data-binary @- https://kvenno.app/api/lab-reports/assess`
    should print 415. (The address was `/api/analyze-2ar` until 2026-12-24, when that endpoint
    was removed; there it printed 400 before the hardening, the body being decoded and read.)
- [ ] **Play a recording on the review pages on a phone and on a laptop**, the one part of the item
      above a request cannot show: a PDF link opens in the browser's viewer and a recording on
      `/islenskubraut/yfirferd/hljod` is heard.
- [x] **Íslenskubraut PDF download** — done 2026-10-06 (PRs #87, #88): works on kvenno.app.
      The check: on https://kvenno.app/islenskubraut/, open any card and press
      `Hlaða niður PDF`. Expect a PDF in Noto Sans, not the alert
      `Villa kom upp við niðurhal`.
  - The first deploy of #88 still failed because `pnpm build` was skipped: `deploy.sh` shipped
    whatever was in `server/dist`, and its health check passes against the old backend too.
    Since then `deploy.sh` runs `pnpm build` itself.
  - The deploy carrying only the bundled-font fix (PR #87) still failed, as reported the same
    day. The cause was the backend's production rule refusing every request with no `Origin`
    header: a browser sends none on a same-origin GET, which is what the button makes, so every
    card got a 500 (`Error: Origin header required` in `journalctl -u kvenno-backend`). The rule
    now applies only to methods other than GET and HEAD.
  - If it still fails, read `journalctl -u kvenno-backend -n 50` on the host first. A failing
    download that never reaches the backend points at the live nginx config: check it has the
    `/api/` location from `server/nginx-site.conf`, which `deploy.sh` does not install.

- [x] **The 2026-12-25 deploy, checked from outside the same day** (the PR carrying this entry).
      Siggi ran `deploy.sh` at about 09:23 with `main` at `ebd8c3e` (PR #303). It carries
      everything merged since the deploy of 2026-12-22 (`main` at PR #216 then), the backend with
      `/api/lab-reports/assess` (PR #301) included.
  - **The site is that build.** All 935 files of a fresh build of `ebd8c3e` answer 200 on
    kvenno.app and 823 are the same byte for byte. The other 112 are the PDFs under
    `islenskubraut/spjold/`, which differ only in the time their renderer stamps on them. The
    three games PR #303 changed are that PR's, not the build before it.
  - **The backend is the new one.** `/api/analyze`, `/api/analyze-2ar` and
    `/api/islenskubraut/pdf` answer 404. `/api/lab-reports/assess` answers 503
    `Innskráning hefur ekki verið sett upp á þjóninum. Láttu kennarann þinn vita.` (until
    2026-12-29 `Innskráning er ekki stillt á þjóninum`): the two Azure settings are not in `server/.env`,
    the intended state while the tool is paused (D4). Both lab-reports pages show the pause text.
  - **In a browser:** thirteen pages (the hubs, five games, both lab-reports pages, Íslenskubraut's
    grid, a card and the review page) open in Chromium with no console error and no failed
    request, and a 3D view in VSEPR-rúmfræði loads under the live CSP with no request off the
    site.
  - **nginx:** the headers, the CSP of a game page and of the rest, the redirects, the 404 for
    a missing recording or PDF and their `no-cache` are those of `server/nginx-site.conf` at that
    commit. The one part not live is the 12 MB limit on `/api/` (C64).
  - **Not seen:** the host itself, so not `journalctl -u kvenno-backend` and not what lies under
    `/opt/kvenno-server`. A request from outside cannot show them.

- [x] **The 2026-12-26 deploy, checked from outside the same night** (the PR carrying this entry).
      Siggi ran `deploy.sh` twice. The first, at 01:03, shipped `ebd8c3e` again, since the checkout
      had not been pulled; the second, at 01:31, shipped `main` at `2be891d` (PR #322). From this
      entry's PR on, `deploy.sh` gets `main` and installs the packages itself.
  - **The site is that build.** All 933 files of a fresh build of `2be891d` answer 200 on
    kvenno.app. 821 are the same byte for byte, and the other 112, the PDFs under
    `islenskubraut/spjold/`, hold the same content. The 38 files only the build before had answer 404.
  - **The backend is the new one:** `/api/process-document`, removed in PR #304, answers 404, and
    `/api/lab-reports/assess` still answers 503, as intended (D4). Its bundle is installed from the
    lockfile, so it carries helmet 9 (PR #313), though a request from outside cannot show that.
  - **In a browser:** the same thirteen pages open with no console error, both lab-reports pages
    show the pause text, and a 3D view in VSEPR-rúmfræði loads.
  - **nginx:** `server/nginx-site.conf` has two parts that are not live and need the hand install:
    the 12 MB limit on `/api/` (C64) and the site's CSP without `cdnjs.cloudflare.com` (PR #304).
    Neither matters before lab reports opens.

- [x] **Node on the host is 26.15.1** (Siggi, 2026-12-25: `/usr/bin/node --version`, the binary
      `kvenno-backend.service` runs). That is the newest 26, with December's security fixes, and 26
      is supported until April 2029. A plain `node -v` in a login shell there answers 22.22.2, an
      old copy under `~/.nvm` that the service does not use, so give the full path.

- [ ] **Once Íslenskubraut's A1 is approved, set `DROG_BIRT` to `false`** in
      `apps/islenskubraut/src/birting.ts`, so students see approved content only again. Until
      2026-12-24 this said "before the site goes into use"; Siggi ruled that day that every draft
      stays visible when term starts in January 2027, while the teachers read (C57). With the
      switch off, A2 and B1 show only what is approved by then too.

## B. Device and accessibility checks (never run)

Nothing in CI can do these. The design's risks section, §7 of
`docs/plans/2026-09-23-vertical-scroll-design.md`, explains why each matters.

- [ ] **VoiceOver (iPhone) and TalkBack (Android):**
  - after Athuga, focus moves into the feedback. Is the verdict announced **twice**? FeedbackPanel
    is `role="alert"` and also receives focus.
  - the same question for an opened hint.
  - the same question for lewis Stig 2's wrong-drawing note.
- [ ] **Real iPhone, Safari:**
  - pinned bars (hess Stig 2, einingakedjan, jafnvaegisfasti Tengd jafnvægi) sitting above the
    collapsing bottom toolbar;
  - the soft keyboard when focus moves programmatically.
- [ ] **Real Android phone, Chrome:** the same two checks.
- [ ] **Siggi plays each game on a phone once.** This was the design's exit criterion for the
      pilots, and nobody has done it.

## C. Decisions for Siggi

### C1. Vertical scrolling: confirm or change (PR #66)

Detail: §7 and the Outcome section of `docs/plans/2026-09-23-vertical-scroll-design.md`. Each item
shipped with the design's "planned" option. **Settled 2026-10-23 on Claude's recommendation**
(Siggi: "continue, using your recommendations and best judgment"; PR #112): each planned option is
kept, except 7, which is changed, and 8, which decision 1 had already settled. Each is reversible.

- [x] 1. equilibrium-shifter feedback: keep the scroll that shipped, or pilot paging (Svar → Q vs K
      → Tölur → Rök)? Kept: paging invites tapping through the Q vs K and Tölur panes.
- [x] 2. Einingagreining Stig 2 on phones:
  - (a) hide "Stuðlar notaðir" in drag mode?
  - (b) hide "Strika út"? Moot since 2026-10-23: decision 29 (a) removed the button.
  - (c) make click mode the default on touch?

  None of these is done, and none is wanted: drag stays the default, and the chain stays shown.

- [x] 3. lotukerfid: keep the empty period-7 row as a 12 px placeholder, or drop it? Kept.
- [x] 4. iPhone SE (375×548): accept the one or two residual scrolls, or use pinned bars there too?
      Accepted; the SE is the stretch target.
- [x] 5. lewis Stig 2 for SF₆/PCl₅/BF₃: accept one scroll, or change the mechanic to tap-an-atom?
      Accepted; an interaction change for one scroll on three molecules is not worth it.
- [x] 6. rafeindabygging Stig 2: should desktop also use the phone's side-by-side ↑↓ box notation?
      No; desktop keeps its layout, as the pass promised.
- [x] 7. lausnir Stig 1: the 2.5 s auto-advance after a correct answer is a timer in a learning phase.
      Replace it with a button? Yes: the concept panel stays until `Næsta verkefni` (`Ljúka stigi`
      on the last task), guarded against a double tap (`phone-scroll.test.tsx`).
- [x] 8. Score, streak and Árangur chips in gas-law and buffer: now smaller on phones. Remove them
      everywhere? This overlaps C3 item 1. Settled by item 1 (PR #85): gas-law shows score and
      streak in Keppnishamur only, and buffer's tiles count progress, not points.
- [x] 9. No focus ring on programmatic focus targets (feedback, headings) at desktop width. Confirm?
      Confirmed.

### C2. Desktop behaviour changes: confirm (PR #66)

Detail: "Deliberate desktop behaviour changes" in the design's Outcome section. **All four
confirmed 2026-10-23 on Claude's recommendation** (PR #112): each is guarded by tests and makes
desktop safer or more consistent, not different in look.

- [x] Focus moves at every width to the feedback, the new heading or an opened hint, with no ring.
- [x] Enter in an answer field commits, or moves to the next field, in the typed-answer games.
- [x] A Næsta, Reyna aftur, Áfram or Ljúka pressed within 400 ms of appearing is ignored, at every
      width.
- [x] dimensional-analysis can scroll up to 56 px more on desktop, and the shared helpers jump
      instantly under reduced motion.

### C3. Content, teaching and terminology rulings: items 1–122 (PR #65)

Detail: `docs/plans/2026-09-23-mobile-pass-decisions.md`. Each item gives the decision, where it
lives, the options and a recommendation. Reply by number, e.g. "4 (b), 17 as recommended, 30
leave".

- [x] 1–11 Platform-wide. All eleven are now applied. Items 1, 2 and 9 were applied
      2026-10-03 in every game they name (PR #85); items 3–8, 10 and 11 earlier. Item 1's
      judgement calls, below under "Item 1 as applied", were ruled 2026-10-23. Item 5's last two
      parts were settled on Claude's recommendation 2026-10-23 (PR #112): the drafted note
      stands, and trailing text that carries a number on (`8,3 × 10²`) is unreadable, not its
      first part; a unit still reads.

**2026-10-23: every item with a clear recommendation was applied as recommended** (Siggi:
"apply all your recommendations"), each marked `Ruled 2026-10-23` in the decisions doc with what
was done. The last three, ruled the same day:

- [x] 51 utfellingarhvorf: the FeCl₃ coagulant sentence. Siggi took the draft, 2026-10-23 (PR #112).
- [x] 94 gas-law-challenge: an Explore screen. Siggi: skip for now, 2026-10-23. Reopen when wanted. **Reopened 2026-11-15** (Siggi): built as Nærmynd, a cylinder with a stimpill and four scenes; see the game's README. Wording drafted by Claude, worth a read.
- [x] 103 equilibrium-shifter: the systems with no constant. Siggi: source them from `m68869`,
      2026-10-23 (PR #112). It covers the two complex ions; eight remain with no source.

Done: 12–122. Siggi ruled 27 (a), 32 (b), 40 (b),
42 (c), 51, 57 (a), 61 (a), 73, 97 (a), 103 and 110's last name on 2026-10-23, applied the same day. Items 45, 50, 52, 53, 100 and 122 were "keep" or "leave", so nothing changed.

#### Drafted wording from 2026-10-23: accepted

The recommendations did not give these words; the agents applying them wrote them. Each file
says where. Siggi accepted all of it as written, 2026-10-23 (PR #112).

- [x] dimensional-analysis Level 3 summary (31), mastered and not:
      `Stigi lokið: {n} af {m} rétt. Þú hefur náð tökum á stiginu.` /
      `… Til að ná tökum á stiginu þarf rétt svar og útskýringu í flestum áskorunum.`
- [x] nafnakerfid: Level 2 `Rétt — en skrifaðu {nafn}` (36); the rules panel's added line
      `Einnig ammóníum (NH₄⁺), fosfat (PO₄³⁻), vetniskarbónat (HCO₃⁻) og díkrómat (Cr₂O₇²⁻).` (38).
- [x] reynsluformulur (13): the column `Lágstafur`, `Ekki alveg — Lágstafasúlan`, and the hint
      `Lágstafirnir eru hlutföllin sjálf, námunduð að næstu heilu tölu.`;
      stilla-efnajofnur:
      `Lágstöfunum (litlu tölunum) má aldrei breyta: þeir segja hvaða efni þetta er.`
- [x] takmarkandi Stig 3 (56): natriumklorid's new context and the two misconception sentences
      (`yieldProblems.ts`, `Level3.tsx` `wrongPickMisconception`).
- [x] intermolecular-forces challenge 3 (73):
      `Vatnssameind er í raun léttari en sameindir lífrænna leysa: 18 g/mól á móti 58 g/mól í asetoni.`
- [x] dimensional-analysis Stig 0, rule 4 (32): the rule's title
      `Núll aftast telja ef þau standa á eftir kommu`, its body, the two examples, the c4/c5
      misconceptions, the r5 note and the added sentence
      `Komma aftast, án tölustafa á eftir, breytir engu (regla 4).`
      (`data/sigfig-items.ts`, `Level0SigFigs.tsx`).
- [x] einingakedjan (61): the ten repair explanations in `engine/chain.ts` `correctionPrompt`,
      e.g. `Rétt. Síðasta hlutfallið leiddi þig frá markinu. …`.
- [x] gas-law (93): `Rétta svarið var sýnt áður en þú reyndir aftur, svo svarið telst ekki með.`
- [x] jafnvaegisfasti: `Sýna svarið og halda áfram` (95), and the new problem's context (96),
      `Tilraun 2 úr kennslubókinni. Q er langt yfir K, svo hvarfið gengur afturábak: …`.
- [x] equilibrium-shifter (104): `Fyrsta klofnunarþrep fosfórsýru` (id 27) and id 22's
      description `Djúpblá kopar-ammóníakflókajón, dæmi um tenglaskipti.` (reworded 2026-12-26, C84)
- [x] thermodynamics-predictor (111): `Til umhugsunar (ekki metið):` and the eight reworded
      prompts (`data/problems.ts`, ids 23–30); (109) `Í keppni er hitastigið fast.`
- [x] ph-titration (112–114): the question-6 misconception note, the Level 2 explanations naming
      the accepted indicators, and two indicator descriptions (`indicators.ts`).
- [x] buffer-recipe-creator (119): the caption
      `Eftir að {n} mól af sterkri sýru er bætt við {V} L`.
- [x] leysnijafnvaegi (120): the two `Algeng villa:` sentences for √Ksp and the forgotten 4.

#### Found while applying them

- [x] **syrufastinn Æfa now has seven problems, not five** (106 (b), one per acid read
      literally). Siggi: keep seven, 2026-10-23.
- [x] **ph-titration grades indicators against the equivalence pH as printed** (113): unrounded,
      HF's 7,97 fits no indicator, so HF now accepts þýmólblátt only. Siggi: only þýmólblátt
      counts, 2026-10-23.
- [x] **`ordabok.md` says `indicator;litvísir`**, while 116 kept `vísir`. Siggi: `litvísir`,
      2026-10-23; swept in `ph-titration`, with a row in its `icelandic-text.test.ts`.
- [x] **Q reads neuter in places** (`Q er minna`) in jafnvaegisfasti. Siggi: neuter for both K
      and Q, 2026-10-23 (99); the masculine K applied earlier that day is reverted, held by
      `k-gender.test.ts`.
- [x] **molmassi Stig 3: NH₃ and O₂ still both come to 2 mól** (43 named three problems). —
      2026-10-24: O₂ weighs 32 g, 1 mól, so no two of the six share an answer
      (`level3-varied-answers.test.ts`).

#### Item 1 as applied (2026-10-03, PR #85): ruled 2026-10-23

Applying item 1 in seventeen games needed calls the ruling did not make. Each is reversible.
Siggi, 2026-10-23: accept 1, 2, 4, 5, 6 and 8 as applied; 3 and 7 as recommended (PR #112).

- [x] **Levels that cannot end wrong report completion, not a count** (as item 23 did):
      `lausnir` Stig 1 (`Þú kláraðir öll 6 verkefnin`) and all three `buffer-recipe-creator`
      levels (`✓ Lokið`). Buffer's Stig 2 and 3 steps can be answered wrong before the student
      moves on, but a retried right answer counts, so a count would always be full.
- [x] **An answer the game had already printed does not count after a retry:** `redox-reactions`
      Stig 1, `nafnakerfid` Stig 3, `takmarkandi` Stig 3 (item 54), `organic-nomenclature` Stig 2,
      `hess-law` Stig 1, `ph-titration` Stig 2. The other way out is to hide the answer while a
      retry is on offer, which would let retries count.
- [x] **Hints that state the answer still count** (item 2 says hints never change a count):
      VSEPR Stig 2's second tier (`horn nálægt X`), gas-law's last practice hint,
      equilibrium-shifter's fourth tier. Count them as a revealed answer instead? — 2026-10-23:
      yes. A right answer after such a hint is not counted, and the feedback says
      `Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.` (VSEPR, whose verdict is
      one line, prefixes `Rétt!`). In equilibrium-shifter a wrong answer after it drops out of
      the count too, as an answer the game had shown always has there.
- [x] **Extended to Lewis Stig 1 and Oxun og afoxun Stig 1 and 3** — 2026-11-15, Siggi (year-2
      audit, decision 6). Lewis counts no answer after the tier that states it (the fourth, or the
      third on questions 2 and 7); redox marks the three Stig 1 hints and each Stig 3 problem's
      revealed steps in its data. The feedback line is the one above. See each game's README.
- [x] **Follow-up: gas-law's Keppnishamur hints** gave the answer for full points (call 3 covers
      practice only). — 2026-10-23, Siggi: "use your recommendations": Keppnishamur offers every
      hint but the last, as it offers no worked solution; no points penalty
      (`last-hint-reveals-answer.test.tsx`).
- [x] **`redox-reactions` Stig 2 content change:** the diagram labelled `Cl afoxast` from the first
      answer on, so `Hvað afoxast?` was asked under its own answer. The labels now appear after
      the second answer.
- [x] **Practice became rounds** in `gas-law-challenge` (13, 6, 4 questions on Stig 1–3) and
      `thermodynamics-predictor` (10, 12, 8 on Auðvelt–Erfitt), so there is an end to report
      `N af M rétt` at; the best round is kept, and a round left early saves nothing.
      Keppnishamur keeps its points and now starts every run at 0.
- [x] **What is counted:** VSEPR Stig 2 counts its three graded steps per molecule (30), not the
      written explanation, which is checked only for length; `organic-nomenclature` Stig 2 keeps
      its two modes' best as one right/total pair.
- [x] **Einingagreining Stig 2 and 3 end without `N af M rétt`,** because their mastery gate
      (items 30 and 31) could contradict a count. `molmassi` Stig 2 keeps its 6/10 gate (item 42
      is unruled). — 2026-10-23: out of date. Item 31 gave Stig 3 a summary line with the count,
      and Siggi ruled Stig 2 gets the same; item 42 is ruled (c).
- [x] **Wording to confirm:** `Stigi 3 lokið`, `Þú kláraðir öll 6 verkefnin` (lausnir);
      `N af 15 skrefum rétt` (takmarkandi); `Stig í [A]:` (kinetics' rate-law rows; questions use
      the book's `stig með tilliti til A`); `Met á Stigi N`, `Keppnismet`, `Æfingu lokið`,
      `Æfa stigið aftur`, `Lærdómshamur, síðasta lota` (gas-law, thermodynamics,
      equilibrium-shifter); `Framvinda: N af 3 stigum lokið`. The new en/pl strings in
      `lausnir`, `nafnakerfid` and `redox-reactions` (`z`, `poprawnie`, `Ukończono`) are drafts.

### C4. Already applied: confirm or undo (PR #65)

Same document, items 123–126. Each is reversible.

- [x] 123 `eðalgas` for noble gas — confirmed by Siggi 2026-10-23
- [x] 124 `ferflötungur` for tetrahedral — confirmed by Siggi 2026-10-23
- [x] 125 `virknihópur` for functional group — confirmed by Siggi 2026-10-23
- [x] 126 Einingagreining Stig 2 accepts the right factors in either order — confirmed by Siggi
      2026-10-23

### C5. Other open rulings recorded in `CLAUDE.md` (older than these PRs)

- [ ] **Íslenskubraut review workbook.** The reviewer-facing Icelandic in
      `scripts/islenskubraut/export-xlsx.mjs` is marked `PLACEHOLDER ICELANDIC`. Siggi must rewrite it
      before any export goes to a colleague.
- [x] **molmassi names HCl `Saltsýra`** (a solution) while quoting the compound's molar mass. See
      also C3 item 14. — 2026-10-02: now `Vetnisklóríð`, a gas, and in the molar-volume pool.
- [x] **Two-word vs solid spellings.** `nettójónajafna` against the book's glossary `nettó
jónajafna`, and `prósentuheimtur` against `heimtur í prósentum`. Solid forms were taken. —
      2026-10-23, kept on Claude's recommendation (PR #112): the book's running prose writes them
      solid (23 to 8 for `nettójónajafna`), and `ordabok.md` already does.
- [x] **Two glossary forms whose paragraphs disagree:** `ferflötungur` and `eðalgas`. These are
      C4 items 123 and 124, confirmed by Siggi 2026-10-23.
- [x] **The water-gas reaction's name** (`Vatnsgashvarfið`). The corpus cannot settle it. Same as C3
      item 19. — 2026-10-02: the compound, confirmed; a `governed-terms` row bans the split.
- [x] **equilibrium-shifter's ten systems with no sourced constant.** Sourcing them would need the
      Icelandic book's complex-ion constants (`m68869`), which is a new source. — 2026-10-23
      (PR #112): Siggi said yes; it sources the two complex ions. Eight remain, with no source.
- [x] **equilibrium-shifter's aqueous ΔH.** `thermo.ts` transcribed no dissolved ions, though the
      book's `m68865` lists them. — 2026-10-23 (PR #112): Siggi said transcribe them; all 46
      readable (aq) rows are in. They move ids 7 and 10 by under half a kJ, no sign. The book has
      no row for the weak acids, ammonia or the complexes, so the rest stay unsourced.
- [x] **3D atom labels** fetch a font from `cdn.jsdelivr.net`. On a network that blocks it, the 3D
      view never finishes loading. Fixing it means bundling a font. — 2026-10-01, PR #71. Worse than
      recorded: the CSP in `server/nginx-site.conf` refuses both that fetch and troika's worker, so
      wherever that config is live the view never loaded at all. Fixed with a bundled font and troika's worker off; see
      `CLAUDE.md` "3D labels fixed".

### C6. Lewis-formúlur design review (2026-09-30)

A design review of `2-ar/lewis-structures` found nine problems. Five were fixed the same day in
PR #70, whose description lists them. These four need a ruling, since each
changes how the game teaches or looks rather than correcting a defect.

- [x] **Teach before test.** All three levels open on a question.
  - The only worked example, Leiðsögn, is opt-in and offered only on molecule 1.
  - Leiðsögn uses H₂O, the same molecule the student then draws.
  - Proposal: open Stig 2 and Stig 3 with a short worked step on a molecule outside the set, with
    Leiðsögn becoming that step.
  - **Done 2026-10-01 (the proposal), PR #72.** Stig 2 opens on Leiðsögn for PCl₃, with a button
    to skip it. Stig 3 opens on a worked example: the book's own CO₂ comparison for formal charge
    (O=C=O against O≡C–O), then SO₂ for vok. None of the three molecules is asked about in its
    level. Stig 1 still opens on a question; it teaches the counting rule beside it.
    Guarded by `teach-before-test.test.tsx`.
- [x] **One way to draw a Lewis structure.** Ruled 2026-09-30 (the proposal), done the same day.
      Every screen — the Stig 2 board, the structure shown after it, the walkthrough and Stig 3's
      formal-charge, CO and resonance questions — now draws from `utils/lewisLayout.ts` with
      `components/LewisStructure.tsx`: element symbols, bond lines, dot pairs and circled formal
      charges, in the book's flat layout. The 3D view stays, as the VSEPR shape. Guarded by
      `lewis-layout.test.ts` and `one-renderer.test.tsx`.
- [x] **Chrome.**
  - The shared Header appears only on the menu; each level builds its own "← Til baka".
  - There are three level accents plus an indigo Næsta, and kvenno-orange appears nowhere.
  - Emoji stand in for icons.
  - Proposal: one accent for actions, and the shared Header on every screen with the level in
    `gameTitle`.
  - **Done 2026-10-01, PR #72, with one change.** The shared Header is on every screen and goes
    back to the menu through its new `onBack`. The level is named on the page, not in `gameTitle`:
    `game-titles-agree.test.ts` holds every `gameTitle` to the hub card's name. Every action is
    kvenno-orange; green and red now mean only right and wrong. The emoji are lucide icons, and
    the two celebration ones (🏆, 🎉) are gone.
- [x] **Terms and content.**
  - The bond names, resonance (`samsvörun` against the book's `vok-`) and `formhleðsla` are C3
    item 20. The English Y2 chain is C3 item 3.
  - Not covered anywhere yet: the `2D Lewis` toggle label, `flippar` in Stig 3 question 7, and
    the legend's bare `Stakt par`.
  - BF₃'s explanation says it is stable "vegna þess að bór er lítið atóm". BF₃ is a reactive Lewis
    acid, so that oversimplifies.
  - **Done 2026-10-01 in Lewis, PR #72.** Item 20's Lewis part, from the glossary and the book's
    ch. 7: `eintengi`/`tvítengi`/`þrítengi`, `formleg hleðsla`, `vokmynd`/`vok`, `áttund`, and
    `ofgild sameind` for an expanded octet. Item 87 for Lewis: `Samgild tengi`. Item 8 in all three
    3D games. `flippar` is gone; `2D Lewis` and `Stakt par` went with PR #71. BF₃ now says it is very
    reactive and takes a lone pair readily, as the book does. Two more were found: SF₆'s hint
    called 12 electrons "tvöfalt meira" than 8, and Stig 3's closing rules put formal charge
    ahead of the octet. `icelandic-text.test.ts` now fails on the old forms.
  - **Done 2026-10-01 in VSEPR.** Item 20's VSEPR part: `svigrúmablöndun` (ordabok, 151 to 0
    against `blendni`), `svæði rafeindaþéttleika` (the book, 29 to 2 against `rafeindasvið`), the
    glossary's shape names (`vegasalt`, `ferningslaga flatt`, `þríhyrningslaga flatt`,
    `þríhyrningslaga pýramídi`) and the book's `þríhyrndur tvípýramídi`, and `tengi` for a bond.
    Item 7 (b) applied to its PCl₅ and SF₆ explanations. `intermolecular-forces` needed no change:
    it already said `vetnistengi` and `tengi`, and its own test bans the old forms. Eight of the
    terms are now `governed-terms.test.ts` rows, so they hold platform-wide, and `ordabok.md`
    gained seven entries taken from the book (`electron domain`, `formal charge`, `octet`,
    `resonance structure`, `resonance hybrid`, `trigonal bipyramidal`, `hypervalent molecule`).
  - **Done 2026-10-01 in redox.** Item 87: Stig 1's related-concept chip `Rafeindasameignir`,
    not a word, is now `Rafeindaflutningur`, the game's own word for electron transfer.
  - **Done 2026-10-01, all eight Y2 games.** Item 3: the `Námsleiðin` chain uses the hub-card
    names (`VSEPR` kept as the acronym), guarded by a Y2 `chain-string.test.ts` like Y1's and Y3's.

### C7. Íslenskubraut against BÍN (2026-10-08)

`pnpm islenskubraut:bin` checks every word in `content/islenskubraut/*.yaml` against
BÍN-kjarninn. The first live run was 2026-10-09 (D2): 522 words, 514 known, 8 left for a
person, now 5 (D3), and none since 2026-12-24 (C57). One ruling is still open.

- [x] **CI runs it** (Siggi, 2026-12-24, C57): a step in the lint job, offline, from the answers
      committed in `content/islenskubraut/bin/`. Every new word needs a fetch, or an entry in
      `bin/ekki-i-bin.yaml`, before its PR goes green.
- [ ] **Show gender and the needed form on the cards.** The original ask: a frame like
      `Það hefur ___.` needs `feld`, `hala`, `gogg`, while the chips say `feldur`, `hali`,
      `goggur`. BÍN supplies the gender and the forms; it cannot say which case each frame's
      blank takes. That tagging is a teaching call, per frame. **Drafted for A1 on 2026-10-11 for
      the sentence builder; confirm it under C9.**
  - When the cards show BÍN forms, the SPA card and the printed PDF must name the source in
    BÍN's wording (see `content/islenskubraut/bin/README.md`). The data is CC BY-SA 4.0, so
    also decide whether the card content that carries it is published under that licence too.
    That is a licensing question, not a code one.

### C8. Íslenskubraut levels (2026-10-09)

From a review of the app on 2026-10-09. The levels differ less than they look: the vocabulary
page was the same at A1, A2 and B1 (until 2026-11-12, C22), and A2 and B1 mostly add more words of the same kind. The
proposal below keeps A2 and B1 and splits A1 into steps, each a different card with a new
language function rather than a longer list:

| Step | The learner…             | Frames                            | Words                             |
| ---- | ------------------------ | --------------------------------- | --------------------------------- |
| A1.1 | names things             | `Þetta er ___.`                   | a handful of nouns, with pictures |
| A1.2 | describes them           | `Hann/Hún/Það er ___.`            | adjectives in the noun's gender   |
| A1.3 | says what it does or has | `Það hefur ___.`, `Það étur ___.` | in the right case                 |

Gender comes before case, so the steps follow the grammar, and A1.3 depends on C7's case
tagging.

- [ ] **Split A1 into two or three steps, as above?** Before deciding:
  - If the Íslenskubraut courses already have names or numbers, match them rather than adding
    a second scheme.
  - The content to write and proofread grows by one card per category per new step.
  - The code hard-codes `A1 | A2 | B1` in about five places (the SPA's types, the server's
    level check, `scripts/islenskubraut/load.mjs`, the spreadsheet export and the PDF's
    teacher notes). Move the level list into the content first, so changing levels later
    needs no code edit.

### C9. Sentence builder tags, A1 (2026-10-11)

The sentence builder (D3, Features) needs to know, for each card frame, which words fill the blank
and in what form, and which words in the frame follow the subject. Claude drafted these for all six
categories at A1, under `builder:` at the end of each `content/islenskubraut/*.yaml`. **Nothing
reaches students until they are confirmed.** `pnpm islenskubraut:smidur` prints every sentence the
tags produce. The inflection tables were fetched on 2026-10-11, and every sentence builds; the
two defects below were found by reading them.

How the tags read: the subject (picked by the student from a list, or fixed, as `dýr` is) has a
gender and number from BÍN. `NF` and `ÞF` mark a pronoun that follows it (`Það er` → `Hann er`,
`notar það` → `notar hann`), `sögn` marks `er`, which becomes `eru` for a plural subject. A blank
is filled as written, made to `agree` (an adjective: `sætt` → `sætur`), or put in the `ÞF` (a noun
after `hefur`: `feldur` → `feld`).

- [ ] **Confirm the tags, category by category.** In brief:
  - `dyr`: fixed subject `dýr`. `Það er ___.` agrees with Stærð; `Það hefur ___.` puts the
    appearance nouns in ÞF; sounds and uses as written.
  - `matur`, `farartaeki`, `stadir`, `klaednadur`: the student picks the subject from
    "Hvers konar … er þetta?" and `Þetta er ___.` names it. `Það er ___.` agrees with the
    appearance or taste answers; the rest as written.
  - `manneskja`: the student picks `hún` or `hann`, since a person's pronoun follows the person,
    not the noun (`kennari` can be `hún`). `Þetta er ___.` takes the job as written.
- [x] **Should the builder change the card's `Það` at all?** The cards print `Það er ___.` and
      `Maður notar það ___.`; for a masculine or feminine subject the builder writes `Hann er
stór.` and `Maður notar hann …`. That is correct Icelandic, but it means an A1 learner meets
      the gendered pronouns here before C8's A1.2 step would teach them. The other choice is to
      keep `Það` and agree only the adjective, which is wrong for a gendered noun (`Það er stór`). **Ruled
      2026-12-24 (Siggi, C57): it does.** `Hann` and `hún` stay, and the page says why each word
      changed.
- [ ] **Two readings chosen by Claude.** BÍN reads `hali` as three words (`hal`, `hali`,
      `halur`) and `sætt` as two (`sær`, `sætur`); the builder refuses to guess, so the YAML
      names `hali` and `sætur` under `lemmas`. Confirm both.
- [ ] **`skór` is read as plural** (`Þetta eru skór.`), since BÍN gives the same form for one
      and many. Listed under `plural:` in `klaednadur.yaml`.
- [ ] **Two drafted tags read wrong once the sentences were printed (2026-10-11).** Drafted
      fixes 2026-10-16, to confirm (the YAML keys are in `content/islenskubraut/README.md`):
  - `matur`: the frame now has `except: [drykkur]`, so a drink is never offered
    `Maður borðar hann …`. The printed card still has the frame, since it is about the food on
    it.
  - `farartaeki`: the blank has `forms: { þögult: agree }`, so it prints `Hann hljómar þögull.`
    and `Hún hljómar þögul.`, with `hátt` and `lágt` as written. `dyr` needed nothing: its
    subject `dýr` is neuter. If `þögull` is the wrong word after `hljómar`, change the chip.
  - What was found:
    - `matur`: `Maður borðar það ___.` takes every subject, so it printed
      `Maður borðar hann á morgnana.` about a `drykkur`. One drinks a drink.
    - `dyr`, `farartaeki`: `Það hljómar ___.` put the sound chips in as written. `hátt` and
      `lágt` work as adverbs for any subject, but `þögult` is the neuter adjective, so
      `Hún hljómar þögult.` (a `rúta`) and `Hann hljómar þögult.` (a `bíll`) did not agree. Tagging
      the whole blank `agree` would also have turned `hátt` into `hár`.
- [ ] **The page's own Icelandic, drafted by Claude.** The title `Setningasmiður`, the prompts
      `Veldu setningaramma` and `Um hvern er setningin?`, the draft note `Drög: kennari hefur ekki
enn farið yfir þessar setningar.`, and the note under the sentence, `Undirstrikuðu orðin
breytast frá spjaldinu svo að þau passi við setninguna.` Try it at
      `/islenskubraut/smidur/klaednadur` after the next deploy. The teachers' list at
      `/islenskubraut/smidur` (2026-10-16, linked from nowhere) adds three more: its intro, `Opna
setningasmið`, and the statuses `drög, ekki birt nemendum` / `staðfest, birt á spjaldinu`.
- [ ] **To sign a category off**, add `confirmed: true` under `builder: A1:` in its YAML. The card
      page then links to the builder (`content/islenskubraut/README.md`).
- [ ] **Chips that are phrases are left as written** apart from their adjectives:
      `með hjólum` stays `með hjólum` in `Hann er með hjólum.` Check the printed list reads
      right with every subject.

### C10. Pictograms on the A1 chips (2026-10-11)

ARASAAC was chosen on 2026-10-11 (CC BY-NC-SA 4.0), and the website's A1 chips first. Every chip a
student sees at A1 has an entry in `content/islenskubraut/myndir/myndir.yaml` with an English
search word Claude drafted; the workflow is `content/islenskubraut/myndir/README.md`.

- [x] **Fetch the pictures.** Done 2026-12-24 (PR 279), on Siggi's ruling the same day (C57):
      fetch, show, print once approved. 161 of the 165 A1 words have a picture; 14 were approved
      in November.
- [x] **Approve each pairing (Siggi).** Done 2026-12-24 (PR 279): Siggi went through a review
      sheet of all 165 words beside their pictures, after Claude's first pass, and marked five.
      The other 142 were set `approved: true`, 156 of 161 (155 of 162 since `rófa` took
      `hali`'s picture the same day, C57), so every category passes
      the half rule, and the printed A1 cards, the A1 word lists and the picture cards print
      them.
- [x] **The five he marked have a new picture.** Approved by Siggi 2026-12-24 (PR 279), shown
      them beside their words with `rófa` and `hali` (C57). `rautt`, `grænt`, `hvítt`
      and `blátt` showed a splash of paint; he asked for red roses, green grass, snow and blue
      water, and they now show a rose (3151), grass (3113), a snowball (24891) and a wave
      (4706). `úti` showed a ball beside a square, and he asked for a house in place of the
      square; ARASAAC has no such picture, so it shows two people walking outside under the sun
      (38286). Every chosen picture is approved since then, 162 of 162.
      `svart` is still a splash of black paint and `inni` a ball inside a square; he left both
      unmarked.
- [ ] **Four words have no picture:** `flatt`, `mjög stórt`, `engin` and `án hjóla`. Nothing
      ARASAAC has shows them; each entry says `none: true`. Say if a picture should be drawn for
      one, or the word left as text.
- [ ] **Twelve people are drawn with a chosen skin and hair,** so that Manneskja's people do not
      all look alike to students from many countries: `barn`, `fullorðin/fullorðinn`,
      `gömul/gamall`, `nemandi`, `kennari`, `læknir`, `kokkur`, `bílstjóri`, `listamaður`,
      `íþróttamaður`, `stjórnmálamaður`, and `börn` on Staðir. Claude chose who is drawn how.
      ARASAAC's stick figures (`há/hár`, `lág/lágur`, `ung/ungur`) have no skin to choose.
      `slæða` shows a hijab, the one headscarf ARASAAC has, and `lögreglumaður` a police officer
      (with the note on that word in C57).
- [x] **The licence on the cards (ruled 2026-12-24, C57):** approved pictures go on the printed
      cards, which then carry CC BY-NC-SA and ARASAAC's credit: free for the school, not for
      sale, shared on the same terms. **Built 2026-12-24 (PR 279):** the A1 card's question page
      prints each approved picture above its word (beside it in a coloured box), as large as
      the card's three pages allow, with the credit above the footer. Since the pairings above
      were approved the same day, a card prints every chosen picture.
- [x] **Pictures on the word lists** (ruled and built 2026-12-24, C57): the A1 list prints each
      word's approved picture before the word, once at least half of the category's A1 words
      have one, and a long list then takes two pages. Picture cards to cut out came with it.
- [x] **The credit's Icelandic.** Ruled 2026-12-29 (site text review, question 97; C104):
      `Myndtáknin eru eign héraðsstjórnar Aragóníu. Sergio Palao gerði þau fyrir ARASAAC
(https://arasaac.org), sem dreifir þeim með Creative Commons-leyfinu BY-NC-SA.` The review
      sheet's few lines are still Claude's.
- [x] **Six new pictures approved (Siggi, 2026-12-29, PR 394; C104):** `á landi` (2302),
      `á sjó/vatni` (2925), `í lofti` (38270), `kennir` (26809), `eldar` (2342) and `syngur`
      (6960). He saw them on one sheet and chose "Approve all six", so all 165 pictures are
      approved and the A1 cards print 240. `listamaður`, `stjórnmálamaður` and
      `hjúkrunarfræðingur` left the A1 chips with their pictures the same day.

### C11. Links out from the card pages, "Fleiri úrræði" (2026-10-16)

Each card page can show links to resources elsewhere: Bildetema's Icelandic edition (one theme per
card), the Icelandic–Polish dictionary, Icelandic Online, IceFlash 4K, Málið, ISLEX, MMS's
Orðasjóður and Hvítar lygar, and MEMM's materials list. They are in
`content/islenskubraut/tenglar/tenglar.yaml`. Every address answered on 2026-10-16. Claude drafted
the names and descriptions.

- [x] **Bildetema is approved** (Siggi, 2026-12-24, with the ruling on the students' languages,
      C57): it has all six of the languages he named among its thirty, with pictures and sound.
- [x] **The other nine are approved** (Siggi, 2026-12-24, C57), from a list of their names,
      levels and audiences, all ten addresses having answered that day. Three things about them
      that the list did not hide and that stay true:
  - **Staðir.** Bildetema has no theme for places in town, so Staðir links to
    "Hús og heimili" (house types and rooms).
  - **IceFlash 4K.** Its hi.is project pages now return 404, so it links to HÍ's English set-up
    PDF.
  - **Orðasjóður and Hvítar lygar.** Both are listed for teachers, not students.
- [ ] **The names and descriptions on the panel** were drafted by Claude and approved as a list;
      a teacher reading the card page may still want one worded differently.
- [ ] **The panel's own Icelandic**: `Fleiri úrræði`, `Fyrir nemendur`, `Fyrir kennara`, and the
      draft note.
- [ ] **Run `pnpm islenskubraut:tenglar --online` once a term**, from a machine that can reach the
      sites. A link that has moved fails it.

### C12. Word lists, "Orðalisti" (2026-10-16)

One printable page per card and level: the words new at that level, a line for the student's own
language, and four review boxes. A2 and B1 list only the answers the level below does not print.

- [x] **"New at this level" stands** (Siggi, 2026-12-24, C57): at A2 and B1 a list prints only
      the words the level below does not, about 30 rather than 90.
- [ ] **Read one list per category** from a card page's "Orðalisti (PDF)" link.
- [ ] **The Icelandic, drafted by Claude:**
  - the title `Orðalisti`
  - the column headings `Orð` and `Á mínu tungumáli`
  - the review headings `1.`, `3.`, `7.` and `14.`
  - the instruction `Orðin á spjaldinu.` / `Ný orð á spjaldinu á stigi A2.` `Skrifaðu hvert orð á
þínu tungumáli. Rifjaðu orðin upp eftir 1, 3, 7 og 14 daga og merktu við í hvert sinn.`
  - the button `Orðalisti (PDF)`
- [x] **The A1 pictograms go on the lists** (built 2026-12-24, C57), once at least half of a
      category's A1 words have an approved picture (C10). A list with pictures may be two pages.

### C13. Guessing game, "Hvað er þetta?" (2026-10-16)

Two printable pages per card and level: cut-out cards that each name a thing and say what the card
says about it, and a question sheet for the student who guesses. The things and their descriptions
are in `content/islenskubraut/giskaleikur/`, one file per category, and were **drafted by Claude**:
eight or nine things per category. The card page does not link a game until its file says
`confirmed: true`; add `?drog` to a card page's address to see the link anyway.

- [ ] **Read each category's game at all three levels**, from a card page with `?drog`. Is each
      description true, and are the things ones a student at that level knows? The A2 and B1 games
      add things the A1 game does not have.
- [ ] **The Icelandic, drafted by Claude:**
  - the page titles `Hvað er þetta? Spjöld` and `Hvað er þetta? Spurningablað`
  - the rules: `Leikurinn er fyrir tvo. Nemandi A dregur spjald og segir ekki hvað er á því.
Nemandi B spyr spurninganna hér fyrir neðan, einnar í einu. A svarar í heilli setningu með
orðunum á spjaldinu. B strikar yfir það sem getur ekki verið rétt. Þegar B veit svarið spyr B:
„Er þetta …?“ Svo skiptið þið um hlutverk.`
  - the headings `Spurningar`, `Hvað getur það verið?` and `Svaraðu svona`
  - the button `Hvað er þetta? (PDF)`
- [ ] **Set `confirmed: true`** in each category's file once it is right. That is what puts the
      link on the card page.

### C14. Talk-to-write sheets, "Frá tali til texta" (2026-10-16)

One printable page per card and level: say it with the frames, read a short model text, fill the
same text with the card's words taken out, then write your own. The 18 model texts are in
`content/islenskubraut/texti/` and were **drafted by Claude**. Every sentence parses in Greynir,
which checks grammar, not meaning. The card page does not link a sheet until its file says
`confirmed: true`; add `?drog` to see the link anyway.

- [ ] **Read all three levels of each category**, from a card page with `?drog`. Is each text
      true, natural Icelandic, and at its level? A2 grows from the card's own example; B1 is a
      school genre (Dýr a report, Matur a comparison, Farartæki an explanation, Manneskja a job
      description, Staðir a description of a place, Klæðnaður advice).
- [ ] **Look at the gaps on each sheet.** The build chooses them from BÍN and the card's words, so
      a teacher may want a word added to or removed from the card, or the text reworded.
- [ ] **The Icelandic, drafted by Claude:**
  - the title `Frá tali til texta: <genre>` and the step headings `1. Segðu frá`, `2. Lestu`,
    `3. Fylltu í`, `4. Skrifaðu`
  - `Veldu eitthvað á spjaldinu og segðu félaga þínum frá því. Notaðu rammana.`
  - `Lestu textann. Hver hluti hans segir eitthvað ákveðið og nafnið stendur við hann.`
  - `Brjóttu blaðið svo að textinn hér fyrir ofan sjáist ekki. Fylltu í eyðurnar með orðunum í
rammanum.`
  - `Skrifaðu tvær til fimm setningar um eitthvað annað á spjaldinu. Notaðu rammana í 1. hluta.`
  - the genre and stage names in each file, and the button `Frá tali til texta (PDF)`
- [ ] **Set `confirmed: true`** in each category's file once it is right.

### C15. Recordings on the cards, "Hlustaðu" (2026-10-16)

A play button beside every word, frame and worked example on the card page: 567 recordings,
synthesised with Reykjavík University's Talrómur C voice (CC BY 4.0). **None plays for students
until a teacher approves it on the listening page** and `pnpm islenskubraut:yfirferd --apply`
writes it `true` in `content/islenskubraut/hljod/hljod.yaml`; the build refuses a `true` written by
hand. Add `?drog` to a card page to hear them. Workflow: `content/islenskubraut/hljod/README.md`.

- [ ] **Listen to the recordings** on `/islenskubraut/yfirferd/hljod` (2026-10-16), which marks
      each one `Rétt` or `Rangt` and sends the marks back as a file (C20).
      `pnpm islenskubraut:yfirferd <files> --apply` then adds their verdicts to the record, a
      new file in `content/islenskubraut/hljod/mat/`, which is committed, and gives every recording the
      value all the verdicts there give it: `true` heard as right and never wrong, `rangt` the
      other way, `false` heard both ways. A recording made again goes back to `false`, and a
      ruling (`--urskurdur "Nafn"`, kept in the record) settles one heard both ways
      (`content/islenskubraut/hljod/README.md`). The page puts first the ten that a speech recogniser
      heard as something else, over 20 %: `les`, `gogg`, `goggur`, `úr ull`, `reglustika`, `feld`,
      `húfa`, `oddhvasst`, and of those made on 2026-12-24 `egg` (heard `ek`) and `hrísgrjón`
      (heard `hrísk rjón`). The research estimated 3–5 hours for all of them, so the work can be
      split by card.
- [x] **Is a synthetic voice acceptable for the cards at all?** If not, the same files can be
      recorded by a person under the same names. Each one then goes back to `false` until it has
      been heard again, so nothing a person recorded plays to students unheard. **Ruled
      2026-12-24 (Siggi, C57): it stays, and the teachers listen.** A person records over a clip
      heard as wrong.
- [x] **Record `hlýtt`** (2026-10-18), the one text on the cards without a clip. The clothes card
      said `heitt` to the touch until a teacher's correction: `heitt` is for food, `hlýtt` for
      clothes. It has no play button until `pnpm islenskubraut:hljod --jobs` and
      `talgerving.py` have made one, on a machine with the Talrómur setup. **Made 2026-12-24
      (PR 279)** with the 33 other texts that had none, in a cloud session: every one of the 534
      texts on the cards then had a recording (541 since the tail words on Dýr the same day), and
      none has been heard by a person.
- [ ] **`geltir` and `galar` on Dýr, 2026-12-29 (site text review, PR 387).** The guessing game
      gave the dog `gelur`, the cock's sound. The card's sounds at A2 and B1 now hold `geltir`
      for the dog, which the game uses too, and `galar` for the cock where `gelur` stood: Siggi
      ruled `Haninn galar` the same day, which replaces his confirmation of `gelur` on
      2026-10-09. Both have a Polish gloss (`szczeka`, `pieje`, machine-drafted, C18) and a
      recording made the same day with the same voice in a cloud session. The recogniser heard
      both as written; no person has heard them. The clip of `gelur` stays in the folder and
      plays nowhere. 542 texts on the cards, each with a recording.
- [ ] **The QR codes on the printed cards** wait until some recordings are approved.
- [ ] **The Icelandic, drafted by Claude:** the button label `Hlusta: <texti>` (read by screen
      readers) and the credit line `Upptökur: <rödd>.`. The listening page's own text is C20's.

### C16. Can-do statements, "Ég get…" (2026-10-16)

Three or four statements per card and level, printed as four strips for students to rate
themselves (_ekki enn_, _með hjálp_, _sjálf/ur_) and a class checklist for the teacher, in
`egget-*.pdf`. The 72 statements are in `content/islenskubraut/egget/` and were **drafted by
Claude** from each card's questions and frames. The card page does not link a sheet until its file
says `confirmed: true`; add `?drog` to see the link anyway.

- [ ] **Read each category's statements at all three levels.** Does each describe something the
      card at that level really lets a student do? Should they follow MMS's hæfnirammi or the
      ÍSAN1Í course outcomes more closely?
- [ ] **The ratings and the checklist's instructions, drafted by Claude:**
  - the ratings `ekki enn`, `með hjálp`, `sjálf/ur`
  - `Klippið blaðið í fjóra miða, einn fyrir hvern nemanda. Lestu hverja setningu og merktu við
það sem passar núna. Þetta er ekki próf.`
  - `Hlustaðu á nemanda tala um spjaldið og skrifaðu H (með hjálp) eða S (sjálf/ur) í reitinn.
Listinn er til að fylgjast með framförum, ekki til einkunnar.`
  - the button `Ég get… (PDF)`
- [x] **Label every card "A1 · 1. stig" and so on**, matching MMS's framework, as the research
      proposes? **Ruled 2026-12-24 (Siggi, C57): no.** The levels stay A1, A2 and B1 with no
      `stig` label.
- [ ] **Set `confirmed: true`** in each category's file once it is right.

### C17. Visible grammar on the sentence builder (2026-10-16)

Item 7 of the research, built on the sentence builder page (`/islenskubraut/smidur/<flokkur>`), so
it reaches students exactly when the builder does: once C9 confirms a category's tags. Three
parts, all read off the builder's tags and BÍN's tables:

- **Why each underlined word changed.** One line per word, from five templates in
  `apps/islenskubraut/src/components/Malfraedi.tsx` (`reason`):
  - `„það“ verður „hann“ af því að „ávöxtur“ er karlkyns og í eintölu.`
  - `„það“ verður „hún“: fornafnið fylgir manneskjunni.`
  - `„er“ verður „eru“ af því að „skór“ er í fleirtölu.`
  - `„sætt“ verður „sætur“: lýsingarorðið fylgir „ávöxtur“ (karlkyn, eintala).`
  - `„feldur“ verður „feld“: á eftir „hefur“ kemur þolfall.`
- **Allar myndir orðsins:** under an inflected word, its BÍN table:
  - a noun's four cases in each number
  - an adjective's four cases in each gender, singular

  What differs from the base form is in bold, and the form in the sentence is ringed.

- **Æfing:** a sentence with an inflected word left out and its forms to pick from. A wrong pick
  says `Ekki alveg. Reyndu aftur.`, a right one `Rétt.` and the reason. There is no score, and
  nothing is saved.

- [ ] **Read the five templates.** Is `þolfall` the word to use with A1 students, or should the
      line say less? Should the reason name the case of the pronoun too?
- [ ] **Try the drill** on two or three categories. It asks about every inflected word in the
      level's sentences, in order. Is that the right length, or should it stop after ten?
- [ ] **Not built:** a gender colour on every card, the research's optional fourth part. It would
      change the printed cards, so it waits for C8.

### C18. Students' own languages, "Á þínu máli" (2026-10-16)

A picker on the card page puts a student's own language beside each word on the question card,
with a link to look the word up. One file per language in `content/islenskubraut/glossur/`. **Only
an approved language is offered** once the drafts are no longer live; `?drog` shows drafts, and
while the drafts are live every language shows, an unread one under a note in its own words that a
machine wrote it (C57, 2026-12-24). Workflow: `content/islenskubraut/glossur/README.md`.

- [ ] **Polish: glosses, the dictionary, or both?** `pl.yaml` glosses every chip at every level,
      **drafted by machine translation (Claude)**: the 103 A1 chips first, then on 2026-10-18 the
      223 that appear only at A2 and B1, which until then showed the dictionary link alone. The
      A2 and B1 drafts were each checked against Árnastofnun's dictionary by the drafter and by a
      second reviewer. Each chip also links to that dictionary
      (`polska.arnastofnun.is/pl/leit/<word>`, which finds `feld` under `feldur`). Calls a speaker
      should look at first:
  - **Smell takes an adverb** (`Jak pachnie? — mocno, świeżo`), as the A1 `gott → dobrze` already
    did, while taste and looks take a neuter adjective (`mocne`). On Matur the same chips answer
    both, so `pl.yaml` has a `questions` key for a gloss under one question of a card; Farartæki
    uses it too, where `hátt` is loud under Hljóð and tall under Útlit.
  - `námsráðgjafi` → `pedagog szkolny`, the dictionary's `doradca zawodowy i edukacyjny` being too
    long for a chip; `listir` → `sztuka`; `félagsfræði` → `socjologia`; `úlpa` → `kurtka zimowa`,
    since `jakki` is `kurtka`; `í hádeginu` → `w przerwie obiadowej`.
  - `sportbíll` → `samochód sportowy` (the word was `sportvagn` until 2026-12-24, C57), and
    `á lestarstöðinni` → `na dworcu kolejowym`, drafted the same day.
  - **With a Polish speaker:** they read the glosses, then set `approved: true` and `approvedBy`.
  - **Without one:** delete `words` and `categories` and approve the dictionary link alone. Its
    entries are written by Árnastofnun's editors.
- [x] **Which other languages?** Answered 2026-12-24 (C57): the group's first languages are
      Arabic, Spanish, Urdu, Ukrainian, Russian, Vietnamese and others. The six are drafted at A1
      (`ar`, `es`, `ur`, `uk`, `ru`, `vi`), 152 chips each. Arabic and Urdu are written right to
      left, which the page handles, and their glosses are set a little larger.
- [ ] **Who checks each language?** Nobody on the project reads most of them. The research's cost
      is 1–2 hours of a speaker's time per language for the A1 chips: a teacher, an older student
      or an interpreter. They read the file, then `approved: true` and `approvedBy` are set and
      the machine's note goes. Calls a speaker should look at first:
  - **Arabic and Urdu verbs say who acts.** Under Manneskja's `Hún/Hann ___.` the gloss gives
    both forms, in the card's order (`تعمل/يعمل`); elsewhere the masculine alone.
  - **One Spanish for several countries:** `carro (coche)`, `computadora`, `suéter`, `rosado`,
    `calcetines (medias)`.
  - **Smell follows the Polish file's habit**, an adjective agreeing with the word for smell
    (`хороший`, `طيبة`); Vietnamese says `thơm`, `hôi`.
  - `slæða` is `وشاح الرأس (حجاب)`, `سر کا اسکارف (حجاب)`, `хустка`, `платок`, `khăn trùm đầu`,
    `pañuelo (para la cabeza)`; `húsdýr` is a farm animal, `gæludýr` a pet.
  - A2 and B1 chips have no gloss in the six yet, so a chip there shows nothing under it.
- [ ] **The note's Icelandic half, drafted by Claude:** after the language's own words the page
      says `(Vélþýðing sem enginn hefur lesið yfir.)`, for a teacher who cannot read them.
- [ ] **The Icelandic, drafted by Claude:** the picker's label `Á þínu máli`, its first option
      `Bara íslenska`, and the link name `Orðabók: <orð>` that screen readers say.

### C19. Skólinn, a seventh category (2026-10-16)

`content/islenskubraut/skolinn.yaml` is the language of school, drafted by Claude: things in the
school bag, subjects, instructions, where, who and when.

- **A1** names things and follows simple instructions (`lestu`, `skrifaðu`).
- **A2** adds task verbs (`lýstu`, `berðu saman`, `útskýrðu`) and asking for help.
- **B1** frames follow WIDA's four key uses (recount, explain, argue, discuss). A B1-only
  "Námsorð" question holds the twelve most frequent nouns, verbs and adjectives of LÍNO-2
  (CC BY 4.0), in MÍNO order: `hluti`, `áhrif`, `breyting`, `mikilvægur`, `einstaklingur`,
  `starf`, `auka`, `meðferð`, `heimild`, `greina`, `tengja`, `hugmynd`.

**The category is a draft (`draft: true`)**: the home page leaves it out, its card works at
`/islenskubraut/spjald/skolinn`, and `/islenskubraut/?drog` shows it in the grid. Its guessing
game, talk-to-write text, can-do statements, pictogram search words, recordings and Polish glosses
are drafts too, under C13–C18.

- [ ] **Read the card at all three levels.** Are these the right things, places and subjects for
      Kvennaskólinn? Is the list of instructions the one teachers actually use?
- [x] **Námsorð stay the top twelve by frequency** (Siggi, 2026-12-24, C57), until a teacher
      reading the card picks others by hand. Words like `meðferð` and `heimild` are frequent
      across subjects but not obvious at B1, which is the teachers' to judge with the rest of
      the card. The research suggested 30–50; twelve fit the printed card.
- [x] **BÍN does not know** `námsorð`, `verkefnablað` and `LÍNO` (in the B1 teacher note).
      `verkefnablað` (a headword in Íslensk nútímamálsorðabók) and `LÍNO` (the list's name) were
      accepted in `content/islenskubraut/bin/ekki-i-bin.yaml` on 2026-10-16. `námsorð` is in no
      dictionary on Málið.is, nor is `námsorðaforði`; it is LÍNO's own word, so keep it or name
      it otherwise (`orð sem eru notuð í öllum fögum`?). **Siggi accepted `námsorð` on
      2026-12-24 (C57)**, so this item is closed but for a teacher's reading of the card.
- [ ] **When it is right,** delete `draft: true` from `skolinn.yaml`, and the card joins the grid.

### C20. The teachers' review pages (2026-10-16)

`/islenskubraut/yfirferd` lists everything on Íslenskubraut that waits for a teacher, card by
card. For each card it shows the card itself, the word list, the guessing game, the talk-to-write
text, the can-do statements, the sentence builder, the recordings, the links and the glosses. Each
has its state (`birt nemendum`, `staðfest` or `drög`), links that open it as a student sees it and
as it prints, and a box for a note. `/islenskubraut/yfirferd/hljod` plays every recording with
`Rétt` and `Rangt` beside it (C15). No page a student can reach links to either; they link to each
other, and `Yfirferd.test.tsx` fails if any other file in the app quotes their routes.

The notes stay in the teacher's own browser, also after they press `Sækja skrá`, which saves a
file, or `Afrita sem texta`, which copies text for an email, until they clear them. No server holds
them. Two tabs with the pages open keep each other up to date. A private window keeps them until it
is closed, and Safari on iPhone and iPad deletes them after seven days without a visit; the page
cannot tell, so it says both in any case, and it warns when the browser refuses storage outright. `pnpm islenskubraut:yfirferd <files>` prints every note by item, with the
verdicts on the recordings, and `--apply` adds them to the committed record `hljod/mat/` and
writes the values (C15). Per recording, a reviewer's latest verdict counts; pressing the pressed
button takes one back, and a mark merely missing from a later file, as after `Hreinsa allt`, still
stands from an earlier one. A teacher types a name before sending, for the report; the page also
gives each browser a random id, and the record keeps a hash of it and the name, so two teachers
of one name stay two, as do two sharing a browser, and the record names nobody.

An adversarial review of the pages on 2026-10-16 found and fixed: two tabs overwriting each other,
a double click on `Hreinsa allt` erasing the review, the "not yet marked" filter hiding a row
before its note could be written, links that opened only the A1 card for links and glosses that
differ by level, a note box that closed when emptied, pages opening scrolled to the middle, a tab
left open across a deploy going blank, and a recording marked wrong being approvable by a later
run. A second review of those fixes the same night found and fixed: a recording replaced after it
was approved still playing as approved, a conflict a person had settled being undone by the next
run, a second tab's echo swallowing keystrokes, a reload losing the reader's place on every page,
two teachers' files sharing one name, and a verdict taken back still counting. A third pass
found that deciding by when a verdict was given, against when a value was set, let a "wrong" that
arrived after an `--apply` vanish without a word; values are now worked out from all the verdicts
together, whatever order the files arrive in, and a person settles a disagreement with a ruling.
A fourth pass found that working them out from the files passed let a machine holding fewer files
approve a recording another had heard as wrong, and that a ruling lasted only for the run that
made it; the verdicts and rulings are now kept in the committed record (`hljod/mat/`), and the reviewer is
the browser, not the name typed. A fifth pass found that a git merge of two runs could still
leave `hljod.yaml` approving what the record rejected, that a ruler could never change their mind
from another browser, that a verdict on one recording of a text was overwritten by one on the next,
that a page left open across a deploy stamped verdicts with the old audio, that two reviewers'
downloads could share a name, and that the review pages lost their place after a `#card` link or
on the way back. The build now checks `hljod.yaml` against the record, the latest ruling decides,
the record keeps each recording's verdicts apart, the listening page checks the audio it plays,
the download names the browser, and the scroll keeper was fixed for both. A sixth pass found that
resolving a merge conflict by taking one side whole revived a removed ruler, lost one side's new
recordings and approvals, and could approve a remade recording nobody had heard; that Firefox
replays the previous page's copy of a clip for a while after a reload, so the audio check passed
on old audio; that a note could still be written on a remade row; that a later download from the
same browser replaced an earlier one; that the copied text could not be applied; and that the
report miscounted. Conflicts are now merged recording by recording against the base, a clip is
asked for by its version, downloads carry their time, the copied text carries the file's data,
and a dry run says whether the files' verdicts are in the record yet. A seventh pass found that a
`true` could still reach students unheard when a person took one side of a conflict whole, since
nothing in the files tells a carried-over approval from a real one; that a stale tab could still
overwrite a newer verdict before playing the clip; that the copied text broke under an email's
line wrapping, carried no data for a review of the cards alone, and lost a second copy in the same
email; and that a merge dropped the other side's voice credit and miscounted what it revoked. Now
a recording plays only with an approval of its current audio in the record, every clip address
carries its version, the copied text is base64 in short lines and always present, and a conflicted
`hljod.yaml` starts from git's own merge. An eighth pass found that taking one side of `mat.json`
whole still let a recording a teacher heard as wrong play, since the approval left was backed; that
a criss-cross merge revived a removed ruler; that a CRLF checkout could not resolve a conflict;
that a stale tab, or one still checking what it had just played, could file a verdict under the
wrong audio; that two teachers sharing a browser were one reviewer; and that the recordings sheet
still said to write `true` by hand. Now a file git holds unmerged is merged again whatever it shows,
the build refuses a merged record that lost an entry, the real merge bases stand in for git's
crossed one, a play locks its row until its audio is known, a reviewer is the browser and the
name, and approvals are given only on the listening page. A ninth pass found
that the record, a single `mat.json`, could still lose a teacher's "wrong" in a merge: where a side
held an older verdict under the same key, in a rebase or cherry-pick, and its rulers too; that a
failed or late audio check unlocked a row already found remade; and that a retyped name could not
take a mark back. The record is now a folder of files only ever added, so git never merges it;
only the latest play's check counts and a failed one changes nothing; and a browser's later
withdrawal cancels its earlier approval under any name. A tenth pass found
that a `git revert` or `merge -s ours` could still take a file of the record out, that a stale
`REBASE_HEAD` made the tools merge markers from an unrelated operation, that rulings went by each
machine's clock, and that leaving the listening page within the app forgot a remade recording. The
tools now refuse while a record file is missing, count a rebase only while it runs, stamp rulings
after the latest, and keep what plays found until a reload. An eleventh pass found that a file a
merge commit added escaped that check, that a commit dropped by `git rebase --skip` takes its files
with nothing left to say so, that a shallow clone sees only part of history, and that stamping a
ruling after the latest made two machines' rulings tie. Now the check reads merge commits, the
tools warn before a skip and refuse to add to the record while a merge, rebase, cherry-pick or
revert is open, CI checks with the whole history, and a ruling on a clock not past the latest is
refused. The level buttons on the card page also ran 2 px past a 360 px screen in a wide fallback
font (DejaVu Sans) until the web font arrived; they now share the row on a phone.

This was chosen over the spreadsheet round trip for this first review, for two reasons. The
workbook's instructions are still placeholder Icelandic (`CLAUDE.md`, "UNFINISHED"). And the
workbook carries only the card text, not the PDFs, recordings, builder or links.

- [ ] **The pages' Icelandic, drafted by Claude.** On the review page: the intro and its four
      steps, each item's one-line hint, the three states, and the sending box
      (`Senda yfirferðina`, `Sækja skrá`, `Afrita sem texta`, `Hreinsa allt`, `Hætta við` and the
      confirmation, what each says once pressed, the line on what the browser keeps, the request
      for a name, and `Dregið til baka`, `Metnar áður en …` and the line before the data in the
      copied text). On the listening page: the three paragraphs, the filters,
      `Talgervillinn segir: …`, `(merkt röng)`,
      `Í þessum vafra er mat á annarri útgáfu upptökunnar. Hlustaðu á hana hér áður en þú metur hana.` and
      `Þessi upptaka hefur verið gerð aftur síðan þú opnaðir síðuna. …`. The script's report is
      Icelandic too, and drafted the same way.
      They are the only instructions a reviewer gets, so read them as a colleague will.
- [ ] **Who reviews what?** One teacher per card, or everyone everything? The listening page
      filters by card, so a link like `/islenskubraut/yfirferd/hljod?flokkur=dyr` hands one
      reviewer one card's recordings.
- [ ] **The Polish glosses need a Polish speaker**, not an Icelandic teacher (C18). The page says
      so on that row.
- [ ] **Run the deploy check in A first**, so that every link on the page opens.

### C21. Found writing the game READMEs (2026-11-02, PR #137)

Each is recorded in the game's README under `## Open`, with file and line.

- [x] **Einingagreining Stig 3's intro, two sentences.** `Veldu fæstu skrefin — styttri leiðir gefa
nákvæmari niðurstöður.` (`Level3.tsx:434`) is wrong: the level's own feedback says
      `Allar leiðirnar hér gefa sama svarið`, and Stig 0 teaches that exact factors limit nothing.
      `lengd skiptir ekki máli` (`:452-453`) is untrue too: `scoreExplanation` credits by length.
      Reword, or change the scoring? **Reworded 2026-12-22 (PR 229):** both sentences are gone, and
      the page now says why the route with the fewest steps is picked (listed for reading in C34).
      The written explanation is not scored, and since PR 281 it may be left empty.
- [x] **Hints that state the answer still count in Oxun og afoxun and Lewis-formúlur.** The
      2026-10-23 ruling (C3: such a hint counts as a revealed answer) reached VSEPR, gas-law and
      equilibrium-shifter only. Redox Stig 3's one hint gives the electron counts on all six
      problems and the multiplier on five; Stig 1's hint gives the oxidation number on three of ten;
      Lewis Stig 1's fourth tier is the worked solution. Extend the ruling to them?
      **Done 2026-11-15 (PR #165):** a right answer under such a hint is not counted in either
      game (`hint-reveals-answer.test.tsx` in Lewis-formúlur, `right-count.test.tsx` in Oxun og
      afoxun). Siggi's ruling of 2026-12-23 (decision card: "One rule in every game") keeps it.
      `docs/game-ux-standard.md` now states the rule as two tests, and `ux-standard.test.ts`
      holds every game to the three sentences a verdict says it in (PR 290).
- [x] **VSEPR Stig 3 still explains SF₆'s expanded octet with d-orbitals** (`Level3.tsx:166`);
      decision 7 was applied to Stig 2 only. Same model in Stig 3? **It stays (Siggi, 2026-12-24,
      decision card): Stig 3 keeps sp³d² for SF₆ and the hint that it needs d-svigrúm, since the
      book's chapter 8 teaches sp³d blendingssvigrúm. October's rewording of why an octet expands,
      in Stig 2 and Lewis-formúlur, stays too.**
- [x] **pH Títrun's HF `initialPH` is 2,08 where √(Ka·C) gives 2,00.** Pinned by an `it.fails`
      test "pending a teacher decision". No screen shows it. **Set to 2,00 on 2026-11-14 (Siggi's
      go-ahead), like the other weak acids' √(Ka·C) values.**
- [x] **pH Títrun: which litvísar Stig 2 accepts** (2026-11-14 review). Decision 113 (a) accepts
      one whose range contains the equivalence pH, so phenolphthalein is wrong for HCl + NaOH. The
      textbook (`ch14/m68809`) says methyl red, bromothymol blue or phenolphthalein all work there,
      because the curve is vertical: on the game's own curve phenolphthalein changes within 0,05 mL
      of equivalence. Recommended: accept a litvísir whose colour change falls within about 0,1 mL
      of equivalence on the curve. **Ruled 2026-11-14 by Siggi: that rule**, applied in PR #148.
- [x] **pH Títrun Stig 2, the bench's order** (2026-11-14 review). The litvísir is
      chosen after titrating, so the flask shows a universal-indicator colour while pouring and the
      choice is never seen to work; and every task states the sample's concentration, so the
      titration finds nothing the student did not know. Choose the litvísir first and hide the
      concentration (asking for it from the marked volume)? Both change the level's flow and its
      `e2e/mobile-game-screens.ts` paths. **Done 2026-11-14 on Siggi's go-ahead:** litvísir first,
      a random sample concentration, the endpoint read at the colour change and the concentration
      graded on the student's own endpoint.
- [x] **Hvarfhraði, decision 80** (the Maxwell–Boltzmann tail and the catalyst demo copying the
      sliders only on mount) has no ruling in the decisions document and the code is unchanged,
      while C3 above reads "Done: 12–122". Rule it, or record why it is done. **Ruled (b) by
      Siggi on 2026-12-24 (decision card) and built the same day, PR #288: a magnified
      inset of the tail above Ea, and the catalyst demo follows Stig 1's two sliders. The ruling
      and what was built are in the decisions document; the sentences to read are in C35.**

### C22. The Orðaforði page's word levels (2026-11-12)

The Orðaforði page, the card's first page on the web and in print, showed the same words at A1,
A2 and B1: its word groups (`subCategories` in the YAML) had no level. Each word now has a
starting level, `startsAt` under its group (A1 when unlisted), and the page shows the words up to
the level chosen. A group with no word yet at a level is left out at that level. The spreadsheet
carries the level in the `stig` column of each `Valkostur` row.

**The levels were drafted by Claude against the official curricula**, _Íslenska fyrir útlendinga_
2008 (A1–A2) and 2011 (B1–B2), supplied by Siggi on 2026-11-12. Neither lists words by level, so
each group goes where the curricula put its topic (colours, clothing, food, jobs and daily
activities at A1; holidays, emergency services, geography and travel at A2), and only the less
basic words within it start later. A check against Cambridge's CEFR-graded English word lists
(there is no Icelandic one) then moved six words to A1 (`flýgur`, `syndir`, `hleypur`, `mótorhjól`,
`lest`, `leikvöllur`), so 166 of the 233 words start at A1, 63 at A2 and 4 at B1. The reasoning,
card by card, is `docs/research/islenskubraut-stig/README.md`. It takes ÍFÚ 1–2 as A1 and ÍFÚ 3–4
as A2, which the 2008 curriculum does not state.

**Siggi ruled on 2026-11-12** (project thread):

- [x] ÍFÚ 1–2 is A1 and ÍFÚ 3–4 is A2. Right.
- [x] Skólinn keeps its basic school words at A1, against ÍFÚ 4. Keep.
- [x] `trefill`, `með skegg`, `sjúkrahús`, `í fjöllunum` and `fræg`, which the English lists put at
      A1, stay at A2.
- [x] The Spurningaspjald's answers, applied: every colour at A1 (`gult`, `bleikt`, `brúnt`,
      `appelsínugult`), all ten basic garments at A1 with `hanskar` and `trefill` at A2, the seasons,
      `um helgar` and `á virkum dögum` at A1, and `slétt` and `gróft` moved from A1 to A2. The new A1
      chips have `myndir.yaml` entries with a search word and no picture yet; their Polish glosses
      already existed. Lögun is unchanged.
- [ ] **The Icelandic teacher's final approval** of the Orðaforði and the moved answers, card by
      card at A1, A2 and B1 (`/islenskubraut/yfirferd` links each card at each level).

### C23. Nærmynd, the particle view of a titration (2026-11-14)

`3-ar/ph-titration` opens with a new menu card, **Nærmynd**: 25,0 mL of 0,100 M ediksýra titrated
with 0,100 M NaOH (titration 5, the book's ch. 14 example) in seven scenes and a slider, with the
particles in the flask, the equations and the títrunarferill moving together. Nothing is graded or
stored. Every number on it is computed from the game's own `calculateWeakStrongPH`; the details are
in the game's README.

- [ ] **The Icelandic wording**, drafted by Claude (`src/data/naermynd-steps.tsx`). Terms are the
      glossary's or the book's, with `meðjón` for spectator ion (Siggi, 2026-11-14), `heildarjónajafna`, `nettójónajafna`, `samoka basi`,
      `hálfjafngildispunktur`. The book's `basajónun asetats` was left out on 2026-12-27: the
      sentence before it says the same in plain words.
- [x] **Two exaggerated pairs**: at the start one CH₃COO⁻ and one H⁺ are drawn where the true
      amount is 0,27 of a particle, and at the equivalence point one CH₃COOH and one OH⁻ where it is
      0,002. Both carry a dashed ring and a note saying so. **Kept** (Siggi, 2026-11-15): at true counts scene 1
      would show an acid that does not ionise and scene 6 could not show why the pH is above 7.
- [x] **pH at half-equivalence shows 4,75 on the meter** beside Henderson-Hasselbalch's 4,74: the
      game's buffer ICE root sits 0,0005 above pKₐ, which tips the second decimal. The scene says so
      in one line. **Kept** (Siggi, 2026-11-15): the meter stays on the function that draws Stig 2's curve.
- [ ] On a projector and a phone (B-style hand check): the animation's pace, 0,7 s per drop.
- [ ] **Stuðpúðasmíði's Nærmynd** (2026-11-15), a buffer beside pure water with the same saltsýra
      or natríumhýdroxíð dripped into both, built on the same particle view, now shared. Its
      wording is drafted by Claude (`3-ar/buffer-recipe-creator/src/data/naermynd-steps.tsx`), and
      its two flasks sit side by side even on a phone, where each is about 160 px wide: check
      they read on a real phone.
- [ ] **Sýrufastinn's Nærmynd** (2026-11-15): flússýra diluted 1,0 → 0,10 → 0,010 M, then HCl
      beside flússýra. Wording drafted by Claude (`3-ar/syrufastinn/src/data/naermynd-steps.tsx`).
      Each glass holds the same 40 molecules in more water, so the three flasks are drawn the same
      size although their volumes differ a hundredfold; the text says so. **Kept** (Siggi, 2026-11-15); the
      wording is still open.
- [ ] **Hliðrun jafnvægis' particles** (2026-11-15): the generic R/P picture became the real
      species on one scale, in three frames from `applyStress`, for the 13 systems that can be
      drawn without exaggeration; the rest show none. Captions drafted by Claude
      (`3-ar/equilibrium-shifter/src/components/MixtureView.tsx`). **The weak acids keep no
      particles** (Siggi, 2026-11-15): an exaggerated pair is always one pair, so it could not show the shift.
      The captions' wording is still open.
- [ ] **Jafnvægisfastinn's Nærmynd** (2026-11-15): the water-gas shift from reactants and from
      products, Q traced to K, ICE tables read off the particles. Wording drafted by Claude
      (`3-ar/jafnvaegisfasti/src/components/NaermyndScreen.tsx`). The rate is chosen for display
      (mass action with kf/kr = K, no time units) and the screen says so. **Time kept** (Siggi, 2026-11-15);
      the wording is still open.
- [ ] **Varmafræði's tug of war** (2026-11-15): ΔH° and −TΔS° as bars that follow the
      temperature slider, in Könnun and after each answer. Wording drafted by Claude
      (`3-ar/thermodynamics-predictor/src/components/TugOfWar.tsx`), including the name
      `Reipdráttur`. **Renamed `Reipitog`** (Siggi, 2026-11-15); the captions' wording is still open.
- [ ] **Varmafræði's ΔG° og K** (2026-11-15): ΔG° = −RT ln K taught, explored on a slider and
      graded on six sourced problems (`3-ar/thermodynamics-predictor/src/components/GibbsKScreen.tsx`,
      `src/data/gibbs-k.ts`). Wording drafted by Claude, including the slip messages. Siggi ruled
      the same day that the Erfitt prompts on K (ids 23, 24, 27) stay ungraded and point there.
- [ ] **Leysnijafnvægi's Nærmynd** (2026-11-15): AgCl saturated, with a common ion, mixed with a
      Q meter, and the Mohr titration. Every picture is exaggerated (the ions are about one per
      four million water molecules), marked with a dashed ring in the two still scenes and said under each picture. Wording
      drafted by Claude (`3-ar/leysnijafnvaegi/src/data/naermynd-steps.tsx`).
- [ ] **Útfellingarhvörf's Nærmynd** (2026-11-15, year 1): Pb(NO₃)₂ with KI added in portions,
      PbI₂ falling out and K⁺ and NO₃⁻ drawn faded as meðjónir. Wording drafted by Claude
      (`1-ar/utfellingarhvorf/src/data/naermynd-steps.tsx`). **The liquid now rises** as the KI
      solution is added, 25,0 to 55,0 mL (Siggi, 2026-11-15), and the table gives the volume. The wording is
      still open.
- [ ] **Lausnir's Stig 0 Nærmynd** (2026-11-15, year 1): natríumklóríð, ediksýra and glúkósi at
      0,100 M with the conductivity bulb. Acetic acid's one ion pair is exaggerated (0,27 of a
      particle) and marked. Wording drafted by Claude (`1-ar/lausnir/src/data/naermynd-steps.tsx`).

### C24. Left over from the Year-3 audit's urgent fixes (2026-11-14)

The audit is `/mnt/project-files/3-ar-throun/throunaraaetlun-2026-11-14.md`; its Phase 0 fixes
landed in PR #150. These were left for a follow-up, each needing a ruling or a decision first:

- [x] **Gaslögmál, significant figures:** several stored answers carry more figures than their
      givens justify (the plan's Gaslögmál section). Round each to the figures its data has?
      **Ruled: yes**, every printed answer is rounded to the figures its data has (Siggi,
      2026-12-24, decision card of seven older content choices). Built 2026-12-24, PR #286; the
      choices made in building it are in C33 under Gaslögmál.
- [x] **Gaslögmál, givens in °C:** every temperature is given in K, so a student never converts.
      Give some in °C? **Ruled: yes**, some problems in the levels give the temperature in °C
      (same card). Built 2026-12-24, PR #286: eight of the 23, listed in C33 under Gaslögmál.
- [x] **Gaslögmál, units (plan decision 4):** atm only; the book also uses kPa, torr and mm Hg.
      Introduce them? **Ruled: no.** The levels stay in atm; torr and kPa are in Gasblöndur og
      efnahvörf (Siggi, 2026-12-24, decision card of seven older content choices). Nothing to build.
- [x] **Varmafræði, "Prótín (fellt) → Prótín (óvafið)"** (`data/problems.ts:268`): "fellt" reads
      as precipitated, not folded. The book's words for a folded and an unfolded protein were not
      checked; a ruling or a corpus check is needed before renaming. **Ruled** (Siggi, 2026-12-24,
      in the project chat): "Folded protein is "umbrotið prótein" and unfolded is "afmyndað" or
      "óumbrotið", while afmyndað is sometimes also used for misfolded." The problem now reads
      `Prótein (umbrotið) → Prótein (óumbrotið)`, with `óumbrotið` since `afmyndað` has the second
      reading, and the word is spelt as he and the book spell it. Done 2026-12-24, PR #280. The
      problem's name and question, redrafted to fit, are to read under C33 (Varmafræði spámaður).
- [x] **Varmafræði, CaCO₃'s S°:** the book's `m68865` row disagrees with itself (its ΔfG° is 83,7
      where its ΔfH° − TΔS° gives 149,3), so CaCO₃ was left out of `STANDARD_ENTROPY` and the
      game's 161 J/(mól·K) stays unsourced. Take Brown's value, or keep it out? **Ruled: the
      game keeps 161 J/(mól·K) and the book's row stays out of `STANDARD_ENTROPY`** (Siggi,
      2026-12-24, decision card of seven older content choices). Nothing to build.
- [ ] **The plan's other open decisions** (its "Decisions for Siggi", items 3 and 5–7) are raised
      as the work reaches them.
- [ ] **Gaslögmál, "Gasblöndur og efnahvörf"** (2026-11-15, Siggi's Phase 4 pick): Dalton's law,
      mole fractions, gas over water and gas stoichiometry as a menu screen, with eight of the
      book's m68752 problems. Its givens are in °C, torr and kPa, so the two items above are met
      there but not in the levels. Wording drafted by Claude
      (`3-ar/gas-law-challenge/src/components/BlondurScreen.tsx`, `src/data/blondur.ts`).

### C25. Year-3 gap projects left for later (2026-11-15)

From the Year-3 plan's Phase 4 (`/mnt/project-files/3-ar-throun/throunaraaetlun-2026-11-14.md`).
Already built: pKa (#152), weak bases and salt hydrolysis (#154), ΔG° = −RT ln K (#156), and
Dalton's law with gas stoichiometry (#157). Siggi (2026-11-15) asked for the rest to be logged as
future work. Each needs his go-ahead and a place before it is built; the process is
`docs/game-audit-process.md`.

- [ ] **Polyprotic acids** (book ch. 14, _Fjölvirkar sýrur_): stepwise Ka₁, Ka₂, Ka₃ and why the
      first step sets the pH. Suggested home: a Sýrufastinn menu screen. Constants from Appendix D.1.
- [ ] **Complex ions** (book ch. 15): formation constants and how a complexing agent dissolves a
      precipitate (AgCl in NH₃). Suggested home: Leysnijafnvægi. Kf values from the Icelandic
      book's appendix K (`m68869`), which `equilibrium-shifter` already uses.
- [ ] **Effusion and diffusion** (book ch. 9, Graham's law): rates against molar mass, with a
      particle scene of two gases leaving through a pinhole. Suggested home: Gaslögmál, beside
      Nærmynd.
- [ ] **Gas density and molar mass** (book ch. 9, d = PM/RT): the book's worked examples (N₂ at
      STP, cyclopropane's formula, a volatile liquid). Suggested home: a fifth topic in
      Gaslögmál's "Gasblöndur og efnahvörf".
- [ ] **The kinetic-molecular theory itself and real gases** (book ch. 9): speed distributions,
      and where PV = nRT fails (van der Waals). Nærmynd shows the kinetic picture qualitatively;
      this would make it quantitative. Scoping.
- [ ] **pH and pOH as a topic of their own** (book ch. 14): taught in passing in pH Títrun and
      Sýrufastinn, never on its own. Probably small: a Skilja step in Sýrufastinn.
- [ ] **Across the games** (plan's "Across the games"): one shared reset-with-confirmation
      pattern (`buffer-recipe-creator` still uses `window.confirm`), and the Varmafræði hub card
      still opens with an infinitive ("Læra um …"). Checked 2026-12-24: no Year 3 game calls
      `confirm` any more; four Year 1 menus do (Lotukerfið, Mólhugtakið, Stilla efnajöfnur,
      Takmarkandi hvarfefni). The hub card is unchanged.

### C26. Wording drafted for the Year-1 plan (2026-11-15)

From the Year-1 plan (`/mnt/project-files/1-ar-throun/throunaraaetlun-2026-11-15.md`). The content
and numbers follow the Icelandic book; the student-facing sentences around them were drafted by
Claude and want a teacher's read. Tick each with the date once read.

- [ ] **Reynsluformúlur, percent composition** (`aefaItems.ts`, `data/percent.ts`): the two
      column headings, the per-column feedback, and the grams-problem prompts ("sýni sem
      inniheldur …") for díklórheptaoxíð.
- [ ] **Reynsluformúlur, brunaefnagreining** (`beitaItems.ts`, `BeitaScreen.tsx`): the intro
      sentence, the three slip messages and the worked steps. Numbers are the book's
      (ch04/m68716).
- [ ] **Lotukerfið Stig 3, ions and average atomic mass** (`Level3.tsx`, `data/ions.ts`,
      `data/isotopes.ts`): the two new question prompts and their wrong-answer messages.
- [ ] **Nafnakerfið, acids, hydrates and Frá nafni til formúlu** (`Level3.tsx`, `NameToFormula.tsx`,
      `data/ions.ts`): the practice card's prompt and feedback, and the note on why HF is left out.
      The acid and hydrate names are the book's.
- [ ] **Lausnir Stig 3, massaprósenta, ppm/ppb and mólhlutfall** (`Level3.tsx`,
      `utils/concentration-units.ts`, `StepBySolution.tsx`): the eleven new prompts, the formula card
      lines and the worked steps. Units and definitions follow the book (ch. 11).
- [ ] **Stilla efnajöfnur, Frá lýsingu til jöfnu** (`FromDescription.tsx`, `data/descriptions.ts`):
      the twelve reactions told in words and the feedback. The reactions are the book's ch04/m68709,
      with methane in place of butane so the steppers can reach the coefficients.
- [ ] **Einingagreining, area and volume units, Hitastig and Hittni og nákvæmni** (`Level2.tsx`,
      `Temperature.tsx`, `data/temperature.ts`, `Accuracy.tsx`, `data/accuracy.ts`): the two new
      Stig 2 problems, the temperature prompts and wrong-route messages, and the archer, dispenser
      and pipette items. `hittni` and `nákvæmni` are Siggi's ruling (2026-11-15), now in `ordabok.md`.
- [ ] **Einingakeðjan, titration and gravimetric analysis** (`data/problems.ts` B6–B8,
      `data/ratios.ts`): the three new Beita prompts and their ratio cards. The quantities follow the
      book's ch04/m68716 (Siggi 2026-11-15: titration and gravimetric analysis go here).
- [ ] **Útfellingarhvörf, Hvers konar hvarf?** (`ReactionTypesScreen.tsx`, `data/reaction-types.ts`):
      the nine reactions, the four type labels, their signs and notes (reworded in C84). Recognition
      only (Siggi 2026-11-15). The combustion label is `Brunaefnahvarf`, as `ordabok.md` rules, where the book's
      ch04/m68710 says `brunahvarf`.
- [x] **Classification of matter and physical/chemical change** (book ch. 1, _einsleit_,
      _eðlisbreyting_, _efnabreyting_): Siggi ruled 2026-11-15 that it stays class and lab work, not
      a game. Do not log it as a game gap again.

### C27. Year-3 game menus, what the card pass left open (2026-11-17)

Siggi ruled on 2026-11-17 that every Year-3 menu takes pH Títrun's card look and position colours
(`MenuCard` and `MenuProgress` in `packages/shared/components/GameMenu/`) while each game keeps its
own section names. Review: Claude Doc "Year-3 game menus: consistency review". Still open:

- [x] **One word for practice mode.** Gaslögmál and Varmafræði spámaður say `Æfingahamur`,
      Jafnvægisstjóri says `Lærdómshamur`; `Æfingarhamur` is the third candidate. Ruled
      2026-12-23 (Siggi, the walk-through's card of seven word choices): `Æfingahamur` in all
      three. Done 2026-12-23, PR #276: Jafnvægisstjóri's card and bar say `Æfingahamur` and its
      lock `í æfingaham` (was `í lærdómshamri`). After the December move to the shared design
      Gaslögmál and Varmafræði spámaður name the mode on no menu; Varmafræði's one remaining
      line, the source note of two ΔG° og K problems, was still spelt `Æfingarhamnum` and now
      reads `Æfingahamnum` (C33, its block).
- [x] **Námsleiðin chain names against hub titles.** `Hliðrun jafnvægis` / Jafnvægisstjóri,
      `Varmafræði` / Varmafræði spámaður, `Stuðpúðar` / Stuðpúðasmíði. Accepted as built
      (Siggi, 2026-12-24, the walk-through's card on notes on choices already built): the line
      names the topic and the hub names the game, and
      `3-ar/syrufastinn/src/__tests__/chain-string.test.ts` maps the three. It can be changed later.
- [x] **Year-3 hub order against the chain order.** The games hub does not list the games in the
      order the Námsleiðin line gives. Done 2026-12-22: both follow the course's order (C32), and
      `3-ar/syrufastinn/src/__tests__/chain-string.test.ts` holds the hub to the line.
- [x] **pH Títrun's Samantekt end screen for the other games.** Only pH shows one after its last level.
      Overtaken 2026-12-23: the move to the shared design (C33) took that screen out of pH Títrun,
      and every section of every game now ends on the shared `ResultScreen`, so there is nothing
      left to carry over.
- [x] **Æfa and Beita show `Lokið`, not a count.** The four-phase games mark a graded phase done
      rather than `N af M rétt`, as the 2026-10-03 rule asks of a graded level. Done with the move
      to the shared design (C33, C34; on main by 2026-12-23): the menu cards of Æfa and Beita in
      Sýrufastinn, Jafnvægisfastinn, Leysnijafnvægi and Reynsluformúlur show `N af M rétt`, and
      `Lokið` only for Kanna and Skilja, which count nothing.

### C64. Lab reports: the criteria as content, read against the marking sheet (2026-12-24)

Siggi asked for a rethink of the lab reports tool, whose TypeScript checklists "became very
cumbersome", sent the students' guidelines and the marking workbook, and ruled "Yes, build the
first three steps" of the proposed design. Step 1 is `content/lab-reports/`: the report standard
(`skyrsla.yaml`) and one sheet per lab, from which the module the server will grade by is
generated. Step 2 is the endpoint that reads a report against them,
`POST /api/lab-reports/assess` (`server/src/lab-reports/`), which replaced the two endpoints that
took a prompt from the browser. Step 3 is the page (`apps/lab-reports`), one flow for every year
on that endpoint, with the old TypeScript files, the prompt builders and the browser's file
reading removed. **The three land as three PRs, and the tool cannot be unpaused before the
third**: until then the app on main calls the two removed endpoints. The tool stays paused until
D4's open boxes are ticked.

- [ ] **The Icelandic is Claude's draft.** Every rule of `skyrsla.yaml` rewords the guidelines as
      a statement a report meets or does not, and every line of the three lab sheets rewords the
      old checklists and the worksheets. A reading sheet of all of it went to Siggi the same day.
- [ ] **Three more labs (2027-01-02, Siggi: "Add the labs").** What is left is to read their lines. `hradi` (Tilraun 2) and `oxun-afoxun`
      (Tilraun 3) for EFNA2EH05 and `titrun-ediksyru` (Tilraun 4) for EFNA3JL05, written from the
      worksheets. Read their lines: `pnpm lab-reports:gatlisti <id> --kennari`. Ruled the same day: the
      titration keeps its sheet, for the few students a year with no acceptable report on the
      equilibrium or the gas lab. Agreed by Siggi the same day: a rate law that follows the group's own times is right whatever its order, and a
      salt weighed without its crystal water follows the worksheet and is not wrong. Two lines go
      past the worksheets: the solutions' temperature (hradi) and Ka from pKa, which is among the
      titration's aims but not its questions.
- [ ] **Where the guidelines and the marking sheet differ, the sheet is followed** (not ruled;
      Siggi was told and did not object). The guidelines give Tilgangur 5 % and lokaorð 10 to
      15 %; the sheet gives 4 and 8 points. The sheet marks a signature and the Turnitin hand-in,
      which the guidelines do not mention, and gives 60 of 100 points for handing in the two
      drafts, fixing them after feedback and the final hand-in.
- [ ] **What each row rests on is Claude's reading of the sheet**, each one line to change in
      `skyrsla.yaml`:
  - `Uppsetning með upplýsingum framkvæmd, heiti og samstarfsfélaga` rests on four rules: the
    chapters in order, the date, the lab's name and number, and the author, class and partners.
  - `Framkvæmd` rests on the citation of the worksheet alone, since its top level is named
    `Vitnað í vinnuseðil`. The short note on how it went is feedback only, and whether the group
    departed from the worksheet is the teacher's to judge.
  - `Greinilega samræmi milli kafla …` rests on two rules: the chapters agree, and the report has
    been read through with nothing left half written.
  - `Undirskrift höfundar` rests on one rule, which says the signature is at the end of the report.
  - `Skila lokaskýrslu` is the teacher's alone: the tool cannot see Turnitin.
- [ ] **Where the lines between levels go.** A met criterion counts 1 and a partly met one ½.
      `Töluvert` is suggested from half of a row's criteria and the top level only when all are
      met; a level between (`Lítið`, `Eitthvað`, `Að hluta`, `Ófullnægjandi`) as soon as anything
      is. The two `Lagfæra` rows count only what the draft did not meet. These are `lagmark` in
      the file. The teacher sets the level whatever is suggested.
- [ ] **Left out, on purpose.** The guidelines' line on tables and graphs has no rule, since it
      says it does not always apply. "Not in first or second person" is judged and told to the
      student but counted in no row. Own words, sources and understanding are the teacher's.
      The old checklists' rules on units and significant figures, which the guidelines do not
      state, are not carried over. Jafnvægi's concepts leave out the effect of pressure, which
      the demonstration does not show.
- [ ] **Whether years 1 and 2 mark by the same sheet.** The copy Siggi sent is from a third-year
      class. One standard serves every lab until he says otherwise.
- [x] **The labs' ids changed** (`orka-2ar` to `orka`, `hlutleysing_syru` to `hlutleysing-syru`).
      Step 3 reads a result saved under an old id and shows it under the lab's name
      (`OLD_LAB_IDS` in `apps/lab-reports/src/review/history.ts`). 2026-12-24.

From step 2, the endpoint:

- [ ] **Nothing here has met a real report.** The tests stand in for the Anthropic API, and no
      report of a student's is in the repository. After the first deploy with a key, hand in one
      real draft as a teacher and read the answer beside the report: how many verdicts came back
      `unmarked` because their passage was not found (the teacher's answer lists each, with what
      the model claimed), how the sentences to the student read in Icelandic, whether any gives
      an answer away, and how long it took. The model has 240 s, and the server logs the
      seconds and the token counts of each read in a line that starts `[lab-reports] Reply`.
- [ ] **A reference report as a test of the tool, never as a pattern for it** (Siggi, 2026-12-25:
      it must not lock the tool to one phrasing or terminology). The model is not to be shown it.
      A near-perfect report of Orka should come back `met` on every line; versions of it in other
      words, terms and order should do as well; versions with known faults should lose those lines
      and no others. Siggi writes the text, since the model may go easy on wording that Claude
      wrote. Running it needs the Claude key. Since the same day the prompt says that a criterion
      names the chemistry and not the words; until the test is run nobody has seen that it works.
      **2026-12-25:** Claude wrote a near-perfect sample for Orka on Siggi's ask, with invented
      people and measurements, and Siggi writes his own and comments on Claude's. Run through the
      server's code with Claude's own verdicts, every one of the 39 passages was found and all
      seven rows that need no draft came out at their top level, which tests the code and not the
      model's reading. Writing it showed that the sheet knew only the Icelandic book's ΔH°f for
      rust, while the worksheet sends the student to Brown's Appendix C; it now names both.
- [ ] **Siggi: the model and data retention.** The call uses Claude Opus 5.6, which needs 30-day
      data retention on the Anthropic account, and a student's report is personal data. If the
      account is on zero data retention, or should be, set `LAB_REPORTS_MODEL=claude-opus-5-5`
      in `server/.env`. The server-side fallback is on: a report the model's safety check
      refuses is read by another model instead of failing.
- [ ] **Siggi: who is a teacher.** `LAB_REPORTS_TEACHERS` in `server/.env` lists the teachers'
      sign-in names (or the object ids of their accounts). With it empty everyone gets the
      student's answer. A teacher can ask for the student's answer (`view=student`).
- [ ] **The limits are guesses**, each one constant in `server/src/lab-reports/route.ts`: 6
      reports a minute and 30 a day for a student, 30 and 600 for a teacher; four reports read
      at once and forty waiting; 10 MB and 40 pages a hand-in; effort `medium`. A class of
      thirty handing in at the same minute waits in line rather than being refused.
- [ ] **The messages a student may read from the endpoint are Claude's draft** (twelve new, rows
      X10 to X21 of the reading sheet; five are the old endpoints' own). For a file too large, of
      the wrong kind, with no text layer (a scan) or too long; for the day's limit; and
      `Ekki tókst að fara yfir þessa skýrslu. Láttu kennarann þinn vita.` where the model
      refuses a report.
- [ ] **What a student is told when the tool cannot say** (`unmarked`) is the page's wording,
      Claude's draft: the mark `Ekki metið` and under it `Ekki tókst að meta þetta atriði. Lestu
kaflann yfir með það í huga.` The endpoint sends the status and no sentence.
- [ ] **A scan is refused**, since the passages are checked against the report's text. A student
      who photographs a hand-written report has to type it. Not ruled.
- [ ] **After the deploy, install `server/nginx-site.conf`** (as in A): its `/api/` location takes
      12 MB in place of 10, so that a file that is too large gets the server's message and not
      nginx's page. Nothing breaks without it. Since step 3 the same file's Content-Security-Policy
      no longer allows `cdnjs.cloudflare.com`, which only the old page's PDF reader used.
      **Neither is installed yet** (checked 2026-12-25, after the deploy that carries the endpoint
      and before the one that carries the page): a body of 11 MB sent to
      `/api/lab-reports/assess` gets nginx's 413 page, and the live policy still names
      `cdnjs.cloudflare.com`. The rest of the live config is the repository's.

From step 3, the page:

- [ ] **The page's Icelandic is Claude's draft**, every sentence of it: rows X22 onwards of the
      reading sheet. The marks are `Komið`, `Að hluta`, `Vantar`, `Ekki metið` and
      `Kennari metur`, and every result says `Þetta er ábending, ekki einkunn. Kennarinn metur
skýrsluna.`
- [ ] **The page is named `Tilraunaskýrslur`**, as the year hubs' cards spell it. The old page
      and its paused notice said `Tilraunarskýrslur`, and its browser tab `Kennslutól -
Skýrslumat`; the tab now reads `Tilraunaskýrslur - Kvennaskólinn`. Siggi: say if the
      other spelling is the right one, and the hubs change instead.
- [ ] **Siggi: what the page says about the report's privacy.** Since 2026-12-31 it reads
      `Gervigreind (Claude) les skýrsluna án nafnanna. Vefurinn geymir hana ekki og yfirferðin er
aðeins vistuð í þessum vafra. Anthropic, fyrirtækið á bak við Claude, eyðir því sem það fær að
jafnaði innan 30 daga.` The wording goes with the choice of model and retention above, and
      with whatever the school tells students about AI tools.
- [ ] **A teacher reads one report at a time.** The old teacher page took a pile of files and
      exported a table; the new page shows a teacher the same view as a student plus a panel
      with a suggested level for each row and the lab's reference. A class at once is step 5 of
      the design (the teacher's side), which is not approved yet.
- [ ] **What is kept in the browser.** A student's last twenty reviews for the signed-in
      account, until they delete them (`Eyða`, with a second press). A teacher's answer is
      never kept. Results a student saved with the old tool are listed and shown without their
      points, which followed no marking sheet. **Sessions a teacher saved with the old tool are
      left in that browser's storage and are not listed**: they hold students' file names and
      marks, the new page has no view for them, and deleting them unasked seemed wrong. A
      button to clear them is a small addition if Siggi wants one.
- [ ] **A student sees the checklist before sending anything**, the same lines as
      `pnpm lab-reports:gatlisti` prints, including the worksheet's list of tools and chemicals
      where a lab has one. Nothing of `kennari.vidmid` is in the page.
- [ ] **Not tried: the sign-in and a real answer.** The page was driven in a browser at laptop
      and phone size with the sign-in bypassed and a made-up answer. The sign-in itself is the
      code that was there before, and no real report has been read. D4's check after the deploy
      covers both: hand in as a student and, once `LAB_REPORTS_TEACHERS` is set, as a teacher.

**Names taken out of the report** (Siggi, 2026-12-31: "Build the name swap", after his idea of a
random id for each student). The student types the author's and the partners' names, and the server
covers them, in every case form, on pictures of the pages before Claude reads them, then puts them
back in the answer. Nobody keeps a list. Word, PDF and OpenDocument files all go that way; how it
works is in `server/README.md` ("Names never leave the server").

- [ ] **Siggi, with the school: may reports without names go to Anthropic?** The class, the date
      and the school's name are still in them, the school can tell who wrote one, and some students
      are under 18. And whose Anthropic account the key is on: if it is Siggi's own, the data
      agreement is with him and not with the school. The tool stays paused until this is settled.
- [ ] **Try a real `.odt` from an Apple computer** before the tool is opened. Siggi gets that format
      from Apple users now and then; the only one tried was made by LibreOffice.
- [ ] **What it cannot do.** A name inside a photo, a screenshot or handwriting is not found; the
      page asks students to leave those out. A foreign or rare name that nobody typed, standing
      alone, is not noticed either: the check after the swap knows 355 common first names, -son
      and -dóttir names, and a name beside a word such as `Samstarfsfólk` or beside a name that was
      hidden. A kennitala, a phone number and an address are known by their shape: since 2027-01-01
      with spaces, other dashes, a line end or `(at)` inside them too, and a kerfiskennitala
      (beginning with 8 or 9). One written in another way is missed.
- [ ] **A student is asked about names the server cannot find.** For a draft of the theory chapter
      that is often every partner, so many will meet the screen `Skoðaðu þetta fyrst` once and press
      `Halda áfram`. It is there to catch a partner's name typed wrong. Drop it for drafts if it
      proves a nuisance (`toCheck` in `server/src/lab-reports/route.ts`).
- [ ] **The Icelandic of the names step and the question screen is Claude's draft**: rows X60
      onwards of the reading sheet.
- [ ] **Tried with an invented report only**, in a browser at laptop and phone size, with a stand-in
      for Claude: of the invented names, none was in the text or on the pictures that would have
      been sent. How well Claude reads pictures of the pages, where it used to get the PDF, is
      first seen with the real key (C64's first box from step 2).

### C28. Íslenskubraut card wording and word pairings (2026-11-25)

Siggi asked for a review of the sentences and word combinations on the cards ("hvernig notar
maður" on animals, a doctor always old). Six of the seven cards had been built from one template
for objects, so animals, people, food and places were asked about shape, material and use. The
PR removed or reworded what did not fit; these need a ruling or the teacher's eye:

- [ ] **`viðkomu` for touch.** The Áferð question and frame now read `Hvernig er það viðkomu?` and
      `Það er ___ viðkomu.` (were `Hvernig finnst það við snertingu?` / `Það finnst ___ við
snertingu.`).
- [ ] **Sound as `Það heyrist ___ í því.`** (was `Það hljómar ___.`), with `ekkert` for the old
      `þögult`, on Dýr and Farartæki. The builder gained a dative pronoun for it (`í honum`,
      `í henni`).
- [ ] **Smell as `Hvernig lykt er af því?` / `þar?`** with the chips agreeing with `lykt` (`góð`,
      `vond`, `engin`, `fersk`, …), on Matur and Staðir.
- [ ] **Chips placed at a level for the first time (teacher's approval needed).** Dýr: `flýgur`,
      `syndir`, `hleypur` at A1 under the new `Hvað gerir það?` (they were B1 chips under Útlit,
      A1 on the Orðaforði page). Matur: `í morgunmat`, `í hádegismat`, `í kvöldmat`,
      `sem millimál` at A1 (A1 on the Orðaforði page). Staðir: `býr`, `sefur`, `syndir`,
      `borðar`, `leikur sér` at A1, and the old `til að …` chips as verbs. Manneskja: `eldar` at A2.
- [ ] **Removed for fit.** The geometric Lögun question from Dýr, Farartæki, Klæðnaður and Staðir
      (kept on Matur); `þungt`/`létt` from Áferð; `hringir` from sounds; `úr steini` from vehicles;
      wood, metal, stone and glass from clothes; `sérfræðingar` from every `Hver …?` box;
      `allir`, `veiðimenn`, `ferðamenn` from Dýr's new `Hver hugsar um það?`; `um helgar` from
      when animals are seen; the generic times from Matur, replaced by the meals.
- [ ] **Manneskja's guessing game describes no appearance.** The jobs are told apart by what the
      person does, where and when; a teacher may want more job verbs (`keppir`, `æfir`).
- [ ] **Dýr's `Hvað gerir það?` has only three verbs at every level.** More (`klifrar`, `hoppar`,
      `skríður`) would need a teacher's level and a BÍN fetch.

### C57. Íslenskubraut read for its students, and everyday words drafted in (2026-12-24)

Siggi asked for a review of Íslenskubraut's open questions, and said who the site is for:
teenagers learning Icelandic as a second or third language, refugees and immigrants from many
cultures. Their first languages are Arabic, Spanish, Urdu, Ukrainian, Russian, Vietnamese and
others. The teachers in Íslenskubraut read and approve the Icelandic, with Siggi's help, and the
site goes into use in January 2027. Read for that group, the cards asked nothing about a student's
family, home country or journey, and named no holiday; what was missing was everyday words. Siggi
ruled that they be drafted in, the teacher setting each word's level. Claude chose every level
below.

- [ ] **Levels of the new words (teacher's approval needed).** Farartæki: `strætó` at A1, beside
      `rúta`. Klæðnaður: `kjóll` and `slæða` at A1. Staðir: `heilsugæsla` and `moska` at A2,
      beside `sjúkrahús` and `kirkja`. Matur: `kjúklingur`, `egg` and `hrísgrjón` at A1,
      `lambakjöt` at A2, and `svínakjöt` at A1 on the Orðaforði page (a word to recognise in the
      canteen) but A2 on the question card. Manneskja's Orðaforði: `bílstjóri` at A1,
      `hjúkrunarfræðingur` at A2. Skólinn: `túlkur` moved from B1 to A1, and the frame
      `Ég skil ekki.` added at A1 (the A2 frame `Ég skil ekki ___. Getur þú hjálpað mér?` stays).
- [x] **Each animal's own word for its tail (Siggi, 2026-12-24):** "dogs and cats have `rófa`,
      horses have `tagl`, cows have `hali` and sheep have `dindill`." The Dýr card said `hali`
      of every animal. The card's Útlit now offers `rófa` and `hali` at A1 and adds `tagl`,
      `dindill` and `sporður` at A2; the guessing game gives each animal its own word; the A1
      text's dog has `feld og rófu`; and the seven new texts have a recording.
- [x] **Three choices Claude made around that note, approved by Siggi 2026-12-24:** `sporður`
      for the cod, in the game and in the A2 text (`hreistur og sporð`), which his note did not
      name; `rófa` for `refur`, where `skott` is as common; and `hali` kept for `ljón`, `fíll`
      and `úlfaldi`.
- [ ] **Still for the teachers there:** the levels above (`rófa` and `hali` at A1; `tagl`,
      `dindill` and `sporður` from A2). The glosses say whose tail each word is
      (`cola (de perro, gato)`), since most of the students' languages have one word for all
      of them; a speaker reads those with the rest (C18).
- [x] **Two pictures looked at with them** (Siggi, 2026-12-24): `rófa` took the picture `hali`
      had, an arrow at a dog's tail, and `hali` shows an arrow at a dinosaur's long tail, since
      ARASAAC has no cow's (C10). Both are approved.
- [ ] **Dýr's guessing game has four animals from outside Iceland:** `ljón`, `fíll`, `úlfaldi`
      and `slanga`, each described in the card's own chips. `úlfaldi` is a `húsdýr`, and at A1 it
      differs from `hestur` only in where it is found and how it feels. Read the twelve
      descriptions. The cards now print three abreast.
- [ ] **The sentence builder has six new subjects** (`strætó`, `kjóll`, `slæða`, `kjúklingur`,
      `egg`, `hrísgrjón`) and two new jobs. `hrísgrjón` is a plural, so the builder writes
      `Þetta eru hrísgrjón.` and `Þau eru sölt.` Read them in `pnpm islenskubraut:smidur`, with C9.
- [x] **Nine new A1 chips had a picture search word only** (with C10). Fetched and approved
      with the rest on 2026-12-24. `slæða` shows a hijab, the one picture of a headscarf ARASAAC
      has; `strætó` shows a city bus.
- [x] **Thirteen new texts have no recording**, so no play button (with C15). Made 2026-12-24.
- [ ] **Ten Polish glosses were machine-drafted** for the new chips (with C18).
- [x] **The card page played every recording once `DROG_BIRT` was off** (found and fixed
      2026-12-24). `SpjaldPage` handed its recordings `marks`, which is true on every page with
      the switch off, so a recording no teacher had heard, and one heard as wrong, both played for
      students. It hands them `?drog` alone now, and `card-recordings.test.tsx` holds it. The
      switch has been on since November, so no student met it.
- [x] **What students see when term starts in January (ruled 2026-12-24): everything stays
      visible.** All drafts stay on the site unmarked, as since November. The teachers read
      during the term, and the switch goes off once A1 is approved (A). The other choices were
      to hold back what a student uses alone (recordings, the sentence builder, the glosses) or
      to show only what is approved.
- [ ] **The review page's opening sentence was reworded for that ruling**, since it said the
      drafts show while the site is not in use. It now opens "Á meðan yfirferðin stendur yfir
      birtist allt efnið á síðunni, drögin líka, nema upptökur sem merktar hafa verið rangar."
      Drafted by Claude. A draft card's heading there says `(drög)` now; `(drög, ekki á forsíðu)`
      had been untrue since November, the card being on the home page.
- [x] **What the teachers read first (ruled 2026-12-24): A1, starting with what students use
      alone.** Round one is A1 of every card: its recordings and builder sentences first, then
      levels, wording and sheets. A2 and B1 follow, and the switch goes off after round one (A).
      The listening page lists one level alone for it (`?stig=A1`, the recordings a student
      first meets at A1; a text heard at A1 is not listed again at A2). That was 241 recordings
      when ruled and is 258 since every text got a clip the same day; A2 adds 163 and B1 120.
- [ ] **New Icelandic on the review pages for that ruling, drafted by Claude.** On the review
      page: "Fyrsta umferð er stig A1 á öllum spjöldum. Byrjaðu á því sem nemendur nota á eigin
      spýtur: upptökunum á A1 og setningasmiðunum. Farðu síðan yfir stigin, orðalagið og blöðin á
      A1. A2 og B1 koma á eftir." On the listening page: the filter `Stig` with `Öll stig`, `A1`,
      `Nýtt á A2` and `Nýtt á B1`, and a sentence that had said no recording plays before it is
      approved, untrue since November: "Á meðan yfirferðin stendur yfir heyrast þær allar á
      spjöldunum, nema þær sem hafa verið merktar rangar."
- [x] **How the review reaches the teachers (ruled 2026-12-24): the review pages only.** They use
      the review page and the listening page, set to A1 for round one. The spreadsheet's wording
      stays unfinished (`PLACEHOLDER ICELANDIC` in `export-xlsx.mjs`), so no export goes to a
      teacher.
- [ ] **Siggi reads the review pages' own Icelandic before a teacher opens them.** All of it is in
      the Claude Doc "Íslenskubraut review pages: the Icelandic to read" (sent 2026-12-24, 81 rows:
      the review page, the listening page, the sending panel, the copied text, the builder list and
      the draft notes). He corrects a row there; a row left unchanged counts as read.
- [ ] **The builder list (`/islenskubraut/smidur`) said drafts are held back,** untrue since
      November. While the drafts are live it now says "Á meðan yfirferðin stendur yfir sjá nemendur
      alla setningasmiðina á spjöldunum, drögin líka." and gives a builder's state as `staðfest`
      or `drög`. Drafted by Claude; rows D02 and D04 of the document above.
- [x] **Students' first languages (ruled 2026-12-24): glosses now, marked machine-made.** The
      Bildetema link is approved, and A1 glosses are machine-drafted in Arabic, Spanish, Urdu,
      Ukrainian, Russian and Vietnamese, the languages Siggi named for the group. They show at
      once, each marked in its own language as machine translation until a speaker has read it,
      and Polish gets the same mark. The other choices were to show a language only once read, or
      links only. Built the same day: six files of 151 A1 chips each in
      `content/islenskubraut/glossur/`, and a key `machineNote` that a file with glosses must
      carry until a speaker approves it, shown under the picker when that language is picked.
      What a speaker should look at first, and the note's Icelandic half, are in C18.
- [x] **A1 pictures (ruled 2026-12-24): fetch, show, print once approved.** The other 151 are
      fetched from ARASAAC, Claude checks each beside its word, and they show on the site at once.
      Siggi approves them on a review sheet, and approved ones also go on the printed cards, which
      then carry ARASAAC's licence (CC BY-NC-SA) and credit. Fetched and checked the same day
      (C10 has what was found), and the A1 cards print the approved ones since the same day.
- [x] **The voice (ruled 2026-12-24): the synthetic voice stays, and the teachers listen.** The
      500 clips stay, A1's 241 are heard first, and a person records over any clip heard as wrong.
      The other choices were a person recording all of it, or no sound. The 34 texts without a
      clip got one the same day, made with the same voice in a cloud session (C15), so every
      text on the cards has a play button. The recogniser doubts two of the 34, `egg` and
      `hrísgrjón`.
- [x] **Four spots that may land badly with some students (ruled 2026-12-24): leave them, and
      ask the teachers.** Nothing changes now. The other choices were to change the dog text
      alone, or to leave them without a note.
- [ ] **The four notes, for the teachers, who know the group.** None is wrong Icelandic, and the
      students need each word. Manneskja asks whether a person is `á lífi` or `látin/látinn`
      (it is there for famous people). Manneskja has `lögreglumaður` as an A1 job, and it is in
      the guessing game; some students have reason to fear police. Farartæki's B1 text ends with
      a helicopter that saves people `á hálendinu og á sjónum`. Dýr's A1 text, the first a
      beginner reads, is about a dog that lives at home, and in some homes a dog does not.
- [x] **Levels (ruled 2026-12-24): A1, A2 and B1 stay, without steps or `stig` labels.** The
      October research proposed splitting A1 into two or three steps per card, and labelling
      cards with MMS's `1. stig`. Kvennaskólinn's rules name the brautin's levels
      `1. og 2. þrep (A1–B1)`, so a `1. stig` label would sit beside a `1. þrep` that means
      something else. Either can be taken up again after the first term of use. This closes
      that part of C16.
- [x] **The builder's pronoun (ruled 2026-12-24): `hann` and `hún` stay.** Where the card prints
      `Það er ___.`, the builder writes `Hann er svartur.` for `jakki` and underlines the words
      that changed, as it has since October. The other choices were `það` for every noun, which
      is wrong Icelandic for a masculine or feminine one, or neuter subjects only at A1, which
      drops most garments, foods and vehicles. The A1 teacher note already teaches it
      (`bíll → hann, úlpa → hún, skip → það`). Whether each built sentence reads right is still
      the teachers' to say (C9).
- [x] **Links out (ruled 2026-12-24): all nine others approved.** Siggi was shown the nine as a
      list (name, level, audience) and approved them; with Bildetema that is all ten in
      `tenglar.yaml`. Every address answered that day. The other choices were to hold back the
      Icelandic–Polish dictionary and ISLEX, neither of which serves the six languages he named,
      or to open each first. A search found no Árnastofnun dictionary for any of the six. The
      panel's own Icelandic is still to read (C11).
- [x] **Four small choices already built (ruled 2026-12-24): all four stand.** Word lists at A2
      and B1 print only the words new at that level (C12). A card page opens on Orðaforði,
      page 1 of the PDF (D3). Klæðnaður and Matur keep the darker `#A6500C` and `#BF3B1A`, which
      carry white text at 4,5:1 (D3). Skólinn's B1 Námsorð stay the twelve most frequent of
      LÍNO-2 until a teacher picks others (C19). The other choice was to change one of them.
- [x] **The words BÍN did not know, and the check in CI (ruled 2026-12-24): accept all.**
      Farartæki's B1 `á lestarbraut` is `á lestarstöðinni` and its `sportvagn` is `sportbíll`,
      both known to BÍN; `setningarammi` (the site's own word) and `námsorð` (LÍNO-2's) are
      accepted in `bin/ekki-i-bin.yaml`; and CI's lint job runs `pnpm islenskubraut:bin`. The
      other choices were to settle the words without the CI step, or for Siggi to word them.
      Built the same day: the card, the Farartæki guessing game and the Polish glosses carry the
      two new words, each has a recording (the recogniser read both back well), and the check
      passes with 1029 of 1029 words known or accepted.
- [ ] **The two new words are drafts like the rest of the card**, for the teachers: `á teinum`
      was the other candidate for where a train is, and `sportbíll` stands at B1 as `sportvagn`
      did. The old two recordings stay in `hljod.yaml` unused, with 24 older ones.
- [x] **What to build before term starts (ruled 2026-12-24): a code on the printed cards,
      pictures on the A1 word lists, and picture cards to cut out.** The other choices were the
      first two alone, which add no text for a teacher to read, or to hold everything until A1 is
      read. Not offered, since both add text nobody has read: a teacher's guide sheet, and A2 and
      B1 glosses in the six languages. This was the last of the fifteen questions.
  - [x] **A code on every printed card** (built 2026-12-24). The first two pages carry a QR code
        in the header, beside the loudspeaker of the web's play buttons and with no words. It
        opens the card's own page at that level, where the recordings play. Every code was read
        back from the rendered pages, and no page's layout moved. The question page has none:
        its header is too low for a code that scans well.
  - [ ] **Scan a printed card with a phone** (hand, paper and not a screen): a printer's 600 dpi
        is finer than the check here, which read the pages at 110 dpi, so this should pass.
  - [x] **Pictures on the A1 word lists** (built 2026-12-24). Each word's approved picture
        stands before the word. A short list keeps one page; a long one (Matur, Farartæki,
        Staðir, Klæðnaður) takes the back of the sheet too, so its pictures stay readable.
  - [x] **Picture cards to cut out, `Myndaspjöld`** (built 2026-12-24): a card per A1 word that
        has a picture, twelve to a page, the picture above a dotted line and the word. The card
        page links them at A1 as "Myndaspjöld (PDF)". The review page does not list them: they
        hold no word that is not on the card, and their pictures are approved in C10.
  - [x] **Both print pictures since 2026-12-24,** when Siggi approved 156 of the 161 (C10).
        Paper prints approved pictures only, and a sheet with a few pictures among bare words
        reads as unfinished, so a category's two sheets wait until at least half of its A1
        words have an approved picture. All seven categories are there.
  - [ ] **The half rule is Claude's**, told to Siggi on 2026-12-24: say if it should be another.
  - [ ] **Two lines of Icelandic on the picture cards, drafted by Claude:** the title
        `Myndaspjöld`, which is also the button `Myndaspjöld (PDF)`, and the instruction below.
        `Klipptu spjöldin út. Klipptu orðið frá myndinni við punktalínuna og paraðu saman mynd og orð.`

### C29. One interface for every game, and the first three screens built on it (2026-12-22)

Siggi asked that all labs and games have one consistent design before more is built
(`docs/game-ux-standard.md`). Stilla efnajöfnur, the practice Tegundir efnahvarfa and the measuring
bench in Einingagreining are the first screens on it. Claude drafted every word below.

**Wording to read**

- [ ] **The standard's fixed words:** `Sjá hvað gerist`, `Spáin stóðst`, `Spáin stóðst ekki`,
      `Hér sést hvað gerist þegar þú hefur spáð.`, `Mæliblað`, `Æfa aftur`, and the menu eyebrows
      `Æfing` and `Tilraun`.
- [ ] **Stilla efnajöfnur, Kanna:** the three predictions (an open and a closed bottle of vinegar
      and baking soda on a balance, and whether H₂O may be changed to H₂O₂), their explanations and
      the closing sentence. The numbers: 100 mL of vinegar and 5,0 g of baking soda, 225,0 g before,
      2,6 g of CO₂ lost from the open bottle.
- [ ] **Tegundir efnahvarfa:** the teaching page (one sign and one example each for samruni,
      niðurbrot and bruni), the twelve items and their notes. The three kinds are the ones taught in
      3.2 (Siggi, 2026-12-22). The combustion rule reads `Efni úr kolefni og vetni mynda þá CO₂ og
H₂O.`
- [ ] **Mælitilraunin:** the two predictions, every task line, the lab-action labels (`Vigta
ílátið`, `Vigta málminn í ílátinu`, `Setja málminn í mæliglasið`, `Hella vatni í mæliglasið
og vigta`, `Lesa af mæliglasinu`), the hints and the name `Mælitilraunin`.

**Rulings**

- [x] **Reading from above gives too high a reading.** The bench says so because the scale is on
      the front of the cylinder and the lowest part of the surface is in the middle of it. That
      follows from the geometry; no source was checked for the wording.
      **Stands as built (Siggi, 2026-12-24, decision card "Accept both parts"; PR 290).**
- [x] **What the metals are weighed in.** Tilraun 1's worksheet lists measuring cylinders, a
      balance and a ruler. The bench weighs water in the cylinder and each metal in `ílát`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The bench's numbers are made up to be plausible:** water 49,75 g in 50,0 mL, aluminium
      26,80 g and 10,0 mL, copper 44,31 g and 5,0 mL, lead 56,90 g and 5,0 mL. **Ruled 2026-12-23
      (Siggi, PR 271): close enough, they stand.**
- [x] **Are the class's samples in Mælitilraunin a different size?** The ruling above did not
      cover it.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **Worksheet words against the games' words.** The worksheet writes `ml`, the games `mL`. Its
      formula says `uppgefinn eðlismassi` and its table `Skráður eðlismassi`; the bench keeps the
      table's heading and writes `uppgefinn (skráður)` once in the error task. **Ruled 2026-12-23
      (Siggi, PR 277): the games' word, and a bench names the worksheet's once. As built, and
      the rule for every bench to come.**
- [x] **`kolvetni` in Útfellingarhvörf's sign for combustion** meant a hydrocarbon there. **Ruled
      2026-12-23 (Siggi, PR 277): a hydrocarbon is `vetniskolefni`, the book's word.** The sign
      now reads `vetniskolefni gefa CO₂ og H₂O` and `ordabok.md` carries
      `hydrocarbon;vetniskolefni`. No platform ban, since `kolvetni` is also a carbohydrate.
- [x] **A wrong first try offers both `Reyna aftur` and `Næsta`.** A student may move on without
      a second try; the item then counts as wrong. **Ruled 2026-12-23 (Siggi, decision card): as
      built. After a wrong first try a student may try again or go on.**
- [x] **An entry that is not a number is asked for again in Mælitilraunin and uses no try**
      (PR 290): an empty field or letters, in any of its fields, and in the reading before
      the height of the eye is judged. Until then it was a wrong try. **Ruled 2026-12-23 (Siggi,
      decision card): every bench asks again for an entry it cannot read.** An Enter within
      400 ms of `Reyna aftur` is dropped there too, since the typed answer stays for the second
      try.
- [x] **A held Enter key acts once** (PR 290). `LabField` and `ScientificInput` take the first
      press only: held down, the key checked an item, went on and checked the next, and in a number
      with a power of ten it sent the answer half typed. The games' own Enter handlers, in 36
      files, are unchanged and were not checked one by one: where focus moves to the verdict after
      a commit, the repeats land there and do nothing. The standard asks a handler that leaves
      focus in the field to return on `event.repeat`.
- [x] **The lab screens are named `-tilraunin`, no longer `-bekkurinn`** (PR 290). **Ruled
      2026-12-24 (Siggi, decision card): "Rename to -tilraunin".** He had asked whether
      "bekkurinn" meant a class or a bench and found it odd either way; his worksheets call each
      lab a `Tilraun`. Mælitilraunin is `Mælitilraunin`, Varmatilraunin `Varmatilraunin`,
      Hraðatilraunin `Hraðatilraunin`, Málmatilraunin `Málmatilraunin` and Lausnatilraunin
      `Lausnatilraunin`; older notes, commits and pull requests use the old names. The code keeps
      its names (`Varmabekkur.tsx`, `LabBench`) and English prose still says "bench". Not ruled, so
      unchanged: `Ál og kopar`, `Tvær leiðir`, `Mólvogin`. The sentences that named a bench were
      reworded, and each is listed for reading where its screen is: `Tilraunin fylgir þínum hópi.`
      (C40), `Hvarf 1 var mælt í Varmatilrauninni.` (C38) and Reglublaðið's four lines, which now
      say `glösunum í Kanna` and `glösin` (C45).
- [x] **A lab card says `Tilraun` up to three times:** the eyebrow `Tilraun`, the title
      `Varmatilraunin` and the subtitle `Tilraun 1: Orka í efnahvörfum`. The eyebrow was kept on
      every lab card so that `Ál og kopar`, `Tvær leiðir` and `Mólvogin` are marked the same way as
      the rest. Say if a card whose title ends in `-tilraunin` should drop the eyebrow.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A hint that makes the answer uncounted warns on its button** (PR 290). **Ruled
      2026-12-24 (Siggi, decision card "Make all eleven").** The shared `HintButton` takes `costs`
      and then reads `Sýna útreikninginn (svarið telst þá ekki með)` or
      `Sýna svarið (svarið telst þá ekki með)`, the second line smaller. The standard states it
      and `ux-standard.test.ts` lists the games whose button still owes the warning
      (`WARNING_OWED`); each leaves the list in the pull request that gives its button `costs`,
      which the threads that own those levels build. Six games owed it when this was built;
      Gaslögmál and Jafnvægisstjóri left the list with PR 291, and Lewis-formúlur, Oxun og
      afoxun and VSEPR-rúmfræði with PR #292, so one is on it (Lausnir).

**Hand checks**

- [ ] Play Kanna, one level, Tegundir efnahvarfa and Mælitilraunin on a phone. In the browser
      checks every action row was on screen at 360 by 640.
- [ ] The same on a school laptop (1366 by 768): a prediction and a balancing item show the view
      beside the question, and `Næsta` comes where `Athuga` was.
- [ ] With a screen reader: after `Athuga` focus is on the verdict, and each bench field is named by
      its quantity with the unit read after it.
- [ ] Hold Enter down in a field of Mælitilraunin, on a real keyboard: it checks once, and the
      verdict stays until `Næsta` is pressed.

### C30. Varmatilraunin: the class lab Tilraun 1, Orka í efnahvörfum, as a bench (2026-12-22)

The last card on Lögmál Hess's menu. It follows the worksheet's second part (NaOH and NH₄NO₃
dissolved in 100 mL of water in a weighed beaker) on the shared standard. Claude drafted every word.

**Wording to read**

- [ ] **The name `Varmatilraunin`**, made on the pattern of `Mælitilraunin`, and the card's
      description.
- [ ] **The three predictions** and their explanations: which way the temperature goes for each
      salt, and whether an open beaker makes the measured value larger or smaller than the accepted
      one.
- [ ] **The task lines, the lab-action labels** (`Vigta bikarglasið`, `Setja 100 mL af vatni í
bikarglasið og vigta`, `Mæla hitastig vatnsins`, `Vigta NaOH`), the field names (`Massi
vatns`, `Massi lausnar`, `Lokahiti`, `Mólfjöldi`, `Munur`), the hints and the worked answers.
- [ ] **The second record is headed `Úrvinnsla`**, the worksheet's word for its working-out.

**Rulings**

- [x] **The readings are invented.** NaOH: 4,10 g in 99,60 g of water, 21,5 °C rising to 29,4 °C.
      NH₄NO₃: 10,02 g in 99,68 g, 21,3 °C falling to 15,9 °C. They come from the accepted values
      less 8 % of the heat, lost to or gained from the room, so the measured values are −40,7 and
      +23,7 kJ/mól, 8,1 % and 7,7 % short. **Ruled 2026-12-23 (Siggi, PR 271): close enough, they
      stand.**
- [x] **Worksheet words against the games'.** The worksheet says `mólarleysnivarmi` and
      `hvarfvarmi`; the bench says `upplausnarvermi` (the book's word, on the governed `vermi`)
      and names the worksheet's word once. The worksheet writes `Cs` and `J/g°C`; the bench writes
      `c(vatn)`, `c(gler)` and `J/(g·°C)`. **Ruled 2026-12-23 (Siggi, PR 277): the games'
      word, the worksheet's named once. As built.**
- [x] **4,18 here and 4,184 in Varmamælingar**, on the same menu. The bench uses the worksheet's
      constant, the practice the book's. **Ruled 2026-12-23 (Siggi, PR 277): both stay.**
- [x] **Lokahiti is the highest reading for NaOH and the lowest for NH₄NO₃**, not the last one. The
      worksheet says to record `hæsta hitastigið sem lausnin nær` and then to do `alveg eins` with
      NH₄NO₃, which cools; the bench takes the lowest there. The worksheet has the student watch the
      thermometer the whole time. The bench shows a reading every 30 seconds instead, which is its
      own device.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **An entry that is not a number is asked for again and uses no try** (PR 290). The line
      `Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,5.` now stands under the
      fields, where it was a `Rangt` verdict that used a try. **Ruled 2026-12-23 (Siggi, decision
      card): every bench asks again for an entry it cannot read.** A count of moles rounded too far
      to mark still uses a try: that was not ruled (C40).
- [x] **The sign of ΔH is asked for**, and the percentage is taken by size with either sign.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The open-beaker prediction** gives away part of the report's discussion of error. Say if it
      should go.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Left out:** the worksheet's first part (the hand warmer). The runs with acid that make
      Hess's law at the bench were built the same day as a card of their own (C38).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Hand checks**

- [ ] Play it on a phone and on a school laptop (1366 by 768). In the browser checks the action
      row and the verdict were on screen at 360 by 640 and at 1366 by 768 on every item.
- [ ] With a keyboard: focus stays on the lab-action button from one act to the next, and moves to
      the fields when the last act opens them. This was also fixed in Mælitilraunin.
- [ ] With a screen reader: the two tables are read as `Mæliblað` and `Úrvinnsla`.

### C31. Lögmál Hess: the Kanna opening and the summed equation in Stig 2 (2026-12-22)

Two additions to Lögmál Hess, for the course's first three weeks (the book's chapter 5 from its
beginning). Claude drafted every word.

**Wording to read**

- [ ] **Kanna, the first menu card:** five predictions, each with its set-up, three options and an
      explanation (`data/kanna.ts`), and the closing summary. The words are the book's: `kerfi`,
      `umhverfi`, `innri orka`, `varmi (q)`, `vinna (w)`, `fyrsta lögmál varmafræðinnar`,
      `kaldur bakstur`, `handhitari`. `ordabok.md` has no entry for system, surroundings or
      internal energy; say if they should be added.
- [ ] **Stig 2's four sentences** that name what differs from the target (`utils/sum-text.ts`), the
      heading `Samanlögð jafna:` and the line `Styttist út:` / `Styttast út:` / `Ekkert styttist út.`
- [ ] **The sentence on the third puzzle** (`SUM_NOW_WAITS` in `components/Level2.tsx`,
      2026-12-24), under the puzzle's description:
      `Frá og með þessari þraut sést samanlagða jafnan fyrst þegar þú ýtir á Athuga.`
      `Leggðu jöfnurnar saman á blaði á meðan, eins og á prófi.`

**Rulings**

- [x] **The summed equation shows only after `Athuga lausn`.** The review advised showing it as it
      forms. Decision 76 hid the target line in the energy drawing until the check, so that a
      student cannot steer onto it, and a live sum would say the target is reached before the check
      in the same way. Options: (a) as built, after the check only; (b) live in every puzzle;
      (c) live in the first two puzzles, as a worked example, and after the check from the third.
      **Ruled 2026-12-24 (Siggi, decision card): (c), "Puzzles 1 and 2 show the sum forming as the
      student reverses and multiplies the steps. From puzzle 3 it shows only after Athuga lausn, so
      the student sums on paper as in an exam." Built in PR 290** (`LIVE_SUM_PUZZLES`).
- [x] **How the live sum is built (2026-12-24), five choices the card did not ask about.**
      (1) It is a value and never a verdict: nothing in it is underlined until a wrong check names
      a term, and the line that says what styttist út is there from the first card. (2) It is
      drawn once. On a laptop it stands under the target from the first card on and stays there
      when the verdict comes. Narrower, it stands under the cards while the student works and
      inside the verdict once there is one. (3) On a phone choosing, turning or scaling a card
      brings the cards and the sum on screen together, moving the page by the least that does it,
      and focus stays on the card. It is not pinned: the target strip and the action bar already
      take 168 px of the 179 px a 640 px screen allows a pin. (4) The target line in the energy
      drawing still waits for a solved puzzle in every puzzle (decision 76). (5) The two
      Born-Haber puzzles never show the sum early, though they are the first and second of the
      Ítarefni part.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The third puzzle says once that the sum now waits.** The sentence stands under that
      puzzle's description for as long as the puzzle is open and on no other puzzle. It is four
      lines on a 360 px phone (80 px) and two on a laptop. Say if it should also stand on the
      later puzzles, or go.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **An address that opens one puzzle is not built.** The thread that walked the open questions
      suggested one (`?thraut=7`), since a teacher reaches puzzle 7 by skipping six. The level
      runs as one counted run with the Ítarefni part after its result, so a run that starts at
      puzzle 7 needs an answer first: what it counts, and whether it is saved. Say if you want it.
      **Built 2026-12-24 (PR 292)** as `?stig=2&nr=7`: a puzzle opened by its own address
      counts nothing. Accepted 2026-12-25 (Siggi, decision card).
- [x] **The feedback names one species, never a card.** A wrong check says which species stands on
      the wrong side, is left over, is missing or has the wrong coefficient, in that order, and
      underlines it. It does not say which card to turn or scale. Say if that is too much or too
      little help. The old line (`Athugaðu hvort þú hefur snúið við réttum jöfnum …`) is gone.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The choice of five predictions:** a hand warmer (energy leaves the system), a cold pack
      (cold does not flow), the same heat into 100 g and 200 g of water (heat is not temperature),
      the ledger (q of the system is minus q of the surroundings) and a bent wire (work also
      changes internal energy). The class lab's first part has the students work out the hand
      warmer's reaction, so Kanna does not name it, and it does not name the cold pack's salt,
      whose temperature change Varmatilraunin asks the student to predict.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Work is met once and not practised.** The wire step states ΔU = q + w and the game then
      goes on with heat alone. Say if the course wants more on work (pressure-volume work is in the
      book's chapter 5).
      **The course does not practise work, so it stays as it is (Siggi, 2026-12-24: "Sheet A is
      OK."; PR 290).**
- [x] **Kanna is not counted** and shows `Lokið` on its card, like Kanna in Stilla efnajöfnur.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Hand checks**

- [ ] Play Kanna and a wrong Stig 2 check on a phone and on a school laptop. In the browser checks
      every Kanna step fits 1366 by 768 without scrolling, and at 360 by 640 the answer, the
      picture, the explanation and `Áfram` are on screen after each prediction. In Stig 2 the
      verdict, the summed equation and `Næsta þraut` are on screen at both sizes after the check.
- [ ] Play Stig 2's first two puzzles on a phone and on a school laptop (2026-12-24). In the
      browser checks, at 360 by 640 and 390 by 664 the target, both cards, the summed equation,
      the running ΔH and `Athuga` are on screen together once a card is chosen, and the sum
      changes in place as a card is turned or scaled. At 375 by 548 the pins let go, as before,
      and the cards and the sum are on screen with `Athuga` below. On a laptop at 1366 by 768
      nothing moves while the student works; the page scrolls 98 px when the verdict comes, as it
      does in the later puzzles.
- [ ] With a screen reader: each picture in Kanna has a spoken description, and the underlined
      species in the summed equation is named in the sentence above it, so nothing rests on the
      underline alone.

### C32. The hub and the Námsleiðin lines in the order the courses teach in (2026-12-22)

Siggi ruled on 2026-12-22 that the first-year courses keep their order when the Icelandic book
replaces Brown, so the Year 1 hub and lines follow EFNA2AT02 and EFNA2MH03. Years 2 and 3 were
moved on the same reasoning, from their course plans, without a ruling of their own.

**Rulings**

- [x] **Year 2 in the order of EFNA2EH05** (course plan, spring 2026): Lögmál Hess, Lífræn
      nafnagift, Hvarfhraði, Rafeindabygging, Oxun og afoxun, Lewis-formúlur, VSEPR,
      Millisameindakraftar. **Confirmed 2026-12-23 (Siggi, PR 277): the order stays as built.**
- [x] **Year 3 in the order of EFNA3JL05** (course plan, autumn 2026): Gaslögmál,
      Jafnvægisfastinn, Hliðrun jafnvægis, Sýrufastinn, Stuðpúðar, pH Títrun, Leysnijafnvægi,
      Varmafræði. The plan names chapter 17 and not its sections, so buffers before titration
      before solubility is the book's order inside that chapter. **Confirmed 2026-12-23 (Siggi,
      PR 277): the order stays as built.**
- [x] **A card for Rafeindabygging on the Year 1 hub, under EFNA2AT02.** Ruled 2026-12-23
      (Siggi): the Year 1 hub also gets a card that opens the same game and names the sections
      first-years use (Stig 2, Stig 3 and Gildisrafeindir; the first-year weeks leave out the
      quantum numbers). **Built 2026-12-24 (PR 290).** What the ruling left open is in the
      five boxes below, each built the way that changes least.
- [x] **The card stands last under EFNA2AT02**, after Nafnakerfið, as rafeindaskipan stands
      last in the course plan.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A first-year's way back leads to the Year 1 list.** The card opens the game with `?ar=1`,
      and the header's link and `Fleiri leikir` then lead to the Year 1 list of games. Opened
      any other way they lead to Year 2's, as before. The other choice is Year 2's list for
      everybody.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **One line on the menu names the first-year sections**, under the menu's opening sentence,
      when the game is opened from the Year 1 list. All six cards stay, in the same order, so a
      first-year also sees Kanna, Stig 1 on the quantum numbers and Svigrúmsmyndir, with no
      mark. Marking those three for a first-year, or leaving them out, is not built.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The Year 1 `Námsleiðin` line does not name the game**, since the ruling was about the
      hub. The game's own line and chapter are Year 2's for a first-year too.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Cr and Cu in Stig 3**, which the first-year course leaves out, are still asked of a
      first-year: Stig 3 is one run, the same for everybody.
      **Changed 2026-12-25, PR 321 (Siggi, decision card): for a first-year they come last, marked
      `Ítarefni` and not counted.** Stig 3 ends `N af 6 rétt`, and the page on the exceptions
      comes after the result too. Opened from the Year 2 list nothing changes. Gildisrafeindir og
      jónir still asks a first-year for Cu²⁺, `[Ar] 3d⁹`: that answer does not need the
      exception, though the reason under one wrong option names it.
- [x] **The chapter under each line is still the Icelandic book's** (Siggi, 2026-11-15), so the
      numbers do not run in order through years 1 and 2 (Year 3's do: 9, 13, 13, 14, 14, 14, 15,
      16), and the course plans cite Brown's numbers. Left as ruled.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Year 1 shows its games under the two course names and codes.** Years 2 and 3 have one
      course each and show no heading.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Wording to read** (drafted 2026-12-24)

- [ ] The Year 1 card for Rafeindabygging:
      `Rafeindaskipan frumefna og jóna: Stig 2, Stig 3 og Gildisrafeindir og jónir`.
- [ ] The line on the game's menu for a first-year:
      `Námsefni EFNA2AT02: Stig 2, Stig 3 og Gildisrafeindir og jónir.`
- [ ] Stig 3's card on the menu for a first-year, without the exceptions (drafted 2026-12-25,
      PR 321): `Þekktu eðalgasstyttinguna.`

**Hand checks**

- [x] Open the three games hubs and one menu per year after the deploy: the cards and the
      `Námsleiðin` line run in the same order. Checked 2026-12-25 on the live site (`ebd8c3e`).
- [x] Open Rafeindabygging from the Year 1 list after the deploy: the menu names the three
      sections, and both the header's arrow and `Fleiri leikir` lead back to the Year 1 list.
      Opened from the Year 2 list, they lead to Year 2's. Checked 2026-12-25 on the live site
      (`ebd8c3e`).
- [ ] After the deploy, play Stig 3 of Rafeindabygging from the Year 1 list: it ends
      `N af 6 rétt`, and `Opna ítarefni` leads to the exceptions, Cr and Cu.

### C33. Year-3 games on the shared design (2026-12-22)

The eight Year-3 games are moved onto `docs/game-ux-standard.md` one pull request at a time, in the
order the course teaches them. Each game's open items are added here as it is moved. Claude drafted
every word below.

On 2026-12-24 Siggi accepted the notes on choices already built in bulk (decision card: "Each
thread ticks its notes on choices already built, dated today. Boxes that ask you for a fact, a word
or a reading stay open. What you dislike when you play, you raise then."). Those boxes are ticked
below as accepted in bulk. What stays open in each game is the wording to read, the hand checks,
and a question that asks for a word or a ruling.

**Gaslögmál (2026-12-22)**

- [ ] **Wording to read.** The verdict's reasons: `Svarið er innan vikmarka.` (was `Rétt! Innan
vikmarka ✓`), `Næstum rétt, en utan vikmarka.`, `Athugaðu útreikninga þína.` and, once the
      answer is printed, `Rétt svar er 3,7 atm.` after it. The law step: `Rétt lögmál. Reiknaðu nú
svarið.`, and after a wrong pick `Lögmál Boyles gildir þegar T og n eru föst. Skoðaðu hvaða
stærðir breytast í verkefninu og hverjar eru fastar.` Gasblöndur: `Farðu aftur yfir gefnu
stærðirnar, einingarnar og hvað er spurt um.` and the heading `Lausn:`. Nærmynd: the heading
      `Sameindirnar á bak við PV = nRT` (the bar above it now says `Nærmynd`) and `Fyrra skref`
      without its arrow.
- [x] **A timed mode in the standard.** Keppnishamur keeps its clock, points, streak, single try
      and the answer with the verdict, and takes the shared bar (`Keppnishamur: Stig 1`), words and
      buttons. It has no result screen. The standard now says this for every game's timed mode;
      say if a timed run should end in a result screen too.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The second try replaces decision 93 (a).** `Reyna aftur` used to come only after a near
      miss and never counted. Now every wrong first try has one, the first verdict does not give
      the answer, and a right second try counts, as in Stilla efnajöfnur. Settled (Siggi,
      2026-12-23, two decision cards: the four rules on tries stay as the games have them, and a
      first verdict never gives the answer).
- [x] **The law step on Stig 2 and 3** gets one second try and is then told the law. It is still
      not counted, and `Sleppa` still skips it.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A round is saved when the result screen opens**, after `Sjá niðurstöður`. A student who
      answers the last question and closes the tab has no result saved for that round.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **`Sleppa` and `Sýna lausn` keep their words**, in grey, as controls only this game has.
      The letters `(H)` and `(S)` are off the buttons; the keys still work.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **`Fyrra skref` names its object**, against the standard's rule, so it is not read as
      `← Til baka`. Say if another word is better.
      It stays (Siggi, 2026-12-24, his answer on part B of the leftover round).
- [x] **Found in passing, not changed.** The law cards say `T og n eru fastar` and Nærmynd says
      `T og n eru föst` for the same thing.
      The four law cards, and the reason a wrong law gets, now say `föst` (Siggi, 2026-12-24,
      part B of the leftover round; PR #291). `icelandic-text.test.ts` holds it.
- [ ] **Hand checks.** Play one level, a Keppnishamur run, Gasblöndur and Nærmynd on a phone and
      on a school laptop. In the browser checks the verdict, `Næsta` and the simulator shared one
      screen at 1366 by 768, and the question, the field, the verdict and the action row one screen
      at 360 by 640. With a screen reader: after `Athuga` focus is on the verdict, and after
      `Reyna aftur` on the answer card's heading.

**Gaslögmál: °C and figures (2026-12-24, PR #286)**

Built from Siggi's two rulings of 2026-12-24 (C24: some temperatures in °C, every printed answer
rounded to the figures of its data) and his ruling of 2026-12-23 on hints. The detail is in the
game's README. The wording and the choices below are drafts for his read.

- [ ] **Wording to read.** The first verdict on an answer worked with °C in place of kelvin:
      `Hitastigið var notað í °C. Í gaslögmálunum er T alltaf í kelvinum: K = °C + 273.`
      (Gasblöndur's sentence, with `Í gaslögmálunum` for `Í PV = nRT`). The reminder in the second
      hint: `Breyttu hitastiginu fyrst í kelvin: K = °C + 273` (questions 1, 6, 9, 10),
      `Hitastigin þurfa að vera í kelvinum: K = °C + 273` (16, 18, 20) and
      `T₁ þarf að vera í kelvinum: K = °C + 273` (21). The worked solution's step:
      `Breyta hitastiginu í kelvin: T = 37 + 273 = 310 K` and
      `Breyta hitastigunum í kelvin: T₁ = 27 + 273 = 300 K og T₂ = 177 + 273 = 450 K`. The rounding,
      in the last hint: `Reiknaðu: V = 3,816 L, sem er 3,8 L með tveimur markverðum stöfum`, and in
      the worked solution:
      `Minnsti fjöldi markverðra stafa í gögnunum er tveir (1,0 atm og 0,15 mól), svo svarið er V = 3,8 L`,
      `Gögnin hafa þrjá markverða stafi, svo svarið er T₂ = 322 K (um 49 °C, heitur bíll!)` and
      `… svo svarið er V = 4900 L, eða 4,9 × 10³ L (um 4,9 m³)`. The verdict on a right answer after
      the third hint: `Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.` (the sentence
      the Year 2 games use). The scenarios (6, 16, 18, 20, 21) were reworded in the clarity review and
      stand in C84.
- [x] **Which questions give °C: eight of 23.** Questions 1, 6, 9 and 10 on Stig 1, 16 and 18 on
      Stig 2, 20 and 21 on Stig 3: those whose kelvin ended in a zero (300, 310, 400, 450 K), where
      the figures cannot be counted, and those whose text spoke in °C already. Questions 17 and 19
      ask for a temperature and keep their kelvin, with the °C in brackets. Say if more, fewer or
      others should.
      Accepted 2026-12-24 (Siggi, decision card, part C of the leftover round).
- [x] **`t` is °C and `T` kelvin.** The givens panel prints `t: 37 °C` and the simulator
      `t = 37 °C`, as Gasblöndur og efnahvörf writes it, and neither prints the kelvin until the
      question is answered. The conversion is K = °C + 273, the game's own rule on its menu; the
      book adds 273,15.
      Accepted 2026-12-24 (Siggi, decision card, part C of the leftover round).
- [x] **A third figure in the data where a two-figure answer would read badly.** Six answers are
      rounded: 3,8 L (1), 0,21 mól (2), 3,7 atm (3), 4900 L (6), 35 L (10) and 8,6 L (20). In seven
      the data states a third figure and the answer stands: `1,00 atm`, `5,00 L` and `0,200 mól`
      (4), `2,00 atm` (5), `3,00 L` and `1,50 mól` (8), `0,700 atm` (12), `0,740 atm` and
      `0,350 mól` (13), `8,00 L` and `8,80 L` (17, now 322 K for 322,3), `2,20 atm` and `2,50 atm`
      (19, now 327 K for 327,3). Question 11 has `25,0 L` and `1,00 mól` where `2500 L` and
      `100 mól` stood; the answer, 0,945 atm, is the same.
      Accepted 2026-12-24 (Siggi, decision card, part C of the leftover round).
- [x] **`4900 L` and `150 mól`.** Question 6's answer has two figures and is printed `4900 L`, with
      `4,9 × 10³ L` in the worked solution, since the field takes a plain number. Its 150 mól is the
      one whole number with a trailing zero left in the data; the 1,0 atm beside it has two figures,
      so the answer has two however 150 is read.
      Accepted 2026-12-24 (Siggi, decision card, part C of the leftover round).
- [x] **A right answer with too many figures is still right, and nothing says so.** The grader takes
      the calculator's number (3,816 or 3,82 for 3,8), as the ruling asked, and the figures are
      taught in the worked solution only. Einingagreining's Stig 3 adds a note to such an answer;
      say if Gaslögmál should.
      Accepted 2026-12-24 (Siggi, decision card, part C of the leftover round).
- [x] **The third hint makes a right answer uncounted, and Keppnishamur offers two hints.** Every
      question's third hint is the substitution with each number in its place, which leaves only
      arithmetic (ruling of 2026-12-23), and the fourth states the answer. In Æfingahamur a right
      answer after either is not counted and the verdict says which. Keppnishamur offered three
      hints and now offers the two that reveal nothing, by the reasoning that took its fourth away
      on 2026-10-23. Say if it should keep the third.
      Accepted 2026-12-24 (Siggi, decision card, part C of the leftover round).
      The button for the third and the fourth now says so before it opens (part D of the same
      round; PR #291, below).
- [x] **The picture prints each value as the question states it.** The simulator's readouts had a
      fixed count of decimals, so an answer of 3,7 atm stood beside `P = 3,70 atm` and a temperature
      read `T = 310,00 K`. A given now prints by its label (`V = 2,0 L`) and the answer as the
      worked solution prints it. The gauge's reading follows (`1,00 atm` where it said `1,0 atm`).
      Accepted 2026-12-24 (Siggi, decision card, part C of the leftover round).

**Gaslögmál and Jafnvægisstjóri: a hint says what it costs before it opens (2026-12-24, PR #291)**

Siggi's answer on part D of the leftover round ("Make all eleven": "A hint warns before it costs
the count"). The button is the shared `HintButton` with `costs`, written by the thread "Reimagine
the chemistry games" and applied here unchanged, so the Year 1 and Year 2 games with such a hint
say the same.

- [ ] **Wording to read.** The button for Gaslögmál's third hint, the substitution:
      `Sýna útreikninginn (svarið telst þá ekki með)` (the draft Siggi read on the card). The
      button for its fourth hint, and for Jafnvægisstjóri's fourth, which state the answer:
      `Sýna svarið (svarið telst þá ekki með)`. The bracket is a second, smaller line in the
      button. The two free hints before them still say `Vísbending`.
- [x] **Gaslögmál's fourth hint warns too, though the third has already cost the count.** By the
      time its button shows, the substitution is open and the answer will not count either way. It
      says `Sýna svarið (…)` all the same, so that the button names what opens and the verdict's
      `Síðasta vísbendingin gaf svarið, …` does not come as news. The shared rule allows `Vísbending`
      there; say if that reads better.
      It goes on warning. Accepted 2026-12-25 (Siggi, decision card, part C of the last round).
- [x] **Found in passing, not changed: `Sýna lausn` costs the count and carries no warning.** In
      Gaslögmál's Æfingahamur a right answer checked with the worked solution open is not counted
      either. Its name says what it shows, and the ruling was about hints, so the button is as it
      was. Say if it should carry the same bracket.
      It carries it now (Siggi, 2026-12-25, decision card, part D of the last round; PR #320,
      below).
- [ ] **Hand check.** On a phone the action row grows with the warning: 104 px for
      `Sýna útreikninginn` (four lines at 360 px in the wider font the browser checks use) and
      80 px for `Sýna svarið`, where `Vísbending` is 48. In the browser checks the row stayed on
      screen at 360 by 640, 390 by 664, 375 by 548 and 740 by 340, and is 64 px on a laptop. Open
      three hints on a phone and see that `Athuga` and the warning are both easy to read and press.

**Jafnvægisfastinn (2026-12-22)**

- [ ] **Wording to read.** Æfa, a wrong first try at the expression: `Það vantar efni í stæðuna.
Öll gös og uppleyst efni eiga heima í henni.`, `Ekki eiga öll efnin sem þú valdir heima í
stæðunni. Föst efni og hreinir vökvar eru ekki í henni.` and `Sumt vantar og sumt sem þú valdir á
ekki heima í stæðunni. Gös og uppleyst efni eru í henni, föst efni og hreinir vökvar ekki.` At
      the direction: `Þú valdir áfram. Þá þyrfti Q að vera minna en K.` (and the two like it), then
      `Reiknaðu Q úr styrkjunum og berðu það saman við K.` The answers a second wrong try prints:
      `Rétt svar: H₂ (g), I₂ (g), HI (g).`, `Rétt svar: Áfram (til hægri).`, `Rétt svar: Kp = …`,
      `Rétt svar: K = …` and in Beita `Rétt svar: x = …`. Tengd jafnvægi after a second wrong
      equation: `Þetta var ekki heldur markjafnan. Réttu aðgerðirnar eru nú valdar, svo hér fyrir
ofan stendur markjafnan. Reiknaðu nú K. …` (reworded 2026-12-26, C84). Kanna's button reads
      `Áfram` (was `Áfram í Skilja`), and Skilja's `Áfram` and `Byrja` (were `Næsta` and `Ljúka`).
- [x] **The direction question.** Beita asked `hvora áttina gengur hvarfið?` in its text; the same
      words now name the two options there and the three in Æfa, where the third is `Þegar í
jafnvægi`. Say if Æfa wants a question that does not presuppose two directions.
      Æfa now asks `Í hvaða átt gengur hvarfið?`; Beita, with two options, keeps
      `Hvora áttina gengur hvarfið?` (Siggi, 2026-12-24, part B of the leftover round; PR #291).
      `answer-fields.test.tsx` holds both.
- [x] **The second try replaces decision 95's way out.** A wrong equation in Tengd jafnvægi used
      to offer `Sýna svarið og halda áfram` at once. Now it has `Reyna aftur`, and a second wrong
      one sets the operations for the student; the item then does not count, and the student still
      works out K.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A step with two options has no second try**: Beita's direction and its five per cent
      question. The other option would be the answer. Decision 96 graded the direction while both
      buttons moved on; now it is chosen, then checked with `Athuga`. The standard says this for
      every game. Settled (Siggi, 2026-12-23, decision card: the four rules on tries stay as the
      games have them).
- [x] **A Beita item counts only when every step was right** (the direction, x before it was
      printed, and the five per cent question where it is asked), so Beita ends in `N af 11 rétt`.
      A wrong direction followed by a right x counts nothing. Settled: an item of several steps
      counts only when every step was right (Siggi, 2026-12-23, decision card: the four rules on
      tries stay as the games have them).
- [x] **Æfa has one result over its four tasks**, `N af 26 rétt` (`N af 25 rétt` since 2026-12-26,
      C84), and its bar counts the items. The four tasks no longer end one by one.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The menu keeps the best count** of Æfa and of Beita, and shows `Lokið` for a section
      finished before this change, since no count was saved then.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Nothing is marked done by reading.** Kanna shows `Prófaðu allar fjórar blöndurnar (2/4)`
      as a line until all four have been tried, then `Áfram`; it used to be a disabled button with
      those words.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Hand checks.** Play Æfa's four tasks and two Beita problems on a phone, on a phone on its
      side and on a school laptop. In the browser checks at 360 by 640 the problem, the table, the
      field and the verdict shared a screen at each Beita step, and at 1366 by 768 a whole Beita
      item fits one screen with the step beside the table. With a screen reader: each option list
      reads its question, after `Athuga` focus is on the verdict, and after `Reyna aftur` on the
      options or the field.

**Jafnvægisstjóri (2026-12-22)**

- [x] **The practice mode is `Æfingahamur`** (Siggi, 2026-12-23; C27). It was `Lærdómshamur`
      when the items below were written; they name it as it is now. Done 2026-12-23, PR #276.
- [x] **The game is in Icelandic only** (Siggi, 2026-12-24, decision card: the language choice
      goes from the nine games that had one). The switcher in the menu's header and the list
      `Tungumál` under `Aðgengisval` are gone, with the game's English and Polish text. With
      English or Polish chosen the game had shown each equilibrium's English name and description
      and the English explanation; a student who chose one, here or in another game, now reads
      Icelandic. Done 2026-12-24, PR #280.
- [x] **Left in the source, shown nowhere:** the English name and description of each of the 30
      equilibria and the English explanations the engine writes beside the Icelandic ones. Removing
      them changes the data's type and the engine's tests and nothing on screen, so it is left for
      a clean-up.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Wording to read.** The Æfingahamur card now opens `Tíu spurningar.` before `Engin
tímatakmörkun, ítarlegar útskýringar, vísbendingakerfi og útskýrð svör.` Keppnishamur's button
      reads `Byrja` (a screen reader hears `Byrja Keppnishamur`, as before). The hints open under
      the heading `Vísbendingar:`. The printed answer is `Rétt svar: til hægri →.`, `Rétt svar:
til vinstri ←.` or `Rétt svar: engin hliðrun ⇌.` In Keppnishamur: `🔥 3 í röð` (was `🔥 3
röð`), `+25 stig` as the verdict's last line (was `+25 stig!`), `Tíminn rann út. Rétt svar: …`
      when the clock runs out, and `Stig: 180 · Besta röð: 4` under the result.
- [x] **Æfingahamur is a run of ten questions with an end**, `N af 10 rétt`, where it used to go
      on until the student left. The menu keeps the best run. A run left early records no result,
      though its right answers still count toward opening Keppnishamur. Settled: it stays a run
      of ten (Siggi, 2026-12-24, decision card: the long runs and how they count stay as built).
- [x] **`Prófa annað álag` uses one of the ten.** It is the next question on the same
      equilibrium, with the stresses already asked taken off the list. The equilibria of a run are
      not repeated.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A second try, and what the first verdict says.** A tap on an answer used to be final. Now
      the answer is picked and checked with `Athuga`, and a wrong first try shows the hint's method
      tier as its reason (`Hvarfefninu N₂O₄ var bætt við. Það stendur vinstra megin í jöfnunni.
Hvort hvarfið, fram eða bak, eyðir hluta af því?`), with `Reyna aftur` and `Næsta`. With three
      answers a wrong first try leaves two, so the second try is worth less than in a typed
      answer. Settled: every option stays for the second try and only a question of two options
      has one try, so a right second try counts here (Siggi, 2026-12-23, decision card: the four
      rules on tries stay as the games have them).
- [x] **The fourth hint** still states the answer, and a right answer checked with it open still
      does not count. The run is ten questions either way, so such an answer now lowers the result
      by one; it used to be left out of both numbers. Settled: after a hint that leaves nothing
      to work out the item is not counted (Siggi, 2026-12-23, decision card: one rule in every game
      for what a hint or a first verdict gives away). Its button says so before it opens, in the
      shared button's words (2026-12-24, PR #291; listed with Gaslögmál's above).
- [x] **Keppnishamur no longer moves on by itself.** It used to grade on the tap and go to the
      next question six seconds later (three after a timeout). Now the answer is checked with
      `Athuga`, the clock stops while the verdict shows, and `Næsta` moves on. The speed bonus is
      unchanged: it reads the clock at `Athuga`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A Keppnishamur round ends in the shared result screen**, `N af 10 rétt` with the points
      and the best streak on one line. The old results page (accuracy in per cent, right answers
      by difficulty, `Spila aftur`, `Aðalvalmynd`) is gone. The standard's timed-mode paragraph
      said no result screen; it now says a round of fixed length has one. The same question as
      under Gaslögmál above, answered the other way for a round that has a last question.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **No green or red outside the verdict.** The arrows and the glowing side of the reaction are
      indigo and pink once the answer is out. The Q vs K panel's `Q < K` and its `Niðurstaða` box
      were green for a shift to the right and red for one to the left, so a right answer could
      stand over a red box; both are indigo now.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **On a phone, where `Næsta` stands.** In Æfingahamur the explanation, the Q vs K panel, the
      numbers and the reasoning are read before `Næsta`, which is up to three screens below the
      verdict; that order is as it was. In Keppnishamur `Næsta` is right under the verdict and the
      reading below it. Say if Æfingahamur should have `Næsta` under the verdict too.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Hand checks.** Play a Æfingahamur run and a Keppnishamur round on a phone and on a school
      laptop. In the browser checks all 30 equilibria opened with the reaction, the question and
      `Athuga` on one screen at 360 by 640 and 375 by 548, and at 1366 by 768 and 1440 by 900 the
      reaction, the question, the verdict and `Næsta` shared a screen. With a screen reader: the
      three answers read as one group named by the question, after `Athuga` focus is on the
      verdict, after `Reyna aftur` on the answers, and the clock is announced as `17 sekúndur
eftir`.

**Sýrufastinn (2026-12-22)**

- [ ] **Wording to read.** In Kanna: the line `Mældu að minnsta kosti þrjár lausnir til að sjá
mynstrið (2/3)`, the guess's lead-in `Þú hefur mælt 3 lausnir af maurasýru. pH-gildin eru
ólík.` with the question `Hvað heldurðu að Ka-dálkurinn sýni?` (shortened 2026-12-27, C84), and the
      button to Skilja, now `Áfram` (was `Áfram í Skilja`). In Æfa: the check on x written out,
      `Klofnunarhlutfallið er x / C = 1,14 × 10⁻⁵ / 1,000 = 0,0011 %. Það er undir 5 %, svo
forsendan x ≪ C hélt og nálgunin má standa.`, and the sentences a wrong x or pH gets
      (`src/engine/slips.ts`): `Þetta er Ka · C, sem er x² en ekki x: kvaðratrótina vantar.`,
      `Þetta er C sjálft, en aðeins hluti sýrunnar klofnar, svo x er miklu minna en C. Notaðu Ka.`,
      `Tölustafirnir stemma en veldisvísirinn ekki. Athugaðu formerkið á veldisvísinum og hvort
kommunni hafi verið hliðrað.`, `Forsendan er að x sé hverfandi miðað við C, svo Ka ≈ x² / C.
Leystu x úr því.`, `Þetta er [H⁺] sjálft. pH er −log af þeirri tölu.`,
      `Þetta er það sem náttúrulegi logrinn (ln) gefur. pH notar tugalogrann, log-takkann á reiknivélinni.`
      and `x úr skrefi 1 er styrkur vetnisjóna, [H⁺], og pH = −log[H⁺].` In Beita: one method
      sentence and a sentence per known mistake for each problem (`method` and `slips` in
      `src/data/problems.ts`), rewritten from the old "if your answer was…" paragraphs, such as
      `Þetta er pOH. x er styrkur OH⁻, svo −log x gefur pOH, og pH = 14,00 − pOH.` and `Þetta fæst
með frádrætti. Sambandið er margföldun, Ka · Kb = Kw, svo Kb fæst með deilingu.` The lines
      for an entry that is not a number: `Sláðu x inn í reitinn, t.d. 2,5e-4 fyrir 2,5 × 10⁻⁴.`,
      `Þetta les leikurinn ekki sem tölu. Skrifaðu x með e fyrir tíuveldið, t.d. 2,5e-4 fyrir 2,5 × 10⁻⁴.`,
      `Svarið þarf að vera stærra en núll.`, `Sláðu pH inn í reitinn, t.d. 3,45.` and
      `Sláðu svarið inn í reitinn áður en þú athugar.`
- [x] **Kanna's guess is the shared prediction step**, made once and never counted. Its own
      opening line (`Rétt hjá þér, og taktu eftir hvað það þýðir:`) is gone, since the step says
      `Spáin stóðst` or `Spáin stóðst ekki`. Another acid measured afterwards shows its Ka column
      at once, where the guess used to be asked again for each acid.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Æfa: x has to stand before anything else opens.** A wrong x has `Reyna aftur` and no
      `Næsta`, and a second wrong x prints it with its working. It used to show the whole solution
      after one wrong try, with `Reyna aftur` beside `Áfram`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Æfa: the check on x and the pH field open together.** Step 2 is read, with the division
      written out and the bar, and has no button of its own; it used to be a screen between two
      presses of `Áfram`. A right x shows no working, only `Rétt!`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Æfa and Beita end in a count**, `N af 7 rétt` and `N af 10 rétt`, and the menu keeps the
      best one (`Lokið` for a section finished before this change). An Æfa problem counts when x
      and pH were both right before either was printed, so a right pH worked from a printed x does
      not count. Say if the two numbers should count one by one.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Beita has a second try.** A first wrong answer gets the mistake or the method, never the
      answer; a second prints `Rétt svar: …` with the worked solution. The solution used to show
      after one wrong try. Some of the mistake sentences leave the answer one step away (`pH =
14,00 − pOH` for a pOH, `Margfaldaðu með 100` for a fraction). Say if that is too close.
      Settled: a first verdict may show what is wrong with the student's own answer, never the
      answer itself, and these name the slip in the student's own number (Siggi, 2026-12-23,
      decision card: one rule in every game for what a hint or a first verdict gives away).
- [x] **An entry that is not a number uses no try**: an empty field, text the game cannot read, and
      zero or less for x. In Beita a negative number is a wrong try, since the forgotten minus is
      one of the mistakes it names.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Skilja's six steps end in one `Áfram`, the last in `Byrja`**, which opens Æfa. The chips
      above them are grey.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **No green or red outside the verdict.** The dissociation bar is indigo under the five per
      cent line and amber over it (was green and red), and the boxes in Skilja and Nærmynd are
      neutral.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Hand checks.** Play Kanna, three Æfa problems and three Beita problems on a phone, on a
      phone on its side and on a school laptop. In the browser checks at 360 by 640 and 375 by 548
      a right x left the problem, the check and the pH field on one screen, and each verdict shared
      the screen with its buttons; at 1366 by 768 and 1440 by 900 every state of Æfa and Beita fit
      without scrolling, with the problem beside the step. With a screen reader: after `Athuga`
      focus is on the verdict, after `Reyna aftur` in the field, and the line for an entry that is
      not a number is read out.

**Stuðpúðasmíði (2026-12-22)**

- [ ] **Wording to read.** Stig 1's line where `Áfram` stands: `pH er of lágt: markmiðið er 5,00.`,
      `pH er of hátt: markmiðið er 5,00.`, `Þetta er ekki stuðpúði: hann þarf bæði sýru og basa. Hér er pH aðeins reiknað þegar bæði eru í blöndunni.` (reworded 2026-12-27, C84),
      `Markmiðinu er náð.` and, where whole molecules do not land on the target, `Markmiðinu er
náð: pH er 4,94, nógu nálægt 5,00.`, each followed by the task's own explanation; the group's
      name for a screen reader, `Blandan`; and the result's sentence, `Hlutfallið [Basi]/[Sýra] og pKa ráða pH stuðpúðans. Í stigi 2 reiknar þú hlutfallið.` (reworded 2026-12-27, C84). Stig 2's new teaching page: the heading `Frá
pH til massa`, whose sentences were reworded on 2026-12-27 (C84), and
      the three steps (`Stefna: er markmiðs-pH hærra eða lægra en pKa?`, `Hlutfall: [Basi]/[Sýra] reiknað úr pH og pKa`,
      `Massi hvors efnis: mól × mólmassi`). Stig 3's page has the new heading `Frá massa til rúmmáls`, and `hvers efnis`
      became `hvors efnis`. In Nærmynd the grey button that drips a scene again says `Spila` (was
      `Spila aftur`, which the standard's guard keeps for `Æfa aftur`). The lines a step leaves
      once it stands: `Markmiðs-pH (7,40) er hærra en
pKa (7,20), svo meira þarf af basa en sýru.`, `Hlutfallið [Basi]/[Sýra] er 1,585.`, `Vigta þarf 4,64 g af NaH₂PO₄ og 8,70 g af Na₂HPO₄.`, `Mól sýru: 0,003868 mól. Mól basa: 0,006132 mól.` and
      `Mæla þarf 7,7 mL af birgðalausn sýrunnar og 12,3 mL af birgðalausn basans.` (reworded 2026-12-27, C84). Under a right last step
      whose puzzle does not count: `Svar við fyrra skrefi var gefið upp, svo verkefnið telst ekki
með.` For an entry that is not a number: `Sláðu hlutfallið inn í reitinn, t.d. 1,25.`,
      `Sláðu inn báða massana í grömmum, t.d. 3,50.`, `Sláðu inn mól sýru og mól basa, t.d.
0,0125.`, `Sláðu inn bæði rúmmálin í mL, t.d. 25,0.` and `Þetta les leikurinn ekki sem tölu.
Skrifaðu töluna með kommu, t.d. 1,25.`
- [ ] **The sentences a wrong number gets** (`src/engine/slips.ts`). The ratio: `Þetta er
hlutfallið [Sýra]/[Basi]. Veldisvísirinn er pH − pKa, ekki pKa − pH.`, `Þetta er mismunurinn á
pH og pKa. Hlutfallið er 10 í veldinu pH − pKa.`, `Grunntalan á að vera 10 (10ˣ á
reiknivélinni), ekki e.`, `Þetta er pH deilt með pKa. Hlutfallið fæst úr mismuninum: 10 í
veldinu pH − pKa.` and otherwise `Hlutfallið er 10 í veldinu pH − pKa. Reiknaðu fyrst
mismuninn og notaðu svo 10ˣ.` The masses: `Þetta eru mólin. Margfaldaðu hvort þeirra með
mólmassa efnisins til að fá grömm.`, `Massarnir hafa víxlast á milli reita: massi sýrunnar
fer í fyrri reitinn og massi basans í þann seinni.`, `Hlutfallið snýr öfugt hjá þér.
[Basi]/[Sýra] = 1,585 þýðir að mól basa eru 1,585 sinnum mól sýru.`, `Þú skiptir mólunum jafnt
á milli sýru og basa. Skiptu þeim eftir hlutfallinu [Basi]/[Sýra].`, `Þú notaðir öll mólin
fyrir hvort efni. Skiptu heildarmólunum fyrst á milli sýru og basa eftir hlutfallinu.` and
      otherwise `Massi sýrunnar er of mikill.` or `of lítill` (reworded 2026-12-27), the same for `Massi basans`. The moles:
      `Rúmmálið á að vera í lítrum í n = C × V: 100 mL = 0,1 L.`, `Mólin hafa víxlast. …`, `Þetta
eru heildarmólin í báðum reitum. Skiptu þeim á milli sýru og basa eftir hlutfallinu.`, and
      `Mól sýru eru of mörg.` or `of fá`. The volumes: `Þetta eru rúmmálin í lítrum. Svarið á að
vera í mL: margfaldaðu með 1000.`, `Rúmmálin hafa víxlast á milli reita: rúmmál sýrunnar fer í fyrri reitinn og rúmmál basans í þann seinni.`,
      `V = n ÷ C: deildu mólunum með styrk birgðalausnarinnar í stað þess að margfalda með honum.`, and `Rúmmál sýrunnar er of mikið.`
      or `of lítið` (the last three reworded 2026-12-27).
- [ ] **The hints, now per step** (`stepHints` in `src/data/level2-puzzles.ts` and
      `level3-puzzles.ts`), rewritten from the old four tiers so that none gives its step's answer:
      `Berðu markmiðs-pH (7,40) saman við pKa (7,20).`, `Markmiðs-pH er hærra en pKa, svo
hlutfallið á að vera stærra en 1.` and `Breyttu í millilítra: 1 L = 1000 mL.` The others set the
      item's own numbers into the formula, and were reworded on 2026-12-27 so that they do not (C84).
- [x] **Stig 1 is a page to try things on, with no check.** It used to grade the ratio with
      `Athuga stuðpúða`, give `Rétt!` or a miss, and carry tiered hints. Now the pH and the ratio
      are read live, a blue line says which way the pH lies from the target, and `Áfram` opens
      once the mixture is on it. Nothing is counted, so the level ends `Lokið`. The target band of
      the ratio is no longer shown, since it was the answer; the hint fields are gone from
      `src/data/level1-challenges.ts`. Say if Stig 1 should be a counted practice instead.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's starting mixtures.** Each task opens off its target: five of each wherever that is
      not the answer, and six acid to two base, two to six, or seven to four on the three tasks
      whose answer is five of each (`startMixture` in `Level1.tsx`).
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2 and 3 are counted, with second tries.** Each puzzle is three steps. A wrong first
      or second step has `Reyna aftur` and no `Næsta`; a second wrong answer prints the step's
      answer with its working and opens the next step, and the puzzle then does not count. The
      last step has `Reyna aftur` and `Næsta`. The levels used to wait for a right answer at every
      step, show the whole solution as the fourth hint, and end `Lokið`. The menu keeps the best
      count (`N af 5 rétt`).
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2's first step, the direction, has three options and a second try.** With `Hærra`,
      `Jafnt` and `Lægra` a second try still leaves two, so it is treated as a typed step is: the
      choice is cleared, and a second wrong one prints the comparison.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Stig 2 opens on a teaching page**, as Stig 3 did. It is short and drafted from the level's
      own formula card.
- [x] **The two pictures lost their green and red.** `Stuðpúðageta` and the two flasks use violet,
      sky, amber and indigo for the buffer, the water, acid and base. The flasks' liquid keeps the
      indicator's colours.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
      Since 2026-12-27 one panel stands in their place and the acid is blue and the base green, as in every
      game (C84).
- [x] **A step with two fields has them side by side on a phone**, each under its label, and the
      method box is set closer, so the numbers the step is typed from stay above the keyboard.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Left as it was:** Nærmynd's row with `Áfram` ends about 18 px under the window of a 1366
      by 768 laptop from the second scene on (it fits 1440 by 900). On the smallest phone the page
      stops at a printed answer's working, with the next step's `Athuga` under the screen.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Hand checks.** Play Stig 1, two Stig 2 puzzles and two Stig 3 puzzles on a phone, on a
      phone on its side and on a school laptop. In the browser checks at 360 by 640, in both the
      local font and the wider one CI uses, every step showed its prompt, its fields and `Athuga`,
      each verdict shared the screen with its buttons, and what a step is typed from stayed within
      the 352 px a keyboard leaves; at 375 by 548 the first puzzle moves just far enough to show
      `Athuga`; at 1366 by 768 and 1440 by 900 Stig 1 fit without scrolling, and every state of
      Stig 2 and 3 kept its verdict and its buttons on screen, the page moving by itself when
      hints open. With a screen reader: after `Athuga` focus is on the verdict, after
      `Reyna aftur` in the field or on the first choice, and Stig 1's line is read out as the pH
      changes.

**pH Títrun (2026-12-22)**

- [ ] **Wording to read.** Stig 2's two bench buttons: `Setja litvísinn í flöskuna` (was
      `Staðfesta val →`) and `Skrá endapunkt` (was `Liturinn breyttist — skrá endapunkt`); the
      field's label `Styrkur HCl`, with `M` after it; the three chips `1. Litvísir`, `2. Títra`,
      `3. Reikna`, named `Skref títrunarinnar` for a screen reader; the heading over what the
      bench shows once the answer is out, `Títrunin þín`, and its line `Góðir litvísar hér:`,
      shown only when the litvísir was wrong. The printed answers: `Rétt svar: ferill b.` on a
      question whose options are curves, `Rétt svar:` and the option's own text on the others,
      `Rétt svar: jafngildisrúmmálið er 25,00 mL og styrkur sýrunnar er 0,100 M.` in Stig 2 and
      `Rétt svar: 0,130 M.` in Stig 3. For an entry that is not a number:
      `Sláðu styrkinn inn í reitinn áður en þú athugar.`,
      `Þetta les leikurinn ekki sem tölu. Skrifaðu styrkinn með tölustöfum, t.d. 0,0950.`,
      `Sláðu svarið inn í reitinn áður en þú athugar.` and
      `Þetta les leikurinn ekki sem tölu. Skrifaðu svarið með tölustöfum, t.d. 4,57.` Stig 3's
      worked steps open under the word `Útreikningur` (was the button `Sýna útreikningsgang`). In
      Nærmynd the orange button says `Áfram` (was `Næsta skref →`), the grey one that drips a
      scene again `Spila` (was `Spila aftur`), and the page has the heading
      `Ediksýra títruð með NaOH` under the bar.
- [ ] **What Stig 2 says to a wrong first try**, none of it a number from the answer. The
      litvísir: `Metýlappelsínugult skiptir um lit of langt frá jafngildispunktinum í þessari títrun. Veldu litvísi sem skiptir um lit þar sem ferillinn er brattastur.`
      The endpoint, short of it:
      `Endapunkturinn er meira en 0,2 mL frá jafngildispunktinum. Þú stöðvaðir of snemma: títraðu þar til liturinn hefur breyst og helst.`
      and past it:
      `Endapunkturinn er meira en 0,2 mL frá jafngildispunktinum. Þú fórst fram yfir hann: farðu dropa fyrir dropa (+0,05 mL) þegar liturinn fer að breytast.`
      The concentration:
      `Styrkurinn fylgir ekki af endapunktinum sem þú skráðir. Mólfjöldi títrantsins er styrkur hans sinnum rúmmálið úr búrettunni í lítrum, og hvarfið gengur 1:1.`
      With a wrong litvísir the endpoint is not judged beside it, since the flask is titrated
      again with the new one.
- [ ] **The sentences Stig 3 gives a known mistake** (`src/data/level3-slips.ts`; any other wrong
      number gets the problem's hint). Problems 1 and 2:
      `Rúmmálin hafa víxlast. Mólfjöldi basans er styrkur hans sinnum rúmmál hans, og þeim mólfjölda er deilt með rúmmáli sýnisins.`
      and `Þetta er mólfjöldinn, ekki styrkurinn. Deildu honum með rúmmáli sýnisins í lítrum.`
      Problem 3:
      `Styrkirnir hafa víxlast. Mólfjöldi sýrunnar er styrkur hennar sinnum rúmmál hennar, og honum er deilt með styrk basans.`
      and `Þetta er rúmmálið í lítrum. Spurt er um millilítra.` Problem 4:
      `Þetta er rúmmálið að fyrsta jafngildispunkti. Við annan jafngildispunkt hafa bæði H⁺ hvarfast, svo það þarf tvöfalt meira af NaOH.`
      Problem 5:
      `Þetta er rúmmálið að öðrum jafngildispunkti. Við þann fyrsta hefur aðeins eitt H⁺ hvarfast.`
      and the same for `þriðja jafngildispunkti`. Problem 6:
      `Þetta er log af hlutfallinu. Hlutfallið sjálft er 10 í því veldi.` and
      `Þetta er hlutfallið [NH₄⁺]/[NH₃]. Spurt er um [NH₃]/[NH₄⁺], þar sem basinn er í teljara.`
      Problem 7:
      `Þetta er pH sýrunnar áður en nokkru NaOH er bætt við. Nú hefur hluti sýrunnar hvarfast og lausnin er stuðpúði.`
      Problem 8:
      `Þetta er pH sterkrar sýru af þessum styrk. Maurasýra er veik og klofnar aðeins að litlu leyti, svo [H⁺] er miklu minni en styrkur sýrunnar.`
      and
      `Þetta er pKₐ. pH er jafnt pKₐ aðeins þegar jafnmikið er af sýrunni og samoka basanum, og hér er enginn basi kominn í flöskuna.`
      Problem 9:
      `Hlutfallið snýr öfugt. Í Henderson-Hasselbalch-jöfnunni er samoka basinn (HCOO⁻) í teljara og sýran (HCOOH) í nefnara.`,
      `Sýran sem hvarfaðist er ekki lengur í lausninni. Dragðu mólfjölda OH⁻ frá upphaflegum mólfjölda sýrunnar áður en þú reiknar hlutfallið.`
      and the pKₐ sentence ending `og hér er meira komið af basanum en eftir er af sýrunni.` (problems 8 to 11 are maurasýra with KOH since 2026-12-27, C84)
      Problem 10:
      `pH er 7 við jafngildispunkt aðeins þegar bæði sýran og basinn eru sterk. Hér er sýran veik, svo samoka basinn gerir lausnina basíska.`,
      `Þetta er pOH. pH = 14,00 − pOH.` and
      `Rúmmálið hefur aukist við títrunina, svo styrkur formíatjónarinnar er minni en upphafsstyrkur sýrunnar. Deildu mólfjöldanum með heildarrúmmálinu.`
      Problem 11: the pOH sentence,
      `Hluti af OH⁻ fór í að hlutleysa sýruna. Aðeins það sem er umfram ræður pH.` and
      `Deildu umframmagninu með heildarrúmmálinu: sýninu og basalausninni samanlagt.`
- [x] **Every question has a second try.** A wrong first answer gets a reason and `Reyna aftur`
      beside `Næsta`; a right second answer counts; a second wrong one prints the answer. Until
      now each question of Stig 1 and Stig 3 was answered once and the answer shown at once, and
      Stig 2 printed the true concentration after the first check. Settled (Siggi, 2026-12-23,
      decision card: the four rules on tries stay as the games have them).
- [x] **Stig 1: a tap picks, `Athuga` checks.** The options are lettered as before. A wrong first
      try shows the question's second hint (`Hugsaðu um upphafs-pH og hvar jafngildispunkturinn er.`),
      or its third when the student had already opened two. The note on the common mistake, the
      explanation and, on a question whose options are curves, the curve with its description come
      only with the answer.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's fourth hint is no longer offered.** It stated the answer, which the loop now
      prints itself after a second wrong try. Three remain. The third hint still gave the answer
      on questions 3, 4 and 5 (`Metýlappelsínugult er rautt undir pH 3,1, …`), and a student who
      had opened two hints and then answered wrong was shown it as the reason. Ruled: a hint or a
      first verdict never gives the answer (Siggi, 2026-12-23, decision card: one rule in every game
      for what a hint or a first verdict gives away). Held to every Stig 1 hint, it found seven:
      the third hint of questions 1 to 6 and the second of question 6 (`Veldu litvísi sem breytir
lit við jafngildispunktinn.`, which is the right option, and was the reason under every
      first wrong answer there). All seven are reworded, and a test lists per question what would
      give it away. Done 2026-12-24, PR #280.
- [ ] **Stig 1's new hints to read.** Each ends where the student's own step begins. Question 1,
      third hint: `Sterk sýra klofnar að fullu, svo upphafs-pH er mjög lágt. Saltið sem myndast er
hlutlaust. Hvar er jafngildispunkturinn þá?` Question 2, third: `Við jafngildispunkt er öll
sýran orðin að samoka basa sínum. Er lausn af honum súr, hlutlaus eða basísk?` Questions 3
      and 4, third (the question itself gives the range and the two colours): `Spurningin telur
litina upp frá lágu pH til hás. Undir litabreytingasviðinu hefur litvísirinn fyrri litinn,
yfir því þann seinni.`, and on question 4, whose options include the mixed colour, it goes on
      `, og inni í því blandast þeir.` Question 5, third: `Í upphafi er nær eingöngu veika sýran (HA) í flöskunni og við jafngildispunkt nær eingöngu
samoka basi hennar (A⁻). Hvar á leiðinni þar á milli er jafnmikið af
hvoru?` Question 6, second: `Jafngildispunktur er ekki alltaf við pH 7. Hvað á litvísirinn
að sýna þér þegar hann skiptir um lit?`, and third: `Við jafngildispunktinn er ferillinn nær
lóðréttur: einn dropi breytir pH um nokkrar einingar. Hvað gerist ef litvísirinn skiptir um
lit löngu fyrir þann kafla, eða löngu eftir hann?` Question 7's hints are as they were. Say
      where one still gives too much, or too little to help.
- [x] **Stig 2: `Reyna aftur` reopens only what was wrong, on the same sample.** A litvísir that
      does not suit goes back to the list and the flask is titrated again; a missed endpoint goes
      back to the búretta, refilled, with the litvísir kept; a wrong calculation goes back to the
      field with the entry kept. The sample's concentration is the same throughout, so the second
      try is on a new portion of the same solution. A titration counts when all three parts are
      right at the first or the second check. Until now a second go came only after the answer
      was shown, on a new sample, and did not count.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2: what the bench shows once the answer is out** stands under the bench as
      `Títrunin þín`: the student's endpoint and the equivalence volume, their concentration and
      what their endpoint gives, the true concentration, their litvísir and what it does on this
      curve. The star for the equivalence point is drawn on the curve only then.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2's hint closes when the bench moves to its next step**, so `Vísbending` is offered
      again where the hint text no longer applies to what is on screen. It is the same one hint
      per titration as before.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 3's worked steps are closed under a right answer** and open when the answer was
      printed. A student who was right can still open them.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **No closing screen.** The trophy screen that opened when the last of the three levels was
      finished is gone: each level ends in the shared result (`N af 7 rétt`, `N af 6 rétt`,
      `N af 11 rétt`) with `Til baka í valmynd` and `Æfa aftur`, and the menu's line counts the
      levels done. The menu keeps a level's best count.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **On a phone** the curve in a Stig 1 question or verdict is lower (190 px, was 240), and
      once a verdict shows, the text options that were not picked are folded away so that the
      verdict and its buttons share the screen with the question. The three curves stay.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Left as it was:** on the smallest phone (375 by 548) questions 5 and 7 of Stig 1 open
      with `Athuga` just under the screen, and a long last verdict in Stig 1 or Stig 3 leaves
      `Næsta` under it; one short scroll reaches both. On a phone on its side Stig 1's last
      verdict is taller than the screen. On a 1366 by 768 laptop Stig 2 opens with the fourth
      litvísir and `Setja litvísinn í flöskuna` under the window; picking a litvísir brings the
      button on screen.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A link to Einingakeðjan's titration chains, under the Stig 3 card (2026-12-23).** The menu
      says `Æfðu útreikninginn skref fyrir skref í leiknum Einingakeðjan:` (the game is named since
      2026-12-27) and then the link `Keðjur í títrun`, which is
      that set's own title (C41). It opens `/efnafraedi/1-ar/games/einingakedjan.html?sett=titrun`
      in the same tab, so the browser's back button returns to this menu; from the set itself
      `Til baka` goes to the first-year game's menu and `Fleiri leikir` to the first-year list.
      Drafted by Claude: the sentence, and where the line stands. To rule: whether the line
      belongs under Stig 3 or beside the Lykilformúlur card, and whether a student who came from
      here should get a way back to pH Títrun inside the set (that would be a change in
      Einingakeðjan).
      The line stays under the Stig 3 card (Siggi, 2026-12-24, decision card, part C of the
      leftover round). A way back to pH Títrun inside the set was ruled the same day (part D) and
      built in PR #300: the set's `Til baka` leads here, to pH Títrun's menu.
- [ ] **Wording to read: the line above that link.** `Æfðu útreikninginn skref fyrir skref í leiknum Einingakeðjan:` and
      then the link `Keðjur í títrun`.
- [ ] **Hand checks.** Play Stig 1, two titrations of Stig 2 (one with a litvísir that does not
      suit, one stopped past the endpoint) and four Stig 3 problems on a phone, on a phone on its
      side and on a school laptop. In the browser checks at 360 by 640 and 390 by 664, in both
      the local font and the wider one CI uses, every question showed its prompt and `Athuga` on
      arrival and each verdict shared the screen with its buttons; Stig 2's endpoint reading and
      Stig 3's `Gefið` stayed within the 352 px a keyboard leaves above the field. With a screen
      reader: each curve option is read with its description, after `Athuga` focus is on the
      verdict, and after `Reyna aftur` it is on the options, the heading of the list of litvísar,
      the pour buttons or the field, whichever was reopened.

**Leysnijafnvægi (2026-12-22)**

- [ ] **Wording to read.** Kanna's line until the slider has moved: `Dragðu sleðann til að halda áfram.`
      (since 2026-12-27, C84). Beita, a wrong first try at the
      order of three, in two sentences:
      `Reiknaðu fyrir hvert efni hvaða styrk af CO₃²⁻ þarf til að Q nái Ksp.`
      `Það efni sem þarf minnstan styrk fellur út fyrst.` The line that prints an answer:
      `Rétt svar: 1,34 × 10⁻⁵ M.`, `Rétt svar: Já, Q > Ksp.`, `Rétt svar: FeCO₃, SrCO₃, CaCO₃.`
      The headings under the bar lost the section's name, which the bar carries:
      `Hvað þýðir „torleyst“?`, `Frá Ksp að mólarleysni`, `Jónirnar á bak við Ksp`.
      `Rétt stærðarþrep, en tölurnar stemma ekki.` lost its `Reiknaðu aftur.`, which read oddly
      before a printed answer.
- [x] **Æfa has a second try.** One check used to be final and printed the answer. Now a wrong
      first answer gets the reason it got before (the square root on a 1:2 salt, the forgotten 4,
      the digits or the power of ten) without the answer, and `Reyna aftur` with the entry kept. A
      right second try counts; a second wrong one prints the answer. The note on the ratio
      (`Hlutfallið er 1:2 …`) comes only with the answer, since it gives the method away.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Beita: a tap picks, `Athuga` checks.** A tap on `Já, Q > Ksp` or `Nei, Q < Ksp` used to
      be the answer, and the order had a button of its own, `Athuga röðina`. A yes or no, and the
      Mohr pair (an order of two), have one of two answers, so they have one try and the working
      comes with the verdict. The order of three carbonates has a second try: the first verdict
      gives the method above, the taps stay, and a second wrong order prints the right one with
      what each salt needs.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Æfa and Beita end in a count**, `N af 10 rétt` and `N af 8 rétt`, with
      `Til baka í valmynd` and `Æfa aftur`. The menu keeps the best count of each; progress saved
      before this shows `Lokið`. The running `k rétt` beside the problem number is gone.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **An entry that is not a number uses no try**: an empty field, or one the game cannot read,
      is asked again (`Fylltu í báða reitina: …`).
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Kanna ends in `Áfram`; Skilja's rungs in `Áfram` and the last in `Byrja`**, which opens
      Æfa. Kanna's button comes once the slider has moved, and is brought on screen when the
      student lets go of it, on a laptop too. The note on samjónahrif under Skilja's ladder now
      opens with the last rung only, above `Byrja`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Beita's reminder to dilute** (`Mundu að þynna fyrst. Heildarrúmmálið er 100 mL.`) stands
      beside the two options and not in the problem's box. It goes when the working comes, as
      before.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **No green or red outside the verdict.** Nærmynd's scene chips and the concentration
      buttons are grey, its panels neutral, and the mark for Q past Ksp is amber (was red). A
      picked salt, option or place in the order is ringed orange. **The particles keep their
      colours:** chloride is still green, and the Ag₂CrO₄ that comes down is still brick red,
      which is its real colour and the point of the Mohr scene. Say if the green should change.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Left as it was:** the wording of every question (`Er AgCl látið falla út?`, reworded in the clarity
      review, C84). The working
      under the Mohr pair's verdict is the tallest in the game: on a 1366 by 768 laptop its last
      lines run under the screen with the verdict and `Næsta` in view, and on the smallest phone
      (375 by 548) `Næsta` is about 24 px under it. On a phone on its side Beita's last verdicts
      are taller than the screen. Skilja's first rung opens with `Áfram` about 40 px under a 360
      by 640 screen, where `Næsta skref` stood.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Hand checks.** Play Kanna, three Æfa problems (one of them a 1:2 salt) and Beita through
      its two orders on a phone, on a phone on its side and on a school laptop. In the browser
      checks at 360 by 640 and 390 by 664, in both the local font and the wider one CI uses,
      every Æfa problem and Beita item showed its prompt and `Athuga` on arrival and each verdict
      shared the screen with its buttons; Æfa's problem stayed within the 352 px a keyboard
      leaves above the field. With a screen reader: after `Athuga` focus is on the verdict; after
      `Reyna aftur` it is on the number field in Æfa and on the first salt in Beita; the two
      options are read as a radio group, and a salt in the order as pressed, with its place.

**Varmafræði spámaður (2026-12-23)**

- [ ] **Wording to read.** A level's first wrong verdict opens with which part is off:
      `ΔG° er rétt en sjálfgengið ekki.`, `Sjálfgengið er rétt en ΔG° ekki.` or
      `Hvorki ΔG° né sjálfgengið er rétt.` Then, for a wrong verdict, the rule:
      `Formerki ΔG° ræður: ef ΔG° < 0 er hvarfið sjálfgengt, ef ΔG° > 0 er það ekki sjálfgengt, og ef ΔG° er um það bil núll er kerfið í jafnvægi.`
      For a wrong ΔG°, the mistake the number is, where it is one of four:
      `ΔS° var ekki breytt í kJ/(mól·K). ΔH° er í kJ/mól en ΔS° í J/(mól·K): deildu ΔS° með 1000 áður en þú margfaldar með T.`
      `Hitastigið var sett inn í °C. T í jöfnunni er í kelvinum: K = °C + 273.`
      `Formerkið á TΔS° snerist við. Í ΔG° = ΔH° − TΔS° er TΔS° dregið frá, og þegar ΔS° er neikvætt verður liðurinn jákvæður.`
      `Stærðin er rétt en formerkið ekki. Farðu yfir formerki ΔH° og TΔS° þegar þú dregur frá.`
      and otherwise the method:
      `Margfaldaðu fyrst T og ΔS° og dragðu útkomuna svo frá ΔH°. Gættu að formerkjunum.` (C84)
      The line that prints the answer: `Rétt svar: ΔG° = −233,6 kJ/mól, sjálfgengt.`
      An entry that is not a number: `Skrifaðu ΔG° sem tölu í kJ/mól, t.d. 5,5 eða −5,5.`
      Under the slider once it is fixed: `Læst frá fyrsta svari þar til lausnin birtist.`
      With the answer, in a level: `Dragðu sleðann til að sjá hvernig ΔG° breytist.`
      Könnun's line until the slider has been past 500 K:
      `Dragðu sleðann þar til hvarfið hættir að vera sjálfgengt.`
      ΔG° og K's three ways into the sum, one per kind of problem:
      `Breyttu ΔG° í J/mól, reiknaðu −ΔG°/RT og hefðu svo e í það veldi.`
      `Reiknaðu fyrst ΔG° = ΔH° − TΔS°. Breyttu því svo í J/mól, reiknaðu −ΔG°/RT og hefðu e í það veldi.`
      `Reiknaðu ln K og margfaldaðu með −RT. Þá fæst ΔG° í J/mól: deildu með 1000.`
      its line for the right digits with the wrong power of ten:
      `Tölustafirnir eru réttir en veldisvísirinn ekki. Farðu yfir hvernig þú last tíuveldið af reiknivélinni.`
      and for an empty entry: `Fylltu í báða reitina, tölu og veldisvísi, t.d. 4,5 og −3.`
- [x] **A level has a second try, and a right part is kept.** One check used to be final and
      printed the answer. Now a wrong first answer gets the lines above, never either answer, and
      `Reyna aftur` on the same problem. The part that was right (ΔG° or the verdict) is locked
      with its value; the other is asked again. A right second try counts; a second wrong one
      prints the answer, the reasoning, the two bars and the steps. The check that no first
      verdict holds the answer runs over all 30 problems.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The temperature is fixed between the first check and the answer.** The slider is free
      before `Athuga`, as it was, and the answer is graded at what it shows. From the first check
      it stays there, so the second try is at the question the verdict was about. With the answer
      out it moves again, and the bars and the graph follow it. Say if it should stay fixed.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Keppnishamur shows the temperature without a slider.** It showed a disabled slider and
      `Í keppni er hitastigið fast.`; now it is a plain row (`500 K (227°C)`). It keeps its clock,
      points, streak, one try and the answer with the verdict; its bar reads
      `Keppnishamur: Stig 1` and has no count, since a run has no end.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The formula line is the field's label.** The scaffold of decision 109 (c),
      `ΔG° = (ΔH) − (T)(ΔS/1000)` with the problem's numbers, stands directly above the field,
      and the field finishes the line. The visible label `ΔG° (kJ/mól)` went; a screen reader
      hears `ΔG° við 298 K í kJ/mól`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The temperature moved into the problem card**, under ΔH° and ΔS°, so that a phone shows
      the problem through `Athuga` without scrolling. The umbreytingarhitastig note is under the
      problem on a laptop and under the graph on a phone.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Könnun ends in `Byrja`, which opens Stig 1**, once the slider has been past the
      umbreytingarhitastig. It had `Byrja æfingarham →` and `← Valmynd` from the start. On a
      phone the ΔG line and the two bars are above the slider, so the thumb is under what it
      moves. Its heading lost the section's name, which the bar carries;
      it is `Hvernig breytist ΔG° með hitastigi?` since the clarity review (C84).
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **ΔG° og K has a second try and keeps its count.** It was one attempt with the working at
      once. Now a first wrong answer gets the slip it always named, the line on the power of ten
      or the method, and `Reyna aftur`; the working comes with the answer. The teaching page ends
      in `Byrja` (was `Æfa: sjö dæmi →`), or `Áfram` when a round is under way; the grey link
      `Skýring og sleði` goes back to it mid-round. The run ends in `N af 7 rétt` with
      `Til baka í valmynd` and `Æfa aftur`, and the menu card shows the best count, which it did
      not before.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The name Æfingarhamur is off the screen.** A level's bar says `Stig 1: Auðvelt`, as its
      menu card does. The menu's cards and their texts are unchanged.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **The protein problem's name and question to read (2026-12-24).** The reaction line is
      Siggi's words (C24): `Prótein (umbrotið) → Prótein (óumbrotið)`. Its name and its
      `Til umhugsunar` question were built on a verb he did not rule on (`Afvöfnun prótíns`,
      `Hvers vegna afvafnast prótín við háan hita?`), so Claude redrafted both from his two words
      alone: the name `Prótein verður óumbrotið` and the question `Hvers vegna verður prótein
óumbrotið við háan hita?` The other candidate for the name is `Afmyndun próteins`, from his
      `afmyndað`, which he says can also be read as misfolded. The spelling `prótein` is his and,
      by the walk-through's count, the book's (44 to 10); BÍN-kjarninn lists only `prótín`. On a
      phone the longer reaction line takes two lines, so this one problem is 24 px taller: it
      fits 360 by 640 and 390 by 664 from its name through `Athuga` (590 and 557 px), and on the
      smallest phone (375 by 548) `Athuga` is about 40 px under the screen, where four other
      Stig 3 problems leave it about 17 px under.
- [x] **One line still named the mode.** Two ΔG° og K problems (ammonia at 298 K and 700 K) say where
      their numbers come from. They said `eins og í Æfingahamnum`, a name no menu card carries any
      more; they say `eins og í Stigi 2` since the clarity review (C84).
- [x] **No green or red outside the verdict.** The bar that favours a spontaneous reaction is
      teal and the one that opposes it amber (were green and red), the menu's `ΔH (vermi)` and
      `ΔS (óreiða)` headings are amber and violet (were red and purple), and the three verdict
      buttons carry no tick or cross: the picked one is ringed orange. The four scenario chips
      were green, red, amber and blue; they are teal (always spontaneous), amber (never), and
      indigo and violet for the two that depend on temperature.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **One shared part changed with it**, by one line: the frame every practice screen sits in
      (`PracticeFrame`) spaces its left column with a gap where it had a margin. With reduced
      motion the margin landed a frame late and this game's first verdict ended 8 px under a
      laptop's window. The eight other games that use the frame pass their tests with it; the
      desktop comparison on the pull request shows what it moved there.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Left as it was:** the wording of every problem and of the reasoning with the answer, the
      `Til umhugsunar (ekki metið):` prompts of Stig 3, the menu's teaching text and the `±` key.
      On a phone on its side the answer with its bars and steps is taller than the screen, in a
      level and in Keppnishamur, and `Næsta` is a flick down. On the smallest phone (375 by 548)
      a level opens shown from the problem's name down, with `Athuga` on screen and the card's
      two labels above it.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [ ] **Hand checks.** Play Könnun, three problems of Stig 1 (one wrong twice, one wrong then
      right, one with the temperature moved first), two of ΔG° og K and a Keppnishamur run on a
      phone, on a phone on its side and on a school laptop. In the browser checks at 360 by 640
      and 390 by 664, in both the local font and the wider one CI uses, all 30 problems showed
      the problem through `Athuga` on arrival and each first verdict shared the screen with its
      buttons; at 1366 by 768 and 1440 by 900 every screen showed its verdict and `Næsta`
      without scrolling. With a screen reader: after `Athuga` focus is on the verdict; after
      `Reyna aftur` it is on the part asked again; the three verdicts are read as a radio group
      named `Sjálfgengi`, a locked one as unavailable; Keppnishamur's clock is a timer that says
      when little time is left.

**Nærmynd on a laptop (2026-12-24, PR #295)**

Siggi, 2026-12-24: "When I open the titration introduction, I have to scroll up and down on my
laptop to see all the content. When I click the "next" button, the screen jumps a bit." Measured
on main in a window of 1366 by 657, what a 1366 by 768 laptop leaves a page: pH Títrun's first
scene opened with `Áfram` 220 px under the screen and the first `Áfram` moved the page 268 px.
Gaslögmál, Stuðpúðasmíði, Sýrufastinn and Leysnijafnvægi did the same, and Jafnvægisfastinn's
play button stood half under the fold. All six are rebuilt for a laptop: a scene is one block
with the drawings on the left and the title, the text and the step row beside them, as tall as
the window and brought to its top. A phone and a tablet are unchanged. The Year 1 and Year 2
threads give their five Nærmynd views the same layout (C34, C35). No Icelandic was written.

- [ ] **Hand check on a school laptop.** Open Nærmynd in each of the six games and step through:
      every scene should show its drawings, its text and `Áfram` with no scrolling, and `Áfram`
      should stay where it is. In the browser checks at 1366 by 657 and at 1280 by 593 (a 1920
      by 1080 screen at 150 %), in the local font and the wider one CI uses, every scene was
      whole on screen and no step moved the page. By measurement the same holds from 1024 by 700
      to 1920 by 953.
- [x] **The bar is above the screen while a scene shows.** The scene is brought to the top of
      the window, so `Til baka`, the heading and the scene chips are a scroll up, and the last
      scene's orange button leads to the menu as before. Keeping the bar in view would take 170
      to 260 px from every scene, and the scenes would not fit a 1366 by 768 laptop.
      Accepted 2026-12-25 (Siggi, decision card, part C of the last round).
- [x] **Jafnvægisfastinn has `Til baka í valmynd` under its slider on a laptop,** since its one
      view has no last scene to carry the way back. A phone has the bar alone, as before.
      Accepted 2026-12-25 (Siggi, decision card, part C of the last round).
- [x] **The particles' key is part of the numbers table on a laptop** in pH Títrun, where the
      marks head the columns, and in Stuðpúðasmíði, where each row has its mark and the table
      stands open (a phone folds it under `Agnir í hvoru glasi`).
      Accepted 2026-12-25 (Siggi, decision card, part C of the last round).
- [x] **Three drawings changed on a laptop.** Sýrufastinn's glasses are drawn taller and its card
      is wider. Gaslögmál's cylinder is one size in all four scenes; it was taller in the
      Charles scene, which moved the page. Jafnvægisfastinn's two tables stand under their own
      flasks.
      Accepted 2026-12-25 (Siggi, decision card, part C of the last round).

**Gaslögmál and Varmafræði spámaður: the last round's repairs (2026-12-25, PR #320)**

Siggi's answer on part D of the last round ("Make all ten"): Gaslögmál's `Sýna lausn` warns, and
Varmafræði spámaður's graph and formulas lose an English subscript and the word `Y-skurður`. The
rows he read gave the button's words and the legend's `Skurðpunktur við y-ás`; the rest is
Claude's draft.

- [ ] **Wording to read.** Gaslögmál's button in Æfingahamur:
      `Sýna lausn (svarið telst þá ekki með)`, the bracket on a second, smaller line as on the
      hints; it says `Fela lausn` while the solution is open. In Varmafræði spámaður the graph's
      legend said `Skurðpunktur við y-ás: ΔH°` (was `Y-skurður: ΔH°`; reworded in the clarity review,
      C84) and says `Umbreytingarhitastig: ΔG° = 0`, the menu and the formula card
      `Umbreytingarhitastig: T = ΔH° / ΔS°`, the box beside the problem
      `🎯 Umbreytingarhitastig: 461 K (188°C)`, and the worked steps
      `Skref 4: Reikna umbreytingarhitastig`. The line that comes with the answer was
      `Núverandi hitastig (500 K) er yfir` and the symbol; it is now
      `500 K er yfir umbreytingarhitastiginu`, or `undir umbreytingarhitastiginu`, or
      `við umbreytingarhitastigið (jafnvægi)`. On the graph, where there is no room for the word,
      the dashed line says `T = 461 K` and the legend names it.
- [ ] **Found in passing and fixed: an answer stood outside its card on a laptop.** In Varmafræði
      spámaður's levels `Ekki sjálfgengt` reached 22 px past the card's edge on a 1366 by 768
      laptop, and in a window of 1024 to 1180 px the page scrolled sideways. The three verdicts now
      take the room their words need, `Ekki sjálfgengt` on two lines, and in a narrow window they
      stand under the ΔG° field. On a laptop screen `Athuga` and `Næsta` stand where they did. Say
      if the row should look otherwise.
- [x] **A negative number is written with a real minus**, `−91,8` and not `-91,8`, in every Year 3
      game (Siggi, 2026-12-25, decision card, part D of the last round, "Several games"; PR #322):
      ΔH°, ΔS° and ΔG°, a temperature under 0 °C, Δn, the examples in the entry fields and the
      scale of Varmafræði spámaður's graph. A typed hyphen is read as before.
      `real-minus.test.ts` holds Year 2 and Year 3 to it. In pH Títrun the ranges in the list of
      litvísar are written as Stig 2 writes them, `pH 3,1–4,4` (was `pH 3,1 - 4,4`).

### C34. The Year-1 games on the one interface (from 2026-12-22)

Each existing Year-1 game is moved onto `docs/game-ux-standard.md`, one pull request a game. The
move changes labels, layout and where a result is counted; the chemistry and the numbers are not
touched. What Claude drafted or decided on the way is listed per game.

**Small repairs in eight games (PR 317)**

Siggi, decision card, 2026-12-25 ("Make all ten", the small repairs). Three more were a change of
one word with nothing to read: `Aspirín` (was `Asperín`) in Reynsluformúlur, `fyllt að strikinu`
(was `að merkinu`) in Einingakeðjan and `í einföldu skiptihvarfi` (was `útskiptahvarfi`) in
Útfellingarhvörf.

- [ ] **Two lines that addressed only a male student** (`Þú ert kominn`).
      Einingakeðjan, on adding a ratio to a chain that stops short:
      `Rétt. Keðjan endar í mól Mg og þarf tvö hlutföll í viðbót til að komast í g MgO.`
      The same sentence stands after `Það gengi upp, en það er lengri leiðin.`
      Reynsluformúlur, Skilja, the column of moles:
      `Deildu massanum með mólmassa frumefnisins. Útkoman er fjöldi, ekki massi.`
- [x] **Lausnir Stig 1**, the hint and the three explanations of the prediction: reworded in the
      clarity review, so read them in C84.
- [x] **Nafnakerfið, a hyphen that stood as a dash:** the thirteen hints were rewritten in the clarity
      review, so read them in C84.
- [ ] **The same hyphen in four more games.** Stilla efnajöfnur, seven hints, three of them with a
      word added:
      `O₂ hefur 2 súrefnisatóm, svo þú þarft 2 MgO til að stilla.`,
      `N₂ gefur 2 nituratóm, svo þú þarft 2 NH₃.`,
      `ZnCl₂ þarf 2 Cl, svo það þarf 2 HCl.`
      Einingagreining, six lines, among them `Keðjubreyting: tími` and
      `Þú bjóst til stuðul sem jafngildir 1, lykilhugtak í einingagreiningu!`
      Lausnir, eight lines, all reworded since (C84). Takmarkandi hvarfefni, on the menu:
      `Skildu hugtökin sjónrænt: hvað eyðist fyrst?`
      `engir`, `betur` and `verr` are in lower case in Lausnir. A real dash, an exclamation mark
      and an emoji stay as they were.

**Reynsluformúlur**

_Wording to read_

- [ ] **The line over each table:** `Prósentusamsetning · súla 1 af 2: Massi í 1 mól`,
      `Reynsluformúla · súla 2 af 3: Hlutfall`.
- [ ] **The line that opens the next column:** `Massasúlan er rétt.`, `Mólsúlan er rétt.`,
      `Hlutfallssúlan er rétt.`
- [ ] **The second prompt of prósentusamsetning:** `Mólmassi efnisins er 17,03 g/mól. Deildu massa
hvers frumefnis með honum og margfaldaðu með 100.`
- [ ] **Beita's opening page:** `Sameindaformúlan er reynsluformúlan margfölduð með heilli tölu,
n.` and, about combustion analysis, `Eftir það er leiðin sama taflan og í Æfa: mól, hlutfall,
lágstafur.` The other sentences on it were in the game already.
- [ ] **Beita, an n that is not a whole number:** `n er alltaf heil tala. Deildu mælda mólmassanum
með massa reynsluformúlunnar.`
- [ ] **Headings:** `Massi er ekki fjöldi` (Kanna), `Fjórar súlur` (Skilja), `Frá reynslu að
sameind` and `Brunaefnagreining` (Beita). Each was the second half of a longer heading.

_Rulings_

- [x] **Three blocks left the menu**, which in the standard holds one sentence and the cards: the
      overview paragraph, the "Þú lærir" list and the "Lykilskref" box. The box's `n = mólmassi /
massi reynsluformúlu` is on Beita's opening page; its `mól = massi / mólmassi` line is said in
      words in Skilja. Say if any of it should come back, and where.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A column that must be right prints its values after a second wrong try**, and the compound
      is then not counted. The standard's rule for a step that must be right is that its answer is
      not printed; a typed number cannot be found by trying, so the standard now names this
      exception.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **`Beint í reynsluformúluna` skips three compounds, and the result is still out of 13.** Say
      if a run that skipped them should read out of 10.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Skilja has no `Fyrri súla`.** The line about each opened column stays beside the table.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Beita opens on its teaching page every time**, since it can be opened before Skilja. Say if
      a student who has finished Æfa should go straight to the problems.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

_Hand checks_

- [ ] On a phone: fill one table in Æfa with a wrong column on the way, and answer one Beita
      problem wrong twice. In the browser checks every verdict and its buttons were on screen at
      360 by 640 and 390 by 664.
- [ ] On a school laptop (1366 by 768): the same, with nothing scrolled.
- [ ] With a screen reader: after `Athuga` focus is on the verdict (`Niðurstaða`), after
      `Reyna aftur` in the first wrong field, and after a right column on the line that names it.

**Útfellingarhvörf**

_Wording to read_

- [ ] **Æfa, a wrong first try**, which says which of the two answers to look at again:
      `Fyrra svarið er rétt, en það er önnur regla sem ræður því.`, `Reglan er rétt valin, en fyrra
svarið ekki. Lestu hana aftur með undantekningunum:` with the rule after it, and `Hvorugt
svarið er rétt. Finndu fyrst regluna sem nefnir jónirnar í efninu.`
- [ ] **Æfa, a right second try that is not counted** (PR 298), printed over the reason:
      `Fyrri spurningin hefur aðeins tvo kosti, svo önnur tilraun við hana telst ekki með.`
- [ ] **Beita's opening page:** the heading `Spáðu fyrir um hvarfið`. The text under it is new since
      the clarity review (C84): the three questions of a scenario, each with the way to its answer.
- [ ] **Beita, the reason at a step that has to be right:** `Það myndast botnfall hér: annað efnanna
sem jónirnar geta myndað er torleyst.` and `KNO₃ er auðleyst.` with the rule after it.
- [ ] **`auðleyst` and `torleyst` where the games said `leysanlegt` and `óleysanlegt`** (Siggi,
      2026-12-24: "Auðleyst is the official translation of soluble, and torleyst is the official
      translation of insoluble"; PR #289). Swept in Útfellingarhvörf, Lausnir's Stig 0 and
      Leysnijafnvægi, with the phone paths, a platform row in `governed-terms.test.ts` and a row in
      CLAUDE.md's table. Æfa's two options are `Auðleyst` and `Torleyst`, and a rule reads `Öll
nítröt (NO₃⁻) eru auðleyst.` or `Hýdroxíð (OH⁻) eru torleyst.` Every sentence took the new
      word in the old one's form except three, which are to read. Leysnijafnvægi's Kanna said the
      Year 1 word was not quite true, which the new word no longer allows, and since the clarity review (C84) reads `Torleyst salt leysist líka, bara mjög lítið.`
      Its note on a silver salt, `Langauðleystasta …`, went in the same review. Útfellingarhvörf's
      scenario with no reaction said `fjórar jónir sem allar eru á auðleystu hliðinni`, reworded
      in the clarity review (C84). The
      boxes of C33, C44, C45, C54 and C55 that quote the old words are their threads' to bring up
      to date.
- [ ] **Beita, a wrong first equation:** `Þú valdir meðjón. Jón sem er eins fyrir og eftir hvarfið á
ekki heima í nettójónajöfnunni.`, `Það vantar jón. Botnfallið PbI₂ er úr katjón og anjón, og
báðar þurfa að vera í jöfnunni.` and `Jónirnar eru réttar en stuðlarnir ekki. Formúla
botnfallsins, PbI₂, segir hve margar jónir af hvorri gerð þarf.`
- [ ] **Beita, what the steps behind settled**, printed over the next question: `✓ Botnfall
myndast.` and `✓ PbI₂ fellur út.` After a second wrong equation: `Rétt jafna:` with the
      equation.
- [ ] **Hvers konar hvarf?, after a second wrong try:** `Rétt svar: Útfellingarhvarf.` with the
      reason after it.
- [ ] **Headings:** `Helltu saman og sjáðu` (Kanna), `Þrjár jöfnur, ein saga` (Skilja),
      `Blý(II)nítrat og kalíumjoðíð` (Nærmynd). Each was the second half of a longer heading.

_Rulings_

- [x] **Three blocks left the menu:** the overview paragraph, the "Þú lærir" list and the
      "Lykilskref" box. The box went to Beita's opening page, where the scenario's three questions
      stand since 2026-12-26 (C84). Say if the other two should come
      back, and where.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **In Beita the two questions with two options have to be right before the next opens.**
      Before, a wrong answer at any of the three steps ended the scenario with the answer printed.
      Answered wrong, the student is told why, `Reyna aftur` opens the question again, and the
      scenario is then not counted, since the second try at two options cannot be wrong. Where no
      precipitate forms the first question is the whole scenario, so it has one try and the reason
      comes with the verdict. The standard now says this for any step with two options.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **In Æfa the first question, with two options, has one try:** Siggi, decision card,
      2026-12-24 (PR 298). A right second try used to count also when only that answer was
      wrong, though it could only be flipped. Now a compound whose first try had that answer wrong
      is not counted. `Reyna aftur` still stands, as at a two-option step in Beita: the student
      sets the answer right, and the verdict of a right second try says it is not counted. The
      first wrong verdict is as it was and says nothing of the count. A first try with the first
      answer right and the rule wrong is unchanged: its second try counts.
- [x] **In Æfa a first try with both answers wrong is not counted either** (PR 298). The card
      named the case where only the first answer was wrong. This follows from the same rule:
      otherwise a compound would stay countable by picking a wrong rule too. Say if a second try
      after both were wrong should count. Stands as built (Siggi, decision card, 2026-12-25).

_Hand checks_

- [ ] On a phone: one compound in Æfa answered wrong and tried again, and one Beita scenario with
      each step wrong once. In the browser checks every verdict and its buttons were on screen at
      360 by 640 and 390 by 664. On the smallest phone (375 by 548) `Athuga` is 12 px under the
      fold on the one scenario whose equation takes five ions, Ca₃(PO₄)₂.
- [ ] On a school laptop (1366 by 768): Kanna, Æfa, Beita and Hvers konar hvarf? with nothing
      scrolled. **Nærmynd fits there too since PR 298** (below): each of its five scenes whole
      in the window, with `Áfram` in one place from the first scene to the last.
- [x] **Nærmynd on a laptop is one grid that fits the window** (PR 298), after Siggi's report
      of 2026-12-24 that pH Títrun's needed scrolling and jumped on `Áfram`; this one did the same
      (`Áfram` 199 px under the fold in scene 1, a jump of 211 px, 60 px under in scene 3, at 1366
      by 657). The layout is the one the Year 3 thread gave its six: the beaker on the left with
      the amounts open under it, the title, equations, slider, text and step row on the right, the
      row at the foot of its column. Each step puts the top of the grid back under the top of the
      window. Measured at 1024 by 600, 1280 by 593, 1366 by 560, 1366 by 657, 1440 by 789 and
      1920 by 950, in both fonts: `Áfram` on screen in every scene and the page does not move
      between scenes. A phone and a window under 1024 px wide are pixel for pixel as they were.
      `e2e/naermynd-laptop.spec.ts`, the Year 3 thread's check, holds both Year 1 games at
      1366 by 657 and 1280 by 593. Three things to accept or change. (a) The table of amounts
      is the key: each particle's row carries its mark, and the separate list of marks is not
      drawn on a laptop. (b) The section bar, the heading `Blý(II)nítrat og kalíumjoðíð` and the
      numbered step chips are over the grid, so they are one scroll up while a scene shows.
      (c) The beaker is drawn 321 px tall at 1366 by 768, where it was 344, and 257 px in a
      window 593 px tall, to leave room for the table.
      All three stand as built (Siggi, decision card, 2026-12-25).
- [ ] With a screen reader: in Beita, after `Athuga` on a question that has to be right, focus is
      on the verdict, and after `Reyna aftur` on the options.

**Lausnir**

_Wording to read_

- [ ] **Stig 0, the question over the three choices:** `Hvers konar efni er þetta í vatni?`
- [ ] **Stig 0, a wrong first try**, which says what the chosen class means and asks:
      `Veikur rafkleyfi: Klofnar aðeins að hluta í jónir. Jónirnar eru fáar, svo lausnin leiðir
rafstraum illa. Á það við hér?` The description is the one on the teaching page. After a second wrong try: `Rétt svar:
Sterkur rafkleyfi.` with the reason after it.
- [ ] **Stig 0's result screen:** `Nú veistu hvað verður um efnið þegar það leysist. Næst er spurt
hversu mikið af því er í lausninni. Það er styrkur, og um hann snýst Stig 1.`
- [x] **Stig 1, the table that answers a prediction** is a row of beakers since 2026-12-26 (C84),
      named `Fyrir`, `Tvöfalt rúmmál`, `10 fleiri eindir` and `Hálft rúmmál`.
- [ ] **Stig 2, after a second wrong try:** the reason for the option chosen, then `Rétt svar:`
      with the right option and its reason. The 48 reasons lost their opening `Rétt!` and `Nei -`,
      which repeated the verdict over them, and were reworded in the clarity review (C84).
- [ ] **Stig 3:** the hints are headed `Vísbending 1:` to `3:` (they were `Ábending`), and the slip
      for a missed step from mL to L reads `Athugaðu hvort þú breyttir mL í L` without `Ekki rétt.`
      before it.
- [ ] **Stig 3, the lines of PR 298:** the buttons for the second and the third hint, `Sýna
útreikninginn (svarið telst þá ekki með)` (as Siggi read it on 2026-12-24) and `Sýna svarið
(svarið telst þá ekki með)`, which are the shared button's words in every game; and, for an
      answer 20 to 50 % off (on every problem since PR 317), `Talsvert frá. Athugaðu einingarnar og
hvort réttar tölur fóru í formúluna`.
- [ ] **Stig 3, a right answer after the second or third hint** (PR 281), printed over the reason:
      `Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.` and `Síðasta vísbendingin gaf
svarið, svo svarið telst ekki með.` The Year 2 games use the same two sentences.
- [x] **Kanna leysni's card and page** (PR 281) are reworded in the clarity review; read them in C84.

_Rulings_

- [x] **Four blocks left the menu:** the "how it works" box, the progress tile, the list of
      formulas and the "Til hamingju" screen after the last level. The formulas are on Stig 3's
      card. Say if any of it should come back, and where.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Nærmynd is a menu card**, as in the other games. It was a button on Stig 0's teaching page.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 0 is choose, then `Athuga`, with a second try.** It was one tap and one try.
      The rules on tries stay as built: Siggi, decision card, 2026-12-23. The tap that picks before
      `Athuga`: accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's prediction is not a gate and is never counted.** Before, it had to be right before
      the beaker opened. It is answered on the challenge's own numbers, in a table.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1 asks the same prediction before each of its three dilution challenges** (and one
      other twice). It did before. Say if a prediction should be asked once for each kind.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's beaker has no `Reyna aftur`.** A beaker that misses is told which way it is off
      and stays live under `Athuga`; only the right concentration goes on. The level therefore ends
      `Lokið` and has no count.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's readout still turns yellow and green before `Athuga`**, where the standard keeps
      green and red for the verdict. It is left as the level's instrument, as Stilla efnajöfnur's
      atom counter is. Say if it should be plain until `Athuga`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1 lost three things:** the chips of related concepts and the "next steps" lines under
      a right beaker, and the numbered dots that jumped between challenges.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2 gives a second try**, and the "after" picture, the key idea and the summary wait
      until the answer is right or has been given. The summary's "after" box is blue, not green,
      and its particles are `eindir`, as in Stig 1 (it said `agnir`).
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **`Kanna leysni` has a menu card of its own:** Siggi, decision card, 2026-12-24 (PR 281). It
      was a grey button under Stig 2's card. The amber card stands in front of Stig 2, the level it
      sat under, opens a page with the curve, and shows `Lokið` once the page is finished. It is
      never counted.
- [x] **Kanna leysni ends on `Byrja`, which opens Stig 2** (PR 281), as a teaching page with
      practice after it does. The button comes once the slider has been moved; going back to the
      menu before that leaves the card undone. After Stig 1 the menu's focus goes to this card, and
      to Stig 2 once it is done.
      Stands as built: Siggi, decision card, 2026-12-24 (parts A and C).
- [x] **The grey `Kanna leysni` button stays inside Stig 2** (PR 281), since three of its hints send
      the student to the curve (`skoðaðu leysniferilinn`). It opens the same explorer in a dialog,
      and the temperature and the substances picked are kept while the level is open.
      Stands as built: Siggi, decision card, 2026-12-24 (parts A and C).
- [x] **Stig 3: a right answer after the second or third hint is not counted** (PR 281), under the
      rule of 2026-12-23 (Siggi, decision card). The card named three levels that change; this is a
      fourth, found when the Year 1 levels were held to the rule. The second hint prints the
      calculation with the numbers in and the third the answer, and both used to count. The first
      hint stays free.
      **The button warns first since PR 298** (Siggi, decision card, 2026-12-24: "A hint warns
      before it costs the count"). The first hint's button reads `Vísbending`; the next two say
      what opens and that the answer will not count, on the shared `HintButton costs`, the same
      words as in Lewis-formúlur and Gaslögmál. Once a costly hint is open the item is uncounted
      already, yet the third button warns too, since it opens the answer itself.
- [x] **Stig 3 gives a second try.** A first wrong answer names the slip and keeps the answer back;
      the answer and the worked solution come with a right answer or a second wrong one.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 3's slip for an answer 20 to 50 % off asked about mL and L on problems that have no mL
      in them.** Siggi, decision card, 2026-12-24 (PR 298): the question shows only where the
      problem states a volume in mL (dilution, mixing, mass from molarity, molarity from mass).
      On the other four kinds the fallback is a general line, listed under wording. Each problem's
      own slips (`wrongRoutes`) are still named first.
- [x] **The mL and L question still stands on dilution and mixing problems** (PR 298), which
      state mL as the ruling's words have it, though no conversion is needed in them: the mL
      cancel. A missed mL to L step also puts an answer off by a factor of 1000, never by 20 to
      50 %, on any problem. Say if the general line should stand on every problem instead.
      **It does since PR 317 (Siggi, decision card, 2026-12-25):** an answer 20 to 50 % off gets
      `Talsvert frá. …` whatever the problem states.
- [ ] **The mL and L question is asked of a missed step instead** (PR 317), which the card did not
      ask about. An answer that is 1000 times too low (molarity from mass) or too high (mass from
      molarity) now reads `Athugaðu hvort þú breyttir mL í L`. It read
      `Mjög langt frá! Athugaðu hvort þú valdir rétta formúlu`, though the formula was right.
      Dilution and mixing have no such step and never ask. Say if the question should go altogether.
- [x] **Stig 3 no longer puts the cursor in the answer field** when the level opens or after
      `Næsta`: focus is on the heading or the problem, as in the other games.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

_Hand checks_

- [ ] On a phone: one solute in Stig 0 answered wrong and tried again, one beaker in Stig 1 missed
      and then set right, one scenario in Stig 2 and one problem in Stig 3 answered wrong twice. In
      the browser checks every verdict and its buttons were on screen at 360 by 640, 390 by 664 and
      375 by 548. In Stig 1 and Stig 2 `Athuga` is one scroll under the picture when an item opens,
      as before.
- [ ] On a school laptop (1366 by 768): the four levels with nothing scrolled before the answer is
      known. Under a tall picture in Stig 2 the page moves by up to 61 px to show the verdict; the
      key idea, the summary and Stig 3's worked solution are read by scrolling. **Nærmynd fits
      there too since PR 298** (below): each of its four scenes whole in the window, with
      `Áfram` in one place.
- [x] **Nærmynd on a laptop is one grid that fits the window** (PR 298), as Útfellingarhvörf's
      above and for the same report (`Áfram` 123 px under the fold in scene 1, a jump of 163 px,
      up to 125 px under in scenes 3 and 4, at 1366 by 657). Scenes 1 to 3: the beaker on the left
      with its key, its amounts and the note on the exaggerated pair under it, the title, equation,
      text and step row on the right. Measured at the same six sizes in both fonts, and a phone
      and a narrow window are pixel for pixel as they were. Two things to accept or change.
      (a) The last scene keeps its three beakers side by side at the full width, 217 to 262 px
      tall, with the text under them on the left and the amounts and the step row on the right;
      beside the text they would be 150 px wide. (b) The section bar, the heading `Jónir í lausn`
      and the step chips are over the grid, one scroll up while a scene shows. Both stand as built
      (Siggi, decision card, 2026-12-25).
- [ ] With a screen reader: in Stig 1, after `Athuga` on a beaker that misses, focus is on the
      verdict and the slider can be reached again; `Kanna leysni` opens a dialog and `Loka` returns
      focus to the button.

**Einingagreining**

_Wording to read_

- [ ] **Stig 0, a wrong first count:** `Hér reynir á reglu 3: …` with the rule's own title. After a
      second wrong try: `Rétt svar: 4.` and the item's own reason.
- [ ] **Stig 0, a wrong first try at an arithmetic item:** `Í margföldun og deilingu ræður sú mæling
sem hefur fæsta markverða stafi. Teldu þá í hvorri tölu.` and `Í samlagningu og frádrætti ræður
sú tala sem hefur fæsta aukastafi. Teldu aukastafina í hvorri tölu.` Item a3, whose factor is
      exact, has its own: `Aðeins mælingar takmarka svarið. Hvor talan hér er mæling og hvor er
skilgreining?`
- [ ] **Stig 0's result screen** carries the sentence the level closed with before, `Þú kannt nú
regluna sem Stig 3 dæmir þig á. Mundu tvennt: …`, with `Mundu` where it said `Munaðu`.
- [ ] **Stig 1's teaching page:** `Þú getur alltaf beðið um vísbendingu. Hún birtist líka sjálf ef
þú reynir nokkrum sinnum.` Its result screen: `Þú kláraðir allar 6 áskoranirnar. Þetta lærðir
þú:` with the four lines the level closed with, and `Næsta skref: Stig 2. Þar byggir þú keðjur
úr umreikningsstuðlum.`
- [ ] **Stig 1's fraction challenge:** the button that clears the fraction says `Hreinsa`. It said
      `Byrja upp á nýtt`, which the standard keeps for nothing.
- [ ] **Stig 2, the right chain with a wrong number:** `Keðjan er rétt en lokagildið ekki. Reiknaðu
það aftur.` After a second wrong try: `Rétt svar: 500 mg × (1 g / 1000 mg) = 0,5 g.`
- [ ] **Stig 3's teaching page:** `Veldu leiðina með fæstum stuðlum. Allar réttar leiðir gefa sama
svar, en í styttri leið er færra sem getur farið úrskeiðis.` It said that shorter routes give
      more precise results, which the level's own solutions contradict.
- [ ] **Stig 3, the explanation box** (PR 281). Under it: `Þú mátt sleppa þessu. Enginn metur
textann, en á eftir sérðu lausnina til samanburðar.` (VSEPR-rúmfræði's Stig 2 says `dæmi um
útskýringu` where this says `lausnina`, since this level shows a worked solution.) On the
      teaching page: `Þú getur alltaf beðið um vísbendingu án þess að það hafi áhrif á einkunn. Þú
mátt líka skrifa stutta útskýringu við hvert dæmi til að æfa þig í að orða aðferðina. Enginn
metur hana, og á eftir sérðu lausnina til samanburðar.`
- [ ] **Stig 3, one hint reworded** (PR 281), since it printed the division the item asks for (`10
km ÷ 50 mín`): `Hraði er vegalengd deilt með tíma. Finndu fyrst hraðann í km/mín og breyttu
svo mínútunum í klukkustundir.`
- [ ] **Stig 3, a wrong first try at a number:** `Tölustafirnir eru réttir en talan er ekki af réttri
stærð. Athugaðu hvort hver stuðull snýr rétt.` where the answer is off by a power of ten,
      `Hér á svarið að vera heil tala.` where a whole number is asked, and otherwise `Farðu aftur
yfir útreikninginn: hvaða einingar styttast út og hvaða eining verður eftir?`
- [ ] **Stig 3, an efficiency item:** `Leiðin er sú stysta.` with `Reiknaðu lokagildið aftur.`;
      `Gildið er rétt, en önnur leið notar færri stuðla.` with `Teldu stuðlana í hverri leið.`;
      `Önnur leið notar færri stuðla, og lokagildið er ekki rétt.` with `Teldu stuðlana og reiknaðu
aftur.`
- [ ] **Stig 3, a reverse item:** right, `Þessi leið gefur lokagildið.`; wrong, `Með þeirri leið
verður talan …, en nemandinn endaði með …` with the number the chosen route gives and the
      number the item states, and then `Rétt svar: …`
- [ ] **Hittni og nákvæmni, a wrong first try** (PR 298), the same line whatever was picked:
      `Hittni er hversu nálægt mælingarnar eru réttu gildi. Nákvæmni er hversu nálægt þær eru hver
annarri. Skoðaðu hvort tveggja aftur.` The two definitions are the words of the box above
      the item.

_Rulings_

- [x] **Stig 3's written explanation is optional:** Siggi, decision card, 2026-12-24 (PR 281). It
      had to be filled before `Athuga`, and nothing read it. The box stays, `Athuga` needs only the
      answer, and nothing is counted.
- [x] **Enter in Stig 3's answer field checks the answer** (PR 281), as in every other typed level.
      It moved to the explanation box while that was required. A student who wants to write clicks
      the box, or presses Tab, before Enter.
      Stands as built: Siggi, decision card, 2026-12-24 (parts A and C).
- [x] **The worked solution is the model to compare with** (PR 281); no explanation in sentences was
      written for each item. Every kind of item now shows a solution after the last verdict: a
      reverse item had none and prints the factors of the route that works, under `Rétt aðferð
(stuðlaleiðin):`.
      Stands as built: Siggi, decision card, 2026-12-24 (parts A and C).
- [x] **A Stig 3 efficiency item counts only with the shortest path chosen and the right number.**
      Before, the number carried most of the item's score and the path a tenth. This is the one
      change to what counts as right.
      Stands as built: Siggi, decision card, 2026-12-24 (parts A and C).
- [x] **Stig 3's composite score and its mastery line are gone**, as the standard has one result,
      `N af M rétt`. Stig 2's 80 % mastery sentence went the same way.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A Stig 3 reverse item has one try**, since it chooses between two routes.
      The rules on tries stay as built: Siggi, decision card, 2026-12-23.
- [x] **Stig 0 is one counted run of 16 with a second try.** It was three parts, a `Svara` button
      and one try, and ended `Stigi 0 lokið`.
      The long runs stay as built: Siggi, decision card, 2026-12-24.
- [x] **Stig 2 gives a second try**, and the chain stays on screen, locked, under the verdict. The
      chips of related concepts and the "next steps" lines under a right answer are gone.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Hitastig has no third try.** It let a student go on trying after the answer was shown,
      uncounted.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Hittni og nákvæmni's first wrong verdict no longer names the half that was misjudged.**
      Siggi, decision card, 2026-12-24 (PR 298): it says what the two words mean and to look at
      both again, the same line whatever was picked (listed under wording). The box had asked:
      The rule of 2026-12-23 lets a first verdict show what is wrong with the student's own answer.
      With four options, naming the half that was misjudged leaves one. Say if it should say less.
- [x] **Every counted card keeps the best run**, Mælitilraunin's included; the two practices showed
      the latest.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The site header is on the menu only**, so a section has no language switcher. Every level
      was hardcoded Icelandic already.
      Siggi, decision card, 2026-12-24 (PR 285): the game is in Icelandic only, and the switcher and
      the English and Polish text are gone. The menu has no switcher either now.
- [x] **The game keeps its own colours for a fraction**, blue over green, in the factor blocks and
      the unit view, and Stig 1's challenge views keep theirs. The standard keeps green for a
      verdict. Say if they should be recoloured.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

_Hand checks_

- [ ] On a phone: one item of each level answered wrong and tried again, and Stig 2's chain built
      by tapping. In the browser checks every verdict and its buttons were on screen at 360 by 640,
      390 by 664 and 375 by 548. `Athuga` is up to two scrolls under the item in Stig 2, as before,
      and one in Stig 3, where it was two.
- [ ] On a school laptop (1366 by 768): every item of every section fits before it is answered.
      After `Athuga` the page moves by up to about 115 px in Stig 2 and Stig 3 to show the verdict
      under the item; Stig 3's worked solution is read by scrolling.
- [ ] With a screen reader: Stig 2's chain in the list of buttons, and a Stig 3 efficiency item,
      whose paths are a group of radio buttons.

**Lotukerfið**

_Wording to read_

- [ ] **Under a question answered on the table:** `Veldu reit í lotukerfinu hér fyrir neðan.` It
      was `Smelltu á rétt frumefni í lotukerfinu`; a tap now picks a cell and `Athuga` checks it.
- [ ] **Stig 1, a wrong first try**, which names the pick and not the answer: `Þú valdir kalíum (K).
Leitaðu að tákninu Na í lotukerfinu.`, `Þú valdir kalíum (K), sem er í lotu 4, flokki 1.` and,
      where the question asks for a name, `Kalíum hefur táknið K.` After a second wrong try:
      `Rétt svar: natríum (Na), í lotu 3, flokki 1.`
- [ ] **Stig 2, a wrong first try**, one reason for each kind of question: reworded in the clarity
      review, so read them in C84.
- [ ] **Stig 3, a wrong first try:** `Þú valdir argon (Ar), sem hefur sætistöluna 18. Sætistalan,
fjöldi róteinda, ræður hvaða frumefni þetta er.` and, for a count that is not whole, `Agnir eru
taldar í heilum tölum.`
- [ ] **Stig 3, four reasons that printed the sum** (`63 − 29`) and now say it in words, since a
      second try follows: `Róteindir eru taldar með sætistölunni, ekki massatölunni (63).
Massatalan telur róteindir og nifteindir saman.`, `Þú gafst upp fjölda róteinda. Sætistalan
telur róteindirnar; nifteindirnar eru það sem eftir stendur af massatölunni þegar þær eru
dregnar frá.`, `Massatalan (63) telur róteindir og nifteindir saman. Til að fá nifteindirnar
einar þarf að draga sætistöluna frá.` and `Hér er lagt saman þar sem á að draga frá. Massatalan
inniheldur róteindirnar nú þegar, svo sætistalan er dregin frá henni.`
- [ ] **Stig 3, text that is not a number:** `Þetta er ekki tala. Skrifaðu svarið með tölustöfum,
til dæmis 12,01.`
- [ ] **The line that says what the table hides** (reworded in C84):
      `Meðalatómmassinn er falinn þar til svarið er komið fram. Notaðu regluna um sætistöluna.`,
      `Litirnir eru faldir þar til svarið er komið fram. Notaðu sæti frumefnisins í töflunni.` and, in Stig 3,
      `Meðalatómmassinn er falinn þar til svarið er komið fram. Reiknaðu hann út frá samsætunum.` They said `þangað til þú hefur svarað`, which a
      first wrong try would make untrue.

_Rulings_

- [x] **A tap picks and `Athuga` checks**, in all three levels. Before, a tap on a cell or an
      option was the answer, so a slip of the finger on a 46 px cell was a wrong answer.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Every question has a second try, except Stig 2's trend questions**, which have two options.
      Before, each question was answered once. Under a first wrong try the table stays as it was:
      the colours or masses a question hides stay hidden, and the answer's cell is not marked.
      The rules on tries stay as built: Siggi, decision card, 2026-12-23.
- [x] **No cell or option turns green or red.** The pick has an orange ring; once the answer is out
      its cell has a blue ring. Before, the right cell turned green and a wrong pick red.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's element card is printed only in one column** (a phone held upright, a tablet). On
      a laptop the answer is ringed in the table beside the verdict, with its number and mass in
      the cell; the card would push `Næsta` off a 1366 by 768 screen. Its sentence about the
      category is then not shown there. Say if it should be.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's hints are as they were:** the period where the question asks for a place, and the
      first letter of the name in the other two. With a second try that is close to the answer. Say
      if they should say less.
      They stay: Siggi, decision card, 2026-12-23 (the rule on hints and first verdicts, where these
      were named as staying).
- [x] **Stig 1's reason for a pick next to the answer says so** (`Þú lentir á næsta frumefni við
hliðina.`), which leaves little to find on the second try. It fires only across the end of a
      period (neon picked for natríum).
      Within the rule of 2026-12-23 (Siggi, decision card): a first verdict may show what is wrong
      with the student's own answer and never the answer itself. The sentence is still to read.
- [x] **An opened hint stays on screen until the question is left**, under the verdict too. It used
      to go at the answer, which moved everything under it.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The menu lost its tag chips and the "Námsleið" box** under the cards; the standard's menu is
      one sentence and the cards. The Námsleiðin line and the chapter line are unchanged.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A phone on its side gets the table beside the question** only when it is narrower than
      768 px; a wider one held sideways keeps one column, where the table's columns share the
      width.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

_Hand checks_

- [ ] On a phone: one question of each level answered wrong and tried again. In the browser checks
      every verdict and its buttons were on screen at 360 by 640 and 375 by 548, and a Stig 1
      question fits whole at 360 by 640. On the smallest phone (375 by 548) `Athuga` is under the
      fold when a table question opens, by about 25 px, or about 110 px on a level's first
      question, and comes on screen with the pick. A Stig 2 question opens with its options one
      scroll under the table, as before.
- [ ] On a phone held on its side: the question and `Athuga` are beside the table. A verdict longer
      than the screen is read from its top and `Næsta` is one scroll under it.
- [ ] On a school laptop (1366 by 768): Stig 1 fits in every state, and so does every question of
      Stig 2 and Stig 3 before it is answered. Their longest verdicts (an average mass, a second
      wrong answer with its worked reason) are taller than the window: the page moves by up to
      about 160 px to `Næsta`, the table stays beside it, and the question goes off the top. At
      1440 by 900 everything fits.
- [ ] With a screen reader: a cell reads as a toggle button (`Kolefni (C), sætistala 6`, pressed
      once picked); after `Athuga` focus is on the verdict (`Niðurstaða`), after `Reyna aftur` on
      the table or the options, and in Stig 3 in the answer field.

**Nafnakerfið**

_Wording to read_

- [ ] **Stig 1, the reason under a wrong first try**, one for each wrong option of the ten rule
      questions (thirty sentences in `src/data/rules.ts`). They say what is wrong with the option
      picked and not which option is right: `Klórat er fjölatóma jón, klór með súrefni (ClO₃⁻). Hér
er spurt um klór einan.`, `Grísk forskeyti eru notuð í sameindaefnum. Þetta er málmur og
málmleysingi.`, `Rómversk tala er aðeins höfð með málmum sem geta haft fleiri en eina hleðslu.
Magnesíum hefur alltaf sömu hleðslu.` After a second wrong try: `Rétt svar: -íð (klóríð).` and
      one sentence on why, reworded in C84.
- [ ] **Stig 2, a wrong type**, a question about the type picked, in place of the answer:
      `Einfalt jónaefni er úr málmi sem hefur alltaf sömu hleðslu og einum málmleysingja. Á það við
hér?`, `Þá þarf málmurinn að geta haft fleiri en eina hleðslu, eins og járn, kopar, tin og
blý. Á það við hér?`, `Þá þarf að vera hópur atóma í formúlunni sem myndar eina jón, eins og
SO₄, NO₃, CO₃ eða OH. Á það við hér?` and `Sameindaefni eru eingöngu úr málmleysingjum. Á það
við hér?` Under a compound whose type took more than two tries: `Efnið telst ekki með: tegundin
kom ekki í tveimur tilraunum.`
- [ ] **Stig 2, a wrong name on the first try** (`src/utils/nameSlips.ts`, thirteen sentences), the
      first thing wrong with what was typed: `Það vantar hleðslu málmsins: rómverska tölu í sviga
strax á eftir nafni hans.`, `Rómverska talan passar ekki við hleðslu málmsins. Leggðu saman
hleðslur anjónanna: heildin á að vera núll.`, `Fyrra frumefnið er aðeins eitt atóm, svo það
fær ekkert forskeyti.`, `Málmurinn er rétt nefndur og endingin -íð líka. Líttu aftur á hvaða
málmleysingi er í formúlunni.`, `Næstum því: einn stafur passar ekki. Farðu yfir
stafsetninguna.` After a second wrong try: `Rétt nafn: Kalíumbrómíð.` and the sentence that
      builds it. A right name typed without its Icelandic letters: `Skrifaðu það samt með íslensku
stöfunum: Kalíumbrómíð.`
- [ ] **Stig 3, a wrong name on the first try** (`src/utils/builderSlips.ts`, about twenty
      sentences): `Partarnir eru réttir en röðin ekki. Frumefnin standa í sömu röð og í formúlunni
og hvert forskeyti beint fyrir framan frumefnið sem það telur.`, `Þessi málmur getur haft
fleiri en eina hleðslu. Þá þarf rómverska tölu í sviga beint á eftir nafni hans.`, `Grísk
forskeyti eru ekki notuð um jónaefni. Fjöldi jónanna ræðst af hleðslum þeirra og kemur ekki
fram í nafninu.`, `Mónó- er sleppt fyrir framan fyrra frumefnið.`, `Þetta er hýdrat: á eftir
nafni efnisins kemur sérstakt orð sem segir hve margar vatnssameindir fylgja.`, `Nafn sýru er
stofn og sýruending. Tvíundarsýra (vetni og eitt frumefni) er vetnis- + anjónin + sýra. Oxósýra
tekur stofn anjónarinnar: -at verður -sýra og -ít verður -sýrlingur.` The prompt is now
      `Hvað heitir efnið?`.
- [ ] **Frá nafni til formúlu, a wrong first try:** `Katjónin sem þú valdir passar ekki við nafnið.
Fyrri hluti þess, „Litíum“, segir hver hún er.`, the same for the anion (`Seinni hluti þess`),
      `Hleðslurnar eru samtals +2, en jónaefni er óhlaðið. Breyttu fjöldanum svo þær núllist.` and
      `Hleðslurnar núllast, en formúla jónaefnis notar lægstu heilu tölurnar sem gera það.` The
      prompt is `Hver er formúlan?`, and the count buttons read `Færri Li⁺` and `Fleiri Li⁺`
      (`Færri katjónir` before an ion is picked).
- [x] **One misconception reworded:** all four were reworded in the clarity review; read them in C84.

_Rulings_

- [x] **Stig 1 is one counted run of eighteen:** the eight elements (metal or non-metal) and the
      ten rule questions. The elements were a warm-up before a quiz of ten. Say if they should not
      be counted; the result would then be `N af 10 rétt` again.
      The long runs stay as built: Siggi, decision card, 2026-12-24. The eight elements stay
      counted.
- [x] **A tap picks and `Athuga` checks, with a second try**, in Stig 1 and Stig 2. Before, a tap
      on an option was the answer. An element has two options, so it has one try.
      The rules on tries stay as built: Siggi, decision card, 2026-12-23. The tap that picks before
      `Athuga`: accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2's type is asked until it is right**, and a compound counts only when the type came
      within two tries and the name before it was printed. Before, a wrong type showed the right
      one and the game went on by itself after 1,5 s.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2 moves on with `Áfram`**, after the type and after the worked step, which ended in
      `Ég skil - skrifa nafnið`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The name field in Stig 2 no longer takes focus when its step opens**, so a phone's keyboard
      does not cover the formula and the type. Focus goes to the top of the step.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 3 keeps the parts picked through `Reyna aftur`** and no longer prints the name at the
      first wrong check. `Hreinsa` returns the parts to the tray as they were dealt; it used to
      deal a new tray, which showed which parts were only there to mislead.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Frá nafni til formúlu no longer prints the formula or the ion at the first wrong check.**
      The ions and counts set stay for the second try.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **No option turns green or red** in any section. The pick has an orange outline; the verdict
      panel alone says right or wrong, and on a phone only the option picked stays under it.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The menu lost its "Framvinda" box**; each card shows its own best run. A Stig 1 result saved
      as `N af 10` stays on its card until the level is played again.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The buttons and verdict words are Icelandic in every language** the game's switcher offers
      (`Athuga`, `Næsta`, `Rétt!`), as in the other aligned games that keep a switcher.
      Siggi, decision card, 2026-12-24 (PR 285): the game is in Icelandic only, and the switcher and
      the English and Polish text are gone.
- [x] **`hópur` or `flokkur` for a group of the periodic table?** `flokkur`, the book's word:
      Siggi, 2026-12-23 (PR 274). The hints, the `Mundu:` card, one rule's description and one wrong
      option with its reason now say it: `Í flokki 1 (alkalímálmar)`, `(flokkar 1–12, nema vetni)`,
      `Járn er í flokki 2`. A group's number is the book's `flokksnúmer` (four times in its
      passages on ion charges): `Járn er hliðarmálmur í flokki 8, og flokksnúmer er ekki í nöfnum
efna.` `hópur` stays for a group of atoms that makes a polyatomic ion. The same card ruled a
      hydrocarbon `vetniskolefni`, so methane's line is `Einfaldasta vetniskolefnið`.
      `icelandic-text.test.ts` in the game holds both.

_Hand checks_

- [ ] On a phone: one item of each section answered wrong and tried again. In the browser checks
      every question, verdict and button was on screen without scrolling at 360 by 640, and at 375
      by 548 too. The one screen that scrolls on the smaller phone is Stig 2's worked step for a
      molecular compound, which prints the table of Greek prefixes: `Áfram` is one scroll down.
- [ ] On a phone held on its side: after `Athuga` the verdict and its buttons are on screen in
      every section. Before it, `Athuga` is a short scroll (30 to 100 px) under the options in
      Stig 2's type step, under the tray in Stig 3 and under the counts in Frá nafni til formúlu.
- [ ] On a school laptop (1366 by 768) and at 1440 by 900: every section fits in every state, with
      the options beside the question.
- [ ] With a screen reader: the options read as a group of radio buttons named by the question;
      after `Athuga` focus is on the verdict (`Niðurstaða`); after `Reyna aftur` on the options, the
      name field, or the name being built. In Stig 3 a part pressed in the tray hands focus to the
      next part, and the last one to the name being built.

**Mólhugtakið**

The three levels, Stig 1 to 3. Kanna is C36.

_Wording to read_

- [ ] **Stig 1, a wrong first try**, worked out from the number given (`src/utils/slips.ts`). A
      formula read wrongly: `Þú virðist hafa sleppt kristalvatninu. Punkturinn í formúlunni þýðir
að vatnið telst með.`, `Þú virðist hafa talið kristalvatnið einu sinni. Talan fyrir framan H₂O
segir hve margar vatnssameindir fylgja.`, `Þú virðist hafa sleppt tölunni á eftir sviganum. Hún
margfaldar allt sem er inni í sviganum.`, `Þú virðist hafa lagt atómmassana saman án þess að
margfalda með fjölda atóma. Litla talan á eftir tákninu segir hve mörg atómin eru.` and `Þú
virðist hafa notað sætistölur frumefnanna. Mólmassinn er lagður saman úr atómmössunum.` One
      atom out, as before: `Þú virðist hafa talið einu súrefnisatómi of mikið.` and `Þú virðist
hafa gleymt einu vetnisatómi.` A near miss: `Svarið er nálægt en utan vikmarkanna, sem eru
±0,5 g/mól. Farðu yfir atómmassana sem þú notaðir og samlagninguna.` Anything else gets the
      method: `Teldu atómin af hverju frumefni, flettu upp atómmassa þeirra, margfaldaðu og leggðu
saman.` Once the answer is out: `Mólmassi vatns er 18,015 g/mól.`
- [ ] **Stig 1, an entry that is not a molar mass:** `Ógilt gildi. Skrifaðu tölu, t.d. 18,02` (as
      before) and, for zero or less, `Mólmassi er alltaf stærri en núll. Skrifaðu tölu, t.d. 18,02`.
- [ ] **Stig 2, a wrong first try**, two or three sentences for each of the seven kinds of
      conversion (`slips` on each problem in `Level2.tsx`). A factor the wrong way up: `Þú virðist
hafa margfaldað með mólmassanum. Einingin g á að styttast út, svo hún þarf að vera í nefnara
stuðulsins.`, `Þú virðist hafa deilt með tölu Avogadros. Einingin mól á að styttast út, svo hún
þarf að vera í nefnara stuðulsins.` The wrong factor: `Þú virðist hafa notað tölu Avogadros.
Spurt er um massa, og hann fæst með mólmassanum.`, `Þú virðist hafa notað mólmassann. Spurt er
um rúmmál gass, og það fæst með mólrúmmáli þess.` Atoms of one element: `Þú virðist hafa
reiknað fjölda sameinda. Spurt er um atóm eins frumefnis, og formúlan segir hve mörg þau eru í
hverri sameind.` and `Þú virðist hafa reiknað mól af atómunum. Spurt er um fjölda atóma, svo
skrefið með tölu Avogadros er eftir.` A power of ten: `Tölustafirnir eru réttir en veldið á tíu
ekki. Farðu yfir veldisvísinn og hvar komman stendur.` Anything else: `Settu upp
einingagreiningu: skrifaðu það sem er gefið með einingu sinni og margfaldaðu með
umreikningsstuðli þar sem einingin sem á að hverfa er í nefnara.` The word `mólrúmmál` is
      `ordabok.md`'s; the sentences name it and never print 22,4, which is one problem's answer.
- [ ] **Stig 3, a wrong first try** (`slips` in `Level3.tsx`): `Þú virðist hafa numið staðar við
mólin. Spurt er um fjölda sameinda, svo eitt skref er eftir.`, `Þú virðist hafa sleppt
mólmassanum. Massanum þarf fyrst að breyta í mól.`, `Þú virðist hafa sleppt tölu Avogadros.
Fjölda einda þarf fyrst að breyta í mól.`, `Þú virðist hafa reiknað mól af efninu sjálfu. Spurt
er um mól af atómum eins frumefnis, og formúlan gefur hlutfallið.`, `Þú virðist hafa deilt með
fjölda atómanna í formúlunni. Í hverju móli af efninu eru fleiri mól af atómunum, ekki færri.`
      Anything else: `Þetta dæmi er í fleiri en einu skrefi: finndu mólmassann, breyttu því sem er
gefið í mól og síðan úr mólum í það sem spurt er um.`
- [ ] **Stig 2 and 3, the answer and what is not one:** `Svarið er 2,50 mól.` after a right answer,
      `Rétt svar er 2,50 mól.` after a second wrong one, and `Svarið þarf að vera stærra en núll.`
      for zero or less.
- [ ] **The label of every answer field names the unit:** `Svar (g/mól):`, `Svar (mól):`,
      `Svar (g):`, `Svar (L):`, `Svar (sameindir):`, `Svar (formúlueiningar):`, `Svar (atóm):`.
- [ ] **Stig 2's card of conversion factors has a fourth line:** `mól → L af gasi við STP:
margfaldaðu með (22,4 L / 1 mól)`.

_Rulings_

- [x] **Second tries in all three levels.** Each answer was checked once; a wrong first answer now
      gets a reason and `Reyna aftur` beside `Næsta`, and a right second answer counts. The worked
      solution (Stig 1's `Útreikningur`, Stig 2's and Stig 3's steps) states the answer, so it
      shows only after a right answer or a second wrong one.
      The rules on tries stay as built: Siggi, decision card, 2026-12-23.
- [x] **A level is recorded as its result screen opens, at any count, and the menu keeps the best
      run.** This replaces two earlier rulings: Stig 2 was marked done only at six of ten or
      better, and Stig 1 and 3 only when the student pressed `Ljúka stigi` on the summary
      (mobile-pass decision 42 (c)). A level played to 0 of 8 now shows `✓ 0 af 8 rétt` on its
      card.
      Stands as built: Siggi, decision card, 2026-12-24 (parts A and C).
- [x] **`Svara` is `Athuga`**, and `Næsta dæmi` is `Næsta`, the standard's words.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **No answer field takes focus as a question opens.** Stig 1 and 2 put the cursor in the field,
      which on a phone raises the keyboard over the formula before it is read. On a laptop a
      student now clicks the field, or presses Tab, before typing.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **An entry that is zero or less is asked for again and is not a try**, like one that is no
      number. Before, `0` was a wrong answer.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's `Lotukerfið` is a grey button under the field**, in the same place in Stig 3. It
      was a blue button beside `Vísbending`. The hint stays on screen once opened, under the
      verdict too.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 1's difficulty chip is grey** (`Erfitt (±2 g/mól)`). It was green, yellow or red, and
      green and red now mean right and wrong only. Stig 3's page background is blue like the
      other sections; it was red.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The menu lost its tag chips and the box "Námsferillinn"** under the cards; the standard's
      menu is one sentence and the cards. The Námsleiðin line, the chapter line and "Af hverju
      mólmassi?" are unchanged.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The language switcher stays**, though only the menu is translated: the levels, like the
      shared buttons and result screen, are Icelandic. That is the open `useGameI18n` question.
      It went: Siggi, decision card, 2026-12-24 (PR 285): the game is in Icelandic only, and the
      switcher and the English and Polish text are gone.

_Hand checks_

- [ ] On a phone: one item of each level answered wrong, tried again and answered wrong again. In
      the browser checks every question, verdict and button of all 28 items was on screen without
      scrolling at 360 by 640, with the answer and its worked sum out too. At 375 by 548 the same
      holds, except that under a long worked sum the verdict is at the top of the screen and
      `Næsta` a short scroll below it. The teaching pages scroll: the second and third of Stig 1
      and the one of Stig 2.
- [ ] On a phone held on its side: the question is beside the field, and a first wrong verdict is
      on screen with both buttons. Once the answer is out in Stig 1 and Stig 3 the verdict is at
      the top of the screen and `Næsta` is under the worked sum.
- [ ] On a school laptop (1366 by 768) and at 1440 by 900: every item of every level has its
      question, field, verdict and buttons on screen in every state, with the field and the
      buttons beside the question. The worked sum of Stig 1 starts at the foot of the window, under
      the verdict, and is read by scrolling; `Næsta` stays on screen beside it.
- [ ] With a screen reader: the field is named by its unit (`Svar (g/mól):`); a line asking again
      for an entry is read at once; after `Athuga` focus is on the verdict (`Niðurstaða`), after
      `Reyna aftur` in the field, and a new question opens on the question, not in the field.
- [ ] Typing on a phone: tap the field in Stig 2 with the keyboard up and check that the question
      is above the keyboard with the field.

### C36. Mólhugtakið: the Kanna opening, counting by weighing (2026-12-22)

A new first menu card in Mólhugtakið, for the weeks the spring course gives the mole (3.4): four
predictions, then Mólvogin, a balance that also shows moles and particles. Claude drafted every
word.

**Wording to read**

- [ ] **The four predictions**, each with its set-up, three options and an explanation
      (`data/kanna.ts`), the menu card, Mólvogin's task and its status sentences, and the closing
      summary. `atómmassaeining` and `amu`, `tala Avogadros`, `eind` and `formúlueining` are the
      glossary's and the book's. The shop words are everyday ones: `byggingavöruverslun`,
      `afgreiðslumaður`, `skrúfa`, `ró` (`rær`, `róm`, `róar`), `tylft`.

**Rulings**

- [x] **The hardware shop.** The first two predictions count screws and nuts by weighing them, and
      the atoms come third. Say if the class would rather start somewhere else (the book starts
      from the atom).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The samples.** 12,0 g of carbon beside 24,3 g of magnesium, a mole of each to the 0,1 g the
      shop balance reads (both read 1,00 mól and 6,02 × 10²³), and then 10,0 g of copper beside
      10,0 g of aluminium (0,16 and 0,37 mól). The single atoms are given as 12,011 and 24,305 amu,
      as the game's periodic table prints them.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **What counts as a mole on Mólvogin.** The balance reads to 0,01 g and shows moles to three
      decimals, and a weighing goes on the Mæliblað when the display reads 1,000 mól. Carbon has one
      such mass (12,01 g), water two (18,01 and 18,02), salt five (58,42 to 58,46) and sucrose
      thirty-four (342,13 to 342,46). No weighing is called right or wrong: the status line says
      how many moles are on the pan and whether that is under or over. After four misses on one
      substance it adds `Skoðaðu hvað eitt atóm vegur í amu.`
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Two substances are enough.** `Áfram` opens once two of the four (carbon, water, table salt,
      sucrose) are on the Mæliblað. Say if it should ask for all four.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **`amu` for a molecule and a formula unit too**, as in `Ein formúlueining af matarsalti vegur
58,440 amu.`
      **Stays as built (Siggi, 2026-12-24, on part B: "I agree with your recommendations";
      PR 290).**
- [x] **Kanna is not counted** and shows `Lokið`, like Kanna in Stilla efnajöfnur and Lögmál Hess.
      A new student comes back from any level to the Kanna card until Kanna or Stig 1 is done; a
      student who had finished Stig 1 before this is not sent back to it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The three level cards are as they were.** The menu gained one `MenuCard`; moving the levels
      onto the standard is the year-1 sweep's work, so the game is in `ALIGNED_FILES` by its three
      new files and not in `ALIGNED`.
      Since then the levels moved onto the standard and the game is in `ALIGNED`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Fixed with it, no ruling needed**

- [x] Sucrose's dative and genitive were `súkrósa/sykri` and `súkrósa/sykurs`, so every Stig 2 and
      Stig 3 question about it read `af súkrósa/sykri`. The label lost its slash on 2026-11-15 and
      the cases did not. Both are `súkrósa` now, as the book declines it, and `name-cases.test.tsx`
      fails on a slash in any name form. Mólvogin takes its compound names from the same data.
- [x] **Every section of Mólhugtakið starts at the top of the page on a laptop too.** The menu is
      taller than a laptop screen, and Stig 2 opened from the bottom of it began with its heading
      above the screen (the fault PR 223 fixes in Einingagreining). The standard states the rule
      now; the other games get it as each is reworked. The desktop comparison reports the scroll
      position; it is meant. The way back to the menu is unchanged.

**Hand checks**

- [ ] Play Kanna on a phone and on a school laptop. In the browser checks, at 360 by 640 the answer,
      the picture, the explanation and `Áfram` are on screen after each prediction, and after a
      weighing the balance, the status line and `Áfram` are. At 1366 by 768 no prediction scrolls;
      on Mólvogin everything in use is on screen and the Mæliblað's last row ends at the fold. On a
      small phone (375 by 548) and a phone on its side the balance scrolls out after a weighing, and
      the status line carries the reading.
- [ ] With a screen reader: each balance says what its display shows, and the status line is read
      after a weighing. Focus stays on `Vigta` (or the field, after Enter), since a weighing is a
      lab action and the student goes straight on to the next try. That is why Mólvogin is recorded
      in `e2e/mobile-game-screens.ts` as paths and not as a loop.

### C35. Year 2 games moved onto the one interface (2026-12-22)

Each existing Year 2 game is moved onto `docs/game-ux-standard.md` in its own PR, in the order
Hvarfhraði, Rafeindabygging, Oxun og afoxun, Lewis-formúlur, VSEPR-rúmfræði, Millisameindakraftar,
and Lögmál Hess and Lífræn nafnagift once their new screens are on main. Claude drafted every word
below. (C30 to C34 are held by the threads working beside this one.)

**Hvarfhraði: wording to read**

- [ ] **Stig 2, a wrong first try:** `Skoðaðu aftur stigið í [A] og stigið í [B].` (also with
      `hraðafastann k`), followed by the item's hint. The marks beside the rows show which part is
      wrong; the right values come only after a second wrong try.
- [ ] **Heildað hraðalögmál og Arrhenius, a wrong choice:** `Þetta á við um núllta stigs hvarf, en
hvarfið hér er fyrsta stigs.` (each order in turn).
- [ ] **Two Stig 2 titles gave the answer away** and were renamed: `Núllta stigs hvörf` is now
      `Mettað ensím`, with the description `Ensímhvarf þar sem ensímið er mettað. Finndu stig
efnahvarfsins.`, and `Annars stigs hvörf` is now `Niðurbrot NO₂`.
- [ ] **Two reasons reworded** so a first wrong try does not print the answer: `Athugaðu
útreikninginn aftur: styrkbreytingin er 0,5 M og tíminn 10 s.` (Stig 1) and `Þetta fæst
beint úr skrefi 2, en NOBr₂ er milliefni og má ekki vera í hraðalögmáli.` (Stig 3).
- [ ] **A second wrong try** prints `Rétt svar: …` before the reason, as Stilla efnajöfnur does.
- [ ] **Nærmynd** has the bar `Nærmynd`, the heading `Helmingunartími` under it, and the step row
      `Fyrra skref` and `Áfram`, with `Til baka í valmynd` on the last step, as Gaslögmál's does
      (C33). The other Nærmynd screens still say `Næsta skref`.
- [ ] **Stig 1's hint on the collision-theory question** is new (2026-12-24, PR #278):
      `Ekki leiða allir árekstrar til efnahvarfs. Hvað þarf árekstur að hafa til þess að hvarf verði?`
      The two beside it were in the data already, a tier before the one shown until now:
      `Hvatar taka þátt en myndast aftur í lok hvarfsins` (the catalyst) and
      `Hvörf gerast á yfirborði fastra efna` (surface area).
- [ ] **Stig 1's energy panel says its tail is magnified** (2026-12-24, PR #288). In the
      inset's frame: `× 10⁴`. Under the readout: `Innfellda myndin sýnir halann frá Ea að Ea + 12
kJ/mól. Hæð hans er stækkuð 10⁴-falt, því í réttum hlutföllum sést hann varla eða alls ekki.`
      The number follows the sliders, from `10-falt` to `10¹⁵-falt`. For a screen reader:
      `Innfelld mynd sýnir halann yfir virkjunarorkunni með hæðina stækkaða 10⁴-falt.`
- [ ] **The catalyst demo under Stig 1** (same PR) keeps one slider, `Ea (með hvata)`, and says
      under it `Hitastigið (350 K) og Ea án hvata (40 kJ/mól) fylgja sleðunum fyrir ofan.` Its two
      readouts say `% árekstra hafa næga orku` where they said `% sameinda geta hvarfast`.
- [ ] **Two lines in Stig 1's demos** (2026-12-25, PR #319). Under `Árekstrarhermun`: `Hér leiðir
miklu stærri hluti árekstra til hvarfs en í raun, svo að hvörfin sjáist.` On question 4, where
      the catalyst demo will open: `Myndin opnast þegar þú hefur svarað spurningunni.`

**Hvarfhraði: rulings**

- [x] **Three of Stig 1's hints stated the answer** (the catalyst, surface-area and
      collision-theory questions). Each question has four hint tiers and the level showed the
      third. Ruled (Siggi, 2026-12-23, decision card: "One rule in every game"; PR #278): those
      three show the second tier, and the other three questions keep the third. The collision
      question's second tier gave the answer as well, so it has a new sentence, listed under the
      wording above. `level1-hints.test.tsx` fails if a hint shown says what the right option
      says. A hint still costs nothing.
- [x] **The demos under Stig 1's questions stated three answers while the question was open**
      (found 2026-12-24). `Gagnvirk hermun` is on screen throughout, and its captions read
      `Hærra hitastig → fleiri sameindir með nóga orku` (question 3),
      `Hvati lækkar virkjunarorku (Ea) með öðrum hvarfgangi` (question 4) and
      `Agnir þurfa næga orku (E ≥ Ea) og rétta stefnu til að hvarfast` (question 6).
      Ruled (Siggi, 2026-12-24, decision card: "Make all eleven"; PR #292): the captions wait
      for the verdict. On question 3 that is the energy panel's sentence, on question 6 the
      collision demo's, and on question 4 the catalyst demo's line `Hvati lækkar Ea um N kJ/mól`
      and its whole list `Mikilvægt að vita`, whose first line is the sentence above. They come
      back with the last verdict, so a second try does not see them either. The pictures, sliders
      and readouts stay, and the two demos a question does not turn on keep their captions.
      `level1-hints.test.tsx` holds it.
- [x] **On question 4 the catalyst demo's diagram still answers the question** (left from the
      box above): it draws the path with the catalyst under the path without, whatever the
      captions say. The ruling was for the captions. Say if the demo should leave that question,
      or stand on the teaching page before it.
      Ruled (Siggi, 2026-12-25, decision card: "Make all ten"; PR #319): the demo opens after the
      answer. While question 4 is open a card with the demo's heading says that it will; the last
      verdict opens the whole demo, captions and all. On the other questions it is there from
      the start, as before. `level1-hints.test.tsx` holds it.
- [x] **Which of the two shares was renamed** (decision 80 left it open; PR #288). The
      energy panel keeps `% sameinda með E ≥ Ea`, the area under its curve. The catalyst demo
      prints `e^(−Ea/RT)`, which is smaller at the same setting (1,1 × 10⁻⁴ % against
      4,7 × 10⁻⁴ % at 350 K and 40 kJ/mól), and now calls it the share of collisions with enough
      energy. The book's chapter 12 calls that factor the share of molecules with enough energy;
      say if the demo should use the book's words and the panel's readout change instead.
      Accepted as built 2026-12-25 (Siggi, decision card: "Accept both parts").
- [x] **The inset magnifies only the height, by a whole power of ten** (PR #288), so a
      student can undo it in the head, and it covers 12 kJ/mól above Ea at every setting. The
      power changes as a slider moves (`× 10` at 500 K and Ea = 20, `× 10⁴` at 350 K and 40,
      `× 10¹⁵` at 250 K and 80), which is the point the panel makes, but the wedge itself looks
      much the same at every setting. Say if a fixed magnification, with the wedge shrinking and growing, would teach
      more.
      Accepted as built 2026-12-25 (Siggi, decision card: "Accept both parts").
- [x] **The collision demo under Stig 1 almost never shows a reaction** (found 2026-12-24).
      Until PR #288 `Árekstrarhermun` started its thirty particles over about once a
      second, and a collision that reacted removed A and B and made nothing, so `Hvörf` counted
      particles that had vanished. Both are fixed: the particles stay, an AB appears where the
      pair met and `Hvörf` is the number of AB on screen. What is left is the demo's scale. A
      collision reacts when the pair's energy, in the simulation's own units, reaches the number
      on the Ea slider. In a minute at each setting there were two reactions at 500 K with
      Ea = 20 and none at 350 K with Ea = 40 (where Stig 1 starts), at 500 K with Ea = 80 or at
      250 K with Ea = 20. Say whether the scale should be drawn again so that a student sees a
      few reactions a minute at the starting setting, more when it is hotter and fewer with a
      higher Ea, or whether the demo should only show collisions and leave reacting to the energy
      panel beside it.
      Ruled (Siggi, 2026-12-25, decision card: "Make all ten"; PR #319): the scale is drawn again.
      A mean of 40 runs on a laptop gives, for the first minute, about 5 reactions at the starting
      setting (350 K, Ea = 40), 9 at 500 K, fewer than 1 with Ea = 60 at 350 K, none at 250 K with
      Ea = 60. The demo now says on screen that a far larger share of its collisions reacts than
      in a real gas. It also holds its temperature after each reaction, since reactions took
      energy out of the box and it slowed down. `collision-scale.test.tsx` holds the order of
      the settings.
- [x] **The practice Heildað hraðalögmál og Arrhenius now shows its best count on the menu.** It
      was recorded nowhere before. It still does not count toward the three levels.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The screen `Til hamingju! Þú hefur lokið öllum stigum!` is gone.** The standard has a menu,
      section screens and a result, and nothing else.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

**Hvarfhraði: hand checks**

- [ ] Play one level and the practice on a phone and on a school laptop. In the browser checks
      every verdict and action row was on screen at 360 by 640 and at 1366 by 768.
- [ ] In Stig 1, set 500 K and Ea = 20 and watch `Árekstrarhermun` for a minute or two
      (PR #288): the particles should drift without jumping to new places, a green AB
      should appear where an A and a B met and stay, and `Hvörf` should say how many AB there
      are.

**Rafeindabygging: wording to read**

Every sentence a wrong first try gets is worked out from the answer given (`utils/slips.ts` in the
game), so none is stored beside an option.

- [ ] **Stig 1, a wrong first try** names the rule and a count, never the option: `Ein samsetning
sem þú valdir brýtur regluna um l: l nær mest upp í n − 1.` (`Tvær samsetningar sem þú valdir
brjóta …`, and the same for `regluna um mₗ: mₗ nær frá −l til +l.` and `regluna um mₛ: mₛ er
annaðhvort +½ eða −½.`), then `Það vantar líka eina gilda samsetningu.` or, with no wrong
      tick, `Allt sem þú valdir er gilt, en það vantar tvær gildar samsetningar.`
- [ ] **Stig 1, a second wrong try** lists the valid combinations under `Rétt svar:` and each
      wrong tick with its numbers: `l = 2 er ógilt þegar n = 2: l nær mest upp í n − 1.`, `mₗ = 2 er
ógilt þegar l = 1: mₗ nær frá −1 til +1.`, `mₗ = 1 er ógilt þegar l = 0: þá er mₗ aðeins 0.`,
      `mₛ = 0 er ógilt: mₛ er annaðhvort +½ eða −½.`
- [ ] **Stig 2, a wrong first try:** `Þú skrifaðir 2s tvisvar. Hvert undirhvolf er skrifað einu
sinni.`, `2p-undirhvolfið rúmar mest 6 rafeindir.`, and for the right count in the wrong
      subshells `Rafeindirnar eru rétt taldar, en ekki í réttum undirhvolfum. Hvert undirhvolf
fyllist alveg áður en það næsta í Aufbau-röðinni byrjar.` The count and order sentences are the
      ones the level already had.
- [ ] **Stig 2, text that is not a configuration** is asked for again and uses no try: `Skrifaðu
alla rafeindaskipanina frá 1s, án eðalgasstyttingar.` (a shorthand was typed) or `Leikurinn les
þetta ekki sem rafeindaskipan. Skrifaðu hvert undirhvolf með fjölda rafeinda og bil á milli,
t.d. 1s2 2s2 2p1 (bór).`
- [ ] **Stig 3, a wrong first try**, one of: `[Kr] er eðalgasið á eftir frumefninu í lotukerfinu.
Styttingin byrjar á eðalgasinu á undan því.`, `3d-undirhvolf rúmar mest 10 rafeindir.`,
      `Rafeindafjöldinn hér er 36, en frumefnið hefur 35 rafeindir.`, `Rafeindirnar eru rétt
taldar, en styttingin byrjar á eðalgasinu næst á undan frumefninu.`, `3d fyllist alveg áður en
4p byrjar að fyllast.`, `Þetta gefur Aufbau-röðin, en frumefnið er ein af undantekningunum.`,
      `Hér er 4s tómt, en rafeindir fara í 4s á undan 3d.`, `4s fyllist alveg áður en 3d byrjar
að fyllast.` No option in the data needs the fallback, `Berðu skipanina saman við Aufbau-röðina,
undirhvolf fyrir undirhvolf.`
- [ ] **Minus signs** in Stig 1's rules line, explanations and the menu's reference are now `−`,
      as the options print them, where some were a hyphen.
- [ ] **Stig 2's heading over the orbital diagram is `Svigrúmsmynd:`**, where it said
      `Svigrúmamynd:`. `ordabok.md` has no entry for an orbital diagram; the thread building the
      game's new screens counted the book's chapter 6 at 12 `svigrúmsmynd` to 1, and those
      screens will use the same word. Say if it should be the other form.

**Rafeindabygging: rulings**

- [x] **Stig 1's first verdict does not say which tick is wrong.** An option is ticked or not, so
      pointing at a wrong tick is the answer; the verdict names the rule and how many ticks break
      it. Say if it should point at the option instead.
      Accepted in bulk 2026-12-24 (Siggi, decision card); it is also what his ruling of 2026-12-23
      on first verdicts asks: what is wrong with the student's own answer, never the answer itself.
- [x] **The ticks stay for the second try, and so does a typed configuration**; a single choice
      (Stig 3, the practice) is cleared.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Ruling out the first wrong choice on the second try** is not wanted, in any game (Siggi,
      2026-12-23, decision card: the four rules on tries stay as the games have them). Every
      option stays for the second try. It was considered here and not built.
- [x] **Stig 3 marked Cr and Cu `⚠️ Undantekning` above the question.** With a second try
      that mark and the first verdict (`… ein af undantekningunum`) said the same thing.
      Ruled (Siggi, 2026-12-24, decision card: "Make all eleven"; PR #292): the mark waits for
      the verdict. It waits for the last one, since a first wrong verdict leaves a second try,
      and the card's amber colour waits with it: an amber card among teal ones marked the
      exception as plainly as the word did. `level3-feedback.test.tsx` holds it.
- [x] **The orbital diagram in Stig 2 comes only with the answer** (right, or the second wrong
      try). It used to follow every check, drawn from the key.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **`Hvað er rafeindabygging?` moved from the menu to the first page of Stig 1**, and the
      practice Gildisrafeindir og jónir shows its best count on its card, as Hvarfhraði's does.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

**Rafeindabygging: hand checks**

- [ ] Play Stig 1 on a phone: with five options and two wrong tries the question scrolls off the
      top, the verdict and `Næsta` stay on screen. In the browser checks every verdict and action
      row was on screen at 360 by 640, 1366 by 657 and 1440 by 789.

**Oxun og afoxun: wording to read**

Every sentence a wrong first try gets is worked out from the answer given (`utils/slips.ts` in the
game), so none is stored beside a problem. Several lines below were reworded on 2026-12-26, and Stig 2's
half-reaction tool is gone: read the block on this game in C84 first.

- [ ] **Stig 1, a wrong first try** shows the sum the answer makes: `Með Cl = +99 er summan (+1) +
(+99) = +100, en hún á að vera 0.`, and for the one ion `… en hún á að vera −2, eins og hleðsla
jónarinnar.` A right answer reads `Oxunartala Cl í NaCl er −1: (+1) + (−1) = 0.`, and a second
      wrong try `Rétt svar: −1` and `Summan: (+1) + (−1) = 0.`
- [ ] **Stig 1, a field that holds no number** (a browser that lets text through) is asked for
      again and uses no try: `Skrifaðu oxunartöluna sem tölu, t.d. -2 eða 3.`
- [ ] **Stig 2, the reason under each verdict.** `Hvað oxast?` and `Hvað afoxast?` get the half of
      the reaction's explanation that is theirs (`Na tapar rafeindum (0→+1) og oxast.`), so the
      first verdict does not answer the second question. The two about agents add `Efnið sem
afoxast tekur rafeindir frá hinu efninu og er því oxarinn: Cl₂.` and `Efnið sem oxast gefur
hinu efninu rafeindir og er því afoxarinn: Na.`
- [ ] **Stig 3, a wrong first try**, one of: `Hvorugt svarið stenst. Efnið sem oxast tapar
rafeindum og efnið sem afoxast öðlast þær.`, `Svarið við „Hvað oxast?“ stenst ekki. Efnið sem
oxast tapar rafeindum.` (and the same for `Hvað afoxast?`, `… öðlast rafeindir.`), with `Spurt
er um efnin vinstra megin við örina, ekki myndefnin.` when a product was typed; `Með 3 e⁻ er
hleðslan 0 vinstra megin við örina en −1 hægra megin. Hún á að vera sú sama báðum megin.`;
      `Með þessum margföldurum gefur oxunin 4 e⁻ en afoxunin þarfnast 2 e⁻. Fjöldinn á að vera sá
sami.`; `Rafeindirnar stemma, 4 e⁻ í hvoru hálfhvarfi, en notaðu minnstu heilu tölurnar sem
ganga upp.`; `Fjöldi rafeinda getur ekki verið neikvæður.`; `Margfaldari er heil tala, 1 eða
hærri.`
- [ ] **Stig 3, the other verdict lines:** `Þú greindir hvað oxast og hvað afoxast.`, `Þú stilltir
rafeindirnar rétt.`, `Rétt svar: Zn oxast (gefur e⁻) og Cu²⁺ afoxast (tekur e⁻).`, `Rétt svar:
2 e⁻`, `Rétt svar: 1 fyrir oxun og 1 fyrir afoxun.` with `Þá flytjast 2 e⁻ í hvoru
hálfhvarfi.`, the heading `Stillt efnajafna` over the balanced equation, the card line `Dæmi 1
af 6: Sink í kopar(II) lausn`, and `Skrifaðu heila tölu, t.d. 2.` for a count that is not a
      whole number.
- [ ] **Kerspenna, a wrong first number with no slip to name:** `E°ker = E°katóða − E°anóða, og
katóðan er hálfkerið með hærra E°.` or `ΔG° = −n · F · E°ker. Gáðu að n, formerkinu og að
svarið sé í kJ.` Text that is not a number: `Skrifaðu svarið sem tölu í V, t.d. 1,23 eða
−45,6.`
- [ ] **Stig 2's half-reaction tool:** its hint button reads `Vísbending um skrefið` (and `Fela
vísbendingu`), so it does not share a name with the level's own `Vísbending`, and its step
      buttons are `Fyrra skref` and `Áfram`.
- [ ] **Stig 1's first page** carries what the menu's intro said, `Oxunartala: Ímynduð hleðsla ef
öll tengi væru jónatengi`, and oxidation numbers are printed with a true minus (`−2`)
      everywhere, the menu's rules included.
- [ ] **The hint button that says what it costs** (2026-12-24, PR #292): `Sýna svarið` over
      `(svarið telst þá ekki með)`, the shared button's words, on the three problems of Stig 1
      whose hint ends in the oxidation number and on every step of Stig 3, where it opens that
      step's `Rétt svar: …` from the verdict lines above.
- [ ] **Stig 3's free hint, one sentence for each kind of step** (2026-12-25, PR #319). What is
      oxidised and what is reduced: `Berðu saman oxunartölu hvers frumefnis vinstra og hægra megin
við örina. Hún hækkar þegar efnið oxast og lækkar þegar það afoxast.` The electrons of the
      oxidation: `Berðu saman hleðsluna vinstra og hægra megin við örina. Hver rafeind er −1, og
með rafeindunum á hleðslan að vera sú sama báðum megin.` Of the reduction: `Berðu saman hleðsluna
vinstra og hægra megin við örina. Rafeindirnar bætast við vinstra megin og hver þeirra er −1. Þá á
hleðslan að vera sú sama báðum megin.` The multipliers: `Finndu minnsta sameiginlega margfeldi
rafeindatalnanna tveggja. Svo margar rafeindir á hvort hálfhvarf að flytja.`
- [ ] **Small repairs in Oxun og afoxun** (2026-12-25, PR #319): Kerspenna says `Sink og kopar`
      (was `Sinkur`), and a negative number has a true minus also in the field's example
      (`t.d. −2`) and beside each E°.

**Oxun og afoxun: rulings**

- [x] **In Stig 3 the plain `Vísbending` is left on two steps of 24** (found 2026-12-24, PR
      #292). Each problem has one hint, and it states the answer of every step, or of all but
      the first on two problems. By the ruling that such a hint says so on its button, 22 steps
      now carry `Sýna svarið (svarið telst þá ekki með)` beside `Athuga`. That is the rule
      applied, but it shows that Stig 3 has almost no hint that helps without costing. Say if
      each step should get a hint of its own that points at the method and costs nothing, as
      Hvarfhraði's Stig 1 and Lífræn nafnagift got, with the present hint kept behind it.
      Ruled (Siggi, 2026-12-25, decision card: "Make all ten"; PR #319): every step has a free hint
      about its method, one for each kind of step, and the present hint opens behind it with its
      cost on the button. The four sentences are in the wording list above.
- [x] **The costly hint gives the later steps away too** (found 2026-12-25, PR #319). It was the
      problem's one hint, so a student who opened it on step 2 had read the answers of steps 3 and
      4, and those still counted when answered without it.
      Ruled (Siggi, 2026-12-26, decision card "Accept all four": "Oxun og afoxun Stig 3 shows one
      step's answer at a time"; PR #323). `Sýna svarið` opens the answer to the step at hand alone,
      in the words a second wrong try prints, so nothing here is new to read. All 24 steps offer
      it, where two had none, and the six old hints are gone. A right answer with its answer open
      is still not counted.
- [x] **Stig 1's first verdict lets the answer be worked out.** It prints the sum the wrong
      answer makes and what the sum has to be, which is the rule applied and one subtraction from
      the answer. Stig 3's charge line does the same for electrons. Both stay (Siggi, 2026-12-23,
      decision card: a first verdict may show what is wrong with the student's own answer, never
      the answer itself; he passed over the stricter option that would reword them).
- [x] **A decimal oxidation number is a wrong answer and uses a try; an electron count that is
      not a whole number is asked for again and uses none.** Stig 1 has always marked `-1,5`
      wrong, and its field takes numbers only. Say if both should be asked for again.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2 has no second try**, since each question has two options: a wrong pick shows the
      answer and its reason at once (two options, one try: Siggi, 2026-12-23, decision card). An
      option is picked and then checked with `Athuga`, where a tap used to grade it.
- [x] **Stig 3 is one run of 24 steps**, each with a second try, and its result is `N af 24
rétt`. The balanced equation comes under the last verdict of step 4, right or wrong, where it
      was a fifth screen. Kept as built: each step counts (Siggi, 2026-12-24, decision card).
- [x] **Kerspenna has a second try** where it had one attempt, `Já`/`Nei` excepted, and its
      `Æfing` card shows its best count. It still does not count toward the three levels.
      Accepted in bulk 2026-12-24 (Siggi, decision card); the tries are as he ruled on 2026-12-23.
- [x] **A hint that states the answer** (C3): the answer is not counted on either try, and the
      verdict says so. The hint closes at each new step of Stig 3.
      Accepted in bulk 2026-12-24 (Siggi, decision card); it is the rule he set for every game on
      2026-12-23.
- [x] **The screen `Til hamingju!` and the menu's intro card are gone.** The menu shows `3 af 3
stigum lokið` and the reset, asked twice.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The language switcher stays on the menu, but the shared parts print Icelandic only**
      (`Athuga`, `Næsta`, the verdicts, the result screen and every sentence above), so in English
      or Polish a section now mixes two languages. This is the open question of the nine games
      with a switcher, and it is sharper here than before.
      Ruled 2026-12-24 (Siggi, decision card: "Remove it: Icelandic only"): the switcher and the
      English and Polish text are gone, and the game reads Icelandic whatever language a student
      had saved (PR 284). The Icelandic on screen is the text it already showed.

**Oxun og afoxun: hand checks**

- [ ] Play Stig 3's first problem and one Kerspenna number on a phone and on a school laptop. In
      the browser checks every verdict and action row was on screen at 360 by 640, 375 by 548,
      1366 by 657 and 1440 by 789. Nærmynd's `Áfram` is below the fold on a phone, as before.

**Lewis-formúlur: wording to read**

- [ ] **Stig 1, a wrong first try** says what the number typed is, where that can be told
      (`utils/slips.ts` in the game): `14 er flokksnúmerið, ekki fjöldi gildisrafeinda. Í
flokkum 13–18 eru gildisrafeindirnar flokksnúmerið mínus 10.`, `6 er sætistalan. Óhlaðið C-atóm hefur
jafnmargar rafeindir alls, en gildisrafeindir eru aðeins þær sem eru í ysta hvolfi.`, `Þú færð
7 ef hvert frumefni er talið einu sinni. Margfaldaðu gildisrafeindir hvers frumefnis með fjölda
atóma þess í formúlunni.`, `10 er fjöldi allra rafeinda í H₂O. Teldu aðeins gildisrafeindirnar,
þær sem eru í ysta hvolfi hvers atóms.`, `3 er fjöldi atóma í H₂O. Spurt er um gildisrafeindir:
leggðu saman gildisrafeindir allra atómanna.`, `Þú færð 7 ef hleðslan er ekki talin með. OH⁻ er
jón: neikvæð hleðsla bætir rafeindum við og jákvæð dregur þær frá.`, `Þú færð 6 ef rafeind er
dregin frá vegna hleðslunnar. Neikvæð hleðsla þýðir að jónin hefur rafeindir umfram, svo þeim
er bætt við.`, `7 er fjöldinn sem atómið hefur. Spurt er hve margar rafeindir vantar upp á
átta.`, `8 er fjöldinn sem áttureglan miðar við. Spurt er hve margar rafeindir vantar upp á
hann.`
- [ ] **Stig 1, a wrong number that is none of those** gets the rule alone: `Gildisrafeindir eru
rafeindirnar í ysta hvolfi. Finndu flokkinn sem C er í. Í flokkum 13–18 eru
gildisrafeindirnar flokksnúmerið mínus 10.`, `Leggðu saman gildisrafeindir allra atómanna: fjöldi atóma af hverri
tegund sinnum gildisrafeindir hennar.` (with `OH⁻ er jón, svo hleðslan breytir fjöldanum.` for
      the ion), `Áttureglan miðar við 8 rafeindir í ysta hvolfi. Berðu það saman við
gildisrafeindirnar sem atómið hefur.`
- [ ] **Stig 1, the choice about the octet rule:** the option `6 rafeindir` answers `Stakt súrefnisatóm
hefur 6 gildisrafeindir. Spurt er um fjöldann þegar það hefur myndað tengi.` (2026-12-26; it asked
      how many electrons oxygen "wants").
- [ ] **Stig 1, a field that holds no whole number** is asked for again and uses no try:
      `Skrifaðu fjöldann sem heila tölu, t.d. 12.`
- [ ] **Stig 1's first page** has the heading `Hvað eru Lewis-formúlur?` over what the menu's
      intro said, then `Gildisrafeindir og flokksnúmer` with the new sentence `Gildisrafeindir eru
rafeindirnar í ysta hvolfi atóms. Fjöldi þeirra ræðst af flokknum sem frumefnið er í.`, the
      group rule and the octet rule.
- [ ] **Stig 2, the walkthrough:** a first wrong try at the lone pairs reads `Settu stök pör á
ytri atómin fyrst, þar til hvert þeirra hefur 8 rafeindir í kringum sig (H fær engin). Það sem
þá er eftir fer á miðatómið.`, a second prints `Rétt dreifing: P (miðatóm) 1 par, Cl 9 pör alls
(3 á hvert atóm)`; a first wrong count of bonds reads `Teldu ytri atómin í PCl₃. Hvert þeirra fær
eitt eintengi.`, and a second wrong number `Rétt svar: 26`. The button past the example is
      `Sleppa dæminu` (it was `Sleppa dæminu og byrja að teikna`).
- [ ] **Stig 2, a molecule finished with the solution open:** `Lausnin var opnuð, svo sameindin
telst ekki með.` under `Rétt!`.
- [ ] **Stig 3, reasons written for wrong options that had none or gave the answer:** `Óbundnar
rafeindir tilheyra atóminu, svo þær eru dregnar frá en ekki lagðar við.`, `Neikvæð formleg
hleðsla myndi þýða fleiri rafeindir en gildisrafeindir. Reiknaðu aftur með tölunum við
myndina.`, `Tvítengið þarf ekki að vera við sama O-atómið í öllum vokmyndunum.`, `Teldu
O-atómin sem tvítengið getur verið við.`, `Sameindin breytist ekki: tengin tvö í ósóni eru
alltaf jafnlöng.`, `Vokmyndirnar eru jafngildar, svo hvorug lýsir sameindinni ein.`
- [ ] **Stig 3, the hint for CO₃²⁻** reads `Tvítengið getur verið við hvaða O-atóm sem er`; it
      said `Hvert súrefni getur haft tvöfalda tengið`, where the game's word is `tvítengi`.
- [ ] **A second wrong try** prints `Rétt svar: …` before the explanation in Stig 1 and Stig 3,
      and negative charges are written with a true minus (`−1`) everywhere.
- [ ] **The buttons that say what they cost** (2026-12-24, PR #292). The two labels are the
      shared hint button's, one wording in every game: `Sýna útreikninginn` over
      `(svarið telst þá ekki með)` on Stig 3's question 2, and `Sýna svarið` over the same line
      on questions 5, 6 and 8. On those three the hint gives the answer in other words and does
      not print it as an answer, so `Sýna svarið` says what the hint does to the count more
      than what it shows. Stig 1 keeps the tier's name and adds the line under it:
      `Vísbending 4/4: Lausn` over `(svarið telst þá ekki með)`, and `Vísbending 3/4: Formúla`
      on questions 2 and 7. Stig 2, Claude's wording: `Sýna lausn` over
      `(sameindin telst þá ekki með)`, after the verdict's `… svo sameindin telst ekki með.`

**Lewis-formúlur: rulings**

- [x] **A group of the periodic table is `flokkur`** (Siggi, 2026-12-23, PR #275; the book
      writes it 586 times to 2). The game said the other word at 27 places: Stig 1's rule
      card (`Flokkar 1 og 2`, `Flokkar 13–18`, `í flokki 18`), its hints and verdicts, one
      Stig 2 hint and the walkthrough's first hint. The number is `flokksnúmer`, the book's
      word (4 to 0). Two hints changed case with it: `athugaðu í hvaða flokki það er` and
      `athugaðu hvaða flokki það tilheyrir`. The game's `icelandic-text.test.ts` holds it.
- [x] **Stig 2's board has no `Reyna aftur` and no `Næsta` after a wrong check.** A drawing is
      changed and checked again as often as it takes; each wrong check names the rule broken,
      never the key. After two wrong checks `Sýna lausn` is offered, and a molecule finished with
      it open is not counted. So the result counts molecules drawn right unaided, however many
      checks they took, where every other practice counts a second try at most. Say if a
      molecule should stop counting after some number of wrong checks.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 3's hints came close to the answer on some questions** (`FC = 6 − (4 óbundnar + ½ ×
4 bundnar)` leaves one sum to do). Ruled (Siggi, 2026-12-23, decision card: "After a hint that
      leaves only arithmetic the item is not counted"; PR #278): a right answer given with such a
      hint open is not counted, and the verdict says so, as in Stig 1. The level ends `N af 8
rétt` on the answers that count.
- [x] **Which of Stig 3's eight hints settle the answer is Claude's judgement**, by the test
      "is any chemistry left to do". Four do. Question 2's fills the numbers into the formula
      and leaves one sum, and the verdict says
      `Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.` Questions 5, 6 and 8 give
      the answer in other words (`Tvítengið getur verið við hvort O-atómið sem er`,
      `Tvítengið getur verið við hvaða O-atóm sem er`,
      `Stöðugri formúlur hafa lægri formlegar hleðslur`), and the verdict says
      `Vísbendingin gaf svarið, svo svarið telst ekki með.` The other four name a rule or repeat
      what the screen shows, and count. Say if 5, 6 or 8 should count, or get a weaker hint
      instead. The first sentence is shared with Lausnir's Stig 3 (C34).
      Accepted 2026-12-24 (Siggi, decision card: "Accept both parts"): the four stand as judged.
- [x] **A hint that makes the answer uncounted says so on its button before it opens** (Siggi,
      2026-12-24, decision card: "Make all eleven"; PR #292). Until then only the verdict said
      it, afterwards. Stig 3: the four hints above. Stig 1: the tier that states the answer,
      which is the fourth and on questions 2 and 7 the third. Stig 2: `Sýna lausn`, which was
      not named on the card but costs the molecule in the same way. The words are listed under
      the wording above. Every other hint still says `Vísbending` and costs nothing.
- [x] **Stig 3's question with two options has no second try**: a wrong pick prints the answer
      and its reason at once (two options, one try: Siggi, 2026-12-23, decision card).
- [x] **A typed count that is not a whole number is asked for again and uses no try** (`8,5`).
      Before, it was marked wrong.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The screen `Öllum stigum lokið`, with its five lines under `Hvað lærðir þú?`, is gone**,
      and so is the `Tengd efni:` line under Stig 1's verdicts. The menu shows `3 af 3 stigum
lokið` and the reset.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **`Hvað eru Lewis-formúlur?` moved from the menu to the first page of Stig 1.** The menu
      keeps its table of valence electrons and `Af hverju Lewis-formúlur?`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **With the solution open, what differs from it is marked amber, not red**, and the electron
      counter is amber when too many are placed. Red and green are the verdict's alone.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

**Lewis-formúlur: hand checks**

- [ ] Draw PCl₅ or SF₆ on a phone and on a school laptop, once wrong and once right. In the
      browser checks the board and `Athuga` were on screen together for all nine molecules at 360
      by 640, 375 by 548, 1366 by 657 and 1440 by 789, and every question of Stig 1 and Stig 3 fit
      the two phones with its `Athuga`. On the phones the walkthrough's lone-pair step is a short
      scroll at 375 by 548, and Stig 2's `Vísbending` is under the lone pairs.

**VSEPR-rúmfræði: wording to read**

Stig 2's sentences under a first wrong try are worked out from the answer given (`utils/slips.ts`
in the game), so none is stored beside a molecule.

- [ ] **Stig 2, a wrong first count** says which of the two numbers to look at, and the slip
      where the numbers show one: `Fjöldi tengisvæða er réttur. Skoðaðu stöku pörin aftur.`
      followed by `Teldu pörin, ekki rafeindirnar: tvær rafeindir mynda eitt par.`, `Teldu aðeins
stök pör á miðatóminu, ekki á atómunum í kring.` or `Gildisrafeindir miðatómsins sem fara ekki
í tengi mynda stök pör.`; `Fjöldi stakra para er réttur. Skoðaðu tengisvæðin aftur.` followed
      by `Hvert tengi við ytra atóm er eitt tengisvæði, hvort sem það er eintengi, tvítengi eða
þrítengi.` or `Hvert atóm sem tengist miðatóminu gefur eitt tengisvæði.`; `Heildarfjöldi svæða
er réttur, en skiptingin milli tengisvæða og stakra para er það ekki.`; `Hvorug talan er rétt.
Teldu fyrst atómin sem tengjast miðatóminu og síðan stöku pörin á því.`
- [ ] **Stig 2, a wrong first shape:** `Þetta er rafeindalögunin, sem telur stöku pörin með.
Sameindarlögunin lýsir aðeins því hvar atómin eru.`, or what the shape picked is the shape
      of: `Þríhyrningslaga pýramídi er lögunin þegar 1 af 4 svæðum er stakt par.`, `T-laga er
lögunin þegar 2 af 5 svæðum eru stök pör.`
- [ ] **Stig 2, a wrong first angle:** `Þetta er hornið í rafeindalöguninni (ferflötungur) án
stakra para. Stök pör hrinda meira frá sér en tengi.`, `Þetta horn er í löguninni, en í henni
eru fleiri en eitt horn.`, `Þetta horn er í löguninni, en spurt er um hornið milli tengja sem
liggja hlið við hlið.`, `Eitt hornið sem þú skrifaðir er ekki í þessari lögun.`, `Hornið
passar ekki við þessa lögun.`
- [ ] **Stig 2, a field that cannot be read** is asked for again and uses no try: `Skrifaðu heila
tölu í báða reitina.`, `Skrifaðu hornið sem tölu í gráðum.`
- [ ] **Stig 2, the verdicts:** a right count reads `Samtals svæði rafeindaþéttleika: 4`, a right
      shape `Rafeindalögunin er ferflötungur, en 2 af 4 svæðum eru stök pör. Atómin mynda það sem
eftir er: beygð.`, or without lone pairs `Ekkert svæðanna er stakt par, svo að sameindarlögunin
er sú sama og rafeindalögunin.`; a right angle is drawn on the molecule and the verdict says
      why it is so. A second wrong try prints `Rétt svar: 2 tengisvæði og 2 stök pör` (or the shape,
      or the angle) first. After the hint that states the angle: `Síðasta vísbendingin gaf svarið,
svo svarið telst ekki með.` (The shape and angle sentences are from the clarity review, C84.)
- [ ] **Stig 1 and Stig 3's reasons** were reworded so a first wrong try does not give the answer.
      The clarity review reworded them all again on the same rule: read them in `data/stig1.ts` and
      `data/stig3.ts`, under C84.
- [ ] **Stig 3's reference table** heads its first column `Svæði`; it said `Svið`, which the game
      bans for a region of electron density. The note after a settled question is headed
      `Hugtakaútskýring`, and a second wrong try prints `Rétt svar: …` before the reason in Stig 1
      and Stig 3.
- [ ] **Stig 2, the line under the question that says the box may be skipped** (2026-12-24, PR
      #278):
      `Þú mátt sleppa þessu. Enginn metur textann, en á eftir sérðu dæmi um útskýringu til samanburðar.`
      It is on screen only while the box is open.
- [ ] **Stig 2, the angle step's second hint** (2026-12-24, PR #292): its button reads
      `Sýna svarið` over `(svarið telst þá ekki með)`, the shared button's words, where both
      hints' buttons said `Vísbending`. The first hint's still does.

**VSEPR-rúmfræði: rulings**

- [x] **Stig 2 is one run of 30 steps, each with `Athuga`, its own verdict and a second try.**
      Before, a step had one try. The count is still out of 30. Kept as built: each step counts
      (Siggi, 2026-12-24, decision card).
- [x] **A shape step with two options has one try** (BF₃, SF₆, XeF₄): a wrong pick prints the
      answer at once (two options, one try: Siggi, 2026-12-23, decision card). **CO₂'s shape
      step offers one option**, `Línuleg`, since two regions allow no other shape, so it cannot
      be answered wrong and always counts. It stays and counts, one sure step of thirty (Siggi,
      2026-12-24, decision card).
- [x] **The drawn molecule appears after a wrong shape too**, with the answer; before, a wrong
      shape moved on without it and the angle was asked of a molecule never shown.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The written reason was asked for, and nothing read it.** It came after the angle, was
      never counted, and `Áfram` opened at ten characters. Ruled (Siggi, 2026-12-24, decision
      card: "Optional, model answer after"; PR #278): the box may be left empty, `Áfram` is open
      from the start, and `Dæmi um útskýringu:` is shown either way, beside the student's text
      or, where the box was left empty, alone. Nothing is counted. Einingagreining's Stig 3 gets
      the same under C34.
- [x] **The angle step's second hint states the angle**, and a right answer after it is not
      counted, as before (C3). It is now a second press of `Vísbending` where it was `Sýna nánari
vísbendingu`.
      Accepted in bulk 2026-12-24 (Siggi, decision card); it is the rule he set for every game on
      2026-12-23.
- [x] **Stig 3's hints come close to the answer on some questions** (the first lists `2=sp,
3=sp², 4=sp³`). A hint changes nothing in the count, as before. They stay and still count: the
      list is the rule itself, and counting the regions is left to do (Siggi, 2026-12-23,
      decision card).
- [x] **The reference tables stay open beside the questions on a laptop**: Stig 2's
      `Lögunartafla` gives the shape for each count of regions and lone pairs, and Stig 3's
      `Tafla um svigrúmablöndun` the hybridization for each count. Both were there before; on a
      phone they start closed. Say whether a question should hide them.
      Accepted 2026-12-24 (Siggi, decision card: "Accept both parts"): open on a laptop, closed
      on a phone.
- [x] **`Hvað er VSEPR?` moved from the menu to the first page of Stig 1**, and the screen
      `Þú hefur lokið öllum stigum!` is gone. So are the lines under each of Stig 1's verdicts:
      `Tengd efni:` and `Frábært! Þú skilur VSEPR vel. Haltu áfram.` or `Mundu: Teldu svæði
rafeindaþéttleika fyrst, síðan athugaðu stök pör.` The menu keeps `Algeng sameindarlögun` and
      `Af hverju VSEPR?`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The title is `Stig 1: VSEPR-kenning`** and the menu's sentence says
      `VSEPR-kenninguna` (Siggi, 2026-12-23, PR #275; the book, 24 to 0). The games-hub card's
      `VSEPR kenningunni` is the Reimagine thread's to change.

**VSEPR-rúmfræði: hand checks**

- [ ] Play one molecule of Stig 2 on a phone and on a school laptop, once wrong and once right at
      each step. In the browser checks every question of Stig 1 and Stig 3, and every step of
      Stig 2's ten molecules, had its control and `Athuga` on screen as it opened and its verdict
      with `Næsta` after a check, at 360 by 640, 375 by 548, 1366 by 657 and 1440 by 789. On the
      phones the drawn molecule opens above a settled shape step and is cut off there until the
      angle step, where it is on screen with the question. At 1366 by 657 the switch between
      `Teikning` and `Lögun í þrívídd` above the drawing may be cut off once the shape of PCl₅, SF₄ or
      ClF₃ is settled.

**Millisameindakraftar: wording to read**

The clarity review of 2026-12-26 reworded many of these sentences: `tengt beint við F, O eða N` is
`bundið beint við N, O eða F`, `O-H hópur` is `OH-hópur`, and Stig 3's reasons and Leysni's are new. The
block on this game in C84 has them as they are now.

- [ ] **Stig 1, a wrong first try** names the rule a wrong tick breaks and says only that
      something is missing, never what or how many (`utils/slips.ts` in the game):
      `Tvískauts-tvískauts kraftar krefjast skautaðrar sameindar. Skautuð tengi gera sameind
skautaða nema lögun hennar jafni þau út.`, `Vetnistengi krefjast H sem er tengt beint við F, O
eða N.`, `Það sem þú valdir er rétt, en það vantar í svarið.`, `Það vantar líka í svarið.` A
      second wrong try prints `Rétt svar: London-dreifikraftar og tvískauts-tvískauts kraftar.`
      before the molecule's explanation. Under the question: `Veldu allt sem á við.`
- [ ] **Stig 1's one hint**, the same for every molecule: `Farðu í gegnum kraftana einn í einu.
London-kraftar eru alltaf til staðar. Tvískauts-tvískauts kraftar krefjast skautaðrar
sameindar: skautuð tengi gera sameindina skautaða nema lögun hennar jafni þau út. Vetnistengi
krefjast H sem er tengt beint við F, O eða N.`
- [ ] **Stig 2, a wrong first try** counts the places and adds the problem's hint: `Ekkert efni er
á réttum stað.`, `Eitt efni er á réttum stað.`, `Tvö efni eru á réttum stað.`, `Þrjú efni eru á
réttum stað.` A second wrong try prints `Rétt svar: CH₄ < HCl < H₂O` before the explanation.
      With the pool empty it reads `Öllum efnum hefur verið raðað`, and a placed compound's button
      is named `Fjarlægja H₂O úr sæti 1` for a screen reader.
- [ ] **Stig 3, seven wrong options' reasons reworded** so a first wrong try does not give the
      answer: `Etanól er líka ólínuleg sameind, svo þetta greinir efnin ekki að.`, `Vatn er
skautaðra, en það eitt skýrir ekki 160 °C mun.`, `Hver vatnssameind getur myndað allt að 4
H-tengi og þetta net veldur seigju.`, `Gekkóar loða líka við fleti sem geta ekki myndað
vetnistengi.`, `Stærðarmunurinn er lítill (60 á móti 44 g/mól) og skýrir ekki nærri 100 °C mun á
suðumarki.`, `Vetnistengin gera vatn seigara en marga vökva, en sameindir þess eru mjög
litlar.`, `Sápa myndar ekki tengi milli vatnssameinda; hún minnkar raunar yfirborðsspennu
vatns.` The right options' reasons lost their leading `Rétt!`, which the verdict now says.
- [ ] **Leysni, the six questions and what is seen:** `Leysist natríumklóríð (NaCl) í vatni?`,
      `Leysist olía í vatni?`, `Leysist joð (I₂) í hexani?`, `Leysist sykur í hexani?`, `Leysist
ammóníak (NH₃) í vatni?`, `Leysist etanól (C₂H₅OH) í hexani?`; the options `Já, leysist` and
      `Nei, leysist ekki`; the beaker described as `einn samfelldur vökvi`, `fast efni á
botninum` or `lag sem flýtur ofan á leysinum`. Hexane is `Óskautaður leysir með London-kröftum`
      (it said hexane had only weak forces), and ethanol's reason reads `Etanól hefur tvo ólíka
enda: skautaður O-H hópurinn leysist í vatni en kolefniskeðjan í hexani. Það blandast báðum.`
      where it used a word for "amphiphilic" that is in neither the book nor the glossary. The
      menu card: `Spáðu hvort efni leysist í vatni eða hexani: líkt leysist í líku.`
- [ ] **Fasabreytingar og fasarit, a wrong first number** names the slip without its size, or
      else the method: `Bræðslan gleymdist: við 0 °C stendur hitastigið í stað og þar er q =
n·ΔH(bræðslu).` (and the same for `Gufunin`, `Storknunin` and `Þéttingin`); `Leggðu saman
varmann á hverjum kafla ferilsins: q = m·c·ΔT þar sem hitastigið breytist og q = n·ΔH þar sem
það stendur í stað.`, `q = n · ΔH(bræðslu). Finndu fyrst mólfjöldann úr massanum.`,
      `Clausius-Clapeyron: ln(P₂/P₁) = (ΔH/R)·(1/T₁ − 1/T₂), með T í kelvin.` Three choice reasons
      were cut where they gave the answer: `Við bráðnun haldast sameindirnar heilar: bráðið vatn
er enn H₂O.`, `Við 50 °C er vatn langt fyrir ofan bræðslumark sitt.`, `Svo er um flest efni,
til dæmis CO₂, en ferill vatns hallar ekki eins og þeirra.`
- [ ] **Samþynningareiginleikar, the methods under a wrong first number:** `Lögmál Raoults: P =
X(leysis) · P°. Finndu fyrst mólbrot leysisins úr mólfjöldunum.`, `ΔTb = i · Kb · m. Bættu
hækkuninni við suðumark hreins leysis.`, `ΔTf = i · Kf · m. Dragðu lækkunina frá frostmarki
hreins leysis.`, `Π = M · R · T, með T í kelvin.` Three choice reasons reworded: `Glýserín er
órokgjarnt: það gufar ekki upp úr lausninni.`, `Frostmarkið lækkar því meira sem i er stærra, og
i fyrir NaCl, 1,9, er ekki það stærsta hér.` (and the same for `MgCl₂, 2,7`).
- [ ] **Both practices** print `Rétt svar: 416 kJ.` before the worked calculation after a second
      wrong try, and ask again, with no try used, for a field that holds no number: `Skrifaðu
svarið sem tölu í kJ, t.d. 12,5.` (as before).
- [ ] **Small repairs** (2026-12-25, PR #319): Stig 3's gecko question says `Hvert hár` where it said
      `Hver setae`, and Stig 1's `ÖLLUM` is lower case. Hvarfhraði's and this game's `Heimild`
      lines name chapter and section and no longer end on the book's module id (`(m68783)`).

**Millisameindakraftar: rulings**

- [x] **A hydrocarbon is `vetniskolefni`** (Siggi, 2026-12-23, PR #275), since the other
      word also means a carbohydrate. The one place was Leysni's reason for ethanol, which
      now says `kolefniskeðjan`: the book's commonest word for the chain (36 times, against
      27 for `vetniskolefniskeðja`) and the one Lífræn nafnagift uses. Say if the longer
      word is wanted.
- [x] **Stig 1's first verdict gives no count of what is missing**, though the standard says a
      tick-box verdict gives counts. With three forces to tick, "one is missing" names it. Say
      if the standard should say so, or the count should be given.
      Accepted in bulk 2026-12-24 (Siggi, decision card); it is also what his ruling of 2026-12-23
      on first verdicts asks: what is wrong with the student's own answer, never the answer itself.
- [x] **What shows which forces act now waits for the last verdict**: the `Skautuð`/`Óskautuð`
      and `H-F/O/N tengi` badges, the δ labels and dipole arrow, and the note on the mistake
      made. Decision 72 put them after the check; with a second try they would answer it.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The hydrogen bond is teal, not red**, on Stig 1's teaching page, in the force animation
      and in the menu's table, since red now means a wrong answer and nothing else. The
      strength chips (`veikur`, `miðlungs`, `sterkastur`) left the tick boxes, where they ranked
      the forces beside the question; the teaching page and the menu's table keep the order.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2: a second try keeps the order and tells how many places are right**, then the
      hint; the measured boiling points are drawn only once the order is settled. The one
      problem with two compounds has one try.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 3's `Dýpri skilningur` shows once a scenario is settled**, without a button to open
      it; before, it was a link to press after answering.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The solubility tool became the menu card `Leysni`: six fixed predictions, never
      counted.** It was a free pick among twelve solute and solvent pairs under Stig 2's
      rankings, a verdict in green or red and its own `n/m rétt`. The six are one of each kind:
      salt, oil and ammonia in water; iodine, sugar and ethanol in hexane. The card shows
      `Lokið` once all six are seen. Say if the other six pairs should come back.
      Accepted 2026-12-24 (Siggi, decision card: "Accept both parts"): six fixed predictions.
- [x] **`Hvað eru millisameindakraftar (IMF)?` moved from the menu to the first page of Stig
      1**, and the screen `Þú hefur lokið öllum stigum!` is gone. The menu keeps the table
      `Tegundir millisameindakrafta` and `Af hverju millisameindakraftar?`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The two practices have second tries and keep their best count on the card** (`Æfing`,
      `N af 10 rétt`); before, each item had one attempt and nothing was kept. A choice item's
      first wrong verdict gives the picked option's reason; a number's gives the slip or the
      method.
      Accepted in bulk 2026-12-24 (Siggi, decision card); the tries are as he ruled on 2026-12-23.
- [x] **Samþynningareiginleikar's kelvin slip assumes 37 °C**: the one osmosis item is at body
      temperature, and the sentence for an answer worked out in °C says `37 °C = 310,15 K`. A
      second osmosis item at another temperature would need it worked out.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Nærmynd's step row reads `Fyrra skref` and `Áfram`**, the words the other games'
      Nærmynd use.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

**Millisameindakraftar: hand checks**

- [ ] Play two molecules of Stig 1, one ranking of Stig 2 and one item of each practice on a
      phone and on a school laptop, once wrong and once right. In the browser checks every item
      of every section had its start and `Athuga` on screen as it opened and its verdict with
      `Næsta` after a check, at 360 by 640, 390 by 664, 1366 by 657 and 1440 by 789.
- [ ] **On the small iPhone (375 by 548) the tallest items of the three levels need a short
      scroll:** CH₄, CCl₄ and CHCl₃ in Stig 1 open on the question with the drawing above the
      screen; four rankings of Stig 2 and two scenarios of Stig 3 leave `Athuga` up to 70 px
      under the screen. The practices and Leysni fit. Say if that is acceptable; the fix would
      be a smaller drawing or a pinned `Athuga`.
- [ ] Open a molecule in 3D in Stig 1 on a phone and check the tick boxes and `Athuga` are still
      within reach under the viewer.

**Lögmál Hess: wording to read**

- [ ] **Stig 1, the reasons under a wrong first try.** Each wrong option carries its own, and
      none names the right option. Reworded so they do not: `Hér er margfaldað með 2, en hvarfinu
er aðeins snúið við.`, `Þú ert bæði að margfalda og snúa við, en við erum bara að snúa.`,
      `Hér er deilt með 3. Meira efni gefur meiri orku, ekki minni.`, `Þú lagðir ΔH jafnanna saman
óbreytt. Í jöfnu (2) er CO hvarfefni, en í hvarfinu sem spurt er um er það myndefni.`,
      `Rétt tölugildi, en rangt formerki.` and `Gættu að formerkjum: B → C er +10, ekki -10.`
      The last one gives a step's value, which the drawing also prints.
- [ ] **Stig 2, a wrong check.** One of four sentences under `Rangt`, with the summed equation
      printed below it: `X stendur vinstra megin við örina í samanlögðu jöfnunni en á að standa
hægra megin.` (and the mirror of it), `X stendur enn í samanlögðu jöfnunni en er ekki í
markmiðsjöfnunni.`, `X er í markmiðsjöfnunni en vantar í samanlögðu jöfnuna.` and
      `Stuðullinn við X er 2 í samanlögðu jöfnunni en á að vera 1.` These were written on
      2026-12-22 and are now the whole wrong verdict.
- [ ] **Stig 2, the two grey buttons:** `Hreinsa` (was `Byrja aftur`) and `Sleppa`.
- [ ] **Stig 3, a first wrong number.** One of: `Formerkið er öfugt. Summa hvarfefnanna er dregin
frá summu myndefnanna, ekki öfugt.`, `Þú lagðir summurnar tvær saman. Summa hvarfefnanna er
dregin frá summu myndefnanna.`, `Stuðlana vantar: hvert ΔH°f er margfaldað með stuðli
efnisins í jöfnunni.`, `Þetta er summa myndefnanna. Summu hvarfefnanna á eftir að draga
frá.`, and on the item worked backwards `Þetta er 2 × ΔH°f(CO). Deildu með stuðli efnisins
í jöfnunni.` and `Formerkið er öfugt. Leystu jöfnuna skref fyrir skref og gættu að mínusnum
framan við summu hvarfefnanna.` A number that matches none gets `Reiknaðu summu
myndefnanna og summu hvarfefnanna hvora fyrir sig, hvert ΔH°f sinnum stuðul sinn, og
dragðu þá seinni frá þeirri fyrri.` or, worked backwards, `Settu þekktu gildin inn í
ΔH°rxn = Σ n·ΔH°f(myndefni) − Σ n·ΔH°f(hvarfefni) og leystu jöfnuna fyrir óþekkta gildið.`
- [ ] **Stig 3 and Varmamælingar, an entry that is not a number:** `Skrifaðu svarið sem tölu í
kJ/mól, t.d. -123,4.` (the unit is the item's).
- [ ] **Varmamælingar, a first wrong number that matches no slip of its problem:** one sentence
      per topic (`varmiMethod` in `src/utils/slips.ts`), each restating the relation the teaching
      page gives. The problems' own slips are from 2026-11-15 and unchanged.
- [ ] **Varmamælingar, the line on its result screen** and the card's eyebrow `Æfing`.
- [ ] **Stig 1, the panel under every item (2026-12-26, PR #331).** All of its text is new:
      the heading `Ástandsfall: tvær leiðir, sama ΔH`, the row `Myndun` with `CO₂`, `H₂O(l)` and
      `NH₃`, the two routes `Í einu skrefi` and `Í tveimur skrefum`, and the rows `Skref 1`,
      `Skref 2` and `Samtals`. Each example says what happens on each route:
  - CO₂: `Kolefnið brennur alveg og verður strax að koldíoxíði, CO₂.` and `Fyrst brennur kolefnið
aðeins að hluta og verður að kolmónoxíði, CO. Síðan brennur kolmónoxíðið og verður að
koldíoxíði, CO₂.` with `CO myndast í skrefi 1 og hvarfast í skrefi 2, svo að það styttist út.`
  - H₂O: `Vetni og súrefni mynda strax fljótandi vatn, H₂O(l).` and `Fyrst myndast vatnsgufa,
H₂O(g). Síðan þéttist gufan og verður að fljótandi vatni, H₂O(l).` with `Vatnsgufan myndast í
skrefi 1 og þéttist í skrefi 2, svo að hún styttist út.`
  - NH₃: `Nitur og vetni hvarfast og verða að ammóníaki, NH₃, eins og í Haber-ferlinu.` and
    `Fyrst rofna tengin í N₂ og H₂, svo að eftir verða stök atóm. Síðan mynda atómin tengin í
ammóníaki, NH₃. Þessi leið er aðeins hugsuð, en ΔH verður samt það sama.` with `Atómin verða
til í skrefi 1 og hvarfast í skrefi 2, svo að þau styttast út.`
  - Under all three: `Báðar leiðir byrja á sömu efnum og enda á sömu efnum, svo að ΔH er það
sama. Vermi (H) er ástandsfall: gildi þess fer aðeins eftir upphafs- og lokaástandi, ekki
leiðinni þar á milli.`

**Lögmál Hess: rulings**

- [x] **The panel under Stig 1 shows its steps, and its switch is gone** (Siggi, 2026-12-26, from
      the live page: "What does "gegnum CO" mean? There are no indicators or stepwise equations
      shown"; PR #331). Each route is written out as equations with ΔH, and the diagram beside
      them is the book's kind, with a level for what is there before, between and after. `Sýna
saman` moved two lines by three units, so both routes simply always show. `Gegnum H₂O(g)`
      meant water vapour and was right, but nothing said so. The game's README has the rest.
- [x] **Stig 2 is a control that stays live, and it has a way past.** Only a combination that
      builds the target is committed, so a puzzle may be checked any number of times and a wrong
      check costs nothing. `Sleppa`, grey, appears after the first wrong check and goes to the
      next puzzle; the one passed is not counted right, so the level still ends `N af 8 rétt`
      rather than `Lokið`. Without it a student stuck on puzzle 3 could not reach the Born-Haber
      puzzles, since the numbered row of puzzles is gone. Say if a stuck student should instead
      be shown the solution, or if the level should end `Lokið`.
      Accepted 2026-12-24 (Siggi, decision card: "Accept both parts"): `Sleppa` stays.
- [x] **The numbered rows are gone from Stig 1 and Stig 2.** Both levels are forward only, as the
      standard's practice loop is. A teacher who wants one puzzle for the class reached
      puzzle 7 by a wrong check and `Sleppa` six times.
      Ruled (Siggi, 2026-12-24, decision card: "Make all eleven"; PR #292): an address opens
      one puzzle of Stig 1 or Stig 2, for a teacher who wants it on the board. The address is
      the game's own with `?stig=1&nr=3` for the third item of Stig 1, or `?stig=2&nr=7` for
      the seventh puzzle of Stig 2: `/efnafraedi/2-ar/games/hess-law.html?stig=2&nr=7`. Stig 1
      has items 1 to 6 and Stig 2 puzzles 1 to 8. `puzzle-address.test.tsx` holds it.
- [x] **How a puzzle opened by its address behaves (2026-12-24, PR #292), five choices the
      card did not ask about.** (1) It is that one puzzle alone, with the tries, hints and
      verdicts it has in the level, and no teaching page before it. (2) It is not the level's
      run: nothing is counted or saved, the button after it reads `Sjá niðurstöður` and the
      screen that follows says `Lokið`, with `Til baka í valmynd` and `Æfa aftur`, which opens
      the same puzzle again. So no new words. Say if a class should instead go straight on to
      the next puzzle. (3) Stig 2's two Ítarefni puzzles are numbers 7 and 8, after the six the
      level counts, and carry their mark. (4) The bar shows the puzzle's place as the level
      shows it: `3/6`, and `1/2` for puzzle 7. (5) A puzzle of Stig 2 shows its sum as it does
      in the level: forming with the cards in puzzles 1 and 2, after the check from puzzle 3,
      and puzzle 3 carries the sentence that says so. `← Til baka` leads to the game's menu,
      and a level opened there is the whole level. An address that names no puzzle the level
      has opens the menu. No page links to these addresses.
      Accepted as built 2026-12-25 (Siggi, decision card: "Accept both parts").
- [x] **Stig 2's target line and the green on a card come only once the puzzle is solved.** After
      a wrong check the staircase used to draw the `Markmið` line; now a wrong check shows the
      summed equation and the sentence, and nothing of the target's ΔH that the strip does not
      already print. Siggi ruled on 2026-12-24 (decision card) that puzzles 1 and 2 show the sum
      as it forms and the later ones only after the check (C31). Built in PR 290 by the thread
      building the new screens; the target line still waits for a solved puzzle in every
      puzzle.
- [x] **Stig 1 keeps its tool on items 2 to 4:** `Snúa við` and `Margfalda með 1, 2, 3` change the
      drawn equation and its ΔH until the answer is out. The item asks what the rule does, so the
      tool can show the answer's number on items 2 and 3. It did before too; say if it should
      wait until the answer is out, which would leave it for after the verdict only.
      Ruled (Siggi, 2026-12-24, decision card: "Make all eleven"; PR #292): on items 2 and 3
      the tool opens after the verdict, the last one, so a second try does not have it either.
      There it is a place to try the rule on the equation just asked about. Item 4 keeps its
      tool until the item is checked, as before: it needs both rules, no single press prints
      its answer, and choosing the two is the question. `tool.test.tsx` holds that a tool is
      live before the try only where one press does not print the right option.
- [x] **Stig 1's first item has two options,** so it has no second try and a wrong pick prints the
      answer at once, as the standard says (two options, one try: Siggi, 2026-12-23, decision
      card).
- [x] **What left the menu:** the box `Hvað er lögmál Hess?` (its three sentences are on Stig 1's
      teaching page) and the closing screen after the third level. Each level ends on its own
      result, and the menu says `N af 3 stigum lokið`.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Varmamælingar' count is on its card,** as the best run, and does not count toward the
      three levels.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Heat keeps its colours in the drawings** (red for heat given off, blue for heat taken up,
      as the book draws them). Red and green left the options, the cards and the totals, where
      they read as wrong and right.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2 has a new layout on a laptop.** The cards with `Athuga` under them on the left; the
      target, the staircase and the verdict on the right, in a column that follows the page. The
      staircase is lower there (177 px on a 1366 by 768 screen, up to 260 on a taller one), the
      running `Heildar-ΔH` is in its title row in place of a box of its own, and each step's ΔH
      is written beside its riser. Until now the target sat above both columns, and choosing a
      card pushed `Athuga` a screen down and the target off the top.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The shared buttons are Icelandic in every language.** This game keeps its language
      switcher, which changes Stig 3's titles, hints and explanations; `Athuga`, `Næsta`,
      `Reyna aftur`, `Vísbending` and the verdict stay Icelandic, as in Oxun og afoxun above.
      Ruled 2026-12-24 (Siggi, decision card: "Remove it: Icelandic only"): the switcher and the
      English and Polish text are gone, and Stig 3 carries its Icelandic text itself (PR
      284).

**Lögmál Hess: hand checks**

- [ ] Play two puzzles of Stig 2 and one item each of Stig 1, Stig 3 and Varmamælingar on a phone
      and on a school laptop, once wrong and once right. In the browser checks at 1366 by 657
      every item of Stig 1, Stig 3 and Varmamælingar and six of Stig 2's eight puzzles had its
      start and `Athuga` on screen as it opened and its verdict with `Næsta` after a check;
      Stig 2 was walked at 1440 by 789 and 1024 by 700 as well, with the same result.
- [ ] **Stig 2's two Born-Haber puzzles on a laptop:** five cards are taller than the screen, so
      `Athuga` is 100 to 220 px under it as the puzzle opens and the cards scroll. The target,
      the staircase and the verdict stay in view beside them. Read the staircase there: five
      steps, each ΔH beside its riser.
- [ ] **On a phone Stig 1 and Stig 3 open one scroll above their action,** as they did before the
      move: Stig 1 opens on the drawing with the options under the screen (a pick brings
      `Athuga` up), Stig 3 on the equation and the table with the field under them.
      Varmamælingar fits whole at 360 by 640, and Stig 2 keeps its target and `Athuga` pinned.
- [ ] **Stig 2 on a phone, puzzles 3 and 6:** the target takes two lines there, the two pinned
      bars together pass the 28 % of the screen they may take, and both let go. The target and
      `Athuga` are then about 1 000 px apart, as before the move; after a check the verdict and
      the row are still brought on screen.
- [ ] With a screen reader, a wrong check in Stig 2: focus moves to the verdict and the summed
      equation is read with it. On a laptop the action row follows the verdict in the tab order
      though it is drawn under the cards.

**Lífræn nafnagift: wording to read**

- [ ] **Stig 1, the reason under each option**, worked out from the level's two tables
      (`quizReason` in the game): `Forskeytið fyrir 2 kolefni er et-.`, `pent- stendur fyrir 5
kolefni.`, `Tvítengi milli kolefna fær viðskeytið -en.`, `et- stendur fyrir 2 kolefni og -an
þýðir eintengi.` for the right name, and for a wrong one only the part that differs: `-en þýðir
tvítengi.` or `próp- stendur fyrir 3 kolefni.` Three more: `Virknihópar fá önnur viðskeyti,
sem koma á Stigi 3. Viðskeytin hér segja til um tengin milli kolefna.`, `Ekkert viðskeytanna
þriggja segir að keðjan sé hringur. Þau segja til um tengin milli kolefna.`, `Endingin -al er
viðskeyti aldehýðs, virknihóps sem kemur á Stigi 3.`
- [ ] **Stig 1's chain page, the line where `Byrja` will stand:** `Prófaðu að breyta fjölda
kolefna og tengi (1/2)`.
- [ ] **Stig 2's teaching page, `Nafnareglur`:** `Nafn sameindar er lesið af byggingu hennar, einn
hluta í einu.`, then the three rules the level already had, each with a worked example: `Þrjú
kolefni gefa próp-, og öll tengin eru eintengi: -an. Nafnið er própan.`, `Fimm kolefni gefa
pent-, og tvítengið gefur -en. Númeraðu keðjuna svo tvítengi/þrítengi fái lægstu tölu: frá
vinstri byrjar tvítengið á kolefni 2, frá hægri á kolefni 3. Talan stendur á undan
viðskeytinu, með bandstriki báðum megin. Nafnið er pent-2-en.`, `Lengsta keðjan hefur fimm
kolefni: pentan. Á kolefni 2 er metýlhópur, talið frá þeim enda sem gefur lægri tölu. Nafnið er
2-metýlpentan.` The third rule's heading is new: `Hliðarhópur fær tölu kolefnisins sem hann er
tengdur við`. (The second example as it reads since C53.)
- [ ] **Stig 2, a wrong first try** says which part of the name to look at again, one sentence a
      part (`nameHint` in the game): `Forskeytið ræðst af fjölda kolefna í keðjunni. Teldu kolefnin
á myndinni.` (for a branched molecule `Forskeytið telur kolefnin í lengstu keðjunni, ekki öll
kolefnin í sameindinni.`), `Viðskeytið ræðst af því hvort tengin milli kolefnanna eru öll
eintengi, eða eitt þeirra tvítengi eða þrítengi.`, `Talan segir á hvaða kolefni tví- eða
þrítengið byrjar, talið frá þeim enda sem gefur lægri tölu.`, `Í keðju með fjórum kolefnum eða
fleiri þarf tölu sem segir hvar tví- eða þrítengið byrjar.`, and four more for a number that
      is not needed and for a side group left out, added, misnamed or misplaced.
- [ ] **Stig 2, the reason under a right name and after a second wrong try:** `bút (4 kolefni) +
staðsetningartala 2 + en (tvítengi).`, and for a branched molecule `bút (4 kolefni) + an
(eintengi) + metýlhópur á kolefni 2. Forskeytið telur kolefnin í lengstu keðjunni, 4, ekki öll
5 kolefnin í sameindinni.` The second wrong try prints `Rétt svar: bút-2-en.` first. (The
      order of the parts and the name's form are C53's.)
- [ ] **Stig 2, typed text that is no name of this kind** is asked for again and uses no try:
      `Þetta er ekki nafn sem leikurinn getur lesið. Nafn er forskeyti og viðskeyti, með tölu á
undan viðskeytinu ef hennar þarf, til dæmis hex-2-en.`
- [ ] **Stig 3, a reason for each of the 41 wrong options**, by the option's own text
      (`WRONG_OPTION_REASONS` in the game). A group by the mark that tells it apart: `Aldehýð hefur
C=O í enda keðju, með vetni á sama kolefni.`, `Ketón hefur C=O á kolefni inni í keðju, milli
tveggja kolefna.`, `Í amíni er nitrið tengt kolefni sem ber ekkert C=O.` A name by its formula
      and a formula by its name: `Etanal er CH₃CHO: tvö kolefni, aldehýð.`, `CH₃CH(OH)CH₃ er
própan-2-ól: –OH er á kolefni 2.`, `Etanon er ekki til: í ketóni er C=O milli tveggja kolefna,
svo að kolefnin eru minnst þrjú.` Cis and trans: `Í trans-bút-2-eni eru metýlhóparnir hvor
sínum megin við tvítengið.`, `Tvítengi er styttra en eintengi, og lengd tengis ræður engu um
fjölda hverfa.`, `Hóparnir hrinda hver öðrum frá í bútani líka, og samt er bútan aðeins ein
sameind.`
- [ ] **Byggja sameindir, its teaching page `Úr nafni í byggingu`:** `Nafnið segir allt sem þarf
til að byggja keðjuna. Lestu það í þremur hlutum.`, then hex-2-en read as `hex- er forskeytið:
sex kolefni í keðjunni.`, `-en er viðskeytið: eitt tvítengi, hin tengin eru eintengi.`, `-2- er
staðsetningartalan og stendur á undan viðskeytinu: tvítengið byrjar á kolefni 2, svo að það er
milli C2 og C3.`, and under `Svona byggir þú keðjuna` three lines, the last `Það skiptir ekki
máli frá hvorum enda þú telur: í hex-2-eni má tvítengið standa milli C2 og C3 eða milli C4 og
C5, sameindin er sú sama.`
- [ ] **Byggja sameindir, a wrong first try**, one sentence for each thing that does not fit:
      `Fjöldi kolefna passar ekki við forskeyti nafnsins.`, `Tengin í keðjunni passa ekki við
viðskeyti nafnsins.`, `Tengið er ekki þar sem talan í nafninu segir. Talan segir á hvaða
kolefni tengið byrjar, talið frá þeim enda sem gefur lægri tölu.`
- [ ] **Byggja sameindir, the other verdicts:** right, `Bút-2-en hefur 4 kolefni og tvítengi á
stað 2.`, with `Þú settir tengið milli C3 og C4: talið frá hinum enda keðjunnar er það á stað
1.` when the chain was built from the other end; a second wrong try, `Rétt svar: 3 kolefni og
eingöngu eintengi.` and the name read out, `próp- stendur fyrir 3 kolefni og -an þýðir
eintengi.` (with `Talan 2 segir að þrítengið byrji á kolefni 2.` where the name has a number).
- [ ] **The menu:** the cards' lines, `Forskeytið segir fjölda kolefna og viðskeytið tegund
tengja. Prófaðu það á keðju og svaraðu svo tíu spurningum.`, `Nefndu fimmtán teiknaðar
sameindir: settu nafnið saman úr hlutum eða skrifaðu það.`, `Fimm virknihópar, nöfn þeirra og
formúlur. Eter, amín og amíð fylgja sem ítarefni, ásamt cis og trans.` (Stig 3's line since
      PR 287), and for Byggja sameindir `Úr nafni í byggingu` over
      `Lestu nafnið og byggðu keðjuna: réttan fjölda kolefna og tví- eða þrítengi á réttum stað.`
- [ ] **Stig 2's hints are three new sentences** (2026-12-24, PR #288), one for each
      kind of molecule. A plain chain: `Teldu kolefnin í keðjunni: fjöldinn ræður forskeytinu.
Skoðaðu svo tengin á milli þeirra: þau ráða viðskeytinu.` A chain that takes a number:
      `Teldu kolefnin og finndu tvítengið. Keðja með fjögur kolefni eða fleiri þarf
staðsetningartölu: númeraðu frá þeim enda sem gefur tvítenginu lægri tölu.` (`þrítengið`,
      `þrítenginu` for a triple bond). A branched one: `Finndu lengstu kolefniskeðjuna: hún ræður
forskeytinu. Hliðarhópurinn fær tölu kolefnisins sem hann situr á, talið frá þeim enda sem
gefur lægri tölu.`
- [ ] **Byggja sameindir's hints are two new sentences** (same PR). A name without a number:
      `Lestu nafnið í tveimur hlutum. Forskeytið segir hve mörg kolefni eru í keðjunni og
viðskeytið hvaða tengi eru á milli þeirra.` A name with one: `Lestu nafnið í þremur hlutum.
Forskeytið segir hve mörg kolefni eru í keðjunni, viðskeytið hvaða tengi er í henni og talan
á milli þeirra tveggja á hvaða kolefni það tengi byrjar.`

**Lífræn nafnagift: rulings**

- [x] **Byggja sameindir has a card of its own** (`Æfing`), where it was the second of two modes
      behind Stig 2, and Stig 2 is the fifteen molecules alone. A saved Stig 2 result out of 10
      was a Byggja run, so it moves to the new card once and Stig 2 then shows `Lokið` without a
      count. Byggja does not count toward the three levels.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2 and Byggja sameindir open on a teaching page.** Both went straight to their first
      item. Stig 1's fourteen cards, one prefix at a time, are three pages (the ten prefixes as a
      table), and Stig 3's nine cards are three pages, four groups to a page.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The `Minnisblað` under Stig 1's questions is gone.** It listed the first six prefixes and
      the three endings, which is the answer to six of the ten questions outright. The tables are
      the level's first two pages. Stig 2 keeps `Nafnareglur`, Stig 3 `Virknihópar og
nafnhlutar` (each group's formula and the part of a name it gives) and Byggja its
      `Minnisblað` of prefixes, under the item and closed on a phone until opened: there the
      table is a tool and the question is reading a drawing, a formula or a name. Say if any of
      them should go as well.
      Accepted 2026-12-24 (Siggi, decision card: "Accept both parts"): Stig 1's stays gone and
      the others stay.
- [x] **Stig 2 no longer says what family a molecule is.** The badge `Alkan`/`Alken`/`Alkýn`, the
      card's colour by family and the legend under it gave the ending away before the question.
      The drawing and the formula are left.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Byggja's card shows the name only.** The formula under it gave the number of carbons, and
      the chips `Auðvelt`/`Miðlungs`/`Erfitt` are gone.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Second tries everywhere, and the answer stays where it was built.** Stig 1 and Stig 3 had
      one try, graded on the tap; an option is now picked and checked with `Athuga`, and a wrong
      choice is cleared. In Stig 2 and Byggja the name or chain stays for the second try. Stig 2
      used to print the right name before `Reyna aftur`, so only a first try counted there; a
      right second try now counts, as in every game on the standard.
      Accepted in bulk 2026-12-24 (Siggi, decision card); the tries are as he ruled on 2026-12-23.
- [x] **Stig 2's first verdict names the parts that are wrong** (prefix, ending, number, side
      group), never the count or the ending itself. With two parts wrong it gives both sentences.
      Say if it should say less (that the name is wrong, and nothing more).
      Accepted in bulk 2026-12-24 (Siggi, decision card); it is also what his ruling of 2026-12-23
      on first verdicts asks: what is wrong with the student's own answer, never the answer itself.
- [x] **Stig 2's hints state part of the answer** (each molecule's own, as before: the number of
      carbons and the bond). A hint changes nothing in the count, as before (C3). **Not yet held
      to the rule of 2026-12-23** (a right answer after a hint that leaves no chemistry to do is
      not counted): several of Stig 2's hints give the prefix and the ending outright
      (`2 kolefni + eintengi = et + an`), and Byggja sameindir's give the chain to build
      (`próp = 3 kolefni, an = eintengi`). To be built when the game is next changed, and listed
      here until then. **Held to the rule on 2026-12-24 (Siggi, decision card of 2026-12-23: "One
      rule in every game"; PR #288), as Hvarfhraði's Stig 1 was: a weaker hint, and
      the count left alone.** Both sections' hints now say where to look and which rule applies,
      and follow from the molecule or the name, so none is typed per item (`hintFor` in each
      file). `hints.test.tsx` fails on a hint with a digit, a name or a part of one. What the old
      hints said comes after the verdict, as it already did (`explainName`).
- [x] **Which way the rule was applied here** (PR #288). The ruling names two cures: a
      weaker hint where the hint stated the answer, and an answer not counted after a hint that
      leaves only arithmetic. These hints stated the answer, so they were weakened. The other
      reading keeps the old hints and stops counting an answer after one. Say if you want that
      instead. 2-metýlprópan's hint also said `Sama summuformúla og bútan!`; that sentence now
      stands under its verdict, since before the answer it reads as a nudge towards bútan.
      Accepted as built 2026-12-25 (Siggi, decision card: "Accept both parts").
- [x] **A typed name is read by its parts, so more spellings are right than before:** `1-búten`
      beside `bút-1-en`, a space or a hyphen after `metýl`. Accents and capitals were already
      ignored. (Since C53 `bút-1-en` is the form the game writes, and `1-búten` the other one it
      reads.)
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **What left the menu:** the box `Hvað er IUPAC nafnakerfið?` with its two cards (now Stig 1's
      first page), the table of prefixes under the cards, and the screen `Þú hefur lokið öllum
stigum!`. The menu shows `3 af 3 stigum lokið` and the reset.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A teaching page's `Áfram` ignores a second press within 400 ms**, so a double tap turns
      one page. No other game's teaching pages do this yet; say if they should.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Colours.** The chain's double bond is sky and its triple bond purple (they were green and
      purple), Stig 2's parts are sky, grey and teal, and the functional-group cards have no
      colour of their own. Green and red are the verdict's alone.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **Stig 2's switch between the two ways to give a name (`Skipta í skrifa-ham`) stands under
      `Athuga`**, where it stood between the molecule and the parts. That is what lets the
      molecule, the parts and `Athuga` share one phone screen, so the row with `Athuga` is no
      longer pinned to the bottom of the screen, where it lay over the name's slots as a
      molecule opened. Say if the switch should be easier to find.
      Accepted in bulk 2026-12-24 (Siggi, decision card).

**Lífræn nafnagift: hand checks**

- [ ] Play two items of Stig 1, Stig 2 (once by parts and once typed), Stig 3 and Byggja sameindir
      on a phone and on a school laptop, once wrong twice and once right. In the browser checks
      every item of all four had its start and `Athuga` on screen as it opened, and its verdict
      with `Næsta` after each check, at 360 by 640 in both fonts and at 1366 by 657 and 1440 by
      789, but for the one case below.
- [ ] **Stig 2 by parts on a phone, with the hint open** (2026-12-24, PR #288): the new
      hints are four or five lines where the old ones were one or two. At 360 by 640 and 390 by
      664 the hint, the parts and `Athuga` are all on screen (`Athuga` ends 8 px above the lower
      edge), and the drawing above the hint is scrolled out but for its formula. The hint says to
      count the carbons, so a student scrolls back up to do it. Open one and say if that is too
      much; a shorter sentence would bring a row of the drawing back.
- [ ] **Stig 3 on a phone, the question `Hvers vegna eru til tvær hverfur af bút-2-eni en aðeins
ein af bútani?`:** after a second wrong try the verdict is taller than the screen, so the
      question is above it and the verdict stands from the top down to `Næsta`.
- [ ] **Stig 2 by parts on a laptop:** the parts are the small chips a phone has, in two rows, and
      the name as built is one line. That is what puts `Athuga` on a 1366 by 768 screen beside
      the molecule; before, its lower edge was under the screen as every molecule opened. Look at
      it once.
- [ ] **A short phone (375 by 548):** Stig 1 and Byggja sameindir fit whole. Stig 2 by parts opens
      on the parts down to `Athuga`, with the top 40 to 70 px of the molecule's card (its
      heading) above the screen and the drawing, the parts, the slots and `Athuga` on it. The
      browser checks held Stig 2 at this size while its row was pinned and no longer do. A first
      verdict in typed Stig 2 and six verdicts of Stig 3 have the top 2 to 75 px of the question
      above the screen, the verdict and `Næsta` on it.
- [ ] **Stig 2 by parts with the keyboard and a screen reader:** a part is picked with Enter and
      placed with Enter on its slot; after `Athuga` focus moves to the verdict, and after `Reyna
aftur` to the name as built.

**Short answers centred again (2026-12-23): rulings and a hand check**

The moves above left short answers at the left edge of their option in five screens, and 14 px on
a phone, where they had been centred and 18 px: the classes meant to centre and size them were
handed to the shared option list and lost to its own (`OptionList` now has `centered` and `large`
for this). Measured in a browser before and after at 360 by 640 and 1366 by 768.

- [ ] **Look once** at an item of each: Gildisrafeindir og jónir (numbers, configurations and the
      drawn Lewis symbols), Oxun og afoxun Stig 2 (the two species) and Kerspenna (`Já` and
      `Nei`), Lewis-formúlur Stig 3 (the formal charges) and Lífræn nafnagift Stig 1 and Stig 3.
      The answer should stand in the middle of its box.
- [ ] **Weight and size, not as before the move:** the two species in Oxun og afoxun Stig 2 and
      the options of Lífræn nafnagift Stig 1 were bold, and are now semibold like every other
      option. Lífræn nafnagift Stig 1's were also 18 px and are 14 px on a phone and 16 px on a
      laptop, as its Stig 3's are, since the two levels share one screen. Say if either should go
      back.

**Nærmynd on a laptop (2026-12-24): three choices and a hand check**

Siggi reported on 24 December that pH Títrun's Nærmynd needed scrolling on his laptop and that the
page jumped on `Áfram`. The three Year 2 views were measured at 1366 by 657 the same day:
Oxun og afoxun hid the table of amounts under its beaker, Millisameindakraftar hid two of the four
alcohols on step 3, and in all three `Áfram` stood up to 116 px higher or lower from one step to
the next. Since PR #299 they follow the pattern the Year 3 views took in PR #295: each scene is as
tall as the screen and stands at its top, with the step buttons at its foot. Measured from 1024 by
600 to 1920 by 969 in both fonts; a phone is unchanged.

- [ ] **Look once on the school laptop** at Nærmynd in Hvarfhraði, Oxun og afoxun and
      Millisameindakraftar: make the prediction and step through the five scenes. Each scene
      should be whole on screen, and `Áfram` should not move or move the page.
- [x] **The bar `Nærmynd`, the heading and the step chips are above the screen while a scene
      shows.** The scene's own numbered heading (`2. Rafeindir flytjast`) says where the student
      is, and scrolling up shows the rest. Say if the step chips should stay in sight.
      Accepted as built 2026-12-25 (Siggi, decision card: "Accept both parts").
- [x] **A short scene leaves white space above the buttons.** That is the price of buttons that
      stay in one place; the drawings are as large as the screen allows.
      Accepted as built 2026-12-25 (Siggi, decision card: "Accept both parts").
- [x] **The scenes are wider than the prediction before them** (the card grows from 896 to
      1152 px as the prediction is left), and Millisameindakraftar's four alcohols stand in one
      row from 1280 px wide, two by two on a narrower laptop.
      Accepted as built 2026-12-25 (Siggi, decision card: "Accept both parts").

### C53. Lífræn nafnagift writes names by the class booklet's rules (2026-12-23)

Siggi's ruling, 2026-12-23: "Use the IUPAC numbering and hyphen rules, and the Icelandic endings,
per the booklet." The booklet is the class's naming handout for the IUPAC week (_Lífræn efnafræði
– Nafnakerfið (2. bekkur), styttri útgáfa_). Until then the game wrote the textbook's forms. It
is applied in one change to every section that prints a name (Stig 1 to 3, Byggja sameindir and
the Sameindasmiður), so that no build prints two forms. Lengsta keðjan names branched alkanes
only, which already agreed. Detail: the game's README, "How names are written". The game's
`name-form.test.ts` holds every name it prints to the three rules.

- **The number stands directly before the part it places:** `bút-1-en`, `pent-2-ýn`,
  `própan-1-ól`, `cis-bút-2-en`, `3-metýlbút-1-en`, where the game had `1-búten`, `2-pentýn`,
  `1-própanól`, `cis-2-búten`, `3-metýl-1-búten`.
- **A hyphen stands only between a number and a letter:** `2-metýlpentan`, as before.
- **The booklet's endings:** `-on` and `-at` (`própanon`, `metýletanat`), where the game had `-ón`
  and `-óat`.
- **A typed name is right in either form:** `1-búten` as well as `bút-1-en`, with or without a
  hyphen after `metýl`.

**How the ruling was read: say if any of it is wrong**

- [x] **No hyphen between a side group and its chain.** The booklet writes `2-metýl-pentan` and
      `3,5-dímetýl-hex-1-en`; the game writes `2-metýlpentan` and `3-metýlbút-1-en`, by IUPAC's
      rule that a hyphen joins a number and a letter only. Read as ruled (2026-12-24): it is the
      hyphen rule Siggi's own sentence names ("the IUPAC numbering and hyphen rules"), and he
      called the readings put to him fine the same day. He was not asked this one by itself.
- [x] **An ester is one word:** `metýletanat`, `etýlmetanat`. The booklet writes its own with a
      capital and a hyphen (`Etýl-4-etýl-hexanat`), and the book writes `metýletanóat` as one
      word. Confirmed (Siggi, 2026-12-24, project chat: "Your assumptions are fine.").
- [x] **Left as they were, since the ruling names numbers, hyphens and endings:** the family word
      `Ketón` on its card and in running text (`í ketóni`; the booklet writes `keton` and, once,
      `ketóna`), the stem `nón-` (`nónan`; the booklet `nonan`), `karbónýlhópur` (the booklet
      `karbonýl-`), the common names `asetón`, `metýlasetat` and `etýlasetat`, and the names of
      the groups the booklet leaves out (`metoxýetan`, `metýlamín`, `etanamíð`). Confirmed for
      `Ketón` and `asetón`, which keep the book's spelling (Siggi, 2026-12-24, project chat:
      "Your assumptions are fine."); `nónan` and `karbónýlhópur` are the same choice.
- [x] **Stig 2's name builder has its parts in the order of the name:** `bút-`, then the number,
      then `-en`. The number's part reads `-1-`, `-2-` or `-3-`; it read `1-`, `2-`, `3-` and
      stood first.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **The reason under a name lists its parts in the order they are written:**
      `bút (4 kolefni) + staðsetningartala 2 + en (tvítengi).` The number came last.
      Accepted in bulk 2026-12-24 (Siggi, decision card).
- [x] **A name that opens a sentence takes a capital:** `Bút-2-en hefur 4 kolefni og tvítengi á
stað 2.`, `Própan-1-ól er CH₃CH₂CH₂OH: þrjú kolefni, alkóhól.`, `Bút-2-ýn hefur þrítengi,
ekki tvítengi.` Stig 3's question `Hvaða formúlu hefur PRÓPAN-1-ÓL?` keeps the capitals
      its questions already had.
      Stays (Siggi, 2026-12-24, on the choices of words put to him: "I agree with your
      recommendations, except for B4", and this was not B4).

**Wording to read** (Claude's draft, where a sentence was written anew and not only its name)

- [ ] **Where the number stands, said four times:** Stig 1's note, `Fyrir 4+ kolefni birtist
staðsetningartala tvítengis/þrítengis á undan viðskeytinu`; Stig 2's second rule, `Fyrir 4+
kolefni með tvítengi/þrítengi, bættu við staðsetningartölu á undan viðskeytinu`, and in its
      worked example `Talan stendur á undan viðskeytinu, með bandstriki báðum megin. Nafnið er
pent-2-en.`; Byggja sameindir's teaching page, `-2- er staðsetningartalan og stendur á undan
viðskeytinu: tvítengið byrjar á kolefni 2, svo að það er milli C2 og C3.`; and Stig 2's
      answer to text it cannot read, `Nafn er forskeyti og viðskeyti, með tölu á undan viðskeytinu
ef hennar þarf, til dæmis hex-2-en.`
- [x] **Byggja sameindir's hints read the name in its own order:** `bút = 4 kolefni, -1-en =
tvítengi á stað 1`, `pent = 5 kolefni, -2-ýn = þrítengi á stað 2`. They had `1- = tvítengi á
stað 1, bút = 4 kolefni`. **Gone 2026-12-24 (PR #288):** these hints were the
      chain to build, so they are replaced by two sentences on how a name is read, listed in
      C35.
- [ ] **The ester's card:** `Myndast úr karboxýlsýru og alkóhóli. Alkýlhópur alkóhólsins kemur
fyrst, svo sýran með -at í stað -sýra: etansýra og metanól gefa metýletanat
(metýlasetat).`, and under its question `Sýruhlutinn CH₃COO– kemur úr etansýru (etanat) og
metýlhópurinn úr metanóli = metýletanat, líka kallað metýlasetat. Etýlmetanat væri
HCOOCH₂CH₃, úr metansýru og etanóli.`
- [ ] **Names in the dative, with the ending on the last part:** `í hex-2-eni`, `af bút-2-eni`,
      `Í trans-bút-2-eni`, `Í pent-1-eni`, `Í bút-1-eni`.

**Hand check**

- [x] On a phone a name written with hyphens can break at one where a line of running text ends
      (`própan-2-` and `ól` on the next line). The names on the teaching pages are kept on one
      line (the three that close Stig 2's worked examples, where `pent-2-en` broke at 360 px,
      Stig 3's cis and trans page and Byggja sameindir's page), and a name a student is asked
      about stands alone on a line or in an option and does not break. A name inside a verdict's
      explanation can still break. Say if those should be kept whole too.
      **Changed 2026-12-25, PR 321 (Siggi, decision card): every verdict's explanation keeps a
      numbered name whole**, in all three levels, Byggja sameindir and the eight practices.

### C56. Lífræn nafnagift: what the naming booklet teaches and the game lacked (2026-12-23)

Siggi's ruling, 2026-12-23, on the card "Add the booklet's missing topics to Lífræn nafnagift
before 26 January?": "All of it, hydrocarbons first", as new practices in the booklet's order: two
different side groups, rings, branched alkenes and dienes, benzene, then the five families with
numbers and precedence. The IUPAC week is 26 to 30 January. Detail: the game's README,
"Ólíkir hliðarhópar and Hringir", "Tvítengi og þrítengi and Bensen" and "Alkóhól, aldehýð og
ketón and Karboxýlsýrur og esterar".

- **Built (PR 287): the first two practices**, `Ólíkir hliðarhópar` and `Hringir`, two
  `Æfing` cards on the menu. Each opens on one prediction and then poses six line drawings in a
  fixed order. For each the student marks the chain or ring the name is built on, numbers it and
  puts the name together part by part. A naming engine works every name, numbering and hint out
  from the structure, so no name is typed into the data.
- **Built (PR 287): the next two practices**, `Tvítengi og þrítengi` and `Bensen`, on the
  same screen and steps. The first poses a tvítengi, a þrítengi, two tvítengi, one of each and a
  ring with a tvítengi, each with side groups. The second poses bensen with one and two side
  groups, and then a chain longer than the ring, where the ring is the side group `fenýl`.
- **Built (PR 287): the last two practices**, `Alkóhól, aldehýð og ketón` and
  `Karboxýlsýrur og esterar`, two more `Æfing` cards after Stig 3, on the same screen and steps.
  The first poses an OH group and its number, one that takes the low number from a side group,
  two OH groups, an aldehýð, a ketón on a ring, and a ketón with an OH group. The second poses two
  sýrur, two esterar, and a sýra with an OH group and one with a second C=O, each of those named
  as a side group. The booklet teaches all of it, so none of it carries the Ítarefni mark. With
  this everything the ruling asked for is built, the menu has eleven cards, and Lengsta keðjan
  stands beside Stig 2 (C37).

**Examples in the booklet that break its own rules: say how each should read**

Found when the engine named the booklet's examples (`iupac.test.ts`). None is in the six
practices built.

- [x] **`2-fenýl-4-pentýl-nonan`** (exercise d under the aromatics) is not named on its longest
      chain: the pentyl group and the far end of the chain make eleven carbons in a row.
      **Stays out of the game: accepted 2026-12-26 (Siggi, decision card: "The booklet's five
      wrong names stay out of the game."). The same for the next three boxes.**
- [x] **`1-etýl-4-fenýl-hringpenten`** (exercise i) is named on the ring of five, with the larger
      ring, bensen, as a side group. The engine names a molecule on its larger ring and refuses
      this one. Say if the class should meet a name of this kind. **It does not (2026-12-26).**
- [x] **Two names cite their side groups out of the alphabet's order:**
      `4-hringhexýl-3-oxó-2-metýl-pentanal` and `3-oxó-4-metýl-hexansýra`, where `metýl` comes
      before `oxó`. **Out (2026-12-26).**
- [x] **`fenýl-etanal`** has no number. The game would write `2-fenýletanal`, a number wherever a
      chain has more than one carbon a group could sit on. **Out (2026-12-26).**
- [x] **Dienes are written two ways:** `pent-1,3-díen` and `okt-2,4-díen`, and
      `3,3,4 trímetýl-hexa-1,4-díen`. The game writes `penta-1,3-díen`, IUPAC's form, with the `a`
      the booklet's third example has. Confirmed 2026-12-24 (Siggi, in the project chat: "Your
      assumptions are fine", of a list that named `penta-1,3-díen`). The one diene posed
      (`3-metýlhexa-1,4-díen`) still offers only stems with the `a` (`penta`, `hexa`, `hepta`), so
      the spelling itself is not asked.
- [ ] **Spelling that differs inside the booklet:** `hýdroxý` and `hydroxý`, `oxó` and `oxo`. The
      game writes `hýdroxý` and `oxó`.
- [x] **The stem for nine carbons** is `non` there (`Nonan`, `non-3-ýn-1-ól`) and `nón` in the
      game and the book. No molecule of the six practices has more than eight carbons in its chain,
      so neither is printed there. C53 has the same question.
      **`nónan` and `nón-` stay: accepted 2026-12-25 (Siggi, decision card).**

**Choices made in building: say if any is wrong**

- [x] **Numbers by the first point of difference.** The booklet numbers a chain from the end
      nearer its first side group, and a ring so that the sum of the numbers is lowest. The engine
      takes the lowest number at the first place two numberings differ, which is IUPAC's rule and
      agrees with the booklet's for a chain. The molecules of all four practices were chosen so
      that the sum rule gives the same numbers (`naming-practice.test.ts`), bensen's side groups
      included, and the hints say `lægstu mögulegu tölur` and never name a sum.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Ring or chain: the one with more carbons gives the name.** The booklet shows it by
      example only (`2-hringbútýl – pentan`). A ring and a chain of equal size are not posed.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A number on a lone side group of a ring is marked wrong**: `1-metýlhringpentan` for
      `metýlhringpentan`. The first verdict says
      `Tala er aðeins skrifuð þegar staðirnir eru ólíkir.` and
      `Á hring með einn hliðarhóp eru allir staðir eins.`
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A name is built from chips, never typed**, each part from three to five choices. A wrong
      name keeps its parts for the second try.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The same six molecules in the same order on every run**, from the plain case to the ones
      the rule is for. Lengsta keðjan draws five of eight at random.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What counts:** the name right on the first or second try, the chain or ring found in at
      most two tries, the numbering in one (two on a ring). The run ends in `N af 6 rétt`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **One rule is not built, so one kind of molecule cannot be posed:** two chains of the same
      length where the one with more side groups gives the name (`3-etýl-2-metýlpentan`). Say if
      the class meets it.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Drawing a molecule from its name**, the booklet's last kind of exercise, is not built.
      Byggja sameindir does it for unbranched chains only. Say if it is wanted for these names.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **`hliðarhópur`, where the booklet says `aukahópur`.** By the ruling of 2026-12-23 on
      worksheet words (the games' word, the worksheet's named once), the first practice's
      explanation says `Ólíkir hliðarhópar (í heftinu: aukahópar)`. The booklet's `aðalnafn` is
      not used: the parts of a name are headed `Tölur`, `Hliðarhópur`, `Keðja` (in Hringir
      `Keðja eða hringur`) and `Ending`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **`beinagrindarmynd`** for a line drawing, the book's word. `ordabok.md` has no entry for
      it, nor for a side group or a ring alkane.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Choices made in Tvítengi og þrítengi and Bensen: say if any is wrong**

- [x] **The chain is the longest one the tengi is in.** That is the rule schools teach and the
      1993 IUPAC rule. The 2013 recommendations take the longest chain first, tengi or not. Every
      molecule posed is one where both give the same chain (`naming-practice.test.ts`), so neither
      reading marks a student wrong. Say which the class uses, since it decides which molecules
      may be added later.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A tengi's number is a part of the name of its own**, in front of the ending, and
      `engin tala` is among its choices. So `3-etýlpenten` is a wrong name, with the hint
      `Tvítengi eða þrítengi í keðju fær tölu í nafninu`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A tvítengi in a ring gets no number**: `3-metýlhringhexen`, as the booklet writes
      `hringpenten`. `3-metýlhringhex-1-en` was marked wrong until 2026-12-25.
      **Changed 2026-12-25, PR 321 (Siggi, decision card): both names count.** The game goes on
      printing the booklet's form, and tells a student who wrote the 1 that it may stand there.
- [x] **A ring with a tvítengi is numbered across it**: the two carbons of the tvítengi are 1 and
      2, and the side group then gets the lowest number. A wrong start is told
      `Í hring með tvítengi er talið yfir tvítengið: kolefnin tvö við það eru númer 1 og 2.`
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **One side group on bensen gets no number** (`etýlbensen`), as the booklet says.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A benzene ring is not named until the student names it.** The questions and the spoken
      descriptions of a drawing say `hringurinn` and `hringur sem hringur er teiknaður inni í`.
      The menu card and the section's title do say `Bensen`, and the card says what the drawn ring
      is. Say if the items should name it too.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Benzene is worded after the booklet:** the ring drawn inside the ring of six
      `táknar tvítengi og eintengi til skiptis sem flakka stöðugt um hringinn`. The booklet points
      to `flökkumyndir`; the games' word for those is `vokmynd` (ruled 2026-10-01), and neither
      word is printed here.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The opening of Bensen offers `fenýlmetan`** as the third name, beside `metýlhringhexan`
      and `metýlbensen`. It is not a name anyone writes; it is there so that `fenýl` is met before
      the last two molecules.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Choices made in the two practices on the families: say if any is wrong**

- [x] **Which group gives the ending.** The booklet orders the families from the least to the
      most important: alkóhól, keton, aldehýð, esterar, karboxýlsýrur. The engine follows that
      order, and where two different groups meet, the hint under a wrong ending states it. Three
      of the twelve molecules pose it: `4-hýdroxýpentan-2-on`, `3-hýdroxýbútansýra` and
      `4-oxópentansýra`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **`aðalhópur` for the group the name ends on**, the booklet's word
      (`Ef OH hópur er ekki aðalhópur … þá verður hann aukahópur`). Any group with oxygen is a
      `virknihópur`, the glossary's word, and the booklet's `virki hópurinn` is named once, in the
      first opening. A group that gives way is a `hliðarhópur`, as every group in front of a name
      is in this game. The booklet's `karbonýlhópur` is not used: the screens write `C=O`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The group's number is a part of the name of its own**, in front of its ending, with
      `engin tala` among its choices, as a tengi's number is. So `2-metýlbútan-1-al` is a wrong
      name, with the hint `Hópur sem getur aðeins verið á enda keðju er alltaf á kolefni 1.`
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A ketón in a ring gets no number**: `2-metýlhringpentanon`, as the booklet writes
      `hringpentanon`. `2-metýlhringpentan-1-on` was marked wrong until 2026-12-25. It is the
      same choice as for a ring's tvítengi above.
      **Changed 2026-12-25, PR 321 (Siggi, decision card): both names count.** A ring with one
      side group and nothing else (`metýlhringpentan`) still gets no number.
- [x] **The carbon of C=O or COOH counts in the chain.** In an ester the chain is the part the
      C=O is in, and carbons marked on both sides of the oxygen are told that it cuts the chain
      in two.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **An ester's name is one word**, the group beyond the oxygen first and without a number:
      `etýletanat`, `etýl-2-metýlprópanat`, where the hyphen stands only before the number.
      Confirmed 2026-12-24 (Siggi, in the project chat: "Your assumptions are fine", of a list
      that named an ester as one word).
- [x] **The numbering step is skipped where the name writes no number**: `bútansýra` and
      `etýletanat` go from the chain straight to the name.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **All five endings are offered, and both `hýdroxý` and `oxó`**, so the choices do not give
      the family away. A part has five choices at most, so where a molecule has two OH groups the
      ester's ending makes room for `díól`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What is not posed.** No molecule has both oxygen and a tvítengi, a þrítengi or a benzene
      ring, though the booklet has such names (`hex-4-en-2-ól`, `4-hýdroxý-hex-2-enal`,
      `Bútýl-4-oxó-pent-2-enat`). Nor is an OH group on a ring (`hringhexan-1,2-díól`) or three OH
      groups (`hexan-1,2,4-tríól`). Say if the class should meet any of these in the game.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The menu has eleven cards**: three levels and eight `Æfing` cards, each practice beside
      the level it exercises. A phone scrolls through them. Say if they should stand under
      headings, as the Year 1 hub lists its games under its two courses.
      **Changed 2026-12-25, PR 321 (Siggi, decision card): two headings**, `Vetniskolefni` over
      the first eight cards and `Virknihópar` over the last three. The order is unchanged.

**Wording to read in the changes of 2026-12-25** (Claude's draft, PR 321)

- [ ] **The menu's two headings:** `Vetniskolefni` and `Virknihópar`. The second is also the line
      under Stig 3's title.
- [ ] **When a student writes the 1 in a ring's name**, after the name as the booklet has it:
      `Líka má skrifa töluna 1, eins og þú gerðir: 3-metýlhringhex-1-en.`
- [ ] **The hints on any other number in a ring:**
      `Talan framan við endinguna segir hvar tvítengið er.` then
      `Í hring er það alltaf á milli kolefna 1 og 2.`, and
      `Talan aftast í nafninu segir á hvaða kolefni aðalhópurinn er.` then
      `Í hring er númerað frá kolefninu sem hann er á.`
- [ ] **The two explanations** end on `talan er óþörf` for a ring, where they said that it is not
      written: `Í hring er númerað frá kolefninu sem hann er á, svo að talan er óþörf.`
- [ ] **The drawings of the predictions on Hringir and Bensen**, read out by a screen reader, now
      give their counts in words, as the other drawings do.

**Wording to read in the two practices on the families** (Claude's draft)

- [ ] **The two cards:** `Alkóhól, aldehýð og ketón`, `OH-hópur og C=O` and
      `Finndu keðjuna sem OH-hópurinn eða C=O er á, númeraðu hana þannig að hópurinn fái lægstu`
      `tölu og veldu endinguna: -ól, -al eða -on.`; `Karboxýlsýrur og esterar`,
      `Endingarnar -sýra og -at` and `Kolefnið í COOH er númer 1 og nafnið endar á -sýra.` then
      `Í ester stendur hópurinn hinum megin við súrefnið fremst í nafninu, sem endar á -at.`
- [ ] **The drawing's new rule**, said as each of the two opens:
      `Þetta er beinagrindarmynd: hvert horn og hver endi á striki er kolefni, O er súrefni og`
      `vetni er aðeins teiknað í OH-hópi.`
- [ ] **The fifth prediction** (Alkóhól, aldehýð og ketón), which opens on
      `Sameind með OH-hópi er alkóhól.` and has the options `2-metýlpentan-4-ól`,
      `4-metýlpentan-2-ól` and `Bæði nöfnin eru rétt`. Its reason begins
      `OH-hópurinn er virknihópur (í heftinu: virki hópurinn).`, goes on
      `Virknihópurinn sem nafnið endar á er hér kallaður aðalhópur, og hann ræður númeringunni`
      and ends on C=O: `á enda keðju gefur það endinguna -al (aldehýð) og inni í keðju eða hring`
      `endinguna -on (ketón).`
- [ ] **The sixth prediction** (Karboxýlsýrur og esterar), which opens on
      `Slík sameind er ester.` and has the options `própýlmetanat`, `metýlprópanat` and `bútanat`.
      Its reason: `Karboxýlsýra endar á COOH: kolefni með tvítengt súrefni og OH-hóp.`,
      `Í ester er kolefni komið í stað vetnisins í OH-hópnum.`,
      `Nafn esters er í tveimur hlutum.`, `nafn sýrunnar, própansýra, verður própanat` and
      `Fremst stendur hópurinn hinum megin við súrefnið, metýl, án tölu.`
- [ ] **The first step:** `Merktu öll kolefnin í lengstu keðjunni sem aðalhópurinn er á.` A chain
      that leaves the group out is told
      `Keðjan sem þú merktir nær ekki yfir kolefnið sem aðalhópurinn er á.` and, for C=O and COOH,
      `Kolefnið í hópnum sjálfum telst með í keðjunni.` Across an ester's oxygen:
      `Súrefnið á milli kolefnanna slítur keðjuna í tvo hluta.` and
      `Nafnið er byggt á hlutanum sem C=O er í, og hinn hlutinn er nefndur sér, fremst í nafninu.`
- [ ] **The numbering's lines:** `Talið frá þessum enda er aðalhópurinn á kolefni 3`,
      `Í hring er númerað frá kolefninu sem aðalhópurinn er á.` and
      `Aðalhópurinn fær sömu tölu frá báðum endum, svo að hliðarhóparnir ráða.`
- [ ] **The headings of the name's new parts:** `Aðalhópur`, `Tala aðalhóps` (`Tölur aðalhópa`
      for two OH groups) and `Hópur við súrefnið`.
- [ ] **The hint under a wrong ending** states the rule for all five endings:
      `-ól fyrir OH-hóp, -al fyrir C=O á enda keðju, -on fyrir C=O inni í keðju eða hring,` then
      `-sýra fyrir COOH og -at fyrir ester, þar sem alkýlhópur er kominn í stað vetnisins í COOH.`
      Where two groups meet it adds
      `Þegar virknihóparnir eru ólíkir ræður sá sem er aftar í þessari röð:` and
      `alkóhól, ketón, aldehýð, ester, karboxýlsýra.`
- [ ] **A group that gives way:**
      `Virknihópur sem víkur fyrir aðalhópnum er nefndur sem hliðarhópur:` and
      `OH-hópur heitir þá hýdroxý og =O oxó.`
- [ ] **The other hints:** `Hver OH-hópur fær sína tölu.`,
      `Tala er aðeins skrifuð þegar staðirnir eru ólíkir.` and, of an ester's first part,
      `Fremsti hluti nafnsins er hópurinn hinum megin við súrefnið, sá sem C=O er ekki í.`
- [ ] **What the second verdict says of each part**, among them
      `Aðalhópurinn er C=O á enda keðjunnar, svo að nafnið endar á -al.` with
      `Kolefnið í honum er alltaf númer 1 og talan er ekki skrifuð.`, and
      `Aðalhópurinn er COOH þar sem alkýlhópur er kominn í stað vetnisins, svo að nafnið endar á`
      `-at.`

**Wording to read in Tvítengi og þrítengi and Bensen** (Claude's draft)

- [ ] **The two cards:** `Tvítengi og þrítengi`, `Hvar er tengið?` and
      `Finndu lengstu keðjuna sem tvítengið er í, númeraðu hana þannig að tengið fái lægstu tölu`
      `og settu nafnið saman.`; `Bensen`, `Bensen og fenýl` and
      `Hringur með hring teiknuðum inni í er bensenhringur.` then
      `Nefndu sameindir þar sem hann ræður nafninu og þar sem hann er hliðarhópur.`
- [ ] **The third prediction** (Tvítengi og þrítengi), with the options `2-metýlpent-4-en`,
      `4-metýlpent-1-en` and `Bæði nöfnin eru rétt`. Its reason begins
      `Tvítengið ræður númeringunni: keðjan er númeruð frá þeim enda sem gefur tvítenginu lægri`
      `tölu, líka þegar hliðarhópurinn fær þá hærri tölu.`
- [ ] **The fourth prediction** (Bensen). Its reason begins
      `Hringurinn sem er teiknaður inni í sexhringnum táknar tvítengi og eintengi til skiptis` and
      goes on `Slíkur hringur er bensenhringur og heitir bensen`.
- [ ] **The first step** with a tengi: `Merktu öll kolefnin í lengstu keðjunni sem tvítengið er í.`
      A chain that leaves it out is told
      `Tvítengið er ekki í keðjunni sem þú merktir.` and
      `Nafnið er byggt á lengstu keðjunni sem tvítengið er í.`
- [ ] **What a found chain or ring is told:** `Rétt: lengsta keðjan sem tvítengið er í hefur 5`
      `kolefni.`, `Rétt: nafnið er byggt á hringnum, sem hefur 6 kolefni.` and
      `Rétt: lengsta keðjan hefur 7 kolefni, fleiri en hringurinn.`
- [ ] **The headings of the name's new parts:** `Tala tengis`, and `Tölur tengja` where one
      ending carries two numbers.
- [ ] **The hint under a wrong ending** states the rule for all four endings: `-an þegar þau eru`
      `öll eintengi, -en fyrir tvítengi og -ýn fyrir þrítengi. Tvö tvítengi fá -díen.`
- [ ] **The line read as an end is pressed**, one sentence with the tengi first:
      `Talið frá þessum enda er tvítengið á milli kolefna 4 og 5, og hliðarhópurinn er tengdur`
      `við kolefni 3.`
- [ ] **Bensen's hints:** `Slíkur hringur á sitt eigið nafn.`,
      `Bensenhringur sem hliðarhópur á sitt eigið nafn.` and, with the answer,
      `Nafnið er byggt á bensenhringnum: bensen.` and `Bensenhringur sem hliðarhópur heitir fenýl.`

**Wording to read** (Claude's draft)

- [ ] **The two cards:** `Ólíkir hliðarhópar`, `Stafrófsröð í nafninu` and a description that
      ends `teldu hliðarhópana upp í stafrófsröð í nafninu.`; `Hringir`, `Hringur eða keðja?`
      and a description that begins `Ræður hringurinn eða keðjan nafninu?`
- [ ] **What a line drawing is, said as each practice opens:**
      `Þetta er beinagrindarmynd: hvert horn og hver endi á striki er kolefni,` and then
      `og vetnisatómin eru ekki teiknuð.`
- [ ] **The first prediction**, `Hvað heitir sameindin?`, with the options `2-metýl-4-etýlhexan`,
      `4-etýl-2-metýlhexan` and `Bæði nöfnin eru rétt`. Its reason: `Hver sameind á eitt nafn.`,
      then `Ólíkir hliðarhópar (í heftinu: aukahópar) eru taldir upp í stafrófsröð,` and
      `ekki í röð talnanna, og hvor hópur heldur sinni tölu.`
- [ ] **The second prediction**, with the options `hringhexýletan`, `etýlhringhexan` and `oktan`.
      Its reason: `Nafnið er byggt á því sem hefur fleiri kolefni.`, then that the ring has 6 and
      the chain 2, so `hringurinn ræður nafninu og keðjan verður hliðarhópur`; then
      `Hringur heitir eins og keðja með jafnmörg kolefni, með hring- fyrir framan:` and
      `hexan verður hringhexan. Einn hliðarhópur á hring þarf enga tölu.`
- [ ] **The first step:** `Merktu öll kolefnin í lengstu keðjunni.`, or in Hringir
      `Merktu kolefnin sem nafnið er byggt á: hringinn eða lengstu keðjuna.`, with
      `Ýttu á kolefni til að merkja það. Ýttu aftur til að taka merkið af.`
- [ ] **The second step:** `Frá hvorum enda er keðjan númeruð?` with
      `Ýttu á endann sem á að fá töluna 1.`; on a ring `Hvernig er hringurinn númeraður?` with
      `Ýttu á kolefnið sem fær töluna 1 og svo á kolefnið við hliðina sem fær töluna 2.`
- [ ] **The third step:** `Hvað heitir sameindin?` with
      `Veldu hvern hluta nafnsins, frá vinstri til hægri.`
- [ ] **The hints of a first wrong name**, one for each part that can be wrong
      (`src/utils/nameSlots.ts`), among them
      `Keðjan er númeruð þannig að hliðarhóparnir fái lægstu mögulegu tölur.`,
      `Þegar fyrsta talan er sú sama á báða vegu ræður sú næsta.` and
      `Forskeyti eins og dí- og trí- ráða ekki röðinni.`
- [ ] **A name that opens a verdict takes a capital** (`Metýlhringpentan …`), as in C53.

**Fit, measured in the font the checks draw with, every state, wrong answers included**

- 360 by 640 and 390 by 664: every state of both practices is whole on screen, with no sideways
  scroll, and focus is never lost.
- 375 by 548: each practice opens with `Sjá hvað gerist` 58 px under the screen. In the name step
  `Athuga` is 34 and 35 px under on two molecules of Ólíkir hliðarhópar and 60 to 85 px under on
  four of Hringir, where the drawing is taller. The verdict and `Næsta` are on screen after it.
- 1366 by 657 and 1440 by 789: every button is on screen in every state. The question stands over
  the drawing on the left and the answer on the right.
- A phone on its side scrolls at every step. The phone checks hold it usable.
- Tvítengi og þrítengi and Bensen, the same sizes: whole at 360 by 640 and 390 by 664 and on both
  laptop sizes in every state. At 375 by 548 each opens with `Sjá hvað gerist` 76 and 78 px
  under, and in the name step `Athuga` is 60 px under on the ring with a tvítengi and 18 to 83
  px under on five molecules of Bensen.
- The two practices on the families, the same sizes: whole at 360 by 640 and 390 by 664 and on
  both laptop sizes in every state, wrong answers included. At 375 by 548 each opens with
  `Sjá hvað gerist` 76 px under, and in the name step `Athuga` is 67 px under on the ring with
  C=O and 84 and 61 px under on the two esterar, whose names have the most parts.

**Hand checks**

- [ ] On a phone, mark a chain and a ring with a finger. A carbon is a circle 44 px across, and
      in the name step the drawing is three quarters of that size and is not pressed.
- [ ] With a screen reader, hear one drawing: each carbon says which carbons it is joined to, and
      the name's parts say which are still empty.
- [ ] A name in a verdict is kept on one line. None of the thirty-six runs past a 360 px
      screen, the longest being `1-metýl-4-própýlhringhexan`.
- [ ] With a screen reader, hear one molecule of Bensen: the ring is read as a ring with a ring
      drawn inside it and is not named, and a tvítengi is read with the two carbons it joins.
- [ ] On a phone, press an `O` or an `OH` in a drawing: only a carbon is pressed, and the letters
      can be read at the size of the name step.
- [ ] With a screen reader, hear one ester: the drawing says a tvítengt súrefni and a second
      súrefni that joins its carbon to a group, and the name's first part is read as
      `hópur við súrefnið`.

### C37. Lengsta keðjan: finding and numbering the longest chain, in Lífræn nafnagift (2026-12-22)

The fourth card on Lífræn nafnagift's menu, an `Æfing` on the shared standard. Every branched
molecule in Stig 2 is drawn with its longest chain in a straight row; here the chain turns a
corner and the student has to find it. Claude drafted every word.

**Wording to read**

- [ ] **The card:** `Lengsta keðjan`, `Greinóttir alkanar`, and its description.
- [ ] **The two predictions** and their explanations: how many carbons the longest chain has when
      it turns a corner, and whether a molecule is `4-metýlpentan`, `2-metýlpentan` or both.
- [ ] **The three steps** `1. Keðja`, `2. Númer`, `3. Nafn`, their prompts (`Merktu öll kolefnin í
lengstu keðjunni.`, `Frá hvorum enda er keðjan númeruð?`, `Hvað heitir sameindin?`) and the
      line under each.
- [ ] **The reasons under a wrong try**, which name what was marked and not the answer (a chain
      that forks, one that is broken, one that is whole but not the longest, numbering from the
      wrong end, a wrong part of the name), and the worked name under the verdict.
- [ ] **The chip rows** `Tölur`, `Hliðarhópur`, `Keðja`.

**Rulings**

- [x] **`hliðarhópur` for a branch throughout**, the book's glossary word (m68846), since this
      game may not say `grein` for one (Siggi, 2026-10-01). The older levels say `metýlhópur`,
      which fits them because every branch there is a methyl; here one drawing has an ethyl. The
      rule is worded as the book words it: `þannig að hliðarhóparnir fái lægstu mögulegu tölur`.
      **Stays as built (Siggi, 2026-12-24, on part B: "I agree with your recommendations";
      PR 290).**
- [x] **What counts:** the name right at the first or second try, the chain found in at most two
      tries and the numbering in one. The numbering is a choice of two ends, so a second try is
      given away. Say if a wrong numbering should not cost the item.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Only methyl and ethyl groups on chains of four to six carbons**, up to three groups,
      named with `dí-` and `trí-` (`heptan` is among the chips only as a wrong choice). Two different groups on one chain (alphabetical order) are left
      out, and so are double bonds.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The name is put together from chips, not typed**, so a hyphen or a comma is never what
      makes an answer wrong. The typed name stays in Stig 2.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Where it sits:** it was last on the menu, after Stig 3. Ruled 2026-12-24 (Siggi,
      decision card): it moves beside Stig 2, where branched alkanes are taught. Built in PR
      287: it is the fourth card, after Byggja sameindir, and the practices from the naming
      booklet (C56) follow it.

**Hand checks**

- [ ] Play it on a phone and on a school laptop (1366 by 768). In the browser checks the action
      row and the verdict were on screen at 360 by 640, 390 by 664 and 1366 by 768 on the first
      item. Items two to five are drawn at random, so the phone tests record only the first.
- [ ] With a keyboard: each carbon is a button, and after `Athuga` focus goes to the verdict.
- [ ] With a screen reader: a carbon is read with its row, its column and the carbons it is
      bonded to, and the name so far is read as it is put together.

**Fixed with it, no ruling needed**

- [x] **Every section of Lífræn nafnagift starts at the top of the page on a laptop too**, the
      standard's rule since C36. Stig 3 opened from the bottom of the menu began with its heading
      above the screen. The desktop comparison reports the scroll position; it is meant.

### C38. Tvær leiðir: Hess's law at the bench, with NaOH and saltsýra (2026-12-22)

The card after Varmatilraunin on Lögmál Hess's menu. The same 4,10 g of NaOH reaches the same salt
solution by two routes: dissolved in water (hvarf 1, taken from Varmatilraunin) and then neutralised
with 60 mL of 2,0 M saltsýra (hvarf 2), or straight into the water and acid (hvarf 3). The student
measures hvarf 2, says from the law what hvarf 3 must give, measures hvarf 3 and compares. Claude
drafted every word.

**Rulings**

- [x] **It goes beyond the worksheet.** Tilraun 1 dissolves NaOH and NH₄NO₃ and has no run with
      acid. This is the usual school experiment for the law, added because the course teaches the
      law in the same three weeks. **Ruled 2026-12-24 (Siggi, decision card): Tvær leiðir stays.**
- [x] **Does the class do the run with acid too?** The ruling above left it to you.
      **The class does only the worksheet's run, and the run with acid is this screen's addition
      (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **An entry that is not a number is asked for again and uses no try** (PR 290), as on
      Varmatilraunin (C30) and with the same line. **Ruled 2026-12-23 (Siggi, decision card):
      every bench asks again for an entry it cannot read.**
- [x] **The readings are invented.** Hvarf 2: 103,70 g of solution and 61,90 g of acid, 21,4 °C
      rising to 28,4 °C. Hvarf 3: 161,50 g of diluted acid and 4,10 g of NaOH, 21,6 °C rising to
      33,6 °C. They come from table values (−55,83 kJ/mól for H⁺ + OH⁻ → H₂O, from the book's
      formation enthalpies, and the worksheet's −44,27) less the heat an open beaker passes to the
      room: 8 % where the solid dissolves, 4 % where two solutions are mixed. So the measured values
      are −40,7, −53,7 and −92,1 kJ/mól, the sum of the two steps is −94,4, and the direct route is
      2,4 % short of it. **Ruled 2026-12-23 (Siggi, PR 271): close enough, they stand.**
- [x] **The acid:** 60 mL of 2,0 M, the strength Tilraun 3 of the same course uses, taken as
      1,03 g/mL. It is in excess (0,12 mól against 0,1025 mól of NaOH).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **ΔH is per mole of NaOH on all three**, and hvarf 2 is written as the net ionic equation
      `H⁺(aq) + OH⁻(aq) → H₂O(l)`, as Siggi's H⁺ ruling has it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **`Munur` is the direct route against the sum of the two steps**, not against a table value,
      and either may be the base (−2,4 or −2,5 %). The table value, −100,1 kJ/mól, is named only
      on the result screen.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The second prediction** (will hvarf 3 warm by the sum of the two steps' 14,9 °C?) has
      `Minna en 14,9 °C` as its outcome, because hvarf 1 warmed 103,70 g and hvarf 3 warms
      165,60 g. Say if this is a trap worth setting.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Wording to read**

- [ ] **The name `Tvær leiðir`**, the card's subtitle `Lögmál Hess með NaOH og saltsýru` and its
      description, and `Leið A` and `Leið B` for the two routes.
- [ ] **The first line of the opening note:** `Hvarf 1 var mælt í Varmatilrauninni.` It said
      `á Varmabekknum` until the screens were renamed on 2026-12-24 (C29).
- [ ] **The lab-action labels:** `Vigta bikarglasið með NaOH-lausninni`, `Vigta saltsýruna`,
      `Mæla hitastig lausnarinnar`, `Setja vatnið og saltsýruna í bikarglasið og vigta`,
      `Vigta NaOH`, `Mæla hitastig sýrunnar`.
- [ ] **`þynnta sýran`** for the water and acid together before the NaOH goes in.
- [ ] **The two predictions and their explanations**, the task lines, the hints and the worked
      answers, and the closing line on the result screen about the table value.
- [ ] **The row heading `Hvarf 1 + hvarf 2`** in `Úrvinnsla`, and the dash that marks a cell that
      does not apply.

**Also changed**

- [x] **Varmatilraunin's beaker is drawn to its marks**: 100 mL now stands at the 100 mL line, where
      it stood at the 200 mL line. The desktop comparison reports it; it is meant.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A field's unit broke inside the word** (`kJ/mó` over `l`) at 360 px in a font wider than
      Inter, on every bench with a `kJ/mól` field. The shared `LabField` keeps the unit on one
      line now; in Inter nothing moves.
- [x] **Every section of Lögmál Hess starts at the top of the page on a laptop too**, the
      standard's rule since C36. The menu is taller than a laptop screen, so a section opened from
      its lower cards kept the menu's scroll and began with its title bar above the screen. The
      desktop comparison reports the scroll position; it is meant. The way back to the menu is
      unchanged.

**Hand checks**

- [ ] Play it on a phone and on a school laptop (1366 by 768), above all the `ΔH₃` item, which shows
      the three equations and the picture of the two routes above one field.
- [ ] With a screen reader: the picture of the two routes reads its three values, or says which is
      not measured yet; the two bars read as a comparison without the number for hvarf 3.

### C39. Hraðatilraunin: the rate lab Tilraun 2 as a bench in Hvarfhraði (2026-12-23)

The last card on Hvarfhraði's menu. Thiosulfate and saltsýra are poured together over a cross, the
time until the cross is gone is taken, and the five lines of the worksheet's table give the order
in each reactant, the hraðalögmál and k. Seven graded items and two predictions. Claude drafted
every word.

**Rulings**

- [x] **The readings are invented:** 138, 71 and 34 s for lines 1 to 3, and 68 and 66 s for lines
      4 and 5. They give 1/t of 0,00725, 0,0141, 0,0294, 0,0147 and 0,0152 s⁻¹, so doubling
      S₂O₃²⁻ raises 1/t 1,94 and 2,09 times and doubling H⁺ only 1,04 and 1,03 times. Say what a
      class's times usually are, above all for lines 4 and 5.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **The order in H⁺ comes out as zero**, so the law is `hraði = k[S₂O₃²⁻]`. **Ruled
      2026-12-23 (Siggi, PR 271): kept as built.**
- [x] **k is worked out with the concentration in the table**, the bottle's 0,1 M, as the
      worksheet's table lists it, and not the 0,05 M in the glass after two 20 mL portions are
      mixed. With the mixture's concentration every k doubles. **Ruled 2026-12-23 (Siggi, PR 271):
      kept as built, with one line added saying that the glass holds half of each concentration.**
      The line stands in the note of the item that asks for k, and its wording is below.
- [x] **The unit of k prints as M⁻¹s⁻¹**, because 1/t stands for the rate and has no M in it; the
      worked answer says so. **Ruled 2026-12-23 (Siggi, PR 271): kept as built.**
- [x] **The five k are 0,145, 0,141, 0,147, 0,147 and 0,152, mean 0,146**, to three decimals.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The worksheet's first half is not on the bench:** the grams of Na₂S₂O₃ for solutions 1 and
      2 and the dilutions for 3, 5 and 6. It could be a second card. **Ruled 2026-12-24 (Siggi,
      decision card): not built now, until you ask for it.** The solid is taken as Na₂S₂O₃·5H₂O,
      248,17 g/mól, which you accepted the same day; it matters only if the card is built.
- [x] **The clock runs faster than the classroom's**, 15 ms to the second, and the screen says so.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The two predictions** (what doubling each concentration does to the time) come before the
      student times the third line of each series, and reveal lines 2 and 4.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **An entry that is no answer uses no try**, as the standard says: an empty field, text that
      is not a number (`1/138`) or a value that is not above zero is asked for again in a line
      under the field. A real slip (the time itself, too few figures) is a try. **Ruled
      2026-12-23 (Siggi, decision card): every bench asks again for an entry it cannot read.**
- [x] **The menu shows the best run**, and the bench is never marked done.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Wording to read**

- [ ] **The name `Hraðatilraunin`**, the card's subtitle `Tilraun 2: Hraði efnahvarfa` and its
      description.
- [x] **`hraðalögmál` and `hraðafasti`** where the worksheet says `hraðajafna` and `k-fasti`
      (the governed words). **Ruled 2026-12-23 (Siggi, PR 277): the games' word, the
      worksheet's named once. As built.**
- [ ] **The column heads** `[S₂O₃²⁻] (M)`, `Lausn nr.`, `Tími (s)`, `1/t (s⁻¹)`, `k (M⁻¹s⁻¹)` and
      the row `Meðaltal`.
- [ ] **The lab action `Hella saman og taka tímann`** and its three status lines:
      `Krossinn sést í gegnum lausnina.`, `Klukkan gengur.` and `Krossinn hvarf eftir 138 s.`
- [ ] **`Séð ofan í glasið`** under the drawing, and the note under the clock:
      `Klukkan gengur hraðar hér en í stofunni og sýnir sekúndurnar sem liðu í tilrauninni.`
- [ ] **What a screen reader hears for the glass** once the cross is gone:
      `Lausnin er orðin gruggug. Krossinn sést ekki lengur.`
- [ ] **The seven task lines, the hints, the reasons under each wrong choice and the worked
      answers**, above all the two order explanations, which begin
      `Í línum 1, 2 og 3 breytist aðeins [S₂O₃²⁻] og tvöfaldast frá einni línu til næstu.`, and
      the sentence `Stig efnahvarfs finnst með tilraun, ekki út frá stuðlum efnajöfnunnar.`
- [ ] **The three findings beside the law item**, such as
      `Tvöfalt hærri styrkur S₂O₃²⁻ gaf um það bil tvöfalt hærra 1/t.`
- [ ] **The two predictions and their explanations**, and the closing lines on the result screen.
- [ ] **The note where k is asked for**, with the line Siggi's ruling of 2026-12-23 added:
      `Hér stendur 1/t fyrir hraðann og styrkurinn er tekinn úr töflunni.` and
      `Í glasinu er styrkur hvors efnis helmingi lægri, því að 20 mL af hvorri lausn er hellt saman.`
- [ ] **The line that asks again**:
      `Ég gat ekki lesið töluna. Skrifaðu hana sem tugabrot með kommu, til dæmis 0,025.`, and the
      shared `Svarið þarf að vera stærra en núll.` for a zero.

**Hand checks**

- [ ] Play it on a phone and on a school laptop (1366 by 768): the pour, the two order questions
      with the table of three lines, and the last two typed items.
- [ ] With a screen reader: the status line says when the cross is gone; the glass and the clock
      read as a picture with the time; the tables read with their captions.

### C40. Ál og kopar: the limiting-reactant lab as a bench in Takmarkandi hvarfefni (2026-12-22)

The fourth card on the game's menu, the class lab _Verkleg æfing: Takmarkandi þáttur_ (EFNA2MH03).
The student picks their group from the worksheet's table, weighs out kopar(II)klóríð and ál,
dissolves the salt, puts the ál in and fills in the worksheet's table line by line. Nine graded
items and one prediction. Claude drafted every word.

**Rulings**

- [x] **Is the kopar(II)klóríð on the shelf CuCl₂ or CuCl₂·2H₂O?** **Ruled 2026-12-23 (Siggi,
      PR 271): the dihydrate.** The bench weighs CuCl₂·2H₂O, 170,48 g/mól, and says so where the
      molar masses are asked for. The equation and the mole lines keep CuCl₂, as the worksheet
      does. Groups 1, 2, 3 and 5 then had the salt as their limiting reactant and groups 4 and 6
      the ál; with group 3's 2,50 g (below) it is groups 1, 2 and 5 against 3, 4 and 6. The
      formula stands in one place in the code (`WEIGHED_SALT`).
- [x] **Group 3 with the dihydrate.** With 2,00 g of salt its limiting reactant was the salt, so
      the table no longer gave three groups each limiting reactant. **Ruled 2026-12-24 (Siggi,
      PR 283): group 3 weighs 2,50 g of the salt.** The ál is its limiting reactant again
      (0,00927 mól of ál against 0,0147 mól of salt). The bench differs from the printed worksheet
      for this one group until the sheet is reprinted.
- [x] **At 2,50 g group 3 is nearly in the equation's ratio.** About 5 % of its salt is left
      (0,0008 mól, 0,13 g), so the glass next lesson is nearly colourless, and the answer to the
      prediction says so for this group: still blue-green, but very light. The amounts balance
      at 2,37 g of the dihydrate. 3,00 g would leave about a fifth of the salt, and 2,75 g about
      14 %, with a glass that is plainly blue-green. Say if group 3 should weigh more.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **What is left of group 3's salt is right as either of two masses.** The table's line is
      0,0147 − 0,0139 = 0,0008 mól and 0,14 g, while a student who carries every digit has
      0,00077 mól and 0,13 g. A mass is therefore also right when it is the mass of an amount the
      line above takes as right. `0,12` and `0,15` are wrong, and nothing is widened in the other
      groups. Say if only the table's 0,14 g should be right.
      **Stands as built (Siggi, 2026-12-24, decision card "Accept both parts"; PR 290).**
- [x] **A student who rounds the amount used to two figures before subtracting** gets 0,0007 mól
      in group 3 (0,0147 − 0,014), which was marked wrong with the general hint.
      **Ruled 2026-12-24 (Siggi, decision card "Make all eleven"): `0,0007 mól` is to be asked for
      again, with no try used and a line that names the early rounding. Built 2026-12-24
      (PR 300).**
- [x] **How far the early-rounding rule reaches (2026-12-24).** The ruling named group 3's 0,0007.
      It is built for every group and for either term: an amount left that equals the difference
      with the start, the amount used or both rounded to two figures first is asked for again.
      Beside 0,0007 that is 0,0011 and 0,0010 in group 3, 0,0112 in group 2, 0,0070 in group 4
      and 0,0170 in group 5. In groups 1 and 6 such an answer is within the tolerance and counts
      as right, as before. The line names the rounding and no number. A student who cannot get
      past it can still type a plainly wrong number, which uses a try. Say if only group 3's
      0,0007 should be treated so.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What the hydrate changes on the table.** The column is still headed CuCl₂, with a line
      under the Mæliblað saying that its mass and molar mass are the hydrate's. A salt left over
      is weighed as the hydrate (`CuCl₂·2H₂O í lokin`). The masses at the end no longer add up
      to the masses weighed: the crystal water of the salt that reacted is in the solution, and
      the last answer says so (group 1: 2,57 g of 3,00 g, 0,42 g of water). Say if the water
      should stand in the table instead.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The six groups and their masses** are the worksheet's table, but for group 3's salt
      (above): 1,00, 0,50, 0,25, 0,50, 1,00 and 0,25 g of ál against 2,00, 2,00, 2,50, 6,00, 5,00
      and 6,00 g of salt. Say if the table in use differs.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **The molar masses**, to two decimals from the platform's atomic masses: Al 26,98, Cu 63,55,
      CuCl₂·2H₂O 170,48 and AlCl₃ 133,33 g/mól. The student works out the last two and is held to
      0,25 %, so a sum from a table with one decimal still passes. The atomic masses under
      `Atómmassar` print to four significant figures since the hydrate came in, so hydrogen is
      1,008 and oxygen 16,00.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A calculated answer may be 3 % off.** Carrying every digit where the table rounds each
      line moves an answer by up to 0,5 %, and a line rounded to two figures moves it further. The
      nearest wrong method, the yield worked out from the reactant in excess, is 5,7 % off, in
      group 3. What is left of group 3's salt is the one answer this does not hold for (above).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Moles print with three significant figures and grams with two decimals**; what is left
      of the reactant in excess is a difference and keeps the decimals of the coarser of its two
      terms (group 3: 0,0147 − 0,0139 = 0,0008). Each line is worked out from the line above
      as printed, so it can be redone by hand.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The row heads follow the worksheet with its square brackets turned into parentheses:**
      `Massi í byrjun (g)`, `Mólmassi (g/mól)`, `Í byrjun (mól)`, `Breyting (mól)`,
      `Mól í lokin (mól)` and `Massi í lok (g)`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **`takmarkandi hvarfefni` where the worksheet says `takmarkandi þáttur`.** The bench keeps
      the worksheet's title as a name and uses the governed term in its own sentences. **Ruled
      2026-12-23 (Siggi, PR 277): the games' word, the worksheet's named once. As built.**
- [x] **The second item asks what settles on the ál**, after the four lab actions, with the glass
      described only by what is seen. Its options are álklóríð, kopar, kopar(II)klóríð and ál.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The prediction** stands once the limiting reactant is known and before the changes are
      worked out: what the glass looks like next lesson if the reaction runs to its end. It
      takes the solution as colourless when the salt is used up and as lighter blue-green when
      ál runs out. **Ruled 2026-12-23 (Siggi, PR 271): close enough to what the class sees.**
- [x] **The mass of AlCl₃ at the end is named `fræðilegar heimtur`** in the last item's note and
      on the result screen, as the worksheet's second question asks for it.
      **Stays as built (Siggi, 2026-12-24, on part B: "I agree with your recommendations";
      PR 290).**
- [x] **An entry that cannot be read is asked for again and uses no try**, as on the levels
      moved onto the standard. **Ruled 2026-12-23 (Siggi, decision card): every bench asks again
      for an entry it cannot read.** Varmatilraunin, Tvær leiðir and Mælitilraunin used a try and
      ask again since PR 290 (C30, C38, C29).
- [x] **An entry rounded too far to mark is also asked for again and uses no try** (`0,001` for
      group 3's 0,0008 mól). The ruling above did not cover it. Say if such an entry should be a
      try.
      **Stands as built (Siggi, 2026-12-24, decision card "Accept both parts"; PR 290).**
- [x] **The menu shows the best run**, and the bench is never marked done.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Wording to read**

- [ ] **The name `Ál og kopar`**, the card's subtitle `Verkleg æfing: Takmarkandi þáttur` and its
      description, which says `töflu verkseðilsins`. Say if the class calls the sheet a
      `verkseðill`.
- [ ] **The opening page:** `Veldu hópinn þinn.` and
      `Hóparnir vigta mismikið, eins og á verkseðlinum. Tilraunin fylgir þínum hópi.`
- [ ] **The four lab actions:** `Vigta kopar(II)klóríðið`, `Leysa upp í vatninu`, `Vigta álið` and
      `Setja álið út í lausnina`.
- [ ] **The status lines under the bench:** `Vogin er tóm og bikarglasið líka.`,
      `Vogin sýnir 2,00 g af kopar(II)klóríð díhýdrati.`,
      `Kopar(II)klóríðið er uppleyst í 100 mL af vatni. Lausnin er blágræn.`,
      `Vogin sýnir 1,00 g af áli.` and `Rauðbrúnt efni sest á álið og lausnin hitnar.`
- [ ] **What a screen reader hears for the glass:**
      `Bikarglas með blágrænni lausn. Rauðbrúnt efni sest á álið.`,
      `Bikarglas með ljósblágrænni lausn. Á botninum er aðeins kopar.` and
      `Bikarglas með litlausri lausn. Á botninum er ál, þakið kopar.`
- [ ] **The hydrate's lines (2026-12-23):** the group table's heading `Massi CuCl₂·2H₂O` and its
      rows, which read `Hópur 1: 1,00 g ál og 2,00 g kopar(II)klóríð díhýdrat`; the name, which
      declines its last word only (`díhýdrati`); the note where the molar masses are asked for,
      `Saltið í krukkunni er með kristalvatni: CuCl₂·2H₂O. Vatnið var vigtað með og telst því með í mólmassanum.`;
      the line under the Mæliblað,
      `Saltið var vigtað sem CuCl₂·2H₂O. Massi og mólmassi í dálki CuCl₂ eru því með kristalvatninu.`;
      the hints
      `Þetta er mólmassi CuCl₂ án kristalvatnsins. Saltið var vigtað sem CuCl₂·2H₂O, svo vatnssameindirnar teljast með.`,
      `Talan 2 framan við H₂O segir að vatnssameindirnar séu 2. Mólmassi vatns telst því tvisvar.`,
      `Saltið var vigtað með kristalvatninu. Deildu massanum með mólmassa CuCl₂·2H₂O af mæliblaðinu.`
      and
      `Afgangurinn af saltinu er talinn eins og það var vigtað. Notaðu mólmassa CuCl₂·2H₂O af mæliblaðinu.`;
      and in the answers
      `Í hverju móli af CuCl₂·2H₂O er eitt mól af CuCl₂, svo mólfjöldinn er sá sami.` and
      `Það sem vantar er kristalvatnið úr saltinu sem hvarfaðist.`
- [ ] **The nine task lines and their notes**, such as
      `Stilltu efnajöfnu hvarfsins.`,
      `Hve mörg mól af hvoru hvarfefni eyðast í hvarfinu?` and
      `Reiknaðu massa efnanna sem eru í glasinu í lokin.`
- [ ] **The hints after a first wrong try**, above all
      `Efnin hvarfast ekki í hlutföllunum 1 : 1. Notaðu stuðlana úr stilltu jöfnunni.`,
      `Tölustafirnir eru réttir en komman er ekki á réttum stað.`,
      `Tölurnar eru réttar en hafa víxlast á milli reitanna.` and the equation's, which begins
      `Jafnan er ekki stillt:` and lists each element with its count on both sides.
- [ ] **The lines that ask again:**
      `Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 0,025.` and
      `Þetta er of gróft námundað til að meta það. Skráðu mólfjöldann með þremur markverðum stöfum.`
- [ ] **The line for an amount rounded before the subtraction (2026-12-24):**
      `Hér var námundað áður en dregið var frá, og þá skekkist svarið. Dragðu frá með tölunum eins og mæliblaðið sýnir þær, með þremur markverðum stöfum.`
- [ ] **The reasons under the limiting-reactant options**, such as
      `Deildu mólfjölda hvors hvarfefnis með stuðli þess í jöfnunni og berðu saman.`
- [ ] **The prediction:** `Hvernig lítur glasið út ef hvarfið gengur til enda?`, its four options,
      the captions `Núna` and `Í næstu kennslustund`, and the two explanations, which end
      `Berðu þetta saman við glasið ykkar í næstu kennslustund.`
- [ ] **Group 3's explanation of the prediction (2026-12-24):**
      `Álið klárast, svo í glasinu er aðeins koparinn sem myndaðist. Kopar(II)klóríð er í umframmagni. Af því eru þó aðeins um 5 % eftir í lausninni. Hún er því enn blágræn en mjög ljós og getur virst nærri litlaus.`
- [ ] **The small table's caption `Af mæliblaðinu`** and the result screen's lines:
      `Spáin telst ekki með.` and
      `Hjá hópi 1 var CuCl₂ takmarkandi hvarfefnið og fræðilegar heimtur álklóríðs voru 1,32 g.`

**Hand checks**

- [ ] Play one group of each kind (1 and 3) on a phone and on a school laptop (1366 by 768): the
      equation's steppers, the four lab actions, the typed items with the keyboard up, and the
      prediction's two glasses.
- [ ] With a screen reader: the group table reads each line whole; the atom table reads its
      counts; the line that asks again is announced; the Mæliblað reads with its row and column
      heads.

### C41. Einingakeðjan in sets, on the one interface (2026-12-22)

The game's fifteen problems are now four sets, because the course reaches them at three times:
`Æfa` and `Beita` for stoichiometry (3.6), `Keðjur með mólstyrk` for after solutions, and
`Keðjur í títrun` for year 3. Every screen follows `docs/game-ux-standard.md`. Nothing is counted,
as before: each set ends `Lokið`. Claude drafted every new word.

**Wording to read**

- [ ] **Two new problems** (`data/problems.ts`, L1 and L2): the salt to weigh for 250 mL of 0,100 M
      NaCl in a `mæliflaska` (1,461 g), and the `PbI₂` that falls out when 25,0 mL of 0,100 M KI
      meets `umframmagn` of Pb(NO₃)₂ (0,5763 g). Each has a scenario, a goal, a hint and a line on
      why it matters. A2 now starts `Í bikarglasi eru 250 mL af 0,100 M NaOH-lausn.`
- [ ] **The set with solutions**: its name `Keðjur með mólstyrk`, its opening page
      `Mólstyrkur er líka hlutfall` (two paragraphs above the molarity lesson that was in Skilja),
      and its card, which reads
      `Fimm dæmi um efni í lausn. Taktu þau þegar þú hefur lært um mólstyrk.`
- [ ] **The year-3 set's name**, `Keðjur í títrun`.
- [ ] **The prediction in Æfa**: `Horfðu á keðjuna sem þú byggðir.`, then
      `Hvaða eining stendur eftir þegar allt hefur styst út?`, and under the outcome
      `Keðjan endar í …, eins og þú spáðir.` or `Þú spáðir …, en keðjan endar í ….`
- [ ] **The outcome**: `Keðjan gengur upp. Allar einingar styttust út nema markið.`, the questions
      `Hvað þarf að laga?` and `Hvað þarf að gera?`, and the grey buttons `Hreinsa keðjuna`,
      `Sýna öll skrefin strax`. (`Prófa aðra leið` went on 2026-12-26, C84.)
- [ ] **Kanna**: `Prófaðu þetta þrennt (2/3)` over the three things to try, and `Búið:` read out
      before one that is done.
- [ ] **Seven repair explanations lost their last clause** (`engine/chain.ts`), since each named
      the repair that works and the student is now asked again. Gone are
      `Keðjan þarf að lengjast.`, `Það snýr bara öfugt.`,
      `Þetta hlutfall er ekki á stystu leiðinni að markinu.` and the like.

**Rulings**

- [x] **Which problem is in which set.** `Æfa`: A1, A3, A4, A5. `Beita`: B1, B2, B4, B5.
      `Keðjur með mólstyrk`: A2, L1, B3, L2, B8. `Keðjur í títrun`: B6, B7. B8 (BaSO₄ to MgSO₄)
      has no molarity in it; it is last in the solutions set because the course teaches
      gravimetric analysis there.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Titration is not on the first-year menu** (your answer of 2026-12-22: a third-year
      concept). The two problems open only at `/efnafraedi/1-ar/games/einingakedjan.html?sett=titrun`,
      which pH Títrun will link to when it is reworked. Until then nothing links to them.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The titration set leads back to pH Títrun (2026-12-24).** Ruled by Siggi on the decision
      card "Make all eleven": the set gets a way back to pH Títrun, since it is reached only from
      there. Built 2026-12-24 (PR 300): on that set `Til baka`, Escape at the board and the
      result's `Til baka í valmynd` open pH Títrun's menu, where the link to the set stands under
      the Stig 3 card. No new words. This is the second half of the box "A link to
      Einingakeðjan's titration chains" in C33.
- [x] **The same button, another game's menu.** `Til baka í valmynd` on the set's result opens
      pH Títrun's menu and not Einingakeðjan's, with the button's usual words. A student who
      opens the set's address directly, with no visit to pH Títrun before it, also lands there.
      Say if the button should name the game instead.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Molarity left Skilja.** Skilja teaches molar mass and density, which is all `Æfa` and
      `Beita` use; molarity is taught on the opening page of its own set.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Kanna's `Áfram` waits** until the three things on the page have been tried. It was live
      from the start.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A prediction and a repair are picked, then committed** (`Sjá hvað gerist`, `Athuga`). A tap
      used to commit at once. A wrong repair is told why and asked again with `Reyna aftur`; a right
      one has `Áfram`, which brings the board back with the repair made. Only `Æfa` asks for a
      prediction, as before.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **An open hint stays open** while the chain is changed, and `Vísbending` leaves the row.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **What left the menu**: the heading `Fjórir áfangar`, the paragraph on what the student will
      do and the `Þú lærir` list. Skilja and the opening page of the solutions set say it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The standard now has one rule for a step with two options** where it had two: one try, the
      reason given, not counted when wrong; `Reyna aftur` only where the next step is worked from
      the choice. No game changes by it. It also describes a board that stays live, as this one.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The phone checks gained two things** (`e2e/`): a recorded path may load the game again
      with a query string, and a loop may start part-way through an item (`midItem`). The interface
      guard had a list for a game with no counted screen, and this one was alone on it. That list
      went on 2026-12-25, when the game got a counted practice (C80).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Hand checks**

- [ ] Play each set on a phone and on a school laptop. In the browser checks, at 360 by 640 and
      390 by 664 the prediction and `Sjá hvað gerist`, the failed step with the repairs and
      `Athuga`, and every verdict with the button after it are on screen without scrolling; at 1366
      by 768 the worked solution stands beside its outcome and nothing scrolls after `Athuga`. All
      fifteen problems play through to `Lokið` at 360 px with no sideways scroll.
- [ ] **On the smallest phone (375 by 548) the repair's `Athuga` ends 20 px under the screen**,
      since the verdict that says why the chain failed stays above the repairs. Say if the verdict
      should scroll off instead.
- [x] **At 320 px `Sjá niðurstöður` broke mid-word** beside `Prófa aðra leið` on a set's last
      problem. That button is gone (2026-12-26, C84), so the row has room.

### C42. Rafeindabygging: Kanna on ionisation energies, and Svigrúmsmyndir (2026-12-23)

Two new sections in `2-ar/rafeindabygging`, built for the course's weeks on chapter 6. Both are
on the one interface (`docs/game-ux-standard.md`). All the Icelandic is Claude's draft. Detail:
the game's README, "Kanna and Svigrúmsmyndir".

- [ ] **Read Kanna's six predictions** (`src/data/jonunarorka.ts`): the set-up, question,
      options and explanation of each, and the closing sentence. The numbers are the book's
      (kafli 6, m68735): three rows of the table „Síðari jónunarorka fyrir valin frumefni“
      (kalíum, kalsíum, arsen) and elements 1 to 20 of the figure of first ionisation energies.
- [ ] **Read the practice's opening page, its three first-try sentences and the six notes**
      (`src/data/svigrum.ts`). A first wrong try is told which rule the diagram breaks (the
      number of electrons, Aufbau-reglan, regla Hunds) and never which subshell.
- [ ] **Read the two menu cards** (`src/App.tsx`). Kanna: „Jónunarorka: hvernig vitum við af
      hvolfunum?“ and „Sex spár um jónunarorku kalíums, kalsíums og fleiri frumefna, áður en
      skammtatölurnar koma til sögunnar.“ Svigrúmsmyndir: „Fylltu svigrúmsmynd sex atóma, eina
      rafeind í einu, eftir Aufbau-reglunni og reglu Hunds.“
- [x] **Ruling: is this the right place for them?** The game used to open on quantum numbers.
      Kanna now comes first, and Svigrúmsmyndir after Stig 2. **Ruled 2026-12-23 (Siggi, PR
      EXTRAS): Year 2's chapter 6 teaches all four quantum numbers, so the game stays as built
      (Kanna, Stig 1 on the quantum numbers, Stig 2, Svigrúmsmyndir, Stig 3, Gildisrafeindir)
      and no card carries `Ítarefni`.**
- [x] **Ruling: the unknown element.** The third prediction shows arsen's six ionisation
      energies as an unnamed X and asks for its group. The book's table gives no element with a
      smaller jump to read, so the element is a fourth-period one the class may not have met.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: `Einsetulögmál Paulis` or `einsetulögmál Pauli`.** The game writes the first
      (its wording test holds it), `ordabok.md` wrote the second. **Ruled 2026-12-23 (Siggi, PR
      EXTRAS): `einsetulögmál Paulis`, as the book and the game write it; `ordabok.md` is
      corrected.**
- [ ] **Word: `svigrúmsmynd`.** The book's word (17 hits in chapter 6); added to `ordabok.md` as
      `orbital diagram;svigrúmsmynd`.
- [ ] **Hand check on a phone:** fill járn's diagram by touch. A tap puts in one electron, a
      second pairs it, a third empties the box.
- [ ] **Hand check with a screen reader:** each box says its subshell, which orbital it is and
      what it holds; the count of electrons placed is read after each tap.
- **Known limits, all on stretch sizes.** On a phone on its side (740 by 340) the chart shows
  after `Sjá hvað gerist` and the sentence `Spáin stóðst` is a short scroll below it. On a 375 by
  548 phone the third prediction's `Sjá hvað gerist` is below the screen when it opens, since
  its set-up holds a chart, and the last prediction's `Áfram` is 18 px below the screen, since
  two subshell pictures stand under its chart. There too, the answer shown after a second wrong
  try on súrefni, whose note is the longest, leaves the top 16 px of the diagram above the
  screen. The phone checks hold everything else (`e2e/mobile-game-screens.ts`).

### C43. Málmatilraunin: the redox lab as a bench in Oxun og afoxun (2026-12-23)

The last card on the game's menu, the class lab _Tilraun 3: Oxunar-afoxunarhvörf og spennuröð
málma_ (EFNA2EH05). The group picks its salt, makes up 100 mL of 0,1 M solution in a mæliflaska,
puts magnesium in both salt solutions and three metals in saltsýra, and explains what it sees by
the row of metals. Eleven graded items and two predictions. Claude drafted every word.

**Rulings**

- [x] **Are the salts on the shelf BaCl₂ and CuCl₂, or their dihydrates?** **Ruled 2026-12-23
      (Siggi, PR 271): the dihydrates.** The bench weighs 2,44 g of BaCl₂·2H₂O (244,26 g/mól) or
      1,70 g of CuCl₂·2H₂O (170,48 g/mól) for 100 mL of 0,1 M, and the first item says that the
      jar holds the salt with its crystal water. The solution is still 0,1 M BaCl₂(aq) or
      CuCl₂(aq). Each formula stands in one place in the code (`engine/malmabekkur.ts`).
- [x] **A whole number within 1 of the molar mass without the water is taken as the water left
      out**, and uses a try: `208` for the barium salt, `134` or `135` for the copper salt. The
      same in Lausnatilraunin (C49). The mass of the dry salt (2,08 g, 1,34 g) gets its own hint.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **`Virkniröð málma` where the worksheet says `spennuröð málma`.** `ordabok.md` gives the
      first. The bench prints `Virkniröð málma (á verkseðlinum: spennuröð málma)` over the row
      and uses `virkniröðin` in its own sentences. **Ruled 2026-12-23 (Siggi, PR 277): the
      games' word, the worksheet's named once. As built.** The word is in one place (`ROD` in
      `data/malmabekkur.ts`).
- [x] **The mark on the mæliflaska is `strikið`.** The bench said `markið` in its third act.
      **Ruled 2026-12-23 (Siggi, PR 277): `strikið`, the worksheet's word, on every bench.**
      The act is now `Fylla að strikinu`, with the flask's label, the line after the act and
      the item on why the flask is filled to the mark.
- [x] **The arrow under the row, `Afoxunarhæfni eykst`, points towards Li.** The worksheet's
      file did not show which way its arrow points, so the direction is from the chemistry: the
      metals to the left give up electrons most readily. **Checked 2026-12-23 (PR 271) against the
      class's handout Oxun og afoxun, sent that day: its page 5 draws the arrow towards Li over
      `Afoxunarhæfni eykst`, as built.**
- [x] **What glas 2 shows in 2. hluti.** **Ruled 2026-12-23 (Siggi, PR 271): dark copper, and one
      line on the bubbles.** The glass now reads
      `Dökkt efni sest á bútinn, blái liturinn dofnar og loftbólur myndast`, and the deposit is
      drawn dark brown with three bubbles beside it.
- [x] **Where the bubbles in glas 2 are explained.** 2. hluti only notes them:
      `Þar sjást líka loftbólur, sem 3. hluti skýrir.` The answer to the equation for magnesium
      in saltsýra, in 3. hluti, then says
      `Loftbólurnar í glasi 2 í 2. hluta voru líka vetnisgas, því að CuCl₂(aq) er örlítið súr lausn.`
      The reason is the book's, chapter 14, on dissolved metal ions as weak acids. Say if the
      bubbles should be explained where they are first seen, or in other words.
      **Stands as built (Siggi, 2026-12-24, decision card "Accept both parts"; PR 290).**
- [x] **What the three glasses show in 3. hluti:** many bubbles from magnesium, slow bubbles from
      zinc, nothing at the copper.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **The last item goes beyond the worksheet:** an iron nail in CuCl₂(aq) and a piece of
      copper in ZnCl₂(aq), to use the row on pairs the class has not tried.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Which pairs react is worked out from the book's table of standard potentials**, not
      stored. The table has no row for Hg or Pt, which stand in the worksheet's row; no item asks
      about them.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A molar mass may be 0,25 % off and the grams 0,5 %.** A molar mass with fewer than two
      decimals, or grams with fewer than two, is asked for again and uses no try, as is an entry
      that is no number. Ál og kopar does the same (C40); Varmatilraunin and Tvær leiðir still
      use a try.
      Asking again for an entry that cannot be read is also ruled (2026-12-23, decision card).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Oxidation numbers are typed as whole numbers, with or without a plus sign**, since a
      phone's number keypad has no sign key. The answer is printed with the sign, `+2`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The two predictions are not counted**, and the result says so. The Mæliblað shows a
      glass only once its prediction has been shown.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The menu shows the best run**, and the bench is never marked done.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Wording to read**

- [ ] **The name `Málmatilraunin`**, the card's subtitle
      `Tilraun 3: Oxunar-afoxunarhvörf og spennuröð málma` and its description, which begins
      `Æfðu þig fyrir tilraunina:`.
- [ ] **The opening page:** `Veldu saltið sem hópurinn þinn fékk.`, the note under it, which
      says each group makes up one of the two solutions and that 2. hluti uses both, and the
      heading `Af verkseðlinum` over the row and the worksheet's rule.
- [ ] **The three acts:** `Vigta saltið`, `Leysa saltið upp` and `Fylla að strikinu`, and the
      lines the bench says after each, from `Mæliflaskan er tóm og merkt.` to the one that ends
      „og flöskunni hvolft nokkrum sinnum“.
- [ ] **The lines of the Mæliblað**, such as `Mólmassi BaCl₂ (g/mól)`, `Rúmmál lausnar (mL)`,
      `2. hluti, glas 2: Mg í CuCl₂(aq)` and `3. hluti, efnajafna (glas 1)`, and what is written
      on them: `Engin breyting`, `Rauðbrúnt efni sest á bútinn og blái liturinn dofnar`,
      `Margar loftbólur og búturinn eyðist` and `Loftbólur myndast hægt`.
- [ ] **The eleven task lines**, such as
      `Hve mörg grömm af BaCl₂ þarf að vigta til að útbúa 100 mL af 0,1 M lausn?`,
      `Hvað skýrir muninn á glösunum tveimur?` and
      `Hvað skýrir að koparinn hvarfast ekki við sýruna?`
- [ ] **The two predictions:** `Í hvoru glasinu verður efnahvarf?` and
      `Hvaða málmar hvarfast við sýruna?`, their options and the sentence shown with each
      result. The glasses are captioned `Fyrir` and `Eftir`.
- [ ] **The hints after a first wrong try**, above all
      `Oxun er að gefa frá sér rafeindir. Hvort efnið gefur rafeindir hér?`,
      `Klóríðjónin er Cl⁻ bæði fyrir og eftir hvarfið. Hvaða efni tekur við rafeindunum?`,
      `Skoðaðu ástandstáknin: hvaða efni er uppleyst eftir hvarfið og hvað ekki?`,
      `Þetta er massi eins móls. Í flöskunni er minna en eitt mól: finndu mólfjöldann fyrst.`
      and
      `Tölurnar eru réttar en fyrir og eftir hafa víxlast. Skoðaðu hvar málmarnir standa einir sem frumefni.`
- [ ] **The lines that ask again:**
      `Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,45.`,
      `Þetta er of gróft námundað til að meta það. Vogin sýnir 0,01 g, svo skráðu massann með tveimur aukastöfum.`
      and the one for an oxidation number, which begins `Skrifaðu oxunartöluna sem heila tölu`.
- [ ] **The answers printed with a right answer or after a second wrong try**, such as the
      one on the mark of the flask, which begins
      `Mólstyrkur er mól af uppleystu efni í hverjum lítra af lausn, ekki af vatni.`
- [ ] **The result screen:** `Spárnar tvær teljast ekki með.` and the sentence that begins
      `Hópurinn bjó til 100 mL af 0,1 M`.

**Hand checks**

- [ ] On a phone: the salt can be picked and `Byrja` reached on the opening page, the three acts
      at the mæliflaska each show their result without scrolling, and the four oxidation-number
      fields can be filled with the keypad open.
- [ ] With a screen reader: the row of metals is read with its arrow and what is marked, and
      each glass with what is in it and what is seen.

**Known limits of the fit** (measured 2026-12-23 at 360×640, 390×664, 375×548, 740×340, 1366×768
and 1440×900, a right run and a run of two wrong tries on every item): every step shows its
prompt, its control and its verdict without a scroll, with two exceptions. The opening page is a
page to read, so `Byrja` is below the fold at 375×548 and on a phone on its side. On a phone on
its side the two predictions open with their picture on screen, and the last options and
`Sjá hvað gerist` are a short scroll down.

### C44. Útfellingarhvörf: five predictions before the pouring in Kanna (2026-12-23)

Kanna in Útfellingarhvörf let a student pour and look. It now opens on five glasses the student
calls before they are poured, and the free pouring of the seventeen pairs comes after them. Nothing
is counted. Claude drafted every word. Design and sources: the game's README, "Kanna opens on
predictions".

**Wording to read**

- [ ] **The five predictions**, each with its set-up, its options and an explanation
      (`src/data/kanna.ts`), the two lines under a poured glass (`Hvítt fast efni myndast og sest á
botninn. Það heitir botnfall.` and `Hvítt botnfall myndast: AgCl`), and the table of the four
      pairs: headings `Par`, `Efni`, `Í vatni`, and the lines `tær lausn, var í glasi`, `leysist
upp í vatni`, `leysist ekki upp: botnfallið`. The words are plain ones (`botnfall`, `fast
efni`, `tær lausn`, `leysist upp`); the glossary's `auðleystur` and `torleystur` are left to
      Skilja, where the table is.

**Rulings**

- [x] **The five glasses and their order.** AgNO₃ + NaCl (what happens), the same glass (which two
      ions made the solid), AgNO₃ + KCl (the same solid with another ion beside the chloride),
      NaCl + KNO₃ (nothing), Pb(NO₃)₂ + KI (yellow PbI₂). The last is the one the teacher shows in
      the spring lab. Say if the class would rather open on it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The first solid is not named** until the student has said which two ions made it. The line
      under the glass says only that a white solid forms and that it is called `botnfall`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The last explanation says the glass could not be called** from the ones before it:
      `Það þarf að prófa, eða kunna reglurnar sem koma í 1. hluta.` It is there to make the
      table in Skilja wanted.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The third glass, AgNO₃ + KCl, is not one of the seventeen pairs** of the bench, Æfa or
      Beita. It comes from the same engine. Say if it should join the bench.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The bench still asks for a glass of each kind** before `Áfram`, though the predictions have
      shown both, so that every student pours something of their own choosing. Say if `Áfram`
      should be open from the start.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **No prediction is asked before a pour on the bench.** It was weighed and left out: the pairs,
      the beakers and the result fill a phone screen there, and a guess with nothing to reason from
      teaches little. Say if it is wanted anyway.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Not built yet, both advised in the Year 1 review:** the student writing down the pattern
      from their own pours before Skilja shows the book's table, and an unknown-bottle task as the
      last application. They follow as their own pieces unless you say otherwise.
      Both are built since: Reglublaðið (C45) and Hvað er í glösunum? (C46).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Hand checks**

- [ ] Play Kanna on a phone and on a school laptop. In the browser checks, at 360 by 640, 390 by
      664 and 375 by 548 each prediction opens with its glasses, the question, the options and
      `Sjá hvað gerist` on screen, and after it the picked option, what happened, why, and `Áfram`.
      At 1366 by 768 and 1440 by 900 nothing scrolls.

**Known limits of the fit**

On a phone on its side (740 by 340) a prediction opens with its options and `Sjá hvað gerist` a
short scroll below the glasses, and after the second prediction `Áfram` is below the table of
pairs. The other games' predictions do the same there; a two-column prediction for a phone on its
side would be a change to the shared `PredictionStep`.

### C45. Útfellingarhvörf: Reglublaðið, the rules written from the glasses, in Skilja (2026-12-23)

Skilja showed the three equations with the book's solubility table folded under them. It now opens
on Reglublaðið: the salts of the bench's seventeen glasses, sorted by ion, and the student writes
the rule each group follows before the book's table is shown beside their own. The three equations
come after, unchanged. Nothing is counted. Claude drafted every word. Design and sources: the
game's README, "Skilja opens on the rule sheet".

**Wording to read**

- [ ] **The rule item**: heading `Reglublaðið`; the first lead `Söltin úr glösunum í Kanna,
flokkuð eftir jónum. Skrifaðu regluna sem þau fylgja, með sem fæstum undantekningum.` and the
      later ones `Skrifaðu regluna sem þessi sölt fylgja, með sem fæstum undantekningum.`; the two
      lists `Leystust upp í vatni` and `Mynduðu botnfall` (empty: `Mynduðu botnfall: ekkert
salt.`); the controls `Klóríð og joðíð eru` over `auðleyst` (`leysast upp í vatni`) and
      `torleyst` (`mynda botnfall`), and `nema með (engri, einni eða fleiri)` over the ions.
- [ ] **The five group headings**: `Sölt með Na⁺, K⁺ eða NH₄⁺`, `Nítröt (NO₃⁻)`, `Klóríð (Cl⁻) og
joðíð (I⁻)`, `Súlföt (SO₄²⁻)`, `Karbónöt (CO₃²⁻), krómöt (CrO₄²⁻), fosföt (PO₄³⁻) og súlfíð
(S²⁻)`.
- [ ] **The sentence the student builds** (`Reglan þín`): `Klóríð og joðíð eru auðleyst.
Undantekningar: Ag⁺ og Pb²⁺.` (as reworded in C84), and with a word but no ion picked `Engar undantekningar.`
- [ ] **The verdicts.** Right: `Reglan þín stenst öll 12 söltin í listunum tveimur.` A rule that
      calls salts wrong: `Eftir reglunni þinni ættu 2 sölt sem mynduðu botnfall að leysast upp.
Eftir henni ætti eitt salt sem leystist upp að mynda botnfall. Berðu regluna saman við
listana tvo.` A rule that holds but the long way round: `Reglan þín stenst öll söltin í
listunum, en undantekningarnar eru 4. Sé reglunni snúið við eru þær 2. Regla á að þurfa sem
fæstar undantekningar.` (with no exception the other way: `eru þær engar`).
- [ ] **The table page** (as reworded in C84): `Reglublaðið þitt og tafla kennslubókarinnar`;
      `Reglurnar þínar eru þær sömu og í kennslubókinni. Hún byggir á fleiri söltum en þú sást í
Kanna, svo hún nefnir fleiri jónir og fleiri undantekningar.`; the column labels `Þú skrifaðir`,
      `Kennslubókin`, `sama reglan`, `nær lengra en glösin`, and for fluorides and hydroxides
      `Sést ekki af glösunum` with `Glösin skiptast jafnt, svo af þeim sést ekki hvort er reglan
og hvort undantekning.`
- [ ] **Skilja's card on the menu**: `Finndu leysnireglurnar út frá glösunum og sjáðu þrjár jöfnur
um sama efnahvarfið.` It read `Sameindajafna → heildarjónajafna → nettójónajafna.`

**Rulings**

- [x] **The rule sheet is the first part of Skilja**, not a card of its own and not the end of
      Kanna. So Kanna stays free of rules, and a student who opens Skilja again writes the five
      rules again before the equations. Say if it should be its own card on the menu, or skippable
      the second time.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Five of the book's seven rows are asked.** The bench's glasses show one fluoride that
      dissolves and one that does not, and two hydroxides of each kind, so no rule can be written
      from them; the table page says so and shows the book's rows. Adding a glass or two to the
      bench would bring them in. Say if that is wanted.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The rules the bench gives are narrower than the book's**: chlorides and iodides without
      bromide, the exceptions Ag⁺ and Pb²⁺ without Hg₂²⁺, sulfates with Ba²⁺ and Sr²⁺ but not Ca²⁺,
      Ag⁺ or Pb²⁺. The student's rule is marked right when it fits what the glasses showed, and the
      table page marks the book's row `nær lengra en glösin`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A wrong rule is told how many salts it gets wrong, never which.** The student finds them in
      the two lists. Say if a second miss should point at one salt.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Any number of tries, and nothing counted.** The rule stays open until it is right, as the
      beaker in Lausnir does (`docs/game-ux-standard.md`, "A control that stays live"). The
      alternative is the counted loop of two tries, which would print the rule after the second.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The fewest exceptions wins.** `Karbónöt, krómöt, fosföt og súlfíð eru auðleyst.
Undantekningar: Ag⁺, Ca²⁺, Cu²⁺ og Zn²⁺.` accounts for the same nine salts as the book's rule and is sent
      back with the count of exceptions each way (4 against 2; for the sulfates also 4 against 2).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The words are `auðleyst` and `torleyst`**, the glossary's (`soluble;auðleystur`,
      `insoluble;torleystur`). Ruled 2026-12-24 (Siggi: "Auðleyst is the official translation of
      soluble, and torleyst is the official translation of insoluble"), against the book's
      `leysanleg` and `óleysanleg` (104 and 44 in its text), which this screen said until the
      Year 1 thread's sweep (PR 289). The quotes in this entry say the new words.
- [x] **The unknown-glass task advised in the same review** is built as its own practice,
      `Hvað er í glösunum?` (C46).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Hand checks**

- [ ] Play Skilja on a phone and on a school laptop. In the browser checks, at 360 by 640 and 390
      by 664 each rule opens with its lists, the word, the ions and `Athuga` on screen; after a
      miss the verdict, the ions and `Athuga` are on screen; after the right rule the sentence, the
      verdict and `Næsta`. At 1366 by 768 and 1440 by 900 nothing scrolls on a rule.
- [ ] With a screen reader: the sentence under `Reglan þín` is read as the rule changes, and after
      `Athuga` focus is on the verdict.

**Known limits of the fit**

After a miss on the two tallest groups (chlorides and iodides; carbonates and the rest) a 360 by
640 phone shows the verdict, the ions and `Athuga` with the top of the lists a short scroll up. On
the smallest phone (375 by 548) the first and third groups open with `Athuga` a short scroll down.
On a phone on its side a rule opens with `Athuga` at most one scroll down, and after `Athuga` the
ions are partly above the verdict. The table page is a page to read: about two and a half screens
on a phone, and `Áfram` is below the fold on a laptop too.

### C46. Útfellingarhvörf: Hvað er í glösunum?, unmarked glasses named by pouring (2026-12-23)

The last of the three additions the Year 1 review advised for this game: the precipitation table
used as a tool. Three or four unmarked glasses each hold one of the solutions listed; the student
pours labelled solutions into samples, sees only cloudy or clear, and names every glass. Three
puzzles, `N af 3 rétt` on its own card on the menu. Every outcome is derived from the game's rule
table, nothing is stored. Claude drafted every word. Design and the table of puzzles: the game's
README, "Hvað er í glösunum?".

**Wording to read**

- [ ] **The card**: eyebrow `Æfing`, title `Hvað er í glösunum?`, subtitle `Ómerkt glös og merktar
lausnir: finndu hvað er í hverju glasi.`
- [ ] **The task**: `Í glösunum eru NaCl, Na₂CO₃ og NaNO₃, ein lausn í hverju.` and `Finndu hvað er
í hverju glasi, í sem fæstum prófunum.`
- [ ] **The table**: read out as `Glösin og prófanirnar`, with the caption `Glösin í röðum og
merktu lausnirnar í dálkum. Aftast velur þú hvað er í glasinu.`; the column heading `Glas`
      (read out, not printed on a phone); a cell reads `Glas A, AgNO₃: óprófað`, then `botnfall`
      or `tær lausn`; the choice at a row's end reads `Lausnin í glasi A` and opens on `Veldu`; the
      legend `tær lausn`, `botnfall`, `ekki prófað`, and the count `Prófanir: 3`.
- [ ] **The pouring**: the button `Helltu saman`; the line under it `Veldu reit í töflunni (glas og
merkta lausn) og helltu saman.`, then `Valið: AgNO₃ í sýni úr glasi A.`, then `AgNO₃ í sýni
úr glasi A: botnfall myndast.` or `…: ekkert botnfall, lausnin er áfram tær.`
- [ ] **A solution named twice**: `NaCl er valið fyrir tvö glös. Hver lausn er aðeins í einu glasi.`
- [ ] **The verdicts.** Right: `Öll glösin eru rétt merkt.` First miss: `Ekkert glas er rétt
merkt.` or `2 af 4 glösum eru rétt merkt.` (`1 af 3 glösum er rétt merkt.`), followed by
      `Berðu prófanirnar saman við leysnireglurnar. Þú mátt prófa meira.` Second miss: the count,
      then `Taflan sýnir nú hvað var í hverju glasi og hvar botnfall myndast.` (The count comes
      first there too since C84.)
- [ ] **Under a settled verdict**: `Botnfall með AgNO₃: AgCl og Ag₂CO₃.` for each labelled
      solution; under a wrong name in the table `þitt svar: NaCl` (was `ekki NaCl`, C84); and after a right answer `Þú notaðir 4
prófanir. 3 vel valdar prófanir duga alltaf, hvernig sem lausnirnar lenda í glösunum.` (with
      no test: `Þú merktir glösin án þess að prófa.`)
- [ ] **The folded table of rules** under the bench is headed `Leysnireglurnar`, the same table
      Skilja shows, and Beita since C84.

**Rulings**

- [x] **It is a card of its own**, an `Æfing` after Beita, and not Beita's last items. Beita's
      items are typed equations and this is a bench, and a student who has done Beita once can
      open it alone. Say if it should be the end of Beita instead.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A test never names the solid**, only cloudy or clear, until the answer is out. Naming it
      (`AgCl`) would give the glass away in one pour.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The glasses are named in the table, by a choice at the end of each row.** The standard puts
      fields in the controls; here the name sits beside the evidence it is read from, which is what
      keeps a four-glass puzzle on a 360 by 640 phone.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Two tries, as everywhere.** The first miss says how many glasses are right and never
      which; the bench is closed while that verdict stands and `Reyna aftur` opens it with every
      test kept, so more can be poured before the second try. After the second miss the table shows
      what each glass held and fills in every cell, the ones never poured marked `ekki prófað`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A solution chosen for two glasses is asked about and uses no try**, like text a field
      cannot read.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Tests are counted and never scored.** `Prófanir: n` is on screen throughout, and a right
      answer says how few always suffice (3, 5 and 5 here, worked out by search over every
      arrangement, against 6, 12 and 12 cells). A student who guesses right with no test is marked
      right and told so. Say if a guess with too few tests to know should not count.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The same three puzzles each time, dealt differently.** Which glass holds what changes with
      the number of runs saved, so a second play is not the first by rote; the first deal is fixed
      so the phone tests can replay it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The salts.** Puzzle 1: NaCl, Na₂CO₃, NaNO₃ with AgNO₃ and CaCl₂. Puzzle 2: Pb(NO₃)₂,
      Ba(NO₃)₂, Mg(NO₃)₂, KNO₃ with KI, Na₂SO₄ and Na₂CO₃. Puzzle 3: Ba(NO₃)₂, MgCl₂, MgSO₄, Na₂SO₄
      with BaCl₂, NaOH and Na₂CO₃. Silver is kept away from sulfate and hydroxide, where the book's
      table and the bottle disagree (Ag₂SO₄ is slightly soluble, AgOH falls out as Ag₂O). Say if
      the class would rather see salts from its own shelf.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Words.** `ómerkt glös`, `merktar lausnir`, `sýni`, `prófun`, `óprófað`: everyday words, none
      from `ordabok.md`, which has no entry for an unknown sample or a test of this kind. Say if
      the lab has its own words for them.
      **Stays: accepted 2026-12-25 (Siggi, decision card).**

**Hand checks**

- [ ] Play the three puzzles on a phone and on a school laptop. In the browser checks, at 360 by
      640 and 390 by 664 every state is whole on screen: the table, `Helltu saman` and `Athuga`
      before the commit; the verdict and `Næsta` after. At 1366 by 657 and 1440 by 789 nothing
      scrolls.
- [ ] With a screen reader: each pour is announced in the status line, the alert about a solution
      chosen twice is read at once, and after `Athuga` focus is on the verdict.
- [ ] With a keyboard: the cells are reached in row order, `Helltu saman` pours the picked cell,
      and Enter held down does not pour twice.

**Known limits of the fit**

On the smallest phone (375 by 548) the first puzzle opens with `Athuga` 5 px under the screen, and
after a verdict on the four-glass puzzles the top of the table is a short scroll up. On a phone on
its side the bench needs a scroll to `Helltu saman` and `Athuga`, and after the right verdict on the
third puzzle `Sjá niðurstöður` is one scroll down. The table of rules under the bench is folded and
opens below everything else, so reading it means scrolling away from the tests.

### C47. Takmarkandi hvarfefni's Stig 1 to 3 on the one interface (2026-12-23)

The three levels and the menu follow `docs/game-ux-standard.md`, so every Year 1 game is now in
`ALIGNED`. The reactions, the numbers and the order of the levels are unchanged. What a wrong
answer is told is new, and Claude drafted it: `utils/slips.ts` holds every sentence.

**Wording to read**

- [ ] **Stig 2, a wrong first count** (`utils/slips.ts`). The slip the number makes:
      `Þú tókst hærri töluna. Hvarfið stöðvast þegar annað hvarfefnið klárast, svo lægri talan ræður.`,
      `Þetta er fjöldi einda, ekki fjöldi skipta. Deildu fjölda einda með stuðli hvarfefnisins.`,
      `Þetta er fjöldi skipta. Margfaldaðu hann með stuðli myndefnisins.` and
      `Margfaldaðu fjölda skipta með stuðli myndefnisins, ekki hvarfefnisins.` Any other number gets
      the method:
      `Deildu fjölda einda af hvoru hvarfefni með stuðli þess. Lægri talan segir hve oft hvarfið getur gerst.`
      or `Margfaldaðu fjölda skipta með stuðli myndefnisins.`
- [ ] **Stig 3, a wrong first theoretical yield.**
      `Þú reiknaðir út frá hvarfefninu sem verður eftir. Fræðilegar heimtur ráðast af takmarkandi hvarfefninu.`,
      `Hlutfall stuðlanna vantar. Notaðu stuðlana í jöfnunni til að fara úr mólum hvarfefnis í mól myndefnis.`,
      `Þetta er fjöldi móla af myndefninu. Margfaldaðu með mólmassa þess til að fá grömm.` and
      `Þú lagðir saman massa hvarfefnanna. Hluti af öðru þeirra verður eftir, svo minna myndast.`
      The method:
      `Breyttu massa takmarkandi hvarfefnisins í mól, notaðu stuðlana í jöfnunni til að finna mól myndefnis og margfaldaðu með mólmassa þess.`
- [ ] **Stig 3, a wrong first percent yield.**
      `Þú snerir deilingunni við. Deildu raunheimtum með fræðilegum heimtum og margfaldaðu með 100.`,
      `Þetta er hlutfallið sem tugabrot. Margfaldaðu með 100 til að fá prósentur.` and
      `Raunheimtur eru alltaf minni en fræðilegar heimtur í þessum dæmum, svo svarið er undir 100 %. Deildu raunheimtum með fræðilegum heimtum og margfaldaðu með 100.`
      The method: `Deildu raunheimtum með fræðilegum heimtum og margfaldaðu með 100.`
- [ ] **The lines that ask again**, which use no try: `Svarið er heil tala, stærri en núll.`
      (Stig 2), `Ógilt gildi. Skrifaðu tölu, t.d. 12,5` and
      `Svarið er stærra en núll. Skrifaðu tölu, t.d. 12,5` (Stig 3).
- [ ] **Stig 3's card**: the chip `Dæmi 2 af 5 · Skref 3 af 3`; what earlier steps found, carried
      on the card as `Takmarkandi hvarfefni: …`, `Fræðilegar heimtur: …` and `Raunheimtur: …`; and
      the questions `Hvort hvarfefnið er takmarkandi?`,
      `Hve mikið af … getur mest myndast (fræðilegar heimtur)?` and
      `Hve mörg prósent fengust af fræðilegu heimtunum (prósentuheimtur)?` (reworded in C84).
- [ ] **The shown answers**: `Rétt svar: …`, with the working in a blue box headed `Útreikningur`
      (C84).
- [ ] **Unchanged words now on shared parts**: the level names (`Stig 1: Grunnhugtök`,
      `Stig 2: Leiðbeind æfing`, `Stig 3: Meistarapróf`) and their card texts, Stig 1's teaching
      page (`Aðferðin`) and its question `Hvort hvarfefnið klárast fyrst?` (it said `eyðist` until
      the clarity review, C84).

**Rulings**

- [x] **Stig 3 is one run of fifteen steps**, five problems of three, and its result is
      `N af 15 rétt`. It counted problems before. Each step is graded by itself, so a student who
      misses the limiting reactant can still get the two calculations right. **Ruled 2026-12-24
      (Siggi, decision card): kept as built. A level whose steps are graded one by one counts
      its steps.**
- [x] **Stig 3's review page between problems is gone.** The whole calculation comes under the
      last step's final verdict, and what each step found stays on the card for the next step.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A choice of two has one try** (Stig 1 and Stig 3's first step), by the standard. A wrong
      pick is told the answer and why at once. **Ruled 2026-12-23 (Siggi, decision card): a
      two-option question gets one try.**
- [x] **A typed number has two tries.** The first wrong one is told the slip or the method and
      never the answer; the second prints the answer and the worked sum.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **An entry that is no number uses no try** and is asked for again under the field. In
      Stig 2 that is anything but a whole number above zero. **Ruled 2026-12-23 (Siggi, decision
      card): asked again, no try spent.**
- [x] **What left the menu**: the `Framvinda` box and the list `Hvað lærir þú?`. Each card shows
      its level's best `N af M rétt`.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **A level is recorded as its result opens**, so leaving from the result page keeps it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Stig 2's `Aðferð:` box** stands above the counts on a phone, so the counts are directly
      over the field, and over the field on a laptop.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **On a laptop the worked solution stands under the buttons**, beside the verdict, so
      `Næsta` does not move when it opens.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Every Year 1 game is in the guard's `ALIGNED` list**, and the bench's two lines left
      `ALIGNED_FILES`, since the whole game is held now.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The two answers of Stig 1 and of Stig 3's first step are taller, and Stig 3's formulas
      are centred at 18 px** (2026-12-23, PR 271). PR 268 asked for this and it did not
      show, since a class handed to the shared option list lost to the list's own. PR 269 added
      `centered` and `large`, and the two screens use them now.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Hand checks**

- [ ] Play each level on a phone and on a school laptop. In the browser checks, with a wrong
      answer on every item: at 360 by 640 and 390 by 664 the question, the field or options and
      `Athuga` are on screen together, and so are the verdict and the button after it; the data a
      number is typed from is at most 334 px above its field. At 1366 by 768 nothing scrolls in
      Stig 1 and 2, and Stig 3 scrolls only to read `Útreikningurinn` (it runs about 110 px
      under the screen; the verdict and `Næsta` stay on it). No sideways scroll at 360 px.
- [ ] **On the smallest phone (375 by 548)** Stig 2's first item opens with `Athuga` about 20 px
      under the screen, and Stig 3's last verdict leaves `Næsta` up to 22 px under. Say if
      either should be tightened further.
- [ ] **On a phone on its side** a shown answer is a short scroll in Stig 2 and Stig 3.

### C48. Lewis-formúlur: Kanna on measured bonds, and Besta formúlan (2026-12-23)

Two new sections in `2-ar/lewis-structures`, built for the course's weeks on Efnatengi. Both are
on the one interface (`docs/game-ux-standard.md`). All the Icelandic is Claude's draft. Detail:
the game's README, "Kanna and Besta formúlan".

- [ ] **Read Kanna's three predictions** (`src/data/tengin.ts`): the set-up, question, options
      and explanation of each, and the closing sentence. The numbers are the book's (kafli 7,
      m68741, the table of bond lengths and bond energies): C–C 1,54 Å and 345 kJ/mól, C=C 1,34
      and 611, C≡C 1,20 and 837, C–O 1,43 and C=O 1,23. The third prediction rests on the
      book's sentence in m68740, that experiments show all three C–O bonds of the carbonate ion
      exactly alike.
- [ ] **Read Besta formúlan's opening page** (`src/components/BestaScreen.tsx`,
      `src/data/besta.ts`): the four guidelines, in the book's order and numbering (m68740), and
      the worked example on koldíoxíð's three formulas.
- [ ] **Read its question and verdict sentences** (`src/data/besta.ts`): „Hér eru þrjár
      Lewis-formúlur, og í þeim öllum hefur hvert atóm áttund. Reiknaðu formlegu hleðslurnar.
      Hver þeirra er æskilegust?“; the two first-try sentences („Önnur formúla hefur minni
      formlegar hleðslur.“, „Önnur formúla hefur jafn stórar hleðslur, en neikvæðu hleðsluna á
      öðru atómi.“); and the three reasons a formula loses by, each naming its guideline.
- [ ] **Read the two menu cards** (`src/App.tsx`). Kanna: „Hvað segja mælingar um tengin?“ and
      „Þrjár spár um lengd og orku tengja og um tengin í karbónatjóninni, áður en vokmyndir koma
      til sögunnar.“ Besta formúlan: „Þrjár Lewis-formúlur fyrir sama efnið, allar með áttund.
      Veldu þá æskilegustu út frá formlegri hleðslu.“
- [x] **Ruling: the name `Besta formúlan`.** The book says a formula is „æskilegri“ or
      „líklegust“, never „best“. The card could be `Æskilegasta formúlan` instead; the question
      itself already asks „Hver þeirra er æskilegust?“.
      **Stays as built (Siggi, 2026-12-24, on part B: "I agree with your recommendations";
      PR 290).**
- [x] **Ruling: where Kanna stands.** It is the third card, just before Stig 3, because its
      last answer (the carbonate ion's three bonds are alike) is why Stig 3's vokmyndir are
      needed. Every other game's Kanna is the first card. It could move to the top, where its
      first two predictions (shorter and stronger bonds) fit as well. **Ruled 2026-12-24 (Siggi,
      decision card): it stays the third card.**
- [x] **Ruling: the charges are held back until the last verdict.** A first wrong try is told
      only the charges of the formula it chose and that another formula does better, so the
      student still has to work out the other two. The other way is to print every charge with
      the first verdict, which gives the answer away.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the four species.** SCN⁻ is the book's own example and N₂O its own exercise;
      NO₂⁻ and ClNO are added, each with an atom order that is wrong (N=O–O, Cl–O=N). N₂O is the
      one question that turns on guideline 4: N≡N–O and N=N=O carry charges of the same size,
      and the negative one is on súrefni only in the first. No question turns on guideline 3,
      which three atoms in a row cannot decide; it is printed with the others and not applied.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: no measured bond length for the carbonate ion.** The book gives none, so Kanna
      shows only what the Lewis formula would predict (1,23 Å, 1,43 Å, 1,43 Å) beside the
      sentence that all three are measured alike. A measured value from a source you accept
      would make the point with a number.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Word: `tengjaorka`.** Your 2026-11-15 ruling, used here although this table's heading
      in the book says `tengisorka`. `Tengilengd` is the book's glossary word.
- [ ] **Hand check on a phone:** play Besta formúlan by touch; the three drawings and `Athuga`
      should be on screen together, and the charges should appear only with the last verdict.
- [ ] **Hand check with a screen reader:** each formula is read as its line formula and the
      lone pairs on each atom („N=C=S. Stök rafeindapör: N 2, C 0, S 2.“), and after the last
      verdict the charges are read with it.
- **Known limits, all on a stretch size.** On a phone on its side (740 by 340) both sections
  need a scroll to reach `Sjá hvað gerist` or `Athuga`, as every Kanna and every tall item does.
  On a laptop the folded guidelines card runs below the screen after a verdict; the verdict and
  `Næsta` stay on screen. The phone checks hold everything else (`e2e/mobile-game-screens.ts`).

### C49. Lausnatilraunin: the class lab Blöndun lausna as a bench in Lausnir (2026-12-23)

The last card on the game's menu, the class lab _Blöndun lausna og fellingarhvarf_ (EFNA2MH03).
The group picks its worksheet, A or B, makes up 100 mL of 0,1 M solution of its salt in a
mæliflaska (lausn 1) and dilutes a measured part of it to 250 mL (lausn 2). Eight graded items
and one prediction. Claude drafted every word.

**Rulings**

- [x] **Are the salts on the shelf CuCl₂ and Fe(NO₃)₃, or their hydrates?** **Ruled 2026-12-23
      (Siggi, PR 271): the hydrates.** The bench weighs 1,70 g of CuCl₂·2H₂O (170,48 g/mól) or
      4,04 g of Fe(NO₃)₃·9H₂O for 100 mL of 0,1 M, and the first item says that the jar holds
      the salt with its crystal water. The opening page still shows the worksheet's formula and
      name. Each formula stands in one place in the code (`SHEETS` in `utils/lausnabekkur.ts`).
- [x] **The molar mass of Fe(NO₃)₃·9H₂O prints as 404,02**, the sum of the atomic masses as the
      bench prints them (55,85, 14,01, 16,00 and 1,008). With unrounded masses it is 403,99, and
      the ruling's card said 404,00. All three are marked right. Say if the class's table gives
      other masses.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **A molar mass may be 0,25 % off, the grams 0,5 %, the volume and the ion's mólstyrkur
      0,5 %.** So `404` is right for Fe(NO₃)₃·9H₂O, while `170` for CuCl₂·2H₂O is asked for again
      with two decimals and uses no try, as is an entry that is no number. `1,7` g is right,
      being 1,70. A whole number within 1 of the molar mass without the water (`134`, `135`,
      `242`) is taken as the water left out and uses a try, as in Málmatilraunin (C43).
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **`Strikið` for the mark of the mæliflaska**, the worksheet's word. Málmatilraunin (C43)
      said `markið`. **Ruled 2026-12-23 (Siggi, PR 277): `strikið` on every bench;
      Málmatilraunin is changed.**
- [x] **The curved surface is `skálin` in the question and `bjúgflötur` in the answer.**
      `ordabok.md` gives `bjúgflötur`; the question describes the shape so that it does not turn
      on knowing the word.
      **Stays as built (Siggi, 2026-12-24, on part B: "I agree with your recommendations";
      PR 290).**
- [x] **`Útfellingarhvarfið` where the worksheet says `fellingarhvarf`.** **Ruled 2026-12-23
      (Siggi, PR 277): the games' word. As built.**
- [x] **The link to Útfellingarhvörf on the result screen.** It says that the worksheet's last
      part, KI with Pb(NO₃)₂, is in that game, and links to it. Say if the link is wanted.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The colour of lausn 1 on worksheet B.** The bench draws Fe(NO₃)₃(aq) yellow-brown and its
      flask is described as `gulbrúnni lausn`. Say what the class sees.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **The third act at the first flask is `Bæta vatni við`,** and the question about the mark
      opens with the water in the neck, short of the mark. The flask is drawn full only once
      that question is settled.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The item on filling past the mark** has one right answer, `Búa lausn 2 til aftur.` Say
      if the class is told otherwise.
      **Stands as the screen assumes it (Siggi, 2026-12-24: "Sheet A is OK."; PR 290).**
- [x] **The prediction is not counted**, and the result says so. It asks what the added water
      does to the mól of salt, before the volume is worked out.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **The menu shows the best run**, and the bench is never marked done.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**

**Wording to read**

- [ ] **The name `Lausnatilraunin`** (another choice is `Blöndun lausna`), the card's subtitle
      `Verkleg æfing: Blöndun lausna` and its description, which begins
      `Æfðu þig fyrir tilraunina:`.
- [ ] **The opening page:** `Veldu verkseðilinn sem hópurinn þinn fékk.`, the note
      `Fyrst býr hópurinn til lausn 1 úr föstu salti. Svo er hluti af henni þynntur í lausn 2.`,
      the buttons `Verkseðill A` and `Verkseðill B` with `CuCl₂, kopar(II)klóríð` and
      `Fe(NO₃)₃, járn(III)nítrat`, and under `Af verkseðlinum` the list of tools and
      `M₁ × V₁ = M₂ × V₂ (M = mólstyrkur og V = rúmmál)`.
- [ ] **The six acts:** `Vigta saltið`, `Leysa saltið upp`, `Bæta vatni við`,
      `Taka lausn 1 með pípettunni`, `Tæma pípettuna í flöskuna` and `Fylla að strikinu`, and the
      lines the bench says after each, such as
      `Saltið leystist upp þegar flaskan var hrist, um hálffull af afjónuðu vatni.` and the one
      that ends „og flöskunni hvolft nokkrum sinnum“.
- [ ] **The lines of the Mæliblað:** `Mólmassi CuCl₂·2H₂O (g/mól)`,
      `Lausn 1: massi CuCl₂·2H₂O (g)`,
      `Lausn 1: rúmmál (mL)`, `Lausn 2: tekið úr lausn 1 (mL)`, `Lausn 2: rúmmál (mL)` and
      `Lausn 2: mólstyrkur Cl⁻ (M)`.
- [ ] **The eight task lines**, such as
      `Hvað þarf að vigta mörg grömm af CuCl₂·2H₂O í 100 mL flöskuna?`,
      `Vatnið er komið upp í hálsinn og yfirborðið þar er skálarlaga. Hvar á skálin að standa þegar hætt er?`,
      `Hvers vegna er fyllt að strikinu í stað þess að hella 100 mL af vatni á saltið?`,
      `Hvaða tæki af verkseðlinum mælir 25 mL af lausn 1 nákvæmast?` and
      `Hópur fyllir óvart upp fyrir strikið á 250 mL flöskunni. Hvað á hann að gera?`
- [ ] **The options**, above all the three about the surface
      (`Brúnir skálarinnar eru við strikið og botninn undir því.`,
      `Botn skálarinnar situr á strikinu.`, `Öll skálin er ofan við strikið.`) and the four about
      filling past the mark.
- [ ] **The prediction:**
      `Hvað verður um mólfjölda saltsins í flöskunni á meðan vatninu er bætt við?`, its options
      `Hann minnkar`, `Hann breytist ekki` and `Hann eykst`, and the sentence shown with the
      result. The flasks are captioned `Fyrir` and `Eftir`.
- [ ] **The hints after a first wrong try**, above all
      `Litla talan á eftir Cl í CuCl₂·2H₂O segir hve mörg Cl-atómin eru. Teldu atómmassa Cl jafn oft.`,
      `Talan utan við svigann í Fe(NO₃)₃ margfaldar allt sem stendur innan hans. Hve mörg atóm af hverju frumefni eru þá í formúlunni?`,
      `Þetta er massi eins móls. Í flöskunni er minna en eitt mól: finndu mólfjöldann fyrst.`,
      `Þetta er meira en öll lausn 2.` and what follows it,
      `Þetta er mólstyrkur saltsins í lausn 2. Hve margar klóríðjónir gefur hver formúlueining af CuCl₂?`
      and `Það sem tekið er úr flöskunni er ekki hreint vatn. Hvað fer með því?`
- [ ] **The hydrate's lines (2026-12-23):** the first task,
      `Lausn 1 á að vera 100 mL af 0,1 M CuCl₂(aq). Saltið í krukkunni er með kristalvatni: CuCl₂·2H₂O. Hver er mólmassi þess?`;
      its answer, which ends `Kristalvatnið er vigtað með saltinu og telst því með.`; the answer
      on the mass, which ends
      `Í hverju móli af CuCl₂·2H₂O er eitt mól af CuCl₂, svo lausnin verður 0,1 M CuCl₂(aq).`;
      the hints
      `Þetta er mólmassi CuCl₂ án kristalvatnsins. Saltið er vigtað sem CuCl₂·2H₂O, svo vatnssameindirnar teljast með.`
      and
      `Þetta er massi CuCl₂ án kristalvatnsins. Saltið er vigtað sem CuCl₂·2H₂O: notaðu mólmassa þess af mæliblaðinu.`;
      the hint for water counted once, which begins `Talan 2 framan við H₂O segir að`; and the
      status line `Vogin sýnir 1,70 g af CuCl₂·2H₂O.`
- [ ] **The lines that ask again:**
      `Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,45.` and the three that
      begin `Þetta er of gróft námundað til að meta það.`
- [ ] **The answers printed with a right answer or after a second wrong try**, such as the one
      on the mark, which begins `Skálin heitir bjúgflötur.`, and the one on the pipette, which
      says the solution is drawn up `með belg, aldrei með munninum`.
- [ ] **The result screen:** `Spáin telst ekki með.`, the sentence that begins
      `Hópurinn bjó til 100 mL af 0,1 M` and the line that links to Útfellingarhvörf.

**Hand checks**

- [ ] On a phone: the worksheet can be picked and `Byrja` reached on the opening page, the six
      acts each show their result without scrolling, the three necks in the options about the
      surface can be told apart, and each number can be typed with the keypad open.
- [ ] With a screen reader: each flask is read with how full it is, the pipette with what it
      holds, and each of the three necks with where the surface stands.

**Known limits of the fit** (measured 2026-12-23 in CI's font at 360×640, 390×664, 375×548,
740×340, 1366×657 and 1440×789, both worksheets, a run of two wrong tries on every item): on the
three upright phones and both laptop sizes every step shows its prompt, its control and its way
on without a scroll. The bar's title is set a little closer on a phone, where `Lausnatilraunin`
was 2 px too wide for one line at 360 px. On a phone on its side `Byrja`, `Sjá hvað gerist` and
`Áfram` are a short scroll down, and an item's prompt is above the screen once `Athuga` is on it.

### C50. VSEPR-rúmfræði: Kanna on angles and a field, and Skautuð eða óskautuð? (2026-12-23)

Two new sections in `2-ar/vsepr-geometry`, built for the course's weeks on Lögun sameinda. Both
are on the one interface (`docs/game-ux-standard.md`). All the Icelandic is Claude's draft.
Detail: the game's README, "Kanna and Skautuð eða óskautuð?".

- [ ] **Read Kanna's three predictions** (`src/data/kanna.ts`): the set-up, question, options
      and explanation of each, and the closing sentence. The outcomes are the book's (kafli 7,
      m68742): metan is a ferflötungur with 109,5° between its bonds; vatn is bent at 104,5°,
      because lone pairs take more room than bonds; and a polar molecule turns in a field.
- [ ] **Read the practice's opening page** (`src/components/SkautunScreen.tsx`,
      `src/data/skautun.ts`): the rule („Sameind er skautuð ef hún hefur að minnsta kosti eitt
      skautað tengi og lögun þar sem tengisvægin jafnast ekki út.“), how an arrow is drawn
      („Tengisvægi er teiknað sem ör eftir tenginu, að rafneikvæðara atóminu. Örin er því lengri
      sem munurinn á rafneikvæðni er meiri.“), and the worked pair koldíoxíð and vatn.
- [ ] **Read its question, answers and verdict sentences** (`src/data/skautun.ts`): „Er
      sameindin skautuð, og hvar er þá neikvæði endinn?“; the three answers („Skautuð: neikvæði
      endinn er við F-atómið“, with „F-atómin“ where there are several, „Óskautuð: tengið er
      óskautað“ and „Óskautuð: tengisvægin jafnast út“); the four first-try sentences
      (`firstMiss`), which give no number; and the reasons, such as „C–Cl: munurinn á
      rafneikvæðni er 0,5 og tengisvægið vísar að Cl.“ and „Tengisvægin þrjú eru jafn stór og
      dreifast jafnt um B-atómið, svo þau jafnast út. Summan er núll og sameindin er óskautuð.“
- [ ] **Read the two menu cards** (`src/App.tsx`). Kanna: „Er sameind eins og formúlan á
      blaðinu?“ and „Þrjár spár um horn milli tengja og um hvaða sameind snýr sér í rafsviði,
      áður en reglurnar koma til sögunnar.“ The practice: „Átta sameindir. Leggðu tengisvægin
      saman í lögun sameindarinnar og segðu hvar neikvæði endinn er.“
- [ ] **Word: `tengisvægi`.** The book's running text says `tengisvægi` for one bond's moment
      (25 times) and `tvískautsvægi` for the molecule's; its glossary headword for the first is
      `tvískautsvægi tengis` (4 times). The running text was taken, and `ordabok.md` now carries
      `bond dipole moment;tengisvægi` and `dipole moment;tvískautsvægi`, where it had only
      `dipole;tvískaut`. Stig 3 still says `tvískautsvægi` of single bonds in several
      questions (`O-H tvískautsvægin`), which a rewording could bring in line.
- [ ] **Word: `jafnast út`.** The book says both that the moments `jafnast út` (10 times) and
      that they `núllast út` (6 times). The first was taken, as Stig 3 has it.
- [x] **Ruling: the electronegativities are the book's one-decimal figure** (m68738: H 2,1,
      C 2,5, N 3,0, O 3,5, F 4,0, …), now in `packages/shared/data/electronegativity.ts` and read
      by Lewis-formúlur too. Most tables today print two decimals (H 2,20, C 2,55). With the
      book's values C–H and S–H each differ by 0,4.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the eight molecules.** HF, H₂S, BF₃, NH₃, CH₄, CH₃Cl, PF₅ and SF₆, each one the
      book itself rules on in m68742, in order from one bond to six. CO₂ and H₂O are the worked
      pair on the opening page and in Kanna, and are asked in no question.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the arrows are held back until the last verdict.** A first wrong try is told
      what its answer claims and how to test it, and nothing is drawn, since the arrows are the
      answer. The other way is to draw each bond's arrow from the start and ask only for the
      sum, which makes the question easier and skips the step of reading the electronegativities.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the model.** An arrow's length is the electronegativity difference alone, as
      the book's rule has it, and a lone pair adds no arrow of its own. That decides all eight
      correctly. It could not rank NH₃ against NF₃, which Stig 3 explains in words.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the arrow has no plus sign at its positive end.** The book draws a small one
      there (m68742). Here the arrow is a plain arrow toward the more electronegative atom, and
      the rule beside the questions says so.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: Stig 3's four polarity questions are unchanged.** They are still words alone
      and could show the same arrow view with their settled verdict.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Hand check on a phone:** play the practice by touch. The drawing, the three answers and
      `Athuga` should be on screen together, and the arrows should appear only with the last
      verdict, beside the molecule.
- [ ] **Hand check with a screen reader:** each drawing is read as its formula, shape and atoms
      („NH₃, þríhyrningslaga pýramídi: N tengt H, H, H.“), and after the last verdict each
      bond's arrow and the sum are read with it.
- **Known limits, all on a stretch size.** On a 375 by 548 phone the practice's settled drawing
  of the taller shapes is partly above the screen, and on a phone on its side (740 by 340) a
  molecule needs a scroll to reach `Athuga`, as Kanna does to reach `Sjá hvað gerist` and
  `Áfram`. On a 360 by 640 phone klórmetan's settled drawing has 6 px of its top above the
  screen. The phone checks hold everything else (`e2e/mobile-game-screens.ts`), Kanna's three
  predictions at 375 by 548 included.
- **Fixed with it:** the menu's reference tiles broke `Þríhyrningslaga flatt` mid-word at
  360 px in CI's font; they have less side padding on a phone now.

### C51. The mark for extras, `Ítarefni`, in one Year 1, four Year 2 and three Year 3 games (2026-12-23)

Siggi ruled on 2026-12-23 which Year 2 sections go beyond EFNA2EH05, and which Year 3 ones go
beyond EFNA3JL05. Each stays in its game and carries a mark. The mark is the shared `ExtraMark` chip: `extra` on a `MenuCard`, or the chip
beside an item's heading (`docs/game-ux-standard.md`, Menu).

- [x] **The word.** **Ruled 2026-12-23 (Siggi, PR 277): `Ítarefni`, and years 1 and 3 use the
      same word.** It stands in one constant, `EXTRA_LABEL`.
- [x] **Stig 3 of Oxun og afoxun carries no mark.** His first answer listed balancing by
      half-reactions among the extras, from the course plan's wording. The class's handout Oxun
      og afoxun asks for half-reactions in its exercise 5, and he **ruled the mark off the same
      day (PR 277): Stig 3 is course material, Kerspenna keeps its mark, and balancing with
      H₂O and H⁺ in acid stays inside Kerspenna.**
- [x] **Where it stands.** On the card Kerspenna in Oxun og afoxun and on
      Samþynningareiginleikar in Millisameindakraftar, beside the title, grey on white. In Lögmál
      Hess it stands beside the heading of the two Born-Haber puzzles, and the Stig 2 card
      carries none, since six of its eight puzzles are taught.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Four kinds of item in Lífræn nafnagift's Stig 3 are marked** (built 2026-12-24,
      PR 287). Siggi, 2026-12-23: "The ethers, amines, amides and cis/trans are added in
      the elective course on organic and biochemistry." Stig 3 teaches alkóhól, aldehýð, ketón,
      karboxýlsýra and ester on two pages, asks eleven questions on them and ends
      `N af 11 rétt`. The result offers the Ítarefni: two marked pages and seven marked
      questions, numbered `1/7` to `7/7` and never counted. The Stig 3 card carries no chip, as
      in Lögmál Hess. Measured: the counted questions, the result with its offer and the
      Ítarefni questions are whole at 360 by 640, 390 by 664, 375 by 548 and on a laptop; the
      teaching pages scroll, as before (`Eter, amín og amíð` is 1 048 px tall at 360 px wide,
      `Cis og trans` 727 px); sideways at 740 by 340 `Opna ítarefni` is 13 px under the fold
      on the result, as in Lögmál Hess.
- [ ] **Choices Claude made in Lífræn nafnagift's Stig 3**, each small to change:
  - The Ítarefni's two teaching pages (`Eter, amín og amíð`, `Cis og trans`) come after the
    result too, so nothing of the elective course is read before the counted questions. In
    Lögmál Hess only puzzles moved; here teaching moved with them.
  - The ester has a page of its own, `Ester`, after the page of four groups, where it shared a
    page with eter, amín and amíð.
  - Question 14 (`Hvað heitir CH₃COOCH₃?`) offered `metoxýetan`, an ether, as a wrong option.
    It offers `própansýra` now, the ester's own hverfa, so no counted question shows an
    Ítarefni name.
  - The table under the questions (`Virknihópar og nafnhlutar`) lists five groups under the
    counted questions and all eight under the Ítarefni.
  - The mark stands beside the page's heading on an Ítarefni page, and beside the small line
    over the question (`ÞEKKJA VIRKNIHÓP`) on an Ítarefni question.
- [ ] **A count saved before the change is dropped in this game.** A card that said
      `16 af 18 rétt` says `Lokið` until the level is run again. Lögmál Hess keeps the old
      count until the next run (above). This game keeps its best run by share of right
      answers, so the old count would outlast every later run below `10 af 11`. Say if both
      games should do the same.
- [ ] **Wording drafted by Claude for it:** the page heading `Ester`; the heading
      `Eter, amín og amíð`; the reason under a wrong `própansýra`,
      `Própansýra er CH₃CH₂COOH: þrjú kolefni, karboxýlsýra.`; and the Stig 3 card, now
      `Virknihópar` over two sentences, `Fimm virknihópar, nöfn þeirra og formúlur.` and
      `Eter, amín og amíð fylgja sem ítarefni, ásamt cis og trans.` The card said
      `Virknihópar, cis og trans` over the sentence C35 still quotes,
      `Átta virknihópar, nöfn þeirra og formúlur, og cis og trans um tvítengi.`
- [x] **The chip says only the word.** Nothing on the menu explains it. Say if a menu with a
      marked card should carry a line on what the word means, and give the line.
      **Stays as built (Siggi, 2026-12-24, on part B: "I agree with your recommendations";
      PR 290).**
- [x] **Do marked items count?** **Ruled 2026-12-23 (Siggi, PR 277): "No: last in the level,
      not counted", with "Each level counts its taught items only: Hess Stig 2 ends N af 6 rétt.
      The Ítarefni items follow, marked, and a student may stop before them."** A marked card
      (Kerspenna, Samþynningareiginleikar) counts as any other card. Built for Lögmál Hess's
      Stig 2 in this PR, on shared parts (`useRunWithExtras`, `ResultScreen onExtras`), so the
      other three levels with marked items take the same form: Lífræn nafnagift's Stig 3
      (`N af 11 rétt`), pH Títrun's Stig 3 (`N af 9 rétt`) and Leysnijafnvægi's Beita
      (`N af 6 rétt`).
- [x] **How a student stops before the Ítarefni items** (Claude's design; the card did not
      settle it). The six taught puzzles end on the result, `N af 6 rétt`, which is saved then.
      Under `Til baka í valmynd` and `Æfa aftur` a bordered box carries the mark, one sentence
      and a third, grey-bordered button. The two puzzles then run as `1/2` and `2/2`, each
      marked at its heading, and lead back to the same result, where the box offers them again.
      `Æfa aftur` starts the six taught puzzles. The other form would be one run with a line
      between the parts; say if you would rather have that.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Wording drafted by Claude for that box:** the button `Opna ítarefni` and this sentence:
      `Ítarefnið sem fylgir fer út fyrir námsefni áfangans og telst ekki með í niðurstöðunni.`
      Both are in the shared `ResultScreen`, so every game says the same.
- [ ] **Stig 2's card in Lögmál Hess** now ends `Tvær Born-Haber-þrautir fylgja sem ítarefni.`
      (was `Tvær síðustu þrautirnar eru Born-Haber-hringferli.`). Drafted by Claude.
- [x] **A count saved before the change.** A student who had `7 af 8 rétt` on Stig 2 sees that
      on the card until the next run, which replaces it whatever its number (`5 af 6 rétt`
      takes the place of `7 af 8 rétt`). Among runs over the same number of puzzles the best is
      kept, as before (`bestCorrect`). Say if an old count should be cleared at once instead.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **On a phone held sideways (740 by 340)** the button `Opna ítarefni` is 13 px under the
      fold on the result; the two buttons above it are on screen. At 360 by 640, 390 by 664,
      375 by 548 and on a laptop the whole result is on screen.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **ppm and ppb in Lausnir's Stig 3** (Siggi, 2026-12-22:
      ppm might come in, as an extra), where they are drawn in one set with mass percent and
      mole fraction.
      **Ruled 2026-12-24 (Siggi, decision card "Make all eleven"): the ppm or ppb item gets the mark
      and comes last, so the level ends `N af 10 rétt`; massaprósenta and mólhlutfall stay
      counted.** Built 2026-12-25 (PR 306). The result offers the problem as the other games' do.
      It is one problem, drawn anew with each set, in ppm or in ppb. The two lines
      `ppm = …` and `ppb = …` on the formula card show beside it alone. Its hints cost nothing.
      A count saved over eleven (`9 af 11 rétt`) stays on the card until the next run, as in
      Lögmál Hess.
- [ ] **Wording drafted by Claude for it:** Stig 3's card in Lausnir gains the sentence
      `Eitt dæmi í ppm eða ppb fylgir sem ítarefni.`
- [x] **Year 3's Ítarefni** (built 2026-12-24, PR 290). **Ruled 2026-12-23 (Siggi):
      "Three: add polyprotic and Mohr".** Marked: in Hliðrun jafnvægis the numbers on how much
      K moves when the mixture is heated or cooled (which way it shifts is taught); in pH
      Títrun's Stig 3 the two problems on fjölvirkar sýrur (H₂SO₃ and H₃PO₄), last and not
      counted, so the level ends `N af 9 rétt`; in Leysnijafnvægi the two orders of
      precipitation (the Mohr pair, the order of three), last and not counted, so Beita ends
      `N af 6 rétt`, and Nærmynd's scene `Mohr-títrun`. Taught, so no mark: Kp, ICE in
      pressures and Tengd jafnvægi; gas collected over water and volumes of gas in reactions;
      weak bases and the pH of salt solutions. Measured in CI's font: both results with their
      offer are whole at 360 by 640, 390 by 664, 375 by 548 and on a laptop, and sideways at
      740 by 340 `Opna ítarefni` is 17 px under the fold; the Ítarefni items show their prompt
      through `Athuga` on arrival and the verdict with its buttons at the three phone sizes,
      except that at 375 by 548 the Mohr pair's verdict leaves `Næsta` 24 px under, as it did
      before the change.
- [ ] **Choices Claude made in the three Year 3 games**, each small to change:
  - Hliðrun jafnvægis: the chip stands after the numbers panel's heading,
    `Tölurnar á bak við hliðrunina` (`Hve mikið breytist K?` since 2026-12-26, C84), whenever
    the panel puts a number on how far K moved with temperature. The whole panel then carries it, though its line on Q is taught; say if
    only the lines on K should carry it. A heating or cooling the game has no number for shows
    no number and no mark, and no other stress is marked. On a phone the heading takes a
    second line with the chip (24 px).
  - pH Títrun: the reference tables under Stig 3's problems keep their pKₐ rows for H₂CO₃ and
    H₃PO₄ under the counted problems too, since the Henderson-Hasselbalch problems read them.
    No counted problem names a fjölvirk sýra.
  - Leysnijafnvægi: the two orders stand under a new small heading, `Hlutfelling`, which
    carries the chip. Of the menu's `Þú lærir` lines the one on hlutfelling carries it. In
    Nærmynd the scene's heading and its button in the row of scenes carry it, and the scene
    stays the fourth of four.
  - Neither card (Stig 3, Beita) carries a chip, as in Lögmál Hess and Lífræn nafnagift.
  - A count saved over the old number of items (`10 af 11 rétt`, `7 af 8 rétt`) stays on the
    card until the next run, which replaces it whatever its number, as in Lögmál Hess.
- [ ] **Wording drafted by Claude for Year 3's marks:** the heading `Hlutfelling`; pH Títrun's
      Stig 3 card, now `Styrkreikningar og títrunarferill` over
      `Reiknaðu styrk, pH og rúmmál og notaðu Henderson-Hasselbalch-jöfnuna. Tvö verkefni um fjölvirkar sýrur fylgja sem ítarefni.`
      (was `Styrkreikningar og fjölvirkar sýrur` over
      `Reiknaðu styrk, pH og rúmmál. Leystu verkefni um fjölvirkar sýrur og notaðu Henderson-Hasselbalch jöfnuna.`);
      and Beita's card in Leysnijafnvægi, now
      `Reiknaðu hvort botnfall myndast þegar tveimur lausnum er blandað. Tvö verkefni um hvað fellur út fyrst fylgja sem ítarefni.`
      (was `Q á móti Ksp með raunverulegri þynningu, og hlutfelling.`).
- [ ] **By hand on a phone:** the three menus at 360 px, where the chip moves under a title too
      long to share its line.

### C52. Millisameindakraftar: Kanna, Hvar verkar vetnistengið? and a prediction before Nærmynd (2026-12-23)

Three additions to `2-ar/intermolecular-forces`, built for the course's week on
millisameindakraftar. All are on the one interface (`docs/game-ux-standard.md`). All the
Icelandic is Claude's draft. Detail: the game's README, "Kanna", "Hvar verkar vetnistengið?" and
"Nærmynd".

- [ ] **Read Kanna's five predictions** (`src/data/hydrides.ts`): the set-up, question, options
      and explanation of each, and the closing sentence. The outcomes are the book's (kafli 10,
      m68761): the boiling point rises down group 14; water, ammonia and hydrogen fluoride boil
      far above their groups' trends; etanól boils at 78,4 °C and dímetýleter at −24,8 °C on
      one molar mass; and a hydrogen bond has 5 to 10 % of a covalent bond's strength.
- [x] **Ruling: the graphs print no reading.** The book gives the hydrides' boiling points only
      as points on its graphs, so the screens draw them, read to about 5 °C, and print only
      what the book's text states as a number: NH₃ −33 °C, HF 19,5 °C, water 100 °C and where
      each trend would put the lightest hydride (−120, −80 and −110 °C). Say if the graph should
      print each point's value, and from which source.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Word: `hýdríð`.** The book's word (ten modules use it, m68761 among them). `ordabok.md`
      had no entry and now carries `hydride;hýdríð`. Kanna's first step says what it means.
- [ ] **Read the practice's opening page** (`src/data/vetnistengi.ts`, `VETNISTENGI_INTRO`): the
      two conditions are headed „Vetni sem gefur“ and „Atóm sem tekur við“. Neither the book nor
      `ordabok.md` has a term for the giver and the taker of a hydrogen bond, so these are
      descriptions and not terms. Say if the class uses other words.
- [ ] **Read the seven first-try sentences** (`SLIP_TEXT` in the same file), which say what is
      wrong with the two atoms marked and never where the bond is, such as „Atómin tvö eru
      bundin hvort öðru í sömu sameind. Það er samgilt tengi. Vetnistengi verkar á milli tveggja
      sameinda.“ and „Vetnið sem þú merktir er bundið við kolefni. …“, and the reason printed
      with each settled verdict.
- [x] **Ruling: the eight pairs and their order.** Vatn og vatn, HF og HF, metan og vatn (no
      bond), ammóníak og ammóníak, metanól og vatn, dímetýleter og dímetýleter (no bond),
      dímetýleter og vatn, ammóníak og vatn. The order is fixed, from the plainest to the pair
      where a molecule can take a bond it cannot give. Six of the eight have a bond.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: every right pair of atoms counts.** Between ammóníak and vatn the bond can go
      from an H on N to the O or from an H on O to the N, and either is marked right. A bond is
      held to need a lone pair on the N, O or F that takes it, as the book's rule has it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the drawings show which atom is bound to which and not the shape.** The atoms
      stand on a square grid, so water's two bonds meet at a right angle, ammóníak lies flat and
      `CH₃` is one cell. The verdict says the molecules turn in the liquid where the two atoms
      do not face each other in the drawing.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Read Nærmynd's prediction** (`PREDICTION` in `src/data/naermynd-steps.tsx`): „Vatn sýður
      í potti við 100 °C. Bólur myndast á botninum og stíga upp í gegnum vatnið.“, „Hvað er inni
      í bólunum?“, the four options („Vetni og súrefni (H₂ og O₂)“, „Loft“, „Vatnssameindir
      (H₂O)“, „Ekkert efni, aðeins varmi“) and the explanation.
- [x] **Ruling: Nærmynd asks its prediction on every opening** and stores nothing, so a student
      who comes back for the alcohols answers it again (two taps). Say if once is enough, which
      means storing that it was made.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Read the two menu cards** (`src/App.tsx`). Kanna: „Suðumark: hvað heldur sameindum
      saman?“ and „Fimm spár um suðumark, frá metani til vatns, áður en kraftarnir fá nöfn.“ The
      practice: „Merktu atómin tvö sem vetnistengi verkar á milli, í átta pörum sameinda“.
      Nærmynd's card now ends „og hvað er í bólunum þegar vatn sýður.“
- [x] **Ruling: the menu's order.** Kanna, Nærmynd, Leysni, Stig 1 to 3, Hvar verkar
      vetnistengið?, Fasabreytingar og fasarit, Samþynningareiginleikar. Kanna stands first
      because it reaches the hydrogen bond before Stig 1 asks for it.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Hand check on a phone:** play the practice by touch. An atom is a circle of 44 px; the
      drawing, `Athuga` and the verdict should be on screen together, and the dashed bond should
      appear only with the last verdict.
- [ ] **Hand check with a screen reader:** an atom is read as its molecule, formula and what it
      is bound to („Sameind 1 (H₂O): H bundið við O“), two atoms that are alike read alike, and
      each of Kanna's graphs is read as a sentence that gives no value before the outcome.
- **Shared changes:** `PredictionStep`'s `setup` may be a function of whether the outcome shows
  (`docs/game-ux-standard.md`, A prediction), which Kanna's graphs use; every other prediction
  passes a node, as before. Its question carries `data-prediction-question`, and a recorded loop may
  name a `signature` element (`e2e/mobile-game-screens.ts`) for the double-tap check, where the
  prompt's own text changes at the commit, as it does when a set-up graph gains its bar.
- **Known limits, both on a stretch size.** At 375 by 548 the first three predictions of Kanna need
  a scroll of 14, 60 and 92 px to reach `Sjá hvað gerist`; its last two, Nærmynd's prediction and
  the practice fit there. On a phone on its side the first prediction's graph and Nærmynd's flask
  fill the screen once the outcome shows, and `Spáin stóðst` is a short scroll below (2 px and 14 px
  under the edge at 740 by 340), so their phone checks name the picture as the outcome, as
  Rafeindabygging's do (C42). A prediction laid out in two columns on a phone on its side would cure
  it in every game; it is not built.

### C54. A prediction before the Nærmynd of four more games (2026-12-23)

The Nærmynd of `2-ar/kinetics`, `2-ar/redox-reactions`, `1-ar/utfellingarhvorf` and
`1-ar/lausnir` now opens on one prediction, as Millisameindakraftar's does (C52): the shared
`PredictionStep`, then the scenes as before. Each asks about the slip its scenes are after, and
that slip is one of its options. All the Icelandic is Claude's draft. Each is `PREDICTION` in
the game's `src/data/naermynd-steps.tsx`, and every number in it comes from the game's own
functions. Detail: each game's README, "Nærmynd".

- [ ] **Read Hvarfhraði's prediction.** „Vetnisperoxíð brotnar niður: 2H₂O₂ → 2H₂O + O₂.
      Styrkurinn byrjar í 1,000 M og eftir 6,0 klst. er helmingurinn eftir, 0,500 M.“ „Hve
      mikið er eftir þegar aðrar 6,0 klst. eru liðnar?“ The options: „Ekkert, hvarfinu er
      lokið“, „Áttundi hluti af upphafsstyrknum“, „Fjórðungur af upphafsstyrknum“. The
      explanation: „Fjórðungur er eftir, 0,250 M. Hraði þessa hvarfs er í réttu hlutfalli við
      styrkinn, svo það hægir á sér eftir því sem efnið eyðist. Á hverjum 6,0 klst. hverfur því
      helmingur þess sem eftir er, ekki jafnmikið og síðast.“ The outcome draws the first-order
      flask at 6,0 and at 12,0 klst., 16 and 8 of 32 particles.
- [ ] **Read Oxun og afoxun's prediction.** „Sinkplötu er stungið ofan í bláa koparsúlfatlausn,
      CuSO₄(aq), og hún látin standa þar til hvarfinu er lokið. Meira en nóg er af sinki.“
      „Hvernig er lausnin þá á litinn?“ The options: „Jafnblá og í byrjun“, „Litlaus“, „Dekkri
      blá“. The explanation: „Lausnin verður litlaus. Það eru koparjónirnar, Cu²⁺, sem gera hana
      bláa. Hver þeirra tekur við 2 rafeindum frá sinkinu og sest á plötuna sem koparatóm, svo
      af 5,00 mmól í byrjun eru 0,00 mmól eftir. Í staðinn koma sinkjónir, Zn²⁺, sem eru
      litlausar eins og súlfatjónirnar.“ The outcome draws the flask at the end.
- [ ] **Read Útfellingarhvörf's prediction.** „Kalíumjoðíðlausn (KI) er hellt út í 25,0 mL
      af blý(II)nítratlausn (Pb(NO₃)₂) þar til allt blýið hefur fallið út sem gult botnfall,
      PbI₂.“ „Hvað er þá í vökvanum ofan á botnfallinu, auk vatnsins?“ The options: „Ekkert
      annað: þetta er hreint vatn“, „Kalíumjónir og nítratjónir, K⁺ og NO₃⁻“, „Blýjónir og
      joðíðjónir, Pb²⁺ og I⁻“. The explanation: „Í vökvanum eru kalíumjónir (K⁺) og nítratjónir
      (NO₃⁻). Þær jónir tóku engan þátt í hvarfinu, svo vökvinn er lausn af kalíumnítrati,
      KNO₃, en ekki hreint vatn. Blýjónirnar og joðíðjónirnar eru bundnar í botnfallinu.“ No
      option uses the word `meðjón`, which the scenes introduce later.
- [ ] **Read Lausnir's prediction.** „Matarsalt, NaCl, er leyst upp í vatni. Tvö rafskaut úr
      málmi standa ofan í lausninni og eru tengd við rafhlöðu og peru.“ „Hvað er þá í lausninni, auk
      vatnssameindanna?“ The options: „Heilar NaCl-einingar, dreifðar um vatnið“, „Jónirnar Na⁺
      og Cl⁻, lausar hvor frá annarri“, „Óhlaðin natríumatóm og klóratóm“. The explanation: „Í
      lausninni eru 4,00 mmól af jónum, Na⁺ og Cl⁻, og engin heil NaCl-eining: hver eining
      losnar í sundur þegar saltið leysist upp. Jónirnar eru hlaðnar og bera strauminn milli
      rafskautanna, og þess vegna logar peran. Óhlaðin atóm myndast ekki.“ The outcome draws the
      NaCl beaker with its bulb lit.
- [x] **Ruling: the options stand in a fixed order**, the same on every opening, since nothing
      is counted and the explanation names them. The right one is last in Hvarfhraði and second
      in the other three. Say if they should be shuffled.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: each is asked on every opening** and stores nothing, the same question as C52
      puts for Millisameindakraftar. One answer there settles all five.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the Nærmynd cards on the menus are unchanged.** Millisameindakraftar's card
      names its prediction; these four say what the view shows, as before. Say if each card
      should name the question.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Hand check on a phone:** open each Nærmynd, predict and tap `Sjá hvað gerist`: the
      picture, the verdict and `Áfram` should be on screen together, and `Áfram` should lead to
      the first scene, with the scenes as they were.
- [ ] **Hand check with a screen reader:** each outcome's drawing is read by its own label
      (Hvarfhraði's as two flasks, one for each time), and focus goes to the verdict after
      `Sjá hvað gerist`.
- **Fit, measured in CI's font with a wrong prediction.** At 360 by 640, 390 by 664 and 375 by
  548 the prompt and `Sjá hvað gerist` are on screen on arrival, and the picture, the verdict and
  `Áfram` after the tap. At 1366 by 657 and 1440 by 789 nothing scrolls.
- **Known limit, a phone on its side.** At 740 by 340 the question and its button do not fit
  together on arrival, and after the tap the picture and the verdict are on screen while `Áfram`
  is a short scroll below (its lower edge 25 to 63 px under the screen's). The pictures are 153
  to 186 px tall there. The two-column prediction named under C52 would cure it in every game.

### C55. A prediction before the Nærmynd of the six year-3 games (2026-12-23)

The Nærmynd of `3-ar/ph-titration`, `3-ar/gas-law-challenge`, `3-ar/jafnvaegisfasti`,
`3-ar/syrufastinn`, `3-ar/buffer-recipe-creator` and `3-ar/leysnijafnvaegi` now opens on one
prediction, as the five of C52 and C54 do: the shared `PredictionStep`, then the scenes as before.
So every Nærmynd on the platform has one. Each asks about the slip its scenes are after, and that
slip is one of its options. All the Icelandic is Claude's draft. Each is `PREDICTION` in the game's
`src/data/naermynd-steps.tsx` (Jafnvægisfastinn's in `src/data/naermynd-prediction.ts`), and every
number in it comes from the game's own functions. Detail: each game's README, "Nærmynd". The year-3
alignment thread agreed to it (C33).

- [ ] **Read pH Títrun's prediction.** „Ediksýra, 25,0 mL af 0,100 M lausn, er títruð með 0,100 M
      NaOH. Í jafngildispunktinum, eftir 25,00 mL, er mólfjöldi OH⁻ sem bætt hefur verið við jafn
      mólfjölda ediksýrunnar í upphafi.“ „Hvert er pH lausnarinnar í jafngildispunktinum?“ The
      options: „Undir 7“, „Nákvæmlega 7“, „Yfir 7“. The explanation: „Öll ediksýran hefur
      hvarfast, en eftir er asetatjónin, CH₃COO⁻. Hún er samoka basi veikrar sýru og þar með
      veikur basi: hún tekur róteind frá vatni og myndar OH⁻. Því er pH = 8,72, yfir 7. Væri sýran
      sterk, til dæmis HCl, væri pH 7,00 í jafngildispunktinum. Næst sérðu títrunina frá byrjun, skref fyrir skref.“ The outcome
      draws the flask at 25,00 mL.
- [ ] **Read Gaslögmál's prediction.** „Í strokknum er 1,00 mól af gasi undir lausum stimpli.
      Lóðið á stimplinum heldur þrýstingnum í 1,00 atm og rúmmálið er 24,6 L. Gasið er hitað úr
      27 °C í 54 °C, svo talan á hitamælinum tvöfaldast.“ „Hvað verður um rúmmálið?“ The options:
      „Það tvöfaldast“, „Það eykst um 9 %“, „Það breytist ekki“. The explanation: „Rúmmál gass við
      fastan þrýsting er í beinu hlutfalli við hitastigið í kelvinum, ekki í °C. Í kelvinum fór
      hitastigið úr 300 K í 327 K, sem er 9 % hækkun, og rúmmálið jókst jafnmikið, úr 24,6 L í
      26,8 L. Til að tvöfalda rúmmálið þarf 600 K. Senurnar á eftir sýna hvað sameindirnar gera,
      eitt lögmál í einu.“ The outcome draws the cylinder before and after.
- [ ] **Read Jafnvægisfastinn's prediction.** „Í lokaða flösku við 800 °C eru aðeins sett
      myndefni vatnsgashvarfsins, CO₂ og H₂, jafnmikið af hvoru: CO(g) + H₂O(g) ⇌ CO₂(g) + H₂(g).“
      „Hvað er í flöskunni þegar jafnvægi hefur náðst?“ The options: „Aðeins CO₂ og H₂, eins og í
      byrjun“, „Öll fjögur efnin“, „Aðeins CO og H₂O“. The explanation: „Hvarfið gengur líka til
      vinstri: CO₂ og H₂ hvarfast og mynda CO og H₂O. Í jafnvægi eru öll fjögur efnin í flöskunni,
      á myndinni 11 CO, 11 H₂O, 9 CO₂ og 9 H₂. Það er sama blanda og fæst þegar byrjað er á
      jafnmiklu af hvarfefnunum. Á næsta skjá sérðu leiðina þangað.“ (reworded 2026-12-26, C84)
      The outcome draws both flasks at equilibrium, with the colours named under them.
- [ ] **Read Sýrufastinn's prediction.** „Flússýra, HF, er veik sýra: í 1,0 M lausn hafa aðeins
      2,6 % sameindanna klofnað í H⁺ og F⁻. Lausnin er þynnt tífalt með vatni, í 0,10 M.“ „Hve
      stór hluti sameindanna hefur klofnað eftir þynninguna?“ The options: „Minni hluti en áður“,
      „Sami hluti og áður, því sýran er sú sama“, „Stærri hluti en áður“. The explanation: „Í
      1,0 M lausninni hafa 2,6 % sameindanna klofnað en í 0,10 M lausninni 7,9 %: á myndinni 1 og
      3 af 40. Því þynnri sem lausnin er, því stærri hluti sýrunnar klofnar. Sýrufastinn Ka
      breytist ekki við þynningu: hann lýsir sýrunni, en hlutinn sem klofnar fer eftir styrknum. Skrefin
      á eftir sýna hvers vegna.“ (reworded 2026-12-27, C84) The outcome draws the two glasses, 40 molecules in each.
- [ ] **Read Stuðpúðasmíði's prediction.** „Í 50 mL af stuðpúða eru ediksýra, CH₃COOH, og
      asetatjónir, CH₃COO⁻, jafnmikið af hvoru. 1,5 mL af 1,0 M saltsýru er dreypt í hann og pH
      lækkar aðeins úr 4,74 í 4,14.“ „Hvað varð um H⁺-jónirnar úr saltsýrunni?“ The options: „Þær
      eru enn lausar í lausninni“, „Asetatjónir tóku við þeim og urðu að ediksýru“, „Ediksýran
      tók við þeim“. The explanation: „Hver H⁺ bast asetatjón: H⁺ + CH₃COO⁻ → CH₃COOH. Fyrir voru
      10 CH₃COOH og 10 CH₃COO⁻ á myndinni, eftir eru 16 og 4, og engin H⁺ er laus. pH fylgir
      hlutfalli asetats og ediksýru, svo það lækkar lítið. Í hreinu vatni tekur ekkert við H⁺:
      sama saltsýra færir pH þar úr 7,00 í 1,54. Senurnar á eftir sýna þetta dropa fyrir dropa.“
      The outcome draws the buffer before and after.
- [ ] **Read Leysnijafnvægi's prediction.** „Eftir leysnireglunum er silfurklóríð, AgCl,
      „torleyst“. 50 mL af 1,0 × 10⁻⁵ M AgNO₃ er hellt saman við 50 mL af jafnsterkri
      NaCl-lausn.“ „Fellur silfurklóríð út?“ The options: „Já, nær allt silfrið fellur út“, „Já,
      en aðeins lítill hluti þess“, „Nei, ekkert fellur út“. The explanation: „Rúmmálið
      tvöfaldast við blöndunina, svo [Ag⁺] = [Cl⁻] = 5,0 × 10⁻⁶ M og Hvarfstuðullinn Q er margfeldi þeirra: Q = [Ag⁺][Cl⁻] =
      2,5 × 10⁻¹¹. Það er minna en Ksp = 1,8 × 10⁻¹⁰, svo ekkert fellur út: allar jónirnar haldast
      í lausn. „Torleyst“ salt leysist líka, aðeins mjög lítið, og þessi blanda er þynnri en
      mettuð lausn af AgCl. Senurnar á eftir sýna hvar mörkin liggja.“ The outcome draws the glass
      after mixing, with no solid.
- [x] **Ruling: Gaslögmál's question turns on °C against kelvin.** The setup says the number on
      the thermometer doubles, and „Það tvöfaldast“ is the slip. Say if that reads as a trick.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: Leysnijafnvægi's answer is that nothing comes down**, against a rule the year-1
      game Útfellingarhvörf teaches. The explanation says the rule's word is rough, not wrong.
      Say if the question should name a mixture where some does come down instead.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the options stand in a fixed order**, as in C54. The right one is last in pH
      Títrun, Sýrufastinn and Leysnijafnvægi and second in the other three.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: each is asked on every opening** and stores nothing. The answer to the same
      question in C52 settles all eleven.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [x] **Ruling: the Nærmynd cards on the menus are unchanged**, as in C54.
      **Accepted in bulk 2026-12-24 (Siggi, decision card).**
- [ ] **Hand check on a phone:** open each Nærmynd, predict and tap `Sjá hvað gerist`: the
      picture, the verdict and `Áfram` should be on screen together, and `Áfram` should lead to
      the first scene, with the scenes as they were.
- [ ] **Hand check with a screen reader:** each outcome's drawing is read by its own label, focus
      goes to the verdict after `Sjá hvað gerist`, and in pH Títrun, Stuðpúðasmíði and Gaslögmál
      the screen opens with focus on the bar's title, `Nærmynd`.
- **Focus on opening.** The Apps of pH Títrun, Stuðpúðasmíði and Gaslögmál leave focus to the
  screen they open, so there the prediction's screen focuses the bar's title itself. pH Títrun's
  `screen-anchoring.test.tsx` expected the scenes' `h2` on opening and now expects the bar's `h1`.
- **Fit, measured in CI's font with a wrong prediction.** At 360 by 640, 390 by 664 and 375 by
  548 the prompt and `Sjá hvað gerist` are on screen on arrival, and the picture, the verdict and
  `Áfram` after the tap. At 1366 by 657 and 1440 by 789 nothing scrolls. The pictures with their
  captions are 181 to 194 px tall on a phone.
- **Known limit, a phone on its side.** At 740 by 340 the question and its button do not fit
  together on arrival, and after the tap the picture and the verdict are on screen while `Áfram`
  is a scroll below (its lower edge 65 to 106 px under the screen's). The two-column prediction
  named under C52 would cure it in every game.

### C58. Blöðrutilraunin: the class lab Tilraun 3 as a bench in Gaslögmál (2026-12-24)

A card marked `Tilraun` on the game's menu, after Gasblöndur og efnahvörf: the class lab _Tilraun
3, Hlutleysing sýru með gasmyndun_ (EFNA3JL05). The group weighs 0,05 mól of matarsódi, puts it
in a balloon on a 500 mL bottle with 100 mL of borðedik, measures the filled balloon and works out
the CO₂ and the prósentuheimtur. Eight graded items and one prediction. Claude drafted every word.

**Rulings**

- [x] **The bottle's 450 mL of air is left out of the count.** **Ruled 2026-12-23 (Siggi,
      decision card): only the balloon's volume gives the CO₂.** The item that asks for the mól
      says so in its own line, since the printed worksheet still says to add the 450 mL, and an
      answer with the air added gets a hint that names the slip.
- [x] **`Kjörgaslögmálið` and `prósentuheimtur`, with the worksheet's `gaslíkingin` and `nýtni`
      named once each.** **Ruled 2026-12-23 (Siggi, decision card): the games' word, the
      worksheet's once.** As built.
- [x] **The readings are invented:** the balloon's ummál 39,0 cm, the pressure 1003 hPa and the
      room at 21 °C. They give a balloon of 1,00 L, 0,0410 mól of CO₂ and prósentuheimtur of
      82,0 %. Say what the class's balloons measure, and whether about 80 % is what they get.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The worksheet has no line for the room's temperature**, which PV = nRT needs. The bench
      reads 21 °C off a thermometer in the room and the Mæliblað has a line for it.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **4 % edik is read as 4 g of ediksýra in 100 mL**, 0,067 mól, so the matarsódi is the
      limiting reactant. Say if the bottle's label means something else.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The pressure is given in hPa, as on Veðurstofan's page**, and one item asks for it in
      atm (1003 hPa is 0,990 atm). The levels of the game stay in atm.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The balloon is taken as a sphere**, and `2πr` and `4πr³/3` are given beside the item. The
      worksheet prints the second and says `Þvermál / ummál`; the bench measures the ummál only.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The prediction** asks how large the balloon gets, with the air above the edik named in
      its set-up. Its options are about 1,67 L (the air added), about 1,22 L (all the CO₂) and
      something less than 1,22 L, which is what is seen. It is not counted.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Why the balloon holds less than the most possible:** the explanation says part of the
      CO₂ stays dissolved in the liquid, as in a fizzy drink, and that the balloon is no exact
      sphere. Say if the class is told another reason.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Where the uncertainty is largest** has one right answer, the balloon's ummál: the tape
      reads to 0,5 cm of 39,0 cm, about 1,3 %, which is about 4 % in the volume, against 0,2 %
      for the balance and 0,1 % for the pressure. The steps of the tools (0,01 g, 0,5 cm, 1 hPa)
      are invented.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Tolerances:** the grams and the pressure may be 0,5 % off, the radius 1 %, the volumes
      and the mól 1,5 %, the prósentuheimtur one percentage point. An answer worked out without
      rounding on the way, or with 273,15, is right.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **An entry rounded too far to mark is asked for again and uses no try** (`4` for the grams,
      `1` for the pressure), as in Lausnatilraunin (C49). The ruling of 2026-12-23 on tries
      covers an entry the bench cannot read; this half is still open in C40.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Left out of the bench:** the worksheet's pH readings before and after, and its questions
      on the equation and the samoka pair. The result screen says the class does those in the
      lesson. Say if they should be items.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As on the other benches:** the prediction is not counted and the result says so, the menu
  shows the best run, and the bench is never marked done.

**Wording to read**

- [ ] **The card's subtitle** `Verkleg æfing: Hlutleysing sýru með gasmyndun` and its description,
      `Æfðu þig fyrir tilraunina: matarsódi í edik, blaðra á stútinn og CO₂ talið með kjörgaslögmálinu.`
      The name `Blöðrutilraunin` is Siggi's (2026-12-24, his card on the lab screens' names; the
      screen was built as Blöðrubekkurinn and never reached main under that name).
- [ ] **The four acts:** `Hella edikinu í flöskuna`, `Vigta matarsódann`,
      `Setja blöðruna á stútinn` and `Mæla ummál blöðrunnar`, the two task lines
      (`Gerðu tilraunina tilbúna: edikið í flöskuna, matarsódinn vigtaður og settur í blöðruna.`
      and `Loftbólurnar eru hættar að myndast. Mældu ummál blöðrunnar þar sem hún er breiðust.`)
      and the lines the bench says after each act, such as
      `Matarsódinn er í blöðrunni og blaðran er á stútnum. Ekkert hefur enn farið ofan í edikið.`
- [ ] **The lines of the Mæliblað:** `Matarsódi sem við vigtuðum (g)`,
      `Mest mögulegt CO₂ (mól)`, `Loftþrýstingur (atm)`, `Hitastig í stofunni (°C)`,
      `Ummál blöðru (cm)`, `Rúmmál blöðru (L)`, `CO₂ sem myndaðist (mól)` and
      `Prósentuheimtur (%)`.
- [ ] **The eight task lines**, such as
      `Á verkseðlinum á að vigta 0,05 mól af matarsóda, NaHCO₃. Hve mörg grömm eru það?`,
      `Hvort hvarfefnið klárast fyrst, og hve mikið CO₂ getur þá mest myndast?`,
      `Hve mikið rúmmál tækju 0,0500 mól af CO₂ í stofunni? Á verkseðlinum heitir kjörgaslögmálið gaslíkingin.`,
      `Gerðu ráð fyrir að blaðran sé kúla. Hver er radíus hennar og rúmmál?` and the one that
      begins `Loft var í flöskunni fyrir hvarfið, svo rúmmál blöðrunnar er rúmmál gassins sem bættist við`.
- [ ] **The options** of the two choices, such as `Matarsódinn, svo mest myndast 0,0500 mól`,
      `Hvorugt, svo mest myndast 0,117 mól`, `Í ummáli blöðrunnar` and `Í loftþrýstingnum`, and
      the lines a wrong one gets (`Berðu mólin saman. Af hvoru efninu er minna?`).
- [ ] **The prediction:** its set-up
      (`Blaðran er á stútnum og matarsódinn enn í henni. Yfir edikinu í flöskunni eru um 450 mL af lofti.`),
      its question, its three options, what is seen
      (`Það freyðir í flöskunni og blaðran blæs út. Brotna línan sýnir kúlu sem tekur 1,22 L.`)
      and its explanation.
- [ ] **The hints for a typed slip**, about thirty, such as
      `Þetta er mólmassinn, massi eins móls. Á verkseðlinum er beðið um minna en eitt mól.`,
      `Þetta er þrýstingurinn í hPa. Hér er spurt um atm.`,
      `Hitastigið var notað í °C. Í PV = nRT er T alltaf í kelvinum: K = °C + 273.`,
      `Þetta er ummálið. Radíusinn er vegalengdin frá miðju kúlunnar út að brún.`,
      `Þetta er hlutfallið sem brot. Hér er spurt um prósentur.` and the one on the bottle's air,
      which begins `Þú bættir loftinu í flöskunni við rúmmálið.`
- [ ] **Asking again:** `Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,45.`,
      `Þetta er of gróft námundað til að meta það.` with what follows it for each field (such as
      `Vogin sýnir 0,01 g, svo skráðu massann með tveimur aukastöfum.`), and
      `Tölustafirnir eru réttir en komman er ekki á réttum stað.`
- [ ] **The eight explanations**, above all the one on the limiting reactant, which ends
      `Na⁺ er meðjón og er sleppt úr jöfnunni.`, and the last, on the uncertainty.
- [ ] **The captions beside the items:** `Atómmassar (g/mól)`, `Hvarfefnin`, `Gögn`,
      `Kjörgaslögmálið, PV = nRT`, `Formúlur`, `Af mæliblaðinu` and
      `Hve nákvæmt les hvert tæki?`
- [ ] **The result:** the line that begins `Úr 4,20 g af matarsóda mynduðust 0,0410 mól af CO₂`,
      `Spáin telst ekki með.` and
      `Í tímanum mælið þið líka pH ediksins fyrir og eftir hvarfið og skoðið samoka sýru-basa parið.`

**Hand checks**

- [ ] **On a phone:** play the bench through with a wrong answer first on each item. The task,
      the field or options, `Athuga`, the verdict and the way on should be on screen without a
      scroll, and each act at the bottle should leave the bottle and the next act on screen.
- [ ] **With a screen reader:** the bottle's drawing is read by its label at each stage, each
      act's line is announced, and focus goes to the verdict after `Athuga`.

- **Fit, measured in CI's font with wrong answers first.** At 360 by 640, 390 by 664, 375 by 548
  and 1366 by 657 every step shows its prompt, its control and its way on without a scroll; the
  tightest is 8 px inside the screen. The bottle's drawing is cropped while the balloon hangs
  limp.
- **Known limit, a phone on its side.** At 740 by 340 the first item's `Athuga` is 34 px under
  the screen on arrival, and the prediction's button 145 px under on arrival and 123 px under
  once the outcome shows. The two-column prediction named under C52 would cure the second.
- **Tests:** `blodrubekkur.test.ts`, `blodrubekkur-screen.test.tsx` and the bench's block in
  `e2e/mobile-game-screens.ts` (seventeen screens, nine of them loops).

### C59. Vetnistilraunin: the class lab Framleiðsla vetnis in Stilla efnajöfnur (2026-12-24)

A card marked `Tilraun`, last on the game's menu: the class lab _Verkleg æfing 5, Framleiðsla
vetnis_ (EFNA2MH03, spring). A strip of magnesíum in 2 M saltsýra in glas A, the gas collected
over water in glas B and lit with a match, then let rise into a dry glas C. Nothing is measured
in this lab, so nothing is typed: the student reads the row of metals, balances the worksheet's
two equations with the game's own steppers and answers its questions on what is seen. Eight
counted items and one prediction. Claude drafted every word.

**Rulings**

- [x] **`Virkniröð málma` and `magnesíum`, with the worksheet's `spennuröð málma` and `magníum`
      named once each.** **Ruled 2026-12-23 (Siggi, decision card): the games' word, the
      worksheet's once.** As built.
- [x] **The worksheet's `jónefni` is not named.** The glossary's word is `jónaefni`, and the
      guard on governed words refuses the shorter form anywhere in a game, so the screen says
      `jónaefni` alone. Say if it should be named once, as the other two are.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The name `Vetnistilraunin`** follows the six names on the card of 2026-12-24 and Siggi's
      own `vetnistilraun` of 2026-12-22. It was not on the card.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Where it sits:** last on the menu of Stilla efnajöfnur, because the lab's written work is
      two equations to balance and EFNA2MH03 opens on balancing. Say if it belongs in another
      game.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What is seen is taken from the worksheet's steps, not from a class:** it fizzes in glas
      A, the strip shrinks, glas B fills with gas, a `hvellur` is heard at glas B and at glas C,
      and `móða` sits inside glas C afterwards. Nothing says which pop is the louder. Say what
      the class sees and hears.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The four metals of the first item** are kopar, sink, silfur and járn, two on each side
      of `[H]` in the worksheet's row. Whether each releases vetni is worked out from the book's
      electrode potentials. Kvikasilfur and platína stand in the row as printed and are never
      asked about: the shared table of potentials has no row for them.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The record is called `Mæliblað` although nothing is measured.** Its nine lines hold the
      metals, both equations, the hvarfefni, the myndefni, the ions, where the magnesíum went
      and what the match showed at glas B and at glas C. Say if another word fits this lab.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The acts:** three set the lab up, one waits for glas B to fill and three test the gas.
      The last of those, `Skrá hvellinn á mæliblaðið`, is the screen's own: it keeps the
      flame's picture on screen until the student goes on.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The prediction** asks where the vetni is a few seconds after the two glös are turned
      with glas C above: in the lower glas, in the upper, or evenly in both. It is not counted.
      Its explanation says a molecule of H₂ is about 14 times lighter than one of N₂, worked
      out from the atomic masses.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Why the vetni rises in glas B** has one right answer, that a gas has a much lower
      eðlismassi than water. That vetni dissolves little in water is in the explanation and
      not in the option, which is two lines long so that the item fits the smallest phone.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last item** asks what the móða in glas C is and why glas B showed none: water
      formed in the burning, and glas B was wet already. Its wrong options are water carried
      over from the bikarglas and magnesíumklóríð carried with the gas. Say if the class is to
      notice another difference between the two glös.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Folded together or left out:** the worksheet's questions on whether the strip has
      changed, how, and the formula of the magnesíum afterwards are one item. Its footnote on
      2 M (73 g in a litre) is not shown.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Two parts of the levels gained an option.** `EquationEditor` and `AtomCounter` take
      `embedded`, which drops the card each draws around itself, so that the equation stands in
      the lab's own panel. The levels and both practices do not pass it and are unchanged.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As in the other labs:** the prediction is not counted and the result says so, the menu
  shows the best run, the card is never marked done, and a first wrong try says what is wrong
  with the student's own answer and never the answer. `Reyna aftur` keeps the marks and the
  coefficients.

**Wording to read**

- [ ] **The card:** its subtitle `Verkleg æfing 5: Framleiðsla vetnis` and its description,
      `Æfðu þig fyrir tilraunina: magnesíum í saltsýru, vetninu safnað yfir vatni og kveikt í því með eldspýtu.`
- [ ] **The row of metals:** its caption `Virkniröð málma (á verkseðlinum: spennuröð málma)` and
      the rule under it,
      `Málmar sem standa á undan vetni, [H], hvarfast við saltsýru og vetnisgas myndast. Þeir kallast vetnislosandi málmar.`
- [ ] **The seven acts:** `Fylla glas B af vatni og hvolfa því í bikarglasið`,
      `Setja magnesíumstrimilinn í glas A`, `Hella 2 M saltsýru yfir og setja tappann í`,
      `Bíða þar til glas B er fullt af gasi`, `Lyfta glasi B upp úr vatninu með opið niður`,
      `Bera logandi eldspýtu að opinu` and `Skrá hvellinn á mæliblaðið`; the three task lines
      (`Settu tækin upp og komdu efnahvarfinu af stað.`,
      `Fylgstu með glasi B meðan efnahvarfið gengur.` and `Prófaðu gasið í glasi B.`); and the
      lines the lab says after each act, such as
      `Það freyðir í glasi A. Loftbólur koma úr slöngunni og stíga upp í glas B.` and
      `Hvellur heyrist: vetnið brennur.`
- [ ] **The eight task lines**, such as
      `Hverjir þessara málma eru vetnislosandi? Merktu við alla sem eiga við.`,
      `Í glasi A hvarfast magnesíum (á verkseðlinum: magníum) við saltsýru. Magnesíumklóríð og vetnisgas myndast. Stilltu efnajöfnuna.`,
      `Magnesíumstrimillinn í glasi A minnkar smám saman. Hvar er magnesíumið eftir efnahvarfið?`,
      `Hvers vegna stígur vetnið upp í botninn á glasi B og ryður vatninu burt?` and
      `Eftir brunann var móða innan á glasi C. Hvaða efni er móðan, og hvers vegna sást hún ekki í glasi B?`
- [ ] **The options**, such as `Í lausninni í glasi A, sem Mg²⁺ jónir.`,
      `Hvergi: það eyddist í efnahvarfinu.`, `Vetnið er heitt, og heitt gas stígur upp.`,
      `Vetnisgas hefur miklu lægri eðlismassa en vatn.` and
      `Vatn sem myndaðist við brunann. Glas B var blautt fyrir, svo að þar sást það ekki.`
- [ ] **The lines a first wrong try gets:** `Þú merktir við málm sem stendur á eftir vetni í röðinni.`,
      `Þig vantar málm sem stendur á undan vetni í röðinni.`,
      `Hvarfefnin eyðast í efnahvarfinu. Hvoru megin við örina standa þau í jöfnunni?`,
      `Atóm hverfa ekki í efnahvarfi. Hvar stendur Mg hægra megin við örina í jöfnunni?`,
      `Loftbóla stígur líka upp í köldu vatni. Hvað er ólíkt með gasi og vökva?` and the others
      of their kind; for an equation, the levels' own line on which atoms do not add up,
      `Atómin standast á, en stuðlarnir eru ekki í lægstu heilu tölum.` and, once the second try
      is spent, `Réttir stuðlar eru:` with the equation.
- [ ] **The six explanations**, above all the one on the ions, which begins
      `Magnesíum er í flokki 2 og lætur frá sér tvær rafeindir`, the one on the metal, which
      begins `Magnesíumatómin láta frá sér rafeindir til H⁺ jóna í saltsýrunni`, and the last,
      which begins `Við brunann myndast vatn`.
- [ ] **The prediction:** its set-up, which begins
      `Glas B er fyllt aftur af vetni og tekið upp með opið niður.`, its question
      `Hvar er vetnið eftir nokkrar sekúndur?`, its options (`Í neðra glasinu, B`,
      `Í efra glasinu, C`, `Jafnt í báðum glösum`), what is seen
      (`Neðra glasið er tekið frá og logandi eldspýta borin að glasi C. Hvellur heyrist, og móða sest innan á glerið.`)
      and its explanation, which begins `Sameind vetnis, H₂, er um 14 sinnum léttari`.
- [ ] **The lines of the Mæliblað:** `Vetnislosandi af málmunum fjórum`, `Efnajafnan í glasi A`,
      `Hvarfefni`, `Myndefni`, `Jónir í magnesíumklóríði`, `Magnesíumið eftir hvarfið`,
      `Eldspýta við glas B` (`Hvellur`), `Efnajafna brunans` and `Eldspýta við glas C`
      (`Hvellur og móða á glerinu`).
- [ ] **What the drawings are read out as**, eleven lines such as
      `Glas B stendur á hvolfi í bikarglasinu, fullt af vatni. Slangan úr glasi A liggur upp í það.`
      and `Logandi eldspýta við opið á glasi C. Móða er innan á glerinu.`, and the captions
      `Gögn`, `Tækin` and `Efnajafnan`.
- [ ] **The result:** `Magnesíum í saltsýru gaf vetnisgas, og þegar vetnið brann varð til vatn.`
      and `Spáin telst ekki með.`
- [ ] **Four everyday words** chosen without a source: `magnesíumstrimill` (the worksheet's
      `strimill`), `hvellur`, `móða` and `freyðir`.

**Hand checks**

- [ ] **On a phone:** play the lab through with a wrong answer first on each item. The task, the
      options or the equation, `Athuga`, the verdict and the way on should be on screen without
      a scroll, and each act should leave the drawing and the next act on screen.
- [ ] **With a screen reader:** each drawing is read by its line, each act's line is announced,
      the steppers say which coefficient they change, and focus goes to the verdict after
      `Athuga`.

- **Fit, measured in CI's font with wrong answers first.** At 360 by 640, 390 by 664 and 1366
  by 657 every step shows its prompt, its control and its way on without a scroll; the tightest
  is 8 px inside the screen. At 375 by 548 all do but the first equation, whose `Athuga` is
  68 px under the screen on arrival, so its phone check does not list that size.
- **Known limit, a phone on its side.** At 740 by 340 no item shows both its prompt and
  `Athuga` on arrival: `Athuga` is 85 to 116 px under the screen on six of the eight, the prompt
  is above the screen on the other two, and the prediction's button is 143 px under. No check
  lists that size.
- **Tests:** `vetnisbekkur.test.ts`, `vetnisbekkur-screen.test.tsx` and the lab's block in
  `e2e/mobile-game-screens.ts` (twenty screens, nine of them loops).

### C60. Magnesíumtilraunin: the class lab Tilraun 1 as a lab screen in Gaslögmál (2026-12-24)

The first card marked `Tilraun` on the game's menu, after Gasblöndur og efnahvörf and before
Blöðrutilraunin: the class lab _Tilraun 1, Upprifjun með athugunum_ (EFNA3JL05), the review the
course opens with. The group burns about 2 cm of magnesíumborði, puts the ash in water, then puts
a measured piece of the ribbon in 5,0 mL of 2,0 M saltsýra, collects the gas and tests it with a
match. Eleven graded items and one prediction. Claude drafted every word.

**Rulings**

- [x] **The review set is a card in Gaslögmál, marked `Tilraun`, and not on the hub.** **Ruled
      2026-12-24 (Siggi, decision card "Accept both"):** "The review set for Tilraun 1 becomes a
      card in Gaslögmál." As built.
- [x] **The games' words, with the worksheet's named once each:** `magnesíum` (the sheet says
      `magníum`; the book writes `magnesíum` 168 times and the other never), `vermibreyting`
      (`hvarfavarmi`) and `megn saltsýra` (`óþynnt`). **Ruled 2026-12-23 (Siggi, decision card):
      the games' word, the worksheet's once.** As built. `Torleyst` is the sheet's own word.
- [x] **The piece the group cuts is invented: 2,1 cm**, so 0,0336 g and 0,00138 mól, and
      [Mg²⁺] comes to 0,28 M. The most the acid can take is 0,122 g, a piece of 7,6 cm. Say if
      the class's pieces are another length.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The solution is taken to be 5,0 mL still** after the piece has dissolved, and the worked
      answer says `rúmmál lausnarinnar er enn um 5,0 mL`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Left out of the count:** the worksheet's questions that are answered in free words. What
      is seen in the acid, why the charge is 2+, what M stands for and whether magnesíum is a
      vetnislosandi málmur stand in the worked answers; how the acid is neutralised, which ions
      mark acidic and basic solutions and whether magnesíum is hvarfgjarn are left to the lesson,
      and the result screen says so. Say if any should be an item.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The ash in water is the prediction**, not a counted item: the worksheet asks whether the
      product is auðleyst or torleyst and to describe its leysni in words. The explanation adds
      that the little that dissolves forms `Mg(OH)₂`, so the water turns slightly basic, which
      the worksheet does not ask.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The coefficients are typed into four fields**, with `1` written where the coefficient is
      one. A field that is no whole number of 1 or more is asked for again and uses no try. A
      balanced equation that is not in lowest whole numbers (`2, 4, 2, 2`) is wrong and uses a
      try, with a line that says the atoms add up and the coefficients can be divided.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Tolerances:** the grams, the length, the mól and the mólstyrkur may be 2 % off and the
      dilution 1 %, so `84` mL is right beside `83`. An answer worked out without rounding on the
      way is right.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **An entry rounded too far to mark is asked for again and uses no try** (`0,1` g, `8` cm,
      `0,001` mól, `0,3` M), as in Blöðrutilraunin (C58). This half of the rule on tries is
      still open in C40.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The flame is `gaslogi`, the worksheet's word, and the tool in the drawing's label is
      `Bunsen brennari`**, the glossary's. Say if the class calls the burner something else.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The piece is `bútur`, the worksheet's word**, where the Year 1 lab Vetnistilraunin (C59)
      says `magnesíumstrimill`, its own worksheet's word. The roll is `magnesíumborði` in both.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **`Sýru-basa hvarf` in two words**, as the worksheet and the book write it (22 to 5), in
      the last item's option and its line.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The worked answer on the dilution adds a safety line** the worksheet does not have:
      `Sýran er sett út í vatn, aldrei vatn út í megna sýru`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The two wrong ways to test the gas** are a glowing splint that flares up (súrefni) and a
      flame that goes out without a sound (koldíoxíð). Say if the class is taught other tests.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A long name gets its own line in the bar on a narrow phone.** `Magnesíumtilraunin` does
      not fit between `Til baka` and the position at 360 px and broke in the middle, so the
      shared `SectionBar` now puts a name with a word of 17 letters or more under the other two.
      The bar of Samþynningareiginleikar in Millisameindakraftar changes the same way; no other
      section's name in the games has such a word today.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Blöðrutilraunin now runs on the same screen** (`LabRun`), with its words, numbers and
      order unchanged; its tests and phone checks pass as they were written.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As on the other lab screens:** the prediction is not counted and the result says so, the
  menu shows the best run, the screen is never marked done, and the open question of the mark
  `Tilraun` beside a name that ends in -tilraunin is C29's.

**Wording to read**

- [ ] **The card's subtitle** `Verkleg æfing: Upprifjun með athugunum` and its description, which
      begins `Æfðu þig fyrir tilraunina: magnesíum brennt í gasloga og leyst í saltsýru.` The
      name follows Siggi's ruling on the lab screens' names (2026-12-24).
- [ ] **The nine acts:** `Klippa um 2 cm af borðanum`, `Halda bútnum í logann`,
      `Láta öskuna á úrgler`, `Mæla 5,0 mL af saltsýru í mæliglasi`,
      `Hella sýrunni í tilraunaglas`, `Mæla bútinn með reglustiku`, `Setja bútinn í sýruna`,
      `Halda öðru tilraunaglasi á hvolfi yfir` and `Bera logandi eldspýtu að opi glassins`; the
      four task lines, such as
      `Brenndu um 2 cm af magnesíumborða (á verkseðlinum: magníumborði) í gasloga. Haltu á bútnum með töng.`;
      and the lines the screen says after each act, such as
      `Búturinn brennur með mjög skæru, hvítu ljósi. Horfðu ekki beint í logann.` and
      `Það heyrist hvellur og móða sest innan á glasið.`
- [ ] **The lines of the Mæliblað:** `Magnesíum í loga`, `Askan í vatni`,
      `Saltsýra í glasinu (mL)`, `Lengsti bútur sem leysist (cm)`, `Búturinn okkar (cm)`,
      `Magnesíum í saltsýru`, `[Mg²⁺] í lausninni (M)`, `Logandi eldspýta við gasið` and
      `Megn sýra í 500 mL (mL)`, and what four of them hold: `Skært hvítt ljós, hvít aska`,
      `Að mestu óuppleyst`, `Freyðir, búturinn hverfur` and `Hvellur og móða`.
- [ ] **The eleven task lines**, such as `Hvaða efnajafna lýsir því sem gerðist í loganum?`,
      `ΔH er vermibreyting hvarfsins (á verkseðlinum: hvarfavarmi). Hvert er formerki hennar í brunanum?`,
      the one that begins `Nú fer magnesíum í saltsýru. Stilltu efnajöfnuna`,
      `Hvernig má sannreyna að gasið í glasinu sé vetni?`,
      `Móðan í glasinu er efnið sem myndast þegar vetni brennur. Hvaða efnajafna lýsir brunanum?`
      and `Hvers konar hvarf er hvarf magnesíums og saltsýru?`
- [ ] **The options** of the seven choices, such as
      `ΔH > 0, því það þurfti loga til að kveikja í magnesíuminu`,
      `Magnesíum oxast en ekkert afoxast`, `Logandi eldspýta við opið gefur hvell`,
      `H⁺- og Cl⁻-jónir, því HCl klofnar að fullu í vatni` and
      `Oxunar-afoxunarhvarf, því rafeindir flytjast frá Mg til H⁺`, and the line each wrong one
      gets, such as
      `Loginn kom hvarfinu af stað. Hvað gerðist eftir að kviknaði í bútnum: tók hann til sín orku eða gaf hann hana frá sér?`,
      `Sýra klofnar ekki í frumefnin sín í vatni. Hvað einkennir allar súrar lausnir?` and
      `Í útfellingarhvarfi myndast torleyst fast efni úr jónum í lausn. Varð lausnin gruggug?`
- [ ] **The prediction:** its set-up
      (`Hvíta askan, magnesíumoxíð, liggur á úrglerinu. Nú eru settir nokkrir dropar af vatni á hana.`),
      its question `Hvað verður um öskuna í vatninu?`, its three options, what is seen
      (`Askan liggur áfram í dropunum sem hvítt grugg.`) and its explanation.
- [ ] **The lines on the coefficients:**
      `Stuðlar eru heilar tölur, 1 eða hærri. Skrifaðu heila tölu í hvern reit.`,
      `Atómin standast á, en stuðlarnir eru ekki í lægstu heilu tölum. Þú getur deilt þeim öllum með sömu tölu.`
      and `Atómin standast ekki á.` with the count that follows it, such as
      `Vetni: 1 vinstra megin en 2 hægra megin.`
- [ ] **The hints for a typed slip**, about twenty, such as
      `Þú reiknaðir eins og hvert Mg-atóm þyrfti eitt HCl. Skoðaðu stuðlana í efnajöfnunni.`,
      `Rúmmálið var notað í mL. Mólstyrkur er mól í hverjum lítra.`,
      `Þú deildir í öfuga átt. Skoðaðu einingarnar: hvaða aðgerð á g og g/cm gefur cm?`,
      `Þetta eru mólin sem sýran gæti mest leyst upp. Búturinn ykkar er styttri en það.`,
      `Hvert Mg-atóm verður að einni Mg²⁺-jón, svo mólin eru jafnmörg.` and
      `Þetta er vatnið sem bætist við. Hér er spurt um megnu sýruna.`, and the five lines for an
      answer that fits none of them, such as `Deildu massanum með massa hvers cm af borðanum.`
- [ ] **Asking again:** the lines are Blöðrutilraunin's (C58), with what follows
      `Þetta er of gróft námundað til að meta það.` for each field here, such as
      `Skráðu lengdina með einum aukastaf.` and `Skráðu rúmmálið í heilum mL.`
- [ ] **The eleven worked answers**, above all the one on the burning, which ends
      `Hvíta askan er magnesíumoxíð.`, the one on ΔH, the one on the particles in the acid, which
      also says what M stands for, and the last, which ends
      `Magnesíum stendur á undan vetni í virkniröð málma, svo það er vetnislosandi málmur.`
- [ ] **The captions beside the items:** `Atóm í hverri formúlu`, `Gögn`, `Saltsýran`,
      `Þynning, M₁V₁ = M₂V₂` and `Efnisagnirnar`, with rows such as `Magnesíumborðinn`,
      `Megn sýra, M₁`, `Fyrir hvarfið` and `Eftir hvarfið`.
- [ ] **The drawings' labels**, read out by a screen reader, such as
      `Rúlla af magnesíumborða, töng og Bunsen brennari.`, `Hvít aska á úrgleri.` and
      `Logandi eldspýta við opið á glasinu sem gasið safnaðist í. Móða er innan á glerinu.`
- [ ] **The result:** the line that begins `Búturinn, 2,1 cm, leystist allur upp í 5,0 mL`,
      `Spáin telst ekki með.` and
      `Í tímanum ræðið þið líka hvernig saltsýra er hlutleyst og hvaða jónir einkenna súrar og basískar lausnir.`

**Hand checks**

- [ ] **On a phone:** play the lab through with a wrong answer first on each item. The task, the
      fields or options, `Athuga`, the verdict and the way on should be on screen without a
      scroll, and each act should leave the drawing and the next act on screen.
- [ ] **With a screen reader:** each drawing is read by its label at each stage, each act's line
      is announced, the four coefficient fields are read by the substance each belongs to, and
      focus goes to the verdict after `Athuga`.

- **Fit, measured in CI's font with wrong answers first.** At 360 by 640, 390 by 664, 375 by 548
  and 1366 by 657 every step shows its prompt, its control and its way on without a scroll; the
  tightest is 8 px inside the screen.
- **Known limit, a phone on its side.** At 740 by 340 the items do not show their prompt and
  `Athuga` together on arrival, so no check lists that size.
- **Tests:** `magnesiumbekkur.test.ts`, `magnesiumbekkur-screen.test.tsx` and the lab's block in
  `e2e/mobile-game-screens.ts` (twenty-two screens, twelve of them loops).

### C61. Jafnvægistilraunin: the class lab Tilraun 2 as a lab screen in Jafnvægisstjóri (2026-12-24)

The first card on the game's menu, marked `Tilraun` and standing before Æfingahamur: the class's
demonstration _Jafnvægi í efnahvörfum_ (Tilraun 2 of EFNA3JL05). The worksheet opens on three
sums, the grams of salt in 100 mL of each solution. Then the teacher shifts
`Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq)` in five tilraunaglös: glass 1 is the reference, solid KSCN
goes into glass 2, iron solution into glass 3, silver nitrate into glass 4, and glass 5 stands
in a water bath of 50 °C or more. Eight graded items and four predictions. Claude drafted every
word.

**Rulings**

- [x] **The five glasses open Jafnvægisstjóri, and the first sum is asked as the worksheet asks
      it.** **Ruled 2026-12-24 (Siggi, decision card "Accept both"):** "The five-tube opening
      asks for the grams of KSCN as your worksheet does, 0,019 g, and says the teacher dilutes a
      stronger solution." As built: the first item's worked answer ends
      `Svo lítið er ekki hægt að vigta af nákvæmni, svo kennarinn býr til sterkari lausn og þynnir hana.`
- [x] **The iron salt is weighed as its jar holds it, `Fe(NO₃)₃·9H₂O`**: 404,02 g/mól, so 8,08 g
      in 100 mL of 0,2 M. **Ruled 2026-12-23 (Siggi, decision card): the school's lab salts are
      hydrates**, and the worksheet itself tells the class to read the jar. A mass worked out
      without the water (4,84 g) gets a hint that names the slip.
- [x] **The games' words, with the worksheet's named once each:** `hliðrun jafnvægis` (the sheet
      says `breyting á jafnvægisstöðu`) and `kristalvatn` (`kristallavatn`, which the book never
      writes). **Ruled 2026-12-23 (Siggi, decision card): the games' word, the worksheet's
      once.** As built. A salt is `auðleyst` or `torleyst` (2026-12-24).
- [x] **A card of its own, first on the menu, and not a step inside Æfingahamur.** A card with
      its own result (`N af 8 rétt`) is how every class lab stands in its game. Its run does not
      count toward opening Keppnishamur, which still asks for five right answers in Æfingahamur
      (decision 101). Say if the lab should count there, or lead into Æfingahamur.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The student does the acts of a demonstration.** In class the teacher pours and the
      class watches. On the screen the student pours, adds the drops and shares the solution
      out, five acts in all, and the screen changes glasses 2 to 5 once the student has
      predicted what each will show.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Two of the worksheet's three sums are asked.** The third, the silver nitrate, stands in
      the second one's worked answer (`0,01 mól × 169,88 g/mól = 1,70 g`), since it is the same
      sum again. Say if it should be an item.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Both molar masses are given** on the sheet of facts beside their items (`M(KSCN)`,
      97,18 g/mól, and `M(Fe(NO₃)₃·9H₂O)`, 404,02 g/mól), so each item is the two steps from a
      volume and a mólstyrkur to grams. Adding up a hydrate's molar mass is asked in
      Lausnatilraunin (C49). Say if the student should add them up here too.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What each glass looks like is invented**, since no constant the games may ship gives a
      colour: the KSCN solution `litlaus`, the iron solution in the dropper `gulbrún`, the
      mixture and glass 1 `rauðgul`, glasses 2 and 3 `dökkrauð`, glass 4 `nær litlaus` with
      `hvítt botnfall`, glass 5 `ljósgul`. Say what the class sees, above all in glasses 4 and
      5, and whether glasses 2 and 3 end alike.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Which way each glass goes, and the sign of ΔH, are the game's own answers** for this
      system in Æfingahamur, with the silver salt read as a reactant taken out. That entry's
      ΔH, −20 kJ/mól, is stored and has no source (the book gives none), so the lab says
      `Útvermið, ΔH < 0` and prints no number.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The predictions are not counted**, as on every lab screen, and each offers the same
      three: `Hann dökknar`, `Hann dofnar` and `Hann breytist ekki`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Q against K is asked for glass 3 alone**, just after the drops and before the system
      has answered them. The worked answers on the silver salt and on the heating say what
      happens there: `Q > K` in glass 4, and in glass 5 `K` itself changes.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last item has two options and so one try** (útvermið or innvermið), by the rule on
      tries (2026-12-23).
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Tolerance: either mass may be 2 % off**, so `0,0194` g counts beside `0,019`, and `8,1`
      and a whole `8` g count for 8,08 g. `0,02` g of KSCN is rounded too far to mark and is
      asked for again with no try used, as on the other lab screens (the half of the rule on
      tries that is still open in C40).
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Three words the glossary does not have:** the salts' names `kalíumþíósýanat` and
      `silfurþíósýanat`, built on the book's `þíósýanatjón`, and `dropateljari`, which the book
      writes twice. `Flókajón` is the glossary's and `vatnsbað` the worksheet's.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The lab run is now a shared part.** The screen that Gaslögmál's two labs were built on
      (`LabRun`, C60) moved to `packages/shared` when this game needed it. Magnesíumtilraunin
      and Blöðrutilraunin keep their words, numbers and order, and their tests and phone checks
      pass as they were written.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The game's `Aðgengisval` shows under the lab**, as under the two modes: it belongs to
      the game's frame and not to one screen.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As on the other lab screens:** the menu shows the best run, the screen is never marked done,
  the menu's `Endurstilla` clears the lab's result with the modes', and the open question of the
  mark `Tilraun` beside a name that ends in -tilraunin is C29's.

**Wording to read**

- [ ] **The card's subtitle** `Verkleg æfing: Jafnvægi í efnahvörfum` and its description, which
      begins `Æfðu þig fyrir tilraunina: járn(III)jónir og þíósýanatjónir í fimm tilraunaglösum.`
      The name follows Siggi's ruling on the lab screens' names (2026-12-24).
- [ ] **The five acts:** `Hella 100 mL af KSCN lausninni í bikarglas`,
      `Taka svolítið af lausninni frá í tilraunaglas`,
      `Bæta 5 dropum af járn(III)nítratlausn í bikarglasið`,
      `Skipta lausninni í fimm tilraunaglös` and
      `Bæta 10 dropum af silfurnítratlausn í glasið sem tekið var frá`; the three task lines,
      such as
      `Kennarinn hefur þynnt sterkari lausn niður í 0,002 M. Helltu lausninni í bikarglas og taktu svolítið af henni frá í tilraunaglas.`;
      and the lines the screen says after each act, such as
      `Járnlausnin í dropateljaranum er gulbrún. Lausnin í bikarglasinu verður rauðgul.` and
      `Fimm tilraunaglös standa hlið við hlið og lausnin í þeim öllum er rauðgul. Glas 1 er viðmiðunarglas og við það er ekkert gert.`
- [ ] **The lines of the Mæliblað:** `KSCN í 100 mL (g)`, `Fe(NO₃)₃·9H₂O í 100 mL (g)`,
      `KSCN-lausn og járnlausn`, `Glas 1, viðmiðunarglas`, `Glas 2, fast KSCN`,
      `Glas 3, járnlausn`, `KSCN-lausn og silfurnítrat`, `Glas 4, silfurnítrat` and
      `Glas 5, 50 °C vatnsbað`, and what seven of them hold: `Rauðgul`, `Rauðgul, óbreytt`,
      `Dökkrauð` (twice), `Hvítt botnfall`, `Nær litlaus, hvítt botnfall` and `Ljósgul`.
- [ ] **The eight task lines**, such as
      `Í tilraunina þarf 100 mL af 0,002 M lausn af kalíumþíósýanati, KSCN. Hve mörg grömm af KSCN eru í lausninni?`,
      the one that begins `Það þarf líka 100 mL af 0,2 M lausn af járn(III)nítrati` and names
      the crystal water in both words, `Hvaða agnir úr saltinu eru í litlausu KSCN-lausninni?`,
      `Lausnin varð rauðgul þegar járnlausnin kom út í. Hvaða ögn gefur henni litinn?`, the one
      on Q, which ends `rétt á eftir, áður en kerfið bregst við?`,
      `Hvaða efni er hvíta botnfallið?`,
      `Ag⁺ kemur hvergi fyrir í jafnvægisjöfnunni. Í hvora átt hliðraðist jafnvægið samt í glasi 4, og hvers vegna?`
      and the last, which begins `Liturinn dofnaði þegar glas 5 hitnaði.`
- [ ] **The options** of the six choices, such as `K⁺-, S²⁻-, C⁴⁺- og N³⁻-jónir`,
      `Óklofnar KSCN-sameindir`, `Flókajónin FeSCN²⁺`, `K⁺- og NO₃⁻-jónirnar`,
      `Til vinstri, því Ag⁺ tekur SCN⁻ úr lausninni og [SCN⁻] lækkar`,
      `Það hliðraðist ekki. Droparnir þynntu lausnina og því dofnaði liturinn` and
      `Útvermið, ΔH < 0`, and the line each wrong one gets, such as
      `SCN⁻ er fjölatóma jón. Samgildu tengin innan hennar rofna ekki þegar saltið leysist upp í vatni.`,
      `Skoðaðu hvar [Fe³⁺] stendur í Q. Stækkar brotið eða minnkar þegar sú tala stækkar?`,
      `Sölt alkalímálma og nítröt eru auðleyst. Hvaða jónir eru þá eftir sem geta myndað torleyst salt?`
      and the one that begins `Í glas 3 fóru líka dropar af lausn, og þar dökknaði liturinn.`
- [ ] **The four predictions:** each one's set-up, such as
      `Í glas 2 fara nokkrir kristallar af föstu KSCN, og glasið er hrist.` and
      `Glas 5 er sett í vatnsbað sem er að minnsta kosti 50 °C heitt. Engu efni er bætt í það.`,
      its question (`Hvað verður um litinn í glasi 2?`), the three options, what is seen, such
      as `Kristallarnir leysast upp og lausnin í glasi 2 verður dökkrauð.` and
      `Rauði liturinn dofnar þar til lausnin er nær litlaus, og hvítt botnfall myndast.`, and
      its explanation, such as the one that ends
      `Það skiptir ekki máli hvoru hvarfefninu er bætt við.`
- [ ] **The hints for a typed slip**, five:
      `Rúmmálið var notað í mL. Mólstyrkur er mól í hverjum lítra.`,
      `Þetta eru mólin af saltinu. Hér er spurt um grömm.`,
      `Þú deildir með mólmassanum. Skoðaðu einingarnar: hvaða aðgerð á mól og g/mól gefur g?`,
      `Þetta er massinn í heilum lítra. Lausnin er 100 mL.` and
      `Þetta er massi Fe(NO₃)₃ án kristalvatnsins. Saltið er vigtað sem Fe(NO₃)₃·9H₂O: notaðu mólmassa þess.`,
      and the two lines for an answer that fits none of them, which begin
      `Finndu fyrst mólin af saltinu úr rúmmáli og mólstyrk lausnarinnar`.
- [ ] **Asking again:** the lines are Blöðrutilraunin's (C58), with what follows
      `Þetta er of gróft námundað til að meta það.` for each field here:
      `Skráðu massann með tveimur markverðum stöfum.` and
      `Skráðu massann með þremur markverðum stöfum.`
- [ ] **The eight worked answers**, above all the one on the red colour, which ends
      `K⁺ og NO₃⁻ taka ekki þátt og eru meðjónir.`, the one on Q, which ends with the
      worksheet's word for the shift, the one on the silver salt, which ends
      `Jafnvægi hliðrast líka þegar efni er tekið úr því, ekki aðeins þegar efni er bætt við.`,
      and the last, which ends `Kæling myndi dekkja litinn.`
- [ ] **The captions beside the items:** `Gögn`, with the rows `Lausnin` and
      `Saltið í krukkunni`, and `Hvarfstuðullinn`, with the rows `Q` and `Við jafnvægi`.
- [ ] **The drawings' labels**, read out by a screen reader, such as `Tómt bikarglas.`,
      `Bikarglas með tærri, litlausri lausn. Við hlið þess er tilraunaglas með svolitlu af sömu lausn.`
      and `Tilraunaglasið sem tekið var frá. Hvítt botnfall hefur myndast í lausninni.`, and
      the five glasses', which reads each glass in turn:
      `Fimm tilraunaglös hlið við hlið. Glas 1: rauðgul lausn.` and so on, with
      `með hvítu botnfalli` where there is one.
- [ ] **The result:** `Spárnar fjórar teljast ekki með.`, the line that begins
      `Meira af hvarfefni hliðraði jafnvæginu til hægri og liturinn dökknaði, í glösum 2 og 3.`
      and
      `Í Æfingaham spáir þú fyrir um sömu áhrif í öðrum efnahvörfum, og þar bætast þrýstingur og hvati við.`

**Hand checks**

- [ ] **On a phone:** play the lab through with a wrong answer first on each item. The task, the
      field or options, `Athuga`, the verdict and the way on should be on screen without a
      scroll, and each act should leave the drawing and the next act on screen.
- [ ] **With a screen reader:** each drawing is read by its label at each stage, the five
      glasses one by one, each act's line is announced, and focus goes to the verdict after
      `Athuga` and to the prediction's result after `Sjá hvað gerist`.
- [x] ~~**In high contrast and in the large text size**~~ The panel `Aðgengisval` was removed on
      2026-12-26 (Siggi, decision card; C84).

- **Fit, measured in CI's font with wrong answers first.** At 360 by 640, 390 by 664, 375 by 548
  and 1366 by 657 every step shows its prompt, its control and its way on without a scroll; the
  tightest is 8 px inside the screen.
- **Known limit, a phone on its side.** At 740 by 340 the way on is on screen after every answer,
  but on arrival a prediction's `Sjá hvað gerist` is 88 to 136 px under the screen and a choice
  item's task is 40 to 140 px above its options, so no loop lists that size. The check that a
  phone on its side stays usable passes on every loop.
- **Tests:** `jafnvaegisbekkur.test.ts`, `jafnvaegisbekkur-screen.test.tsx`,
  `jafnvaegisbekkur-menu.test.tsx`, the shared `lab-run.test.ts` and `lab-numbers.test.ts`, and
  the lab's block in `e2e/mobile-game-screens.ts` (twenty-two screens, thirteen of them loops).
  A prediction's loop names its item by the question (`signature`), since the five numbered
  glasses stand in the prompt before the answer and under it after.

### C62. Frumefnatilraunin: the class lab Frumefnin og lotukerfið in Lotukerfið (2026-12-24)

A card marked `Tilraun`, last on the game's menu: the class lab _Frumefnin og lotukerfið_
(EFNA2AT02, autumn). Nine numbered glasses each hold a sample of an element. The student names
each by picking its cell in the periodic table, which fills the worksheet's table of name,
symbol, sætistala, flokkur, lota and málmur or málmleysingi. Then come the worksheet's part C,
five of the nine sorted by lustre and by heft into a small table of four by four, and the
comparison of that table with the periodic table. Nothing is measured, so nothing is typed.
Fourteen counted items and one prediction. Claude drafted every word.

**Rulings**

- [x] **`magnesíum`, with the worksheet's `magníum` named once.** **Ruled 2026-12-23 (Siggi,
      decision card): the games' word, the worksheet's once.** As built: the line under glas 8's
      answer says `Á verkseðlinum er það skrifað magníum.`
- [x] **The name `Frumefnatilraunin` and its place,** last on the menu of Lotukerfið. The name
      follows the six on the card of 2026-12-24 and was not on it. Say if the lab belongs
      elsewhere or under another name.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Which glass holds what, and what is seen and felt, are invented.** Glas 1 kopar
      (rauðbrúnir bútar), 2 brennisteinn (gult duft), 3 ál (krumpuð þynna), 4 blý (dökkgráir
      bútar), 5 kolefni (svartir molar, as viðarkol), 6 járn (naglar með ryðblettum, and a
      segull draws them), 7 joð (dökkir kristallar og fjólublá gufa, in a closed glass),
      8 magnesíum (strimill), 9 sink (blágrá korn). Say what the class's glasses hold and in
      which form, above all for kolefni (kol or grafít), járn and joð.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The glass of joð is closed and its line says `joð á ekki að snerta`.** Say how the
      class handles joð and blý, so the lines match.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A glass is named by picking its cell in the periodic table,** which stands for the
      worksheet's two steps of writing the name in the table and the symbol in an empty
      periodic table. The table is the game's own, with its 42 elements, so 33 of its cells
      hold none of the nine. A first wrong pick is told what a handbook says of the element
      picked, to set beside the glass, and never what the glass holds.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A glass left after one wrong try is still written on the Mæliblað,** with its name.
      Items 10 to 14 read the whole table, so a line cannot stay empty. The item counts as
      wrong and its verdict shows no answer; the name is on the Mæliblað from the next step.
      Say if the name should instead come only with item 10.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The list `Frumefnin níu` stands beside every glass,** in the worksheet's order, with
      the names already placed struck out, so the last glass is one name left. Say if the
      struck names give too much away.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The Mæliblað's columns** are the worksheet's, with `Flokkur` and `Lota` for its
      `Númer flokks` and `Númer lotu`. The last column, `Málmur eða málmleysingi`, stays empty
      until item 10 is settled, and the table's colours by kind are hidden until then.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Item 10 asks for every málmleysingi of the nine at once** (brennisteinn, joð and
      kolefni), where the worksheet asks glass by glass. A first wrong try is told only which
      way the marks are off. What to look for (málmar gljá, leiða rafmagn og þá má móta) is
      the item's hint and costs nothing.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Item 11 is the screen's own:**
      `Blý er í flokki 14. Hvaða annað frumefni af þessum níu er í sama flokki?` It leads
      to the worksheet's closing question on blý, kolefni and brennisteinn. Of the nine
      exactly one pair shares a flokkur, and the data file refuses to load otherwise.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Part C is marked by rules, not by one order.** By lustre: kopar and ál stand left of
      kolefni and brennisteinn, and blý nowhere outside them; reitur A and reitur D are both
      used. By heft: kolefni, brennisteinn and ál stand left of kopar, blý stands in reitur 4,
      alone or with kopar, and reitur 1 is used. Two or more may share a box, as the worksheet
      says.
      The order among the three light ones is not asked, and no eðlismassi is printed as a
      number. Say if the class is to tell them apart, and whether reitur D must be used.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A first wrong row is told the first rule it breaks,** in the student's own boxes
      (`Hjá þér gljáir blý meira en kopar.`). After a second wrong try one right row is
      printed with `Rétt er til dæmis:`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The small table is built from the student's two rows,** lustre as the column and heft
      as the row. Where a row was left wrong, the right row is used and a line says so.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The prediction** asks where kolefni and brennisteinn stand in the periodic table set
      against kopar, after the small table has them above and to the right of it. It is not
      counted.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last item has one right answer:** málmleysingjar are high and to the right, and
      further down a flokkur the elements are mostly heavier. Its wrong options are that the
      table is ordered by lustre and heft, and that elements of one flokkur look alike. Say if
      the class is to draw another conclusion.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Left to the paper:** part A's six questions in the student's own words and the
      worksheet's `Já/Nei` line on blý, kolefni and brennisteinn. The result screen says so.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Each glass has a hint that costs nothing.** It names a use or a property
      (`Úr þessum málmi er þynnan sem er notuð utan um mat.`), never the element. Say if a
      hint this near the answer should keep a right answer from counting.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **On a laptop the two tables stand beside the last question; on a phone they open
      behind the button `Töflurnar tvær`.**
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As in the other labs:** the prediction is not counted and the result says so, the menu
  shows the best run, the card is never marked done, and a first wrong try says what is wrong
  with the student's own answer and never the answer. `Reyna aftur` keeps the marks and the
  boxes; a picked cell is cleared, as in the levels.
- **The levels are untouched.** The lab is new files and one card in `App.tsx`; it uses the
  levels' `TableFrame` and `PeriodicTable` through the props they had.

**Wording to read**

- [ ] **The card:** its subtitle `Verkleg æfing: Frumefnin og lotukerfið` and its description,
      `Æfðu þig fyrir tilraunina: þekktu frumefnin í glösunum níu, finndu þau í lotukerfinu og raðaðu fimm þeirra eftir gljáa og eðlismassa.`
- [ ] **The glass's task:** `Hvaða frumefni er í glasi 1?`, `Veldu reit þess í lotukerfinu.`,
      the captions `Útlit`, `Í hendi` and `Frumefnin níu`.
- [ ] **What is seen and felt, eighteen lines,** such as `Rauðbrúnir, gljáandi bútar.`,
      `Þungir í sér.`, `Krumpuð, silfurgljáandi þynna.`,
      `Mjög léttir í sér og lita fingurna svarta.`,
      `Gráir, gljáandi naglar með ryðblettum.`, `Þungir í sér. Segull dregur þá að sér.`,
      `Dökkir kristallar sem glitrar á, og dauf, fjólublá gufa.` and
      `Glasið er lokað: joð á ekki að snerta.`
- [ ] **The nine hints,** such as
      `Aðeins einn málmanna níu er rauðbrúnn. Úr honum eru rafmagnsvírar.`,
      `Duftið gljáir ekki, svo þetta er málmleysingi. Þetta frumefni finnst við hveri.`,
      `Þessi málmur er svo þungur í sér að hann er notaður í sökkur á veiðarfæri.` and
      `Fjólublá gufa er einkenni þessa frumefnis. Það er eitt af halógenunum.`
- [ ] **The nine lines under a right answer,** such as `Rauðbrúni liturinn segir til um kopar.`,
      `Svartir og mattir molar sem lita frá sér eru kol, og kol eru kolefni.` (longer since, C84) and
      `Af frumefnunum níu dregst aðeins járn að segli.`, each after the element's place,
      `Kopar (Cu) hefur sætistöluna 29 og er í lotu 4, flokki 11.`
- [ ] **The nine handbook lines a wrong pick gets,** such as
      `Blý er grár málmur sem dökknar í lofti, mjúkur og mjög þungur í sér.`,
      `Joð myndar dökka kristalla sem glitrar á, og gufan af því er fjólublá.` and
      `Kolefni er svart fast efni. Sem kol er það matt og mjög létt í sér.`, with
      `Þú valdir Zn.` before and `Berðu það saman við það sem er í glasinu.` after; and for
      other picks `Natríum er ekki eitt af frumefnunum níu.` and `Kopar er í glasi 1.`
- [ ] **The Mæliblað:** `Glas`, `Heiti efnis`, `Tákn`, `Sætistala`, `Flokkur`, `Lota` and
      `Málmur eða málmleysingi`.
- [ ] **Item 10:** `Hvaða frumefni af þessum níu eru málmleysingjar?`,
      `Merktu við öll sem eiga við.`, `Þú merktir við að minnsta kosti einn málm.`,
      `Það vantar að minnsta kosti einn málmleysingja.`, the hint
      `Málmar gljá, leiða rafmagn og þá má móta. Málmleysingjar í föstu formi eru oftast mattir og stökkir.`
      and the answer, which ends `Joðkristallar glitra, en joð er samt málmleysingi.`
- [ ] **Item 11:** its question, the hint
      `Flokkur er lóðréttur dálkur í lotukerfinu. Númer flokkanna standa efst.`, the lines
      `Það er frumefnið sem spurt er út frá. Finndu annað frumefni í sama flokki.` and
      `Kísill er í flokki 14, en er ekki eitt af frumefnunum níu.`, and the answer, which
      begins `Kolefni og blý eru í sama lóðrétta dálki lotukerfisins, flokki 14`.
- [ ] **The two orders:** `Raðaðu efnunum fimm eftir gljáa.`,
      `Efnið með mestan gljáa fer í reit A og það mattasta í reit D. Tvö efni eða fleiri mega lenda í sama reit.`,
      `Raðaðu efnunum fimm eftir eðlismassa.`,
      `Það sem er léttast í sér fer í reit 1 og það þyngsta í reit 4.`, the headings `Áferð`
      and `Eðlismassi`, the sixteen lines on a broken rule (such as
      `Hjá þér er kolefni ekki mattara en kopar.`,
      `Hjá þér er reitur A tómur, en efnið með mestan gljáa á að fara þangað.` and
      `Hjá þér er blý léttara í sér en kopar.`) and the two answers,
      `Málmarnir kopar og ál gljá mest, blý hefur daufari gljáa og kolefni og brennisteinn eru mött.`
      and `Kolefni, brennisteinn og ál eru létt í sér, kopar er þungur í sér og blý þyngst.`
- [ ] **The small table:** `Litla taflan þín`, its key (reworded in C84), `Töflurnar tvær` and
      `Þar sem röðun þín var ekki rétt er rétt röðun notuð í töflunni.`
- [ ] **The prediction:**
      `Í litlu töflunni eru kolefni og brennisteinn ofar og lengra til hægri en kopar.`,
      `Hvar eru kolefni og brennisteinn í lotukerfinu, miðað við kopar?`, its options
      (`Ofar og lengra til hægri`, `Neðar og lengra til vinstri`, `Í sömu lotu og kopar`),
      `Frumefnin fimm, merkt í lotukerfinu.` and its explanation, which ends
      `Blý er neðst í báðum töflunum.`
- [ ] **The last item:** `Hvað sýnir samanburðurinn á litlu töflunni og lotukerfinu?`, its
      three options and their explanations, above all
      `Frumefnum er raðað í lotukerfið eftir sætistölu. Gljái og eðlismassi fylgja mynstri í því en ráða ekki röðinni.`
- [ ] **The result:** `Spáin telst ekki með.` and the line that begins
      `Á verkseðlinum svarar þú líka sex spurningum í A-hluta`.
- [ ] **Everyday words** chosen without a source: `bútar`, `þynna`, `molar`, `korn`,
      `strimill`, `ryðblettir`, `sökkur`, `glitrar` and `lita frá sér`. `Gljáandi`, `matt`,
      `áferð`, `þungt í sér` and `létt í sér` are the worksheet's.

**Hand checks**

- [ ] **On a phone:** play the lab through with a wrong answer first on each item. The task,
      the table or the boxes, `Athuga`, the verdict and the way on should be on screen without
      more than one scroll, and the table should show the asked-about column at item 11.
- [ ] **With a screen reader:** each glass is read by what is seen and felt, a cell by its
      name and sætistala, the struck names as placed, each row of boxes by its element, and
      focus goes to the verdict after `Athuga`.
- [ ] **Set beside the class's own glasses** before the lesson: the nine lines of `Útlit` and
      `Í hendi`.

- **Fit, measured in CI's font with wrong answers first.** At 390 by 664 and 1366 by 657 every
  step arrives with its task, its control and its way on on screen, but the second order, whose
  `Athuga` is 22 px under the phone's screen until a box is filled. At 360 by 640 the two
  orders arrive with `Athuga` 66 px under and show it once the boxes are filled; everything
  else fits, the tightest 4 px inside. After `Athuga` the verdict and the way on are on screen
  at every size. On a laptop item 10's verdict moves the page by 73 to 113 px.
- **Known limits.** At 375 by 548 a glass arrives with `Athuga` 60 to 88 px under the screen
  (the first 140 px), item 11 79 px, the orders 138 and 158 px, and the prediction's `Áfram`
  142 px after the reveal; a pick or a verdict brings the way on up, but for the second order,
  whose `Athuga` is still 6 px under once its boxes are filled. On a phone on its side, 740 by
  340, item 10, the prediction and the last item arrive with the way on 136 to 199 px under,
  and marking an option at item 10 can leave `Athuga` 24 px under. No loop lists those two
  sizes but item 10's and the last item's, which list 375 by 548. The check that a phone on
  its side stays usable passes on every loop.
- **Two traps met.** The periodic table is a grid as wide as its scroll box whose columns
  overflow it, so once the box has scrolled sideways the grid's own box is off screen while
  its cells are on it: a phone check names the table by its card (`[data-table-card]`). And a
  first verdict that repeated the hint's line was nine lines tall in the narrow column of a
  phone on its side and was cut at the bottom, which is why the hint's line left the verdict.
- **Tests:** `frumefnabekkur.test.ts` (37), `frumefnabekkur-screen.test.tsx` (34) and the
  lab's block in `e2e/mobile-game-screens.ts` (thirteen screens, seven of them loops, last in
  the game's list).

### C63. Ediksýrutilraunin: the class lab Tilraun 4 as a lab screen in pH Títrun (2026-12-24)

The last card on the game's menu, marked `Tilraun`: the class's lab _Títrun ediksýru með NaOH_
(Tilraun 4 of EFNA3JL05). The group makes 250 mL of about 0,10 M NaOH and works out its exact
strength, titrates 25,00 mL of an ediksýrulausn of unknown strength with fenólftalín, titrates a
second sample with a pH-mælir, and reads the jafngildispunktur and pKₐ off its own curve. Eleven
graded items and one prediction, in the worksheet's order. Claude drafted every word.

**Rulings**

- [x] **The games' words, with the worksheet's named once each:** `að strikinu` (the sheet says
      `að marki`), `fenólftalín` (`fenólþalein`), `stuðpúði` (`buffersvæði`) and `samoka basi`
      (`tilsvarandi basi`). **Ruled 2026-12-23 (Siggi, decision cards): the games' word, the
      worksheet's once, and the mark on a mæliflaska is `strikið` on every lab screen.** As
      built. The búretta is read `af botni skálarinnar`, the worksheet's own word (C49).
- [x] **`H⁺`, not `H₃O⁺`**, in every line a student reads (ruled 2026-11-14).
- [x] **The name `Ediksýrutilraunin`.** It follows Siggi's ruling on the lab screens' names
      (2026-12-24, "Rename to -tilraunin") and was not on that card. `Títrunartilraunin` would
      name the method and not the sample.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A card of its own, last on the menu**, after Stig 3 and the line `Keðjur í títrun`,
      since the lab uses all three levels: the curve's shape, the litvísir and the sums. Its
      best run stands on its card (`N af 11 rétt`) and is not one of the three levels, so with
      only the lab played the menu's line reads `Framvinda: 0 af 3 stigum lokið`, and
      `Endurstilla` clears the lab's result with the levels'. Say if the lab should stand
      elsewhere, or first.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Three quantities are invented**, since the worksheet leaves them to the day: the
      ediksýra on the shelf is 0,0870 M, the balance shows 1,02 g of NaOH where 1,00 g is
      aimed at, and the búretta stands at 0,50 mL when the titration starts. Say what strength
      the class's ediksýra usually has, and whether the screen should ever draw other numbers.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Every pH on the screen is the game's own model** (`calculateWeakStrongPH`, which draws
      the levels' curves too), with no error added for the meter. So the group's table is
      smoother than a real one, and the pH read at the hálfjafngildispunktur lands on the
      table's pKₐ, 4,74. Say if the meter should read a little off, so that the class's own
      value differs from the table's.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Where the litvísir turns.** The endpoint is the first 0,05 mL at which the model's pH
      has passed 8,3, where the game's data starts fenólftalín's range. That is 21,35 mL used
      and pH 9,8 in the flask, against 21,25 mL read off the curve. So the two methods give
      0,0871 M and 0,0867 M, 0,5 % apart, and both within half a percent of the shelf's value.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The group's table**: 1,0 mL at a time to 16,0 mL, then 0,5 mL at a time to 26,5 mL, as
      the worksheet says (0,5 mL from 5 mL before the first endpoint, and 5 mL past it). The
      student does two acts for it and does not type the readings.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A value read off the curve is right anywhere between the two readings that bracket
      it**: 21,0 to 21,5 mL for the jafngildispunktur, 4,69 to 4,77 for the pH at 10,6 mL
      (`4,7` too). The Mæliblað then records the middle of the steepest stretch, 21,25 mL, and
      the steps after it say so and work from that number.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The curve is drawn only as far as the group has measured**: to 2 mL when the prediction
      is asked, to 16 mL when it is shown, to 22 mL after the first act of the fine steps and
      whole after the second. A dashed line stands at 10,6 mL where the pH is read
      and at 21,25 mL on the last item; none is drawn where the student is asked where the
      hálfjafngildispunktur is. Beside the curve stand the rows of the group's table around the
      value to be read.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Tolerances.** The mass may be 2 % off and the NaOH's strength 0,5 %. Both ediksýra
      strengths must be right in the third figure (0,2 %), since the two methods differ only
      there: `0,087` is asked for again with no try used, and `0,0870` is marked wrong with a
      line on the third figure. The percentage counts over either strength (`0,46` and `0,5`).
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The prediction is not counted**, as on every lab screen: where the pH stands after
      16,0 mL, with the options `Undir 6`, `Á milli 6 og 8` and `Yfir 8`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What stays on paper.** The worksheet's questions on why no litvísir is needed with a
      pH-mælir, and on the particles between the points and after the jafngildispunktur (its
      point D), are not asked; the result screen names them. Points A, B and C are named in the
      worked answers. The Excel graph is the screen's own curve. Say if one of them should be an
      item.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The result screen gives the shelf's strength**, 0,0870 M, which the class never learns
      on the day, so that the student sees how near each method came.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The screen has its own small drawings** (mæliflaska, búretta over a keiluflaska,
      bikarglas with the pH-mælir, the curve) and not Stig 2's apparatus, which is built for a
      titration the student steers drop by drop.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The right option stands third, second and first** in the three choices, since the lab
      run does not shuffle.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Back from the lab, focus goes to the lab's own card**, where the menu otherwise sends
      it to the next unfinished level.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As on the other lab screens:** the menu shows the best run, an entry the screen cannot read
  or one rounded too far to mark is asked for again with no try used, a first wrong verdict
  names the slip and never prints the answer, and the open question of the mark `Tilraun`
  beside a name that ends in -tilraunin is C29's.

**Wording to read**

- [ ] **The card's subtitle** `Verkleg æfing: Títrun ediksýru með NaOH` and its description,
      `Æfðu þig fyrir tilraunina: búðu til NaOH-lausnina, títraðu ediksýru með litvísi og með pH-mæli og lestu jafngildispunktinn og pKₐ af ferlinum.`
- [ ] **The four task lines of the acts**, such as
      `Búðu til NaOH-lausnina: vigtaðu NaOH á plastbakka, leystu það upp í 250 mL mæliflösku og fylltu að strikinu (á verkseðlinum: að marki) með afjónuðu vatni.`
      and
      `Nú er bráðum komið jafnmikið af NaOH og þurfti í fyrri títruninni. Bættu við 0,5 mL í einu og haltu síðan áfram 5 mL fram yfir jafngildispunktinn.`;
      **the nine acts:** `Vigta NaOH á plastbakka`, `Leysa NaOH upp og fylla að strikinu`,
      `Skola og fylla búrettuna`, `Mæla sýruna með belgpípettu`,
      `Títra þar til liturinn helst`, `Mæla nýtt sýni í bikarglas`,
      `Setja pH-mælinn í lausnina`, `Bæta við 0,5 mL í einu` and
      `Títra 5 mL fram yfir stökkið`; and the line the screen says after each, such as
      `Vogin sýnir 1,02 g af NaOH. Það er ekki nákvæmlega 1,00 g.`,
      `Búrettan er skoluð með NaOH-lausninni og fyllt. Yfirborð vökvans er bogið og lesið er af lægsta hluta þess, botni skálarinnar: 0,50 mL.`,
      `Bleikur litur helst í lausninni þótt flöskunni sé snúið. Búrettan sýnir 21,85 mL.` and
      `Á einum stað tekur pH stökk. Eftir það hækkar það hægt á ný.`
- [ ] **The lines of the Mæliblað:** `NaOH sem þarf (g)`, `NaOH vigtað (g)`,
      `Nákvæmur styrkur NaOH (M)`, `Búretta í upphafi (mL)`, `Búretta í lokin (mL)`,
      `Notað NaOH (mL)`, `[CH₃COOH] með litvísi (M)`, `pH við 0 mL af NaOH`,
      `Jafngildispunktur af ferli (mL)`, `[CH₃COOH] með pH-mæli (M)`,
      `Frávik milli aðferða (%)` and `pKₐ af ferli`.
- [ ] **The eleven task lines**, such as
      `Í tilraunina þarf 250 mL af 0,10 M NaOH-lausn. Hve mörg grömm af NaOH þarf að vigta?`,
      `Bleiki liturinn hélst þegar búrettan sýndi 21,85 mL. Hún byrjaði í 0,50 mL. Hve mikið af NaOH-lausninni var notað?`,
      `pH-mælirinn sýnir 2,90 áður en nokkru NaOH er bætt við. Hvaða agnir úr sýrunni eru í lausninni?`,
      `Lestu af ferlinum og töflunni: við hvaða rúmmál af NaOH er jafngildispunkturinn?`,
      `Aðferðirnar tvær gáfu 0,0871 M og 0,0867 M. Hve miklu munar á þeim, í prósentum af öðru gildinu?`,
      `Hvar á ferlinum er jafnmikið af CH₃COOH og CH₃COO⁻ í lausninni?` and
      `Mitt í stökkinu er pH um 8,6, ekki 7. Hvers vegna er lausnin basísk í jafngildispunktinum?`,
      and the field labels `Massi NaOH`, `Styrkur NaOH`, `Notað NaOH`, `[CH₃COOH]`,
      `Rúmmál NaOH`, `Frávik` and `pH við 10,6 mL`.
- [ ] **The options** of the three choices, such as
      `Mest CH₃COOH-sameindir og svolítið af H⁺ og CH₃COO⁻`,
      `Þegar helmingurinn er kominn af því NaOH sem þarf til að ná jafngildispunkti`,
      `Asetatjónin, CH₃COO⁻, er veikur basi og tekur H⁺ frá vatni` and
      `NaOH er sterkur basi, svo svolítið af því er eftir í lausninni`, and the line each wrong
      one gets, such as
      `Ef hver einasta sameind hefði gefið frá sér H⁺ væri pH um 1,1. Mælirinn sýnir 2,90.`,
      `Í jafngildispunktinum hefur NaOH hvarfast við alla sýruna. Hve mikið er þá eftir af CH₃COOH?`
      and the one that begins `Í seinni títruninni var enginn litvísir í lausninni`.
- [ ] **The prediction:** its set-up,
      `NaOH er bætt við, 1,0 mL í einu. Fyrsti millilítrinn færir pH úr 2,90 í 3,47 og sá næsti í 3,77.`,
      its question, `Hvar spáir þú að pH verði þegar 16,0 mL eru komnir í?`, what is seen,
      `Eftir 16,0 mL sýnir mælirinn 5,22. Ferillinn er nærri flatur.`, and its explanation,
      which names the worksheet's word once and ends
      `Þetta er kafli B á ferlinum á verkseðlinum.`
- [ ] **The hints for a typed slip**, about twenty, such as
      `Þetta er massinn í heilum lítra. Lausnin er 250 mL.`,
      `Þetta er massinn á voginni. Hér er spurt um mólstyrk lausnarinnar.`,
      `Þetta er aflesturinn í lokin. Búrettan stóð ekki í 0,00 mL þegar títrunin hófst.`,
      `Þú notaðir 0,10 M. Nákvæmur styrkur NaOH-lausnarinnar er á mæliblaðinu.`,
      `Þú deildir með rúmmáli NaOH-lausnarinnar. Í hvaða rúmmáli voru mólin af sýrunni?`,
      `Þetta er styrkurinn úr fyrri títruninni. Notaðu rúmmálið sem var lesið af ferlinum.`,
      `Þetta lítur út eins og pH-gildi. Hér er spurt um rúmmálið á lárétta ásnum.`,
      `Þetta er rúmmálið. Hér er spurt um pH-gildið á lóðrétta ásnum við það rúmmál.` and
      `Þetta er hlutfallið sem tugabrot. Prósent eru hundraðshlutar.`; the line on the third
      figure,
      `Þetta er nærri lagi, en þriðji markverði stafurinn er ekki réttur. Reiknaðu með öllum stöfunum og námundaðu aðeins í lokin.`;
      and the lines for an answer that fits none of them, such as
      `Jafngildispunkturinn er þar sem ferillinn er brattastur. Finndu þær tvær mælingar í röð þar sem pH hækkar mest.`
- [ ] **Asking again:** the lines are Blöðrutilraunin's (C58), with what follows
      `Þetta er of gróft námundað til að meta það.` for each field here, such as
      `Búrettan er lesin með tveimur aukastöfum.` and
      `Aðferðirnar tvær eru bornar saman á eftir, svo skráðu styrkinn með þremur markverðum stöfum.`
- [ ] **The eleven worked answers**, above all the first, which ends
      `Sjaldnast tekst að vigta nákvæmlega þann massa, og þess vegna er styrkurinn næst reiknaður út frá því sem vogin sýnir.`,
      the one on the particles at the start, which ends
      `Þetta er punktur A á ferlinum á verkseðlinum.`, the one on the percentage, which ends
      `svo jafngildispunkturinn af ferlinum er óvissari.`, the one on the pH at 10,6 mL, which
      ends `og taflan yfir sýrufasta gefur sama gildi.`, and the last, which names the
      worksheet's `tilsvarandi basi` once and writes the asetatjón's reaction with water.
- [ ] **The captions:** `Gögn` on the sheets of facts, with rows such as `Mæliflaska`,
      `Styrkur sem stefnt er að`, `NaOH á voginni`, `NaOH-lausnin`, `Sýnið`, `Með litvísi` and
      `Með pH-mæli`; `Úr töflu hópsins` over the rows beside the curve; and the chart's axes,
      `mL af NaOH` and `pH`.
- [ ] **The drawings' labels**, read out by a screen reader, such as
      `Tóm 250 mL mæliflaska.`,
      `Búrettan er full af NaOH-lausn og sýnir 0,50 mL. Keiluflaskan undir henni er tóm.`,
      `Bikarglas með litlausri lausn. pH-mælirinn í henni sýnir 2,90.` and the curve's, which
      begins `Títrunarferill: pH á lóðrétta ásnum og mL af NaOH á þeim lárétta.` and says how
      far the readings reach.
- [ ] **The result:** `Spáin telst ekki með.`, the line that begins
      `Ediksýrulausnin á hillunni var 0,0870 M.` and the one that begins
      `Á verkseðlinum er líka spurt hvers vegna ekki þarf litvísi þegar pH-mælir er notaður`.

**Hand checks**

- [ ] **On a phone:** play the lab through with a wrong answer first on each item. The task, the
      field or options, `Athuga`, the verdict and the way on should be on screen without a
      scroll, each act should leave the drawing and the next act on screen, and the curve's
      axis numbers and the rows beside it should be readable.
- [ ] **With a screen reader:** each drawing is read by its label at each stage, the curve by
      how far it reaches, each act's line is announced, and focus goes to the verdict after
      `Athuga` and to the prediction's result after `Sjá hvað gerist`.
- [ ] **With the page zoomed to 200 % on a laptop:** the curve, its dashed line and the pink of
      the turned litvísir can still be told from their backgrounds, and the Mæliblað's twelve
      lines stay readable.

- **Fit, measured in CI's font with wrong answers first.** At 360 by 640, 390 by 664 and 375 by
  548 each of the run's 57 states has its task, its control, its verdict and its way on on
  screen with no scroll by hand, the tightest 8 px inside. At 1366 by 657 the same holds, the
  tightest 22 px inside; the group's readings stand beside the curve there, so that the verdict
  fits under it.
- **Known limit.** On a phone on its side, 740 by 340, the first item arrives with `Athuga`
  30 px under the screen, and the prediction arrives with `Sjá hvað gerist` 173 px under and
  shows `Áfram` 52 px under. During three acts `Athuga`, which waits for the act, is 4 to
  24 px under while the act's own button is on screen. No loop lists that size. The check
  that a phone on its side stays usable passes on every loop.
- **One trap met.** With the búretta drawn 96 px wide on a phone, the item on the volume used
  measured 360 px from its task to its field at 360 by 640, over the 352 px a keyboard leaves.
  The drawing is 80 px wide on a phone, and nothing on it is text.
- **Tests:** `ediksyrubekkur.test.ts` (24), `ediksyrubekkur-run.test.ts` (46),
  `ediksyrubekkur-screen.test.tsx` (25), `ediksyrubekkur-menu.test.tsx` (8) and the lab's
  block in `e2e/mobile-game-screens.ts` (twenty-six screens, twelve of them loops, last in
  the game's list). The prediction's loop names its question by `signature`, since the curve's
  axis numbers are drawn text.

### C65. Sýrur, basar og pH: a practice before Ka in Sýrufastinn (2026-12-24)

A card on Sýrufastinn's menu, marked `Æfing`, between Nærmynd and the four phases. The phases
start at Ka; the first half of the chapter, which EFNA3JL05 teaches before it (21 September to 16
October), had no game: róteindir and samoka pör, water's own ions and Kw, the pH scale, strong
acids and bases. This is that part as one run of seventeen counted items in four parts, each
part behind a short teaching page, with two predictions that are never counted. It was the
advice "an opening on the pH scale, strong acids, Kw and conjugate pairs for Sýrufastinn" in the
Year 3 fit with the course. Claude drafted every word. C64 is left for the lab-reports thread.

**Rulings**

- [x] **`H⁺`, not `H₃O⁺`**, in every line a student reads (ruled 2026-11-14), so water's own
      reaction is written `H₂O ⇌ H⁺ + OH⁻` and Kw as `[H⁺][OH⁻]`.
- [x] **The games' word `samoka basi`, with the worksheet's `tilsvarandi basi` named once**, on
      the first teaching page (ruled 2026-12-23, "The games' word, worksheet's once").
- [x] **The card: its name, its mark and its place.** `Sýrur, basar og pH`, eyebrow `Æfing`,
      after Nærmynd and before Kanna, because the four phases build on it. Until now a practice
      stood after the section it exercises (2026-12-24, Lengsta keðjan); the standard gains the
      sentence that one the sections build on stands before the first of them. Say if it should
      be a fifth phase, or a game of its own on the hub.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **It is none of the four phases.** The heading `Fjórir áfangar` and the cards 1 to 4 are
      as they were, and `N af 4 áföngum lokið` counts the four alone, so with only the practice
      played the line reads `0 af 4 áföngum lokið` above a card that says `N af 17 rétt`.
      `Endurstilla` clears its count with the rest.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What it asks and what it leaves out.** Asked: who gives and who takes a róteind, samoka
      basi and samoka sýra, water as acid and as base, Kw, súr or basísk from [OH⁻], pH by eye and
      by calculator, [H⁺] and [OH⁻] from pH, a hundredfold, the pH of a strong acid and of a
      strong base, telling a strong acid from an acidic solution. Left out: the word for a
      species that both gives and takes (the answer says `Það getur hvort tveggja.`), Kw at
      other temperatures, how strong a samoka basi is, Lewis acids, and the pH of a very thin
      strong acid as a sum (the first prediction shows it and no item asks it).
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Two predictions, never counted, asked once a visit.** A round begun with `Æfa aftur`
      keeps the four teaching pages and goes past both predictions. Nærmynd's prediction is
      asked on every opening; these are not, since a second round of seventeen items should not
      open on a question whose outcome was just shown.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The first prediction counts water's own H⁺.** Saltsýra at pH 4,00 thinned tenfold five
      times reads 4,00, 5,00, 6,00, 6,79, 6,98 and 7,00, the last being 6,998 to two decimals.
      The option it targets is that the acid passes 7 and turns basic.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The second prediction:** 25,0 mL each of 0,10 M saltsýra (pH 1,00) and 0,10 M ediksýra
      (pH 2,87, `um 75 sinnum minna af H⁺`) both need 25,0 mL of 0,10 M NaOH. Tilraun 4 comes four
      weeks later in the course, so this is the first time the class meets it.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Tilraun 3 is the setting of two items**, and one reading is invented: the pH paper
      shows 6 in the bottle after the reaction, which gives [OH⁻] = 1 × 10⁻⁸ M to one figure. Say
      what the paper usually shows.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The numbers.** Item 15 is the book's own example, 0,0125 M KOH (pH 12,10). The six
      strong acids and six strong bases are the book's table. 0,10 M ediksýra reads pH 2,87, as
      in Æfa and in pH Títrun.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Tolerances.** A pH may be 0,02 off, as in Æfa. [OH⁻] from [H⁺] may be 2 % off, [H⁺]
      from pH 2,40 3 % (so `4,0e-3` and `3,98e-3` are both right), and [OH⁻] from the paper's
      pH 5 %. No item marks the number of figures; the third teaching page states the rule
      (`pH er gefið með tveimur aukastöfum þegar styrkurinn hefur tvo markverða stafi.`).
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A scientific answer is typed with `e`** (`5,0e-12`), as in Æfa and Beita, with the same
      two keys beside the field on a phone.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A teaching page ends in `Byrja` before the first item and in `Áfram` inside the run.**
      The standard said `Byrja` when practice follows; three of these four pages stand between
      items of one run, where `Byrja` would read as a new start.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Back on the menu the page returns to this card** while the practice has no count, and to
      the next unfinished phase once it has one.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A correction in Æfa, the Year 3 thread's file:** `lograrinn` became `logrinn` in the two
      slip sentences of `engine/slips.ts`. The book writes `logrinn` (4) and never the other, and
      the new sentences here use the same word.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The right option stands second, third, second, first, second, third, second, first and
      third** in the nine choices, since nothing is shuffled.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As on the other practices:** a first wrong try is asked about the option it picked, or told
  which known slip its number is, and never the answer; `Reyna aftur` keeps what was picked or
  typed; a right second try counts; an empty field or one that is no number is asked for again
  with no try used; the menu shows the best run.

**Wording to read**

- [ ] **The card:** `Sýrur, basar og pH` and
      `Undirstaðan fyrir Ka: róteindir og samoka pör, Kw, pH-kvarðinn og sterkar sýrur.`
- [ ] **The four part names**, which are also the teaching pages' headings:
      `Sýra gefur róteind, basi tekur við`, `Vatn gefur sjálft H⁺ og OH⁻`, `pH-kvarðinn` and
      `Sterkar sýrur og sterkir basar`, each under its number of four (`1 af 4`).
- [ ] **The four teaching pages**, eighteen short paragraphs with their formulas and lists,
      such as
      `Þegar sýra hefur gefið frá sér róteind stendur samoka basi hennar eftir: Cl⁻ er samoka basi HCl.`,
      `Á verkseðli Tilraunar 3 heitir samoka basi „tilsvarandi basi“.`,
      `Örlítill hluti vatnssameinda klofnar í jónir. Það heitir sjálfjónun vatns:`,
      `Jafnvægisfasti þessa hvarfs er klofningsfasti vatns, Kw:`,
      `[H⁺] í vatnslausnum er oftast á bilinu frá 1 M niður í 10⁻¹⁴ M. Þess vegna er notaður lograkvarði, …`,
      `Til baka úr pH í styrk er farið með tíuveldi:`,
      `Sterku sýrurnar eru fáar og þess virði að kunna. Þær helstu eru:` and
      `Sterk sýra er ekki það sama og súr lausn.`
- [ ] **The names of the strong acids:** `vetnisbrómíðsýra`, `vetnisjoðíðsýra` and
      `perklórsýra`, as the book's table has them.
- [ ] **The first prediction:**
      `Saltsýra með pH 4,00 er þynnt tífalt með hreinu vatni, aftur og aftur. Hvað gerist með pH?`,
      its options
      `Það hækkar um einn við hverja þynningu og fer upp fyrir 7, svo lausnin verður basísk.`,
      `Það hækkar í átt að 7 en fer ekki yfir.` and `Það breytist ekki, því sýran er sú sama.`,
      the table's words `pH eftir hverja þynningu:`, `Þynnt tífalt` and `Mólstyrkur sýru`, and
      the explanation that begins `Fyrstu tvær þynningarnar hækka pH um einn hvor`.
- [ ] **The second prediction:** its set-up, which begins
      `Í tveimur glösum eru 25,0 mL af 0,10 M saltsýru`, its question
      `0,10 M NaOH er bætt í hvort glas þar til öll sýran hefur hvarfast. Hvort glasið þarf meira af NaOH?`,
      its options `Saltsýran, því í henni er miklu meira af H⁺.`,
      `Ediksýran, því hún er veik og hvarfast treglega.` and `Þau þurfa jafn mikið.`, the
      table's words `NaOH sem hvort glas þarf:`, `Lausn`, `pH í byrjun` and `Sýra í glasinu`, and
      the explanation, which ends
      `Hve mikinn basa sýra þarf ræðst af því hve mörg mól af henni eru í glasinu. Hve súr lausnin er ræðst líka af því hve sterk sýran er.`
- [ ] **The seventeen questions**, such as
      `Hvað gerir bíkarbónatjónin, HCO₃⁻, í hvarfinu?`,
      `Hver er samoka sýra bíkarbónatjónarinnar, HCO₃⁻?`,
      `Merktu við öll pörin sem eru samoka sýru-basa pör.`,
      `Sýru er bætt út í hreint vatn. Hvað verður um [OH⁻]?`,
      `Á milli hvaða heilu pH-gilda er pH hennar? Svaraðu án reiknivélar.`,
      `Segjum að pH-pappír sýni pH 6 í lausninni eftir hvarfið í Tilraun 3. Hver er þá [OH⁻]?`,
      `Hér eru fjórar lausnir og pH þeirra. Merktu við þær þar sem sýran er sterk.` and
      `0,10 M saltsýra hefur pH 1,00 en 0,10 M ediksýra pH 2,87. Hvað segir munurinn?`
- [ ] **The options of the nine choices**, such as `Hún er meðjón og tekur ekki þátt í hvarfinu.`,
      `Það er aðeins leysir og tekur ekki þátt.`, `[OH⁻] minnkar en verður aldrei núll.`,
      `[H⁺] er 100 sinnum meiri í A en í B.` and
      `Að aðeins lítill hluti ediksýrunnar hafi klofnað.`
- [ ] **What a wrong option is asked on a first try** (twenty-one lines), such as
      `Meðjón er eins báðum megin við örina. Er HCO₃⁻ það?`,
      `Þessi eind hefur einni róteind fleira en ediksýran. Hvort gefur sýra róteind eða tekur við henni?`,
      `Ef [OH⁻] væri núll, hvert væri þá margfeldið [H⁺][OH⁻]?`,
      `Hverju svarar hver eining á lograkvarða?` and
      `Fleiri róteindir gæfu meira af H⁺ og lægra pH. Hvor lausnin hefur hærra pH?`
- [ ] **What a wrong set of marks is told:**
      `Þig vantar par. Á hvaða pörum munar nákvæmlega einni róteind?`,
      `Þú merktir við par sem er ekki samoka. Teldu róteindirnar sem munar á hverju pari sem þú merktir.`,
      `Þig vantar lausn. Í lausn af sterkri sýru er [H⁺] jafnt mólstyrk sýrunnar.` and the line
      that begins `Þú merktir við lausn af veikri sýru.`
- [ ] **What a wrong number is told** (nineteen slips and six lines of method),
      such as `Þetta er [H⁺] sjálft. Spurt er um [OH⁻].`,
      `Hér hefur Kw verið margfaldað með [H⁺]. Kw er margfeldið [H⁺][OH⁻], svo það þarf að deila.`,
      `Formerkið á veldisvísinum hefur snúist við. Styrkurinn sem spurt er um er örsmá tala.`,
      `Þetta er pOH lausnarinnar. Spurt er um pH.`,
      `Þetta er 10^{+pH}. Mínusinn vantar í veldisvísinn.`,
      `Svona þunn lausn fer ekki yfir pH 14. Athugaðu formerkið á pOH.` and the method
      `Tvær leiðir eru færar: finndu [H⁺] úr pH og notaðu Kw, eða finndu pOH og svo [OH⁻] úr því.`
- [ ] **The seventeen reasons** shown with a right answer or a printed one, such as
      `H₂O verður að OH⁻: vatnið hefur gefið ammóníakinu róteind og er því sýran hér. Vatn getur líka tekið við róteind, frá sýru. Það getur hvort tveggja.`
      and
      `Taktu eftir að 1,0 M ediksýra er súrari en 0,0010 M saltsýra þótt ediksýran sé veik.`
- [ ] **Under and beside the fields:** `Tveir aukastafir.`,
      `Skrifaðu tíuveldið með e, t.d. 1,8e-5 fyrir 1,8 × 10⁻⁵.`,
      `Sláðu svarið inn í reitinn áður en þú athugar.` and
      `Þetta les leikurinn ekki sem tölu. Skrifaðu svarið með tölustöfum, t.d. 2,87.`
- [ ] **The pH scale's words:** `súr`, `hlutlaus`, `basísk`, `[H⁺] í M` and, for a screen reader,
      `pH-kvarðinn frá 0 til 14, með [H⁺] í M fyrir ofan`.
- [ ] **The result's line:**
      `Í áföngunum fjórum á valmyndinni kemstu að því hvers vegna aðeins hluti veikrar sýru klofnar og hve stór hann er.`

**Hand checks**

- [ ] **A phone:** the first prediction's table of six pH values and the scale under it at 360 px
      wide; a typed answer with the `e` and `−` keys while the keypad is up; an empty field
      checked, where the line under it shows with the field and `Athuga`.
- [ ] **A screen reader:** a teaching page is read in order (in two columns on a laptop); the
      scale is one picture with a name; after `Athuga` the verdict is read, then the reason; a
      set of marks is read as boxes that are checked or not.
- [ ] **200 % zoom on a laptop:** the teaching pages fall back to one column and scroll.

- **Fit, measured in CI's font with wrong answers first:** every item shows its prompt, its
  control and `Athuga` on arrival, and the verdict with `Reyna aftur` or `Næsta` after a check,
  at 360 by 640, 390 by 664, 375 by 548 and 1366 by 657 (tightest 8 px). The teaching pages
  scroll on a phone and show whole with their button on a laptop, in two columns.
- **Known limit:** on a phone on its side (740 by 340) several items arrive with `Athuga` under
  the screen, so no loop lists that size.
- **A trap met:** the shared guards read ids too. An id that held a flattened Icelandic word and
  one that held the accentless name of nitric acid were refused; the ids are `titrun` and `hno3`.
- **Tests:** `grunnur.test.ts` (27: the engine, every derived number, no first verdict holding
  its answer, each typed item refusing nothing, double, half, a minus sign and what is no number),
  `grunnur-screen.test.tsx` (28: the whole run right and wrong, the tries, the entry asked again,
  the predictions asked once, focus and double taps, no decimal point on any page) and
  `grunnur-menu.test.tsx` (8: the card, its count, the four phases' count, where the menu
  returns). Phone paths: 21 states at the end of the game's list, seven loops.

### C66. Er þetta stuðpúði? and Stuðpúði eftir pöntun: two practices in Stuðpúðasmíði (2026-12-24)

Two cards on Stuðpúðasmíði's menu, each marked `Æfing`. The three stig teach how a buffer's pH
follows from the ratio of its two forms and how to weigh one out. Three things the chapter also
asks were practised nowhere: which mixtures are buffers, what the pH becomes when a strong acid or
base is added, and how much of the two forms an order needs. The first practice asks the first of
these and the second the other two. It was the advice "sort mixtures into buffers and not, and
design a buffer to an order that is then tested" in the Year 3 fit with the course. Claude drafted
every word.

**Rulings**

- [x] **Two cards and where they stand.** `Er þetta stuðpúði?` is second on the menu, after Nærmynd
      and before Stig 1, because the levels work with a buffer and this asks what one is.
      `Stuðpúði eftir pöntun` is last, after Stig 3, because it uses what all three teach. Neither
      is a stig: `N af 3 stigum lokið` counts the three alone, so with only a practice played the
      line reads `0 af 3 stigum lokið`, and `Endurstilla` shows with it and clears both.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A buffer or not, one try a glass.** Eight glasses of 100 mL, `N af 8 rétt`. Two options, so
      by the standard's rule the answer comes at once, with the glass's own test: its pH before,
      after 1,0 mmól of HCl and after 1,0 mmól of NaOH, beside water's. The buffers are glasses 1,
      4, 6 and 8.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The eight glasses**, 10 mmól of each substance unless another amount is given: 1 ediksýra
      and natríumasetat; 2 saltsýra thinned to the first glass's pH, 4,74, with NaCl; 3 ediksýra
      alone; 4 ammóníak and NH₄Cl; 5 natríumasetat alone; 6 ediksýra and 5,0 mmól of NaOH;
      7 ediksýra and 10 mmól of NaOH; 8 ammóníak and 5,0 mmól of HCl. The second is thin on
      purpose: 0,10 M saltsýra moves only from 1,00 to 0,96 and 1,05 in this test and would look
      like a buffer.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Amounts are in mmól in the glasses and in mól in the orders,** never in grams, which Stig 2
      practises. Say if the class weighs the order out too.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **What the second practice asks**, `N af 9 rétt`: the pH after 0,010 mól of HCl goes into
      1,0 L with 0,050 mól of each acetate form (4,56); the pH after 0,020 mól of NaOH goes into
      0,50 L with 0,10 mól of NH₄⁺ and 0,050 mól of NH₃ (9,20); which of three acetate buffers
      (0,010, 0,050 and 0,30 mól of each form) moves by 0,10 or less when 0,010 mól of HCl is
      added; and two orders, each in three counted steps: the pair, the ratio, the recipe.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The two orders are invented.** Order 1: 1,0 L at pH 5,00, takes 0,010 mól of HCl. Order 2:
      0,50 L at pH 7,40, takes 0,0050 mól of NaOH. In both the starting pH may be 0,05 off, the
      addition may move it by at most 0,10, and the substances may total at most 0,50 and 0,25 mól.
      The cap is there so that a very strong buffer is not an answer to everything.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The game tests the recipe; it does not compare it with a key.** Any recipe that starts at
      the right pH, takes the addition and stays under the cap is right. A first wrong one is told
      what its own test showed. A second prints one that works, as `Rétt svar, til dæmis: …`: 0,10
      and 0,18 mól for order 1, 0,050 and 0,079 mól for order 2.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The choice of pair is in this practice and not at the head of Stig 2's puzzles,** which was
      the other place the advice named. Stig 2 stays as it was.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The recipe step prints the ratio** (`Hlutfallið [Basi]/[Sýra] á að vera 1,82.`), since the
      step before asked for it. A student who got the ratio wrong can still fill the order.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Tolerances.** A pH may be 0,02 off. A ratio may be 3 % off, the same three per cent by which
      Stig 2 recognises a slip. The recipe's own limits are the order's.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The pH values in the tests are exact**, worked out from the charge balance of the whole
      solution, since pH = pKa + log([Basi]/[Sýra]) says nothing of a glass with one form alone.
      The two typed answers are the equation's, and the two methods agree there to 0,001. One
      reading may surprise: glass 2 reads 11,99 after the base and water 12,00, because its acid
      takes a little of it.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **An empty recipe is asked for again.** Two empty fields, or a field with no number, use no
      try; so does 0 in both fields. 0 in one field alone is a recipe, and is tested.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The teaching pages show again on `Æfa aftur`.** The first practice has one page, the second
      two: one before the first item and one before the orders.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The right option stands first, second and third** in the three choices of the second
      practice, since nothing is shuffled. In the first practice the two options never change
      place, and the order of the glasses is what keeps the answer from being read off a pattern.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As on the other practices:** a first wrong try never gives the answer; `Reyna aftur` keeps what
  was picked or typed; a right second try counts; the menu shows the best run; and the page returns
  to the practice's card while it has no count.

**Wording to read**

- [ ] **The two cards:** `Er þetta stuðpúði?` with
      `Átta lausnir, hver í sínu glasi. Hverjar þeirra eru stuðpúðar og hverjar ekki?`, and
      `Stuðpúði eftir pöntun` with
      `Reiknaðu pH eftir að sýru eða basa er bætt í stuðpúða og settu svo saman tvo stuðpúða eftir pöntun. Leikurinn prófar uppskriftirnar þínar.`
- [ ] **The three teaching pages:** `Hvað þarf stuðpúði?`, `Hvað þolir stuðpúði?` and
      `Stuðpúði eftir pöntun`, with sentences such as
      `Stuðpúði er lausn sem heldur pH nærri óbreyttu þótt svolitlu af sterkri sýru eða sterkum basa sé bætt út í hana.`,
      `Gáðu að því úr hvaða sýru jónin er. Jón sterkrar sýru, eins og NO₃⁻ úr saltpéturssýru, tekur ekki við H⁺.` (reworded 2026-12-27, C84),
      `Þegar annað formið klárast er stuðpúðinn búinn.` and
      `Sá sem pantar stuðpúða segir hvaða pH hann á að hafa og hvað hann á að þola. Þá þarf að ákveða þrennt:`
- [ ] **`bæði formin`** for the weak acid and its samoka basi together, and `par` for the two
      substances that are weighed out. Both are plain words, not terms of the book.
- [ ] **`stuðpúðageta`** for buffer capacity, as in Stig 2 and Nærmynd.
- [ ] **The eight reasons**, such as
      `Lausnin hagar sér eins og hreint vatn.`,
      `Hún eyðir OH⁻, en samoka basann vantar til að taka við H⁺.`,
      `Þetta er stuðpúði við basískt pH.` and
      `Eftir standa aðeins asetatjónir: þetta er sama lausn og í fimmta glasinu.`
- [ ] **The test's table:** `Glasið prófað` (it was `Prófið` until 2026-12-27), `Mæling`, `Glasið`, `Hreint vatn` and `pH í byrjun`.
- [ ] **What a wrong pH is told**, such as
      `Þetta er pH áður en sýrunni var bætt í.`, `Þetta er pH ef basinn færi í hreint vatn.` and
      `Í útreikningnum breyttust aðeins mól annars efnisins.`
- [ ] **The three buffers:** `Í hverjum þeirra breytist pH um`, the options `Aðeins í C`, `Í B og C`
      and `Í öllum þremur`, and the reason, which ends
      `Í B fer fimmtungur hans. Í C er svo mikið af báðum formum að pH hreyfist varla.`
- [ ] **The orders:** `Hvaða par hentar í pöntunina?`, `Hvert á hlutfallið [Basi]/[Sýra] að vera?`,
      `af efnum samtals`, and what a wrong pair is told, which ends
      `Stuðpúði heldur pH aðeins innan við eina einingu frá pKa.`
- [ ] **What a recipe is told:** `Það þarf meira af basanum á móti sýrunni.`,
      `Það þarf minna af basanum á móti sýrunni.`,
      `Hlutfallið er rétt, en það þarf fleiri mól af báðum efnum.` and the reason
      `Hlutfallið stillir pH. Magnið ræður því hvað stuðpúðinn þolir: því fleiri mól af báðum formum, því minna hreyfist pH.`
- [ ] **The lines that ask again:** `Sláðu inn mól af báðum efnum, t.d. 0,12.`,
      `Þetta les leikurinn ekki sem tvær tölur. Skrifaðu mólin með kommu, t.d. 0,12.` and
      `Þetta les leikurinn ekki sem tölu. Skrifaðu töluna með kommu, t.d. 4,25.`
- [ ] **The two closing lines:**
      `Stuðpúði þarf bæði formin í lausninni: veika sýru og samoka basa hennar. Hvorugt þeirra dugar eitt.`
      and
      `Hlutfall formanna stillir pH stuðpúða og magn þeirra ræður stuðpúðagetunni. Hvort tveggja þarf til að fylla pöntun.`

**Hand checks**

- [ ] **A phone:** type a recipe with the keypad up. The order and both fields should stay readable
      above it, and `Athuga` should be a short scroll away at most.
- [ ] **A screen reader:** after `Athuga` the verdict is read, then the reason; the test's table is
      read by its row and column headings.
- [ ] **200 % zoom on a laptop:** the order and its step fall back to one column and scroll.

- **Fit, measured in CI's font with wrong answers first.** At 360 by 640, 390 by 664, 375 by 548
  and 1366 by 657 every item shows its prompt, its control and `Athuga` on arrival, and the verdict
  with its button after a check (tightest 8 px). A teaching page scrolls on the two smaller phones.
  On a laptop the test's table and the reason under a verdict run up to 190 px past the fold.
- **Known limit, a phone on its side.** At 740 by 340 the pair's `Athuga` is 92 px under the screen
  on arrival, and `Næsta` is 54 to 104 px under after a verdict that carries a table.
- **Tests:** `blanda.test.ts` (the chemistry), `aefingar.test.ts` (the items, the slips and what
  each is told), `aefing-screen.test.tsx`, `aefing-menu.test.tsx`, and sixteen screens in
  `e2e/mobile-game-screens.ts`, seven of them loops.

### C67. Teiknaðu ferilinn: a practice before the levels in pH Títrun (2026-12-25)

A card on pH Títrun's menu, marked `Æfing`. The course reads and draws titration curves (Tilraun 4
asks for one), and until now the game always showed the curve ready made. Here the student sketches
it first and then works out why it has its shape, from what is in the flask at four places. It was
the advice "sketch the curve before seeing it, then what is in the flask at four places and which
equation gives its pH" in the Year 3 review. Claude drafted every word.

**Rulings**

- [x] **The card and where it stands.** It is first on the menu, before Nærmynd, because a sketch
      means most before a curve has been seen, and Nærmynd draws one. It is no stig:
      `N af 3 stigum lokið` counts the three alone, and its best run is kept on its own card.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Two sketches, six points each.** First ediksýra, then saltsýra, both 25,0 mL of 0,100 M
      with 50 mL of 0,100 M NaOH. (Stig 3 worked out the same titration until 2026-12-27. Its answers
      then stood on these pages, so it now works out maurasýra with KOH, C84.) A point is set at 0, 10, 20,
      30, 40 and 50 mL and snaps to half a pH unit. On the second the ediksýra curve stands behind.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A sketch is never right or wrong.** The curve is drawn over it, and one sentence says where
      the two are furthest apart. Within one pH unit everywhere it says that instead.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **No point stands on the jump.** The points at 20 and 30 mL are each side of it, so a sketch
      shows whether the student expects a jump and not how steep it is.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Eight items on the ediksýra curve, `N af 8 rétt`:** at 0, 12,5, 25,0 and 35,0 mL, first
      what is in the flask (three glasses drawn as particles) and then which equation gives the pH.
      The pH itself is not asked for: Stig 3 does that, at the same four places on another curve.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The glasses draw 20 particles for 2,5 mmól of ediksýra,** so one stands for 0,125 mmól.
      Water and Na⁺ are left out and the screen says so. The start's glass shows no H⁺, since 1,3 %
      of the acid is less than one particle, which its reason says.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The graph prints pH to one decimal** (`pH 4,7`), as it would be read off, and the reasons to
      two (`4,74`).
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The right option stands second, third, third, first, first, second, third and first,** since
      nothing is shuffled.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **`Æfa aftur` goes past the sketches** and keeps the student's own sketch of ediksýra on the
      graph for that visit. The sketch is not saved.
      **Accepted 2026-12-25 (Siggi, decision card).**
- **As on the other practices:** a first wrong try is told what its own pick would mean and never
  gets the answer; a right second try counts; the page returns to the practice's card.

**Wording to read**

- [ ] **The card:** `Teiknaðu ferilinn`, with `Skissa fyrst, svo átta spurningar` and
      `Teiknaðu títrunarferil áður en þú sérð hann. Finndu svo hvað er í flöskunni á fjórum stöðum á ferlinum og hvernig pH er reiknað þar.`
- [ ] **The sketches:** `Hvernig breytist pH þegar NaOH er bætt í ediksýru?`,
      `Hvernig verður ferillinn ef saltsýra er í flöskunni?`,
      `Settu punkt á hverja lóðrétta línu, þar sem þú heldur að pH verði. Færa má punktana til.`,
      `Skissan þín og ferillinn` and
      `Allir punktarnir þínir eru innan við eina pH-einingu frá ferlinum.`
- [ ] **`skissa`** for the student's own drawing of the curve. It is a plain word, not the book's.
- [ ] **What the curves do,** such as
      `Eftir stökkið falla ferlarnir saman. Hvers vegna þeir eru ólíkir fram að því sést á því sem er í flöskunni.`
- [ ] **The two questions,** `Hvað er í flöskunni?` and `Hvernig er pH reiknað hér?`, and the
      methods: `Beint af styrk sýrunnar: [H⁺] = C`, `Með Kₐ og styrk sýrunnar: [H⁺] = √(Kₐ · C)`,
      `Með Henderson-Hasselbalch: pH = pKₐ + log([A⁻]/[HA])`,
      `Með Kb asetatjónarinnar: [OH⁻] = √(Kb · C)` and
      `Úr OH⁻ sem er afgangs, í öllu rúmmálinu í flöskunni`.
- [ ] **What a wrong pick is told,** such as
      `Hér hefur ekkert hvarfast. OH⁻ tekur róteind af ediksýru um leið og lausnirnar blandast.`,
      `Þetta á við um sterka sýru og sterkan basa. Lestu pH af ferlinum hér.` and
      `OH⁻ dreifist um alla lausnina í flöskunni, líka um það sem var þar fyrir.`
- [ ] **The eight reasons,** such as `Þetta er hálfjafngildispunktur.` and
      `Öll ediksýran er orðin að asetati. Þetta er jafngildispunktur.`, and the closing line
      `Stig 3 spyr um pH-gildin sjálf á fjórum slíkum stöðum í annarri títrun. Í Nærmynd sjást agnirnar hvarfast.`

**Hand checks**

- [ ] On a phone: set the six points with a finger, by a tap on the graph and by dragging a point.
      The page must not scroll while a point is dragged.
- [ ] With a keyboard: each point is reached with Tab and moved with the arrow keys, and a screen
      reader reads its name (`pH eftir 20 mL af NaOH`) and its pH.
- [ ] On the school laptop: the graph, the words and the button are on screen together.

### C68. Hvenær myndast botnfall?: a search before Ksp in Leysnijafnvægi (2026-12-25)

A card on Leysnijafnvægi's menu, marked `Æfing`. The game's other pages all start from the law and
print Ksp. Here the student finds the law first: that it is the product of the two concentrations
that decides whether AgCl comes down, and where the border lies. It was the advice "a grid of
mixtures sorted by one number after another" in the Year 3 review, with one change, named under the
grid below. Claude drafted every word.

**Rulings**

- [x] **The card and where it stands.** It is first on the menu, before Nærmynd, whose first scene
      prints Ksp. It is none of the four phases (`N af 4 áföngum lokið` leaves it out), nothing in it
      is counted, and it ends `Lokið` and goes straight on to Kanna, whose subject its last page
      opens.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The grid is 10⁻², 10⁻⁴, 10⁻⁶ and 10⁻⁸ M of each ion.** The review said 10⁻³ to 10⁻⁶ M. With
      those sixteen glasses the sum of the concentrations also parts cloudy from clear, so a student
      could settle on it with every glass in agreement. Two powers of ten apart only the product
      does.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Four glasses by hand, then the rest at once** (`Blanda hin glösin`). The two glasses of the
      first prediction are already in the grid and are not among the four.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Every cloudy glass is drawn alike,** and the page says so: with 10⁻² M of one ion and 10⁻⁶ M
      of the other the precipitate would hardly be seen.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Four numbers to sort by:** the sum, [Ag⁺] alone, the product and the ratio, in that order.
      [Cl⁻] alone is left out, since it behaves as [Ag⁺] does.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The border is searched for with [Ag⁺] at 1,0 × 10⁻⁵ M** and twelve values of [Cl⁻]. The
      search ends when 1,6 and 2,0 × 10⁻⁵ M are both tested, and only then is Ksp named and its
      value given.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The value is Brown's, 1,8 × 10⁻¹⁰,** as in the rest of the game. The Icelandic book has
      1,6 × 10⁻¹⁰, which is still inside the same gap, so no glass changes.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Separating two ions is left out,** though the review named it: the order of precipitation is
      Ítarefni by your ruling of 23 December, and Beita holds it.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The card:** `Hvenær myndast botnfall?`, with
      `Blandaðu í sextán glös og finndu töluna sem ræður hvort botnfall myndast.`
- [ ] **`skýjað` and `tært`** for the two looks of a glass, as in Útfellingarhvörf.
- [ ] **The first prediction:** `Myndast alltaf botnfall?` with
      `Já, AgCl er torleyst og fellur alltaf út`, `Aðeins ef jafnmikið er af Ag⁺ og Cl⁻` and
      `Aðeins ef nógu mikið er af jónunum`, and what it shows, starting
      `Í báðum glösum er jafnmikið af Ag⁺ og Cl⁻, en botnfall myndast aðeins í öðru þeirra.`
- [ ] **The grid:** `Blandaðu í glösin`,
      `Styrkur jónanna í blöndunni stendur við raðirnar og dálkana, áður en nokkuð fellur út. Giskaðu í huganum og ýttu svo á glasið.`,
      `glasið verður skýjað`, `glasið helst tært` and
      `Botnfallið er teiknað eins í öllum skýjuðu glösunum. Í raun sæist það varla þar sem minnst er af jónunum.`
- [ ] **The sorting:** `Hvaða tala ræður?`,
      `Talan ræður ef skýjað og tært glas lenda aldrei í sama dálki.`,
      `Finndu töluna sem skilur skýjuðu glösin frá þeim tæru.` and
      `Skýjuð og tær glös lenda hvergi saman. Margfeldið ræður:`
- [ ] **The search:** `Hvar eru mörkin?`, `þrengdu bilið þar til ekkert gildi er eftir á milli`,
      `Talan heitir leysnimargfeldi silfurklóríðs, Ksp.` and
      `Botnfall myndast þegar [Ag⁺] · [Cl⁻] fer yfir hana.`
- [ ] **The last prediction:** `Við hvaða [Cl⁻] byrjar AgCl að falla út núna?` and its reason,
      `Þegar hundrað sinnum meira er af annarri jóninni þarf hundrað sinnum minna af hinni. Þess vegna leysist minna af AgCl þegar önnur jónin er í lausninni fyrir. Það sérðu næst í 1. Kanna.`

**Hand checks**

- [ ] On a phone: tap the glasses one after another with a thumb. None should be missed or hit by
      mistake.
- [ ] With a screen reader: a glass says its two concentrations and whether it is mixed, and what
      came of it is read when it is.
- [ ] On the school laptop: the grid and the words beside it are on screen together.

### C69. Kanna in Jafnvægisfastinn: the constant is found before it is named (2026-12-25)

Kanna used to print Q and K from the first screen, so the student watched a number that had already
been explained. Now they find it: five flasks end in five different mixtures, and one combination of
the concentrations gives the same number in all of them. Only then is it called K. It was the
review's advice for this game. The old Kanna, the four mixtures of the water-gas reaction, is the
last of its four pages. Claude drafted every new word.

**Rulings**

- [x] **Four pages where there was one.** A prediction, the search, a prediction on a second
      reaction, and the four mixtures. Nothing is counted, and Kanna still ends `Lokið` and opens
      Skilja.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The five flasks are 2 NO₂ ⇌ N₂O₄,** with the constant the game already has. The amounts are
      Claude's, chosen so that no two flasks end alike and every wrong combination misses by enough
      to see.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Five combinations to try,** in this order: the plain fraction, the product, the fraction
      with the 2 as a factor, the constant, and the fraction with the 2 on the wrong side. The
      fraction upside down is left out, since it is constant too.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The way on comes with the constant,** and the other combinations may be tried after it.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The second prediction asks the same of H₂ + I₂ ⇌ 2HI** at 400 °C, with four fractions to
      choose from. Its answer is the rule that Skilja then states: the coefficient becomes a power.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last page no longer introduces K.** It said what K is in a purple box; that is now said
      on the second page, and here only that Q always ends at this reaction's K.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A product below the line has brackets** wherever the game prints an expression, as in
      `Kc = [NH₃]² / ([N₂]·[H₂]³)`. Without them the line read as something else. Skilja, Æfa and
      Beita show it too.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The first prediction:** `Í hvorri flöskunni er meira af N₂O₄ þegar jafnvægi hefur náðst?`
      with `Flösku 1, sem byrjaði með NO₂`, `Jafnmikið í báðum` and
      `Flösku 2, sem byrjaði með N₂O₄`.
- [ ] **Its set-up,** starting `Tvær lokaðar flöskur við`, with
      `Í flösku 1 er aðeins NO₂, sem er brúnt, og í flösku 2 aðeins N₂O₄, sem er litlaust.` and
      `Jafnmörg N- og O-atóm eru í báðum.`
- [ ] **Its reason:** `Hvarfið gengur í báðar áttir.` and
      `Í flösku 1 myndast N₂O₄ úr NO₂ og í flösku 2 klofnar N₂O₄ í NO₂. Báðar enda eins:`
- [ ] **The search:** `Hvaða stæða gefur alltaf sömu töluna?`, `Þær enda ekki eins.`,
      `Veldu stæðu og sjáðu hvað hún gefur í hverri flösku.` and
      `Finndu stæðuna sem gefur sömu töluna í öllum fimm.`
- [ ] **`stæða`** for an expression of concentrations, which the game's Æfa already says, and
      `Útkoma` for the number it gives.
- [ ] **When it misses:** `Ekki sama talan: sú stærsta er` and `stærri en sú minnsta.`
- [ ] **When it is found:** `Hún heitir {jafnvægisfasti, K}.` and
      `Styrkur myndefnisins er uppi, styrkur hvarfefnisins niðri, og stuðullinn 2 í jöfnunni verður veldisvísir.`
- [ ] **The second prediction:** `Hvaða stæða gefur sömu töluna í öllum þremur?` and its reason,
      `Stuðullinn 2 við HI verður veldisvísir, og styrkir hvarfefnanna tveggja margfaldast saman.`
      and `Hvert hvarf á sér sitt K.`
- [ ] **The last page:** `Q endar alltaf á` and
      `fer eftir hvarfinu og hitastiginu, ekki eftir því hvað þú settir í flöskuna.`

**Hand checks**

- [ ] On a phone: tap the five combinations one after another. The table and the sentence under it
      should stay in sight, and the page should not move until the constant is found.
- [ ] With a screen reader: after a tap on a combination, the sentence says by how much the numbers
      differ, and the table can be read row by row.
- [ ] On the school laptop: the table and the combinations are on screen together.

### C70. Kanna in Gaslögmál: the laws from the student's own measurements (2026-12-25)

The game gave PV = nRT on its menu and asked for it from the first question. Kanna is now the first
card and the law is its last line: the student sets a cylinder, reads its pressure gauge and finds
each rule in their own readings. It was the review's advice for this game. Claude drafted every
word.

**Rulings**

- [x] **Six pages:** a prediction on a syringe, the search for the two rules with V and n, the
      temperature, a prediction on where its line meets zero, a prediction on the expression, and a
      page where everything may be changed. Nothing is counted and the card says `Lokið`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A rule opens only on two readings between which one quantity alone doubled.** A student who
      changes both at once is told that such a reading does not show which of them decided.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Boyle is named, the other laws are not.** Charles, Gay-Lussac and Avogadro come with the
      levels and Nærmynd, as before.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The line is drawn on to −273 °C, dashed,** with a sentence that a real gas condenses before
      that. The game's levels convert with 273, so Kanna does too.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last page has three gases,** helíum, nitur and koltvíoxíð, and one line says that a real
      gas differs a little from the law.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The box `Hvað segir PV = nRT?` moved below the cards on the menu,** so that a student who
      starts with Kanna does not read the answer first.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **`í öfugu hlutfalli` for an inverse proportion,** the book's words, 24 times. The game said
      `í andhverfu hlutfalli`, which the book never does: twice on Boyle's law and once in Nærmynd.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **`stæða` or `segð` for an expression?** The book writes `segð` 18 times and `stæða` 3 times.
      Jafnvægisfastinn, its Kanna (C69) and this page say `stæða`. If the book's word is to rule,
      all of them change together.
      **Ruled 2026-12-25 (Siggi, in the project chat): `stæða` stays**, here and in
      Jafnvægisfastinn (C69). „Segð is the translation for expression in computer science. In
      mathematics, the translation for expression is stæða.“ It is an exception to his rule that
      the book's word wins, and `ordabok.md` has it now (PR 318).

**Wording to read**

- [ ] **The menu card:** `Finndu gaslögmálin í eigin mælingum` and
      `Breyttu rúmmáli, mólfjölda og hitastigi, lestu af þrýstimælinum og finndu reglurnar. Ekkert er metið.`
- [ ] **The syringe:** `Loft er lokað inni í sprautu með þrýstimæli.`, `Hvað verður um þrýstinginn?`
      and `Sama loft er nú í hálfu rúmmálinu og mælirinn sýnir tvöfaldan þrýsting,`
- [ ] **The search:** `Hvað ræður þrýstingnum?`,
      `Stilltu rúmmál og mólfjölda, lestu af mælinum og finndu báðar reglurnar úr mælingunum.` and
      `V tvöfaldast. Hvað gerir P?`
- [ ] **What it answers:** `Já, mælingar 1 og 2 sýna það.`,
      `Nei, mælingar 1 og 2 segja annað: P fór úr 1,23 í 0,615 atm.` and
      `Rúmmál og mólfjöldi breyttust bæði, svo ekki sést hvort réð. Breyttu öðru í einu.`
- [ ] **What it finds:** `P og V eru í öfugu hlutfalli.`, `P og n eru í beinu hlutfalli.` and
      `Mælingarnar liggja á beinni línu: þrýstingurinn hækkar jafnt með hitastiginu.`
- [ ] **The line to zero:** `Framlengdu línuna í huganum til vinstri, í meiri kulda en þú mældir.`,
      `Við hvaða hitastig verður þrýstingurinn enginn?` and
      `Gasið verður reyndar að vökva áður, svo síðasti hluti línunnar er framlengdur en ekki mældur.`
- [ ] **The expression:** `Hvaða stæða gefur þá sömu töluna í öllum mælingum?` and its reason,
      starting `Þegar V tvöfaldast helmingast P og margfeldið P·V stendur í stað.`
- [ ] **The last page:** `Getur þú breytt tölunni?`,
      `sama hvert gasið er og hvernig strokkurinn er stilltur.`,
      `Reglurnar þrjár eru þá ein jafna:` and
      `Raunverulegt gas víkur aðeins frá henni, helst við háan þrýsting og lágt hitastig.`
- [ ] **On the sheet:** `Lesa af þrýstimælinum`, and
      `Þessi mæling er þegar á blaðinu. Breyttu stillingunni fyrst.`

**Hand checks**

- [ ] On a phone: take a reading that opens a rule. The rule should come on screen under the log,
      and the button just pressed should still be easy to find again.
- [ ] On a phone held sideways: the three predictions need one scroll to their button.
- [ ] With a screen reader: after a reading the pressure is read out with what changed since the
      last one, and the graph's label gives the points.
- [ ] On the school laptop: the cylinder, its settings, the log and the two rules are on screen
      together.

### C71. Varmafræði spámaður's opening, Gerist það af sjálfu sér? (2026-12-25)

The game asked for ΔG from its first card and never said why ΔG decides. This opening is now the
first card: six pages from everyday processes to entropy, the second law and then ΔG, which is where
the levels begin. It was the review's advice for this game. Claude drafted every word.

**Rulings**

- [x] **Six pages:** six processes sorted by whether they happen, four particles moved between two
      boxes, a prediction on a hundred particles, one mole of ice in three rooms, a prediction on
      the cold pack, and the same account times −T for five processes. Nothing is counted and the
      card says `Lokið`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **It stands before Könnun,** which keeps its name and place in the order.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Entropy is counted before it is a number in J/K.** The student sees one arrangement with all
      four on the left against six even ones, and entropy is said to be larger the more
      arrangements there are. The formula with the logarithm is not shown.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The word `örástand` is used** for one arrangement, as the book does. If your lessons leave
      it out, `uppsetning` alone would do.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **22,0 J/K for the ice, where the book prints 22,1.** 6,00 kJ over 273,15 K is 21,97. With
      22,1 the total at 0 °C is +0,1 and not zero, on the page that says ice and water are in
      equilibrium.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The box with the derivation of ΔG = ΔH − TΔS moved below the cards on the menu,** so that it
      does not come before the opening.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **One line in that box was reworded.** It said `Efni vilja losa orku`, which the first page
      shows is not the rule (ice melts and takes heat). It now says
      `Varminn sem hvarfið losar eykur óreiðu umhverfisins → ΔH < 0 er hagstætt.`
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The menu card:** `Finndu regluna á bak við ΔG` and
      `Byrjaðu hér: sex ferli, fjórar agnir í tveimur kössum og ís í þremur herbergjum. Ekkert er metið.`
- [ ] **The sorting:** `Hvað gerist ef við bíðum?`,
      `Merktu við þau ferli sem þú heldur að gerist af sjálfu sér, án þess að nokkur hjálpi til.`
      and `Hvað eiga ferlin fjögur sem gerast sameiginlegt?`
- [ ] **The six outcomes,** such as `Gerist ekki. Það myndi losa varma.` and
      `Gerist án þess að varmi flytjist.`
- [ ] **What it finds:** `Ferli sem gerist af sjálfu sér heitir sjálfgengt.` and
      `Varminn einn sker ekki úr um hvað er sjálfgengt.`
- [ ] **The boxes:** `Fjórar agnir, tveir kassar`,
      `Finndu allar uppsetningar með tvær agnir í hvorum kassa.`,
      `Agnir á hreyfingu lenda jafn oft í hverju örástandi.` and
      `Óreiða, S, mælir þetta: hún er meiri eftir því sem örástöndin eru fleiri.`
- [ ] **A hundred particles:** `Hversu oft lenda allar 100 vinstra megin?` and
      `Dreifðu örástöndin eru svo miklu fleiri að gasið er alltaf í einhverju þeirra.`
- [ ] **The ice:** `Ísinn og herbergið`, `Hvenær bráðnar ísinn af sjálfu sér?`,
      `Þetta er annað lögmál varmafræðinnar: ferli er sjálfgengt ef óreiða kerfis (hér íssins) og umhverfis (hér herbergisins) vex samtals.`
      and `Þess vegna vegur sami varmi þyngra í köldu herbergi.`
- [ ] **The cold pack:**
      `Saltið leysist samt upp af sjálfu sér. Hvað gildir þá um óreiðu kerfisins?` and
      `Jónirnar sátu fastar í kristalnum og dreifast nú um allt vatnið.`
- [ ] **The last page:** `Ein tala um kerfið`,
      `Séu óreiðubreytingarnar margfaldaðar með {−T} stendur eftir varmi kerfisins, ΔH, í stað umhverfisins.`,
      `Hvaða formerki hefur ΔG þegar ferlið er sjálfgengt?` and
      `ΔH er hlutur umhverfisins í reikningnum og {−TΔS} er hlutur kerfisins.`
- [ ] **Short names on the last page's buttons:** `Kælipoki`, `Ryð` and `Klofnun` (of water).

**Hand checks**

- [ ] On a phone: move particles quickly from box to box. Each press should move one, and the page
      should not zoom.
- [ ] On a phone held sideways: the boxes, the hundred particles and the cold pack need one scroll
      to their button.
- [ ] With a screen reader: a particle's button says which box it is in, and a new arrangement is
      read out as new or as already in the table.
- [ ] On the school laptop: the table and its question are on screen together on every page.

### C72. Formerki ΔS, a practice in Varmafræði spámaður (2026-12-25)

The levels give ΔS° as a number and nothing asked where its sign comes from. The book teaches it
from the state symbols, so this is twelve equations on that reading, after Könnun and before the
levels. Counted, two tries. Claude drafted every word.

**Rulings**

- [x] **It stands after Könnun and before Stig 1,** with the mark of a practice. The game already
      had two openings, so it could also stand after the levels.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Equal moles of gas is answered `Erfitt að spá`,** as the book puts it, and not by the
      table's sign. The value comes with the answer: +24,8, +20,0 and −5,3 in the three equations
      of that kind.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Both halves must be right for an equation to count:** what changes, and the sign.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Two things are left out:** heating a substance, since no equation shows it, and
      C + O₂ → CO₂, whose +2,9 makes two of the answers arguable.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Salts with ions of charge one only.** A salt with more highly charged ions can lose entropy
      as it dissolves, against the rule on the page. The page therefore says `oftast` there.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Three rows were added to the shared table of S°,** all from the book's appendix: AgCl(s)
      96,3, C₆H₆(l) 173,4 and Ag⁺(aq) 72,68 J/(mól·K).
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The menu card:** `Lestu óreiðubreytinguna úr jöfnunni` and
      `Teldu mólin af gasi og spáðu. Stutt skýring og 12 jöfnur.`
- [ ] **The teaching page:** `Gasið vegur þyngst`, `Þrjár spurningar, í þessari röð`,
      `Breytist fjöldi móla af gasi?`, `Eru mólin af gasi jafnmörg fyrir og eftir?` and
      `Er ekkert gas í jöfnunni?`, each with its answer.
- [ ] **The five changes:** `Mólum af gasi fjölgar`, `Mólum af gasi fækkar`,
      `Fast efni bráðnar eða leysist upp`, `Fast efni myndast`, `Jafnmörg mól af gasi`.
- [ ] **The names of the equations,** such as `Kolefni brennur í of litlu súrefni`,
      `Metan brennur og vatnið þéttist` and `Silfurklóríð fellur út úr lausn`.
- [ ] **What a first wrong try says:**
      `Fast efni kemur við sögu, en gasið vegur þyngra. Teldu mólin sem eru merkt (g).`,
      `Þú virðist hafa talið öll mólin. Teldu aðeins þau sem eru merkt (g).`,
      `Jafnan er lesin frá vinstri til hægri. Hvorum megin við örina er fasta efnið?` and
      `Þú last breytinguna rétt. Hvað segir hún þá um formerkið?`
- [ ] **What comes with the answer:** `Ekkert gas er í jöfnunni, svo fasta efnið ræður.` and
      `Breytingin er lítil og getur verið ýmist jákvæð eða neikvæð.`
- [ ] **The result:** `Þess vegna er gasið talið fyrst.` and the two sentences before it.

**Hand checks**

- [ ] On a small phone (an iPhone SE): the first, third and fourth equations need a short scroll to
      `Athuga`, because of the drawing.
- [ ] With a screen reader: both rows of options say their question, and the hint is read out when
      it opens.

### C73. Atómsmiðjan and Smíðað eftir pöntun in Lotukerfið (2026-12-25)

Stig 3 asks what an atom is made of, and nothing let the student change one. Atómsmiðjan adds one
particle at a time to kolefni-12, three times after a prediction and then freely. Smíðað eftir
pöntun gives eight orders in words. Claude drafted every word.

**Rulings**

- [x] **They stand first on the menu, before Stig 1.** EFNA2AT02 takes the atom (2.3) before the
      periodic table (2.5), and Stig 3 is where the counts are asked for. They could also stand
      before Stig 3.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Isotopes and ions stand together here.** The course reaches ions later (2.7). `Samsæta`,
      `katjón` and `anjón` are each named with what they mean, and four of the eight orders are
      ions. Say if the ions should wait.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Any atom can be built,** also ones that do not exist, such as carbon with no neutrons. The
      page says at the end that few of them are stable.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Every order must be met whole to count:** element, neutrons or mass number, and charge.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last three orders go backwards,** from numbers to the atom, and the last two are both
      ions with ten electrons, O²⁻ and Al³⁺.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The names:** `Atómsmiðjan` and `Smíðað eftir pöntun`. The first is not a word in the book.
- [ ] **The menu cards:**
      `Bættu róteind, nifteind eða rafeind við atóm og sjáðu hvað breytist og hvað stendur í stað.`
      and `Smíðaðu atóm og jónir eftir lýsingu: samsætu, jón eða atóm með gefna massatölu.`
- [ ] **The three questions:** `Einni róteind er bætt í kjarnann. Hvað verður um atómið?`,
      `Nú er einni nifteind bætt í kjarnann. Hvað breytist?` and
      `Nú er einni rafeind bætt við utan kjarnans. Hvað breytist?`, each with three answers.
- [ ] **What is said after each,** from `Kolefnið er orðið að nitri.` to
      `Atóm með hleðslu kallast jón.`
- [ ] **The list:** `Annað frumefni en kolefni`, `Önnur samsæta kolefnis`,
      `Katjón, með jákvæða hleðslu` and `Anjón, með neikvæða hleðslu`.
- [ ] **What the workshop comes to:** `Róteindirnar segja hvert frumefnið er.` and the sentence
      after it, and
      `Smiðjan leyfir hvaða samsetningu sem er, en í náttúrunni eru fæstar þeirra stöðugar.`
- [ ] **The note on the drawing:** `Myndin er einfölduð: kjarninn er í raun miklu minni.`
- [ ] **The eight orders,** such as
      `Smíðaðu hlutlaust atóm af þeirri samsætu klórs sem hefur 20 nifteindir.`
- [ ] **What a first wrong try says:** `Þú smíðaðir` and the atom's symbol, then one sentence such
      as `Fjöldi róteinda segir hvert frumefnið er.`
- [ ] **The result:** `Fyrst róteindirnar, þá er frumefnið komið.` and the sentence after it.

**Hand checks**

- [ ] On a small phone (an iPhone SE): the first prediction's button is 80 px under the screen and
      the first order's `Athuga` 26 px. The rest are on screen.
- [ ] On a phone held sideways: the predictions need a scroll to their button (217 to 313 px).
- [ ] With a screen reader: each plus and minus button says what it adds or takes, and the new
      count is read out.

### C74. Mynstrið in Lotukerfið (2026-12-25)

The levels ask a student to read the periodic table, and nothing said why it has that shape. In
Mynstrið the student lays sixteen elements out by mass, finds that rows of seven put those that
behave alike in one column, leaves gaps as Mendeleev did, and says what belongs in them. Claude
drafted every word.

**Rulings**

- [x] **It stands third on the menu, after the two atom sections and before Stig 1,** since its
      last page speaks of electrons in the outer shell, and Stig 1 reads the finished table.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **How an element behaves is one number here:** how many hydrogen atoms one atom binds. It is
      the simplest thing that repeats. EFNA2AT02 has not come to bonds yet, so the page only
      counts them, with CH₄ as the example.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The history is short:** the year 1869, that Mendeleev left gaps and predicted what would
      fill them, and the years gallíum (1875) and germaníum (1886) were found.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The ten hliðarmálmar are said to wait,** and never come into the table.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last page says why a column agrees,** by the electrons of the outer shell. Your course
      takes `rafeindaskipan` last. Say if this page should wait.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The name and the menu card:** `Mynstrið`, and
      `Raðaðu frumefnum svo að þau sem líkjast lendi í sama dálki, og spáðu fyrir um frumefni sem vantar.`
- [ ] **The first page:** `Sextán frumefni eftir massa` and the two sentences under it, from
      `Neðri talan er fjöldi vetnisatóma sem eitt atóm tengist` on.
- [ ] **What each choice is answered with,** such as `í röð passar enginn dálkur.` and
      `Með tveimur eyðum hafa öll þrjú sömu neðri tölu og dálkurinn.`
- [ ] **The word** `eyða` for an empty place in the table, which is the book's.
- [ ] **What was found:** `Mynstrið endurtekur sig á sjö frumefna fresti.` and
      `Litíum, natríum og kalíum lentu saman: allt glansandi málmar sem leiða vel hita og rafmagn.`
- [ ] **The second page:**
      `Á eftir kalsíum koma tíu hliðarmálmar, sem við sleppum hér. Næstu frumefni sem menn þekktu árið 1869 voru arsen, selen og bróm.`
      and the question after it.
- [ ] **The three questions:** `Hvernig ætti frumefnið sem vantar þar að vera?`,
      `Hvar í töflunni á argon heima?` and `Hve margar rafeindir eru á ysta hvolfi kalíums?`, each
      with three answers.
- [ ] **What is said after each,** from `Dálkurinn segir til um vetnisatómin og röðin um massann.`
      to `Dálkarnir heita flokkar og raðirnar lotur.`

**Hand checks**

- [ ] On a small phone (an iPhone SE): the line under the first page's buttons is 22 px under the
      screen, and the predictions' button 9 to 57 px. The rest are on screen.
- [ ] On a phone held sideways: the predictions need a scroll to their button (153 to 197 px).
- [ ] With a screen reader: each cell reads its element, both numbers and what they are, and a
      column that agrees says `dálkurinn passar`.

### C75. Jónapúsl in Nafnakerfið (2026-12-25)

The levels give the rules for a name. In Jónapúsl the student first fits ions together until their
charges cancel, and then sees why some names need a Roman numeral and others a prefix. Claude
drafted every word.

**Rulings**

- [x] **It is the first card on the menu,** before Stig 1. A student who has not started meets it
      first; one who has done Stig 1 does not.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The ions are puzzle pieces:** a peg for each positive charge and a hole for each negative
      one. It is a picture of the bookkeeping and not of a crystal, which no page says.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The six compounds use flúoríð and not klóríð,** since your book gives álklóríð as a metal
      with a non-metal that is not an ionic compound.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The Roman numeral is taught on kopar's two oxides,** where it cannot be mistaken for a
      number of ions. With járn's two chlorides it is also the number of chloride ions.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **CO and CO₂ close it,** so a student meets the prefixes before the four rule pages of
      Stig 1.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The name and the menu card:** `Jónapúsl`, and
      `Raðaðu jónum saman þar til hleðslurnar jafnast út og sjáðu hvað nafnið þarf að segja.`
- [ ] **The words** `tappi` for a positive charge and `gat` for a negative one, in
      `Hér er tappi fyrir hverja jákvæða hleðslu og gat fyrir hverja neikvæða.`
- [ ] **The second page:** `Búðu til efnin sex` and
      `Veldu tvær jónir og finndu hve margar af hvorri þarf svo að allt passi. Hver tappi þarf eitt gat.`
- [ ] **The line under the pieces:** `1 tappi stendur út af.`, `4 göt eru opin.` and
      `Allt passar, en sama hlutfall fæst með færri jónum.`
- [ ] **What is learnt there:** `Hleðslurnar einar ráða hlutfalli jónanna.` and the two sentences
      after it, to `Fjöldann má alltaf reikna.`
- [ ] **The four questions:** `Hve margar klóríðjónir þarf á móti einni kalsíumjón?`,
      `Hvernig er formúla kalsíumnítrats skrifuð?`, `Hvað táknar rómverska talan í nafninu?` and
      `Hvað þarf nafnið þá að segja?`, each with three answers.
- [ ] **What is said before and after each,** from
      `Tveir tappar þurfa tvö göt. Þá jafnast hleðslurnar út og efnið er rafhlutlaust.` on.
- [ ] **The three ways of naming:** `Málmurinn myndar aðeins eina jón: nöfn jónanna duga.`,
      `Málmurinn myndar fleiri en eina jón: hleðslan stendur í sviga.` and
      `Tveir málmleysingjar: forskeyti telja atómin.`

**Hand checks**

- [ ] On a phone held sideways: three of the four predictions need a scroll to their button (up to
      182 px). Everything else is on screen on every phone size measured.
- [ ] With a screen reader: the picture says which ions lie there and how many charges are left
      over, and a counter at its limit is said to be off while keeping focus.

### C76. Tveir kvarðar and Stærri eða minni tala? in Einingagreining (2026-12-25)

The levels teach what to do with a conversion factor. In Tveir kvarðar the student first finds one
by measuring, and Stærri eða minni tala? asks for the size of an answer before any sum. Claude
drafted every word.

**Rulings**

- [x] **Tveir kvarðar is the first card on the menu,** before Stig 0. A student who has not started
      meets it first; one who has done a level does not.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The factor is found with tommur and cm,** 2,54, and not with a power of ten. Between cm and
      mm a student knows the answer beforehand; here it has to be found by measuring.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **It closes on °C and K,** where the difference is constant and no factor exists. Hitastig is
      the practice for that and stands later on the menu.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Stærri eða minni tala? stands between Stig 1 and Stig 2** and is counted, `N af 8 rétt`. It
      has no number of its own in the row of levels.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A first wrong answer is told which half to look at again:** the direction or the size. It
      is never told whether the number should grow.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The names and the menu cards:** `Tveir kvarðar`, `Hvaðan kemur umreikningsstuðull?`,
      `Stærri eða minni tala?` and `Hvaða svar getur staðist, áður en þú reiknar?`
- [ ] **The ruler page:** `Hvað er alltaf eins?`, the text that begins
      `Reglustikan er með tvo kvarða, cm ofan við og tommur neðan við.`, and the lines under the
      table, such as `Mældu tvo borða í viðbót.` and `Ekki sama talan fyrir alla borðana.`
- [ ] **What a factor is:** `eru því tvö nöfn á sömu lengd. Hlutfall þeirra heitir umreikningsstuðull`
- [ ] **The three questions:** `Sama vatn er nú mælt í dL. Hvernig verður talan?`,
      `Hvað verður um lengd borðans?` and `Hvað stendur á K-kvarðanum við`, each with three answers.
- [ ] **What is said after each,** from `Stærri eining gefur minni tölu.` to
      `Æfingin Hitastig er um þennan umreikning.`
- [ ] **The two rules of the practice:** `Hvor einingin er stærri?` and `Hversu miklu munar?`, with
      their answers, the reason above them and the example of the table below.
- [ ] **The verdicts:** `Á talan þá að stækka eða minnka?`,
      `Áttin er rétt en stærðin passar ekki.` and `svo talan breytist ekki.`
- [ ] **The eight measurements,** from `Egg er soðið í` to `að rúmmáli.`

**Hand checks**

- [ ] On a phone held sideways: the three predictions need a scroll to their button (up to 211 px),
      and so does the page of rules. Everything else is on screen on every phone size measured.
- [ ] With a screen reader: the ruler's picture says each strip's length on both scales, and the
      table reads out the sum chosen for each strip.

### C77. Jafna og mynd in Stilla efnajöfnur (2026-12-25)

A student can balance an equation by counting and still read 3 H₂ as six atoms in one piece. This
practice asks which picture of molecules fits an equation, and which equation fits a picture. Claude
drafted every word.

**Rulings**

- [x] **Its place, between Stig 1 and Stig 2.** Stig 1 draws the molecules under every equation and
      Stig 2 does not. It is counted, `N af 8 rétt`, and has no number of its own.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A molecule is drawn as Stig 1 draws it:** its atoms as dots with their symbols in one frame,
      not as a ball model. The practice says `rammi` for the frame.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The first page calls the two numbers** `Stóra talan og litla talan` before it names them
      `Stuðull` and `Lágstafur`.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A balanced but wrong equation is among the options,** such as `H₄O₄ → H₄O₂ + O₂`, whose
      substances do not exist. The verdict says that the coefficient was read as a subscript.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The name and the menu card:** `Jafna og mynd` and
      `Hvaða mynd af sameindum á við jöfnuna, og hvaða jafna á við myndina?`
- [ ] **The first page,** from `Efnajafna er stutt lýsing á sameindum.` to
      `eru þrjár sameindir og í hverri eru`, with the two rules `telur sameindir. Hver sameind á sinn ramma.`
      and `telur atóm í einni sameind.`
- [ ] **The three questions:** `Hvaða mynd sýnir`, `Hvaða mynd á við jöfnuna?` and
      `Hvaða jafna á við myndina?`
- [ ] **What a wrong picture is answered with:** `Allt sem er saman í ramma er ein sameind.`,
      `Atóm sem er eitt í ramma er stakt.`,
      `Stóra talan telur ramma, litla talan telur atóm í ramma.`,
      `Stuðull á við alla sameindina, ekki aðeins fyrsta frumefnið.`,
      `Berðu fjölda ramma saman við stuðlana.` and
      `Jafna nefnir aðeins það sem hvarfast og það sem myndast.`
- [ ] **What a wrong equation is answered with:**
      `Lágstafur telur atóm í einni sameind. Hann telur ekki sameindir.`,
      `Efnatákn án lágstafs er eitt stakt atóm.`, `Berðu stuðlana saman við fjölda ramma.` and
      `Jafnan sem þú valdir á við þessa mynd:`
- [ ] **What a right answer is answered with:**
      `Stuðullinn telur sameindirnar og lágstafurinn atómin í hverri.` and
      `Hver sameind á sinn ramma. Atómin eru jafn mörg beggja megin:`

**Hand checks**

- [ ] On a phone held sideways the first page needs a scroll to `Byrja` (174 px). Every item is on
      screen whole on every phone size measured, but for the item on ammonia and the one on methane
      held sideways, where the page moves to the question first.
- [ ] With a screen reader: a picture is read as its frames and atoms, such as
      `Mynd: 3 rammar, hver með 2 H.`, and says nothing of the formula.

### C78. Þrjár blöðrur, the opening of Takmarkandi hvarfefni (2026-12-25)

Stig 1 states the rule for what runs out and then asks for it. This opening lets a student predict
and try first, on three flasks with the same acid and more magnesium in each. Claude drafted every
word.

**Rulings**

- [x] **Its place, first on the menu.** Nothing in it is counted and it ends `Lokið`. It names
      `takmarkandi hvarfefni` and `umframmagni` before Stig 1 does.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The two numbers behind the flasks are chosen, not measured.** A strip of magnesium is 0,24 g
      and the acid 1,2 M, so 50 mL use up three strips and make 720 mL of gas. Neither is on screen.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The colour of the liquid is a sign, not the real look.** It is yellow while acid is left and
      blue once it is used up. In a real flask it is colourless both times.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The last page weighs before moles are taught here.** It says that `10 g` of hydrogen are
      `5,0 mól` and of oxygen `0,31 mól`, which Stig 3 then works with.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **In Ál og kopar the buttons for a coefficient no longer switch off at 1 and 9.** They only
      look off, so that a keyboard keeps its place. Nothing else changes there.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The name and the menu card:** `Þrjár blöðrur` and `Hvað ræður því hve mikið myndast?`
- [ ] **The first prediction:**
      `Jafnstórir bútar af magnesíum detta úr blöðrunum í saltsýru, 50 mL í hverri flösku.`,
      `Hvernig verða blöðrurnar?`, `B og C verða jafnstórar` and
      `Í A kláraðist magnesíumið. Í B og C kláraðist sýran, og þá hætti vetni að myndast`
- [ ] **The flask to set:** `Stærri blaðra en í C`, `Breyttu henni og fáðu stærri blöðru.`,
      `Flöskurnar eru eins.`, `Þín blaðra er jafnstór og í C.`, `Prófaðu fleiri stillingar.` and the labels
      `Bútar` and `Sýra (mL)`
- [ ] **What the flask shows:**
      `Þess vegna stækkar blaðran með meiri sýru en ekki með meira magnesíum.` and
      `Efnið sem klárast ræður því hve mikið myndast.`
- [ ] **The molecules:** `Hvort hvarfefnið klárast fyrst?`, `Bæði klárast samtímis` and
      `Fjöldinn einn ræður ekki, stuðlarnir í jöfnunni skipta líka máli.`
- [ ] **The table:** `Hvenær stöðvast hvarfið?`, `Láttu hvarfið gerast eins oft og hægt er.`,
      `Fjöldi skipta`, the rows `Í byrjun`, `Breyting` and `Í lokin`, `Ekki hægt:`,
      `Bæði hvarfefnin eru enn til.` and
      `Breytingin er alltaf stuðullinn margfaldaður með fjölda skipta.`
- [ ] **The grams:** `því sameindir súrefnis eru miklu þyngri.` and
      `Grömmin segja ekki til um hvað klárast. Til þess þarf mólin og stuðlana í jöfnunni.`

**Hand checks**

- [ ] On a phone held sideways the first prediction needs a scroll of about 210 px to its button and
      the other two about 80 px. On every other size measured each page's button is on screen.
- [ ] With a screen reader: a flask is read as what stands in it, such as
      `af vetni í blöðrunni. Eftir í flöskunni:`, and a row of molecules as how many there are now.

### C79. Reynsluformúlur: Kanna opens on a crucible (2026-12-25)

Kanna was one page on shares of mass and numbers of atoms, both given. Four pages now stand before
it, where magnesium is burnt and weighed and the formula comes from two weighings. Claude drafted
every word.

**Rulings**

- [x] **Its place, inside Kanna and not a card of its own.** The game had a Kanna already, and the
      page it held is now the fifth. Nothing is counted and it ends `Lokið`. The card on the menu
      reads as before and says nothing of the crucible.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **The weighings are invented.** The crucible with its lid is 31,482 g and the strip 0,243 g.
      The balance then shows 31,837, 31,875 and 31,885 g, and stands still from there. The masses
      of oxygen are worked out for pure MgO.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Two things a real run has are left out.** Magnesium also takes up a little nitrogen, and
      some powder leaves as smoke. Neither is on screen, only in the game's README.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **It is no lab of the course.** None of your worksheets burns magnesium in a crucible, so the
      card carries no `Tilraun`. The third year's Magnesíumtilraunin burns it in the open.
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The first prediction:** `Hún er hituð með loki á, og magnesíumið brennur að hvítu dufti.`,
      `Hvað sýnir vogin þegar deiglan er vigtuð aftur?`, `Meiri massa en áður` and
      `Hér verður myndefnið eftir í deiglunni.`
- [ ] **The heating:** `Er allt magnesíumið brunnið?`, `Hita aftur`, `Hætta að hita`,
      `Tóm deigla með loki`, `Massinn hækkaði við síðustu hitun. Er þá allt brunnið?` and
      `Massinn breytist ekki lengur þótt hitað sé aftur.`
- [ ] **The longer strip:** `Hve mikið súrefni bætist við?`, the column `Súrefni á hvert`,
      `Tvöfalt meira magnesíum tekur til sín tvöfalt meira súrefni.` and
      `Í hreinu efnasambandi eru massahlutföll frumefnanna alltaf þau sömu.`
- [ ] **The atoms:** `Af hvoru eru fleiri atóm í duftinu?`, `Jafn mörg af báðum`,
      `Þess vegna er magnesíum meira en helmingur massans þótt fjöldinn sé sá sami.` and
      `Það er eitt atóm á móti einu`

**Hand checks**

- [ ] On a phone held sideways the first prediction needs a scroll of about 165 px to its button and
      the other two about 80 and 50 px. On every other size measured each page's button is on
      screen.
- [ ] With a screen reader: each heating reads the new mass in one line, such as
      `Eftir 2. hitun sýnir vogin`, and the bar is read as its two shares.

### C80. Einingakeðjan: Flæðiritið and Getur svarið staðist? (2026-12-25)

Two sections beside the chains. Flæðiritið stands between Skilja and Æfa: a map of units and
substances where the student finds the route before any number. Getur svarið staðist? stands after
Beita: eight answers someone else worked out, each judged by its unit, its substance and its size.
Claude drafted every word.

**Rulings**

- [x] **The name Flæðiritið.** It was built as Leiðakortið, a new word, chosen because the student
      walks the route. Your book calls a chart of the steps in a calculation `flæðirit` (ch. 4).
      **Ruled 2026-12-25 (Siggi, decision card): the book's word. Renamed in PR 318.**
- [x] **One counted section in a game that counts nothing else.** The chains end `Lokið` as before.
      The practice ends `N af 8 rétt`, since a judgement of an answer can be right or wrong.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Petrol is taken as isooctane,** 0,692 g/mL, as your book does (ch. 5). A litre then gives
      2,13 kg of carbon dioxide. Petrol from a pump is heavier and is usually put at
      about 2,3 kg.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **A sentence in Skilja changed.** Its last box said the ratio from an equation holds only
      between moles. It now says moles or molecules, since the map shows both. Skilja's button is
      `Áfram` and leads to the map.
      **Accepted 2026-12-25 (Siggi, decision card).**
- [x] **Two of the eight answers hold.** Both look wrong at first. Of one the game says
      `Talan er risastór en það er fjöldi atóma líka.`
      **Accepted 2026-12-25 (Siggi, decision card).**

**Wording to read**

- [ ] **The two predictions:** `Hvað vegur koldíoxíðið sem myndast við brunann?` and
      `Hvað vegur áloxíðið sem verður til?`, with
      `Stuðlarnir segja að 4 mól af áli verði að 2 mólum af áloxíði. Þeir segja ekkert um grömm.`
- [ ] **The map:** `Hver reitur er stöð: eining af öðru hvoru efninu.`,
      `Strik milli stöðva er hlutfall sem breytir annarri í hina.`, `Það er stöð á milli.`,
      `Stuðlarnir í jöfnunni telja mól og eindir, hvorki grömm né millilítra.` and
      `Svona má byrja á hverju dæmi: finna leiðina fyrst og setja tölurnar inn á eftir.`
- [ ] **The four judgements:** `Einingin er röng`, `Efnið er rangt`, `Stærðin er röng` and
      `Svarið getur staðist`, under `Hvað á við um svarið?`
- [ ] **The page before them:** `Þrjár spurningar` and
      `Reiknivélin lætur ekki vita þegar deilt er þar sem átti að margfalda.`
- [ ] **After a first wrong try:** `Svarið er í þeirri einingu sem spurt var um.`,
      `Svarið er um efnið sem spurt var um.`, `Eitthvað bregst á undan stærðinni.` and
      `Eitt af atriðunum þremur bregst.`

**Hand checks**

- [ ] On a phone held sideways, and on the smallest phone, the page before the eight answers needs
      a short scroll to its button (24 and 76 px). On every other size measured it is on screen.
- [ ] With a screen reader: each station reads its unit and its substance, and each step reads one
      sentence that says which ratio was used or why none leads there.

### C81. Small repairs in every game: sideways phones, the keyboard and the title (2026-12-25)

One word changed its spelling and no other Icelandic changed. Nothing here needs a ruling.

- **Predictions on a phone held sideways.** `PredictionStep` has two columns there: the question
  and its picture left, the options and `Sjá hvað gerist` right. Afterwards what happened takes the
  wide column, and `Áfram` stands beside its end. Of 101 recorded predictions the button is now on
  screen when the question opens on 89, and was on 6. `Áfram` is on screen with the explanation on
  75, and was on 60. The rest need a scroll of at most 134 px, Rafeindabygging's súrefni the
  longest. On 15 the question's last line is 2 to 62 px under the screen when it opens.
  Lewis-formúlur's three were measured only afterwards: the button is on screen on two and 6 px
  under it on one, and `Áfram` is on screen on all three. A laptop and an upright phone keep their
  layout.
- **An explanation taller than the screen starts at its top,** on any phone. It used to stop where
  its verdict stood in the lower half.
- **A held Enter key gives one answer.** In 33 files of the games the key's repeats could check
  the same answer twice and spend the second try. They ask the shared `isEnterPress` now, and
  `ux-standard.test.ts` holds every game to it.
- **A hint that opens keeps the keyboard's place.** In Stig 2 and Stig 3 of Einingagreining the
  hint's button went when it was pressed and focus fell to the page. It goes to the hint now, as in
  the other games. One hint was opened on each level of every game, and no other level lost it.
- **The game's title is centred on a laptop.** It stood 49 px right of the middle, since only the
  link on its left took room. An upright phone keeps its bar.
- **`kristalnum` is spelled one way,** as the book does (4 to 0). It stood as `kristallinum` in
  Varmafræði spámaður, Leysnijafnvægi and Millisameindakraftar, whose Stig 3 also had
  `ískristallnum`.

**Hand checks**

- [ ] On a phone held sideways, a prediction with a tall picture (Rafeindabygging, Kanna): the
      question reads before the options, and nothing jumps when `Sjá hvað gerist` is pressed.
- [ ] On an iPhone held sideways, where the browser's bar takes more of the height than in the
      measurements.
- [ ] With a screen reader, Einingagreining Stig 2 and Stig 3: pressing `Vísbending` reads the hint.

### C82. The shaded drawings, and pictures on the introduction cards (2026-12-26)

Siggi, 2026-12-26: "Go with the shaded drawing and update all graphics in the games accordingly."
The style is written up in `docs/drawing-style.md`. It is applied game by game, one block here for
each round.

**What was read into the ruling**

- [ ] Things are shaded (glass, liquids, tools, metals, atoms, particles). Graphs, Lewis formulas,
      line formulas and tables keep the notation the book prints.
- [ ] Dark panels behind graphs and simulations are light now, so a page looks like one book.

**Hvarfhraði (`2-ar/kinetics`)**

- [ ] **Nærmynd's opening card** has three glasses on a line of time: 32 molecules of H₂O₂ at the
      start, 16 after 6,0 klst. and a question mark at 12,0, which becomes 8 once the student has
      said. Its caption is new:
      `Hver H₂O₂-sameind á myndinni stendur fyrir 1/32 af upphafsstyrknum. Vatnið og súrefnið sem myndast eru ekki teiknuð.`
- [ ] The scenes say `glas` where they said `flaska`, since they draw beakers.
- [ ] The scenes no longer leave a dashed outline where a molecule has reacted.
- [ ] The four graphs and simulations in Stig 1 and Stig 2 stand on a light ground.

**Every game that uses them**

- [ ] The balance, the volumetric flask, the glass of moving particles and the ball-and-stick
      molecules are shaded. Sizes, numbers and words are as they were.

**The other ten games with a Nærmynd (2026-12-26)**

Each opening card has a picture that stops at a question mark and opens on the outcome, and the
drawings of the whole game are shaded. The words under the pictures are Claude's drafts:

- [ ] **pH Títrun:** two conical flasks, `Í byrjun` and `Í jafngildispunkti`, with `pH ?` under the
      second. One OH⁻ is drawn larger than its amount, in a dashed ring, as in the scenes.
- [ ] **Stuðpúðasmíði:** the glass before and after the strong acid. Both pH values stand under them,
      since the question is about the ions.
- [ ] **Gaslögmál:** a cylinder with a weight on its piston, then two, and `?` for the volume. The
      weight says `lóð`.
- [ ] **Jafnvægisfastinn:** a closed flask of CO₂ and H₂, `Í byrjun`, and the same flask
      `Við jafnvægi`. Under them: `Ein ögn = 0,001 M.`
- [ ] **Sýrufastinn:** the acid, then the same molecules `þynnt tífalt`, with `? % klofnað`. Its
      caption: `Sömu 40 sameindirnar í báðum glösum. Í því seinna er tífalt meira vatn, meira en myndin sýnir. Vatnssameindir eru ekki sýndar.`
- [ ] **Leysnijafnvægi:** two solutions poured together, with `Botnfall?` under the third glass, and
      then `Ekkert botnfall`.
- [ ] **Útfellingarhvörf:** the same picture for PbI₂. The yellow solid is drawn from the start and
      the liquid is asked for: `PbI₂ á botninum`, `? í vökvanum`, `K⁺ og NO₃⁻ í vökvanum`. Kanna's
      glasses take the solids' own colours.
- [ ] **Lausnir:** `Matarsalt, NaCl` in grains, and `Uppleyst í vatni` between two electrodes with a
      lamp nobody has lit yet (`Ekki mælt enn`).
- [ ] **Millisameindakraftar:** Nærmynd's card has a pot of boiling water and `Ein bóla í nærmynd`,
      then `Heilar H₂O-sameindir`. Kanna's five cards and Leysni's six have pictures too, with
      `Suðumark ?`, `Samgilt tengi 100 %` beside `Vetnistengi ? %`, and `Saman`, which becomes
      `Leysist` or `Leysist ekki`.
- [ ] **Oxun og afoxun:** the zinc plate in blue copper sulfate, `Í byrjun / blá`, and the same glass
      `Hvarfinu lokið / ?`, which becomes `litlaus`.

**The other games (2026-12-26)**

The rest of the drawings are shaded and every prediction card has a picture. The words that came
with them, all drafts:

- [ ] **Lögmál Hess:** the systems are named `efnin í pokanum`, `saltið og vatnið` and
      `efnin sem hvarfast`, beside `Umhverfi: vatnið` and `Kerfi: efnahvarfið`. The cups say
      `100 g af vatni` and `200 g af vatni`.
- [ ] **Lewis-formúlur:** `Tengilengd`, `Tengið rofið`, `2 × 345 = 690`, and beside the carbonate ion
      `Mælingar sýna`, which opens on `öll þrjú tengin eins`.
- [ ] **VSEPR-rúmfræði:** `Á blaði` and `Sameindin sjálf`, `4 tengi` and `2 tengi og 2 stök pör`,
      `Slökkt á rafsviðinu` and `Kveikt á rafsviðinu`, `snýr sér` and `snýr sér ekki`. The angle
      drawing in Stig 2 says `Stök pör minnka hornið frá fullkominni röðun`.
      The field card's text names the two substances and leaves their formulas to the picture.
- [ ] **Rafeindabygging:** `Kjarni`, `Rafeind`, `Rafeind í 2p`, `1. rafeind` to `4. rafeind`,
      `Fyrsta jónunarorka`, `Önnur jónunarorka` and `Jónunarorka (kJ/mól)`. Where the electrons lie is
      a haze until the student has said.
- [ ] **Hliðrun jafnvægis:** all 30 systems are drawn as their molecules and ions, where they had
      emoji, so the atoms on each side can be counted. No new words.
- [ ] **Hraðatilraunin in Hvarfhraði:** the two mixtures over their crosses. Both questions lost the
      sentence that said how long the first line took, since the picture says it.
- [ ] **Sýrufastinn, Sýrur, basar og pH:** `Í hvoru glasi eru 25,0 mL af 0,10 M sýru.`,
      `Saltsýra, pH 1,00` and `? mL NaOH`.
      The first question on dilution ends `Hvað gerist með pH?`, one word shorter.
- [ ] **Lausnir, Stig 1 and Lausnatilraunin:** `10 fleiri eindir`,
      `Hver kúla stendur fyrir sama mólfjölda af saltinu.` and
      `Í henni er jafnmikið salt og áður, dreift um alla lausnina.`
- [ ] **For screen readers alone:** each picture has a sentence that says what it shows and what is
      asked, such as `Hitastigið er það sem spurt er um.` and `Rautt duft á úrgleri.`

**Changed beside the style**

- [ ] **Oxun og afoxun's galvanic cell showed electrons going through the salt bridge.** They now go
      up the anode, along the wire and down into the cathode.
- [x] Millisameindakraftar's force comparison in Stig 1 moved real CH₄, HCl and H₂O molecules where
      it had plain dots. The clarity review put still pictures in its place the same day (C84).

### C83. The new front page, chemistry pages and tiles (2026-12-26)

Siggi, 2026-12-26: "Review the overall design of the landing pages and tiles. Suggest changes that make
the pages and tiles more interesting and organized. Use graphics where you find it appropriate and
inviting. Stay away from flashy for flash's sake. Keep it "educational" while interesting for 15-18
year olds." The proposal, each page beside the one it replaces:
https://claude.ai/artifact/FNTJ79a4KSerwkf8vEyjuz. **Siggi chose "Build all of it" on 2026-12-26**
(PR #330), over only the pictures, and over chemistry first with Íslenskubraut later. What the pages
hold is in `docs/KVENNO-STRUCTURE.md` sections 5 and 6.

**What is gone with that choice, and can come back**

- [x] The tiles for tools that are not made yet: AI Efnafræðikennari, Reiknitæki, the interactive
      Lotukerfið, Efnahvörfur, Titrunarkúrfur, Sameindagerð and Litrófsgreining. Games
      cover four of them by now (Lotukerfið, Stilla efnajöfnur, pH Títrun, VSEPR-rúmfræði).
- [x] The tiles for Valgreinar and F-bekkir, which led to empty pages. The addresses still answer.
- [ ] The tile for the paused lab reports, now one line at the foot of years 2 and 3. It becomes a
      link again when the pause ends (`apps/landing/src/pages/GamesHub.tsx`).

**New Icelandic, drafted by Claude**

- [ ] Front page: `Hvað ætlar þú að æfa?`, `Leikir og tilraunir í efnafræði, orð og myndir í íslensku.`,
      `Allir leikir`, `Öll spjöld`, and a line for each year: `Atóm og tengi, mól og efnahvörf`,
      `Orka, hraði og bygging sameinda`, `Gas, jafnvægi, sýrur og basar`.
- [ ] Chemistry page: `Veldu ár, eða farðu beint í leik.`,
      `Efni fyrir valgreinar og F-bekki er í vinnslu.`
- [ ] Year pages: `Efnafræði, 1. ár`,
      `Leikirnir standa í sömu röð og efnið er kennt. Merkið Tilraun er á leikjum þar sem þú getur æft verklega tilraun fyrir tímann.`,
      the mark `Tilraun`, and `Tilraunaskýrslur: Yfirferð á skýrslum er í hléi.`
      (`í vinnslu` since 2027-01-02, Siggi, on the tool's own page too)
- [ ] Íslenskubraut's front page: `Lærðu orð og segðu frá`,
      `Veldu stig og spjald. Hlustaðu, segðu setningar og skrifaðu.`,
      `Fyrir kennara: Með hverju spjaldi fylgja blöð til að prenta: spjaldið sjálft, orðalisti, giskaleikur og ritunarverkefni.`,
      and what each card covers: `Gæludýr, villt dýr og húsdýr`, `Tegundir, bragð og undirbúningur`,
      `Á landi, sjó og í lofti`, `Útlit, starf og athafnir`,
      `Tegundir bygginga og hvað maður gerir þar`, `Tegundir, litir, efni og hvenær þau eru notuð`,
      `Hlutir, staðir, fög og fyrirmæli`.

**The line on each tile, 1. ár**

- [ ] **Einingagreining:** `Breyttu milli eininga með umreikningsstuðlum`
- [ ] **Lotukerfið:** `Byggðu atóm og finndu frumefnunum stað í töflunni`
- [ ] **Nafnakerfið:** `Settu saman jónir og gefðu efnasamböndum nöfn`
- [ ] **Stilla efnajöfnur:** `Hafðu jafnmörg atóm beggja vegna örvarinnar`
- [ ] **Mólhugtakið:** `Teldu atóm með því að vigta þau`
- [ ] **Reynsluformúlur:** `Finndu formúlu efnis út frá massa frumefnanna í því`
- [ ] **Takmarkandi hvarfefni:** `Hvort hvarfefnið klárast fyrst, og hvað myndast mikið?`
- [ ] **Útfellingarhvörf:** `Blandaðu lausnum og sjáðu hvenær botnfall myndast`
- [ ] **Lausnir:** `Búðu til lausn með réttum mólstyrk og þynntu hana`
- [ ] **Einingakeðjan:** `Finndu leiðina frá mælingu að svari`

**The line on each tile, 2. ár**

- [ ] **Lögmál Hess:** `Finndu vermisbreytingu efnahvarfs með því að leggja önnur saman`
- [ ] **Lífræn nafnagift:** `Lestu nafn sameindar úr byggingu hennar`
- [ ] **Hvarfhraði:** `Hvað ræður því hve hratt efnahvarf gengur?`
- [ ] **Rafeindabygging:** `Skammtatölur, svigrúm og rafeindaskipan`
- [ ] **Oxun og afoxun:** `Fylgdu rafeindunum frá einu efni til annars`
- [ ] **Lewis-formúlur:** `Teiknaðu sameindir og sýndu hvar gildisrafeindirnar eru`
- [ ] **VSEPR-rúmfræði:** `Spáðu fyrir um lögun sameinda og skoðaðu þær í þrívídd`
- [ ] **Millisameindakraftar:** `Hvað heldur sameindum saman í vökva og föstu efni?`

**The line on each tile, 3. ár**

- [ ] **Gaslögmál:** `Þrýstingur, rúmmál og hitastig gass, og hvernig þau tengjast`
- [ ] **Jafnvægisfastinn:** `Reiknaðu styrk efna við jafnvægi með Kc, Kp og ICE-töflum`
- [ ] **Jafnvægisstjóri:** `Raskaðu jafnvægi og spáðu fyrir um hvert það hliðrast`
- [ ] **Sýrufastinn:** `Hve stór hluti af veikri sýru klofnar í vatni?`
- [ ] **Stuðpúðasmíði:** `Blandaðu lausn sem heldur pH nærri óbreyttu`
- [ ] **pH Títrun:** `Finndu styrk sýru og lestu títrunarferilinn`
- [ ] **Leysnijafnvægi:** `Hvenær er lausn mettuð, og hvað fellur út fyrst?`
- [ ] **Varmafræði spámaður:** `Spáðu fyrir um hvaða efnahvörf eru sjálfgeng`

**To check after the deploy**

- [ ] The front page on a phone: the seven pictures from Íslenskubraut show, and a year's panel and a
      card open what they say.

### C84. The clarity review of all games (2026-12-26)

Siggi, 2026-12-26: "Does the text and images make sense? Are they self-explanatory? Is there room
for confusion or misunderstanding? Is the interface consistent so everything "means the same" in
each game?" He approved the plan the same day. The five questions and the table of what each word,
colour, icon and sign means are in `docs/game-ux-standard.md`. One block here per game.

**Which games are done:** Stilla efnajöfnur, Einingagreining, Lögmál Hess, Mólhugtakið, Lífræn
nafnagift, Hvarfhraði, Reynsluformúlur, Rafeindabygging, Oxun og afoxun,
Lewis-formúlur, VSEPR-rúmfræði, Millisameindakraftar, Einingakeðjan, Takmarkandi hvarfefni, Útfellingarhvörf, Lausnir, Lotukerfið, Nafnakerfið,
Gaslögmál, Jafnvægisfastinn, Jafnvægisstjóri, Sýrufastinn, Stuðpúðasmíði, pH Títrun, Leysnijafnvægi, Varmafræði spámaður. That is all 26.

**The same in every game**

- [x] **Jafnvægisstjóri's panel `Aðgengisval` is removed** (Siggi's answer on a decision card,
      2026-12-26: "Remove it"). No other game had one. The shared hook and the high-contrast styles
      behind it are used by nothing now, and stay until somebody clears them out.
- [ ] **Kanna is one thing: an amber card with 🔎, named `Kanna`.** It was an opening prediction in
      some games and a blue numbered section in others, with ten icons between them. Varmafræði's
      `Könnun` is `Kanna`. The coordinator thread gave the go-ahead on the recommendation; the look
      stands in one place (`MenuCard.tsx`), so say if it should be another.
- [ ] **Three icons are kept for three cards:** 🔎 Kanna, 🔬 Nærmynd, 🧪 Tilraun. Sections that had one
      of them have an icon of their own topic now.
- [ ] **Hvenær myndast botnfall? in Leysnijafnvægi is a Kanna card,** since the student finds the
      rule there. It was marked `Æfing`.
- [ ] **A box on an explanation page is one of three:** no colour for ordinary text, blue `Mundu` for
      the rule to take away, amber `Athugaðu` for an exception or a common mistake. The same go-ahead
      as Kanna's, and one place too (`InfoBox.tsx`). The games take it one by one.
- [ ] **A coefficient stands right before its formula** (`2H₂O`), as the book writes it. Some games
      had a space there, and Stilla efnajöfnur had both.
- [ ] **A result on a menu card is green only when all of it was right,** or `Lokið`. `4 af 6 rétt` is
      grey, and `0 af 6 rétt` has no tick. It was green with a tick, which reads as passed.
- [ ] **Starting over asks first, in every game** (2026-12-27): `Endurstilla`, then
      `Eyða framvindu?` with `Já, endurstilla` and `Hætta við`. In Year 1 four games opened the
      browser's own dialog, two cleared on one press, and Einingagreining, Reynsluformúlur,
      Útfellingarhvörf and Einingakeðjan offered no way. Their menus still have no progress line:
      each card says its own result.
- [ ] **Words that differed between games** (2026-12-27): `Ýttu á`, not `Smelltu á`;
      `matarsalt`, not `borðsalt`; `Haber-Bosch-ferlið`, the book's word, where five games had
      `Haber-ferlið` or `Haber-aðferðin`; and `H⁺-jónir` with a hyphen.
- [ ] **A slider is orange and its empty half light** (2026-12-27). Some were blue, the colour of an
      explanation, and the rest had a nearly black empty half, which read as the filled one.
- [ ] **A lab's or a practice's teaching page opened again** from `Skýring` leads back with `Áfram`
      where it said `Byrja`, in Lögmál Hess, Hvarfhraði and Rafeindabygging (2026-12-27).

**Stilla efnajöfnur (`1-ar/stilla-efnajofnur`)**, wording drafted by Claude

- [ ] **Over every equation:** `Stilltu efnajöfnuna með lægstu heilu tölunum.` In Stig 1
      `Stilltu efnajöfnuna með + og −. Notaðu lægstu heilu tölurnar sem ganga upp.`
- [ ] **When all can be divided:** `Atómin standast á, en stuðlarnir eru ekki í lægstu heilu tölum. Þú getur deilt þeim öllum með sömu tölu.`
- [ ] **When ones are the answer:** `Efnajafnan er stillt: hér nægir að allir stuðlar séu 1.`
- [ ] **The answer** is the equation, `Rétt jafna: 2H₂ + O₂ → 2H₂O`, where it was a list of numbers.
- [ ] **The key to the states:** `(s) fast efni · (l) vökvi · (g) gas · (aq) leyst í vatni`
- [ ] **Stig 1's teaching page.** `Við stillum jöfnu með stuðlum. Stuðull er talan fyrir framan efni og margfaldar öll atóm í því: í 2H₂O eru 4 H og 2 O.`
      Then the box `Mundu`: `Fjöldi atóma af hverju frumefni er sá sami beggja megin við örina. Þú mátt breyta stuðlunum en aldrei litlu tölunum: þær segja hvaða efni þetta er.`
      The example is three numbered steps, and the method ends
      `Í stuttri jöfnu, eins og jöfnu vatnsins, skiptir röðin litlu. Í lengri jöfnum sparar hún þér margar ferðir.`
- [ ] **Stig 3's card:** `Brunajöfnur og aðrar jöfnur sem þarf að stilla í fleiri skrefum. Notaðu lægstu heilu tölurnar sem ganga upp.`
- [ ] **Four hints** (`data/reactions.ts`): `O₂ hefur 2 súrefnisatóm, svo þú þarft 2 CaO til að stilla.`,
      `Teldu vetni: hægra megin er H bæði í LiOH og í H₂.`,
      `Byrjaðu á klór: í hverju AlCl₃ eru 3 Cl, en í hverju HCl er aðeins 1.` and
      `Teldu atómin beggja megin áður en þú breytir nokkrum stuðli.`
- [ ] **The common mistakes** now take their example from the equation on the screen:
      `Allir stuðlarnir eru enn 1. Stuðull margfaldar öll atóm í efninu sem hann stendur framan við: í 3CaO eru 3 Ca og 3 O.` and
      `O kemur fyrir í fleiri en einu efni sömu megin. Teldu atómin í þeim öllum, ekki bara í því sem þú ert að horfa á.`
- [ ] **Frá lýsingu til jöfnu:** `Veldu öll hvarfefnin og öll myndefnin, hvert í réttum ham.` A wrong
      pick says `þú valdir Mg í tvenns konar ham. Veldu þann ham sem lýsingin segir.`,
      `að minnsta kosti ein formúla á ekki við` or `þig vantar efni sem lýsingin nefnir`.
- [ ] **Jafna og mynd,** after the second wrong try: `Þú valdir …` or `Myndin sem þú valdir sýnir …`,
      with the reason the first try had.
- [ ] **Tegundir efnahvarfa:** `Mörg efnahvörf falla í fáeina flokka, og sum í fleiri en einn.`
- [ ] **Vetnistilraunin, a line under each picture** (`CAPTION` in `data/vetnisbekkur.ts`):
      `Glas A: magnesíum í saltsýru. Glas B: gas efst, vatn neðst.`,
      `Glas B er fullt af vetni. Droparnir á glerinu eru vatn.` and eight like them.
- [ ] **The atoms in a frame** stand with the one that holds the others in the middle: H O H, O C O,
      H O O H. They stood H H O, which reads as two bonded H.
- [ ] **Kanna:** `heilum sameindum` where it said `heilum einingum`.

**Einingagreining (`1-ar/dimensional-analysis`)**, wording drafted by Claude

- [ ] **Two items had two right answers.** L3-1 offered two routes that both give 0,005 kg, and L3-3
      two paths of the same length. Each has one now (`data/challenges.ts`).
- [ ] **The balance in Stig 1** went down on the side of the emptier glass. It is drawn anew: two
      glasses of water, the fuller one lower, with `Of lítið vatn í hægra glasinu`,
      `Of mikið vatn í hægra glasinu` or `Jafnvægi: sama rúmmál` under it. A step that the glass has no
      room for is grey.
- [ ] **Stig 1's sentences:** `Hve margir lítrar eru sama rúmmál og 1000 mL? Bættu vatni í hægra glasið.`,
      `Veldu tvö rúmmál í brotið, svo það verði jafnt og 1.`,
      `Rúmmálin þurfa að vera jafn stór og hvort í sinni einingu.`,
      `Brotið er jafnt og 1 en breytir engri einingu.`,
      `km er bæði í gildinu og í teljara stuðulsins, svo ekkert styttist út.` The last two challenges
      are called `Tveir stuðlar í keðju`, where they said `Keðjubreyting`.
- [ ] **Stig 2:** `Stuðlar í boði`, `Keðjan þín` and `Settu stuðlana hingað` name the two boxes. Under
      the units: `Eftir stendur: mg · g / kg`. The count `0 / 5` is gone, since no problem has five.
- [ ] **Stig 3's three kinds of problem** carry the name the first page gives them: `Hvaða stuðlar?`,
      `Finndu villuna`, `Stysta leiðin`. The note on figures is a sentence:
      `Svarið er skrifað með 4 markverðum stöfum en á að hafa 3.`
- [ ] **Stig 3's sentences** (`data/challenges.ts`): eight problems and three explanations reworded, for
      example `María sneri stuðlinum öfugt. Þá eru mL bæði í gildinu og í teljara stuðulsins og styttast ekki út.`
      A problem on portions names its two amounts (`Dagsskammtur`, `Í hverri töflu`), and the steps of
      a solution have no emoji.
- [ ] **Stig 0:** `Mæling segir tvennt: hvert gildið er og hversu nákvæmt það er. Fjöldi markverðra stafa sýnir nákvæmnina. Hér eru reglurnar. Á þær reynir aftur í Stigi 3.`
      Its three parts are `1. Telja`, `2. Námunda`, `3. Reikna`. Rule 4 shows what `staðalform` is
      (1,200 × 10³), and the `× 10` is grey until a power is written.
- [ ] **Mælitilraunin:** `Hvar er augað?` stands over the three places of the eye.
- [ ] **Hittni og nákvæmni:** the archers are 1, 2 and 3 instead of W, X and Y, asked with
      `Hvað sýna örvarnar?` and the key `Hver blár punktur er ör. Miðjan er rétta gildið.`
- [ ] **Hitastig:** `Kaldur vetrardagur í Síberíu` over 233,15 K, where it said that the scales meet, and
      `Kvarðarnir þrír hafa ekki sama núllpunkt, svo hér dugar ekki að margfalda með stuðli.`

**Lögmál Hess (`2-ar/hess-law`)**, wording drafted by Claude. The panel under Stig 1 is in C35.

- [ ] **Units and signs, everywhere:** ΔH of an equation as it is written is in kJ, and kJ/mól is for
      one mole of a substance. `ΔH°rxn` is `ΔH°`, as in the book. Útvermið is red and points down,
      innvermið blue and up.
- [ ] **Stig 1's teaching page,** `Leiðin skiptir ekki máli`. Two boxes: `Ástandsfall` (`Kolefni getur brunnið beint í CO₂. Það getur líka brunnið fyrst í CO og svo í CO₂. ΔH er það sama á báðum leiðum, af því að þær byrja og enda á sömu efnum. …`)
      and `Mundu` with the two rules and
      `ΔH í kJ á við jöfnuna eins og hún er skrifuð, með stuðlunum sem í henni standa.`
- [ ] **Stig 1's items** are named `Formerkið á ΔH`, `Jöfnu snúið við`, `Jafna margfölduð`,
      `Hvort tveggja í einu`, `Þrjú skref` (`data/challenges.ts`), with their sentences reworded. The
      common mistakes name the mistake, for example
      `Að halda formerkinu þegar jöfnunni er snúið við. Talan er sú sama en orkan fer í hina áttina.`
      (`MISCONCEPTIONS` in `Level1.tsx`).
- [ ] **Stig 2:** each equation has a number, and the drawing `ΔH skref fyrir skref` uses it. Its axis is
      `Heildar-ΔH (kJ)`, its first point `Byrjun`, and the key says `Útvermið: ΔH er neikvætt` and
      `Innvermið: ΔH er jákvætt`. The puzzles have new names and first sentences (`data/puzzles.ts`):
      `Finndu ΔH þegar …`. Puzzle 3 says
      `Héðan í frá sést samanlagða jafnan ekki fyrr en þú ýtir á Athuga. Leggðu jöfnurnar saman á blaði á meðan, eins og á prófi.`
- [ ] **Stig 3's teaching page,** `ΔH reiknað úr myndunarvermi`, says what °, f, Σ and n mean:
      `Hringurinn ° merkir staðalástand, 25 °C og 1 atm (einnar loftþyngdar þrýsting), og litla f stendur fyrir myndun (formation á ensku).`,
      `Σ merkir að leggja saman öll myndefnin (eða öll hvarfefnin) og n er stuðull efnisins í jöfnunni.`
      and why the formula holds:
      `Þess vegna má hugsa sér að hvarfefnin brotni fyrst niður í frumefni og að myndefnin myndist svo úr þeim.`
- [ ] **Stig 3's items and hints** are reworded (`Level3.tsx`), and the table's button is
      `Sýna töflu yfir myndunarvermi`. Lykilatriði says
      `Neikvætt ΔH°f: efnið er orkulægra en frumefnin sem það myndast úr.`, where it said that such a
      substance is stable.
- [ ] **Varmamælingar og tengjaorka, the teaching page:** three boxes in place of three colours. It says
      what the two calorimeters are: `Kaffibollavarmamælir er tveir frauðbollar með loki.` and
      `Sprengivarmamælir er lokað stálhylki í vatni, og efnið er brennt inni í hylkinu. Hylkið er kallað sprengja.`
      The bar under the metal says `vatnið í upphafi`, `málmurinn í upphafi` and `í lokin`. A solution
      names its source `Dæmið er úr kennslubókinni: kafli 5, …`.
- [ ] **The two labs:** `Lokahitinn er mælingin sem er lengst frá upphafshitanum.`,
      `q er varminn sem lausnin og bikarglasið taka til sín. Það er neikvætt ef þau kólna.`,
      `Varminn sem lausnin og glasið tóku til sín, q(heild), kom frá upplausninni.`,
      `Mínus þýðir að mælda talan er minni en sú viðurkennda, þegar formerki ΔH er sleppt.` Tvær leiðir
      names its reactions when they are weighed: `Hvarf 2, NaOH-lausn og saltsýra`.
- [ ] **Kanna's last line:** `Verði hvarfið við stöðugan þrýsting, til dæmis í opnu glasi, heitir þessi varmi vermibreyting, ΔH. Á henni hefst Stig 1.`
- [ ] **The menu:** `Lykilformúlur` in words, `Úr myndunarvermi: ΔH° = summa n·ΔH°f myndefna − summa n·ΔH°f hvarfefna, þar sem n er stuðull efnisins`
      (the old one left the coefficients out), and the paragraph under it.

**Mólhugtakið (`1-ar/molmassi`)**, wording drafted by Claude

- [ ] **A count of particles is written in two fields,** the digits and the power of ten, as in
      Einingagreining. Under them: `Töluna 2,5 × 10²⁰ skrifar þú svona: 2,5 í fyrri reitinn og 20 í þann seinni.`
      It was one field and `2,5e20`.
- [ ] **Three worked lines in Stig 3 and one in ten in Stig 2 were off in the last figure** when worked
      out from the numbers they print. They all add up now, and a test holds them to it.
- [ ] **How close an answer must be** stands at every field: `Vikmörk: ±1 g/mól` in Stig 1, `Vikmörk: ±5 %`
      in Stig 2 and 3, which said nothing.
- [ ] **The menu:** `Lærðu um mólmassa, mól og tölu Avogadros`, and under `Af hverju mólmassi?`:
      `Efnajafna segir hve margar sameindir hvarfast hver við aðra, en á tilraunastofunni eru efni vigtuð í grömmum. …`
- [ ] **Stig 1's teaching pages** show the steps by name (`Skref 1: Teldu atómin`, `Skref 2: Flettu upp atómmassa`,
      `Skref 3: Margfaldaðu og leggðu saman`). `Mundu`: `Mólmassi efnis er atómmassar allra atómanna í formúlunni, lagðir saman.`
      Then: `Kolefni er til dæmis 12,01: eitt atóm vegur 12,01 amu (atómmassaeiningar) og eitt mól af kolefnisatómum vegur 12,01 g.`
- [ ] **A hydrate:** `Punkturinn merkir að vatnssameindir (kristalvatn) fylgja saltinu.`
- [ ] **Stig 2's teaching page** has three relationships, and the card beside each question the same
      three as factors, with `Hverjum stuðli má snúa við: einingin sem á að hverfa fer í nefnara.` `Athugaðu`:
      `Síðasta sambandið gildir aðeins um gas, og aðeins við STP. Það eru staðalaðstæður: 0 °C og 1 atm þrýstingur. …`
- [ ] **Stig 3:** `Skrifaðu aðeins lokasvarið.` under each question. The steps are named for what is done
      (`Skref 2: Breyttu grömmum í mól`), and the tags say the way: `Úr massa í sameindir`.
- [ ] **The periodic table:** the search works in the table and not only in the list, the elements of the
      compound asked about have a dark ring (`Dökkur rammi er um frumefnin í H₂O.`), and the foot says
      `Talan undir tákninu er atómmassinn: massi eins atóms í amu og eins móls í g. Hér eru 42 frumefni af 118.`
      Chlorine's rounded mass is 35,5 and not 35. Stig 2 has the table too.
- [ ] **Kanna:** moles below one are given to three figures (`0,157 mól` of copper), since `0,16 mól` did
      not agree with the count of atoms beside it.
- [ ] **Einingagreining Stig 3, in the same change:** the length of a path is counted in `stuðlar` everywhere
      (`Veldu leiðina með fæstum stuðlum.`, `Teldu stuðlana í hverri leið.`, `2 stuðlar`). The questions
      said `stuðla` and the verdicts `skref`.

**Lífræn nafnagift (`2-ar/organic-nomenclature`)**, wording drafted by Claude

- [ ] **Double and triple bonds can be told apart.** At the size Stig 2 uses, the two sticks of a double
      bond touched and read as three lines, and the light on a single bond made it look like two.
      Every ball-and-stick picture in the games is drawn with the corrected sticks.
- [ ] **Bonds are named with one set of words,** `eintengi`, `tvítengi`, `þrítengi`, where the legends said
      `ein`, `tví`, `þrí`, and a place is `á kolefni 2`, where it was `á stað 2`.
- [ ] **Stig 1, the first page:** `Lífræn efni eru efni úr kolefni, oftast með vetni, og nafn þeirra segir til um bygginguna.`
- [ ] **Stig 1, the endings:** `Öll tengin í keðjunni eru eintengi. Efnið er alkan.`,
      `Eitt tengið í keðjunni er tvítengi. Efnið er alken.` and the same for `alkýn`. Then
      `Alkan er mettað efni: kolefnin bera eins mörg vetnisatóm og þau geta. Alken og alkýn eru ómettuð.`
      Two answers in the quiz that belong to Stig 3 (`própanal`, `etanal`) are `bútýn` and `própen`, and the
      two questions about an ending have three options.
- [ ] **Stig 1, Sameindasmiður:** `Ýttu á strikið milli tveggja kolefna til að breyta tenginu. Græni plúsinn yfir kolefni hengir metýlhóp á það: hliðarhóp með einu kolefni, CH₃. Vetnisatómin á keðjunni eru ekki teiknuð.`
      The formula always shows; the box `Sýna formúlu` is gone.
- [ ] **Stig 2's rules:** `Nafnið er forskeyti (fjöldi kolefna í lengstu keðjunni) og viðskeyti (tegund tengja)`,
      `Tvítengi eða þrítengi í keðju með fjórum kolefnum eða fleiri fær tölu á undan viðskeytinu`, with the
      reason: `Í svo langri keðju getur tvítengið verið á fleiri en einum stað, og talan segir á hvaða kolefni það byrjar.`
- [ ] **Stig 2's two ways to answer:** `Setja nafnið saman úr hlutum` and `Skrifa nafnið í staðinn`, where it
      said `Skipta í draga-ham` and `Skipta í skrifa-ham`. A branched molecule says
      `Hér þarf að skrifa nafnið, því sameindin er með hliðarhóp.` Beside every formula:
      `Vetnisatómin eru ekki teiknuð.`
- [ ] **Stig 3's cards show how the atoms are bonded,** each example drawn with its bonds and the group in
      green. The page opens with
      `Virknihópur er hópur atóma sem ræður mestu um hvernig sameindin hvarfast. Nafnið er kolefniskeðjan og viðskeyti hópsins: metan með OH-hópi heitir metanól. Kolefni hópsins telst með í keðjunni: CH₃CHO hefur tvö kolefni og heitir etanal. Í formúlu standa atómin í einni línu, og myndin sýnir hvernig þau tengjast.`
      The descriptions are reworded (`Level3.tsx`), for example
      `C=O á enda keðju, með vetni á sama kolefni. C=O heitir karbónýlhópur og er líka í hópunum hér á eftir.`
      and the ester:
      `Fremst í nafninu stendur hópurinn úr alkóhólinu. Hann er tengdur við súrefnið, lengst til hægri á myndinni: metýl. Svo kemur nafn sýrunnar, með -at í stað -sýra: etansýra verður etanat.`
- [ ] **A bond in a formula is a dash** (`–OH`, `C–CO–C`) and a hyphen marks a part of a name (`-ól`). The
      ketone's option is `Ketón (C–CO–C)`, since aldehyde and acid have C=O too.
- [ ] **Stig 3's questions** ask `Hvaða virknihópur er í þessari sameind?` and `Hvað heitir þessi sameind?`
      over the formula, and names are in ordinary letters, where they were in capitals. The table of
      groups names each family.
- [ ] **Byggja sameindir:** a long chain stands in one row on a laptop. The last line of its first page is
      `Þú mátt byggja keðjuna frá hvorum enda sem er. Tvítengi milli C4 og C5 byrjar á kolefni 2, talið frá hinum endanum, svo að sameindin er líka hex-2-en.`
- [ ] **Karboxýlsýrur og esterar:** the first page says what `aðalhópur` is, and `kolefni er komið í stað vetnisins`
      stands where it said `alkýlhópur er kominn`, a word nothing explained.

**Hvarfhraði (`2-ar/kinetics`)**, wording drafted by Claude

- [ ] **Stig 1's teaching page** has two boxes. `Meðalhraði` says what the signs mean and
      `Mínusinn gerir hraðann jákvæðan. Svona er jafnan þegar stuðlarnir í efnajöfnunni eru 1.`
      `Hraðalögmál` says `Veldisvísarnir m og n heita stig efnahvarfsins og segja hve mikil áhrif styrkur hvors efnis hefur á hraðann.`
      Then the table `Hvað breytir hraðanum?`, where a higher concentration raises the rate `oftast`,
      since at order zero it does not.
- [ ] **A catalyst** `opnar aðra leið að myndefnunum`, where Stig 1 said `annan hvarfgang`, a word that Stig 3
      explains.
- [ ] **The pictures under Stig 1's questions:** `Kannaðu sjálf/ur`,
      `Dragðu sleðana og sjáðu hvað breytist á myndunum. Hér er ekkert metið.`,
      `% sameinda hafa næga orku (E ≥ Ea)`, `Árekstrar á sekúndu` and
      `Með hvatanum er hvarfið um 970 sinnum hraðara við 350 K.` A switch that moved a dot along the
      catalyst's curve is gone, and so is a second percentage that disagreed with the first.
- [ ] **Stig 2's teaching page** says what an `upphafshraði` is and how to find an order in three steps, with one
      table: when a concentration doubles or triples, the rate is `óbreyttur`, × 2 or × 3, × 4 or × 9.
      The tables and the rows name the substances of the equation (`Stig í [NO]:`), where every item
      said A and B.
- [ ] **Stig 3's teaching page** explains a fast equilibrium before a slow step in three numbered lines, and
      what K is. The steps are marked `(hægt)` and `(hratt)` and only the slow one stands out. One item no
      longer prints its own answer beside the question.
- [ ] **Heildað hraðalögmál:** two boxes `Táknin`, `tíðnistuðull` for A in the Arrhenius equation (the
      glossary's word), `Eining k við 2. stig er ýmist skrifuð L/(mól·s) eða M⁻¹s⁻¹. Þetta er sama einingin, því að M er mól/L.`,
      and the item `Hve langur tími líður þar til 80,0 % sýnisins hafa brotnað niður?`
- [ ] **Nærmynd:** the glasses are `Fyrsta stig: H₂O₂` and `Núllta stig: efnið A`, with
      `Efnið A er ekki til: það er ímyndað, til samanburðar.`
- [ ] **Hraðatilraunin:** `Hvarfið er S₂O₃²⁻ + H⁺ → S + HSO₃⁻. Brennisteinninn, S, gerir lausnina skýjaða svo að krossinn hverfur. Því hraðar sem hvarfið gengur, því styttri er tíminn t og því hærra 1/t.`
      and `Hér stendur 1/t fyrir hraðann, því að það hækkar í réttu hlutfalli við hann.`
- [ ] **The graph of concentration against time** moved from under Stig 2's puzzles to Heildað hraðalögmál, where
      half-life is taught (ruled by Siggi on 2026-12-26, "Move it"). It stands beside the page's sliders
      under `Kannaðu sjálf/ur: helmingunartíminn`:
      `Ferlarnir þrír hafa sama upphafsstyrk og sömu tölu fyrir k, en hver sitt stig. Veldu stig og dragðu svo sleðana. Við hvaða stig breytist helmingunartíminn ekki þótt upphafsstyrkurinn breytist?`,
      `Punktarnir á feita ferlinum sýna hvenær helmingur og fjórðungur er eftir.` and one sentence for each
      order: `Styrkurinn lækkar jafnt og þétt, því að hraðinn er alltaf sá sami.`,
      `Hraðinn lækkar í réttu hlutfalli við styrkinn, svo ferillinn verður æ flatari.`,
      `Hraðinn lækkar enn hraðar en styrkurinn, svo síðustu leifarnar eru lengi að klárast.`

**Reynsluformúlur (`1-ar/reynsluformulur`)**, wording drafted by Claude

- [ ] **What a reynsluformúla is** was said nowhere. It now stands on the menu, on Kanna's page about the
      atoms and first in Skilja: `Reynsluformúla sýnir hlutfall atómanna í efni með lægstu heilu tölum.`
      Beita opens on `Sameindaformúla sýnir hve mörg atóm eru í hverri sameind. Hún er reynsluformúlan margfölduð með heilli tölu, n.`
      with a worked example, and the box `Af hverju reynsluformúlur?` on the menu is new.
- [ ] **`dálkur` where the game said `súla`:** `dálkur 1 af 3: Mól`, `Dálkurinn Mól er réttur.` The other
      games and the book write `dálkur` for a column of a table and `súla` for a bar.
- [ ] **Skilja's first column is `Massi`,** since it holds grams; it was headed `Prósenta`. The arithmetic
      of each column stands under its line, and the box after the last one says which number to
      multiply by: `1,50 × 2 = 3, 1,33 × 3 ≈ 4 og 1,25 × 4 = 5`.
- [ ] **Æfa:** headings over the numbers and the fields, the molar masses the column divides by
      (`Mólmassar í g/mól: H 1,008, O 15,999`), `Vikmörk: ±2 %`,
      `Fyrst er farið öfuga leið, frá formúlu að prósentum.` and `Talan 1 er ekki skrifuð í formúlu.`
- [ ] **The sentences about the compounds,** in Kanna and under Æfa's answers. Some spoke of the method
      before it was taught, of an older version of the game or of the hardest problem.
- [ ] **Brunaefnagreining** says how the grams follow: `Í hverjum 44,01 g af CO₂ eru 12,01 g af C.` and
      `Í hverjum 18,02 g af H₂O eru 2,02 g af H, því að vetnisatómin eru tvö.` The worked answer is in
      numbered steps, and each line now follows from the numbers printed above it.
- [ ] **Kanna's first page** says `Deigla er postulínsskál með loki. Bútur af magnesíumborða er hitaður í henni …` The
      lid is drawn lying beside the crucible, and the magnesium as a strip.

**Rafeindabygging (`2-ar/rafeindabygging`)**, wording drafted by Claude

- [ ] **Stig 1 opens on what an orbital is,** with a drawing of one s orbital and three p. Before, the
      names of the four numbers stood alone.
      `Rafeindir atóms raðast í hvolf, og hvert hvolf skiptist í undirhvolf. Í hverju undirhvolfi er eitt eða fleiri svigrúm: svæði í atóminu þar sem líklegast er að finna rafeind. Hvolf eru oft teiknuð sem hringir, en rafeindir ganga ekki eftir hringjum.`
      Under the drawing: `s-svigrúm: kúla, eitt í undirhvolfi`, `p-svigrúm: eins og lóð, þrjú í undirhvolfi`,
      `Þriðja p-svigrúmið snýr beint að þér.`
- [ ] **The four numbers** (`QuantumPages.tsx`):
      `Hver rafeind hefur fjórar skammtatölur. Saman segja þær hvar í atóminu hún á heima, eins og heimilisfang.`
      Each says what it tells and which values it takes, for example
      `Spunaskammtatalan segir hver spuni rafeindarinnar er. Rafeind hegðar sér eins og agnarsmár segull, og spuninn segir hvort hann vísar upp eða niður.`
- [ ] **Stig 1's questions** end `Merktu við þær allar.`, and their explanations are reworded
      (`data/quantum-numbers.ts`). The number l is in italic everywhere.
- [ ] **Stig 2's teaching page** has a ladder of the subshells, 1s to 5s, with
      `Hver kassi er eitt svigrúm. Bilin eru ekki í réttum hlutföllum.` and the reason for 4s:
      `4s fyllist á undan 3d, þótt 4s sé í fjórða hvolfi og 3d í því þriðja. Fjórða hvolf nær lengra út, en rafeind í 4s er samt oftar alveg upp við kjarnann en rafeind í 3d. Kjarninn togar því meira í hana og orka hennar er lægri.`
- [ ] **Stig 3 and Gildisrafeindir og jónir** say what a valence electron is where the word first stands:
      `Gildisrafeindir eru þær rafeindir sem mynda tengi við önnur atóm. Í aðalflokkunum (1, 2 og 13 til 18) eru það rafeindirnar í ysta hvolfinu, því sem hefur hæsta n.`
      A transition metal's d electrons count too: `Hjá hliðarmálmum (flokkar 3 til 12) teljast d-rafeindirnar þó með: kóbalt, [Ar] 4s² 3d⁷, hefur níu.`
      Stig 3 counted them and this page did not say so.
- [ ] **Ions:** `Þær fara úr ysta hvolfinu, p-rafeindirnar fyrst og svo s.` with kalíum and gallíum as
      examples. The examples in all four sections are elements the section never asks about.
- [ ] **Lewis symbols:** `Punktarnir dreifast fyrst á hliðarnar fjórar og parast svo.` and
      `Í leiknum Lewis-formúlur sérðu hvernig þær mynda tengi og stök rafeindapör.`
- [ ] **Kanna's last line:** `Stóru stökkin sýna hvolfin. Litlu dýfurnar, við bór og súrefni, sýna undirhvolfin og hvenær rafeindir parast í svigrúmi.`
- [ ] **The menu:** `Lærðu hvar rafeindir atóms eru: skammtatölur, svigrúm og rafeindaskipan.`, the card
      `Skammtatölurnar fjórar`, and under `Af hverju rafeindabygging?`:
      `Rafeindaskipanin ræður því hvernig frumefni tengjast. Hún skýrir hvers vegna natríum er hvarfgjarnt en argon ekki, og hvernig lotukerfið er í laginu.`

**Oxun og afoxun (`2-ar/redox-reactions`)**, wording drafted by Claude

- [x] **Stig 2's two panels stand in Kerspenna now** (Siggi, 2026-12-26, "Yes, in all three"). Under Stig 2's questions
      stood a tool that balances half-reactions in acid (`Stilling hálfhvarfa`) and a running
      `Galvaníker`. The questions use neither, and Kerspenna, which asks about both, showed no cell. The
      cell is now Kerspenna's first page and the tool a worked example on its third.
- [ ] **Oxun is orange and afoxun blue in every box.** Stig 2 had oxun blue in one box and red in the next.
- [ ] **The six rules** in Stig 1 and on the menu: `Hreint frumefni hefur oxunartöluna 0`,
      `Oxunartala einatóma jónar er jöfn hleðslu hennar`, `Vetni er yfirleitt +1`, `Súrefni er yfirleitt −2`,
      `Halógenar eru yfirleitt −1`, `Summan er 0, eða hleðsla jónarinnar`, each with its exceptions and an example, and under
      the second: `Í efnasamböndum eru málmar í flokki 1 alltaf +1 og málmar í flokki 2 alltaf +2.`
- [ ] **What an oxidation number is:** `Oxunartala frumefnis í efnasambandi er hleðslan sem atóm þess hefðu ef efnasambandið væri jónískt. Formerki oxunartölu stendur á undan tölunni, t.d. +2, en formerki hleðslu á eftir, t.d. Ca²⁺.`
- [ ] **Stig 2 asks** `Hvaða frumefni oxast?`, `Hvaða frumefni afoxast?`, `Hvaða efni er oxarinn?` and
      `Hvaða efni er afoxarinn?`, since its answers are elements in the first two and substances in the
      others. The reasons read `Oxunartala Na hækkar úr 0 í +1: Na tapar rafeindum og oxast.`
- [ ] **Stig 3's teaching page** works Al and Cu²⁺ through all four steps:
      `Oxunin gefur 3 rafeindir en afoxunin þarfnast 2 rafeinda. Minnsta sameiginlega margfeldi talnanna 3 og 2 er 6.`
- [ ] **Kerspenna, page 1, `Hvað er galvaníker?`:** `Í galvaníkeri er redox-hvarfi skipt á tvö hálfker, svo að rafeindirnar þurfa að fara eftir vír. Þannig breytist efnaorka í raforku.`,
      `Um saltbrúna fara neikvæðar jónir að anóðunni og jákvæðar að katóðunni, svo að lausnirnar haldast óhlaðnar.`,
      the three steps `Við anóðuna oxast Zn`, `Rafeindirnar fara eftir vírnum`, `Við katóðuna afoxast Cu²⁺`, and
      `Þess vegna er anóðan merkt (−).`
- [ ] **Page 2, `Staðalkerspenna`:** what ° means (`styrkur lausna er 1 M, þrýstingur 1 bar og hitinn 25 °C`), and
      `Sé sama hvarf skrifað í hina áttina skiptast anóðan og katóðan á, svo E°ker verður neikvæð: í þá átt er hvarfið ekki sjálfgengt.`
      ΔG° is `breyting á frjálsri orku`: `Hún segir hve mikilli vinnu hvarfið getur skilað í mesta lagi, hér sem raforku`.
- [ ] **Page 3, `Hálfhvörf í súrri lausn`:** four steps on NO₃⁻ → NO, for example
      `Hleðslan er 3+ vinstra megin (1− og 4+) en 0 hægra megin. Þrjár rafeindir bætast við vinstra megin.`
- [ ] **Nærmynd:** `Þess vegna er henni sleppt í neðri jöfnunni, nettójónajöfnunni.` and the menu card's
      `blái liturinn dofnar en súlfatjónirnar breytast ekki.`
- [ ] **The menu:** `Rafeindir flytjast á milli efna: hvað tapar þeim, hvað öðlast þær og hvernig er jafnan stillt?`

**Lewis-formúlur (`2-ar/lewis-structures`)**, wording drafted by Claude

- [ ] **Stig 1 opens on a drawn Lewis formula,** F₂, with what a line and two dots stand for:
      `Tengi (rafeindapar sem atómin deila)` and `Stakt rafeindapar`. The page had none.
      `Áttureglan: flest atóm mynda tengi þannig að þau hafi 8 rafeindir í ysta hvolfi. Hvort F-atóm á myndinni hefur 2 í tenginu og 6 í stökum pörum. Vetni er undantekning: ysta hvolf þess er fullt með 2 rafeindum.`
- [ ] **How electrons are summed,** in words and on two ions the level never asks about:
      `Neikvæð jón hefur fengið rafeindir, svo einni er bætt við fyrir hverja neikvæða hleðslu. Jákvæð jón hefur misst rafeindir, svo ein er dregin frá fyrir hverja jákvæða hleðslu.`,
      `NO₃⁻: 5 + 3 × 6 + 1 = 24 gildisrafeindir`. The hints and explanations of all eight questions are reworded
      to match (`data/level1.ts`). An atom no longer "wants" electrons.
- [ ] **Formal charge is written in words:** `Formleg hleðsla = gildisrafeindir − (óbundnar + ½ × bundnar)`, with
      `Óbundnar rafeindir eru í stökum pörum atómsins. Bundnar rafeindir eru í tengjum þess, og helmingur þeirra telst með hvoru atómi.`
      It stood as `FC = V − (L + ½B)`, letters from English that no other page uses.
- [ ] **Atoms that share a symbol are numbered on the board** in grey, `nr. 1`, `nr. 2`, and the steppers and the
      solution call them the same (`Milli O og H nr. 1 á að vera eintengi.`). They were called H₁ and
      H₂, which read as formulas.
- [ ] **Under the board in Stig 2:** `Skrefin að Lewis-formúlu`, five steps in the book's order. It was a list of
      facts. Above it: `Ýttu á strikin til að velja ein-, tví- eða þrítengi.`
- [ ] **The walkthrough of PCl₃** keeps the total as `?` until step 1 is right, says why P is the central atom
      (`P vantar 3 (8 − 5) en Cl vantar aðeins 1 (8 − 7), svo P er miðatómið.`), and ends on
      `Rafeindir í kringum hvert atóm:` with `2 í tengi + 6 í stökum pörum = 8`.
- [ ] **The three-dimensional view** is behind the button `Lögun í þrívídd` (it was `3D lögun`), and says
      `Lewis-formúlan segir ekki til um lögunina. Hér sést hún, en ekki stöku pörin.`
- [ ] **Stig 3 says `vokmynd` where it means one,** not `formúla`: `2 vokmyndir`, `3 vokmyndir`. The numbers
      beside each drawing are named in words: `Gildisrafeindir: 6`, `Óbundnar: 4`, `Bundnar: 4`.
- [ ] **When a formula is right by the octet but not the best,** the board says
      `CO₂ á sér betri formúlu. Prófaðu að dreifa tengjunum öðruvísi. Stig 3 skýrir hvers vegna ein formúla er betri en önnur.`
- [ ] **Besta formúlan, guideline 4** says what `rafneikvæðara` is:
      `því sem dregur rafeindir fastar að sér. O er rafneikvæðara en N, og N er rafneikvæðara en C og S.`
- [ ] **Kanna** says what an angström is before it uses one: `1 Å er 10⁻¹⁰ m.`
- [ ] **The menu:** `Lewis-formúla sýnir tengin í sameind og rafeindirnar sem taka ekki þátt í þeim`, and a new text under
      `Af hverju Lewis-formúlur?` that ends on `hvernig lyf binst við prótein`.

**VSEPR-rúmfræði (`2-ar/vsepr-geometry`)**, wording drafted by Claude

- [x] **Three panels became one in Stig 1, and two went from Stig 2** (Siggi, 2026-12-26, "Yes, in all three"). Stig 1's page had
      three pictures of the same thing under tabs (`Fráhrinding`, `Lögunarbreyting`, `Tengihorn`), and Stig 2 had
      two more beside the question. Now there is one drawing on each screen. It has the lone pairs and the angles
      on it, `Spila` shows the regions push each other into place, and `Lögun í þrívídd` turns the molecule.
      Stig 3 now opens on a page that explains what it asks about; it opened on the first question.
- [ ] **Stig 1's page** says what is counted before it shows a shape:
      `Rafeindapörin umhverfis miðatómið hrinda hvert öðru frá sér og verða eins langt hvert frá öðru og hægt er.`,
      `Hvert tengi er eitt tengisvæði, hvort sem það er eintengi, tvítengi eða þrítengi. Hvert stakt par er líka eitt svæði.`,
      and under `Mundu`: `Rafeindalögun segir hvernig öll svæðin raðast. Sameindarlögun segir aðeins hvar atómin eru.`
      Each of the eight shapes has a line on why it looks as it does (`data/shapes.ts`).
- [ ] **Under the drawing:** `Ýttu á Spila og sjáðu svæðin hrinda hvert öðru frá sér.`,
      `Stöku pörin taka meira rými og þrýsta tengjunum saman.`,
      `Nú eru svæðin eins langt hvert frá öðru og þau komast.` The key names the signs: `vísar að þér`,
      `vísar frá þér`, `stakt par á miðatóminu`.
- [ ] **Stig 1's eight questions** have a picture that fits: the Lewis formula before the answer, the shape after
      it. Every reason is reworded (`data/stig1.ts`). The note `Algeng villa:` now names a slip:
      `að telja aðeins tengin. Hvert stakt par á miðatóminu er líka eitt svæði.`
- [ ] **Stig 2 shows the Lewis formula while the regions are counted,** with
      `Lewis-formúla. Hún sýnir tengi og stök pör, en ekki lögunina.` The angle's verdict says why:
      `Fjögur svæði gefa 109,5°, en stöku pörin tvö þrýsta tengjunum saman.` The ten example explanations are reworded in full sentences (`data/molecules.ts`). The card says which molecule it is (`Sameind 1 af 10.`), and where the box is skipped the example stands under a question: `Af hverju er sameindarlögun H₂O beygð?`
- [ ] **Stig 3's page, Svigrúmablöndun:** `Svigrúm er svæðið í atómi þar sem líklegast er að finna rafeind.`, `Það er skýrt með svigrúmablöndun: svigrúmin blandast og úr þeim verða jafnmörg blendingssvigrúm, eitt fyrir hvert svæði rafeindaþéttleika.`
      with a drawing for 2 to 6 regions. Under it: `Hvert blátt p-svigrúm hefur tvo flipa, en hver fjólublár flipi er eitt blendingssvigrúm.` With 5 or 6 regions: `s- og p-svigrúmin eru aðeins fjögur, svo hér þarf líka d-svigrúm. Það á aðeins við um atóm í 3. lotu eða neðar.` Under `Athugaðu`: `Nafnið segir hvaða svigrúm blönduðust. Í sp² eru það eitt s-svigrúm og tvö p-svigrúm. Talan uppi er fjöldi svigrúma, ekki rafeinda.`
- [ ] **Stig 3's page, σ-tengi og π-tengi:** `Línan milli kjarnanna heitir tengiás.`,
      `svigrúmin skarast enda á enda, á tengiásnum`,
      `óblönduð p-svigrúm, eitt á hvoru atómi, skarast hlið við hlið. Þau skarast bæði fyrir ofan og neðan tengiásinn, en það er samt eitt π-tengi.`
- [ ] **Stig 3's page, Skautuð sameind,** and the first page of Skautuð eða óskautuð?: `Tengi er skautað þegar annað atómið er rafneikvæðara og dregur rafeindirnar í tenginu nær sér. Tengisvægi lýsir því hve skautað tengið er.` Then, in Stig 3: `Tvískautsvægi sameindar er summa tengisvæganna.` with BeF₂ and OF₂, which no
      question asks about. `Tengisvægi` is one bond's and `tvískautsvægi` the molecule's, here and in the questions,
      which used the second word for both.
- [ ] **Stig 3's sixteen questions:** the hints, reasons and explanations are reworded (`data/stig3.ts`), and the verdict on a polar molecule shows its arrows added up. One wrong option on water was `Fer eftir jónstyrk`, a word the game never explains; it is now `Fer eftir magni vatnsins`.
- [ ] **A flat arrangement is `í einu plani`** in all three levels, the book's word. The game also said `slétta`.
- [ ] **The menu:** Stig 3 reads `Hvaða svigrúm mynda tengin, og hvenær jafnast skautuð tengi út? Líka í sameindum með tvö miðatóm.`
      `Algeng sameindarlögun` shows the four molecules drawn, and beygð is `H₂O, 104,5°`, where it said `<109,5°`.
      `Af hverju VSEPR?` no longer names DNA, whose double strand is not a VSEPR shape: `Vatnssameindin er beygð, svo skautuðu tengin í henni jafnast ekki út. Þess vegna leysir vatn mörg sölt.`

**Millisameindakraftar (`2-ar/intermolecular-forces`)**, wording drafted by Claude

- [x] **Stig 1's title and its moving panel** (Siggi, 2026-12-26, "Yes, in all three", and 2026-12-27, "Rename both"). The title was
      `Stig 1: Greina IMF tegundir`, with an English abbreviation the game never explained; it is
      `Stig 1: Greina kraftana`. Under the three force cards stood a second panel,
      `Styrkur millisameindakrafta`, that said the same again with an animation. The cards now carry a
      drawing each, and one chart under them, `Hve sterkir eru þeir?`, shows the strengths.
- [ ] **The three forces, each with its picture** (`data/forces.ts`). London: `Rafeindirnar eru á stöðugri hreyfingu. Eitt augnablik geta þær verið fleiri öðrum megin í sameindinni. Þá er hún tímabundið tvískaut: annar endinn er neikvæður og hinn jákvæður. Hún ýtir við rafeindum næstu sameindar og endarnir dragast saman. Þetta gerist í öllum sameindum.`
      Dipole: `Skautuð sameind er alltaf tvískaut: annar endinn er með jákvæða hlutahleðslu og hinn með neikvæða.`
      Hydrogen bond: `Vetnisatóm sem er bundið við N, O eða F fær sterka jákvæða hlutahleðslu. Það dregst að stöku rafeindapari á N, O eða F í næstu sameind.`
      The examples are substances the ten questions do not ask about.
- [ ] **The strengths are the ones the game already had,** 0,05 to 40, 5 to 25 and 10 to 40 kJ/mól. The
      school's book does not print these ranges. Under London's bar stand `litlar sameindir` and
      `stórar sameindir`, and under the chart:
      `Í litlum sameindum eru London-kraftar oftast veikastir og vetnistengi sterkust. Það er ekki regla.`
- [ ] **Two sentences set the forces beside a bond,** with the book's numbers for HCl:
      `Um 17 kJ þarf til að breyta einu móli af fljótandi HCl í gas en um 430 kJ til að rjúfa tengin í sameindunum.`
- [ ] **Under `Mundu`:** `London-kraftar verka á milli allra sameinda. Í skautuðum sameindum bætast tvískauts-tvískauts kraftar við. Þar sem H er bundið við N, O eða F bætast vetnistengi við hina kraftana tvo en koma ekki í staðinn fyrir þá.`
- [ ] **Stig 1's ten molecules:** the reasons are full sentences, and the four notes under `Algeng villa:` name
      the slip. The dipole arrow stands beside the molecule, where it ran through the atoms, with
      `Örin vísar að neikvæða endanum`. The switch is `Teikning` and `Lögun í þrívídd`, as in VSEPR-rúmfræði.
- [ ] **Stig 2:** the table names the three forces and ticks those that act (it wrote `H-tengi` and `Tvískaut`).
      Three hints gave the order away and are reworded, for example
      `Sameindirnar eru allar litlar. Þá skiptir mestu hvaða kraftar bætast við London-kraftana.`
      Glýseról is `Glýserín`, the book's word.
- [ ] **Stig 3's ten scenarios** are reworded throughout, questions, options, reasons and hints
      (`components/Level3.tsx`). `H-tengi`, `gjafi`, `þegi`, `setae`, capitals and arrows are gone. The soap
      bubble is now a water drop, `Af hverju eru vatnsdropar kúlulaga?`, since soap lowers the surface tension the
      question is about. The two alkanes no longer show their boiling points beside the question that asks for them.
- [ ] **Leysni's six reasons** say what the molecules do, for example
      `Hexan getur ekki myndað vetnistengi í staðinn, svo að sykurinn situr eftir á botninum. Í vatni leysist hann vel.`
      The rule is now `Líkt leysist í líku: skautuð efni og mörg jónaefni leysast í skautuðum leysum og óskautuð efni í óskautuðum leysum.`,
      since the solubility rules have salts that do not.
- [ ] **Fasabreytingar og fasarit:** the page explains every sign it uses (q, m, c, ΔT, n, ΔH) and now teaches
      the Clausius-Clapeyron equation, which one question asked for without it. A typed question carries its
      constants, after `Gefið:`, for example
      `Fyrir vatn er c(ís) = 2,09, c(vatn) = 4,184 og c(gufa) = 1,84 J/(g·°C)`. `Fasi` is the one word for a
      phase; two questions said `hamur`.
- [ ] **Samþynningareiginleikar:** the page explains `mólalstyrkur`, `rafkleyfi`, `kjörlausn` and
      `hálfgegndræp himna`, and under `Athugaðu`:
      `Táknin eru lík. Hér er m mólalstyrkur (mól í hverju kg af leysi) en ekki massi, og M er mólstyrkur (mól í hverjum lítra lausnar).`
      The typed questions carry their constants and molar masses here too.
- [ ] **Every worked calculation in the two typed practices** can be followed on a calculator: a rounded step gives
      the printed answer (`worked-lines.test.ts`). Several did not.
- [ ] **Kanna's graphs** say what the dashed line is, `Strikalínan framlengir stefnuna upp flokkinn`, and the
      hydrogen bond is a dotted line (`Punktalínan er vetnistengi`), so the two are not one sign.
- [ ] **Nærmynd's flasks** say how many molecules are drawn, `2,33 kPa, 2 teiknaðar`, and
      `Hver sameind í gufunni stendur fyrir um 1 kPa, svo að fjöldinn er námundaður.` The boiling water stands in an
      open flask, and the text says so.
- [ ] **The menu's table** says what each force acts between, and the vetnistengi row
      `Oftast sterkasti krafturinn af þremur.`

**Einingakeðjan (`1-ar/einingakedjan`)**, wording drafted by Claude

- [ ] **The grey button `Prófa aðra leið` is gone** from a solved chain. Each of the fifteen problems has one
      shortest route in its pool, so there was no other way to find.
- [ ] **The answer is rounded like the measurement:** 5,00 g of magnesium gives `Svar: 8,29 g MgO`, where it
      printed `8,289`, and under it stands `Námundað að þremur markverðum stöfum.` The steps keep a fourth figure,
      and each printed line now follows from the one above it on a calculator. B2 starts from 4,50 g of matarsódi
      instead of 4,60 g, since the old number landed between two roundings.
- [ ] **Kanna** tells the student to turn a card over only where that helps. Where it does not:
      `Ekkert styttist út í síðasta skrefi og útkoman er merkingarlaus eining. Það breytist ekki þótt spjaldinu sé snúið við.`
      Once all three things are tried, under `Mundu`:
      `Eining styttist aðeins út á móti sömu einingu af sama efni: g Mg á móti g Mg, en ekki á móti g MgO.`
      The third thing to try is `Settu tvö hlutföll í röð. Hvaða einingar styttast út og hvað stendur eftir?`
- [ ] **Skilja:** ethanol `flýtur ofan á vatni` was wrong, since the two mix. It reads
      `Etanól er 0,789 g/mL, svo hver millilítri af því er léttari en millilítri af vatni, sem vegur 1,00 g.`
      The amber box on the equation is a card like the two above it, `Stuðlar í efnajöfnu`, and names what the
      coefficients count besides moles: `einda (atóma, sameinda eða formúlueininga)`. Under each ratio:
      `Þegar hlutfallið snýr svona stendur g Mg í nefnaranum, svo sú eining styttist út: …`
- [ ] **Keðjur með mólstyrk** explains the cards' sign:
      `Á spjöldunum merkir (aq) að efnið er uppleyst í vatni: 1 L NaOH(aq) er einn lítri af NaOH-lausn.`
- [ ] **A failed chain the student predicted rightly** says both things:
      `Keðjan endar í g Mg·g Mg / mól Mg, eins og þú spáðir, en það er ekki markið.` The hint is a yellow box headed
      `Vísbending:`, as in the other games.
- [ ] **Flæðiritið:** a column is blue for a hvarfefni and green for a myndefni, with the word under the formula.
      The two marks are `Byrjun` and `Markið`. The first map says what a ratio is worth, for example
      `Eðlismassi, 0,692 g/mL, breytir mL af C₈H₁₈ í g af C₈H₁₈.` The second map adds
      `Áloxíð er úr jónum, svo Al₂O₃ er formúlueining en ekki sameind.`
- [ ] **The problems:** A1 holds `5,00 g rúllu af magnesíumborða` (a piece that heavy is metres long). A4 says what a
      `formúlueining` of NaCl is. B8 explains `þyngdarmælingagreining`:
      `Í þyngdarmælingagreiningu er efni fellt út úr lausn og vegið.` Several hints and reasons are plainer
      (`data/problems.ts`).
- [ ] **Smaller:** the prefix cards say `kíló: eitt þúsund. Gildir um öll efni.` and `milli: einn þúsundasti. Gildir um öll efni.`, the board says
      `Ýttu á hlutfall til að byrja keðjuna.` and
      `Ýttu á spjald til að setja það í keðjuna og snúðu því þar við ef þarf. Ekki þarf að nota öll spjöldin.`,
      and Skilja's menu line is `Hvert hlutfall má skrifa sem brot á tvo vegu: mólmassa, eðlismassa og stuðla í efnajöfnu.`

**Takmarkandi hvarfefni (`1-ar/takmarkandi`)**, wording drafted by Claude

- [ ] **Stig 3 has a page before its problems,** `Heimtur í grömmum`:
      `Á rannsóknarstofu eru efni vigtuð, ekki talin. Stuðlarnir í jöfnunni telja mól en ekki grömm, svo fyrst þarf að breyta grömmum í mól. Síðan er deilt með stuðlinum, eins og þegar eindir voru taldar.`
      Under `Þrjú orð um heimtur`:
      `Fræðilegar heimtur: það mesta sem getur myndast, þegar takmarkandi hvarfefnið klárast alveg.`,
      `Raunheimtur: það sem fékkst í raun og veru og var vigtað.` and
      `Prósentuheimtur: hve mörg prósent raunheimturnar eru af fræðilegu heimtunum.`
      Then one worked example, 12,71 g of copper in 6,40 g of oxygen, and under `Mundu`:
      `Berðu aldrei saman grömm hvarfefnanna. Breyttu þeim í mól og deildu með stuðlinum.`
- [ ] **Stig 3's questions name what they ask for:**
      `Hve mikið af CuO getur mest myndast (fræðilegar heimtur)?` and
      `Hve mörg prósent fengust af fræðilegu heimtunum (prósentuheimtur)?`
      Each step's answer now brings its own `Útreikningur`; all of it used to come after the last step.
- [ ] **The numbers in Stig 3 can be followed on a calculator.** The table's molar masses have four figures
      (`H₂: 2,016 g/mól`, it said `2,02`), and so has every result on the way (`worked-lines.test.ts`). The five
      notes after the last step are reworded without dashes, for example
      `Klórinn klárast fyrst þótt meira sé af honum í grömmum, því 60 g af klórgasi eru færri mól en 46 g af natríum.`
- [ ] **Stig 2 shows only the step the question asks for:** `Aðferð:` with
      `Deildu fjölda einda af hvoru hvarfefni með stuðli þess. Lægri talan segir hve oft hvarfið getur gerst.` or
      `Margfaldaðu fjölda skipta með stuðli myndefnisins.` The questions are `Hve oft getur hvarfið gerst?` and
      `Hve margar eindir af … myndast?`, and `Reiknaðu: min(Mg ÷ 3, N₂ ÷ 1)` became
      `Í hvert skipti eyðast 3 Mg og 1 N₂.`
- [ ] **One verb for running out:** a reactant `klárast`. It was also `eyðist` and `rennur út`. One reaction is
      `hvarfið`, where some sentences said `hvörfin`.
- [ ] **Stig 1's page** has the sandwiches first, the rule under `Mundu`, then `Aðferðin`:
      `Í hvert skipti sem hvarfið gerist eyðast 2 Mg og 1 O₂. Deildu fjölda einda með stuðlinum. Þá sést í hve mörg skipti hvort hvarfefni dugar.`
      Last: `Á myndunum er hver kúla ein eind af efninu, til dæmis eitt Mg eða eitt O₂.`
- [ ] **Þrjár blöðrur** says what its colours and signs mean: `sýra eftir` and `sýran búin` for the liquid, `búin`
      and `vantar` for the molecules, `vetni: 720 mL` under a balloon, and `Strikalína: massinn í byrjun` in the last
      picture. A run that
      cannot happen says `Ekki hægt: það þarf 3 sameindir af N₂ en aðeins 2 eru til, svo eina vantar.`
      `umframmagn` is explained: `Hitt efnið er í umframmagni: hluti af því verður eftir.`
- [ ] **Ál og kopar** explains the crystal water, `vatnssameindir eru bundnar í kristöllunum`, and its last answer
      says `Massi AlCl₃ í lokin er fræðilegar heimtur þess: það mesta sem getur myndast.`
- [ ] **The menu's three lines** say what a level asks for: `Teldu eindirnar á myndunum og finndu takmarkandi hvarfefnið.` (since 2026-12-28, C86),
      `Reiknaðu hve oft hvarfið getur gerst og hve mikið myndast. Aðferðin er sýnd.` and
      `Reiknaðu í grömmum: hvort efnið klárast fyrst, hve mikið getur myndast og hve stór hluti af því fékkst.`

**Útfellingarhvörf (`1-ar/utfellingarhvorf`)**, wording drafted by Claude

- [ ] **Beita's opening page has the three questions a scenario asks,** in the words it asks them in, each
      with the way to its answer. It had four steps in other words than the questions:
      `1. Myndast botnfall?` `Skoðaðu jónirnar fjórar og paraðu þær á hinn veginn. Botnfall myndast ef annað nýja efnið er torleyst samkvæmt leysnireglunum.`
      `2. Hvort efnið fellur út?` `Torleysta efnið er botnfallið.`
      `3. Hver er nettójónajafnan?` `Hún sýnir aðeins jónirnar sem mynda botnfallið. Hinar eru meðjónir: þær eru eins beggja vegna örvarinnar og styttast út.`
- [ ] **The rules stand closed under every scenario in Beita,** as they do in Skilja and Hvað er í glösunum?.
      The page said that the rules give the answer, and they were nowhere to be found. Under the table, in all
      three: `Hg₂²⁺ er kvikasilfur(I)jón: tvö kvikasilfursatóm saman með hleðsluna 2+.` Æfa has no table, since the
      rules are its answers.
- [ ] **Æfa's rules say that they have exceptions:** `Súlföt (SO₄²⁻) eru auðleyst, með undantekningum.` Without
      it `Torleyst` and that rule looked like two answers that could not both be right. The note after an
      exception reads
      `Þetta er undantekning: reglan segir að súlföt séu auðleyst, en með Sr²⁺ eru þau torleyst.` It said that the exceptions are where the questions are
      written from.
- [ ] **Æfa's verdicts say which of the two answers was right,** also after a second wrong try:
      `Fyrra svarið er rétt, en ekki reglan.` or `Reglan er rétt, en ekki fyrra svarið.` A salt of Na⁺, K⁺ or
      NH₄⁺ whose other ion's rule was picked hears
      `Fyrra svarið er rétt. Efnið er undantekning frá reglunni sem þú valdir, en önnur regla segir beint að það sé auðleyst.`
- [ ] **The sentence on each of the seventeen glasses** (`context` in `data/problems.ts`) says what is seen or
      where the solid is met. Several pointed at something that was not on the screen (`hér að ofan`), called a
      glass `Gildran`, or used `meðjón` and `nettójónajafna` in Kanna, before either word is taught. For example
      `Blýjoðíð er skærgult. Áður fyrr var það litarefni listmálara og hét joðgult.` and
      `Berðu þetta saman við BaCl₂ og Na₂SO₄: þar myndar súlfatjónin botnfall með Ba²⁺, en MgSO₄ leysist upp.`
- [ ] **Hvers konar hvarf? no longer speaks of oxidation numbers,** which the first year has not met. The sign of a redox reaction is
      `Rafeindir flytjast milli atóma. Það sést oft á því að frumefni, t.d. Zn eða Cl₂, stendur eitt og sér öðrum megin örvarinnar.`
      Its page says `Brunaefnahvarf er líka redox-hvarf, en þá velur þú brunaefnahvarf.`, and a student who
      calls a combustion redox hears `Þetta er líka redox-hvarf, en annar flokkur lýsir því betur.`
- [ ] **Skilja's three equations:** `Fyrst eins og flöskurnar eru merktar: hvert efni með heilli formúlu, þótt jónaefni séu ekki sameindir. (aq) þýðir uppleyst í vatni og (s) þýðir fast efni.`,
      then what the crossed-out ions are: `Þær heita meðjónir og taka ekki þátt í hvarfinu, svo þær styttast út. Hér eru þær yfirstrikaðar. Það sem eftir stendur er nettójónajafnan.`
      The last box is a plain one. It was green, which is a verdict's colour.
- [ ] **Nærmynd** says `blý(II)nítrat`, as Skilja does, and explains its units:
      `M þýðir mól í hverjum lítra af lausn og mmól er þúsundasti hluti úr móli. Í jöfnunum þýðir (aq) uppleyst í vatni og (s) fast efni.`
- [ ] **The menu:** `Hvenær myndast fast efni þegar tveimur tærum lausnum er hellt saman, og hvernig er því lýst með jöfnu?`,
      and what the word means, under `Af hverju útfellingarhvörf?`:
      `Útfellingarhvarf er efnahvarf þar sem fast efni, botnfall, myndast úr tveimur lausnum.` The scale in a
      kettle is no longer an example there: it forms in one water that is heated.
- [ ] **The exceptions of a rule are a list,** `Undantekningar: Ag⁺, Pb²⁺ og Hg₂²⁺.`, in the book's table and
      in the rule the student builds. They were half a sentence of their own, `Nema með Ag⁺, Pb²⁺ og Hg₂²⁺.`
- [ ] **Smaller rewordings:** Beita's second answer `Nei, ekkert botnfall myndast` (it was `Nei, ekkert gerist`);
      Kanna's fourth glass
      `Ef jónirnar pöruðust á nýjan hátt yrðu til NaNO₃ og KCl. Bæði voru uppleyst í glösunum á undan, svo ekkert botnfall myndast.`;
      under the solids in Hvað er í glösunum?
      `Botnfallið er teiknað hvítt í öllum reitunum, þótt sum þeirra séu lituð í raun.`; under Nærmynd's prediction
      `Hver jón á myndinni stendur fyrir ótalmargar jónir í bikarnum.`; and in its first scene
      `Lausnin sem bætt verður út í er 0,200 M kalíumjoðíðlausn, líka tær. Í henni er saltið sundrað í K⁺ og I⁻ á sama hátt.`

**Lausnir (`1-ar/lausnir`)**, wording drafted by Claude

- [ ] **Stig 0's page** opens
      `Tvö rafskaut úr málmi standa ofan í glasi og eru tengd við rafhlöðu og peru. Hreint vatn leiðir varla nokkurn straum, svo það er slökkt á perunni.`
      (it said `málmstautar`, and Nærmynd `rafskaut`). The battery is new, in the drawings too: without it the
      ions looked like the source of the current. The last line of the box is
      `Önnur sameindaefni, til dæmis sykur, leysast upp án þess að mynda jónir. Þau eru órafkleyf efni.`, since acids
      are molecules as well. Under each equation its signs are in words:
      `(aq) þýðir uppleyst í vatni og ⇌ að aðeins hluti efnisins klofnar.`
- [ ] **Stig 1 says what is drawn before it is used:**
      `Hver doppa í glasinu stendur fyrir 0,01 mól af uppleysta efninu, um 6 × 10²¹ agnir. Hér er hún kölluð eind.`
      The page shows one worked glass, `Mólstyrkurinn er því 0,20 mól ÷ 0,200 L = 1,00 M.`, and the prediction's
      answer is drawn as glasses where it was a table. The six tasks say in one sentence what to do, and the
      last `Hér má muna aðeins 3 %.`
- [ ] **Stig 2's twelve questions are reworded** to say what is in the glass, how much and at what
      temperature, with the numbers in the reasons (`data/scenarios.ts`). For example
      `Súrefni í vatni`: `Vatnið í tjörn er 20 °C.` `Á heitum sumardegi hlýnar vatnið í 30 °C. Hvað gerist við súrefnið í því?`,
      and its key idea, which now says that the figures are for pure oxygen:
      `Í lofti er aðeins um fimmtungur súrefni, svo í tjörninni er um fimm sinnum minna af því.`
- [ ] **Stig 2's pictures have a key and carry the numbers:** `Hver doppa, ein eind, stendur fyrir 0,01 mól.`,
      `Doppurnar eru uppleyst efni, kornin á botninum óuppleyst. Leysnin er í 100 g af vatni.` and
      `Doppurnar eru uppleyst gas, loftbólurnar gas á leið úr vatninu. Leysnin er í 100 g af vatni, með hreint gas yfir því við 1 atm.`
      Until the answer is given, and where the drink is cooled, there are no bubbles and the key opens `Doppurnar sýna hve mikið gas getur verið uppleyst í vatninu.`
      The table that repeated the change under the verdict is gone, since the picture shows it.
- [ ] **Kanna leysni** draws solids and gases on an axis of their own, since oxygen's whole curve lay on
      the axis beside sugar's. `Föst efni` and `Lofttegundir` choose between them, and `Byrja` comes once both the
      slider and the gases have been tried: `Prófaðu að draga sleðann og skoða lofttegundirnar.` A curve too low to see says so:
      `Leysni CaSO₄ er svo lítil að ferillinn liggur við ásinn. Hafðu aðeins CaSO₄ valið til að sjá hann.`
      Under the gases: `Yfir vatninu er hreint gas og þrýstingurinn alls 1 atm, venjulegur loftþrýstingur. Við 100 °C sýður vatnið og ekkert gas helst uppleyst.`
      What to take from the curves stands on this page alone, not in Stig 2's dialog, where it answered the questions.
- [ ] **Stig 3's formula card** writes the words out (`massi efnis ÷ massi lausnar × 100 %`,
      `1 er fyrir þynninguna, 2 eftir hana.`), and every worked line can be followed on a calculator from the
      line above it (`worked-lines.test.ts`). A small mass is `8,6 × 10⁻⁷ g`, where it said `8,6e-7 g`.
- [ ] **Nærmynd says what each class means where it names it:**
      `Efni sem klofnar algjörlega í jónir er sterkur rafkleyfi.`, `Efni sem klofnar ekki í jónir er órafkleyft efni.`,
      `Efni sem klofnar aðeins að hluta er veikur rafkleyfi.` The last scene said that saltsýra would light the
      lamp exactly as brightly as natríumklóríð, which is wrong (it conducts three to four times as well):
      `Í saltsýru af sama styrk logar peran líka skært, því hún klofnar algjörlega.`
- [ ] **Lausnatilraunin** draws the salts in their own colours, CuCl₂·2H₂O blue-green and
      Fe(NO₃)₃·9H₂O pale violet, and lausn 1 is no longer full once the pipette has been filled from it. The
      result reads
      `Hópurinn bjó til 100 mL af 0,1 M CuCl₂(aq) úr 1,70 g af CuCl₂·2H₂O og þynnti 25 mL af henni upp í 250 mL, svo úr varð 0,01 M lausn.`
- [ ] **The menu:** Stig 0 asks `Hvað verður um efnið þegar það leysist upp, og leiðir lausnin rafstraum?`, Kanna leysni says
      `Sjáðu hvernig hiti breytir leysni fastra efna og lofttegunda.` and Nærmynd
      `Sjáðu jónirnar í natríumklóríði, ediksýru og glúkósa, ögn fyrir ögn, og hvers vegna peran logar skært, dauft eða alls ekki.`

**Lotukerfið (`1-ar/lotukerfid`)**, wording drafted by Claude

- [ ] **The menu's last box** said that the place of an element tells all about it. It says now
      `Frumefnunum er raðað eftir sætistölu, og þá lenda þau sem haga sér líkt í sama dálki. Úr sæti frumefnis má því lesa margt um eiginleika þess. Efnafræðingar gátu jafnvel lýst frumefnum sem enginn hafði fundið, út frá eyðum í töflunni.`
- [ ] **The letters in a cell's corner.** `Al`, `Tm`, `La` and `Ac` are symbols of elements, and `Al` stood in
      the cell of sodium. They are `Ak`, `Tr`, `Ln` and `An` now, and the key opens `Litur reits og stafir í horni:`.
      This changes the `Tm` that decision 21 brought; the names of the kinds are as you ruled.
- [ ] **The lotur are numbered** at the left of the table, as the flokkar are above it.
- [ ] **Where the metals are.** `Vinstra megin og í miðjunni` left out ál and blý, which stand to the right:
      `Hálfmálmar mynda þrep niður til hægri: B, Si, Ge og As. Málmar eru vinstra megin við þrepið og neðan við það, og flest frumefni eru málmar. Málmleysingjar eru hægra megin við þrepið og ofan við það.`
      The same rule stands in Stig 2's hint and under a wrong answer. The lab's last item says
      `Málmleysingjar aðrir en vetni eru ofarlega til hægri í lotukerfinu og flest önnur frumefni eru málmar.`
- [ ] **Stig 1's page** defines gildisrafeindir, names the tregir málmar, and says what the table leaves out:
      `Taflan í leiknum sýnir 42 af 118 frumefnum: öll í lotum 1 til 4 og sex að auki. Þess vegna eru eyður í lotum 5 og 6, og lotu 7 vantar.`
      The hint for a cell is `Lota er lárétt röð og flokkur lóðréttur dálkur. Númer flokkanna standa fyrir ofan töfluna og númer lotanna vinstra megin við hana.`
- [ ] **Stig 2's page** explains `virk kjarnhleðsla` where it names it:
      `Allir eiga þeir sömu skýringu: hversu fast kjarninn heldur í ystu rafeindirnar. Aðdráttaraflið sem þær finna í raun fyrir frá kjarnanum kallast virk kjarnhleðsla.`
      The hint for two elements gives the rule itself, where it sent the student back to a page that was closed.
      Vetni is no longer one of the elements to put in a kind, since the page says what it is.
- [ ] **Stig 3's page works through one example of each,** and the level does not ask for them: kolefni-12,
      Na⁺ and O²⁻, and bór. The new lines are
      `Talan í heitinu er massatalan. Kolefni-12 er líka skrifað C-12 eða ¹²C. Samsætur sama frumefnis, til dæmis C-12 og C-13, hafa jafnmargar róteindir en mismargar nifteindir.`,
      `Meðalatómmassinn er ekki massatala. Hann er meðaltal yfir samsætur frumefnisins, en massatala á við eina samsætu og er alltaf heil tala. Hana lestu úr heiti samsætunnar í spurningunni, ekki úr töflunni.` and
      `Algeng samsæta vegur þyngra í meðaltalinu en sjaldgæf. Hlutfall samsætunnar af öllum atómum frumefnisins kallast gnægð. Massi atóma er mældur í atómmassaeiningum, amu.`
- [ ] **Atómsmiðjan** has a key under its drawing (`róteind`, `nifteind`, `rafeind`) and speaks of the atom on screen,
      where the line kept the last find: `Þetta er kolefni-12, skrifað ¹²C. Talan framan við táknið er massatalan.`
- [ ] **Smíðað eftir pöntun** says what the student built before the answer:
      `Þú smíðaðir ¹³N⁺. Rétt svar: 6 róteindir, 8 nifteindir og 6 rafeindir.` An order opens
      `Í byrjun er þetta kolefni-12, ¹²C.`
- [ ] **Mynstrið's key** says what the colours and the tick are:
      `Efri talan: meðalatómmassi. Neðri talan og litur: vetnisatóm (H) á hvert atóm. ✓: sama neðri tala.`
      Page 2 answers `Án eyðu hefur aðeins eitt þeirra sömu neðri tölu og dálkurinn.`, where `passar` read as right.
- [ ] **Frumefnatilraunin** says why kol are light, since a solid piece of graphite is denser than sulfur:
      `Þau eru svona létt af því að í þeim er fjöldi örsmárra hola.` The small table's key is
      `A til D: frá mesta gljáa til minnsta. 1 til 4: frá minnsta eðlismassa til mesta.`

**Nafnakerfið (`1-ar/nafnakerfid`)**, wording drafted by Claude

- [ ] **The four rule pages of Stig 1.** The first said that the charge is always the same and not what it is; it says
      `Málmar í flokki 1 hafa alltaf hleðsluna +1, í flokki 2 er hún alltaf +2 og á áli alltaf +3`. The second did not say
      how the Roman numeral is found: `Hleðslan finnst með hjálp neikvæðu jónanna, því hleðslur allra jónanna leggjast saman í núll`.
      The fourth lists all ten prefixes and says why the stem changes:
      `Í nöfnunum verður kolefni að kol- og brennisteinn að brennisteins-`.
- [ ] **No worked example is the answer to a question of its own level now.** New ones are K₂S, CaF₂, Al₂O₃, Cu₂O, SO₃, BCl₃ and N₂O₃ in
      Stig 1, and Na₂S, FeO, Li₂CO₃, NO₂, HI(aq), HClO₃ and BaCl₂·2H₂O in the rules panel of Stig 3. `Díniturtríoxíð` and
      `Natríumsúlfíð` are built by the rule; the book's text does not print them.
- [ ] **The first question** asked about klór `í jónaefnum`, where klórat fits too. It is
      `Klóratóm myndar jónina Cl⁻. Hvaða ending er á nafni hennar?` Its common mistake is its own:
      `Endingarnar -at og -ít eru á fjölatóma jónum sem í er súrefni, eins og nítrati (NO₃⁻) og nítríti (NO₂⁻). Neikvæð jón úr einu atómi fær alltaf -íð.`
- [ ] **Three wrong options reworded:** `Klór hefur hleðsluna −2`, `Kolefni er undantekning` and `Kolefnisatómið er aðeins eitt`.
      The last is true and explains nothing, which its reason says:
      `Kolefnisatómið er vissulega eitt, en það eitt skýrir þetta ekki: í kolmónoxíði (CO) fær súrefnið mónó- þótt það sé líka eitt.`
- [ ] **The common mistakes:**
      `Jónaefnum og sameindaefnum er oft ruglað saman. Jónaefni er úr málmi og málmleysingja, og í nafni þess eru ekki grísk forskeyti.`,
      `Rómverska talan sýnir hleðslu málmsins, ekki fjölda atóma. (II) þýðir að hleðslan er +2, ekki að atómin séu tvö.`,
      `Fjölatóma jónir hafa föst nöfn sem þarf að læra. Súlfat er SO₄²⁻ en súlfít er SO₃²⁻.` and
      `Í nafni sameindaefnis segja grísk forskeyti (mónó-, dí-, trí- ...) hve mörg atómin eru, en fyrra frumefnið fær aldrei forskeytið mónó-.`
- [ ] **The `Mundu:` card** you ruled on (decision 40) keeps its text and gains what it left out: `, og líka ál, tin og blý`
      after the metals and `, og vetni` after the non-metals.
- [ ] **Stig 2, how a name is built.** Each step shows the rule and then the parts, such as
      `Þrjár Cl⁻ hafa samtals hleðsluna −3 → járnið er Fe³⁺, skrifað (III)`, and ends
      `Settu nafnið saman í huganum. Þú skrifar það í næsta skrefi.` No hint names the kind of compound or the answer now:
      `Hver Cl⁻ hefur hleðsluna −1. Hvaða hleðslu þarf járnið að hafa til að summan verði núll?`
      The rule for sameindaefni says `Mónó- er sleppt fremst`.
- [ ] **Stig 3, the line under a formula** (thirty reworded) and the reason after the answer, which shows how the charge is
      found. The key over the parts names the colours that lie in the tray and no others, among them
      `frumefni, líka með -íð`. A build with a wrong part and too few parts hears
      `Partur í nafninu passar ekki við formúluna, og auk þess vantar part. Berðu táknin í formúlunni saman við partana.`
- [ ] **Stig 3's rules panel** says what the three last words mean, for example
      `Tvíundarsýra er vetni og eitt annað frumefni, leyst í vatni: vetnis- + nafn neikvæðu jónarinnar (anjónarinnar) + sýra.` and
      `Hýdrat er salt sem hefur vatn í kristöllunum: nafn saltsins og svo forskeyti + hýdrat sem sér orð.`
- [ ] **The menu's box** says what IUPAC is, before the sentence you chose in decision 41:
      `IUPAC, alþjóðasamtök efnafræðinga, gefa út reglur um nöfn efna. Með þeim geta vísindamenn um allan heim talað um sama efnið án misskilnings.`

**Gaslögmál (`3-ar/gas-law-challenge`)**, wording drafted by Claude

- [ ] **Nineteen of the 23 stories in the three levels are reworded**, so that each names its container and ends in a
      question. No number and no answer changed. Four that changed most:
      `Lægð gengur yfir landið. Í 25,0 L af útiloftinu er 1,00 mól af lofti. Hver er loftþrýstingurinn?`,
      `Fyrir geimgöngu var þrýstingurinn í geimskutlu lækkaður í 0,700 atm, líkt og í 3000 m hæð á jörðu. Hve mörg mól voru þá í 50,0 L af loftinu?`,
      `Gas í strokki með lausum stimpli hefur rúmmálið 3,0 L við 27 °C. Það er hitað í 177 °C við fastan þrýsting. Hvert er nýja rúmmálið?`
      (it was a hot-air balloon of three litres) and
      `Gas í lokuðu íláti í verksmiðju: P₁ = 3,0 atm, V₁ = 10,0 L og t₁ = 27 °C. Því er þjappað þar til P₂ = 6,0 atm og V₂ = 6,0 L. Hvert er nýja hitastigið í kelvinum?`
- [ ] **`Fyrir` and `Eftir`.** The givens of a question with two states stand in two cards, with `?` on what is asked, and
      the gas drawn in each under `Gasið er teiknað í strokki með stimpli, hvert sem ílátið er í dæminu.` This replaces the
      moving particles beside the question, which showed the state before the change only (Siggi, 2026-12-27: "Replace it").
- [ ] **The first wrong pick of the ideal gas law** in Stig 2 and 3:
      `Kjörgaslögmálið lýsir gasi í einu ástandi, en hér eru tvö: fyrir og eftir.` The law is still not told.
- [ ] **The sentence on significant figures** in the worked solutions: `Minnsti fjöldi markverðra stafa í gögnunum er tveir`.
- [ ] **The formulas have the brackets a calculator needs:** `n = PV/(RT)` and `T = PV/(nR)`.
- [ ] **The menu's `Mundu`:** `Hitastig í °C er táknað með litlu t.` and why P has to be in atm and V in L.
- [ ] **Nærmynd's bars** are `Árekstrar á stimpilinn á sekúndu`, `Hve fastur hver árekstur er` and
      `Þrýstingur, margfeldi hinna tveggja`, with this under them:
      `Strikið á hverri súlu er upphafsstaðan, × 1,00: 1,00 mól í 24,6 L við 300 K. Árekstrum fjölgar þegar agnirnar eru fleiri, hraðari eða í minna rúmmáli. Hver árekstur er fastari þegar agnirnar eru hraðari.`
- [ ] **Gay-Lussac's scene says why the pressure doubles:**
      `Ef T tvöfaldast, úr 300 K í 600 K, verða árekstrarnir √2 sinnum fleiri og hver þeirra √2 sinnum fastari (√2 ≈ 1,41). Þrýstingurinn verður því √2 · √2 = 2 sinnum hærri.`
- [ ] **Gasblöndur og efnahvörf.** The teaching page is in three boxes, and gas over water has a drawing:
      `Gasi sem hvarfast ekki við vatn er oft safnað í flösku á hvolfi í vatnsbaði. Vatn gufar upp, svo í flöskunni er líka vatnsgufa.`,
      `Þegar vatnið stendur jafnhátt inni í flöskunni og utan hennar er heildarþrýstingurinn í henni jafn loftþrýstingnum.`
- [ ] **Blöðrutilraunin:** the table names `Matarsódi (NaHCO₃) í blöðrunni`, and the question on uncertainty says what its
      table shows, `Hve nákvæm er hver mæling?` with `Fyrri talan er minnsta skrefið í mælingunni.`
- [ ] **Magnesíumtilraunin:** `Magnesíum stendur á undan vetni í virkniröð málma, svo það er vetnislosandi málmur.`, and
      `M stendur fyrir mól í hverjum lítra: í 2,0 M saltsýru eru 2,0 mól af H⁺ og 2,0 mól af Cl⁻ í hverjum lítra.`
- [x] **Stig 3 is `Fleiri lögmál`.** It was `Samanburður`, and nothing in it is compared: it holds the combined gas law and
      Avogadro's. Siggi, 2026-12-27: "Rename both".

**Jafnvægisfastinn (`3-ar/jafnvaegisfasti`)**, wording drafted by Claude

- [ ] **A sixth page in Skilja, `ICE-taflan`.** Beita opened on an ICE table that no page had explained. The page starts
      `Þegar K og styrkirnir í upphafi eru þekkt má reikna hvar blandan endar.` and
      `Nafnið er úr ensku:` initial, change, equilibrium, `það er upphaf, breyting og jafnvægi.` It works one table through and
      ends in `sleppa má x ef breytingin er minni en 5 % af upphafsstyrknum`, with one example where x may be dropped and one
      where it may not.
- [ ] **CS₂ moved from Æfa to Skilja** as the worked example of Kc and Kp, so Æfa has 25 items, not 26. The old example was
      also an item of Æfa.
- [ ] **Kc and Kp.** The page said `Þetta er sami fastinn, ekki tveir`, though the numbers differ. It says
      `Báðir fastarnir lýsa sama jafnvæginu, en tölurnar eru oftast ólíkar, því styrkurinn er í M en þrýstingurinn í atm. Fastarnir eru sjálfir skrifaðir án einingar.`
- [ ] **Tengd jafnvægi in Skilja.** The three steps are headed
      `1. Jöfnunni er snúið við: nýja K er 1 deilt með því gamla`,
      `2. Allir stuðlar eru margfaldaðir með 2: K fer í annað veldi` and
      `3. Tvær jöfnur eru lagðar saman: K þeirra margfaldast`. `Umhverfa` is no longer used.
- [ ] **A constant is written one way in the whole game,** `K = 0,64`. It was also `6,4 × 10⁻¹` and `6,40 × 10⁻¹`. An
      answer is printed both ways: `Rétt svar: x = 0,135 = 1,35 × 10⁻¹.`
- [ ] **Tengd jafnvægi in Æfa** says what to do: `Breyttu þessari jöfnu í markjöfnuna.`,
      `Breyttu jöfnunum svo summa þeirra verði markjafnan.`, and then
      `Fyrir jöfnu sem var snúið við notarðu 1/K.` It read `snúið → umhverfa`.
- [ ] **Beita's options:** `Áfram (til hægri)` and `Afturábak (til vinstri)` as in Æfa, and `Já, nálgunin dugar` and
      `Nei, það verður að leysa nákvæmlega`.
- [ ] **The reason after an item** says why, not where it is from. All eleven in Beita, the six on direction, the seven on the
      expression and the five on tengd jafnvægi are reworded, for example
      `Styrkirnir eru allir jafnir, en Q er samt ekki 1: stuðlarnir verða veldisvísar, og [H₂] fer í þriðja veldi. Q er stærra en K.`
      and
      `Blandan er í hlutföllunum 1 : 3, eins og í jöfnunni, svo nefnarinn verður 27 · (1 − x)⁴. Þá má taka kvaðratrót beggja vegna, og eftir stendur annars stigs jafna.`
      The last one said that the sum could not be done on paper.
- [ ] **Texts that pointed back to later games** point on: `Um það er leikurinn Jafnvægisstjóri.`,
      `Fyrir torleyst sölt heitir það leysnimargfeldi, og um það er leikurinn Leysnijafnvægi.` and
      `HCN er veik sýra, og K fyrir klofnun sýru heitir sýrufasti. Um hann er leikurinn Sýrufastinn.`
- [ ] **Kanna's last page:** the third mixture has numbers of its own, since the old ones were the answer to an item in Æfa and
      Beita. The fourth is called `Þynnri hvarfefni`, not `Tífalt þynnra`: it is ten times thinner than one of the other three only.
- [ ] **Nærmynd** shows the expression for Q, and says why the graph starts at its edges:
      `Í þeirri seinni er Q óendanlegt (∞), því þar er ekkert hvarfefni og núll í nefnaranum. Hvorugt rúmast á grafinu, svo ferlarnir byrja við brúnirnar.`
      and in the small print
      `Fjöldinn er námundaður að heilum ögnum, en Q er reiknað úr styrkjunum sjálfum.`
- [ ] **The menu:** `Ein tala segir í hvora áttina hvarfið gengur og hvar blandan nær jafnvægi.`,
      `Mörg efnahvörf ganga ekki alla leið. Eftir verður blanda af hvarfefnum og myndefnum í jafnvægi.`, and the box on
      Haber: `Úr jafnvægisfastanum er reiknað hve mikið ammóníak getur myndast og hve háan þrýsting þarf til.`
- [ ] **When an entry is not a number,** in every game with the two fields:
      `Í fyrri reitinn fer talan sjálf, t.d. 2,8. Í þann seinni fer aðeins veldisvísirinn, sem er heil tala.`

**Jafnvægisstjóri (`3-ar/equilibrium-shifter`)**, wording drafted by Claude

- [ ] **One panel, `Q borið saman við K`, where there were two.** The old bars had one fixed length whatever the numbers
      were, and a second panel under them printed the numbers. The new one starts with the fraction and what it leaves out
      (`H₂O er leysirinn og er því ekki í Q.`), draws an axis from `minna` to `stærra` with `álagið breytir Q` and
      `hliðrun til hægri`, and says under it `Myndin sýnir aðeins hvort er stærra, ekki hve miklu munar.` Then two lines, one on
      Q and one on K, such as `[N₂] er í nefnara brotsins. Nefnarinn stækkar, svo Q minnkar.` and
      `K breytist ekki, því hitastigið er það sama.`, and the conclusion
      `Nú er Q < K. Kerfið hliðrast til hægri og við það stækkar Q þar til það er aftur jafnt K.`
- [ ] **The numbers in it:** the table `Styrkur efnanna í mól/L`, `Hve mikið breytist K?` (marked Ítarefni) where a
      temperature has a number, `Gögn vantar til að reikna nýja K-gildið, svo hér er aðeins sýnt í hvora átt það breytist.`
      where it has none, and the source: `K er hér Kc, jafnvægisfasti reiknaður úr styrk: …`
- [ ] **`Hvað gerist eftir álagið?`**, three numbered steps where `Rökstuðningur:` and `Sameindasjónarhorn:` stood. For
      example: `Við hitun verða bæði hvörfin hraðari, en hraði þess sem tekur til sín varma eykst meira.`,
      `Hraði beggja hvarfa eykst, en meira hjá því sem notar fleiri mól af gasi, hér framhvarfinu.` and
      `Að lokum verða hvörfin aftur jafn hröð. Þá er komið nýtt jafnvægi`.
- [ ] **The stresses:** `Hvaða álag viltu setja á kerfið?` with `Álag er breyting sem raskar jafnvæginu.`,
      `Hækka hitastig` (was `Auka hitastig`), `Auka þrýsting: rúmmálið helmingað`,
      `Minnka þrýsting: rúmmálið tvöfaldað`, and `Álagið:` (was `Álag sem beitt er:`).
- [ ] **The hints.** The third says how to count the moles of gas and no longer counts them:
      `Leggðu saman stuðlana framan við efnin sem eru merkt (g), fyrst vinstra megin og svo hægra megin.`
- [ ] **ΔH is shown only where the student can choose heat or cold.** Ediksýra's dissociation is in the game twice, with +5 and
      with 0, and neither has a source. No question used them.
- [ ] **All 30 descriptions are new**, and seven names. For example `Haber-aðferð við háan þrýsting` with
      `Í verksmiðjum er þrýstingurinn oft 150 til 250 atm.` (was `Þrýstingsháð iðnaðarferli` with
      `Raunveruleg iðnaðarbestun með málamiðlunum.`), and `Myndun niturdíoxíðs`, which said `Myndun nituroxíðs` over an
      equation that uses NO up.
- [ ] **The menu:** the box `Hvað er hliðrun jafnvægis?`, `Lykilformúlur` with the fraction for K written out, and
      `Rétt svör: N` (was `Verkefni kláruð`).
- [ ] **The particles:** `Ílátið er 1 L í upphafi og hver ögn á myndinni stendur fyrir um … mól. Fjöldinn er reiknaður út frá K og námundaður, svo lítil breyting á styrk sést ekki alltaf.`
- [ ] **Jafnvægistilraunin:** the ions are hyphenated (`SCN⁻-jónir`), Q `stækkar` and `minnkar` (it said `hækkar` and
      `lækkar`), `Þá er framhvarfið hraðara en bakhvarfið` (was `hefur framhvarfið yfirhöndina`), and
      `Í glasinu sem tekið var frá mynda KSCN-lausnin og silfurnítratlausnin hvítt botnfall. Lausnin ofan á því er litlaus.`

**Sýrufastinn (`3-ar/syrufastinn`)**, wording drafted by Claude

- [ ] **Kanna's table can be checked on a calculator.** The meter reads pH to three decimals (it was two, which gives
      1,7 × 10⁻⁵ where the Ka column said 1,8). `Táknin í töflunni` stands above it:
      `C er styrkur sýrunnar áður en hún klofnar, í mól/L (stytt M).` and
      `x er það sem klofnaði, jafnt [H⁺], og finnst úr pH`. The guess's options are `Sama gildi í öllum lausnunum` and
      `Ólík gildi, eftir styrk lausnarinnar`.
- [ ] **What Kanna shows** is said without `Það kemur flestum á óvart`:
      `Við sama hita er Ka alltaf eins, hvort sem styrkur lausnarinnar er hár eða lágur.` and
      `Það hækkar við þynningu: því lægri sem styrkurinn er, því stærri hluti sýrunnar klofnar, þótt [H⁺] lækki um leið.`
- [ ] **The bar for the share dissociated** runs from 0 to 25 % with its ends and the 5 % line labelled. It ran to 10 %, and
      the three acids that break the rule all filled it.
- [ ] **Skilja's six pages are reworded.** The letters are explained where they first stand, pKa has a box,
      `pKa er sama tala á lograkvarða`, and the page on the exact solution compares ediksýra at 0,100 M and at 0,0010 M.
      Among them `Hve stór hluti klofnar? Því svarar ein tala fyrir hverja sýru, sýrufastinn Ka`,
      `Nafnið er úr ensku:`, `Hér stendur x fyrir styrk þeirrar sýru sem klofnar.`,
      `x er miklu minna en C, svo C − x er nánast C`,
      `Það var þynningin sem hækkaði klofnunarhlutfallið og færði það yfir mörkin` and, on salts,
      `Jónir sem koma frá sterkri sýru eða sterkum basa, eins og Cl⁻ og Na⁺, hafa engin áhrif á pH og kallast hér meðjónir.`
- [ ] **New numbers.** Beita asked for Ka and Kb that Skilja had just printed. It asks now for Ka of an unknown acid with pH 2,18 at
      0,250 M (maurasýra) and Kb of the ion of fenól. Æfa has ediksýra at 0,250 M and propansýra at 0,100 M, so no solution
      comes twice.
- [ ] **Æfa's last hint sets the numbers in,** so it is marked `Sýna útreikninginn (svarið telst þá ekki með)` like the others.
- [ ] **`log` for `log₁₀`,** as the book writes it, with `þar sem log er tugalogrinn, log-takkinn á reiknivélinni` where it is
      first used. Powers are written as powers: `Til baka úr pH er farið með tíuveldi: [H⁺] = 10^{−pH}.` (the braces are a
      raised exponent on screen).
- [ ] **Beita's reasons** end in what the item shows, for example
      `Þetta er Ka maurasýru. Svona er sýrufasti fundinn: pH er mælt og Ka reiknað út frá því.` and
      `Þess vegna má ekki nota nálgunina`. The line under every problem gave a tolerance of 5 % beside the 5 % rule; it reads
      `Lítil frávik vegna námundunar gera ekkert til.`
- [ ] **Kanna opens on ediksýra,** the acid Skilja works through, and does not offer the solutions Æfa and Beita ask about:
      maurasýra at 0,010 M read 2,901 there, which is one of Beita's answers. Nærmynd's two dilution scenes print the share and
      no pH for the same reason.
- [ ] **Nærmynd** opens on `Í hvert glas voru settar 40 sameindir af flússýru, HF, og vatn`, and
      `Glösin eru samt teiknuð jafnstór.` It says why the share rises:
      `Tíföld þynning gerir styrk hvers efnis tífalt minni. Teljarinn, [H⁺][F⁻], er margfeldi tveggja styrkja og verður því hundraðfalt minni, en nefnarinn, [HF], aðeins tífalt.`
      and ends `Sýrufastinn lýsir sýrunni en klofnunarhlutfallið lýsir lausninni.`
- [ ] **Sýrur, basar og pH:** `Þær helstu eru:` before the six strong acids,
      `Brennisteinssýra á tvær róteindir. Aðeins sú fyrri fer að fullu, sú seinni að hluta.` and
      `Í þremur síðustu eru tvær OH⁻ á móti hverri málmjón.` The key of the glasses thinned again and again ends
      `(minna sést ekki)`.
- [ ] **How `e` is read** stands beside every field that takes it: `M, þar sem 2,5e-4 er 2,5 × 10⁻⁴`.
- [ ] **The menu:** `Mældu pH í sömu sýru við ólíkan styrk. Ekkert rétt eða rangt.` and
      `Ka, Kb og klofnunarhlutfall, og dæmi þar sem nálgunin bregst.`
- [ ] **Cl⁻ is pale grey in Nærmynd,** as a meðjón is in every game. It was yellow-green. pH Títrun and Stuðpúðasmíði share the
      drawing.

**Stuðpúðasmíði (`3-ar/buffer-recipe-creator`)**, wording drafted by Claude

- [ ] **Two panels became one, `Prófaðu stuðpúðann`.** One was the graph `β (stuðpúðageta) vs pH`, without a unit. The other
      compared two flasks under every question of Stig 2, before the buffer had been worked out. The new one opens when the
      buffer is made: `Hér er 1 L af sams konar stuðpúða og 1 L af hreinu vatni. Bættu sterkri sýru eða sterkum basa í: jafnmikið fer í hvora lausn.`
      It shows `pH í byrjun`, `pH nú` and `Breyting` for both, then `Hvað verður um stuðpúðann?` with
      `Sterk sýra gefur H⁺ og basinn tekur við því:` and `Sterkur basi gefur OH⁻ og sýran eyðir því:`. When one form is used up:
      `Basinn er búinn. Stuðpúðinn tekur ekki við meira af H⁺, og sýra sem bætist við lækkar pH eins og í hreinu vatni.`
- [ ] **The capacity curve is said in words.** The axis is `mmól sem breyta pH um 0,1 (í 1 L)`, and under it
      `Mest þarf þegar pH = pKa. Með meira af sýrunni og basanum yrði ferillinn hærri.`
- [ ] **The menu.** `Lærðu að búa til stuðpúða með því pH sem þú þarft`,
      `Í honum er bæði veik sýra, HA, og samoka basi hennar, A⁻. Sýran eyðir OH⁻ og basinn tekur við H⁺.`,
      `Hlutfall sýru og basa ræður pH`,
      `Bættu sýru og basa í lausn þar til pH er rétt, án þess að reikna. Prófaðu svo hvað stuðpúðinn þinn þolir.`,
      `Reiknaðu úr pH og pKa hve mörg grömm þarf af sýrunni og af basanum.`, `Stuðpúði úr birgðalausnum` and
      `Birgðalausn er tilbúin lausn með þekktan styrk. Reiknaðu hve marga millilítra þarf af hvorri.`
- [ ] **Stig 1:** `Hver kúla stendur fyrir 0,01 mól í 1 L af lausn.`, the tasks (such as
      `Búðu til fosfatstuðpúða með sama pH og blóð, 7,40.`) and what each shows, such as
      `Þegar jafnmikið er af sýrunni og basanum er pH jafnt pKa. Þá ræður stuðpúðinn jafn vel við sýru og basa.` and
      `Reglan er sú sama í öllum stuðpúðum, en pKa er misjafnt. Þess vegna velur þú sýru með pKa nálægt því pH sem þú þarft.`
- [ ] **Stig 2's teaching page** has a box on splitting the moles, `Mólunum skipt eftir hlutfallinu`:
      `Ef hlutfallið er 1,5, þá koma 1,5 hlutar af basa á móti 1 hluta af sýru, alls 2,5 hlutar. Af 0,10 mólum fær sýran 0,10 ÷ 2,5 = 0,040 mól og basinn afganginn, 0,060 mól.`
      Stig 3's page has a worked line too: `Dæmi: 0,020 mól úr 0,8 M lausn eru 0,020 ÷ 0,8 = 0,025 L, eða 25 mL.`
- [ ] **The hints set in none of the student's numbers.** Among them
      `Á mörgum reiknivélum er 10ˣ slegið inn með SHIFT og log. Settu mismuninn pH − pKa þar inn, með formerki.` and
      `Hlutfallið segir hve margir hlutar af basa koma á móti 1 hluta af sýru. Mól sýru = heildarmól ÷ (1 + hlutfall), og mól basa eru afgangurinn.`
- [ ] **`birgðalausn sýrunnar` and `birgðalausn basans`** for `sýrubirgð` and `basabirgð`. The recipe under a right answer ends
      `Fylltu flöskuna að strikinu með eimuðu vatni og blandaðu vel.`
- [ ] **What each buffer is good for** stands in place of lines that said little, such as
      `Asetatstuðpúði hentar þegar lausnin á að vera súr, með pH á bilinu 3,7 til 5,7.` and
      `Karbónatstuðpúði er gerður úr NaHCO₃ og Na₂CO₃, tveimur föstum söltum sem má vigta. Hann er notaður við pH nálægt 10.`
- [ ] **Printed sums follow on a calculator.** The ratio is printed to three decimals (1,585, it was 1,58), and the moles and
      masses are worked out from what is printed.
- [ ] **Nærmynd:** the fourth scene is `Stuðpúðinn er búinn` (it was `Stuðpúðinn þrýtur`), with
      `Stuðpúðageta segir hve miklu af sýru eða basa stuðpúði tekur við áður en pH breytist mikið.` The glow has a key:
      `Gulur bjarmi merkir ögn sem var að breytast.`
- [ ] **The two practices:** a recipe's test says whose it is, `Þín uppskrift prófuð` or `Uppskriftin í svarinu prófuð`. The
      page before the glasses no longer names Cl⁻, which answered the second glass:
      `Gáðu að því úr hvaða sýru jónin er. Jón sterkrar sýru, eins og NO₃⁻ úr saltpéturssýru, tekur ekki við H⁺.`
- [x] **Stig 1 is `Hugmyndin`.** It was `Hugmyndafræði`, a word mostly used of ideologies. Siggi, 2026-12-27: "Rename it to
      Hugmyndin".

**pH Títrun (`3-ar/ph-titration`)**, wording drafted by Claude

- [ ] **Stig 3's four places on a curve are a new titration:** 20,0 mL of 0,100 M maurasýra with 0,100 M KOH. They were
      ediksýra with NaOH, whose pH at the same four places is printed in Nærmynd, `Teiknaðu ferilinn` and Stig 1, so the
      answers could be read there. The titles are `Staður 1 af 4 á ferli maurasýru: upphafs-pH` and so on; they said
      `Títrunarferill 1/4` with no curve on the screen.
- [ ] **Stig 1's note belongs to the option picked.** There was one note for a question, so a student who chose the falling
      curve was told about a weak acid. Each is now worded as the mistake, since the panel prints it after `Algeng villa:`.
      Such as `Að víxla sýrunni og basanum. Ferill sem byrjar hátt og lækkar sýnir basa í flöskunni og sýru í búrettunni.`,
      `Að halda að pH sé alltaf 7 við jafngildispunkt. Svo er aðeins þegar bæði sýran og basinn eru sterk.`,
      `Að halda að veika sýran ein sé stuðpúði. Stuðpúði þarf líka samoka basann, og hann myndast fyrst þegar basa er bætt við.` and
      `Að halda að einu gildi hvaða litvísir er notaður. Metýlappelsínugult skiptir til dæmis um lit við pH 3,1–4,4, löngu fyrir jafngildispunktinn þegar ediksýra er títruð með NaOH.`
- [ ] **Stig 1 opens on what a titration is,** `Um hvað snýst títrun?`, and names the points on a curve before it asks about
      them. New: `Hálfjafngildispunktur` `er þar sem komið er helmingur af því rúmmáli sem þarf til að ná jafngildispunkti. Þá hefur helmingur sýnisins hvarfast.`
      Over the curves to choose from: `Lóðrétti ásinn er pH, sá lárétti rúmmál títrantsins. Punktalínan er við pH 7.`
- [ ] **`klofnar`** for `jónast` in Stig 1, as in Nærmynd and Sýrufastinn. The book writes `jónast` for a strong acid.
- [ ] **A litvísir's colours are named by pH,** such as `undir 4,4` and `yfir 6,2` for metýlrautt. They said `Súr` and `Basísk`, but
      metýlrautt is yellow at pH 6,5, which is acidic.
- [ ] **Stig 2:** one press on `Halda inni til að hella` pours 0,1 mL; it did nothing until held. The instruction is
      `Bættu við títranti, og dropa fyrir dropa (+0,05 mL) þegar pH fer að breytast hratt.` and
      `Þegar liturinn í flöskunni breytist og helst er komið að endapunktinum: skráðu hann.` Under the answer
      it now says when the student also poured past the colour change:
      `Þú fórst … mL fram yfir litaskiptin.` or `Þú stöðvaðir … mL áður en litaskiptin byrjuðu.`
- [ ] **Stig 3's look-up tables** say what their letters are: `C er styrkur og V rúmmál, 1 er sýran og 2 er basinn. Ef hlutfallið er annað þarf að reikna með mólfjölda.` and
      `Fjölvirk sýra hefur eitt pKₐ-gildi fyrir hvert H⁺ sem hún getur gefið frá sér.`
- [ ] **The menu.** `Lærðu um títrun sýru og basa, títrunarferla og litvísa`, the paragraph that begins
      `er aðferð til að finna óþekktan styrk lausnar.` and
      `Veldu litvísi, títraðu þar til hann skiptir um lit og reiknaðu styrk sýnisins út frá því.`
- [ ] **One set of colours for the curves** in all sections: the curve purple, the equivalence point brown, half-way green, the
      endpoint blue. They changed from screen to screen.
- [ ] **Nærmynd:** K_w is named, `er klofningsfasti vatns.`, where K_b is worked out, and
      `Hér er Henderson-Hasselbalch-jafnan reiknuð með fjölda agna, sem er námundaður. Undir ferlinum stendur pH reiknað með nákvæmum mólfjölda.`
- [ ] **Teiknaðu ferilinn** has a key for the student's sketch, `skissan þín`, and the game's margins on a phone.
- **Not changed:** the names of the sections, the references to the class's worksheet in Ediksýrutilraunin (C63) and the
  sketches and items of `Teiknaðu ferilinn` (C67).

**Leysnijafnvægi (`3-ar/leysnijafnvaegi`)**, wording drafted by Claude

- [ ] **Æfa's problems were changed, since Kanna printed all ten answers.** Kanna listed every salt with its Ksp and its
      solubility to three figures. It now lists eleven salts and says the solubility to one figure, such as `um 1 × 10⁻⁵ M`.
      Æfa asks about CuCO₃, FeCO₃, SrCO₃, CaF₂, PbF₂, Mn(OH)₂, PbCl₂, Ag₂CO₃, NiCO₃ and Ag₂SO₄, in that order, and no
      page before it gives an answer away. `Kopar(II)karbónat` and `Nikkel(II)karbónat` are new, with Brown's Ksp.
- [ ] **An answer rounded to two figures is right,** as the line under the fields now asks:
      `Fyrst talan með tveimur markverðum stöfum, svo veldisvísirinn. Bæði komma og punktur virka.`
      Until now some of them were outside the 2 % the game allows.
- [ ] **Every verdict in Æfa and Beita shows its working,** `Útreikningur`, such as
      `Hvarfstuðullinn Q er reiknaður eins og Ksp, en úr styrk jónanna eftir blöndun.` and `Q er aðeins minna en Ksp.`
- [ ] **Beita asks `Þessum lausnum er blandað saman. Fellur AgCl út?`** It asked `Er AgCl látið falla út?`, which reads as if
      somebody decides it. The word hlutfelling is explained before the order is asked for, and
      `Hvert fellur út fyrst? Ýttu á söltin í réttri röð.` The answer to the Mohr pair ends
      `Ksp er aðeins hægt að bera beint saman þegar hlutfall jónanna er það sama í söltunum.`
- [ ] **Kanna:** `Torleyst salt leysist líka, bara mjög lítið. Veldu sölt og berðu þau saman.`, with mólarleysni and
      leysnimargfeldi explained where they first stand. By the slider: `Bættu Cl⁻ út í, jón sem er líka í saltinu`,
      `Jónin kemur úr öðru salti, sem er auðleyst. Fylgstu með leysninni.` and
      `Lograkvarði: hver merkt tala er 1 000 sinnum stærri en sú næsta til vinstri.`
- [ ] **The line where the two books differ (your decision 121) is reworded,** since a student does not know who Brown is:
      `Íslenska kennslubókin gefur annað Ksp. Hér er notað gildið úr ensku kennslubókinni (Brown).`
- [ ] **What Kanna says about each salt** is shorter, such as
      `Hlutfallið er 2:1. Berðu það saman við AgCl: Ksp er lægra, en samt leysist meira af því.` and
      `Sjúklingur drekkur það fyrir röntgenmyndatöku þótt baríumjónir séu eitraðar. Það er óhætt af því að svo lítið leysist upp.`
- [ ] **Skilja:** `Mólarleysnin s er hve mörg mól af saltinu leysast upp í einum lítra af lausn.` stands in the step that
      introduces s, which had called it `ICE-taflan, bara stutt`. The two boxes are `Hvers vegna ekki kvaðratrótin?` and
      `Samjónahrif: hvers vegna leysnin minnkar`.
- [ ] **Nærmynd's pictures can be counted.** When solutions are mixed there are always seven of each ion, and
      `Myndin sýnir hve stór hluti fellur út.` In the Mohr titration `Hver kúla er 0,001 M af Cl⁻ eða CrO₄²⁻. Ag⁺ í lausninni er í mesta lagi 0,0001 M og er því ekki teiknuð.`
      The scene now says what a Mohr titration is for:
      `Með Mohr-títrun er styrkur Cl⁻ mældur: Ag⁺ er bætt út í þar til allt Cl⁻ er fallið út.`
- [ ] **The menu.** `Leysnireglurnar segja aðeins já eða nei. Þegar þú reiknar sérðu að svarið fer líka eftir því hve sterkum lausnum er blandað saman.`,
      `Sjáðu hve mikið leysist af „torleystum“ söltum, og hvernig það minnkar þegar önnur jónin er í lausninni fyrir.`,
      `Skref fyrir skref frá leysnimargfeldinu Ksp að mólarleysni, fyrir salt með hlutfallinu 2:1.` and, under the
      formulas, `s er mólarleysnin. Q er margfeldi jónastyrkjanna eins og Ksp, en reiknað úr blöndunni áður en nokkuð fellur út. c er styrkur og V rúmmál.`
- **Not changed:** the names of the phases, the colours in Nærmynd, and what C68 settled about the sixteen glasses.

**Varmafræði spámaður (`3-ar/thermodynamics-predictor`)**, wording drafted by Claude

- [ ] **The picture of entropy is of the reaction itself.** Every problem with the same sign showed the same picture and text.
      It now draws the gas before and after, `Fyrir: 4 mól af gasi`, `Eftir: 2 mól af gasi` and `Kúlurnar eru gasið, 4 fyrir hvert mól.`
      Under it stands why: `Mólum af gasi fjölgar. Gas hefur miklu meiri óreiðu en vökvi og fast efni.`,
      `Mólum af gasi fækkar.` or `Mól af gasi eru jafnmörg fyrir og eftir. Þá sést formerkið á ΔS° ekki á jöfnunni og er lesið úr töflu.`
      The protein has its own: `Umbrotið prótein hefur eina ákveðna lögun en óumbrotið getur haft ótal margar.`
- [ ] **Names of problems,** which said a method and not a reaction: `Uppgufun vatns`, `Suða vatns`, `Haber-aðferðin`,
      `Demantur verður að grafíti`, `Myndun ammoníaks`, `Myndun ammoníaks í verksmiðju`, `Myndun kolmónoxíðs`,
      `Sink í lausn koparjóna` and `Myndun brennisteinstríoxíðs`.
- [ ] **The problem's page:** `Tilvik 1:` for the four cases (it was `Atburðarás`), `Tilvikin fjögur`,
      `Læst frá fyrsta svari þar til lausnin birtist.` under the temperature, `Hvarfið er sjálfgengt undir þessu hitastigi`,
      and by the formulas `Veldu jafnvægi ef ΔG° er innan við 1 kJ/mól frá núlli og um leið innan við 0,5 % af ΔH°.` and
      `Tölurnar í kJ/mól eiga við jöfnuna eins og hún er skrifuð.`
- [ ] **The graph** fits each reaction, and its key ends `Halli línunnar er −ΔS°. Framlengd að 0 K sker hún y-ásinn í ΔH°.`
- [ ] **A wrong ΔG° that is none of the known mistakes:** `Margfaldaðu fyrst T og ΔS° og dragðu útkomuna svo frá ΔH°. Gættu að formerkjunum.`
      The line it replaces asked for a step the page has already done.
- [ ] **The two bars:** `← stuðlar að sjálfgengi`, `vinnur gegn því →` and
      `Allt í kJ/mól. ΔH° og ΔS° eru höfð óbreytt þótt hitastigið breytist, en −TΔS° breytist og ΔG° um leið.`
- [ ] **Kanna:** `Hvernig breytist ΔG° með hitastigi?` and `Hvað sést?`, which opens once the slider has been past 500 K.
- [ ] **ΔG° og K:** `Hringurinn í ΔG° merkir staðalaðstæður: gas við 1 bar og uppleyst efni í 1 M. ΔG án hringsins á við blönduna eins og hún er hverju sinni.`,
      `Við jafnvægi er ΔG = 0 og hvarfstuðullinn Q = K, og þá tengir þessi jafna þetta tvennt:` and
      `Í jöfnunni er náttúrulegi logrinn: notaðu ln og eˣ.` Two problems say where their numbers are from with
      `ΔH° og ΔS° eins og í Stigi 2`. The grey example in the first problem was its answer; it is `4,5` and `−3` now.
- [ ] **Gerist það af sjálfu sér?** `Séu óreiðubreytingarnar margfaldaðar með {−T} stendur eftir varmi kerfisins, ΔH, í stað umhverfisins. Þá er allt reiknað út frá kerfinu.`,
      with the temperature beside each verdict (`við 25 °C (T = 298 K)`), and
      `Þetta er annað lögmál varmafræðinnar: ferli er sjálfgengt ef óreiða kerfis (hér íssins) og umhverfis (hér herbergisins) vex samtals.`
- [ ] **Formerki ΔS** explains örástand where it stands: `Gas dreifist um allt rýmið sem það hefur, svo agnir þess geta raðast á margfalt fleiri vegu en agnir vökva eða fasts efnis: örástöndin eru fleiri.`
- [ ] **The menu.** The comparison of entropy with an untidy room is gone:
      `Óreiða kerfisins vex þegar agnir þess dreifast → ΔS > 0 er hagstætt.` The levels are
      `Einföld efnahvörf`, `Efnahvörf úr iðnaði og náttúru` and `Sami reikningur og spurning til umhugsunar`; Kanna is
      `Dragðu hitastigið og finndu hvar hvarfið hættir að vera sjálfgengt. Ekkert er metið.`
- **Not changed:** the names of the sections, the filled-in formula, and that the line and the umbreytingarhitastig
  stand there before the answer (your decision 109 (c)).

### C85. Blokkir lotukerfisins in Rafeindabygging (2026-12-28)

The first of the games and sections for EFNA3RL05 (Siggi, 2026-12-28: "All, in course order"), for
the review in week 1. The student walks the periodic table square by square until the s, p, d and f
blocks are found, reads how a configuration is counted off it, and then writes three
configurations, finds three elements from theirs and two from a pattern, and ends on two
exceptions. Claude drafted every word.

**Choices to confirm**

- [ ] **The name Blokkir lotukerfisins.** `Blokk` is the glossary's word for `block`.
- [ ] **The f rows run from La to Yb and from Ac to No,** as in Brown. The Icelandic book keeps La and
      Ac in group 3. The rule page tells students about the other layout.
- [ ] **The elements have the official names** you ruled on for the book on 20 November, `liþíum`
      among them. The older games still say `litíum`, at 21 places.
- [ ] **Should first-years be pointed to it?** The section is on the menu when the game is opened from the
      Year 1 list, but the line that names the EFNA2AT02 material leaves it out. Your first-year
      text does go on to Pr and Eu. The two exceptions are Ítarefni there, as Cr and Cu are.
- [ ] **Two exceptions are asked for, Mo and Au,** last of the ten, after a page that shows silfur.

**Wording to read**

- [ ] **The walk:** `Hvert fer næsta rafeind?`,
      `Hver reitur er einni rafeind meira en sá á undan. Finndu svæðin fjögur þar sem s, p, d og f fyllast, og fyrsta og síðasta reit hvers þeirra.`,
      `Síðasta rafeindin fór í 4f.`, `ófundið`, `hve breitt?` and, at the end,
      `Svæðin heita blokkir. Hver blokk er jafnbreið og undirhvolfið rúmar af rafeindum: 2, 6, 10 og 14. Helíum er í s-blokk þótt það standi hjá eðalgösunum.`
- [ ] **The rule:** `Byrjaðu á eðalgasinu á undan frumefninu og teldu reitina þaðan. Hver reitur er ein rafeind, og blokkin segir í hvaða undirhvolf hún fer.` and
      `Í s- og p-blokk er talan fyrir framan undirhvolfið sú sama og númer lotunnar. Í d-blokk er hún einum lægri og í f-blokk tveimur lægri.`
- [ ] **The other layout:** `Í sumum lotukerfum standa La og Ac í flokki 3 og f-raðirnar byrja á Ce og Th. Teldu La og Ac þá með f-röðunum.`
- [ ] **The exceptions:** `Nokkur frumefni fylgja ekki reglunni. Silfur er beint undir kopar í lotukerfinu og er eins og hann: ein rafeind er í d í stað s, svo að d er fullt.` and
      `Undantekningarnar eru fleiri, og engin einföld regla segir fyrir um þær allar.`
- [ ] **After a wrong answer** (`engine/blokkir.ts`):
      `[Xe] er á eftir frumefninu í lotukerfinu. Styttingin byrjar á eðalgasinu á undan því.`,
      `[Kr] stendur þegar fyrir 4s. Skrifaðu aðeins rafeindirnar sem bætast við.`,
      `5d er ekki að fyllast í 5. lotu. Talan fyrir framan d er einum lægri en númer lotunnar.`,
      `Eru allir reitirnir taldir, líka í röðunum tveimur neðst?`,
      `Þetta gefur reglan, en frumefnið er ein af undantekningunum.` and
      `Lotan og blokkin eru réttar, en ekki sætið í blokkinni.`
- [ ] **The patterns:** `Finndu eitt frumefni sem hefur gildisrafeindir með þessu mynstri.` over `ns² np⁴` and
      `ns² (n − 1)d²`, and
      `Þóríum er undantekning: reglan gæfi 5f², en rafeindirnar tvær eru í 6d.`

**Hand checks**

- [ ] On a phone the whole table is on screen, so a square is about 18 by 24 px. Four arrows under it
      move the pick. Is that comfortable to use?
- [ ] With a screen reader: each square reads its name, symbol and atomic number, and the card under
      the table reads the configuration after each step of the walk.

### C86. Names and order of the sections, and `viðfangsefni` (2026-12-28)

Siggi, 2026-12-28: "The "Stig" element is left over from earlier versions that were more "gamified""
and "do a quick review of the order of panels in each topic and make sure they are in a logical
order, representing natural progression within each topic." He approved every name and place below
on a decision card the same day ("Use both"), and `Viðfangsefni` for `leikir` on another. The rules
are in `docs/game-ux-standard.md`, under Menu.

The names in the tables are approved. **What was drafted by Claude and wants a read** is listed
under each year.

**Older blocks here still say `Stig 1`, `Skilja`, `Æfa` and `Beita`.** The tables say what each is
called now.

- [ ] **`Viðfangsefni`**, in every place that said `leikur`: `Fleiri viðfangsefni` in every game, on
      the front page `8 viðfangsefni` under a year and `Öll viðfangsefni`, and the sentences around
      them. An entry the game cannot read is now asked for again with
      `Þetta er ekki hægt að lesa sem tölu` in place of `Þetta les leikurinn ekki sem tölu`.

**Year 1**

| Game                  | Was                                        | Is now                                   |
| --------------------- | ------------------------------------------ | ---------------------------------------- |
| Einingagreining       | Stig 0: Markverðir stafir                  | Markverðir stafir (Æfing, before part 3) |
|                       | Stig 1: Hugtök                             | 1. Umreikningsstuðlar                    |
|                       | Stig 2: Beiting                            | 2. Stuðlar í keðju                       |
|                       | Stig 3: Útreikningar                       | 3. Lengri dæmi og villuleit              |
| Lotukerfið            | Stig 3: Atómbygging                        | 1. Atómbygging (before Mynstrið)         |
|                       | Stig 1: Þekkja frumefni                    | 2. Þekkja frumefni                       |
|                       | Stig 2: Flokkar og lotubundnir eiginleikar | 3. Flokkar og lotubundnir eiginleikar    |
| Nafnakerfið           | Stig 1: Grunnreglur                        | 1. Grunnreglur                           |
|                       | Stig 2: Æfing með leiðsögn                 | 2. Frá formúlu til nafns                 |
|                       | Stig 3: Byggja nöfn                        | 3. Byggja nöfn                           |
| Stilla efnajöfnur     | Stig 1: Einfaldar jöfnur                   | 1. Atómin talin                          |
|                       | Stig 2: Miðlungs jöfnur                    | 2. Fleiri frumefni í jöfnu               |
|                       | Stig 3: Erfiðar jöfnur                     | 3. Brunajöfnur og lengri jöfnur          |
| Mólhugtakið           | Stig 1: Mólmassi                           | 1. Mólmassi                              |
|                       | Stig 2: Mól-umbreytingar                   | 2. Í mól og til baka                     |
|                       | Stig 3: Samþætt æfing                      | 3. Dæmi í þremur skrefum                 |
| Reynsluformúlur       | 2. Skilja                                  | 1. Frá massa að formúlu                  |
|                       | 3. Æfa                                     | 2. Reikna reynsluformúlu                 |
|                       | 4. Beita                                   | 3. Sameindaformúla og bruni              |
| Takmarkandi hvarfefni | Stig 1: Grunnhugtök                        | 1. Hvort klárast fyrst?                  |
|                       | Stig 2: Leiðbeind æfing                    | 2. Hve mikið myndast?                    |
|                       | Stig 3: Meistarapróf                       | 3. Heimtur í grömmum                     |
| Útfellingarhvörf      | 2. Skilja                                  | 1. Leysnireglur og jónajöfnur            |
|                       | 3. Æfa                                     | 2. Auðleyst eða torleyst?                |
|                       | 4. Beita                                   | 3. Nettójónajafnan                       |
| Lausnir               | Stig 0: Rafkleyfi                          | Rafkleyfi (Æfing)                        |
|                       | Stig 1: Hugtök                             | 1. Styrkur lausnar                       |
|                       | Stig 2: Rökstuðningur                      | 2. Hvað breytir styrk og leysni?         |
|                       | Stig 3: Útreikningar                       | 3. Reikna styrk og þynningu              |
| Einingakeðjan         | 2. Skilja                                  | 1. Hlutfall sem brot                     |
|                       | 3. Æfa                                     | 2. Keðjur í tveimur skrefum              |
|                       | 4. Beita                                   | 3. Lengri keðjur með efnajöfnum          |

`1. Kanna` is `Kanna` everywhere. The cards that moved: in Einingagreining `Hittni og nákvæmni` and
`Markverðir stafir` stand together before part 3; in Lotukerfið `1. Atómbygging` stands before
Mynstrið; in Útfellingarhvörf Kanna stands before Nærmynd.

- [ ] **Sentences in Year 1 that named a section**, reworded with it: Einingagreining's
      `Næsta skref: Stuðlar í keðju.`, `Á þessar reglur reynir aftur í 3. hluta.`,
      `Hvað gerist í þessum hluta?` and `Af hverju þessi hluti?`; Lausnir's
      `Það er styrkur, og um hann er næsti hluti, Styrkur lausnar.`; Útfellingarhvörf's
      `Í 1. hluta finnur þú hvað ræður því.` and `reglurnar sem koma í 1. hluta`; Reynsluformúlur's
      `Eftir það er reiknað eins og í 2. hluta: mól, hlutfall, lágstafur.`
- [ ] **Lines on the menu that would have repeated the new name**, reworded: Einingagreining's
      `Finndu villur, veldu stystu leiðina og reiknaðu í fleiri skrefum` and
      `Hversu nákvæm er mælingin, og hvernig skrifarðu það niður?`; Mólhugtakið's
      `Finndu mólmassann, farðu í mól og þaðan í svarið.`; Reynsluformúlur's
      `Fjögur skref, sýnd með einu efni: ryði.`; Takmarkandi hvarfefni's
      `Teldu eindirnar á myndunum og finndu takmarkandi hvarfefnið.`; Útfellingarhvörf's
      `Segðu til um hvort efnið leysist í vatni, og hvaða regla ræður því.`

**Year 2**

| Game                 | Was                                  | Is now                           |
| -------------------- | ------------------------------------ | -------------------------------- |
| Lögmál Hess          | Varmamælingar og tengjaorka          | Varmamælingar (before part 1)    |
|                      |                                      | Tengjaorka (after part 3)        |
|                      | Stig 1: Skilningur                   | 1. Formerki ΔH og reglurnar tvær |
|                      | Stig 2: Þrautir                      | 2. Jöfnur lagðar saman           |
|                      | Stig 3: Útreikningar                 | 3. ΔH úr myndunarvermi           |
| Lífræn nafnagift     | Stig 1: Grunnreglur                  | 1. Forskeyti og viðskeyti        |
|                      | Stig 2: Nefna sameindir              | 2. Alkanar, alkenar og alkýnar   |
|                      | Stig 3: Hagnýtar sameindir           | 3. Fimm virknihópar              |
| Hvarfhraði           | Stig 1: Hraðahugtök                  | 1. Áhrif á hvarfhraða            |
|                      | Stig 2: Hraðalögmál                  | 2. Hraðalögmál                   |
|                      | Stig 3: Hvarfgangur                  | 3. Hvarfgangur                   |
| Rafeindabygging      | Stig 1: Skammtatölur                 | 1. Skammtatölur                  |
|                      | Stig 2: Rafeindasmíð                 | 2. Rafeindaskipan                |
|                      | Stig 3: Lotukerfi og rafeindir       | 3. Lotukerfi og rafeindir        |
| Oxun og afoxun       | Stig 1: Oxunartölur                  | 1. Oxunartölur                   |
|                      | Stig 2: Greina redox-hvörf           | 2. Greina redox-hvörf            |
|                      | Stig 3: Stilla redox-jöfnur          | 3. Stilla redox-jöfnur           |
| Lewis-formúlur       | Stig 1: Gildisrafeindir              | 1. Gildisrafeindir               |
|                      | Stig 2: Teikna Lewis-formúlur        | 2. Teikna Lewis-formúlur         |
|                      | Stig 3: Formleg hleðsla og vokmyndir | 3. Formleg hleðsla og vokmyndir  |
| VSEPR-rúmfræði       | Stig 1: VSEPR-kenning                | 1. VSEPR-kenning                 |
|                      | Stig 2: Spá fyrir um lögun           | 2. Spá fyrir um lögun            |
|                      | Stig 3: Svigrúmablöndun og skautun   | 3. Svigrúmablöndun og skautun    |
| Millisameindakraftar | Stig 1: Greina kraftana              | 1. Greina kraftana               |
|                      | Stig 2: Raða eftir eiginleikum       | 2. Raða eftir eiginleikum        |
|                      | Stig 3: Flókin greining              | 3. Skýra eiginleika efna         |

The cards that moved: in Hvarfhraði Nærmynd and Heildað hraðalögmál og Arrhenius stand after part 2;
in Oxun og afoxun Málmatilraunin stands before Kerspenna, which is Ítarefni; in Millisameindakraftar
Hvar verkar vetnistengið? stands after part 1, and Nærmynd, Fasabreytingar og fasarit and Leysni
after part 3. The menus say `N af 3 hlutum lokið`.

- [ ] **Tengjaorka has six problems, four of them new.** The card it came from had three on bond
      energy. One of them, H₂ + Cl₂, was already worked out on the teaching page, so the same reaction
      with bromine stands in its place. The other new ones are ethene with hydrogen, methane with
      iodine and ethene burnt, all from the book's exercises after chapter 7. The last carries this
      line under its solution, since the estimate is far off there:
      `Úr myndunarvermi fæst −1323 kJ. Tengin í CO₂ eru sterkari en meðalgildið fyrir C=O, svo matið víkur hér talsvert frá.`
- [ ] **Its teaching page has a new box,** `Að telja tengin`:
      `Hvert tengi er talið jafnoft og það kemur fyrir í jöfnunni, með stuðlunum: í 2NH₃ eru sex N–H-tengi. Tengi sem er bæði í hvarfefni og myndefni má sleppa.`
- [ ] **What a wrong count is told there:** `Tvær HBr-sameindir myndast, svo tvö H–Br-tengi.`,
      `Í etani er eintengi milli kolefnisatómanna. Það telst með tengjunum sem myndast þegar tvítengið er talið rofið.`,
      `Tvö vetnisatóm bætast við, svo tvö C–H-tengi myndast.`,
      `Þrjú af fjórum C–H-tengjum metans eru enn í CH₃I. Aðeins eitt rofnar.`,
      `Í hverri CO₂-sameind eru tvö C=O-tengi, og sameindirnar eru tvær.` and
      `Í hverri H₂O-sameind eru tvö O–H-tengi, og sameindirnar eru tvær.`
- [ ] **A result from the old card** was out of ten and fits neither new card, so both say `Lokið`
      until they are played.
- [ ] **Lines on the menu,** reworded where they repeated the new name: Lögmál Hess's
      `Reiknaðu varma úr hitabreytingu, með og án varmamælis.` and
      `Mettu ΔH út frá tengjunum sem rofna og tengjunum sem myndast.`; Hvarfhraði's
      `Styrkur, hitastig, hvatar og yfirborð` and `Sjáðu hvernig hver þáttur breytir hraðanum.`;
      Millisameindakraftar's
      `Skoðaðu sameind og veldu alla krafta sem verka á milli hennar og annarra eins.` and
      `Berðu saman tvö efni og veldu rökin sem skýra muninn á þeim.`
- [ ] **Sentences that named a section:** Lögmál Hess's
      `Um hana er fyrsti hlutinn, Formerki ΔH og reglurnar tvær.`; Lewis-formúlur's
      `Í 3. hluta sérðu hvernig slík jón er teiknuð, með vokmyndum.`,
      `Í 3. hluta, Formleg hleðsla og vokmyndir, er fjallað um hvernig slíkum jónum er lýst.` and
      `Í 3. hluta sérðu hvers vegna ein formúla er betri en önnur.`; VSEPR-rúmfræði's
      `Í 1. hluta, VSEPR-kenning, er farið yfir lögunina skref fyrir skref.`; Millisameindakraftar's
      `Næst greinir þú hvaða kraftar verka í hverju efni.`; Rafeindabygging's
      `Rafeindaskipan frumefnis lýsir þessari röðun, og um hana er fjallað í hlutunum sem á eftir koma.`;
      and on Rafeindabygging's card in the Year 1
      list `Rafeindaskipan, Lotukerfi og rafeindir og Gildisrafeindir og jónir`.

**Year 3**

| Game                | Was                     | Is now                                       |
| ------------------- | ----------------------- | -------------------------------------------- |
| Gaslögmál           | Stig 1: Kjörgaslögmálið | 1. Kjörgaslögmálið                           |
|                     | Stig 2: Sérstök tilvik  | 2. Boyle, Charles og Gay-Lussac              |
|                     | Stig 3: Fleiri lögmál   | 3. Fleiri lögmál                             |
|                     | Gasblöndur og efnahvörf | 4. Gasblöndur og efnahvörf                   |
| Jafnvægisfastinn    | 2. Skilja               | 1. Stæðan fyrir K                            |
|                     | 3. Æfa                  | 2. Kc, Kp og hvarfstuðullinn Q               |
|                     | 4. Beita                | 3. Reikna með ICE-töflu                      |
| Sýrufastinn         | 2. Skilja               | 1. Sýrufastajafnan                           |
|                     | 3. Æfa                  | 2. pH veikrar sýru                           |
|                     | 4. Beita                | 3. Ka, Kb og klofnunarhlutfall               |
| Stuðpúðasmíði       | Stig 1: Hugmyndin       | 1. Hugmyndin                                 |
|                     | Stig 2: Útreikningar    | 2. Henderson-Hasselbalch-jafnan              |
|                     | Stig 3: Hönnun          | 3. Stuðpúði úr birgðalausnum                 |
| pH Títrun           | Stig 1: Skilningur      | 1. Títrunarferlar og litvísar                |
|                     | Stig 2: Framkvæmd       | 2. Títrun með litvísi                        |
|                     | Stig 3: Útreikningar    | 3. Styrkur og pH í títrun                    |
| Leysnijafnvægi      | 1. Kanna                | Hve mikið leysist? (Kanna, before Nærmynd)   |
|                     | 2. Skilja               | 1. Frá Ksp til mólarleysni                   |
|                     | 3. Æfa                  | 2. Reikna mólarleysni og Ksp                 |
|                     | 4. Beita                | 3. Botnfall þegar lausnum er blandað         |
| Varmafræði spámaður | Kanna                   | ΔG° og hitastig (Kanna, right before part 1) |
|                     | Stig 1: Auðvelt         | 1. Reikna ΔG°                                |
|                     | Stig 2: Miðlungs        | 2. Hvörf úr iðnaði og náttúru                |
|                     | Stig 3: Erfitt          | 3. Hvað segir ΔG° okkur?                     |
|                     | ΔG° og K                | 4. ΔG° og K                                  |

Jafnvægisstjóri's menu is as it was. The other cards that moved: in Jafnvægisfastinn and Sýrufastinn
Nærmynd stands after Kanna, since each gives the answer Kanna asks for; in Sýrufastinn
Sýrur, basar og pH stands first; in Varmafræði spámaður Formerki ΔS stands before ΔG° og hitastig.
Keppnishamur's buttons and its bar carry the parts' names, such as `Keppnishamur: Kjörgaslögmálið`.
The menus say `N af 3 hlutum lokið`, and `N af 4` in Gaslögmál and Varmafræði spámaður, whose fourth
part is counted too. The heading `Fjórir áfangar` is gone.

- [ ] **Lines on the menu,** reworded where they repeated the new name: Gaslögmál's
      `Tvær stærðir breytast, hinar eru fastar` and
      `Þú velur fyrst lögmálið sem á við og reiknar svo.`; Jafnvægisfastinn's
      `Hvernig hún er skrifuð, munurinn á Kc og Kp og á Q og K, tengd jafnvægi og ICE-taflan.` and
      `Finndu hvar blandan endar, fyrst í styrk og svo í hlutþrýstingi.`; Sýrufastinn's
      `ICE-taflan sett upp, og hvaðan nálgunin kemur.` and
      `Blönduð dæmi. Í sumum þeirra bregst nálgunin.`; Stuðpúðasmíði's
      `Fyrst hlutfallið, svo massinn` and `Rúmmál í stað massa`; pH Títrun's
      `Stutt skýring og sjö spurningar` and `Níu reikningsdæmi`
- [ ] **The same in the two games with most of them:** Leysnijafnvægi's
      `Sölt sem kallast torleyst leysast samt svolítið. Sjáðu hvernig það minnkar þegar önnur jónin er í lausninni fyrir.`,
      `Eitt salt með hlutfallinu 2:1, reiknað skref fyrir skref.`,
      `Tíu dæmi. Önnur talan er gefin og þú reiknar hina.` and
      `Berðu Q saman við Ksp og segðu til um hvort nokkuð fellur út.`; Varmafræði spámaður's
      `Stilltu hitann með sleða og fylgstu með grafinu`,
      `Finndu hvar hvarfið hættir að vera sjálfgengt. Ekkert er metið.` and
      `Sami reikningur við ólíkan hita`
- [ ] **Sentences that named a section:** Stuðpúðasmíði's `Í 2. hluta reiknar þú hlutfallið.`,
      `Í 1. hluta fannst þú rétta blöndu með því að prófa.` and
      `Í 2. hluta vigtaðir þú hrein efni.`; pH Títrun's
      `Í 3. hluta er spurt um pH-gildin sjálf á fjórum slíkum stöðum í annarri títrun.`;
      Sýrufastinn's `og um hann er fjallað í hlutum 1 til 3 á valmyndinni.`;
      Leysnijafnvægi's `skýringin kemur í 1. hluta`; Varmafræði spámaður's
      `ΔH° og ΔS° eins og í 2. hluta`, `reiknað í hlutum 1 til 3` and `Þetta reiknar þú í hlutum 1 til 3.`

### C87. Lotubundnir eiginleikar, the first new game for EFNA3RL05 (2026-12-28)

A game of its own for weeks 2 and 3 of EFNA3RL05 (Siggi, 2026-12-28: "All, in course order"). Kanna,
six numbered parts, the practice Óþekkt frumefni and Ljós frá örvuðum rafeindum. What each holds and
where its numbers come from is in `apps/games/3-ar/lotubundnir-eiginleikar/README.md`. Claude drafted
every word.

**Choices to confirm**

- [ ] **Two headings on the Year 3 page.** The course plans give codes and no names, so
      `Gas, jafnvægi, sýrur og basar` (EFNA3JL05) and
      `Lotubundnir eiginleikar, rafefnafræði og kjarnaefnafræði` (EFNA3RL05, `valáfangi á vorönn`) are
      Claude's. What should they say?
- [ ] **The elective's Námsleiðin** is Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun, and
      grows with the course's next games. The two second-year games keep the line they had.
- [ ] **How near is near enough:** 0,05 on a value from Slater's rule, 0,3 for a point on the graph.
- [ ] **The third line on the graph** is a computed one (Clementi and Raimondi, 1963), called
      `nákvæmari útreikningur, gerður í tölvu`. The students tell it from Slater's by its shape.
- [ ] **Nobody marks the explanation in the student's own words.** The page says so, and a model answer
      opens beside it.
- [ ] **Natríum is the only metal whose flame colour is named,** so that the lab keeps the others.
- [ ] **K has the same number as Na by Slater's rule,** as the class is taught it, though its outer
      electron is one shell further out. The game asks why the number alone does not settle the size.

**Found in the Icelandic book**

- [ ] **The figure of electron affinities in kafli 6 (`m68735`) prints −20 for S,** where other sources
      have about −200. The game leaves S out of that part. Is it a misprint to correct in the book?

**Wording to read**

- [ ] **Virk kjarnhleðsla:** `Hleðslan sem gildisrafeind finnur þá í raun heitir virk kjarnhleðsla` and
      `Innri rafeindir skerma kjarnann`. The words `skerma` and `skermun` stand for screening
      throughout, and `skermunin S` for Slater's sum.
- [ ] **Slater's rule:** `Á sama hvolfi`, `Á næsta hvolfi fyrir innan`, `Enn innar`, and
      `Rafeindin skermar ekki sjálfa sig.`
- [ ] **The four methods' names on the graph:** `einfalda aðferðin`, `regla Slaters`,
      `nákvæmari útreikningur`, `1s-rafeindir`.
- [ ] **The model answers** (`EXPLAIN` in `src/data/linurit.ts`), such as
      `Ysta rafeindin í Na er á nýju hvolfi. Allar tíu rafeindirnar á fyrsta og öðru hvolfi eru nú á milli hennar og kjarnans og skerma hana.`
      Are they what you would accept on a test?
- [ ] **Metals and oxides:** `Málmeiginleikar aukast því niður eftir flokki og minnka til hægri í lotu.` and
      `Oxíð sem leysist ekki í vatni sýnir samt hvort það er basískt eða súrt: það hvarfast við sýru eða basa.`
- [ ] **Light:** `Orkan sem rafeindin missir fer út sem ein ljóseind.` and
      `Hvert frumefni hefur sín orkustig og því sína liti, og þess vegna má þekkja málm á litnum sem hann gefur loga.`
- [ ] **What a wrong answer is told** (the `why` and `slip` lines in `src/data/`).

**Hand checks**

- [ ] On a phone: setting the points on the graph with a finger, and the slider in the light section.
- [ ] With a screen reader: each point on the graph is a slider that reads the element and its value.

### C95. Whole redox equations in Oxun og afoxun, and the elective's two borrowed games (2026-12-28)

For weeks 4 and 5 of EFNA3RL05. Two practices, `Jöfnur í súrri lausn` and `Jöfnur í basískri lausn`,
each with a page to try things on, the book's worked example and three equations in five steps. The
Year 3 page lists Rafeindabygging and Oxun og afoxun under the elective. What they hold is in
`apps/games/2-ar/redox-reactions/README.md`. Claude drafted every word.

**Choices to confirm**

- [ ] **Both practices are marked `Ítarefni` for EFNA2EH05,** as Kerspenna is, since the second-year
      handout stops at half-reactions. Opened from the Year 3 page nothing is marked.
- [ ] **In base the equation is balanced as in acid first** and OH⁻ added at the end, as both books do it.
- [ ] **An equation that balances but is not in lowest numbers** is asked for again and uses no try.
- [ ] **The six equations:** Cu + NO₃⁻, Cl⁻ + MnO₂ and SO₂ + MnO₄⁻ in acid; SO₃²⁻ + MnO₄⁻, Zn + Ag₂O and
      Zn + NO₃⁻ in base. Would you rather have others?

**Wording to read**

- [ ] The five hints, such as `Farðu alltaf í sömu röð. Stilltu fyrst frumefnið sem breytir um oxunartölu,
svo O með H₂O, svo H með H⁺ og loks hleðsluna með e⁻.`
- [ ] The Year 3 lines on the two menus: `Námsefni EFNA3RL05: upprifjun, og svo Blokkir lotukerfisins.`
      and `Námsefni EFNA3RL05: oxunartölur, hálfhvörf, jöfnur í súrri og basískri lausn og kerspenna.`

**To check after a deploy**

- [ ] Play one equation through on a phone: are the − and + buttons easy to hit?

### C96. Galvaníker, the second new game for EFNA3RL05 (2026-12-28)

For weeks 5 to 8 and 10 of EFNA3RL05. Kanna, six numbered parts, Hvenær stöðvast kerið? and the
practice Hvað er að kerinu?. What each holds and where its numbers come from is in
`apps/games/3-ar/galvaniker/README.md`. Claude drafted every word.

**Choices to confirm**

- [ ] **No virtual cell to build,** since the trying is the point of your lab. The game trains the
      calculation before that lesson, and Hvað er að kerinu? the search for faults after it.
- [ ] **E° is the Icelandic book's, to two decimals,** printed beside each task. Brown's table differs by a
      few hundredths for some couples, so a student with Brown open sees other numbers.
- [ ] **Kerritun leaves out (s) and (aq),** and the page says so. Do you want them written?
- [ ] **How near is near enough:** 15 % on K, 1 % on ΔG°, 0,02 V on a voltage and 0,1 on a pH.
- [ ] **The Nernst equation is shown with log and 0,0592 V only.** The form with ln is not in the game.
- [ ] **Batteries are left out,** and Rafgreining gets a game of its own.
- [ ] **The metals in Hvað er að kerinu?** are Zn, Cu and Al. Which metals does your class have in the lab?

**Wording to read**

- [ ] **The parts' names:** `1. Kerið`, `2. Kerritun`, `3. Oxarar og afoxarar`, `4. Kerspenna, ΔG° og K`,
      `Hvenær stöðvast kerið?`, `5. Nernst-jafnan`, `6. Tæring` and `Hvað er að kerinu?`.
- [ ] **Where the zero is:** `Tölurnar breytast en bilin aldrei, svo núllið má vera hvar sem er. Samið var um vetni.`
- [ ] **The salt bridge:** `Rafeindir fara um vírinn en jónir um saltbrúna.` and
      `Báðar lausnir haldast óhlaðnar.`
- [ ] **An empty cell:** `Spennan segir hve langt hvarfið á eftir að jafnvægi.` and
      `Kerið er tómt þegar Q = K.`
- [ ] **Rust:** `Galvaníker sem enginn setti saman`, `Katóðuvörn`, `Galvanísering` and
      `Járnið er tengt við málm með lægra E°. Hann verður anóða og eyðist í stað járnsins, og kallast því fórnaranóða.`
- [ ] **What a wrong answer is told** (the `why` and `slip` lines in `src/data/`).

**Hand checks**

- [ ] On a phone: writing a line of kerritun from the pieces, and the power of ten beside a K.
- [ ] With a screen reader: the line of kerritun reads its signs as `eitt strik`, `tvö strik` and `komma`.

### C97. Rafgreining, the third new game for EFNA3RL05 (2026-12-28)

For week 10 of EFNA3RL05. Kanna, four numbered parts and the search Hvað ræður massanum?. What each
holds and where its numbers come from is in `apps/games/3-ar/rafgreining/README.md`. Claude drafted
every word.

**Choices to confirm**

- [ ] **What reacts in water is read from E° at staðalaðstæður,** with Cl⁻ as the one exception and its
      reason in a sentence. The word yfirspenna is not in the game. Do you want it named?
- [ ] **How near is near enough:** 2 % on a mass, a time, a current, a volume and an energy.
- [ ] **A mole of gas is 22,4 L,** as in Mólhugtakið. Brown's tasks often give other conditions, which
      call for kjörgaslögmálið. Should one task do that?
- [ ] **Ál:** the task on energy uses 4,5 V and lets no electron go to waste, which gives 13,4 kWh for a
      kilogram. The menu says that smelters use a large part of the electricity made in Iceland and
      gives no number.
- [ ] **No lab.** If the class plates something in week 10, tell Claude what is measured, and the game
      can follow that procedure.

**Wording to read**

- [ ] **The parts' names:** `1. Rafkerið`, `2. Vatnslausnir`, `Hvað ræður massanum?`,
      `3. Frá straumi til massa` and `4. Rafhúðun og ál`.
- [ ] **The two electrodes:** `Oxun er við anóðu og afoxun við katóðu, alveg eins og í galvaníkeri.` and
      `Formerkin eru hins vegar öfug: hér er katóðan mínus.`
- [ ] **Which reacts:** `Það verður sem þarf minnsta spennu.`,
      `Málmjónir fyrir ofan vatn í töflunni verða að málmi.` and
      `Ef málmurinn er neðar kemur vetni úr vatninu í staðinn.`
- [ ] **The charge:** `Massinn fer eftir straumi sinnum tíma.` and `Straumurinn telur rafeindirnar`.
- [ ] **What a wrong answer is told** (the `why` and `slip` lines in `src/data/`).

**Hand checks**

- [ ] On a phone: the spoon in Hvað ræður massanum? gets thicker, and the row of figures under it is
      easy to read.

### C98. Kjarnahvörf, the fourth new game for EFNA3RL05 (2026-12-28)

For week 11 of EFNA3RL05. Kanna, five numbered parts and the search Úranröðin. What each holds and
where its numbers come from is in `apps/games/3-ar/kjarnahvorf/README.md`. Claude drafted every word;
the nuclear terms are the ones ruled for the book, and `ordabok.md` now has them.

**Choices to confirm**

- [ ] **The chart has protons across and neutrons up,** as Brown's does. The Icelandic book has them the
      other way round.
- [ ] **The order:** stability first, then the kinds of decay, so that a decay is seen as a way back to
      the belt. The Icelandic book starts there too, but Brown with the equations.
- [ ] **Counting a series:** the game counts þóríum-232 to blý-208 and radon-222 to blý-206. Is that
      enough beside Brown's own?
- [ ] **How exact:** a neutron count read off the chart may be 7 off, and n/p 0,01.
- [ ] **Áhrif geislunar á líkamann (21.9)** is not in the game, as the course plan leaves it out. One item
      asks why radon is dangerous.

**Wording to read**

- [ ] **The parts' names:** `1. Kjarnajöfnur`, `2. Stöðugir kjarnar`, `3. Tegundir sundrunar`,
      `Úranröðin`, `4. Geislasundrunarraðir` and `5. Frumefnabreytingar`.
- [ ] **Why neutrons are needed:** `Róteindirnar hrinda hver annarri frá sér og nifteindirnar bæta við
aðdráttinn.` The name sterki kjarnakrafturinn stands in one explanation.
- [ ] **The belt:** `Óstöðugur kjarni færist nær beltinu með því að breyta sér.`
- [ ] **Words for what happens:** `sundrast með betasundrun`, `sendir frá sér alfaeind`, `skotið á`.
- [ ] **What a wrong answer is told** (the `why` and `slip` lines in `src/data/`).

**Hand checks**

- [ ] On a phone: the two small numbers before a symbol are easy to read, in the equations and on the
      buttons.
- [ ] With a screen reader: an equation is read out in an order that makes sense.

### C99. Helmingunartími, the fifth new game for EFNA3RL05 (2026-12-28)

For week 12 of EFNA3RL05. Kanna, five numbered parts and the search Klukkan í berginu. What each holds
and where its numbers come from is in `apps/games/3-ar/helmingunartimi/README.md`. Claude drafted
every word.

**Choices to confirm**

- [ ] **Teknetín-99m has the half-life 6,0 klst.** The book's appendix prints 8,01, in the English
      original too, but the nuclear data say 6,01.
- [ ] **The letter k,** as in the class's book and tests. The Icelandic book writes λ, and one line in
      part 2 says that it is the same.
- [ ] **The class's tests say `hrörnun` and `hrörnunarfasti`.** The game says `geislasundrun` and
      `sundrunarstuðull`, as ruled for the book.
- [ ] **How exact:** 2 % for a calculated answer, 1 % where whole half-lives give it, and 1,2 days for
      the half-life read off the graph.
- [ ] **Dating with kalíum and argon** is explained in one task and not calculated.

**Wording to read**

- [ ] **The parts' names:** `1. Helmingað í huganum`, `2. Reiknað með sundrunarstuðli`,
      `3. Virkni og mælingar`, `4. Aldur með kolefni-14`, `Klukkan í berginu` and `5. Aldur bergs`.
- [ ] **Chance:** `Enginn getur sagt hvenær tiltekinn kjarni sundrast` and `Kjarni eldist ekki.`
- [ ] **On the menu:** that radon is low in Iceland and that the oldest rock is about 16 million years.
- [ ] **Words for what happens:** `sundrast`, `klukkan fer af stað`, `lokaefni`, `talning`.
- [ ] **What a wrong answer is told** (the `why` and `slip` lines in `src/data/`).

**Hand checks**

- [ ] On a phone: the slider and its two buttons in Kanna and Klukkan í berginu are easy to use.
- [ ] With a screen reader: the slider reads out the time that has passed, with its unit.

### C100. Kjarnorka, the sixth new game for EFNA3RL05 (2026-12-28)

For week 13 of EFNA3RL05, and the last of the six. Kanna, five numbered parts and the searches
Bindiorkuferillinn and Keðjuhvarfið. What each holds and where its numbers come from is in
`apps/games/3-ar/kjarnorka/README.md`. Claude drafted every word.

**Choices to confirm**

- [ ] **`Bindiorka á hverja kjarnaeind`** follows the later ruling for nucleon (2026-10-29). The book's
      ruling set (2026-10-11) still has `kjarneind` in that phrase.
- [ ] **`Undirmarkmassi` and `yfirmarkmassi`** are the headwords of the book's glossary. Its text writes
      `undirmarksmassi` and `yfirmarksmassi`.
- [ ] **Energy in J, never MeV,** as in the class's book.
- [ ] **The mass of the atom is given, and the electrons are taken off** to get the nucleus. A student
      who leaves them on is told so, and the answer is not accepted.
- [ ] **Keðjuhvarfið and the reactor's power are a simplified picture** with round numbers of their own.
      Weapons are not mentioned.
- [ ] **How exact:** 1 % for a mass defect or an energy worked out from one, and 2 % where three or more
      steps come before the answer.

**Wording to read**

- [ ] **The parts' names:** `1. Massarýrð og bindiorka`, `Bindiorkuferillinn`,
      `2. Bindiorka á hverja kjarnaeind`, `3. Klofnun og samruni`, `4. Orka úr kjarnahvarfi`,
      `Keðjuhvarfið` and `5. Kjarnaofninn`.
- [ ] **The parts of the reactor:** `eldsneyti`, `hemilefni`, `hemilstangir`, `kælivökvi`,
      `innilokunarkerfi`, and what each is said to do.
- [ ] **On the menu:** that about half of the heat from inside the Earth comes from radioactive decay.
- [ ] **Everyday phrases for the balance and the curve:** `lausar` eindir, `fastast bundinn`,
      `massinn sem hverfur`.
- [ ] **What a wrong answer is told** (the `why` and `slip` lines in `src/data/`).

**Hand checks**

- [ ] On a phone: the slider in Bindiorkuferillinn and the two number buttons under the balance are easy
      to use.
- [ ] With a screen reader: the balance says which side is heavier after each press, and the reactor's
      power is read out after each step.

### C88. Lífræn nafnagift: four sections for EFNA3LÍ05 (2026-12-28)

The first of the seven additions for the elective EFNA3LÍ05 (Siggi, 2026-12-28, on the card "Which of
the EFNA3LÍ05 suggestions should I build?": "All seven, in course order"). They cover what its
naming booklet has beyond the second-year one, for the first two weeks. Claude drafted every word.
Detail: the game's README, "Framhald í EFNA3LÍ05".

**Choices to confirm**

- [ ] **They stand last on the menu, under `Framhald í EFNA3LÍ05`,** which makes fifteen cards. None
      carries `Ítarefni`, since the heading says whose they are.
- [ ] **Eter, amín, amíð and cis and trans are now in two places:** as `Ítarefni` after part 3, for
      second-years, and as sections here. Should the Ítarefni go, now that the elective has its own?
- [ ] **Cis and trans come first and Z and E after,** where the two words run out.
- [ ] **The alphabet reads `ísóprópýl` under í and `tert-bútýl` under b,** as IUPAC does, so
      `1-ísóprópýl-4-metýlhringhexan` and `1-tert-bútýl-4-klórhringhexan`.
- [ ] **Branched groups have only the booklet's names,** `ísóprópýl` and `tert-bútýl`. IUPAC now
      prefers `própan-2-ýl` and `tert-bútýl`.
- [ ] **In Frá nafni til byggingar, counting from the other end is right,** and so is a methyl group
      built as the last carbon of the chain. The verdict says when the counting differs.
- [ ] **The eight names to build:** 3-etýl-2-metýlhexan, 1-ísóprópýl-3-metýlhringhexan,
      4-metýlpent-2-en, 2-metoxýpentan, 3-metýlbútan-2-ól, 4-klórpentan-2-on, 3-metýlbútansýra and
      2-metýlbútanamíð. Should any of the booklet's topics have more than one?

**Wording to read**

- [ ] **The menu:** `Klór, bróm, ísóprópýl og tert-bútýl`,
      `Halógenatóm er hliðarhópur eins og metýl. Nefndu sameindir með halógenum og hliðarhópum sem eru sjálfir greinóttir.`,
      `Súrefni í keðju og nituratóm`,
      `Nefndu etera með -oxý- og veldu endinguna -amín eða -amíð. Hópur á nituratóminu fær N í stað tölu.`,
      `Rúmhverfur við tvítengi og á hring`,
      `Hvaða efni eiga sér tvær hverfur? Þekktu cis og trans á teikningu og finndu hvor hópurinn hefur forgang þegar þau orð duga ekki.`,
      `Lestu nafnið og byggðu sameindina` and
      `Veldu keðju eða hring og fjölda kolefna. Hengdu svo hópana á kolefnin sem tölurnar í nafninu vísa á.`
- [ ] **The predictions of the first two** are in `components/NamingOpenings.tsx`. The longest are
      `Súrefnið slítur keðjuna í tvo hluta. Nafnið er byggt á stærri hlutanum, … Smærri hlutinn og súrefnið eru saman einn hliðarhópur og nafn hans endar á -oxý`,
      `Hann fær stafinn N, sem segir að hann sé tengdur við nituratómið.` and
      `Amíð er myndað úr karboxýlsýru: nituratóm er komið í stað OH-hópsins í COOH.`
- [ ] **Cis, trans, E og Z** (`components/FormsOpenings.tsx`, `data/forms-practice.ts`):
      `Sameind snýst auðveldlega um eintengi, en til að snúa tvítengi þarf að rjúfa hluta þess: um 350 kJ/mól, á móti 12 kJ/mól í etani.`,
      `Kolefnin í hringnum halda hvert öðru föstu, svo að hópur sem vísar upp kemst ekki niður nema hringurinn rofni.`,
      `Orðin cis og trans duga ekki hér`,
      `Séu forgangshóparnir sömu megin er hverfan Z, en E ef þeir eru hvor sínum megin.`,
      `Séu fyrstu atómin eins er litið á atómin sem eru tengd þeim.`,
      `Hver þessara efna eiga sér bæði cis- og trans-hverfu?` and
      `Ýttu á hópinn sem hefur forgang á hvoru kolefni og veldu svo hvar þeir eru.`
- [ ] **Frá nafni til byggingar** (`components/StructureScreen.tsx`, `data/structure-practice.ts`):
      `Lestu nafnið aftan frá`,
      `Aftast er það sem ræður mestu í nafninu og fremst eru hliðarhóparnir.`,
      `Veldu hóp og ýttu á kolefnið sem hann á að fara á. Ýttu aftur til að taka hann af.`,
      `Kolefni 2 hefur ekki pláss fyrir CH₃.` and
      `Sameindin sem þú byggðir heitir 2-metýlbútan. Berðu það saman við nafnið efst.`

**Hand checks**

- [ ] On a phone: is a carbon easy to press in Frá nafni til byggingar when the chain has seven?
- [ ] With a screen reader: a carbon there reads its number and what hangs on it, and the line under
      the drawing says what a press did.

### C89. VSEPR-rúmfræði: σ- og π-tengi í stærri sameindum (2026-12-28)

The second of the seven additions for EFNA3LÍ05, for its third week. Six molecules as line drawings:
the student marks each carbon sp³, sp² or sp and then counts the σ and π bonds. Claude drafted every
word. Detail: the game's README, under the section's own name.

**Choices to confirm**

- [ ] **It is the last card on the menu and carries no `Ítarefni`,** though second-years see it too.
      Part 3 teaches both questions, so nothing in it is new to them but the size of the molecules.
- [ ] **The six molecules:** própanon (asetón), bút-1-en-3-ýn, própa-1,2-díen, sorbínsýra, límónen and
      parasetamól. Is there one the class uses that should be here?
- [ ] **The hydrogens are drawn in after a wrong number of σ bonds,** so the second try is to count
      what is then on the drawing.
- [ ] **A first wrong marking says how many carbons are wrong, not which.**

**Wording to read** (`data/bonds.ts`, `components/BondsScreen.tsx`)

- [ ] **The menu:** `Frá asetóni til parasetamóls` and
      `Merktu svigrúmablöndun hvers kolefnis á beinagrindarmynd og teldu öll σ- og π-tengin, líka þau sem teikningin sýnir ekki.`
- [ ] **The opening:** `Þetta er própen. Hver endi og hvert horn á línu er kolefni. Vetnisatómin eru ekki teiknuð.`,
      `Hve mörg σ-tengi eru í própensameindinni?`,
      `Teldu atómin sem kolefnið tengist, vetnin líka. Hvert þeirra er eitt svæði rafeindaþéttleika, sama hvort tengið er eintengi, tvítengi eða þrítengi.` and
      `Kolefni hefur alltaf fjögur tengi. Sýni teikningin færri línur frá því eru hin við vetni. Þau eru líka σ-tengi.`
- [ ] **What each molecule is known for:** `Leysir naglalakk.`, `Var lengi hráefni í gervigúmmí.`,
      `Er í gasi sem er notað við logsuðu.`, `Rotvarnarefni í osti og brauði.`,
      `Gefur appelsínuberki lyktina.` and `Verkjalyf sem lækkar líka hita.`
- [ ] **The slips:** `Margfalt tengi er aðeins eitt svæði, sama hvað línurnar eru margar.`,
      `Mundu eftir vetnunum sem teikningin sýnir ekki. Hvert vetni er líka eitt svæði.`,
      `Þú taldir allar línurnar á teikningunni. Hún sýnir ekki vetnin, og aðeins ein lína í margföldu tengi er σ-tengi.` and
      `Vetni sem standa við bókstaf, eins og í OH, eru líka bundin með σ-tengi.`

**Hand checks**

- [ ] On a phone: is each carbon of límónen easy to press?

### C90. Lífræn efnahvörf, the reactions of organic chemistry (2026-12-28)

The third of the seven additions for EFNA3LÍ05 and its first new game, for weeks 4, 5 and 7. Claude
drafted every word. Detail: the game's README.

**Choices to confirm**

- [x] **The last step of Kanna, `Hvaða efni hvarfast saman?`, was rebuilt** (Siggi, 2026-12-29: the
      sentence was unclear, and with one atom holding lone pairs "there is not much challenge in
      this"). The student now tries six substances two at a time and says what it takes for two to
      react. For the same reason the searches in parts 6 and 7 now end with a question, where a wrong
      rule is met with a molecule that breaks it.
- [ ] **The six substances of that step:** OH⁻, NH₃ and eten against H⁺, (CH₃)₃C⁺ and HBr. Eten and
      (CH₃)₃C⁺ react only with a strong acid present, and the step does not say so.
- [ ] **The game marks before it names.** In part 3 the student marks the bond that breaks and the atom
      that takes its place, and the game writes the product and its name.
- [ ] **Five places in the reactions handout need correcting.** They are listed in the document of
      suggestions, `EFNA3LÍ05: what the elective is missing`. The game repeats none of them.
- [ ] **SN2 is about halogen alkanes only,** though the handout also speaks of alcohols.
- [ ] **No elimination,** and 2° carbon is said to go either way.
- [ ] **What drives the ester and amide reactions** is one line each: `H⁺ hvatar` and `þarf hita`. The
      steps between are not shown.
- [ ] **The rates of the two ways** are from OpenStax Organic Chemistry (11.3 and 11.5). Does the class
      use other numbers?

- [ ] **Rings with two groups that disagree are left out** until you say what the class should learn.
      The handout says they do not react; OpenStax and other books say the group that gives the ring
      electrons decides.
- [ ] **The shares of ortó, meta and para** are measured ones for nitration, from OpenStax Organic
      Chemistry (16.4). The rule the student finds is the tvítengi við súrefni on the group's first
      atom.
- [ ] **Three glasses of dichromate** stand in the prediction in part 7. Does the class use another
      oxidiser?
- [ ] **A single electron is a dot,** and no half arrows are drawn.
- [ ] **The mixed practice** asks for the kind of reaction and then the product, eight reactions in a
      fixed order.

**Words to confirm**

- [ ] `álagningarhvarf`, `stakeind` and `stakeindahvarf`, `upphafsskref`, `framhaldsskref` and
      `lokaskref`, `einliða` and `endurtekna einingin`, `mildur` and `sterkur oxari` and `afoxari`,
      `ortó`, `meta` and `para`, `regla Markovnikovs`
- [ ] `kjarnsækið` and `rafsækið efni`, `farhópur`, `skiptihvarf`, `sveigð ör` and `bein árás` (SN2's
      one step, before it has its name)

**Wording to read** (`data/`, `components/`)

- [ ] **The Year 3 page:** the course's heading, `Lífræn efnafræði og lífefnafræði`, since the plan says
      `Lífræn- og lífefnafræði`; under it `EFNA3LÍ05, valáfangi á haustönn og vorönn`; and the card's
      `Fylgdu rafeindapörunum og finndu hvaða efni myndast`
- [ ] **The course's two second-year games on that page:** `Lestu nöfn lífrænna efna og nefndu etera, amín og rúmhverfur`
      and `Finndu σ- og π-tengi og svigrúmablöndun í stærri sameindum`. Opened from there their menus say
      `Námsefni EFNA3LÍ05: nafnareglurnar, og svo æfingarnar fjórar undir Framhald í EFNA3LÍ05.` and
      `Námsefni EFNA3LÍ05: 3. Svigrúmablöndun og skautun, og svo σ- og π-tengi í stærri sameindum.`
- [ ] **The menu:** `Lífræn efni hvarfast þegar rafeindapar færist frá einu atómi til annars. Fylgdu parinu.`,
      `Tvö efni mætast. Finndu parið sem fer í nýja tengið.`,
      `Hver gefur rafeindapar og hver tekur við því? Stök pör, π-tengi, plús og δ+.`,
      `Teiknaðu hvert rafeindirnar fara og sjáðu hvað örvarnar gera við sameindirnar.`,
      `Einn hópur fer og annar kemur: alkóhól, amín, esterar og amíð.` and
      `Eitt skref eða tvö? Pláss og stöðugleiki katjónar ráða leiðinni.`
- [ ] **What is found in the opening:** `Alltaf gefur annar rafeindapar og hinn tekur við því. Sá sem gefur er kjarnsækinn og á stakt par eða π-tengi. Sá sem tekur við er rafsækinn og er plúshlaðinn eða δ+.`
- [ ] **Part 1:** `Efnið sem gefur parið er kjarnsækið: það sækir í plúshleðslu, eins og kjarnar bera. Efnið sem tekur við parinu er rafsækið: það sækir í rafeindir.`
      and `Gefur merkti staðurinn par eða tekur við því?`
- [ ] **Part 2:** `Sveigð ör sýnir hvert eitt rafeindapar fer. Hún byrjar þar sem parið er, á stöku pari eða í tengi, og endar við atómið sem fær það.`
      and `Kolefni rúmar fjögur tengi og vetni eitt. Þegar þau fá nýtt tengi þarf gamalt að rofna um leið, nema atómið sé plúshlaðið.`
- [ ] **Part 3:** `Kjarnsækið efni gefur par í nýtt tengi við δ+ kolefni. Hópurinn sem var þar fyrir fer með sitt par. Hann er kallaður farhópur.`,
      `Hvaða tengi rofnar og hvaða atóm kemur í staðinn?` and
      `Tengi á milli tveggja kolefna er óskautað og rofnar ekki hér. Kolefniskeðjan helst heil.`
- [ ] **Part 4:** `Pláss ræður SN2 og stöðug katjón ræður SN1. Á 2° kolefni geta báðar leiðir komið til greina.`,
      `Leiðirnar tvær ganga hvor í sína áttina.` and
      `Talan segir hve margar agnir taka þátt í hæga skrefinu.`
- [ ] **The menu's headings and last cards:** `Rafeindir á ferð` and `Hvörfin`,
      `Nýr hópur á hringinn. Hópurinn sem er fyrir ræður hvar hann lendir.`,
      `Tvítengi opnast og sameind bætist við. Finndu regluna um hvert vetnið fer.`,
      `Alkóhól, aldehýð, ketón og sýrur. Hve langt gengur hvert hvarf?`,
      `Ein stök rafeind kemur af stað keðju. Þannig verða pólýetýlen, PVC og Teflon til.` and
      `Átta hvörf úr öllum hlutunum. Greindu tegundina og finndu svo myndefnið.`
- [ ] **Part 5:** `Hringurinn gefur rafsæknu efni par af π-rafeindum sínum. Vetni fer svo af sama kolefni og hringurinn verður aftur heill.`
      and `Hópurinn sem er fyrir ræður staðnum. Ef fyrsta atómið í honum hefur tvítengi við súrefni fer sá næsti í meta. Annars fer hann í ortó og para.`
- [ ] **Part 6:** `Vetnið fer á það kolefni í tvítenginu sem hefur fleiri vetni fyrir. Þá lendir plúsinn á hinu, sem hefur fleiri kolefni í kringum sig, og katjónin verður stöðugri. Þetta er regla Markovnikovs.`
- [ ] **Part 7:** `Tengjum kolefnisins við súrefni fjölgar um eitt í hverju skrefi og tengjum við vetni fækkar um eitt. Það er oxun. Á leiðinni til baka gerist hið gagnstæða og það er afoxun.`
      and `Oxarinn tekur vetni af kolefninu með OH-hópnum. Í 3° alkóhóli er ekkert vetni á því kolefni, svo ekkert gerist.`
- [ ] **Part 8:** `Stakeind sem mætir venjulegri sameind skilur alltaf eftir nýja stakeind.`,
      `Í hvert sinn opnast eitt π-tengi. Önnur rafeindin fer í nýja tengið og hin verður eftir á endanum, svo keðjan getur lengst áfram.`
      and `Stakeind er stöðugri eftir því sem fleiri kolefni eru við hliðina á þeirri stöku.`
- [ ] **Hvað myndast?:** the reply to each wrong kind (`KIND_HINT` in `data/blandad.ts`), such as
      `Í kjarnsæknu skiptihvarfi fer farhópur af kolefni og annað efni gefur því stakt par í staðinn. Er farhópur í þessum efnum?`

**Hand checks**

- [ ] On a phone: is it clear in part 2 that you press the pair first and then the atom?

### C91. Hendni, molecules and their mirror images (2026-12-28)

The fourth of the seven additions for EFNA3LÍ05, a new game for week 7. Claude drafted every word.
Detail: the game's README.

**Choices to confirm**

- [ ] **No R and S,** since neither the plan nor the handout has them.
- [ ] **The drawing with crosses is introduced here,** at the end of part 2, so that the sugars a week
      later can use it.
- [ ] **Two sugars that differ at one cross** are said to be neither the same molecule nor
      handhverfur. The word for such a pair (diastereomers) is not given. The glossary of the organic
      chemistry book has `víxlhverfa`. Does the class use one?
- [ ] **The menu cites chapter 20** of the Icelandic book, on organic chemistry. The book speaks of
      handhverfur in chapter 19 only, on complexes.
- [ ] **Ibuprofen and penicillin** are the examples of what handhverfur do in the body. Does the class
      use others?

**Words to confirm**

- [ ] `Fischer-teikning`: neither the handout, the book nor the glossary has a word for it.
- [ ] `falla saman` for two molecules that lie on each other. The book writes `leggja ofan á` once.

**Wording to read** (`data/`, `components/`)

- [ ] **The Year 3 page:** the card's `Er spegilmynd sameindar sama sameindin eða önnur?`
- [ ] **The menu:** `Hægri og vinstri hönd eru eins en samt ólíkar. Sumar sameindir eru þannig líka.`,
      `Snúðu spegilmynd sameindar og reyndu að láta þær falla saman.`,
      `Hvenær eru tveir hópar eins? Berðu þá saman út á enda, í keðju og í hring.`,
      `Merktu hverja hendnimiðju, í beinagrindarmyndum og í teikningum af sykrum.` and
      `Sama sameindin í annarri stöðu eða spegilmynd hennar? Og hverju munar það?`
- [ ] **What is found in the opening:** `Ef tvær kúlur eru eins er alltaf hægt að snúa spegilmyndinni á réttan stað. Ef allar fjórar eru ólíkar er það aldrei hægt. Slík sameind er hendin, og kolefnið með fjóra ólíka hópa heitir hendnimiðja. Sameindin og spegilmyndin eru handhverfur.`
- [ ] **Part 1:** `Kolefni með eintengi ber alltaf fjóra hópa. Teldu vetnin sem vantar og fylgdu svo hverjum hópi út á enda.`
      and `Öðrum megin í hringnum kemur C=O strax en hinum megin ekki fyrr en síðast.`
- [ ] **Part 2:** `Strikaðu fyrst út kolefni sem eru í tvítengi og þau sem bera tvö eða þrjú vetni. Skoðaðu svo hin, eitt í einu.`
      and `Þetta er Fischer-teikning. Kolefni er í hverjum krossi. Láréttu tengin vísa að þér og þau lóðréttu frá þér.`
- [ ] **Part 3:** `Lyf þarf að passa við viðtaka í líkamanum. Viðtakinn er sjálfur hendinn, eins og hanski, og aðeins önnur handhverfan passar í hann. Líkaminn breytir hinni hægt og rólega í þá virku.`,
      `Sama sameindin, handhverfur eða hvorugt?` and
      `Önnur handhverfan snýr skautuðu ljósi til hægri og hin jafnmikið til vinstri.`

**Hand checks**

- [ ] On a phone: is it clear in the opening that the balls can be pressed?

### C92. Sykrur, from the chain to starch and cellulose (2026-12-29)

The fifth of the seven additions for EFNA3LÍ05, a new game for weeks 8 and 9 (Timberlake, chapter 13).
Claude drafted every word. Detail: the game's README.

**Choices to confirm**

- [ ] **Hydrogens are not drawn in the rings,** only the OH groups and CH₂OH. Timberlake draws them.
- [ ] **Flat rings only.** The chair form is not drawn or named.
- [ ] **L sugars** are read from the chain (arabínósi, sorbósi), and every ring in the game is D.
- [ ] **Raffínósi, trehalósi, gentíóbíósi and kítín** come up in one question each. They are not in the
      course's list, and the question says what the student needs to know about them.
- [ ] **How sweet a mixture is** (`um 1,25`) is taken as the average of the two sugars in it.
- [ ] **Numbers from OpenStax Organic Chemistry, chapter 25,** and not from Timberlake: 37 % α and
      63 % β in water, 20 % and 80 % of starch, a branch about every 25 rings, and how sweet each
      sugar is. Does Timberlake give others?
- [ ] **The menu cites chapter 20** of the Icelandic book, on organic chemistry. The book has no
      chapter on sugars.

**Words to confirm**

- [ ] `glýkósíðtengi`, with `sykurtengi` named beside it once. The biology book writes both.
- [ ] `sterkja`, `sellulósi` and `glýkógen`, as the book's edited text has them. Its glossary lists
      `mjölvi`, `beðmi` and `dýramjölvi`.
- [ ] `einsykra`, `tvísykra`, `þrísykra`, `fjölsykra`, `afoxandi sykra`, `aldósi`, `ketósi`, and
      `þríósi`, `tetrósi`, `pentósi`, `hexósi` for the sizes.
- [ ] `α-form` and `β-form` for the two rings. The word for such a pair (anomers) is not given.
- [ ] `D-sykra` and `L-sykra`, and `röð` for which of the two it is.

**Wording to read** (`data/`, `components/`)

- [ ] **The Year 3 page:** the card's `Frá opinni keðju að hring, sterkju og sellulósa`
- [ ] **The menu:** `Sykurmoli, kartafla og trjábolur eru öll úr sams konar hringjum. Tengin á milli þeirra gera muninn.`,
      `Hvað gerir keðja af glúkósa í vatni? Prófaðu hvaða OH-hópur nær til C=O.`,
      `Aldósi eða ketósi? Hve mörg kolefni? D eða L? Lestu það úr teikningunni.`,
      `Byggðu hring úr keðju og rektu hring aftur til keðjunnar sinnar.`,
      `Nefndu tengið milli tveggja hringa og finndu hvor þeirra getur opnast.` and
      `Lengdu keðjuna og sjáðu hvernig eitt tengi skilur kartöflu frá tré.`
- [ ] **Keðjan lokast:** `Kolefnið í C=O er rafsækið og súrefnið í OH-hópi er kjarnsækið. Keðjan sveigist, hóparnir ná saman og sameindin hvarfast við sjálfa sig. Innan við ein sameind af hverjum hundrað er opin keðja.`
      and `Fimm atóma hringur er nálægt því, og sex atóma hringur bognar aðeins svo að hornin minnka úr 120°.`
- [ ] **Part 2:** `Það sem er til hægri í keðjunni vísar niður í hringnum. Nýi OH-hópurinn er á kolefninu sem bar C=O. Hann vísar niður í α og upp í β.`
- [ ] **Part 3:** `Byrjaðu á kolefni 1 í vinstri hringnum. Fer tengið upp eða niður þaðan? Teldu svo frá kolefni 1 í hægri hringnum, sem er lengst til hægri, og að tenginu.`
      and `Finndu í hvorum hring kolefnið sem bar C=O. Það er við hliðina á súrefninu í hringnum. Hringurinn getur opnast ef þar er enn OH-hópur.`
- [ ] **Part 4:** `Hvert α-tengi beygir keðjuna sömu leið, og hún fer einn hring á um 6 glúkósum. Við β-tengi snýr næsti hringur öfugt og beygjurnar jafnast út. Beinar keðjur liggja þétt saman og vetnistengi halda þeim hlið við hlið.`
- [ ] **Lestu sykruna:** `Þær eru einni fleiri en í keðjunni. Kolefni 1 er flatt í C=O en ber fjóra ólíka hópa í hringnum. Þess vegna eru α og β til.`

**Hand checks**

- [ ] On a phone: is it easy to press the right carbon in the small ring that is built in part 2?

### C93. Fituefni, fatty acids, fats and soap (2026-12-29)

The sixth of the seven additions for EFNA3LÍ05, a new game for weeks 10 and 11 (Timberlake, chapter
15, and the soap lab). Claude drafted every word. Detail: the game's README.

**Choices to confirm**

- [ ] **The soap lab's batch** is the one in the class's draft of the instructions: 300 g of oil, 60 %
      olive and 40 % coconut. If the batch changes, `OLIVE_GRAMS` and `COCONUT_GRAMS` in
      `data/sapa.ts` are the only two numbers to change.
- [ ] **An oil is worked out as one fat,** olive oil as triolein and coconut oil as trilaurin. It gives
      about 47 g of NaOH for the batch. Is that near what the soap calculator gives?
- [ ] **Melting points and compositions are from OpenStax Organic Chemistry,** tables 27.1 and 27.2,
      and not from Timberlake, whose table may differ by a degree or two.
- [ ] **trans-olíusýra melts at 45 °C.** Sources give 43 to 45 °C, and OpenStax gives none.
- [ ] **Steroids get three items and no list of hormones.** Kólesteról is explained in the lesson and in
      the answer on HDL and LDL.
- [ ] **HDL and LDL** are told apart by their protein: about 45 % against 25 %.
- [ ] **The menu cites chapter 20** of the Icelandic book, on organic chemistry. The book has no
      chapter on lipids.

**Words to confirm**

- [ ] `fituefni` for lipids. The other word is `lípíð`, which the game does not use.
- [ ] `sápa` and `gerð sápu` where a chemist would say saponification. No Icelandic word was found.
- [ ] The acids: `palmitínsýra`, `sterínsýra`, `olíusýra`, `línólsýra`, `alfa-línólensýra`,
      `gamma-línólensýra`, `arakídonsýra`, `arakídínsýra`, `lárínsýra`, `myristínsýra` and
      `palmitólsýra`.
- [ ] `mettuð`, `einómettuð` and `fjölómettuð`, and `ómega-tala`.
- [ ] `þríglýseríð`, `þríóleín`, `þrílárín`, `þrípalmitín`, `fosfólípíð`, `steri` and `vax`.
- [ ] `vetnun` for hydrogenation, `hert að hluta` and `fullhert` on a package, and `transfitusýra`.
- [ ] `tvílag`, `lípóprótein` and `ýruefni`.

**Wording to read** (`data/`, `components/`)

- [ ] **The Year 3 page:** the card's `Hvers vegna er smjör fast og olía fljótandi, og hvernig verður sápa til?`
- [ ] **The menu:** `Smjör, lýsi, frumuhimnur og sápa eiga eitt sameiginlegt: langar keðjur sem vatn laðast ekki að.`,
      `Smjör er fast en olía fljótandi. Finndu hvað í keðjunum gerir muninn.`,
      `Mettuð eða ómettuð? Ómega-3 eða ómega-6? Lestu það úr teikningunni.`,
      `Búðu til fitu úr glýseróli og fitusýrum, hertu hana og finndu transfituna.`,
      `Þekktu vax, fosfólípíð og stera í sundur og sjáðu hvernig himna verður til.` and
      `Reiknaðu hve mikið NaOH fer í sápuna og sjáðu hvernig hún leysir fitu.`
- [ ] **Hvað bráðnar fyrst?:** `Löng keðja snertir nágranna sinn á fleiri stöðum og kraftarnir á milli þeirra verða sterkari. Cis-tvítengi beygir keðjuna og þá komast sameindirnar ekki þétt saman. Fyrsta tvítengið munar mestu.`
- [ ] **Part 1:** `Ómettuð fitusýra fær ómega-tölu. Talið er frá CH₃-endanum að fyrsta tvítenginu.`
      and `Kolefnið í COOH telst með þegar kolefnin eru talin, en C=O telst ekki með tvítengjunum í keðjunni.`
- [ ] **Part 2:** `Ef vetnunin er stöðvuð á miðri leið eru sum tvítengi enn til staðar, en hluti þeirra hefur snúist úr cis í trans. Þannig verður transfita til. Hún hækkar LDL-kólesteról í blóði meira en önnur fita.`
- [ ] **Part 3:** `Kólesteról er steri og leysist ekki í blóðinu. Það ferðast inni í ögnum sem heita lípóprótein.`
      and `Í köldum sjó eru himnur fiska með fleiri ómettaðar fitusýrur en himnur fiska í hlýjum sjó. Hvað vinnst með því?`
- [ ] **Part 4:** `Sápa er búin til úr fitu og sterkum basa. OH⁻ ræðst á hvert estertengi og rýfur það. Glýserólið losnar og eftir verða þrjár fitusýrujónir. Salt þeirra með Na⁺ er sápan.`,
      `NaOH er ætandi og má ekki vera eftir í sápu sem fer á húð.` and
      `Halarnir leysast í fitunni og hausarnir í vatninu. Droparnir eru þá með hleðslu yst, renna ekki saman og skolast burt með vatninu.`

**Hand checks**

- [ ] On a phone: is it easy to press the right bond in the fat of part 2?

### C94. Prótein, amino acids to folded proteins (2026-12-29)

The seventh of the seven additions for EFNA3LÍ05, a new game for weeks 11 to 13 (Timberlake, chapter
16, without the enzymes). Claude drafted every word. Detail: the game's README.

**Choices to confirm**

- [ ] **pKₐ values and masses are from OpenStax Organic Chemistry,** table 26.1, and pI is worked out
      from them. Timberlake's table may differ by a tenth.
- [ ] **The charge leaves out SH in cysteine and OH in tyrosine,** so no item asks for either's charge.
      Histidine is never drawn, only its pI of 7,6 is used.
- [ ] **Cysteine and tyrosine count as polar.** Books differ, so no item asks for their class.
- [ ] **Keðja í vatni is a model of eight beads.** The goal is three yellow sides facing the water, and
      `Sýna eina leið` is offered after ten turns.
- [ ] **Amino acids in an electric field** get three items and no virtual experiment.
- [ ] **The menu cites chapter 20** of the Icelandic book, on organic chemistry. The book has no
      chapter on proteins.

**Words to confirm**

- [ ] The amino acids that are named: `alanín`, `arginín`, `asparagín`, `aspartínsýra`, `systein`,
      `fenýlalanín`, `glútamín`, `glútamínsýra`, `glýsín`, `histidín`, `ísóleusín`, `lýsín`,
      `metíónín`, `prólín`, `serín`, `týrósín`, `valín` and `þreónín`.
- [ ] `hliðarkeðja` for the side chain and `stofn` for the part all amino acids share. The classes:
      `óskautuð`, `skautuð, óhlaðin`, `súr` and `basísk`.
- [ ] `pI` stands without an Icelandic word: the pH where the whole charge is 0. A zwitterion is
      described, and the English word is given once.
- [ ] `tvípeptíð`, `þrípeptíð`, `amínendi`, `sýruendi`, `vatnsrof` and `rafdráttur`.
- [ ] `fyrsta`, `annars`, `þriðja` and `fjórða stigs bygging`, `α-gormur`, `β-plata` and `undireining`.
- [ ] `saltbrú`, `brennisteinsbrú` (also `tvísúlfíðtengi`) and `vatnsfælin hrif`.
- [ ] `umbrot` as the noun beside your `umbrotið`, in the name of part 4. `afmyndun` and `afmyndað` are
      used for a protein that has come apart, and `eðlissvipting` is mentioned as biology's word.
- [ ] `kasein`, `lýsósým`, `blóðrauði` and `sigðkornablóðleysi`.

**Wording to read** (`data/`, `components/`)

- [ ] **The Year 3 page:** the card's `Hvernig leggst keðja úr amínósýrum saman og hvenær raknar hún sundur?`
- [ ] **The menu:** `Hár, vöðvar, blóðrauði og eggjahvíta eru úr próteinum, löngum keðjum úr aðeins 20 gerðum amínósýra.`,
      `Beygðu keðju í vatni og finndu í hvaða lögun hún leitar.`,
      `Finndu hliðarkeðjuna og sjáðu hvort vatn laðast að henni.`,
      `Breyttu pH, fylgstu með hleðslunni og skildu amínósýrur að með rafdrætti.`,
      `Finndu peptíðtengin, lestu röðina og reiknaðu mólmassann.` and
      `Hvað heldur próteini saman og hvað gerist þegar egg er soðið?`
- [ ] **Keðja í vatni:** `Óskautaðar hliðarkeðjur safnast saman inni í próteininu og skautaðar og hlaðnar snúa út í vatnið. Þetta kallast vatnsfælin hrif og ræður mestu um það hvernig prótein leggst saman.`
      and `Gulur blettur á yfirborðinu lendir á móti gulum bletti á næstu sameind, þar sem vatnið nær ekki til þeirra. Ein amínósýra af mörgum hundruðum getur þannig breytt því hvernig prótein hegðar sér.`
- [ ] **Part 1:** `Plús á einni sameind dregur að sér mínus á þeirri næstu, eins og jónir í salti. Slík sameind, með báðar hleðslur en enga heildarhleðslu, kallast á ensku zwitterion.`
- [ ] **Part 2:** `Við lágt pH er mikið af H⁺ í lausninni og hver hópur heldur sínu H⁺. Þegar pH hækkar missir hver hópurinn á fætur öðrum H⁺ og hleðslan lækkar um 1 í hvert sinn. Hleðslan verður 0 við ólíkt pH eftir hliðarkeðjunni.`
      and `Í ferskri mjólk ber kasein mínushleðslu og sameindirnar hrinda hver annarri frá sér. Við pI er heildarhleðslan 0 og þá festast þær saman. Prótein leysast verst í vatni við sitt pI. Þetta er notað við gerð skyrs og osta.`
- [ ] **Part 3:** `Báðar amínósýrurnar hafa amínhóp og sýruhóp. Annaðhvort tengist sýruhópur alaníns amínhópi seríns eða öfugt. Þetta eru tvö ólík efni, svo að röðin skiptir máli.`
- [ ] **Part 4:** `Hitinn slítur veiku kraftana sem halda keðjunum samanlögðum. Óskautuðu hliðarkeðjurnar losna út og festast við hliðarkeðjur á næstu keðju. Úr verður net sem heldur vatninu í sér. Þetta kallast afmyndun próteins. Peptíðtengin rofna ekki.`
      and `Glútamínsýra ber mínus og snýr út í vatnið. Valín er óskautað og lendir við óskautaðan blett á næstu sameind. Þræðirnir afmynda rauðu blóðkornin, svo að þau verða eins og sigð í laginu.`

**Hand checks**

- [ ] On a phone: is it easy to press the right bead in Keðja í vatni, and the right bond in part 3?

### C101. Review of the site's Icelandic text (2026-12-29)

Siggi asked for a fresh review of every sentence a visitor reads: clear wording, grammar and
spelling, terms by the textbook's rulings, and traits of machine-written text such as a comma
before `og`. Fable 5.2 read main at `a173df9` in 32 parts with a brief adapted from the textbook
review's prompt (`namsbokasafn-efni/experiments/fable-editor-trial/prompt-v1.md`), and a script
held every finding to its source line. It found 1 113 proposed changes (133 sure, 570 fairly sure,
410 unsure) and 105 questions. The numbered rows, the questions and the term rulings are in the
Claude Doc `Review of the site's Icelandic text`, which Siggi has.

**Applied (Siggi, 2026-12-29: "Apply sure and fairly sure")**, one PR for each year and one for
Íslenskubraut, the lab reports and the shared parts:

- The sure and fairly sure rows, save thirteen that a ruling of the same day overrules (rows 81, 82,
  84, 85, 151, 154, 243, 247, 748, 750, 783, 784 and 829: `gnægð`, `prósentusamsetning`, `ögn` and
  `lengd tengis` stay).
- The comma before `og` or `eða` where it joins two clauses. A comma that closes an inserted phrase
  stays (`20 eindir, eða 0,20 mól, í 0,200 L`).
- The long dash in running text, rewritten as a full stop, a colon or a plain clause. The menu line
  `Kafli N — Efnafræði 2e` keeps its dash, which `menu-cites-book.test.ts` holds.

**Waiting on Siggi**

- [ ] **The 410 unsure rows.** None is applied. He strikes or marks them in the document.
- [ ] **The 105 questions** of the readers, in the document's tab `The readers' questions`. He
      had answered 69 by the evening of 2026-12-29 (Q1 to Q72, save Q49, Q64 and Q71). Each answer is
      applied with the year it belongs to; those for year 1 (Q1 to Q20) are in PR 383. An empty row
      keeps the text.
- [ ] **Q54**: his answer would write `H⁺` in system 24 of Jafnvægisstjóri, which he kept with
      `H₃O⁺` on 2026-11-14 as a pair with system 8. Asked again; unchanged until he says.
- [ ] **The four games merged after the review started** (Hendni, Sykrur, Fituefni, Prótein) were
      read the same way afterwards: 128 findings, to be added to the document and applied by the
      same rule.

**Terms ruled the same day**, to be swept in PRs of their own, each with its line in `ordabok.md`
and its row in `governed-terms.test.ts`: `leyst efni`, `ótengt` and `tengt rafeindapar`,
`Lewis-mynd`, `umreiknistuðull`, `boginn`, `mólhlutfall`, `himnuflæði`, `tvískautsvægi efnatengis`,
`rúmfræði rafeindapara`, `sameindabygging`, `Born-Haber-hringur`, `tvígild sýra`, `grindarmynd`,
`brunagreining`, `litskiptabil`, `yfirmarksvökvi`, `vigtagreining`, `raftroð`, `stofnlausn`, `logri`,
`alkani`, `efnismagn`, `fenólþalín`, `dívetnisfosfat`, `númerun`, `ammóníak`, `bikarglas`,
`vinnuseðill`, `vog`, `leitni` and `afstaða`, the official element names, `megn sýra`, and
`Sýnidæmi:` over a worked example. Several replace earlier rulings in `CLAUDE.md`'s table, which is
corrected with each sweep.

**Rules from his answers that reach beyond one line** (2026-12-29):

- **A number and its noun** (Q57): "1 takes the singular, on its own, where ever it is in a number:
  1, 0,1, 0,01 etc. Any other numbers are plural." So `0,01 móli` and `0,25 mólum`. Whole numbers
  keep the usual rule (`21 rafeind`). `countForm` in `packages/shared/utils/numbers.ts` holds it;
  use it, or `counted`, wherever a number meets a noun.
- **After `í`, `mól` is in the dative** (Q13): `í 2,5 mólum af vatni`, `Massi í 1 móli`.
- **`eind`**, not `ögn`, for a particle and for a drawn dot (Q17, Q51, Q53, Q56, Q65).
- **Concentration** is `þynnri` or `með hærri styrk`, never `daufari` or `sterkari` (Q19).
- **Division is written `/`**, not `÷`, and a divisor with a compound unit is bracketed (Q1).
- **The electron shell takes `á`**: `á ysta hvolfi` (Q4, Q8 to Q10).
- **Element names** follow the official list at `visindavefur.is/svar.php?id=89909` (Q72), and an
  oxo-anion takes `dí-`, `trí-` with the Icelandic element name: `dívetnisfosfat` (Q58).
- **The cell potential** is written with the book's symbol, `E°cell` (Q69), and E° in a table of
  reductions is `staðalafoxunarspenna` (Q40).
- **pH Títrun** says `í jafngildispunktinum` (Q62).
- **Mynstrið in Lotukerfið** (Q7): the upper number is `meðalatómmassi` in the key and in every
  sentence, but the first page's heading reads `Sextán frumefni eftir massa` and the tick's key
  `✓: sama neðri tala.`. With the longer word the heading broke into two lines and the key into
  three on a phone, and the buttons fell under a 375 by 548 screen. A reading, not his words.

### C102. The terms ruled on 2026-12-29, swept (site text review)

Siggi ruled 34 of the review's 41 term rows on 2026-12-29 (C101). They are swept in three PRs by
subject. Each term has its line in `ordabok.md` and its row in `governed-terms.test.ts`, and
`CLAUDE.md`'s term table is corrected where a ruling replaces an earlier one.

**Sweep 1, bonding and shape words (Year 2 games, Lífræn efnahvörf, the hub):**

- `ótengt rafeindapar` and `tengt rafeindapar` for a lone and a bonding pair (about 295 places),
  replacing `stakt rafeindapar` of 2026-09-23. The electrons are `tengdar` and `ótengdar rafeindir`
  in Formleg hleðsla og vokmyndir, as he noted.
- `Lewis-mynd`. The game is **Lewis-myndir** on the hub card, in its tab title, its header and every
  Year 2 `Námsleiðin` line. Its folder, address and saved progress keep `lewis-structures`.
- `tvískautsvægi efnatengis` for a bond's moment, in full wherever the molecule's own
  `tvískautsvægi` is on the screen (`tvískautsvægi tengjanna þriggja`).
- `rúmfræði rafeindapara`, `sameindabygging` and `bogin` in VSEPR-rúmfræði.
- Electrons are `á` a shell in the Year 2 games too (`á ysta hvolfi`, Q4 and Q8 to Q10).

**Claude's readings in it, for Siggi to overrule:**

- [ ] **The practice `Besta formúlan` is now `Besta myndin`**, and inside the game a bare `mynd`
      stands for the Lewis picture (`Myndin er tilbúin`). His ruling of 2026-12-24 on that name
      (C48) chose `Besta` over `Æskilegasta`; the second word follows the term.
- [ ] **A subshell or an orbital keeps `í` before a shell** (`4s er í fjórða hvolfi`,
      `Undirhvolfið 3d er ekki í ysta hvolfinu`), since it is a part of the shell. Only electrons
      and electron pairs are `á` it.
- [ ] **The shape's option reads `Bogin`**, feminine with `sameindabygging`, as the edited textbook
      writes it (`sameindabyggingin er bogin`). The glossary's headword is `boginn`.
- [ ] **`rúmfræði rafeindapara` never takes the article**, as in the textbook, so
      `Rafeindalögunin er ferflötungur` became `Rúmfræði rafeindapara er ferflötungur`.

**Sweep 2, solutions, acids and electrochemistry words (all three years):**

- `leyst efni` for a solute (20 places in seven games) and `leystar eindir` for its particles
  (`agnir` until sweep 3). The plain participle stays: `uppleyst í vatni`, `óuppleyst`.
- `mólhlutfall` (ten places in Gaslögmál and Millisameindakraftar), `himnuflæði` and
  `flæðiþrýstingur` (Millisameindakraftar), `Born-Haber-hringur` (Lögmál Hess), `tvígild sýra`
  (Nafnakerfið), `litskiptabil` and `fenólþalín` (pH Títrun), `raftroð` for every `rafskaut`
  (Oxun og afoxun, Lausnir, Útfellingarhvörf), `logri` (Hvarfhraði), `efnismagn` on Nærmynd's
  panel in three games, `ammóníak` with both acutes, `bikarglas` and `vog`.
- Already the site's word, so only a glossary line and a guard: `stofnlausn`, `yfirmarksvökvi`,
  `vigtagreining`, `dívetnisfosfat`, `vetnisfosfat`, `tekur við rafeindum`.
- A solution is `þynnri` or `með hærri styrk` and two alike are `með sama styrk` (question 19):
  nine sentences that said `sterkari`, `jafnsterkar` or `dauf`.

**Claude's readings in it, for Siggi to overrule:**

- [ ] **Osmosis on Millisameindakraftar's menu.** The card of the section on solutions ends
      `og flæðiþrýstingur lausna`, and the page's heading is `Himnuflæði`, with `Flæðiþrýstingur`
      for Π under it.
- [ ] **The ratio of coefficients in Gaslögmál's Blöndur.** `mólhlutfallið úr jöfnunni` became
      `hlutfall stuðlanna í jöfnunni`, so that `mólhlutfall` means a mole fraction and nothing
      else.
- [ ] **The worksheet's own spelling stays in its parenthesis** in Ediksýrutilraunin:
      `fenólþalín (á vinnuseðlinum: fenólþalein)`, with sweep 3's word for the worksheet.
- [ ] **The two heat benches of Lögmál Hess head the column `Massi bikarglass (g)`** and write
      `m(bikarglas)` in the sums, where the class worksheet says `bikar`. The lab-report criteria
      keep the worksheet's `massi bikars`.
- [ ] **`náttúrlegi logrinn`**, not `náttúrulegi`, in Varmafræði and Sýrufastinn, as the textbook
      writes it seven times to one.
- [ ] **`Svo þunn sýra rýfur ekki peptíðtengi`** in Prótein, for `Svo dauf sýra`.
- [ ] **Left as they are:** the book writes `safneiginleikar` nine times to five where the section
      is named `Samþynningareiginleikar`; not ruled, so not changed. `seldar eftir vigt` in
      Mólhugtakið's Kanna is the idiom, not the instrument.

**Sweep 3, the remaining words (all three years):**

- `umreiknistuðull` for `umreikningsstuðull` (41 places, most in Einingagreining and
  Einingakeðjan); the guard's row for decision 12 is turned round.
- `eind` for `ögn` wherever it is a particle or a drawn dot (153 places in twelve games).
- `vinnuseðill` for `verkseðill` (43 places, all the benches), `liþíum` (28), `teknetíum` (4),
  `gallíum` (4), `grindarmynd` (15), `númerun` (16), `brunagreining` (4), `jákvætt` and
  `neikvætt hlaðinn` with `jákvæð` and `neikvæð hleðsla` (64), the family words `alkani`,
  `alkeni` and `alkýni` (24, in Lífræn nafnagift and Lífræn efnahvörf), and `afstaða` for the
  orientation of a collision in Hvarfhraði (9).
- Already in from the area PRs: `leitni` in Millisameindakraftar (question 50) and `megn sýra`
  in Gaslögmál.
- The term guard has a row for each but `leitni` and `afstaða`, whose old word `stefna` is right
  for the direction of a reaction. A row can now leave a folder out (`allowedIn`); `particle`
  is the only one that does, and a test holds the list.

**Claude's readings in it, for Siggi to overrule:**

- [ ] **A lipoprotein is still an `ögn` in Fituefni** (eleven places), by his answer D7, and
      VSEPR-rúmfræði's three `ögn` meaning a little are left alone.
- [ ] **`Gaseindir` and `efniseindir`** for `gasagnir` and `efnisagnir`. The book writes
      `efniseind` 23 times and `gasagnir` three times, with no `gaseindir`.
- [ ] **Ids spelled `agnir` stay** (`id: 'agnir'` in Magnesíumtilraunin, `lausnir-agnir` in
      Millisameindakraftar), so no saved answer is lost. The guard passes a lone quoted
      `'agnir'` for that reason.
- [ ] **`jákvæð hleðsla` and `neikvæð hleðsla`** for `plúshleðsla` and `mínushleðsla` (23
      places), read as part of the ruling on `jákvætt` and `neikvætt hlaðinn`.
- [ ] **The dative is `gallíumi` and `teknetíumi`**, as `liþíumi`, `natríumi`.
- [ ] **Nd stays `neódýmíum`**, the official list's name; question 72's row suggested `neódým`.
- [ ] **`Halógenalkani`** on Lífræn efnahvörf's table of additions, with the family word.
- [ ] **`vinnuseðill` also where the worksheet's own word is quoted**:
      `(á vinnuseðlinum: spennuröð málma)`. The lab-report criteria in `content/lab-reports/`
      already said `vinnuseðill`.
- [ ] **Other uses of `stefna` are left**: the direction of a reaction, `stefnir í`, and
      Einingagreining's `stefnu umreiknistuðla`.

### C103. The site text review's "Left to decide", applied (2026-12-29)

Siggi answered the review document's tab "Left to decide" on 2026-12-29 and chose "Apply all as
read" (C101). This is the part outside the Íslenskubraut cards: 252 single fixes, 40 expressions
that recur (about 167 places), decisions D1 to D9 and his answers to questions 57, 73, 96 to 104
and 106 to 114.

- **Recurring expressions, one wording each:** `Helstu formúlur` for `Lykilformúlur` (12 games),
  a hyphen between a bond's atoms and the word (`C–Cl-tengin`, 26 places), `jafnstór`,
  `jafnmargar` and the like joined (56 places), `Hvað verður um …?` for `Hvað gerist við …?`,
  `Talan er of gróft námunduð til að hægt sé að meta hana.` on every bench, `Svarið þitt` and
  `valið þitt` for `Þitt svar` and `þitt val`, and a full stop on every message of the lab-report
  server.
- **His own answers:** Sykrur's box is `D-mynd eða L-mynd` and Prótein's amino acids are
  `L-mynd` and `D-mynd`; `glýkósíðtengi` alone; `tvíjón (á ensku zwitterion)`;
  `karboxýlhópur, öðru nafni sýruhópur` once and `karboxýlhópur` after that; `ógreinótt` and
  `greinótt` for a chain; `Að neikvæða raftroðinu` and `Að jákvæða raftroðinu`; in
  Stuðpúðasmíði a count ending in a lone 1 takes the singular (`0,010 móli`); the chemistry
  page says `Fleiri viðfangsefni fyrir valáfanga og efni fyrir F-bekki eru í vinnslu.`; the
  front page's tab is `Námsvefur Kvennó - Efnafræði og íslenska`; the marking sheet's rows read
  `Uppsetning með upplýsingum um framkvæmd, …` and `Greinilegt samræmi milli kafla …`;
  `regla Le Chateliers`.
- **The achievements module is deleted** (question 99): no game had used it since April 2026.
- Leysnijafnvægi's part 1 names the game `Jafnvægisstjóri` by its card (D6), and
  `stated-claims.test.ts` now holds that name to the Year 3 page.

**Claude's readings in it, for Siggi to overrule:**

- [ ] **Row 576 is not applied:** Mólhugtakið keeps `fjöldi einda`.
- [ ] **`Hvað verður um …?`** went into every question of that shape, not only the rows listed,
      but `Hvað gerist við anóðuna?` stays, since there `við` means at.
- [ ] **`jafn` is joined to every adjective and adverb after it** (56 places); `jafn vel` in
      the sense of even stays apart.
- [ ] **`karboxýlhópur` also in Lífræn efnahvörf's two places**, so the two games agree.
- [ ] **Prótein's teaching sentence gained the signs once:** `að neikvæða raftroðinu (−)` and
      `að jákvæða raftroðinu (+)`, to tie the words to the picture.
- [ ] **Sykrur's answer row is named `D eða L`**, and `Mikið greindar` became `Mjög greinóttar`.
- [ ] **`Keðjan` is also the board's group label in Einingakeðjan**; Einingagreining keeps
      `Keðjan þín`.
- [ ] **`Þitt val` stays on pH Títrun's graph** and `Lykilhugtök` stays where it heads a list
      of terms.
- [ ] **`Brauðmolaslóð` and `Augnablik...` in every place** that carried the old label, the
      Íslenskubraut pages and the sign-in guard included.
- [ ] **The pictograms' credit (question 97) goes in with the Íslenskubraut card rows**, since
      the printed sheets carry it and are rendered again there.

### C104. The site text review's Íslenskubraut rows, applied (2026-12-29)

Siggi answered rows I1 to I16 and the Íslenskubraut questions in the review document's tab "Left
to decide" (C101, C103), and said yes to all seven rows of the tab "Card proposals" the same
evening. This is that part: the cards, their sheets, the guessing games, the recordings, the
glosses and the pictures. He overruled Claude's advice to leave the card rows to the teachers'
read, so the teachers now read the new text.

- **Dýr:** `plöntur og kjöt (alæta)` for `bæði (alæta)`; `á sveitabæ` for `á bæ`; the A2 frame
  is `Þetta er ___ sem lifir ___.` (question 77: an animal `lifir` somewhere); the A2 example
  ends `Það hefur hreistur og sporð.`, since its frame takes two nouns.
- **Farartæki:** `reiðhjól` for `hjól` (questions 79 and 88); `til að flytja vörur` and
  `til að bjarga fólki`; `í sérstökum tilvikum`; the vocabulary groups are `Hvar fer það?` and
  `Hvenær`; the sentence builder's frame `Það fer ___.` takes its words from `Hvar fer það?`
  (`á landi`, `á sjó/vatni`, `í lofti`), not from the question `Hvar er hægt að nota/finna þetta?`.
- **Klæðnaður:** the question is `Hvaða flík er þetta?`; `teygjanlegt` for `sveigjanlegt`;
  `við sérstök tilefni`.
- **Matur:** `Matreiðsla` for `Undirbúningur`; `seigt` for `sveigjanlegt`; the question is
  `Hvernig er það í laginu?`.
- **Staðir:** `úti á landi/í sveitinni`; `Úr hverju er það byggt?` and `Hverjir fara þangað?`;
  the B1 frame is `Þetta er ___ sem er ___.`, without `staðsett`.
- **Manneskja:** `læknar fólk` and `skapar list`.
- **Skólinn:** `skólameistari` for `skólastjóri` (question 85: "In Kvennaskólinn it is
  skólameistari"); `ræðum saman` and `kynnum verkefni`.
- **Three cards (Dýr, Klæðnaður, Matur):** the frame is `Það er ___ viðkomu vegna þess að ___.`
- **Card proposals, all seven as written:** Manneskja's guessing game holds a job only where
  the card has a word for what the person does: nemandi, kennari, kokkur and söngvari at A1,
  læknir and íþróttamaður from A2, leikari at B1, and lögreglumaður is out. For that `kennir`,
  `eldar` and `syngur` moved from A2 to A1 and `keppir` is new at A2. Skólinn has no guessing
  game any more, so the build renders 18 game sheets. Five cards (Dýr, Matur, Farartæki, Staðir,
  Klæðnaður) have an A1 teacher note of their own, each ending on that card's words
  (`hundur → hann, kisa → hún, lamb → það`).
- **Question 83, "remove from A1":** the sentence builder's subject list holds only the words
  the card prints at that level, so Manneskja's A1 builder no longer offers `listamaður`,
  `stjórnmálamaður` or `hjúkrunarfræðingur` (`loadBuilder` in `scripts/islenskubraut/load.mjs`,
  which reads a vocabulary group's `startsAt`).
- **Words on the pages:** `Sækja spjaldið (PDF)`, `Byrjendastig` and `Grunnstig`, `Veldu stig`,
  and `Meira efni á netinu` over the links out (question 94; it said `Fleiri úrræði`).
- **The pictograms' credit (question 97):** `Myndtáknin eru eign héraðsstjórnar Aragóníu. Sergio
Palao gerði þau fyrir ARASAAC (https://arasaac.org), sem dreifir þeim með Creative
Commons-leyfinu BY-NC-SA.`, on the pages, the front page and the printed sheets.
- **The can-do sheet's instruction** speaks of the student, as its first sentence speaks to
  the teacher: `Nemandinn les hverja setningu og merkir við það sem passar núna.`
- **What came with it:** 22 new recordings in the same voice, glosses for every new or changed
  word in Polish and for the A1 ones in the six other languages, and six new pictures.

**Claude's readings in it, for Siggi to overrule:**

- [ ] **`drynur` stands on Farartæki where he approved `drunar`.** BÍN does not know `drunar`
      as a verb form; the verb is `drynja` (`vélin drynur`). Say if another word is meant.
- [ ] **`suðar` stays beside it.** The row in the document said `öskrar` and `suðar` both
      become one word, but the review rows behind it change only `öskrar`, and a quiet vehicle
      `suðar`.
- [x] **The six new pictures are approved** (Siggi, 2026-12-29, "Approve all six"; C10):
      `á landi` (2302), `á sjó/vatni` (2925), `í lofti` (38270), `kennir` (26809), `eldar` (2342)
      and `syngur` (6960). The printed A1 card and word list carry them.
- [ ] **Three pictures kept their approval under a longer word,** since each is the same picture
      of the same thing: `á sveitabæ` (3337), `reiðhjól` (6935) and `til að flytja vörur`
      (10351).
- [ ] **Manneskja's picture on the front page and its words on the home grid changed.** The
      artist's picture went with question 83, so the front page shows the teacher at a
      blackboard (2456), and the home grid's card reads læknir, kokkur, söngvari.
- [ ] **`kennir`, `eldar` and `syngur` at A1 is a level change**, which the Icelandic teacher
      still has to read with the rest of A1.
- [ ] **`lifir` also in Dýr's B1 example** (`hann syndir og lifir í sjónum`), to match the frame.
- [ ] **Staðir's frames follow the new question:** `Það er byggt ___.` and
      `Það er byggt ___ sem er ___.` Its B1 example reads `Þetta er safn sem er í borginni.`
- [ ] **Matur's description on the home grid** says `matreiðslu`, with the group's new name.
- [ ] **Staðir's group `Hvað gerir maður þar?` now has the same words as its context question.**
      The printed-card test finds the context box at the last place the words stand.
- [ ] **`orðalistanum` is accepted by Claude in `ekki-i-bin.yaml`,** in Skólinn's B1 note
      (`úr orðalistanum LÍNO-2`): BÍN does not list the compound.
- [ ] **The new recordings and glosses are machine-made drafts** like the rest: the recordings
      join the listening page's list, and no speaker has read the glosses (C15, C18).

### C105. The independent review's first fixes (2026-12-30)

Siggi had all of efnafræði reviewed afresh on 2026-12-30 and answered "Fix 1, 2 and 5 first."

**No. 5, text that is hard to read.** Buttons with white text are a darker orange (`#c04e0e` for
`#f36b22`), and the grey of the chapter lines and other small text is darker. The brand orange itself
is unchanged: the site's name, borders and marks keep it. Every recorded screen was scanned at phone
size, and no text is under 4,5:1 but struck-out and disabled controls.

- [ ] Look at the darker orange on a button and say if it is too far from the school's colour.

**No. 1, Back and reload.** Every section of the 37 games has an address (`…/molmassi.html#level2`
or the like). Back goes to the menu, and a reload keeps the run. Every recorded screen was reloaded
in Chromium and compared. Four small things start over on a reload: an opened list of rules in
Útfellingarhvörf, the counter in Hvarfhraði's collision picture, the animation in
VSEPR-rúmfræði's part 1, and a cell left running in Oxun og afoxun.

**No. 2, what the result says.** `N af M rétt` is counted as before. Under it stands how many were
right at the first try, then the items that did not count and `Æfa bara þetta`. New Icelandic,
drafted by Claude: `Allt rétt í fyrstu tilraun`, `4 í fyrstu tilraun, 2 í annarri`,
`4 í fyrstu tilraun, ekkert í annarri`, `Þetta gekk ekki upp`, `svarið var komið fram`,
`Æfa bara þetta`, `Niðurstaðan breytist ekki við að æfa þetta aftur.`,
`Þú æfðir aftur það sem gekk ekki upp: 2 af 3 rétt.`, and names for single items such as
`Hvað heitir sameind 3?`.

- [ ] Read the new lines on a result screen and say if a word should change.
- [ ] On a phone: open a section, answer two items, press the phone's own Back button and open the
      section again. It should go on where it was. Then lock the phone in the middle of an item for
      some minutes and see that the run is still there. No real phone has been tried.

**Hvarfhraði: Brown's 14.4 is Ítarefni** (Siggi, 2026-12-30: "Hvarfhraði: 14.4 is ítarefni", which
replaces the ruling of 23 December that it is taught). The practice Heildað hraðalögmál og Arrhenius
is now two: `Arrheniusarjafnan`, which is taught, with three questions, and `Heildað hraðalögmál`,
marked, with seven. Nærmynd is about half-life alone, so it is marked too: that is Claude's reading.
Both marked cards stand last on the menu. New Icelandic, drafted by Claude: the card texts `Finndu
virkjunarorku út frá hraðaföstum við tvö hitastig.` and `Reiknaðu [A] eftir tímann t og
helmingunartíma.`, and the result lines `Arrheniusarjafnan segir hvernig hitastig breytir k.` and
`Heildaða hraðalögmálið segir hve mikið er eftir þegar tíminn t er liðinn.`

The three questions name their substance now: `Hver er virkjunarorkan við niðurbrot HI?`

- [ ] Say if Nærmynd should not carry the mark.

**Lögmál Hess says where its ΔH°f values come from** (Siggi, 2026-12-30: "Say where the delta H
values come from"). Part 3's page and table say `Heimild: Efnafræði 2e, viðauki G. Á jöfnublaðinu eru
sum gildin önnur.` The numbers are unchanged. For CaCO₃ the sheet, which has Brown's values, gives
another ΔH.

- [ ] Read the new line and say if a word should change.

### C106. Practice the class materials ask for (2026-12-30)

Siggi sent the weekly plans, class work and exams of EFNA2MH03 and EFNA2EH05 on 2026-12-30 and
answered "Yes to 1" to building what they ask for and the games hardly trained, in the order the
classes reach it. No question or number is copied from a test. All the Icelandic is drafted by
Claude.

**Frá grömmum í kJ** in Lögmál Hess, an `Æfing` after part 1: six problems from a mass to ΔH and
one of them back. Varmamælingar and Tengjaorka got the `±` key with it, since an iPhone's keypad for
numbers has no minus.

- [ ] Read the practice once: the teaching page, the six problems and the four slips.

**Hvar eru flest atóm?** in Mólhugtakið, an `Æfing` after part 3: eight comparisons of four samples
given in moles, grams, particles or litres. The student picks the sample and types its moles of
atoms, and both must be right, so a guess does not count. A right pick with a wrong number is told
that the pick is right.

- [ ] Read the practice once: the teaching page, the eight questions, the hint and the slips.

**Orkurit með mörgum skrefum** in Hvarfhraði, an `Æfing` after part 3: eight questions on energy
profiles of two and three steps. **Part 2 now asks for the unit of k** too, and an item counts only
with it right.

- [ ] Read the practice once, and part 2's box `Einingin á k` with the sentence for a wrong unit.
- [ ] The word for the top of the curve: the game says `virkjaður komplex`, which the book and the class
      sheets share. `ordabok.md` has `virkniástand` for the transition state, the book also says
      `hvarfástand` and `virkjunarástand`. Which one should all of them use?

**Byrjun, breyting, lok** in Takmarkandi hvarfefni, an `Æfing` after part 2: the class's mole table,
four problems of four steps (which reactant is limiting and why, the change, what is left, the
grams). The table prints − and + itself, so the student types only amounts.

- [ ] Read the practice once: the teaching page, the four reasons offered in the first step and what
      a wrong row is told.

**Upprifjun í EFNA2MH03 and Upprifjun í EFNA2EH05**, two new games, each last on its year's page: a
mixed set for the practice exam and one for the final, one item of each topic in a new order. The
result links to the section that practises what was missed. Each topic has three items (17 topics in
the first, 15 in the second), so a student meets new ones three times.

- [ ] Read the items once, by playing each set or in `src/data/topics.ts` of each game.
- [ ] Is the choice of topics right for each exam? The practice exam sets hold 9 and 12, the finals 12.
- [ ] Open both on a real phone.

**Jónir í lausn** in Lausnir, an `Æfing` after part 3 and before Lausnatilraunin: eight items from
counting the ions of one formula unit to the molarity of an ion in a solution made from a weighed
salt.

- [ ] Read the practice once: the teaching page, the eight items and what each slip is told. The
      word for one unit of a salt is the book's `formúlueining`.

**Jónir og eðalgös** in Rafeindabygging, an `Æfing` after Gildisrafeindir og jónir: seven items on
which ions have a noble gas's rafeindaskipan.

- [ ] Read the practice once. A first-year who opens the game from the Year 1 list sees the card too,
      though the line naming that course's sections does not mention it: should it?

**Tegundir tengja and Grindarorka** in Lewis-myndir, two `Æfing` cards after Gildisrafeindir: six
items each, on jónatengi against skautað and óskautað samgilt tengi, and on what grindarorka is and
what decides its size.

- [ ] Read both once.
- [x] Grindarorka is given as positive, as the Icelandic book has it. The class uses the same sign
      (Siggi, 2026-12-30).

### C107. Brunagreining as Ítarefni in Reynsluformúlur (2026-12-31)

Siggi, answering the core parts list: "Mark the three as ítarefni." Part 3 now ends `N af 4 rétt`,
and the three problems on brunagreining follow the result with their own page, marked and uncounted.

- [ ] Read the card's new sentence, drafted by Claude: "Finndu sameindaformúlu út frá mólmassa. Þrjú
      verkefni um brunagreiningu fylgja sem ítarefni." The card is still called "3. Sameindaformúla
      og bruni"; say if `og bruni` should go.

**The same day in EFNA2EH05** (Siggi, "Mark all three"): vokmyndir in Lewis-myndir, svigrúmablöndun
with σ- og π-tengi in VSEPR-rúmfræði, and part 3 of Oxun og afoxun. Counting the σ- og π-tengi, and
the card σ- og π-tengi í stærri sameindum, as part of svigrúmablöndun is Claude's reading.

- [ ] Read the two part 3 cards and the opening pages, drafted by Claude. The parts are still called
      "3. Formleg hleðsla og vokmyndir" and "3. Svigrúmablöndun og skautun"; say if they should change.

### C108. Aðalatriði: the core parts on the menus (2026-12-31)

Siggi approved the list of core parts ("Core parts looks OK") and chose "Mark on the core cards". 26
menus of the four spring courses carry it; `core-parts.test.tsx` holds the list.

- [ ] Read the word and its line, drafted by Claude: "Aðalatriði" and "Byrjaðu á þessum hlutum ef
      tíminn er naumur."
- [ ] The autumn courses EFNA2AT02 and EFNA3JL05 have no marks yet. Their lists wait for the weekly
      plans.
- [ ] Look at one menu on a real phone and in Safari.

### C109. Leystu á blaði: paper tasks with a model answer (2026-12-31)

Siggi judged the sample in Hvarfhraði ("Checklists look ok and 3 tasks per game look right"), and
the games of EFNA2MH03 and EFNA2EH05 get three tasks each.
He then asked for versions ("Then add the versions"): a calculation task has two or three,
written out and checked, and a drawing or an explanation has one. His corrections the same day:
`dívetnissúlfíð` for H₂S, `toppur` for the peak of an orkurit, `þéttað form` for the short electron
configuration, `áttuhvolf` for the octet, and each polarity arrow drawn beside its bond.

- [ ] Read the tasks, model answers and checklists. All were drafted by Claude.
- [ ] Say whether the model answers show the working the way it is marked in class.
- [x] The name of H₂S in water, in Nafnakerfið: `Vetnissúlfíð` ("Use vetnissúlfíð", Siggi,
      2026-12-31), without the ending `sýra`. The gas is still `dívetnissúlfíð` everywhere.
- [ ] Say whether `áttureglan` keeps its name. It was left as it is.
- [ ] Try one on a real phone and in Safari.

### C110. Other numbers on each run (2027-01-01)

Siggi: "Start on 9 and 10", of the independent review's list. Seven games that asked the same
questions every time now have a second set, and some a third, that comes on the next run: Galvaníker,
Rafgreining, Kjarnahvörf, Kjarnorka, Lotubundnir eiginleikar, Hendni and Reynsluformúlur. Questions
that are about one particular case, and Handhverfur in Hendni, still repeat.

- [ ] Read the new versions. All were drafted by Claude.
- [ ] Say whether the lines on the opening page are fine:
      `Ef þú æfir aftur eru aðrar tölur í sumum verkefnunum.`
      and, for substances, `færðu önnur efni` or `færðu aðrar sameindir`.
- [ ] Try one on a real phone and in Safari.

### C111. Gaslögmál names the mistake in a wrong answer (2027-01-01)

Number 10 on the independent review's list. A wrong answer in parts 1 to 4 and in Keppnishamur now
names six mistakes beside °C for kelvin, where the number shows which one it is.

- [ ] Read the six sentences: `slipText` in `3-ar/gas-law-challenge/src/components/GameScreen.tsx`.
- [ ] Say whether a common mistake is missing.

### C112. Small fixes from the review's list (2027-01-01)

Numbers 12, 20, 22, 23, 28 and 29 of the independent review. A wrong address on the site now says
`Síðan fannst ekki`, each page names itself in the browser tab, and every game opens on its menu
whatever its saved progress holds (`repairProgress`, held for all the games by
`damaged-progress.test.tsx`). A table wider than its box can be scrolled from the keyboard
(`ScrollBox`).

- [ ] Read the drafted text: the page for a wrong address (`apps/landing/src/pages/NotFound.tsx`),
      and two answers in part 3 of Hvarfhraði, which no longer say that a mechanism always has one
      rate-determining step: "Hér er skref 2 miklu hægara en skref 1 og ræður því heildarhraðanum
      eitt." and "Í þessum hvarfgangi er annað skrefið miklu hægara en hitt og það er
      hraðatakmarkandi."
- [ ] Safari: Tab reaches a wide table on a narrow screen, and the arrow keys scroll it.

### C113. Other numbers on each run in the autumn's calculation games (2027-01-01)

Number 9 of the independent review, the last three of its ten games: Jafnvægisfastinn,
Leysnijafnvægi and Stuðpúðasmíði. `Æfa aftur` poses a second set of amounts, salts or pH values. The
answers are derived and the tests hold both sets.

- [ ] Read the second sets once in each game (the first run poses the old questions; choose
      `Æfa aftur` on the result). New sentences stand under six mixtures in Leysnijafnvægi and ten
      recipes in Stuðpúðasmíði.
- [ ] On a real phone: play one section twice and check that the numbers change.

### C114. Heat and work, ions to draw, and two repeated reactions (2027-01-01)

Numbers 15, 16 and 25 of the independent review. Lögmál Hess has a practice on the signs of q and w
and on ΔU = q + w, `Innri orka: varmi og vinna`, after Kanna. Part 2 of Lewis-myndir has three ions,
NH₄⁺, NO₃⁻ and CO₃²⁻, before the exceptions to the octet rule, so it ends `N af 12 rétt`; the double
bond is right at any O. In Varmafræði spámaður's third part ammonia burns and ammonium nitrate
dissolves where the Haber and contact processes stood a third and a second time.

- [ ] Read the new practice's page and eight items, the ions' hints and explanations, and the two new
      problems (ids 24 and 30).
- [x] `Innri orka: varmi og vinna` is one of EFNA2EH05's core parts (Siggi, 2027-01-01) and carries the
      mark `Aðalatriði` (C116).
- [ ] The book writes innri orka as U and says E is also used; the class notes write ΔE. The
      practice says both on its page and uses U after that.
- [ ] On a real phone: draw NO₃⁻ with the double bond at each O.

### C115. A page of results, and three figures in Mólhugtakið (2027-01-01)

Numbers 11 and 17 of the independent review. `/efnafraedi/nidurstodur`, `Mínar niðurstöður`, linked at
the foot of the chemistry page, lists the best result of every section finished in this browser, to
show, print or save as a PDF. Every `ResultScreen` notes its result (`packages/shared/utils/results.ts`).
Nothing is sent or stored on a server, and a name typed on the page is printed and not kept. Part 2 of
Mólhugtakið printed four figures from data of three or fewer; it now prints three and says so.

- [ ] Read the page's drafted text (`apps/landing/src/pages/MyResults.tsx`) and the line under the
      three equations in part 2 of Mólhugtakið.
- [ ] The list starts empty: results from before this was deployed are not in it.
- [ ] On a shared school computer the list holds everybody's results. Is `Eyða listanum` enough?
- [ ] Print it from a phone and from a laptop, and from Safari.

### C116. The answers to the morning list (2027-01-01)

Siggi answered questions 2 to 10 of the morning list with yes; the lab reports question waits.

- **Two games are renamed.** Jafnvægisstjóri is `Hliðrun jafnvægis` and Varmafræði spámaður is
  `Gibbs-orka`, on the cards, in the tabs, on the menus and in the Year 3 `Námsleiðin` line. Folders,
  addresses and saved progress keep their old names.
- **`Innri orka: varmi og vinna` carries the mark `Aðalatriði`** for EFNA2EH05.
- **Galvaníker has a seventh part, `7. Rafhlöður og efnarafalar`** (six items): the dry cell, what may
  be recharged, cells in series, the fuel cell and why a battery goes flat. The voltages are the
  Icelandic book's.
- **Helmingunartími has a sixth part, `6. Geislaskammtur`** (seven items): Gy, Sv, rad and rem, RBE,
  and what lowers a dose.
- **Einingagreining is shorter.** Part 2 has 10 problems (17 before), part 3 draws 8 of 27 (12 of 41) and Hitastig 6 (8), four of them between °C and K. The kitchen, sport and travel scenarios are
  gone; nm, µm, µg and cm³ came in.
- **No change:** the worksheets' words, the first weeks of Year 1, the electives' place on the Year 3
  page, and the name `áttureglan`.

- [ ] The glossary and the book call ΔG `Gibbs frjáls orka`; the game's name is the shorter
      `Gibbs-orka`. Read the menu once.
- [ ] Read the drafted Icelandic of the two new parts: `galvaniker/src/data/rafhlodur.ts` and
      `helmingunartimi/src/data/skammtur.ts`, with their teaching pages.
- [ ] Read the new problems of Einingagreining: L2-18 to L2-21 in `src/data/problems.ts` and L3-CHEM-1
      to L3-CHEM-4 in `src/data/challenges.ts`.
- [x] (Siggi, 2027-01-01: keep 10.) RBE for alfa radiation is the book's 10. Radiation protection uses 20. The tasks print the value
      they use, so a student is not marked on remembering it.

### C117. Paper tasks and mixed review for the two electives (2027-01-01)

Siggi, 2027-01-01: "Check 27 and leystu á blaði and mixed review now".

- **Faint small text (27)** went with the button colours on 2026-12-30. An axe scan of every recorded
  screen of the five games found two red texts still slightly light; they are `text-red-700` now.
- **`Leystu á blaði` stands in all eleven elective games**, three tasks in each, most calculations in two
  or three versions. Siggi has them in two reading PDFs.
- **Two mixed reviews:** `3-ar/upprifjun-rafefni` (EFNA3RL05, a set for each of its three chapter tests, 28
  topics) and `3-ar/upprifjun-lifraen` (EFNA3LÍ05, two sets, 24 topics), last under each course on the
  Year 3 page. Three items to a topic.

- [ ] Siggi reads the two PDFs: enough working in the model answers, and the Icelandic.
- [ ] Read the reviews' questions once: `src/data/topics.ts` in each, or play each set three times.
- [ ] Which topics a set holds and their share were judged from the chapter tests Siggi sent. He may want
      others: batteries, the radiation dose and light from excited electrons are in none.

### C118. The two autumn courses: practices, paper tasks, reviews and core parts (2027-01-01)

Siggi, 2027-01-01: yes to paper tasks and mixed reviews for EFNA2AT02 and EFNA3JL05, and to practice for
what those courses' tests ask and the games barely trained; "Add batteries"; "Leysnijafnvægi: ítarefni";
"Tables for AT02 and JL05 look OK."

- **Six practices:** `Jónaefni eða sameindaefni?`, `Ensk heiti` and `Frá sameindaformúlu til
reynsluformúlu` in Nafnakerfið; `Raðaðu sýrum eftir Ka` and `Frá pH til upphafsstyrks` in Sýrufastinn; `Leysni
í g/L og Ksp úr pH` in Leysnijafnvægi.
- **`Leystu á blaði`** in every autumn game. Rafeindabygging has a set of its own at `?ar=1`.
- **Two mixed reviews:** `1-ar/upprifjun-efni` (EFNA2AT02, three sets) and `3-ar/upprifjun-jafnvaegi`
  (EFNA3JL05, two sets). The review for EFNA3RL05 asks about batteries too.
- **`Aðalatriði`** on the cards Siggi approved for both courses.
- **Part 3 of Leysnijafnvægi is `Ítarefni`.**
- **Einingagreining part 2** has everyday units again: a price, miles and pounds.
- The RBE for alfa radiation stays the book's 10 (Siggi, same day), which closes that box in C116.

- [ ] Siggi reads the two PDFs of paper tasks: enough working in the model answers, and the Icelandic.
- [ ] Read the six practices and the two reviews once: the files in `src/data/` named above.
- [ ] Play one practice and one paper task on a real phone, and in Safari.
- [x] The six practices that match the tests carry `Aðalatriði` too (Siggi, 2027-01-01: "If they are on the
      tests, they should be aðalatriði?"). PR 414.

### C119. Significant figures in the calculation questions (2027-01-02)

Siggi: "go through the other games for significant figures", number 17 of the independent review. Every
calculation question's data was compared with the answer printed for it. Most that failed gave data with one or two
figures (`0,12 M`) and printed three (`0,240 M`); the data has three now (`0,120 M`), so no answer moved.

- **Changed:** Mólhugtakið parts 2 and 3, Lausnir part 3 and Jónir í lausn, Rafgreining part 3 (Frá straumi til massa),
  Helmingunartími, the paper tasks in Mólhugtakið, Lausnir, Rafgreining, Helmingunartími and Galvaníker, and five of
  the mixed reviews. ΔG° worked from a cell voltage in Galvaníker is in whole kJ. Two review questions have new data:
  a cell of Al and Fe (EFNA3RL05), and a ΔG° at 350 K (EFNA3JL05).
- **Left alone:** the labs, which follow the worksheets' figures; values carried on the way to an answer, which
  keep a figure more; exact counts; and Gaslögmál, which already rounds to the data and says so.

- [x] **Ruled 2027-01-02:** "Ka/KSP, round final answer to two, keep three in the steps." A final answer
      worked from a Ka, a Kb, a Ksp or a pH has two figures in Sýrufastinn, Leysnijafnvægi and Upprifjun í
      EFNA3JL05, and the lines before it three. An answer with three figures is still marked right.
      A step is printed with a fourth figure where three would round to another answer
      (`stepFigures` in `@shared/utils`; `worked-lines.test.ts` in Sýrufastinn holds both games to it).

## D. Work that needs no ruling

### D1. Defects found in passing (their own PRs)

From the vertical-scroll design's §7 and the mobile-pass decisions' last section.

- [x] **Found writing the game READMEs (2026-11-02, PR #137)**. All six fixed 2026-11-02, in the PR
      after #137; each README now lists its fix under `## Open` as fixed:
  - [x] **Closing screen after Stig 3 whatever else was played:** `Þú hefur lokið öllum stigum!`
        and `Lokið` for an unplayed level, in pH Títrun, Lögmál Hess and Lífræn nafnagift
        (`handleLevel3Complete` always routes to `'complete'`). Lausnir, Hvarfhraði and
        Millisameindakraftar were fixed with an all-done check; copy theirs. Other games
        unchecked.
  - [x] **VSEPR draws CO₂ and SO₂ with single bonds:** `geometryToMolecule` always uses
        `'single'` and no caller passes `'double'` (`utils/vseprConverter.ts`).
  - [x] **VSEPR Stig 2:** the pair counts are graded with `parseInt`, so `2,5` counts as 2
        (`Level2.tsx:418-419`); an explanation of 10–20 characters enables Athuga and then shows
        Rangt (`:427`, `:474`).
  - [x] **Rafeindabygging Stig 2's label and placeholder are oxygen's configuration**
        (`1s2 2s2 2p4`, `Level2.tsx:307,314`), one of the eight answers it asks for; the menu card
        says the same (`App.tsx:245`).
  - [x] **Terms:** Lögmál Hess Stig 2 puzzle 4's hint says `millistig` (`data/puzzles.ts:177`;
        `ordabok.md` gives `milliefni`), and so does Einingagreining's `Level3.tsx:227`, with
        the wrong gender (`margar`); VSEPR says `Þríhyrnd` for trigonal planar in three places
        (`App.tsx:336`, `Level3.tsx:488`, `:1096`) where Stig 1 and 2 use
        `þríhyrningslaga flatt`.
  - [x] **Millisameindakraftar Stig 3 keeps the English `vs` in three titles**
        (`Level3.tsx:27`, `:141`, `:365`), which decision 73 removed from challenge 6.
- [x] **Lab reports pinned the PDF.js worker to a typed version**, `5.5.207` in
      `apps/lab-reports/src/utils/fileProcessing.ts`. Production builds sit under a subpath and so
      always load the worker from cdnjs at that version; the worker refuses a library of any other
      version, so merging the pdfjs-dist 6 bump (#133) would have broken every PDF upload, with CI
      green. Found 2026-11-02 reviewing #133; the URL now takes `pdfjsLib.version`, held by
      `pdf-worker-version.test.ts`.
  - [ ] **Siggi: after merging #133 and deploying**, upload one PDF to lab reports (on hold with
        lab reports, see D4). v6 also needs Chrome 125 or Safari 18 (iOS/iPadOS 18) to read PDFs.
- [x] **The phone bottom bar's active item failed contrast**: brand orange on orange-50 is 2.9:1,
      under the 4.5:1 that 12 px text needs. Found 2026-10-16 by the first axe check run at 360 px
      (the Íslenskubraut recordings' e2e test); every earlier axe check ran at desktop width,
      where the bar is hidden. Fixed in `packages/shared/components/BottomNav.tsx` with
      `kvenno-orange-700`, as the games' orange text already uses. Only phones see the change.
- [x] **buffer Stig 1** shows a live 'Fullkomið!' pill on the pH readout that can contradict a
      'Rangt' verdict. Already fixed 2026-09-23, found 2026-10-02: the pill reads the grader's own
      `isCorrect`, and `level1-flow.test.tsx` holds it.
- [x] **equilibrium-shifter** shows 'Stig: 0' in Lærdómshamur, a score in a learning mode. This
      overlaps C3 item 1. Already gone since 2026-09-23 (`2f8340d`); with item 1 (PR #85),
      Lærdómshamur also stops keeping a hidden score and counts `N af M rétt` instead.
- [x] **lausnir** Stig 1: 'Athuga lausn' gives no feedback outside the tolerance. This is C3 item
      60, listed here because it is a plain defect. Fixed 2026-10-03: the message says which way
      the concentration is off and goes once the beaker changes, held by `phone-scroll.test.tsx`.
      Its wording is a draft.
- [x] **organic-nomenclature `AnimatedMolecule`** overlapped atoms from 4 carbons up. No longer
      reproduces, checked 2026-10-01 (PR #79): every Stig 2 molecule, branched ones included, is
      drawn with all atoms apart (tightest gap 12,8 units, hexane), and `molecule-drawing.test.tsx`
      now holds it.
- [x] **syrufastinn, leysnijafnvaegi:** `Áfram í Skilja` / `Áfram í Æfa` return to the menu
      instead of the next phase. Fixed 2026-10-02 (PR #82), held by each game's
      `phase-flow.test.tsx`.
- [x] **jafnvaegisfasti `AefaScreen.tsx`:** the KpTask `veldisvisir` message blames the wrong
      mistakes. Fixed 2026-10-02 (PR #82): neither slip it named lands there, so the message now
      names the power of ten, and `kpSlip` reads the Δn-sign and °C slips off the value and names
      them (`kp-slip.test.tsx`).
- [x] **lotukerfid `PeriodicTable.tsx`:** `role="grid"` with no rows or cells. Fixed 2026-10-02
      (PR #82): a labelled group of buttons, arrow keys unchanged.
- [x] **hess-law Stig 2 `EquationBlock`:** a `role="button"` card containing its own buttons.
      Fixed 2026-10-01 (PR #79): the card is a group, and selecting it is a real toggle button.
- [x] **vsepr `BondAngleMeasurement.tsx`:** tick labels show the half-angle. Fixed 2026-10-01
      (PR #79): the tick for an angle sits at half of it, so a bond lies on its own label.
- [x] **lewis Stig 3:** a formal charge of 0 prints as `+0`. Fixed 2026-09-30 (PR #70).
- [x] **Lewis +1 formal-charge badge** is red on a red O atom, so it is hard to see. Lewis no
      longer draws with `AnimatedMolecule` (PR #71); the shared badge now has a white ring as
      well, 2026-10-01, PR #72.
- [x] **vsepr Stig 1, the three-domain bent card** — **not a defect, retracted 2026-10-02.** The
      pyramid sentence belongs to the `trigonal-pyramidal` card two entries below; `bent-2` says
      `Stakt par ýtir bindandi pörum saman — lægra horn.`, which is right. Misread from a grep.
- [x] **`bg-kvenno-orange-dark` and `hover:bg-kvenno-orange-dark` do nothing.** No such colour
      token exists (the theme has `kvenno-orange-600`), so 77 hover states across the games never
      change colour. Found 2026-10-01; Lewis uses `kvenno-orange-600`. Fixed 2026-10-02 (PR #82):
      hover and ring `-600`, the eight text uses `-700`, held by `kvenno-orange-tokens.test.ts`.
      The text colour is a visible desktop change in `jafnvaegisfasti`.
- [x] **`gradeScientific`:** fixed 2026-10-02 (PR #82) — it reads the value the fields make, so
      a whole power of ten is the power however the fields split it; `-5,0` is read as -5; and an
      `ogilt` carries a `reason`, so the four call sites say what to fix
      (`INVALID_ENTRY_MESSAGE`).
  - it diagnoses a 10× slip as wrong digits;
  - its `ogilt` prompt could say what went wrong;
  - it rejects `-5,0` as an exponent.

  See the decisions doc's last section.

- [x] **The brand fonts never load on landing, lab-reports or the games** (found 2026-10-10, with
      D3). `theme.css` names DM Sans and Plus Jakarta Sans, and `apps/landing/src/index.css`,
      `apps/lab-reports/src/index.css` and `packages/shared/styles/game-base.css` import them from
      Google, but each `@import url(…)` comes after other rules, so the build drops it: the landing
      bundle's CSS holds no import at all. Every page has shown the system font. The CSP would
      block Google anyway. Íslenskubraut now bundles both from `@fontsource`; doing the same
      elsewhere changes how every page looks, so `desktop-compare` will report every game. The
      alternative is to drop the two names from `theme.css` and keep the system font on purpose.
      — 2026-10-24, the alternative, since CLAUDE.md's design system says "System font stack":
      the three Google imports are gone, the shared tokens and `game-base.css` name the system
      font, and Íslenskubraut sets the two names in its own `index.css` beside the fonts it
      bundles. No page changes, since none ever loaded them. `system-font.test.ts` holds it.
- [x] **The report rubric for year 3's Tilraun 3 required the bottle's 450 mL to be added to the
      balloon's volume** before PV = nRT (`apps/lab-reports/src/config/experiments/hlutleysing_syru.ts`),
      as the class worksheet says. That gas was air, in the bottle before the reaction, so the CO₂
      formed is the growth in gas volume, which is the balloon alone: 0,05 mól is 1,20 L at 20 °C
      and 1 atm, and with the 450 mL added a complete reaction reads 137 %. **Siggi's ruling,
      2026-12-23: leave the 450 mL out.** Fixed the same day, the PR carrying this entry: the
      rubric says the balloon's volume alone is the CO₂, and a report that added the 450 mL from
      an older copy of the worksheet loses no points but is told why. `experiments.test.ts` holds
      it. The balloon bench planned for `3-ar/gas-law-challenge` follows the same rule.
  - [ ] **The worksheet still says to add it** (hand, Siggi's file). Drafted by Claude to replace
        the sentence with the bracket: _Reiknið nú rúmmál blöðrunnar. Það sýnir hve mikið gasið í
        flöskunni og blöðrunni jókst að rúmmáli við hvarfið, og sú aukning er rúmmál þess CO₂ sem
        myndaðist. Loftið fyrir ofan edikið í flöskunni (um 450 mL) var þar áður en hvarfið hófst,
        svo því er ekki bætt við._

### D2. Operations and tooling

- [x] **A flaky Firefox test of the 3D view** (found 2026-10-24, Dependabot PR #118):
      `e2e/threejs-lazy-loading.spec.ts` › `vsepr-geometry — loads Three.js once a 3D view is
opened` found no `<canvas>` in Firefox on five of seven runs, `main` included. — 2026-10-25:
      the test now writes what the page did into its failure (PR #125), and that showed the cause.
      The runner's Firefox sometimes refused a WebGL 2 context ("AllowWebgl2:false restricts
      context creation on this system"). Three.js then threw, and the throw reached the game's
      only `ErrorBoundary`, which replaced the whole game with its error page.
      `MoleculeViewer3DLazy` now catches a render failure in its own panel
      (`molecule-viewer-3d-error.test.tsx`, PR #126), which is for students too: a school computer
      whose browser blocks WebGL lost the whole VSEPR, Lewis or IMF game, not just the 3D view.
      Playwright's Firefox forces WebGL on (`webgl.force-enabled`), which clears the block, but on
      other runs it finds no GL driver at all ("Exhausted GL driver options"). There the test
      accepts the viewer's no-WebGL panel, in Firefox only and only when the browser logged that
      it could not create a WebGL context; Chromium must still draw a canvas.
  - [ ] **Siggi: the wording of the new panel message.** Under `Þrívíddarsýn er ekki tiltæk` it
        reads `Þessi vafri getur ekki birt þrívíddarsýn á þessari tölvu.` (`ERROR_DETAIL` in
        `MoleculeViewer3DLazy.tsx`), drafted by Claude.
- [x] **`deploy.sh` never installs `server/nginx-site.conf`.** Either document the manual step in
      `docs/DEPLOYMENT.md`, or add an opt-in step to the script. Documented 2026-10-02 (PR #82).
- [x] **The docs disagree on the nginx site filename:** `README.md` says `kvenno`,
      `docs/DEPLOYMENT.md` says `kvenno.app`. Fix them to match whatever the server actually uses.
      2026-10-03: `README.md` now says `kvenno.app`, as `server/nginx-site.conf`'s own header,
      `server/README.md` and `docs/DEPLOYMENT.md` do. — 2026-10-25: the server's file is
      `kvenno.app`, Siggi confirmed, so every doc is right.
- [x] **The three 3D games' unhashed `{game}.js`/`{game}.css` are cached for a year.** Hash them,
      or give them a short cache header. Hashed 2026-10-02 (PR #82), under `assets/{game}/`.
- [x] **pnpm 9.15 → current:** 12.8.1, 2026-09-29, PR #69. It needed `allowBuilds` for esbuild
      and unrs-resolver. `pnpm deploy` still bundles the backend.
- [x] **`scripts/desktop-compare.mjs` is not in CI.** It needs a base build in the same job, and a
      mask for the animated states: buffer Stig 2, vsepr Stig 2, the redox galvanic cell. In CI
      from 2026-10-03 as the `desktop-compare` job: a report in the job summary, not a gate,
      since a content change moves desktop geometry on purpose. A build compared with itself
      differed at 9 of 370 states (PR #83); with the running animations marked `data-live`, SVG
      `<animate>` stripped before capture, and pixels off by at most 16/255 counted as
      anti-aliasing (an input border in redox Stig 3 differed by 11/255 under load), it differs
      at 0 to 1 (nafnakerfid Stig 2, under load).
- [x] **`e2e/` has no `tsconfig`**, so `pnpm type-check` does not cover the specs. Added
      2026-10-02 (PR #82); `pnpm type-check` now runs it, and the specs were already clean.
- [x] **First BÍN lookup.** Done 2026-10-09 (PRs #92, #93), from a cloud session that could now
      reach `bin.arnastofnun.is`; `content/islenskubraut/bin/ordmyndir.json` is committed.
  - The live API answers an unknown form with HTTP 200 and `{"0":""}`, which the documentation
    does not mention; the first run stopped at `umar` until #92 read it as not found.
    The forms field is `bmyndir`, as the documentation's example says.
  - It flagged `endurunnru` and `hálkt`, now `endurunnu` and `hált` (BÍN's neuter dative of
    `endurunninn` and neuter of `háll`). It passed `mjallar` and `súðar` as real forms of
    `mjöll` and `súð`: a check of forms cannot see a real word in the wrong place. In a list of
    animal sounds they are now `mjálmar` and `suðar`. `gelur` is right (`gala`, as a cock
    crows). Siggi confirmed all four the same day.
  - Eight words were left unknown to BÍN-kjarninn. Three sound words were removed the same day;
    five compounds remain (D3's "Words and grammar" item). The check exits 1 until a person
    settles them, which matters only if C7 gates CI on it.
  - [x] **BÍN's licence** — 2026-10-09, supplied by Siggi: CC BY-SA 4.0, and the terms of use
        say not to change the data and to name it as from Beygingarlýsing íslensks
        nútímamáls, owned by Stofnun Árna Magnússonar í íslenskum fræðum. The saved lookups
        carry both statements (`_heimild`, `_leyfi`), and `content/islenskubraut/bin/README.md`
        marks that file as CC BY-SA in an otherwise MIT repo. Nothing a student sees uses BÍN
        data yet, so no page or PDF needs the attribution yet. C7 covers the cards.
- [x] **troika-three-text follows drei's version by hand** (found 2026-12-23, Dependabot PR
      #213). The week's grouped update moved `packages/shared` to troika-three-text 0.54.0 while
      drei 10.7.9 asks for `^0.52.4`, so the lockfile held both. `MoleculeViewer3D.tsx` switched
      the Web Worker off on one copy and drei drew the labels with the other, so the 3D view
      never finished loading under the site's CSP: `e2e/threejs-labels.spec.ts` failed on the PR,
      and again here. With troika back on 0.52.5 and the rest of that update kept, three 0.187.0
      included, it passes. The PR carrying this entry: `.github/dependabot.yml` ignores
      troika-three-text, and `one-troika.test.ts` fails in the Unit Tests job when the lockfile
      holds two versions, naming the cause. When drei moves to a newer troika, that test says to
      move ours with it.
- [x] **jsdom 31 needed the unit tests moved over** (2026-12-23, Dependabot PRs #142 and #265).
      Done 2026-12-29 with jsdom 31.3.0, the PR carrying this tick, which replaces #265 (Siggi:
      "Yes, all three as advised"). 29 of 14 615 tests failed on it, for two reasons.
  - jsdom has answered `window.matchMedia` since 31.1, for a window of 1024 by 768, so `WIDE_QUERY`
    was true and 24 tests written for one column saw the laptop layout. `vitest.setup.ts` takes
    `matchMedia` away before every test file, so the tests see what they always did, and one that
    wants another layout sets its own.
  - It prints a length to six significant digits (`33.3333%`, `170.315px`). Five tests, in
    `1-ar/dimensional-analysis` and `line-drawing.test.tsx`, compared widths more closely than that.
- [x] **Dependency review, and the routine updates** (Siggi's ask, 2026-12-25; the PR carrying this
      entry). Everything in range is refreshed and pnpm is 12.30.1. `overrides` in
      `pnpm-workspace.yaml` hands exceljs a fixed unzipper and uuid, since exceljs has had no
      release since 2023. `pnpm audit` went from 15 findings to none. None of them opened the
      live site.
- [x] **Vitest 5 and helmet 9** (Siggi, the same day: after the routine updates) — done
      2026-12-25, the PR carrying this tick. Vitest 5 no longer reads matcher types from
      `jest.Matchers`, so `packages/shared/utils/vitest-axe.d.ts` declares `toHaveNoViolations`.
      Helmet 9 refuses some settings it used to warn about, none of them ours.
- [x] **Three.js 0.188, in a PR of its own.** Ambient light now adds a sheen to
      `meshStandardMaterial`, so the atoms of the 3D view come out slightly paler. Siggi was
      shown CO₂ and H₂O before and after on 2026-12-29 and approved Dependabot's PR #361.
- [ ] **TypeScript 7, once typescript-eslint runs on it alone.** Dependabot's PR #362 (7.1.2) was
      closed 2026-12-29 (Siggi, the same answer); it offers the next version by itself. The type
      check takes 15 seconds on 7 instead of 97. typescript-eslint 8.79 refuses to start on it: its
      new support for 7.1 still needs TypeScript 6 installed as `typescript` (its issue 13496 is
      about lifting that). Two files use the compiler API that 7 no longer exports and need another
      way first: `e2e/mobile-vertical-checks.ts` and `packages/shared/i18n/__tests__/real-minus.test.ts`.
- [x] **The language switcher's shared parts are removed** (Siggi's ruling, 2026-12-24: "Remove
      it: Icelandic only"; PR 290, after the games' own strips in PRs 280, 284 and 285). Gone are
      `LanguageSwitcher` and `useGameI18n`, and with them `useI18n` and the files `is.json`,
      `en.json` and `pl.json` beside `ordabok.md`: nothing imported the hook, no build copied the
      files and no address served them. `switcher-earns-its-place.test.ts` keeps its name, since
      eighteen game READMEs point to it, and now reads every game from disk: no switcher, no
      translation hook, no `src/i18n.ts`, a page that declares `lang="is"`, and nothing that reads
      `kvenno-language`. `no-flattened-polish.test.ts` is retired, with no Polish left to check.
      `game-titles-agree.test.ts` fails on a `gameTitle` that is not written as a string.

### D3. Íslenskubraut review (2026-10-09)

A full review of the app, its content and its PDFs. The levels question is C8 and the grammar work
is C7; everything else is here. All 18 PDFs were generated and read for this. Content fixes change
what students read, so an Icelandic teacher should confirm the new wording in the same PR.

**Content (`content/islenskubraut/*.yaml`)**

Applied 2026-10-10 (PR for this branch). An Icelandic teacher still has to confirm the new
wording, item by item below. Siggi looked up the new words in BÍN on 2026-10-10 (98 forms,
from the content fixes and the examples and notes). BÍN knew all but one, `setningaramma`, which
joins the list of probably-right compounds below.

- [x] **Frames copied into categories they do not fit.** Manneskja no longer treats a person as
      an object: `Maður notar það til að ___.` is gone, `Maður finnur það ___.` is
      `Hún/Hann er oft ___.`, `Maður notar það ___.` is gone, and
      `Það er oftast notað af ___ til að ___.` is `Hún/Hann er oft ___ vegna þess að ___.`
      Its `Fyrir hvað er manneskjan þekkt?` is now `Hvað gerir hún/hann?`, answered with
      `vinnur`, `lærir`, `leikur sér`, `syngur`, `læknar`, `kennir`, `stjórnar`, `skapar`, which
      also fill A1's `Hún/Hann ___.` Staðir's touch frame is
      `Mér finnst þetta ___ vegna þess að ___.` The repeated A1 `Það er ___.` is gone from Dýr,
      Matur and Klæðnaður.
  - **Left as it was:** Dýr's `Maður notar það ___.` It matches the card's own question
    `Til hvers er það notað?`; whether animals should be asked about at all in terms of use is
    a teaching call.
- [ ] **Words and grammar that look wrong.** The first BÍN run (D2, 2026-10-09) settled part of
      this, and the rest was fixed 2026-10-10.
  - **Fixed, and confirmed by Siggi 2026-10-09:** `endurunnru` → `endurunnu` (three categories),
    `hálkt` → `hált` (Matur, Klæðnaður), and in the sound lists `mjallar` → `mjálmar` and
    `súðar` → `suðar` (Dýr; `suðar` in Farartæki too). The first two are BÍN's forms; the
    last two were real forms of the wrong words, so BÍN alone could not have caught them.
  - **Removed 2026-10-09, Siggi's call:** the sound words `umar`, `dúnar` and `þrymir` (Dýr and
    Farartæki, B1). BÍN knew none of them and which word was meant was unclear.
  - **Fixed 2026-10-10, to confirm:** `Hvenær er þetta sést?` → `Hvenær sést þetta?`,
    `í hátíðum` → `á hátíðum` (five categories), `í sérstakar tilefni` →
    `við sérstök tilefni`, `pilsið` → `pils`, and `sælgæti-sætt` → `mjög sætt`.
  - **Not in BÍN-kjarninn, probably right:** `lestarbraut`, `sportvagn`, `sívalningslaga`,
    `straumlínulaga` and `þríhyrningslaga` (the last is in `ordabok.md`'s chemistry terms), and
    since 2026-10-10 `setningaramma` (B1 teacher note in all six; the app's own tab is
    `Setningarammar`). Each part is in BÍN. A person who has checked them lists them in
    `bin/ekki-i-bin.yaml` with a reason.
  - **Checked on Málið.is, 2026-10-16:** `sívalningslaga`, `straumlínulaga` and
    `þríhyrningslaga` are headwords in Íslensk nútímamálsorðabók and are now accepted. The rest
    are not, and each needs a person:
    - `á lestarbraut` (Farartæki): `lestabraut` is only in Blöndal, while `járnbraut` is in 18
      sources. `á teinum` or `á járnbraut`? **Ruled 2026-12-24 (C57): `á lestarstöðinni`**,
      beside `á flugvellinum` and `í höfninni`; BÍN knows it.
    - `sportvagn` (Farartæki): in no dictionary. `sporvagn` (a tram, 17 sources) or `sportbíll`
      (16) was probably meant; they are different things. **Ruled 2026-12-24 (C57):
      `sportbíll`.**
    - `setningaramma` (B1 teacher note in six categories): `setningarammi` is in no dictionary,
      though the app's own tab says `Setningarammar`. Keep it, or accept it with a reason.
      **Accepted 2026-12-24 (C57)**, as the site's own word, in `bin/ekki-i-bin.yaml`.
- [x] **The shape question is not about shape.** Now shapes only, in all five categories: A1
      `kringlótt`, `ferkantað`, `ílangt`, `flatt`; A2 adds `kúlulaga`, `oddhvasst`, `bogið`,
      `beint`; B1 adds `sporöskjulaga`, `þríhyrningslaga`, `sívalningslaga`, `óreglulegt`. Size
      stays where it already was, in each card's size and looks lists. Farartæki's looks
      question has `ferkantað` for `fernt` and `litríkt` for `hraðvirkt`, and its Eiginleikar
      list `hraðskreitt`/`hægfara` for `hraðvirkt`/`hægvirkt`.
- [x] **Chips repeat what the frame already says.** Where the chips carry the word, the frame
      gives it up: `Það er gert ___.` in Farartæki, Staðir and Klæðnaður, whose chips read
      `úr málmi`; frames end `notað ___` and `fer þangað ___` where the chips read `til að …`;
      Klæðnaður B1 is `Þetta er ___ sem er ___. Maður notar það ___.` The old
      `Það er oftast notað af ___ til að ___.` needed the dative of its who-chips and is now
      `___ nota það oftast ___.`, which takes them as written. Matur keeps `gert úr ___`: it has
      no `úr` chips. Dýr's vocabulary page drops the frame's verb from its chips (`feld`, not
      `hefur feld`; `plöntur (grasæta)`, not `étur plöntur`), with `flýgur`, `syndir`,
      `hleypur` moved to a new `Hreyfing` list, and Farartæki's `hefur hjól` is `hjól`.
  - **Not done here, C7's:** the question cards still give nouns in the nominative
    (`feldur`, `fjórir fætur`) where the frames want another case.
- [x] **Colours and other adjectives offer no feminine form.** Klæðnaður's colours are
      `rauður/rauð/rautt` and so on, with a new `Litur í fleirtölu` list (`rauðir/rauðar`) for
      `buxur`, `sokkar`, `skór` and `hanskar`. Manneskja's one-gender adjectives got the other
      (`látin/látinn`, `fræg/frægur`, `fullorðin/fullorðinn`, `sköllótt/sköllóttur`, and
      `öldruð/aldraður` in the fem/masc order the rest use); Staðir's size is
      `lítill/lítil/lítið`. Neuter-only adjectives that describe `það` (Dýr, Matur) are C7's.

**Examples and teacher notes**

- [x] **Move the examples (`Dæmi`) and teacher notes into the YAML.** Done 2026-10-10: each
      category's YAML now has `examples` and `teacherNotes`, one per level, and the loader
      refuses a missing or empty one. The SPA and the PDF read them from there, so the
      spreadsheet review (`Dæmi`, `Fyrir kennara` rows) and the BÍN check see them too.
      Corrected on the way, for a teacher to confirm: `delfínn` → `höfrungur`, `ólíkt fisk` →
      `ólíkt fiski`, `mynduleg` → `myndarleg`, `flugvél sem er notað` → `notuð`, and the
      pronoun now follows the noun (`Þetta er úlpa. Hún er blá.`, `peysa … klæðist henni`,
      `jakki … Hann er svartur`, `ávöxtur … Hann er sætur`, `bíll … Hann er stór`). Klæðnaður B1
      follows its new frame (`Þetta er jakki sem er úr leðri. Maður notar hann …`). The A1 note
      gains one sentence on the pronoun, since the examples now show it.
- [x] **Take the teacher note off the student card.** Done 2026-10-10: the PDF no longer prints
      it, and the web page shows it below the card, marked as not printed. The notes still read
      the same in all six categories; each category now has its own copy, so a teacher can make
      them specific there.

**PDF and preview**

- [x] **`Efniviður` printed as `fniviður`** on nine cards: Farartæki, Staðir and Klæðnaður at every
      level, in the label beside `Úr hverju er það gert?`. Found 2026-10-16 by comparing every
      string on every card with the text react-pdf writes. **Fixed 2026-10-16.**
  - The cause was not the label, the content or the font format. It was rendering one PDF after
    another in the same process. react-pdf keeps one font object per file, and a document set
    after another could lose a capital from the page and the text layer. Rendered alone, every
    card was whole, which is why the defect would not reproduce in a small document.
  - The talk-to-write sheets showed it too (`Ullin` → `llin`). `renderPdf` in
    `server/src/lib/islenskubraut-pdf.tsx` now reloads the fonts for each document, and every
    PDF goes through it. A test draws `Ullin`, `Um`, `Efniviður` and `Uxi` after a card and
    counts the glyphs; it fails without the reload.
  - Every word of all 72 PDFs now matches its text layer (5,386 words, checked with `pdftotext`).
    The bold `syndir` that lost its `s` and the bold `y` written wrongly into the text layer were
    most likely the same defect: the bold card questions with `lyktar` now extract whole. The
    word lists stay in regular weight, which costs nothing.
- [x] **10 of the 18 PDFs ran onto a fourth page**: A2 and B1 in every category but Manneskja,
      with the question card's second row of context boxes split from their words. Fixed
      2026-10-10 in `server/src/lib/islenskubraut-pdf.tsx`: each question's label sits beside it
      rather than under it, context answers wrap as a line instead of one per line, the question
      page's header is smaller, and no question, context box, word group or frame is split across
      a page break (`wrap: false`). `islenskubraut-pdf.test.ts` holds all 18 to three pages; it
      fails on exactly those 10 against the old renderer. Also fixed while there: react-pdf
      hyphenated words at line ends (`sér-` / `fræðingar`), which a learner reads as two words.
      It now never breaks a word.
- [x] **The vocabulary page filled half of A4 at 10 pt.** Its words are 12 pt now, in larger chips,
      and Klæðnaður's seven word groups still fit one page. 13 pt did not.
- [x] **Pre-render the 18 PDFs at build time.** Done 2026-10-11 (PR for this branch).
      `server/src/scripts/render-spjold.ts` (`pnpm islenskubraut:spjold`) writes every card to
      `apps/islenskubraut/public/spjold/`, gitignored, before the app's `dev` and `build`, so
      they ship as `dist/islenskubraut/spjold/spjald-<flokkur>-<stig>.pdf`. The build fails on a
      card that is not three pages. The button is a plain link with `download`; the app no
      longer calls the backend, and its dev proxy is gone. An e2e test downloads a card through
      the link and fetches all 18, with a missing one answering 404.
  - [x] **After the deploy that carries it, install `server/nginx-site.conf`** — done by
        2026-10-18 (A: the config is installed and all 105 PDFs under `spjold/` answer 200)
        (`deploy.sh` does not install it): it adds `location ^~ /islenskubraut/spjold/`, which revalidates the cards
        rather than caching them and answers a missing one with 404 instead of the app's
        `index.html`. The download works without it, through the `/islenskubraut/` location.
        Then, on https://kvenno.app/islenskubraut/, download one card and check it opens.
  - [x] **Remove `GET /api/islenskubraut/pdf`** once that deploy is live — done 2026-10-24, the
        PR carrying this entry, with its rate limiter and query type. Nothing in the app had
        called it since 2026-10-11, and the 2026-10-18 check (A) showed the static cards live.
- [x] **The preview does not match the PDF.** Done 2026-10-11 (PR for this branch). The tabs
      follow the PDF's pages, `Orðaforði`, `Setningarammar`, `Spurningaspjald`, and the page
      opens on page 1, where it used to open on the question card, the PDF's last page. Each
      sheet is drawn by one `Sheet` frame with the PDF's header and footer, captioned
      `Bls. 1 af 3`, and is A4 at least: content grows the sheet instead of scrolling inside
      it. The question card puts each label beside its question and runs context answers on one
      line, as the PDF does; emoji, which the PDF cannot print, are gone from inside the sheets.
      `preview-matches-pdf.test.tsx` renders all 18 cards both ways and requires every string
      each PDF page prints to appear on its web sheet in the same order; it fails on 18 of 18
      against the old question card.
  - **Confirmed by Siggi, 2026-12-24 (C57):** the card page opens on page 1, Orðaforði, rather
    than on the question card.

**Accessibility and UX (`apps/islenskubraut/`)**

All five fixed 2026-10-10 (PR for this branch).

- [x] **Contrast below WCAG AA.** White on Klæðnaður `#F4A261` was 2,1:1 and on Matur `#E76F51`
      3,1:1, and axe found 63 more failures across the pages. Klæðnaður is now `#A6500C` and Matur
      `#BF3B1A`, the least darkening of each hue that carries white text and its own tinted chips
      at 4,5:1; the other four already passed. The context colours are the `-700` shades, on the web
      and in the PDF. The card text drops its white-on-white washes (`text-white/80`, the `CC`
      subheader, the `bg-white/20` level badge), the grey and warm text on the cards and buttons
      is one shade darker, and the shared header's active track tab is `kvenno-orange-700`.
      `e2e/islenskubraut-a11y.spec.ts` runs axe (WCAG 2.1 AA) on the home page and on every tab of
      every category, with the real header, fonts and colours; it fails on 7 of 7 pages against
      the old code. **The two new category colours are confirmed** (Siggi, 2026-12-24, C57);
      they also print on the PDFs.
- [x] **Level and tab buttons do not expose their state.** The level buttons are a labelled group
      with `aria-pressed`; the views are a `tablist` of `tab`s with `aria-selected`, one
      `tabpanel`, and arrow keys, Home and End between them.
- [x] **Put the level in the URL.** `/spjald/dyr?stig=B1` opens at B1, and choosing a level
      writes it there (replacing the history entry, so Back still leaves the page). An unknown
      level falls back to A1.
- [x] **Google Fonts are imported in `src/index.css`.** They never loaded, CSP or not: the
      `@import url(…)` comes after other rules, so the build drops it, and the app has always shown
      the system font. DM Sans and Plus Jakarta Sans are now bundled from `@fontsource` (Latin
      subset, 84 KB of woff2), so Íslenskubraut shows its fonts for the first time; an e2e test
      asserts both load with every off-site request refused. The same import is dead in landing,
      lab-reports and the games (D1).
- [x] **Download errors use `alert()`.** The error now shows below the button in a live region,
      and the file is saved as `spjald-dyr-A1.pdf`, the name the server gives it.
      Since 2026-10-11 the button is a link to a static file, so there is no request to fail.

**Code**

Both fixed 2026-10-10 (PR for this branch).

- [x] **Which questions are "context" (the coloured boxes) is decided by their emoji.** Each
      question in the YAML now says which it is: a main question carries `label: Útlit`, a
      context question `context: hvar` (or `hvenaer`, `hver`, `notagildi`), and the loader refuses
      one with neither or both. The four colours are set once, in `CONTEXT_COLORS` in
      `scripts/islenskubraut/load.mjs`, and reach both renderers through the generated data. Every
      question kept the role its emoji gave it, so no card changed; that includes Manneskja's
      `Hvað gerir hún/hann?`, which stays a context box (`notagildi`) and could as well be a main
      question. The labels are now words the BÍN check reads, and three of them (`Flokkar`,
      `Lykt`, `Efniviður`) need a `--fetch`. The spreadsheet carries them as it carries icons:
      from the YAML, not as editable rows.
- [x] **Smaller items.** The home grid adds rows as needed (`sm:auto-rows-fr`). The types are
      generated once into both `apps/islenskubraut/src/data/types.ts` and
      `server/src/types/islenskubraut.ts`, and a test holds the two identical; the server's
      `CEFRLevel` is `Level`, as in the app. The PDF renderer is JSX, and its test now calls the
      renderer's components, so it checks every question and label the card prints. The README
      no longer says `data/index.ts` is edited by hand. Also fixed in the PDF while there: the
      vocabulary page's faded subheaders, the white-on-white level badge and the grey footer were
      below 4,5:1, as they were on the web (accessibility, above).

**Features (larger, each its own PR)**

- [ ] **Sentence builder for students**: pick a frame, tap words, get the correctly inflected
      sentence. A1 only, a page of its own per category. In two PRs:
  - [x] Data and engine (2026-10-11): the drafted tags in the YAML (C9), BÍN's inflection
        tables in `content/islenskubraut/bin/beygingar.json` (fetched by
        `pnpm islenskubraut:bin --fetch`), the grammar in `scripts/islenskubraut/smidur.mjs`, and
        `pnpm islenskubraut:smidur` to print every sentence for review.
  - [x] The inflection tables, fetched and committed (2026-10-11). `smidur.test.ts` now builds
        every sentence from them, so a tag or word added without a `--fetch` fails CI.
  - [x] The student page, `/islenskubraut/smidur/:flokkur`, with BÍN's attribution (2026-10-11).
        It shows "Drög" and the card page does not link to it until a level's YAML says
        `confirmed: true`, which is C9's sign-off.
- [ ] **Picture support**: a printable picture set per category, and pictograms on the A1 chips.
      ARASAAC, chosen 2026-10-11 (C10).
  - [x] The A1 chips on the website (2026-10-11): the question card's chips and the sentence
        builder's, with ARASAAC's credit. `pnpm islenskubraut:myndir` fetches, checks and writes
        the review sheet. No picture shows until it is fetched and approved (C10).
  - [ ] The printed A1 cards, once the pairings are approved and C10's licence point is settled.
  - [ ] A printable picture set per category (picture and word, for flashcards).
  - [ ] The vocabulary page's chips (about 150 more words, mostly nouns).
- [ ] **A teacher sheet per category** with activities (guessing games, pair work), replacing the
      note on the student card.
- [ ] **Optional glosses in learners' languages.** Needs a decision on who writes and checks them.
- [ ] **The 2026-10-16 research on next additions**, in
      [`docs/research/islenskubraut-additions/`](research/islenskubraut-additions/README.md).
      It ranks nine additions by value per teacher hour: links out, word sheets, information-gap
      cards, talk-to-write sheets, audio, can-do strips, visible grammar, L1 glosses, and a
      "Skólinn" category. The two items above (the teacher sheet and the glosses) are its items 3
      and 8. Its thirteen open checks are listed there. Two of them needed Siggi: asking Tiro or Almannarómur where the Icelandic TTS service went
      (no longer needed: the voices used in item 5 are open, 2026-10-16) and asking MEMM to list
      Íslenskubraut on its Námsefni page
  - [x] Item 1, a links panel per card and level (2026-10-16). Its links await approval (C11).
  - [x] Item 2, a word list per card and level (2026-10-16). Its wording awaits review (C12).
  - [x] Item 3, a guessing game per card and level (2026-10-16). Its items and wording await
        review (C13).
  - [x] Item 4, a talk-to-write sheet per card and level (2026-10-16). Its texts and wording
        await review (C14).
  - [x] Item 5, a recording of every word, frame and example on the card page (2026-10-16). The
        recordings await a listener (C15); the QR codes wait for them.
  - [x] Item 6, can-do strips and a class checklist per card and level (2026-10-16). The
        statements await review, and the level labels a ruling (C16).
  - [x] Item 7, reasons, word tables and a drill on the sentence builder (2026-10-16). They go
        live with the builder (C9); the wording is C17.
  - [x] Item 8, a student's own language beside the chips (2026-10-16). Polish is drafted with a
        dictionary link; who checks it is C18.
  - [x] Item 9, the Skólinn category (2026-10-16), a draft kept off the home page until it is
        read (C19).

### D4. Security inspection (2026-10-23)

An inspection of all the owner's repos after the October alerts (PHP2Shell, Node2Shell, the
eMudhra CA keys). Its report went to Siggi, not into the repo; the kvenno-app items are here.

- [x] **Node on the host to 22.23.4+** (Node2Shell, CVE-2026-111497): done 2026-10-23 by Siggi.
      Express 5's body parsers decoded `Content-Encoding: br` request bodies from anyone, before
      any check; kvenno-backend and ritstjorn share the host's `/usr/bin/node`. The host moved on to
      Node 26 on 2026-12-23 (A).
- [x] **Refuse compressed request bodies** in the backend (415, before parsing; both parsers
      `inflate: false`); run LibreOffice and pandoc without the server's environment, so the
      Claude key is not inherited; give pandoc a 30 s timeout; `permissions: contents: read` in
      CI; `qs` 6.16.1, `proxy-addr` 2.0.8, `ip-address` 10.7.4. 2026-10-23, the PR carrying this
      entry. The nginx copy of the refusal is a hand step in A.
- [x] **The Claude endpoints check no login.** `/api/analyze`, `/api/analyze-2ar` and
      `/api/process-document` accepted anyone who sent `Origin: https://kvenno.app`, so the key was
      an open Claude Opus proxy (10 requests a minute per IP). Fixed 2026-10-24, the PR carrying
      this entry: the lab-reports app sends its MSAL ID token (`utils/authToken.ts`) and the server
      verifies it (`server/src/lib/auth.ts`: RS256 against the tenant's published keys, `aud` = the
      client ID, `iss` and `tid` = the tenant, `exp`/`nbf` with five minutes' drift). No new
      dependency; `auth.test.ts` covers forged, expired, foreign and unsigned tokens.
  - **On hold, 2026-11-02 (Siggi): lab reports is paused pending a rewrite for next semester** and
    need not be reachable until then. It is deployed without the two settings below, so the backend
    answers 503 to every analysis (checked 2026-11-02) and the Claude key cannot be used. That is
    the intended state while paused; the three items below wait for the rewrite.
  - [x] **Both builds say so** (2026-11-02, PR #134): `LAB_REPORTS_PAUSED` in
        `apps/lab-reports/src/config/paused.ts` shows only `components/Paused.tsx`, with no sign-in,
        and the year hubs' cards read `Í hléi` instead of `✓ Í notkun`. Set it to false to bring the
        page back: since 2026-12-24 that is the rewritten page (C64), and the hubs' cards change
        by hand with it.
  - [x] **Siggi: the page's wording**, drafted by Claude: `Verkfærið er í hléi á meðan það er
endurgert. Það verður tekið aftur í notkun á næstu önn.`, and `Í hléi` on the hub cards. — 2026-11-02:
        Siggi: fine as it is.
  - [ ] **Before deploying it**, add to `server/.env` on the host
        `AZURE_TENANT_ID=` and `AZURE_CLIENT_ID=`, the same values as `VITE_AZURE_TENANT_ID` and
        `VITE_AZURE_CLIENT_ID` in `apps/lab-reports/.env`. Without them the server fails closed:
        lab reports answer 503 for everyone (logged at startup as `[auth] AZURE_TENANT_ID …`).
        Since 2026-12-24 also `LAB_REPORTS_TEACHERS=`, the teachers' sign-in names: without it
        everyone is a student (C64).
  - [ ] **After deploying it**, sign in on `/efnafraedi/2-ar/lab-reports/` and hand in one report
        as a PDF, one as a `.docx` and one as an `.odt`. Then
        `curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'Origin: https://kvenno.app' -F lab=orka -F handIn=lokaskyrsla https://kvenno.app/api/lab-reports/assess`
        should print 401. (Until 2026-12-24 this check named `/api/analyze-2ar`, which is
        removed and now answers 404.)
  - [ ] **The two error messages a student may see** were drafted by Claude
        (`apps/lab-reports/src/utils/authToken.ts`): `Innskráning fannst ekki. Opnaðu síðuna aftur
og skráðu þig inn.` and `Innskráningin er útrunnin. Skráðu þig inn aftur.`; the
        server's are `Þú þarft að skrá þig inn aftur.` (401) and `Innskráning hefur ekki verið
sett upp á þjóninum. Láttu kennarann þinn vita.` (503). Reworded by the site text review on
        2026-12-29 (C101). Read them once.
- [ ] **Spend limit and usage alerts on the Anthropic key** (hand, Anthropic Console), and a look
      at usage since November 2025: the older LabReports backend, with no origin check or rate
      limit, probably served the site until the 2026-08-15 switch (commit `2538c79`).
- [ ] **Old copies of the key on the host:** `/home/siggi/repos/LabReports/server/.env` and
      `/var/www/labreports/server/.env`, if they still exist (the old guide set one to
      `chmod 644`). Delete the old checkouts.
- [ ] **Voice-tool venv** (`content/islenskubraut/hljod/README.md`): it pins `pip<24.1`, whose
      CA bundle predates the eMudhra fix, so run `pip install -U "certifi>=2026.10.19"` there
      before the next model download; pin `revision=` in `talgerving.py` and `hlustun.py`.
- [x] **Small things:** `server_tokens off;` in nginx; `/api/` responses carry nginx's and
      helmet's headers twice (`X-Frame-Options` both `SAMEORIGIN` and `DENY`). Fixed in
      `server/nginx-site.conf` 2026-10-24, the PR carrying this entry: `server_tokens off` in both
      server blocks, and `/api/` hides helmet's five copies (`proxy_hide_header`) so nginx's
      server-level ones are the only ones sent. `nginx-config.test.ts` holds both.
  - [x] **Install the config on the host** (`deploy.sh` does not) — done, checked 2026-12-25
        (the PR carrying this tick): both checks below hold, and an `/api/` answer carries one
        `X-Frame-Options`. The check:
        `curl -sI https://kvenno.app/ | grep -i '^server'` reads `nginx` with no version, and
        `curl -sI https://kvenno.app/health | grep -ci '^x-frame-options'` prints 1.
- [x] **Dependency updates were never automated:** no Dependabot pull request had ever been
      opened. `.github/dependabot.yml` added 2026-10-24, the PR carrying this entry: a weekly
      pull request each for the pnpm workspace and the GitHub Actions, minor and patch updates
      grouped, every major update on its own.
  - [x] **Turn on Dependabot alerts and security updates** (hand, repo Settings → Code security)
        — done 2026-10-24 by Siggi. Read any open alerts there. The config file covers version updates only; alerts are
        not visible from a cloud session. If the first npm pull request fails to update the
        lockfile, Dependabot may not yet support pnpm 12 (`packageManager` in `package.json`).
