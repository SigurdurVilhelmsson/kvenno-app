/**
 * A written equation that breaks at its arrow, never inside a side, when its column is too
 * narrow for one line: `Mg(s) + 2HCl(aq) →` over `MgCl₂(aq) + H₂(g)`. As running text it
 * breaks at any space, and the last product falls to a line of its own (Siggi, 2026-12-26).
 *
 * Text with no arrow comes back as it is. A side wider than the column still wraps, so
 * nothing runs off a small phone.
 */
export function EquationText({ equation }: { equation: string }) {
  const arrow = equation.search(/[→⇌]/);
  if (arrow < 0) return <>{equation}</>;
  return (
    <>
      <span className="inline-block">{equation.slice(0, arrow + 1).trim()}</span>{' '}
      <span className="inline-block">{equation.slice(arrow + 1).trim()}</span>
    </>
  );
}
