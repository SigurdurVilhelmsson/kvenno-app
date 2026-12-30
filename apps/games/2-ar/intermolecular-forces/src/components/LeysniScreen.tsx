/**
 * Leysni: „líkt leysist í líku“ as six predictions (docs/game-ux-standard.md, predict then
 * see). Each names a substance and a solvent, asks whether the one dissolves in the other,
 * and then shows the beaker. Nothing is counted and nothing is red: a prediction that did not
 * hold is the useful kind. The six are fixed and in teaching order, from an ionic compound in
 * water to ethanol, which dissolves in both solvents.
 */

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop, useScreenTop } from '@shared/utils';

import { LeysniPicture } from './LeysniPicture';

export const LEYSNI_TITLE = 'Leysni';

interface Solvent {
  name: string;
  formula: string;
  description: string;
}

const WATER: Solvent = {
  name: 'Vatn',
  formula: 'H₂O',
  description: 'Skautaður leysir, myndar vetnistengi',
};
const HEXANE: Solvent = {
  name: 'Hexan',
  formula: 'C₆H₁₄',
  description: 'Óskautaður leysir, aðeins London-kraftar',
};

const KIND = { ionic: 'Jónaefni', polar: 'Skautað', nonpolar: 'Óskautað' } as const;

export interface Prediction {
  id: string;
  solute: { name: string; formula: string; kind: keyof typeof KIND };
  solvent: Solvent;
  question: string;
  dissolves: boolean;
  /** What is left when it does not dissolve: a layer on top, or a solid on the bottom. */
  left?: 'lag' | 'botnfall';
  explanation: string;
}

export const PREDICTIONS: readonly Prediction[] = [
  {
    id: 'nacl-vatn',
    solute: { name: 'Natríumklóríð', formula: 'NaCl', kind: 'ionic' },
    solvent: WATER,
    question: 'Leysist natríumklóríð (NaCl) í vatni?',
    dissolves: true,
    explanation:
      'Vatnssameindin er skautuð. Súrefnisendi hennar dregst að Na⁺ og vetnisendinn að Cl⁻. Vatnssameindirnar umkringja jónirnar og losa þær úr kristalnum.',
  },
  {
    id: 'olia-vatn',
    solute: { name: 'Olía', formula: 'Olía', kind: 'nonpolar' },
    solvent: WATER,
    question: 'Leysist olía í vatni?',
    dissolves: false,
    left: 'lag',
    explanation:
      'Olía er gerð úr löngum, óskautuðum keðjum kolefnis og vetnis. Vatnssameindirnar halda hver í aðra með vetnistengjum sem olían getur ekki myndað, svo að vökvarnir blandast ekki. Olían er eðlisléttari og flýtur ofan á. Í hexani leysist hún.',
  },
  {
    id: 'jod-hexan',
    solute: { name: 'Joð', formula: 'I₂', kind: 'nonpolar' },
    solvent: HEXANE,
    question: 'Leysist joð (I₂) í hexani?',
    dissolves: true,
    explanation:
      'I₂ er óskautað eins og hexan. Á milli sameinda beggja efnanna verka aðeins London-kraftar, svo að þær blandast vel. Lausnin verður fjólublá.',
  },
  {
    id: 'sykur-hexan',
    solute: { name: 'Sykur', formula: 'C₁₂H₂₂O₁₁', kind: 'polar' },
    solvent: HEXANE,
    question: 'Leysist sykur í hexani?',
    dissolves: false,
    left: 'botnfall',
    explanation:
      'Sykursameindin hefur marga OH-hópa og á milli sykursameinda eru vetnistengi. Hexan getur ekki myndað vetnistengi í staðinn, svo að sykurinn situr eftir á botninum. Í vatni leysist hann vel.',
  },
  {
    id: 'ammoniak-vatn',
    solute: { name: 'Ammóníak', formula: 'NH₃', kind: 'polar' },
    solvent: WATER,
    question: 'Leysist ammóníak (NH₃) í vatni?',
    dissolves: true,
    explanation:
      'NH₃ er skautað og getur myndað vetnistengi við vatn. Það leysist mjög vel í vatni.',
  },
  {
    id: 'etanol-hexan',
    solute: { name: 'Etanól', formula: 'C₂H₅OH', kind: 'polar' },
    solvent: HEXANE,
    question: 'Leysist etanól (C₂H₅OH) í hexani?',
    dissolves: true,
    explanation:
      'Etanól hefur tvo ólíka enda: skautaðan OH-hóp og óskautaða kolefniskeðju. Keðjan blandast hexani vel og OH-hópurinn myndar vetnistengi við vatn, svo að etanól leysist í báðum.',
  },
];

