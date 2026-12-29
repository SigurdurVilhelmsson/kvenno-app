// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HEILDAR_TITLE, HeildarjafnaScreen } from '../components/HeildarjafnaScreen';
import { ACID_REACTIONS, BASE_REACTIONS, type Medium, type Reaction } from '../data/heildarjofnur';
import { write, type Equation } from '../engine/heildarjafna';

/**
 * Whole equations in acid and in base, played through the real buttons: the page to try things
 * on, the worked example, and the practice with a right run, a slip, an equation that holds but
 * is not finished, and a second wrong try.
 */
let now = 0;
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  // Every button that follows a commit ignores a press for 400 ms.
  now = 1_000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(Date, 'now').mockImplementation(() => now);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const later = () => {
  now += 1_000;
};
const press = (name: string | RegExp, times = 1) => {
  for (let i = 0; i < times; i += 1) {
    later();
    fireEvent.click(screen.getByRole('button', { name }));
  }
};
const next = () => press(/^(Næsta|Sjá niðurstöður)$/);
const written = () => document.querySelector('[data-written]')?.textContent;
const step = () => document.querySelector('[data-step]')?.getAttribute('data-step');
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent ?? '';

const SIDE = { left: 'vinstra megin', right: 'hægra megin' } as const;

/** Presses + until every stepper on screen stands at what the equation says. */
function build(goal: Equation) {
  for (const side of ['left', 'right'] as const) {
    for (const [formula, n] of Object.entries(goal[side])) {
      const box = screen.queryByRole('group', { name: `${formula} ${SIDE[side]}` });
      if (!box) continue;
      const there = Number(box.querySelector('strong')!.textContent);
      for (let i = there; i < n; i += 1) {
        fireEvent.click(within(box).getByRole('button', { name: /^Fjölga/ }));
      }
    }
  }
}

function answerRight({ solved, reduction }: Reaction) {
  switch (step()) {
    case 'oxari':
      fireEvent.click(screen.getByRole('radio', { name: reduction.from }));
      break;
    case 'oxun':
      build(solved.oxidation);
      break;
    case 'afoxun':
      build(solved.reduction);
      break;
    case 'margfaldarar':
      press('Fjölga: oxun margfölduð með', solved.times.oxidation);
      press('Fjölga: afoxun margfölduð með', solved.times.reduction);
      break;
    case 'summa':
      build(solved.acid);
      break;
    case 'basi':
      build(solved.basic);
  }
  press('Athuga');
}

function open(medium: Medium) {
  const onComplete = vi.fn();
  render(<HeildarjafnaScreen medium={medium} onComplete={onComplete} onBack={() => {}} />);
  return onComplete;
}

function toPractice(medium: Medium) {
  const onComplete = open(medium);
  if (medium === 'syra') {
    press('Fjölga: H₂O hægra megin', 3);
    press('Fjölga: H⁺ vinstra megin', 6);
    press('Fjölga: e⁻ vinstra megin', 6);
  } else {
    press('Fjölga: OH⁻ báðum megin', 2);
  }
  press('Áfram');
  press('Byrja');
  return onComplete;
}

describe('the page to try things on', () => {
  it('names the order once the half-reaction is balanced, and not before', () => {
    open('syra');
    press('Fjölga: H₂O hægra megin', 3);
    press('Fjölga: H⁺ vinstra megin', 6);
    press('Fjölga: e⁻ vinstra megin', 5);
    expect(document.querySelector('[data-found]')).toBeNull();
    press('Fjölga: e⁻ vinstra megin');
    expect(written()).toBe('BrO₃⁻ + 6H⁺ + 6e⁻ → Br⁻ + 3H₂O');
    expect(document.querySelector('[data-found]')?.textContent).toContain('fyrst O, svo H');
  });

  it('asks for the finished equation where something stands on both sides', () => {
    open('syra');
    press('Fjölga: H₂O vinstra megin');
    press('Fjölga: H₂O hægra megin', 4);
    press('Fjölga: H⁺ vinstra megin', 6);
    press('Fjölga: e⁻ vinstra megin', 6);
    expect(document.querySelector('[data-found]')).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('það má stytta');
    press('Fækka: H₂O vinstra megin');
    press('Fækka: H₂O hægra megin');
    expect(document.querySelector('[data-found]')).not.toBeNull();
  });

  it('turns H⁺ into water with OH⁻, and more OH⁻ changes nothing in the end', () => {
    open('basi');
    press('Fjölga: OH⁻ báðum megin');
    expect(document.querySelector('[data-found]')).toBeNull();
    press('Fjölga: OH⁻ báðum megin');
    expect(written()).toBe('ClO⁻ + H₂O + 2e⁻ → Cl⁻ + 2OH⁻');
    expect(document.querySelector('[data-found]')).not.toBeNull();
    press('Fjölga: OH⁻ báðum megin', 2);
    expect(written()).toBe('ClO⁻ + H₂O + 2e⁻ → Cl⁻ + 2OH⁻');
  });
});

