/**
 * Hraðatilraunin, played through the real buttons.
 *
 * The data tests hold the numbers. These hold the screen to the shared
 * standard, as the other benches' do, and to what this bench is for: a line's
 * time comes from running it, the question opens once the cross is gone, a
 * prediction stands before each series, and nothing prints a number the
 * student is about to be asked for.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HRADABEKKUR_TITLE, Hradabekkur } from '../components/Hradabekkur';
import {
  BENCH_ITEMS,
  CONSTANT_ROW,
  K_UNIT,
  PREDICTIONS,
  ROWS,
  answerText,
  findings,
  inverseText,
  itemIndex,
  law,
  meanConstantText,
  molarityText,
  rateConstantText,
  rowByLine,
  runMs,
  type BenchItem,
  type Row,
} from '../data/hradabekkur';

const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  window.matchMedia = originalMatchMedia;
});

const STEPS = BENCH_ITEMS.length + PREDICTIONS.length;
const item = (kind: BenchItem['type']) => BENCH_ITEMS[itemIndex(kind)];
const rightOf = (kind: BenchItem['type']) => item(kind).options!.find((o) => o.correct)!;
const wrongOf = (kind: BenchItem['type']) => item(kind).options!.filter((o) => !o.correct);
const [thioPrediction, acidPrediction] = PREDICTIONS;
const labelOf = (prediction: (typeof PREDICTIONS)[number]) =>
  prediction.options.find((option) => option.id === prediction.outcome)!.label;

/** Past the 400 ms in which Næsta, Áfram and a lab action ignore a second press. */
const settle = () => act(() => vi.advanceTimersByTime(450));

const press = (name: string | RegExp) => {
  settle();
  fireEvent.click(screen.getByRole('button', { name }));
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const pick = (text: string) =>
  fireEvent.click(
    screen.getAllByRole('radio').find((option) => option.textContent?.endsWith(text))!
  );

const record = () => screen.getByRole('table', { name: 'Mæliblað' });
const row = (heading: string) =>
  within(record())
    .getAllByRole('row')
    .find((entry) => within(entry).queryByRole('rowheader')?.textContent === heading)!;
/** A row's cells in the worksheet's order: [S₂O₃²⁻], nr., [H⁺], nr., time, 1/t, k. */
const cells = (heading: string) =>
  within(row(heading))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const page = () => document.body.textContent ?? '';
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });
const status = () => screen.getByRole('status').textContent;

const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
/** Pour, and stand by until the cross is gone. */
const runLine = (line: Row) => {
  settle();
  fireEvent.click(action()!);
  act(() => vi.advanceTimersByTime(runMs(line)));
};

const predict = (option: string) => {
  fireEvent.click(screen.getByRole('radio', { name: option }));
  press('Sjá hvað gerist');
  press('Áfram');
};

const start = (onComplete: (correct: number, total: number) => void = () => {}) =>
  render(<Hradabekkur onBack={() => {}} onComplete={onComplete} />);

/** One item, right at the first try. */
function answer(kind: BenchItem['type']) {
  const entry = item(kind);
  if (entry.measures) runLine(entry.measures);
  if (entry.options) pick(rightOf(kind).text);
  else if (kind === 'inverse') type('1/t', inverseText(entry.row!));
  else if (kind === 'constant') type('k', rateConstantText(entry.row!));
  else type('Meðaltal k', meanConstantText());
  press('Athuga');
}
const forward = (last = false) => press(last ? 'Sjá niðurstöður' : 'Næsta');

/** Everything up to, and not including, the item named: all right, predictions as they turn out. */
function playTo(kind: BenchItem['type']) {
  const target = itemIndex(kind);
  BENCH_ITEMS.slice(0, target).forEach((entry, i) => {
    const before = PREDICTIONS.find((p) => p.before === i);
    if (before) predict(labelOf(before));
    answer(entry.type);
    forward();
  });
  const before = PREDICTIONS.find((p) => p.before === target);
  if (before) predict(labelOf(before));
}

