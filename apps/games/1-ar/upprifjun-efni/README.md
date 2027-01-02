# Upprifjun í EFNA2AT02

Mixed practice for the autumn course (2027-01-01): `Fyrir tímaverkefni 1` (6 items), `Fyrir tímaverkefni 2` (9) and
`Fyrir lokaprófið` (14, drawn from the topics of both and English names). A run asks one item of every topic in a
new order, and nothing says which topic an item is, since choosing the method is the practice. A new
run takes the next of the topic's three items. The result links to the sections that practise what was
missed, those of Rafeindabygging opened with `?ar=1`.

- `src/data/topics.ts`: the sets, three items to a topic.
- `src/data/make.tsx`: makes the items that are worked out: units, density, kelvin, particles,
  configurations and empirical formulas.
- `src/data/practised.ts`: where each topic is practised. A test holds every link to the source.
- The screen itself is `ReviewSection` in `packages/shared/components/Sections/`.

**The class's tests are confidential.** They set the kinds of task and their share; no question,
compound set or number here is taken from them, nor from the exercises in the weekly plans.

The review stands last under its course on the hub and is no step of the `Námsleiðin` line
(`1-ar/einingakedjan`'s `chain-string.test.ts`). `answers.test.ts` holds the worked numbers to those
worked out by hand.
