import type { RegionShapeId } from '../utils/regions';

/** A shape the teaching page of part 1 shows, with a molecule that has it. */
export interface Shape {
  id: RegionShapeId;
  name: string;
  bondingRegions: number;
  lonePairs: number;
  electronGeometry: string;
  molecularGeometry: string;
  bondAngle: string;
  example: string;
  exampleName: string;
  /** Why the regions stand as they do, in the shape itself. */
  why: string;
}

export const SHAPES: readonly Shape[] = [
  {
    id: 'linear',
    name: 'Línuleg',
    bondingRegions: 2,
    lonePairs: 0,
    electronGeometry: 'Línuleg',
    molecularGeometry: 'Línuleg',
    bondAngle: '180°',
    example: 'CO₂',
    exampleName: 'koldíoxíð',
    why: 'Svæðin tvö fara hvort sínum megin við miðatómið. Tvítengin tvö eru tvö svæði, ekki fjögur.',
  },
  {
    id: 'trigonal-planar',
    name: 'Þríhyrningslaga flatt',
    bondingRegions: 3,
    lonePairs: 0,
    electronGeometry: 'Þríhyrningslaga flatt',
    molecularGeometry: 'Þríhyrningslaga flatt',
    bondAngle: '120°',
    example: 'BF₃',
    exampleName: 'bórtríflúoríð',
    why: 'Svæðin þrjú dreifast jafnt í einu plani og vísa út í horn þríhyrnings.',
  },
  {
    id: 'bent-2',
    name: 'Bogin (1 ótengt par)',
    bondingRegions: 2,
    lonePairs: 1,
    electronGeometry: 'Þríhyrningslaga flatt',
    molecularGeometry: 'Bogin',
    bondAngle: 'aðeins minna en 120°',
    example: 'SO₂',
    exampleName: 'brennisteinsdíoxíð',
    why: 'Eitt svæðanna þriggja er ótengt par. Það tekur meira rými en tengi og þrýstir tengjunum aðeins saman.',
  },
  {
    id: 'tetrahedral',
    name: 'Ferflötungur',
    bondingRegions: 4,
    lonePairs: 0,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Ferflötungur',
    bondAngle: '109,5°',
    example: 'CH₄',
    exampleName: 'metan',
    why: 'Svæðin fjögur vísa út í horn ferflötungs. Á sléttu blaði kæmust þau aðeins 90° hvert frá öðru, en í þrívídd 109,5°.',
  },
  {
    id: 'trigonal-pyramidal',
    name: 'Þríhyrningslaga pýramídi',
    bondingRegions: 3,
    lonePairs: 1,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Þríhyrningslaga pýramídi',
    bondAngle: '107°',
    example: 'NH₃',
    exampleName: 'ammóníak',
    why: 'Eitt svæðanna fjögurra er ótengt par. Það þrýstir tengjunum saman, úr 109,5° í 107°. Atómin mynda lágan pýramída með nitrið efst.',
  },
  {
    id: 'bent-4',
    name: 'Bogin (2 ótengd pör)',
    bondingRegions: 2,
    lonePairs: 2,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Bogin',
    bondAngle: '104,5°',
    example: 'H₂O',
    exampleName: 'vatn',
    why: 'Tvö svæðanna fjögurra eru ótengd pör. Þau þrýsta tengjunum saman, úr 109,5° í 104,5°.',
  },
  {
    id: 'trigonal-bipyramidal',
    name: 'Þríhyrndur tvípýramídi',
    bondingRegions: 5,
    lonePairs: 0,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'Þríhyrndur tvípýramídi',
    bondAngle: '90° og 120°',
    example: 'PCl₅',
    exampleName: 'fosfórpentaklóríð',
    why: 'Þrjú svæði eru í einu plani og 120° á milli þeirra. Hin tvö eru beint fyrir ofan og neðan, 90° frá þeim.',
  },
  {
    id: 'octahedral',
    name: 'Áttflötungur',
    bondingRegions: 6,
    lonePairs: 0,
    electronGeometry: 'Áttflötungur',
    molecularGeometry: 'Áttflötungur',
    bondAngle: '90°',
    example: 'SF₆',
    exampleName: 'brennisteinshexaflúoríð',
    why: 'Svæðin sex vísa út í horn áttflötungs og 90° eru á milli granna. Nafnið telur fleti formsins, sem eru átta, en ekki svæðin.',
  },
];

export function shapeOf(id: RegionShapeId): Shape {
  const shape = SHAPES.find((s) => s.id === id);
  if (!shape) throw new Error(`No shape ${id} on the teaching page`);
  return shape;
}
