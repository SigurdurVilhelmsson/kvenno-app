// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { InfoBox } from '../Practice';

afterEach(cleanup);

const box = () => document.querySelector<HTMLElement>('[data-info-box]')!;

describe('InfoBox', () => {
  it('heads the rule to take away with Mundu, in blue', () => {
    render(<InfoBox kind="remember">Fjöldi atóma er sá sami.</InfoBox>);
    expect(box().textContent).toBe('MunduFjöldi atóma er sá sami.');
    expect(box().className).toMatch(/bg-blue-50/);
  });

  it('heads an exception or a common mistake with Athugaðu, in amber', () => {
    render(<InfoBox kind="watch">Sum efni eru undantekning.</InfoBox>);
    expect(box().textContent).toBe('AthugaðuSum efni eru undantekning.');
    expect(box().className).toMatch(/bg-amber-50/);
  });

  it('leaves a plain box uncoloured, under a heading of its own or none', () => {
    render(<InfoBox heading="Dæmi">2H₂O</InfoBox>);
    expect(screen.getByText('Dæmi')).toBeTruthy();
    expect(box().className).toMatch(/bg-warm-50/);
    cleanup();
    render(<InfoBox>2H₂O</InfoBox>);
    expect(box().textContent).toBe('2H₂O');
  });

  it('gives its heading a level of the page when it is a part of it', () => {
    render(
      <InfoBox level={3} heading="Dæmi">
        2H₂O
      </InfoBox>
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Dæmi' })).toBeTruthy();
  });

  it('never takes a colour of the verdict', () => {
    for (const kind of ['plain', 'remember', 'watch'] as const) {
      render(<InfoBox kind={kind}>x</InfoBox>);
      expect(box().className, kind).not.toMatch(/green|red|purple/);
      cleanup();
    }
  });
});
