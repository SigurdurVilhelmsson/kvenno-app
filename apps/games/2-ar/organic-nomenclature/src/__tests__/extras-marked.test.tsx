// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EXTRAS_NOTE, EXTRAS_OPEN, EXTRA_LABEL } from '@shared/components';

import { LEVEL3_CHALLENGES, LEVEL3_EXTRA_ITEMS, LEVEL3_ITEMS, Level3 } from '../components/Level3';
import {
  advance,
  answerThrough,
  check,
  clockPastGuards,
  onward,
  begin,
  openLevel3Extras,
  pick,
  position,
  press,
  questionText,
  throughLevel3Teaching,
  verdictText,
} from './play';

/**
 * Stig 3 and its Ítarefni. The course teaches five families with oxygen (alkóhól, aldehýð,
 * ketón, karboxýlsýra, ester); ethers, amines, amides and cis and trans "are added in the
 * elective course on organic and biochemistry" (Siggi, 2026-12-23). His ruling on such items
 * the same day: "Each level counts its taught items only … The Ítarefni items follow, marked,
 * and a student may stop before them."
 *
 * So Stig 3 teaches and asks the five families and ends `N af 11 rétt`. Its result offers
 * the Ítarefni: two pages and seven questions, each with the mark at its heading, never
 * counted, leading back to the same result.
 */

clockPastGuards();
afterEach(cleanup);

const TAUGHT_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14];
const EXTRA_IDS = [11, 12, 13, 15, 16, 17, 18];
/** A word of the families and the isomers the course leaves out. */
const BEYOND = /eter|amín|amíð|cis-|trans-|metoxý|etoxý/i;

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<Level3 onComplete={onComplete} onBack={onBack} />);
  const ui = within(container);
  throughLevel3Teaching(ui);
  return {
    container,
    ui,
    onComplete,
    onBack,
    result: () => container.querySelector('[data-result]')?.textContent ?? null,
    heading: () => container.querySelector('h2')?.textContent ?? '',
    mark: () => container.querySelector('[data-extra-mark]')?.textContent ?? null,
    groups: () =>
      [...container.querySelectorAll('[data-reference-group]')].map((cell) =>
        cell.getAttribute('data-reference-group')!
      ),
  };
}
const answerOf = (id: number) => LEVEL3_CHALLENGES.find((c) => c.id === id)!.correctAnswer;

describe('which questions are which', () => {
  it('counts the eleven on the five taught families, the ester among them', () => {
    expect(LEVEL3_ITEMS.map((item) => item.id)).toEqual(TAUGHT_IDS);
    expect(LEVEL3_EXTRA_ITEMS.map((item) => item.id)).toEqual(EXTRA_IDS);
    expect(LEVEL3_CHALLENGES.filter((c) => c.extra).map((c) => c.id)).toEqual(EXTRA_IDS);
    expect(answerOf(14)).toBe('metýletanat');
  });

  it('asks nothing of the Ítarefni in a counted question, its options or its reasons', () => {
    for (const item of LEVEL3_ITEMS) {
      const texts = [item.question, ...item.options.flatMap((o) => [o.text, o.explanation])];
      for (const text of texts) expect(text, `question ${item.id}`).not.toMatch(BEYOND);
    }
  });

  it('asks about every family and isomer of the Ítarefni', () => {
    const answers = LEVEL3_EXTRA_ITEMS.map(
      (item) => item.options.find((option) => option.correct)!.text
    );
    expect(answers.join(' | ')).toMatch(/Eter.*Amíð.*etoxýetan.*dímetýlamín.*cis-bút-2-en/);
  });
});

