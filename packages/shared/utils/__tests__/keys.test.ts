import { describe, expect, it } from 'vitest';

import { isEnterPress } from '../keys';

describe('isEnterPress', () => {
  it('takes a fresh press of Enter and no other key', () => {
    expect(isEnterPress({ key: 'Enter', repeat: false })).toBe(true);
    expect(isEnterPress({ key: ' ', repeat: false })).toBe(false);
    expect(isEnterPress({ key: 'Tab', repeat: false })).toBe(false);
  });

  it('is false for the repeats of a key held down', () => {
    expect(isEnterPress({ key: 'Enter', repeat: true })).toBe(false);
  });

  it('is false for the Enter that ends a word in an input method', () => {
    expect(isEnterPress({ key: 'Enter', repeat: false, isComposing: true })).toBe(false);
    expect(isEnterPress({ key: 'Enter', repeat: false, nativeEvent: { isComposing: true } })).toBe(
      false
    );
  });

  it("reads the browser's own event as it reads React's", () => {
    expect(isEnterPress(new KeyboardEvent('keydown', { key: 'Enter' }))).toBe(true);
    expect(isEnterPress(new KeyboardEvent('keydown', { key: 'Enter', repeat: true }))).toBe(false);
  });
});
