import type { RefObject } from 'react';

import { InfoBox, SectionBar } from '@shared/components';
import { useEscapeKey } from '@shared/hooks';
import { formatDecimal } from '@shared/utils';

import { EXAMPLE } from '../data/yieldProblems';
import { workYield } from '../utils/worked';
import { YieldWork } from './YieldWork';

/** The three words part 3 asks with, which nothing before it explains. */
const WORDS = [
  {
    word: 'Fræðilegar heimtur',
    meaning: 'það mesta sem getur myndast þegar takmarkandi hvarfefnið klárast alveg.',
  },
  { word: 'Raunheimtur', meaning: 'það sem fékkst í raun og veru og var vigtað.' },
  {
    word: 'Prósentuheimtur',
    meaning: 'hve mörg prósent raunheimturnar eru af fræðilegu heimtunum.',
  },
] as const;

const work = workYield(EXAMPLE);
const grams = (value: number) => `${formatDecimal(value, 2)} g`;
const { reactant1, reactant2 } = EXAMPLE.reaction;

/** The page before part 3's problems: why grams become moles, the three words, one example. */
export function YieldIntro({
  title,
  headingRef,
  onStart,
  onBack,
}: {
  title: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onStart: () => void;
  onBack: () => void;
}) {
  useEscapeKey(onBack);
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <div className="mx-auto max-w-lg">
        <SectionBar title={title} onBack={onBack} />

        <div className="space-y-4 rounded-xl bg-white p-6 shadow-lg phone:space-y-3 phone:p-4">
          <div>
            <h2 ref={headingRef} className="text-xl font-bold text-warm-800">
              Heimtur í grömmum
            </h2>
            <p className="text-warm-700">
              Á rannsóknarstofu eru efni vigtuð, ekki talin. Stuðlarnir í jöfnunni telja mól en ekki
              grömm, svo fyrst þarf að breyta grömmum í mól. Síðan er deilt með stuðlinum, eins og
              þegar eindir voru taldar.
            </p>
          </div>

          <InfoBox heading="Þrjú orð um heimtur" level={3}>
            <dl className="space-y-1">
              {WORDS.map(({ word, meaning }) => (
                <div key={word}>
                  <dt className="inline font-semibold text-warm-800">{word}:</dt>{' '}
                  <dd className="inline">{meaning}</dd>
                </div>
              ))}
            </dl>
          </InfoBox>

          <InfoBox heading="Dæmi" level={3}>
            <p className="mb-2">
              <span className="whitespace-nowrap">{grams(EXAMPLE.gramsR1)}</span> af{' '}
              {reactant1.formula} og{' '}
              <span className="whitespace-nowrap">{grams(EXAMPLE.gramsR2)}</span> af{' '}
              {reactant2.formula} hvarfast og{' '}
              <span className="whitespace-nowrap">{grams(EXAMPLE.actualGrams)}</span> af{' '}
              {EXAMPLE.productFormula} fást.
            </p>
            <p className="mb-2 text-center font-mono text-base">{EXAMPLE.reaction.equation}</p>
            <YieldWork work={work} parts={['limiting', 'theoretical', 'percent']} />
          </InfoBox>

          <InfoBox kind="remember">
            Berðu aldrei saman grömm hvarfefnanna. Breyttu þeim í mól og deildu með stuðlinum.
          </InfoBox>

          <button
            type="button"
            onClick={onStart}
            className="w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700"
          >
            Byrja
          </button>
        </div>
      </div>
    </div>
  );
}
