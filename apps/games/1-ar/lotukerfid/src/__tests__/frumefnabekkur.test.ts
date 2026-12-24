import { describe, it, expect } from 'vitest';

import { ELEMENTS, getClassification, nameInSentence } from '../data/elements';
import {
  CARD,
  CONCLUSION,
  FIVE,
  HANDBOOK,
  HEFT,
  ITEMS,
  LUSTRE,
  NINE,
  NONMETALS,
  PREDICT_BEFORE,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  SAME_GROUP,
  SAMPLES,
  SMALL_TABLE,
  STEPS,
  brokenRule,
  glassFirstTryText,
  glassQuestion,
  glassSettledText,
  kindOf,
  listed,
  nonmetalsReason,
  nonmetalsRight,
  recordCells,
  rowFilled,
  rowInWords,
  rowReason,
  rowRight,
  sameGroupFirstTryText,
  sameGroupSettledText,
  sampleOf,
  smallTable,
  type Five,
  type RowItem,
} from '../data/frumefnabekkur';

/**
 * Frumefnatilraunin's data: the nine glasses of the worksheet _Frumefnin og
 * lotukerfið_, what a first wrong verdict may say, and the two rows of part C.
 */

/** The nine the worksheet lists: ál, blý, brennisteinn, járn, joð, kolefni, kopar, magníum, sink. */
const WORKSHEET_NINE = ['Al', 'Pb', 'S', 'Fe', 'I', 'C', 'Cu', 'Mg', 'Zn'];

/** A word of the text, not a part of a longer one: `ál` is inside `málmur`. */
const hasWord = (text: string, word: string) =>
  new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, 'iu').test(text);

/** Every way of putting the five in four boxes. */
function placements(boxes: readonly string[]): Record<Five, string>[] {
  let all: Partial<Record<Five, string>>[] = [{}];
  for (const symbol of FIVE) {
    all = all.flatMap((sofar) => boxes.map((box) => ({ ...sofar, [symbol]: box })));
  }
  return all as Record<Five, string>[];
}

const rightRows = (item: RowItem) => placements(item.boxes).filter((p) => rowRight(item, p));

