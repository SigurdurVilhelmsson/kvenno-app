// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { powersText } from '@shared/components';

import { Level2 } from '../components/Level2';
import { indicators } from '../data/indicators';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { formatMolarity, LEVEL2_PUZZLES } from '../data/level2-puzzles';
import { LEVEL3_CHALLENGES, LEVEL3_TAUGHT } from '../data/level3-challenges';
import { answerText, slipsFor } from '../data/level3-slips';
import {
  WRONG,
  answer,
  answer1,
  answer3,
  answerField,
  button,
  chooseIndicator,
  concentrationField,
  concentrationFrom,
  entryAlert,
  failPuzzle,
  indicatorCard,
  indicatorName,
  onward,
  openLevel1,
  openLevel2,
  openLevel3,
  options,
  panelText,
  panels,
  pick1,
  playLevel1,
  playLevel3,
  playPuzzle,
  position,
  pour,
  press,
  reading,
  reachLevel3,
  recordEndpoint,
  settle,
  stubBrowser,
  titrate,
  titrationOf,
  type3,
  typed,
  verdict,
  walkLevel3,
  wrongIndicator,
} from './play';

/**
 * The practice loop of the three levels, as `docs/game-ux-standard.md` gives it.
 *
 * An answer is checked with "Athuga". A wrong first try gets "Reyna aftur" and
 * "Næsta" and a sentence that helps without giving the answer; a right second
 * try counts; a second wrong try prints the answer. Until 2026-12-22 every
 * level here took one try and printed the answer with the first verdict, under
 * buttons of its own.
 */

beforeAll(stubBrowser);

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const shown = (text: string) => (document.body.textContent ?? '').includes(text);
const comma = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');
const burette = () =>
  Number(document.querySelector('[data-burette-ml]')!.getAttribute('data-burette-ml'));
const currentStep = () => document.querySelector('[aria-current="step"]')?.textContent ?? '';

describe('Part 1: a wrong first try', () => {
  it.each(LEVEL1_CHALLENGES.map((c, i) => [c.id, i] as const))(
    'question %i is told how to think about it, and not the answer',
    (_id, index) => {
      openLevel1();
      for (let i = 0; i < index; i += 1) {
        answer1(LEVEL1_CHALLENGES[i]);
        onward();
      }
      const challenge = LEVEL1_CHALLENGES[index];
      const right = challenge.options!.find((o) => o.isCorrect)!;
      const rightLetter = optionLetter(right.labelIs);
      pick1(challenge, false);
      press('Athuga');

      expect(verdict()).toBe(false);
      expect(panelText()).toContain(challenge.hints.strategy);
      expect(panelText()).not.toContain('Rétt svar');
      expect(panelText()).not.toContain(right.labelIs);
      expect(panelText()).not.toMatch(new RegExp(`ferill ${rightLetter}\\b`));
      // Neither the explanation nor the note on the common mistake, which both state the fact asked for.
      expect(shown(challenge.explanationIs)).toBe(false);
      expect(shown('Algeng villa:')).toBe(false);
      expect(button('Reyna aftur')).toBeTruthy();
      expect(button('Næsta') ?? button('Sjá niðurstöður')).toBeTruthy();
      expect(button('Athuga')).toBeNull();
    }
  );

  it.each(LEVEL1_CHALLENGES.map((c, i) => [c.id, i] as const))(
    'question %i gets the method instead where the strategy hint is already open, and still not the answer',
    (id, index) => {
      openLevel1();
      for (let i = 0; i < index; i += 1) {
        answer1(LEVEL1_CHALLENGES[i]);
        onward();
      }
      const challenge = LEVEL1_CHALLENGES[index];
      const right = challenge.options!.find((o) => o.isCorrect)!;
      press('Vísbending');
      press('Vísbending');
      pick1(challenge, false);
      press('Athuga');
      expect(panelText()).toContain(challenge.hints.method);
      expect(panelText()).not.toContain(challenge.hints.strategy);
      expect(panelText()).not.toMatch(GIVES_AWAY[id]);
      expect(panelText()).not.toContain(right.labelIs);
    }
  );
});

/**
 * What would give each question's answer away. A hint never does (Siggi,
 * 2026-12-23: one rule in every game), and a first verdict here is a hint's
 * words. Until then the method hint of questions 1 to 6, and the strategy hint
 * of question 6, said one of these.
 */
