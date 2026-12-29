import { mirrored, type Groups } from '../engine/tetra';
import { TetraView } from './TetraView';

const FITS: Groups = ['H', 'Cl', 'Br', 'F'];
/** The hollows of the receptor, in the colours of the balls that belong in them. */
const HOLLOWS: readonly { x: number; r: number; color: string }[] = [
  { x: 28, r: 19, color: '#86dfa8' },
  { x: 75, r: 17, color: '#cdeb8f' },
  { x: 122, r: 20, color: '#d99a9a' },
];

/** A molecule and its mirror image over the same receptor: the balls of one lie in its hollows. */
export function DrugPicture() {
  const side = (groups: Groups, caption: string, words: string) => (
    <figure className="min-w-0">
      <TetraView groups={groups} label={words} />
      <svg
        viewBox="0 0 150 34"
        width={150}
        height={34}
        aria-hidden="true"
        className="mx-auto -mt-1 block"
      >
        <path d="M2 4 H148 V26 Q148 32 142 32 H8 Q2 32 2 26 Z" fill="#e7e0d6" stroke="#a89f91" />
        {HOLLOWS.map(({ x, r, color }) => (
          <ellipse key={x} cx={x} cy={6} rx={r} ry={8} fill={color} stroke="#8d8577" />
        ))}
      </svg>
      <figcaption className="text-center text-xs font-semibold text-warm-700">{caption}</figcaption>
    </figure>
  );
  return (
    <div className="mx-auto max-w-md" data-receptor>
      <div className="grid grid-cols-2 gap-x-2">
        {side(
          FITS,
          'Passar í viðtakann',
          'Handhverfa sem passar í viðtaka: hver kúla fer í dæld í sama lit.'
        )}
        {side(
          mirrored(FITS),
          'Passar ekki',
          'Hin handhverfan passar ekki: tvær kúlur eru yfir dæld í öðrum lit.'
        )}
      </div>
      <p className="mt-1 text-center text-xs text-warm-600">
        Kúlurnar standa fyrir hópana fjóra á hendnimiðjunni.
      </p>
    </div>
  );
}
