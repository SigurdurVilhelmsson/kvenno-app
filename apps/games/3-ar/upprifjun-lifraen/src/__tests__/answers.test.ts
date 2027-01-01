import { describe, expect, it } from 'vitest';

import { BIO_TOPICS, ORGANIC_TOPICS } from '../data/topics';

/** Every number a student works out, by hand, beside what the code derives. */
const BY_HAND: Record<string, string> = {
  'nafn-alkohol': '4-metýlpentan-2-ól',
  'nafn-keton': 'hexan-3-on',
  'nafn-halogen': '2-bróm-3-metýlpentan',
  'hverfur-hvad': 'pent-2-en',
  'skipti-ester': 'metýlprópanat',
  'skipti-oh': 'hexan-1-ól',
  'skipti-nh3': 'etanamín',
  'hringur-nitur': '1-klór-3-nítróbensen',
  'alagning-hcl': '2-klórpentan',
  'alagning-vatn': '2-metýlbútan-2-ól',
  'alagning-h2': '3-metýlpentan',
  'midjur-ein': 'Ein',
  'midjur-tvaer': 'Tvær',
  'midjur-thrjar': 'Þrjár',
  'sapa-palmitin': '4,46 g',
  'sapa-olein': '16,3 g',
  'peptid-gvt': '275 g/mól',
};

describe('the numbers', () => {
  const tasks = [...BIO_TOPICS, ...ORGANIC_TOPICS].flatMap(({ variants }) => variants);

  it('are the ones worked out by hand', () => {
    const answers = Object.fromEntries(tasks.map(({ id, answer }) => [id, answer.trim()]));
    for (const [id, answer] of Object.entries(BY_HAND)) expect(answers[id], id).toBe(answer);
  });

  it('holds three items to a topic, and no id twice', () => {
    expect(new Set(tasks.map(({ id }) => id)).size).toBe(tasks.length);
    expect(tasks.length % 3).toBe(0);
  });
});
