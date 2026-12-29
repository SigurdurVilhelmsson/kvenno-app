// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Rule, SectionProps } from '@shared/components/Sections';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

import { AlagningScreen } from '../components/AlagningScreen';
import { BensenScreen } from '../components/BensenScreen';
import { BlandadScreen } from '../components/BlandadScreen';
import { HverGefurScreen } from '../components/HverGefurScreen';
import { LeidirScreen } from '../components/LeidirScreen';
import { OrvarScreen } from '../components/OrvarScreen';
import { RedoxScreen } from '../components/RedoxScreen';
import { SkiptiScreen } from '../components/SkiptiScreen';
import { StakeindirScreen } from '../components/StakeindirScreen';
import { ADD_ITEMS, ADD_PREDICTION, ADD_SEARCH, ALKENES } from '../data/alagning';
import { NITRATIONS, RING_ITEMS, RING_PREDICTION, RING_SEARCH } from '../data/bensen';
import { MIXED } from '../data/blandad';
import { MARKED_ITEMS } from '../data/hverGefur';
import { PATH_ITEMS, PREDICTIONS, RATES, SEARCH_PAGE } from '../data/leidir';
import { ARROW_TASKS } from '../data/orvar';
import { GLASS_PREDICTION, LADDER, LADDER_PAGE, REDOX_ITEMS } from '../data/redox';
import { productOf, SWAP_ITEMS, WHOSE_WATER } from '../data/skipti';
import {
  CHAIN_PAGE,
  LIGHT_PREDICTION,
  MONOMERS,
  POLYMER_PAGE,
  RADICAL_ITEMS,
} from '../data/stakeindir';
import { alkeneEnds } from '../engine/addition';
import { clockPastNextGuard } from './next-guard-clock';
import { ENTER, onScreen, player } from './play';

/** Every counted section played through its real buttons. */

clockPastNextGuard();
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Game = ReturnType<typeof player>;

const predict = (game: Game, option: string) => {
  game.choose(option);
  game.press('Sjá hvað gerist');
  game.press('Áfram');
};

/** The question a search leads to: each wrong rule is met with something that breaks it. */
const findRule = (game: Game, page: { options: readonly Rule[]; found: string }) => {
  const right = page.options.filter(({ reply }) => reply === null);
  const wrong = page.options.filter(({ reply }) => reply !== null);
  expect(right).toHaveLength(1);
  for (const { text, reply } of wrong) {
    game.choose(text);
    expect(game.container.textContent).toContain(reply);
    expect(game.container.textContent).not.toContain(onScreen(page.found));
    expect(game.has('Áfram')).toBe(false);
  }
  game.choose(right[0].text);
  expect(game.container.textContent).toContain(onScreen(page.found));
  // A second tap of the finger can land on another rule, since the page has moved under it.
  game.choose(wrong[0].text);
  expect(game.container.textContent).toContain(onScreen(page.found));
};

/** The openings that are played through, a step at a time, with what each finds held back. */
const nameOf = (smiles: string) => nameMolecule(parseSmiles(smiles)).name;
const OPENINGS = {
  bensen(game: Game) {
    predict(game, String(RING_PREDICTION.options[0].label));
    for (const { group } of NITRATIONS) {
      expect(game.container.querySelector('[data-question]')).toBeNull();
      game.press(group);
    }
    findRule(game, RING_SEARCH);
    game.press('Áfram');
  },
  alagning(game: Game) {
    predict(game, String(ADD_PREDICTION.options[0].label));
    for (const smiles of ALKENES) {
      game.press(nameOf(smiles));
      for (const carbon of alkeneEnds(parseSmiles(smiles))) {
        expect(game.container.querySelector('[data-question]')).toBeNull();
        game.pick(`[data-alkene] [data-atom="${carbon}"]`);
      }
    }
    findRule(game, ADD_SEARCH);
    game.press('Áfram');
  },
  redox(game: Game) {
    for (const { smiles } of LADDER.slice(1)) {
      expect(game.container.querySelector('[data-question]')).toBeNull();
      game.press(nameOf(smiles));
    }
    findRule(game, LADDER_PAGE);
    game.press('Áfram');
    predict(game, String(GLASS_PREDICTION.options[0].label));
  },
  stakeindir(game: Game) {
    predict(game, String(LIGHT_PREDICTION.options[0].label));
    // A chain stopped too soon opens nothing.
    game.press('Stakeind');
    expect(game.container.textContent).toContain(CHAIN_PAGE.tooSoon);
    expect(game.has('Áfram')).toBe(false);
    game.press('Kveikja aftur á ljósinu');
    for (const partner of ['CH₄', 'Cl₂', 'CH₄', 'Cl₂', 'CH₄', 'Cl₂', 'Stakeind']) {
      expect(game.container.textContent).not.toContain(CHAIN_PAGE.found);
      game.press(partner);
    }
    expect(game.container.textContent).toContain('CH₃Cl: 3');
    expect(game.container.textContent).toContain(CHAIN_PAGE.found);
    game.press('Áfram');
    for (const { name, polymer } of MONOMERS) {
      game.press(name);
      expect(game.has('Áfram')).toBe(false);
      game.press('Bæta við einliðu');
      expect(game.container.textContent).not.toContain(polymer);
      game.press('Bæta við einliðu');
      expect(game.container.textContent).toContain(polymer);
    }
    expect(game.container.textContent).toContain(onScreen(POLYMER_PAGE.found));
    game.press('Áfram');
  },
};

