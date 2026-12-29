import { describe, expect, it } from 'vitest';

import { ELECTRON_GEOMETRY_NAME, GEOMETRIES_BY_DOMAINS, molecules } from '../data/molecules';
import { gradeBondAngle, parseAngles, SHAPE_ANGLES } from '../utils/bondAngles';
import { angleSlip, countSlip, shapeSlip } from '../utils/slips';

/**
 * What part 2 says under a first wrong try (docs/game-ux-standard.md: the first verdict says
 * what is wrong and keeps the answer back). Every sentence must be true of the molecule and
 * of the answer given, and none may print the answer: these tests work each sentence's claim
 * out again from the data, for every molecule and a spread of wrong answers.
 */

const ANGLES = [60, 90, 104.5, 107, 109.5, 120, 180];
const written = (n: number) => String(n).replace('.', ',');
/** Single angles and pairs, as a student would type them. */
const ANGLE_ANSWERS = [
  ...ANGLES.map(written),
  ...ANGLES.flatMap((a, i) => ANGLES.slice(i + 1).map((b) => `${written(a)} og ${written(b)}`)),
];

describe('countSlip', () => {
  it('says only what is true of the two numbers, and prints no number', () => {
    for (const m of molecules) {
      for (let bonding = 0; bonding <= 6; bonding++) {
        for (let lone = 0; lone <= 6; lone++) {
          if (bonding === m.bondingPairs && lone === m.lonePairs) continue;
          const said = countSlip(m, bonding, lone);
          const where = `${m.formula}: ${bonding} og ${lone} → ${said}`;
          expect(said, where).not.toBe('');
          expect(said, where).not.toMatch(/\d/);

          const bondingRight = bonding === m.bondingPairs;
          const loneRight = lone === m.lonePairs;
          expect(said.includes('Fjöldi tengisvæða er réttur'), where).toBe(bondingRight);
          expect(said.includes('Fjöldi ótengdra para er réttur'), where).toBe(loneRight);
          const sumRight = bonding + lone === m.bondingPairs + m.lonePairs;
          expect(said.includes('Heildarfjöldi svæða er réttur'), where).toBe(
            sumRight && !bondingRight && !loneRight
          );
          expect(said.includes('Hvorug talan er rétt'), where).toBe(
            !sumRight && !bondingRight && !loneRight
          );
          // "Count pairs, not electrons" only where the answer is twice the pairs.
          expect(said.includes('ekki rafeindirnar'), where).toBe(
            bondingRight && m.lonePairs > 0 && lone === 2 * m.lonePairs
          );
          // "Not the pairs on the atoms around it" only where too many were counted.
          if (said.includes('ekki á atómunum í kring'))
            expect(lone, where).toBeGreaterThan(m.lonePairs);
          // "One region per bond, whatever its order" only where too many were counted.
          if (said.includes('eintengi, tvítengi eða þrítengi')) {
            expect(bonding, where).toBeGreaterThan(m.bondingPairs);
          }
        }
      }
    }
  });
});

describe('shapeSlip', () => {
  it('describes the shape chosen, truly, and never names the right one', () => {
    for (const m of molecules) {
      const options = GEOMETRIES_BY_DOMAINS[m.electronDomains];
      const right = options.find((o) => o.id === m.correctGeometryId)!;
      expect(right, m.formula).toBeTruthy();
      expect(right.lonePairs, m.formula).toBe(m.lonePairs);

      for (const picked of options.filter((o) => o.id !== m.correctGeometryId)) {
        const said = shapeSlip(m, picked.id);
        const where = `${m.formula}: ${picked.name} → ${said}`;
        expect(said, where).not.toBe('');
        if (picked.name !== right.name) expect(said, where).not.toContain(right.name);

        if (said.includes('Þetta er rúmfræði rafeindapara')) {
          // The shape with no lone pair is the electron geometry, and the molecule has some.
          expect(picked.lonePairs, where).toBe(0);
          expect(picked.name, where).toBe(ELECTRON_GEOMETRY_NAME[m.electronDomains]);
          expect(m.lonePairs, where).toBeGreaterThan(0);
        } else {
          expect(said, where).toContain(
            `${picked.name} er lögunin þegar ${picked.lonePairs} af ${m.electronDomains} svæðum`
          );
          expect(
            said.endsWith(picked.lonePairs === 1 ? 'er ótengt par.' : 'eru ótengd pör.'),
            where
          ).toBe(true);
          expect(picked.lonePairs, where).not.toBe(m.lonePairs);
        }
      }
    }
  });

  it('gives every shape option its count of lone pairs', () => {
    // Bonding regions plus lone pairs are the regions the option list is offered for.
    for (const [domains, options] of Object.entries(GEOMETRIES_BY_DOMAINS)) {
      for (const option of options) {
        expect(option.lonePairs, option.name).toBeLessThan(Number(domains));
      }
      expect(new Set(options.map((o) => o.lonePairs)).size, domains).toBe(options.length);
    }
  });

  it('says nothing for a shape the step does not offer', () => {
    expect(shapeSlip(molecules[0], 'octahedral')).toBe('');
  });
});

