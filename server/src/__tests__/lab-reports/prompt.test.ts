/**
 * What the model is asked, for every lab and hand-in.
 */

import { describe, expect, it } from 'vitest';

import { HAND_INS, LABS, MARK_ROWS } from '../../lib/lab-reports-data.js';
import { comparableDrafts, plan } from '../../lab-reports/prompt.js';

const orka = LABS.find((lab) => lab.id === 'orka')!;
const handIn = (id: string) => HAND_INS.find((entry) => entry.id === id)!;

describe('comparableDrafts', () => {
  it('allows both drafts beside the final report, and none beside a draft', () => {
    expect(comparableDrafts(handIn('lokaskyrsla'), MARK_ROWS, HAND_INS).map((d) => d.id)).toEqual([
      'drog-fraedikafla',
      'drog-nidurstodukafla',
    ]);
    expect(comparableDrafts(handIn('drog-fraedikafla'), MARK_ROWS, HAND_INS)).toEqual([]);
    expect(comparableDrafts(handIn('drog-nidurstodukafla'), MARK_ROWS, HAND_INS)).toEqual([]);
  });
});

describe('plan', () => {
  for (const lab of LABS) {
    for (const entry of HAND_INS) {
      describe(`${lab.id}, ${entry.id}`, () => {
        const request = plan(lab, entry, HAND_INS);
        const inHandIn = lab.chapters
          .filter((chapter) => entry.chapters.includes(chapter.id))
          .flatMap((chapter) => chapter.items);

        it('asks about every criterion the tool judges, once, and no other', () => {
          expect(request.asked.map((asked) => asked.criterion.id)).toEqual(
            inHandIn.filter((item) => item.judgedBy === 'tool').map((item) => item.id)
          );
          expect(request.asked.map((asked) => asked.n)).toEqual(
            request.asked.map((_, index) => index + 1)
          );
        });

        it('never shows the model a criterion the teacher judges', () => {
          for (const item of inHandIn.filter((candidate) => candidate.judgedBy === 'teacher')) {
            expect(request.system, item.id).not.toContain(item.text);
          }
        });

        it('gives the model no id, level or point', () => {
          for (const asked of request.asked) {
            expect(request.system).not.toContain(asked.criterion.id);
          }
          // A row of the marking sheet may share its name with a chapter (Tilgangur, Lokaorð). What
          // must not be there is the sheet itself: the names of its levels, and what they are worth.
          const levels = new Set(
            MARK_ROWS.flatMap((row) => row.levels.map((level) => level.title))
          );
          for (const title of ['Fullnægjandi', 'Töluvert', 'Ófullnægjandi', 'Turnitin']) {
            expect(levels.has(title)).toBe(true);
            expect(request.system, title).not.toContain(title);
          }
          expect(request.system).not.toMatch(/\d\s*(stig|points?)\b/i);
          expect(request.system).not.toMatch(/marking sheet[^.]*\d/i);
        });

        it('says how many entries to return, and the instruction says the same', () => {
          expect(request.system).toContain(`There are ${request.asked.length} criteria`);
          expect(request.instruction).toContain(`criteria 1 to ${request.asked.length}`);
          expect(request.instruction).toContain(entry.title);
        });

        it('asks for a verdict, a quote and a sentence, and for nothing else', () => {
          const schema = request.schema as {
            properties: {
              verdicts: { items: { required: string[]; additionalProperties: boolean } };
            };
          };
          expect(schema.properties.verdicts.items.required).toEqual([
            'n',
            'status',
            'quote',
            'comment',
          ]);
          expect(schema.properties.verdicts.items.additionalProperties).toBe(false);
        });
      });
    }
  }

  it('tells the model that a draft holds only its own chapter', () => {
    const request = plan(orka, handIn('drog-fraedikafla'), HAND_INS);
    expect(request.system).toContain(
      'It holds only this part of the report: Fræðilegur bakgrunnur.'
    );
    expect(request.system).not.toContain('### Niðurstöður');
    expect(plan(orka, handIn('lokaskyrsla'), HAND_INS).system).toContain('It is the whole report.');
  });

  it("gives the lab's reference to judge by, with the order not to pass it on", () => {
    const request = plan(orka, handIn('lokaskyrsla'), HAND_INS);
    for (const line of orka.teacherReference) expect(request.system).toContain(line);
    expect(request.system).toContain('Nothing from them');
    expect(request.system).toContain('Never supply what is missing.');
  });

  it('tells the model that the criteria name the chemistry and not the wording, for every lab', () => {
    for (const lab of LABS) {
      for (const entry of HAND_INS) {
        const { system } = plan(lab, entry, HAND_INS);
        const verdicts = system.slice(system.indexOf('## Verdicts'), system.indexOf('## Evidence'));
        expect(verdicts).toContain('not the words it should be written in');
        expect(verdicts).toContain('with another accepted term');
        expect(verdicts).toContain('do not ask a student to swap an accepted term');
        expect(verdicts).toContain('What changes the meaning is still a mistake');
      }
    }
  });

  it('says what a label is, and that hiding a name is no fault of the student, for every lab', () => {
    for (const lab of LABS) {
      for (const entry of HAND_INS) {
        const { system } = plan(lab, entry, HAND_INS);
        const names = system.slice(
          system.indexOf('## Hidden names'),
          system.indexOf('## Verdicts')
        );
        for (const label of ['[Höfundur]', '[Félagi 1]', '[Kennari]', '[Nafn]', '[Falið]']) {
          expect(names).toContain(label);
        }
        expect(names).toContain('are never a fault');
        expect(names).toContain('copy a label as it stands');
        expect(names).toContain('use no label and no name');
      }
    }
  });

  it("puts a lab's own entry under the rule of the standard it belongs to", () => {
    const request = plan(orka, handIn('drog-fraedikafla'), HAND_INS);
    expect(request.system).toContain(
      'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð. Here: mólarleysnivarmi'
    );
  });

  it('is the same text for every student of a lab and hand-in, so that it can be cached', () => {
    const one = plan(orka, handIn('lokaskyrsla'), HAND_INS);
    const two = plan(orka, handIn('lokaskyrsla'), HAND_INS);
    expect(two.system).toBe(one.system);
    expect(JSON.stringify(two.schema)).toBe(JSON.stringify(one.schema));
  });

  describe('with drafts beside the final report', () => {
    const request = plan(orka, handIn('lokaskyrsla'), HAND_INS, ['drog-fraedikafla']);

    it("asks for the draft's verdict on the draft's chapter alone", () => {
      expect(request.drafts.map((draft) => draft.id)).toEqual(['drog-fraedikafla']);
      for (const asked of request.asked) {
        expect(asked.draftOf, asked.criterion.id).toBe(
          asked.criterion.chapter === 'fraedikafli' ? 'drog-fraedikafla' : undefined
        );
      }
      expect(request.system).toContain('(also in the draft: Drög að fræðikafla)');
      expect(request.system).not.toContain('(also in the draft: Drög að niðurstöðukafla)');
    });

    it('adds the draft verdict to the reply, and names the documents in order', () => {
      const schema = request.schema as {
        properties: { verdicts: { items: { required: string[] } } };
      };
      expect(schema.properties.verdicts.items.required).toContain('draft');
      expect(request.instruction).toContain('„Drög að fræðikafla“, „Lokaskýrsla“, in that order');
    });

    it('takes both drafts in the order of the hand-ins, whatever order they are named in', () => {
      const both = plan(orka, handIn('lokaskyrsla'), HAND_INS, [
        'drog-nidurstodukafla',
        'drog-fraedikafla',
      ]);
      expect(both.drafts.map((draft) => draft.id)).toEqual([
        'drog-fraedikafla',
        'drog-nidurstodukafla',
      ]);
    });
  });
});