const GIVES_AWAY: Record<number, RegExp> = {
  // where the curve starts and where it jumps
  1: /pH 7\b|pH = 7|u\.þ\.b\. 1|~1/,
  // the two features the right option names
  2: /pH > 7|yfir pH 7|stuðpúðasvæði/i,
  // the colour
  3: /litlaus/i,
  4: /rau[ðt]/i,
  // where the region is
  5: /hálfjafngildis|pKₐ ± 1/i,
  // the rule itself
  6: /bratta kafla|lit við jafngildispunkt|sýnir jafngildispunkt/i,
  // where the equivalence point is, and the litvísir
  7: /undir pH 7|5,3|metýlrau/i,
};

describe('Part 1: no hint gives the answer', () => {
  it('has said for every question what would', () => {
    expect(Object.keys(GIVES_AWAY).map(Number)).toEqual(LEVEL1_CHALLENGES.map((c) => c.id));
  });

  it.each(LEVEL1_CHALLENGES.map((c) => [c.id, c] as const))('question %i', (id, challenge) => {
    const right = challenge.options!.find((o) => o.isCorrect)!;
    const { topic, strategy, method } = challenge.hints;
    for (const hint of [topic, strategy, method]) {
      expect(hint, hint).not.toMatch(GIVES_AWAY[id]);
      expect(hint.toLowerCase(), hint).not.toContain(right.labelIs.toLowerCase());
    }
  });
});

/** The letter the shuffle gave the option with this label. */
function optionLetter(label: string): string {
  const option = screen.getByText(label).closest('[role="radio"]')!;
  return (option.textContent ?? '').trim().charAt(0);
}

describe('Part 1: the second try', () => {
  it('clears the choice and keeps the order of the options', () => {
    openLevel1();
    const challenge = LEVEL1_CHALLENGES[2];
    answer1(LEVEL1_CHALLENGES[0]);
    onward();
    answer1(LEVEL1_CHALLENGES[1]);
    onward();
    const before = options().map((o) => o.textContent);
    pick1(challenge, false);
    press('Athuga');
    expect(options().every((o) => o.disabled)).toBe(true);
    press('Reyna aftur');

    expect(options().map((o) => o.textContent)).toEqual(before);
    expect(options().some((o) => o.getAttribute('aria-checked') === 'true')).toBe(false);
    expect(options().every((o) => !o.disabled)).toBe(true);
    expect((button('Athuga') as HTMLButtonElement).disabled).toBe(true);
    expect(panels()).toBe(0);
  });

  it('counts when it is right', () => {
    const onComplete = vi.fn();
    openLevel1(onComplete);
    playLevel1((i) => (i === 0 || i === 4 ? 'second' : 'right'));
    const n = LEVEL1_CHALLENGES.length;
    expect(onComplete).toHaveBeenCalledWith(n, n);
  });

  it('prints the answer when it is wrong too, with the explanation, and has no third try', () => {
    openLevel1();
    answer1(LEVEL1_CHALLENGES[0]);
    onward();
    const challenge = LEVEL1_CHALLENGES[1];
    const right = challenge.options!.find((o) => o.isCorrect)!;
    answer1(challenge, 'twice');

    expect(verdict()).toBe(false);
    expect(panelText()).toContain(`Rétt svar: ${right.labelIs}.`);
    expect(shown(challenge.explanationIs)).toBe(true);
    expect(button('Reyna aftur')).toBeNull();
    expect(button('Næsta')).toBeTruthy();
  });

  it('names a curve by its letter where the options are curves', () => {
    openLevel1();
    const challenge = LEVEL1_CHALLENGES[0];
    const right = challenge.options!.find((o) => o.isCorrect)!;
    const letter = optionLetter(right.labelIs);
    answer1(challenge, 'twice');
    expect(panelText()).toContain(`Rétt svar: ferill ${letter}.`);
  });

  it('leaves a question wrong twice out of the count', () => {
    const onComplete = vi.fn();
    openLevel1(onComplete);
    playLevel1((i) => (i === 1 || i === 5 ? 'twice' : 'right'));
    const n = LEVEL1_CHALLENGES.length;
    expect(onComplete).toHaveBeenCalledWith(n - 2, n);
  });
});

