// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

import { App } from '../App';
import { PAGES } from '../components/Sheet';
import { categories, getCategoryById } from '../data';
import { ARASAAC_CREDIT } from '../data/myndir';
import { Home } from '../pages/Home';

// The site shows drafts to everyone while `DROG_BIRT` is on (src/birting.ts); these tests hold
// what it does once the switch is off again. `drog-live.test.tsx` holds the live behaviour.
vi.mock('../birting', () => ({ DROG_BIRT: false }));

// The page's frame is mocked; the rest (the tiles' light colours) is the real thing.
vi.mock('@kvenno/shared/components', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Header: ({ title, activeTrack }: { title?: string; activeTrack?: string }) => (
    <header data-testid="header">
      <a href="/">{title || 'Námsvefur Kvennó'}</a>
      {activeTrack && <span data-testid="active-track">{activeTrack}</span>}
      <nav>
        <a href="/islenskubraut/">Allir flokkar</a>
      </nav>
    </header>
  ),
  Footer: ({ department, subtitle }: { department?: string; subtitle?: string }) => (
    <footer data-testid="footer">
      <p>
        {department ? `${department} — Kvennaskólinn í Reykjavík` : 'Kvennaskólinn í Reykjavík'}
      </p>
      {subtitle && <p>{subtitle}</p>}
    </footer>
  ),
  Container: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div data-testid="container" className={className}>
      {children}
    </div>
  ),
  BottomNav: () => <nav data-testid="bottom-nav" />,
}));

// Mock the DownloadButton to avoid fetch calls in tests
vi.mock('../components/DownloadButton', () => ({
  DownloadButton: ({ categoryId, level }: { categoryId: string; level: string }) => (
    <button data-testid="download-button">
      Hlaða niður PDF ({categoryId}, {level})
    </button>
  ),
  GameButton: () => <button>Hvað er þetta? (PDF)</button>,
  TextiButton: () => <button>Frá tali til texta (PDF)</button>,
  EggetButton: () => <button>Ég get… (PDF)</button>,
  PictureCardsButton: () => <button>Myndaspjöld (PDF)</button>,
  WordListButton: ({ categoryId, level }: { categoryId: string; level: string }) => (
    <button data-testid="word-list-button">
      Orðalisti ({categoryId}, {level})
    </button>
  ),
}));

/**
 * Helper to render a component inside MemoryRouter at a given path.
 */
function renderWithRouter(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

// ---------------------------------------------------------------------------
// Home page tests
// ---------------------------------------------------------------------------
describe('Islenskubraut Home page', () => {
  // The six published categories; Skólinn is a draft (REVIEW-QUEUE C19) and stays off the grid.
  const published = categories.filter((c) => !c.draft);

  it('renders the 6 published category cards, and no draft', () => {
    renderWithRouter(<Home />);

    expect(published).toHaveLength(6);
    for (const category of published) {
      expect(screen.getByText(category.name)).toBeDefined();
    }
    expect(screen.queryByText('Skólinn')).toBeNull();
  });

  it('shows the draft categories too under ?drog', () => {
    renderWithRouter(<Home />, ['/?drog']);

    for (const category of categories) {
      expect(screen.getByText(category.name)).toBeDefined();
    }
  });

  it('says on each card what it covers', () => {
    renderWithRouter(<Home />);

    expect(screen.getByRole('link', { name: /Dýr.*Gæludýr, villt dýr og húsdýr/ })).toBeDefined();
    expect(screen.getByRole('link', { name: /Manneskja.*Útlit, starf og athafnir/ })).toBeDefined();
  });

  it('shows three words of each card with their approved pictures', () => {
    renderWithRouter(<Home />, ['/?drog']);

    for (const category of categories) {
      const card = screen.getByText(category.name).closest('a')!;
      const pictures = [...card.querySelectorAll('img')].map((img) => img.getAttribute('src'));
      expect(pictures, category.name).toHaveLength(3);
      expect(new Set(pictures).size, category.name).toBe(3);
    }
  });

  it("carries ARASAAC's credit, since it shows its pictograms", () => {
    renderWithRouter(<Home />);

    expect(screen.getByText(ARASAAC_CREDIT)).toBeDefined();
  });

  it('renders the heading, and one line for teachers', () => {
    renderWithRouter(<Home />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Lærðu orð og segðu frá');
    expect(screen.getByText('Fyrir kennara:')).toBeDefined();
  });

  const hrefs = () =>
    published.map((c) => screen.getByText(c.name).closest('a')?.getAttribute('href'));

  it('opens every card at A1 until another level is chosen', () => {
    renderWithRouter(<Home />);

    expect(hrefs()).toEqual(published.map((c) => `/spjald/${c.id}?stig=A1`));
  });

  it('opens every card at the level chosen, and keeps it in the address', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Home />
        <LocationProbe />
      </MemoryRouter>
    );
    const level = (name: RegExp) =>
      within(screen.getByRole('group', { name: 'Stig' })).getByRole('button', { name });
    fireEvent.click(level(/^B1/));

    expect(level(/^B1/).getAttribute('aria-pressed')).toBe('true');
    expect(level(/^A1/).getAttribute('aria-pressed')).toBe('false');
    expect(hrefs()).toEqual(published.map((c) => `/spjald/${c.id}?stig=B1`));
    expect(screen.getByTestId('location').textContent).toBe('/?stig=B1');
  });

  it('falls back to A1 for a level that does not exist', () => {
    renderWithRouter(<Home />, ['/?stig=C2']);

    expect(hrefs()[0]).toBe('/spjald/dyr?stig=A1');
  });
});

