// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { nameField, setup, t, toNameStep, typeName, verdict, verdictText } from './play';
import { Level2 } from '../components/Level2';

setup();

/**
 * A blank answer is not an answer. `Athuga` is disabled while the field holds
 * only whitespace, but Enter once checked the answer untrimmed, so a student
 * who typed a space and pressed Enter was marked wrong on an answer they never
 * gave.
 */

function reachAnswerStep() {
  render(<Level2 t={t} onComplete={vi.fn()} onBack={vi.fn()} />);
  toNameStep();
}

const enter = () => fireEvent.keyDown(nameField(), { key: 'Enter', code: 'Enter', charCode: 13 });

describe('Stig 2 with a blank answer', () => {
  it('Enter on whitespace does not check', () => {
    reachAnswerStep();
    typeName('   ');
    enter();
    expect(verdict()).toBeNull();
  });

  it('Enter on a real answer still checks', () => {
    reachAnswerStep();
    typeName('Kalíumbrómíð');
    enter();
    expect(verdictText()).toContain('Rétt!');
  });

  it('Enter while an input method is composing does not check', () => {
    reachAnswerStep();
    typeName('Kalíumbrómíð');
    fireEvent.keyDown(nameField(), { key: 'Enter', isComposing: true });
    expect(verdict()).toBeNull();
  });
});
