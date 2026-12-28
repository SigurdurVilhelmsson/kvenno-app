import { useRef } from 'react';

import { useContainerWidth } from '../ResponsiveContainer';

/** Smallest on-screen size, in CSS px, a diagram label may shrink to on a narrow screen. */
const MIN_LABEL_PX = 12;

/**
 * Font size, in viewBox units, for a label whose desktop size is `base` when the diagram is
 * drawn at `scale` (rendered width / viewBox width). At full size with a mouse nothing
 * changes; once the SVG shrinks to fit a phone, or on any touch screen, labels grow in
 * viewBox units so they still render at MIN_LABEL_PX instead of shrinking with the drawing.
 */
export function cellLabelSize(base: number, scale: number, touch = false): number {
  if (!(scale > 0)) return base;
  if (scale >= 1 && !touch) return base;
  return Math.max(base, MIN_LABEL_PX / Math.min(scale, 1));
}

/**
 * The size of every label in a drawing `width` units wide. The SVG shrinks to its container on
 * a phone and its labels must not shrink with it: put `frameRef` on the element around it.
 */
export function useLabelSize(width: number) {
  const frameRef = useRef<HTMLDivElement>(null);
  const drawnWidth = useContainerWidth(frameRef);
  const scale = drawnWidth !== null && drawnWidth < width ? drawnWidth / width : 1;
  const touch =
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
  return { frameRef, fs: (base: number) => cellLabelSize(base, scale, touch) };
}
