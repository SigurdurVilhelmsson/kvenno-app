# Bundle Sizes

Measured: 2026-09-20 (26 games), from a `pnpm build:games` run made the same day.

**Provenance.** Every game figure below is read off the on-disk `dist/` immediately after that
build, so the table is current to the source in this commit rather than to an mtime argument. Sizes
are KiB (bytes ÷ 1024). The landing and íslenskubraut tables further down are
**not** re-derived here — they still date from the 2026-08-17 pass against the 2026-08-15 build.
The lab-reports table was measured again on 2026-12-24, when that app was rewritten.

**The newest games cluster at the bottom of the table** — `reynsluformulur` 273 KB,
`utfellingarhvorf` 284 KB, `leysnijafnvaegi` 286 KB, `syrufastinn` 289 KB, `jafnvaegisfasti`
297 KB — and that is not a coincidence. All five are derive-don't-store designs whose data files
are a few dozen lines of facts plus an engine, with no Three.js, no canvas and no shared
visualisation component. The heavy end of the table is where a game pulls in a 3D viewer or a large
hand-built SVG.

**What moved since 2026-08-15.** Don't read the August table against this one to price a single
change — the source moved in many other ways between the two builds, and roadmap phases 3–5 grew
several games while the i18n strip shrank eight.

**The i18n strip was measured in isolation instead**, by building the same tree twice with only that
change stashed. Fourteen games came out byte-identical, and the eight lost **9,5–11,7 KB each,
85,5 KB in total** — entirely dead translation tables that no game rendered, inlined into every
single-file build:

| Game                     | Before  | After   | Saved   |
| ------------------------ | ------- | ------- | ------- |
| gas-law-challenge        | 336 220 | 324 288 | 11,7 KB |
| ph-titration             | 371 204 | 359 779 | 11,2 KB |
| buffer-recipe-creator    | 391 284 | 379 873 | 11,1 KB |
| thermodynamics-predictor | 322 911 | 312 309 | 10,4 KB |
| organic-nomenclature     | 381 868 | 371 336 | 10,3 KB |
| kinetics                 | 368 042 | 358 088 | 9,7 KB  |
| intermolecular-forces    | 385 718 | 375 775 | 9,7 KB  |
| lewis-structures         | 388 944 | 379 241 | 9,5 KB  |

(Bytes, initial payload. Those "before" figures are this commit's parent, not the August build,
which is why they do not match the August table.)

The table below also carries the two games the August measurement predates, `1-ar/einingakedjan`
and `3-ar/syrufastinn`.

## Chemistry Games

Most games build to one self-contained HTML file via `vite-plugin-singlefile`. The three Three.js
games opt out (`singleFile: false` in `apps/games/shared-vite-config.ts`) so their 3D payload can
be deferred — see the note below.

"Initial" is what a student downloads on page open (HTML + CSS + entry JS). "Deferred" loads only
if they open a 3D view.

**`equilibrium-shifter` grew 344 → 364 KB on 2026-09-20**, when it stopped being qualitative. The
20 KB is the sourced-constants table, the formation-enthalpy rows it derives ΔH from, and the panel
that shows the arithmetic. It is the one game in the table whose size moved for a reason worth
recording rather than as build noise.

**Correction to the 2026-09-20 figures, made the same day.** The three Three.js rows each read 1 KB
low — vsepr-geometry 400, lewis-structures 369, intermolecular-forces 366 — and are now 401, 370 and 367. This was checked rather than assumed: vsepr was rebuilt from a stashed tree and came out
**byte-identical** (341 652 + 698 + 68 437 = 410 787 B = 401,16 KiB), so nothing in the
`jafnvaegisfasti` work moved them and the earlier numbers were simply wrong. Worth knowing because
these are the three games whose "initial" is a sum over three files rather than one.