describe('Part 1 ends in the shared result', () => {
  it('says N af M rétt, starts again on "Æfa aftur" and leaves on "Til baka í valmynd"', () => {
    const onBack = vi.fn();
    openLevel1(() => {}, onBack);
    const n = LEVEL1_CHALLENGES.length;
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      answer1(challenge, i === 0 ? 'twice' : 'right');
      if (i === n - 1) {
        expect(button('Næsta')).toBeNull();
        press('Sjá niðurstöður');
      } else onward();
    });
    expect(shown(`${n - 1} af ${n} rétt`)).toBe(true);
    expect(position()).toBe('');

    press('Æfa aftur');
    expect(position()).toBe(`1/${n}`);
    expect(panels()).toBe(0);

    playLevel1(() => 'right');
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('Part 3: a wrong first try', () => {
  // All eleven: the two Ítarefni problems are reached from the result.
  it.each(LEVEL3_CHALLENGES.map((c) => [c.id, c] as const))(
    'problem %i is told how to set it up, and not the answer',
    (_id, challenge) => {
      openLevel3();
      reachLevel3(challenge);
      type3(WRONG);
      press('Athuga');

      expect(verdict()).toBe(false);
      expect(panelText()).toContain(powersText(challenge.hintIs));
      expect(panelText()).not.toContain('Rétt svar');
      expect(shown(challenge.explanationIs)).toBe(false);
      expect(document.querySelector('details')).toBeNull();
      expect(button('Reyna aftur')).toBeTruthy();
    }
  );

  it('is told which mistake its number is, where the problem knows it', () => {
    let told = 0;
    openLevel3();
    walkLevel3((challenge) => {
      const [slip] = slipsFor(challenge);
      if (slip) {
        type3(String(slip.value).replace('.', ','));
        press('Athuga');
        expect(panelText(), `problem ${challenge.id}`).toContain(slip.text);
        expect(panelText(), `problem ${challenge.id}`).not.toContain('Rétt svar');
        expect(panelText(), `problem ${challenge.id}`).not.toContain(answerText(challenge));
        press('Reyna aftur');
        told += 1;
      }
      answer3(challenge);
    });
    expect(told).toBeGreaterThan(5);
  });
});

describe('Part 3: the second try', () => {
  it('keeps what was typed in the field, open to be changed', () => {
    openLevel3();
    type3(WRONG);
    press('Athuga');
    expect(answerField().disabled).toBe(true);
    press('Reyna aftur');
    expect(answerField().value).toBe(WRONG);
    expect(answerField().disabled).toBe(false);
    expect(document.activeElement).toBe(answerField());
    expect(panels()).toBe(0);
  });

  it('counts when it is right', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    playLevel3((i) => (i % 3 === 0 ? 'second' : 'right'));
    const n = LEVEL3_TAUGHT.length;
    expect(onComplete).toHaveBeenCalledWith(n, n);
  });

  it('prints the answer and opens the worked steps when it is wrong too', () => {
    openLevel3();
    const challenge = LEVEL3_CHALLENGES[0];
    answer3(challenge, 'twice');
    expect(panelText()).toContain(`Rétt svar: ${answerText(challenge)}.`);
    expect(shown(challenge.explanationIs)).toBe(true);
    const steps = document.querySelector('details')!;
    expect(steps.open).toBe(true);
    expect(steps.querySelector('summary')!.textContent).toBe('Útreikningur');
    expect(steps.querySelectorAll('li')).toHaveLength(challenge.solutionStepsIs.length);
    expect(button('Reyna aftur')).toBeNull();
  });

  it('keeps the worked steps closed under a right answer', () => {
    openLevel3();
    answer3(LEVEL3_CHALLENGES[0]);
    expect(verdict()).toBe(true);
    expect(document.querySelector('details')!.open).toBe(false);
  });

  it('leaves a problem wrong twice out of the count', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    playLevel3((i) => (i === 2 ? 'twice' : 'right'));
    const n = LEVEL3_TAUGHT.length;
    expect(onComplete).toHaveBeenCalledWith(n - 1, n);
  });
});

