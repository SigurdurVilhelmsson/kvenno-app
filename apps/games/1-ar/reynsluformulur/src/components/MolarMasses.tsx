import { formatDecimal } from '@shared/utils';

import { ATOMIC_MASSES, type ElementSymbol } from '../data/elements';

/** The elements' molar masses, on every screen that asks for a number worked out from them. */
export function MolarMasses({ elements }: { elements: readonly string[] }) {
  return (
    <p className="mt-2 text-sm text-warm-700 phone:mt-1" data-molar-masses>
      Mólmassar í g/mól:{' '}
      {elements.map((element, i) => (
        <span key={element}>
          {i > 0 && ', '}
          <span className="whitespace-nowrap">
            {element} {formatDecimal(ATOMIC_MASSES[element as ElementSymbol], 3)}
          </span>
        </span>
      ))}
    </p>
  );
}
