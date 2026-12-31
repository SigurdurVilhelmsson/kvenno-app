# Upprifjun í EFNA2EH05

Mixed practice for the course's two exams (2026-12-30): `Fyrir æfingaprófið` (12 items) and
`Fyrir lokaprófið` (12 items). A run asks one item of every topic in a new order, and nothing says
which topic an item is, since choosing the method is the practice. A new run takes the next of the
topic's three items. The result links to the sections that practise what was missed.

- `src/data/topics.ts`: the two sets, three items to a topic.
- `src/data/make.tsx`: makes the items. Answers, slips and workings are worked out here from a
  formula, an equation or a profile, never typed in.
- `src/data/practised.ts`: where each topic is practised. A test holds every link to the game's source.
- The screen itself is `ReviewSection` in `packages/shared/components/Sections/`.

**The class's tests are confidential.** They set the kinds of task and their share; no question,
compound set or number here is taken from them, nor from the exercises in the weekly plans.

The review stands last under its course on the hub and is no step of the `Námsleiðin` line
(`rafeindabygging`'s `chain-string.test.ts`).
`answers.test.ts` holds every answer to one worked out by hand.