| Game                     | Year | Initial | Deferred |
| ------------------------ | ---- | ------- | -------- |
| vsepr-geometry           | 2-ar | 401 KB  | 1004 KB  |
| dimensional-analysis     | 1-ar | 394 KB  | —        |
| lausnir                  | 1-ar | 371 KB  | —        |
| buffer-recipe-creator    | 3-ar | 371 KB  | —        |
| lewis-structures         | 2-ar | 370 KB  | 1004 KB  |
| intermolecular-forces    | 2-ar | 366 KB  | 1004 KB  |
| organic-nomenclature     | 2-ar | 362 KB  | —        |
| redox-reactions          | 2-ar | 354 KB  | —        |
| hess-law                 | 2-ar | 351 KB  | —        |
| ph-titration             | 3-ar | 351 KB  | —        |
| kinetics                 | 2-ar | 349 KB  | —        |
| equilibrium-shifter      | 3-ar | 364 KB  | —        |
| nafnakerfid              | 1-ar | 335 KB  | —        |
| molmassi                 | 1-ar | 329 KB  | —        |
| lotukerfid               | 1-ar | 325 KB  | —        |
| gas-law-challenge        | 3-ar | 316 KB  | —        |
| thermodynamics-predictor | 3-ar | 305 KB  | —        |
| rafeindabygging          | 2-ar | 302 KB  | —        |
| takmarkandi              | 1-ar | 300 KB  | —        |
| jafnvaegisfasti          | 3-ar | 297 KB  | —        |
| einingakedjan            | 1-ar | 293 KB  | —        |
| stilla-efnajofnur        | 1-ar | 292 KB  | —        |
| syrufastinn              | 3-ar | 289 KB  | —        |
| leysnijafnvaegi          | 3-ar | 286 KB  | —        |
| utfellingarhvorf         | 1-ar | 284 KB  | —        |
| reynsluformulur          | 1-ar | 273 KB  | —        |

**Not in the table: the games of EFNA3RL05,** built on 2026-12-28. `3-ar/lotubundnir-eiginleikar`
opened in 442 KB, `3-ar/galvaniker` in 439 KB, `3-ar/rafgreining` in 413 KB, `3-ar/kjarnahvorf` in
415 KB, `3-ar/helmingunartimi` in 422 KB and `3-ar/kjarnorka` in 432 KB, and `2-ar/rafeindabygging` in
450 KB. The first and the last four carry the table of the 118 elements. The games around them have grown since September too, so compare them with a new measurement
and not with this one.

**Nor are the games of EFNA3LÍ05,** built on 2026-12-28 and 29. They opened in: `lifraen-efnahvorf` 508 KB, `hendni` 415 KB, `sykrur` 414 KB, `fituefni` 422 KB, `protein` 446 KB.

Every game opened in 273–401 KB on 2026-09-20. Three changes got there:

- **Vite 8 / Rolldown** took non-3D games from ~1.3 MB to ~300–400 KB.
- **The Aug 2026 Three.js code-split** took VSEPR, Lewis, and IMF from ~2.9 MB to ~380–400 KB by
  deferring three / fiber / drei until a 3D view is actually opened. The blocker was not the
  bundler: a static re-export in `packages/shared/components/MoleculeViewer3D/index.ts` had been
  silently defeating the existing lazy boundary. `e2e/threejs-lazy-loading.spec.ts` guards it.
- **The drei-probe fix** then halved the deferred payload again, 2600 KB → 1004 KB, by dropping an
  `await import('@react-three/drei')` that pulled the entire barrel (incl. `hls.js` and
  `@mediapipe/tasks-vision`) just to test that it resolved.
- **The Oct 2026 label font** adds 21 KB to the deferred payload of each 3D game: a Roboto Bold
  woff, emitted as `assets/{game}/roboto-latin-700-normal-[hash].woff` and fetched only when a 3D
  view opens. It replaces a runtime fetch from `cdn.jsdelivr.net` that the CSP in
  `server/nginx-site.conf` refuses, so wherever that config is live the 3D view never finished
  loading. Nothing is added up front.
- **The Sep 2026 i18n strip** took 9,5–11,7 KB off each of eight games, 85,5 KB in total. Small next to the two above, and
  listed because it is the whole of what a dead translation table costs: three languages of UI
  strings that no game rendered, inlined into every single-file build.

To re-measure. **Do not use `ls` on the HTML alone** — the three Three.js games keep their entry JS
and CSS under `assets/{game}/`, hashed since 2026-10-02, so an HTML-only listing reads them ~200 KB
light:

```bash
pnpm build:games
for f in dist/efnafraedi/*/games/*.html; do
  g="${f%.html}"; a="$(dirname "$f")/assets/$(basename "$g")"
  extra=$(cat "$a/$(basename "$g")"-*.js "$a/$(basename "$g")"-*.css 2>/dev/null | wc -c)
  echo "$(( ($(stat -c%s "$f") + extra) / 1024 )) KB  $(basename "$g")"
done | sort -rn
```

## Lab Reports (multi-chunk SPA, deployed to 2-ar and 3-ar)

Measured 2026-12-24, after the page was rewritten onto `/api/lab-reports/assess`, from a build
with `LAB_REPORTS_PAUSED` switched off for the measurement. (With the pause on, as the site is
built today, the bundler drops the page itself and the build is the notice, about 575 KB.)

