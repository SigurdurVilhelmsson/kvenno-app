// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Maelibekkur } from '../components/Maelibekkur';
import {
  BENCH_ITEMS,
  CONVERSIONS,
  ERROR_SAMPLE,
  SAMPLES,
  TOOLS,
  densityOf,
  errorOf,
  massOf,
  uncertaintyOf,
  volumeOf,
  type BenchItem,
} from '../data/maelibekkur';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Mælitilraunin, played through its real buttons and fields: the bench for the
 * class lab Tilraun 1 — Eðlismassi. The two predictions come first and are
 * not counted, the reading is refused while the eye is not level, the tables
 * fill in the worksheet's own columns, and every item gives one second try.
 */

clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = () => {};
  window.scrollBy = () => {};
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

const comma = (value: number) => String(value).replace('.', ',');
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const result = () => screen.getByRole('group', { name: 'Niðurstaða' });

/** Pick an option of the prediction on screen, see what happens and go on. */
function predict(option: string | RegExp) {
  fireEvent.click(screen.getByRole('radio', { name: option }));
  press('Sjá hvað gerist');
  press('Áfram');
}

/** Do what the item on screen needs before `Athuga`, with the right answer or `wrong`. */
function answer(item: BenchItem, wrong = false) {
  switch (item.type) {
    case 'reading':
      fireEvent.click(screen.getByRole('radio', { name: 'Sama hæð' }));
      type('Rúmmál', wrong ? '70' : '62,5');
      break;
    case 'tool':
      type('Minnsta bilið sem hægt er að lesa', comma(item.tool.division));
      type('Óvissa', wrong ? comma(item.tool.division) : comma(uncertaintyOf(item.tool)));
      break;
    case 'sample': {
      // The three things done at the bench, whatever they are called.
      for (let i = 0; i < 3; i++) {
        const [step] = document.querySelectorAll<HTMLButtonElement>('[data-lab-action]');
        if (step) fireEvent.click(step);
      }
      type('Massi efnis', massOf(item.sample));
      type('Rúmmál', volumeOf(item.sample));
      type('Reiknaður eðlismassi', wrong ? '99' : densityOf(item.sample));
      break;
    }
    case 'error':
      type('Skekkja', wrong ? '50' : comma(Number(errorOf(item.sample).toFixed(2))));
      break;
    case 'convert':
      type('Eðlismassi', wrong ? '5' : String(item.conversion.answer));
      break;
  }
}

/** Open the bench and get past the first prediction, to the reading. */
function openBench(onComplete = vi.fn()) {
  const onBack = vi.fn();
  render(<Maelibekkur onBack={onBack} onComplete={onComplete} />);
  return { onBack, onComplete };
}

