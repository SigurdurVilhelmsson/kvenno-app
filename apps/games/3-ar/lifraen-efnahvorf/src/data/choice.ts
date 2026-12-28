/** A question with one right option among three or four. */
export interface ChoiceItem {
  id: string;
  prompt: string;
  /** A molecule drawn under the prompt. */
  smiles?: string;
  options: readonly { id: string; text: string; why: string; correct?: boolean }[];
  /** Kept in the order written: sizes, and answers that stand on a scale. */
  inOrder?: boolean;
  hint: string;
}
