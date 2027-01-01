// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

import { App } from '../App';
import { ISLENSKUBRAUT_CARDS } from '../config/islenskubraut';
import { ChemistryHub } from '../pages/ChemistryHub';
import { gameHref, gamesOf, yearGamesConfigs, type YearKey } from '../pages/GamesHub';
import { Home } from '../pages/Home';

// The page's frame is mocked; the drawing pieces the tiles' pictures are made of are the real ones.
vi.mock('@kvenno/shared/components', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Header: () => <header data-testid="header">Námsvefur Kvennó</header>,
  Footer: () => <footer data-testid="footer">Footer</footer>,
  Breadcrumbs: ({ items }: { items: { label: string; href?: string }[] }) => (
    <nav data-testid="breadcrumbs">
      {items.map((item, i) => (
        <span key={i}>{item.label}</span>
      ))}
    </nav>
  ),
  Container: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div data-testid="container" className={className}>
      {children}
    </div>
  ),
  PageBackground: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div data-testid="page-background" className={className}>
      {children}
    </div>
  ),
  SkipLink: () => (
    <a href="#main-content" className="skip-link">
      Fara beint í efnið
    </a>
  ),
  BottomNav: ({ activeTab }: { activeTab?: string }) => (
    <nav data-testid="bottom-nav" data-active={activeTab} />
  ),
}));

/**
 * Helper to render a component inside MemoryRouter at a given path.
 */
