import { expect, it } from 'vitest';

import { FINAL_TOPICS, MID_TOPICS } from '../data/topics';

/** Every number a student works out, by hand, beside what the code derives. */
const BY_HAND: Record<string, string> = {
  'gas-n2': '5,55 L',
  'gas-co2': '3,11 L',
  'gas-ch4': '3,07 L',
  'hlut-he': '0,400 atm',
  'hlut-o2': '0,300 atm',
  'hlut-h2': '1,50 atm',
  'ice-1': '0,720',
  'ice-2': '0,300',
  'ice-3': '0,160',
  'veik-bensoe': '2,90',
  'veik-hf': '1,62',
  'veik-edik': '2,98',
  'upphaf-edik': '0,223 M',
  'upphaf-nh3': '0,141 M',
  'upphaf-bensoe': '0,203 M',
  'studpudi-edik': '4,92',
  'studpudi-maura': '3,84',
  'studpudi-hf': '2,99',
  'titrun-1': '0,156 M',
  'titrun-2': '0,112 M',
  'titrun-3': '0,0920 M',
  'leysni-caf2': '0,0167 g/L',
  'leysni-pbf2': '0,510 g/L',
  'leysni-pbcl2': '4,50 g/L',
  'gibbs-1': '−48,7 kJ',
  'gibbs-2': '−13,7 kJ',
  'gibbs-3': '10,1 kJ',
};
const TASKS = [...MID_TOPICS, ...FINAL_TOPICS].flatMap(({ variants }) => variants);

it.each(Object.entries(BY_HAND))('%s is %s', (id, answer) => {
  expect(TASKS.find((task) => task.id === id)!.answer.trim()).toBe(answer);
});
