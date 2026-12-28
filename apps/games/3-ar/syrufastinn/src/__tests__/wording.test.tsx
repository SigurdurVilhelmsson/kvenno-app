import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatScientific, molarMassOf } from '@shared/utils';

import { ExploreScreen } from '../components/ExploreScreen';
import { formatPercent } from '../components/KlofnunBar';
import { UnderstandScreen } from '../components/UnderstandScreen';
import { MONOPROTIC_ACIDS } from '../data/acids';
import { APPLY_PROBLEMS, PRACTICE_PROBLEMS, gradeApply } from '../data/problems';
import { percentDissociation } from '../engine/grade';
import { solveWeakAcid } from '../engine/ka';
import { PH_METHOD, X_METHOD } from '../engine/slips';
import { clockPastNextGuard } from './next-guard-clock';
import {
  checkPH,
  checkX,
  onward,
  openPractice,
  panelText,
  phOf,
  playPractice,
  press,
  pressHint,
  typed,
  xOf,
} from './play';

/**
 * What the game says, checked against what the game computes.
 *
 * Every test here is a sentence that was wrong on screen: a verdict that
 * described the opposite mistake, a percentage printed as zero beside the bar
 * that gave its real value, two different pH values called the same answer, and
 * Icelandic in the wrong case. Each fails against the text it replaced.
 */

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

clockPastNextGuard();

const gameRoot = join(__dirname, '../..');
const fmt = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');

/** Every source file a student's text can come from, as one whitespace-collapsed string each. */
function sources(): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (name === '__tests__' || name === 'node_modules') continue;
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(tsx?|html)$/.test(name)) {
        out.push({ file: path, text: readFileSync(path, 'utf8').replace(/\s+/g, ' ') });
      }
    }
  };
  walk(join(gameRoot, 'src'));
  out.push({
    file: 'index.html',
    text: readFileSync(join(gameRoot, 'index.html'), 'utf8').replace(/\s+/g, ' '),
  });
  return out;
}

/** Play part 2's first problem to its pH step. */
function toPHStep() {
  const p = openPractice();
  checkX(typed(xOf(p)));
  expect(screen.getByText(/Skref 3 af 3/)).toBeTruthy();
  return p;
}

/** The first match of `re` in `text`, so a failure names the offending words, not the whole file. */
const found = (text: string, re: RegExp) => text.match(re)?.[0];