const SECTIONS: {
  id: keyof typeof ENTER;
  Section: (props: SectionProps) => ReactNode;
  items: readonly { id: string }[];
  /** What stands before the page with `Byrja` on it, where there is such a page. */
  opening?: (game: Game) => void;
}[] = [
  { id: 'hver', Section: HverGefurScreen, items: MARKED_ITEMS, opening: () => {} },
  { id: 'orvar', Section: OrvarScreen, items: ARROW_TASKS, opening: () => {} },
  {
    id: 'skipti',
    Section: SkiptiScreen,
    items: SWAP_ITEMS,
    opening: (game) => predict(game, WHOSE_WATER.options[0].label),
  },
  {
    id: 'leidir',
    Section: LeidirScreen,
    items: PATH_ITEMS,
    opening: (game) => {
      for (const { options } of PREDICTIONS) predict(game, String(options[0].label));
      for (const { groups } of RATES) game.press(String(groups));
      game.press('Áfram');
    },
  },
  { id: 'bensen', Section: BensenScreen, items: RING_ITEMS, opening: OPENINGS.bensen },
  { id: 'alagning', Section: AlagningScreen, items: ADD_ITEMS, opening: OPENINGS.alagning },
  { id: 'redox', Section: RedoxScreen, items: REDOX_ITEMS, opening: OPENINGS.redox },
  {
    id: 'stakeindir',
    Section: StakeindirScreen,
    items: RADICAL_ITEMS,
    opening: OPENINGS.stakeindir,
  },
  {
    id: 'blandad',
    Section: BlandadScreen,
    items: MIXED.flatMap(({ id, product }) => [{ id }, { id: product.item.id }]),
  },
];

function open({ Section, opening }: (typeof SECTIONS)[number]) {
  const onComplete = vi.fn();
  const { container } = render(<Section onComplete={onComplete} onBack={() => {}} />);
  const game = player(container);
  if (opening) {
    opening(game);
    game.press('Byrja');
  }
  return { ...game, onComplete };
}

describe.each(SECTIONS)('$id', (section) => {
  const { id, items } = section;
  const enter = ENTER[id];

  it('counts every right answer', () => {
    const game = open(section);
    for (const item of items) {
      expect(game.item()).toBe(item.id);
      enter(game, item.id, true);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    expect(game.container.textContent).toContain(`${items.length} af ${items.length} rétt`);
    expect(game.onComplete).toHaveBeenCalledTimes(1);
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('counts a right second try, and holds the answer back until then', () => {
    const game = open(section);
    for (const item of items) {
      enter(game, item.id, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rangt');
      expect(game.verdict(), item.id).not.toContain('Rétt svar');
      expect(game.container.textContent, item.id).not.toContain('Myndefnin');
      game.press('Reyna aftur');
      enter(game, item.id, true);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('gives the answer after a second wrong try, and counts nothing', () => {
    const game = open(section);
    for (const item of items) {
      enter(game, item.id, false);
      game.press('Athuga');
      game.press('Reyna aftur');
      enter(game, item.id, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt svar');
      expect(game.has('Reyna aftur')).toBe(false);
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(0, items.length);
  });

  it('gives a hint that costs nothing', () => {
    const game = open(section);
    for (const item of items) {
      game.press('Vísbending');
      expect(game.container.querySelector('[data-hint]'), item.id).not.toBeNull();
      enter(game, item.id, true);
      game.press('Athuga');
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('starts over at the first item, past its opening', () => {
    const game = open(section);
    for (const item of items) {
      enter(game, item.id, true);
      game.press('Athuga');
      game.next();
    }
    game.press('Æfa aftur');
    expect(game.item()).toBe(items[0].id);
  });
});

describe('Kjarnsækin skiptihvörf', () => {
  it('names the product and what is left over, once the answer is out', () => {
    const game = open(SECTIONS[2]);
    for (const item of SWAP_ITEMS) {
      const { name, rest } = productOf(item);
      expect(game.container.querySelector('[data-product]')).toBeNull();
      ENTER.skipti(game, item.id, true);
      game.press('Athuga');
      const shown = game.container.querySelector('[data-product]')!.textContent;
      expect(shown, item.id).toContain(name);
      expect(shown, item.id).toContain(rest);
      game.next();
    }
  });

  it('goes back to the mark that has to change', () => {
    const game = open(SECTIONS[2]);
    ENTER.skipti(game, SWAP_ITEMS[0].id, false);
    game.press('Athuga');
    game.press('Reyna aftur');
    expect(game.ui.getByRole('button', { name: 'Tengi ✓' }).getAttribute('aria-pressed')).toBe(
      'true'
    );
  });
});

describe('SN1 og SN2', () => {
  it('names the two ways only when all four rates have been read', () => {
    const { container } = render(<LeidirScreen onComplete={() => {}} onBack={() => {}} />);
    const game = player(container);
    for (const { options } of PREDICTIONS) predict(game, String(options[0].label));
    for (const { groups } of RATES) {
      expect(container.textContent).not.toContain(onScreen(SEARCH_PAGE.found));
      game.press(String(groups));
    }
    expect(container.textContent).toContain(onScreen(SEARCH_PAGE.found));
  });
});
