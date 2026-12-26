// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';

/**
 * Where each phase's finish leads, and what the menu then says about it.
 *
 * Kanna ends on "Áfram" and Skilja on "Byrja", and each opens the phase that
 * follows; both used to drop the student back on the menu instead.
 * `1-ar/reynsluformulur` and `1-ar/utfellingarhvorf` had the same defect and
 * the same fix. Æfa and Beita end in their own result screen, which reports a
 * count as it opens; the menu card then carries the best count. The phase
 * screens are stood in for here, so the test is about where each finish leads,
 * not about playing the phases through.
 */

// Hoisted, because vi.mock factories run before the module body.
const { stub, counted } = vi.hoisted(() => {
  type Props = { onComplete: () => void; onBack: () => void };
  const stub = (heading: string, finish: string) =>
    function Stub({ onComplete, onBack }: Props) {
      return (
        <main>
          <h2>{heading}</h2>
          <button onClick={onComplete}>{finish}</button>
          <button onClick={onBack}>Til baka</button>
        </main>
      );
    };
  type CountedProps = { onComplete: (correct: number, total: number) => void; onBack: () => void };
  // A counted phase: one button per count it could report, out of ten.
  const counted = (heading: string) =>
    function Counted({ onComplete, onBack }: CountedProps) {
      return (
        <main>
          <h2>{heading}</h2>
          {[3, 7].map((n) => (
            <button key={n} onClick={() => onComplete(n, 10)}>
              {heading} {n}
            </button>
          ))}
          <button onClick={onBack}>Til baka</button>
        </main>
      );
    };
  return { stub, counted };
});

vi.mock('../components/KannaScreen', () => ({ KannaScreen: stub('Kanna-skjár', 'Áfram') }));
vi.mock('../components/SkiljaScreen', () => ({ SkiljaScreen: stub('Skilja-skjár', 'Byrja') }));
vi.mock('../components/AefaScreen', () => ({ AefaScreen: counted('Æfa-skjár') }));
vi.mock('../components/BeitaScreen', () => ({ BeitaScreen: counted('Beita-skjár') }));

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

describe('each phase’s finish goes where it says', () => {
  it('Kanna → Skilja → Æfa, each marked done on the menu', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);

    fireEvent.click(ui.getByRole('button', { name: /1\. Kanna/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(ui.getByRole('heading', { name: 'Skilja-skjár' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(ui.getByRole('heading', { name: 'Æfa-skjár' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Til baka' }));
    expect(ui.getAllByText('✓ Lokið')).toHaveLength(2);
    unmount();
  });

  it('Æfa and Beita stay on their result, and the menu carries each count', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);

    fireEvent.click(ui.getByRole('button', { name: /Æfa/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Æfa-skjár 7' }));
    // The count is recorded as the result opens; the phase is still on screen.
    expect(ui.getByRole('heading', { name: 'Æfa-skjár' })).toBeTruthy();
    fireEvent.click(ui.getByRole('button', { name: 'Til baka' }));
    expect(ui.getByText('✓ 7 af 10 rétt')).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: /Beita/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Beita-skjár 3' }));
    fireEvent.click(ui.getByRole('button', { name: 'Til baka' }));
    expect(ui.getByText('✓ 3 af 10 rétt')).toBeTruthy();
    expect(ui.getByText('2 af 4 áföngum lokið')).toBeTruthy();
    unmount();
  });

  it('the menu keeps the best count of a phase', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);

    fireEvent.click(ui.getByRole('button', { name: /Æfa/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Æfa-skjár 7' }));
    // A worse round after a better one does not replace it.
    fireEvent.click(ui.getByRole('button', { name: 'Æfa-skjár 3' }));
    fireEvent.click(ui.getByRole('button', { name: 'Til baka' }));
    expect(ui.getByText('✓ 7 af 10 rétt')).toBeTruthy();
    unmount();
  });

  it('progress saved before the counts were reads as done', () => {
    localStorage.setItem('leysnijafnvaegi-progress', JSON.stringify({ completed: ['aefa'] }));
    const { container, unmount } = render(<App />);
    expect(within(container).getAllByText('✓ Lokið')).toHaveLength(1);
    unmount();
  });
});
