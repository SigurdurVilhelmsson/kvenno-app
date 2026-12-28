import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_LAND_QUERY } from '../../utils/reveal';
import {
  BalanceView,
  HintButton,
  hintCostLabel,
  LabBench,
  LabField,
  LabRecord,
  OptionList,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  bestCorrect,
  choiceReason,
  EXTRAS_NOTE,
  EXTRAS_OPEN,
  usePracticeRun,
  useRunWithExtras,
  Verdict,
} from '../Practice';
import { ScientificInput } from '../ScientificInput';
import { stubPhoneMedia } from './phoneMedia';

/** Næsta and its neighbours drop a press within 400 ms of appearing; step past it. */
function pastGuard() {
  act(() => {
    vi.advanceTimersByTime(500);
  });
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'performance',
      'Date',
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('usePracticeRun', () => {
  it('counts a right answer on the second try', () => {
    const { result } = renderHook(() => usePracticeRun(2));
    act(() => result.current.check(false));
    expect(result.current.canRetry).toBe(true);
    expect(result.current.showAnswer).toBe(false);
    act(() => result.current.retry());
    act(() => result.current.check(true));
    expect(result.current.correctCount).toBe(1);
    expect(result.current.canRetry).toBe(false);
  });

  it('prints the answer after a second wrong try, and then counts nothing for the item', () => {
    const { result } = renderHook(() => usePracticeRun(2));
    act(() => result.current.check(false));
    act(() => result.current.retry());
    act(() => result.current.check(false));
    expect(result.current.showAnswer).toBe(true);
    expect(result.current.canRetry).toBe(false);
    expect(result.current.correctCount).toBe(0);
  });

  it('ignores a second check while a verdict is showing', () => {
    const { result } = renderHook(() => usePracticeRun(3));
    act(() => result.current.check(true));
    act(() => result.current.check(true));
    expect(result.current.correctCount).toBe(1);
    expect(result.current.attempts).toBe(1);
  });

  it('starts each item with its attempts cleared, and ends after the last', () => {
    const { result } = renderHook(() => usePracticeRun(2));
    act(() => result.current.check(false));
    act(() => result.current.next());
    expect(result.current.index).toBe(1);
    expect(result.current.attempts).toBe(0);
    expect(result.current.isLast).toBe(true);
    act(() => result.current.check(true));
    act(() => result.current.next());
    expect(result.current.done).toBe(true);
    expect(result.current.correctCount).toBe(1);
    act(() => result.current.restart());
    expect(result.current.done).toBe(false);
    expect(result.current.index).toBe(0);
    expect(result.current.correctCount).toBe(0);
  });
});

describe('PracticeActions', () => {
  function Loop({ total = 2 }: { total?: number }) {
    const run = usePracticeRun(total);
    return (
      <>
        <p data-testid="state">
          {run.index}:{run.correctCount}:{String(run.done)}
        </p>
        <PracticeActions
          run={run}
          onCheck={() => run.check(false)}
          onRetry={run.retry}
          onNext={run.next}
        />
      </>
    );
  }

  it('shows Athuga alone, then Reyna aftur and Næsta, then Næsta alone', () => {
    render(<Loop />);
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('drops the second tap of a double tap on Reyna aftur', () => {
    render(<Loop />);
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    // Athuga is back where the finger is, over the answer that was wrong.
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();
    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('takes a first Athuga at once', () => {
    render(<Loop />);
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('drops the second tap of a double tap on Athuga', () => {
    render(<Loop />);
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    // Næsta has just appeared where the finger is.
    fireEvent.click(screen.getByRole('button', { name: 'Næsta' }));
    expect(screen.getByTestId('state').textContent).toBe('0:0:false');
    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Næsta' }));
    expect(screen.getByTestId('state').textContent).toBe('1:0:false');
  });

  it('reads Sjá niðurstöður on the last item', () => {
    render(<Loop total={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.getByRole('button', { name: 'Sjá niðurstöður' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();
  });

  it('drops the second tap of a double tap on Næsta', () => {
    render(<Loop />);
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Næsta' }));
    expect(screen.getByTestId('state').textContent).toBe('1:0:false');
    // The next item's Athuga is where Næsta was, over an item nobody has read.
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.getByRole('button', { name: 'Athuga' })).toBeTruthy();
    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
  });

  it('disables Athuga while there is nothing to check', () => {
    const run = { answered: false, canRetry: false, isLast: false, armKey: 'a' };
    render(
      <PracticeActions
        run={run}
        canCheck={false}
        onCheck={() => {}}
        onRetry={() => {}}
        onNext={() => {}}
      />
    );
    expect((screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });
});

describe('HintButton', () => {
  it('says Vísbending for a hint that costs nothing', () => {
    const onClick = vi.fn();
    const { container } = render(<HintButton onClick={onClick} />);
    const button = container.querySelector('button')!;
    expect(button.textContent).toBe('Vísbending');
    expect(button.hasAttribute('data-hint-costs')).toBe(false);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('says what opens, and that the answer will not count, before a hint that costs the count', () => {
    const onClick = vi.fn();
    render(<HintButton onClick={onClick} costs="arithmetic" />);
    const button = screen.getByRole('button', {
      name: 'Sýna útreikninginn (svarið telst þá ekki með)',
    });
    expect(button.getAttribute('data-hint-costs')).toBe('arithmetic');
    expect(hintCostLabel('arithmetic')).toBe('Sýna útreikninginn (svarið telst þá ekki með)');
    // Pressing it is still the game's to act on: the button only warns.
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('names the answer where the hint states it, with the same warning', () => {
    render(<HintButton onClick={() => {}} costs="answer" />);
    expect(screen.getByRole('button', { name: hintCostLabel('answer') }).textContent).toBe(
      'Sýna svarið (svarið telst þá ekki með)'
    );
  });
});

describe('Verdict', () => {
  it('prints the verdict and the reason in one group that can take focus', () => {
    render(<Verdict right={false} reason="Keðjan endar í g Mg, ekki mol Mg." />);
    const group = screen.getByRole('group', { name: 'Niðurstaða' });
    expect(group.getAttribute('tabindex')).toBe('-1');
    expect(group.textContent).toContain('Rangt');
    expect(group.textContent).toContain('Keðjan endar í g Mg, ekki mol Mg.');
  });

  it("shows the game's layout of the reason in place of the plain string, once", () => {
    render(
      <Verdict
        right
        reason="Keðjan endar í mol Mg."
        reasonView={
          <>
            Keðjan endar í <span data-unit>mol Mg</span>.
          </>
        }
      />
    );
    const group = screen.getByRole('group', { name: 'Niðurstaða' });
    expect(group.querySelector('[data-unit]')?.textContent).toBe('mol Mg');
    // The words are the same, and they are printed once, not twice.
    expect(group.textContent?.match(/Keðjan endar í mol Mg\./g)).toHaveLength(1);
  });
});

describe('SectionBar', () => {
  it('puts Til baka, the name and the position in one bar', () => {
    const onBack = vi.fn();
    render(<SectionBar title="1. Mólmassi" onBack={onBack} position={{ current: 3, total: 7 }} />);
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { level: 1, name: '1. Mólmassi' })).toBeTruthy();
    expect(screen.getByLabelText('3 af 7').textContent).toBe('3/7');
  });

  it('draws no position where the page is not a sequence', () => {
    render(<SectionBar title="Kanna" onBack={() => {}} />);
    expect(screen.queryByText(/\d\/\d/)).toBeNull();
  });

  it('gives a name with a very long word a line of its own on a narrow screen', () => {
    // At 360 px such a word does not fit between the way back and the position, and broke
    // in the middle. The classes are narrow-only, so a laptop keeps one line.
    const stackedOf = (title: string) => {
      const { container, unmount } = render(<SectionBar title={title} onBack={() => {}} />);
      const classes = container.querySelector('h1')!.className;
      unmount();
      return /max-sm:basis-full/.test(classes) && /max-sm:order-last/.test(classes);
    };
    expect(stackedOf('Samþynningareiginleikar')).toBe(true);
    expect(stackedOf('Magnesíumtilraunin')).toBe(true);
    expect(stackedOf('Blöðrutilraunin')).toBe(false);
    expect(stackedOf('2. Teikna Lewis-formúlur')).toBe(false);
    expect(stackedOf('Hvar verkar vetnistengið?')).toBe(false);
  });
});

describe('ResultScreen', () => {
  it('says N af M rétt and offers the menu and another run', () => {
    const onMenu = vi.fn();
    const onAgain = vi.fn();
    render(
      <ResultScreen title="1. Mólmassi" correct={5} total={7} onMenu={onMenu} onAgain={onAgain} />
    );
    expect(screen.getByText('5 af 7 rétt')).toBeTruthy();
    // A double tap on "Sjá niðurstöður" lands here; it must not leave the screen.
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onMenu).not.toHaveBeenCalled();
    pastGuard();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(onMenu).toHaveBeenCalledTimes(1);
    expect(onAgain).toHaveBeenCalledTimes(1);
  });

  it('says Lokið where a section cannot end wrong', () => {
    render(<ResultScreen title="Kanna" onMenu={() => {}} />);
    expect(screen.getByText('Lokið')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Æfa aftur' })).toBeNull();
  });

  it('offers nothing beyond the result unless items follow it', () => {
    const { container } = render(
      <ResultScreen
        title="1. Mólmassi"
        correct={5}
        total={7}
        onMenu={() => {}}
        onAgain={() => {}}
      />
    );
    expect(container.querySelector('[data-result-extras]')).toBeNull();
    expect(screen.queryByRole('button', { name: EXTRAS_OPEN })).toBeNull();
  });

  it('offers the Ítarefni items under the two buttons, marked and never in orange', () => {
    const onExtras = vi.fn();
    const { container } = render(
      <ResultScreen
        title="2. Í mól og til baka"
        correct={5}
        total={6}
        onMenu={() => {}}
        onAgain={() => {}}
        onExtras={onExtras}
      />
    );
    // The count is the section's own; the offer says the rest is outside it.
    expect(screen.getByText('5 af 6 rétt')).toBeTruthy();
    const box = container.querySelector('[data-result-extras]')!;
    expect(box.textContent).toContain(EXTRAS_NOTE);
    expect(box.querySelector('[data-extra-mark]')?.textContent).toBe('Ítarefni');
    const open = screen.getByRole('button', { name: EXTRAS_OPEN });
    expect(open.className).not.toMatch(/kvenno-orange/);
    // It comes after the way out and the way to run again.
    const names = Array.from(container.querySelectorAll('button')).map((b) => b.textContent);
    expect(names).toEqual(['Til baka í valmynd', 'Æfa aftur', EXTRAS_OPEN]);
    // A double tap on "Sjá niðurstöður" lands on the screen; it must not open them.
    fireEvent.click(open);
    expect(onExtras).not.toHaveBeenCalled();
    pastGuard();
    fireEvent.click(open);
    expect(onExtras).toHaveBeenCalledTimes(1);
  });
});

describe('bestCorrect', () => {
  it('keeps the better of two runs over the same items', () => {
    expect(bestCorrect(4, 6, 3, 6)).toBe(4);
    expect(bestCorrect(4, 6, 5, 6)).toBe(5);
  });

  it('takes the new run where nothing was saved', () => {
    expect(bestCorrect(undefined, undefined, 3, 6)).toBe(3);
  });

  it('replaces a run saved over another number of items', () => {
    // Saved as 7 af 8 before two items left the count: never 7 af 6.
    expect(bestCorrect(7, 8, 4, 6)).toBe(4);
    expect(bestCorrect(7, 8, 6, 6)).toBe(6);
  });
});

describe('useRunWithExtras', () => {
  /** Answers the item on screen right or wrong and presses on. */
  function pass(result: { current: ReturnType<typeof useRunWithExtras> }, right: boolean) {
    act(() => result.current.run.check(right));
    if (!right) act(() => result.current.run.check(false));
    act(() => result.current.run.next());
  }

  it('ends the counted run in the result, over the taught items alone', () => {
    const { result } = renderHook(() => useRunWithExtras(3, 2));
    expect(result.current.total).toBe(3);
    expect(result.current.run.total).toBe(3);
    pass(result, true);
    pass(result, false);
    expect(result.current.showResult).toBe(false);
    expect(result.current.run.isLast).toBe(true);
    pass(result, true);
    expect(result.current.showResult).toBe(true);
    expect(result.current.inExtras).toBe(false);
    expect(result.current.correctCount).toBe(2);
    expect(result.current.extraCount).toBe(2);
  });

  it('runs the items that follow uncounted and comes back to the same result', () => {
    const { result } = renderHook(() => useRunWithExtras(2, 2));
    pass(result, true);
    pass(result, false);
    act(() => result.current.openExtras());
    expect(result.current.inExtras).toBe(true);
    expect(result.current.showResult).toBe(false);
    expect(result.current.run.index).toBe(0);
    expect(result.current.run.total).toBe(2);
    pass(result, true);
    expect(result.current.run.isLast).toBe(true);
    pass(result, true);
    expect(result.current.showResult).toBe(true);
    expect(result.current.inExtras).toBe(false);
    // Two right answers later, the count is where the taught items left it.
    expect(result.current.correctCount).toBe(1);
    expect(result.current.total).toBe(2);
  });

  it('opens them again from the first, at nothing answered', () => {
    const { result } = renderHook(() => useRunWithExtras(1, 2));
    pass(result, true);
    act(() => result.current.openExtras());
    pass(result, true);
    pass(result, true);
    act(() => result.current.openExtras());
    expect(result.current.inExtras).toBe(true);
    expect(result.current.run.index).toBe(0);
    expect(result.current.run.answered).toBe(false);
  });

  it('starts the counted items again on restart, also from among the others', () => {
    const { result } = renderHook(() => useRunWithExtras(2, 1));
    pass(result, true);
    pass(result, true);
    act(() => result.current.openExtras());
    act(() => result.current.restart());
    expect(result.current.inExtras).toBe(false);
    expect(result.current.showResult).toBe(false);
    expect(result.current.run.index).toBe(0);
    expect(result.current.correctCount).toBe(0);
  });

  it('changes its screen key at every swap, so the page goes to its top', () => {
    const { result } = renderHook(() => useRunWithExtras(1, 1));
    const keys = [result.current.screenKey];
    pass(result, true);
    keys.push(result.current.screenKey);
    act(() => result.current.openExtras());
    keys.push(result.current.screenKey);
    pass(result, true);
    keys.push(result.current.screenKey);
    act(() => result.current.restart());
    keys.push(result.current.screenKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('has nothing to open where no item follows', () => {
    const { result } = renderHook(() => useRunWithExtras(1, 0));
    pass(result, true);
    expect(result.current.extraCount).toBe(0);
    act(() => result.current.openExtras());
    expect(result.current.inExtras).toBe(false);
    expect(result.current.showResult).toBe(true);
  });
});

describe('PredictionStep', () => {
  function Step({ onDone = () => {} }: { onDone?: (picked: string) => void }) {
    return (
      <PredictionStep
        question="Hvað sýnir vogin á eftir?"
        options={[
          { id: 'minna', label: 'Minna' },
          { id: 'sama', label: 'Það sama' },
        ]}
        outcome="sama"
        explanation="Ekkert atóm fór úr flöskunni."
        onDone={onDone}
      >
        <p>Vogin sýnir 225,0 g.</p>
      </PredictionStep>
    );
  }

  it('shows what happens only after the prediction is in', () => {
    render(<Step />);
    expect(screen.queryByText('Vogin sýnir 225,0 g.')).toBeNull();
    const reveal = screen.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement;
    expect(reveal.disabled).toBe(true);

    fireEvent.click(screen.getByRole('radio', { name: 'Minna' }));
    expect(reveal.disabled).toBe(false);
    fireEvent.click(reveal);
    expect(screen.getByText('Vogin sýnir 225,0 g.')).toBeTruthy();
    expect(screen.getByText('Spáin stóðst ekki')).toBeTruthy();
    expect(screen.getByText('Ekkert atóm fór úr flöskunni.')).toBeTruthy();
  });

  it('lets the prediction change until it is committed, and not after', () => {
    render(<Step />);
    fireEvent.click(screen.getByRole('radio', { name: 'Minna' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Það sama' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sjá hvað gerist' }));
    expect(screen.getByText('Spáin stóðst')).toBeTruthy();
    expect((screen.getByRole('radio', { name: 'Minna' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('is never a verdict: no alert, nothing counted, and Áfram reports the pick', () => {
    const onDone = vi.fn();
    render(<Step onDone={onDone} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Minna' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sjá hvað gerist' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.querySelector('.bg-red-50')).toBeNull();
    // Focus is on what happened, so a second Enter does nothing.
    pastGuard();
    expect(document.activeElement?.getAttribute('role')).toBe('group');
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    expect(onDone).toHaveBeenCalledWith('minna');
  });

  it('lets a set-up give way to an outcome that draws it again', () => {
    render(
      <PredictionStep
        question="Hvar lendir punkturinn?"
        options={[
          { id: 'ofar', label: 'Ofar' },
          { id: 'nedar', label: 'Neðar' },
        ]}
        outcome="ofar"
        explanation="Hann er ofar."
        onDone={() => {}}
        setup={(revealed) => (
          <>
            <p>Þrjú efni fylgja línu.</p>
            {!revealed && <p>Graf með spurningarmerki</p>}
          </>
        )}
      >
        <p>Graf með punktinum</p>
      </PredictionStep>
    );
    expect(screen.getByText('Graf með spurningarmerki')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Ofar' }));
    expect(screen.getByText('Graf með spurningarmerki')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sjá hvað gerist' }));
    // The words of the set-up stay; the picture the outcome redraws is gone.
    expect(screen.getByText('Þrjú efni fylgja línu.')).toBeTruthy();
    expect(screen.queryByText('Graf með spurningarmerki')).toBeNull();
    expect(screen.getByText('Graf með punktinum')).toBeTruthy();
  });

  describe('on a phone held sideways', () => {
    const column = (el: Element) =>
      [...document.querySelector('[data-prediction]')!.children].findIndex((c) => c.contains(el));

    it('stands the options and the button beside the question', () => {
      const media = stubPhoneMedia(true, PHONE_LAND_QUERY);
      try {
        render(<Step />);
        expect(column(screen.getByText('Hvað sýnir vogin á eftir?'))).toBe(0);
        expect(column(screen.getByRole('radio', { name: 'Minna' }))).toBe(1);
        expect(column(screen.getByRole('button', { name: 'Sjá hvað gerist' }))).toBe(1);
      } finally {
        media.restore();
      }
    });

    it('shows what happened under the question and keeps Áfram beside it', () => {
      const media = stubPhoneMedia(true, PHONE_LAND_QUERY);
      try {
        render(<Step />);
        fireEvent.click(screen.getByRole('radio', { name: 'Minna' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sjá hvað gerist' }));
        const happened = screen.getByRole('group');
        expect(column(happened)).toBe(0);
        expect(happened.textContent).toContain('Spáin stóðst ekki');
        expect(column(screen.getByRole('button', { name: 'Áfram' }))).toBe(1);
        pastGuard();
        expect(document.activeElement).toBe(happened);
      } finally {
        media.restore();
      }
    });

    it('keeps the pick when the phone is turned', () => {
      const media = stubPhoneMedia(false, PHONE_LAND_QUERY);
      try {
        render(<Step />);
        fireEvent.click(screen.getByRole('radio', { name: 'Minna' }));
        media.set(true);
        expect(column(screen.getByRole('radio', { name: 'Minna' }))).toBe(1);
        expect(screen.getByRole('radio', { name: 'Minna' }).getAttribute('aria-checked')).toBe(
          'true'
        );
      } finally {
        media.restore();
      }
    });
  });
});

describe('LabBench', () => {
  it('keeps the apparatus, the controls and the record in that order', () => {
    render(
      <LabBench
        task="Lestu af mæliglasinu."
        apparatus={<p>mæliglas</p>}
        controls={<button>Hella</button>}
        record={
          <LabRecord
            rowHeading="Efni"
            columns={[
              { key: 'massi', label: 'Massi efnis' },
              { key: 'rummal', label: 'Rúmmál' },
            ]}
            rows={[
              { key: 'vatn', label: 'Vatn', cells: { massi: '25,1 g' }, current: true },
              { key: 'al', label: 'Ál', cells: {} },
            ]}
          />
        }
      />
    );
    const bench = document.querySelector('[data-lab-bench]') as HTMLElement;
    const order = Array.from(
      bench.querySelectorAll('[data-lab-apparatus], [data-lab-controls], [data-lab-record]')
    ).map((el) => Object.keys((el as HTMLElement).dataset)[0]);
    expect(order).toEqual(['labApparatus', 'labControls', 'labRecord']);
  });

  it('leaves a cell empty until it has a value, under the worksheet headings', () => {
    render(
      <LabRecord
        rowHeading="Efni"
        columns={[
          { key: 'massi', label: 'Massi efnis' },
          { key: 'rummal', label: 'Rúmmál' },
        ]}
        rows={[{ key: 'vatn', label: 'Vatn', cells: { massi: '25,1 g' }, current: true }]}
      />
    );
    expect(screen.getByRole('columnheader', { name: 'Massi efnis' })).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: 'Vatn' })).toBeTruthy();
    expect(screen.getByText('25,1 g')).toBeTruthy();
    expect(screen.getAllByLabelText('óútfyllt')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Mæliblað' })).toBeTruthy();
  });

  it('sets a dense record closer on a phone only', () => {
    const props = {
      rowHeading: 'Hópur 1',
      columns: ['Al', 'CuCl₂', 'AlCl₃', 'Cu'].map((formula) => ({ key: formula, label: formula })),
      rows: [{ key: 'massi', label: 'Massi í byrjun (g)', cells: { Al: '1,00', 'CuCl₂': '2,00' } }],
    };
    const classes = (container: HTMLElement) =>
      ['[data-lab-record]', 'table', 'thead th', 'tbody th', 'tbody td'].map((selector) =>
        (container.querySelector(selector) as HTMLElement).className.split(/\s+/)
      );
    const plain = classes(render(<LabRecord {...props} />).container);
    cleanup();
    const dense = classes(render(<LabRecord {...props} dense />).container);
    const changed = plain.flatMap((was, at) => [
      ...was.filter((name) => !dense[at].includes(name)),
      ...dense[at].filter((name) => !was.includes(name)),
    ]);
    // The four columns of an equation's substances must fit 360 px: closer cells, smaller text.
    expect(changed).toEqual(expect.arrayContaining(['phone:px-1', 'phone:p-2']));
    // Whatever it changes is a phone class, so a laptop's record cannot move.
    expect(changed.filter((name) => !name.startsWith('phone:'))).toEqual([]);
  });
});

describe('Enter held down', () => {
  it('runs a bench field’s check once, however long the key is held', () => {
    const onEnter = vi.fn();
    render(<LabField label="Massi" unit="g" value="2,5" onChange={() => {}} onEnter={onEnter} />);
    const field = screen.getByLabelText('Massi');
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.keyDown(field, { key: 'Enter', repeat: true });
    fireEvent.keyDown(field, { key: 'Enter', repeat: true });
    expect(onEnter).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onEnter).toHaveBeenCalledTimes(2);
  });

  it('moves from the number to the power of ten and sends nothing from there', () => {
    const onSubmit = vi.fn();
    render(
      <ScientificInput
        label="Ksp"
        mantissa="1,8"
        exponent=""
        onMantissaChange={() => {}}
        onExponentChange={() => {}}
        mantissaPlaceholder="1,0"
        exponentPlaceholder="-5"
        onSubmit={onSubmit}
      />
    );
    const number = screen.getByLabelText('Tala');
    const power = screen.getByLabelText('Veldisvísir');
    fireEvent.keyDown(number, { key: 'Enter' });
    expect(document.activeElement).toBe(power);
    fireEvent.keyDown(power, { key: 'Enter', repeat: true });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(power, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not jump to the power of ten on a repeat', () => {
    render(
      <ScientificInput
        label="Ksp"
        mantissa="1,8"
        exponent=""
        onMantissaChange={() => {}}
        onExponentChange={() => {}}
        mantissaPlaceholder="1,0"
        exponentPlaceholder="-5"
      />
    );
    const number = screen.getByLabelText('Tala');
    number.focus();
    fireEvent.keyDown(number, { key: 'Enter', repeat: true });
    expect(document.activeElement).toBe(number);
  });
});

describe('BalanceView', () => {
  it('draws what its game hands it on the pan, in place of the built-in drawings', () => {
    const { container } = render(
      <BalanceView
        shown="25,0"
        caption="10 skrúfur"
        onPan="water"
        load={<circle data-screw cx="70" cy="40" r="2" />}
      />
    );
    const balance = container.querySelector('[data-balance]') as HTMLElement;
    expect(balance.dataset.onPan).toBe('custom');
    expect(balance.querySelector('[data-screw]')).not.toBeNull();
    // The beaker and its water are not drawn under it.
    expect(balance.querySelector('[data-liquid]')).toBeNull();
    expect(balance.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Vog. Skjárinn sýnir 25,0 g.'
    );
    expect(screen.getByText('10 skrúfur')).toBeTruthy();
  });

  it('still draws its own beaker where no game drawing is given', () => {
    const { container } = render(<BalanceView shown="112,45" onPan="water" />);
    const balance = container.querySelector('[data-balance]') as HTMLElement;
    expect(balance.dataset.onPan).toBe('water');
    expect(balance.querySelector('[data-liquid]')).not.toBeNull();
  });
});

describe('OptionList', () => {
  const options = [
    { id: 'a', label: 'Hitastig' },
    { id: 'b', label: 'Hvati' },
    { id: 'c', label: 'Yfirborð' },
  ];

  it('is a radio group named by the question, with the choice marked and no verdict colours', () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <OptionList options={options} selected={null} onSelect={onSelect} label="Hvað breytir Ea?" />
    );
    const group = screen.getByRole('radiogroup', { name: 'Hvað breytir Ea?' });
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.textContent)).toEqual(['Hitastig', 'Hvati', 'Yfirborð']);
    expect(radios.every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    fireEvent.click(radios[1]);
    expect(onSelect).toHaveBeenCalledWith('b');

    rerender(
      <OptionList
        options={options}
        selected="b"
        onSelect={onSelect}
        label="Hvað breytir Ea?"
        disabled
      />
    );
    expect(screen.getByRole('radio', { name: 'Hvati' }).getAttribute('aria-checked')).toBe('true');
    // Closed after Athuga, and nothing here says which option was right.
    expect(screen.getAllByRole('radio').every((r) => (r as HTMLButtonElement).disabled)).toBe(true);
    expect(group.innerHTML).not.toMatch(/green|red|emerald|rose/);
  });

  it('with multiple, is a group of checkboxes that reports the one tapped', () => {
    const onSelect = vi.fn();
    render(
      <OptionList
        multiple
        options={options}
        selected={new Set(['a', 'c'])}
        onSelect={onSelect}
        label="Hvað eykur hraðann?"
      />
    );
    expect(screen.getByRole('group', { name: 'Hvað eykur hraðann?' })).toBeTruthy();
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes.map((b) => b.getAttribute('aria-checked'))).toEqual(['true', 'false', 'true']);
    // The tick box is decoration: the option's name is its label alone.
    expect(screen.getByRole('checkbox', { name: 'Hvati' })).toBe(boxes[1]);
    fireEvent.click(boxes[1]);
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  // Alignment and size are the option's own classes, chosen by a prop. A class handed in through
  // `optionClassName` cannot change them: of two classes that set one property the later one in
  // the built stylesheet wins, and that is the option's (`text-left` after `text-center`,
  // `text-sm` after `text-lg`). Five Year 2 screens asked for centred 18 px answers that way and
  // showed them at the left edge in 14 px (measured 2026-12-23).
  const classesOf = (element: Element) => element.className.split(/\s+/);

  it('starts the words at the left edge in the usual size unless asked', () => {
    render(<OptionList options={options} selected={null} onSelect={() => {}} label="Spurning" />);
    for (const radio of screen.getAllByRole('radio')) {
      const classes = classesOf(radio);
      expect(classes).toContain('text-left');
      expect(classes).toContain('text-sm');
      expect(classes).toContain('sm:text-base');
      expect(classes).not.toContain('text-center');
      expect(classes).not.toContain('text-lg');
    }
  });

  it('centred, carries the centring class and never both alignments', () => {
    render(
      <OptionList centered options={options} selected={null} onSelect={() => {}} label="Spurning" />
    );
    for (const radio of screen.getAllByRole('radio')) {
      const classes = classesOf(radio);
      expect(classes).toContain('text-center');
      expect(classes).not.toContain('text-left');
      // The size is its own choice.
      expect(classes).toContain('text-sm');
    }
  });

  it('large, carries one size at every width and never both sizes', () => {
    render(
      <OptionList
        large
        options={options}
        selected={null}
        onSelect={() => {}}
        label="Spurning"
        optionClassName="font-mono"
      />
    );
    for (const radio of screen.getAllByRole('radio')) {
      const classes = classesOf(radio);
      expect(classes).toContain('text-lg');
      expect(classes).not.toContain('text-sm');
      expect(classes).not.toContain('sm:text-base');
      expect(classes).toContain('text-left');
      expect(classes).toContain('font-mono');
    }
  });

  it('centred with ticks, keeps the tick box and centres the label beside it', () => {
    render(
      <OptionList
        multiple
        centered
        options={options}
        selected={new Set(['a'])}
        onSelect={() => {}}
        label="Spurning"
      />
    );
    const box = screen.getByRole('checkbox', { name: 'Hitastig' });
    expect(classesOf(box)).toContain('text-center');
    expect(box.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('centred, centres a drawing given as the label, and leaves one alone otherwise', () => {
    // A drawing is a block (Tailwind's base styles), so the option's `text-center` does not
    // move it: the label has to give it the margins.
    const drawn = [{ id: 'a', label: <svg role="img" aria-label="Teikning" /> }];
    const { rerender } = render(
      <OptionList centered options={drawn} selected={null} onSelect={() => {}} label="Spurning" />
    );
    const label = () => screen.getByRole('img', { name: 'Teikning' }).parentElement as HTMLElement;
    expect(classesOf(label())).toContain('[&>svg]:mx-auto');
    rerender(<OptionList options={drawn} selected={null} onSelect={() => {}} label="Spurning" />);
    expect(classesOf(label())).not.toContain('[&>svg]:mx-auto');
  });
});

describe('choiceReason', () => {
  const options = [
    { text: 'Hvati', correct: true, explanation: 'Hvati opnar leið með lægri Ea.' },
    { text: 'Hitastig', correct: false, explanation: 'Hitastig breytir ekki Ea' },
  ];

  it('gives the chosen option’s own reason on a first wrong try, without the answer', () => {
    const reason = choiceReason(options[1], options, false);
    expect(reason).toBe('Hitastig breytir ekki Ea');
    expect(reason).not.toContain('Hvati');
  });

  it('prints the answer and its reason after a second wrong try', () => {
    expect(choiceReason(options[1], options, true)).toBe(
      'Hitastig breytir ekki Ea. Rétt svar: Hvati. Hvati opnar leið með lægri Ea.'
    );
  });

  it('gives a right answer its own reason either way', () => {
    expect(choiceReason(options[0], options, true)).toBe('Hvati opnar leið með lægri Ea.');
  });
});
