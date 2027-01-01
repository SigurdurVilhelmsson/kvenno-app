import { describe, expect, it } from 'vitest';

import { ELECTRO_TOPICS, NUCLEAR_TOPICS, PERIODIC_TOPICS } from '../data/topics';

/** Every number a student works out, by hand, beside what the code derives. */
const BY_HAND: Record<string, string> = {
  'zeff-cl': '+7',
  'zeff-mg': '+2',
  'zeff-n': '+5',
  'slater-p': '4,80',
  'slater-o': '4,55',
  'slater-al': '3,50',
  'ker-zn': 'Zn er anóða og léttist',
  'ker-cu': 'Cu er katóða og þyngist',
  'ker-fe': 'Fe er katóða og þyngist',
  'kerritun-ag': 'Ni | Ni²⁺ || Ag⁺ | Ag',
  'kerritun-al': 'Al | Al³⁺ || Fe²⁺ | Fe',
  'kerritun-sn': 'Sn | Sn²⁺ || Cu²⁺ | Cu',
  'spenna-fe-ag': '1,25 V',
  'spenna-al-cu': '2,00 V',
  'spenna-mg-ni': '2,11 V',
  'dg-zn-cu': '−212 kJ',
  'dg-al-zn': '−521 kJ',
  'dg-ni-ag': '−205 kJ',
  'nernst-zn-cu': '1,01 V',
  'nernst-fe-sn': '0,369 V',
  'nernst-ni-ag': '0,942 V',
  'massi-cu': '2,22 g',
  'massi-cr': '3,88 g',
  'massi-ni': '1,64 g',
  'kjarnajafna-ra': '²²²₈₆Rn',
  'kjarnajafna-i': '¹³¹₅₄Xe',
  'kjarnajafna-f': '¹⁸₈O',
  'sundrun-o': 'Hann sendir frá sér betaeind',
  'sundrun-ne': 'Hann sendir frá sér jáeind',
  'sundrun-th': 'Hann sendir frá sér alfaeind',
  'rod-th': 'Sex alfa og fjórar beta',
  'rod-u': 'Sjö alfa og fjórar beta',
  'rod-np': 'Sjö alfa og fjórar beta',
  'timi-sr': '4,54 mg',
  'timi-co': '14,0 mg',
  'timi-h': '1,94 mg',
  'aldur-bein': '2716 ár',
  'aldur-vidur': '6602 ár',
  'aldur-fra': '1057 ár',
  'bindiorka-n': '1,20 × 10⁻¹² J',
  'bindiorka-fe': '1,41 × 10⁻¹² J',
  'bindiorka-he': '1,13 × 10⁻¹² J',
};

describe('the numbers', () => {
  const tasks = [...ELECTRO_TOPICS, ...NUCLEAR_TOPICS, ...PERIODIC_TOPICS].flatMap(
    ({ variants }) => variants
  );

  it('are the ones worked out by hand', () => {
    const answers = Object.fromEntries(tasks.map(({ id, answer }) => [id, answer.trim()]));
    for (const [id, answer] of Object.entries(BY_HAND)) expect(answers[id], id).toBe(answer);
  });

  it('holds three items to a topic, and no id twice', () => {
    expect(new Set(tasks.map(({ id }) => id)).size).toBe(tasks.length);
    expect(tasks.length % 3).toBe(0);
  });
});
