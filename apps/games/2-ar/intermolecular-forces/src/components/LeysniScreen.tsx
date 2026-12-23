/**
 * Leysni: „líkt leysist í líku“ as six predictions (docs/game-ux-standard.md, predict then
 * see). Each names a substance and a solvent, asks whether the one dissolves in the other,
 * and then shows the beaker. Nothing is counted and nothing is red: a prediction that did not
 * hold is the useful kind. The six are fixed and in teaching order, from an ionic compound in
 * water to ethanol, which dissolves in both solvents.
 */

import { useState } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useItemTop, useScreenTop } from '@shared/utils';

export const LEYSNI_TITLE = 'Leysni';

interface Solvent {
  name: string;
  formula: string;
  description: string;
  /** The liquid's colour in the beaker. */
  color: string;
}

const WATER: Solvent = {
  name: 'Vatn',
  formula: 'H₂O',
  description: 'Skautaður leysir með vetnistengjum',
  color: '#3b82f6',
};
const HEXANE: Solvent = {
  name: 'Hexan',
  formula: 'C₆H₁₄',
  description: 'Óskautaður leysir með London-kröftum',
  color: '#f59e0b',
};

const KIND = { ionic: 'Jónaefni', polar: 'Skautað', nonpolar: 'Óskautað' } as const;

interface Prediction {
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
      'Jónaefni leysast í skautuðum leysum. Vatnssameindir umkringja jónirnar og rjúfa kristalbygginguna.',
  },
  {
    id: 'olia-vatn',
    solute: { name: 'Olía', formula: '(CH₂)ₙ', kind: 'nonpolar' },
    solvent: WATER,
    question: 'Leysist olía í vatni?',
    dissolves: false,
    left: 'lag',
    explanation:
      'Olía er óskautuð og hefur aðeins London-krafta. Hún leysist í hexani en ekki í vatni: þess vegna blandast olía og vatn ekki.',
  },
  {
    id: 'jod-hexan',
    solute: { name: 'Joð', formula: 'I₂', kind: 'nonpolar' },
    solvent: HEXANE,
    question: 'Leysist joð (I₂) í hexani?',
    dissolves: true,
    explanation:
      'I₂ er óskautað og hefur aðeins sterka London-krafta. Það leysist vel í hexani og gefur fjólubláan lit.',
  },
  {
    id: 'sykur-hexan',
    solute: { name: 'Sykur', formula: 'C₁₂H₂₂O₁₁', kind: 'polar' },
    solvent: HEXANE,
    question: 'Leysist sykur í hexani?',
    dissolves: false,
    left: 'botnfall',
    explanation:
      'Sykur hefur marga O-H hópa sem mynda vetnistengi við vatn. Hann leysist vel í vatni en ekki í hexani.',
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
      'Etanól hefur tvo ólíka enda: skautaður O-H hópurinn leysist í vatni en kolvetniskeðjan í hexani. Það blandast báðum.',
  },
];

const OPTIONS = [
  { id: 'ja', label: 'Já, leysist' },
  { id: 'nei', label: 'Nei, leysist ekki' },
];

/** The substance and the solvent the question is about. */
function Setup({ item }: { item: Prediction }) {
  return (
    <div className="grid grid-cols-2 gap-2 text-left">
      <div className="rounded-lg border border-warm-200 bg-warm-50 p-2">
        <div className="text-xs text-warm-600">Efni</div>
        <div className="font-bold text-warm-800">{item.solute.formula}</div>
        <div className="text-sm text-warm-700">{item.solute.name}</div>
        <div className="text-xs text-warm-600">{KIND[item.solute.kind]}</div>
      </div>
      <div className="rounded-lg border border-warm-200 bg-warm-50 p-2">
        <div className="text-xs text-warm-600">Leysir</div>
        <div className="font-bold text-warm-800">{item.solvent.formula}</div>
        <div className="text-sm text-warm-700">{item.solvent.name}</div>
        <div className="text-xs text-warm-600">{item.solvent.description}</div>
      </div>
    </div>
  );
}

/** The beaker after stirring: one even liquid, a layer on top, or a solid on the bottom. */
function Beaker({ item }: { item: Prediction }) {
  const caption = item.dissolves ? 'Leysist' : 'Leysist ekki';
  const seen = item.dissolves
    ? 'einn samfelldur vökvi'
    : item.left === 'lag'
      ? 'lag sem flýtur ofan á leysinum'
      : 'fast efni á botninum';
  return (
    <figure className="flex flex-col items-center">
      <svg
        viewBox="0 0 100 120"
        className="h-36 w-28 phone:h-28 phone:w-24"
        role="img"
        aria-label={`Bikarglas með ${item.solute.formula} í ${item.solvent.formula}: ${seen}.`}
      >
        <path
          d="M15 20 L15 100 Q15 110 25 110 L75 110 Q85 110 85 100 L85 20"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="3"
        />
        <rect
          x="17"
          y="40"
          width="66"
          height="68"
          rx="3"
          fill={item.solvent.color}
          opacity={item.dissolves ? 0.5 : 0.3}
        />
        {item.dissolves && (
          <rect x="17" y="40" width="66" height="68" rx="3" fill="#8b5cf6" opacity="0.25" />
        )}
        {!item.dissolves && item.left === 'lag' && (
          <rect x="17" y="40" width="66" height="18" rx="3" fill="#f59e0b" opacity="0.7" />
        )}
        {!item.dissolves && item.left === 'botnfall' && (
          <ellipse cx="50" cy="101" rx="26" ry="7" fill="#78716c" opacity="0.85" />
        )}
      </svg>
      <figcaption className="mt-1 text-sm font-bold text-warm-800">{caption}</figcaption>
    </figure>
  );
}

interface Props {
  onBack: () => void;
  /** Called once, when the last prediction is done. */
  onComplete: () => void;
}

export function LeysniScreen({ onBack, onComplete }: Props) {
  const [step, setStep] = useState(0);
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
            Líkt leysist í líku: skautuð efni og jónaefni leysast í skautuðum leysum og óskautuð
            efni í óskautuðum leysum.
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
            setup={<Setup item={item} />}
            question={item.question}
            options={OPTIONS}
            outcome={item.dissolves ? 'ja' : 'nei'}
            explanation={item.explanation}
            onDone={advance}
          >
            <Beaker item={item} />
          </PredictionStep>
        </div>
      </div>
    </div>
  );
}
