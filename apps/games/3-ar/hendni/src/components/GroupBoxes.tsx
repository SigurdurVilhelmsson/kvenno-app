import type { CarbonGroup } from '@shared/engine/chirality';

/**
 * The four groups on a carbon, one box each. Until they may be shown each says `?`, so the boxes
 * keep their place. Groups that are the same have the same grey box.
 */
export function GroupBoxes({ groups }: { groups: readonly CarbonGroup[] | null }) {
  const boxes = groups
    ? [...groups].sort((a, b) => a.kind - b.kind)
    : Array.from({ length: 4 }, () => null);
  const alike = (kind: number) => groups!.filter((group) => group.kind === kind).length > 1;
  return (
    <ul
      className="mx-auto mt-2 grid max-w-sm grid-cols-2 gap-1.5"
      aria-label="Hóparnir fjórir"
      data-groups
    >
      {boxes.map((group, index) => (
        <li
          key={index}
          data-group={group?.text}
          className={`flex min-h-9 items-center justify-center rounded-lg border-2 px-1 text-center font-bold ${
            group && group.text.length > 14 ? 'text-xs' : 'text-sm'
          } ${
            group === null
              ? 'border-dashed border-warm-300 bg-white text-warm-500'
              : alike(group.kind)
                ? 'border-warm-400 bg-warm-200 text-warm-900'
                : 'border-teal-600 bg-white text-warm-900'
          }`}
        >
          {group === null ? (
            '?'
          ) : (
            <span>
              {group.text}
              {alike(group.kind) && <span className="ml-1.5 text-xs font-semibold">eins</span>}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
