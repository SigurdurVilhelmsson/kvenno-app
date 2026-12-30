import { useEffect, useRef } from 'react';

import {
  EquationText,
  FeedbackPanel,
  InfoBox,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type BulbLight,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsPhone, useIsWide, useScreenTop } from '@shared/utils';

import {
  CLASSES,
  KIND_NAMES,
  SOLUTES,
  classOf,
  equationKey,
  type ElectrolyteClass,
} from '../data/electrolytes';
import { BULB_LABEL, ConductivityCell } from './ElectrolyteViews';

/**
 * Rafkleyfi.
 *
 * A teaching page, then one practice loop (`docs/game-ux-standard.md`): choose
 * the class, `Athuga`, and a wrong first try is asked whether the class it
 * chose fits, never told the answer. A right second try counts; a second wrong
 * try prints the answer. Same shape as `1-ar/dimensional-analysis`'s Rafkleyfi,
 * the platform's precedent for prerequisite content inside an existing
 * three-level game — and it is a practice rather than a fourth part because Siggi ruled
 * on 2026-08-29 that there is no Level 4.
 *
 * **The bulb never lights before the class is known.** An unlit bulb is the
 * picture for "órafkleyft efni", so the apparatus is drawn with no verdict
 * until the answer is right or has been printed
 * (`ORPHANED_GAMES_ASSESSMENT.md:320`).
 */

