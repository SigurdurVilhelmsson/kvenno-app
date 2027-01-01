// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReviewSection, type ReviewTopic } from '@shared/components/Sections';

import App from '../App';
import { FINAL_TITLE, FINAL_TOPICS, MID_TITLE, MID_TOPICS } from '../data/topics';
import { clockPastNextGuard } from './next-guard-clock';
import { player } from './play';

clockPastNextGuard();
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

const SETS = [
  { title: MID_TITLE, topics: MID_TOPICS },
  { title: FINAL_TITLE, topics: FINAL_TOPICS },
];
const TOPICS = SETS.flatMap(({ topics }) => topics);
const ALL = TOPICS.flatMap(({ variants }) => variants);

function open(topics: readonly ReviewTopic[], title: string) {
  const onComplete = vi.fn();
  const { container } = render(
    <ReviewSection title={title} topics={topics} onComplete={onComplete} onBack={() => {}} />
  );
  return { ...player(container, ALL), onComplete };
}
const topicOf = (topics: readonly ReviewTopic[], id: string) =>
  topics.find(({ variants }) => variants.some((task) => task.id === id))!;

describe.each(SETS)('$title', ({ title, topics }) => {
  const total = topics.length;

  it('asks one item of every topic, and every item in three runs, each answered right', () => {
    const game = open(topics, title);
    const seen = new Set<string>();
    for (let round = 0; round < 3; round += 1) {
      const asked = new Set<string>();
      for (let i = 0; i < total; i += 1) {
        seen.add(game.itemId());
        asked.add(topicOf(topics, game.itemId()).id);
        // No two options may read the same: one would be right and the other marked wrong.
        const options = game.ui.queryAllByRole('radio').map((radio) => radio.textContent!.trim());
        expect(new Set(options).size, game.itemId()).toBe(options.length);
        // A value put in a sentence without its text prints as [object Object].
        expect(document.body.textContent, game.itemId()).not.toContain('[object');
        game.answer(true);
        game.press('Athuga');
        expect(game.verdict(), game.itemId()).toContain('Rétt!');
        game.next();
      }
      expect(asked.size).toBe(total);
      expect(game.onComplete).toHaveBeenLastCalledWith(total, total);
      expect(game.container.querySelector('[data-to-practise]')).toBeNull();
      game.press('Æfa aftur');
    }
    expect(seen.size).toBe(topics.reduce((sum, { variants }) => sum + variants.length, 0));
  });

  it('holds the answer back after a first wrong try and gives it after the second', () => {
    const game = open(topics, title);
    for (let round = 0; round < 3; round += 1) {
      const links = new Set<string>();
      for (let i = 0; i < total; i += 1) {
        links.add(topicOf(topics, game.itemId()).practised.href);
        game.answer(false);
        game.press('Athuga');
        const first = game.verdict();
        expect(first, game.itemId()).toContain('Rangt');
        expect(first, game.itemId()).not.toContain('Rétt svar');
        game.press('Reyna aftur');
        game.answer(false);
        game.press('Athuga');
        expect(game.verdict(), game.itemId()).toContain('Rétt svar');
        game.next();
      }
      const shown = [...game.container.querySelectorAll('[data-to-practise] a')].map((a) =>
        a.getAttribute('href')
      );
      expect(new Set(shown)).toEqual(links);
      expect(shown).toHaveLength(links.size);
      game.press('Æfa aftur');
    }
  });

  it('never says on an item which topic or game it comes from', () => {
    const game = open(topics, title);
    for (let i = 0; i < total; i += 1) {
      const { practised } = topicOf(topics, game.itemId());
      expect(game.container.textContent).not.toContain(practised.section);
      game.answer(true);
      game.press('Athuga');
      game.next();
    }
  });
});

describe('the links to where a topic is practised', () => {
  const games = join(__dirname, '../../../..');
  const source = (folder: string): string =>
    readdirSync(folder, { withFileTypes: true })
      .filter(({ name }) => name !== '__tests__')
      .map((entry) =>
        entry.isDirectory()
          ? source(join(folder, entry.name))
          : /\.tsx?$/.test(entry.name)
            ? readFileSync(join(folder, entry.name), 'utf8')
            : ''
      )
      .join('\n');

  it.each([...new Set(TOPICS.map(({ practised }) => practised))])(
    '$href is $game: $section',
    ({ href, game, section }) => {
      const year = href.startsWith('../') ? '2-ar' : '3-ar';
      const [, file, screen] = href.match(/([^/]+)\.html(?:\?ar=3)?#(.+)$/)!;
      expect(existsSync(join(games, year, file))).toBe(true);
      const text = source(join(games, year, file, 'src'));
      // Gaslögmál and Gibbs-orka put an address and a numbered name together from their parts.
      const built = ['gas-law-challenge', 'thermodynamics-predictor'].includes(file);
      const address = built ? screen.replace(/\d$|-.*$/, '') : screen;
      expect(text).toContain(`'${address}'`);
      expect(text).toContain(built ? section.replace(/^\d\. /, '') : section);
      expect(readFileSync(join(games, year, file, 'index.html'), 'utf8')).toContain(
        `<title>${game} - `
      );
    }
  );
});

describe('the menu', () => {
  it('opens each set under the name on its card, and counts what is done', () => {
    const { container } = render(<App />);
    const game = player(container, ALL);
    for (const { title, topics } of SETS) {
      expect(container.textContent).toContain(`Dæmin eru ${topics.length}.`);
      game.press(new RegExp(title));
      expect(within(container).getByRole('heading', { level: 1 }).textContent).toContain(title);
      game.press(/Til baka/);
    }
    game.press(new RegExp(MID_TITLE));
    for (let i = 0; i < MID_TOPICS.length; i += 1) {
      game.answer(true);
      game.press('Athuga');
      game.next();
    }
    game.press('Til baka í valmynd');
    expect(container.textContent).toContain('1 af 2 hlutum lokið');
    expect(container.textContent).not.toMatch(/\bstig(i|s|um|a)?\b/i);
  });
});
