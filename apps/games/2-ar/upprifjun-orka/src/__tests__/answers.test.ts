import { describe, expect, it } from 'vitest';

import { FINAL_TOPICS, MID_TOPICS } from '../data/topics';

/** Answers worked out by hand, beside what the code derives. */
const BY_HAND: Record<string, string> = {
  'formerki-hitnar': 'Það er útvermið og ΔH < 0',
  'formerki-uppgufun': 'Hún er innvermin og ΔH > 0',
  'formerki-snuid': '+92,3 kJ',
  'gromm-eten': '252 kJ',
  'gromm-jarn': '73,8 kJ',
  'gromm-h2s': '122 kJ',
  'varmi-vatn': '114 kJ',
  'varmi-kopar': '47,4 kJ',
  'varmi-lausn': '8,16 kJ',
  'hess-co': '−221 kJ',
  'hess-no2': '−114 kJ',
  'hess-so3': '−791 kJ',
  'nafn-butanol': 'bútan-2-ól',
  'nafn-metylpentan': '2-metýlpentan',
  'nafn-penten': 'pent-1-en',
  'hradi-21': 'hraði = k[X]²[Y]',
  'hradi-11': 'hraði = k[X][Y]',
  'hradi-02': 'hraði = k[Y]²',
  'k-3': '6 M⁻²s⁻¹',
  'k-2': '0,4 M⁻¹s⁻¹',
  'k-1': '0,05 s⁻¹',
  'orkurit-ea': '60,0 kJ/mól',
  'orkurit-dh': '−45,0 kJ/mól',
  'orkurit-skref': 'Skref 2',
  'skipan-v': '[Ar] 4s² 3d³',
  'skipan-co': '[Ar] 3d⁷',
  'skipan-ge': '[Ar] 4s² 3d¹⁰ 4p²',
  'jon-ar': 'Ca²⁺',
  'jon-kr': 'Se²⁻',
  'jon-xe': 'Ba²⁺',
  'oxun-cr': '+6',
  'oxun-cl': '+5',
  'oxun-s': '+4',
  'redox-zn': 'Ag⁺',
  'redox-cl': 'I⁻',
  'redox-al': '6',
  'lewis-h2s': 'Tvö',
  'lewis-pcl3': 'Eitt',
  'lewis-cs2': 'Ekkert',
  'logun-bcl3': 'Þríhyrningslaga flatt, óskautuð',
  'logun-chcl3': 'Ferflötungur, skautuð',
  'logun-sf2': 'Bogin, skautuð',
  'kraftar-etanol': 'CH₃CH₂OH',
  'kraftar-halogenar': 'I₂',
  'kraftar-vetnistengi': 'CH₃NH₂',
};

describe('the answers', () => {
  const tasks = [...new Set([...MID_TOPICS, ...FINAL_TOPICS].flatMap(({ variants }) => variants))];

  it('are the ones worked out by hand', () => {
    expect(Object.fromEntries(tasks.map(({ id, answer }) => [id, answer]))).toEqual(BY_HAND);
  });
});
