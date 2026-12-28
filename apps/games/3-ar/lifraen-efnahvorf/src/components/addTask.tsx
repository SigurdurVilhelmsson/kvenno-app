import { Segments } from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

import {
  ADD_HINT,
  addProduct,
  addRight,
  addSlip,
  addWhy,
  cationDegree,
  degreeWord,
  DEGREES,
  hydrogenRight,
  type AddAnswer,
  type AddItem,
} from '../data/alagning';
import { cationOf, hydrogenGoesTo } from '../engine/addition';
import { Cation } from './Cation';
import type { Task } from './Task';
import { Words } from './Words';

const NOTHING: AddAnswer = { hydrogen: null, degree: null };

/** An addition: the carbon that gets the hydrogen, and the degree of the cation that leaves. */
export function addTask(item: AddItem): Task<AddAnswer> {
  const mol = parseSmiles(item.smiles);
  const name = nameMolecule(mol).name;
  const carbons = mol.atoms.map(({ id }) => id);
  return {
    id: item.id,
    question: `${item.adds} bætist við ${name}. Hvaða kolefni fær vetnið?`,
    given: (
      <p className="mt-1 text-sm text-warm-700">
        {item.adds === 'H₂O' ? 'H⁺ er hvati. ' : ''}Merktu kolefnið og veldu gráðu katjónarinnar sem
        verður til.
      </p>
    ),
    hint: ADD_HINT,
    empty: NOTHING,
    control: ({ entry: { hydrogen, degree }, change, answered, out }) =>
      out ? (
        <Outcome item={item} />
      ) : (
        <div>
          <figure data-alkene>
            <LineView
              mol={mol}
              label={name}
              choose={answered ? [] : carbons}
              chosen={hydrogen === null ? [] : [hydrogen]}
              onTap={(id) => change({ hydrogen: id })}
            />
            <figcaption className="text-center text-xs text-warm-600">
              <Words text={name} />
            </figcaption>
          </figure>
          <div className="mt-2">
            {answered ? (
              <p className="text-center text-sm text-warm-700">
                Katjónin: <strong>{degreeWord(degree!)}</strong>
              </p>
            ) : (
              <Segments
                label="Katjónin"
                options={DEGREES.map((each) => ({ value: each, text: degreeWord(each) }))}
                value={degree}
                onChoose={(next) => change({ degree: next })}
              />
            )}
          </div>
        </div>
      ),
    ready: ({ hydrogen, degree }) => hydrogen !== null && degree !== null,
    right: (entry) => addRight(item, entry),
    slip: (entry) => addSlip(item, entry),
    answer: `katjónin er ${degreeWord(cationDegree(item))}.`,
    why: addWhy(item),
    onRetry: (entry) => (hydrogenRight(item, entry) ? { degree: null } : { hydrogen: null }),
  };
}

/** The two steps as drawings: the cation, then what it becomes. */
function Outcome({ item }: { item: AddItem }) {
  const mol = parseSmiles(item.smiles);
  const { mol: skeleton, plus } = cationOf(mol, hydrogenGoesTo(mol)[0]);
  const product = addProduct(item);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1" data-product>
      <figure>
        <Cation compact mol={skeleton} plus={plus} label="Katjónin sem verður til" />
        <figcaption className="text-center text-xs text-warm-600">
          {degreeWord(cationDegree(item))} katjón
        </figcaption>
      </figure>
      <span aria-hidden="true" className="text-lg font-bold text-warm-700">
        →
      </span>
      <figure>
        <LineView compact mol={product.mol} label={product.name} dots={false} />
        <figcaption className="text-center text-xs font-semibold text-warm-800">
          <Words text={product.name} />
        </figcaption>
      </figure>
    </div>
  );
}
