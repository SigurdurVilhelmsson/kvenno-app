/**
 * Frumefnatilraunin, played through the real buttons.
 *
 * `frumefnabekkur.test.ts` holds the data: the nine glasses, the rules of the two orders and
 * the words of every verdict. These hold the screen to the shared standard, as the other labs'
 * tests do, and to what this lab is for: a glass is named by its cell in the lotukerfi, a line
 * is on the Mæliblað once its glass is settled and never before, the two orders the student
 * made are the small table the prediction is about, the prediction is not counted, and a first
 * wrong verdict never gives the answer.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Frumefnabekkur } from '../components/Frumefnabekkur';
import {
  CARD,
  COMPARE,
  CONCLUSION,
  FIVE,
  FRUMEFNABEKKUR_TITLE,
  HANDBOOK,
  HEFT,
  ITEMS,
  LUSTRE,
  NINE,
  NONMETALS,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  SAME_GROUP,
  SAMPLES,
  SMALL_TABLE,
  STEPS,
  glassQuestion,
  kindOf,
  sampleOf,
  smallTable,
  type Five,
  type RowItem,
} from '../data/frumefnabekkur';
import { clockPastNextGuard } from './next-guard-clock';
import { bySymbol, cell, check, next, question, retry, verdict } from './play';

// The action row and Áfram ignore a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const COUNTED = ITEMS.length;
const page = () => document.body.textContent ?? '';
const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
const position = () => page().match(/(\d+)\/(\d+)/)?.[0];
const result = () => document.querySelector('[data-result]')?.textContent;
const retryButton = () => screen.queryByRole('button', { name: 'Reyna aftur' });
const checkButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Athuga' });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** Picks the cell of this element in the lotukerfi. */
const pick = (symbol: string) => fireEvent.click(cell(bySymbol(symbol).atomicNumber));
const mark = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));
const marked = (name: string) =>
  screen.getByRole('checkbox', { name }).getAttribute('aria-checked') === 'true';

/** Puts each of the five in its box of the order on screen. */
function place(placement: Record<Five, string>) {
  for (const symbol of FIVE) {
    const boxes = screen.getByRole('radiogroup', {
      name: `${sampleOf(symbol).element.name}: reitur`,
    });
    fireEvent.click(within(boxes).getByRole('radio', { name: placement[symbol] }));
  }
}

/** What the Mæliblað says of a glass, left to right; a dot where nothing is written yet. */
const line = (glass: number) =>
  within(within(screen.getByRole('table', { name: 'Mæliblað' })).getAllByRole('row')[glass])
    .getAllByRole('cell')
    .map((td) => td.textContent);
const BLANK = RECORD.columns.map(() => '·');
const written = (glass: number, kind: boolean) => {
  const e = SAMPLES[glass - 1].element;
  return [
    e.name,
    e.symbol,
    String(e.atomicNumber),
    String(e.group),
    String(e.period),
    kind ? kindOf(e) : '·',
  ];
};

/** What stands in each box of the small table on screen: `A3` to the symbols in it. */
const smallTableOnScreen = () =>
  Object.fromEntries(
    [...document.querySelectorAll('[data-small-table] [data-cell]')]
      .filter((td) => td.textContent)
      .map((td) => [td.getAttribute('data-cell'), td.textContent])
  );
const tableOf = (lustre: Record<Five, string>, heft: Record<Five, string>) =>
  Object.fromEntries(
    smallTable(lustre, heft).flatMap(({ row, cells }) =>
      cells
        .filter(({ symbols }) => symbols.length > 0)
        .map(({ column, symbols }) => [`${column}${row}`, symbols.join(' ')])
    )
  );

