/**
 * From the model's reply to a verdict on each criterion: nothing in it is taken on trust.
 */

import { describe, expect, it } from 'vitest';

import { HAND_INS, LABS } from '../../lib/lab-reports-data.js';
import { ownText, secretsOf } from '../../lab-reports/guard.js';
import { plan } from '../../lab-reports/prompt.js';
import { searchable } from '../../lab-reports/quotes.js';
import { readReply } from '../../lab-reports/reply.js';

const orka = LABS.find((lab) => lab.id === 'orka')!;
const theoryDraft = HAND_INS.find((entry) => entry.id === 'drog-fraedikafla')!;
const finalReport = HAND_INS.find((entry) => entry.id === 'lokaskyrsla')!;

// A made-up theory chapter. No student wrote it.
const report = [
  'Í efnahvörfum verður orkubreyting sem kallast hvarfvarmi og er táknuð með ΔH.',
  'Hvarf er útvermið þegar varmi losnar og ΔH er neikvætt, en innvermið þegar varmi er tekinn upp.',
  'Mólarleysnivarmi er varminn sem losnar eða er tekinn upp þegar eitt mól af efni leysist upp.',
].join('\n');

const request = plan(orka, theoryDraft, HAND_INS);
const read = (verdicts: unknown) =>
  readReply({ verdicts }, request, searchable(report), secretsOf(orka), ownText(report));
const entry = (n: number, over: Record<string, unknown> = {}) => ({
  n,
  status: 'met',
  quote: 'Hvarf er útvermið þegar varmi losnar og ΔH er neikvætt',
  comment: 'Þú skýrir muninn vel.',
  ...over,
});

