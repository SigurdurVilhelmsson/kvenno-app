// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  STRAIGHT_ROW,
  button,
  chip,
  comingRun,
  finish,
  markChain,
  pickEnd,
  pickName,
  predict,
  press,
  sameRunAgain,
  setUpChainPlay,
  tap,
  verdict,
  wait,
} from './chain-play';
import {
  CHAIN_LENGTH_OPTIONS,
  ChainScreen,
  NAME_FROM_OTHER_END,
  NAME_FROM_RIGHT_END,
} from '../components/ChainScreen';
import { CHAIN_ITEMS } from '../data/skeletons';
import type { Skeleton } from '../utils/skeleton';

/**
 * "Lengsta keðjan" played through its real buttons (`chain-play.ts`): the two predictions,
 * the three steps of an item with what each refuses, and which items a run counts.
 */

setUpChainPlay();

/** Renders the section and answers its two predictions. */
function open() {
  const run = comingRun();
  const onComplete = vi.fn();
  render(<ChainScreen onComplete={onComplete} onBack={() => {}} />);
  predict(`${CHAIN_LENGTH_OPTIONS[1]} kolefni`);
  predict(NAME_FROM_RIGHT_END);
  return { run, onComplete };
}

describe('the two predictions', () => {
  it('offer the straight row, the chain and every carbon', () => {
    expect(CHAIN_LENGTH_OPTIONS).toEqual([4, 5, 6]);
    render(<ChainScreen onComplete={() => {}} onBack={() => {}} />);
    for (const n of CHAIN_LENGTH_OPTIONS) {
      expect(screen.getByRole('radio', { name: `${n} kolefni` })).toBeTruthy();
    }
  });

  it('offer the name each end of the chain gives', () => {
    expect(NAME_FROM_RIGHT_END).toBe('2-metýlpentan');
    expect(NAME_FROM_OTHER_END).toBe('4-metýlpentan');
    render(<ChainScreen onComplete={() => {}} onBack={() => {}} />);
    predict('4 kolefni');
    for (const name of [NAME_FROM_RIGHT_END, NAME_FROM_OTHER_END, 'Bæði nöfnin eru rétt']) {
      expect(screen.getByRole('radio', { name })).toBeTruthy();
    }
  });

  it('are not counted: a wrong prediction leaves a perfect run perfect', () => {
    const run = comingRun();
    const onComplete = vi.fn();
    render(<ChainScreen onComplete={onComplete} onBack={() => {}} />);
    predict('4 kolefni');
    predict(NAME_FROM_OTHER_END);
    finish(run);
    expect(onComplete).toHaveBeenCalledWith(CHAIN_ITEMS, CHAIN_ITEMS);
  });
});

describe('a run', () => {
  it('has five items after the two predictions', () => {
    const { run } = open();
    expect(run).toHaveLength(CHAIN_ITEMS);
    expect(screen.getByText('3/7')).toBeTruthy();
    expect(screen.getByText('Skref 1 af 3.')).toBeTruthy();
  });

  it('played without a slip counts every item, and reports once', () => {
    const { run, onComplete } = open();
    finish(run);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(CHAIN_ITEMS, CHAIN_ITEMS);
    expect(screen.getByText(`${CHAIN_ITEMS} af ${CHAIN_ITEMS} rétt`)).toBeTruthy();
  });

  it('starts again at the first item, not at the predictions', () => {
    const { run } = open();
    finish(run);
    press('Æfa aftur');
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByText('3/7')).toBeTruthy();
    expect(screen.getByText('Merktu öll kolefnin í lengstu keðjunni.')).toBeTruthy();
  });
});

