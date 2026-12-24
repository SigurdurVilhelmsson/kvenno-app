// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  GROUPS_NUMBER_ORDER_NAME,
  GROUPS_RIGHT_NAME,
  NamePracticeScreen,
  RINGS_CHAIN_NAME,
  RINGS_COUNT_NAME,
  RINGS_RIGHT_NAME,
} from '../components/NamePracticeScreen';
import { PRACTICES, type PracticeId } from '../data/naming-practice';
import {
  atom,
  button,
  chips,
  finish,
  markParent,
  nameNow,
  numberIt,
  pickChips,
  pickName,
  playItem,
  predict,
  press,
  repick,
  setUpNamePlay,
  slot,
  solutions,
  tapAtom,
  tray,
  verdict,
  wait,
  wrongChip,
  type Solution,
} from './name-play';

/**
 * The naming practices built on the class's booklet, played through their real buttons
 * (`name-play.ts`): the opening prediction, the three steps of a molecule with what each
 * refuses, where focus goes, and which molecules a run counts.
 */

setUpNamePlay();

const RIGHT: Record<PracticeId, string> = { groups: GROUPS_RIGHT_NAME, rings: RINGS_RIGHT_NAME };

/** Renders a practice and answers its prediction. */
function open(id: PracticeId, prediction = RIGHT[id]) {
  const run = solutions(id);
  const onComplete = vi.fn();
  const onBack = vi.fn();
  render(<NamePracticeScreen practice={PRACTICES[id]} onComplete={onComplete} onBack={onBack} />);
  predict(prediction);
  return { run, onComplete, onBack };
}

/** Plays the molecules before the one at `index` without a slip. */
function playTo(run: readonly Solution[], index: number): Solution {
  run.slice(0, index).forEach((solution) => {
    playItem(solution);
    press('Næsta');
  });
  return run[index];
}

const position = (text: string) => screen.queryByLabelText(text);
const pressable = () => document.querySelectorAll('button[data-atom]').length;
const said = () => verdict()!.textContent!;
/** The name a first slot's wrong chip makes, as the verdict quotes it. */
const nameNowBefore = (solution: Solution) =>
  solution.name.replace(solution.chips[0], wrongChip(solution, 0));

