// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { SpjaldPage } from '../pages/SpjaldPage';

// The picture cards (`myndaspjold-<flokkur>-A1.pdf`) are rendered by the build only once at least
// half of a category's A1 words have an approved picture, so the card page links them by the same
// rule (`sheetHasPictures`) and from the approved pictures alone. The drafts are live here, as on
// the site, so every chosen picture shows on the page: that must not be what the link goes by,
// or it would point at a file the build has not made.
vi.mock('../data/myndir', async () => {
  const { getCategoryById } = await import('../data');
  const words = (id: string) => [
    ...new Set(
      getCategoryById(id)!.guidingQuestions.flatMap(
        (q) => q.answers.find((a) => a.level === 'A1')?.options ?? []
      )
    ),
  ];
  const numbered = (list: string[]) => Object.fromEntries(list.map((w, i) => [w, i + 1]));
  const half = (id: string) => Math.ceil(words(id).length / 2);
  return {
    ARASAAC_CREDIT: 'Myndir: ARASAAC',
    // Dýr has exactly half approved, Matur one fewer than half, Staðir none.
    myndir: {
      dyr: numbered(words('dyr').slice(0, half('dyr'))),
      matur: numbered(words('matur').slice(0, half('matur') - 1)),
    },
    // A picture is chosen for every word of all three.
    myndirDrog: {
      dyr: numbered(words('dyr')),
      matur: numbered(words('matur')),
      stadir: numbered(words('stadir')),
    },
  };
});
vi.mock('@kvenno/shared/components', () => ({
  Container: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const page = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/spjald/:flokkur" element={<SpjaldPage />} />
      </Routes>
    </MemoryRouter>
  );
const link = () => screen.queryByRole('link', { name: 'Myndaspjöld (PDF)' });

describe('the picture cards on the card page', () => {
  it('are linked at A1 once half of the A1 words have an approved picture', () => {
    page('/spjald/dyr');
    expect(link()?.getAttribute('href')).toBe('/spjold/myndaspjold-dyr-A1.pdf');
    expect(link()?.hasAttribute('download')).toBe(true);
  });

  it('are not linked at A2 or B1, where there are none', () => {
    const { unmount } = page('/spjald/dyr?stig=A2');
    expect(link()).toBeNull();
    unmount();
    page('/spjald/dyr?stig=B1');
    expect(link()).toBeNull();
  });

  it('are not linked with fewer approved, though every chosen picture shows on the page', () => {
    const { container, unmount } = page('/spjald/matur');
    expect(link()).toBeNull();
    // The page does show the chosen pictures while the drafts are live, under ?drog or not.
    fireEvent.click(screen.getByRole('tab', { name: 'Spurningaspjald' }));
    expect(container.querySelectorAll('img[src*="/myndir/"]').length).toBeGreaterThan(0);
    expect(link()).toBeNull();
    unmount();
    page('/spjald/matur?drog');
    expect(link()).toBeNull();
    unmount();
    page('/spjald/stadir?drog');
    expect(link()).toBeNull();
  });
});
