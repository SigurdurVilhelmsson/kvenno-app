import { Unbroken } from '@shared/components';

/** A worked example beside the words that explain it, one line at a time. */
export function StepsList({
  heading,
  steps,
}: {
  heading: string;
  steps: readonly { name: string; working: string }[];
}) {
  return (
    <div className="rounded-lg bg-warm-50 p-3">
      <h3 className="font-semibold text-warm-800">
        <Unbroken text={heading} />
      </h3>
      <ol className="mt-2 space-y-1.5 text-sm text-warm-700">
        {steps.map(({ name, working }) => (
          <li key={name} className="rounded-lg bg-white px-3 py-2 phone:px-2 phone:py-1.5">
            <span className="block text-xs text-warm-600">{name}</span>
            <span className="font-semibold text-warm-900">
              <Unbroken text={working} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