describe('Part 2 feedback', () => {
  it('names the forgotten minus when the pH answer is negative, not when it is above 7', () => {
    // Leaving out the minus gives log₁₀[H⁺], which is negative. The text used to
    // say the mistake showed as "a positive number above 7", the opposite.
    const p = toPHStep();
    checkPH(`-${phOf(p)}`);
    expect(panelText()).toMatch(/neikvætt/);
    expect(panelText()).toMatch(/mínus/);
    expect(panelText()).not.toMatch(/jákvæð/);

    // A positive wrong answer is some other mistake, and the number does not
    // say which, so no mistake is named.
    press('Reyna aftur');
    checkPH(fmt(14 - p.answer, 2));
    expect(panelText()).toContain('Rangt');
    expect(panelText()).not.toMatch(/mínus/);
  });

  it('gives a positive wrong pH the method on a first try', () => {
    const p = toPHStep();
    checkPH(fmt(14 - p.answer, 2));
    expect(panelText()).toContain(PH_METHOD);
    expect(panelText()).not.toMatch(/mínus/);
  });

  it('names an x mistake only when the answer is the number that mistake gives', () => {
    // Ka · C is the forgotten root and C is the whole acid; a merely rounded x
    // is neither, and was being told it had forgotten the square root. Any
    // number the game cannot read a mistake off gets the method.
    const p = PRACTICE_PROBLEMS[0];
    const x = xOf(p);
    const cases: [string, RegExp | undefined][] = [
      [(p.acid.ka * p.concentration).toExponential(2), /kvaðratrótina vantar/],
      [String(p.concentration), /C sjálft/],
      [x.toPrecision(1), undefined],
      [(x * 3).toExponential(2), undefined],
    ];
    for (const [value, expected] of cases) {
      openPractice();
      checkX(value.replace('.', ','));
      expect(panelText(), value).toContain('Rangt');
      if (expected) {
        expect(panelText(), value).toMatch(expected);
        expect(panelText(), value).not.toContain(X_METHOD);
      } else expect(panelText(), value).toContain(X_METHOD);
      cleanup();
    }
  });

  it('prints the klofnunarhlutfall the bar prints, including below 0,01 %', () => {
    // Fenól at 1,0 M is part 2's first problem at 0,0011 %. Two decimals made the
    // sentence say 0,00 % — nothing dissociated — above a bar saying 0,0011 %.
    const p = openPractice();
    expect(p.percentDissociated).toBeLessThan(0.01);
    checkX(typed(xOf(p)));

    // Since decision 105 (a) the sentence prints x_approx / C and the bar the
    // exact α; for fenól the two agree to the figures printed, so this case
    // still reads the same number in both places.
    const sentence = screen.getByText(/Klofnunarhlutfallið er/).textContent ?? '';
    expect(sentence).not.toMatch(/0,00 %/);
    expect(sentence).toContain(`${formatPercent(p.percentDissociated)} %`);
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain(
      formatPercent(p.percentDissociated)
    );
  });

  it('divides the x it prints in the check sentence, and keeps the exact α on the bar', () => {
    // Decision 105 (a). "x = 1,14e-3 M úr 0,100 M lausn. Klofnunarhlutfallið er
    // 1,13 %" — the division of what is printed gives 1,14 %. The sentence is the
    // student's own check, done the book's way; the bar keeps the exact root's α.
    // Plays every problem with wrong answers, so x is the one the game printed.
    openPractice();
    let differed = 0;
    for (const p of PRACTICE_PROBLEMS) {
      const s = solveWeakAcid(p.acid.ka, p.concentration);
      playPractice(p, 'twice', 'twice');
      const sentence = screen.getByText(/Klofnunarhlutfallið er/).textContent ?? '';
      const approx = formatPercent((s.hApprox / p.concentration) * 100);
      const exact = formatPercent(p.percentDissociated);
      expect(sentence, p.id).toContain(`= ${approx} %`);
      expect(screen.getByRole('img').getAttribute('aria-label'), p.id).toContain(
        `Klofnunarhlutfall ${exact} prósent`
      );
      if (approx !== exact) differed += 1;
      onward();
    }
    // Not vacuous: on some problems the two percentages print differently.
    expect(differed).toBeGreaterThan(0);
  });

  it('never prints a percentage as zero anywhere in part 2', () => {
    for (const p of PRACTICE_PROBLEMS) {
      expect(formatPercent(p.percentDissociated), p.id).not.toMatch(/^0,0+$/);
    }
  });
});

describe('constants as the source gives them', () => {
  // Decision 108. Part 2 printed Ka = 1,80e-5 and part 1 x = 1,333e-3 M, and Kanna's
  // table 4,90 × 10⁻¹⁰, where part 3 prints Ka as Appendix D does, 1,8 × 10⁻⁵.
  // Only what models the answer to type keeps the e-form.
  const eForm = /\d,\d+e-?\d/;

  it('part 2 states Ka to two figures, not in e-notation', () => {
    const p = openPractice();
    const statement = screen.getByText(/lausn af/).closest('p')?.textContent ?? '';
    expect(statement).toContain(`Ka = ${formatScientific(p.acid.ka, 2)}`);
    expect(found(statement, eForm)).toBeUndefined();
    for (let i = 0; i < 3; i += 1) pressHint();
    // Three hints, and then the button is gone.
    expect(screen.queryByRole('button', { name: /^(Vísbending|Sýna)/ })).toBeNull();
    const hint = screen.getByText(/^Hér: x =/).textContent ?? '';
    expect(hint).toContain(formatScientific(p.acid.ka, 2));
    expect(found(hint, eForm)).toBeUndefined();
  });

  it('part 1 prints the exact x without e-notation', () => {
    render(<UnderstandScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^3\./ }));
    const text = document.body.textContent ?? '';
    expect(found(text, eForm)).toBeUndefined();
    const ediksyra = MONOPROTIC_ACIDS.find((a) => a.id === 'ediksyra')!;
    expect(text).toContain(`x = ${formatScientific(solveWeakAcid(ediksyra.ka, 0.1).hExact, 3)} M`);
  });

  it("Kanna's table recovers Ka to the figures the table gives it", () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '1,000 M' }));
    fireEvent.click(screen.getByRole('button', { name: '0,100 M' }));
    fireEvent.click(screen.getByRole('button', { name: '0,010 M' }));
    press('Áfram');
    fireEvent.click(screen.getByRole('radio', { name: 'Sama gildi í öllum lausnunum' }));
    press('Sjá hvað gerist');
    press('Áfram');
    expect(screen.getAllByRole('table')).toHaveLength(1);
    const row = screen.getAllByRole('row')[1];
    const acid = MONOPROTIC_ACIDS.find((a) => row.textContent?.includes(formatScientific(a.ka, 2)));
    expect(acid, row.textContent ?? '').toBeTruthy();
    expect(row.textContent).not.toContain(formatScientific(acid!.ka, 3));
  });
});

