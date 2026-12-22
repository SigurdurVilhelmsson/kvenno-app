import { ANGLE_TOLERANCE, parseAngles, SHAPE_ANGLES } from './bondAngles';
import {
  ELECTRON_GEOMETRY_NAME,
  GEOMETRIES_BY_DOMAINS,
  inSentence,
  type Molecule,
} from '../data/molecules';

/**
 * What Stig 2 says under a first wrong try: which part of the answer to look at, and the
 * slip where the answer given shows one. Every sentence is true of the molecule and none of
 * them states the answer, which is kept for the second try (docs/game-ux-standard.md).
 */

type Counted = Pick<Molecule, 'bondingPairs' | 'lonePairs'>;

/** A wrong count of bonding regions and lone pairs. Both numbers are whole. */
export function countSlip(molecule: Counted, bonding: number, lone: number): string {
  const bondingRight = bonding === molecule.bondingPairs;
  const loneRight = lone === molecule.lonePairs;

  if (bondingRight && !loneRight) {
    const part = 'Fjöldi tengisvæða er réttur. Skoðaðu stöku pörin aftur.';
    if (molecule.lonePairs > 0 && lone === 2 * molecule.lonePairs) {
      return `${part} Teldu pörin, ekki rafeindirnar: tvær rafeindir mynda eitt par.`;
    }
    if (lone > molecule.lonePairs) {
      return `${part} Teldu aðeins stök pör á miðatóminu, ekki á atómunum í kring.`;
    }
    return `${part} Gildisrafeindir miðatómsins sem fara ekki í tengi mynda stök pör.`;
  }

  if (loneRight && !bondingRight) {
    const part = 'Fjöldi stakra para er réttur. Skoðaðu tengisvæðin aftur.';
    if (bonding > molecule.bondingPairs) {
      return `${part} Hvert tengi við ytra atóm er eitt tengisvæði, hvort sem það er eintengi, tvítengi eða þrítengi.`;
    }
    return `${part} Hvert atóm sem tengist miðatóminu gefur eitt tengisvæði.`;
  }

  if (bonding + lone === molecule.bondingPairs + molecule.lonePairs) {
    return 'Heildarfjöldi svæða er réttur, en skiptingin milli tengisvæða og stakra para er það ekki.';
  }
  return 'Hvorug talan er rétt. Teldu fyrst atómin sem tengjast miðatóminu og síðan stöku pörin á því.';
}

/**
 * A wrong shape. The options are the shapes the molecule's count of regions allows, so a
 * wrong one differs from the right one in how many of the regions are lone pairs.
 */
export function shapeSlip(
  molecule: Pick<Molecule, 'electronDomains' | 'lonePairs'>,
  pickedId: string
): string {
  const picked = GEOMETRIES_BY_DOMAINS[molecule.electronDomains]?.find((o) => o.id === pickedId);
  if (!picked) return '';
  if (picked.lonePairs === 0) {
    return 'Þetta er rafeindalögunin, sem telur stöku pörin með. Sameindarlögunin lýsir aðeins því hvar atómin eru.';
  }
  const of = `${picked.lonePairs} af ${molecule.electronDomains} svæðum`;
  return picked.lonePairs === 1
    ? `${picked.name} er lögunin þegar ${of} er stakt par.`
    : `${picked.name} er lögunin þegar ${of} eru stök pör.`;
}

/** The ideal angle between the regions of each electron geometry, in degrees. */
const ELECTRON_GEOMETRY_ANGLE: Record<number, number> = { 2: 180, 3: 120, 4: 109.5 };

const near = (a: number, target: number) => Math.abs(a - target) <= ANGLE_TOLERANCE;

/** A wrong bond angle. `answer` holds at least one number. */
export function angleSlip(
  molecule: Pick<Molecule, 'bondAngle' | 'correctGeometryId' | 'electronDomains' | 'lonePairs'>,
  answer: string
): string {
  const given = parseAngles(answer);
  const stored = parseAngles(molecule.bondAngle);
  const inShape = SHAPE_ANGLES[molecule.correctGeometryId] ?? stored;
  const fits = (a: number) => inShape.some((t) => near(a, t));

  // The angle of the electron geometry, where lone pairs have changed it.
  const ideal = ELECTRON_GEOMETRY_ANGLE[molecule.electronDomains];
  if (
    molecule.lonePairs > 0 &&
    ideal !== undefined &&
    !stored.some((s) => near(s, ideal)) &&
    given.some((a) => near(a, ideal))
  ) {
    const name = ELECTRON_GEOMETRY_NAME[molecule.electronDomains];
    const shape = inSentence(name);
    return `Þetta er hornið í rafeindalöguninni (${shape}) án stakra para. Stök pör hrinda meira en bindandi pör.`;
  }
  // Every angle written is in the shape, but one the answer needs is missing.
  if (given.every(fits) && stored.some((s) => !given.some((a) => near(a, s)))) {
    return stored.length > 1
      ? 'Þetta horn er í löguninni, en í henni eru fleiri en eitt horn.'
      : 'Þetta horn er í löguninni, en spurt er um hornið milli tengja sem liggja hlið við hlið.';
  }
  // Something right, with an angle the shape does not have beside it.
  if (given.some(fits) && given.some((a) => !fits(a))) {
    return 'Eitt hornið sem þú skrifaðir er ekki í þessari lögun.';
  }
  return 'Hornið passar ekki við þessa lögun.';
}