describe('Part 3: an entry that is not a number', () => {
  it('is asked again and is not a try', () => {
    openLevel3();
    type3('abc');
    press('Athuga');
    expect(entryAlert()).toContain('Þetta er ekki hægt að lesa sem tölu');
    expect(panels()).toBe(0);
    expect(answerField().disabled).toBe(false);

    // Typing again takes the message away, and the first try is still to come.
    type3(WRONG);
    expect(entryAlert()).toBe('');
    press('Athuga');
    expect(button('Reyna aftur')).toBeTruthy();
  });

  it('checks on Enter in the field', () => {
    openLevel3();
    type3(typed(LEVEL3_CHALLENGES[0]));
    fireEvent.keyDown(answerField(), { key: 'Enter' });
    expect(verdict()).toBe(true);
  });
});

describe('Part 2: a wrong first try says which part was wrong', () => {
  const puzzle = LEVEL2_PUZZLES[0];
  const t = titrationOf(puzzle);
  const volume = comma(t.equivalenceVolume, 2);
  const molarity = formatMolarity(t.analyte.molarity);

  /** Nothing a first verdict shows may give an answer away. */
  function expectNoAnswers() {
    expect(panelText()).not.toContain('Rétt svar');
    expect(shown('Títrunin þín')).toBe(false);
    expect(shown('Jafngildisrúmmál:')).toBe(false);
    expect(shown('Raunverulegur styrkur')).toBe(false);
    expect(shown('Góðir litvísar hér')).toBe(false);
    expect(panelText()).not.toContain(`${volume} mL`);
  }

  it('the concentration: the field opens again with what was typed, on the same endpoint', () => {
    openLevel2();
    chooseIndicator(puzzle.acceptableIndicators[0]);
    pour(reading(t.equivalenceVolume));
    recordEndpoint();
    answer('0,5');

    expect(verdict()).toBe(false);
    expect(panelText()).toContain(
      'Styrkurinn kemur ekki heim og saman við endapunktinn sem þú skráðir.'
    );
    expect(panelText()).not.toContain('Endapunkturinn er meira en');
    expectNoAnswers();
    expect(panelText()).not.toContain(molarity);

    press('Reyna aftur');
    expect(currentStep()).toBe('3. Reikna');
    expect(concentrationField().value).toBe('0,5');
    expect(concentrationField().disabled).toBe(false);
    expect(document.activeElement).toBe(concentrationField());
    expect(shown(`Endapunktur: ${volume} mL`)).toBe(true);
    expect(burette()).toBe(reading(t.equivalenceVolume));

    answer(concentrationFrom(t, reading(t.equivalenceVolume)));
    expect(verdict()).toBe(true);
  });

  it('an endpoint short of the mark: the flask is filled again, with the same litvísir', () => {
    openLevel2();
    const id = puzzle.acceptableIndicators[0];
    chooseIndicator(id);
    pour(5);
    recordEndpoint();
    answer(concentrationFrom(t, 5));

    expect(verdict()).toBe(false);
    expect(panelText()).toContain('Þú hættir of snemma');
    expect(panelText()).toContain(`meira en ${comma(puzzle.volumeTolerance, 1)} mL`);
    // The number followed from the endpoint, so the calculation is not faulted.
    expect(panelText()).not.toContain('Styrkurinn kemur ekki heim og saman');
    expectNoAnswers();

    press('Reyna aftur');
    expect(currentStep()).toBe('2. Títra');
    expect(burette()).toBe(0);
    expect(shown(`Litvísir: ${indicatorName(id)}`)).toBe(true);
    expect(button('Skrá endapunkt')).toBeTruthy();

    titrate(puzzle);
    expect(verdict()).toBe(true);
  });

  it('an endpoint past the mark is told to go drop by drop', () => {
    openLevel2();
    chooseIndicator(puzzle.acceptableIndicators[0]);
    const endpoint = reading(t.equivalenceVolume + 3);
    pour(endpoint);
    recordEndpoint();
    answer(concentrationFrom(t, endpoint));
    expect(panelText()).toContain('Þú fórst fram yfir hann');
    expectNoAnswers();
  });

  it('the litvísir: the list opens again with nothing chosen and a fresh flask', () => {
    openLevel2();
    const id = wrongIndicator(puzzle);
    chooseIndicator(id);
    pour(reading(t.equivalenceVolume));
    recordEndpoint();
    answer(concentrationFrom(t, reading(t.equivalenceVolume)));

    expect(verdict()).toBe(false);
    expect(panelText()).toContain(`${indicatorName(id)} skiptir um lit of langt frá`);
    for (const good of puzzle.acceptableIndicators) {
      expect(panelText()).not.toContain(indicatorName(good));
    }
    expectNoAnswers();

    press('Reyna aftur');
    expect(currentStep()).toBe('1. Litvísir');
    expect(burette()).toBe(0);
    for (const indicator of indicators) {
      expect(indicatorCard(indicator.id).getAttribute('aria-pressed')).toBe('false');
    }
    expect((button('Setja litvísinn í flöskuna') as HTMLButtonElement).disabled).toBe(true);

    playPuzzle(puzzle);
    expect(verdict()).toBe(true);
  });
});

