// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fixed, share } from '../../utils/labRun';
import { Segments } from '../Practice';
import { anyTask, CountedSection, numberTask, OneTask } from '../Sections';

const raw = 0.2033;
const printed = fixed(raw, 3);
const TASK = anyTask(
  numberTask({
    id: 'mol',
    prompt: 'Hve mörg mól eru það?',
    label: 'Mól',
    unit: 'mól',
    hint: 'Mól eru massi deilt með mólmassa.',
    target: {
      raw,
      printed,
      accepts: share(raw, printed, 0.01),
      coarse: 'Of mikið námundað.',
      slips: [{ value: raw * 3, text: 'Þrefalt of mikið.' }],
      general: 'Deildu massanum með mólmassanum.',
    },
    why: 'Svona er það reiknað.',
  })
);

let now = 0;
const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Mól' });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const press = (name: string) => {
  now += 1000;
  fireEvent.click(screen.getByRole('button', { name }));
};
const enter = () => {
  now += 1000;
  fireEvent.keyDown(field(), { key: 'Enter' });
};
const asked = () => document.querySelector('[data-entry-alert]')?.textContent ?? null;

describe('a question answered with a number', () => {
  beforeEach(() => {
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    render(
      <CountedSection title="Hluti" total={1} onBack={() => {}} onComplete={() => {}}>
        {(run) => <OneTask run={run} task={TASK} />}
      </CountedSection>
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it.each([
    ['is no number', 'margt'],
    ['is rounded too far to mark', '0,2'],
  ])('asks again for an entry that %s, and spends no try', (_, entry) => {
    type(entry);
    press('Athuga');
    expect(asked()).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();

    type('0,61');
    expect(asked()).toBeNull();
    press('Athuga');
    // A first try is still there to spend: the slip is named and the answer is not.
    expect(screen.getByText('Þrefalt of mikið.')).toBeTruthy();
    expect(screen.queryByText(/0,203/)).toBeNull();
    press('Reyna aftur');
    type('0,203');
    press('Athuga');
    press('Sjá niðurstöður');
    expect(screen.getByText('1 af 1 rétt')).toBeTruthy();
  });

  it('is checked with Enter, and not while the field is empty', () => {
    enter();
    expect(asked()).toBeNull();
    type('0,203');
    enter();
    expect(screen.getByRole('button', { name: 'Sjá niðurstöður' })).toBeTruthy();
  });

  it('prints the answer after a second wrong try', () => {
    type('5');
    press('Athuga');
    press('Reyna aftur');
    type('7');
    press('Athuga');
    expect(screen.getAllByText(/0,203 mól/).length).toBeGreaterThan(0);
  });
});

describe('a row of settings', () => {
  afterEach(cleanup);

  it('keeps a value that cannot be set now in its place, and does not take it', () => {
    const chosen = vi.fn();
    render(
      <Segments
        label="Tvítengi"
        options={[
          { value: 0, text: '0' },
          { value: 1, text: '1', disabled: true },
        ]}
        value={0}
        onChoose={chosen}
      />
    );
    const [first, second] = screen.getAllByRole<HTMLButtonElement>('button');
    expect([first.disabled, second.disabled]).toEqual([false, true]);
    fireEvent.click(second);
    expect(chosen).not.toHaveBeenCalled();
    fireEvent.click(first);
    expect(chosen).toHaveBeenCalledWith(0);
  });
});
