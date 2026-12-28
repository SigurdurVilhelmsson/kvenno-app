import type { OrderItem } from '../items';

/**
 * An order of size, built by pressing things from the smallest up. Each press gives the thing
 * the next number and a second press takes it out again, so nothing has to be dragged.
 */
export function OrderPick({
  item,
  order,
  onChange,
  disabled,
}: {
  item: OrderItem;
  order: readonly string[];
  onChange: (order: string[]) => void;
  disabled: boolean;
}) {
  return (
    <div>
      <p id={`${item.id}-hvernig`} className="mb-2 text-sm text-warm-700">
        Ýttu fyrst á það sem er <strong>{item.first}</strong> og síðast á það sem er{' '}
        <strong>{item.last}</strong>.
      </p>
      <div role="group" aria-labelledby={`${item.id}-hvernig`} className="grid grid-cols-4 gap-2">
        {item.things.map((thing) => {
          const place = order.indexOf(thing);
          const placed = place >= 0;
          return (
            <button
              key={thing}
              type="button"
              aria-pressed={placed}
              aria-label={placed ? `${thing}, númer ${place + 1}` : thing}
              disabled={disabled}
              onClick={() =>
                onChange(placed ? order.filter((other) => other !== thing) : [...order, thing])
              }
              className={`flex min-h-16 flex-col items-center justify-center rounded-lg border-2 text-lg font-bold transition-colors disabled:cursor-not-allowed phone:min-h-14 ${
                placed
                  ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                  : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400 disabled:opacity-60'
              }`}
            >
              {thing}
              <span aria-hidden="true" className="text-sm font-semibold text-warm-600">
                {placed ? `${place + 1}.` : '–'}
              </span>
            </button>
          );
        })}
      </div>
      <p
        className="mt-2 min-h-6 text-center text-sm font-semibold text-warm-800"
        aria-live="polite"
      >
        {order.join(' < ')}
      </p>
    </div>
  );
}