const NONMETAL_NAMES = NONMETALS.options.filter((o) => o.correct).map((o) => o.label);
const METAL_NAMES = NONMETALS.options.filter((o) => !o.correct).map((o) => o.label);
/** Right orders that are not the models. */
const OWN_LUSTRE: Record<Five, string> = { Cu: 'A', Al: 'B', Pb: 'C', C: 'D', S: 'D' };
const OWN_HEFT: Record<Five, string> = { C: '1', S: '1', Al: '2', Cu: '3', Pb: '4' };
const RIGHT_CONCLUSION = CONCLUSION.options.find((o) => o.correct)!;
const WRONG_CONCLUSION = CONCLUSION.options.find((o) => !o.correct)!;
const option = (text: string) =>
  screen.getAllByRole('radio').find((radio) => radio.textContent === text)!;

const rightGlass = (i: number) => {
  pick(SAMPLES[i].element.symbol);
  check();
  next();
};
/** Names every glass from `from` on. */
function glasses(from = 0) {
  for (let i = from; i < SAMPLES.length; i++) rightGlass(i);
}
function nonmetals() {
  NONMETAL_NAMES.forEach(mark);
  check();
  next();
}
function sameGroup() {
  pick(SAME_GROUP.answer.symbol);
  check();
  next();
}
function order(placement: Record<Five, string>) {
  place(placement);
  check();
  next();
}
function predict(id: string = PREDICTION.outcome) {
  fireEvent.click(option(PREDICTION.options.find((o) => o.id === id)!.label));
  press('Sjá hvað gerist');
  press('Áfram');
}
function conclude(text: string = RIGHT_CONCLUSION.text) {
  fireEvent.click(option(text));
  check();
}

function open(onComplete = vi.fn()) {
  const onBack = vi.fn();
  render(<Frumefnabekkur onBack={onBack} onComplete={onComplete} />);
  return { onBack, onComplete };
}

describe('the screen as it opens', () => {
  it('asks what is in glass 1, shows what is seen and felt, and has nothing on the Mæliblað', () => {
    open();
    expect(heading()).toBe(FRUMEFNABEKKUR_TITLE);
    expect(position()).toBe(`1/${STEPS}`);
    expect(question()).toBe(glassQuestion(SAMPLES[0]));
    expect(page()).toContain(SAMPLES[0].look);
    expect(page()).toContain(SAMPLES[0].heft);
    for (const sample of SAMPLES) expect(line(sample.glass)).toEqual(BLANK);
    expect(checkButton().disabled).toBe(true);
  });

  it('counts nine glasses, the five questions on them, and one prediction beside', () => {
    expect(SAMPLES).toHaveLength(9);
    expect(COUNTED).toBe(14);
    expect(STEPS).toBe(COUNTED + 1);
  });

  it('lists the nine names at every glass, with none struck out before a glass is settled', () => {
    open();
    const nine = document.querySelector('[data-nine]')!;
    for (const e of NINE) expect(nine.textContent).toContain(`${e.name} (${e.symbol})`);
    expect(nine.querySelector('.line-through')).toBeNull();
  });

  it('shows no kind of element in the lotukerfi before the student has sorted the nine', () => {
    open();
    expect(cell(29).getAttribute('aria-label')).toBe('Kopar (Cu), sætistala 29');
    glasses();
    expect(cell(29).getAttribute('aria-label')).toBe('Kopar (Cu), sætistala 29');
    NONMETAL_NAMES.forEach(mark);
    check();
    expect(cell(29).getAttribute('aria-label')).toMatch(/^Kopar \(Cu\), sætistala 29, /);
  });
});

