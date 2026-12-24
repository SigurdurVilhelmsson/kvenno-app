// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { firstLevel, YfirferdHljod } from '../pages/YfirferdHljod';
import { forgetHeard } from '../yfirferd/heard';

// The teachers read A1 first, starting with what a student uses with no teacher beside them
// (Siggi's ruling, 2026-12-24, REVIEW-QUEUE C57). So the listening page can list one level alone:
// the recordings a student first meets at it.
const birt = vi.hoisted(() => ({ on: true }));
vi.mock('../birting', () => ({
  get DROG_BIRT() {
    return birt.on;
  },
}));
vi.mock('@kvenno/shared/components', () => ({
  Container: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../data', () => ({
  categories: [
    {
      id: 'dyr',
      name: 'Dýr',
      icon: '',
      subCategories: [
        { name: 'Tegundir', options: ['hestur', 'refur'], startsAt: { refur: 'A2' } },
      ],
    },
    { id: 'matur', name: 'Matur', icon: '', subCategories: [] },
  ],
}));
const place = vi.hoisted(() => (category: string, level: string | null, where: string) => ({
  category,
  level,
  where,
}));
vi.mock('../data/hlustun', () => ({
  hlustun: [
    // On the vocabulary page from A1, and a chip at A2: first met at A1.
    {
      text: 'hestur',
      file: 'a.mp3',
      v: 'va',
      approved: false,
      places: [place('dyr', null, 'Tegundir'), place('dyr', 'A2', 'Hvað er þetta?')],
    },
    // On the vocabulary page from A2 only.
    {
      text: 'refur',
      file: 'b.mp3',
      v: 'vb',
      approved: false,
      places: [place('dyr', null, 'Tegundir')],
    },
    // At A1 on Dýr and not before A2 on Matur.
    {
      text: 'stórt',
      file: 'c.mp3',
      v: 'vc',
      approved: false,
      places: [place('dyr', 'A1', 'Hvernig lítur það út?'), place('matur', 'A2', 'Hvernig?')],
    },
    {
      text: 'Ég held að ___.',
      file: 'd.mp3',
      v: 'vd',
      approved: false,
      places: [place('matur', 'B1', 'rammi')],
    },
  ],
}));
vi.mock('../data/hljod', () => ({
  HLJOD_VOICE: 'Rödd C',
  hljod: {
    hestur: { file: 'a.mp3', approved: false, v: 'va' },
    refur: { file: 'b.mp3', approved: false, v: 'vb' },
    stórt: { file: 'c.mp3', approved: false, v: 'vc' },
    'Ég held að ___.': { file: 'd.mp3', approved: false, v: 'vd' },
  },
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/yfirferd/hljod" element={<YfirferdHljod />} />
      </Routes>
    </MemoryRouter>
  );

const rows = () =>
  within(screen.getByRole('list', { name: 'Upptökur' }))
    .queryAllByRole('listitem')
    .map((li) => li.querySelector('span[lang="is"]')!.textContent);

afterEach(() => {
  window.localStorage.clear();
  forgetHeard();
  birt.on = true;
});

describe('the listening page, one level at a time', () => {
  it('lists the recordings a student first meets at the level chosen', () => {
    renderAt('/yfirferd/hljod?stig=A1');
    expect(rows()).toEqual(['hestur', 'stórt']);
    expect(screen.getByText(/Þú hefur metið 0 af 2\. Sýndar: 2\./)).toBeDefined();
    // A word that joins the vocabulary page at A2 is new there, and what A1 held is not repeated.
    fireEvent.change(screen.getByLabelText('Stig'), { target: { value: 'A2' } });
    expect(rows()).toEqual(['refur']);
    fireEvent.change(screen.getByLabelText('Stig'), { target: { value: 'B1' } });
    expect(rows()).toEqual(['Ég held að ___.']);
    fireEvent.change(screen.getByLabelText('Stig'), { target: { value: '' } });
    expect(rows()).toHaveLength(4);
  });

  it('counts the level on the card being reviewed, when one is chosen', () => {
    renderAt('/yfirferd/hljod?flokkur=matur&stig=A2');
    // `stórt` is an A1 word on Dýr, and on Matur a student meets it at A2.
    expect(rows()).toEqual(['stórt']);
    expect(screen.getByText(/Þú hefur metið 0 af 1\. Sýndar: 1\./)).toBeDefined();
    fireEvent.change(screen.getByLabelText('Stig'), { target: { value: 'A1' } });
    expect(rows()).toEqual([]);
  });

  it('reads any other level in the address as none', () => {
    renderAt('/yfirferd/hljod?stig=C2');
    expect(rows()).toHaveLength(4);
    expect((screen.getByLabelText('Stig') as HTMLSelectElement).value).toBe('');
  });

  it('gives a text with no place on the card A1, since the card filter leaves it out anyway', () => {
    expect(firstLevel({ text: 'x', file: '', v: '', approved: false, places: [] }, 'dyr')).toBe(
      'A1'
    );
  });

  it('says that the recordings play on the cards while the review runs', () => {
    renderAt('/yfirferd/hljod');
    expect(
      screen.getByText(/Á meðan yfirferðin stendur yfir heyrast þær allar á spjöldunum/)
    ).toBeDefined();
    expect(screen.queryByText(/fyrr en búið er að samþykkja hana/)).toBeNull();
  });

  it('says that none plays before it is approved, once the drafts are not live', () => {
    birt.on = false;
    renderAt('/yfirferd/hljod');
    expect(screen.getByText(/Engin þeirra heyrist á spjöldunum fyrr en búið er að/)).toBeDefined();
    expect(screen.queryByText(/Á meðan yfirferðin stendur yfir/)).toBeNull();
  });
});
