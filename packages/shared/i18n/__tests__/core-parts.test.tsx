// @vitest-environment jsdom
import { createElement, type ComponentType } from 'react';

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Which cards carry `Aðalatriði`, course by course, from the list Siggi approved on 2026-12-31.
 * A second-year game opened from the Year 3 list (`?ar=3`) marks what the elective takes there.
 *
 * Unmarked on purpose: the autumn courses EFNA2AT02 and EFNA3JL05, whose list waits for their
 * weekly plans, and the two reviews, where every card would carry the mark.
 */
const CORE: Record<string, Record<string, string[]>> = {
  EFNA2MH03: {
    '1-ar/stilla-efnajofnur': [
      '2. Fleiri frumefni í jöfnu',
      'Frá lýsingu til jöfnu',
      'Tegundir efnahvarfa',
    ],
    '1-ar/molmassi': ['1. Mólmassi', '2. Í mól og til baka', 'Hvar eru flest atóm?'],
    '1-ar/reynsluformulur': [
      '1. Frá massa að formúlu',
      '2. Reikna reynsluformúlu',
      '3. Sameindaformúla og bruni',
    ],
    '1-ar/einingakedjan': ['2. Keðjur í tveimur skrefum', '3. Lengri keðjur með efnajöfnum'],
    '1-ar/takmarkandi': [
      '1. Hvort klárast fyrst?',
      'Byrjun, breyting, lok',
      '3. Heimtur í grömmum',
    ],
    '1-ar/lausnir': ['Rafkleyfi', '3. Reikna styrk og þynningu', 'Jónir í lausn'],
    '1-ar/utfellingarhvorf': ['1. Leysnireglur og jónajöfnur', '3. Nettójónajafnan'],
  },
  EFNA2EH05: {
    '2-ar/hess-law': [
      'Innri orka: varmi og vinna',
      'Varmamælingar',
      'Frá grömmum í kJ',
      '2. Jöfnur lagðar saman',
      '3. ΔH úr myndunarvermi',
      'Tengjaorka',
    ],
    '2-ar/organic-nomenclature': [
      'Lengsta keðjan',
      'Tvítengi og þrítengi',
      'Alkóhól, aldehýð og ketón',
      'Karboxýlsýrur og esterar',
    ],
    '2-ar/kinetics': [
      '2. Hraðalögmál',
      'Arrheniusarjafnan',
      '3. Hvarfgangur',
      'Orkurit með mörgum skrefum',
    ],
    '2-ar/rafeindabygging': ['1. Skammtatölur', '2. Rafeindaskipan', 'Jónir og eðalgös'],
    '2-ar/redox-reactions': ['1. Oxunartölur', '2. Greina redox-hvörf'],
    '2-ar/lewis-structures': [
      'Tegundir tengja',
      'Grindarorka',
      '2. Teikna Lewis-myndir',
      '3. Formleg hleðsla og vokmyndir',
    ],
    '2-ar/vsepr-geometry': ['1. VSEPR-kenning', '2. Spá fyrir um lögun', 'Skautuð eða óskautuð?'],
    '2-ar/intermolecular-forces': ['1. Greina kraftana', '2. Raða eftir eiginleikum'],
  },
  EFNA3RL05: {
    '2-ar/rafeindabygging': ['Blokkir lotukerfisins'],
    '2-ar/redox-reactions': ['Jöfnur í súrri lausn', 'Jöfnur í basískri lausn'],
    '3-ar/lotubundnir-eiginleikar': [
      '2. Regla Slaters',
      '3. Línurit frá Li til Ar',
      '4. Stærð atóma og jóna',
      '5. Jónunarorka og rafeindasækni',
    ],
    '3-ar/galvaniker': ['1. Kerið', '2. Kerritun', '4. Kerspenna, ΔG° og K', '5. Nernst-jafnan'],
    '3-ar/rafgreining': ['1. Rafkerið', '3. Frá straumi til massa'],
    '3-ar/kjarnahvorf': ['1. Kjarnajöfnur', '3. Tegundir sundrunar'],
    '3-ar/helmingunartimi': [
      '1. Helmingað í huganum',
      '2. Reiknað með sundrunarstuðli',
      '4. Aldur með kolefni-14',
    ],
    '3-ar/kjarnorka': [
      '1. Massarýrð og bindiorka',
      '2. Bindiorka á hverja kjarnaeind',
      '3. Klofnun og samruni',
    ],
  },
  EFNA3LÍ05: {
    '2-ar/organic-nomenclature': [
      'Halógenar og greinóttir hliðarhópar',
      'Eterar, amín og amíð',
      'Cis, trans, E og Z',
      'Frá nafni til byggingar',
    ],
    '2-ar/vsepr-geometry': ['3. Svigrúmablöndun og skautun', 'σ- og π-tengi í stærri sameindum'],
    '3-ar/lifraen-efnahvorf': [
      '3. Kjarnsækin skiptihvörf',
      '5. Hvörf á bensenhring',
      '6. Álagningarhvörf',
      '7. Oxun og afoxun',
      'Hvað myndast?',
    ],
    '3-ar/hendni': ['2. Hendnimiðjur', '3. Handhverfur'],
    '3-ar/sykrur': ['2. Sykrur í hring', '3. Tvísykrur', 'Lestu sykruna'],
    '3-ar/fituefni': ['1. Fitusýrur', '2. Þríglýseríð', '4. Sápa'],
    '3-ar/protein': ['1. Amínósýrur', '2. Hleðsla og pH', '3. Peptíð'],
  },
};

