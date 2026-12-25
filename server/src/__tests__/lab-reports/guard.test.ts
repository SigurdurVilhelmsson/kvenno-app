/**
 * The backstop that keeps an answer from the teacher's reference out of a sentence to a student.
 */

import { describe, expect, it } from 'vitest';

import { LABS } from '../../lib/lab-reports-data.js';
import { equationSides, leaks, numbersIn, ownText, secretsOf } from '../../lab-reports/guard.js';

const orka = LABS.find((lab) => lab.id === 'orka')!;

describe('numbersIn', () => {
  it('reads a number as a value, whichever decimal mark it has', () => {
    expect(numbersIn('−44,27 kJ/mól og 44.27')).toEqual(new Set(['44.27']));
    expect(numbersIn('4,20 g og 4,2 g')).toEqual(new Set(['4.2']));
  });
});

describe('equationSides', () => {
  it('takes the formulas on each side of the arrow and leaves the sentence out', () => {
    expect(
      equationSides('Í handhitapokanum oxast járn: 4Fe(s) + 3O₂(g) → 2Fe₂O₃(s). ΔH er neikvætt.')
    ).toEqual(expect.arrayContaining(['4fe3o2', '2fe2o3']));
    expect(equationSides('Glas 2: Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺ og lausnin dökknar')).toEqual(
      expect.arrayContaining(['fe3scn', 'fescn2'])
    );
  });

  it('finds nothing in a line with no arrow, or with words where the formulas would be', () => {
    expect(equationSides('Leysing NaOH er útvermin, svo hitinn hækkar.')).toEqual([]);
    expect(equationSides('hitinn fer úr 20 °C → hærra')).toEqual([]);
  });
});

describe('secretsOf', () => {
  const secrets = secretsOf(orka);

  it('holds the accepted values, which no criterion a student reads gives away', () => {
    expect(secrets.numbers).toContain('44.27');
    expect(secrets.numbers).toContain('25.69');
    // Rust's ΔH°f in both of the school's books: a student may use either table.
    expect(secrets.numbers).toContain('822.16');
    expect(secrets.numbers).toContain('824.2');
  });

  it('leaves out numbers too plain to tell anything', () => {
    // "4Fe" and "3O₂" are in the reference, and so is every small whole number in it.
    expect(secrets.numbers).not.toContain('4');
    expect(secrets.numbers).not.toContain('3');
  });

  it('holds the equation the worksheet asks the student to find', () => {
    expect(secrets.equations).toEqual(expect.arrayContaining(['4fe3o2', '2fe2o3']));
  });

  it('holds nothing that the criteria themselves say', () => {
    const open = orka.chapters
      .flatMap((chapter) => chapter.items)
      .map((item) => `${item.text} ${item.note ?? ''} ${item.rule?.text ?? ''}`)
      .join('\n');
    const openNumbers = numbersIn(open);
    for (const value of secrets.numbers) expect(openNumbers.has(value), value).toBe(false);
  });
});

describe('leaks', () => {
  const secrets = secretsOf(orka);
  const report = ownText(
    'Mólarleysnivarmi NaOH mældist −43,1 kJ/mól. Massi lausnar var 104,05 g og hitinn hækkaði um 9,8 °C.'
  );

  it('catches the accepted value handed to a student who did not write it', () => {
    expect(
      leaks('Viðurkennda gildið er −44,27 kJ/mól, berðu þitt saman við það.', secrets, report)
    ).toBe(true);
    expect(leaks('Rétt gildi er 44.27.', secrets, report)).toBe(true);
  });

  it('catches the equation handed over', () => {
    expect(leaks('Jafnan sem vantar er 4Fe + 3O₂ → 2Fe₂O₃.', secrets, report)).toBe(true);
    expect(leaks('Hvarfið er 4Fe(s) + 3O2(g) -> 2Fe2O3(s).', secrets, report)).toBe(true);
  });

  it('lets a comment speak of what the student wrote', () => {
    expect(
      leaks('Þú færð −43,1 kJ/mól en berð það ekki saman við viðurkennt gildi.', secrets, report)
    ).toBe(false);
    expect(leaks('Massi lausnarinnar, 104,05 g, er rétt fundinn.', secrets, report)).toBe(false);
  });

  it('lets a value through once the student has it in the report', () => {
    const withValue = ownText('Viðurkennt gildi er −44,27 kJ/mól samkvæmt töflu.');
    expect(leaks('Þú berð saman við −44,27 kJ/mól, sem er vel gert.', secrets, withValue)).toBe(
      false
    );
  });

  it('lets an ordinary comment through', () => {
    expect(leaks('Það vantar að útskýra hvað ΔT stendur fyrir í jöfnu (1).', secrets, report)).toBe(
      false
    );
    expect(leaks('', secrets, report)).toBe(false);
  });

  it('holds for every lab: no reference line passes as a comment', () => {
    for (const lab of LABS) {
      const labSecrets = secretsOf(lab);
      const nothing = ownText('');
      const lines = [
        ...lab.teacherReference,
        ...lab.chapters.flatMap((chapter) => chapter.items.flatMap((item) => item.reference ?? [])),
      ];
      const telling = lines.filter(
        (line) => /\d+[.,]\d+|\d{3,}/.test(line) || equationSides(line).length > 0
      );
      expect(telling.length, lab.id).toBeGreaterThan(0);
      for (const line of telling) {
        // A line whose only numbers the criteria also give is no secret, and need not be caught.
        const secret =
          [...numbersIn(line)].some((value) => labSecrets.numbers.has(value)) ||
          equationSides(line).some((side) => labSecrets.equations.includes(side));
        if (secret) expect(leaks(line, labSecrets, nothing), `${lab.id}: ${line}`).toBe(true);
      }
    }
  });
});
