import { NuclideText } from './NuclideText';

/** A formula on a line of its own, on a page that teaches it. */
export function FormulaLine({ children }: { children: string }) {
  return (
    <p className="rounded-lg bg-warm-50 p-2 text-center font-semibold text-warm-800">
      <span className="whitespace-nowrap">
        <NuclideText text={children} />
      </span>
    </p>
  );
}
