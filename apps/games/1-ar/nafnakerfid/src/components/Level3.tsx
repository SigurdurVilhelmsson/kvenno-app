import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import {
  FeedbackPanel,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  VerdictDetail,
  usePracticeRun,
} from '@shared/components';
import { focusTarget, useArmedAfter, useIsWide, useScreenTop } from '@shared/utils';

import { type Compound } from '../data/compounds';
import { type MorphemeKind } from '../data/naming';
import { builderSlip } from '../utils/builderSlips';
import { dropEarlyClicks } from '../utils/dropEarlyClicks';
import { distanceTable, editDistance } from '../utils/editDistance';
import { foldPrefixVowel } from '../utils/nameMatch';
import { generateParts, selectCompounds, type NamePart } from '../utils/nameParts';

/**
 * The student's name aligned against the right one, one entry per character.
 *
 * `ok: false` marks a character that is wrong or extra, and a `·` stands where
 * one is missing. This walks back through the edit-distance table rather than
 * comparing position by position: one missing letter used to shift everything
 * after it, so `Járn(II)nítrat` against `Járn(III)nítrat` marked `)nítrat` red
 * — letters the student had right — under a note saying red shows what differs.
 */
export function alignNames(userName: string, correctName: string): { ch: string; ok: boolean }[] {
  const a = userName.toLowerCase();
  const b = correctName.toLowerCase();
  const dp = distanceTable(a, b);
  const out: { ch: string; ok: boolean }[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      out.push({ ch: userName[i - 1], ok: true });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      out.push({ ch: userName[i - 1], ok: false });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      out.push({ ch: userName[i - 1], ok: false });
      i--;
    } else {
      out.push({ ch: '·', ok: false });
      j--;
    }
  }
  return out.reverse();
}

/** Render the student's attempt with mismatched characters highlighted. */
function renderDiff(userName: string, correctName: string): ReactNode {
  return alignNames(userName, correctName).map(({ ch, ok }, i) => (
    <span
      key={i}
      className={ok ? 'text-warm-700' : 'bg-red-100 text-red-700 font-bold rounded px-0.5'}
    >
      {ch}
    </span>
  ));
}

