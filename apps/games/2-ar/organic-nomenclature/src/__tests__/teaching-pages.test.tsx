// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2, molecules } from '../components/Level2';
import { Level3 } from '../components/Level3';
import {
  BUILD_CHALLENGES,
  StructureFromNameChallenge,
} from '../components/StructureFromNameChallenge';
import { begin, clockPastGuards, onward, press, questionText } from './play';

/**
 * Teach before test (`docs/game-ux-standard.md`): every section that can be opened from the
 * menu opens on a teaching page, which ends in one orange button, `Áfram` when another page
 * follows and `Byrja` when the questions do. A page whose point is to try things shows a line
 * where the button will stand until everything on it has been tried.
 *
 * Part 2 and Byggja sameindir used to open straight on their first item, and part 1 walked
 * fourteen cards one prefix at a time. Queries are scoped to the rendered container.
 */

clockPastGuards();
afterEach(cleanup);

const buttons = (container: HTMLElement) =>
  [...container.querySelectorAll('button')].map((b) => b.textContent!.trim());

describe('1. Forskeyti og viðskeyti', () => {
  it('has three pages, the third a chain to try both controls on', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    expect(container.textContent).toContain('Forskeyti (fjöldi kolefna)');
    expect(container.querySelectorAll('table tbody tr')).toHaveLength(10);
    onward(ui);
    expect(container.textContent).toContain('Viðskeyti (tegund tengja)');
    expect(
      [...container.querySelectorAll('[data-suffix-card]')].map((c) =>
        c.getAttribute('data-suffix-card')
      )
    ).toEqual(['-an', '-en', '-ýn']);
    onward(ui);

    // The chain: no button yet, and a line that says what is left to try.
    const status = () => container.querySelector('[data-waiting]')?.textContent;
    expect(buttons(container)).not.toContain('Byrja');
    expect(status()).toBe('Prófaðu að breyta fjölda kolefna og tengi (0/2)');
    press(ui, 'Bæta við kolefni');
    expect(status()).toBe('Prófaðu að breyta fjölda kolefna og tengi (1/2)');
    press(ui, 'Fjarlægja kolefni');
    expect(status()).toBe('Prófaðu að breyta fjölda kolefna og tengi (1/2)');
    fireEvent.click(ui.getByRole('button', { name: /^Tengið milli C1 og C2/ }));
    expect(container.querySelector('[data-waiting]')).toBeNull();
    begin(ui);
    expect(questionText(container)).toContain('?');
  });

  it('colours nothing on the chain as a verdict would', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    onward(ui);
    onward(ui);
    fireEvent.click(ui.getByRole('button', { name: /^Tengið milli C1 og C2/ }));
    const classes = [...container.querySelectorAll('[class]')]
      .map((el) => el.getAttribute('class')!)
      .join(' ');
    expect(classes).not.toMatch(/\b(bg|text|border)-(green|red|emerald|rose)-/);
  });
});

describe('2. Alkanar, alkenar og alkýnar', () => {
  it('opens on the three rules, each with a worked example that is not asked later', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    const rules = [...container.querySelectorAll('[data-rule]')];
    expect(rules).toHaveLength(3);
    const text = container.textContent!;
    for (const example of ['própan', 'pent-2-en', '2-metýlpentan']) {
      expect(text, example).toContain(`Nafnið er ${example}.`);
      expect(
        molecules.map((m) => m.correctName),
        example
      ).not.toContain(example);
    }
    expect(buttons(container).filter((label) => label === 'Byrja')).toHaveLength(1);
    expect(container.querySelector('[data-drop-pool]')).toBeNull();
    begin(ui);
    expect(questionText(container)).toContain('Hvert er nafn þessarar sameindar?');
    expect(container.querySelector('[data-drop-pool]')).not.toBeNull();
  });

  it('shows the drawing and the formula of a molecule, and nothing that names its family', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    begin(within(container));
    const card = container.querySelector('[data-item-start]')!;
    expect(card.textContent).toContain(molecules[0].formula);
    expect(card.textContent).not.toMatch(/Alkan|Alken|Alkýn|eintengi|tvítengi|þrítengi/);
  });
});

describe('3. Fimm virknihópar', () => {
  it('has two pages before its questions: four groups, then the ester', () => {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    const cards = () =>
      [...container.querySelectorAll('[data-group-card]')].map((card) =>
        card.getAttribute('data-group-card')!
      );
    expect(cards()).toHaveLength(4);
    onward(ui);
    expect(cards()).toHaveLength(1);
    expect(cards()[0].startsWith('Ester')).toBe(true);
    // Nothing of the Ítarefni is taught before the counted questions.
    expect(container.textContent).not.toMatch(/Eter|Amín|Amíð|Cis og trans/);
    begin(ui);
    expect(container.querySelectorAll('[role="radio"]')).toHaveLength(4);
  });
});

describe('Byggja sameindir', () => {
  it('opens on a name read part by part, which is not one of the names asked', () => {
    const { container } = render(
      <StructureFromNameChallenge onComplete={vi.fn()} onBack={vi.fn()} />
    );
    const ui = within(container);
    const worked = container.querySelector('[data-worked-name]')!;
    expect(worked.textContent).toContain('hex-2-en');
    expect(worked.textContent).toMatch(
      /hex-.*-en.*-2- er staðsetningartalan og stendur á undan viðskeytinu/
    );
    expect(BUILD_CHALLENGES.map((c) => c.name)).not.toContain('hex-2-en');
    expect(container.querySelector('[data-chain]')).toBeNull();
    begin(ui);
    expect(container.querySelector('[data-chain]')).not.toBeNull();
    expect(questionText(container)).toContain(BUILD_CHALLENGES[0].name);
  });
});
