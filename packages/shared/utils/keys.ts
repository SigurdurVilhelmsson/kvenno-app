/** What the check needs of a key press: React's event and the browser's own both have it. */
interface KeyPress {
  key: string;
  repeat: boolean;
  isComposing?: boolean;
  nativeEvent?: { isComposing?: boolean };
}

/**
 * One press of Enter, for a handler that acts on it. A key held down repeats, and the repeats
 * would check an item, go on and check the next: after `Reyna aftur` the field has focus and its
 * old answer, so holding Enter a second too long spent the second try. An Enter that ends a word
 * in an input method is not a press either.
 */
export function isEnterPress(event: KeyPress): boolean {
  if (event.key !== 'Enter' || event.repeat) return false;
  return !(event.isComposing || event.nativeEvent?.isComposing);
}
