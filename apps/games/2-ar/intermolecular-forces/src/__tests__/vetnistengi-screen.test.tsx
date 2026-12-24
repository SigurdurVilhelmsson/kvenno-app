// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { VetnistengiScreen } from '../components/VetnistengiScreen';
import {
  NONE_LABEL,
  NO_BOND,
  SHOWN_BOND,
  SLIP_TEXT,
  TURNED,
  VETNISTENGI_INTRO,
  VETNISTENGI_TITLE,
} from '../data/vetnistengi';
import { hydrogenBonds, nearestBond } from '../engine/vetnistengi';
import { clockPastNextGuard } from './next-guard-clock';
import {
  VETNISTENGI,
  atomButton,
  button,
  drawnBond,
  markedAtoms,
  noneButton,
  playVetnistengi,
  read,
  startVetnistengi,
} from './playthrough';

/**
 * Hvar verkar vetnistengið?: the student marks the two atoms a hydrogen bond acts between, or
 * says that none forms. One practice loop (docs/game-ux-standard.md): a first wrong try is told
 * what is wrong with the marking and never where the bond is, a right second try counts, and a
 * second wrong try draws the bond.
 */
clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => cleanup());

const verdict = (container: HTMLElement) =>
  container.querySelector('[role="group"][aria-label="Niðurstaða"]')?.textContent ??
  container.querySelector('[data-feedback]')?.textContent ??
  '';
const check = (container: HTMLElement) => button(container, 'Athuga') as HTMLButtonElement;
const tapAtoms = (container: HTMLElement, ...ids: string[]) =>
  ids.forEach((id) => fireEvent.click(atomButton(container, id)));

describe('the opening page', () => {
  it('states the two conditions and how the drawings read, then starts on Byrja', () => {
    const onBack = vi.fn();
    const { container } = render(<VetnistengiScreen onComplete={vi.fn()} onBack={onBack} />);
    const text = read(container);
    expect(container.querySelector('h1')?.textContent).toBe(VETNISTENGI_TITLE);
    expect(text).toContain(VETNISTENGI_INTRO.lead);
    for (const rule of VETNISTENGI_INTRO.rules) expect(text).toContain(rule.text);
    expect(text).toContain(VETNISTENGI_INTRO.drawing);
    expect(container.querySelector('[data-atom]')).toBeNull();
    fireEvent.click(button(container, 'Byrja'));
    expect(read(container)).toContain(VETNISTENGI[0].title);
    expect(container.querySelectorAll('[data-atom]')).toHaveLength(6);
  });
});

describe('marking', () => {
  it('needs two atoms or „ekkert“ before Athuga, and shows no bond before the check', () => {
    const { container } = startVetnistengi();
    expect(check(container).disabled).toBe(true);
    tapAtoms(container, 'a-h1');
    expect(check(container).disabled).toBe(true);
    tapAtoms(container, 'b-o');
    expect(check(container).disabled).toBe(false);
    expect(markedAtoms(container)).toEqual(['a-h1', 'b-o']);
    expect(drawnBond(container)).toBeNull();
  });

  it('unmarks on a second tap and lets a third atom take the first one’s place', () => {
    const { container } = startVetnistengi();
    tapAtoms(container, 'a-o', 'a-h1', 'a-o');
    expect(markedAtoms(container)).toEqual(['a-h1']);
    tapAtoms(container, 'b-o', 'b-h1');
    expect(markedAtoms(container).sort()).toEqual(['b-h1', 'b-o']);
  });

  it('holds either two atoms or „ekkert“, never both, and Hreinsa empties it', () => {
    const { container } = startVetnistengi();
    tapAtoms(container, 'a-h1', 'b-o');
    fireEvent.click(noneButton(container));
    expect(noneButton(container).textContent).toBe(NONE_LABEL);
    expect(noneButton(container).getAttribute('aria-pressed')).toBe('true');
    expect(markedAtoms(container)).toEqual([]);
    expect(check(container).disabled).toBe(false);
    tapAtoms(container, 'a-h1');
    expect(noneButton(container).getAttribute('aria-pressed')).toBe('false');
    expect(check(container).disabled).toBe(true);
    fireEvent.click(noneButton(container));
    fireEvent.click(button(container, 'Hreinsa'));
    expect(noneButton(container).getAttribute('aria-pressed')).toBe('false');
    expect(check(container).disabled).toBe(true);
    expect((button(container, 'Hreinsa') as HTMLButtonElement).disabled).toBe(true);
  });

  it('says what is marked to a screen reader, atom by atom', () => {
    const { container } = startVetnistengi();
    const status = () => container.querySelector('[data-marked]')?.textContent;
    expect(status()).toBe('Ekkert atóm merkt.');
    tapAtoms(container, 'a-h1', 'b-o');
    expect(status()).toBe('Merkt: Sameind 1 (H₂O): H bundið við O; Sameind 2 (H₂O): O.');
    fireEvent.click(noneButton(container));
    expect(status()).toBe('Valið: ekkert vetnistengi.');
    expect(atomButton(container, 'a-h1').getAttribute('aria-label')).toBe(
      'Sameind 1 (H₂O): H bundið við O'
    );
  });
});

