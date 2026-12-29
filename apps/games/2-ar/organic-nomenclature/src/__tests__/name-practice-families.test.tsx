// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { NamePracticeScreen } from '../components/NamePracticeScreen';
import {
  ACIDS_COUNT_NAME,
  ACIDS_RIGHT_NAME,
  ACIDS_SWAPPED_NAME,
  ALCOHOLS_OTHER_END_NAME,
  ALCOHOLS_RIGHT_NAME,
} from '../components/NamingOpenings';
import { PRACTICES, type PracticeId } from '../data/naming-practice';
import {
  finish,
  markParent,
  nameNow,
  numberIt,
  pickName,
  playItem,
  predict,
  press,
  repick,
  setUpNamePlay,
  solutions,
  verdict,
  type Solution,
} from './name-play';

/**
 * The two practices on the booklet's five families, played through their real buttons:
 * what each opening asks, what a step refuses when the chain, the numbering or the ending
 * goes against the group the name ends on, and that a first wrong try never says the name.
 */

setUpNamePlay();

const RIGHT = { alcohols: ALCOHOLS_RIGHT_NAME, acids: ACIDS_RIGHT_NAME } as const;

function open(id: 'alcohols' | 'acids') {
  const run = solutions(id);
  const onComplete = vi.fn();
  render(<NamePracticeScreen practice={PRACTICES[id]} onComplete={onComplete} onBack={() => {}} />);
  predict(RIGHT[id]);
  return { run, onComplete };
}

/** Plays the molecules before the one at `index` without a slip. */
function playTo(run: readonly Solution[], index: number): Solution {
  run.slice(0, index).forEach((solution) => {
    playItem(solution);
    press('Næsta');
  });
  return run[index];
}

const said = () => verdict()!.textContent!;
/** What each slot of the name is called, as a screen reader hears it. */
const slotWords = () =>
  [...document.querySelectorAll('button[data-slot]')].map((each) =>
    each
      .getAttribute('aria-label')!
      .replace(/^Hluti \d+ af \d+, /, '')
      .replace(/: .*$/, '')
  );
const carbons = () => document.querySelectorAll('button[data-atom]').length;
const letters = () =>
  [...document.querySelectorAll('[data-letter]')].map((each) => each.textContent);
const renderOnly = (id: PracticeId) =>
  render(<NamePracticeScreen practice={PRACTICES[id]} onComplete={() => {}} onBack={() => {}} />);

