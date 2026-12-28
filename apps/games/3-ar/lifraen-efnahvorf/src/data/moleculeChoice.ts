import type { ChoiceItem } from '@shared/components/Sections';

/** A question with a molecule drawn under it. */
export interface MoleculeChoice extends ChoiceItem {
  smiles?: string;
}
