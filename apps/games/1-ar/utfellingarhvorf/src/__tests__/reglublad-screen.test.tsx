import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Reglublad, ReglubladTafla } from '../components/Reglublad';
import { LADDER_STEPS } from '../components/SkiljaLadder';
import { SKILJA_PAGES, SkiljaScreen, skiljaBar } from '../components/SkiljaScreen';
import { FAMILIES, OFF_SHEET, SHEET, missLine, ruleSentence, judge } from '../data/reglublad';
import { clockPastNextGuard } from './next-guard-clock';
import { check, chip, currentFamily, throughSheet, writeRule } from './reglublad-play';

/**
 * The rule sheet played through its real buttons. A rule is a control that
 * stays live: a miss is a `Rangt` that names no salt and goes when the rule is
 * changed, the row keeps `Athuga`, and only the right rule is committed. So
 * nothing is counted, and no number of misses ends an item.
 *
 * Queries are scoped to the render's container because the repo runs vitest
 * with `retry: 2`.
 */

clockPastNextGuard();
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  // Frames run at once, so where focus goes after `Athuga` can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
});

const TOTAL = SHEET.length + 1 + LADDER_STEPS;

function openSheet() {
  const onDone = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<Reglublad bar={skiljaBar(onBack)} first={1} onDone={onDone} />);
  return { container, page: within(container), onDone, onBack };
}

const position = (container: HTMLElement) =>
  container.querySelector(`[aria-label$=" af ${TOTAL}"]`)?.getAttribute('aria-label');
const panel = (container: HTMLElement) => container.querySelector('.feedback-panel');
const sentence = (container: HTMLElement) =>
  container.querySelector('[aria-live="polite"]')?.textContent;
const button = (page: ReturnType<typeof within>, name: string) =>
  page.queryByRole('button', { name });

const HALIDES = SHEET.find((family) => family.rule.id === 'halid')!;

/** Leaves the families before `family`, each with its right rule. */
function goTo(container: HTMLElement, family: (typeof SHEET)[number]) {
  for (const before of SHEET) {
    if (before === family) return;
    writeRule(container, before, before.answer!);
    check(container);
    fireEvent.click(within(container).getByRole('button', { name: 'Næsta' }));
  }
}

