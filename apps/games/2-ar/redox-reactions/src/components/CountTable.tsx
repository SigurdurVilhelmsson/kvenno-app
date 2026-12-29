import { countsOf, type Equation } from '../engine/heildarjafna';
import { chargeText } from '../utils/slips';

/**
 * What stands on each side of the arrow: every element, and the charge. A column agrees or it does
 * not, in the order the method takes them. Live on the page to try things on; in the practice it
 * comes with the verdict, since counting is what is practised.
 */
export function CountTable({ equation }: { equation: Equation }) {
  const counts = countsOf(equation);
  const cell = 'px-1 py-1 text-center phone:py-0.5';
  return (
    <table className="w-full table-fixed text-sm text-warm-800">
      <caption className="sr-only">Fjöldi atóma og hleðsla hvorum megin við örina</caption>
      <thead>
        <tr className="border-b border-warm-200 text-warm-600">
          <th scope="col" className="w-[4.5rem] py-1 text-left font-medium">
            <span className="sr-only">Hlið</span>
          </th>
          {counts.map(({ symbol }) => (
            <th key={symbol ?? 'hledsla'} scope="col" className={`${cell} font-bold`}>
              {symbol ?? 'Hleðsla'}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(['left', 'right'] as const).map((side) => (
          <tr key={side}>
            <th scope="row" className="py-1 text-left font-medium text-warm-600 phone:py-0.5">
              {side === 'left' ? 'Vinstri' : 'Hægri'}
            </th>
            {counts.map((count) => (
              <td key={count.symbol ?? 'hledsla'} className={`${cell} tabular-nums`}>
                {count.symbol === null ? chargeText(count[side]) : count[side]}
              </td>
            ))}
          </tr>
        ))}
        <tr className="border-t border-warm-200">
          <th scope="row" className="py-1 text-left font-medium text-warm-600 phone:py-0.5">
            Stemmir?
          </th>
          {counts.map(({ symbol, left, right }) => (
            <td
              key={symbol ?? 'hledsla'}
              className={`${cell} font-bold ${left === right ? 'text-green-700' : 'text-red-700'}`}
            >
              <span aria-hidden="true">{left === right ? '✓' : '✗'}</span>
              <span className="sr-only">{left === right ? 'já' : 'nei'}</span>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