describe('Part 2: the second try', () => {
  it('is on the same sample: the concentration is drawn once a puzzle', () => {
    const drawn: number[] = [];
    render(
      <Level2
        onComplete={() => {}}
        onBack={() => {}}
        drawMolarity={(base) => {
          drawn.push(base.analyte.molarity);
          return base.analyte.molarity;
        }}
      />
    );
    settle();
    const puzzle = LEVEL2_PUZZLES[0];
    chooseIndicator(wrongIndicator(puzzle));
    pour(5);
    recordEndpoint();
    answer('0,5');
    press('Reyna aftur');
    playPuzzle(puzzle);
    expect(drawn).toHaveLength(1);
    onward();
    expect(drawn).toHaveLength(2);
  });

  it('counts when it is right, and a puzzle wrong twice does not', () => {
    const onComplete = vi.fn();
    openLevel2(onComplete);
    LEVEL2_PUZZLES.forEach((puzzle, i) => {
      if (i === 0) playPuzzle(puzzle);
      else if (i === 1) {
        // Wrong litvísir first, then the whole titration again, right.
        chooseIndicator(wrongIndicator(puzzle));
        titrate(puzzle);
        press('Reyna aftur');
        playPuzzle(puzzle);
        expect(verdict()).toBe(true);
      } else failPuzzle(puzzle);
      onward();
    });
    expect(onComplete).toHaveBeenCalledWith(2, LEVEL2_PUZZLES.length);
  });

  it('prints the equivalence volume and the concentration when it is wrong too', () => {
    openLevel2();
    const puzzle = LEVEL2_PUZZLES[0];
    const t = titrationOf(puzzle);
    failPuzzle(puzzle);

    expect(verdict()).toBe(false);
    expect(panelText()).toContain(
      `Rétt svar: jafngildisrúmmálið er ${comma(t.equivalenceVolume, 2)} mL og styrkur sýrunnar er ${formatMolarity(t.analyte.molarity)} M.`
    );
    expect(button('Reyna aftur')).toBeNull();
    // What the titration found is read under the bench, with the explanation.
    const details = document.querySelector('[data-titration-details]')!;
    expect(details.textContent).toContain('Títrunin þín');
    expect(details.textContent).toContain(puzzle.explanationIs);
    expect(details.textContent).toContain('Raunverulegur styrkur:');
    // The litvísir was a good one, so no list of good ones is called for.
    expect(details.textContent).not.toContain('Góðir litvísar hér:');
  });

  it('lists the good litvísar once the answer is out, where the choice was wrong', () => {
    openLevel2();
    const puzzle = LEVEL2_PUZZLES[0];
    chooseIndicator(wrongIndicator(puzzle));
    titrate(puzzle);
    press('Reyna aftur');
    chooseIndicator(wrongIndicator(puzzle));
    titrate(puzzle);

    const details = document.querySelector('[data-titration-details]')!;
    expect(details.textContent).toContain('Góðir litvísar hér:');
    for (const good of puzzle.acceptableIndicators) {
      expect(details.textContent).toContain(indicatorName(good));
    }
  });
});

describe('Part 2: an entry that is not a number', () => {
  it('is asked again and is not a try', () => {
    openLevel2();
    const puzzle = LEVEL2_PUZZLES[0];
    const t = titrationOf(puzzle);
    chooseIndicator(puzzle.acceptableIndicators[0]);
    pour(reading(t.equivalenceVolume));
    recordEndpoint();
    expect((button('Athuga') as HTMLButtonElement).disabled).toBe(true);

    answer('abc');
    expect(entryAlert()).toContain('Þetta er ekki hægt að lesa sem tölu');
    expect(panels()).toBe(0);

    answer('0,5');
    expect(entryAlert()).toBe('');
    expect(button('Reyna aftur')).toBeTruthy();
  });
});