describe('a right answer', () => {
  it('draws the student’s own bond and says why it acts there', () => {
    const { container } = startVetnistengi();
    tapAtoms(container, 'b-o', 'a-h1');
    fireEvent.click(check(container));
    expect(verdict(container)).toContain('Rétt!');
    expect(read(container)).toContain(VETNISTENGI[0].why);
    expect(read(container)).not.toContain(TURNED);
    expect(drawnBond(container)).not.toBeNull();
    // The drawing is settled: no atom can be marked now.
    expect((atomButton(container, 'a-o') as HTMLButtonElement).disabled).toBe(true);
    expect((noneButton(container) as HTMLButtonElement).disabled).toBe(true);
  });

  it('is right for any giver and taker, and says the molecules turn where they do not face', () => {
    const { container } = startVetnistengi();
    const [near] = [nearestBond(VETNISTENGI[0].pair)!];
    const other = hydrogenBonds(VETNISTENGI[0].pair).find(
      ([h, t]) => !(h === near[0] && t === near[1])
    )!;
    tapAtoms(container, ...other);
    fireEvent.click(check(container));
    expect(verdict(container)).toContain('Rétt!');
    expect(read(container)).toContain(TURNED);
    expect(drawnBond(container)).not.toBeNull();
  });

  it('is „ekkert“ where no bond can form, and then no bond is drawn', () => {
    const section = startVetnistengi();
    const { container } = section;
    const at = VETNISTENGI.findIndex((i) => i.id === 'metan-vatn');
    for (let i = 0; i < at; i++) {
      const [h, t] = nearestBond(VETNISTENGI[i].pair)!;
      tapAtoms(container, h, t);
      fireEvent.click(check(container));
      fireEvent.click(button(container, 'Næsta'));
    }
    expect(read(container)).toContain(VETNISTENGI[at].title);
    expect(markedAtoms(container)).toEqual([]);
    fireEvent.click(noneButton(container));
    fireEvent.click(check(container));
    expect(verdict(container)).toContain('Rétt!');
    expect(read(container)).toContain(VETNISTENGI[at].why);
    expect(drawnBond(container)).toBeNull();
  });
});