interface Props {
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const TITLE = 'Rafkleyfi';
const QUESTION = 'Hvers konar efni er þetta í vatni?';
const ORDER: ElectrolyteClass[] = ['sterkur', 'veikur', 'orafkleyft'];

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function Level0Electrolytes({ onComplete, onBack }: Props) {
  const [teaching, setTeaching] = useKept('Level0Electrolytes.teaching', true);
  const [items, setItems] = useKept('Level0Electrolytes.items', () => shuffle(SOLUTES));
  const run = usePracticeRun(items.length, {
    question: (i) => `${items[i].formula}, ${items[i].name}`,
  });
  const { index, answered, done, correctCount, total } = run;
  const [choice, setChoice] = useKept<ElectrolyteClass | null>('Level0Electrolytes.choice', null);
  const [retries, setRetries] = useKept('Level0Electrolytes.retries', 0);
  const choicesRef = useRef<HTMLDivElement>(null);

  const wide = useIsWide();
  const phone = useIsPhone();
  // The teaching page, the practice and the result each replace the screen: it
  // opens at its heading.
  useScreenTop(teaching ? 'teach' : done ? 'done' : 'play', { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  if (teaching) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <p className="mb-6 text-warm-700 phone:mb-4">
            Tvö raftroð úr málmi standa ofan í glasi og eru tengd við rafhlöðu og peru. Hreint vatn
            leiðir varla nokkurn straum, svo það er slökkt á perunni. Ef efni er leyst upp í vatninu
            getur kviknað á henni, skært eða dauft. Það fer eftir því hvort efnið{' '}
            <em>klofnar í jónir</em> þegar það leysist.
          </p>

          <div className="mb-6 grid gap-4 sm:grid-cols-3 phone:mb-4 phone:gap-3">
            {ORDER.map((id) => (
              <div
                key={id}
                className="rounded-xl border-2 border-warm-200 bg-white p-4 text-center phone:p-3"
              >
                <Bulb state={CLASSES[id].bulb} />
                <h2 className="mt-3 font-bold text-warm-800">{CLASSES[id].name}</h2>
                <p className="mt-1 text-sm text-warm-600">{CLASSES[id].description}</p>
              </div>
            ))}
          </div>

          <InfoBox heading="Hvernig þekkirðu þau í sundur?" level={2} className="mb-4 phone:mb-3">
            <ul className="space-y-2">
              <li>
                <strong>Auðleyst jónaefni</strong> er byggt úr jónum. Vatnið dregur þær í sundur og
                lausnin fyllist af jónum. Það er sterkur rafkleyfi.
              </li>
              <li>
                <strong>Sterk sýra eða sterkur basi</strong> klofnar líka algjörlega og er sterkur
                rafkleyfi.
              </li>
              <li>
                <strong>Veik sýra eða veikur basi</strong> klofnar aðeins að hluta. Jónirnar eru
                fáar, svo efnið er veikur rafkleyfi.
              </li>
              <li>
                <strong>Önnur sameindaefni</strong>, til dæmis sykur, leysast upp án þess að mynda
                jónir. Þau eru órafkleyf efni.
              </li>
            </ul>
          </InfoBox>

          <InfoBox kind="watch" level={2}>
            <p>
              Að <strong>leysast upp</strong> og að <strong>klofna í jónir</strong> er ekki það
              sama. Sykur leysist mjög vel í vatni en sykurvatn leiðir samt engan straum, því
              sykursameindirnar dreifast heilar um vatnið.
            </p>
            <p className="mt-2">
              Hættulegt efni er ekki endilega sterkur rafkleyfi. Flússýra ætir gler en er samt veik
              sýra.
            </p>
          </InfoBox>
        </div>

        <button type="button" onClick={() => setTeaching(false)} className={ORANGE}>
          Byrja
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          if (run.restart().fresh) setItems(shuffle(SOLUTES));
          setChoice(null);
        }}
      >
        Nú veistu hvað verður um efnið þegar það leysist. Næst er spurt hversu mikið af því er í
        lausninni. Það er styrkur og um hann er næsti hluti, Styrkur lausnar.
      </ResultScreen>
    );
  }

  const item = items[index];
  const truth = classOf(item);
  const known = run.isRight || run.showAnswer;

  const check = () => {
    if (choice === null) return;
    run.check(choice === truth);
  };
  const retry = () => {
    setChoice(null);
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setChoice(null);
    run.next();
  };

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is the reason
  // under it. A first wrong try is asked about the class it chose, never told
  // the answer.
  const why = `${KIND_NAMES[item.kind]}. ${item.why}`;
  const explanation = run.isRight
    ? why
    : run.showAnswer
      ? `Rétt svar: ${CLASSES[truth].name}. ${why}`
      : choice
        ? `${CLASSES[choice].name}: ${CLASSES[choice].description} Á það við hér?`
        : '';

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => choicesRef.current}
          prompt={
            <div className="flex items-center gap-4 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:gap-3 phone:p-3">
              {/* No verdict before the class is known: an unlit bulb *is* the
                  answer for a non-electrolyte, so it cannot be on screen yet. */}
              <div className="shrink-0">
                <Bulb small state={known ? CLASSES[truth].bulb : 'unknown'} />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-2xl text-warm-900 sm:text-3xl">{item.formula}</p>
                <p className="text-lg font-semibold text-warm-800 phone:text-base">{item.name}</p>
                {/* The observable never names the class — that split is the fix
                    for the old game's leak, where all fifteen descriptions gave
                    it away. */}
                <p className="mt-1 text-sm text-warm-600">{item.observable}</p>
              </div>
            </div>
          }
          control={
            <>
              <p className="mb-2 font-semibold text-warm-800">{QUESTION}</p>
              <OptionList
                groupRef={choicesRef}
                label={QUESTION}
                // Once the verdict shows, a phone keeps only the class that was picked.
                options={ORDER.filter((id) => !(phone && answered) || id === choice).map((id) => ({
                  id,
                  label: CLASSES[id].name,
                }))}
                selected={choice}
                onSelect={(id) => setChoice(id as ElectrolyteClass)}
                disabled={answered}
              />
            </>
          }
          verdict={
            answered ? (
              <div className="space-y-2">
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{ isCorrect: run.isRight, explanation }}
                  config={{ showExplanation: true }}
                />
                {known && (
                  <div className="rounded-lg border border-warm-200 bg-warm-50 p-2 text-sm text-warm-800">
                    {item.dissociation ? (
                      <>
                        <p className="font-mono">
                          <EquationText equation={item.dissociation} />
                        </p>
                        <p className="mt-1 text-xs text-warm-600">
                          {equationKey(item.dissociation)}
                        </p>
                      </>
                    ) : (
                      <p>Engin klofnunarjafna: efnið myndar engar jónir.</p>
                    )}
                  </div>
                )}
              </div>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={retry}
              onNext={next}
              canCheck={choice !== null}
            />
          }
        />
      </div>
    </div>
  );
}

/**
 * The conductivity apparatus: two electrodes in a beaker with a bulb.
 *
 * Brown's §11.2 figure, and the platform had no conductivity visual of any
 * kind before this. Brightness is also written out in text beneath, so the
 * three states do not depend on telling shades of yellow apart.
 */
function Bulb({
  state,
  small = false,
}: {
  state: BulbLight;
  /** The drill's bulb: a little smaller on a phone. The teaching page keeps its size. */
  small?: boolean;
}) {
  const label = BULB_LABEL[state];

  return (
    <div className="text-center">
      <svg
        viewBox="0 0 80 90"
        className={`mx-auto h-24 w-20 ${small ? 'phone:h-16 phone:w-14' : ''}`}
        role="img"
        aria-label={label}
      >
        <ConductivityCell
          x={11}
          y={48}
          width={58}
          height={38}
          level={57}
          bulbY={18}
          bulbR={12}
          light={state}
          line={1.4}
        />
      </svg>
      <p className={`mt-1 text-xs text-warm-600 ${small ? 'phone:mt-0' : ''}`}>{label}</p>
    </div>
  );
}
