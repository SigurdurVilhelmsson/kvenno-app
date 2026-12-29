/**
 * Runs before every unit test file.
 *
 * jsdom has answered `window.matchMedia` since 31.1, for a window of 1024 by 768. Every layout
 * hook (`useIsWide`, `isPhone`, …) reads that as a laptop, while the unit tests were written for
 * one column, which is what a browser without `matchMedia` gets. So it is taken away again here. A
 * test of another layout sets its own `matchMedia`, as it always has.
 */
if (typeof window !== 'undefined') Reflect.deleteProperty(window, 'matchMedia');