describe('angleSlip', () => {
  const IDEAL: Record<number, number> = { 2: 180, 3: 120, 4: 109.5 };
  const near = (a: number, b: number) => Math.abs(a - b) <= 2;

  it('says only what is true of the angles written, and prints no angle', () => {
    let checked = 0;
    for (const m of molecules) {
      const stored = parseAngles(m.bondAngle);
      const inShape = SHAPE_ANGLES[m.correctGeometryId];
      const fits = (a: number) => inShape.some((t) => near(a, t));

      for (const answer of ANGLE_ANSWERS) {
        if (gradeBondAngle(answer, m.bondAngle, m.correctGeometryId)) continue;
        checked++;
        const given = parseAngles(answer);
        const said = angleSlip(m, answer);
        const where = `${m.formula}: ${answer} → ${said}`;
        expect(said, where).not.toBe('');
        expect(said, where).not.toMatch(/\d/);

        if (said.includes('rúmfræði rafeindapara')) {
          // The electron geometry's angle was written, and lone pairs have moved the real one.
          const ideal = IDEAL[m.electronDomains];
          expect(m.lonePairs, where).toBeGreaterThan(0);
          expect(
            given.some((a) => near(a, ideal)),
            where
          ).toBe(true);
          expect(
            stored.some((s) => near(s, ideal)),
            where
          ).toBe(false);
          expect(said, where).toContain(ELECTRON_GEOMETRY_NAME[m.electronDomains].toLowerCase());
        } else if (said.includes('Þetta horn er í löguninni')) {
          expect(given.every(fits), where).toBe(true);
          expect(said.includes('fleiri en eitt horn'), where).toBe(stored.length > 1);
        } else if (said.includes('Eitt hornið sem þú skrifaðir er ekki í þessari lögun')) {
          expect(given.some(fits), where).toBe(true);
          expect(
            given.some((a) => !fits(a)),
            where
          ).toBe(true);
        } else {
          expect(said, where).toBe('Hornið passar ekki við þessa lögun.');
          expect(given.some(fits), where).toBe(false);
        }
      }
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('names the electron geometry for water and ammonia answered as a tetrahedron', () => {
    for (const formula of ['H₂O', 'NH₃']) {
      const m = molecules.find((x) => x.formula === formula)!;
      expect(angleSlip(m, '109,5'), formula).toBe(
        'Þetta er hornið í rúmfræði rafeindapara (ferflötungur) án ótengdra para. Ótengd pör hrinda meira frá sér en tengi.'
      );
    }
  });

  it('tells an angle across the centre from the one asked for', () => {
    const sf6 = molecules.find((x) => x.formula === 'SF₆')!;
    expect(angleSlip(sf6, '180')).toBe(
      'Þetta horn er í löguninni, en spurt er um hornið milli tengja sem liggja hlið við hlið.'
    );
    const pcl5 = molecules.find((x) => x.formula === 'PCl₅')!;
    expect(angleSlip(pcl5, '90')).toBe(
      'Þetta horn er í löguninni, en í henni eru fleiri en eitt horn.'
    );
  });
});