describe('a wrong answer', () => {
  it('is told what is wrong with the marking, keeps the marks, and shows no bond', () => {
    const { container } = startVetnistengi();
    // The O–H bond inside one water molecule.
    tapAtoms(container, 'a-o', 'a-h1');
    fireEvent.click(check(container));
    expect(verdict(container)).toContain('Rangt');
    expect(read(container)).toContain(SLIP_TEXT['samgilt-tengi']);
    expect(read(container)).not.toContain(VETNISTENGI[0].why);
    expect(read(container)).not.toContain(SHOWN_BOND);
    expect(drawnBond(container)).toBeNull();

    fireEvent.click(button(container, 'Reyna aftur'));
    expect(markedAtoms(container).sort()).toEqual(['a-h1', 'a-o']);
    expect(container.textContent).not.toContain(SLIP_TEXT['samgilt-tengi']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      `Sameindirnar: ${VETNISTENGI[0].title}`
    );
  });

  it('counts when the second try is right', () => {
    const run = playVetnistengi((index) => (index === 0 ? 'second' : 'correct'));
    expect(run.verdicts[0][0]).toContain('Rangt');
    expect(run.verdicts[0][1]).toContain('Rétt!');
    expect([run.correct, run.total]).toEqual([VETNISTENGI.length, VETNISTENGI.length]);
  });

  it('draws the bond after a second wrong try, and says so', () => {
    const { container } = startVetnistengi();
    tapAtoms(container, 'a-o', 'a-h1');
    fireEvent.click(check(container));
    fireEvent.click(button(container, 'Reyna aftur'));
    tapAtoms(container, 'a-o', 'a-h1', 'a-h1', 'b-h1');
    fireEvent.click(check(container));
    expect(verdict(container)).toContain('Rangt');
    expect(read(container)).toContain(`${SHOWN_BOND} ${VETNISTENGI[0].why}`);
    expect(drawnBond(container)).not.toBeNull();
    // Both tries are used: the only way on is the next pair.
    const labels = [...container.querySelectorAll('button')].map((el) => el.textContent?.trim());
    expect(labels).not.toContain('Reyna aftur');
    expect(labels).toContain('Næsta');
  });

  it('says that none forms after two wrong markings of a pair that makes no bond', () => {
    const run = playVetnistengi((index) =>
      VETNISTENGI[index].id === 'eter-eter' ? 'twice' : 'correct'
    );
    const at = VETNISTENGI.findIndex((i) => i.id === 'eter-eter');
    expect(run.verdicts[at][1]).toContain(`${NO_BOND} ${VETNISTENGI[at].why}`);
    expect(run.correct).toBe(VETNISTENGI.length - 1);
  });

  it('answers „ekkert“ on a pair that can bond by saying so, and nothing of where', () => {
    const { container } = startVetnistengi();
    fireEvent.click(noneButton(container));
    fireEvent.click(check(container));
    expect(verdict(container)).toContain('Rangt');
    expect(read(container)).toContain(SLIP_TEXT['getur-myndast']);
    expect(drawnBond(container)).toBeNull();
  });
});

describe('a whole run', () => {
  const PICKS = ['correct', 'wrong', 'second', 'twice'] as const;

  it('poses the eight pairs in their order and ends on the shared result, reported once', () => {
    const run = playVetnistengi((index) => PICKS[index % PICKS.length]);
    VETNISTENGI.forEach((item, index) => expect(run.prompts[index]).toContain(item.title));
    expect(run.reports).toBe(1);
    expect([run.correct, run.total]).toEqual([4, 8]);
    expect(run.result).toContain('4 af 8 rétt');
    expect(run.result).toContain('Til baka í valmynd');
    for (const text of [...run.prompts, ...run.verdicts.flat(), run.result]) {
      expect(text).not.toMatch(/\d+\s*stig\b/i);
      expect(text).not.toMatch(/\d\.\d/);
    }
  });

  it('never shows the reason or the bond before the item is settled', () => {
    playVetnistengi('second', {
      before: (index, container) => {
        expect(read(container)).not.toContain(VETNISTENGI[index].why);
        expect(drawnBond(container)).toBeNull();
      },
      after: (index, container) => {
        // The first verdict is wrong: still nothing of the answer.
        if (!read(container).includes('Rétt!')) {
          expect(read(container)).not.toContain(VETNISTENGI[index].why);
          expect(drawnBond(container)).toBeNull();
        }
      },
    });
  });

  it('starts again clean from the result', () => {
    const section = startVetnistengi();
    const { container } = section;
    for (const item of VETNISTENGI) {
      const bond = nearestBond(item.pair);
      if (bond) tapAtoms(container, ...bond);
      else fireEvent.click(noneButton(container));
      fireEvent.click(check(container));
      fireEvent.click(
        button(
          container,
          item === VETNISTENGI[VETNISTENGI.length - 1] ? 'Sjá niðurstöður' : 'Næsta'
        )
      );
    }
    expect(container.querySelector('[data-result]')?.textContent).toBe('8 af 8 rétt');
    fireEvent.click(button(container, 'Æfa aftur'));
    expect(read(container)).toContain(VETNISTENGI[0].title);
    expect(markedAtoms(container)).toEqual([]);
    expect(noneButton(container).getAttribute('aria-pressed')).toBe('false');
    expect(section.onComplete).toHaveBeenCalledTimes(1);
  });
});