interface Level3Props {
  t: (key: string, fallback?: string) => string;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/**
 * One colour per kind of part, so the four naming ingredients stay visually
 * distinct — a Greek prefix is not the same kind of decision as a Roman numeral.
 * The legend under the tray names them.
 */
const KIND_STYLES: Record<MorphemeKind, string> = {
  prefix: 'bg-blue-100 text-blue-700 hover:bg-blue-200 focus-visible:ring-blue-400',
  root: 'bg-warm-100 text-warm-700 hover:bg-warm-200 focus-visible:ring-warm-400',
  ion: 'bg-purple-100 text-purple-700 hover:bg-purple-200 focus-visible:ring-purple-400',
  charge: 'bg-amber-100 text-amber-800 hover:bg-amber-200 focus-visible:ring-amber-400',
  acid: 'bg-rose-100 text-rose-800 hover:bg-rose-200 focus-visible:ring-rose-400',
  water: 'bg-sky-100 text-sky-800 hover:bg-sky-200 focus-visible:ring-sky-400',
};

/**
 * The polyatomic-ion caveat, which both ionic rules need: a variable-charge
 * metal is as likely to sit beside súlfat or nítrat as beside an -íð anion
 * (Kopar(II)súlfat, Járn(III)nítrat), and the rule shown after the answer has
 * to describe the name just built.
 */
const POLYATOMIC_CAVEAT =
  'Ef fjölatóma jón er til staðar (t.d. SO₄²⁻ = súlfat) heldur hún föstu nafni.';

/** Naming rule explanation for a compound, shown after it is answered. */
export function ruleFor(c: Compound): string {
  if (c.category === 'hýdrat')
    return `Hýdrat: nafn vatnsfría efnisins, og svo sérstakt orð úr grísku forskeyti og „hýdrat“. Forskeytið segir hve margar vatnssameindir fylgja hverri formúlueiningu (·5H₂O = pentahýdrat). ${POLYATOMIC_CAVEAT}`;
  if (c.category === 'sýra' && c.name.startsWith('Vetnis'))
    return 'Tvíundarsýra: vetnis- + nafn anjónarinnar + sýra. HCl leyst í vatni er vetnisklóríðsýra.';
  if (c.category === 'sýra')
    return 'Oxósýra: vetninu er sleppt og stofn anjónarinnar tekinn; -at verður -sýra og -ít verður -sýrlingur (súlfat → brennisteinssýra, súlfít → brennisteinssýrlingur).';
  if (c.category === 'málmar-breytilega-hleðsla')
    return `Breytileg hleðsla: Málmur(rómversk tala) + málmleysingi-íð. Rómverska talan segir hvaða hleðslu málmurinn hefur — þetta þarf þegar málmur getur haft fleiri en eina hleðslu (t.d. járn: +2 eða +3). ${POLYATOMIC_CAVEAT}`;
  if (c.type === 'molecular')
    return 'Sameindaefni: Grísk forskeyti + frumefni-íð. Forskeytin segja hversu mörg atóm eru af hverri tegund (dí=2, trí=3, tetra=4...). Mónó- er sleppt fyrir fyrra frumefnið.';
  return `Jónaefni: Málmur + málmleysingi-íð. Málmurinn heldur nafni sínu, málmleysinginn fær endinguna -íð (t.d. klór → klóríð). ${POLYATOMIC_CAVEAT}`;
}

/** The name the parts chosen spell, with its capital. */
function nameOf(parts: NamePart[]): string {
  const built = parts.map((p) => p.text).join('');
  return built.charAt(0).toUpperCase() + built.slice(1);
}

/**
 * Stig 3: ten formulas, each named by building the name from parts
 * (`docs/game-ux-standard.md`, the practice loop).
 *
 * A wrong first `Athuga` is told the first thing wrong with the name built
 * (`builderSlip`), never the name, and the parts stay where they are for
 * `Reyna aftur`. The name, the rule behind it and how close the attempt came
 * are printed once the answer is out: after a right name, or a second wrong one.
 */
export function Level3({ t, onComplete, onBack }: Level3Props) {
  const title = `${t('levels.level3.name', 'Stig 3')}: ${t('levels.level3.title', 'Byggja nöfn')}`;
  const [compounds, setCompounds] = useState(selectCompounds);
  const run = usePracticeRun(compounds.length);
  const { index, answered, done, total, correctCount } = run;
  const compound = compounds[index];

  // The parts dealt for this compound, in the order the tray shows them, and
  // the ones moved into the name. A part taken back returns to its own place.
  const [dealt, setDealt] = useState<NamePart[]>(() => generateParts(compounds[0]));
  const [selected, setSelected] = useState<NamePart[]>([]);
  const available = dealt.filter((part) => !selected.some((s) => s.id === part.id));
  const [retries, setRetries] = useState(0);
  const [rulesOpen, setRulesOpen] = useState(false);

  const buildRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  // A part moves between the tray and the name when it is pressed, so the
  // button pressed is gone and focus would fall to the page. It goes to the
  // part that took its place, or to the name when there is none.
  const refocus = useRef<{ box: 'tray' | 'build'; at: number } | null>(null);
  useLayoutEffect(() => {
    const want = refocus.current;
    refocus.current = null;
    if (!want) return;
    const box = want.box === 'tray' ? trayRef.current : buildRef.current;
    const buttons = box?.querySelectorAll<HTMLButtonElement>('button') ?? [];
    focusTarget(buttons[Math.min(want.at, buttons.length - 1)] ?? buildRef.current);
  }, [selected]);
  const wide = useIsWide();
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // A tap that lands on a fresh verdict is the second half of a double tap on
  // `Athuga`, and must not fold "Af hverju?" shut unread.
  const armed = useArmedAfter(400, run.armKey);

  const deal = (c: Compound) => {
    setSelected([]);
    setDealt(generateParts(c));
  };

  const selectPart = (part: NamePart) => {
    if (answered) return;
    refocus.current = { box: 'tray', at: available.indexOf(part) };
    setSelected((prev) => [...prev, part]);
  };

  const removePart = (part: NamePart) => {
    if (answered) return;
    refocus.current = { box: 'build', at: selected.indexOf(part) };
    setSelected((prev) => prev.filter((p) => p.id !== part.id));
  };

  // `Hreinsa` puts every part back in the tray as it was dealt.
  const clear = () => {
    refocus.current = { box: 'tray', at: 0 };
    setSelected([]);
  };

  const displayName = nameOf(selected);
  // The game prints `tetraoxíð`, but the textbook lets a student keep the
  // prefix vowel or drop it, and Stig 2 accepts both (decision 37).
  const isRight =
    foldPrefixVowel(displayName.toLowerCase()) === foldPrefixVowel(compound.name.toLowerCase());

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={title}
          correct={correctCount}
          total={total}
          onMenu={onBack}
          onAgain={() => {
            const next = selectCompounds();
            setCompounds(next);
            deal(next[0]);
            run.restart();
          }}
        />
      </div>
    );
  }

  // The name and its rule are out once the name was right or tried twice.
  const out = answered && (run.isRight || run.showAnswer);
  const explanation = run.isRight
    ? `${compound.name}. ${ruleFor(compound)}`
    : run.showAnswer
      ? `Rétt nafn: ${compound.name}. ${ruleFor(compound)}`
      : builderSlip(compound, selected);
  const near =
    answered &&
    run.showAnswer &&
    !run.isRight &&
    selected.length > 0 &&
    editDistance(displayName.toLowerCase(), compound.name.toLowerCase()) <= 3;

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
      <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />

        <div className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <PracticeFrame
            itemKey={String(index)}
            answered={answered}
            retries={retries}
            retryFocus={() => buildRef.current}
            prompt={
              <div className="text-center">
                <p className="text-sm font-bold text-warm-700">Hvað heitir efnið?</p>
                <p className="font-mono text-4xl font-bold text-warm-800 phone:text-3xl">
                  {compound.formula}
                </p>
                {/* What can be said before the name is built; the charge or ion
                    behind it comes with the answer (decision 38 (a)). */}
                {compound.observable && (
                  <p className="mt-1 text-xs text-warm-600">{compound.observable}</p>
                )}
              </div>
            }
            control={
              <div className="space-y-3 phone:space-y-2">
                <div>
                  <div className="mb-1 flex items-end justify-between gap-2">
                    <span id="nk-l3-build" className="text-xs text-warm-600">
                      {t('level3.ui.yourName', 'Þitt nafn:')}
                    </span>
                    {/* The game's own control: it empties the name being built. */}
                    <button
                      type="button"
                      onClick={clear}
                      disabled={answered || selected.length === 0}
                      className="rounded-lg bg-warm-200 px-3 py-1 text-xs font-bold text-warm-700 transition-colors hover:bg-warm-300 disabled:opacity-50 pointer-coarse:py-2"
                    >
                      {t('level3.ui.clear', 'Hreinsa')}
                    </button>
                  </div>
                  <div
                    ref={buildRef}
                    role="group"
                    aria-labelledby="nk-l3-build"
                    className={`flex min-h-14 flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-dashed p-3 phone:p-2 ${
                      answered
                        ? 'border-warm-300 bg-warm-50'
                        : 'border-kvenno-orange/40 bg-orange-50'
                    }`}
                  >
                    {selected.length === 0 ? (
                      <span className="text-sm text-warm-500">
                        {t('level3.ui.selectParts', 'Veldu parta hér að neðan...')}
                      </span>
                    ) : (
                      selected.map((part) => (
                        <button
                          type="button"
                          key={part.id}
                          onClick={() => removePart(part)}
                          disabled={answered}
                          aria-label={`Fjarlægja ${part.text.trim()}`}
                          className="min-h-[44px] rounded-lg bg-kvenno-orange px-4 py-2.5 text-sm font-medium text-white outline-none transition-colors hover:bg-kvenno-orange-600 focus-visible:ring-2 focus-visible:ring-kvenno-orange-600 focus-visible:ring-offset-1 disabled:opacity-70"
                        >
                          {part.text}
                          {!answered && (
                            <span aria-hidden="true" className="ml-1.5 text-orange-200">
                              x
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                  {/* A line break, if the built name needs one, goes between two
                      parts rather than at an arbitrary letter. */}
                  <p
                    className="mt-2 text-center text-lg font-bold text-warm-800 sm:text-xl phone:mt-1"
                    aria-live="polite"
                  >
                    {selected.length === 0
                      ? '???'
                      : selected.map((part, i) => (
                          <Fragment key={part.id}>
                            {i > 0 && <wbr />}
                            {i === 0
                              ? part.text.charAt(0).toUpperCase() + part.text.slice(1)
                              : part.text}
                          </Fragment>
                        ))}
                  </p>
                </div>

                {/* The tray. Once checked its parts are closed, and on a phone it
                    gives its place to the verdict and the buttons; "Reyna aftur"
                    brings it back. */}
                <div className={answered ? 'phone:hidden' : undefined}>
                  <div id="nk-l3-tray" className="mb-1 text-xs text-warm-600">
                    {t('level3.ui.availableParts', 'Tiltækir partar:')}
                  </div>
                  <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-warm-600 pointer-coarse:text-xs">
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-200" /> forskeyti
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-warm-200" /> frumefni
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-purple-200" />{' '}
                      fjölatóma jón
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-200" /> hleðsla
                    </span>
                  </div>
                  <div
                    ref={trayRef}
                    role="group"
                    aria-labelledby="nk-l3-tray"
                    className="flex flex-wrap gap-2"
                  >
                    {available.map((part) => (
                      <button
                        type="button"
                        key={part.id}
                        onClick={() => selectPart(part)}
                        disabled={answered}
                        className={`min-h-[44px] rounded-lg px-4 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${KIND_STYLES[part.kind]}`}
                      >
                        {part.text}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            }
            verdict={
              answered ? (
                <div className="space-y-2" onClickCapture={dropEarlyClicks(armed)}>
                  <FeedbackPanel
                    key={`${index}-${run.attempts}`}
                    feedback={{ isCorrect: run.isRight, explanation }}
                    config={{ showExplanation: true }}
                  />
                  {out && compound.why && <VerdictDetail>{compound.why}</VerdictDetail>}
                  {near && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
                      <p className="mb-1 font-semibold text-amber-800">Þú varst nálægt:</p>
                      <p className="font-mono text-base">
                        Þú skrifaðir: <span>{renderDiff(displayName, compound.name)}</span>
                      </p>
                      <p className="font-mono text-base">
                        Rétt: <span className="text-green-700">{compound.name}</span>
                      </p>
                      <p className="mt-2 text-xs text-amber-800">
                        Rautt sýnir stafina sem eru ólíkir í nöfnunum tveimur.
                      </p>
                    </div>
                  )}
                </div>
              ) : null
            }
            actions={
              <PracticeActions
                run={run}
                onCheck={() => run.check(isRight)}
                onRetry={() => {
                  run.retry();
                  setRetries((n) => n + 1);
                }}
                onNext={() => {
                  if (!run.isLast) deal(compounds[index + 1]);
                  run.next();
                }}
                canCheck={selected.length > 0}
              />
            }
          />
        </div>

        {/* The rules, kept under the buttons so the formula comes first. */}
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 text-sm phone:mt-3">
          <button
            type="button"
            onClick={() => setRulesOpen((prev) => !prev)}
            aria-expanded={rulesOpen}
            className="flex w-full items-center justify-between p-3 text-left"
          >
            <span className="font-bold text-blue-800">
              {t('level3.ui.namingRules', 'Nafnareglur')}
            </span>
            <span aria-hidden="true" className="text-blue-600">
              {rulesOpen ? '−' : '+'}
            </span>
          </button>
          {rulesOpen && (
            <ul className="space-y-1 px-3 pb-3 text-warm-700">
              <li>
                <strong>Jónaefni:</strong> Málmur + málmleysingi-íð (NaCl = Natríumklóríð)
              </li>
              <li>
                <strong>Sameindaefni:</strong> Forskeyti + frumefni-íð (CO₂ = Koldíoxíð)
              </li>
              <li>
                <strong>Breytileg hleðsla:</strong> Málmur(tala) + -íð (Fe₂O₃ = Járn(III)oxíð)
              </li>
              <li>
                {/* Stig 1 and 2 teach súlfat, nítrat, karbónat and hýdroxíð; the
                    pool also holds these four, which the line under the formula
                    used to name before the answer (decision 38 (a)). */}
                <strong>Fjölatóma jónir:</strong> halda föstu nafni (K₂SO₄ = Kalíumsúlfat). Einnig
                ammóníum (NH₄⁺), fosfat (PO₄³⁻), bíkarbónat (HCO₃⁻) og díkrómat (Cr₂O₇²⁻).
              </li>
              <li>
                <strong>Sýrur:</strong> tvíundarsýra = vetnis- + anjón + sýra (HCl(aq) =
                Vetnisklóríðsýra). Oxósýra: -at → -sýra, -ít → -sýrlingur (HNO₃ = Saltpéturssýra,
                HNO₂ = Saltpéturssýrlingur).
              </li>
              <li>
                <strong>Hýdröt:</strong> nafn efnisins + forskeyti og „hýdrat“ sem sér orð
                (CuSO₄·5H₂O = Kopar(II)súlfat pentahýdrat).
              </li>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
