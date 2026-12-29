/**
 * Skautuð eða óskautuð?: a practice where the student adds a molecule's bond moments in its shape.
 *
 * Every molecule here is one the book itself rules on in „Skautun sameinda og tvískautsvægi“
 * (Efnafræði 2e, kafli 7, m68742): HF has a moment, H₂S and NH₃ are polar although their bonds
 * are alike, CH₃Cl's moments all point to its Cl end, and BF₃, CH₄, PF₅ and SF₆ are its four
 * symmetric molecules whose moments cancel. A test holds the engine's verdict on each to the
 * book's sentence, so the list cannot grow by a molecule the model was never checked on.
 *
 * Nothing about an answer is stored: an item is atoms on the corners of a shape, and the answer,
 * the options, the reason and the picture all come from `utils/dipoles.ts`.
 */
import { electronegativity } from '@shared/data/electronegativity';
import { formatDecimal } from '@shared/utils';

import {
  bondMoments,
  polarity,
  type BondMoment,
  type PolarMolecule,
  type ShapeId,
} from '../utils/dipoles';

export const SKAUTUN_TITLE = 'Skautuð eða óskautuð?';

export interface SkautunItem extends PolarMolecule {
  /** The compound's name, as a heading. */
  name: string;
}

/** The book's worked pair, shown on the page the practice opens on and asked in no question. */
export const CO2: SkautunItem = {
  id: 'co2',
  formula: 'CO₂',
  name: 'Koldíoxíð',
  shape: 'linear',
  central: 'C',
  outer: ['O', 'O'],
  bonds: [2, 2],
  lonePairs: 0,
  ends: ['C', 'O'],
};

export const H2O: SkautunItem = {
  id: 'h2o',
  formula: 'H₂O',
  name: 'Vatn',
  shape: 'bent',
  central: 'O',
  outer: ['H', 'H'],
  lonePairs: 2,
  ends: ['O', 'H'],
};

/** The book's two single bonds, a short arrow beside a long one. */
export const SHORT_BOND: PolarMolecule = {
  id: 'c-h',
  formula: 'C–H',
  shape: 'diatomic',
  central: 'C',
  outer: ['H'],
  lonePairs: 0,
  ends: ['C', 'H'],
};

export const LONG_BOND: PolarMolecule = {
  id: 'b-f',
  formula: 'B–F',
  shape: 'diatomic',
  central: 'B',
  outer: ['F'],
  lonePairs: 0,
  ends: ['B', 'F'],
};

/** From one bond to six: each shape is met once before a molecule of unlike bonds. */
export const SKAUTUN_ITEMS: SkautunItem[] = [
  {
    id: 'hf',
    formula: 'HF',
    name: 'Vetnisflúoríð',
    shape: 'diatomic',
    central: 'H',
    outer: ['F'],
    lonePairs: 0,
    ends: ['H', 'F'],
  },
  {
    id: 'h2s',
    formula: 'H₂S',
    name: 'Brennisteinsvetni',
    shape: 'bent',
    central: 'S',
    outer: ['H', 'H'],
    lonePairs: 2,
    ends: ['S', 'H'],
  },
  {
    id: 'bf3',
    formula: 'BF₃',
    name: 'Bórtríflúoríð',
    shape: 'trigonal-planar',
    central: 'B',
    outer: ['F', 'F', 'F'],
    lonePairs: 0,
    ends: ['B', 'F'],
  },
  {
    id: 'nh3',
    formula: 'NH₃',
    name: 'Ammóníak',
    shape: 'trigonal-pyramidal',
    central: 'N',
    outer: ['H', 'H', 'H'],
    lonePairs: 1,
    ends: ['N', 'H'],
  },
  {
    id: 'ch4',
    formula: 'CH₄',
    name: 'Metan',
    shape: 'tetrahedral',
    central: 'C',
    outer: ['H', 'H', 'H', 'H'],
    lonePairs: 0,
    ends: ['C', 'H'],
  },
  {
    id: 'ch3cl',
    formula: 'CH₃Cl',
    name: 'Klórmetan',
    shape: 'tetrahedral',
    central: 'C',
    outer: ['Cl', 'H', 'H', 'H'],
    lonePairs: 0,
    ends: ['Cl', 'H'],
  },
  {
    id: 'pf5',
    formula: 'PF₅',
    name: 'Fosfórpentaflúoríð',
    shape: 'trigonal-bipyramidal',
    central: 'P',
    outer: ['F', 'F', 'F', 'F', 'F'],
    lonePairs: 0,
    ends: ['P', 'F'],
  },
  {
    id: 'sf6',
    formula: 'SF₆',
    name: 'Brennisteinshexaflúoríð',
    shape: 'octahedral',
    central: 'S',
    outer: ['F', 'F', 'F', 'F', 'F', 'F'],
    lonePairs: 0,
    ends: ['S', 'F'],
  },
];