| File                                   | Size   | Gzip   |
| -------------------------------------- | ------ | ------ |
| PublicClientApplication.js (MSAL)      | 300 KB | 76 KB  |
| react-vendor.js                        | 213 KB | 66 KB  |
| index.js                               | 107 KB | 31 KB  |
| index.css                              | 71 KB  | 12 KB  |
| dist.js (MSAL, loaded with the above)  | 16 KB  | 5.7 KB |
| ui-vendor.js (lucide-react)            | 7 KB   | 2.9 KB |
| Logger.js, authConfig.js, runtime, ... | 4 KB   | 2.2 KB |
| index.html                             | 1.6 KB | 0.6 KB |

Total per deployment: about 720 KB (two deployments: 2-ar and 3-ar), 197 KB gzipped. Until
December 2026 it was about 2.2 MB, of which 1210 KB was the pdf.js worker and 784 KB the main
chunk: the browser read every PDF itself before sending its text. The server reads the report
now, so the page ships no PDF reader, and `index.js` holds the page and the labs' checklists
(`src/data/labs.ts`, generated).

Vendor chunks: react-vendor (react + react-dom), ui-vendor (lucide-react).

## Landing Page (SPA with chemistry year hubs)

| File                | Size   | Gzip   |
| ------------------- | ------ | ------ |
| react-vendor.js     | 185 KB | 57 KB  |
| index.js            | 63 KB  | 20 KB  |
| index.css           | 48 KB  | 9 KB   |
| index.html          | 1 KB   | 0.5 KB |
| rolldown-runtime.js | 0.6 KB | 0.4 KB |

Total: ~298 KB

Note: the landing page carries no 3D code at all. `grep -rn MoleculeViewer3D apps/landing/src/`
returns zero hits and `dist/assets/` holds no Three.js chunk — the app previously code-split a
`MoleculeViewer3D` chunk but no longer references the component.

## Islenskubraut (SPA)

| File                | Size   | Gzip   |
| ------------------- | ------ | ------ |
| react-vendor.js     | 185 KB | 57 KB  |
| index.js            | 88 KB  | 24 KB  |
| index.css           | 52 KB  | 10 KB  |
| index.html          | 1 KB   | 0.5 KB |
| rolldown-runtime.js | 0.6 KB | 0.4 KB |

Total: ~327 KB

## Full dist/ Total

~17 MB across 20 games (17,621,594 bytes of files — `du -sh` reports 18M because it counts
filesystem blocks rather than file sizes). The three Three.js games account for ~4.1 MB of that, but
~2.9 MB of it is deferred chunks a student only downloads if they open a 3D view.

## Animation & Graphics Components

The remaining graphics and animation features (`AnimatedCounter`, `ScorePopup`, `StreakCounter`, `ParticleSimulation`) are implemented with **zero external dependencies**:

- **CSS**: Spring easing curves via `cubic-bezier()`, 17 keyframe animations, utility classes
- **Canvas 2D**: Particle physics rendered with `requestAnimationFrame`

Bundle cost: effectively **0 KB** of additional dependencies. The component code itself adds a few KB per game but is negligible relative to the React/Tailwind baseline.

**Removed Aug 2026:** `ParticleCelebration`, `AnimatedBackground`, `SoundToggle`, and `useGameSounds` (with its Web Audio oscillator bank) were deleted after the April 2026 restructure left them with zero importers across `apps/`.

## Optimization Recommendations

1. **Done (Aug 2026) — Three.js is deferred.** VSEPR, Lewis, and IMF used to ship ~2.9 MB up front.
   They now open in ~380-400 KB, with ~1004 KB fetched only when a student opens a 3D view. This was
   two bugs, not a bundler limitation: a static re-export defeating the lazy boundary, and a
   dependency probe importing the whole `@react-three/drei` barrel. `e2e/threejs-lazy-loading.spec.ts`
   guards it — do not "simplify" that spec away. The 1004 KB is reproducible from the on-disk build
   (`dist/efnafraedi/2-ar/games/assets/vsepr-geometry/` = 1,028,868 B); the pre-fix ~2.9 MB and
   2600 KB figures are historical and cannot be re-measured without reverting the fix.

2. **Single-file builds re-bundle shared libraries.** Each of the 17 single-file games inlines its own
   copy of React and Tailwind, so the ~275-400 KB is mostly duplicated across games. That is the
   deliberate cost of self-contained, offline-capable HTML. Only revisit it if a game exceeds ~500 KB.

3. **Lab reports ships no PDF reader** since December 2026 (it was a ~1210 KB worker). Its largest
   asset is Microsoft's sign-in library, about 300 KB.

4. **Landing page carries no 3D code** (react-vendor 185 KB + index 63 KB). It previously code-split a
   MoleculeViewer3D chunk; the landing app no longer references it at all.

5. **Gzip compression** reduces transfer sizes significantly (lab-reports: 720 KB -> 197 KB gzipped). Ensure nginx serves with gzip/brotli.