describe('Kanna, predict before observe', () => {
  it('hides the Ka column until the student has guessed what it does', () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    // What is left to do stands where the button will: three solutions.
    expect(screen.getByRole('status').textContent).toMatch(/þrjár lausnir .*\(0\/3\)/);
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    for (const c of ['1,000 M', '0,100 M', '0,010 M']) {
      fireEvent.click(screen.getByRole('button', { name: c }));
    }
    expect(screen.queryByRole('status')).toBeNull();
    const kaCells = () =>
      screen
        .getAllByRole('row')
        .filter((r) => r.querySelector('td'))
        .map((r) => r.lastElementChild!);
    expect(kaCells()).toHaveLength(3);
    for (const cell of kaCells()) expect(cell.textContent).not.toMatch(/10⁻/);

    // The prediction: the same table, still without Ka, and a guess to make.
    press('Áfram');
    for (const cell of kaCells()) expect(cell.textContent).not.toMatch(/10⁻/);
    fireEvent.click(screen.getByRole('radio', { name: 'Ólík gildi, eftir styrk lausnarinnar' }));
    for (const cell of kaCells()) expect(cell.textContent).not.toMatch(/10⁻/);
    press('Sjá hvað gerist');
    expect(document.body.textContent).toContain('Spáin stóðst ekki');
    const shown = kaCells().filter((cell) => /× 10⁻/.test(cell.textContent ?? ''));
    expect(shown).toHaveLength(3);
    expect(new Set(shown.map((cell) => cell.textContent)).size).toBe(1);

    // Back on the table, Ka is in its column, and the page ends in Áfram.
    press('Áfram');
    for (const cell of kaCells()) expect(cell.textContent).toMatch(/× 10⁻/);
    expect(screen.getByRole('button', { name: 'Áfram' })).toBeTruthy();
  });

  it('does not ask for the guess again for another acid', () => {
    const onComplete = vi.fn();
    render(<ExploreScreen onComplete={onComplete} onBack={() => {}} />);
    for (const c of ['1,000 M', '0,100 M', '0,010 M']) {
      fireEvent.click(screen.getByRole('button', { name: c }));
    }
    press('Áfram');
    fireEvent.click(screen.getByRole('radio', { name: 'Sama gildi í öllum lausnunum' }));
    press('Sjá hvað gerist');
    expect(document.body.textContent).toContain('Spáin stóðst');
    expect(document.body.textContent).not.toContain('Spáin stóðst ekki');
    press('Áfram');

    const picker = screen.getByLabelText('Sýra') as HTMLSelectElement;
    const other = [...picker.options].find((o) => o.value !== picker.value)!;
    fireEvent.change(picker, { target: { value: other.value } });
    expect(screen.queryAllByRole('table')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: '1,000 M' }));
    // The column is in view at once, and Áfram still leaves the page.
    expect(screen.getAllByRole('row')[1].lastElementChild!.textContent).toMatch(/× 10⁻/);
    press('Áfram');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('Part 1, bases and salts', () => {
  it('works 0,10 M ammóníak to its pH, and sorts the three salts', () => {
    render(<UnderstandScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '6. Basar og sölt' }));
    const text = screen.getByRole('group').textContent ?? '';
    expect(text).toContain('pH = 14,00 − pOH = 11,13');
    expect(text).toMatch(/basísk, pH 8,87/);
    expect(text).toMatch(/súr, pH 5,13/);
    expect(text).toMatch(/hlutlaus, pH 7/);
    // The last page: Part 2 follows, so the one orange button says Byrja.
    expect(screen.getByRole('button', { name: 'Byrja' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
  });
});

describe('1. Sýrufastajafnan', () => {
  const ediksyra = MONOPROTIC_ACIDS.find((a) => a.id === 'ediksyra')!;
  const s = solveWeakAcid(ediksyra.ka, 0.1);

  it('does not call two different pH values the same answer', () => {
    // The premise: 0,100 M ediksýra sits on a rounding boundary, so to two
    // decimals the approximation is 2,87 and the exact root 2,88.
    expect(fmt(s.pHApprox, 2)).not.toBe(fmt(s.pH, 2));

    render(<UnderstandScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^4\./ }));
    expect(found(document.body.textContent ?? '', /ósýnileg\p{L}*/u)).toBeUndefined();

    fireEvent.click(screen.getByRole('button', { name: /^5\./ }));
    const compared = screen.getAllByText(/annars stigs jafnan/).map((el) => el.textContent ?? '');
    expect(compared).toHaveLength(2);
    for (const line of compared) {
      expect(line).not.toMatch(/sama svar/);
      // The two values it compares show their gap, and the gap it prints is theirs.
      const [a, b, gap] = [...line.matchAll(/(\d+,\d+)/g)].map((m) =>
        Number(m[1].replace(',', '.'))
      );
      expect(a, line).not.toBe(b);
      expect(Math.abs(b - a), line).toBeCloseTo(gap, 10);
    }
  });

  it('carries one acid over the 5 % limit by thinning it, and nothing else', () => {
    // The two cases were two acids at two concentrations, so the text's point, that it is the
    // dilution that does it, was not to be seen from them.
    render(<UnderstandScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^5\./ }));
    const bars = screen.getAllByRole('img').map((el) => el.getAttribute('aria-label'));
    expect(bars).toHaveLength(2);
    expect(bars[0]).toMatch(/undir 5 prósenta/);
    expect(bars[1]).toMatch(/yfir 5 prósenta/);
    expect(screen.getByText('0,100 M ediksýra: forsendan heldur')).toBeTruthy();
    expect(screen.getByText('0,0010 M ediksýra: forsendan heldur ekki')).toBeTruthy();
    const thin = solveWeakAcid(ediksyra.ka, 0.001);
    // Past the tolerance the game marks by, so the shortcut's answer is a wrong one.
    expect(Math.abs(thin.pH - thin.pHApprox)).toBeGreaterThan(0.02);
  });
});

