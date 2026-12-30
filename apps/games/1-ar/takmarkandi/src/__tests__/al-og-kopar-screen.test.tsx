/**
 * Ál og kopar, played through the real buttons.
 *
 * The data tests hold the numbers. These hold the screen to the shared
 * standard, as the other benches' do, and to what this bench is for: each
 * group works with its own masses, a mass is on the Mæliblað once it is
 * weighed, the question about the glass opens once the ál is in it, and
 * nothing prints a number the student is about to be asked for.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AL_OG_KOPAR_TITLE, AlOgKopar } from '../components/AlOgKopar';
import {
  COEFFICIENTS,
  GROUPS,
  ITEM_COUNT,
  LAB_ACTIONS,
  LAB_STEPS,
  SPECIES,
  ROUNDED_EARLY,
  UNREADABLE,
  answerText,
  chainFor,
  formulaOf,
  groupById,
  groupLabel,
  itemIndex,
  itemsFor,
  labStatus,
  molarMass,
  predictionFor,
  type BenchItem,
  type Chain,
  type GroupId,
  type ItemType,
  type Species,
} from '../data/alOgKopar';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const STEPS = ITEM_COUNT + 1;
const ORDER: ItemType[] = [
  'equation',
  'observe',
  'molarMass',
  'startMoles',
  'limiting',
  'used',
  'formed',
  'left',
  'endMasses',
];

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
/** A row of the Mæliblað, in the worksheet's order: Al, CuCl₂, AlCl₃, Cu. */
const cells = (heading: string) =>
  within(
    within(record())
      .getAllByRole('row')
      .find((entry) => within(entry).queryByRole('rowheader')?.textContent === heading)!
  )
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const headings = () =>
  within(record())
    .getAllByRole('columnheader')
    .map((heading) => heading.textContent);
const page = () => document.body.textContent ?? '';
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });
const status = () => screen.getByRole('status').textContent;
const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;

const item = (chain: Chain, kind: ItemType): BenchItem => itemsFor(chain)[itemIndex(kind)];
const rightOf = (chain: Chain, kind: ItemType) =>
  item(chain, kind).options!.find((o) => o.correct)!;
const wrongOf = (chain: Chain, kind: ItemType) =>
  item(chain, kind).options!.filter((o) => !o.correct);

/** The right text of a field, as the bench prints it. */
function fieldText(chain: Chain, kind: ItemType, species: Species): string {
  switch (kind) {
    case 'molarMass':
      return molarMass(species).text;
    case 'startMoles':
      return chain.start[species as 'al' | 'salt'].text;
    case 'used':
    case 'formed':
      return chain.change[species].text;
    case 'left':
      return chain.end[species].text;
    default:
      return chain.endMass[species].text;
  }
}

const start = (id: GroupId, onComplete: (correct: number, total: number) => void = () => {}) => {
  const view = render(<AlOgKopar onBack={() => {}} onComplete={onComplete} />);
  fireEvent.click(screen.getByRole('radio', { name: groupLabel(groupById(id)) }));
  press('Byrja');
  return view;
};

/** Step a coefficient up from where it stands. */
const raise = (species: Species, times: number) => {
  for (let n = 0; n < times; n += 1) {
    fireEvent.click(screen.getByRole('button', { name: `Hækka stuðul ${formulaOf(species)}` }));
  }
};
const balance = () => SPECIES.forEach((species) => raise(species, COEFFICIENTS[species] - 1));

/** Weigh, dissolve, weigh and drop the ál in. */
const doLab = () =>
  LAB_STEPS.forEach(() => {
    settle();
    fireEvent.click(action()!);
  });

/** One item, right at the first try. */
function answer(chain: Chain, kind: ItemType) {
  const entry = item(chain, kind);
  if (kind === 'equation') balance();
  if (kind === 'observe') doLab();
  if (entry.options) pick(rightOf(chain, kind).text);
  for (const field of entry.fields ?? []) {
    type(field.label, fieldText(chain, kind, field.species));
  }
  press('Athuga');
}
const forward = (last = false) => press(last ? 'Sjá niðurstöður' : 'Næsta');

