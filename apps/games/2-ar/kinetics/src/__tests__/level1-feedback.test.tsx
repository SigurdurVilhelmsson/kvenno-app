// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { clickOption } from './playthrough';
import { Level1 } from '../components/Level1';
import { challenges } from '../data/level1-questions';

// The row after a check ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

/**
 * Level 1 built its FeedbackPanel explanation as `${explanation}\n\n**Hugtak:** ${concept}`.
 * The panel renders plain text, so every answer showed literal asterisks and the paragraph
 * break collapsed: "Þú margfaldaðir í stað þess að deila **Hugtak:** Hvarfhraði mælist…".
 *
 * The concept states the rule behind the item, so since 2026-12-22 it waits for the last
 * verdict: a first wrong try shows only what is wrong with the option chosen.
 */
describe('Level 1 feedback', () => {
  it('shows the concept under its own "Hugtak:" heading, with no markdown', () => {
    const { container, unmount } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    const wrong = challenges[0].options!.find((o) => !o.correct)!;

    clickOption(container, wrong.text);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.textContent).toContain(wrong.explanation);
    expect(ui.queryByText('Hugtak:')).toBeNull();

    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    clickOption(container, wrong.text);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));

    const text = container.textContent ?? '';
    expect(text).not.toContain('**');
    const heading = ui.getByText('Hugtak:');
    expect(heading.parentElement!.textContent).toContain(challenges[0].conceptExplanation);
    unmount();
  });
});
