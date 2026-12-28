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
        title="1. Styrkur lausnar"
        subtitle="Títrunarferlar"
        onClick={onClick}
      />
    );
    const card = screen.getByRole('button', { name: /1. Styrkur lausnar/ });
    expect(card.textContent).not.toContain('✓');
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <MenuCard
        tone={1}
        icon="📈"
        title="1. Styrkur lausnar"
        result="6 af 8 rétt"
        onClick={onClick}
      />
    );
    expect(screen.getByText('✓ 6 af 8 rétt')).toBeTruthy();
  });

  it('colours the result green only when all of it was right, and ticks no empty score', () => {
    const chip = (result: string) => {
      cleanup();
      render(<MenuCard tone={1} icon="⚖️" title="1. Mólmassi" result={result} />);
      return document.querySelector<HTMLElement>('[data-result-chip]')!;
    };
    for (const whole of ['8 af 8 rétt', 'Lokið']) {
      expect(chip(whole).className, whole).toMatch(/green/);
      expect(chip(whole).textContent).toBe(`✓ ${whole}`);
    }
    expect(chip('6 af 8 rétt').className).not.toMatch(/green/);
    expect(chip('6 af 8 rétt').textContent).toBe('✓ 6 af 8 rétt');
    expect(chip('0 af 8 rétt').className).not.toMatch(/green/);
    expect(chip('0 af 8 rétt').textContent).toBe('0 af 8 rétt');
  });

  it('keeps one colour per number, whatever the game teaches there', () => {
    render(
      <>
        <MenuCard tone={2} icon="💡" title="2. Hve mikið myndast?" />
        <MenuCard tone={2} icon="📐" title="2. Stuðlar í keðju" />
      </>
    );
    const [first, second] = screen.getAllByRole('button');
    expect(first.className).toContain('border-green-400');
    expect(second.className).toBe(first.className);
  });
});

describe('the mark for material beyond the course', () => {
  it('stands on a card only when the card says so, and is part of its name', () => {
    render(
      <>
        <MenuCard tone={3} icon="⚖️" title="3. Stilla redox-jöfnur" extra />
        <MenuCard tone={2} icon="🧩" title="2. Greina redox-hvörf" />
      </>
    );
    const marked = screen.getByRole('button', { name: /3. Stilla redox-jöfnur/ });
    const plain = screen.getByRole('button', { name: /2. Greina redox-hvörf/ });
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

describe('the four kinds of card beside the sections', () => {
  it('draws Kanna and Nærmynd amber, each with its own icon, in every game', () => {
    render(
      <>
        <MenuCard tone="kanna" title="Kanna" />
        <MenuCard tone="naermynd" title="Nærmynd" />
        <MenuCard tone={1} icon="📈" title="1. Styrkur lausnar" />
      </>
    );
    const [kanna, naermynd, part1] = screen.getAllByRole('button');
    expect(kanna.textContent).toBe('🔎Kanna');
    expect(naermynd.textContent).toBe('🔬Nærmynd');
    expect(kanna.className).toContain('border-amber-400');
    expect(naermynd.className).toBe(kanna.className);
    expect(part1.className).toContain('border-blue-400');
  });

  it('writes the kind above a title that does not name it, and nowhere else', () => {
    render(
      <>
        <MenuCard tone="kanna" title="Tveir kvarðar" />
        <MenuCard tone="kanna" title="Kanna leysni" />
        <MenuCard tone="aefing" icon="✏️" title="Tegundir efnahvarfa" />
        <MenuCard tone="tilraun" title="Mælitilraunin" />
        <MenuCard tone={1} icon="📈" title="1. Mólmassi" />
      </>
    );
    expect(screen.getAllByRole('button').map((card) => card.textContent)).toEqual([
      '🔎KannaTveir kvarðar',
      '🔎Kanna leysni',
      '✏️ÆfingTegundir efnahvarfa',
      '🧪TilraunMælitilraunin',
      '📈1. Mólmassi',
    ]);
  });

  it('marks a practice and an experiment with a dashed border', () => {
    render(
      <>
        <MenuCard tone="aefing" icon="✏️" title="Tegundir efnahvarfa" />
        <MenuCard tone="tilraun" title="Mælitilraunin" />
        <MenuCard tone={1} icon="📈" title="1. Mólmassi" />
      </>
    );
    const [practice, lab, part1] = screen.getAllByRole('button');
    expect(practice.className).toContain('border-dashed');
    expect(lab.className).toContain('border-dashed');
    expect(part1.className).not.toContain('border-dashed');
  });
});
