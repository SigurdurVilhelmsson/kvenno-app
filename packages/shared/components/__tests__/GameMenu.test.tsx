import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { EXTRA_LABEL, ExtraMark, MenuCard, MenuProgress } from '../GameMenu';

describe('MenuCard', () => {
  it('is one button named by its title, with the result chip only once done', () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <MenuCard
        tone={1}
        icon="📈"
        title="Stig 1: Skilningur"
        subtitle="Títrunarferlar"
        onClick={onClick}
      />
    );
    const card = screen.getByRole('button', { name: /Stig 1: Skilningur/ });
    expect(card.textContent).not.toContain('✓');
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <MenuCard
        tone={1}
        icon="📈"
        title="Stig 1: Skilningur"
        result="6 af 8 rétt"
        onClick={onClick}
      />
    );
    expect(screen.getByText('✓ 6 af 8 rétt')).toBeTruthy();
  });

  it('keeps one colour per position, whatever the game calls the section', () => {
    render(
      <>
        <MenuCard tone="naermynd" icon="🔬" title="Nærmynd" />
        <MenuCard tone={1} icon="🔍" title="1. Kanna" />
        <MenuCard tone={1} icon="📈" title="Stig 1: Skilningur" />
      </>
    );
    const [naermynd, kanna, stig1] = screen.getAllByRole('button');
    expect(naermynd.className).toContain('border-amber-400');
    expect(kanna.className).toContain('border-blue-400');
    expect(stig1.className).toBe(kanna.className);
  });
});

describe('the mark for material beyond the course', () => {
  it('stands on a card only when the card says so, and is part of its name', () => {
    render(
      <>
        <MenuCard tone={3} icon="⚖️" title="Stig 3: Hálfhvörf" extra />
        <MenuCard tone={2} icon="🧩" title="Stig 2: Greining" />
      </>
    );
    const marked = screen.getByRole('button', { name: /Stig 3: Hálfhvörf/ });
    const plain = screen.getByRole('button', { name: /Stig 2: Greining/ });
    expect(marked.querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    expect(marked.textContent).toContain(EXTRA_LABEL);
    expect(plain.querySelector('[data-extra-mark]')).toBeNull();
    expect(plain.textContent).not.toContain(EXTRA_LABEL);
  });

  it('keeps the result chip beside it once the section is done', () => {
    render(<MenuCard tone="aefing" icon="🔋" title="Kerspenna" extra result="8 af 10 rétt" />);
    const card = screen.getByRole('button', { name: /Kerspenna/ });
    expect(card.querySelector('[data-extra-mark]')).not.toBeNull();
    expect(screen.getByText('✓ 8 af 10 rétt')).toBeTruthy();
  });

  it('is the same chip beside an item inside a section, and is not drawn as a result', () => {
    const { container } = render(
      <h2>
        Grindarorka <ExtraMark />
      </h2>
    );
    const chip = container.querySelector('[data-extra-mark]');
    expect(chip?.textContent).toBe(EXTRA_LABEL);
    expect(chip?.className).not.toContain('green');
    expect(EXTRA_LABEL).toBe('Ítarefni');
  });

  it('after a heading’s words it is read with a comma before it, and draws no more', () => {
    const { container } = render(
      <h2>
        Mohr-títrun
        <ExtraMark afterWords className="ml-2 align-middle" />
      </h2>
    );
    const heading = container.querySelector('h2')!;
    // Read aloud as two things, not as one run-together word.
    expect(heading.textContent).toBe(`Mohr-títrun, ${EXTRA_LABEL}`);
    // (The test library's name drops the space after the comma; a browser keeps it.)
    expect(screen.getByRole('heading', { name: /^Mohr-títrun, ?Ítarefni$/ })).toBe(heading);
    // The comma is for a screen reader alone, and the chip is the chip it was.
    const comma = heading.querySelector('.sr-only');
    expect(comma?.textContent).toBe(', ');
    const chip = heading.querySelector('[data-extra-mark]');
    expect(chip?.textContent).toBe(EXTRA_LABEL);
    expect(chip?.className).toContain('ml-2');
    cleanup();

    // Standing alone, as on a menu card or at the start of a line, it has no comma.
    const alone = render(<ExtraMark />);
    expect(alone.container.textContent).toBe(EXTRA_LABEL);
    expect(alone.container.querySelector('.sr-only')).toBeNull();
  });
});

describe('MenuProgress', () => {
  it('asks before it resets, and puts focus on the safe choice', () => {
    const onReset = vi.fn();
    render(<MenuProgress onReset={onReset}>1 af 3 stigum lokið</MenuProgress>);
    expect(screen.getByText(/1 af 3 stigum lokið/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Endurstilla' }));
    expect(onReset).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Hætta við' }));

    fireEvent.click(screen.getByRole('button', { name: 'Hætta við' }));
    expect(onReset).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Endurstilla' }));
    fireEvent.click(screen.getByRole('button', { name: 'Já, endurstilla' }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Endurstilla' })).toBeTruthy();
  });
});

describe('MenuCard kinds beside the sections', () => {
  it('marks a practice and an experiment with an eyebrow and a dashed border', () => {
    render(
      <>
        <MenuCard tone="aefing" eyebrow="Æfing" icon="✏️" title="Tegundir efnahvarfa" />
        <MenuCard tone="tilraun" eyebrow="Tilraun" icon="⚗️" title="Mælibekkurinn" />
        <MenuCard tone={1} icon="📈" title="Stig 1" />
      </>
    );
    const practice = screen.getByRole('button', { name: /Tegundir efnahvarfa/ });
    const lab = screen.getByRole('button', { name: /Mælibekkurinn/ });
    expect(practice.textContent).toContain('Æfing');
    expect(lab.textContent).toContain('Tilraun');
    expect(practice.className).toContain('border-dashed');
    expect(lab.className).toContain('border-dashed');
    expect(screen.getByRole('button', { name: /Stig 1/ }).className).not.toContain('border-dashed');
  });
});