describe('the counted questions', () => {
  it('are numbered out of eleven, carry no mark, and end in the result', () => {
    const { container, ui, onComplete, result, mark } = open();
    TAUGHT_IDS.forEach((id, i) => {
      expect(position(container)).toBe(`${i + 1}/11`);
      expect(mark()).toBeNull();
      expect(result()).toBeNull();
      pick(container, answerOf(id));
      check(ui);
      expect(verdictText(container)).toMatch(/Rétt!/);
      const last = i === TAUGHT_IDS.length - 1;
      expect(ui.queryByRole('button', { name: 'Sjá niðurstöður' }) !== null).toBe(last);
      advance(ui);
    });
    expect(result()).toBe('11 af 11 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(11, 11);
  });

  it('have the five taught groups in the table under them, and no other', () => {
    const { groups } = open();
    expect(groups()).toEqual(['Alkóhól', 'Aldehýð', 'Ketón', 'Karboxýlsýra', 'Ester']);
  });
});

describe('the result', () => {
  it('offers the Ítarefni, and lets a student leave without it', () => {
    const { container, ui, onBack } = open();
    answerThrough(ui, container, 11);
    const box = container.querySelector('[data-result-extras]');
    expect(box?.textContent).toContain(EXTRAS_NOTE);
    expect(box?.querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    expect(ui.getByRole('button', { name: EXTRAS_OPEN })).toBeTruthy();
    press(ui, 'Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('the Ítarefni', () => {
  it('opens on its two pages, each marked at its heading', () => {
    const { container, ui, heading, result } = open();
    answerThrough(ui, container, 11);
    press(ui, EXTRAS_OPEN);
    expect(result()).toBeNull();
    expect(heading()).toContain('Eter, amín og amíð');
    expect(container.querySelector('h2 [data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    expect(
      [...container.querySelectorAll('[data-group-card]')].map((card) =>
        card.getAttribute('data-group-card')!.replace(/ .*/, '')
      )
    ).toEqual(['Eter', 'Amín', 'Amíð']);
    onward(ui);
    expect(heading()).toContain('Cis og trans');
    expect(container.querySelector('h2 [data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    begin(ui);
    expect(container.querySelectorAll('[role="radio"]')).toHaveLength(4);
  });

  it('asks seven marked questions, numbered out of seven, and leads back to the same result', () => {
    const { container, ui, onComplete, result, mark, groups } = open();
    // One counted question answered wrong, so the result is not a full one.
    TAUGHT_IDS.forEach((id, i) => {
      const wrong = LEVEL3_ITEMS[i].options.find((option) => !option.correct)!.text;
      pick(container, i === 3 ? wrong : answerOf(id));
      check(ui);
      advance(ui);
    });
    expect(result()).toBe('10 af 11 rétt');

    openLevel3Extras(ui);
    EXTRA_IDS.forEach((id, i) => {
      expect(result()).toBeNull();
      expect(position(container)).toBe(`${i + 1}/7`);
      expect(mark()).toBe(EXTRA_LABEL);
      expect(questionText(container)).toContain(LEVEL3_EXTRA_ITEMS[i].question);
      // The table to look things up in now holds all eight groups.
      expect(groups()).toHaveLength(8);
      pick(container, answerOf(id));
      check(ui);
      expect(verdictText(container)).toMatch(/Rétt!/);
      advance(ui);
    });

    // Seven more right answers, and the count is where it was. Nothing was reported again.
    expect(result()).toBe('10 af 11 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(10, 11);
  });

  it('gives a wrong first try a second one there too, and prints the answer after it', () => {
    const { container, ui } = open();
    answerThrough(ui, container, 11);
    openLevel3Extras(ui);
    const first = LEVEL3_EXTRA_ITEMS[0];
    const [wrongA, wrongB] = first.options.filter((option) => !option.correct);
    pick(container, wrongA.text);
    check(ui);
    expect(verdictText(container)).toMatch(/Rangt/);
    expect(verdictText(container)).not.toContain('Rétt svar');
    press(ui, 'Reyna aftur');
    pick(container, wrongB.text);
    check(ui);
    expect(verdictText(container)).toContain(answerOf(first.id));
  });

  it('can be opened again from the result, from its first page', () => {
    const { container, ui, heading } = open();
    answerThrough(ui, container, 11);
    openLevel3Extras(ui);
    answerThrough(ui, container, 7);
    press(ui, EXTRAS_OPEN);
    expect(heading()).toContain('Eter, amín og amíð');
  });

  it('gives way to the counted questions on `Æfa aftur`, with no page to read again', () => {
    const { container, ui, onComplete, result, mark } = open();
    answerThrough(ui, container, 11);
    openLevel3Extras(ui);
    answerThrough(ui, container, 7);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(result()).toBeNull();
    expect(position(container)).toBe('1/11');
    expect(mark()).toBeNull();
    expect(questionText(container)).toContain(LEVEL3_ITEMS[0].question);
    TAUGHT_IDS.forEach((id) => {
      pick(container, answerOf(id));
      check(ui);
      advance(ui);
    });
    expect(result()).toBe('11 af 11 rétt');
    // The second run is a result of its own.
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(onComplete).toHaveBeenLastCalledWith(11, 11);
  });
});
