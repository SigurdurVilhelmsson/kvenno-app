// @vitest-environment jsdom
/**
 * The one page of the tool, from choosing a lab to reading the review. The server is stood in for
 * by a stubbed `review`; what it is sent and how its lines are read is in `assess.test.ts`.
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HAND_INS, LABS } from '../data/labs';
import { NOT_GRADE, ReportsPage, labsFor, progressWords } from '../pages/ReportsPage';
import { ReviewError, type Review, type ReviewRequest } from '../review/assess';
import { savedReviews } from '../review/history';
import type { Check } from '../review/names';
import type { Assessment, CriterionResult, Progress, RowSuggestion, View } from '../review/types';

expect.extend(toHaveNoViolations);

vi.mock('../config/authConfig', () => ({ loginRequest: { scopes: ['User.Read'] } }));
vi.mock('@azure/msal-react', () => ({
  useMsal: () => ({
    instance: { loginRedirect: vi.fn(), logoutRedirect: vi.fn() },
    accounts: [{ name: 'Anna', localAccountId: 'anna' }],
  }),
  useIsAuthenticated: () => true,
}));

const review = vi.hoisted(() => vi.fn());
vi.mock('../review/assess', async (original) => ({
  ...(await original<typeof import('../review/assess')>()),
  review,
}));

const QUOTE = 'Þegar hvarfefni er bætt við leitar kerfið aftur í jafnvægi.';
const WITHHELD = 'Rétt svar er 0,0194 g.';

/** An answer in the server's shape, made from the real criteria with made-up verdicts. */
function answer(labId: string, handInId: string, view: View): Review {
  const lab = LABS.find((entry) => entry.id === labId)!;
  const handIn = HAND_INS.find((entry) => entry.id === handInId)!;
  const cycle = ['met', 'partly', 'missing', 'unmarked'] as const;
  let n = 0;
  const assessment: Assessment = {
    lab: { id: lab.id, title: lab.title, number: lab.number, course: lab.course },
    handIn: { id: handIn.id, title: handIn.title },
    drafts: [],
    chapters: lab.chapters
      .filter((chapter) => handIn.chapters.includes(chapter.id))
      .map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        criteria: chapter.items.map((item): CriterionResult => {
          const result: CriterionResult = {
            id: item.id,
            text: item.text,
            judgedBy: item.judgedBy,
            status: null,
          };
          if (item.rule) result.rule = item.rule;
          if (item.judgedBy === 'teacher') return result;
          result.status = cycle[n++ % cycle.length];
          if (result.status === 'met' || result.status === 'partly') result.quote = QUOTE;
          if (view === 'teacher') {
            result.feedbackOnly = false;
            if (result.status === 'unmarked') {
              result.teacher = {
                claimed: 'met',
                quoteNotFound: 'Finnst ekki.',
                withheldComment: WITHHELD,
              };
            }
          }
          return result;
        }),
      })),
  };
  if (view === 'teacher') {
    const row: RowSuggestion = {
      id: 'skila-fraedikafla',
      title: 'Skila fræðikafla',
      levels: [
        { title: 'Ekki', points: 0 },
        { title: 'Lítið', points: 5 },
        { title: 'Töluvert', points: 10, threshold: 0.5 },
        { title: 'Fullnægjandi', points: 15, threshold: 0.85 },
      ],
      suggested: 2,
      atMost: 3,
      criteria: ['a', 'b', 'c', 'd'],
      counted: { met: 2, partly: 1, missing: 0, unmarked: 1 },
    };
    assessment.rows = [row];
    assessment.reference = ['Massi KSCN í 100 mL er 0,0194 g.'];
  }
  return { view, assessment };
}

const report = () => new File(['x'], 'Anna Jónsdóttir skýrsla.docx');

function choose(lab: RegExp, handIn: RegExp, file: File | null = report()) {
  fireEvent.click(screen.getByRole('radio', { name: lab }));
  fireEvent.click(screen.getByRole('radio', { name: handIn }));
  if (file) fireEvent.change(screen.getByLabelText('Skýrslan'), { target: { files: [file] } });
  const alone = screen.getByRole('checkbox', { name: 'Ekkert samstarfsfólk' });
  if (!(alone as HTMLInputElement).checked) fireEvent.click(alone);
}

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });

const send = () => fireEvent.click(screen.getByRole('button', { name: 'Fara yfir skýrsluna' }));