describe('a glass', () => {
  const answer = SAMPLES[0].element;

  it('says of a first wrong cell what it is, never what is in the glass, and offers both ways on', () => {
    open();
    pick('Zn');
    check();
    expect(verdict()!.textContent).toContain('Rangt');
    expect(verdict()!.textContent).toContain(`Þú valdir Zn. ${HANDBOOK.Zn} ${COMPARE}`);
    expect(verdict()!.textContent).not.toContain(answer.name);
    expect(verdict()!.textContent).not.toContain(`(${answer.symbol})`);
    expect(verdict()!.textContent).not.toContain('Rétt svar');
    expect(retryButton()).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeDefined();
    expect(line(1)).toEqual(BLANK);
  });

  it('says of a cell outside the nine only that it is none of them', () => {
    open();
    pick('Na');
    check();
    expect(verdict()!.textContent).toContain(
      'Þú valdir Na. Natríum er ekki eitt af frumefnunum níu.'
    );
    expect(line(1)).toEqual(BLANK);
  });

  it('counts a right second try and writes the line then', () => {
    const { onComplete } = open();
    pick('Zn');
    check();
    retry();
    expect(verdict()).toBeNull();
    pick(answer.symbol);
    check();
    expect(verdict()!.textContent).toContain('Rétt!');
    expect(verdict()!.textContent).toContain(SAMPLES[0].tell);
    expect(line(1)).toEqual(written(1, false));
    next();
    glasses(1);
    nonmetals();
    sameGroup();
    order(LUSTRE.model);
    order(HEFT.model);
    predict();
    conclude();
    next();
    expect(result()).toBe(`${COUNTED} af ${COUNTED} rétt`);
    expect(onComplete).toHaveBeenCalledWith(COUNTED, COUNTED);
  });

  it('prints the answer after a second wrong try, with one way on, and writes the line', () => {
    open();
    pick('Zn');
    check();
    retry();
    pick('Fe');
    check();
    expect(verdict()!.textContent).toContain(`Rétt svar: kopar (${answer.symbol})`);
    expect(retryButton()).toBeNull();
    expect(line(1)).toEqual(written(1, false));
  });

  // As in every lab: what a later question builds on is on the Mæliblað once its item is
  // behind, whether or not the student took the second try. The item itself is not counted.
  it('writes the line once a glass is behind, also after a wrong first try with no second', () => {
    const { onComplete } = open();
    pick('Zn');
    check();
    expect(line(1)).toEqual(BLANK);
    next();
    expect(question()).toBe(glassQuestion(SAMPLES[1]));
    expect(line(1)).toEqual(written(1, false));
    expect(document.querySelectorAll('[data-nine] .line-through')).toHaveLength(1);
    glasses(1);
    nonmetals();
    sameGroup();
    order(LUSTRE.model);
    order(HEFT.model);
    predict();
    conclude();
    next();
    expect(result()).toBe(`${COUNTED - 1} af ${COUNTED} rétt`);
    expect(onComplete).toHaveBeenCalledWith(COUNTED - 1, COUNTED);
  });

  it('strikes a settled element from the list and says where it is when it is picked again', () => {
    open();
    rightGlass(0);
    const struck = [...document.querySelectorAll('[data-nine] .line-through')].map(
      (el) => el.textContent
    );
    expect(struck).toEqual([`${answer.name} (${answer.symbol})`]);
    pick(answer.symbol);
    check();
    expect(verdict()!.textContent).toContain(`Þú valdir Cu. ${answer.name} er í glasi 1.`);
  });

  it('moves the mark on the Mæliblað to the glass in hand', () => {
    open();
    const current = () =>
      within(screen.getByRole('table', { name: 'Mæliblað' }))
        .getAllByRole('row')
        .findIndex((row) => row.getAttribute('aria-current') === 'true');
    expect(current()).toBe(1);
    rightGlass(0);
    expect(current()).toBe(2);
  });

  it('names all nine glasses in the order of the worksheet', () => {
    open();
    SAMPLES.forEach((sample, i) => {
      expect(question()).toBe(glassQuestion(sample));
      expect(position()).toBe(`${i + 1}/${STEPS}`);
      rightGlass(i);
    });
    SAMPLES.forEach((sample) => expect(line(sample.glass)).toEqual(written(sample.glass, false)));
    expect(question()).toBe(NONMETALS.question);
  });
});

