import { useCallback, useEffect, useId, useRef, useState, type Ref } from 'react';

import { ArrowLeft, FileText, LoaderCircle, TriangleAlert } from 'lucide-react';

import { Breadcrumbs } from '@kvenno/shared/components/Breadcrumbs';
import { Header } from '@kvenno/shared/components/Header';

import { AuthButton } from '../components/AuthButton';
import { HAND_INS, LABS, type HandIn, type Lab } from '../data/labs';
import {
  ACCEPTED,
  MESSAGES,
  ReviewError,
  problemWith,
  review,
  type Review,
} from '../review/assess';
import {
  deleteOldReview,
  deleteReview,
  oldReviews,
  saveReview,
  savedReviews,
  type OldReview,
  type SavedReview,
} from '../review/history';
import { answered, partnersIn, type Check, type Names } from '../review/names';
import { Checklist, chaptersOf } from '../review/parts/Checklist';
import { History, oldTitle } from '../review/parts/History';
import { NamesCheck } from '../review/parts/NamesCheck';
import { NamesFields, type TypedNames } from '../review/parts/NamesFields';
import { Result } from '../review/parts/Result';
import { TeacherPanel } from '../review/parts/TeacherPanel';
import { CARD, FOCUS, PRIMARY, SECONDARY } from '../review/styles';
import { asStudentSees, type Progress } from '../review/types';
import { useOwnName, useOwner } from '../review/useOwner';
import { counted, when } from '../review/words';
import { PAGE_TITLE, getBreadcrumbsForPath } from '../utils/breadcrumbs';

/** The hand-in that is the whole report, with which the earlier drafts may be sent along. */
const FINAL = HAND_INS[HAND_INS.length - 1];
const EARLIER = HAND_INS.slice(0, -1);

type Step =
  | { at: 'choose' }
  | { at: 'busy'; progress: Progress }
  | { at: 'check'; check: Check; names: Names }
  | { at: 'result'; review: Review }
  | { at: 'saved'; saved: SavedReview }
  | { at: 'old'; old: OldReview };

export const NOT_GRADE = 'Þetta er ábending, ekki einkunn. Kennarinn metur skýrsluna.';