describe('Part 3 text', () => {
  it('writes no decimal separator between superscript digits', () => {
    // `10⁻²·⁸⁷` used a raised dot for the decimal comma, and the same game uses
    // `·` for multiplication — it reads as 10⁻² · 87.
    const superDecimal = /[⁰¹²³⁴⁵⁶⁷⁸⁹][·.,][⁰¹²³⁴⁵⁶⁷⁸⁹]/;
    for (const p of APPLY_PROBLEMS) {
      const text = [p.question, p.explanation, p.method, ...p.slips.map((s) => s.text)].join(' ');
      expect(text, p.id).not.toMatch(superDecimal);
    }
    for (const { file, text } of sources()) {
      expect(found(text, superDecimal), file).toBeUndefined();
    }
  });
});

describe('Part 3 feedback', () => {
  it("reads each klofnun mistake off the number it produces at this problem's C", () => {
    // Written when the problem was fenól at 1,0 M, where x/C is x itself, so
    // "1,3 × 10⁻³ means you forgot the 100" was true. At 0,100 M it is not:
    // 1,3 × 10⁻³ · 100 is 0,13, not 1,33.
    const p = APPLY_PROBLEMS.find((q) => q.id === 'apply-klofnun')!;
    const forgot100 = p.slips.find((slip) => /Margfaldaðu með 100/.test(slip.text))!;
    expect(forgot100, 'names the forgot-×100 answer').toBeTruthy();
    expect(gradeApply(p, forgot100.value), 'the named answer is wrong').toBe(false);
    expect(gradeApply(p, forgot100.value * 100), 'and ×100 repairs it').toBe(true);

    const gaveX = p.slips.find((slip) => /styrkurinn x/.test(slip.text))!;
    expect(gaveX, 'names the returned-x answer').toBeTruthy();
    const x = solveWeakAcid(p.acid!.ka, p.concentration).hApprox;
    expect(Math.abs(gaveX.value - x) / x).toBeLessThan(0.05);
    expect(gradeApply(p, gaveX.value)).toBe(false);
  });

  it('does not tell every student what their own calculation gave', () => {
    // The explanation is shown whether the answer was right or wrong, so "your
    // calculation gives 1,84 × 10⁻⁵" told a student who typed 1 something false —
    // what grade.ts says feedback may never do. The method is shown to every
    // wrong answer that is no known mistake, so the same holds for it.
    const yours = /(?<!\p{L})þ(?:inn|ín|itt|inni|ínu|ínum|íns|innar)(?!\p{L})/u;
    for (const p of APPLY_PROBLEMS) {
      expect(found(p.explanation, yours), p.id).toBeUndefined();
      expect(found(p.method, yours), p.id).toBeUndefined();
    }
  });
});

