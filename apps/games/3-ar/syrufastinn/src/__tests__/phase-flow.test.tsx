// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';

/**
 * Kanna ends on "Áfram" and part 1 on "Byrja", and each goes on to the section
 * that follows it; both used to drop the student back on the menu instead.
 * `1-ar/reynsluformulur` and `1-ar/utfellingarhvorf` had the same defect and
 * the same fix. Parts 2 and 3 end in their own result screen, which reports
 * its count as it opens and leaves by its own button. The section screens are
 * stood in for here, so the test is about where each finish leads, not about
 * playing the sections through.
 */

// Hoisted, because vi.mock factories run before the module body.
const { teaching, counted } = vi.hoisted(() => {
  const teaching = (heading: string, finish: string) =>
    function Stub({ onComplete, onBack }: { onComplete: () => void; onBack: () => void }) {
      return (
        <main>
          <h1>{heading}</h1>
          <button onClick={onComplete}>{finish}</button>
          <button onClick={onBack}>Til baka</button>
        </main>
      );
    };
  const counted = (heading: string, correct: number, total: number) =>
    function Stub({
      onComplete,
      onBack,
    }: {
      onComplete: (correct: number, total: number) => void;
      onBack: () => void;
    }) {
      return (
        <main>
          <h1>{heading}</h1>
          <button onClick={() => onComplete(correct, total)}>Sjá niðurstöður</button>
          <button onClick={onBack}>Til baka í valmynd</button>
        </main>
      );
    };
  return { teaching, counted };
});

vi.mock('../components/ExploreScreen', () => ({
  ExploreScreen: teaching('Kanna-skjár', 'Áfram'),
}));
vi.mock('../components/UnderstandScreen', () => ({
  UnderstandScreen: teaching('part 1-skjár', 'Byrja'),
}));
vi.mock('../components/PracticeScreen', () => ({ PracticeScreen: counted('part 2-skjár', 5, 7) }));
vi.mock('../components/ApplyScreen', () => ({ ApplyScreen: counted('part 3-skjár', 10, 10) }));

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

describe('each section ends where its button says', () => {
  it('Kanna → part 1 → part 2, each marked done on the menu', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);

    fireEvent.click(ui.getByRole('button', { name: /Kanna/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(ui.getByRole('heading', { name: 'part 1-skjár' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(ui.getByRole('heading', { name: 'part 2-skjár' })).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(ui.getAllByText('✓ Lokið')).toHaveLength(2);
    unmount();
  });

  it('parts 2 and 3 stay on their result until the student leaves, and the menu has the count', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);

    fireEvent.click(ui.getByRole('button', { name: /2\. pH veikrar sýru/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Sjá niðurstöður' }));
    // Reporting the count does not leave the section.
    expect(ui.getByRole('heading', { name: 'part 2-skjár' })).toBeTruthy();
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(ui.getByText('✓ 5 af 7 rétt')).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: /3\. Ka, Kb og klofnunarhlutfall/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Sjá niðurstöður' }));
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(ui.getByText('✓ 10 af 10 rétt')).toBeTruthy();
    expect(ui.queryByText('✓ Lokið')).toBeNull();
    unmount();
  });
});