/** A shape's name, as the rest of the game writes it. */
export const SHAPE_NAME: Record<ShapeId, string> = {
  diatomic: 'Tvíatóma sameind',
  linear: 'Línuleg',
  bent: 'Bogin',
  'trigonal-planar': 'Þríhyrningslaga flatt',
  'trigonal-pyramidal': 'Þríhyrningslaga pýramídi',
  tetrahedral: 'Ferflötungur',
  'trigonal-bipyramidal': 'Þríhyrndur tvípýramídi',
  octahedral: 'Áttflötungur',
};

export const NONPOLAR = 'oskautud';

export interface SkautunOption {
  /** `NONPOLAR`, or the element at the negative end. */
  id: string;
  label: string;
}

/** How many atoms of an element the molecule holds. */
function countOf(molecule: PolarMolecule, element: string): number {
  return [molecule.central, ...molecule.outer].filter((atom) => atom === element).length;
}

/** „við O-atómið“, „við H-atómin“: where an end is, for one atom or several. */
export function atEnd(molecule: PolarMolecule, element: string): string {
  return countOf(molecule, element) === 1 ? `við ${element}-atómið` : `við ${element}-atómin`;
}

/**
 * The three things a student can say of a molecule: either of its ends is the negative one, or
 * there is none. The order is the same in every question, so the list is a scale and no answer
 * is found by its place.
 */
export function optionsOf(molecule: PolarMolecule): SkautunOption[] {
  return [
    ...molecule.ends.map((end) => ({
      id: end,
      label: `Skautuð: neikvæði endinn er ${atEnd(molecule, end)}`,
    })),
    {
      id: NONPOLAR,
      label:
        molecule.outer.length === 1
          ? 'Óskautuð: tengið er óskautað'
          : 'Óskautuð: tvískautsvægi tengjanna jafnast út',
    },
  ];
}

/** The option that is right, worked out from the shape and the electronegativities. */
export function answerOf(molecule: PolarMolecule): string {
  const verdict = polarity(molecule);
  return verdict.polar ? verdict.negativeEnd : NONPOLAR;
}

export const optionLabel = (molecule: PolarMolecule, id: string): string => {
  const option = optionsOf(molecule).find((o) => o.id === id);
  if (!option) throw new Error(`${molecule.formula} has no option ${id}`);
  return option.label;
};

/** A difference as it is printed: one decimal, with a comma. */
export const difference = (size: number) => formatDecimal(size, 1);

/** The molecule's elements with the book's electronegativities: `H 2,1 · S 2,5`. */
export function electronegativityLine(molecule: PolarMolecule): string {
  const elements = [...new Set([molecule.central, ...molecule.outer])];
  return elements
    .sort((a, b) => electronegativity(a) - electronegativity(b))
    .map((element) => {
      const value = electronegativity(element);
      return `${element} ${difference(value)}`;
    })
    .join(' · ');
}

/** One bond of each kind the molecule has, in the order they are first met. */
export function bondKinds(molecule: PolarMolecule): BondMoment[] {
  const seen = new Set<string>();
  return bondMoments(molecule).filter((m) => !seen.has(m.atom) && seen.add(m.atom));
}

/** How many bonds, in the genitive: „tvískautsvægi tengjanna þriggja“. */
const GENITIVE_COUNT: Record<number, string> = {
  2: 'tveggja',
  3: 'þriggja',
  4: 'fjögurra',
  5: 'fimm',
  6: 'sex',
};

/** „C–Cl: munurinn á rafneikvæðni er 0,5 og tvískautsvægi tengisins vísar að Cl.“ for each kind of bond. */
function bondSentences(molecule: PolarMolecule): string {
  return bondKinds(molecule)
    .map((m) => {
      const bond = `${molecule.central}–${m.atom}`;
      return m.toward === null
        ? `${bond}: atómin eru jafn rafneikvæð og tengið er óskautað.`
        : `${bond}: munurinn á rafneikvæðni er ${difference(m.size)} og tvískautsvægi tengisins vísar að ${m.toward}.`;
    })
    .join(' ');
}

