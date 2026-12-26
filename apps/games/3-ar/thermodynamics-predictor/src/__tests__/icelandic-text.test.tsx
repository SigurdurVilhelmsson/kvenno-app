import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { GIBBS_K_PROBLEMS } from '../data/gibbs-k';
import { ALL_PROBLEMS, clockPastGuards, failTwice, openProblem, press, stubBrowser } from './play';

/**
 * The Icelandic a student reads.
 *
 * **Why this exists.** The game named one concept several ways and carried grammar slips and
 * English, found reading it through on 2026-09-23. Terms follow
 * `packages/shared/i18n/ordabok.md` (`vermi`, `vermibreyting`, `óreiða`, `útvermið`,
 * `innvermið`, `fast efni`, `vökvi`) and, where it is silent, the school's textbook
 * (`óreiðubreyting`, `örástand`, `vetnisperoxíð`, `við háan hita`, `tvíliðun`).
 *
 * The screens are rendered and read as a student reads them, so a comment in the source that
 * explains a change is not mistaken for the thing it explains.
 */

clockPastGuards();

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** What each screen said, and what it says now. */
const REPLACED: [string, string][] = [
  // Terms the glossary settles.
  ['ΔH (entalpía)', 'ΔH (vermi)'],
  ['ΔS (óregla/entrópia)', 'ΔS (óreiða)'],
  ['meiri óreglu', 'meiri óreiðu'],
  ['óreguáhrif', 'óreiðuáhrif'],
  ['en entrópía minnkar', 'en óreiða minnkar'],
  ['ΔH° (varmamismunur)', 'ΔH° (vermibreyting)'],
  ['ΔS° (óreiðumismunur)', 'ΔS° (óreiðubreyting)'],
  ['Entalpía (ΔH°)', 'Vermi (ΔH°)'],
  ['Varmalosandi', 'Útvermið'],
  ['Varmabindandi', 'Innvermið'],
  ['entrópía eykst', 'óreiða eykst'],
  ['entrópía minnkar', 'óreiða minnkar'],
  ['vinnur entrópía', 'vinnur óreiða'],
  ['örstaður', 'örástönd'],
  // English.
  ['Óreiða (Entropy)', 'Óreiða'],
  ['solid → liquid → gas', 'fast efni → vökvi → gas'],
  ['gas → liquid → solid', 'gas → vökvi → fast efni'],
  // Grammar.
  ['tvær drifkraftir', 'tvo drifkrafta'],
  ['ræður orkuáhrifin', 'ráða orkuáhrifin'],
  ['Fjögur Atburðarás', 'Fjórar atburðarásir'],
  ['Lofttegundir hvarf', 'Lofttegundir hverfa'],
  // A promise the game does not keep: Æfingarhamur has no hints.
  ['Ótakmarkaður tími, vísbendingar', 'Ótakmarkaður tími'],
  // One name for the crossover temperature on both screens (mobile-pass decision 110):
  // Kanna said `þveragahitastig`, the game `Umbreytingarhitastig`.
  ['þveragahitastig', 'umbreytingarhitastig'],
  // The graph's key and the English subscript (Siggi, 2026-12-25). `Tcross` is how a page's
  // text reads `T<sub>cross</sub>`.
  ['Y-skurður', 'Skurðpunktur við y-ás'],
  ['Tcross', 'Reikna umbreytingarhitastig'],
];

/**
 * Words that left with the screen they stood on. The menu's two mode buttons became a card
 * per level (`docs/game-ux-standard.md`), so their label, once a grammar slip, is gone.
 */
const GONE = ['Byrja æfingarhamur', 'Byrja æfingarham', 'Æfingarhamur'];

/** Everything a student can read: the menu, Kanna, and one problem of each pattern of signs. */
function everyScreen(): string {
  const seen: string[] = [];
  const { container } = render(<App />);
  seen.push(container.textContent ?? '');
  press(container, /ΔG breytist með hitastigi/);
  seen.push(container.textContent ?? '');
  fireEvent.change(within(container).getByLabelText(/Hitastig:/), { target: { value: '900' } });
  seen.push(container.textContent ?? '');
  cleanup();
  // Id 9 has ΔS° > 0 and id 10 ΔS° < 0. The reasoning for each pattern of signs comes with
  // the answer, after a second wrong try.
  for (const id of [9, 10, 3, 4]) {
    const view = openProblem(id);
    seen.push(view.container.textContent ?? '');
    failTwice(view.container);
    seen.push(view.container.textContent ?? '');
    cleanup();
  }
  return seen.join('\n');
}