describe('Icelandic', () => {
  it('puts the object of "má nota" in the accusative', () => {
    // `nálgunina má nota` — the approximation may be used. With the nominative,
    // `nálgunin má nota` says the approximation may use something. The textbook
    // writes it the accusative way throughout: `Þessa jöfnu má nota`.
    for (const { file, text } of sources()) {
      expect(
        found(text, /\b(?:nálgunin|leiðin)\b[^.;]{0,25}\bmá (?:ekki )?nota\b/),
        file
      ).toBeUndefined();
    }
  });

  it('calls a dilute solution thin, not weak', () => {
    // ordabok.md: dilute solution;þunn lausn. `Veik` is acid strength, and
    // part 1's last step exists to keep strength and dilution apart.
    for (const { file, text } of sources()) {
      expect(found(text, /\bveik\p{L}* lausn/iu), file).toBeUndefined();
    }
  });
});

describe('the menu', () => {
  it('does not overstate how much of the acid in vinegar dissociates', () => {
    // Vinegar is 4–8 % ediksýra by mass, so roughly 0,7–1,3 M at 1 g/mL. The
    // engine puts that under one percent dissociated; "örfá prósent" was about
    // five times too high.
    const ediksyra = MONOPROTIC_ACIDS.find((a) => a.id === 'ediksyra')!;
    const molar = molarMassOf('C₂H₄O₂');
    for (const massPercent of [4, 5, 8]) {
      const c = (massPercent * 10) / molar;
      expect(percentDissociation(ediksyra.ka, c), `${massPercent} %`).toBeLessThan(1);
    }
    const app = sources().find((s) => s.file.endsWith('App.tsx'))!.text;
    expect(found(app, /örfá prósent/)).toBeUndefined();
    expect(app).toMatch(/innan við eitt prósent klofið/);
  });

  it('does not say pKa was met earlier, in games that come after this one', () => {
    // Decision 107 (a). pH Títrun and Stuðpúðar follow Sýrufastinn in the chain,
    // so "Þú hefur þegar séð pKa …" claimed what a student has not done yet.
    const app = sources().find((s) => s.file.endsWith('App.tsx'))!.text;
    expect(found(app, /hefur þegar séð pKa/)).toBeUndefined();
    expect(app).toContain(
      'Í pH Títrun og Stuðpúðum færðu pKa gefinn upp í dæmum. Hér kemur talan sjálf:'
    );
  });
});