/** The labs of the year this build is for; every lab where the address names no year. */
export function labsFor(basePath: string): Lab[] {
  const year = Number(basePath.match(/\/(\d)-ar\//)?.[1]);
  const ofYear = LABS.filter((lab) => lab.year === year);
  return ofYear.length > 0 ? ofYear : LABS;
}

/** What a hand-in holds, under its name on its card. */
function holds(lab: Lab | undefined, handIn: HandIn): string {
  if (handIn.id === FINAL.id) return 'Öll skýrslan, kafla fyrir kafla.';
  const chapters = chaptersOf(lab ?? LABS[0], handIn).map((chapter) => chapter.title);
  return `Kaflinn ${chapters.join(', ')}.`;
}

/** Where a review stands, in a sentence. */
export function progressWords(progress: Progress): string {
  if (progress.stage === 'sending') return 'Sendi skýrsluna.';
  if (progress.stage === 'reading') return `Les skýrsluna, ${progress.pages} bls.`;
  return progress.ahead > 0
    ? `Í biðröð: ${counted(progress.ahead, 'skýrsla', 'skýrslur')} á undan þinni.`
    : 'Í biðröð: röðin kemur að þér næst.';
}

function Choices<T extends { id: string }>({
  legend,
  name,
  options,
  chosen,
  onChoose,
  title,
  detail,
}: {
  legend: string;
  name: string;
  options: T[];
  chosen: string | undefined;
  onChoose: (id: string) => void;
  title: (option: T) => string;
  detail: (option: T) => string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-heading text-lg font-bold text-warm-900">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {options.map((option) => (
          <label
            key={option.id}
            className="cursor-pointer rounded-lg border-2 border-warm-200 p-3 transition hover:border-kvenno-orange has-checked:border-kvenno-orange-700 has-checked:bg-kvenno-orange-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-kvenno-orange-700"
          >
            <span className="flex items-start gap-2">
              <input
                type="radio"
                name={name}
                value={option.id}
                className="mt-1 h-4 w-4 shrink-0 accent-kvenno-orange"
                checked={chosen === option.id}
                onChange={() => onChoose(option.id)}
              />
              <span>
                <span className="block font-semibold text-warm-900">{title(option)}</span>
                <span className="block text-sm text-warm-600">{detail(option)}</span>
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FileField({
  label,
  hint,
  onChoose,
}: {
  label: string;
  hint: string;
  onChoose: (file: File | undefined) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-semibold text-warm-900">
        {label}
      </label>
      <p id={`${id}-hint`} className="text-sm text-warm-600">
        {hint}
      </p>
      <input
        id={id}
        type="file"
        accept={ACCEPTED.join(',')}
        aria-describedby={`${id}-hint`}
        className={`mt-1 block w-full cursor-pointer rounded-lg border-2 border-dashed border-warm-300 p-3 text-warm-800 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-warm-100 file:px-3 file:py-1.5 file:font-medium file:text-warm-800 hover:border-kvenno-orange ${FOCUS}`}
        onChange={(event) => onChoose(event.target.files?.[0])}
      />
    </div>
  );
}

/** The heading a new stage of the page opens with, which takes focus when the stage does. */
function StageHeading({ title, ref }: { title: string; ref: Ref<HTMLHeadingElement> }) {
  return (
    <h2
      ref={ref}
      tabIndex={-1}
      className="font-heading text-2xl font-bold text-warm-900 focus:outline-none"
    >
      {title}
    </h2>
  );
}

/** The one page of the tool: choose a lab and a hand-in, send the file, read the review. */
export function ReportsPage() {
  const basePath = import.meta.env.VITE_BASE_PATH || '/lab-reports';
  const yearMatch = basePath.match(/\/(\d)-ar\//);
  const backPath = yearMatch ? `/efnafraedi/${yearMatch[1]}-ar/` : '/';
  const labs = labsFor(basePath);
  const owner = useOwner();
  const ownName = useOwnName();

  const [step, setStep] = useState<Step>({ at: 'choose' });
  const [labId, setLabId] = useState(labs.length === 1 ? labs[0].id : undefined);
  const [handInId, setHandInId] = useState<string>();
  const [report, setReport] = useState<File>();
  const [drafts, setDrafts] = useState<Record<string, File | undefined>>({});
  const [problem, setProblem] = useState<string>();
  const [typed, setTyped] = useState<TypedNames>({ author: ownName, partners: '', alone: false });
  /** Counts up to empty the file fields and to read the saved reviews again. */
  const [round, setRound] = useState(0);
  const [asStudent, setAsStudent] = useState(false);

  const lab = labs.find((entry) => entry.id === labId);
  const handIn = HAND_INS.find((entry) => entry.id === handInId);
  const isFinal = handIn?.id === FINAL.id;

  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  // A new stage of the page takes focus, so a keyboard or screen-reader user lands on it and
  // not on the body, where the button that was pressed has gone.
  const title = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLElement | null>(null);
  const takeFocus = useCallback((node: HTMLElement | null) => {
    stage.current = node;
  }, []);
  const shown = useRef({ at: step.at, problem });
  useEffect(() => {
    if (shown.current.at === step.at && shown.current.problem === problem) return;
    shown.current = { at: step.at, problem };
    (stage.current ?? title.current)?.focus();
  }, [step.at, problem]);

  /** The form as it stands, sent with the names typed in it. */
  const start = () => {
    const files = [report, ...(isFinal ? Object.values(drafts) : [])].filter(
      (file): file is File => file !== undefined
    );
    if (!lab || !handIn || !report) {
      setProblem(
        !lab
          ? 'Veldu tilraunina.'
          : !handIn
            ? 'Veldu hverju þú ert að skila.'
            : 'Veldu skrána með skýrslunni.'
      );
      return;
    }
    const wrong = problemWith(files);
    if (wrong) {
      setProblem(wrong);
      return;
    }
    const author = typed.author.trim();
    const partners = typed.alone ? [] : partnersIn(typed.partners);
    if (!author || (partners.length === 0 && !typed.alone)) {
      setProblem(
        !author
          ? 'Skrifaðu nafn höfundar.'
          : 'Skrifaðu nöfn samstarfsfólks eða merktu við að það sé ekkert.'
      );
      return;
    }
    void send({ author, partners, hide: [], fine: [], absent: [] });
  };

  const send = async (names: Names) => {
    if (!lab || !handIn || !report) return;
    setProblem(undefined);
    const controller = new AbortController();
    running.current = controller;
    setStep({ at: 'busy', progress: { stage: 'sending' } });
    try {
      const sent = await review(
        { lab: lab.id, handIn: handIn.id, report, names, drafts: isFinal ? drafts : undefined },
        (progress) => setStep({ at: 'busy', progress }),
        controller.signal
      );
      // The server sends a student no level, point or reference. Should one come all the same, it
      // is neither shown nor kept.
      const answer: Review =
        sent.view === 'student' ? { ...sent, assessment: asStudentSees(sent.assessment) } : sent;
      // Only a student's answer is kept: a teacher's is about somebody else's report.
      if (answer.view === 'student') saveReview(owner, answer.assessment);
      setAsStudent(false);
      setStep({ at: 'result', review: answer });
    } catch (error) {
      if (error instanceof ReviewError && error.check && !controller.signal.aborted) {
        setStep({ at: 'check', check: error.check, names });
        return;
      }
      if (!controller.signal.aborted) {
        setProblem(error instanceof ReviewError ? error.message : MESSAGES.unexpected);
      }
      setStep({ at: 'choose' });
    } finally {
      running.current = null;
    }
  };

  const startOver = () => {
    setReport(undefined);
    setDrafts({});
    setProblem(undefined);
    // A teacher's next report is by somebody else; a student's is their own again.
    if (step.at === 'result' && step.review.view === 'teacher') {
      setTyped({ author: '', partners: '', alone: false });
    }
    setRound((count) => count + 1);
    setStep({ at: 'choose' });
  };

  const forget = (remove: () => void) => {
    remove();
    setRound((count) => count + 1);
  };

  const another = (
    <button type="button" className={SECONDARY} onClick={startOver}>
      Fara yfir aðra skýrslu
    </button>
  );
  const oldDate = step.at === 'old' ? when(step.old.savedAt) : '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-warm-50 to-warm-100">
      <Header activeTrack="efnafraedi" authSlot={<AuthButton />} />

      <main className="mx-auto max-w-4xl p-4 sm:p-6">
        <Breadcrumbs items={getBreadcrumbsForPath(basePath)} />

        <a
          href={backPath}
          className="mb-6 inline-flex items-center gap-2 text-warm-700 transition hover:text-kvenno-orange-700"
        >
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="font-medium">Til baka</span>
        </a>

        <h1
          ref={title}
          tabIndex={-1}
          className="mb-2 font-heading text-3xl font-bold text-warm-900 focus:outline-none sm:text-4xl"
        >
          {PAGE_TITLE}
        </h1>

        {/* Kept on the page while a report is read, so the chosen files stay chosen if it fails. */}
        <div hidden={step.at !== 'choose'}>
          <p className="mb-6 text-lg text-warm-700">
            Sendu inn drög eða lokaskýrslu og sjáðu hvað er komið og hvað vantar, atriði fyrir
            atriði. Þetta er ábending, ekki einkunn.
          </p>

          <form
            className={`${CARD} space-y-6`}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              start();
            }}
          >
            {problem && (
              <div
                ref={takeFocus}
                role="alert"
                tabIndex={-1}
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800"
              >
                <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p>{problem}</p>
              </div>
            )}

            <Choices
              legend="1. Tilraun"
              name="tilraun"
              options={labs}
              chosen={labId}
              onChoose={setLabId}
              title={(option) => option.title}
              detail={(option) => `${option.course}, tilraun ${option.number}`}
            />

            <Choices
              legend="2. Hverju ertu að skila?"
              name="skil"
              options={HAND_INS}
              chosen={handInId}
              onChoose={setHandInId}
              title={(option) => option.title}
              detail={(option) => holds(lab, option)}
            />

            <fieldset className="space-y-4" key={round}>
              <legend className="font-heading text-lg font-bold text-warm-900">3. Skrá</legend>
              <FileField
                label="Skýrslan"
                hint="Word-skjal (.docx), OpenDocument-skjal (.odt) eða PDF, mest 10 MB og 40 blaðsíður. Skjal úr Pages þarf fyrst að flytja út sem Word eða PDF."
                onChoose={setReport}
              />
              {isFinal &&
                EARLIER.map((earlier) => (
                  <FileField
                    key={earlier.id}
                    label={`${earlier.title} (ef þú vilt)`}
                    hint="Með drögunum sést hvað hefur breyst frá þeim."
                    onChoose={(file) => setDrafts((all) => ({ ...all, [earlier.id]: file }))}
                  />
                ))}
              <p className="text-sm text-warm-600">
                Taktu myndir af undirskrift og handskrift út úr eintakinu sem þú sendir hingað. Nöfn
                á myndum finnast ekki.
              </p>
            </fieldset>

            <NamesFields typed={typed} onChange={setTyped} />

            <div className="space-y-3">
              <button type="submit" className={PRIMARY}>
                <FileText size={20} aria-hidden="true" />
                Fara yfir skýrsluna
              </button>
              <p className="text-sm text-warm-600">
                Gervigreind (Claude) les skýrsluna án nafnanna. Vefurinn geymir hana ekki og
                yfirferðin er aðeins vistuð í þessum vafra. Anthropic, fyrirtækið á bak við Claude,
                eyðir því sem það fær að jafnaði innan 30 daga.
              </p>
            </div>

            {lab && handIn && (
              <details className="rounded-lg border border-warm-200 p-4">
                <summary className="cursor-pointer font-semibold text-warm-900">
                  Gátlisti: það sem farið er yfir
                </summary>
                <div className="mt-4">
                  <Checklist lab={lab} handIn={handIn} />
                </div>
              </details>
            )}
          </form>

          <History
            key={round}
            reviews={savedReviews(owner)}
            old={oldReviews()}
            onOpen={(saved) => setStep({ at: 'saved', saved })}
            onOpenOld={(old) => setStep({ at: 'old', old })}
            onDelete={(saved) => forget(() => deleteReview(saved.id))}
            onDeleteOld={(old) => forget(() => deleteOldReview(old.id))}
          />
        </div>

        {step.at === 'busy' && (
          <div
            ref={takeFocus}
            role="status"
            tabIndex={-1}
            className={`${CARD} mt-6 flex flex-col items-center gap-4 text-center focus:outline-none`}
          >
            <LoaderCircle
              size={40}
              className="animate-spin text-kvenno-orange motion-reduce:animate-none"
              aria-hidden="true"
            />
            <p className="text-xl font-semibold text-warm-900">{progressWords(step.progress)}</p>
            <p className="text-warm-600">
              Þetta getur tekið nokkrar mínútur. Hafðu síðuna opna á meðan.
            </p>
            <button type="button" className={SECONDARY} onClick={() => running.current?.abort()}>
              Hætta við
            </button>
          </div>
        )}

        {step.at === 'check' && (
          <div className={`${CARD} mt-6`}>
            <NamesCheck
              check={step.check}
              heading={<StageHeading ref={takeFocus} title="Skoðaðu þetta fyrst" />}
              onGoOn={(answers) => void send(answered(step.names, step.check, answers))}
              onBack={() => setStep({ at: 'choose' })}
            />
          </div>
        )}

        {step.at === 'result' && (
          <div className={`${CARD} mt-6 space-y-5`}>
            <StageHeading
              ref={takeFocus}
              title={`${step.review.assessment.lab.title} · ${step.review.assessment.handIn.title}`}
            />

            {step.review.view === 'teacher' ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-warm-700">
                  Þú sérð yfirferðina sem kennari. Hún er ekki vistuð í vafranum.
                </p>
                <button
                  type="button"
                  className={SECONDARY}
                  aria-pressed={asStudent}
                  onClick={() => setAsStudent((on) => !on)}
                >
                  Sýna það sem nemandi sér
                </button>
              </div>
            ) : (
              <p className="text-warm-700">{NOT_GRADE}</p>
            )}

            {step.review.view === 'teacher' && !asStudent ? (
              <>
                <TeacherPanel assessment={step.review.assessment} />
                <Result assessment={step.review.assessment} reader="teacher" details />
              </>
            ) : (
              <Result assessment={asStudentSees(step.review.assessment)} reader="student" />
            )}

            {another}
          </div>
        )}

        {step.at === 'saved' && (
          <div className={`${CARD} mt-6 space-y-5`}>
            <StageHeading
              ref={takeFocus}
              title={`${step.saved.assessment.lab.title} · ${step.saved.assessment.handIn.title}`}
            />
            <p className="text-warm-700">
              Yfirferð frá {when(step.saved.savedAt)}. {NOT_GRADE}
            </p>
            <Result assessment={step.saved.assessment} reader="student" />
            {another}
          </div>
        )}

        {step.at === 'old' && (
          <div className={`${CARD} mt-6 space-y-5`}>
            <StageHeading ref={takeFocus} title={oldTitle(step.old)} />
            <p className="text-warm-700">
              Þessi endurgjöf er úr eldri útgáfu verkfærisins{oldDate && `, frá ${oldDate}`}. Stigin
              sem fylgdu henni eru ekki sýnd, því þau fylgdu ekki matsblaði skólans.
            </p>
            {step.old.parts.map((part, index) => (
              <section key={`${part.title}-${index}`} className="border-t border-warm-200 pt-4">
                <h3 className="font-heading text-xl font-bold text-warm-900">{part.title}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-warm-800">
                  {part.lines.map((line, at) => (
                    <li key={at}>{line}</li>
                  ))}
                </ul>
              </section>
            ))}
            {another}
          </div>
        )}
      </main>
    </div>
  );
}
