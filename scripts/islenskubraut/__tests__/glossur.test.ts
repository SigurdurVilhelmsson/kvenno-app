import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { questionKey, readGlossur } from '../glossur.mjs';
import { loadCategories } from '../load.mjs';

interface Category {
  id: string;
  guidingQuestions: {
    label?: string;
    context?: { kind: string };
    answers: { level: string; options: string[] }[];
  }[];
}

// Two cards that share a chip meaning different things, as `hátt` does on Dýr and Staðir.
const q = (a1: string[], a2: string[] = []) => ({
  question: 'x',
  answers: [
    { level: 'A1', options: a1 },
    { level: 'A2', options: [...a1, ...a2] },
  ],
});
const cards = [
  { id: 'dyr', guidingQuestions: [q(['hátt', 'feldur'], ['goggur'])] },
  { id: 'stadir', guidingQuestions: [q(['hátt', 'hús'])] },
];
const lang = (over: Record<string, unknown> = {}) => ({
  name: 'Polski',
  machineNote: 'Tłumaczenie maszynowe',
  words: { hátt: 'głośno', feldur: 'futro', hús: 'dom' },
  categories: { stadir: { hátt: 'wysokie' } },
  ...over,
});
const read = (over: Record<string, unknown> = {}) => readGlossur(lang(over), 'pl', cards);

describe('a language file', () => {
  it('resolves each card’s glosses, a card’s own reading over the shared one', () => {
    const g = read();
    expect(g.words).toEqual({
      dyr: { hátt: 'głośno', feldur: 'futro' },
      stadir: { hátt: 'wysokie', hús: 'dom' },
    });
    expect(g).toMatchObject({ code: 'pl', dir: 'ltr', approved: false, dictionary: null });
  });

  it('approves only with a speaker named and every A1 chip glossed', () => {
    expect(() => read({ approved: true })).toThrow(/names who approved it/);
    expect(read({ approved: true, approvedBy: 'Anna' }).approved).toBe(true);
    expect(() =>
      read({ approved: true, approvedBy: 'Anna', words: { hátt: 'głośno', hús: 'dom' } })
    ).toThrow(/no gloss for dyr: feldur/);
  });

  // Siggi's ruling of 2026-12-24: machine-drafted glosses show while the drafts are live, each
  // language marked in its own words until a speaker has read it.
  it('carries its own words for "machine translation" until a speaker approves it', () => {
    expect(read().machineNote).toBe('Tłumaczenie maszynowe');
    expect(() => read({ machineNote: undefined })).toThrow(/need machineNote/);
    expect(() => read({ machineNote: ' ' })).toThrow(/machineNote must be text/);
    // A speaker's approval stands in for it, and a dictionary alone was never a machine's work.
    expect(read({ machineNote: undefined, approved: true, approvedBy: 'Anna' }).machineNote).toBe(
      null
    );
    expect(
      read({
        machineNote: undefined,
        words: {},
        categories: {},
        dictionary: 'https://polska.arnastofnun.is/pl/leit/{word}',
      }).machineNote
    ).toBe(null);
  });

  it('may be a dictionary alone, which covers every word without glosses', () => {
    const g = read({
      words: {},
      categories: {},
      dictionary: 'https://polska.arnastofnun.is/pl/leit/{word}',
      approved: true,
      approvedBy: 'Árnastofnun',
    });
    expect(g.words).toEqual({ dyr: {}, stadir: {} });
    expect(() => read({ words: {}, categories: {} })).toThrow(/neither glosses nor a dictionary/);
  });

  it('reads a question’s own gloss first, for a chip that means two things on one card', () => {
    // On Matur, sterkt answers the taste question and the smell one, and Polish says them two ways.
    const matur = {
      id: 'matur',
      guidingQuestions: [
        { ...q(['sterkt']), label: 'Bragð' },
        { ...q(['sterkt']), label: 'Lykt' },
        { ...q(['heima']), context: { kind: 'hvar', color: '#000' } },
      ],
    };
    const own = (questions: unknown) =>
      readGlossur(
        {
          name: 'Polski',
          machineNote: 'Tłumaczenie maszynowe',
          words: { sterkt: 'mocne', heima: 'w domu' },
          questions,
        },
        'pl',
        [matur]
      );
    const g = own({ matur: { Lykt: { sterkt: 'mocno' }, hvar: { heima: 'w domu' } } });
    expect(g.words).toEqual({ matur: { sterkt: 'mocne', heima: 'w domu' } });
    expect(g.questions).toEqual({
      matur: { Lykt: { sterkt: 'mocno' }, hvar: { heima: 'w domu' } },
    });
    expect(own({}).questions).toEqual({});
    expect(() => own({ matur: { Hljóð: { sterkt: 'głośno' } } })).toThrow(
      /matur has no question Hljóð/
    );
    expect(() => own({ matur: { Lykt: { heima: 'w domu' } } })).toThrow(
      /"heima" is not a chip under matur Lykt/
    );
    expect(() => own({ dyr: {} })).toThrow(/questions names no card dyr/);
    expect(() => own({ matur: { Lykt: { sterkt: '' } } })).toThrow(/must be text/);
  });

  it('refuses what would show a student the wrong thing', () => {
    expect(() => read({ words: { köttur: 'kot' } })).toThrow(/"köttur" is not a chip on any card/);
    expect(() => read({ categories: { stadir: { feldur: 'futro' } } })).toThrow(
      /"feldur" is not a chip on stadir/
    );
    expect(() => read({ categories: { matur: {} } })).toThrow(/names no card matur/);
    expect(() => read({ dir: 'down' })).toThrow(/ltr or rtl/);
    expect(() => read({ dictionary: 'http://x.is/{word}' })).toThrow(/https/);
    expect(() => read({ dictionary: 'https://x.is/' })).toThrow(/\{word\}/);
    expect(() => read({ words: { hátt: '' } })).toThrow(/must be text/);
    expect(() => read({ tungumal: 'pl' })).toThrow(/unknown keys: tungumal/);
    expect(() => readGlossur(lang(), 'polski', cards)).toThrow(/language code/);
  });
});