describe('the opening of Alkóhól, aldehýð og ketón', () => {
  it('offers the name counted from each end, and both', () => {
    expect(ALCOHOLS_RIGHT_NAME).toBe('4-metýlpentan-2-ól');
    expect(ALCOHOLS_OTHER_END_NAME).toBe('2-metýlpentan-4-ól');
    renderOnly('alcohols');
    for (const name of [ALCOHOLS_OTHER_END_NAME, ALCOHOLS_RIGHT_NAME, 'Bæði nöfnin eru rétt']) {
      expect(screen.getByRole('radio', { name })).toBeTruthy();
    }
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('says how oxygen is drawn and what an alcohol is, in a setup short enough for a phone', () => {
    renderOnly('alcohols');
    const setup = screen.getByText(/O er súrefni og vetni er aðeins teiknað í OH-hópi\./);
    expect(setup.textContent).toContain('Sameind með OH-hópi er alkóhól.');
    // Longer than this and `Sjá hvað gerist` falls under a 360 by 640 screen (measured: 6 lines fit).
    expect(setup.textContent!.length).toBeLessThan(240);
    expect(letters()).toEqual(['OH']);
  });

  it('teaches, after the prediction, the group that decides and the three endings', () => {
    renderOnly('alcohols');
    fireEvent.click(screen.getByRole('radio', { name: ALCOHOLS_OTHER_END_NAME }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    const page = document.body.textContent!;
    // The booklet's word for the group is named once, here.
    expect(page.split('í heftinu: virki hópurinn')).toHaveLength(2);
    expect(page).toContain('OH-hópurinn er virknihópur (í heftinu: virki hópurinn).');
    expect(page).toContain('er hér kallaður aðalhópur, og hann ræður númeringunni');
    expect(page).toContain('Nafn alkóhóls endar á -ól');
    expect(page).toContain(
      'á enda keðju gefur það endinguna -al (aldehýð) og inni í keðju eða hring endinguna -on (ketón).'
    );
  });
});

describe('a run of Alkóhól, aldehýð og ketón', () => {
  it('plays the six molecules through in the booklet`s order', () => {
    const { run, onComplete } = open('alcohols');
    expect(run.map((solution) => solution.name)).toEqual([
      'bútan-2-ól',
      '3-metýlbútan-1-ól',
      'bútan-1,2-díól',
      '2-metýlbútanal',
      '2-metýlhringpentanon',
      '4-hýdroxýpentan-2-on',
    ]);
    finish(run);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });

  it('lets only the carbons be pressed: an oxygen is a letter on the drawing', () => {
    open('alcohols');
    expect(carbons()).toBe(4);
    expect(letters()).toEqual(['OH']);
    expect(
      screen.getByText('Merktu öll kolefnin í lengstu keðjunni sem aðalhópurinn er á.')
    ).toBeTruthy();
  });

  it('refuses a chain that leaves the group`s carbon out, and says its length only the second time', () => {
    const { run } = open('alcohols');
    const second = playTo(run, 1);
    // 3-metýlbútan-1-ól: the three carbons at the branched end miss the carbon with OH.
    const mol = PRACTICES.alcohols.molecules[1];
    const carrier = second.parent.find((id) =>
      mol.bonds.some(
        (bond) =>
          (bond.a === id && mol.atoms[bond.b].element === 'O') ||
          (bond.b === id && mol.atoms[bond.a].element === 'O')
      )
    )!;
    const without = second.parent.filter((id) => id !== carrier);
    markParent(second, without);
    expect(said()).toContain('Keðjan sem þú merktir nær ekki yfir kolefnið sem aðalhópurinn er á.');
    expect(said()).not.toMatch(/hefur 4 kolefni/);
    press('Reyna aftur');
    for (const id of without) fireEvent.click(document.querySelector(`[data-atom="${id}"]`)!);
    markParent(second, without);
    expect(said()).toContain('Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni.');
  });

  it('numbers from the end that gives the group the lower number', () => {
    const { run } = open('alcohols');
    markParent(run[0]);
    expect(screen.getByText('Rétt: lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni.'));
    numberIt(run[0], run[0].wrongTaps!);
    expect(said()).toContain(
      'Með þessari númeringu er aðalhópurinn á kolefni 3. Keðjan er númeruð þannig að aðalhópurinn fái lægstu mögulegu tölu.'
    );
    press('Reyna aftur');
    numberIt(run[0]);
    pickName(run[0]);
    expect(said()).toContain('Bútan-2-ól.');
  });

  it('does not say the ending or the name after a first wrong ending', () => {
    const { run } = open('alcohols');
    const first = run[0];
    markParent(first);
    numberIt(first);
    const at = first.chips.indexOf('ól');
    expect(first.offered[at]).toEqual(['ól', 'al', 'on', 'sýra', 'at']);
    pickName(first, { [at]: 'al' });
    expect(nameNow()).toBe('bútan-2-al');
    // The hint is the rule for every ending, so it does not single out the right one.
    expect(said()).toContain('Það sem stendur aftast í nafninu ræðst af aðalhópnum');
    expect(said()).not.toContain('bútan-2-ól');
    expect(said()).not.toContain('svo að nafnið endar á');
    press('Reyna aftur');
    repick(at, 'ól');
    press('Athuga');
    expect(said()).toContain(
      'Bútan-2-ól. Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni: bútan. Aðalhópurinn er OH-hópur, svo að nafnið endar á -ól. Hann er á kolefni 2.'
    );
  });

  it('calls the number of the group, and of two groups, by its own word', () => {
    const { run } = open('alcohols');
    markParent(run[0]);
    numberIt(run[0]);
    expect(slotWords()).toEqual(['keðja', 'ending', 'tala aðalhóps', 'aðalhópur']);
    pickName(run[0]);
    press('Næsta');
    playItem(run[1]);
    press('Næsta');
    markParent(run[2]);
    numberIt(run[2]);
    expect(slotWords()).toContain('tölur aðalhópa');
  });

  it('asks two OH groups for a number each and for dí- before the ending', () => {
    const { run } = open('alcohols');
    const diol = playTo(run, 2);
    markParent(diol);
    numberIt(diol);
    const ending = diol.chips.indexOf('díól');
    const numbers = ending - 1;
    expect(diol.chips[numbers]).toBe('1,2');
    pickName(diol, { [numbers]: '1', [ending]: 'ól' });
    expect(said()).toContain('Hver OH-hópur fær sína tölu.');
    expect(said()).toContain('dí- fyrir tvo, trí- fyrir þrjá.');
    expect(said()).not.toContain('díól');
    press('Reyna aftur');
    repick(numbers, '1,2');
    repick(ending, 'díól');
    press('Athuga');
    expect(said()).toContain(
      'Aðalhóparnir eru OH-hópar á kolefnum 1 og 2, svo að nafnið endar á -díól.'
    );
  });

  it('writes no number for C=O at the end of a chain, and says why', () => {
    const { run } = open('alcohols');
    const aldehyde = playTo(run, 3);
    markParent(aldehyde);
    // The side group still needs its number, so the chain is numbered: from the C=O end.
    numberIt(aldehyde, aldehyde.wrongTaps!);
    expect(said()).toContain('Með þessari númeringu er aðalhópurinn á kolefni 4.');
    press('Reyna aftur');
    numberIt(aldehyde);
    const number = aldehyde.chips.indexOf('al') - 1;
    expect(aldehyde.chips[number]).toBe('engin tala');
    pickName(aldehyde, { [number]: '1' });
    expect(said()).toContain(
      'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Hópur sem getur aðeins verið á enda keðju er alltaf á kolefni 1.'
    );
    press('Reyna aftur');
    repick(number, 'engin tala');
    press('Athuga');
    expect(said()).toContain('2-metýlbútanal.');
    expect(said()).toContain(
      'Aðalhópurinn er C=O á enda keðjunnar, svo að nafnið endar á -al. Kolefnið í honum er alltaf númer 1 og talan er ekki skrifuð.'
    );
  });

  it('numbers a ring from its C=O and writes no number for it', () => {
    const { run } = open('alcohols');
    const ring = playTo(run, 4);
    expect(ring.ring).toBe(true);
    markParent(ring);
    numberIt(ring, ring.wrongTaps!);
    expect(said()).not.toContain('2-metýlhringpentanon');
    press('Reyna aftur');
    numberIt(ring);
    pickName(ring);
    expect(said()).toContain('2-metýlhringpentanon.');
    expect(said()).toContain(
      'Aðalhópurinn er C=O inni í hringnum, svo að nafnið endar á -on. Í hring er númerað frá kolefninu sem hann er á, svo að talan er óþörf.'
    );
  });

  it('names the group that gives way in front, as hýdroxý', () => {
    const { run } = open('alcohols');
    const last = playTo(run, 5);
    markParent(last);
    numberIt(last);
    const group = last.chips.indexOf('hýdroxý');
    expect(last.offered[group]).toEqual(expect.arrayContaining(['metýl', 'hýdroxý', 'oxó']));
    pickName(last, { [group]: 'oxó' });
    expect(said()).toContain(
      'Virknihópur sem víkur fyrir aðalhópnum er nefndur sem hliðarhópur: OH-hópur heitir þá hýdroxý og =O oxó.'
    );
    expect(said()).not.toContain('4-hýdroxýpentan-2-on');
    press('Reyna aftur');
    repick(group, 'hýdroxý');
    press('Athuga');
    expect(said()).toContain('4-hýdroxýpentan-2-on.');
    expect(said()).toContain(
      'OH-hópur sem víkur fyrir aðalhópnum er nefndur sem hliðarhópur: hýdroxý.'
    );
  });
});

describe('the opening of Karboxýlsýrur og esterar', () => {
  it('offers the two parts swapped, the ester`s name and every carbon counted as one chain', () => {
    expect(ACIDS_RIGHT_NAME).toBe('metýlprópanat');
    expect(ACIDS_SWAPPED_NAME).toBe('própýlmetanat');
    expect(ACIDS_COUNT_NAME).toBe('bútanat');
    renderOnly('acids');
    for (const name of [ACIDS_SWAPPED_NAME, ACIDS_RIGHT_NAME, ACIDS_COUNT_NAME]) {
      expect(screen.getByRole('radio', { name })).toBeTruthy();
    }
    expect(letters()).toEqual(['O', 'O']);
  });

  it('says which part C=O is in before the prediction, and teaches the acid and the ester after', () => {
    renderOnly('acids');
    const setup = screen.getByText(
      /keðju\s+með þremur kolefnum, sem\s+C=O er í, og hóp með einu kolefni/
    );
    expect(setup.textContent).toContain('Slík sameind er ester.');
    // Longer than this and `Sjá hvað gerist` falls under a 360 by 640 screen (measured: 6 lines fit).
    expect(setup.textContent!.length).toBeLessThan(250);
    expect(document.body.textContent).not.toContain('Karboxýlsýra endar á COOH');
    fireEvent.click(screen.getByRole('radio', { name: ACIDS_SWAPPED_NAME }));
    press('Sjá hvað gerist');
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    const page = document.body.textContent!;
    expect(page).toContain('Karboxýlsýra endar á COOH: kolefni með tvítengt súrefni og OH-hóp.');
    expect(page).toContain('er númer 1, og nafnið endar á -sýra: própansýra.');
    expect(page).toContain('Í ester er kolefni komið í stað vetnisins í OH-hópnum.');
    expect(page).toContain('Nafn esters er í tveimur hlutum.');
    expect(page).toContain('nafn sýrunnar, própansýra, verður própanat.');
    expect(page).toContain('Fremst stendur hópurinn hinum megin við súrefnið, metýl, án tölu.');
    expect(page).toContain(
      'Própýlmetanat er önnur sameind, þar sem C=O er í hlutanum með einu kolefni.'
    );
  });
});

describe('a run of Karboxýlsýrur og esterar', () => {
  it('plays the six molecules through', () => {
    const { run, onComplete } = open('acids');
    expect(run.map((solution) => solution.name)).toEqual([
      'bútansýra',
      '3-metýlbútansýra',
      'etýletanat',
      'etýl-2-metýlprópanat',
      '3-hýdroxýbútansýra',
      '4-oxópentansýra',
    ]);
    finish(run);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });

  it('skips the numbering where the name writes no number', () => {
    const { run } = open('acids');
    expect(run[0].taps).toEqual([]);
    expect(screen.getByText('Skref 1 af 2.')).toBeTruthy();
    markParent(run[0]);
    const number = run[0].chips.indexOf('sýra') - 1;
    expect(run[0].chips[number]).toBe('engin tala');
    pickName(run[0], { [number]: '1' });
    expect(said()).toContain('Hópur sem getur aðeins verið á enda keðju er alltaf á kolefni 1.');
    press('Reyna aftur');
    repick(number, 'engin tala');
    press('Athuga');
    expect(said()).toContain(
      'Bútansýra. Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni: bútan. Aðalhópurinn er COOH, svo að nafnið endar á -sýra.'
    );
  });

  it('counts the carbon of COOH in the chain', () => {
    const { run } = open('acids');
    const mol = PRACTICES.acids.molecules[0];
    const carrier = run[0].parent.find((id) =>
      mol.bonds.some(
        (bond) =>
          (bond.a === id && mol.atoms[bond.b].element === 'O') ||
          (bond.b === id && mol.atoms[bond.a].element === 'O')
      )
    )!;
    markParent(
      run[0],
      run[0].parent.filter((id) => id !== carrier)
    );
    expect(said()).toContain('Kolefnið í hópnum sjálfum telst með í keðjunni.');
  });

  it('refuses a chain marked across an ester`s oxygen', () => {
    const { run } = open('acids');
    const ester = playTo(run, 2);
    const mol = PRACTICES.acids.molecules[2];
    const everyCarbon = mol.atoms.filter((atom) => atom.element === 'C').map((atom) => atom.id);
    expect(carbons()).toBe(4);
    markParent(ester, everyCarbon);
    expect(said()).toContain(
      'Súrefnið á milli kolefnanna slítur keðjuna í tvo hluta. Nafnið er byggt á hlutanum sem C=O er í, og hinn hlutinn er nefndur sér, fremst í nafninu.'
    );
  });

  it('asks for the group on the far side of the oxygen first, without a number', () => {
    const { run } = open('acids');
    const ester = playTo(run, 2);
    markParent(ester);
    expect(ester.chips[0]).toBe('etýl');
    expect(ester.offered[0]).toEqual(expect.arrayContaining(['metýl', 'etýl', 'própýl']));
    pickName(ester, { 0: 'própýl' });
    expect(nameNow()).toBe('própýletanat');
    expect(said()).toContain(
      'Fremsti hluti nafnsins er hópurinn hinum megin við súrefnið, sá sem C=O er ekki í.'
    );
    expect(said()).not.toContain('etýletanat');
    press('Reyna aftur');
    repick(0, 'etýl');
    press('Athuga');
    expect(said()).toContain('Etýletanat.');
    expect(said()).toContain(
      'Hópurinn hinum megin við súrefnið, etýl, stendur fremst í nafninu og fær enga tölu.'
    );
  });

  it('calls each part of the name by what it is', () => {
    const { run } = open('acids');
    const ester = playTo(run, 2);
    markParent(ester);
    expect(slotWords()).toEqual([
      'hópur við súrefnið',
      'keðja',
      'ending',
      'tala aðalhóps',
      'aðalhópur',
    ]);
    expect(screen.getByText('Hluti 1 af 5: Hópur við súrefnið')).toBeTruthy();
  });

  it('names C=O that gives way to the acid as oxó', () => {
    const { run } = open('acids');
    const last = playTo(run, 5);
    markParent(last);
    numberIt(last);
    const group = last.chips.indexOf('oxó');
    pickName(last, { [group]: 'hýdroxý' });
    expect(said()).toContain('OH-hópur heitir þá hýdroxý og =O oxó.');
    press('Reyna aftur');
    repick(group, 'oxó');
    press('Athuga');
    expect(said()).toContain('4-oxópentansýra.');
    expect(said()).toContain('C=O sem víkur fyrir aðalhópnum er nefnt sem hliðarhópur: oxó.');
  });
});

describe('what a first wrong name gives away', () => {
  it.each(['alcohols', 'acids'] as const)('%s: never the name, on any slot', (id) => {
    const { run } = open(id);
    run.forEach((solution, index) => {
      markParent(solution);
      numberIt(solution);
      // One wrong chip in the last slot that has a choice: the verdict must not hold the name.
      const at = solution.offered.length - 1;
      const wrong = solution.offered[at].find((label) => label !== solution.chips[at])!;
      pickName(solution, { [at]: wrong });
      expect(said().toLowerCase(), solution.name).not.toContain(solution.name.toLowerCase());
      press('Reyna aftur');
      repick(at, solution.chips[at]);
      press('Athuga');
      expect(said().toLowerCase()).toContain(solution.name.toLowerCase());
      press(index === run.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
    });
  });
});
