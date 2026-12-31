import { useState, type ReactNode } from 'react';

import { KIND_LABELS, type Answer, type Check } from '../names';
import { PRIMARY, SECONDARY } from '../styles';

const ANSWERS: { id: Answer; label: string }[] = [
  { id: 'hide', label: 'Fela' },
  { id: 'fine', label: 'Má standa' },
];

/**
 * What the server noticed before it sent the report on: things that may point to a person, each
 * hidden unless the reader says it may stand, and names it was given that are not in the report.
 */
export function NamesCheck({
  check,
  heading,
  onGoOn,
  onBack,
}: {
  check: Check;
  heading: ReactNode;
  onGoOn: (answers: Answer[]) => void;
  onBack: () => void;
}) {
  const [answers, setAnswers] = useState<Answer[]>(() => check.found.map(() => 'hide'));

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        onGoOn(answers);
      }}
    >
      {heading}
      <p className="text-warm-700">Gervigreindin hefur ekki fengið skýrsluna enn.</p>

      {check.found.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-heading text-lg font-bold text-warm-900">Getur þetta bent á fólk?</h3>
          <p className="text-warm-700">
            Láttu fela allt sem segir hver einhver er. Heiti á efnum, tækjum og fræðimönnum mega
            standa.
          </p>
          {check.found.map((one, index) => (
            <fieldset
              key={`${one.text}-${index}`}
              className="rounded-lg border border-warm-200 p-3"
            >
              <legend className="px-1 font-semibold text-warm-900">
                {KIND_LABELS[one.kind]}: {one.text}
              </legend>
              <p className="text-sm break-words text-warm-600">„{one.around}“</p>
              <div className="mt-1 flex flex-wrap gap-x-6">
                {ANSWERS.map((answer) => (
                  <label
                    key={answer.id}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-warm-900"
                  >
                    <input
                      type="radio"
                      name={`fundid-${index}`}
                      value={answer.id}
                      className="h-4 w-4 accent-kvenno-orange"
                      checked={answers[index] === answer.id}
                      onChange={() =>
                        setAnswers((all) => all.map((old, at) => (at === index ? answer.id : old)))
                      }
                    />
                    {answer.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </section>
      )}

      {check.absent.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-heading text-lg font-bold text-warm-900">
            Nöfn sem fundust ekki í skýrslunni
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-warm-900">
            {check.absent.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <p className="text-warm-700">
            Ef nafn er rangt skrifað skaltu breyta því. Ef það á ekki að vera í skýrslunni máttu
            halda áfram.
          </p>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className={PRIMARY}>
          Halda áfram
        </button>
        <button type="button" className={SECONDARY} onClick={onBack}>
          Breyta nöfnunum
        </button>
      </div>
    </form>
  );
}
