import type { OrderItem } from '../items';

/** The first two neighbours that stand the wrong way round. */
export function firstSwap(picked: readonly string[], order: readonly string[]): [string, string] {
  for (let i = 0; i + 1 < picked.length; i++) {
    if (order.indexOf(picked[i]) > order.indexOf(picked[i + 1])) return [picked[i], picked[i + 1]];
  }
  return [picked[0], picked[1]];
}

const reversed = (picked: readonly string[], order: readonly string[]) =>
  picked.every((thing, i) => thing === order[order.length - 1 - i]);

type OrderSpec = Omit<OrderItem, 'kind' | 'slip'> & {
  /** What to compare the two by, after `Berðu saman X og Y.` */
  compare: string;
  /** `first` as the subject of `á að vera fyrst`, where that is another form: `sú minnsta`. */
  firstSubject?: string;
};

/**
 * An order to build. A first wrong one is told the first two neighbours that stand the wrong way
 * round and what to compare them by, never the order.
 */
export function orderItem({ compare, firstSubject, ...item }: OrderSpec): OrderItem {
  return {
    ...item,
    kind: 'order',
    slip: (picked) => {
      if (reversed(picked, item.order)) {
        return `Röðin er öfug: ${firstSubject ?? item.first} á að vera fyrst. ${compare}`;
      }
      const [a, b] = firstSwap(picked, item.order);
      return `Berðu saman ${a} og ${b}. ${compare}`;
    },
  };
}
