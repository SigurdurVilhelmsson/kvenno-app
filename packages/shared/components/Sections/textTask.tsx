import { useId, type ReactNode } from 'react';

import type { ControlProps, Task } from './Task';

interface Typed {
  typed: string;
}
const NOTHING: Typed = { typed: '' };

/** A question answered with a word or a name. */
export interface TextItem {
  id: string;
  prompt: string;
  /** What the field is called. */
  label: string;
  /** The language of the answer where it is not Icelandic, for screen readers and spell checking. */
  lang?: string;
  /** The answer as it is printed. */
  answer: string;
  right: (typed: string) => boolean;
  /** What is wrong with this entry. Never the answer. */
  slip: (typed: string) => string;
  hint: string;
  why: string;
}

/** A question answered by writing a name, as on paper. What counts as right is the item's own. */
export const textTask = (item: TextItem, given?: ReactNode): Task<Typed> => ({
  id: item.id,
  question: item.prompt,
  given,
  hint: item.hint,
  empty: NOTHING,
  control: (props) => <TextField item={item} {...props} />,
  ready: ({ typed }) => typed.trim() !== '',
  right: ({ typed }) => item.right(typed),
  slip: ({ typed }) => item.slip(typed),
  answer: item.answer,
  why: item.why,
});

function TextField({
  item,
  entry,
  change,
  answered,
  enter,
}: { item: TextItem } & ControlProps<Typed>) {
  const id = useId();
  return (
    <div className="mx-auto max-w-md" data-text-field>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-warm-700">
        {item.label}
      </label>
      <input
        id={id}
        type="text"
        lang={item.lang}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={entry.typed}
        disabled={answered}
        onChange={({ target }) => change({ typed: target.value })}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          // A key held down repeats: it would check, then go on.
          if (!event.repeat) enter();
        }}
        className="w-full rounded-lg border-2 border-warm-300 bg-white px-3 py-2 text-base text-warm-900 focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100 disabled:text-warm-700"
      />
    </div>
  );
}