describe('málmur eða málmleysingi', () => {
  it('fills the last column of the Mæliblað only once the nine are sorted', () => {
    open();
    glasses();
    expect(checkButton().disabled).toBe(true);
    NONMETAL_NAMES.forEach(mark);
    expect(line(1)).toEqual(written(1, false));
    check();
    expect(verdict()!.textContent).toContain('Rétt!');
    expect(verdict()!.textContent).toContain(NONMETALS.answer);
    SAMPLES.forEach((sample) => expect(line(sample.glass)).toEqual(written(sample.glass, true)));
  });

  it('says of a first wrong marking which way it is wrong and names no element', () => {
    open();
    glasses();
    mark(NONMETAL_NAMES[0]);
    mark(METAL_NAMES[0]);
    check();
    const text = verdict()!.textContent!;
    expect(text).toContain(NONMETALS.tooMany);
    expect(text).toContain(NONMETALS.tooFew);
    // What to look for is the hint's, so the verdict stays short enough for a phone on its side.
    expect(text).not.toContain(NONMETALS.look);
    for (const e of NINE) expect(text).not.toContain(e.name);
    expect(line(1)).toEqual(written(1, false));
    // The marks stay for the second try, so the student mends them.
    retry();
    expect(marked(NONMETAL_NAMES[0])).toBe(true);
    expect(marked(METAL_NAMES[0])).toBe(true);
    mark(METAL_NAMES[0]);
    NONMETAL_NAMES.slice(1).forEach(mark);
    check();
    expect(verdict()!.textContent).toContain('Rétt!');
  });

  it('prints the three after a second wrong marking and fills the column', () => {
    open();
    glasses();
    mark(METAL_NAMES[0]);
    check();
    retry();
    check();
    expect(verdict()!.textContent).toContain(NONMETALS.answer);
    expect(retryButton()).toBeNull();
    SAMPLES.forEach((sample) => expect(line(sample.glass)).toEqual(written(sample.glass, true)));
  });
});

describe('the same flokkur', () => {
  function toItem() {
    open();
    glasses();
    nonmetals();
    expect(question()).toBe(SAME_GROUP.question);
  }

  it('says of the element asked from that it is that one, and of another its flokkur', () => {
    toItem();
    pick(SAME_GROUP.anchor.symbol);
    check();
    expect(verdict()!.textContent).toContain('Það er frumefnið sem spurt er út frá.');
    expect(verdict()!.textContent).not.toContain(SAME_GROUP.answer.name);
    retry();
    pick('Cu');
    check();
    expect(verdict()!.textContent).toContain(`Rétt svar: kolefni (C)`);
  });

  it('takes the other element of flokkur 14 among the nine', () => {
    toItem();
    pick('Cu');
    check();
    expect(verdict()!.textContent).toContain('Þú valdir Cu. Kopar er í flokki 11.');
    expect(verdict()!.textContent).not.toContain('Kolefni');
    retry();
    pick(SAME_GROUP.answer.symbol);
    check();
    expect(verdict()!.textContent).toContain('Rétt!');
  });
});

describe('the two orders', () => {
  function toOrder(row: RowItem) {
    open();
    glasses();
    nonmetals();
    sameGroup();
    if (row === HEFT) order(LUSTRE.model);
    expect(question()).toBe(row.question);
  }
  const ALL_FIRST = (row: RowItem) =>
    Object.fromEntries(FIVE.map((s) => [s, row.boxes[0]])) as Record<Five, string>;

  it('shows what is seen of each of the five and waits for all five before Athuga', () => {
    toOrder(LUSTRE);
    for (const symbol of FIVE) expect(page()).toContain(sampleOf(symbol).look);
    FIVE.slice(0, 4).forEach((symbol) => {
      const boxes = screen.getByRole('radiogroup', {
        name: `${sampleOf(symbol).element.name}: reitur`,
      });
      fireEvent.click(within(boxes).getByRole('radio', { name: 'A' }));
    });
    expect(checkButton().disabled).toBe(true);
    place(LUSTRE.model);
    expect(checkButton().disabled).toBe(false);
  });

  it('shows what is felt of each of the five in the order by eðlismassi', () => {
    toOrder(HEFT);
    for (const symbol of FIVE) expect(page()).toContain(sampleOf(symbol).heft);
  });

  it.each([LUSTRE, HEFT])(
    'names one thing wrong with a first order and shows a right one only after the second',
    (row) => {
      toOrder(row);
      place(ALL_FIRST(row));
      check();
      const first = verdict()!.textContent!;
      expect(row.rules.some((rule) => first.includes(rule.say))).toBe(true);
      expect(first).not.toContain('Rétt er til dæmis');
      expect(first).not.toContain(row.answer);
      // The order stays for the second try.
      retry();
      expect(checkButton().disabled).toBe(false);
      check();
      expect(verdict()!.textContent).toContain('Rétt er til dæmis');
      expect(verdict()!.textContent).toContain(row.answer);
      expect(retryButton()).toBeNull();
    }
  );

  it('takes a right order that is not the model', () => {
    toOrder(LUSTRE);
    place(OWN_LUSTRE);
    check();
    expect(verdict()!.textContent).toContain('Rétt!');
    next();
    place(OWN_HEFT);
    check();
    expect(verdict()!.textContent).toContain('Rétt!');
  });
});