describe('step 1, the chain', () => {
  it('cannot be checked with nothing marked', () => {
    open();
    expect(button('Athuga')!.disabled).toBe(true);
    tap('0-0');
    expect(button('Athuga')!.disabled).toBe(false);
    expect(screen.getByText('1 kolefni merkt.')).toBeTruthy();
  });

  it('refuses the straight row, and has no way on but to try again', async () => {
    open();
    STRAIGHT_ROW.forEach(tap);
    press('Athuga');
    expect(within(verdict()!).getByText('Rangt')).toBeTruthy();
    expect(verdict()!.textContent).toContain('Þetta er keðja með 3 kolefnum');
    // The first try keeps the length back.
    expect(verdict()!.textContent).not.toContain('Lengsta keðjan hefur');
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeNull();
    expect(button('Athuga')).toBeNull();
    expect(screen.getByText('Skref 1 af 3.')).toBeTruthy();
    // Focus goes to the verdict once it has painted, and the drawing cannot be changed
    // under it.
    await waitFor(() => expect(document.activeElement).toBe(verdict()));
    expect(screen.queryAllByRole('button', { name: /^Kolefni,/ })).toHaveLength(0);
  });

  it('keeps the marks for the second try, which is told the length', () => {
    open();
    STRAIGHT_ROW.forEach(tap);
    press('Athuga');
    press('Reyna aftur');
    expect(verdict()).toBeNull();
    expect(
      screen.getAllByRole('button', { name: /^Kolefni,/ }).filter((b) => b.ariaPressed === 'true')
    ).toHaveLength(3);
    press('Athuga');
    expect(verdict()!.textContent).toContain('Lengsta keðjan hefur 4 kolefni.');
  });

  it('opens the numbering once the chain is right, and says so', () => {
    const { run } = open();
    markChain(run[0]);
    expect(screen.getByText('Skref 2 af 3.')).toBeTruthy();
    expect(screen.getByText('Rétt: lengsta keðjan hefur 4 kolefni.')).toBeTruthy();
    expect(screen.getByText('Frá hvorum enda er keðjan númeruð?')).toBeTruthy();
    // Only the two ends of the chain can be pressed now.
    expect(screen.getAllByRole('button', { name: /^Endi keðjunnar/ })).toHaveLength(2);
    expect(screen.queryAllByRole('button', { name: /^Kolefni,/ })).toHaveLength(0);
  });

  it('drops the second tap of a double tap on Reyna aftur', () => {
    open();
    STRAIGHT_ROW.forEach(tap);
    press('Athuga');
    press('Reyna aftur');
    // 150 ms later, on the Athuga that has just come back where Reyna aftur stood.
    wait(150);
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(verdict()).toBeNull();
    expect(button('Athuga')).toBeTruthy();
    // A deliberate press is taken.
    wait(250);
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(verdict()).toBeTruthy();
  });
});

