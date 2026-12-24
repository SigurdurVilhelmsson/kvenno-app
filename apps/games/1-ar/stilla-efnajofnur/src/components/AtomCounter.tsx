import type { ElementCount } from '../utils/balanceChecker';

interface AtomCounterProps {
  elements: ElementCount[];
  /** Optionally highlight unbalanced elements (used in Level 1 hints) */
  highlightUnbalanced?: boolean;
  /** Inside another card, such as a lab's controls: no card of its own. */
  embedded?: boolean;
}

/**
 * AtomCounter - shows a table of atom counts for each side.
 * Updates in real-time as coefficients change.
 * Green checkmark when balanced, red X when not.
 */
export function AtomCounter({
  elements,
  highlightUnbalanced = false,
  embedded = false,
}: AtomCounterProps) {
  if (elements.length === 0) return null;

  return (
    <div
      className={
        embedded ? undefined : 'bg-white rounded-xl shadow-md p-3 sm:p-4 phone:px-3 phone:py-2'
      }
    >
      <h3 className="text-sm font-semibold text-warm-600 mb-2 sm:mb-3 phone:mb-1">Fjöldi atóma</h3>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-warm-500 border-b border-warm-200">
            <th className="text-left py-1.5 phone:py-1 px-1 sm:px-2 font-medium">Frumefni</th>
            <th className="text-center py-1.5 phone:py-1 px-1 sm:px-2 font-medium">Vinstri</th>
            <th className="text-center py-1.5 phone:py-1 px-1 sm:px-2 font-medium">Hægri</th>
            <th className="text-center py-1.5 phone:py-1 px-1 sm:px-2 font-medium">Staða</th>
          </tr>
        </thead>
        <tbody>
          {elements.map(({ element, left, right, balanced }) => {
            const status = balanced
              ? `${element} er stillt: ${left} atóm beggja megin`
              : `${element} er óstillt: ${left} vinstra megin, ${right} hægra megin`;
            return (
              <tr
                key={element}
                aria-label={status}
                className={`border-b border-warm-100 transition-colors duration-200 ${
                  highlightUnbalanced && !balanced ? 'bg-red-50' : balanced ? 'bg-green-50' : ''
                }`}
              >
                <td className="py-1.5 phone:py-1 px-1 sm:px-2 font-bold text-warm-800">
                  {element}
                </td>
                <td className="py-1.5 phone:py-1 px-1 sm:px-2 text-center font-mono text-warm-700">
                  {left}
                </td>
                <td className="py-1.5 phone:py-1 px-1 sm:px-2 text-center font-mono text-warm-700">
                  {right}
                </td>
                <td className="py-1.5 phone:py-1 px-1 sm:px-2 text-center" aria-hidden="true">
                  {balanced ? (
                    <span className="whitespace-nowrap text-green-600 font-bold text-base phone:text-sm">
                      ✓ stillt
                    </span>
                  ) : (
                    <span className="whitespace-nowrap text-red-600 font-bold text-base phone:text-sm">
                      ✗ óstillt
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default AtomCounter;
