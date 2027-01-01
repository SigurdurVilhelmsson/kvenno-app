import { expect, it } from 'vitest';

import { FIRST_TOPICS, SECOND_TOPICS, FINAL_TOPICS } from '../data/topics';

/** Every answer the code works out, by hand. */
const BY_HAND: Record<string, string> = {
  'hradi-hestur': '12,5 m/s',
  'hradi-vindur': '54,0 km/klst',
  'hradi-hjol': '7,50 m/s',
  'ed-olia': '229 g',
  'ed-silfur': '8,00 cm³',
  'ed-etanol': '63,4 mL',
  'hiti-stofa': '295 K',
  'hiti-nitur': '−196 °C',
  'hiti-frost': '265 K',
  'eindir-ca': '20 róteindir, 22 nifteindir, 18 rafeindir',
  'eindir-cl': '17 róteindir, 20 nifteindir, 18 rafeindir',
  'eindir-fe': '26 róteindir, 30 nifteindir, 23 rafeindir',
  'skipan-s': '1s² 2s² 2p⁶ 3s² 3p⁴',
  'skipan-al': '1s² 2s² 2p⁶ 3s² 3p¹',
  'skipan-k': '1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹',
  'thettad-mn': '[Ar] 4s² 3d⁵',
  'thettad-zn': '[Ar] 4s² 3d¹⁰',
  'thettad-sr': '[Kr] 5s²',
  'reynsla-c4h6': 'C₂H₃',
  'reynsla-c8h8o4': 'C₂H₂O',
  'reynsla-n2h4': 'NH₂',
};
const TASKS = [...FIRST_TOPICS, ...SECOND_TOPICS, ...FINAL_TOPICS].flatMap(
  ({ variants }) => variants
);

it.each(Object.entries(BY_HAND))('%s is %s', (id, answer) => {
  expect(TASKS.find((task) => task.id === id)!.answer.replace(/[{}]/g, '')).toBe(answer);
});