describe('a rule of the sheet', () => {
  it('opens with the salts in two lists and nothing chosen', () => {
    const { container, page } = openSheet();
    const first = SHEET[0];

    expect(page.getByRole('heading', { level: 1 }).textContent).toBe(
      '1. Leysnireglur og jónajöfnur'
    );
    expect(position(container)).toBe(`1 af ${TOTAL}`);
    expect(page.getByRole('heading', { level: 2 }).textContent).toBe('Reglublaðið');
    expect(currentFamily(container)).toBe(first);

    // Every salt of the family is in one of the two lists, once.
    const listed = [...container.querySelectorAll('li')].map((li) => li.textContent);
    expect(listed.sort()).toEqual(first.seen.map((s) => s.salt.formula).sort());

    // One chip for each ion the family's salts are made with.
    expect(page.getAllByRole('checkbox').map((box) => box.textContent)).toEqual(
      first.partners.map((ion) => ion.formula)
    );
    for (const box of page.getAllByRole('checkbox')) {
      expect(box.getAttribute('aria-checked')).toBe('false');
    }
    for (const word of page.getAllByRole('radio')) {
      expect(word.getAttribute('aria-checked')).toBe('false');
    }

    // No word yet: a gap in the sentence, and nothing to check.
    expect(sentence(container)).toBe(ruleSentence(first, { soluble: null, exceptions: [] }));
    expect(sentence(container)).toContain('___');
    expect(page.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    expect(panel(container)).toBeNull();
  });

  it('says where the salts come from on the first rule only', () => {
    const { container } = openSheet();
    expect(container.textContent).toContain('úr glösunum í Kanna');
    goTo(container, SHEET[1]);
    expect(container.textContent).not.toContain('úr glösunum í Kanna');
    expect(container.textContent).toContain('Skrifaðu regluna sem þessi sölt fylgja');
  });

  it('the controls read as the sentence: the family, the word, the exceptions', () => {
    const { container, page } = openSheet();
    goTo(container, HALIDES);
    expect(page.getByRole('radiogroup', { name: 'Klóríð og joðíð eru' })).toBeTruthy();
    expect(page.getByRole('group', { name: /^nema með/ })).toBeTruthy();
    expect(page.getAllByRole('radio').map((word) => word.textContent)).toEqual([
      'auðleystleysast upp í vatni',
      'torleystmynda botnfall',
    ]);
  });

  it('a list with no salt in it says so on one line', () => {
    const { container } = openSheet();
    const first = SHEET[0];
    expect(first.seen.every((seen) => seen.dissolved)).toBe(true);
    expect(container.textContent).toContain('Mynduðu botnfall: ekkert salt.');
    expect(container.querySelectorAll('ul')).toHaveLength(1);
  });

  it('on a phone the sentence is written out once the rule is right, in place of the controls', () => {
    const { container, page } = openSheet();
    goTo(container, HALIDES);
    const written = () => container.querySelector('[aria-live="polite"]')!.parentElement!;
    const controls = () => page.getByRole('radiogroup').parentElement!.parentElement!;

    // Until then a phone shows the controls alone; a screen reader hears the sentence.
    expect(written().className).toContain('phone:sr-only');
    expect(controls().className).not.toContain('phone:hidden');

    writeRule(container, HALIDES, { soluble: false, exceptions: [] });
    check(container);
    expect(written().className).toContain('phone:sr-only');

    writeRule(container, HALIDES, HALIDES.answer!);
    check(container);
    expect(written().className).not.toContain('phone:sr-only');
    expect(controls().className).toContain('phone:hidden');
  });

  it('the written sentence takes its place in one step, with reduced motion too', () => {
    // With reduced motion the site gives every element a transition of 0,01 ms.
    // A box leaving its hidden state then keeps that state's margin and border
    // for one frame, a line of text short on a narrow phone, and the frame
    // measures the page in that frame: `Næsta` ended below the screen.
    const { container } = openSheet();
    const written = container.querySelector('[aria-live="polite"]')!.parentElement!;
    expect(written.className.split(/\s+/)).toContain('transition-none');
  });

  it('writes the sentence as the word and the exceptions are chosen', () => {
    const { container } = openSheet();
    goTo(container, HALIDES);

    writeRule(container, HALIDES, { soluble: true, exceptions: [] });
    expect(sentence(container)).toBe('Klóríð og joðíð eru auðleyst. Engar undantekningar.');

    fireEvent.click(chip(container, 'Pb²⁺'));
    fireEvent.click(chip(container, 'Ag⁺'));
    // In the order of the chips, whichever was tapped first.
    expect(sentence(container)).toBe('Klóríð og joðíð eru auðleyst. Undantekningar: Ag⁺ og Pb²⁺.');

    fireEvent.click(chip(container, 'Pb²⁺'));
    expect(sentence(container)).toBe('Klóríð og joðíð eru auðleyst. Undantekning: Ag⁺.');
  });

  it('a miss says how the rule fails, names no salt, and leaves the rule open', () => {
    const { container, page } = openSheet();
    goTo(container, HALIDES);

    // Soluble with no exception: the two solids are called soluble.
    const built = { soluble: true, exceptions: [] };
    writeRule(container, HALIDES, built);
    check(container);

    const text = panel(container)!.textContent!;
    expect(text).toContain('Rangt');
    expect(text).toContain(missLine(judge(HALIDES, built) as never));
    expect(text).toContain('ættu 2 sölt sem mynduðu botnfall að leysast upp');
    // The verdict gives away neither a salt nor an ion.
    const verdict = text.replace('Rangt', '');
    for (const seen of HALIDES.seen) expect(verdict).not.toContain(seen.salt.formula);
    for (const ion of HALIDES.partners) expect(verdict).not.toContain(ion.formula);

    // Nothing was closed: the row still says Athuga, with no second-try button.
    expect(button(page, 'Athuga')).not.toBeNull();
    expect(button(page, 'Reyna aftur')).toBeNull();
    expect(button(page, 'Næsta')).toBeNull();
    expect(chip(container, 'Ag⁺')).toHaveProperty('disabled', false);
  });

  it('focus goes to the verdict after a miss, and the verdict goes when the rule changes', () => {
    const { container, page } = openSheet();
    goTo(container, HALIDES);
    writeRule(container, HALIDES, { soluble: true, exceptions: ['Ag⁺'] });
    check(container);

    const group = page.getByRole('group', { name: 'Niðurstaða' });
    expect(document.activeElement).toBe(group);

    // A tap that does not move focus (as in Safari) must not drop it on <body>.
    fireEvent.click(chip(container, 'Pb²⁺'));
    expect(panel(container)).toBeNull();
    expect(document.activeElement).toBe(page.getByRole('group', { name: 'Reglan þín' }));

    // The rule is now right.
    check(container);
    expect(panel(container)!.textContent).toContain('Rétt!');
  });

  it('the verdict goes when the word is changed, too', () => {
    const { container, page } = openSheet();
    goTo(container, HALIDES);
    writeRule(container, HALIDES, { soluble: true, exceptions: [] });
    check(container);
    expect(panel(container)!.textContent).toContain('Rangt');

    fireEvent.click(page.getByRole('radio', { name: /^torleyst/ }));
    expect(panel(container)).toBeNull();
    expect(button(page, 'Athuga')).not.toBeNull();
  });

  it('a rule that fits but needs more exceptions is sent back to be turned round', () => {
    const { container } = openSheet();
    goTo(container, HALIDES);
    const reversed = HALIDES.fits.insoluble!;
    expect(reversed.exceptions.length).toBeGreaterThan(HALIDES.answer!.exceptions.length);

    writeRule(container, HALIDES, reversed);
    check(container);
    const text = panel(container)!.textContent!;
    expect(text).toContain('Rangt');
    expect(text).toContain(`undantekningarnar eru ${reversed.exceptions.length}`);
    expect(text).toContain('Sé reglunni snúið við');
  });

  it('the right rule is committed: Rétt!, the rule closed, and Næsta', () => {
    const { container, page } = openSheet();
    goTo(container, HALIDES);
    writeRule(container, HALIDES, HALIDES.answer!);
    check(container);

    expect(panel(container)!.textContent).toContain('Rétt!');
    expect(panel(container)!.textContent).toContain(
      `Reglan þín passar við öll ${HALIDES.seen.length} söltin`
    );
    expect(button(page, 'Athuga')).toBeNull();
    expect(button(page, 'Næsta')).not.toBeNull();
    for (const box of page.getAllByRole('checkbox')) expect(box).toHaveProperty('disabled', true);
    for (const word of page.getAllByRole('radio')) expect(word).toHaveProperty('disabled', true);
    // What was written stays on screen.
    expect(sentence(container)).toBe(ruleSentence(HALIDES, HALIDES.answer!));
    expect(document.activeElement).toBe(page.getByRole('group', { name: 'Niðurstaða' }));
  });

  it('no number of misses ends a rule or is counted', () => {
    const { container, page } = openSheet();
    goTo(container, HALIDES);

    // Every rule that can be built but the right one, each checked.
    const partners = HALIDES.partners.map((ion) => ion.formula);
    let misses = 0;
    for (const soluble of [true, false]) {
      for (const except of [[], partners.slice(0, 1), partners.slice(0, 3), partners]) {
        const built = { soluble, exceptions: except };
        if (judge(HALIDES, built).kind === 'right') continue;
        writeRule(container, HALIDES, built);
        check(container);
        expect(panel(container)!.textContent).toContain('Rangt');
        expect(button(page, 'Athuga')).not.toBeNull();
        expect(button(page, 'Næsta')).toBeNull();
        misses += 1;
      }
    }
    expect(misses).toBeGreaterThan(5);
    expect(container.textContent).not.toMatch(/\d+ af \d+ rétt/);
    expect(container.textContent).not.toContain('Rétt svar');

    writeRule(container, HALIDES, HALIDES.answer!);
    check(container);
    expect(panel(container)!.textContent).toContain('Rétt!');
  });
});

describe('the sheet', () => {
  it('takes the families in the order of the book, then hands on', () => {
    const { container, page, onDone } = openSheet();

    SHEET.forEach((family, index) => {
      expect(currentFamily(container)).toBe(family);
      expect(position(container)).toBe(`${index + 1} af ${TOTAL}`);
      writeRule(container, family, family.answer!);
      check(container);
      // The book's table follows the last rule, not a result.
      expect(button(page, 'Sjá niðurstöður')).toBeNull();
      expect(onDone).not.toHaveBeenCalled();
      fireEvent.click(page.getByRole('button', { name: 'Næsta' }));
    });

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('starts each rule empty', () => {
    const { container, page } = openSheet();
    // Each rule is left with every ion it shares with a later one ticked, so
    // a tick carried over would show: the halides and the last group share Ag⁺.
    for (const family of SHEET) {
      expect(currentFamily(container)).toBe(family);
      for (const box of page.getAllByRole('checkbox')) {
        expect(box.getAttribute('aria-checked')).toBe('false');
      }
      for (const word of page.getAllByRole('radio')) {
        expect(word.getAttribute('aria-checked')).toBe('false');
      }
      expect(sentence(container)).toContain('___');
      // Nothing is said of the exceptions before the student has said anything.
      expect(sentence(container)).not.toContain('undantekningar');
      expect(panel(container)).toBeNull();

      writeRule(container, family, family.answer!);
      check(container);
      fireEvent.click(page.getByRole('button', { name: 'Næsta' }));
    }
  });

  it('brings each new rule up with focus on it, never on <body>', () => {
    // The frame moves focus to a new item only when it sees the item change,
    // so the item is not built anew for each rule.
    const { container, page } = openSheet();
    for (const family of SHEET.slice(0, -1)) {
      writeRule(container, family, family.answer!);
      check(container);
      fireEvent.click(page.getByRole('button', { name: 'Næsta' }));
      const start = container.querySelector('[data-item-start]');
      expect(start).not.toBeNull();
      expect(document.activeElement).toBe(start);
    }
  });

  it('goes back to the menu from the bar', () => {
    const { page, onBack } = openSheet();
    fireEvent.click(page.getByRole('button', { name: /Til baka/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('the sheet beside the table of the book', () => {
  function openTable() {
    const onNext = vi.fn();
    const { container } = render(
      <ReglubladTafla bar={skiljaBar(vi.fn())} first={SHEET.length + 1} onNext={onNext} />
    );
    return { container, page: within(container), onNext };
  }

  it('has a row for every rule of the book, in its order', () => {
    const { container, page } = openTable();
    expect(position(container)).toBe(`${SHEET.length + 1} af ${TOTAL}`);
    expect(page.getByRole('heading', { level: 2 })).toBeTruthy();

    const rows = [...container.querySelectorAll('li')];
    expect(rows).toHaveLength(FAMILIES.length);
    rows.forEach((row, index) => {
      const family = FAMILIES[index];
      expect(row.textContent).toContain(family.rule.text);
      expect(row.textContent).toContain(family.rule.exceptionText);
    });
  });

  it("sets the student's rule beside the book's, and says which rules the bench left open", () => {
    const { container } = openTable();
    const rows = [...container.querySelectorAll('li')];

    FAMILIES.forEach((family, index) => {
      const text = rows[index].textContent!;
      if (family.answer) {
        expect(text).toContain('Þú skrifaðir');
        expect(text).toContain(ruleSentence(family, family.answer));
        expect(text).not.toContain('sker ekki úr');
      } else {
        expect(OFF_SHEET).toContain(family);
        expect(text).toContain('Sést ekki af glösunum');
        expect(text).not.toContain('Þú skrifaðir');
        // Its salts say why: as many each way.
        for (const seen of family.seen) expect(text).toContain(seen.salt.formula);
        const dissolved = family.seen.filter((s) => s.dissolved).length;
        expect(family.seen.length - dissolved).toBe(dissolved);
      }
    });
    // Both kinds are on the page.
    expect(OFF_SHEET.length).toBeGreaterThan(0);
  });

  it('goes on with Áfram', () => {
    const { page, onNext } = openTable();
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});

describe('Part 1 as a whole', () => {
  it('runs one count of pages over the sheet, the table and the three equations', () => {
    // Five rules, the table beside them, three equations.
    expect(SKILJA_PAGES).toBe(TOTAL);
    const onComplete = vi.fn();
    const { container } = render(<SkiljaScreen onComplete={onComplete} onBack={vi.fn()} />);
    const page = within(container);

    expect(position(container)).toBe(`1 af ${TOTAL}`);
    throughSheet(container);

    // The table of the book.
    expect(position(container)).toBe(`${SHEET.length + 1} af ${TOTAL}`);
    expect(container.querySelectorAll('li')).toHaveLength(FAMILIES.length);
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));

    // The three equations, one rung at a time.
    expect(page.getByRole('heading', { name: 'Þrjár jöfnur, ein saga' })).toBeTruthy();
    for (let rung = 0; rung < LADDER_STEPS; rung += 1) {
      expect(position(container)).toBe(`${SHEET.length + 2 + rung} af ${TOTAL}`);
      if (rung < LADDER_STEPS - 1) fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    expect(position(container)).toBe(`${TOTAL} af ${TOTAL}`);

    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(page.getByRole('button', { name: 'Byrja' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    // Nothing in part 1 is counted.
    expect(container.textContent).not.toMatch(/\d+ af \d+ rétt/);
  });

  it('each part opens with focus on the bar, at the top', () => {
    const { container } = render(<SkiljaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const page = within(container);
    throughSheet(container);
    expect(document.activeElement).toBe(page.getByRole('heading', { level: 1 }));
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    expect(document.activeElement).toBe(page.getByRole('heading', { level: 1 }));
  });
});