describe('readReply', () => {
  it('gives one verdict for each criterion asked about, in order, by id', () => {
    const judged = read(request.asked.map((asked) => entry(asked.n)));
    expect(judged.map((verdict) => verdict.id)).toEqual(
      request.asked.map((asked) => asked.criterion.id)
    );
    expect(judged.every((verdict) => verdict.status === 'met')).toBe(true);
    expect(judged[0].quote).toBe('Hvarf er útvermið þegar varmi losnar og ΔH er neikvætt');
    expect(judged[0].comment).toBe('Þú skýrir muninn vel.');
    expect(judged[0].teacher).toBeUndefined();
  });

  it('leaves a criterion the reply skipped unmarked', () => {
    const judged = read([entry(2)]);
    expect(judged[0].status).toBe('unmarked');
    expect(judged[1].status).toBe('met');
    expect(judged.slice(2).every((verdict) => verdict.status === 'unmarked')).toBe(true);
  });

  it('sets aside a verdict whose quote is not in the report, with its sentence', () => {
    const [judged] = read([
      entry(1, {
        status: 'partly',
        quote: 'Varmi er orka sem flyst milli kerfis og umhverfis vegna hitamunar',
        comment: 'Þú nefnir varma en tengir hann ekki við ΔH.',
      }),
    ]);
    expect(judged.status).toBe('unmarked');
    expect(judged.quote).toBeUndefined();
    expect(judged.comment).toBeUndefined();
    expect(judged.teacher).toEqual({
      claimed: 'partly',
      quoteNotFound: 'Varmi er orka sem flyst milli kerfis og umhverfis vegna hitamunar',
      withheldComment: 'Þú nefnir varma en tengir hann ekki við ΔH.',
    });
  });

  it('sets aside a met verdict that gives no quote at all', () => {
    const [judged] = read([entry(1, { quote: '' })]);
    expect(judged.status).toBe('unmarked');
    expect(judged.teacher?.claimed).toBe('met');
    expect(judged.teacher?.quoteNotFound).toBeUndefined();
  });

  it('takes missing without a quote, and keeps its sentence', () => {
    const [judged] = read([
      entry(1, { status: 'missing', quote: '', comment: 'Það vantar að tengja textann saman.' }),
    ]);
    expect(judged).toEqual({
      id: request.asked[0].criterion.id,
      status: 'missing',
      comment: 'Það vantar að tengja textann saman.',
    });
  });

  it('withholds a sentence that hands over a value from the reference, and keeps the verdict', () => {
    const [judged] = read([
      entry(1, {
        status: 'missing',
        quote: '',
        comment: 'Viðurkennt gildi fyrir NaOH er −44,27 kJ/mól.',
      }),
    ]);
    expect(judged.status).toBe('missing');
    expect(judged.comment).toBeUndefined();
    expect(judged.teacher?.withheldComment).toBe('Viðurkennt gildi fyrir NaOH er −44,27 kJ/mól.');
  });

  it('ignores an entry for a number that was not asked, a second entry and a bad status', () => {
    const judged = read([
      entry(999),
      entry(0),
      entry(1.5),
      { n: '1', status: 'met', quote: 'x', comment: '' },
      entry(1, { status: 'missing', quote: '', comment: '' }),
      entry(1),
      entry(2, { status: 'excellent' }),
      null,
      'met',
    ]);
    expect(judged[0].status).toBe('missing');
    expect(judged[1].status).toBe('unmarked');
  });

  it('reads a reply that is no list as no verdicts', () => {
    for (const reply of [null, undefined, 'met', 7, {}, { verdicts: 'all met' }]) {
      const judged = readReply(
        reply,
        request,
        searchable(report),
        secretsOf(orka),
        ownText(report)
      );
      expect(judged).toHaveLength(request.asked.length);
      expect(judged.every((verdict) => verdict.status === 'unmarked')).toBe(true);
    }
  });

  it('gives the student one line of plain text, cut to a length', () => {
    const [judged] = read([
      entry(1, {
        comment: `Fyrsta lína\n\nönnur lína\u200b með ósýnilegu tákni\u0007 ${'og meira '.repeat(100)}`,
      }),
    ]);
    for (const unseen of ['\n', '\u200b', '\u0007']) expect(judged.comment).not.toContain(unseen);
    expect(judged.comment!.startsWith('Fyrsta lína önnur lína með ósýnilegu tákni')).toBe(true);
    expect(judged.comment!.length).toBeLessThanOrEqual(500);
    expect(judged.comment!.endsWith('…')).toBe(true);
  });

  it('takes a comment that is not text as no comment', () => {
    const [judged] = read([entry(1, { comment: { text: 'x' } })]);
    expect(judged.status).toBe('met');
    expect(judged.comment).toBeUndefined();
  });

  describe('with a draft beside the final report', () => {
    const withDraft = plan(orka, finalReport, HAND_INS, ['drog-fraedikafla']);
    const readFinal = (verdicts: unknown) =>
      readReply({ verdicts }, withDraft, searchable(report), secretsOf(orka), ownText(report));
    const inTheory = withDraft.asked.find((asked) => asked.draftOf === 'drog-fraedikafla')!;
    const elsewhere = withDraft.asked.find((asked) => asked.draftOf === undefined)!;

    it("keeps the draft's verdict where one was asked for, and nowhere else", () => {
      const judged = readFinal([
        entry(inTheory.n, { draft: 'missing' }),
        entry(elsewhere.n, { draft: 'met' }),
      ]);
      expect(judged.find((verdict) => verdict.id === inTheory.criterion.id)!.draft).toBe('missing');
      expect(
        judged.find((verdict) => verdict.id === elsewhere.criterion.id)!.draft
      ).toBeUndefined();
    });

    it('reads "none" and anything else as no verdict on the draft', () => {
      for (const draft of ['none', 'unknown', 3, undefined]) {
        const judged = readFinal([entry(inTheory.n, { draft })]);
        expect(
          judged.find((verdict) => verdict.id === inTheory.criterion.id)!.draft
        ).toBeUndefined();
      }
    });

    it("keeps the draft's verdict even when the report's own verdict is set aside", () => {
      const judged = readFinal([
        entry(inTheory.n, { draft: 'partly', quote: 'þetta stendur hvergi í skýrslunni sjálfri' }),
      ]);
      const verdict = judged.find((candidate) => candidate.id === inTheory.criterion.id)!;
      expect(verdict.status).toBe('unmarked');
      expect(verdict.draft).toBe('partly');
    });
  });
});