/** A review that waits until the test lets it end. */
function held() {
  let report: (progress: Progress) => void = () => {};
  let signal: AbortSignal | undefined;
  let finish: (value: Review) => void = () => {};
  let fail: (error: unknown) => void = () => {};
  review.mockImplementation(
    (_request: ReviewRequest, onProgress: (progress: Progress) => void, abort?: AbortSignal) => {
      report = onProgress;
      signal = abort;
      return new Promise<Review>((resolve, reject) => {
        finish = resolve;
        fail = reject;
        abort?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      });
    }
  );
  return {
    report: (progress: Progress) => act(() => report(progress)),
    finish: (value: Review) => act(async () => finish(value)),
    fail: (error: unknown) => act(async () => fail(error)),
    aborted: () => signal?.aborted,
  };
}

beforeEach(() => {
  localStorage.clear();
  review.mockReset();
  vi.stubEnv('VITE_BASE_PATH', '/efnafraedi/3-ar/lab-reports/');
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('what the page offers', () => {
  it('lists the labs of the year the build is for', () => {
    expect(labsFor('/efnafraedi/2-ar/lab-reports/').map((lab) => lab.id)).toEqual([
      'orka',
      'hradi',
      'oxun-afoxun',
    ]);
    expect(labsFor('/efnafraedi/3-ar/lab-reports/').map((lab) => lab.id)).toEqual([
      'jafnvaegi',
      'hlutleysing-syru',
      'titrun-ediksyru',
    ]);
    // A year with no lab yet, and an address that names no year, list them all.
    expect(labsFor('/efnafraedi/1-ar/lab-reports/')).toEqual(LABS);
    expect(labsFor('/lab-reports')).toEqual(LABS);
  });

  it('opens on the three hand-ins, under the name the year hubs give the page', () => {
    render(<ReportsPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Tilraunaskýrslur' })).toBeDefined();
    expect(screen.getAllByRole('radio', { name: /Drög að|Lokaskýrsla/ })).toHaveLength(3);
    expect(screen.getAllByRole('radio', { name: /EFNA3JL05/ })).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Til baka' }).getAttribute('href')).toBe(
      '/efnafraedi/3-ar/'
    );
  });

  it('leaves the lab to the student where the year has more than one', () => {
    vi.stubEnv('VITE_BASE_PATH', '/efnafraedi/2-ar/lab-reports/');
    render(<ReportsPage />);
    const labs = screen.getAllByRole('radio', { name: /EFNA2EH05/ }) as HTMLInputElement[];
    expect(labs).toHaveLength(3);
    expect(labs.some((lab) => lab.checked)).toBe(false);
  });

  it('asks for the earlier drafts with the final report only', () => {
    render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, /Drög að fræðikafla/, null);
    expect(screen.queryByLabelText(/ef þú vilt/)).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: /Lokaskýrsla/ }));
    expect(screen.getAllByLabelText(/ef þú vilt/)).toHaveLength(2);
  });

  it('shows the checklist of the chosen lab and hand-in', () => {
    render(<ReportsPage />);
    expect(screen.queryByText('Gátlisti: það sem farið er yfir')).toBeNull();
    choose(/Jafnvægi í efnahvörfum/, /Drög að niðurstöðukafla/, null);
    const list = screen.getByText('Gátlisti: það sem farið er yfir').closest('details')!;
    expect(
      within(list)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent)
    ).toEqual(['Niðurstöður']);
    const lab = LABS.find((entry) => entry.id === 'jafnvaegi')!;
    for (const item of lab.chapters.find((chapter) => chapter.id === 'nidurstodur')!.items) {
      expect(within(list).getByText(item.text)).toBeDefined();
    }
  });

  it('says what is missing, one thing at a time, and sends nothing', () => {
    render(<ReportsPage />);
    send();
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Veldu tilraunina.');
    expect(document.activeElement).toBe(alert);

    fireEvent.click(screen.getByRole('radio', { name: /Jafnvægi í efnahvörfum/ }));
    send();
    expect(screen.getByRole('alert').textContent).toBe('Veldu hverju þú ert að skila.');

    fireEvent.click(screen.getByRole('radio', { name: /Lokaskýrsla/ }));
    send();
    expect(screen.getByRole('alert').textContent).toBe('Veldu skrána með skýrslunni.');

    fireEvent.change(field('Skýrslan'), { target: { files: [report()] } });
    type('Höfundur', ' ');
    send();
    expect(screen.getByRole('alert').textContent).toBe('Skrifaðu nafn höfundar.');

    type('Höfundur', 'Sýna Dæmisdóttir');
    send();
    expect(screen.getByRole('alert').textContent).toBe(
      'Skrifaðu nöfn samstarfsfólks eða merktu við að það sé ekkert.'
    );
    expect(review).not.toHaveBeenCalled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, /Lokaskýrsla/);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('while a report is read', () => {
  it('words each stage', () => {
    expect(progressWords({ stage: 'sending' })).toBe('Sendi skýrsluna.');
    expect(progressWords({ stage: 'queued', ahead: 1 })).toBe('Í biðröð: 1 skýrsla á undan þinni.');
    expect(progressWords({ stage: 'queued', ahead: 3 })).toBe(
      'Í biðröð: 3 skýrslur á undan þinni.'
    );
    expect(progressWords({ stage: 'queued', ahead: 0 })).toBe('Í biðröð: röðin kemur að þér næst.');
    expect(progressWords({ stage: 'reading', pages: 6 })).toBe('Les skýrsluna, 6 bls.');
  });

  it('sends the chosen lab, hand-in and files, and shows where the review stands', async () => {
    const running = held();
    render(<ReportsPage />);
    choose(/Hlutleysing sýru/, /Lokaskýrsla/);
    const draft = new File(['x'], 'drög.pdf');
    fireEvent.change(screen.getByLabelText(/Drög að fræðikafla \(ef þú vilt\)/), {
      target: { files: [draft] },
    });
    send();

    const status = await screen.findByRole('status');
    expect(document.activeElement).toBe(status);
    expect(review.mock.calls[0][0]).toMatchObject({
      lab: 'hlutleysing-syru',
      handIn: 'lokaskyrsla',
      drafts: { 'drog-fraedikafla': draft },
    });
    expect(review.mock.calls[0][0].report.name).toBe('Anna Jónsdóttir skýrsla.docx');

    running.report({ stage: 'queued', ahead: 2 });
    expect(status.textContent).toContain('Í biðröð: 2 skýrslur á undan þinni.');
    running.report({ stage: 'reading', pages: 5 });
    expect(status.textContent).toContain('Les skýrsluna, 5 bls.');
    // The form is out of sight but not gone, so the files stay chosen.
    expect(screen.getByLabelText('Skýrslan').closest('[hidden]')).not.toBeNull();

    await running.finish(answer('hlutleysing-syru', 'lokaskyrsla', 'student'));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('sends no draft with a draft: a draft chosen earlier stays behind', async () => {
    held();
    render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, /Lokaskýrsla/);
    fireEvent.change(screen.getByLabelText(/Drög að fræðikafla \(ef þú vilt\)/), {
      target: { files: [new File(['x'], 'drög.pdf')] },
    });
    fireEvent.click(screen.getByRole('radio', { name: /Drög að niðurstöðukafla/ }));
    send();
    await screen.findByRole('status');
    expect(review.mock.calls[0][0].drafts).toBeUndefined();
  });

  it('can be called off, and comes back to the form with nothing said', async () => {
    const running = held();
    render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, /Lokaskýrsla/);
    send();
    fireEvent.click(await screen.findByRole('button', { name: 'Hætta við' }));

    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(running.aborted()).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    expect(savedReviews('anna')).toEqual([]);
  });

  it("shows the server's sentence when it refuses, with the choices kept", async () => {
    const running = held();
    render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, /Lokaskýrsla/);
    send();
    await screen.findByRole('status');
    await running.fail(
      new ReviewError('Þú hefur náð hámarki dagsins. Reyndu aftur á morgun.', 429)
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Þú hefur náð hámarki dagsins. Reyndu aftur á morgun.');
    expect(document.activeElement).toBe(alert);
    expect((screen.getByRole('radio', { name: /Lokaskýrsla/ }) as HTMLInputElement).checked).toBe(
      true
    );
    // The same file goes again without being chosen again.
    send();
    await screen.findByRole('status');
    expect(review).toHaveBeenCalledTimes(2);
    expect(review.mock.calls[1][0].report.name).toBe('Anna Jónsdóttir skýrsla.docx');
  });
});

describe('the names to hide', () => {
  const NAMES = { author: 'Sýna Dæmisdóttir', partners: ['Prófa Reynisdóttir', 'Máti Mælisson'] };
  const check: Check = {
    found: [
      { kind: 'name', text: 'Kai Chen', around: 'Ég vann með Kai Chen í tilrauninni' },
      { kind: 'name', text: 'Berg', around: 'Aðferð Berg er lýst' },
    ],
    absent: ['Máti Mælisson'],
  };
  const stopped = () => new ReviewError('Skoðaðu atriðin.', 422, { check });

  function fill() {
    choose(/Jafnvægi í efnahvörfum/, /Lokaskýrsla/);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ekkert samstarfsfólk' }));
    type('Höfundur', NAMES.author);
    type('Samstarfsfólk', NAMES.partners.join(', '));
  }

  it('has the name on the account filled in for the author, to be changed', () => {
    render(<ReportsPage />);
    expect(field('Höfundur').value).toBe('Anna');
    expect(field('Samstarfsfólk').value).toBe('');
  });

  it('go with the report', async () => {
    held();
    render(<ReportsPage />);
    fill();
    send();
    await screen.findByRole('status');
    expect(review.mock.calls[0][0].names).toEqual({ ...NAMES, hide: [], fine: [], absent: [] });
  });

  it('are none beside the author’s for somebody who worked alone, whatever was typed', async () => {
    held();
    render(<ReportsPage />);
    fill();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ekkert samstarfsfólk' }));
    expect(field('Samstarfsfólk').disabled).toBe(true);
    send();
    await screen.findByRole('status');
    expect(review.mock.calls[0][0].names.partners).toEqual([]);
  });

  it('ask about what the server noticed, hide it unless told otherwise, and send again', async () => {
    review.mockRejectedValueOnce(stopped());
    const { container } = render(<ReportsPage />);
    fill();
    send();

    const heading = await screen.findByRole('heading', { level: 2, name: 'Skoðaðu þetta fyrst' });
    expect(document.activeElement).toBe(heading);
    expect(await axe(container)).toHaveNoViolations();
    const chen = screen.getByRole('group', { name: 'Nafn: Kai Chen' });
    expect(chen.textContent).toContain('Ég vann með Kai Chen í tilrauninni');
    const berg = screen.getByRole('group', { name: 'Nafn: Berg' });
    for (const one of [chen, berg]) {
      expect((within(one).getByRole('radio', { name: 'Fela' }) as HTMLInputElement).checked).toBe(
        true
      );
    }
    expect(screen.getByText('Máti Mælisson', { selector: 'li' })).toBeDefined();

    held();
    fireEvent.click(within(berg).getByRole('radio', { name: 'Má standa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Halda áfram' }));
    await screen.findByRole('status');
    expect(review).toHaveBeenCalledTimes(2);
    expect(review.mock.calls[1][0]).toMatchObject({
      lab: 'jafnvaegi',
      handIn: 'lokaskyrsla',
      names: { ...NAMES, hide: ['Kai Chen'], fine: ['Berg'], absent: ['Máti Mælisson'] },
    });
    expect(review.mock.calls[1][0].report).toBe(review.mock.calls[0][0].report);
  });

  it('can be put right from there, with everything else still chosen', async () => {
    review.mockRejectedValueOnce(stopped());
    render(<ReportsPage />);
    fill();
    send();
    fireEvent.click(await screen.findByRole('button', { name: 'Breyta nöfnunum' }));
    expect(field('Samstarfsfólk').value).toBe('Prófa Reynisdóttir, Máti Mælisson');
    expect(screen.queryByRole('alert')).toBeNull();

    held();
    type('Samstarfsfólk', 'Prófa Reynisdóttir, Mætti Mælisson');
    send();
    await screen.findByRole('status');
    // What was asked about is asked again: the answers were about another try.
    expect(review.mock.calls[1][0].names).toEqual({
      author: NAMES.author,
      partners: ['Prófa Reynisdóttir', 'Mætti Mælisson'],
      hide: [],
      fine: [],
      absent: [],
    });
  });

  it('are never kept in the browser', async () => {
    review.mockResolvedValue(answer('jafnvaegi', 'lokaskyrsla', 'student'));
    render(<ReportsPage />);
    fill();
    send();
    await screen.findByRole('heading', { level: 2, name: /Jafnvægi í efnahvörfum ·/ });
    expect(JSON.stringify({ ...localStorage })).not.toMatch(/Sýna|Prófa|Máti/);
  });

  it('are emptied for a teacher’s next report, and a student’s own are not', async () => {
    for (const [view, author] of [
      ['student', NAMES.author],
      ['teacher', ''],
    ] as const) {
      review.mockResolvedValue(answer('jafnvaegi', 'lokaskyrsla', view));
      render(<ReportsPage />);
      fill();
      send();
      fireEvent.click(await screen.findByRole('button', { name: 'Fara yfir aðra skýrslu' }));
      expect(field('Höfundur').value).toBe(author);
      cleanup();
    }
  });
});

describe("a student's review", () => {
  async function reviewed(handIn = 'lokaskyrsla') {
    review.mockResolvedValue(answer('jafnvaegi', handIn, 'student'));
    const view = render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, new RegExp(HAND_INS.find((x) => x.id === handIn)!.title));
    send();
    const heading = await screen.findByRole('heading', {
      level: 2,
      name: /Jafnvægi í efnahvörfum ·/,
    });
    return { ...view, heading };
  }

  it('opens on its heading and says it is no grade', async () => {
    const { heading } = await reviewed();
    expect(heading.textContent).toBe('Jafnvægi í efnahvörfum · Lokaskýrsla');
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText(NOT_GRADE)).toBeDefined();
  });

  it('shows every criterion under its chapter, with a verdict in words and the passage', async () => {
    await reviewed();
    const lab = LABS.find((entry) => entry.id === 'jafnvaegi')!;
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(
      lab.chapters.map((chapter) => chapter.title)
    );
    const all = lab.chapters.flatMap((chapter) => chapter.items);
    for (const item of all) expect(screen.getAllByText(item.text).length).toBeGreaterThan(0);

    const marks = (word: string) =>
      screen.getAllByText(word, { selector: 'li li span, li > div > span' });
    const judged = all.filter((item) => item.judgedBy === 'tool').length;
    expect(marks('Kennari metur')).toHaveLength(all.length - judged);
    expect(
      marks('Komið').length +
        marks('Að hluta').length +
        marks('Vantar').length +
        marks('Ekki metið').length
    ).toBe(judged);
    expect(screen.getAllByText('Úr skýrslunni þinni:')).toHaveLength(
      screen.getAllByText(QUOTE).length
    );
  });

  it('can show only what is left to look at', async () => {
    await reviewed('drog-fraedikafla');
    const before = screen.getAllByText(/^(Komið|Að hluta|Vantar|Ekki metið)$/).length;
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Sýna aðeins það sem þarf að skoða betur' })
    );
    const after = screen.getAllByText(/^(Komið|Að hluta|Vantar|Ekki metið)$/);
    expect(after.length).toBeLessThan(before);
    // The summary still counts what is met; no criterion below it says so.
    expect(after.filter((mark) => mark.textContent === 'Komið')).toHaveLength(1);
  });

  it('shows no level, point or reference, whatever the answer carried', async () => {
    const leaked = answer('jafnvaegi', 'lokaskyrsla', 'teacher');
    review.mockResolvedValue({ ...leaked, view: 'student' });
    const { container } = render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, /Lokaskýrsla/);
    send();
    await screen.findByRole('heading', { level: 2, name: /Jafnvægi í efnahvörfum ·/ });

    expect(container.textContent).not.toMatch(/stig\b|Tillaga|Viðmið kennara|0,0194|Töluvert/);
    expect(container.textContent).not.toContain(WITHHELD);
    const kept = JSON.stringify(savedReviews('anna'));
    expect(kept).not.toMatch(/"rows"|"reference"|"teacher":|feedbackOnly|0,0194/);
  });

  it('is kept in this browser for this account, and opens again from the list', async () => {
    await reviewed('drog-fraedikafla');
    expect(savedReviews('anna')).toHaveLength(1);
    expect(savedReviews('bjorn')).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Fara yfir aðra skýrslu' }));
    expect((screen.getByLabelText('Skýrslan') as HTMLInputElement).files).toHaveLength(0);
    const earlier = screen.getByRole('region', { name: 'Fyrri yfirferðir' });
    fireEvent.click(within(earlier).getByRole('button', { name: /^Opna/ }));

    const heading = screen.getByRole('heading', { level: 2, name: /Drög að fræðikafla/ });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText(/^Yfirferð frá /)).toBeDefined();
    expect(screen.getAllByText(QUOTE).length).toBeGreaterThan(0);
  });

  it('is deleted only after a second press', async () => {
    await reviewed('drog-fraedikafla');
    fireEvent.click(screen.getByRole('button', { name: 'Fara yfir aðra skýrslu' }));
    fireEvent.click(screen.getByRole('button', { name: /^Eyða/ }));
    expect(savedReviews('anna')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Já, eyða' }));
    expect(savedReviews('anna')).toEqual([]);
    expect(screen.queryByRole('region', { name: 'Fyrri yfirferðir' })).toBeNull();
  });

  it('has no accessibility violations', async () => {
    const { container } = await reviewed();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("a teacher's review", () => {
  async function reviewed() {
    review.mockResolvedValue(answer('jafnvaegi', 'drog-fraedikafla', 'teacher'));
    const view = render(<ReportsPage />);
    choose(/Jafnvægi í efnahvörfum/, /Drög að fræðikafla/);
    send();
    await screen.findByRole('heading', { level: 2, name: /Jafnvægi í efnahvörfum ·/ });
    return view;
  }

  it('suggests a level for each row, says how the criteria fell, and leaves the level to the teacher', async () => {
    await reviewed();
    const panel = screen.getByRole('region', { name: 'Tillaga að fyrirgjöf' });
    const row = within(panel).getByRole('row', { name: /Skila fræðikafla/ });
    expect(row.textContent).toContain(
      'Töluvert (10 stig). Allt að Fullnægjandi (15 stig) ef atriðin sem ekki tókst að meta standast.'
    );
    expect(row.textContent).toContain('Af 4: Komið: 2 · Að hluta: 1 · Ekki metið: 1');
    expect(panel.textContent).toContain('Þú ákveður þrepið.');
    expect(screen.getByRole('region', { name: 'Viðmið kennara' }).textContent).toContain(
      '0,0194 g'
    );
  });

  it('shows what was held back from the student, and why a criterion went unmarked', async () => {
    await reviewed();
    expect(screen.getAllByText(WITHHELD).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText('Tólið mat þetta „Komið“ með tilvitnun sem fannst ekki í skýrslunni:')
        .length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('Úr skýrslunni:').length).toBeGreaterThan(0);
    expect(screen.queryByText('Úr skýrslunni þinni:')).toBeNull();
  });

  it('is never kept in the browser', async () => {
    await reviewed();
    expect(savedReviews('anna')).toEqual([]);
    expect(Object.keys(localStorage)).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Fara yfir aðra skýrslu' }));
    expect(screen.queryByRole('region', { name: 'Fyrri yfirferðir' })).toBeNull();
  });

  it('can show what the student would see instead', async () => {
    const { container } = await reviewed();
    const toggle = screen.getByRole('button', { name: 'Sýna það sem nemandi sér' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('region', { name: 'Tillaga að fyrirgjöf' })).toBeNull();
    expect(container.textContent).not.toContain(WITHHELD);
    expect(container.textContent).not.toContain('0,0194');
    expect(screen.getAllByText('Úr skýrslunni þinni:').length).toBeGreaterThan(0);
  });

  it('has no accessibility violations', async () => {
    const { container } = await reviewed();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('results from the tool before its rewrite', () => {
  it("lists a student's and shows its sentences without the points", () => {
    localStorage.setItem(
      'grading_session:gamalt',
      JSON.stringify({
        id: 'gamalt',
        mode: 'student',
        experiment: 'jafnvaegi',
        timestamp: '2026-10-01T10:00:00.000Z',
        results: [
          {
            filename: 'Anna.docx',
            heildareinkunn: '41/50',
            sections: {
              fraedi: { present: true, points: 9, improvements: ['Útskýra regluna betur.'] },
            },
          },
        ],
      })
    );
    const { container } = render(<ReportsPage />);
    const earlier = screen.getByRole('region', { name: 'Fyrri yfirferðir' });
    fireEvent.click(within(earlier).getByRole('button', { name: /^Opna/ }));

    expect(
      screen.getByRole('heading', { level: 2, name: 'Jafnvægi í efnahvörfum · eldri endurgjöf' })
    ).toBeDefined();
    expect(screen.getByText('Útskýra regluna betur.')).toBeDefined();
    expect(container.textContent).not.toMatch(/41|50|Anna\.docx/);
  });
});