// ---------------------------------------------------------------------------
// Category data integrity tests
// ---------------------------------------------------------------------------
describe('Category data', () => {
  it('each category has a unique id', () => {
    const ids = categories.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('each category has a non-empty name', () => {
    for (const category of categories) {
      expect(category.name.length).toBeGreaterThan(0);
    }
  });

  it('each category has a color string', () => {
    for (const category of categories) {
      expect(category.color).toBeDefined();
      expect(category.color.startsWith('#')).toBe(true);
    }
  });

  it('getCategoryById returns correct category', () => {
    const dyr = getCategoryById('dyr');
    expect(dyr).toBeDefined();
    expect(dyr?.name).toBe('Dýr');
  });

  it('getCategoryById returns undefined for unknown id', () => {
    const unknown = getCategoryById('nonexistent');
    expect(unknown).toBeUndefined();
  });

  it('each category has sentence frames for A1, A2, and B1', () => {
    for (const category of categories) {
      const levels = category.sentenceFrames.map((sf) => sf.level);
      expect(levels).toContain('A1');
      expect(levels).toContain('A2');
      expect(levels).toContain('B1');
    }
  });

  it('each category has guiding questions', () => {
    for (const category of categories) {
      expect(category.guidingQuestions.length).toBeGreaterThan(0);
    }
  });

  it('each category has sub-categories', () => {
    for (const category of categories) {
      expect(category.subCategories.length).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// SpjaldPage tests
// ---------------------------------------------------------------------------
describe('SpjaldPage', () => {
  it('renders not-found message for unknown category via App', () => {
    renderWithRouter(<App />, ['/spjald/nonexistent']);

    expect(screen.getByText('Flokkur fannst ekki')).toBeDefined();
  });

  it('renders Dyr category content via App', () => {
    renderWithRouter(<App />, ['/spjald/dyr']);

    // "Dýr" appears in the page header and in the SpurningaSpjald preview
    const matches = screen.getAllByText('Dýr');
    expect(matches.length).toBeGreaterThanOrEqual(1);
    // Level selector should be present
    expect(screen.getByText('Veldu erfiðleikastig')).toBeDefined();
    // Tabs should be present ("Spurningaspjald" appears in both the tab and the card heading)
    expect(screen.getAllByText('Spurningaspjald').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Orðaforði')).toBeDefined();
    expect(screen.getByText('Setningarammar')).toBeDefined();
  });

  it('shows the example from the content on the card, and the teacher note beside it', () => {
    renderWithRouter(<App />, ['/spjald/klaednadur']);
    fireEvent.click(screen.getByRole('tab', { name: 'Setningarammar' }));

    const card = screen.getByTestId('spjald-bakhlid');
    expect(card.textContent).toContain('Þetta er úlpa. Hún er blá.');
    // The note is for the teacher, so it sits outside the card a student would print.
    const note = screen.getByText(/Fornafnið fer eftir kyni orðsins/);
    expect(card.contains(note)).toBe(false);
  });

  it('renders Matur category content via App', () => {
    renderWithRouter(<App />, ['/spjald/matur']);

    // "Matur og drykkur" appears in both the page header and the card preview
    const matches = screen.getAllByText('Matur og drykkur');
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Veldu erfiðleikastig')).toBeDefined();
  });

  it('renders level selector buttons A1, A2, B1', () => {
    renderWithRouter(<App />, ['/spjald/dyr']);

    // Level indicators appear in both the LevelSelector and the SpurningaSpjald badge
    expect(screen.getAllByText('A1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('A2').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('B1').length).toBeGreaterThanOrEqual(1);
  });

  it('renders level descriptions', () => {
    renderWithRouter(<App />, ['/spjald/dyr']);

    expect(screen.getByText('Byrjandi')).toBeDefined();
    expect(screen.getByText('Grunnþekking')).toBeDefined();
    expect(screen.getByText('Miðstig')).toBeDefined();
  });

  it('renders breadcrumb link back to all categories', () => {
    renderWithRouter(<App />, ['/spjald/dyr']);

    // "Allir flokkar" appears in both the header nav and the SpjaldPage breadcrumb
    const matches = screen.getAllByText('Allir flokkar');
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it('renders download button', () => {
    renderWithRouter(<App />, ['/spjald/dyr']);

    expect(screen.getByTestId('download-button')).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// Level and tab state: what a screen reader hears, and what the URL keeps
// ---------------------------------------------------------------------------
function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname + location.search}</output>;
}

function renderPage(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <App />
      <LocationProbe />
    </MemoryRouter>
  );
}

// A level button's name is its label and its description, e.g. "A1 Byrjandi".
const levelButton = (level: string) =>
  within(screen.getByRole('group', { name: 'Veldu erfiðleikastig' })).getByRole('button', {
    name: new RegExp(`^${level}`),
  });

describe('SpjaldPage level and tabs', () => {
  it('marks the chosen level as pressed, and only that one', () => {
    renderPage('/spjald/dyr');
    expect(levelButton('A1').getAttribute('aria-pressed')).toBe('true');
    expect(levelButton('A2').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(levelButton('B1'));
    expect(levelButton('B1').getAttribute('aria-pressed')).toBe('true');
    expect(levelButton('A1').getAttribute('aria-pressed')).toBe('false');
  });

  it('opens at the level the URL names, so a card can be bookmarked', () => {
    renderPage('/spjald/dyr?stig=B1');
    expect(levelButton('B1').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('download-button').textContent).toContain('dyr, B1');
  });

  it('writes the chosen level into the URL', () => {
    renderPage('/spjald/matur');
    fireEvent.click(levelButton('A2'));
    expect(screen.getByTestId('location').textContent).toBe('/spjald/matur?stig=A2');
  });

  it('falls back to A1 for a level that does not exist', () => {
    renderPage('/spjald/dyr?stig=C2');
    expect(levelButton('A1').getAttribute('aria-pressed')).toBe('true');
  });

  it("exposes the printed pages as tabs in the PDF's order, opening on page 1", () => {
    renderPage('/spjald/dyr');
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual([...PAGES]);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    // Only the selected tab is in the Tab order; the arrow keys reach the others.
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    const panel = screen.getByRole('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
    expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.textContent).toContain('Bls. 1 af 3 · Orðaforði');
  });

  it('moves between tabs with the arrow keys, Home and End', () => {
    renderPage('/spjald/dyr');
    const tab = (name: string) => screen.getByRole('tab', { name });
    tab('Orðaforði').focus();
    fireEvent.keyDown(tab('Orðaforði'), { key: 'ArrowRight' });
    expect(tab('Setningarammar').getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tab('Setningarammar'));
    fireEvent.keyDown(tab('Setningarammar'), { key: 'End' });
    expect(tab('Spurningaspjald').getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tab('Spurningaspjald'), { key: 'ArrowRight' });
    expect(tab('Orðaforði').getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tab('Orðaforði'), { key: 'ArrowLeft' });
    expect(tab('Spurningaspjald').getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tab('Spurningaspjald'), { key: 'Home' });
    expect(tab('Orðaforði').getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(tab('Orðaforði').id);
  });
});

// ---------------------------------------------------------------------------
// App-level integration tests
// ---------------------------------------------------------------------------
describe('Islenskubraut App routing', () => {
  it('renders Home page at root path', () => {
    renderWithRouter(<App />, ['/']);

    expect(screen.getByText('Lærðu orð og segðu frá')).toBeDefined();
  });

  it('renders the app header with title', () => {
    renderWithRouter(<App />, ['/']);

    expect(screen.getByText('Námsvefur Kvennó')).toBeDefined();
    expect(screen.getByTestId('active-track')).toBeDefined();
  });

  it('renders the footer', () => {
    renderWithRouter(<App />, ['/']);

    expect(screen.getByText('Íslenskubraut — Kvennaskólinn í Reykjavík')).toBeDefined();
  });

  it('renders navigation links', () => {
    renderWithRouter(<App />, ['/']);

    expect(screen.getByText('Allir flokkar')).toBeDefined();
    expect(screen.getByRole('link', { name: /Námsvefur Kvennó/i })).toBeDefined();
  });

  it('renders SpjaldPage for each category', () => {
    for (const category of categories) {
      const { unmount } = renderWithRouter(<App />, [`/spjald/${category.id}`]);

      // Category name appears in both the page header and in the card preview
      const matches = screen.getAllByText(category.name);
      expect(matches.length).toBeGreaterThanOrEqual(1);
      unmount();
    }
  });
});

describe('Islenskubraut scroll on navigation', () => {
  // A link opens the next page at its top; a reload, a restored tab or back/forward (all POP) are
  // left to the browser, which puts the reader back where they were.
  it('scrolls to the top on a link, and not on the first load', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    renderWithRouter(<App />, ['/']);
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('link', { name: new RegExp(categories[0].name) })[0]);
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockRestore();
  });
});
