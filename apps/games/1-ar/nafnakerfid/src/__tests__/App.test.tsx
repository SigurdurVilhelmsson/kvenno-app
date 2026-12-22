// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockResetProgress = vi.fn();
const mockUpdateProgress = vi.fn();

const DEFAULT_PROGRESS: {
  level1Completed: boolean;
  level1Correct?: number;
  level1Total?: number;
  level2Completed: boolean;
  level2Correct?: number;
  level2Total?: number;
  level3Completed: boolean;
  level3Correct?: number;
  level3Total?: number;
  formulaCorrect?: number;
  formulaTotal?: number;
  // Fields of the old, points-based format, as a returning student's
  // browser still holds them.
  level1Score?: number;
  level2Score?: number;
  level3Score?: number;
  totalGamesPlayed?: number;
} = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

let mockProgressRef = { ...DEFAULT_PROGRESS };

vi.mock('@shared/hooks/useGameI18n', () => ({
  useGameI18n: () => ({
    t: (key: string) => key,
    language: 'is' as const,
    setLanguage: vi.fn(),
    availableLanguages: ['is', 'en', 'pl'] as const,
  }),
  createGameTranslations: (t: unknown) => t,
}));

vi.mock('@shared/hooks/useGameProgress', () => ({
  useGameProgress: () => ({
    progress: mockProgressRef,
    updateProgress: mockUpdateProgress,
    resetProgress: mockResetProgress,
  }),
}));

// The menu's own parts are the real ones: `MenuCard` and `resultLabel`.
vi.mock('@shared/components', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@shared/components')>()),
  Header: ({
    backHref,
    gameTitle,
    authSlot,
  }: {
    variant?: string;
    backHref?: string;
    backLabel?: string;
    gameTitle?: string;
    authSlot?: React.ReactNode;
  }) => (
    <header data-testid="game-header">
      <a href={backHref} data-testid="back-link">
        Til baka
      </a>
      <h1>{gameTitle}</h1>
      <div>{authSlot}</div>
    </header>
  ),
  LanguageSwitcher: (props: { language: string }) => (
    <div data-testid="language-switcher">Lang: {props.language}</div>
  ),
  ErrorBoundary: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  MoreGamesLink: ({ href }: { href: string }) => <a href={href}>Fleiri leikir</a>,
}));

vi.mock('../components/Level1', () => ({
  Level1: ({
    onBack,
    onComplete,
  }: {
    onBack: () => void;
    onComplete: (c: number, n: number) => void;
  }) => (
    <div data-testid="level1-screen">
      <button onClick={onBack}>back-from-level1</button>
      <button onClick={() => onComplete(15, 18)}>finish-level1</button>
    </div>
  ),
}));

vi.mock('../components/Level2', () => ({
  Level2: ({ onBack }: { onBack: () => void }) => (
    <div data-testid="level2-screen">
      <button onClick={onBack}>back-from-level2</button>
    </div>
  ),
}));

vi.mock('../components/Level3', () => ({
  Level3: ({ onBack }: { onBack: () => void }) => (
    <div data-testid="level3-screen">
      <button onClick={onBack}>back-from-level3</button>
    </div>
  ),
}));

vi.mock('../components/NameToFormula', () => ({
  NameToFormula: ({
    onBack,
    onComplete,
  }: {
    onBack: () => void;
    onComplete: (c: number, n: number) => void;
  }) => (
    <div data-testid="formula-screen">
      <button onClick={onBack}>back-from-formula</button>
      <button onClick={() => onComplete(6, 8)}>finish-formula</button>
    </div>
  ),
}));

vi.mock('../i18n', () => ({
  gameTranslations: { is: {}, en: {}, pl: {} },
}));

