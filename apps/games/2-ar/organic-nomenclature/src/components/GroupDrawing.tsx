/**
 * A small molecule written out with its bonds, for Stig 3's cards. A formula on one line
 * (`CH₃CHO`) hides the very thing the card is about: which atoms hang together, and that
 * the oxygen of `–CHO` is on a double bond. Here the same molecule is drawn atom group by
 * atom group, its functional group in the teal of the name ending beside it.
 */

export interface DrawnPart {
  /** What stands in the row: `CH₃`, `C`, `OH`. */
  text: string;
  /** Part of the functional group. */
  group?: true;
  /** A carbon with an oxygen on a double bond over it. */
  oxygen?: true;
}

const COLOUR = { group: 'text-teal-700', rest: 'text-warm-700' } as const;

export function GroupDrawing({ parts, label }: { parts: readonly DrawnPart[]; label: string }) {
  const tall = parts.some((part) => part.oxygen);
  return (
    <div
      role="img"
      aria-label={label}
      data-group-drawing
      className={`flex items-center justify-center text-lg font-bold leading-none ${
        tall ? 'pt-11' : ''
      }`}
    >
      {parts.map((part, i) => {
        const colour = part.group ? COLOUR.group : COLOUR.rest;
        // The bond to the group belongs to neither side: it is drawn grey.
        const bond = part.group && parts[i - 1]?.group ? 'bg-teal-700' : 'bg-warm-500';
        return (
          <span key={i} className="flex items-center">
            {i > 0 && <span className={`mx-1 h-0.5 w-4 ${bond}`} />}
            <span className={`relative ${colour}`}>
              {part.text}
              {part.oxygen && (
                <span className="absolute bottom-full left-1/2 mb-0.5 flex -translate-x-1/2 flex-col items-center">
                  <span>O</span>
                  <span className="mt-0.5 flex gap-1">
                    <span className="h-4 w-0.5 bg-teal-700" />
                    <span className="h-4 w-0.5 bg-teal-700" />
                  </span>
                </span>
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}
