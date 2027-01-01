# Upprifjun í EFNA3RL05

Mixed practice for the elective's three chapter tests (2027-01-01): `Fyrir prófið úr lotubundnum eiginleikum` (8 items),
`Fyrir prófið úr rafefnafræði` (10) and `Fyrir prófið úr kjarnaefnafræði` (10). A run asks one item of
every topic in a new order, and nothing says which topic an item is, since choosing the method is
the practice. A new run takes the next of the topic's three items. The result links to the
sections that practise what was missed, those of second-year games opened with `?ar=3`.

- `src/data/topics.ts`: the sets, three items to a topic.
- `src/data/make.tsx`: makes the items. What can be worked out from a formula, a structure or a
  nuclide is worked out here with the shared engines, never typed in.
- `src/data/practised.ts`: where each topic is practised. A test holds every link to the source.
- The screen itself is `ReviewSection` in `packages/shared/components/Sections/`.

**The class's tests are confidential.** They set the kinds of task and their share; no question,
compound set or number here is taken from them, nor from the exercises in the weekly plans.

The review stands last under its course on the hub and is no step of the `Námsleiðin` line
(`3-ar/syrufastinn`'s `chain-string.test.ts`). `answers.test.ts` holds the worked numbers and the
named products to those worked out by hand.