describe('Hraðatilraunin on screen', () => {
  it('opens on line 1 with the worksheet’s table given and nothing timed', () => {
    start();

    expect(screen.getByRole('heading', { name: HRADABEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(action()!.textContent).toBe('Hella saman og taka tímann');
    expect(status()).toBe('Krossinn sést í gegnum lausnina.');
    expect(screen.queryByLabelText('1/t')).toBeNull();

    const headings = within(record())
      .getAllByRole('columnheader')
      .map((heading) => heading.textContent);
    expect(headings).toEqual([
      'Lína',
      '[S₂O₃²⁻] (M)',
      'Lausn nr.',
      '[H⁺] (M)',
      'Lausn nr.',
      'Tími (s)',
      '1/t (s⁻¹)',
      `k (${K_UNIT})`,
    ]);
    for (const line of ROWS) {
      expect(cells(String(line.line))).toEqual([
        molarityText(line, 'thio'),
        String(line.thio),
        molarityText(line, 'acid'),
        String(line.acid),
        '·',
        '·',
        '·',
      ]);
    }
    expect(cells('Meðaltal')).toEqual(['–', '–', '–', '–', '–', '–', '·']);
    expect(row('1').getAttribute('aria-current')).toBe('true');
  });

  it('runs the line when the solutions are poured together, and only once', () => {
    start();
    const line = rowByLine(1);

    // A press as the button appears is the second tap of a double tap.
    fireEvent.click(action()!);
    expect(status()).toBe('Krossinn sést í gegnum lausnina.');

    settle();
    fireEvent.click(action()!);
    expect(status()).toBe('Klukkan gengur.');
    expect(action()!.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('[data-cross]')!.getAttribute('data-state')).toBe('running');
    expect(document.querySelector('[data-reading]')!.textContent).toBe('Klukkan gengur');
    // The reading is not out before the cross is gone.
    expect(page()).not.toContain(`${line.time} s`);
    expect(cells('1')[4]).toBe('·');
    expect(screen.queryByLabelText('1/t')).toBeNull();

    // A second press while the clock goes starts nothing new.
    settle();
    fireEvent.click(action()!);
    act(() => vi.advanceTimersByTime(runMs(line) - 451));
    expect(status()).toBe('Klukkan gengur.');

    act(() => vi.advanceTimersByTime(1));
    expect(status()).toBe(`Krossinn hvarf eftir ${line.time} s.`);
    expect(document.querySelector('[data-cross]')!.getAttribute('data-state')).toBe('done');
    expect(document.querySelector('[data-reading]')!.textContent).toBe(`${line.time} s`);
    expect(action()).toBeNull();
    expect(cells('1')[4]).toBe(line.time);
    expect(cells('1')[5]).toBe('·');
    // The field opens where the button was, and focus is in the controls, not on <body>.
    expect(screen.getByLabelText('1/t')).toBeTruthy();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement!.contains(screen.getByLabelText('1/t'))).toBe(true);
  });

  it('gives the reading at once to a student who asked for no motion', () => {
    window.matchMedia = vi.fn((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    start();

    settle();
    fireEvent.click(action()!);
    expect(status()).toBe(`Krossinn hvarf eftir ${rowByLine(1).time} s.`);
    expect(screen.getByLabelText('1/t')).toBeTruthy();
  });

  it('gives a wrong 1/t a hint and a second try, and counts a right second try', () => {
    const done = vi.fn();
    start(done);
    const line = rowByLine(1);
    runLine(line);

    expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    type('1/t', line.time);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('Þetta er tíminn sjálfur');
    expect(page()).not.toContain(inverseText(line));
    // Focus goes to the verdict once it has painted, never to Næsta or <body>.
    settle();
    expect(document.activeElement).toBe(verdict());
    expect(cells('1')[5]).toBe('·');

    press('Reyna aftur');
    // The typed answer stays to be corrected, and the run is not asked for again.
    expect((screen.getByLabelText('1/t') as HTMLInputElement).value).toBe(line.time);
    expect(action()).toBeNull();
    expect(status()).toBe(`Krossinn hvarf eftir ${line.time} s.`);

    type('1/t', inverseText(line));
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(verdict().textContent).toContain(answerText(item('inverse')));
    expect(cells('1')[5]).toBe(inverseText(line));
    expect(done).not.toHaveBeenCalled();
  });

  it('asks again for an entry that is no number, and uses no try for it', () => {
    start();
    const line = rowByLine(1);
    runLine(line);

    type('1/t', '1/138');
    press('Athuga');
    // No verdict and no try: the line under the field says what to type.
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toMatch(/gat ekki lesið/);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect((screen.getByLabelText('1/t') as HTMLInputElement).disabled).toBe(false);

    type('1/t', '0');
    // The line goes when the entry changes, and comes back for a zero.
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toBe('Svarið þarf að vera stærra en núll.');

    // Both tries are still there: a slip, then the answer at the second try.
    type('1/t', line.time);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('alert', { name: undefined })?.textContent ?? '').not.toMatch(
      /gat ekki lesið/
    );
    press('Reyna aftur');
    type('1/t', inverseText(line));
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    start();
    const line = rowByLine(1);
    runLine(line);
    type('1/t', line.time);
    press('Athuga');
    press('Reyna aftur');

    // The second Enter of a double press lands in the field, which keeps the answer.
    fireEvent.keyDown(screen.getByLabelText('1/t'), { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    settle();
    fireEvent.keyDown(screen.getByLabelText('1/t'), { key: 'Enter' });
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('prints the worked answer after a second wrong 1/t', () => {
    start();
    const line = rowByLine(1);
    runLine(line);

    type('1/t', line.time);
    press('Athuga');
    press('Reyna aftur');
    type('1/t', '5');
    press('Athuga');

    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(answerText(item('inverse')));
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(cells('1')[5]).toBe(inverseText(line));
  });

  it('asks for a prediction before line 2, shows both runs, and counts neither way', () => {
    start();
    answer('inverse');
    forward();

    expect(screen.getByText(`2/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(thioPrediction.question)).toBeTruthy();
    expect(screen.queryByRole('table', { name: 'Mæliblað' })).toBeNull();
    // The outcome is not on screen before the prediction is in.
    expect(document.querySelector('[data-two-runs]')).toBeNull();
    expect(page()).not.toContain(`${thioPrediction.reveals.time} s`);

    const other = thioPrediction.options.find((o) => o.id !== thioPrediction.outcome)!;
    fireEvent.click(screen.getByRole('radio', { name: other.label }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    const bars = [...document.querySelectorAll('[data-two-runs] [data-clock]')];
    expect(bars.map((bar) => bar.textContent)).toEqual([
      expect.stringContaining(
        `Lína ${thioPrediction.against.line}${thioPrediction.against.time} s`
      ),
      expect.stringContaining(
        `Lína ${thioPrediction.reveals.line}${thioPrediction.reveals.time} s`
      ),
    ]);
    // They stand still: the explanation that names both times is printed with them.
    expect(bars.every((bar) => bar.getAttribute('data-state') === 'done')).toBe(true);
    expect(screen.getByText(thioPrediction.explanation)).toBeTruthy();

    press('Áfram');
    expect(screen.getByText(`3/${STEPS}`)).toBeTruthy();
    // The line the prediction ran is on the Mæliblað; the one to measure is not.
    expect(cells('2').slice(4, 6)).toEqual([
      thioPrediction.reveals.time,
      inverseText(thioPrediction.reveals),
    ]);
    expect(cells('3')[4]).toBe('·');
    expect(row('3').getAttribute('aria-current')).toBe('true');
  });

  it('draws both mixtures on one scale and holds the second time back until the prediction', () => {
    start();
    answer('inverse');
    forward();
    const balls = (prediction: typeof thioPrediction, ion: 'thio' | 'acid') =>
      [prediction.against, prediction.reveals].map(
        (run) =>
          document.querySelectorAll(`[data-run="${run.line}"] [data-particle="${ion}"]`).length
      );
    const label = () => screen.getByRole('img', { name: /^Tvö glös á krossi/ });

    const thio = balls(thioPrediction, 'thio');
    expect(thio[1]).toBe(2 * thio[0]);
    const acid = balls(thioPrediction, 'acid');
    expect(acid[1]).toBe(acid[0]);
    // 0,5 M beside 0,05 M.
    expect(acid[0]).toBe(10 * thio[0]);
    expect(label().getAttribute('aria-label')).toMatch(/það sem spurt er um\.$/);

    fireEvent.click(screen.getByRole('radio', { name: labelOf(thioPrediction) }));
    press('Sjá hvað gerist');
    expect(label().getAttribute('aria-label')).toContain(
      `krossinn hvarf eftir ${thioPrediction.reveals.time} s.`
    );
  });

  it('opens the order question once line 3 is run, with the series beside it', () => {
    start();
    playTo('orderThio');
    const line = item('orderThio').measures!;

    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(document.querySelector('[data-line-table]')).toBeNull();
    expect(document.querySelector('[data-cross]')).not.toBeNull();

    runLine(line);
    // The timed line is a row of the table now. The glass and the clock make
    // way for it, so the question fits a small phone and the time is said once
    // in the view.
    expect(document.querySelector('[data-cross]')).toBeNull();
    expect(document.querySelector('[data-clock]')).toBeNull();
    expect(status()).toBe(`Krossinn hvarf eftir ${line.time} s.`);
    expect(screen.getAllByRole('radio').map((option) => option.textContent)).toEqual(
      item('orderThio').options!.map((option) => option.text)
    );
    const series = screen.getByRole('table', { name: 'Línur 1, 2 og 3' });
    expect(within(series).getAllByRole('row')).toHaveLength(4);
    expect(series.textContent).toContain(inverseText(line));
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
  });

  it('says what is wrong with a wrong choice, clears it for the second try, then gives the answer', () => {
    start();
    playTo('orderThio');
    runLine(item('orderThio').measures!);
    const [first, second] = wrongOf('orderThio');
    const right = rightOf('orderThio');

    pick(first.text);
    expect(
      screen.getAllByRole('radio').filter((o) => o.getAttribute('aria-checked') === 'true')
    ).toHaveLength(1);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(first.explanation);
    expect(verdict().textContent).not.toContain(right.explanation);
    expect(verdict().textContent).not.toContain('Rétt svar');
    // Closed while the verdict stands.
    expect(screen.getAllByRole('radio').every((o) => (o as HTMLButtonElement).disabled)).toBe(true);

    press('Reyna aftur');
    expect(
      screen.getAllByRole('radio').some((o) => o.getAttribute('aria-checked') === 'true')
    ).toBe(false);
    expect(screen.getAllByRole('radio').every((o) => !(o as HTMLButtonElement).disabled)).toBe(
      true
    );
    expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    expect(action()).toBeNull();

    pick(second.text);
    press('Athuga');
    expect(verdict().textContent).toContain(second.explanation);
    expect(verdict().textContent).toContain(`Rétt svar: ${right.text}`);
    expect(verdict().textContent).toContain(right.explanation);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('sets the table, the findings and the values beside the questions that read them', () => {
    start();

    playTo('rows');
    const table = screen.getByRole('table', { name: 'Tafla tilraunarinnar' });
    expect(within(table).getAllByRole('row')).toHaveLength(ROWS.length + 1);
    expect(action()).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    answer('rows');
    forward();

    predict(labelOf(acidPrediction));
    answer('orderAcid');
    expect(screen.getByRole('table', { name: 'Línur 2, 4 og 5' })).toBeTruthy();
    forward();

    for (const finding of findings()) expect(screen.getByText(finding)).toBeTruthy();
    // They say what was seen; the law itself is only among the options.
    expect(document.querySelector('[data-statements]')!.textContent).not.toContain('hraði =');
    answer('law');
    forward();

    // k for line 2: the line's values beside the field, and no k anywhere yet.
    const line = screen.getByRole('table', { name: `Lína ${CONSTANT_ROW.line}` });
    expect(line.textContent).toContain(inverseText(CONSTANT_ROW));
    for (const entry of ROWS) expect(page()).not.toContain(rateConstantText(entry));
    expect(row(String(CONSTANT_ROW.line)).getAttribute('aria-current')).toBe('true');
    answer('constant');
    // Once it is right the Mæliblað fills in k for every line.
    for (const entry of ROWS) expect(cells(String(entry.line))[6]).toBe(rateConstantText(entry));
    expect(cells('Meðaltal')[6]).toBe('·');
    forward();

    const values = screen.getByRole('table', { name: 'k-gildin fimm' });
    for (const entry of ROWS) expect(values.textContent).toContain(rateConstantText(entry));
    expect(page()).not.toContain(meanConstantText());
    expect(row('Meðaltal').getAttribute('aria-current')).toBe('true');
    answer('mean');
    expect(cells('Meðaltal')[6]).toBe(meanConstantText());
    expect(screen.getByRole('button', { name: 'Sjá niðurstöður' })).toBeTruthy();
  });

  it('ends on the count of the seven items, says the law found, and starts over clean', () => {
    const done = vi.fn();
    start(done);

    playTo('mean');
    answer('mean');
    expect(done).not.toHaveBeenCalled();
    forward(true);

    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith(BENCH_ITEMS.length, BENCH_ITEMS.length);
    expect(screen.getByText(`${BENCH_ITEMS.length} af ${BENCH_ITEMS.length} rétt`)).toBeTruthy();
    expect(screen.getByText('Spárnar tvær teljast ekki með.')).toBeTruthy();
    expect(page()).toContain(`${law()}, með k = ${meanConstantText()} ${K_UNIT}`);

    press('Æfa aftur');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(status()).toBe('Krossinn sést í gegnum lausnina.');
    for (const line of ROWS) expect(cells(String(line.line)).slice(4)).toEqual(['·', '·', '·']);
    // The predictions are asked again too.
    answer('inverse');
    forward();
    expect(screen.getByText(thioPrediction.question)).toBeTruthy();
  });

  it('counts a wrong item out of the result', () => {
    const done = vi.fn();
    start(done);
    const line = rowByLine(1);
    runLine(line);
    type('1/t', line.time);
    press('Athuga');
    press('Næsta');

    predict(labelOf(thioPrediction));
    BENCH_ITEMS.slice(1).forEach((entry, i) => {
      const before = PREDICTIONS.find((p) => p.before === i + 1 && p !== thioPrediction);
      if (before) predict(labelOf(before));
      answer(entry.type);
      forward(i === BENCH_ITEMS.length - 2);
    });

    expect(done).toHaveBeenCalledWith(BENCH_ITEMS.length - 1, BENCH_ITEMS.length);
    expect(
      screen.getByText(`${BENCH_ITEMS.length - 1} af ${BENCH_ITEMS.length} rétt`)
    ).toBeTruthy();
  });

  it('stops its clock when the student leaves in the middle of a run', () => {
    const view = start();
    settle();
    fireEvent.click(action()!);
    expect(status()).toBe('Klukkan gengur.');

    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
