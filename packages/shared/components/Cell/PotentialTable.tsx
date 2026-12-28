import { ELECTRODE_POTENTIALS, type Couple } from '../../data/electrode-potentials';
import { E, volts } from '../../engine/potentials';
import { EquationText } from '../Practice/EquationText';

interface PotentialTableProps {
  /** In the order they stand. The game always lists the highest E° first. */
  rows: readonly Couple[];
  /** Over the two sides of the half-reactions: `Oxari` and `Afoxari`. */
  sides?: boolean;
  caption?: string;
}

/** A part of the book's table of E°, with the two decimals the student works from. */
export function PotentialTable({ rows, sides = false, caption }: PotentialTableProps) {
  return (
    <table className="mx-auto w-full max-w-sm text-sm text-warm-800" data-potentials>
      {caption && <caption className="sr-only">{caption}</caption>}
      <thead>
        <tr className="border-b border-warm-300 text-xs text-warm-600">
          <th scope="col" className="pb-0.5 text-left font-semibold">
            {sides ? 'Oxari + rafeindir → afoxari' : 'Hálfhvarf'}
          </th>
          <th scope="col" className="pb-0.5 text-right font-semibold">
            E°
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((couple) => (
          <tr key={couple} className="border-b border-warm-100">
            <td className="py-1 pr-2 phone:py-0.5">
              <EquationText
                equation={ELECTRODE_POTENTIALS[couple].halfReaction.replace('(aq)', '')}
              />
            </td>
            <td className="whitespace-nowrap py-1 text-right font-semibold phone:py-0.5">
              {volts(E(couple))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