describe('the practice', () => {
  it.each([
    ['syra', ACID_REACTIONS],
    ['basi', BASE_REACTIONS],
  ] as const)('%s can be answered right through the buttons, every step', (medium, reactions) => {
    const onComplete = toPractice(medium);
    for (const reaction of reactions) {
      for (let i = 0; i < 5; i += 1) {
        const at = `${reaction.id} ${step()}`;
        answerRight(reaction);
        expect(verdict(), at).toContain('Rétt');
        next();
      }
    }
    expect(screen.getByRole('heading', { name: HEILDAR_TITLE[medium] })).toBeTruthy();
    expect(document.querySelector('[data-result]')?.textContent).toBe('15 af 15 rétt');
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(15, 15);
  });

  it('says what is off in the student’s own half, gives the count, and prints it after a second try', () => {
    toPractice('basi');
    // Zn(OH)₂ and the rest come later: the first half is SO₃²⁻ to SO₄²⁻.
    press('Athuga');
    expect(verdict()).toContain('Fjöldi O-atóma stemmir ekki: 3 vinstra megin en 4 hægra megin.');
    expect(verdict()).not.toContain('Rétt svar');
    expect(screen.getByRole('table')).toBeTruthy();
    press('Reyna aftur');
    press('Fjölga: H₂O vinstra megin');
    press('Fjölga: H⁺ hægra megin', 2);
    press('Fjölga: e⁻ vinstra megin', 2);
    press('Athuga');
    expect(verdict()).toContain(`Rétt svar: ${write(BASE_REACTIONS[0].solved.oxidation)}`);
    next();
    expect(step()).toBe('afoxun');
  });

  it('asks again, with no try used, for a half that is balanced and not reduced', () => {
    toPractice('syra');
    answerRight(ACID_REACTIONS[0]);
    next();
    press('Fjölga: Cu vinstra megin');
    press('Fjölga: Cu²⁺ hægra megin');
    press('Fjölga: e⁻ hægra megin', 4);
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('deila má öllum tölunum með 2');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    press('Fækka: Cu vinstra megin');
    press('Fækka: Cu²⁺ hægra megin');
    press('Fækka: e⁻ hægra megin', 2);
    press('Athuga');
    expect(verdict()).toContain('Rétt');
  });

  it('tells why each of the other two is not the oxidising agent', () => {
    toPractice('syra');
    fireEvent.click(screen.getByRole('radio', { name: 'Cu' }));
    press('Athuga');
    expect(verdict()).toContain('Cu fer úr 0 í +2');
    expect(verdict()).not.toContain('NO₃⁻');
    press('Reyna aftur');
    fireEvent.click(screen.getByRole('radio', { name: 'H⁺' }));
    press('Athuga');
    expect(verdict()).toContain('Rétt svar: NO₃⁻');
    expect(verdict()).toContain('N fer úr +5 í +4');
  });

  it('asks for lower multipliers where the electrons already agree', () => {
    toPractice('syra');
    for (let i = 0; i < 3; i += 1) {
      answerRight(ACID_REACTIONS[0]);
      next();
    }
    press('Fjölga: oxun margfölduð með', 2);
    press('Fjölga: afoxun margfölduð með', 4);
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toContain('til eru lægri tölur');
    press('Fækka: oxun margfölduð með');
    press('Athuga');
    expect(verdict()).toContain('Oxunin gefur 1 × 2 = 2 rafeindir en afoxunin tekur við 4 × 1 = 4');
  });
});
