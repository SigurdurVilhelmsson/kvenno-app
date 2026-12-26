# The drawing style of the games

**Siggi's ruling, 2026-12-26:** "Go with the shaded drawing and update all graphics in the games
accordingly." He chose it from five versions of one card (line, flat colour, shaded drawing, 3D
model, photograph), after asking for pictures on the introduction cards "to help students visualize
the concepts" and "not for flash". So every drawing in the games is a **shaded drawing**, as in a
printed textbook: glass that looks like glass, balls that look round, one light on all of it.

The parts are in `packages/shared/components/Shaded/`. A game draws with them and keeps its own
`viewBox`, numbers and screen-reader label.

## What is shaded and what is not

| Drawn                                                                    | How                                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Glassware, liquids, tools, metals, powders                               | Shaded                                                             |
| Atoms, ions, molecules, particles, ball-and-stick models                 | Shaded balls; a symbol on a ball stays easy to read                |
| Graphs, diagrams of energy, tables, number lines                         | Plain lines and flat colour, on a **light** ground                 |
| Lewis formulas, line formulas, shapes with wedges, electron boxes, cells | As the book prints them: they are notation, not pictures of things |

A dark panel is never the ground of a drawing. The graphs and simulations that had one stand on
white or `warm-50` now.

## The light

One light, from the **upper left**. So a ball is brightest at its upper left and darkest at its
lower right, a glass has its streak of light on the left, metal has a bright line near its upper or
left edge, and what stands on a bench has a soft shadow under it. Do not add a second light, a glow,
a blur or a drop shadow of CSS to a drawing.

## The paints (`shade.ts`)

A paint takes a flat colour and returns an SVG paint, so a drawing keeps its own colours and its
key: `fill={ball('#0d9488')}` where it said `fill="#0d9488"`.

| Paint                            | For                                                                        |
| -------------------------------- | -------------------------------------------------------------------------- |
| `ball(color)`                    | A particle, an atom                                                        |
| `token(color)`                   | The same with a symbol on it: weaker light, so the text keeps its contrast |
| `ballCss(color)`                 | The same for a dot drawn in HTML, such as one in a key                     |
| `liquid(color)`, `pool(color)`   | A liquid in round glass seen from the side, and from above                 |
| `surface(color)`                 | The liquid's surface                                                       |
| `metal(color, 'up'\|'across')`   | Metal that stands up, or lies along the page                               |
| `matte(color)`                   | A tool's casing, a stopper, a heap of powder                               |
| `glass()`, `glare()`, `shadow()` | Empty glass, its streak of light, the shadow under a thing                 |

The gradients live once per page, in an empty SVG at the end of `<body>`, and the flat colour stands
behind each as SVG's own fallback. Two limits follow. A gradient runs over the shape's own box, so
**never paint a `<line>` with one** (a straight line has no box, and nothing is drawn): use `Stick`.
And a test that reads `fill` finds `url(#kv-ball-0d9488) #0d9488`, so read `data-` attributes instead.

## The pieces (`Glassware.tsx`, `SmallMolecule.tsx`)

`Beaker`, `Tube`, and `Vessel` for any other glass (give it the outline); `Shadow`; `Ball`; `Stick`
(a bond, a rod); `SmallMolecule` (H₂O₂, CO₂ and others as touching balls, in the colours every game
gives the elements); `Unknown` (the orange question mark). The balance, the volumetric flask and
the particle beaker are shared tools drawn with them. A piece that a second game needs moves here.

## A picture on an introduction card

A card that asks for a prediction carries a picture of **what the question is about**, unless the
question is already about something on the screen.

1. **It shows the start and stops where the question starts.** What the student is asked about is an
   `Unknown`, and nothing in the picture, its label or its caption gives the answer.
2. **It opens on the outcome.** `PredictionStep` takes `setup` as a function of `revealed`: the same
   picture stays where it is and its question mark becomes what happened. The student sees the
   change, not a new picture. One movement, once, only where the change is the point.
3. **Its numbers come from the game's engine,** the function the scenes use, and a test holds them.
4. **It says to a screen reader what it shows,** the open part included (`það sem spurt er um`).
5. **The question and `Sjá hvað gerist` are on screen when the card opens,** at 360 by 640 and at
   1366 by 657. What the picture says the text above it need not say twice on a phone
   (`phone:sr-only`).
6. **It explains, or it is left out.** No mascots, no decoration, nothing that moves for its own sake.

The model is Hvarfhraði's Nærmynd (`2-ar/kinetics`, `HalvingViews.tsx`): three glasses on a line of
time, 32 molecules, 16, and a question mark that becomes 8.
