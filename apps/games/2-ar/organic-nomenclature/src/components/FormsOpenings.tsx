import type { PredictionStepProps } from '@shared/components';

import { nameOf, NEITHER, RING_PAIR, TIED, TURN, type Shape } from '../data/forms-practice';
import { ATOMIC_NUMBER, letterName, priorityOn, type DoubleBond } from '../utils/spatial';
import { ShapeView } from './ShapeView';
import { WholeNames } from './WholeNames';

/**
 * The four predictions of Cis, trans, E og Z, each before the items it opens: what a double
 * bond does that a single bond does not, that a ring does the same, where the words cis and
 * trans run out, and what decides when the first atoms are alike.
 */

export interface FormsOpening {
  /** The item it stands before, counted from 0. */
  before: number;
  setup: PredictionStepProps['setup'];
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  shown: PredictionStepProps['children'];
  explanation: string;
}

function Pair({ shapes, named }: { shapes: readonly Shape[]; named: boolean }) {
  return (
    <div className="flex justify-center gap-4 phone:gap-1">
      {shapes.map((shape, index) => (
        <figure key={index} className="min-w-0 flex-1 text-center">
          <ShapeView shape={shape} />
          <figcaption className="text-sm font-semibold text-warm-900 sm:text-base">
            {named ? nameOf(shape) : 'AB'[index]}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function One({ shape, marked }: { shape: { bond: DoubleBond }; marked: boolean }) {
  const { left, right } = shape.bond;
  return (
    <figure className="text-center">
      <ShapeView
        shape={shape}
        marked={marked ? { left: priorityOn(left), right: priorityOn(right) } : undefined}
      />
      {marked && (
        <figcaption className="text-sm font-semibold text-warm-900 sm:text-base">
          <WholeNames>{letterName(shape.bond) ?? ''}</WholeNames>
        </figcaption>
      )}
    </figure>
  );
}

const SETUP = 'mb-2 text-sm text-warm-700';

export const FORMS_OPENINGS: readonly FormsOpening[] = [
  {
    before: 0,
    setup: (revealed) => (
      <>
        <p className={SETUP}>
          Báðar teikningarnar sýna bút-2-en: tvítengi og á hvoru kolefni þess einn CH₃-hóp og eitt
          H.
        </p>
        <Pair shapes={TURN} named={revealed} />
      </>
    ),
    question: 'Er þetta sama efnið?',
    options: [
      { id: 'same', label: 'Já, sameindin snýst úr A í B' },
      { id: 'two', label: 'Nei, þetta eru tvö ólík efni' },
    ],
    outcome: 'two',
    shown: null,
    explanation:
      'Sameind snýst auðveldlega um eintengi, en til að snúa tvítengi þarf að rjúfa hluta þess: um 350 kJ/mól, á móti 12 kJ/mól í etani. Efnin eru því tvö, cis-hverfa með hópana sömu megin við tvítengið og trans-hverfa með þá hvorn sínum megin.',
  },
  {
    before: 2,
    setup: (revealed) => (
      <>
        <p className={SETUP}>
          Hringur með fjórum kolefnum, séður frá hlið. Þykka strikið er næst þér.
          {revealed ? '' : ' Báðir CH₃-hóparnir vísa upp.'}
        </p>
        {revealed ? <Pair shapes={RING_PAIR} named /> : <ShapeView shape={RING_PAIR[0]} />}
      </>
    ),
    question: 'Í hringnum eru aðeins eintengi. Á efnið sér samt aðra hverfu?',
    options: [
      { id: 'no', label: 'Nei, sameind snýst um eintengi' },
      { id: 'yes', label: 'Já, með annan hópinn niður' },
    ],
    outcome: 'yes',
    shown: null,
    explanation:
      'Kolefnin í hringnum halda hvert öðru föstu, svo að hópur sem vísar upp kemst ekki niður nema hringurinn rofni. Í cis-hverfu eru hóparnir sömu megin við hringinn og í trans-hverfu hvor sínum megin.',
  },
  {
    before: 4,
    setup: (revealed) => (
      <>
        {!revealed && (
          <p className={SETUP}>Hér eru Br og Cl á öðru kolefni tvítengisins, en CH₃ og H á hinu.</p>
        )}
        <One shape={NEITHER} marked={revealed} />
      </>
    ),
    question: 'Hvor hverfan er þetta?',
    options: [
      { id: 'cis', label: 'Cis' },
      { id: 'trans', label: 'Trans' },
      { id: 'neither', label: 'Orðin cis og trans duga ekki hér' },
    ],
    outcome: 'neither',
    shown: null,
    explanation: `Óljóst er hvort miða á við Br eða Cl. Þess vegna fær annar hópurinn á hvoru kolefni forgang, sá með hærri sætistölu: Br (${ATOMIC_NUMBER.Br}) yfir Cl (${ATOMIC_NUMBER.Cl}) og C (${ATOMIC_NUMBER.C}) yfir H (${ATOMIC_NUMBER.H}). Séu forgangshóparnir sömu megin er hverfan Z, en E ef þeir eru hvor sínum megin.`,
  },
  {
    before: 6,
    setup: (revealed) => (
      <>
        {!revealed && (
          <p className={SETUP}>Á hægra kolefninu eru CH₃ og CH₂CH₃. Báðir hóparnir byrja á C.</p>
        )}
        <One shape={TIED} marked={revealed} />
      </>
    ),
    question: 'Hvor þeirra hefur forgang?',
    options: [
      { id: 'methyl', label: 'CH₃' },
      { id: 'ethyl', label: 'CH₂CH₃' },
      { id: 'none', label: 'Hvorugur, þeir eru jafnir' },
    ],
    outcome: 'ethyl',
    shown: null,
    explanation:
      'Séu fyrstu atómin eins er litið á atómin sem eru tengd þeim. Á CH₃ eru þau H, H og H, en á CH₂CH₃ eru þau C, H og H. Fyrsti munurinn ræður og C hefur hærri sætistölu en H.',
  },
];