describe('step 2, the numbering', () => {
  it('cannot be checked before an end is picked', () => {
    const { run } = open();
    markChain(run[0]);
    expect(button('Athuga')!.disabled).toBe(true);
  });

  it('refuses the wrong end and clears it for the second try', () => {
    const { run } = open();
    markChain(run[0]);
    pickEnd(run[0], 'wrong');
    expect(verdict()!.textContent).toContain(
      'Talið frá þessum enda er hliðarhópurinn tengdur við kolefni 3.'
    );
    expect(button('Næsta')).toBeNull();
    press('Reyna aftur');
    expect(button('Athuga')!.disabled).toBe(true);
    expect(screen.getByText('Skref 2 af 3.')).toBeTruthy();
  });

  it('opens the name once the end is right', () => {
    const { run } = open();
    markChain(run[0]);
    pickEnd(run[0]);
    expect(screen.getByText('Skref 3 af 3.')).toBeTruthy();
    expect(screen.getByText('Rétt: hliðarhópurinn fær lægstu töluna.')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Nafnið núna:');
    for (const row of ['Tölur', 'Hliðarhópur', 'Keðja']) {
      expect(within(screen.getByRole('group', { name: row })).getAllByRole('button')).toHaveLength(
        4
      );
    }
  });
});

describe('step 3, the name', () => {
  const toName = () => {
    const opened = open();
    markChain(opened.run[0]);
    pickEnd(opened.run[0]);
    return opened;
  };

  it('cannot be checked until all three parts are picked', () => {
    toName();
    chip('Tölur', '2');
    chip('Hliðarhópur', 'metýl');
    expect(button('Athuga')!.disabled).toBe(true);
    chip('Keðja', 'bútan');
    expect(button('Athuga')!.disabled).toBe(false);
  });

  it('a right name is explained from the drawing', async () => {
    const { run } = toName();
    pickName(run[0]);
    expect(within(verdict()!).getByText('Rétt!')).toBeTruthy();
    expect(verdict()!.textContent).toContain('2-metýlbútan. Lengsta keðjan hefur 4 kolefni');
    await waitFor(() => expect(document.activeElement).toBe(verdict()));
    expect(button('Næsta')).toBeTruthy();
    expect(button('Reyna aftur')).toBeNull();
  });

  it('a wrong name is not given away on the first try', () => {
    const { run } = toName();
    pickName(run[0], { locants: '3' });
    expect(within(verdict()!).getByText('Rangt')).toBeTruthy();
    expect(verdict()!.textContent).toContain('Nafnið 3-metýlbútan á ekki við þessa sameind.');
    expect(verdict()!.textContent).not.toContain('2-metýlbútan');
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeTruthy();
  });

  it('a second wrong name prints the answer, with no third try', () => {
    const { run } = toName();
    pickName(run[0], { locants: '3' });
    press('Reyna aftur');
    pickName(run[0], { locants: '1' });
    expect(verdict()!.textContent).toContain('Rétt nafn er 2-metýlbútan.');
    expect(button('Reyna aftur')).toBeNull();
    expect(button('Næsta')).toBeTruthy();
  });
});

describe('what counts', () => {
  /** Plays the first item as `first` does, the rest right, and gives the count reported. */
  const countAfter = (first: (skeleton: Skeleton) => void): number => {
    const { run, onComplete } = open();
    first(run[0]);
    press('Næsta');
    finish(run, 1);
    return onComplete.mock.calls[0][0];
  };
  const wrongChain = () => {
    press('Athuga');
    press('Reyna aftur');
  };

  it('a chain found on the second try', () => {
    expect(
      countAfter((skeleton) => {
        STRAIGHT_ROW.forEach(tap);
        wrongChain();
        STRAIGHT_ROW.forEach(tap); // take the marks off the row
        markChain(skeleton);
        pickEnd(skeleton);
        pickName(skeleton);
      })
    ).toBe(CHAIN_ITEMS);
  });

  it('not a chain found on the third try', () => {
    expect(
      countAfter((skeleton) => {
        STRAIGHT_ROW.forEach(tap);
        wrongChain();
        wrongChain();
        STRAIGHT_ROW.forEach(tap); // take the marks off the row
        markChain(skeleton);
        pickEnd(skeleton);
        pickName(skeleton);
      })
    ).toBe(CHAIN_ITEMS - 1);
  });

  it('not a chain numbered from the wrong end first: there are only two ends', () => {
    expect(
      countAfter((skeleton) => {
        markChain(skeleton);
        pickEnd(skeleton, 'wrong');
        press('Reyna aftur');
        pickEnd(skeleton);
        pickName(skeleton);
      })
    ).toBe(CHAIN_ITEMS - 1);
  });

  it('a name right on the second try', () => {
    expect(
      countAfter((skeleton) => {
        markChain(skeleton);
        pickEnd(skeleton);
        pickName(skeleton, { parent: 'pentan' });
        press('Reyna aftur');
        pickName(skeleton);
      })
    ).toBe(CHAIN_ITEMS);
  });

  it('not a name left wrong, nor one that had to be printed', () => {
    expect(
      countAfter((skeleton) => {
        markChain(skeleton);
        pickEnd(skeleton);
        pickName(skeleton, { branch: 'etýl' });
      })
    ).toBe(CHAIN_ITEMS - 1);
    cleanup();
    sameRunAgain();
    expect(
      countAfter((skeleton) => {
        markChain(skeleton);
        pickEnd(skeleton);
        pickName(skeleton, { branch: 'etýl' });
        press('Reyna aftur');
        pickName(skeleton, { branch: 'dímetýl' });
      })
    ).toBe(CHAIN_ITEMS - 1);
  });
});
