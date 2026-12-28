import { LAST_Z, PERIODIC_TABLE, type TableElement } from '../../data/periodic-table';

/** Where a cell is drawn: 18 columns, seven periods and the two f rows under them. */
export function cellOf(element: TableElement): { row: number; column: number } {
  return element.group === null
    ? { row: element.period + 2, column: element.inBlock + 2 }
    : { row: element.period, column: element.group };
}

const AT = new Map(
  PERIODIC_TABLE.map((element) => {
    const { row, column } = cellOf(element);
    return [`${row}:${column}`, element.z];
  })
);
const LAST_ROW = 9;

export type Direction = 'before' | 'after' | 'up' | 'down';

/**
 * The element one step away, or `null` at the edge. Sideways goes by atomic number, one electron
 * at a time, so a step right from Ba goes down into the f row and one from Yb comes back up to
 * Lu. Up and down keep to the column, over any gap in it.
 */
export function stepFrom(z: number, direction: Direction): number | null {
  if (direction === 'before') return z > 1 ? z - 1 : null;
  if (direction === 'after') return z < LAST_Z ? z + 1 : null;
  const { row, column } = cellOf(PERIODIC_TABLE[z - 1]);
  const by = direction === 'up' ? -1 : 1;
  for (let r = row + by; r >= 1 && r <= LAST_ROW; r += by) {
    const found = AT.get(`${r}:${column}`);
    if (found) return found;
  }
  return null;
}
