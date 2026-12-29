// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

expect.extend(toHaveNoViolations);

// ---------------------------------------------------------------------------
// Mock the page's frame (same pattern as App.test.tsx); the pictures are the real drawings
// ---------------------------------------------------------------------------
vi.mock('@kvenno/shared/components', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Header: () => (
    <header data-testid="header">
      <a href="/">Námsvefur Kvennó</a>
      <nav>
        <a href="/kennarar">Kennarar</a>
        <a href="/upplysingar">Upplýsingar</a>
      </nav>
    </header>
  ),
  Footer: () => (
    <footer data-testid="footer">
      <p>&copy; 2026 Kvennaskólinn</p>
    </footer>
  ),
  Breadcrumbs: ({ items }: { items: { label: string; href?: string }[] }) => (
    <nav aria-label="Brauðmolaslóð" data-testid="breadcrumbs">
      <ol>
        {items.map((item, i) => (
          <li key={i}>
            {item.href ? (
              <a href={item.href}>{item.label}</a>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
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
  BottomNav: () => <nav data-testid="bottom-nav" />,
}));

// ---------------------------------------------------------------------------
// Imports
// ---------------------------------------------------------------------------
import { App } from '../App';
import { ChemistryHub } from '../pages/ChemistryHub';
import { GamesHub } from '../pages/GamesHub';
import { Home } from '../pages/Home';

function renderWithRouter(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Landing page - front page accessibility', () => {
  it('has no axe violations', async () => {
    const { container } = renderWithRouter(<Home />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('gives every tile a name a screen reader can say', () => {
    renderWithRouter(<Home />);

    // The pictures are decoration beside the words, so the words alone name each link.
    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThanOrEqual(10);
    for (const link of links) expect(link.textContent!.trim().length).toBeGreaterThan(0);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });
});

describe('Landing page - Chemistry hub accessibility', () => {
  it('has no axe violations', async () => {
    const { container } = renderWithRouter(<ChemistryHub />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

describe('Landing page - Year page accessibility', () => {
  it.each(['1-ar', '3-ar'] as const)('has no axe violations on %s', async (year) => {
    const { container } = renderWithRouter(<GamesHub year={year} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

describe('Landing page - landmark elements', () => {
  it('all pages use proper landmark elements (header, main, footer)', () => {
    const { container } = renderWithRouter(<App />, ['/']);

    // Shared Header renders <header>
    const header = container.querySelector('header');
    expect(header).not.toBeNull();

    // App wraps content in <main id="main-content">
    const main = container.querySelector('main');
    expect(main).not.toBeNull();

    // Shared Footer renders <footer>
    const footer = container.querySelector('footer');
    expect(footer).not.toBeNull();
  });
});