const predict = (label: string) => {
  fireEvent.click(screen.getByRole('radio', { name: label }));
  press('Sjá hvað gerist');
  press('Áfram');
};
const outcomeLabel = (chain: Chain) => {
  const prediction = predictionFor(chain);
  return prediction.options.find((option) => option.id === prediction.outcome)!.label;
};

/** Everything up to, and not including, the item named: all right, the prediction as it turns out. */
function playTo(chain: Chain, kind: ItemType) {
  const target = itemIndex(kind);
  const before = predictionFor(chain).before;
  ORDER.slice(0, target).forEach((earlier, at) => {
    if (at === before) predict(outcomeLabel(chain));
    answer(chain, earlier);
    forward();
  });
  if (target === before) predict(outcomeLabel(chain));
}

const one = chainFor(groupById(1));
const four = chainFor(groupById(4));

describe('Ál og kopar on screen', () => {
  it('opens on the six groups of the worksheet, and starts with the one picked', () => {
    render(<AlOgKopar onBack={() => {}} onComplete={() => {}} />);

    expect(screen.getByRole('heading', { name: AL_OG_KOPAR_TITLE })).toBeTruthy();
    // Laid out as the worksheet's table; each line's name says the whole line.
    const lines = screen.getAllByRole('radio');
    expect(lines.map((line) => line.getAttribute('aria-label'))).toEqual(GROUPS.map(groupLabel));
    expect(lines.map((line) => Array.from(line.children).map((cell) => cell.textContent))).toEqual(
      GROUPS.map((group) => [`Hópur ${group.id}`, `${group.al} g`, `${group.salt} g`])
    );
    expect(page()).toContain('HópurMassi álsMassi CuCl₂·2H₂O');
    // No sequence yet, and nothing to check.
    expect(screen.queryByText(`1/${STEPS}`)).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Byrja' })).toHaveProperty('disabled', true);

    fireEvent.click(screen.getByRole('radio', { name: groupLabel(groupById(4)) }));
    press('Byrja');
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(headings()[0]).toBe('Hópur 4');
  });

  it('opens the bench on the equation, with the worksheet’s table given and nothing worked out', () => {
    start(1);

    expect(screen.getByText(item(one, 'equation').prompt)).toBeTruthy();
    expect(headings()).toEqual(['Hópur 1', 'Al', 'CuCl₂', 'AlCl₃', 'Cu']);
    expect(
      within(record())
        .getAllByRole('rowheader')
        .map((heading) => heading.textContent)
    ).toEqual([
      'Massi í byrjun (g)',
      'Mólmassi (g/mól)',
      'Í byrjun (mól)',
      'Breyting (mól)',
      'Mól í lokin (mól)',
      'Massi í lokin (g)',
    ]);
    // The line on what was weighed waits until the salt has been on the balance.
    expect(document.querySelector('[data-record-note]')).toBeNull();
    // Nothing is weighed yet. The molar masses of the two elements are given,
    // and there is none of either product before the reaction.
    expect(cells('Massi í byrjun (g)')).toEqual(['·', '·', '0', '0']);
    expect(cells('Mólmassi (g/mól)')).toEqual(['26,98', '·', '·', '63,55']);
    expect(cells('Í byrjun (mól)')).toEqual(['·', '·', '0', '0']);
    for (const row of ['Breyting (mól)', 'Mól í lokin (mól)', 'Massi í lokin (g)']) {
      expect(cells(row)).toEqual(['·', '·', '·', '·']);
    }
  });

  it('counts the atoms as the coefficients are set, and marks nothing on the way', () => {
    start(1);
    const atoms = () =>
      within(screen.getByRole('table', { name: 'Fjöldi atóma' }))
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent);

    expect(document.querySelector('[data-equation]')!.textContent).toBe('Al + CuCl₂ → AlCl₃ + Cu');
    expect(atoms()).toEqual(['Al11', 'Cu11', 'Cl23']);
    // The equation as first written is not an answer yet.
    expect(check().disabled).toBe(true);

    raise('salt', 2);
    expect(document.querySelector('[data-equation]')!.textContent).toBe('Al + 3CuCl₂ → AlCl₃ + Cu');
    expect(atoms()).toEqual(['Al11', 'Cu31', 'Cl63']);
    expect(check().disabled).toBe(false);
    expect(
      screen.getByRole('spinbutton', { name: 'Stuðull CuCl₂' }).getAttribute('aria-valuenow')
    ).toBe('3');

    // The keyboard steps a coefficient too, and it stops at one.
    const al = screen.getByRole('spinbutton', { name: 'Stuðull Al' });
    fireEvent.keyDown(al, { key: 'ArrowUp' });
    expect(al.getAttribute('aria-valuenow')).toBe('2');
    fireEvent.keyDown(al, { key: 'ArrowDown' });
    fireEvent.keyDown(al, { key: 'ArrowDown' });
    expect(al.getAttribute('aria-valuenow')).toBe('1');
    // At its limit the button is marked and does nothing, and keeps the focus it has.
    const lower = screen.getByRole<HTMLButtonElement>('button', { name: 'Lækka stuðul Al' });
    expect(lower.getAttribute('aria-disabled')).toBe('true');
    expect(lower.disabled).toBe(false);
    lower.focus();
    fireEvent.click(lower);
    expect(al.getAttribute('aria-valuenow')).toBe('1');
    expect(document.activeElement).toBe(lower);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
  });

  it('says where the atoms differ in a wrong equation, and counts it once it is put right', () => {
    const done = vi.fn();
    start(1, done);

    raise('al', 1);
    raise('salt', 2);
    raise('alcl3', 1);
    raise('cu', 1);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('Cu (3 vinstra megin, 2 hægra megin)');
    // Focus goes to the verdict once it has painted, never to Næsta or <body>.
    settle();
    expect(document.activeElement).toBe(verdict());
    // The steppers are closed under the verdict, and the columns carry no coefficients yet.
    expect(screen.getByRole('button', { name: 'Hækka stuðul Cu' })).toHaveProperty(
      'disabled',
      true
    );
    expect(headings()).toEqual(['Hópur 1', 'Al', 'CuCl₂', 'AlCl₃', 'Cu']);

    press('Reyna aftur');
    // The coefficients stay to be corrected.
    expect(document.querySelector('[data-equation]')!.textContent).toBe(
      '2Al + 3CuCl₂ → 2AlCl₃ + 2Cu'
    );
    expect(document.activeElement).not.toBe(document.body);
    raise('cu', 1);
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(verdict().textContent).toContain(answerText(one, item(one, 'equation')));
    expect(headings()).toEqual(['Hópur 1', '2Al', '3CuCl₂', '2AlCl₃', '3Cu']);
    expect(done).not.toHaveBeenCalled();
  });

  it('weighs, dissolves and reacts in the worksheet’s order, and writes each mass down as it is weighed', () => {
    start(1);
    answer(one, 'equation');
    forward();
    const { group } = one;

    expect(screen.getByText(`2/${STEPS}`)).toBeTruthy();
    expect(status()).toBe(labStatus(group, 0));
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(cells('Massi í byrjun (g)')).toEqual(['·', '·', '0', '0']);

    LAB_STEPS.forEach((step, done) => {
      expect(action()!.textContent).toBe(LAB_ACTIONS[step]);
      // A press as the button is renamed is the second tap of a double tap.
      if (done > 0) {
        fireEvent.click(action()!);
        expect(status()).toBe(labStatus(group, done));
      }
      settle();
      fireEvent.click(action()!);
      expect(status()).toBe(labStatus(group, done + 1));
    });

    expect(cells('Massi í byrjun (g)')).toEqual([group.al, group.salt, '0', '0']);
    // The balance has made way, and the question opens where the action was.
    expect(action()).toBeNull();
    expect(document.querySelector('[data-balance]')).toBeNull();
    expect(document.querySelector('[data-beaker]')!.getAttribute('data-solid')).toBe('al-kopar');
    expect(screen.getAllByRole('radio').map((option) => option.textContent)).toEqual(
      item(one, 'observe').options!.map((option) => `${option.id}.${option.text}`)
    );
    expect(document.activeElement).not.toBe(document.body);
    expect(check().disabled).toBe(true);
    // The drawing says what is seen, not what it is.
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Bikarglas með blágrænni lausn. Rauðbrúnt efni sest á álið.'
    );
  });

  it('writes the salt’s mass down when it is weighed, before the ál', () => {
    start(1);
    answer(one, 'equation');
    forward();

    settle();
    fireEvent.click(action()!);
    expect(cells('Massi í byrjun (g)')).toEqual(['·', one.group.salt, '0', '0']);
    expect(document.querySelector('[data-balance]')!.getAttribute('data-on-pan')).toBe('powder');
    settle();
    fireEvent.click(action()!);
    expect(document.querySelector('[data-beaker]')!.getAttribute('data-liquid')).toBe('blagraen');
    expect(document.querySelector('[data-balance]')!.getAttribute('data-on-pan')).toBe('none');
  });

  it('says what is wrong with a wrong choice, clears it for the second try, then gives the answer', () => {
    start(1);
    playTo(one, 'limiting');
    const [first, second] = wrongOf(one, 'limiting');
    const right = rightOf(one, 'limiting');

    pick(first.text);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(first.explanation);
    expect(verdict().textContent).not.toContain('Rétt svar');

    press('Reyna aftur');
    expect(
      screen.getAllByRole('radio').every((o) => o.getAttribute('aria-checked') === 'false')
    ).toBe(true);
    expect(check().disabled).toBe(true);
    pick(second.text);
    press('Athuga');
    expect(verdict().textContent).toContain(`Rétt svar: ${right.text}.`);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('asks again for an entry it cannot mark, without spending a try', () => {
    const done = vi.fn();
    start(1, done);
    playTo(one, 'molarMass');

    expect(check().disabled).toBe(true);
    type('Mólmassi CuCl₂·2H₂O', 'abc');
    type('Mólmassi AlCl₃', molarMass('alcl3').text);
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toBe(UNREADABLE);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(check()).toBeTruthy();

    // The line goes when the entry is changed, and one rounded too far is asked for too.
    type('Mólmassi CuCl₂·2H₂O', '170');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toMatch(/of gróft námundað/);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    // Both tries are still there: wrong, then right, counts.
    type('Mólmassi CuCl₂·2H₂O', '99');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(page()).not.toContain(molarMass('salt').text);
    press('Reyna aftur');
    expect((screen.getByLabelText('Mólmassi CuCl₂·2H₂O') as HTMLInputElement).value).toBe('99');
    type('Mólmassi CuCl₂·2H₂O', molarMass('salt').text);
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
    expect(cells('Mólmassi (g/mól)')).toEqual(['26,98', '170,48', '133,33', '63,55']);
  });

  it('asks again, with both tries left, for an amount rounded before the subtraction', () => {
    const three = chainFor(groupById(3));
    start(3);
    playTo(three, 'left');

    // 0,0147 − 0,014: the amount used was rounded to two figures first.
    type('CuCl₂ í lokin', '0,0007');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toBe(ROUNDED_EARLY);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(page()).not.toContain(three.end.salt.text);

    // Still the first try: the table's own number is right and counts.
    type('CuCl₂ í lokin', three.end.salt.text);
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(within(verdict()).getByText('Rétt!')).toBeTruthy();
  });

  it('weighs the salt with its crystal water, and says so where its molar mass is asked', () => {
    start(1);
    playTo(one, 'observe');
    // The balance names the salt as the jar holds it.
    expect(screen.getByText(item(one, 'observe').note!)).toBeTruthy();
    expect(item(one, 'observe').note).toContain('2,00 g af kopar(II)klóríð díhýdrati');
    answer(one, 'observe');
    forward();

    // Hydrogen and oxygen are in the table of atomic masses, since the water is weighed.
    const atoms = screen.getByRole('table', { name: 'Atómmassar' });
    expect(
      within(atoms)
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent)
    ).toEqual(['Al26,98', 'Cu63,55', 'Cl35,45', 'H1,008', 'O16,00']);
    expect(page()).toContain('Saltið í krukkunni er með kristalvatni, CuCl₂·2H₂O');
    // The column is headed as the equation writes the salt, and a line under the
    // table says that its mass and molar mass count the crystal water.
    expect(document.querySelector('[data-record-note]')!.textContent).toBe(
      'Saltið var vigtað sem CuCl₂·2H₂O. Massi og mólmassi í dálki CuCl₂ eru því með kristalvatninu.'
    );

    // The molar mass without the water is told what it left out, and not the number.
    type('Mólmassi CuCl₂·2H₂O', '134,45');
    type('Mólmassi AlCl₃', molarMass('alcl3').text);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('án kristalvatnsins');
    expect(page()).not.toContain(molarMass('salt').text);
  });

  it('gives a wrong mole count a hint, and prints the worked answer after a second', () => {
    start(1);
    playTo(one, 'startMoles');
    const entry = item(one, 'startMoles');

    // Nothing asked for is on the page yet.
    expect(page()).not.toContain(one.start.al.text);
    expect(page()).not.toContain(one.start.salt.text);
    // The salt is listed as it was weighed, with the molar mass that counts its water.
    const given = screen.getByRole('table', { name: 'Af mæliblaðinu' }).textContent;
    expect(given).toContain('CuCl₂·2H₂O2,00170,48');

    type('Al í byrjun', '26,98');
    type('CuCl₂ í byrjun', one.start.salt.text);
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain('Hér er margfaldað');
    expect(page()).not.toContain(one.start.al.text);
    expect(cells('Í byrjun (mól)')).toEqual(['·', '·', '0', '0']);

    press('Reyna aftur');
    type('Al í byrjun', '5');
    press('Athuga');
    expect(within(verdict()).getByText('Rangt')).toBeTruthy();
    expect(verdict().textContent).toContain(answerText(one, entry));
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(cells('Í byrjun (mól)')).toEqual([one.start.al.text, one.start.salt.text, '0', '0']);
  });

  it('asks for a prediction once the limiting reactant is known, and counts it neither way', () => {
    const done = vi.fn();
    start(4, done);
    playTo(four, 'limiting');
    answer(four, 'limiting');
    forward();
    const prediction = predictionFor(four);

    expect(screen.getByText(`6/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(prediction.setup)).toBeTruthy();
    expect(screen.getByText(prediction.question)).toBeTruthy();
    expect(screen.queryByRole('table', { name: 'Mæliblað' })).toBeNull();
    // What the glass shows is not on screen before the prediction is in.
    expect(document.querySelector('[data-beaker]')).toBeNull();

    const other = prediction.options.find((option) => option.id !== prediction.outcome)!;
    fireEvent.click(screen.getByRole('radio', { name: other.label }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    // Ál limits in hópur 4: it is gone, and the solution keeps some colour.
    const glass = document.querySelector('[data-beaker]')!;
    expect(glass.getAttribute('data-liquid')).toBe('ljos');
    expect(glass.getAttribute('data-solid')).toBe('kopar');
    expect(screen.getByText(prediction.explanation)).toBeTruthy();

    press('Áfram');
    expect(screen.getByText(`7/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item(four, 'used').prompt)).toBeTruthy();
  });

  it('shows the glass colourless with ál left where the salt limits', () => {
    start(1);
    playTo(one, 'limiting');
    answer(one, 'limiting');
    forward();

    fireEvent.click(screen.getByRole('radio', { name: outcomeLabel(one) }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst')).toBeTruthy();
    const glass = document.querySelector('[data-beaker]')!;
    expect(glass.getAttribute('data-liquid')).toBe('litlaus');
    expect(glass.getAttribute('data-solid')).toBe('al-kopar');
  });

  it('fills the table line by line, with signs on the changes and nought for what runs out', () => {
    start(1);
    playTo(one, 'used');

    answer(one, 'used');
    expect(cells('Breyting (mól)')).toEqual([
      `−${one.change.al.text}`,
      `−${one.change.salt.text}`,
      '·',
      '·',
    ]);
    forward();
    // The products' changes are not out before they are asked for.
    expect(screen.getByRole('table', { name: 'Af mæliblaðinu' }).textContent).not.toContain('+');
    answer(one, 'formed');
    expect(cells('Breyting (mól)').slice(2)).toEqual([
      `+${one.change.alcl3.text}`,
      `+${one.change.cu.text}`,
    ]);
    forward();

    // Hópur 1 has ál in excess: one field, for the ál.
    expect(screen.getByLabelText('Al í lokin')).toBeTruthy();
    expect(screen.queryByLabelText('CuCl₂ í lokin')).toBeNull();
    answer(one, 'left');
    expect(cells('Mól í lokin (mól)')).toEqual([
      one.end.al.text,
      '0',
      one.end.alcl3.text,
      one.end.cu.text,
    ]);
    forward();

    expect(screen.getByText(`${STEPS}/${STEPS}`)).toBeTruthy();
    answer(one, 'endMasses');
    expect(cells('Massi í lokin (g)')).toEqual([
      one.endMass.al.text,
      '0',
      one.endMass.alcl3.text,
      one.endMass.cu.text,
    ]);
    expect(screen.getByRole('button', { name: 'Sjá niðurstöður' })).toBeTruthy();
  });

  it.each(GROUPS.map((group) => group.id))(
    'can be played through all right as hópur %i, and reports the count once',
    (id) => {
      const done = vi.fn();
      const chain = chainFor(groupById(id));
      start(id, done);
      playTo(chain, 'endMasses');
      answer(chain, 'endMasses');
      expect(done).not.toHaveBeenCalled();
      forward(true);

      expect(screen.getByText(`${ITEM_COUNT} af ${ITEM_COUNT} rétt`)).toBeTruthy();
      expect(done).toHaveBeenCalledTimes(1);
      expect(done).toHaveBeenCalledWith(ITEM_COUNT, ITEM_COUNT);
      expect(page()).toContain(
        `Hjá hópi ${id} var ${formulaOf(chain.limiting)} takmarkandi hvarfefnið og fræðilegar heimtur álklóríðs voru ${chain.endMass.alcl3.text} g.`
      );
      expect(page()).toContain('Spáin telst ekki með.');
    }
  );

  it('counts only what was right, and starts again from the groups', () => {
    const done = vi.fn();
    start(1, done);
    // The equation wrong twice, the rest right.
    raise('al', 1);
    press('Athuga');
    press('Reyna aftur');
    press('Athuga');
    expect(verdict().textContent).toContain(answerText(one, item(one, 'equation')));
    forward();
    ORDER.slice(1).forEach((kind, at) => {
      if (at + 1 === predictionFor(one).before) predict(outcomeLabel(one));
      answer(one, kind);
      forward(kind === 'endMasses');
    });

    expect(screen.getByText(`${ITEM_COUNT - 1} af ${ITEM_COUNT} rétt`)).toBeTruthy();
    expect(done).toHaveBeenCalledWith(ITEM_COUNT - 1, ITEM_COUNT);

    press('Æfa aftur');
    expect(screen.getAllByRole('radio')).toHaveLength(GROUPS.length);
    fireEvent.click(screen.getByRole('radio', { name: groupLabel(groupById(6)) }));
    press('Byrja');
    // A clean bench: the equation as first written, nothing weighed, the first step.
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(headings()).toEqual(['Hópur 6', 'Al', 'CuCl₂', 'AlCl₃', 'Cu']);
    expect(document.querySelector('[data-equation]')!.textContent).toBe('Al + CuCl₂ → AlCl₃ + Cu');
    expect(cells('Massi í byrjun (g)')).toEqual(['·', '·', '0', '0']);
  });
});
