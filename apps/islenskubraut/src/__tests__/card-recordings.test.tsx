// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { SpjaldPage } from '../pages/SpjaldPage';

// The card page with the drafts no longer live (`DROG_BIRT` off): only a recording a teacher has
// approved plays for a student. Until 2026-12-24 the page handed its recordings `marks`, which is
// true on every page once the switch is off, so every recording played, one heard as wrong
// included. `Hlusta.test.tsx` holds the button alone; this holds the page that decides for it.
vi.mock('../birting', () => ({ DROG_BIRT: false }));

// Three words on the first tab of Dýr: one approved, one not yet heard, one heard as wrong.
vi.mock('../data/hljod', () => ({
  HLJOD_VOICE: 'Rödd C, CC BY 4.0',
  hljod: {
    gæludýr: { file: 'a.mp3', approved: true },
    'villt dýr': { file: 'b.mp3', approved: false },
    fugl: { file: 'c.mp3', approved: false, rejected: true },
  },
}));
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

const buttons = () =>
  screen.queryAllByRole('button', { name: /^Hlusta: / }).map((b) => b.getAttribute('aria-label'));

describe('recordings on the card page, drafts not live', () => {
  it('plays only what a teacher has approved', () => {
    page('/spjald/dyr');
    expect(buttons()).toEqual(['Hlusta: gæludýr']);
  });

  it('plays every recording for a reviewer, under ?drog', () => {
    page('/spjald/dyr?drog');
    expect(buttons()).toEqual(['Hlusta: gæludýr', 'Hlusta: villt dýr', 'Hlusta: fugl']);
  });
});