describe('the real files', () => {
  const dir = resolve(__dirname, '../../../content/islenskubraut/glossur');
  const categories = loadCategories();
  const files = readdirSync(dir).filter((f) => f.endsWith('.yaml'));

  it('load, and none is approved without a named speaker', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const g = readGlossur(
        parse(readFileSync(resolve(dir, f), 'utf8')),
        f.slice(0, -5),
        categories
      );
      if (g.approved) expect(g.approvedBy, f).toBeTruthy();
    }
  });

  // The students' own languages (Siggi, 2026-12-24): Arabic, Spanish, Urdu, Ukrainian, Russian and
  // Vietnamese, machine-drafted at A1 and shown under each one's note until a speaker has read it.
  const a1Places = categories.flatMap((c: Category) =>
    c.guidingQuestions.flatMap((question) =>
      (question.answers.find((a) => a.level === 'A1')?.options ?? []).map((chip) => ({
        id: c.id,
        key: questionKey(question),
        chip,
      }))
    )
  );
  it.each(['ar', 'es', 'ru', 'uk', 'ur', 'vi'])('gloss every A1 chip in %s', (code) => {
    const g = readGlossur(
      parse(readFileSync(resolve(dir, `${code}.yaml`), 'utf8')),
      code,
      categories
    );
    const missing = a1Places
      .filter(({ id, key, chip }) => !(g.questions[id]?.[key]?.[chip] ?? g.words[id][chip]))
      .map(({ id, chip }) => `${id}: ${chip}`);
    expect(missing).toEqual([]);
    expect(g.dir).toBe(code === 'ar' || code === 'ur' ? 'rtl' : 'ltr');
    // hátt is loud on Dýr and tall on Staðir, and tall under Útlit on Farartæki.
    expect(g.words.stadir['hátt']).not.toBe(g.words.dyr['hátt']);
    expect(g.questions.farartaeki['Útlit']['hátt']).toBe(g.words.stadir['hátt']);
  });

  it('mark every unread language as a machine’s work, in a note of its own', () => {
    const notes = files.map((f) => {
      const g = readGlossur(
        parse(readFileSync(resolve(dir, f), 'utf8')),
        f.slice(0, -5),
        categories
      );
      expect(g.approved || g.machineNote, f).toBeTruthy();
      return g.machineNote;
    });
    // Each in its own language: no two files share a note.
    expect(new Set(notes).size).toBe(notes.length);
  });

  it('gloss every A1 chip in Polish, ready for a speaker to check', () => {
    const pl = readGlossur(parse(readFileSync(resolve(dir, 'pl.yaml'), 'utf8')), 'pl', categories);
    for (const c of categories) {
      const a1 = c.guidingQuestions.flatMap(
        (q: { answers: { level: string; options: string[] }[] }) =>
          q.answers.find((a) => a.level === 'A1')?.options ?? []
      );
      for (const chip of a1) expect(pl.words[c.id][chip], `${c.id}: ${chip}`).toBeTruthy();
    }
    expect(pl.words.stadir['hátt']).not.toBe(pl.words.dyr['hátt']);
  });

  // Until 2026-10-18 only A1 was glossed, so at A2 and B1 most chips showed the dictionary link
  // alone. A chip added to a card needs a Polish gloss too; a draft is enough, since none of it
  // reaches students before a speaker has checked the file.
  it('gloss every chip in Polish, at every level and under every question', () => {
    const pl = readGlossur(parse(readFileSync(resolve(dir, 'pl.yaml'), 'utf8')), 'pl', categories);
    const missing = [];
    for (const c of categories) {
      for (const question of c.guidingQuestions) {
        const key = questionKey(question);
        for (const a of question.answers) {
          for (const chip of a.options) {
            if (!(pl.questions[c.id]?.[key]?.[chip] ?? pl.words[c.id][chip])) {
              missing.push(`${c.id} ${a.level} ${key}: ${chip}`);
            }
          }
        }
      }
    }
    expect(missing).toEqual([]);
    // hátt is loud under Hljóð and tall under Útlit, on one card.
    expect(pl.questions.farartaeki['Útlit']['hátt']).not.toBe(pl.words.farartaeki['hátt']);
  });
});