const OPTIONS = [
  { id: 'ja', label: 'Já, leysist' },
  { id: 'nei', label: 'Nei, leysist ekki' },
];

/** The substance and the solvent the question is about, by name and kind; the picture has the formulas. */
function Setup({ item }: { item: Prediction }) {
  return (
    <div className="grid grid-cols-2 gap-2 text-left">
      <div className="rounded-lg border border-warm-200 bg-warm-50 p-2">
        <div className="text-xs text-warm-600">Efni</div>
        <div className="text-sm font-semibold text-warm-800">{item.solute.name}</div>
        <div className="text-xs text-warm-600">{KIND[item.solute.kind]}</div>
      </div>
      <div className="rounded-lg border border-warm-200 bg-warm-50 p-2">
        <div className="text-xs text-warm-600">Leysir</div>
        <div className="text-sm font-semibold text-warm-800">{item.solvent.name}</div>
        <div className="text-xs text-warm-600">{item.solvent.description}</div>
      </div>
    </div>
  );
}

/** What is in the glass after stirring: one even liquid, a layer on top, or a solid on the bottom. */
const seenIn = (item: Prediction) =>
  item.dissolves
    ? 'einn samfelldur vökvi'
    : item.left === 'lag'
      ? 'lag sem flýtur ofan á leysinum'
      : 'fast efni á botninum';

interface Props {
  onBack: () => void;
  /** Called once, when the last prediction is done. */
  onComplete: () => void;
}

export function LeysniScreen({ onBack, onComplete }: Props) {
  const [step, setStep] = useKept('LeysniScreen.step', 0);
  const total = PREDICTIONS.length;
  const done = step >= total;
  const cardRef = useItemTop<HTMLDivElement>(step, { anyWidth: true, gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  const advance = () => {
    if (step === total - 1) onComplete();
    setStep((n) => n + 1);
  };

  const page = 'min-h-screen bg-gradient-to-b from-amber-50 to-white px-3 py-4 sm:p-4 phone:pt-2';

  if (done) {
    return (
      <div className={`${page} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen title={LEYSNI_TITLE} onMenu={onBack}>
            Líkt leysist í líku: skautuð efni og mörg jónaefni leysast í skautuðum leysum og
            óskautuð efni í óskautuðum leysum.
          </ResultScreen>
        </div>
      </div>
    );
  }

  const item = PREDICTIONS[step];
  return (
    <div className={page}>
      {/* A prediction is as wide as a lab bench on a laptop, and centres itself elsewhere. */}
      <div className="mx-auto max-w-4xl">
        <SectionBar title={LEYSNI_TITLE} onBack={onBack} position={{ current: step + 1, total }} />
        <div ref={cardRef}>
          <PredictionStep
            key={item.id}
            setup={(revealed) => (
              <div className="space-y-2">
                <LeysniPicture item={item} seen={seenIn(item)} revealed={revealed} />
                <Setup item={item} />
              </div>
            )}
            question={item.question}
            options={OPTIONS}
            outcome={item.dissolves ? 'ja' : 'nei'}
            explanation={item.explanation}
            onDone={advance}
          >
            <p className="text-center text-sm text-warm-700">
              <strong>{item.dissolves ? 'Leysist' : 'Leysist ekki'}:</strong> {seenIn(item)}.
            </p>
          </PredictionStep>
        </div>
      </div>
    </div>
  );
}
