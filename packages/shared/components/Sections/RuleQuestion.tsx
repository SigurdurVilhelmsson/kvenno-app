import { type Ref } from 'react';

import { useKept } from '../../hooks/useKept';
import { useArmedSince } from '../../utils';
import { OptionList } from '../Practice';

export interface Rule {
  id: string;
  text: string;
  /** What breaks the rule, or null for the one that holds. */
  reply: string | null;
}

interface RuleQuestionProps {
  boxRef: Ref<HTMLDivElement>;
  question: string;
  rules: readonly Rule[];
  /** The rule has been found, and stays found whatever is pressed after. */
  found: boolean;
  onFound: () => void;
}

/**
 * What a search on a Kanna page leads to: the rules a student may have come to, where each that
 * does not hold is met with something it fails on. Nothing is counted.
 */
export function RuleQuestion({ boxRef, question, rules, found, onFound }: RuleQuestionProps) {
  const [picked, setPicked] = useKept<string | null>('RuleQuestion.picked', null);
  // The page moves as the rule is found, so a second tap of the finger lands on another one.
  const { mark, guard } = useArmedSince();
  const reply = rules.find(({ id }) => id === picked)?.reply;
  return (
    <div ref={boxRef} className="mt-3" data-question>
      <p className="font-bold text-warm-800">{question}</p>
      <OptionList
        className="mt-2 space-y-2"
        label={question}
        options={rules.map(({ id, text }) => ({ id, label: text }))}
        selected={picked}
        onSelect={guard((id: string) => {
          setPicked(id);
          if (found || rules.find((rule) => rule.id === id)?.reply !== null) return;
          mark();
          onFound();
        })}
      />
      <p
        className={found && !reply ? 'sr-only' : 'mt-2 min-h-10 text-sm text-warm-700'}
        aria-live="polite"
        data-reply
      >
        {reply}
      </p>
    </div>
  );
}
