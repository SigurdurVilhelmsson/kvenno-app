import { Fragment, type ReactNode } from 'react';

import { formatDecimal } from '@shared/utils';

import { fourText, type WorkedReactant, type WorkedYield } from '../utils/worked';

/** The calculation of a Stig 3 problem in its three parts, one for each step. */
export type YieldPart = 'limiting' | 'theoretical' | 'percent';

/** A line of working: it breaks before its equals sign and nowhere else. */
function Sum({ sum, result }: { sum: string; result: string }) {
  return (
    <p data-worked-line>
      <span className="whitespace-nowrap">{sum}</span>{' '}
      <span className="whitespace-nowrap">
        = <strong>{result}</strong>
      </span>
    </p>
  );
}

/** Lines about one substance, with its formula beside them. */
function Lines({ of, children }: { of: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[2.75rem_1fr] tabular-nums">
      <span className="font-semibold">{of}</span>
      <div>{children}</div>
    </div>
  );
}

const masses = (grams: number) => `${formatDecimal(grams, 2)} g`;

const reactantLines = ({ formula, grams, molarMass, moles, coeff, quotient }: WorkedReactant) => (
  <Lines of={formula}>
    <Sum
      sum={`${masses(grams)} ÷ ${fourText(molarMass)} g/mól`}
      result={`${fourText(moles)} mól`}
    />
    <Sum sum={`${fourText(moles)} ÷ ${coeff}`} result={fourText(quotient)} />
  </Lines>
);

const TITLES: Record<YieldPart, string> = {
  limiting: 'Takmarkandi hvarfefni',
  theoretical: 'Fræðilegar heimtur',
  percent: 'Prósentuheimtur',
};

/**
 * The parts asked for, each under the name of what it finds. The theoretical yield shown on its
 * own starts from the limiting reactant's two lines, which it is worked from.
 */
export function YieldWork({ work, parts }: { work: WorkedYield; parts: readonly YieldPart[] }) {
  const { reactants, limiting, product, theoreticalGrams, actualGrams, percent } = work;
  const body: Record<YieldPart, ReactNode> = {
    limiting: (
      <>
        {reactants.map((reactant) => (
          <Fragment key={reactant.formula}>{reactantLines(reactant)}</Fragment>
        ))}
        <p>
          Lægri talan er hjá <strong>{limiting.formula}</strong>, svo það klárast fyrst.
        </p>
      </>
    ),
    theoretical: (
      <>
        {!parts.includes('limiting') && reactantLines(limiting)}
        <Lines of={product.formula}>
          <Sum
            sum={`${fourText(limiting.quotient)} × ${product.coeff}`}
            result={`${fourText(product.moles)} mól`}
          />
          <Sum
            sum={`${fourText(product.moles)} mól × ${fourText(product.molarMass)} g/mól`}
            result={`${fourText(theoreticalGrams)} g`}
          />
        </Lines>
      </>
    ),
    percent: (
      <Sum
        sum={`${masses(actualGrams)} ÷ ${fourText(theoreticalGrams)} g × 100`}
        result={`${formatDecimal(percent, 1)} %`}
      />
    ),
  };
  return (
    <div className="space-y-2 phone:space-y-1.5">
      {parts.map((part) => (
        <div key={part} data-yield-part={part}>
          {parts.length > 1 && <p className="font-semibold">{TITLES[part]}</p>}
          {body[part]}
        </div>
      ))}
    </div>
  );
}