describe('the nine glasses', () => {
  it('are the worksheet’s nine, one to a glass, numbered 1 to 9', () => {
    expect(SAMPLES.map((s) => s.glass)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(SAMPLES.map((s) => s.element.symbol).sort()).toEqual([...WORKSHEET_NINE].sort());
  });

  it('do not stand in the worksheet’s alphabetical order, which would give the glasses away', () => {
    expect(SAMPLES.map((s) => s.element.symbol)).not.toEqual(NINE.map((e) => e.symbol));
    expect(NINE.map((e) => e.name)).toEqual([
      'Ál',
      'Blý',
      'Brennisteinn',
      'Járn',
      'Joð',
      'Kolefni',
      'Kopar',
      'Magnesíum',
      'Sink',
    ]);
  });

  it('each have a handbook line that starts with the element’s own name', () => {
    expect(Object.keys(HANDBOOK).sort()).toEqual([...WORKSHEET_NINE].sort());
    for (const { element } of SAMPLES) {
      expect(HANDBOOK[element.symbol].startsWith(`${element.name} `)).toBe(true);
    }
  });

  it('are described without the element’s name, in the glass and in the hint', () => {
    for (const sample of SAMPLES) {
      const name = nameInSentence(sample.element);
      // Glass 7 is closed and says why: its warning is the one line that names what is inside.
      const shown = sample.element.symbol === 'I' ? [sample.look] : [sample.look, sample.heft];
      for (const text of [...shown, sample.hint]) {
        expect(hasWord(text, name), `${sample.glass}: ${text}`).toBe(false);
        expect(hasWord(text, sample.element.symbol), `${sample.glass}: ${text}`).toBe(false);
      }
    }
  });

  it('name the worksheet’s spelling of magnesíum once, with the answer', () => {
    const noted = SAMPLES.filter((s) => s.note);
    expect(noted.map((s) => s.element.symbol)).toEqual(['Mg']);
    expect(noted[0].note).toContain('magníum');
    expect(glassSettledText(noted[0], true)).toContain('magníum');
  });

  it('ask which element is in the glass', () => {
    expect(glassQuestion(SAMPLES[3])).toBe('Hvaða frumefni er í glasi 4?');
  });
});

describe('a glass’s verdict', () => {
  it('gives the element, where it stands and what tells it, once the answer is out', () => {
    const copper = sampleOf('Cu');
    expect(glassSettledText(copper, true)).toBe(
      'Kopar (Cu) hefur sætistöluna 29 og er í lotu 4, flokki 11. Rauðbrúni liturinn segir til um kopar.'
    );
    expect(glassSettledText(copper, false)).toBe(
      'Rétt svar: kopar (Cu), sem hefur sætistöluna 29 og er í lotu 4, flokki 11. Rauðbrúni liturinn segir til um kopar.'
    );
  });

  it('reads where each element stands from the game’s own table', () => {
    for (const sample of SAMPLES) {
      const e = ELEMENTS.find((el) => el.symbol === sample.element.symbol)!;
      const text = glassSettledText(sample, true);
      expect(text).toContain(`sætistöluna ${e.atomicNumber} `);
      expect(text).toContain(`í lotu ${e.period}, flokki ${e.group}.`);
    }
  });

  it('says of a first wrong pick only what the pick is, never what is in the glass', () => {
    // The function is not told which glass is asked about, so it cannot say.
    expect(glassFirstTryText.length).toBe(2);
    expect(glassFirstTryText('Zn', new Map())).toBe(
      'Þú valdir Zn. Sink er blágrár og gljáandi málmur, harður og þungur í sér. Berðu það saman við það sem er í glasinu.'
    );
  });

  it('says so where the pick is in a glass already named', () => {
    expect(glassFirstTryText('Cu', new Map([['Cu', 1]]))).toBe('Þú valdir Cu. Kopar er í glasi 1.');
  });

  it('says so where the pick is not one of the nine', () => {
    expect(glassFirstTryText('Na', new Map())).toBe(
      'Þú valdir Na. Natríum er ekki eitt af frumefnunum níu.'
    );
    for (const e of ELEMENTS) {
      expect(glassFirstTryText(e.symbol, new Map())).not.toBe('');
    }
  });
});

describe('the Mæliblað', () => {
  it('carries the worksheet’s columns', () => {
    expect(RECORD.rowHeading).toBe('Glas');
    expect(RECORD.columns.map((c) => c.label)).toEqual([
      'Heiti efnis',
      'Tákn',
      'Sætistala',
      'Flokkur',
      'Lota',
      'Málmur eða málmleysingi',
    ]);
  });

  it('is empty until the glass is named, and its last cell until metals are sorted', () => {
    const lead = sampleOf('Pb');
    expect(Object.values(recordCells(lead, false, false)).every((cell) => cell === null)).toBe(
      true
    );
    expect(recordCells(lead, true, false)).toEqual({
      heiti: 'Blý',
      takn: 'Pb',
      saetistala: '82',
      flokkur: '14',
      lota: '6',
      gerd: null,
    });
    expect(recordCells(lead, true, true).gerd).toBe('Málmur');
    expect(recordCells(sampleOf('S'), true, true).gerd).toBe('Málmleysingi');
  });

  it('has no hálfmálmur among the nine, which the worksheet’s column has no word for', () => {
    for (const e of NINE) {
      expect(['Málmur', 'Málmleysingi']).toContain(kindOf(e));
    }
  });
});

describe('metal or málmleysingi', () => {
  const right = new Set(
    NINE.filter((e) => getClassification(e.category) === 'málmleysingi').map((e) => e.symbol)
  );

  it('takes the answer from the game’s own classification', () => {
    expect([...right].sort()).toEqual(['C', 'I', 'S']);
    expect(nonmetalsRight(right)).toBe(true);
    expect(NONMETALS.options).toHaveLength(9);
  });

  it('is wrong with one too many or one too few', () => {
    expect(nonmetalsRight(new Set([...right, 'Pb']))).toBe(false);
    expect(nonmetalsRight(new Set(['C', 'S']))).toBe(false);
    expect(nonmetalsRight(new Set())).toBe(false);
  });

  it('tells a first wrong try which way it is off, never which element', () => {
    const tooMany = nonmetalsReason(new Set([...right, 'Pb']), false);
    expect(tooMany).toContain(NONMETALS.tooMany);
    expect(tooMany).not.toContain(NONMETALS.tooFew);
    const tooFew = nonmetalsReason(new Set(['C', 'S']), false);
    expect(tooFew).toContain(NONMETALS.tooFew);
    expect(tooFew).not.toContain(NONMETALS.tooMany);
    const both = nonmetalsReason(new Set(['C', 'Pb']), false);
    expect(both).toContain(NONMETALS.tooMany);
    expect(both).toContain(NONMETALS.tooFew);
    for (const text of [tooMany, tooFew, both]) {
      for (const e of NINE) expect(hasWord(text, nameInSentence(e)), text).toBe(false);
    }
  });

  it('prints the three and their flokkar once the answer is out', () => {
    const answer =
      'Brennisteinn, joð og kolefni eru málmleysingjar, í flokkum 14, 16 og 17, hægra megin í lotukerfinu. Hin 6 eru málmar. Joðkristallar glitra, en joð er samt málmleysingi.';
    expect(nonmetalsReason(right, false)).toBe(answer);
    expect(nonmetalsReason(new Set(['Pb']), true)).toBe(answer);
  });
});

describe('the same flokkur', () => {
  it('asks from the lower of the only two of the nine that share one', () => {
    expect(SAME_GROUP.anchor.symbol).toBe('Pb');
    expect(SAME_GROUP.answer.symbol).toBe('C');
    expect(SAME_GROUP.question).toBe(
      'Blý er í flokki 14. Hvaða annað frumefni af þessum níu er í sama flokki?'
    );
  });

  it('says where the picked element stands, never the answer', () => {
    expect(sameGroupFirstTryText('S')).toBe('Þú valdir S. Brennisteinn er í flokki 16.');
    expect(sameGroupFirstTryText('Pb')).toBe(
      'Þú valdir Pb. Það er frumefnið sem spurt er út frá. Finndu annað frumefni í sama flokki.'
    );
    expect(sameGroupFirstTryText('Si')).toBe(
      'Þú valdir Si. Kísill er í flokki 14, en er ekki eitt af frumefnunum níu.'
    );
    for (const e of ELEMENTS.filter((el) => el.symbol !== 'C')) {
      const text = sameGroupFirstTryText(e.symbol);
      expect(hasWord(text, 'kolefni'), text).toBe(false);
    }
  });

  it('prints both and their lotur once the answer is out', () => {
    expect(sameGroupSettledText(true)).toBe(
      'Kolefni og blý eru í sama lóðrétta dálki lotukerfisins, flokki 14: kolefni í lotu 2 og blý í lotu 6.'
    );
    expect(sameGroupSettledText(false).startsWith('Rétt svar: kolefni (C). Kolefni og blý')).toBe(
      true
    );
  });
});

describe('part C: the two rows', () => {
  it('sorts the worksheet’s five', () => {
    expect([...FIVE].sort()).toEqual(['Al', 'C', 'Cu', 'Pb', 'S']);
    for (const symbol of FIVE) expect(sampleOf(symbol).element.symbol).toBe(symbol);
  });

  it('has a model row that is right, and is not the only right one', () => {
    for (const item of [LUSTRE, HEFT]) {
      expect(rowRight(item, item.model)).toBe(true);
      expect(rightRows(item).length).toBeGreaterThan(1);
      expect(rightRows(item).length).toBeLessThan(40);
    }
  });

  it('lets two share a box, as the worksheet does', () => {
    expect(rowRight(LUSTRE, { Cu: 'A', Al: 'A', Pb: 'B', C: 'D', S: 'D' })).toBe(true);
    expect(rowRight(LUSTRE, { Cu: 'A', Al: 'B', Pb: 'C', C: 'D', S: 'D' })).toBe(true);
    expect(rowRight(HEFT, { C: '1', S: '1', Al: '2', Cu: '3', Pb: '4' })).toBe(true);
  });

  it('agrees with what is seen in the glasses', () => {
    for (const symbol of ['Cu', 'Al'] as const) expect(sampleOf(symbol).look).toMatch(/gljáandi/);
    for (const symbol of ['C', 'S'] as const) expect(sampleOf(symbol).look).toMatch(/matt/);
    expect(sampleOf('Pb').look).toMatch(/daufum gljáa/);
    for (const symbol of ['C', 'S', 'Al'] as const) expect(sampleOf(symbol).heft).toMatch(/létt/i);
    expect(sampleOf('Cu').heft).toMatch(/^Þungir í sér/);
    expect(sampleOf('Pb').heft).toMatch(/^Mjög þungir í sér/);
  });

  it('names the first slip of a wrong row in the student’s own terms', () => {
    const matteCopper = { Cu: 'D', Al: 'A', Pb: 'B', C: 'D', S: 'D' };
    expect(rowReason(LUSTRE, matteCopper, false)).toBe('Hjá þér er kolefni ekki mattara en kopar.');
    const lightLead = { C: '1', S: '1', Al: '2', Cu: '4', Pb: '3' };
    expect(rowReason(HEFT, lightLead, false)).toBe('Hjá þér er blý léttara í sér en kopar.');
    const noFour = { C: '1', S: '1', Al: '1', Cu: '2', Pb: '3' };
    expect(rowReason(HEFT, noFour, false)).toBe(
      'Hjá þér er reitur 4 tómur, en það sem er þyngst í sér á að fara þangað.'
    );
  });

  it('never prints a right row on a first wrong try, and prints one after the second', () => {
    for (const item of [LUSTRE, HEFT]) {
      const model = rowInWords(item, item.model);
      for (const placement of placements(item.boxes)) {
        if (rowRight(item, placement)) continue;
        expect(rowReason(item, placement, false)).not.toContain('reit ');
        expect(rowReason(item, placement, false)).not.toContain(model);
        expect(rowReason(item, placement, true)).toContain(`Rétt er til dæmis: ${model}.`);
      }
    }
  });

  it('says every broken rule in a sentence of its own', () => {
    for (const item of [LUSTRE, HEFT]) {
      const says = item.rules.map((rule) => rule.say);
      expect(new Set(says).size).toBe(says.length);
      // Each rule is the first one broken by some row, so none is dead.
      const reached = new Set(
        placements(item.boxes)
          .map((p) => brokenRule(item, p)?.say)
          .filter(Boolean)
      );
      expect(reached.size).toBe(says.length);
    }
  });

  it('writes a row out in words', () => {
    expect(rowInWords(LUSTRE, LUSTRE.model)).toBe(
      'ál og kopar í reit A, blý í reit B og brennisteinn og kolefni í reit D'
    );
    expect(rowInWords(HEFT, HEFT.model)).toBe(
      'kolefni í reit 1, ál og brennisteinn í reit 2, kopar í reit 3 og blý í reit 4'
    );
    expect(listed(['a'])).toBe('a');
    expect(listed(['a', 'b'])).toBe('a og b');
  });

  it('judges only a row with all five placed', () => {
    expect(rowFilled({ Cu: 'A' })).toBe(false);
    expect(rowFilled(LUSTRE.model)).toBe(true);
  });
});

describe('the small table and the prediction', () => {
  it('puts the gljái in the column and the eðlismassi in the row', () => {
    const table = smallTable(LUSTRE.model, HEFT.model);
    expect(table.map((row) => row.row)).toEqual(['1', '2', '3', '4']);
    const at = (row: string, column: string) =>
      table.find((r) => r.row === row)!.cells.find((c) => c.column === column)!.symbols;
    expect(at('3', 'A')).toEqual(['Cu']);
    expect(at('2', 'A')).toEqual(['Al']);
    expect(at('4', 'B')).toEqual(['Pb']);
    expect(at('1', 'D')).toEqual(['C']);
    expect(at('2', 'D')).toEqual(['S']);
    expect(table.flatMap((r) => r.cells.flatMap((c) => c.symbols)).sort()).toEqual(
      [...FIVE].sort()
    );
  });

  it('states what holds in every small table two right rows can make', () => {
    const place = (item: RowItem, p: Record<Five, string>, s: Five) => item.boxes.indexOf(p[s]);
    for (const lustre of rightRows(LUSTRE)) {
      // Further right than copper.
      expect(place(LUSTRE, lustre, 'C')).toBeGreaterThan(place(LUSTRE, lustre, 'Cu'));
      expect(place(LUSTRE, lustre, 'S')).toBeGreaterThan(place(LUSTRE, lustre, 'Cu'));
    }
    for (const heft of rightRows(HEFT)) {
      // Higher than copper, and lead in the bottom row.
      expect(place(HEFT, heft, 'C')).toBeLessThan(place(HEFT, heft, 'Cu'));
      expect(place(HEFT, heft, 'S')).toBeLessThan(place(HEFT, heft, 'Cu'));
      expect(heft.Pb).toBe('4');
    }
  });

  it('holds in the periodic table too, which is its outcome', () => {
    const of = (symbol: string) => ELEMENTS.find((e) => e.symbol === symbol)!;
    for (const symbol of ['C', 'S']) {
      expect(of(symbol).period).toBeLessThan(of('Cu').period);
      expect(of(symbol).group).toBeGreaterThan(of('Cu').group);
    }
    expect(Math.max(...FIVE.map((symbol) => of(symbol).period))).toBe(of('Pb').period);
    expect(PREDICTION.options.map((o) => o.id)).toContain(PREDICTION.outcome);
    expect(PREDICTION.explanation).toBe(
      'Kolefni er í lotu 2 og flokki 14 og brennisteinn í lotu 3 og flokki 16. Kopar er í lotu 4 og flokki 11, svo bæði eru ofar og lengra til hægri. Blý er neðst í báðum töflunum.'
    );
  });
});

describe('the conclusion and the run', () => {
  it('has one right option, and each wrong one says why', () => {
    expect(CONCLUSION.options.filter((o) => o.correct).map((o) => o.id)).toEqual(['mynstur']);
    for (const option of CONCLUSION.options) expect(option.explanation.length).toBeGreaterThan(20);
    expect(CONCLUSION.options.find((o) => o.id === 'mynstur')!.explanation).toBe(
      'Kolefni og brennisteinn eru ofarlega til hægri. Blý er í sama flokki og kolefni, 4 lotum neðar: það er málmur og miklu þyngra í sér.'
    );
  });

  it('is fourteen counted items and one prediction, which stands before the last', () => {
    expect(ITEMS).toHaveLength(14);
    expect(STEPS).toBe(15);
    expect(ITEMS.map((item) => item.kind)).toEqual([
      ...Array(9).fill('glass'),
      'nonmetals',
      'sameGroup',
      'row',
      'row',
      'conclusion',
    ]);
    expect(PREDICT_BEFORE).toBe(13);
    expect(ITEMS[PREDICT_BEFORE].kind).toBe('conclusion');
  });

  it('says what is not counted and what is left to the paper', () => {
    expect(RESULT_NOTE).toBe('Spáin telst ekki með.');
    expect(RESULT_LINE).toContain('A-hluta');
    expect(CARD.subtitle).toBe('Verkleg æfing: Frumefnin og lotukerfið');
    expect(SMALL_TABLE.fromModel.length).toBeGreaterThan(20);
  });
});

describe('element names inside sentences', () => {
  /** A name is capitalised only where a sentence starts, as in the game's levels. */
  function midSentence(text: string): string[] {
    const offences: string[] = [];
    for (const { name } of ELEMENTS) {
      const re = new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, 'gu');
      for (const match of text.matchAll(re)) {
        const before = text.slice(0, match.index);
        if (before.trim() === '' || /[.!?:]\s*$/.test(before)) continue;
        offences.push(`"${name}" in: ${text}`);
      }
    }
    return offences;
  }

  it('are lower-case', () => {
    const texts = [
      ...SAMPLES.flatMap((s) => [
        s.look,
        s.heft,
        s.tell,
        s.hint,
        s.note ?? '',
        glassSettledText(s, true),
        glassSettledText(s, false),
      ]),
      ...Object.values(HANDBOOK),
      ...ELEMENTS.map((e) => glassFirstTryText(e.symbol, new Map([['Cu', 1]]))),
      ...ELEMENTS.map((e) => sameGroupFirstTryText(e.symbol)),
      SAME_GROUP.question,
      sameGroupSettledText(true),
      sameGroupSettledText(false),
      NONMETALS.answer,
      ...[LUSTRE, HEFT].flatMap((item) => [
        item.answer,
        ...item.rules.map((r) => r.say),
        rowInWords(item, item.model),
      ]),
      PREDICTION.setup,
      PREDICTION.question,
      PREDICTION.explanation,
      ...CONCLUSION.options.flatMap((o) => [o.text, o.explanation]),
      RESULT_LINE,
    ];
    expect(texts.flatMap(midSentence)).toEqual([]);
  });
});
