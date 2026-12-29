import { LineView } from '@shared/components/LineDrawing';
import { choiceTask } from '@shared/components/Sections';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

import type { MoleculeChoice } from '../data/moleculeChoice';

/** A question answered by choosing, with its molecule where it has one. */
export function moleculeChoice(item: MoleculeChoice) {
  if (!item.smiles) return choiceTask(item);
  const mol = parseSmiles(item.smiles);
  return choiceTask(
    item,
    <div className="mt-2">
      <LineView mol={mol} label={nameMolecule(mol).name} dots={false} />
    </div>
  );
}
