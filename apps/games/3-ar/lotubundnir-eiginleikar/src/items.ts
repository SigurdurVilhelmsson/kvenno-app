import type { CustomItem } from '@shared/components';

/**
 * The items of the counted sections are the shared ones (`ItemPractice`). This game adds one kind
 * of its own, points the student sets on the graph.
 */
export { numbersRight, orderRight } from '@shared/components';
export type { ChoiceItem, NumberItem, OrderItem, PracticeItem as Item } from '@shared/components';

/** Where the points stand, by sætistala. */
export type Points = Readonly<Record<number, number>>;

export interface PlotItem extends CustomItem<Points> {
  /** Which method the points are for. */
  line: 'simple' | 'slater';
  /** The elements to place, by sætistala. */
  open: readonly number[];
  /** The elements already on the graph. */
  drawn: readonly number[];
}

export const isPlot = (item: object): item is PlotItem => 'line' in item && 'drawn' in item;
