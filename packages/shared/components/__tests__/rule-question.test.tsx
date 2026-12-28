// @vitest-environment jsdom
import { useState } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RuleQuestion, type Rule } from '../Sections';

const RULES: Rule[] = [
  { id: 'rett', text: 'Reglan sem stenst', reply: null },
  { id: 'rangt', text: 'Reglan sem bregst', reply: 'Hér bregst hún.' },
];

function Page() {
  const [found, setFound] = useState(false);
  return (
    <>
      <RuleQuestion
        boxRef={null}
        question="Hvaða regla stenst?"
        rules={RULES}
        found={found}
        onFound={() => setFound(true)}
      />
      {found && <p>Fundið</p>}
    </>
  );
}

let now = 0;
const press = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const chosen = () =>
  screen.getAllByRole('radio').find((each) => each.getAttribute('aria-checked') === 'true')
    ?.textContent;

describe('a rule question', () => {
  beforeEach(() => {
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    render(<Page />);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('meets a rule that fails with its reply, and takes another at once', () => {
    press(RULES[1].text);
    expect(screen.getByText(RULES[1].reply!)).toBeTruthy();
    expect(screen.queryByText('Fundið')).toBeNull();
    press(RULES[0].text);
    expect(screen.getByText('Fundið')).toBeTruthy();
  });

  it('drops the second tap of a double tap, which lands on another rule', () => {
    press(RULES[0].text);
    now += 150;
    press(RULES[1].text);
    expect(chosen()).toBe(RULES[0].text);
    expect(screen.queryByText(RULES[1].reply!)).toBeNull();
  });

  it('stays found when another rule is looked at afterwards', () => {
    press(RULES[0].text);
    now += 1000;
    press(RULES[1].text);
    expect(screen.getByText(RULES[1].reply!)).toBeTruthy();
    expect(screen.getByText('Fundið')).toBeTruthy();
  });
});