/** The whole reasoning, for a right answer and for the last verdict. */
export function explanation(molecule: PolarMolecule): string {
  const verdict = polarity(molecule);
  const bonds = bondSentences(molecule);
  const count = molecule.outer.length;
  if (count === 1) {
    return verdict.polar
      ? `${bonds} Í sameindinni er aðeins eitt tengi, svo tvískautsvægi þess er tvískautsvægi sameindarinnar. Neikvæði endinn er ${atEnd(molecule, verdict.negativeEnd)}.`
      : `${bonds} Sameindin er óskautuð.`;
  }
  const all = `Tvískautsvægi tengjanna ${GENITIVE_COUNT[count]}`;
  return verdict.polar
    ? `${bonds} ${all} jafnast ekki út í þessari lögun: þau leggjast saman og summan vísar að ${verdict.negativeEnd}-enda sameindarinnar. Neikvæði endinn er ${atEnd(molecule, verdict.negativeEnd)}.`
    : `${bonds} ${all} eru jafnstór og dreifast jafnt um ${molecule.central}-atómið, svo þau jafnast út. Summan er núll og sameindin er óskautuð.`;
}

/**
 * What a first wrong try is told: what the chosen answer claims, and how to test it. It does
 * not say whether the arrows were turned the wrong way or added wrongly, since with three
 * options either would name the answer.
 */
export function firstMiss(molecule: PolarMolecule, picked: string): string {
  if (picked === answerOf(molecule)) throw new Error('The right answer is not a miss');
  if (picked === NONPOLAR) {
    return molecule.outer.length === 1
      ? 'Tengi er aðeins óskautað ef atómin tvö eru jafn rafneikvæð. Berðu gildin saman.'
      : 'Tvískautsvægi tengjanna jafnast aðeins út ef summa þeirra er núll. Teiknaðu ör við hvert tengi, að rafneikvæðara atóminu, og leggðu örvarnar saman í þessari lögun.';
  }
  return molecule.outer.length === 1
    ? `Neikvæði endinn er ${atEnd(molecule, picked)} ef tvískautsvægi tengisins vísar að ${picked}. Það vísar að rafneikvæðara atóminu: berðu gildin saman.`
    : `Neikvæði endinn er ${atEnd(molecule, picked)} ef summa tvískautsvægja tengjanna vísar þangað. Teiknaðu ör við hvert tengi, að rafneikvæðara atóminu, og gáðu hvort örvarnar jafnast út í þessari lögun.`;
}

/** What a screen reader is told of a drawing: the atoms, the shape and, when drawn, the arrows. */
export function drawingLabel(molecule: PolarMolecule, arrows: boolean): string {
  const shape = SHAPE_NAME[molecule.shape].toLowerCase();
  const atoms = `${molecule.formula}, ${shape}: ${molecule.central} tengt ${molecule.outer.join(', ')}.`;
  return arrows ? `${atoms} ${bondSentences(molecule)}` : atoms;
}

/** What a screen reader is told of the arrows laid end to end. */
export function sumLabel(molecule: PolarMolecule): string {
  const verdict = polarity(molecule);
  return verdict.polar
    ? `Tvískautsvægi tengjanna lögð saman: summan vísar að ${verdict.negativeEnd}.`
    : 'Tvískautsvægi tengjanna lögð saman: þau enda þar sem þau byrja, summan er núll.';
}

/** The rule the practice opens on, in the book's two conditions. */
export const RULE =
  'Sameind er skautuð ef hún hefur að minnsta kosti eitt skautað tengi og lögun þar sem tvískautsvægi tengjanna jafnast ekki út.';

export const RULE_HEADING = 'Hvenær er sameind skautuð?';

/** What a bond moment is, before how its arrow is drawn. */
export const BOND_MOMENT =
  'Tengi er skautað þegar annað atómið er rafneikvæðara og dregur rafeindirnar í tenginu nær sér. Tvískautsvægi efnatengis lýsir því hve skautað tengið er.';

/** How an arrow is drawn, for the reference beside the questions. */
export const ARROW_RULE =
  'Tvískautsvægi tengis er teiknað sem ör eftir tenginu, að rafneikvæðara atóminu. Örin er því lengri sem munurinn á rafneikvæðni er meiri.';

export const QUESTION = 'Er sameindin skautuð og hvar er þá neikvæði endinn?';