describe('the prediction', () => {
  function toPrediction(lustre: Record<Five, string>, heft: Record<Five, string>) {
    const props = open();
    glasses();
    nonmetals();
    sameGroup();
    place(lustre);
    check();
    if (retryButton()) {
      retry();
      check();
    }
    next();
    place(heft);
    check();
    if (retryButton()) {
      retry();
      check();
    }
    next();
    return props;
  }

  it('stands before the last question, over the small table made of the student’s own orders', () => {
    toPrediction(OWN_LUSTRE, OWN_HEFT);
    expect(position()).toBe(`${COUNTED}/${STEPS}`);
    expect(page()).toContain(PREDICTION.question);
    expect(page()).toContain(PREDICTION.setup);
    expect(smallTableOnScreen()).toEqual(tableOf(OWN_LUSTRE, OWN_HEFT));
    expect(page()).not.toContain(SMALL_TABLE.fromModel);
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Sjá hvað gerist' }).disabled
    ).toBe(true);
  });

  it('uses the right order where the student’s was wrong, and says so', () => {
    const allFirst = Object.fromEntries(FIVE.map((s) => [s, 'A'])) as Record<Five, string>;
    toPrediction(allFirst, HEFT.model);
    expect(smallTableOnScreen()).toEqual(tableOf(LUSTRE.model, HEFT.model));
    expect(page()).toContain(SMALL_TABLE.fromModel);
  });

  it('shows the five in the lotukerfi beside the small table, and is not counted', () => {
    const { onComplete } = toPrediction(LUSTRE.model, HEFT.model);
    fireEvent.click(option(PREDICTION.options.find((o) => o.id !== PREDICTION.outcome)!.label));
    press('Sjá hvað gerist');
    expect(page()).toContain('Spáin stóðst ekki');
    expect(page()).toContain(PREDICTION.explanation);
    const mini = document.querySelector('[data-mini-table]')!;
    expect([...mini.querySelectorAll('[data-marked]')].map((el) => el.textContent).sort()).toEqual(
      [...FIVE].sort()
    );
    expect(document.querySelector('[data-small-table]')).not.toBeNull();
    press('Áfram');
    expect(question()).toBe(CONCLUSION.question);
    expect(position()).toBe(`${STEPS}/${STEPS}`);
    conclude();
    next();
    expect(result()).toBe(`${COUNTED} af ${COUNTED} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(COUNTED, COUNTED);
  });
});

describe('the last question and the result', () => {
  function toConclusion() {
    const props = open();
    glasses();
    nonmetals();
    sameGroup();
    order(LUSTRE.model);
    order(HEFT.model);
    predict();
    return props;
  }

  it('says why a wrong reading is wrong without saying which is right', () => {
    toConclusion();
    conclude(WRONG_CONCLUSION.text);
    expect(verdict()!.textContent).toContain(WRONG_CONCLUSION.explanation);
    expect(verdict()!.textContent).not.toContain(RIGHT_CONCLUSION.explanation);
    expect(retryButton()).not.toBeNull();
  });

  it('keeps both tables at hand while the last question is answered', () => {
    toConclusion();
    expect(document.querySelector('[data-small-table]')).not.toBeNull();
    expect(document.querySelector('[data-mini-table]')).not.toBeNull();
  });

  it('ends on the count, says what is left to the worksheet, and reports the run once', () => {
    const { onComplete } = toConclusion();
    conclude(WRONG_CONCLUSION.text);
    next();
    expect(heading()).toBe(FRUMEFNABEKKUR_TITLE);
    expect(result()).toBe(`${COUNTED - 1} af ${COUNTED} rétt`);
    expect(page()).toContain(RESULT_NOTE);
    expect(page()).toContain(RESULT_LINE);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(COUNTED - 1, COUNTED);
  });

  it('starts again from glass 1 with an empty Mæliblað', () => {
    toConclusion();
    conclude();
    next();
    press('Æfa aftur');
    expect(question()).toBe(glassQuestion(SAMPLES[0]));
    expect(position()).toBe(`1/${STEPS}`);
    for (const sample of SAMPLES) expect(line(sample.glass)).toEqual(BLANK);
    expect(document.querySelector('[data-nine] .line-through')).toBeNull();
  });

  it('leads back to the menu from the result and from the bar', () => {
    const { onBack } = toConclusion();
    press('← Til baka');
    expect(onBack).toHaveBeenCalledTimes(1);
    conclude();
    next();
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(2);
  });
});

describe('the menu card', () => {
  const card = () => document.querySelector<HTMLElement>('[data-level-card="frumefni"]')!;

  it('stands last, after the three levels, marked as a lab, and opens the lab', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-level-card]')].map((el) =>
      el.getAttribute('data-level-card')
    );
    expect(cards).toEqual(['atom', 'pontun', 'mynstur', '1', '2', '3', 'frumefni']);
    expect(card().textContent).toContain('Tilraun');
    expect(card().textContent).toContain(FRUMEFNABEKKUR_TITLE);
    expect(card().textContent).toContain(CARD.subtitle);
    expect(card().textContent).toContain(CARD.description);
    expect(card().textContent).not.toMatch(/Lokið|rétt/);
    fireEvent.click(card());
    expect(heading()).toBe(FRUMEFNABEKKUR_TITLE);
    expect(document.querySelector('header')).toBeNull();
    expect(screen.getAllByRole('button', { name: /Til baka/ })).toHaveLength(1);
  });

  function playWith(lastAnswer: string) {
    fireEvent.click(card());
    glasses();
    nonmetals();
    sameGroup();
    order(LUSTRE.model);
    order(HEFT.model);
    predict();
    conclude(lastAnswer);
    next();
    press('Til baka í valmynd');
  }

  it('keeps the run on the card, and a better run replaces it', () => {
    render(<App />);
    playWith(WRONG_CONCLUSION.text);
    expect(card().textContent).toContain(`${COUNTED - 1} af ${COUNTED} rétt`);
    playWith(RIGHT_CONCLUSION.text);
    expect(card().textContent).toContain(`${COUNTED} af ${COUNTED} rétt`);
  });

  it('keeps the best run when a later one is worse', () => {
    localStorage.setItem(
      'lotukerfidProgress',
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: false,
        frumefniCorrect: COUNTED,
        frumefniTotal: COUNTED,
      })
    );
    render(<App />);
    expect(card().textContent).toContain(`${COUNTED} af ${COUNTED} rétt`);
    playWith(WRONG_CONCLUSION.text);
    expect(card().textContent).toContain(`${COUNTED} af ${COUNTED} rétt`);
  });

  it('is cleared with the rest by Endurstilla framvindu, which a finished lab alone brings up', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    localStorage.setItem(
      'lotukerfidProgress',
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: false,
        frumefniCorrect: 9,
        frumefniTotal: COUNTED,
      })
    );
    render(<App />);
    expect(card().textContent).toContain(`9 af ${COUNTED} rétt`);
    press('Endurstilla framvindu');
    expect(card().textContent).not.toMatch(/Lokið|rétt/);
    expect(screen.queryByRole('button', { name: 'Endurstilla framvindu' })).toBeNull();
    confirm.mockRestore();
  });
});
