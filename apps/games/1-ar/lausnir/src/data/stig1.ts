/** Moles one drawn particle stands for, in Stig 1 and Stig 2. */
export const MOL_PER_PARTICLE = 0.01;

/** Stig 1's six beakers: what is in each at the start, and the molarity it is to be brought to. */
export interface Challenge {
  id: number;
  type: 'dilution' | 'buildSolution' | 'concentrationMatch';
  title: string;
  description: string;
  targetConcentration: number;
  /** How far from the target still counts, in per cent of it. */
  tolerance: number;
  initialState: { molecules: number; volumeML: number };
  constraints: {
    minVolume: number;
    maxVolume: number;
    minMolecules: number;
    maxMolecules: number;
    canChangeMolecules: boolean;
    canChangeVolume: boolean;
  };
  hint: string;
}

const EASY_VOLUME =
  'Veldu fyrst rúmmál sem þægilegt er að reikna með, til dæmis 200 mL. Styrkur × rúmmál í lítrum gefur mólin, og ein eind er 0,01 mól.';

export const CHALLENGES: Challenge[] = [
  {
    id: 1,
    type: 'dilution',
    title: 'Þynning',
    description:
      'Bættu við vatni þar til styrkurinn er 2,0 M. Fylgstu með hvernig eindirnar dreifast.',
    targetConcentration: 2.0,
    tolerance: 5,
    initialState: { molecules: 50, volumeML: 100 },
    constraints: {
      minVolume: 100,
      maxVolume: 500,
      minMolecules: 50,
      maxMolecules: 50,
      canChangeMolecules: false,
      canChangeVolume: true,
    },
    hint: 'Ein eind er 0,01 mól, svo 50 eindir eru 0,50 mól. Í hve mörgum lítrum verður styrkurinn 2,0 M?',
  },
  {
    id: 2,
    type: 'buildSolution',
    title: 'Lausn búin til',
    description: 'Stilltu fjölda einda og rúmmál þannig að styrkurinn verði 1,5 M.',
    targetConcentration: 1.5,
    tolerance: 5,
    initialState: { molecules: 20, volumeML: 200 },
    constraints: {
      minVolume: 100,
      maxVolume: 400,
      minMolecules: 10,
      maxMolecules: 100,
      canChangeMolecules: true,
      canChangeVolume: true,
    },
    hint: EASY_VOLUME,
  },
  {
    id: 3,
    type: 'dilution',
    title: 'Þynning í 0,8 M',
    description: 'Þú ert með 4,0 M lausn. Þynntu hana niður í 0,8 M.',
    targetConcentration: 0.8,
    tolerance: 5,
    initialState: { molecules: 40, volumeML: 100 },
    constraints: {
      minVolume: 100,
      maxVolume: 600,
      minMolecules: 40,
      maxMolecules: 40,
      canChangeMolecules: false,
      canChangeVolume: true,
    },
    hint: 'Ein eind er 0,01 mól, svo 40 eindir eru 0,40 mól. Í hve mörgum lítrum verður styrkurinn 0,8 M?',
  },
  {
    id: 4,
    type: 'concentrationMatch',
    title: 'Fast rúmmál',
    description: 'Rúmmálið er fast, 150 mL. Stilltu fjölda einda þannig að styrkurinn verði 3,0 M.',
    targetConcentration: 3.0,
    tolerance: 5,
    initialState: { molecules: 30, volumeML: 150 },
    constraints: {
      minVolume: 150,
      maxVolume: 150,
      minMolecules: 10,
      maxMolecules: 100,
      canChangeMolecules: true,
      canChangeVolume: false,
    },
    hint: 'Styrkur × rúmmál í lítrum gefur mólin: 3,0 M × 0,150 L. Ein eind er 0,01 mól.',
  },
  {
    id: 5,
    type: 'dilution',
    title: 'Þynning í þriðjung',
    description: 'Þú ert með 5,0 M lausn. Þynntu hana niður í þriðjung af styrknum, 1,67 M.',
    targetConcentration: 1.67,
    tolerance: 5,
    initialState: { molecules: 50, volumeML: 100 },
    constraints: {
      minVolume: 100,
      maxVolume: 500,
      minMolecules: 50,
      maxMolecules: 50,
      canChangeMolecules: false,
      canChangeVolume: true,
    },
    hint: 'Með hverju þarf að margfalda rúmmálið til að styrkurinn verði þriðjungur?',
  },
  {
    id: 6,
    type: 'buildSolution',
    title: 'Lausn eftir pöntun',
    description:
      'Stilltu fjölda einda og rúmmál þannig að styrkurinn verði 2,5 M. Hér má muna aðeins 3 %.',
    targetConcentration: 2.5,
    tolerance: 3,
    initialState: { molecules: 25, volumeML: 200 },
    constraints: {
      minVolume: 50,
      maxVolume: 500,
      minMolecules: 10,
      maxMolecules: 150,
      canChangeMolecules: true,
      canChangeVolume: true,
    },
    hint: EASY_VOLUME,
  },
];

export interface Prediction {
  question: string;
  outcome: 'increase' | 'decrease' | 'unchanged';
  explanation: string;
  /**
   * The challenge's own beaker, before and after the change the question names. `name` is the
   * change in few words, under its beaker in the picture.
   */
  rows: { name: string; molecules: number; volumeML: number }[];
}

export const PREDICTION_OPTIONS = [
  { id: 'increase', label: 'Eykst' },
  { id: 'decrease', label: 'Minnkar' },
  { id: 'unchanged', label: 'Breytist ekki' },
];

/**
 * What each challenge asks the student to predict before the beaker opens, and
 * the numbers that answer it: the challenge's starting beaker, then the same
 * beaker after the change the question names.
 */
export function predictionFor(challenge: Challenge): Prediction {
  const { molecules, volumeML } = challenge.initialState;
  const before = { name: 'Fyrir', molecules, volumeML };
  const more = { name: '10 fleiri eindir', molecules: molecules + 10, volumeML };
  if (challenge.type === 'dilution') {
    return {
      question: 'Þú bætir við vatni, svo rúmmálið eykst. Hvað gerist við styrkinn?',
      outcome: 'decrease',
      explanation:
        'Vatnið bætir engum eindum við. Sömu eindir eru nú í tvöfalt meira rúmmáli, svo styrkurinn helmingast.',
      rows: [before, { name: 'Tvöfalt rúmmál', molecules, volumeML: volumeML * 2 }],
    };
  }
  if (challenge.type === 'concentrationMatch') {
    return {
      question: 'Þú bætir við eindum en rúmmálið er það sama. Hvað gerist við styrkinn?',
      outcome: 'increase',
      explanation: 'Fleiri eindir eru nú í sama rúmmáli, svo styrkurinn er hærri.',
      rows: [before, more],
    };
  }
  return {
    question: 'Þú bætir við eindum eða minnkar rúmmálið. Hvað gerist við styrkinn?',
    outcome: 'increase',
    explanation:
      'Fleiri eindir í sama rúmmáli gefa hærri styrk, og jafnmargar eindir í minna rúmmáli líka.',
    rows: [before, more, { name: 'Hálft rúmmál', molecules, volumeML: volumeML / 2 }],
  };
}