import App from '../App';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function setMockProgress(overrides: Partial<typeof DEFAULT_PROGRESS>) {
  mockProgressRef = { ...DEFAULT_PROGRESS, ...overrides };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Nafnakerfid App', () => {
  beforeEach(() => {
    setMockProgress({});
    mockResetProgress.mockClear();
    mockUpdateProgress.mockClear();
  });
  afterEach(cleanup);

  const card = (name: RegExp) => screen.getByRole('button', { name });

  it('renders the menu as three level cards and the practice card', () => {
    render(<App />);
    for (const level of [1, 2, 3]) {
      expect(
        card(new RegExp(`levels\\.level${level}\\.name: levels\\.level${level}\\.title`))
      ).toBeDefined();
    }
    const practice = card(/Frá nafni til formúlu/);
    expect(practice.textContent).toContain('Æfing');
    expect(practice.className).toContain('border-dashed');
  });

  it('all levels are freely accessible (no locks)', () => {
    render(<App />);
    for (const level of [1, 2, 3]) {
      expect(card(new RegExp(`levels\\.level${level}\\.title`))).toHaveProperty('disabled', false);
    }
  });

  it('renders the LanguageSwitcher component', () => {
    render(<App />);
    expect(screen.getByTestId('language-switcher')).toBeDefined();
  });

  // The standard's menu has no progress box: each card carries its own result.
  it('has no progress box, done or not', () => {
    setMockProgress({ level1Completed: true, level1Correct: 15, level1Total: 18 });
    const { container } = render(<App />);
    expect(container.textContent).not.toContain('menu.progress');
    expect(container.textContent).not.toMatch(/\d\/3/);
  });

  it('offers the reset link only once something is done', () => {
    const { unmount } = render(<App />);
    expect(screen.queryByText('menu.reset')).toBeNull();
    unmount();

    setMockProgress({ level1Completed: true });
    render(<App />);
    fireEvent.click(screen.getByText('menu.reset'));
    expect(mockResetProgress).toHaveBeenCalledTimes(1);
  });

  it.each([1, 2, 3])('opens Stig %i from its card', (level) => {
    render(<App />);
    fireEvent.click(card(new RegExp(`levels\\.level${level}\\.title`)));
    expect(screen.getByTestId(`level${level}-screen`)).toBeDefined();
  });

  it('opens the practice from its card', () => {
    render(<App />);
    fireEvent.click(card(/Frá nafni til formúlu/));
    expect(screen.getByTestId('formula-screen')).toBeDefined();
  });

  it('navigates back to menu from level screen', () => {
    render(<App />);
    fireEvent.click(card(/levels\.level1\.title/));
    fireEvent.click(screen.getByText('back-from-level1'));
    expect(screen.getByText('game.title')).toBeDefined();
  });

  // A result is recorded when the section's result screen opens, and the
  // section stays on screen: the student leaves it with "Til baka í valmynd".
  it('records a level as its result opens, without leaving it', () => {
    render(<App />);
    fireEvent.click(card(/levels\.level1\.title/));
    fireEvent.click(screen.getByText('finish-level1'));
    expect(mockUpdateProgress).toHaveBeenCalledWith({
      level1Completed: true,
      level1Correct: 15,
      level1Total: 18,
    });
    expect(screen.getByTestId('level1-screen')).toBeDefined();
  });

  it('keeps the best run of a level', () => {
    setMockProgress({ level1Completed: true, level1Correct: 17, level1Total: 18 });
    render(<App />);
    fireEvent.click(card(/levels\.level1\.title/));
    fireEvent.click(screen.getByText('finish-level1'));
    expect(mockUpdateProgress).toHaveBeenCalledWith(
      expect.objectContaining({ level1Correct: 17, level1Total: 18 })
    );
  });

  // Stig 1 counted ten questions until 2026-12-22 and counts eighteen now: a
  // best of 10 af 10 is not a better run than 15 af 18.
  it('does not compare a count out of another total', () => {
    setMockProgress({ level1Completed: true, level1Correct: 10, level1Total: 10 });
    render(<App />);
    fireEvent.click(card(/levels\.level1\.title/));
    fireEvent.click(screen.getByText('finish-level1'));
    expect(mockUpdateProgress).toHaveBeenCalledWith(
      expect.objectContaining({ level1Correct: 15, level1Total: 18 })
    );
  });

  it('records the practice the same way', () => {
    render(<App />);
    fireEvent.click(card(/Frá nafni til formúlu/));
    fireEvent.click(screen.getByText('finish-formula'));
    expect(mockUpdateProgress).toHaveBeenCalledWith({ formulaCorrect: 6, formulaTotal: 8 });
  });

  // Decision 1 (b): each card shows how many were right, never points.
  it('shows each section as "N af M rétt"', () => {
    setMockProgress({
      level1Completed: true,
      level1Correct: 16,
      level1Total: 18,
      level2Completed: true,
      level2Correct: 11,
      level2Total: 12,
      level3Completed: true,
      level3Correct: 7,
      level3Total: 10,
      formulaCorrect: 6,
      formulaTotal: 8,
    });
    render(<App />);
    expect(screen.getByText('✓ 16 af 18 rétt')).toBeDefined();
    expect(screen.getByText('✓ 11 af 12 rétt')).toBeDefined();
    expect(screen.getByText('✓ 7 af 10 rétt')).toBeDefined();
    expect(screen.getByText('✓ 6 af 8 rétt')).toBeDefined();
  });

  it('shows a level finished under the old points as done, with no count', () => {
    setMockProgress({
      level1Completed: true,
      level1Score: 90,
      level3Completed: true,
      level3Score: 75,
      totalGamesPlayed: 2,
    });
    const { container } = render(<App />);
    expect(screen.getAllByText('✓ Lokið')).toHaveLength(2);
    expect(container.textContent).not.toMatch(/90|75/);
  });

  // Decision 41: the card said the names were the same in every language,
  // while the game teaches Natríumklóríð, not sodium chloride. The system is
  // shared; the names are not.
  it('says the naming system, not the name, is shared across languages', () => {
    const { container } = render(<App />);
    expect(container.textContent).toContain('Sama kerfi, sama efni — á hvaða tungumáli sem er');
    expect(container.textContent).not.toContain('óháð tungumáli');
  });

  it('renders the game header with a link to the list of games', () => {
    render(<App />);
    const header = screen.getByTestId('game-header');
    expect(header).toBeDefined();
    const backLink = screen.getByTestId('back-link');
    expect(backLink).toBeDefined();
    expect(backLink.getAttribute('href')).toBe('/efnafraedi/1-ar/games/');
  });
});