describe('the opening prediction', () => {
  it('offers, for two kinds of side group, the name by the numbers and by the alphabet', () => {
    expect(GROUPS_RIGHT_NAME).toBe('4-etýl-2-metýlhexan');
    expect(GROUPS_NUMBER_ORDER_NAME).toBe('2-metýl-4-etýlhexan');
    render(
      <NamePracticeScreen practice={PRACTICES.groups} onComplete={() => {}} onBack={() => {}} />
    );
    for (const name of [GROUPS_NUMBER_ORDER_NAME, GROUPS_RIGHT_NAME, 'Bæði nöfnin eru rétt']) {
      expect(screen.getByRole('radio', { name })).toBeTruthy();
    }
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('offers, for a ring, its own name, the chain`s and the count of every carbon', () => {
    expect(RINGS_RIGHT_NAME).toBe('etýlhringhexan');
    expect(RINGS_CHAIN_NAME).toBe('hringhexýletan');
    expect(RINGS_COUNT_NAME).toBe('oktan');
    render(
      <NamePracticeScreen practice={PRACTICES.rings} onComplete={() => {}} onBack={() => {}} />
    );
    for (const name of [RINGS_CHAIN_NAME, RINGS_RIGHT_NAME, RINGS_COUNT_NAME]) {
      expect(screen.getByRole('radio', { name })).toBeTruthy();
    }
  });

  it('says what the drawing is, and gives nothing away before the commit', () => {
    render(
      <NamePracticeScreen practice={PRACTICES.rings} onComplete={() => {}} onBack={() => {}} />
    );
    expect(position('1 af 7')).toBeTruthy();
    expect(screen.getByText(/Þetta er beinagrindarmynd: hvert horn og hver endi á striki/));
    // The name is on the options and nowhere else, and no verdict stands yet.
    expect(screen.getAllByText(RINGS_RIGHT_NAME)).toHaveLength(1);
    expect(screen.queryByText(/Spáin stóðst/)).toBeNull();
    expect(button('Áfram')).toBeNull();
  });

  it('shows the answer and its reason for a wrong prediction, and counts nothing', () => {
    const run = solutions('groups');
    const onComplete = vi.fn();
    render(
      <NamePracticeScreen practice={PRACTICES.groups} onComplete={onComplete} onBack={() => {}} />
    );
    fireEvent.click(screen.getByRole('radio', { name: GROUPS_NUMBER_ORDER_NAME }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    expect(screen.getByText(/taldir upp í stafrófsröð, ekki í röð talnanna/)).toBeTruthy();
    press('Áfram');
    expect(position('2 af 7')).toBeTruthy();
    finish(run);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });
});

describe('a run', () => {
  it('poses the six molecules in order and reports its result once', () => {
    const { run, onComplete } = open('groups');
    expect(run).toHaveLength(6);
    expect(position('2 af 7')).toBeTruthy();
    expect(screen.getByText('Skref 1 af 3.')).toBeTruthy();
    run.forEach((solution, index) => {
      expect(position(`${index + 2} af 7`)).toBeTruthy();
      playItem(solution);
      // The verdict on the name says the name the engine gives this molecule.
      expect(said()).toContain(`${solution.name}.`);
      expect(onComplete).not.toHaveBeenCalled();
      press(index === 5 ? 'Sjá niðurstöður' : 'Næsta');
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
    expect(screen.getByText('6 af 6 rétt')).toBeTruthy();
  });

  it('plays the rings through as well, the ring that is a side group included', () => {
    const { run, onComplete } = open('rings');
    expect(run.map((solution) => solution.ring)).toEqual([true, true, true, true, true, false]);
    finish(run);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
    expect(screen.getByText('6 af 6 rétt')).toBeTruthy();
  });

  it('starts a second run at the first molecule, without the prediction', () => {
    const { run, onComplete } = open('groups');
    finish(run);
    press('Æfa aftur');
    expect(screen.queryByRole('radio')).toBeNull();
    expect(position('2 af 7')).toBeTruthy();
    expect(screen.getByText('Skref 1 af 3.')).toBeTruthy();
    // Nothing is left of the first run's marks.
    expect(button('Athuga')!.disabled).toBe(true);
    finish(run);
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('leads back to the menu from the bar and from the result', () => {
    const { run, onBack } = open('groups');
    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    finish(run);
    press('Til baka í valmynd');
    expect(onBack).toHaveBeenCalledTimes(2);
  });
});

describe('step 1, the chain or the ring', () => {
  it('cannot be checked with nothing marked, and a second press takes a mark off', () => {
    const { run } = open('groups');
    const [first] = run[0].parent;
    expect(button('Athuga')!.disabled).toBe(true);
    expect(screen.getByText('Ekkert kolefni merkt.')).toBeTruthy();
    tapAtom(first);
    expect(atom(first).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('1 kolefni merkt.')).toBeTruthy();
    expect(button('Athuga')!.disabled).toBe(false);
    tapAtom(first);
    expect(atom(first).getAttribute('aria-pressed')).toBe('false');
    expect(button('Athuga')!.disabled).toBe(true);
  });

  it('refuses a chain that is too short without saying how long the right one is', () => {
    const { run } = open('groups');
    const short = run[0].parent.slice(0, 3);
    markParent(run[0], short);
    expect(said()).toContain('Rangt');
    expect(said()).toContain('Þetta er keðja með 3 kolefnum, en í sameindinni er lengri keðja.');
    expect(said()).not.toContain('Lengsta keðjan hefur');
    // The step has to be right before the next opens: no way on, only another try.
    expect(button('Næsta')).toBeNull();
    expect(button('Athuga')).toBeNull();
    expect(button('Reyna aftur')).toBeTruthy();
    // While the verdict stands the drawing is a picture, with the marks on it.
    expect(pressable()).toBe(0);
    expect(screen.getByRole('img', { name: /með merkingum þínum/ })).toBeTruthy();

    press('Reyna aftur');
    expect(verdict()).toBeNull();
    for (const id of short) expect(atom(id).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('3 kolefni merkt.')).toBeTruthy();
  });

  it('says how long the chain is on the second wrong try', () => {
    const { run } = open('groups');
    markParent(run[0], run[0].parent.slice(0, 3));
    press('Reyna aftur');
    press('Athuga');
    expect(said()).toContain(`Lengsta keðjan hefur ${run[0].parent.length} kolefni.`);
    expect(button('Næsta')).toBeNull();
  });

  it('names the slip: carbons apart, and a chain that forks', () => {
    const { run } = open('groups');
    const { parent } = run[0];
    markParent(run[0], [parent[0], parent[2]]);
    expect(said()).toContain('hanga ekki öll saman');
    press('Reyna aftur');
    // Every carbon of the molecule: the chain and both side groups.
    const marked = [parent[0], parent[2]];
    for (const each of PRACTICES.groups.molecules[0].atoms) {
      if (!marked.includes(each.id)) tapAtom(each.id);
    }
    press('Athuga');
    expect(said()).toContain('Keðja greinist ekki');
  });

  it('drops the second tap of a double tap on Reyna aftur', () => {
    const { run } = open('groups');
    markParent(run[0], run[0].parent.slice(0, 3));
    wait(1000);
    fireEvent.click(button('Reyna aftur')!);
    // Athuga stands where Reyna aftur was: the same marks must not be checked again.
    fireEvent.click(button('Athuga')!);
    expect(verdict()).toBeNull();
    wait(500);
    fireEvent.click(button('Athuga')!);
    expect(verdict()).toBeTruthy();
  });

  it('tells a ring with something on it from the ring itself', () => {
    const { run } = open('rings');
    const everything = PRACTICES.rings.molecules[0].atoms.map((each) => each.id);
    markParent(run[0], everything);
    expect(said()).toContain('Þú merktir hringinn og meira til.');
    expect(said()).not.toContain('Hringurinn hefur');
    press('Reyna aftur');
    press('Athuga');
    expect(said()).toContain('Hringurinn hefur 5 kolefni og nafnið er byggt á honum.');
  });

  it('refuses the ring where the chain has more carbons, and says why only the second time', () => {
    const { run } = open('rings');
    const last = playTo(run, 5);
    const ring = PRACTICES.rings.molecules[5].rings[0];
    markParent(last, ring);
    expect(said()).toContain('Þú merktir hringinn. Berðu saman fjölda kolefna');
    expect(said()).not.toContain('Hringurinn hefur');
    press('Reyna aftur');
    press('Athuga');
    expect(said()).toContain('Hringurinn hefur 4 kolefni en lengsta keðjan 6.');
    press('Reyna aftur');
    // The marks are changed for the chain's, and the step passes.
    for (const id of ring) tapAtom(id);
    markParent(last);
    expect(screen.getByText('Rétt: lengsta keðjan hefur 6 kolefni, fleiri en hringurinn.'));
  });
});

describe('step 2, the numbering', () => {
  it('offers a chain`s two ends and cannot be checked before one is picked', () => {
    const { run } = open('groups');
    markParent(run[0]);
    expect(screen.getByText('Skref 2 af 3.')).toBeTruthy();
    expect(screen.getByText(`Rétt: lengsta keðjan hefur ${run[0].parent.length} kolefni.`));
    expect(pressable()).toBe(2);
    expect(button('Athuga')!.disabled).toBe(true);
    tapAtom(run[0].taps[0]);
    expect(atom(run[0].taps[0]).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/^Talið frá þessum enda eru hliðarhóparnir tengdir við kolefni/));
    expect(button('Athuga')!.disabled).toBe(false);
  });

  it('refuses the wrong end with the rule, and clears it for the next try', () => {
    const { run } = open('groups');
    markParent(run[0]);
    numberIt(run[0], run[0].wrongTaps!);
    expect(said()).toContain('Rangt');
    expect(said()).toContain(
      'Keðjan er númeruð þannig að hliðarhóparnir fái lægstu mögulegu tölur.'
    );
    expect(button('Næsta')).toBeNull();
    expect(pressable()).toBe(0);
    press('Reyna aftur');
    expect(verdict()).toBeNull();
    expect(pressable()).toBe(2);
    expect(button('Athuga')!.disabled).toBe(true);
    numberIt(run[0]);
    expect(screen.getByText('Rétt: svona er keðjan númeruð.')).toBeTruthy();
    expect(screen.getByText('Skref 3 af 3.')).toBeTruthy();
  });

  it('says so where both ends give the same numbers and the alphabet decides', () => {
    const { run } = open('groups');
    const tie = playTo(run, 2);
    expect(tie.name).toBe('3-etýl-5-metýlheptan');
    markParent(tie);
    numberIt(tie, tie.wrongTaps!);
    expect(said()).toContain('Hin leiðin gefur sömu tölur.');
    expect(said()).toContain('framar í stafrófinu');
  });

  it('asks on a ring for carbon 1 and then for carbon 2 beside it', () => {
    const { run } = open('rings');
    const two = playTo(run, 1);
    markParent(two);
    expect(screen.getByText('Hvernig er hringurinn númeraður?')).toBeTruthy();
    expect(pressable()).toBe(two.parent.length);
    const [one, next] = two.taps;
    tapAtom(one);
    expect(screen.getByText('Ýttu nú á kolefnið við hliðina sem fær töluna 2.')).toBeTruthy();
    expect(button('Athuga')!.disabled).toBe(true);
    // Carbon 1 and the two carbons beside it.
    expect(pressable()).toBe(3);
    // Carbon 1 pressed again starts the numbering over.
    tapAtom(one);
    expect(pressable()).toBe(two.parent.length);
    tapAtom(one);
    tapAtom(next);
    expect(button('Athuga')!.disabled).toBe(false);
    press('Athuga');
    expect(screen.getByText('Rétt: svona er hringurinn númeraður.')).toBeTruthy();
  });

  it('refuses a ring numbered from a carbon with no side group', () => {
    const { run } = open('rings');
    const two = playTo(run, 1);
    markParent(two);
    const bare = two.parent.find((id) => !two.taps.includes(id))!;
    const beside = two.parent[(two.parent.indexOf(bare) + 1) % two.parent.length];
    numberIt(two, [bare, beside]);
    expect(said()).toMatch(
      /Kolefni 1 í hring er alltaf kolefni sem hliðarhópur er tengdur við\.|lægstu mögulegu tölur/
    );
    expect(button('Næsta')).toBeNull();
  });

  it('is skipped where the name has no number', () => {
    const { run } = open('rings');
    expect(run[0].name).toBe('metýlhringpentan');
    expect(run[0].taps).toEqual([]);
    expect(screen.getByText('Skref 1 af 2.')).toBeTruthy();
    markParent(run[0]);
    expect(screen.getByText('Skref 2 af 2.')).toBeTruthy();
    expect(screen.getByText('Rétt: nafnið er byggt á hringnum, sem hefur 5 kolefni.'));
    expect(screen.getByText('Hvað heitir sameindin?')).toBeTruthy();
    expect(tray()).toBeTruthy();
  });
});

describe('step 3, the name', () => {
  function atName(id: PracticeId, index = 0) {
    const { run, onComplete } = open(id);
    const solution = playTo(run, index);
    markParent(solution);
    numberIt(solution);
    return { run, solution, onComplete };
  }

  it('opens the slots from the left and cannot be checked until every part is picked', () => {
    const { solution } = atName('groups');
    const count = solution.chips.length;
    expect(button('Athuga')!.disabled).toBe(true);
    solution.chips.forEach((label, index) => {
      expect(slot(index)!.getAttribute('aria-current')).toBe('true');
      expect(within(chips()!).getAllByRole('button')).toHaveLength(solution.offered[index].length);
      expect(button('Athuga')!.disabled).toBe(true);
      pickChips([label]);
    });
    expect(count).toBe(6);
    expect(chips()).toBeNull();
    expect(screen.getByText('Ýttu á hluta nafnsins til að breyta honum.')).toBeTruthy();
    expect(nameNow()).toBe(solution.name);
    expect(button('Athuga')!.disabled).toBe(false);
  });

  it('reads the name out as it grows, with a word where a part is missing', () => {
    const { solution } = atName('groups');
    expect(nameNow()).toContain('eyða');
    pickChips(solution.chips.slice(0, 2));
    expect(nameNow().startsWith('4-etýl-')).toBe(true);
    expect(nameNow()).toContain('eyða');
    expect(slot(0)!.getAttribute('aria-label')).toBe('Hluti 1 af 6, tölur: 4');
    expect(slot(2)!.getAttribute('aria-label')).toBe('Hluti 3 af 6, tölur: auður');
  });

  it('lets a part be changed before the name is checked', () => {
    const { solution } = atName('groups');
    pickChips(solution.chips);
    fireEvent.click(slot(1)!);
    expect(screen.getByRole('group', { name: 'Hluti 2 af 6: Hliðarhópur' })).toBeTruthy();
    const on = within(chips()!).getByRole('button', { name: solution.chips[1] });
    expect(on.getAttribute('aria-pressed')).toBe('true');
    const other = wrongChip(solution, 1);
    fireEvent.click(within(chips()!).getByRole('button', { name: other }));
    // The slot closes again, since no part is missing.
    expect(chips()).toBeNull();
    expect(nameNow()).toBe(solution.name.replace(solution.chips[1], other));
  });

  it('explains a right name by the chain, the side groups and the alphabet', () => {
    const { solution } = atName('groups');
    pickName(solution);
    expect(said()).toContain('Rétt!');
    expect(said()).toContain(`${solution.name}. Lengsta keðjan hefur 7 kolefni: heptan.`);
    expect(said()).toContain('taldir upp í stafrófsröð (e og m).');
    // Once checked the name cannot be changed, and the way on is there.
    expect(slot(0)).toBeNull();
    expect(button('Reyna aftur')).toBeNull();
    expect(button('Næsta')).toBeTruthy();
  });

  it('does not give the name away on a first wrong try', () => {
    const { run, solution, onComplete } = atName('groups');
    const wrong = wrongChip(solution, 0);
    pickName(solution, { 0: wrong });
    expect(said()).toContain('Rangt');
    expect(said()).toContain('á ekki við þessa sameind.');
    expect(said()).toContain('Lestu hana af tölunum á myndinni.');
    expect(said()).not.toContain(solution.name);
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeTruthy();

    press('Reyna aftur');
    // The picks are kept, so only the wrong part has to be changed.
    expect(verdict()).toBeNull();
    expect(nameNow()).toBe(solution.name.replace(solution.chips[0], wrong));
    repick(0, solution.chips[0]);
    press('Athuga');
    expect(said()).toContain('Rétt!');
    // A right second try counts.
    press('Næsta');
    finish(run, 1);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });

  it('prints the name with its reason after a second wrong try, and does not count it', () => {
    const { run, solution, onComplete } = atName('groups');
    pickName(solution, { 0: wrongChip(solution, 0) });
    press('Reyna aftur');
    press('Athuga');
    expect(said()).toContain(`Rétt nafn er ${solution.name}.`);
    expect(said()).toContain('Lengsta keðjan hefur 7 kolefni');
    expect(button('Reyna aftur')).toBeNull();
    press('Næsta');
    finish(run, 1);
    expect(onComplete).toHaveBeenCalledWith(5, 6);
  });

  it('names the slip: side groups cited out of alphabetical order', () => {
    const { solution } = atName('groups');
    expect(solution.chips.slice(0, 4)).toEqual(['4', 'etýl', '3', 'metýl']);
    pickName(solution, { 1: 'metýl', 3: 'etýl' });
    expect(said()).toContain('Ólíkir hliðarhópar eru taldir upp í stafrófsröð.');
    expect(said()).not.toContain(solution.name);
  });

  it('names the slip: a number written where one side group sits on a ring', () => {
    const { solution } = atName('rings');
    expect(solution.chips).toEqual(['engin tala', 'metýl', 'hringpent', 'an']);
    expect(solution.offered[0]).toContain('1');
    pickName(solution, { 0: '1' });
    expect(nameNow()).toBe('1-metýlhringpentan');
    expect(said()).toContain('Á hring með einn hliðarhóp eru allir staðir eins.');
    press('Reyna aftur');
    repick(0, 'engin tala');
    expect(nameNow()).toBe('metýlhringpentan');
    press('Athuga');
    expect(said()).toContain('Einn hliðarhópur á hring þarf enga tölu');
  });

  it('gives a name that opens the verdict a capital, as the game does elsewhere', () => {
    const { solution } = atName('rings');
    pickName(solution);
    expect(said()).toContain('Metýlhringpentan. Nafnið er byggt á hringnum, sem hefur 5 kolefni');
  });

  it('keeps a name in the verdict on one line', () => {
    const { solution } = atName('groups');
    pickName(solution, { 0: wrongChip(solution, 0) });
    const name = within(verdict()!).getByText(nameNowBefore(solution));
    expect(name.className).toContain('whitespace-nowrap');
  });

  it('names the slip: a ring named as a chain', () => {
    const { solution } = atName('rings');
    expect(solution.offered[2]).toContain('pent');
    pickName(solution, { 2: 'pent' });
    expect(said()).toContain('Nafn sem er byggt á hring byrjar á hring-');
  });
});

describe('what a run counts', () => {
  const result = () => screen.getByText(/^\d af 6 rétt$/).textContent;

  it('counts a chain found on the second try, and not on the third', () => {
    const second = open('groups');
    markParent(second.run[0], second.run[0].parent.slice(0, 3));
    press('Reyna aftur');
    // The marks are kept: the rest of the chain is added to them.
    markParent(second.run[0], second.run[0].parent.slice(3));
    numberIt(second.run[0]);
    pickName(second.run[0]);
    press('Næsta');
    finish(second.run, 1);
    expect(result()).toBe('6 af 6 rétt');
  });

  it('does not count a chain found on the third try', () => {
    const { run } = open('groups');
    markParent(run[0], run[0].parent.slice(0, 3));
    press('Reyna aftur');
    press('Athuga');
    press('Reyna aftur');
    markParent(run[0], run[0].parent.slice(3));
    numberIt(run[0]);
    pickName(run[0]);
    press('Næsta');
    finish(run, 1);
    expect(result()).toBe('5 af 6 rétt');
  });

  it('does not count a chain numbered from the wrong end first: there are only two', () => {
    const { run } = open('groups');
    markParent(run[0]);
    numberIt(run[0], run[0].wrongTaps!);
    press('Reyna aftur');
    numberIt(run[0]);
    pickName(run[0]);
    press('Næsta');
    finish(run, 1);
    expect(result()).toBe('5 af 6 rétt');
  });

  it('counts a ring numbered right on the second try, and not on the third', () => {
    const play = (wrongTries: number) => {
      const { run } = open('rings');
      const two = playTo(run, 1);
      markParent(two);
      for (let n = 0; n < wrongTries; n++) {
        numberIt(two, two.wrongTaps!);
        press('Reyna aftur');
      }
      numberIt(two);
      pickName(two);
      press('Næsta');
      finish(run, 2);
      return result();
    };
    expect(play(1)).toBe('6 af 6 rétt');
    // A second screen is rendered beside the first: clear it away first.
    document.body.innerHTML = '';
    expect(play(2)).toBe('5 af 6 rétt');
  });
});

describe('where focus goes', () => {
  const drawing = () => document.querySelector('[data-line-drawing]');
  const prompt = () => document.querySelector('[data-item-start]');
  /** The verdict takes focus once it has painted, so every check here waits for its place. */
  const focusIs = (where: () => Element | null) =>
    waitFor(() => {
      expect(where()).toBeTruthy();
      expect(document.activeElement).toBe(where());
    });

  it('follows the verdict, the next try and the next step', async () => {
    const { run } = open('groups');

    markParent(run[0], run[0].parent.slice(0, 3));
    await focusIs(verdict);
    press('Reyna aftur');
    await focusIs(drawing);
    markParent(run[0], run[0].parent.slice(3));
    // The step passed: the prompt says so and asks the next question.
    await focusIs(prompt);

    numberIt(run[0], run[0].wrongTaps!);
    await focusIs(verdict);
    press('Reyna aftur');
    await focusIs(drawing);
    numberIt(run[0]);
    await focusIs(prompt);
  });

  it('moves to the next part`s chips after a pick, and to the name once it is whole', async () => {
    const { run } = open('groups');
    markParent(run[0]);
    numberIt(run[0]);
    for (const [index, label] of run[0].chips.entries()) {
      pickChips([label]);
      const last = index === run[0].chips.length - 1;
      await focusIs(last ? tray : chips);
    }
    press('Athuga');
    await focusIs(verdict);
    press('Næsta');
    await focusIs(prompt);
    expect(screen.getByText('Skref 1 af 3.')).toBeTruthy();
  });

  it('goes back to the name for a second try', async () => {
    const { run } = open('groups');
    markParent(run[0]);
    numberIt(run[0]);
    pickName(run[0], { 0: wrongChip(run[0], 0) });
    await focusIs(verdict);
    press('Reyna aftur');
    await focusIs(tray);
  });

  it('never leaves focus on the page itself', async () => {
    const { run } = open('rings');
    const steps: (() => void)[] = [
      () => markParent(run[0]),
      () => pickChips(run[0].chips.slice(0, 1)),
      () => pickChips(run[0].chips.slice(1)),
      () => press('Athuga'),
      () => press('Næsta'),
      () => markParent(run[1]),
      () => numberIt(run[1]),
    ];
    for (const step of steps) {
      step();
      await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    }
  });
});

describe('for a screen reader', () => {
  it('names the drawing and every carbon, and says how many are marked', () => {
    const { run } = open('groups');
    const total = PRACTICES.groups.molecules[0].atoms.length;
    expect(
      screen.getByRole('group', {
        name: 'Beinagrindarmynd sameindarinnar. Hvert kolefni er hnappur.',
      })
    ).toBeTruthy();
    expect(pressable()).toBe(total);
    expect(atom(0).getAttribute('aria-label')).toBe(`Kolefni 1 af ${total}. Tengist kolefni 2.`);
    markParent(run[0]);
    expect(
      screen.getByRole('group', { name: 'Lengsta keðjan er merkt. Endar hennar eru hnappar.' })
    ).toBeTruthy();
    numberIt(run[0]);
    // At the name the drawing is a picture, described by counts and places alone.
    const picture = screen.getByRole('img', {
      name: /^Lengsta keðjan er merkt og númeruð, 7 kolefni\./,
    });
    const label = picture.getAttribute('aria-label')!;
    expect(label).toContain('Hliðarhópur með einu kolefni er tengdur við kolefni 3.');
    expect(label).toContain('Hliðarhópur með tveimur kolefnum er tengdur við kolefni 4.');
    for (const part of ['metýl', 'etýl', 'hept']) expect(label).not.toContain(part);
  });

  it('keeps the steps` chips out of the reading order and says the step in words', () => {
    open('rings');
    const steps = document.querySelector('ol[aria-hidden="true"]')!;
    expect(steps.textContent).toBe('1. Hringur eða keðja2. Nafn');
    expect(screen.getByText('Skref 1 af 2.').className).toContain('sr-only');
  });
});