/** Rendered once, on first use, after `beforeEach` has stubbed what jsdom lacks. */
let cached: string | undefined;
const screens = () => (cached ??= everyScreen());

describe('Icelandic on screen', () => {
  it.each(REPLACED)('no longer says "%s"', (old) => {
    expect(screens()).not.toContain(old);
  });

  it.each(REPLACED)('says "%s" as "%s"', (_, now) => {
    expect(screens()).toContain(now);
  });
});

describe('words that left with their screen', () => {
  it.each(GONE)('"%s" is nowhere', (old) => {
    expect(screens()).not.toContain(old);
  });
});

describe('the name of the practice mode', () => {
  // Siggi, 2026-12-23: one name in every Year 3 game. The menu no longer names the mode, but
  // two ΔG° og K problems say where their numbers come from, and kept this game's old
  // spelling until then. `hamur` is `hamnum` in the definite dative (BÍN).
  const sources = GIBBS_K_PROBLEMS.map((p) => p.source).join('\n');

  it('is spelt as ruled where ΔG° og K names it', () => {
    expect(sources).toContain('eins og í Æfingahamnum');
    expect(sources).not.toMatch(/æfingarham/i);
  });
});

describe('Icelandic in the problem data', () => {
  const strings = ALL_PROBLEMS.flatMap(({ problem }) => [
    problem.name,
    problem.reaction,
    problem.advancedTask ?? '',
  ]);
  const all = strings.join('\n');

  it.each([
    ['vetnisproxíð', 'vetnisperoxíð'],
    // Siggi's words, 2026-12-24: a folded protein is `umbrotið`, an unfolded one `óumbrotið`, and
    // he and the textbook spell the word with `ei`. The older forms are the next test's.
    ['(fellt)', '(umbrotið)'],
    ['(óvafið)', '(óumbrotið)'],
    ['við háum hita', 'við háan hita'],
    ['E° = 1.10 V', 'E° = 1,10 V'],
    // The textbook's word for this very reaction (ch. 18: "tvíliðun NO₂"); `Dímun` is in
    // neither it nor the glossary.
    ['Dímun NO₂', 'Tvíliðun NO₂'],
    // Decision 110: built on the glossary's `vatnsrof`; `vatnsrofhvarfun` is in neither source.
    ['ATP vatnsrofhvarfun', 'Vatnsrof ATP'],
    // Decision 110, Siggi's word (2026-10-23): steam reforming, as equilibrium-shifter names it
    // from the textbook; `Gufumyndun` read as vapour formation.
    ['Gufumyndun', 'Hvarf metans og vatnsgufu'],
  ])('"%s" is now "%s"', (old, now) => {
    expect(all).not.toContain(old);
    expect(all).toContain(now);
  });

  it('words the protein problem as ruled', () => {
    expect(strings).toContain('Prótein (umbrotið) → Prótein (óumbrotið)');
    // Every earlier spelling of the word, both earlier pairs for the two states, and the verb the
    // name and the question were built on, which was not ruled.
    expect(all).not.toMatch(/prót[íi]n|próteín|\(fell|óvafi|afv[öa]f/i);
  });

  it('names melting ice in the genitive', () => {
    expect(strings).not.toContain('Bræðsla ís');
    expect(strings).toContain('Bræðsla íss');
  });
});

describe('the Erfitt prompts', () => {
  // Mobile-pass decision 111 (b). Ids 23–30 told the student to compute K, use Hess's law or
  // −nFE°, or predict a melting point, under the heading `Áskorun`, and the grader checks only
  // ΔG° and the verdict. They are now questions to think about, and the box says it is not
  // graded.
  const advanced = ALL_PROBLEMS.filter(({ difficulty }) => difficulty === 'advanced');

  it('asks every prompt as a question, not as a task to hand in', () => {
    expect(advanced.length).toBeGreaterThan(0);
    for (const { problem } of advanced) {
      const task = problem.advancedTask ?? '';
      expect(task, `id ${problem.id}`).toMatch(/\?$/);
      expect(task, `id ${problem.id}`).not.toMatch(/^(Reiknaðu|Notaðu|Spáðu)\b/);
    }
  });

  it('labels the box as reflection that is not graded', () => {
    const { container } = openProblem(23);
    const text = container.textContent ?? '';
    expect(text).toContain('Til umhugsunar (ekki metið):');
    expect(text).not.toContain('Áskorun');
  });
});