/** Play from the first screen to the result, answering `wrongAt` wrong twice. */
function playThrough(wrongAt: number[] = []) {
  BENCH_ITEMS.forEach((item, i) => {
    if (i === 0) predict('Of hár');
    if (item.type === 'sample' && item.sample === SAMPLES[0]) predict(/Nei/);
    if (wrongAt.includes(i)) {
      answer(item, true);
      press('Athuga');
      press('Reyna aftur');
      press('Athuga');
    } else {
      answer(item);
      press('Athuga');
      expect(within(result()).getByText('Rétt!'), item.id).toBeTruthy();
    }
    press(i === BENCH_ITEMS.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
  });
}

describe('the two predictions', () => {
  it('opens on a prediction about where the eye is, and shows nothing until one is picked', () => {
    openBench();
    expect(screen.getByText('Spá')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Mælitilraunin');
    expect(screen.getByRole('button', { name: 'Sjá hvað gerist' })).toHaveProperty(
      'disabled',
      true
    );
    // One eye above the water, and what it reads is open.
    const picture = document.querySelector('[data-sight]')!;
    expect(picture.getAttribute('data-sight')).toBe('open');
    expect(picture.getAttribute('aria-label')).toMatch(/Spurt er hvað lesið er af kvarðanum\.$/);
    expect(picture.querySelectorAll('[data-sees]')).toHaveLength(0);
    expect(picture.textContent).not.toMatch(/\d/);
  });

  it("draws the line of sight from the worksheet's three heights, each with its reading", () => {
    openBench();
    fireEvent.click(screen.getByRole('radio', { name: 'Réttur' }));
    press('Sjá hvað gerist');
    const picture = document.querySelector('[data-sight="known"]')!;
    expect(
      [...picture.querySelectorAll('[data-sees]')].map((el) => [
        el.getAttribute('data-sees'),
        el.textContent,
      ])
    ).toEqual([
      ['ofan', '64,5 mL'],
      ['sama', '62,5 mL'],
      ['nedan', '60,5 mL'],
    ]);
    expect(picture.getAttribute('aria-label')).toContain(
      'Ofan frá hittir hún kvarðann við 64,5 mL'
    );
    // Not counted and not red: the neutral panel says only whether it held.
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    expect(screen.queryByText('Rangt')).toBeNull();
  });

  it('shows before the first weighing that a balance not zeroed gives the same difference', () => {
    openBench();
    predict('Of hár');
    BENCH_ITEMS.slice(0, 5).forEach((item) => {
      answer(item);
      press('Athuga');
      press('Næsta');
    });
    expect(screen.getByText(/Vogin sýnir 0,35 g þó að ekkert sé á henni/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /of hár/ }));
    press('Sjá hvað gerist');
    // Both readings are 0,35 g too high: 48,62 + 0,35 and 98,37 + 0,35.
    expect(screen.getByText('98,72 g − 48,97 g = 49,75 g')).toBeTruthy();
    expect(massOf(SAMPLES[0])).toBe('49,75');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
  });
});

describe('reading the measuring cylinder', () => {
  it('refuses a reading while the eye is not level with the surface, and does not give it', () => {
    openBench();
    predict('Of hár');
    // The eye starts above the surface, where the worksheet has the class try it.
    expect(screen.getByRole('radio', { name: 'Fyrir ofan' }).getAttribute('aria-checked')).toBe(
      'true'
    );
    expect(document.querySelector('[data-cylinder]')!.getAttribute('data-eye')).toBe('ofan');
    type('Rúmmál', '62,5');
    press('Athuga');
    expect(within(result()).getByText('Rangt')).toBeTruthy();
    expect(result().textContent).toMatch(/Augað er ekki í sömu hæð/);
    expect(result().textContent).not.toMatch(/62,5/);

    press('Reyna aftur');
    fireEvent.click(screen.getByRole('radio', { name: 'Sama hæð' }));
    expect(document.querySelector('[data-cylinder]')!.getAttribute('data-eye')).toBe('sama');
    press('Athuga');
    expect(within(result()).getByText('Rétt!')).toBeTruthy();
    expect(result().textContent).toMatch(/Aflesturinn er 62,5 mL/);
  });

  it('asks again, with no try used, for an entry that is not a number', () => {
    openBench();
    predict('Of hár');
    type('Rúmmál', 'abc');
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toMatch(/Ég gat ekki lesið töluna/);
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    // Typing takes the line away, and the first try is still to come.
    type('Rúmmál', '62,5');
    expect(screen.queryByRole('alert')).toBeNull();
    press('Athuga');
    expect(within(result()).getByText('Rangt')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('drops an Enter right after "Reyna aftur", which would spend the second try unchanged', () => {
    openBench();
    predict('Of hár');
    fireEvent.click(screen.getByRole('radio', { name: 'Sama hæð' }));
    type('Rúmmál', '70');
    press('Athuga');
    expect(within(result()).getByText('Rangt')).toBeTruthy();

    // The clock stands still from here: the Enter comes in the instant of the press.
    let now = performance.now() + 500;
    vi.mocked(performance.now).mockImplementation(() => now);
    press('Reyna aftur');
    const field = screen.getByLabelText('Rúmmál');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    now += 450;
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(within(result()).getByText('Rangt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('takes a decimal comma: the fields are text with a decimal keypad', () => {
    openBench();
    predict('Of hár');
    const field = screen.getByLabelText('Rúmmál') as HTMLInputElement;
    expect(field.type).toBe('text');
    expect(field.inputMode).toBe('decimal');
  });

  it('commits on Enter, and a second Enter does not leave the verdict', () => {
    openBench();
    predict('Of hár');
    fireEvent.click(screen.getByRole('radio', { name: 'Sama hæð' }));
    const field = screen.getByLabelText('Rúmmál');
    fireEvent.change(field, { target: { value: '62,5' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(within(result()).getByText('Rétt!')).toBeTruthy();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(within(result()).getByText('Rétt!')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });
});

describe("Mæliblað: the worksheet's two tables", () => {
  const headers = () =>
    [...document.querySelectorAll('[data-lab-record] thead th')].map((th) => th.textContent);
  const row = (name: string) =>
    [...screen.getByRole('rowheader', { name }).closest('tr')!.querySelectorAll('td')].map(
      (td) => td.textContent
    );

  it("fills the tools' table, in the worksheet's columns, as each tool is worked out", () => {
    openBench();
    predict('Of hár');
    answer(BENCH_ITEMS[0]);
    press('Athuga');
    press('Næsta');

    expect(headers()).toEqual([
      'Mælitæki',
      'Mælistærð',
      'Minnsta bilið sem hægt er að lesa',
      'Óvissa',
    ]);
    expect(screen.getAllByRole('rowheader').map((th) => th.textContent)).toEqual(
      TOOLS.map((tool) => tool.name)
    );
    expect(row('Reglustika')).toEqual(['Lengd', '·', '·']);

    // A first wrong try leaves the row empty: the answer is not in the table either.
    answer(BENCH_ITEMS[1], true);
    press('Athuga');
    expect(within(result()).getByText('Rangt')).toBeTruthy();
    expect(row('Reglustika')).toEqual(['Lengd', '·', '·']);
    press('Reyna aftur');
    answer(BENCH_ITEMS[1]);
    press('Athuga');
    expect(row('Reglustika')).toEqual(['Lengd', '0,1 cm', '± 0,05 cm']);
    press('Næsta');
    expect(row('Reglustika')).toEqual(['Lengd', '0,1 cm', '± 0,05 cm']);
    expect(row('Minna mæliglas')).toEqual(['Rúmmál', '·', '·']);
  });

  it('keeps focus on the lab action from one act to the next, then moves it to the fields', () => {
    openBench();
    predict('Of hár');
    BENCH_ITEMS.slice(0, 5).forEach((item) => {
      answer(item);
      press('Athuga');
      press('Næsta');
    });
    predict(/Nei/);

    const action = () => document.querySelector<HTMLButtonElement>('[data-lab-action]');
    for (let step = 0; step < 2; step++) {
      action()?.focus();
      fireEvent.click(action() as HTMLElement);
      // The same button, renamed: a keyboard user presses on without finding it again.
      expect(document.activeElement).toBe(action());
    }
    action()?.focus();
    fireEvent.click(action() as HTMLElement);
    // The button is gone. Focus is on the group that holds the fields, never on <body>.
    expect(action()).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.contains(screen.getByLabelText('Massi efnis'))).toBe(true);
  });

  it("fills the substances' table as each thing is measured, then worked out", () => {
    openBench();
    predict('Of hár');
    BENCH_ITEMS.slice(0, 5).forEach((item) => {
      answer(item);
      press('Athuga');
      press('Næsta');
    });
    predict(/Nei/);

    expect(headers()).toEqual([
      'Efni',
      'Massi íláts (g)',
      'Massi efnis og íláts (g)',
      'Massi efnis (g)',
      'Rúmmál (cm³)',
      'Reiknaður eðlismassi (g/cm³)',
      'Skráður eðlismassi (g/cm³)',
    ]);
    // Only the listed value is there before anything is measured.
    expect(row('Vatn')).toEqual(['·', '·', '·', '·', '·', '1,00']);
    expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    expect(screen.queryByLabelText('Massi efnis')).toBeNull();

    press('Vigta tómt mæliglasið');
    expect(row('Vatn')).toEqual(['48,62', '·', '·', '·', '·', '1,00']);
    press('Hella vatni í mæliglasið og vigta');
    expect(row('Vatn')).toEqual(['48,62', '98,37', '·', '·', '·', '1,00']);
    press('Lesa af mæliglasinu');
    expect(document.querySelector('[data-cylinder] [data-reading]')!.textContent).toBe('50,0 mL');

    type('Massi efnis', '49,75');
    type('Rúmmál', '50,0');
    type('Reiknaður eðlismassi', '0,995');
    press('Athuga');
    expect(row('Vatn')).toEqual(['48,62', '98,37', '49,75', '50,0', '0,995', '1,00']);

    // A metal is sunk in the cylinder: both water levels stay on screen, each named.
    press('Næsta');
    expect(document.querySelector('[data-cylinder] figcaption')!.textContent).toBe('Fyrir');
    press('Vigta ílátið');
    press('Vigta málminn í ílátinu');
    press('Setja málminn í mæliglasið');
    expect(document.querySelector('[data-cylinder] figcaption')!.textContent).toBe('Eftir');
    expect(document.querySelector('[data-cylinder] [data-earlier]')!.textContent).toBe(
      'Fyrir: 50,0 mL'
    );
    expect(document.querySelector('[data-cylinder] [data-reading]')!.textContent).toBe('60,0 mL');
    // The pans show what was weighed: the container, then the metal in it.
    expect(
      [...document.querySelectorAll('[data-balance]')].map((el) => el.getAttribute('data-on-pan'))
    ).toEqual(['empty', 'metal']);
  });

  it('asks for the figures the measurements carry, and says so when only they are wrong', () => {
    openBench();
    predict('Of hár');
    BENCH_ITEMS.slice(0, 7).forEach((item) => {
      if (item.type === 'sample' && item.sample === SAMPLES[0]) predict(/Nei/);
      answer(item);
      press('Athuga');
      press('Næsta');
    });
    // Copper: 44,31 g in 5,0 cm³ is 8,862 on a calculator and 8,9 on paper.
    answer(BENCH_ITEMS[7]);
    type('Reiknaður eðlismassi', '8,862');
    press('Athuga');
    expect(within(result()).getByText('Rangt')).toBeTruthy();
    expect(result().textContent).toMatch(/fjöldi markverðra stafa er ekki réttur/);
    expect(result().textContent).not.toMatch(/8,9/);
    press('Reyna aftur');
    type('Reiknaður eðlismassi', '8,9');
    press('Athuga');
    expect(within(result()).getByText('Rétt!')).toBeTruthy();
  });
});

describe('the run', () => {
  it('plays to twelve of twelve and reports it once', () => {
    const { onComplete, onBack } = openBench();
    playThrough();
    expect(document.querySelector('[data-result]')!.textContent).toBe('12 af 12 rétt');
    expect(screen.getByText('Spárnar tvær teljast ekki með.')).toBeTruthy();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(12, 12);
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('counts the position over the predictions too', () => {
    openBench();
    expect(screen.getByLabelText('1 af 14')).toBeTruthy();
    predict('Of hár');
    expect(screen.getByLabelText('2 af 14')).toBeTruthy();
  });

  it('prints the answer after a second wrong try and does not count the item', () => {
    const { onComplete } = openBench();
    predict('Of hár');
    answer(BENCH_ITEMS[0]);
    press('Athuga');
    press('Næsta');

    const ruler = BENCH_ITEMS[1];
    answer(ruler, true);
    press('Athuga');
    expect(result().textContent).toMatch(/Óvissan er helmingur af minnsta bilinu/);
    expect(result().textContent).not.toMatch(/0,05/);
    press('Reyna aftur');
    press('Athuga');
    expect(result().textContent).toMatch(/Óvissan er helmingur af því: ± 0,05 cm/);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    press('Næsta');

    BENCH_ITEMS.slice(2).forEach((item, i, rest) => {
      if (item.type === 'sample' && item.sample === SAMPLES[0]) predict(/Nei/);
      answer(item);
      press('Athuga');
      press(i === rest.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
    });
    expect(document.querySelector('[data-result]')!.textContent).toBe('11 af 12 rétt');
    expect(onComplete).toHaveBeenCalledWith(11, 12);
  });

  it('gives the conversion factors as a hint, and the hint costs nothing', () => {
    const { onComplete } = openBench();
    BENCH_ITEMS.slice(0, 10).forEach((item, i) => {
      if (i === 0) predict('Of hár');
      if (item.type === 'sample' && item.sample === SAMPLES[0]) predict(/Nei/);
      answer(item);
      press('Athuga');
      press('Næsta');
    });
    expect(screen.getByText(/Eðlismassi vatns er 1,0 g\/cm³. Hver er hann í g\/L\?/)).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
    press('Vísbending');
    expect(screen.getByRole('note').textContent).toBe(CONVERSIONS[0].factors);
    answer(BENCH_ITEMS[10]);
    press('Athuga');
    expect(result().textContent).toContain(CONVERSIONS[0].chain);
    press('Næsta');
    answer(BENCH_ITEMS[11]);
    press('Athuga');
    press('Sjá niðurstöður');
    expect(onComplete).toHaveBeenCalledWith(12, 12);
  });

  it("asks for the error with the worksheet's formula and the two values in the prompt", () => {
    openBench();
    BENCH_ITEMS.slice(0, 9).forEach((item, i) => {
      if (i === 0) predict('Of hár');
      if (item.type === 'sample' && item.sample === SAMPLES[0]) predict(/Nei/);
      answer(item);
      press('Athuga');
      press('Næsta');
    });
    expect(
      screen.getByText(
        'Skekkja = (reiknaður eðlismassi − uppgefinn eðlismassi) / uppgefinn eðlismassi × 100 %'
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        `Reiknaður eðlismassi er ${densityOf(ERROR_SAMPLE)} g/cm³ og uppgefinn (skráður) eðlismassi er ${ERROR_SAMPLE.listed} g/cm³.`
      )
    ).toBeTruthy();
    // Either sign is the worksheet's answer.
    type('Skekkja', '0,74');
    press('Athuga');
    expect(within(result()).getByText('Rétt!')).toBeTruthy();
  });

  it('runs again from the first prediction', () => {
    openBench();
    playThrough();
    press('Æfa aftur');
    expect(screen.getByText('Spá')).toBeTruthy();
    expect(screen.getByLabelText('1 af 14')).toBeTruthy();
  });
});

describe('on the menu', () => {
  it('is the experiment card, last, and keeps its result', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-level-card]')];
    expect(cards.map((card) => card.getAttribute('data-level-card'))).toEqual([
      'kvardar',
      '1',
      'staerd',
      '2',
      'accuracy',
      '0',
      '3',
      'temperature',
      'blad',
      'maelibekkur',
    ]);
    const card = cards[cards.length - 1] as HTMLElement;
    expect(within(card).getByText('Tilraun')).toBeTruthy();
    expect(within(card).getByText('Mælitilraunin')).toBeTruthy();
    expect(within(card).getByText('Tilraun 1: Eðlismassi')).toBeTruthy();
    expect(card.textContent).not.toMatch(/rétt/);

    fireEvent.click(card);
    expect(screen.getByText('Spá')).toBeTruthy();
    playThrough();
    press('Til baka í valmynd');
    const again = document.querySelector('[data-level-card="maelibekkur"]')!;
    expect(again.textContent).toContain('12 af 12 rétt');
  });

  it('opens every section from a shared menu card', () => {
    render(<App />);
    // No card's text holds the label another card is opened by: the recorded
    // phone paths click the first match.
    const labels = [
      'Tveir kvarðar',
      '1. Umreiknistuðlar',
      'Stærri eða minni tala?',
      '2. Stuðlar í keðju',
      'Hittni og nákvæmni',
      'Markverðir stafir',
      '3. Lengri dæmi og villuleit',
      'Hitastig',
      'Leystu á blaði',
      'Mælitilraunin',
    ];
    const cards = [...document.querySelectorAll<HTMLElement>('[data-level-card]')];
    labels.forEach((label, i) => {
      const first = cards.findIndex((card) => card.textContent!.includes(label));
      expect(first, label).toBe(i);
    });
  });
});
