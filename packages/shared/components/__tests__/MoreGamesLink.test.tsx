import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MoreGamesLink } from '../MoreGamesLink';

describe('MoreGamesLink', () => {
  it('links to the list of games by name', () => {
    render(<MoreGamesLink href="/efnafraedi/2-ar/games/" />);
    const link = screen.getByRole('link', { name: 'Fleiri viðfangsefni' });
    expect(link.getAttribute('href')).toBe('/efnafraedi/2-ar/games/');
  });

  it('is a 44 px target on touch', () => {
    render(<MoreGamesLink href="/efnafraedi/2-ar/games/" />);
    const link = screen.getByRole('link', { name: 'Fleiri viðfangsefni' });
    expect(link.className).toContain('pointer-coarse:min-h-11');
  });
});