const gamesRoot = join(__dirname, '..', '..', '..', '..', 'apps', 'games');
const open = async (game: string, search = '') => {
  window.history.replaceState(null, '', `/${search}`);
  const { default: App } = (await import(join(gamesRoot, game, 'src', 'App.tsx'))) as {
    default: ComponentType;
  };
  const { container } = render(createElement(App));
  const cards = [...container.querySelectorAll<HTMLElement>('button.game-card')];
  return {
    marked: cards
      .filter((card) => card.querySelector('[data-core-mark]'))
      .map((card) => card.querySelector('.text-xl.font-bold')!.textContent),
    both: cards.filter(
      (card) => card.querySelector('[data-core-mark]') && card.querySelector('[data-extra-mark]')
    ).length,
    cards: cards.length,
    notes: container.querySelectorAll('[data-core-note]').length,
  };
};

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const VISITS = Object.entries(CORE).flatMap(([course, games]) =>
  Object.entries(games).map(([game, titles]) => ({ course, game, titles }))
);

describe('the core parts on the menus', () => {
  it.each(VISITS)(
    'marks the core parts of $game in $course, and says once what the mark means',
    async ({ course, game, titles }) => {
      const fromElective = course.startsWith('EFNA3') && game.startsWith('2-ar/');
      const menu = await open(game, fromElective ? '?ar=3' : '');
      expect(menu.marked).toEqual(titles);
      expect(menu.notes).toBe(1);
      // A mark on every card would say nothing, and no core part goes beyond the course.
      expect(menu.marked.length).toBeLessThan(menu.cards);
      expect(menu.both).toBe(0);
    },
    30_000
  );

  const listed = new Set(VISITS.map(({ game }) => game));
  const others = ['1-ar', '2-ar', '3-ar'].flatMap((year) =>
    readdirSync(join(gamesRoot, year))
      .filter((name) => existsSync(join(gamesRoot, year, name, 'src', 'App.tsx')))
      .map((name) => `${year}/${name}`)
      .filter((game) => !listed.has(game))
  );
  it.each([...others.map((game) => [game, '']), ['2-ar/rafeindabygging', '?ar=1']])(
    'marks nothing in %s%s, which has no approved list',
    async (game, search) => {
      const menu = await open(game, search);
      expect(menu.marked).toEqual([]);
      expect(menu.notes).toBe(0);
    },
    30_000
  );
});