function renderWithRouter(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

const YEARS = Object.keys(yearGamesConfigs) as YearKey[];

/** Where a link leads, found by its accessible name. */
const hrefOf = (name: string | RegExp, root: HTMLElement = document.body) =>
  within(root).getByRole('link', { name }).getAttribute('href');

// ---------------------------------------------------------------------------
// Home page tests
// ---------------------------------------------------------------------------
describe('Home page', () => {
  it('renders the heading', () => {
    renderWithRouter(<Home />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Hvað ætlar þú að æfa?');
  });

  it('opens each year of chemistry from its own panel, with the number of its games', () => {
    renderWithRouter(<Home />);
    const chemistry = screen.getByRole('region', { name: 'Efnafræði' });

    for (const year of YEARS) {
      const label = yearGamesConfigs[year].breadcrumbLabel;
      const panel = within(chemistry).getByRole('link', { name: new RegExp(`^${label}`) });
      expect(panel.getAttribute('href')).toBe(`/efnafraedi/${year}`);
      expect(panel.textContent).toContain(`${gamesOf(year).length} viðfangsefni`);
    }
  });

  it('opens each Íslenskubraut card, which is another app, with a plain link', () => {
    renderWithRouter(<Home />);
    const cards = screen.getByRole('region', { name: 'Íslenskubraut' });

    for (const { id, name } of ISLENSKUBRAUT_CARDS) {
      expect(hrefOf(name, cards)).toBe(`/islenskubraut/spjald/${id}`);
    }
  });

  it('leads to the whole of each track too', () => {
    renderWithRouter(<Home />);

    expect(hrefOf('Öll viðfangsefni')).toBe('/efnafraedi');
    expect(hrefOf('Öll spjöld')).toBe('/islenskubraut/');
  });

  it("carries ARASAAC's credit, since it shows its pictograms", () => {
    renderWithRouter(<Home />);

    expect(screen.getByText(/Sergio Palao gerði þau fyrir ARASAAC/)).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// ChemistryHub tests
// ---------------------------------------------------------------------------
describe('ChemistryHub page', () => {
  it('renders the Efnafraedi heading', () => {
    renderWithRouter(<ChemistryHub />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Efnafræði');
  });

  it.each(YEARS)('opens %s and every game of it', (year) => {
    renderWithRouter(<ChemistryHub />);
    const label = yearGamesConfigs[year].breadcrumbLabel;
    const column = screen.getByRole('region', { name: label });

    expect(hrefOf(label, column)).toBe(`/efnafraedi/${year}`);
    for (const game of gamesOf(year)) {
      expect(hrefOf(game.title, column)).toBe(gameHref(year, game));
    }
  });

  it('says that Valgreinar and F-bekkir are on their way, and links to no empty page', () => {
    renderWithRouter(<ChemistryHub />);

    expect(
      screen.getByText('Fleiri viðfangsefni fyrir valáfanga og efni fyrir F-bekki eru í vinnslu.')
    ).toBeDefined();
    const links = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(links).not.toContain('/efnafraedi/val');
    expect(links).not.toContain('/efnafraedi/f-bekkir');
  });

  it('renders breadcrumbs with Heim and Efnafraedi', () => {
    renderWithRouter(<ChemistryHub />);

    const breadcrumbs = screen.getByTestId('breadcrumbs');
    expect(breadcrumbs.textContent).toContain('Heim');
    expect(breadcrumbs.textContent).toContain('Efnafræði');
  });
});

// ---------------------------------------------------------------------------
// App router integration tests
// ---------------------------------------------------------------------------
describe('App routing', () => {
  const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

  it('renders Home page at root path', () => {
    renderWithRouter(<App />, ['/']);

    expect(heading()).toBe('Hvað ætlar þú að æfa?');
  });

  it('renders ChemistryHub at /efnafraedi', () => {
    renderWithRouter(<App />, ['/efnafraedi']);

    expect(heading()).toBe('Efnafræði');
  });

  // The games link back to the second address, and the front page to the first.
  it.each(YEARS)('shows the games of %s at both of its addresses', (year) => {
    const pages = [`/efnafraedi/${year}`, `/efnafraedi/${year}/games`].map((path) => {
      const { container, unmount } = renderWithRouter(<App />, [path]);
      expect(heading()).toBe(`Efnafræði, ${yearGamesConfigs[year].breadcrumbLabel}`);
      const links = [
        ...container.querySelectorAll('main a[href$=".html"], main a[href*=".html?"]'),
      ];
      unmount();
      return links.map((a) => a.getAttribute('href'));
    });
    expect(pages[0]).toHaveLength(gamesOf(year).length);
    expect(pages[1]).toEqual(pages[0]);
  });

  it.each([
    ['/efnafraedi/val', 'Valgreinar í efnafræði'],
    ['/efnafraedi/f-bekkir', 'Efnafræði fyrir félags- og hugvísindabraut'],
  ])('still answers at %s', (path, title) => {
    renderWithRouter(<App />, [path]);

    expect(heading()).toBe(title);
    expect(screen.getByText(/eru í undirbúningi/)).toBeDefined();
  });

  it('renders the shared Header and Footer on all routes', () => {
    renderWithRouter(<App />, ['/']);

    expect(screen.getByTestId('header')).toBeDefined();
    expect(screen.getByTestId('footer')).toBeDefined();
  });

  it('highlights Heim in the phone tab bar on the home page', () => {
    renderWithRouter(<App />, ['/']);

    expect(screen.getByTestId('bottom-nav').getAttribute('data-active')).toBe('home');
  });

  it('highlights Efnafræði in the phone tab bar everywhere under /efnafraedi', () => {
    for (const path of ['/efnafraedi', '/efnafraedi/1-ar', '/efnafraedi/3-ar/games']) {
      const { unmount } = renderWithRouter(<App />, [path]);
      expect(screen.getByTestId('bottom-nav').getAttribute('data-active')).toBe('efnafraedi');
      unmount();
    }
  });
});

describe('an address that leads nowhere', () => {
  it('says so, with links home and to chemistry', () => {
    renderWithRouter(<App />, ['/efnafraedi/4-ar']);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Síðan fannst ekki');
    expect(hrefOf('Forsíða')).toBe('/');
    expect(hrefOf('Efnafræði')).toBe('/efnafraedi');
  });
});

describe('the name in the browser tab', () => {
  it.each([
    ['/', 'Námsvefur Kvennó - Efnafræði og íslenska'],
    ['/efnafraedi', 'Efnafræði - Námsvefur Kvennó'],
    ['/efnafraedi/2-ar', 'Efnafræði, 2. ár - Námsvefur Kvennó'],
    ['/efnafraedi/2-ar/games/', 'Efnafræði, 2. ár - Námsvefur Kvennó'],
    ['/efnafraedi/4-ar', 'Síðan fannst ekki - Námsvefur Kvennó'],
  ])('at %s is %s', (address, title) => {
    renderWithRouter(<App />, [address]);
    expect(document.title).toBe(title);
  });
});
